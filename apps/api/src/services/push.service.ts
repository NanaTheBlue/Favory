import type { Context } from 'hono';
import type { PushTokenRepository } from '../repositories/push-token.repository';
import type { AppEnv, Bindings } from '../types/env';
import type { Favor } from '../types/favor';
import { fromBase64Url, toBase64Url } from '../utils/crypto';

interface FirebaseServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
  token_uri?: string;
}

interface PushMessage {
  title: string;
  body: string;
  data: Record<string, string>;
}

const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const ANDROID_CHANNEL_ID = 'favors';
const TOKEN_REFRESH_BUFFER_MS = 120_000;

let cachedAccessToken: {
  clientEmail: string;
  accessToken: string;
  expiresAtMs: number;
} | null = null;

function encodeJsonBase64Url(value: Record<string, unknown>): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(value)));
}

function pemToDer(pem: string): Uint8Array<ArrayBuffer> {
  const normalized = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const decoded = fromBase64Url(normalized);
  if (!decoded) {
    throw new Error('Invalid Firebase service account private key');
  }
  return decoded;
}

function resolveGoogleTokenUri(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_TOKEN_URI;
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 'oauth2.googleapis.com'
    ) {
      return parsed.toString();
    }
  } catch {
    // Fall back to default Google OAuth token endpoint
  }
  return DEFAULT_TOKEN_URI;
}

function parseServiceAccount(raw: string | undefined): FirebaseServiceAccount | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed) as Partial<FirebaseServiceAccount>;
    if (
      typeof parsed.project_id === 'string' &&
      parsed.project_id.trim() &&
      typeof parsed.client_email === 'string' &&
      parsed.client_email.trim() &&
      typeof parsed.private_key === 'string' &&
      parsed.private_key.includes('PRIVATE KEY')
    ) {
      return {
        project_id: parsed.project_id.trim(),
        client_email: parsed.client_email.trim(),
        private_key: parsed.private_key,
        token_uri: resolveGoogleTokenUri(parsed.token_uri),
      };
    }
  } catch {
    console.warn('FIREBASE_SERVICE_ACCOUNT_JSON is invalid JSON; push notifications disabled.');
  }
  return null;
}

async function getGoogleAccessToken(account: FirebaseServiceAccount): Promise<string> {
  const nowMs = Date.now();
  if (
    cachedAccessToken &&
    cachedAccessToken.clientEmail === account.client_email &&
    cachedAccessToken.expiresAtMs - TOKEN_REFRESH_BUFFER_MS > nowMs
  ) {
    return cachedAccessToken.accessToken;
  }

  const nowSec = Math.floor(nowMs / 1000);
  const tokenUri = account.token_uri ?? DEFAULT_TOKEN_URI;

  const signingInput = `${encodeJsonBase64Url({ alg: 'RS256', typ: 'JWT' })}.${encodeJsonBase64Url(
    {
      iss: account.client_email,
      scope: FCM_SCOPE,
      aud: tokenUri,
      iat: nowSec,
      exp: nowSec + 3600,
    }
  )}`;

  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToDer(account.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const assertion = `${signingInput}.${toBase64Url(new Uint8Array(signature))}`;

  const res = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!res.ok) {
    throw new Error(`Google OAuth token exchange failed (${res.status})`);
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error('Google OAuth response did not include access_token');
  }

  cachedAccessToken = {
    clientEmail: account.client_email,
    accessToken: data.access_token,
    expiresAtMs: nowMs + (data.expires_in ?? 3600) * 1000,
  };
  return data.access_token;
}

function isUnregisteredFcmError(status: number, bodyText: string): boolean {
  if (status === 404) return true;
  if (bodyText.includes('UNREGISTERED')) return true;
  if (status === 400 && /registration token/i.test(bodyText)) return true;
  return false;
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.trim();
  return clean.length <= maxLen ? clean : `${clean.slice(0, maxLen - 1)}…`;
}

