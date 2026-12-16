import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { TooManyRequestsError } from '../errors/app-error';
import type { AppEnv, AuthUser } from '../types/env';

const RETRY_AFTER_SECONDS = 60;

function getClientIp(c: Context<AppEnv>): string {
  const cfIp = c.req.header('cf-connecting-ip')?.trim();
  return cfIp || 'local-dev';
}

/** Pre-auth per-IP rate limit so unauthenticated floods cannot bypass throttling. */
export const ipRateLimitMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  if (c.req.method === 'OPTIONS') {
    return next();
  }

  const limiter = c.env.API_RATE_LIMITER;
  if (!limiter) {
    return next();
  }

  const { success } = await limiter.limit({ key: `ip:${getClientIp(c)}` });
  if (!success) {
    throw new TooManyRequestsError(
      'Rate limit exceeded. Please wait before retrying.',
      RETRY_AFTER_SECONDS
    );
  }

  await next();
});

/** Post-auth per-user rate limit protecting against multi-IP abuse on a single account. */
export const userRateLimitMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  if (c.req.method === 'OPTIONS') {
    return next();
  }

  const limiter = c.env.API_RATE_LIMITER;
  const authUser = c.get('authUser') as AuthUser | undefined;
  if (!limiter || !authUser?.id) {
    return next();
  }

  const { success } = await limiter.limit({ key: `user:${authUser.id}` });
  if (!success) {
    throw new TooManyRequestsError(
      'Rate limit exceeded. Please wait before retrying.',
      RETRY_AFTER_SECONDS
    );
  }

  await next();
});

/** Stricter per-IP rate limit for /api/auth/login and /api/auth/register. */
export const authRateLimitMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  if (c.req.method === 'OPTIONS') {
    return next();
  }

  const limiter = c.env.AUTH_RATE_LIMITER;
  if (!limiter) {
    return next();
  }

  const { success } = await limiter.limit({ key: `auth-ip:${getClientIp(c)}` });
  if (!success) {
    throw new TooManyRequestsError(
      'Too many authentication attempts. Please wait a minute before trying again.',
      RETRY_AFTER_SECONDS
    );
  }

  await next();
});

/** Per-account rate limit to prevent multi-IP credential stuffing on a single email. */
export async function enforceAuthEmailRateLimit(
  c: Context<AppEnv>,
  email: string
): Promise<void> {
  const limiter = c.env.AUTH_RATE_LIMITER;
  if (!limiter) return;

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return;

  const { success } = await limiter.limit({ key: `auth-email:${normalizedEmail}` });
  if (!success) {
    throw new TooManyRequestsError(
      'Too many authentication attempts for this account. Please wait a minute before trying again.',
      RETRY_AFTER_SECONDS
    );
  }
}
