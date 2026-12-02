import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { verify, verifyWithJwks } from 'hono/jwt';
import {
  ForbiddenError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../errors/app-error';
import { D1UserRepository } from '../repositories/user.repository';
import type { AppEnv, AuthUser, Bindings } from '../types/env';
import { isMutationMethod, isValidCookieMutationOrigin } from '../utils/origin';
import { readSessionCookie } from '../utils/session-cookie';

const ASYMMETRIC_ALGORITHMS = ['RS256', 'ES256', 'EdDSA'] as const;

function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.trim().match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token ? token : null;
}

function isAudienceValid(audClaim: unknown, expectedAudience: string): boolean {
  if (typeof audClaim === 'string') {
    return audClaim === expectedAudience;
  }
  if (Array.isArray(audClaim)) {
    return audClaim.some((value) => value === expectedAudience);
  }
  return false;
}

function assertClaimsAndBuildUser(
  payload: Record<string, unknown>,
  env: Bindings
): AuthUser {
  const usesExternalJwks = Boolean(env.AUTH_JWKS_URI?.trim());
  const expectedIssuer =
    env.JWT_ISSUER?.trim() || (usesExternalJwks ? undefined : 'favory-api');
  if (expectedIssuer && payload.iss !== expectedIssuer) {
    throw new UnauthorizedError('Invalid token issuer', 'INVALID_TOKEN_CLAIMS');
  }

  const expectedAudience =
    env.JWT_AUDIENCE?.trim() || (usesExternalJwks ? undefined : 'favory-web');
  if (expectedAudience && !isAudienceValid(payload.aud, expectedAudience)) {
    throw new UnauthorizedError('Invalid token audience', 'INVALID_TOKEN_CLAIMS');
  }

  if (typeof payload.sub !== 'string' || !payload.sub.trim()) {
    throw new UnauthorizedError('Token subject is required', 'INVALID_TOKEN_CLAIMS');
  }

  return {
    id: payload.sub.trim(),
    email: typeof payload.email === 'string' ? payload.email : undefined,
  };
}

async function verifyAccessToken(
  token: string,
  env: Bindings
): Promise<Record<string, unknown>> {
  const jwksUri = env.AUTH_JWKS_URI?.trim();
  const jwtSecret = env.JWT_SECRET?.trim();

  if (!jwksUri && !jwtSecret) {
    throw new ServiceUnavailableError(
      'Authentication is not configured',
      'AUTH_NOT_CONFIGURED'
    );
  }

  try {
    if (jwksUri) {
      return await verifyWithJwks(token, {
        jwks_uri: jwksUri,
        allowedAlgorithms: [...ASYMMETRIC_ALGORITHMS],
      });
    }

    if (!jwtSecret) {
      throw new ServiceUnavailableError(
        'Authentication is not configured',
        'AUTH_NOT_CONFIGURED'
      );
    }

    return await verify(token, jwtSecret, 'HS256');
  } catch (err) {
    if (err instanceof ServiceUnavailableError) {
      throw err;
    }
    throw new UnauthorizedError('Invalid or expired session', 'INVALID_TOKEN');
  }
}

/** Authenticates requests via HttpOnly session cookie (with CSRF Origin check) or Bearer JWT. */
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  if (c.req.method === 'OPTIONS') {
    return next();
  }

  const existingUser = c.get('authUser') as AuthUser | undefined;
  if (existingUser?.id) {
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

  const payload = await verifyAccessToken(token, c.env);
  const authUser = assertClaimsAndBuildUser(payload, c.env);

  if (!c.env.AUTH_JWKS_URI?.trim()) {
    const userRow = await new D1UserRepository(c.env.DB).findById(authUser.id);
    if (
      !userRow ||
      typeof payload.tv !== 'number' ||
      payload.tv !== userRow.token_version
    ) {
      throw new UnauthorizedError('Invalid or expired session', 'INVALID_TOKEN');
    }
  }

  c.set('authUser', authUser);
  await next();
});

/** Best-effort helper for logout to identify an active session and revoke its token_version. */
export async function tryResolveSessionUserId(
  c: Context<AppEnv>
): Promise<string | null> {
  const bearerToken = extractBearerToken(c.req.header('Authorization'));
  const token = bearerToken ?? readSessionCookie(c);
  if (!token) return null;

  try {
    const payload = await verifyAccessToken(token, c.env);
    const authUser = assertClaimsAndBuildUser(payload, c.env);
    return authUser.id;
  } catch {
    return null;
  }
}
