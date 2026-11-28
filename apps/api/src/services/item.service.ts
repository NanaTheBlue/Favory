import { BadRequestError, InternalError, NotFoundError } from '../errors/app-error';
import type { ItemRepository } from '../repositories/item.repository';
import type { CreateItemInput, Item, UpdateItemInput } from '../types/item';

export class ItemService {
  constructor(private readonly itemRepo: ItemRepository) {}

  listItems(): Promise<Item[]> {
    return this.itemRepo.findAll();
  }

  async getItem(id: number): Promise<Item> {
    const item = await this.itemRepo.findById(id);
    if (!item) {
      throw new NotFoundError(`Item #${id} not found`, 'ITEM_NOT_FOUND');
    }
    return item;
  }

  async createItem(input: CreateItemInput): Promise<Item> {
    const title = input.title.trim();
    if (!title) {
      throw new BadRequestError('Title is required', 'INVALID_TITLE');
    }

    const created = await this.itemRepo.create({
      title,
      notes: input.notes.trim(),
    });

    if (!created) {
      throw new InternalError('Failed to create item', 'ITEM_CREATE_FAILED');
    }

    return created;
  }

  async updateItem(id: number, input: UpdateItemInput): Promise<Item> {
    const patch: UpdateItemInput = {};

    if (input.title !== undefined) {
      const trimmedTitle = input.title.trim();
      if (!trimmedTitle) {
        throw new BadRequestError('Title cannot be empty', 'INVALID_TITLE');
      }
      patch.title = trimmedTitle;
    }

    if (input.notes !== undefined) {
      patch.notes = input.notes.trim();
    }

    if (input.isFavorite !== undefined) {
      patch.isFavorite = input.isFavorite;
    }

    if (Object.keys(patch).length === 0) {
      throw new BadRequestError('At least one field must be provided', 'EMPTY_UPDATE');
    }

    const updated = await this.itemRepo.update(id, patch);
    if (!updated) {
      throw new NotFoundError(`Item #${id} not found`, 'ITEM_NOT_FOUND');
    }

    return updated;
  }

  async deleteItem(id: number): Promise<number> {
    const deleted = await this.itemRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Item #${id} not found`, 'ITEM_NOT_FOUND');
    }
    return id;
  }
}
