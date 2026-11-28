import { Hono } from 'hono';
import { z } from 'zod';
import { D1ItemRepository } from '../repositories/item.repository';
import { ItemService } from '../services/item.service';
import type { D1DatabaseBinding } from '../types/cloudflare';
import type { AppEnv } from '../types/env';
import { validate } from './validate';

const idParamSchema = z.object({
  id: z.coerce.number().int().positive('Item id must be a positive integer'),
});

const createItemSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  notes: z.string().trim().max(2000).optional().default(''),
});

const updateItemSchema = z
  .object({
    title: z.string().trim().min(1, 'Title cannot be empty').max(120).optional(),
    notes: z.string().trim().max(2000).optional(),
    isFavorite: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.notes !== undefined ||
      value.isFavorite !== undefined,
    { message: 'At least one field must be provided' }
  );

function createItemService(db: D1DatabaseBinding): ItemService {
  return new ItemService(new D1ItemRepository(db));
}

export const itemRoutes = new Hono<AppEnv>()
  .get('/', async (c) => {
    const items = await createItemService(c.env.DB).listItems();
    return c.json({ items });
  })
  .get('/:id', validate('param', idParamSchema), async (c) => {
    const { id } = c.req.valid('param');
    const item = await createItemService(c.env.DB).getItem(id);
    return c.json({ item });
  })
  .post('/', validate('json', createItemSchema), async (c) => {
    const payload = c.req.valid('json');
    const item = await createItemService(c.env.DB).createItem(payload);
    return c.json({ item }, 201);
  })
  .patch(
    '/:id',
    validate('param', idParamSchema),
    validate('json', updateItemSchema),
    async (c) => {
      const { id } = c.req.valid('param');
      const payload = c.req.valid('json');
      const item = await createItemService(c.env.DB).updateItem(id, payload);
      return c.json({ item });
    }
  )
  .delete('/:id', validate('param', idParamSchema), async (c) => {
    const { id } = c.req.valid('param');
    const deletedId = await createItemService(c.env.DB).deleteItem(id);
    return c.json({ deletedId });
  });
