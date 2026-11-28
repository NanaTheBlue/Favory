import { Hono } from 'hono';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.middleware';
import { D1UserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';
import type { D1DatabaseBinding } from '../types/cloudflare';
import type { AppEnv } from '../types/env';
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
  .post('/register', validate('json', registerSchema), async (c) => {
    const payload = c.req.valid('json');
    const session = await createAuthService(c.env.DB).register(payload, c.env);
    c.header('Cache-Control', 'no-store');
    return c.json(session, 201);
  })
  .post('/login', validate('json', loginSchema), async (c) => {
    const payload = c.req.valid('json');
    const session = await createAuthService(c.env.DB).login(payload, c.env);
    c.header('Cache-Control', 'no-store');
    return c.json(session);
  })
  .get('/me', authMiddleware, async (c) => {
    const authUser = c.get('authUser');
    const user = await createAuthService(c.env.DB).getCurrentUser(authUser.id);
    c.header('Cache-Control', 'no-store');
    return c.json({ user });
  });
