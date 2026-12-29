import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppEnv } from '../types/env';
import { ACCESS_TOKEN_TTL_SECONDS } from './crypto';

export const SESSION_COOKIE_NAME = 'favory_session';

function isSecureRequest(c: Context<AppEnv>): boolean {
  if (c.req.header('x-forwarded-proto') === 'https') return true;
  try {
    return new URL(c.req.url).protocol === 'https:';
  } catch {
    return true;
  }
}

function resolveCookieDomain(c: Context<AppEnv>): string | undefined {
  const configured = c.env.COOKIE_DOMAIN?.trim();
  if (!configured) return undefined;
  const normalized = configured.toLowerCase().replace(/^\.+/, '');
  if (!normalized) return undefined;
  try {
    const host = new URL(c.req.url).hostname.toLowerCase();
    return host === normalized || host.endsWith(`.${normalized}`)
      ? configured
      : undefined;
  } catch {
    return undefined;
  }
}

function getBaseCookieOptions(c: Context<AppEnv>) {
  const domain = resolveCookieDomain(c);
  return {
    path: '/',
    secure: isSecureRequest(c),
    sameSite: 'Lax' as const,
    ...(domain ? { domain } : {}),
  };
}

export function readSessionCookie(c: Context<AppEnv>): string | null {
  return getCookie(c, SESSION_COOKIE_NAME)?.trim() || null;
}

export function setSessionCookie(c: Context<AppEnv>, token: string): void {
  setCookie(c, SESSION_COOKIE_NAME, token, {
    ...getBaseCookieOptions(c),
    httpOnly: true,
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
  });
}

export function clearSessionCookie(c: Context<AppEnv>): void {
  deleteCookie(c, SESSION_COOKIE_NAME, getBaseCookieOptions(c));
}
