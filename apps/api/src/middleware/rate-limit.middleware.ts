import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { TooManyRequestsError } from '../errors/app-error';
import type { AppEnv, Bindings } from '../types/env';

interface RateLimitMiddlewareOptions {
  scope: string;
  retryAfterSeconds: number;
  selectLimiter: (env: Bindings) => RateLimit | undefined;
  selectKey: (c: Context<AppEnv>) => string;
}

function getClientIp(c: Context<AppEnv>): string {
  const cfIp = c.req.header('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || 'local-dev';
}

function createRateLimitMiddleware({
  scope,
  retryAfterSeconds,
  selectLimiter,
  selectKey,
}: RateLimitMiddlewareOptions) {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (c.req.method === 'OPTIONS') {
      return next();
    }

    const limiter = selectLimiter(c.env);
    if (!limiter) {
      return next();
    }

    const key = `${scope}:${selectKey(c)}`;
    const { success } = await limiter.limit({ key });
    if (!success) {
      throw new TooManyRequestsError(
        'Rate limit exceeded. Please wait before retrying.',
        retryAfterSeconds
      );
    }

    await next();
  });
}

/** Pre-auth IP rate limiter to absorb unauthenticated request floods. */
export const apiIpRateLimitMiddleware = createRateLimitMiddleware({
  scope: 'ip',
  retryAfterSeconds: 60,
  selectLimiter: (env) => env.API_RATE_LIMITER,
  selectKey: getClientIp,
});

/** Per-user rate limiter applied after authMiddleware so mobile CGNAT users do not affect each other. */
export const favorCreateRateLimitMiddleware = createRateLimitMiddleware({
  scope: 'favor-create',
  retryAfterSeconds: 60,
  selectLimiter: (env) => env.FAVOR_WRITE_RATE_LIMITER,
  selectKey: (c) => c.get('authUser').id,
});
