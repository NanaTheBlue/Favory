import type {
  AddFavorCommand,
  AppType,
  Favor,
  InvitePreview,
  LoginInput,
  Partner,
  PartnerInvite,
  PartnersOverview,
  PushPlatform,
  RegisterInput,
  UpdatableFavorStatus,
  UpdateProfileInput,
  User,
} from '@favory/api';
import { hc } from 'hono/client';
import { Platform } from 'react-native';
import { clearAuthToken, getCachedAuthToken, saveAuthToken } from './token-storage';

declare const __DEV__: boolean | undefined;

export type CreateFavorPayload = Omit<AddFavorCommand, 'idempotencyKey'>;

export const IS_WEB = Platform.OS === 'web';
const IS_DEV =
  typeof __DEV__ !== 'undefined'
    ? Boolean(__DEV__)
    : process.env.NODE_ENV !== 'production';

const rawApiUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');
const fallbackApiUrl =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8787'
    : IS_WEB && typeof window !== 'undefined' && window.location.hostname
      ? `http://${window.location.hostname}:8787`
      : 'http://localhost:8787';

export const isApiUrlConfigured = Boolean(rawApiUrl);
export const API_BASE_URL = rawApiUrl || fallbackApiUrl;

const rawWebUrl = (process.env.EXPO_PUBLIC_WEB_URL ?? '').trim().replace(/\/+$/, '');
export const WEB_APP_URL =
  rawWebUrl && (IS_DEV || rawWebUrl.startsWith('https://'))
    ? rawWebUrl
    : 'https://partnerquest.app';

const BEARER_HEADERS = { 'X-Auth-Transport': 'bearer' } as const;

export const rpc = hc<AppType>(API_BASE_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => {
    if (!IS_DEV && !API_BASE_URL.startsWith('https://')) {
      return Promise.reject(
        new Error('Production builds require an https:// EXPO_PUBLIC_API_URL')
      );
    }
    if (IS_WEB) {
      return fetch(input, { ...init, credentials: 'include' });
    }
    const headers = new Headers(init?.headers);
    const token = getCachedAuthToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(input, { ...init, headers });
  },
});

async function throwApiError(
  res: { json(): Promise<unknown> },
  fallback: string
): Promise<never> {
  let message = fallback;
  try {
    const data = (await res.json()) as { error?: unknown; message?: unknown };
    if (typeof data.error === 'string' && data.error.trim()) message = data.error;
    else if (typeof data.message === 'string' && data.message.trim()) {
      message = data.message;
    }
  } catch {
    // Use fallback message on non-JSON error responses
  }
  throw new Error(message);
}

export function createIdempotencyKey(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    return `mob-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  throw new Error('Secure random generator is unavailable');
}

export async function registerAccount(input: RegisterInput): Promise<User> {
  const res = IS_WEB
    ? await rpc.api.auth.register.$post({ json: input })
    : await rpc.api.auth.register.$post({ json: input }, { headers: BEARER_HEADERS });
  if (!res.ok) return throwApiError(res, 'Failed to create account');
  const data = await res.json();
  if (!IS_WEB) {
    if (!data.token) throw new Error('Server did not return a mobile session token');
    await saveAuthToken(data.token);
  }
  return data.user;
}

export async function loginAccount(input: LoginInput): Promise<User> {
  const res = IS_WEB
    ? await rpc.api.auth.login.$post({ json: input })
    : await rpc.api.auth.login.$post({ json: input }, { headers: BEARER_HEADERS });
  if (!res.ok) return throwApiError(res, 'Failed to sign in');
  const data = await res.json();
  if (!IS_WEB) {
    if (!data.token) throw new Error('Server did not return a mobile session token');
    await saveAuthToken(data.token);
  }
  return data.user;
}

export async function logoutAccount(): Promise<void> {
  if (IS_WEB) {
    const res = await rpc.api.auth.logout.$post();
    if (!res.ok) return throwApiError(res, 'Failed to sign out');
    return;
  }
  try {
    await rpc.api.auth.logout.$post();
  } catch {
    // Offline — still wipe local device token below
  } finally {
    await clearAuthToken();
  }
}

export async function fetchCurrentUser(): Promise<User> {
  const res = await rpc.api.auth.me.$get();
  if (!res.ok) return throwApiError(res, 'Session expired');
  return (await res.json()).user;
}

export async function updateProfile(input: UpdateProfileInput): Promise<User> {
  const res = await rpc.api.auth.me.$patch({ json: input });
  if (!res.ok) return throwApiError(res, 'Could not update display name');
  return (await res.json()).user;
}

export async function fetchPartnersOverview(): Promise<PartnersOverview> {
  const res = await rpc.api.partners.$get();
  if (!res.ok) return throwApiError(res, 'Failed to load partners');
  return res.json();
}

export async function createPartnerInvite(): Promise<PartnerInvite> {
  const res = await rpc.api.invites.$post();
  if (!res.ok) return throwApiError(res, 'Failed to create invite link');
  return (await res.json()).invite;
}

export async function revokePartnerInvite(inviteId: string): Promise<void> {
  const res = await rpc.api.invites[':id'].$delete({ param: { id: inviteId } });
  if (!res.ok) return throwApiError(res, 'Failed to revoke invite link');
}

export async function fetchInvitePreview(code: string): Promise<InvitePreview> {
  const res = await rpc.api.invites[':code'].$get({ param: { code } });
  if (!res.ok) return throwApiError(res, 'Invite link is invalid or expired');
  return (await res.json()).invite;
}

export async function acceptPartnerInvite(
  code: string
): Promise<{ partner: Partner; alreadyPaired: boolean }> {
  const res = await rpc.api.invites[':code'].accept.$post({ param: { code } });
  if (!res.ok) return throwApiError(res, 'Could not accept invite link');
  return res.json();
}

export async function removePartner(partnerId: string): Promise<void> {
  const res = await rpc.api.partners[':partnerId'].$delete({ param: { partnerId } });
  if (!res.ok) return throwApiError(res, 'Failed to remove partner');
}

export async function fetchFavors(partnerId?: string): Promise<Favor[]> {
  const res = await rpc.api.favors.$get({ query: partnerId ? { partnerId } : {} });
  if (!res.ok) return throwApiError(res, 'Failed to load favors');
  return (await res.json()).favors;
}

export async function createFavor(payload: CreateFavorPayload): Promise<Favor> {
  const res = await rpc.api.favors.$post(
    { json: payload },
    { headers: { 'Idempotency-Key': createIdempotencyKey() } }
  );
  if (!res.ok) return throwApiError(res, 'Failed to add favor');
  return (await res.json()).favor;
}

export async function updateFavorStatus(
  id: string,
  status: UpdatableFavorStatus
): Promise<Favor> {
  const res = await rpc.api.favors[':id'].status.$patch({
    param: { id },
    json: { status },
  });
  if (!res.ok) return throwApiError(res, 'Failed to update favor');
  return (await res.json()).favor;
}

export async function registerPushToken(
  token: string,
  platform: PushPlatform
): Promise<void> {
  const res = await rpc.api['push-tokens'].$post({
    json: { token, platform },
  });
  if (!res.ok) return throwApiError(res, 'Failed to register push token');
}

export async function unregisterPushToken(token: string): Promise<void> {
  const res = await rpc.api['push-tokens'].$delete({
    json: { token },
  });
  if (!res.ok) return throwApiError(res, 'Failed to unregister push token');
}
