import { Hono } from 'hono';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  PUSH_PLATFORMS,
  PushTokenRepository,
} from '../repositories/push-token.repository';
import type { AppEnv } from '../types/env';
import { validate } from './validate';

const registerPushTokenSchema = z.object({
  token: z.string().trim().min(20, 'Invalid push token').max(4096, 'Invalid push token'),
  platform: z.enum(PUSH_PLATFORMS),
});

const removePushTokenSchema = z.object({
  token: z.string().trim().min(20, 'Invalid push token').max(4096, 'Invalid push token'),
});

export const pushRoutes = new Hono<AppEnv>()
  .use('*', authMiddleware)
  .post('/', validate('json', registerPushTokenSchema), async (c) => {
    const { token, platform } = c.req.valid('json');
    await new PushTokenRepository(c.env.DB).upsert(
      c.get('authUser').id,
      token,
      platform
    );
    return c.json({ registered: true }, 200);
  })
  .delete('/', validate('json', removePushTokenSchema), async (c) => {
    const { token } = c.req.valid('json');
    await new PushTokenRepository(c.env.DB).deleteForUser(c.get('authUser').id, token);
    return c.json({ removed: true }, 200);
  });
