import { Hono } from 'hono';
import { z } from 'zod';
import { BadRequestError } from '../errors/app-error';
import { authMiddleware } from '../middleware/auth.middleware';
import { favorCreateRateLimitMiddleware } from '../middleware/rate-limit.middleware';
import { D1FavorRepository } from '../repositories/favor.repository';
import { FavorService } from '../services/favor.service';
import type { AppEnv } from '../types/env';
import { FAVOR_CATEGORIES, FAVOR_ROLES } from '../types/favor';
import { validate } from './validate';

const idempotencyKeySchema = z
  .string()
  .trim()
  .min(1, 'Idempotency-Key header cannot be empty')
  .max(128, 'Idempotency-Key header cannot exceed 128 characters');

const addFavorSchema = z.object({
  partnerId: z.string().trim().min(1, 'partnerId is required').max(128),
  role: z.enum(FAVOR_ROLES).optional().default('request'),
  title: z.string().trim().min(1, 'title is required').max(120),
  description: z.string().trim().max(1000).optional().default(''),
  category: z.enum(FAVOR_CATEGORIES).optional().default('general'),
  dueAt: z.iso.datetime({ offset: true }).optional(),
});

function createFavorService(db: D1Database): FavorService {
  return new FavorService(new D1FavorRepository(db));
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
  .post('/', favorCreateRateLimitMiddleware, validate('json', addFavorSchema), async (c) => {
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
  });
