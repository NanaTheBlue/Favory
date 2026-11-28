import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { TooManyRequestsError } from '../errors/app-error';
import type { AppEnv, AuthUser } from '../types/env';

const RETRY_AFTER_SECONDS = 60;

function getClientIp(c: Context<AppEnv>): string {
  const cfIp = c.req.header('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || 'local-dev';
}

function getRateLimitKey(c: Context<AppEnv>): string {
  const authUser = c.get('authUser') as AuthUser | undefined;
  if (authUser?.id) {
    return `user:${authUser.id}`;
  }
  return `ip:${getClientIp(c)}`;
}

/** Global Cloudflare RateLimit middleware protecting all routes. */
export const rateLimitMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  if (c.req.method === 'OPTIONS') {
    return next();
  }

  const limiter = c.env.API_RATE_LIMITER;
  if (!limiter) {
    return next();
  }

  const { success } = await limiter.limit({ key: getRateLimitKey(c) });
  if (!success) {
    throw new TooManyRequestsError(
      'Rate limit exceeded. Please wait before retrying.',
      RETRY_AFTER_SECONDS
    );
  }

  await next();
});
