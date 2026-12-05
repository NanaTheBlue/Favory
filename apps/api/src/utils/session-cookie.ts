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

function matchesCookieDomain(hostname: string, cookieDomain: string): boolean {
  const normalizedDomain = cookieDomain.toLowerCase().replace(/^\.+/, '');
  if (!normalizedDomain) return false;
  return (
    hostname === normalizedDomain || hostname.endsWith(`.${normalizedDomain}`)
  );
}

function resolveSameSite(c: Context<AppEnv>, secure: boolean): 'Lax' | 'None' {
  if (!secure) return 'Lax';

  const origin = c.req.header('Origin');
  if (!origin) return 'Lax';

  try {
    const originHost = new URL(origin).hostname.toLowerCase();
    const requestHost = new URL(c.req.url).hostname.toLowerCase();
    if (originHost === requestHost) {
      return 'Lax';
    }

    const cookieDomain = c.env.COOKIE_DOMAIN?.trim();
    if (
      cookieDomain &&
      matchesCookieDomain(originHost, cookieDomain) &&
      matchesCookieDomain(requestHost, cookieDomain)
    ) {
      return 'Lax';
    }

    return 'None';
  } catch {
    return 'Lax';
  }
}

function resolveCookieDomain(c: Context<AppEnv>): string | undefined {
  const configured = c.env.COOKIE_DOMAIN?.trim();
  if (!configured) return undefined;
  try {
    const requestHost = new URL(c.req.url).hostname.toLowerCase();
    return matchesCookieDomain(requestHost, configured) ? configured : undefined;
  } catch {
    return undefined;
  }
}

function getBaseCookieOptions(c: Context<AppEnv>) {
  const secure = isSecureRequest(c);
  const domain = resolveCookieDomain(c);
  return {
    path: '/',
    secure,
    sameSite: resolveSameSite(c, secure),
    ...(domain ? { domain } : {}),
  } as const;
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
