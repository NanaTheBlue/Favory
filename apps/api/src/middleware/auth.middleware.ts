import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { verify } from 'hono/jwt';
import {
  ForbiddenError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../errors/app-error';
import { UserRepository } from '../repositories/user.repository';
import type { AppEnv, AuthUser, Bindings } from '../types/env';
import { isMutationMethod, isValidCookieMutationOrigin } from '../utils/origin';
import { readSessionCookie } from '../utils/session-cookie';

function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.trim().match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

async function verifySessionToken(
  token: string,
  env: Bindings
): Promise<AuthUser> {
  const jwtSecret = env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    throw new ServiceUnavailableError(
      'Authentication is not configured',
      'AUTH_NOT_CONFIGURED'
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = await verify(token, jwtSecret, 'HS256');
  } catch {
    throw new UnauthorizedError('Invalid or expired session', 'INVALID_TOKEN');
  }

  const expectedIssuer = env.JWT_ISSUER?.trim() || 'favory-api';
  const expectedAudience = env.JWT_AUDIENCE?.trim() || 'favory-web';

  if (
    payload.iss !== expectedIssuer ||
    payload.aud !== expectedAudience ||
    typeof payload.sub !== 'string' ||
    !payload.sub.trim() ||
    typeof payload.tv !== 'number'
  ) {
    throw new UnauthorizedError('Invalid or expired session', 'INVALID_TOKEN');
  }

  const userId = payload.sub.trim();
  const userRow = await new UserRepository(env.DB).findById(userId);
  if (!userRow || payload.tv !== userRow.token_version) {
    throw new UnauthorizedError('Invalid or expired session', 'INVALID_TOKEN');
  }

  return {
    id: userId,
    email: typeof payload.email === 'string' ? payload.email : undefined,
  };
}

/** Authenticates requests via HttpOnly session cookie (with CSRF Origin check) or Bearer JWT. */
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  if (c.req.method === 'OPTIONS' || c.get('authUser')?.id) {
    return next();
  }

  const bearerToken = extractBearerToken(c.req.header('Authorization'));
  const cookieToken = bearerToken ? null : readSessionCookie(c);
  const token = bearerToken ?? cookieToken;

  if (!token) {
    throw new UnauthorizedError('Authentication required', 'MISSING_TOKEN');
  }

  if (
    cookieToken &&
    isMutationMethod(c.req.method) &&
    !isValidCookieMutationOrigin(
      c.req.url,
      c.req.header('Origin'),
      c.env.CORS_ORIGIN
    )
  ) {
    throw new ForbiddenError('Untrusted request origin', 'CSRF_REJECTED');
  }

  c.set('authUser', await verifySessionToken(token, c.env));
  await next();
});

/** Resolves an active, unrevoked session user ID for sign-out revocation. */
export async function tryResolveSessionUserId(
  c: Context<AppEnv>
): Promise<string | null> {
  const token =
    extractBearerToken(c.req.header('Authorization')) ?? readSessionCookie(c);
  if (!token) return null;

  try {
    const authUser = await verifySessionToken(token, c.env);
    return authUser.id;
  } catch {
    return null;
  }
}
