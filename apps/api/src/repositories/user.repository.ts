import type { UserRow } from '../types/auth';
import type { D1DatabaseBinding } from '../types/env';

export interface CreateUserRecord {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  onboardingCompleted: boolean;
}

const USER_COLUMNS =
  'id, email, display_name, password_hash, token_version, onboarding_completed, created_at, updated_at';

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}

export class UserRepository {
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
          `INSERT INTO users (id, email, display_name, password_hash, onboarding_completed)
           VALUES (?, ?, ?, ?, ?)
           RETURNING ${USER_COLUMNS}`
        )
        .bind(
          record.id,
          record.email,
          record.displayName,
          record.passwordHash,
          record.onboardingCompleted ? 1 : 0
        )
        .first<UserRow>();
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return null;
      }
      throw err;
    }
  }

  updateDisplayName(id: string, displayName: string): Promise<UserRow | null> {
    return this.db
      .prepare(
        `UPDATE users
         SET display_name = ?,
             onboarding_completed = 1,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?
         RETURNING ${USER_COLUMNS}`
      )
      .bind(displayName, id)
      .first<UserRow>();
  }

  async updatePassword(id: string, passwordHash: string): Promise<boolean> {
    const result = await this.db
      .prepare(
        `UPDATE users
         SET password_hash = ?,
             token_version = token_version + 1,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(passwordHash, id)
      .run();

    return (result.meta.changes ?? 0) > 0;
  }

  async incrementTokenVersion(id: string): Promise<void> {
    await this.db
      .prepare(
        `UPDATE users
         SET token_version = token_version + 1,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(id)
      .run();
  }

  async replacePasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresAt: string,
    nowIso: string,
    cooldownSinceIso: string
  ): Promise<boolean> {
    const recent = await this.db
      .prepare(
        `SELECT 1 AS ok FROM password_reset_tokens
         WHERE user_id = ? AND used_at IS NULL AND created_at > ?
         LIMIT 1`
      )
      .bind(userId, cooldownSinceIso)
      .first<{ ok: number }>();
    if (recent?.ok === 1) return false;

    await this.db
      .prepare(
        `DELETE FROM password_reset_tokens
         WHERE user_id = ? AND (used_at IS NULL OR expires_at <= ?)`
      )
      .bind(userId, nowIso)
      .run();

    const result = await this.db
      .prepare(
        `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
         SELECT ?, ?, ?, ?
         WHERE NOT EXISTS (
           SELECT 1 FROM password_reset_tokens
           WHERE user_id = ? AND used_at IS NULL AND created_at > ?
         )`
      )
      .bind(
        crypto.randomUUID(),
        userId,
        tokenHash,
        expiresAt,
        userId,
        cooldownSinceIso
      )
      .run();

    return (result.meta.changes ?? 0) > 0;
  }

  async claimPasswordResetToken(
    tokenHash: string,
    nowIso: string
  ): Promise<string | null> {
    const row = await this.db
      .prepare(
        `UPDATE password_reset_tokens
         SET used_at = ?
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
         RETURNING user_id`
      )
      .bind(nowIso, tokenHash, nowIso)
      .first<{ user_id: string }>();

    return row?.user_id ?? null;
  }

  async deletePasswordResetTokens(userId: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM password_reset_tokens WHERE user_id = ?')
      .bind(userId)
      .run();
  }
}
