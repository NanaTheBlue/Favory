import { InternalError } from '../errors/app-error';
import type { D1DatabaseBinding } from '../types/cloudflare';
import {
  mapFavorRow,
  type CreateFavorRecord,
  type Favor,
  type FavorRow,
} from '../types/favor';

export interface FavorRepository {
  findByIdempotencyKey(createdById: string, idempotencyKey: string): Promise<Favor | null>;
  create(record: CreateFavorRecord): Promise<{ favor: Favor; created: boolean }>;
}

const FAVOR_COLUMNS =
  'id, created_by_id, requester_id, recipient_id, title, description, category, status, due_at, idempotency_key, created_at, updated_at';

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}

export class D1FavorRepository implements FavorRepository {
  constructor(private readonly db: D1DatabaseBinding) {}

  async findByIdempotencyKey(
    createdById: string,
    idempotencyKey: string
  ): Promise<Favor | null> {
    const row = await this.db
      .prepare(
        `SELECT ${FAVOR_COLUMNS} FROM favors WHERE created_by_id = ? AND idempotency_key = ?`
      )
      .bind(createdById, idempotencyKey)
      .first<FavorRow>();

    return row ? mapFavorRow(row) : null;
  }

  async create(record: CreateFavorRecord): Promise<{ favor: Favor; created: boolean }> {
    try {
      const row = await this.db
        .prepare(
          `INSERT INTO favors (
            id,
            created_by_id,
            requester_id,
            recipient_id,
            title,
            description,
            category,
            due_at,
            idempotency_key
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${FAVOR_COLUMNS}`
        )
        .bind(
          record.id,
          record.createdById,
          record.requesterId,
          record.recipientId,
          record.title,
          record.description,
          record.category,
          record.dueAt,
          record.idempotencyKey
        )
        .first<FavorRow>();

      if (!row) {
        throw new InternalError('Failed to persist favor', 'FAVOR_CREATE_FAILED');
      }

      return { favor: mapFavorRow(row), created: true };
    } catch (err) {
      if (record.idempotencyKey && isUniqueConstraintError(err)) {
        const existing = await this.findByIdempotencyKey(
          record.createdById,
          record.idempotencyKey
        );
        if (existing) {
          return { favor: existing, created: false };
        }
      }
      throw err;
    }
  }
}
