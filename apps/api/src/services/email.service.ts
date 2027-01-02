import { ServiceUnavailableError } from '../errors/app-error';
import type { Bindings } from '../types/env';

const DEFAULT_WEB_APP_URL = 'https://partnerquest.app';
const DEFAULT_EMAIL_FROM = 'PartnerQuest <noreply@partnerquest.app>';
const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const LOCAL_URL_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/;

function resolveWebAppUrl(env: Bindings): string {
  const configured = env.WEB_APP_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  const firstOrigin = env.CORS_ORIGIN?.split(',')[0]?.trim().replace(/\/+$/, '');
  return firstOrigin && LOCAL_URL_RE.test(firstOrigin)
    ? firstOrigin
    : DEFAULT_WEB_APP_URL;
}

export function assertPasswordResetEmailConfigured(env: Bindings): void {
  if (!env.RESEND_API_KEY?.trim() && !LOCAL_URL_RE.test(resolveWebAppUrl(env))) {
    throw new ServiceUnavailableError(
      'Password reset email is not configured yet',
      'EMAIL_NOT_CONFIGURED'
    );
  }
}

export async function sendPasswordResetEmail(
  env: Bindings,
  toEmail: string,
  rawToken: string
): Promise<void> {
  assertPasswordResetEmailConfigured(env);
  const resetUrl = `${resolveWebAppUrl(env)}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const apiKey = env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    console.log(`[dev-email] Password reset link for ${toEmail}: ${resetUrl}`);
    return;
  }

  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM,
      to: [toEmail],
      subject: 'Reset your PartnerQuest password',
      text: `Reset your PartnerQuest password (valid 30 minutes):\n\n${resetUrl}\n\nIf you didn't request this, ignore this email.`,
      html: `<div style="max-width:460px;margin:0 auto;padding:24px;background:#120d14;color:#f2eef7;font-family:monospace;border:1px solid #30283a"><p style="margin:0 0 12px;font-weight:700;letter-spacing:1.2px">PARTNERQUEST</p><p style="margin:0 0 16px;color:#cfc7da">Use this single-use link within <strong>30 minutes</strong> to choose a new password. Existing sessions will be signed out.</p><p style="margin:0 0 18px"><a href="${resetUrl}" style="display:inline-block;padding:10px 16px;background:#ff4d8d;color:#120c13;text-decoration:none;font-weight:700">RESET PASSWORD →</a></p><p style="margin:0;font-size:11px;color:#8e849c;word-break:break-all">${resetUrl}</p></div>`,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Resend email send failed (${res.status}): ${errText.slice(0, 200)}`);
  }
}
