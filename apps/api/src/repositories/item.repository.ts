import type { D1DatabaseBinding } from '../types/cloudflare';
import {
  mapItemRow,
  type CreateItemInput,
  type Item,
  type ItemRow,
  type UpdateItemInput,
} from '../types/item';

export interface ItemRepository {
  findAll(): Promise<Item[]>;
  findById(id: number): Promise<Item | null>;
  create(input: CreateItemInput): Promise<Item | null>;
  update(id: number, input: UpdateItemInput): Promise<Item | null>;
  delete(id: number): Promise<boolean>;
}

const ITEM_COLUMNS = 'id, title, notes, is_favorite, created_at, updated_at';

export class D1ItemRepository implements ItemRepository {
  constructor(private readonly db: D1DatabaseBinding) {}

  async findAll(): Promise<Item[]> {
    const { results } = await this.db
      .prepare(`SELECT ${ITEM_COLUMNS} FROM items ORDER BY is_favorite DESC, id DESC`)
      .all<ItemRow>();

    return (results ?? []).map(mapItemRow);
  }

  async findById(id: number): Promise<Item | null> {
    const row = await this.db
      .prepare(`SELECT ${ITEM_COLUMNS} FROM items WHERE id = ?`)
      .bind(id)
      .first<ItemRow>();

    return row ? mapItemRow(row) : null;
  }

  async create(input: CreateItemInput): Promise<Item | null> {
    const row = await this.db
      .prepare(
        `INSERT INTO items (title, notes) VALUES (?, ?) RETURNING ${ITEM_COLUMNS}`
      )
      .bind(input.title, input.notes)
      .first<ItemRow>();

    return row ? mapItemRow(row) : null;
  }

  async update(id: number, input: UpdateItemInput): Promise<Item | null> {
    const assignments: string[] = [];
    const values: unknown[] = [];

    if (input.title !== undefined) {
      assignments.push('title = ?');
      values.push(input.title);
    }
    if (input.notes !== undefined) {
      assignments.push('notes = ?');
      values.push(input.notes);
    }
    if (input.isFavorite !== undefined) {
      assignments.push('is_favorite = ?');
      values.push(input.isFavorite ? 1 : 0);
    }

    if (assignments.length === 0) {
      return this.findById(id);
    }

    assignments.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
    values.push(id);

    const row = await this.db
      .prepare(
        `UPDATE items SET ${assignments.join(', ')} WHERE id = ? RETURNING ${ITEM_COLUMNS}`
      )
      .bind(...values)
      .first<ItemRow>();

    return row ? mapItemRow(row) : null;
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.prepare('DELETE FROM items WHERE id = ?').bind(id).run();
    return (result.meta.changes ?? 0) > 0;
  }
}
