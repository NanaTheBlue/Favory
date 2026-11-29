import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppEnv } from '../types/env';
import { ACCESS_TOKEN_TTL_SECONDS } from './crypto';

export const SESSION_COOKIE_NAME = 'favory_session';

function isSecureRequest(c: Context<AppEnv>): boolean {
  if (c.req.header('x-forwarded-proto') === 'https') {
    return true;
  }
  try {
    return new URL(c.req.url).protocol === 'https:';
  } catch {
    return true;
  }
}

export function readSessionCookie(c: Context<AppEnv>): string | null {
  return getCookie(c, SESSION_COOKIE_NAME)?.trim() || null;
}

export function setSessionCookie(c: Context<AppEnv>, token: string): void {
  const domain = c.env.COOKIE_DOMAIN?.trim() || undefined;
  setCookie(c, SESSION_COOKIE_NAME, token, {
    path: '/',
    httpOnly: true,
    secure: isSecureRequest(c),
    sameSite: 'Lax',
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
    ...(domain ? { domain } : {}),
  });
}

export function clearSessionCookie(c: Context<AppEnv>): void {
  const domain = c.env.COOKIE_DOMAIN?.trim() || undefined;
  deleteCookie(c, SESSION_COOKIE_NAME, {
    path: '/',
    secure: isSecureRequest(c),
    sameSite: 'Lax',
    ...(domain ? { domain } : {}),
  });
}
