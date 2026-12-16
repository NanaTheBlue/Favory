import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { TooManyRequestsError } from '../errors/app-error';
import type { AppEnv, AuthUser, RateLimitBinding } from '../types/env';

const RETRY_AFTER_SECONDS = 60;

const getClientIp = (c: Context<AppEnv>): string =>
  c.req.header('cf-connecting-ip')?.trim() || 'local-dev';

function createRateLimiter(
  getLimiter: (c: Context<AppEnv>) => RateLimitBinding | undefined,
  getKey: (c: Context<AppEnv>) => string | null,
  message = 'Rate limit exceeded. Please wait before retrying.'
) {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (c.req.method === 'OPTIONS') return next();
    const limiter = getLimiter(c);
    const key = limiter ? getKey(c) : null;
    if (!limiter || !key) return next();

    const { success } = await limiter.limit({ key });
    if (!success) {
      throw new TooManyRequestsError(message, RETRY_AFTER_SECONDS);
    }
    await next();
  });
}

export const ipRateLimitMiddleware = createRateLimiter(
  (c) => c.env.API_RATE_LIMITER,
  (c) => `ip:${getClientIp(c)}`
);

export const userRateLimitMiddleware = createRateLimiter(
  (c) => c.env.API_RATE_LIMITER,
  (c) => {
    const id = (c.get('authUser') as AuthUser | undefined)?.id;
    return id ? `user:${id}` : null;
  }
);

export const authRateLimitMiddleware = createRateLimiter(
  (c) => c.env.AUTH_RATE_LIMITER,
  (c) => `auth-ip:${getClientIp(c)}`,
  'Too many authentication attempts. Please wait a minute before trying again.'
);

export async function enforceAuthEmailRateLimit(
  c: Context<AppEnv>,
  email: string
): Promise<void> {
  const limiter = c.env.AUTH_RATE_LIMITER;
  const normalizedEmail = email.trim().toLowerCase();
  if (!limiter || !normalizedEmail) return;

  const { success } = await limiter.limit({ key: `auth-email:${normalizedEmail}` });
  if (!success) {
    throw new TooManyRequestsError(
      'Too many authentication attempts for this account. Please wait a minute before trying again.',
      RETRY_AFTER_SECONDS
    );
  }
}
