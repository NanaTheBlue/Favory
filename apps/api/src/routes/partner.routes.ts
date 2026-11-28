import { Hono } from 'hono';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.middleware';
import { D1PartnerRepository } from '../repositories/partner.repository';
import { PartnerService } from '../services/partner.service';
import type { D1DatabaseBinding } from '../types/cloudflare';
import type { AppEnv } from '../types/env';
import { validate } from './validate';

const inviteCodeParamSchema = z.object({
  code: z
    .string()
    .trim()
    .min(8, 'Invalid invite code')
    .max(64, 'Invalid invite code')
    .regex(/^[A-Za-z0-9_-]+$/, 'Invalid invite code format'),
});

function createPartnerService(db: D1DatabaseBinding): PartnerService {
  return new PartnerService(new D1PartnerRepository(db));
}

export const inviteRoutes = new Hono<AppEnv>()
  .get('/:code', validate('param', inviteCodeParamSchema), async (c) => {
    const { code } = c.req.valid('param');
    const invite = await createPartnerService(c.env.DB).getInvitePreview(code);
    c.header('Cache-Control', 'no-store');
    return c.json({ invite });
  })
  .post('/', authMiddleware, async (c) => {
    const authUser = c.get('authUser');
    const invite = await createPartnerService(c.env.DB).createInvite(authUser.id);
    c.header('Cache-Control', 'no-store');
    return c.json({ invite }, 201);
  })
  .post(
    '/:code/accept',
    authMiddleware,
    validate('param', inviteCodeParamSchema),
    async (c) => {
      const authUser = c.get('authUser');
      const { code } = c.req.valid('param');
      const result = await createPartnerService(c.env.DB).acceptInvite(
        authUser.id,
        code
      );
      c.header('Cache-Control', 'no-store');
      return c.json(result, result.alreadyPaired ? 200 : 201);
    }
  );

export const partnerRoutes = new Hono<AppEnv>()
  .use('*', authMiddleware)
  .get('/', async (c) => {
    const authUser = c.get('authUser');
    const overview = await createPartnerService(c.env.DB).getOverview(authUser.id);
    c.header('Cache-Control', 'no-store');
    return c.json(overview);
  });
