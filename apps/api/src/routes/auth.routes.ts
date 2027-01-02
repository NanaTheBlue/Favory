import { type Context, Hono } from 'hono';
import { z } from 'zod';
import { ForbiddenError } from '../errors/app-error';
import { tryResolveSessionUserId } from '../middleware/auth.middleware';
import {
  authRateLimitMiddleware,
  enforceAuthEmailRateLimit,
} from '../middleware/rate-limit.middleware';
import { PushTokenRepository } from '../repositories/push-token.repository';
import { UserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';
import { assertPasswordResetEmailConfigured } from '../services/email.service';
import { scheduleBackgroundTask } from '../services/push.service';
import type { AuthSession } from '../types/auth';
import type { AppEnv, D1DatabaseBinding } from '../types/env';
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
  displayName: z
    .string()
    .trim()
    .max(60, 'Display name cannot exceed 60 characters')
    .optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password cannot exceed 128 characters'),
});

const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Display name is required')
    .max(60, 'Display name cannot exceed 60 characters'),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(128),
});

const forgotPasswordSchema = z.object({
  email: emailSchema,
});

const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .min(20, 'Invalid or expired reset link')
    .max(128, 'Invalid or expired reset link')
    .regex(/^[A-Za-z0-9_-]+$/, 'Invalid or expired reset link'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password cannot exceed 128 characters'),
});

function createAuthService(db: D1DatabaseBinding): AuthService {
  return new AuthService(new UserRepository(db), new PushTokenRepository(db));
}

function issueSessionResponse<Status extends 200 | 201>(
  c: Context<AppEnv>,
  session: AuthSession,
  status: Status
) {
  const includeToken =
    !c.req.header('Origin') &&
    c.req.header('X-Auth-Transport')?.trim().toLowerCase() === 'bearer';
  if (!includeToken) {
    setSessionCookie(c, session.token);
  }
  return c.json(
    {
      user: session.user,
      token: includeToken ? session.token : undefined,
    },
    status
  );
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
      return issueSessionResponse(c, session, 201);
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
      return issueSessionResponse(c, session, 200);
    }
  )
  .post(
    '/forgot-password',
    authRateLimitMiddleware,
    validate('json', forgotPasswordSchema),
    async (c) => {
      const { email } = c.req.valid('json');
      await enforceAuthEmailRateLimit(c, email);
      assertPasswordResetEmailConfigured(c.env);
      scheduleBackgroundTask(
        c,
        createAuthService(c.env.DB).requestPasswordReset(email, c.env)
      );
      return c.json({
        ok: true,
        message: 'If an account exists for that email, a reset link has been sent.',
      });
    }
  )
  .post(
    '/reset-password',
    authRateLimitMiddleware,
    validate('json', resetPasswordSchema),
    async (c) => {
      const { token, password } = c.req.valid('json');
      await createAuthService(c.env.DB).resetPassword(token, password);
      clearSessionCookie(c);
      return c.json({ ok: true });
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
    if (userId) {
      await createAuthService(c.env.DB).logout(userId);
    }
    clearSessionCookie(c);
    return c.json({ ok: true });
  })
  .get('/me', async (c) => {
    const user = await createAuthService(c.env.DB).getCurrentUser(
      c.get('authUser').id
    );
    return c.json({ user });
  })
  .patch('/me', validate('json', updateProfileSchema), async (c) => {
    const user = await createAuthService(c.env.DB).updateDisplayName(
      c.get('authUser').id,
      c.req.valid('json').displayName
    );
    return c.json({ user });
  });