export function scheduleBackgroundTask(
  c: Context<AppEnv>,
  task: Promise<void>
): void {
  const safeTask = task.catch((err) => {
    console.error('Background push notification failed:', err);
  });
  try {
    c.executionCtx.waitUntil(safeTask);
  } catch {
    void safeTask;
  }
}

export class PushService {
  private readonly account: FirebaseServiceAccount | null;

  constructor(
    private readonly pushTokenRepo: PushTokenRepository,
    env: Bindings
  ) {
    this.account = parseServiceAccount(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }

  private async sendToUser(userId: string, payload: PushMessage): Promise<void> {
    if (!this.account) return;

    const rows = await this.pushTokenRepo.listForUser(userId);
    const androidTokens = rows
      .filter((row) => row.platform === 'android')
      .map((row) => row.token);
    if (androidTokens.length === 0) return;

    const accessToken = await getGoogleAccessToken(this.account);
    const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
      this.account.project_id
    )}/messages:send`;

    const staleTokens: string[] = [];

    await Promise.allSettled(
      androidTokens.map(async (token) => {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token,
              notification: {
                title: payload.title,
                body: payload.body,
              },
              android: {
                priority: 'HIGH',
                notification: {
                  channel_id: ANDROID_CHANNEL_ID,
                },
              },
              data: payload.data,
            },
          }),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          if (isUnregisteredFcmError(res.status, errText)) {
            staleTokens.push(token);
          } else {
            console.warn(`FCM send failed (${res.status}): ${errText.slice(0, 200)}`);
          }
        }
      })
    );

    if (staleTokens.length > 0) {
      await this.pushTokenRepo.deleteTokens(staleTokens);
    }
  }

  async notifyFavorCreated(favor: Favor, actorUserId: string): Promise<void> {
    const isRequestByActor = actorUserId === favor.requesterId;
    const targetUserId = isRequestByActor ? favor.recipientId : favor.requesterId;
    if (!targetUserId || targetUserId === actorUserId) return;

    const actorName = isRequestByActor ? favor.requesterName : favor.recipientName;
    const title = isRequestByActor
      ? `💖 New quest from ${actorName}`
      : `🎁 ${actorName} offered a quest!`;

    await this.sendToUser(targetUserId, {
      title: truncateText(title, 80),
      body: truncateText(favor.title, 140),
      data: {
        type: 'favor_created',
        favorId: favor.id,
      },
    });
  }

  async notifyFavorStatusChanged(favor: Favor, actorUserId: string): Promise<void> {
    const isActorRequester = actorUserId === favor.requesterId;
    const targetUserId = isActorRequester ? favor.recipientId : favor.requesterId;
    if (!targetUserId || targetUserId === actorUserId) return;

    const actorName = isActorRequester ? favor.requesterName : favor.recipientName;
    let title: string;
    switch (favor.status) {
      case 'accepted':
        title = `✨ ${actorName} accepted a quest`;
        break;
      case 'completed':
        title = `🎉 ${actorName} completed a quest!`;
        break;
      case 'declined':
        title = `${actorName} declined a quest`;
        break;
      case 'cancelled':
        title = `${actorName} cancelled a quest`;
        break;
      default:
        return;
    }

    const body = favor.statusNote
      ? `${favor.title} — ${favor.statusNote}`
      : favor.title;

    await this.sendToUser(targetUserId, {
      title: truncateText(title, 80),
      body: truncateText(body, 140),
      data: {
        type: 'favor_status',
        favorId: favor.id,
        status: favor.status,
      },
    });
  }

  async notifyInviteAccepted(inviterId: string, accepterName: string): Promise<void> {
    await this.sendToUser(inviterId, {
      title: truncateText(`💌 ${accepterName} accepted your invite!`, 80),
      body: "You're paired up on PartnerQuest — ready to trade quests.",
      data: {
        type: 'invite_accepted',
      },
    });
  }
}
