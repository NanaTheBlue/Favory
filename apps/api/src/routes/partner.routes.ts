import { Hono } from 'hono';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.middleware';
import { FavorRepository } from '../repositories/favor.repository';
import { PartnerRepository } from '../repositories/partner.repository';
import { PushTokenRepository } from '../repositories/push-token.repository';
import { UserRepository } from '../repositories/user.repository';
import { PartnerService } from '../services/partner.service';
import { PushService, scheduleBackgroundTask } from '../services/push.service';
import type { AppEnv, D1DatabaseBinding } from '../types/env';
import { validate } from './validate';

const inviteCodeParamSchema = z.object({
  code: z
    .string()
    .trim()
    .min(8, 'Invalid invite code')
    .max(64, 'Invalid invite code')
    .regex(/^[A-Za-z0-9_-]+$/, 'Invalid invite code format'),
});

const idParamSchema = z.object({
  id: z.string().trim().min(1, 'Invalid ID').max(128, 'Invalid ID'),
});

const partnerIdParamSchema = z.object({
  partnerId: z.string().trim().min(1, 'Invalid partner ID').max(128, 'Invalid partner ID'),
});

function createPartnerService(db: D1DatabaseBinding): PartnerService {
  return new PartnerService(new PartnerRepository(db), new FavorRepository(db));
}

export const inviteRoutes = new Hono<AppEnv>()
  .get('/:code', validate('param', inviteCodeParamSchema), async (c) => {
    const { code } = c.req.valid('param');
    const invite = await createPartnerService(c.env.DB).getInvitePreview(code);
    return c.json({ invite });
  })
  .post('/', authMiddleware, async (c) => {
    const invite = await createPartnerService(c.env.DB).createInvite(
      c.get('authUser').id
    );
    return c.json({ invite }, 201);
  })
  .post(
    '/:code/accept',
    authMiddleware,
    validate('param', inviteCodeParamSchema),
    async (c) => {
      const actorUserId = c.get('authUser').id;
      const result = await createPartnerService(c.env.DB).acceptInvite(
        actorUserId,
        c.req.valid('param').code
      );

      if (!result.alreadyPaired) {
        const pushService = new PushService(new PushTokenRepository(c.env.DB), c.env);
        const userRepo = new UserRepository(c.env.DB);
        scheduleBackgroundTask(
          c,
          (async () => {
            const actor = await userRepo.findById(actorUserId);
            await pushService.notifyInviteAccepted(
              result.partner.id,
              actor?.display_name ?? 'Your partner'
            );
          })()
        );
      }

      return c.json(result, result.alreadyPaired ? 200 : 201);
    }
  )
  .delete('/:id', authMiddleware, validate('param', idParamSchema), async (c) => {
    const result = await createPartnerService(c.env.DB).revokeInvite(
      c.get('authUser').id,
      c.req.valid('param').id
    );
    return c.json(result);
  });

export const partnerRoutes = new Hono<AppEnv>()
  .use('*', authMiddleware)
  .get('/', async (c) =>
    c.json(await createPartnerService(c.env.DB).getOverview(c.get('authUser').id))
  )
  .delete(
    '/:partnerId',
    validate('param', partnerIdParamSchema),
    async (c) =>
      c.json(
        await createPartnerService(c.env.DB).removePartner(
          c.get('authUser').id,
          c.req.valid('param').partnerId
        )
      )
  );
