import { Hono } from 'hono';
import { z } from 'zod';
import { BadRequestError } from '../errors/app-error';
import { authMiddleware } from '../middleware/auth.middleware';
import { FavorRepository } from '../repositories/favor.repository';
import { PartnerRepository } from '../repositories/partner.repository';
import { PushTokenRepository } from '../repositories/push-token.repository';
import { FavorService } from '../services/favor.service';
import { PushService, scheduleBackgroundTask } from '../services/push.service';
import type { AppEnv, D1DatabaseBinding } from '../types/env';
import {
  FAVOR_CATEGORIES,
  FAVOR_ROLES,
  UPDATABLE_FAVOR_STATUSES,
} from '../types/favor';
import { validate } from './validate';

const idempotencyKeySchema = z
  .string()
  .trim()
  .min(1, 'Idempotency-Key header cannot be empty')
  .max(128, 'Idempotency-Key header cannot exceed 128 characters');

const listFavorsQuerySchema = z.object({
  partnerId: z.string().trim().min(1).max(128).optional(),
});

const favorIdParamSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

const addFavorSchema = z.object({
  partnerId: z.string().trim().min(1, 'partnerId is required').max(128),
  role: z.enum(FAVOR_ROLES).optional().default('request'),
  title: z.string().trim().min(1, 'title is required').max(120),
  description: z.string().trim().max(1000).optional().default(''),
  category: z.enum(FAVOR_CATEGORIES).optional().default('general'),
  dueAt: z.iso.datetime({ offset: true }).optional(),
});

const updateFavorStatusSchema = z.object({
  status: z.enum(UPDATABLE_FAVOR_STATUSES),
});

function createFavorService(db: D1DatabaseBinding): FavorService {
  return new FavorService(new FavorRepository(db), new PartnerRepository(db));
}

function parseOptionalIdempotencyKey(rawHeader: string | undefined): string | undefined {
  if (rawHeader === undefined) return undefined;
  const parsed = idempotencyKeySchema.safeParse(rawHeader);
  if (!parsed.success) {
    throw new BadRequestError(
      parsed.error.issues[0]?.message ?? 'Invalid Idempotency-Key header',
      'INVALID_IDEMPOTENCY_KEY'
    );
  }
  return parsed.data;
}

export const favorRoutes = new Hono<AppEnv>()
  .use('*', authMiddleware)
  .get('/', validate('query', listFavorsQuerySchema), async (c) => {
    const favors = await createFavorService(c.env.DB).listFavors(
      c.get('authUser').id,
      c.req.valid('query').partnerId
    );
    return c.json({ favors });
  })
  .post('/', validate('json', addFavorSchema), async (c) => {
    const actorUserId = c.get('authUser').id;
    const result = await createFavorService(c.env.DB).addFavor(actorUserId, {
      ...c.req.valid('json'),
      idempotencyKey: parseOptionalIdempotencyKey(c.req.header('Idempotency-Key')),
    });

    if (result.replayed) {
      c.header('Idempotency-Replayed', 'true');
      return c.json({ favor: result.favor }, 200);
    }

    const pushService = new PushService(new PushTokenRepository(c.env.DB), c.env);
    scheduleBackgroundTask(c, pushService.notifyFavorCreated(result.favor, actorUserId));
    return c.json({ favor: result.favor }, 201);
  })
  .patch(
    '/:id/status',
    validate('param', favorIdParamSchema),
    validate('json', updateFavorStatusSchema),
    async (c) => {
      const actorUserId = c.get('authUser').id;
      const favor = await createFavorService(c.env.DB).updateFavorStatus(
        actorUserId,
        c.req.valid('param').id,
        c.req.valid('json').status
      );

      const pushService = new PushService(new PushTokenRepository(c.env.DB), c.env);
      scheduleBackgroundTask(
        c,
        pushService.notifyFavorStatusChanged(favor, actorUserId)
      );
      return c.json({ favor });
    }
  );
