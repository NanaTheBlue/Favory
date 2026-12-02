import { InternalError } from '../errors/app-error';
import type { D1DatabaseBinding } from '../types/cloudflare';
import {
  mapFavorRow,
  type CreateFavorRecord,
  type Favor,
  type FavorRow,
  type FavorStatus,
} from '../types/favor';

export interface FavorRepository {
  findById(id: string): Promise<Favor | null>;
  findByIdempotencyKey(createdById: string, idempotencyKey: string): Promise<Favor | null>;
  listForUser(userId: string, partnerId?: string): Promise<Favor[]>;
  create(record: CreateFavorRecord): Promise<{ favor: Favor; created: boolean }>;
  updateStatus(id: string, status: FavorStatus): Promise<Favor | null>;
  cancelOpenFavorsBetween(user1Id: string, user2Id: string): Promise<number>;
}

const SELECT_FAVOR_QUERY = `
  SELECT
    f.id,
    f.created_by_id,
    f.requester_id,
    req.display_name AS requester_name,
    f.recipient_id,
    rec.display_name AS recipient_name,
    f.title,
    f.description,
    f.category,
    f.status,
    f.due_at,
    f.idempotency_key,
    f.created_at,
    f.updated_at
  FROM favors f
  JOIN users req ON req.id = f.requester_id
  JOIN users rec ON rec.id = f.recipient_id
`;

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}

export class D1FavorRepository implements FavorRepository {
  constructor(private readonly db: D1DatabaseBinding) {}

  async findById(id: string): Promise<Favor | null> {
    const row = await this.db
      .prepare(`${SELECT_FAVOR_QUERY} WHERE f.id = ?`)
      .bind(id)
      .first<FavorRow>();

    return row ? mapFavorRow(row) : null;
  }

  async findByIdempotencyKey(
    createdById: string,
    idempotencyKey: string
  ): Promise<Favor | null> {
    const row = await this.db
      .prepare(
        `${SELECT_FAVOR_QUERY} WHERE f.created_by_id = ? AND f.idempotency_key = ?`
      )
      .bind(createdById, idempotencyKey)
      .first<FavorRow>();

    return row ? mapFavorRow(row) : null;
  }

  async listForUser(userId: string, partnerId?: string): Promise<Favor[]> {
    const stmt = partnerId
      ? this.db
          .prepare(
            `${SELECT_FAVOR_QUERY}
             WHERE (f.requester_id = ? AND f.recipient_id = ?)
                OR (f.requester_id = ? AND f.recipient_id = ?)
             ORDER BY f.created_at DESC
             LIMIT 200`
          )
          .bind(userId, partnerId, partnerId, userId)
      : this.db
          .prepare(
            `${SELECT_FAVOR_QUERY}
             WHERE f.requester_id = ? OR f.recipient_id = ?
             ORDER BY f.created_at DESC
             LIMIT 200`
          )
          .bind(userId, userId);

    const { results } = await stmt.all<FavorRow>();
    return (results ?? []).map(mapFavorRow);
  }

  async create(record: CreateFavorRecord): Promise<{ favor: Favor; created: boolean }> {
    try {
      await this.db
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
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
        .run();

      const favor = await this.findById(record.id);
      if (!favor) {
        throw new InternalError('Failed to persist favor', 'FAVOR_CREATE_FAILED');
      }

      return { favor, created: true };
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

  async updateStatus(id: string, status: FavorStatus): Promise<Favor | null> {
    const result = await this.db
      .prepare(
        `UPDATE favors
         SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(status, id)
      .run();

    if ((result.meta.changes ?? 0) === 0) {
      return null;
    }

    return this.findById(id);
  }

  async cancelOpenFavorsBetween(user1Id: string, user2Id: string): Promise<number> {
    const result = await this.db
      .prepare(
        `UPDATE favors
         SET status = 'cancelled', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE status IN ('pending', 'accepted')
           AND (
             (requester_id = ? AND recipient_id = ?)
             OR (requester_id = ? AND recipient_id = ?)
           )`
      )
      .bind(user1Id, user2Id, user2Id, user1Id)
      .run();

    return result.meta.changes ?? 0;
  }
}
