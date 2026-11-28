import type { UserRow } from '../types/auth';
import type { D1DatabaseBinding } from '../types/cloudflare';

export interface CreateUserRecord {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRow | null>;
  findById(id: string): Promise<UserRow | null>;
  create(record: CreateUserRecord): Promise<UserRow | null>;
}

const USER_COLUMNS = 'id, email, display_name, password_hash, created_at, updated_at';

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}

export class D1UserRepository implements UserRepository {
  constructor(private readonly db: D1DatabaseBinding) {}

  findByEmail(email: string): Promise<UserRow | null> {
    return this.db
      .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE email = ?`)
      .bind(email)
      .first<UserRow>();
  }

  findById(id: string): Promise<UserRow | null> {
    return this.db
      .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`)
      .bind(id)
      .first<UserRow>();
  }

  async create(record: CreateUserRecord): Promise<UserRow | null> {
    try {
      return await this.db
        .prepare(
          `INSERT INTO users (id, email, display_name, password_hash)
           VALUES (?, ?, ?, ?)
           RETURNING ${USER_COLUMNS}`
        )
        .bind(record.id, record.email, record.displayName, record.passwordHash)
        .first<UserRow>();
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return null;
      }
      throw err;
    }
  }
}
