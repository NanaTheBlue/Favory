import { createMiddleware } from 'hono/factory';
import { verify, verifyWithJwks } from 'hono/jwt';
import { ServiceUnavailableError, UnauthorizedError } from '../errors/app-error';
import type { AppEnv, AuthUser, Bindings } from '../types/env';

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
  const expectedIssuer = env.JWT_ISSUER?.trim();
  if (expectedIssuer && payload.iss !== expectedIssuer) {
    throw new UnauthorizedError('Invalid token issuer', 'INVALID_TOKEN_CLAIMS');
  }

  const expectedAudience = env.JWT_AUDIENCE?.trim();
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

async function verifyBearerToken(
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
    throw new UnauthorizedError('Invalid or expired access token', 'INVALID_TOKEN');
  }
}

/** Protects routes with Bearer JWT authentication (JWKS or HS256 secret). */
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  if (c.req.method === 'OPTIONS') {
    return next();
  }

  const existingUser = c.get('authUser') as AuthUser | undefined;
  if (existingUser?.id) {
    return next();
  }

  const token = extractBearerToken(c.req.header('Authorization'));
  if (!token) {
    throw new UnauthorizedError(
      'Missing or invalid Authorization header',
      'MISSING_TOKEN'
    );
  }

  const payload = await verifyBearerToken(token, c.env);
  const authUser = assertClaimsAndBuildUser(payload, c.env);

  c.set('authUser', authUser);
  await next();
});
