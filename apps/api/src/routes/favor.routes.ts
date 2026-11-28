import { Hono } from 'hono';
import { z } from 'zod';
import { BadRequestError } from '../errors/app-error';
import { authMiddleware } from '../middleware/auth.middleware';
import { D1FavorRepository } from '../repositories/favor.repository';
import { D1PartnerRepository } from '../repositories/partner.repository';
import { FavorService } from '../services/favor.service';
import type { D1DatabaseBinding } from '../types/cloudflare';
import type { AppEnv } from '../types/env';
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
  return new FavorService(new D1FavorRepository(db), new D1PartnerRepository(db));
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
    const authUser = c.get('authUser');
    const { partnerId } = c.req.valid('query');
    const favors = await createFavorService(c.env.DB).listFavors(
      authUser.id,
      partnerId
    );
    c.header('Cache-Control', 'no-store');
    return c.json({ favors });
  })
  .post('/', validate('json', addFavorSchema), async (c) => {
    const authUser = c.get('authUser');
    const payload = c.req.valid('json');
    const idempotencyKey = parseOptionalIdempotencyKey(c.req.header('Idempotency-Key'));

    const result = await createFavorService(c.env.DB).addFavor(authUser.id, {
      ...payload,
      idempotencyKey,
    });

    c.header('Cache-Control', 'no-store');
    if (result.replayed) {
      c.header('Idempotency-Replayed', 'true');
      return c.json({ favor: result.favor }, 200);
    }

    return c.json({ favor: result.favor }, 201);
  })
  .patch(
    '/:id/status',
    validate('param', favorIdParamSchema),
    validate('json', updateFavorStatusSchema),
    async (c) => {
      const authUser = c.get('authUser');
      const { id } = c.req.valid('param');
      const { status } = c.req.valid('json');
      const favor = await createFavorService(c.env.DB).updateFavorStatus(
        authUser.id,
        id,
        status
      );
      c.header('Cache-Control', 'no-store');
      return c.json({ favor });
    }
  );
