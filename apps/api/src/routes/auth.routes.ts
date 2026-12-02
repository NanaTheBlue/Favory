import { Hono } from 'hono';
import { z } from 'zod';
import { ForbiddenError } from '../errors/app-error';
import {
  authMiddleware,
  tryResolveSessionUserId,
} from '../middleware/auth.middleware';
import {
  authRateLimitMiddleware,
  enforceAuthEmailRateLimit,
} from '../middleware/rate-limit.middleware';
import { D1UserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';
import type { D1DatabaseBinding } from '../types/cloudflare';
import type { AppEnv } from '../types/env';
import { isValidCookieMutationOrigin } from '../utils/origin';
import {
  clearSessionCookie,
  readSessionCookie,
  setSessionCookie,
} from '../utils/session-cookie';
import { validate } from './validate';

const emailSchema = z
  .string()
  .trim()
  .max(254, 'Email cannot exceed 254 characters')
  .pipe(z.email({ error: 'Enter a valid email address' }));

const registerSchema = z.object({
  email: emailSchema,
  displayName: z.string().trim().min(1, 'Display name is required').max(60),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password cannot exceed 128 characters'),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(128),
});

function createAuthService(db: D1DatabaseBinding): AuthService {
  return new AuthService(new D1UserRepository(db));
}

export const authRoutes = new Hono<AppEnv>()
  .post(
    '/register',
    authRateLimitMiddleware,
    validate('json', registerSchema),
    async (c) => {
      const payload = c.req.valid('json');
      await enforceAuthEmailRateLimit(c, payload.email);
      const session = await createAuthService(c.env.DB).register(payload, c.env);
      setSessionCookie(c, session.token);
      c.header('Cache-Control', 'no-store');
      return c.json({ user: session.user }, 201);
    }
  )
  .post(
    '/login',
    authRateLimitMiddleware,
    validate('json', loginSchema),
    async (c) => {
      const payload = c.req.valid('json');
      await enforceAuthEmailRateLimit(c, payload.email);
      const session = await createAuthService(c.env.DB).login(payload, c.env);
      setSessionCookie(c, session.token);
      c.header('Cache-Control', 'no-store');
      return c.json({ user: session.user });
    }
  )
  .post('/logout', async (c) => {
    if (
      readSessionCookie(c) &&
      !isValidCookieMutationOrigin(
        c.req.url,
        c.req.header('Origin'),
        c.env.CORS_ORIGIN
      )
    ) {
      throw new ForbiddenError('Untrusted request origin', 'CSRF_REJECTED');
    }
    const userId = await tryResolveSessionUserId(c);
    if (userId && !c.env.AUTH_JWKS_URI?.trim()) {
      await createAuthService(c.env.DB).logout(userId);
    }
    clearSessionCookie(c);
    c.header('Cache-Control', 'no-store');
    return c.json({ ok: true });
  })
  .get('/me', authMiddleware, async (c) => {
    const authUser = c.get('authUser');
    const user = await createAuthService(c.env.DB).getCurrentUser(authUser.id);
    c.header('Cache-Control', 'no-store');
    return c.json({ user });
  });
