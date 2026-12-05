import type { D1DatabaseBinding } from '../types/env';

export const PUSH_PLATFORMS = ['android', 'ios'] as const;
export type PushPlatform = (typeof PUSH_PLATFORMS)[number];

export interface PushTokenRow {
  token: string;
  platform: PushPlatform;
}

const MAX_TOKENS_PER_USER = 10;

export class PushTokenRepository {
  constructor(private readonly db: D1DatabaseBinding) {}

  async upsert(userId: string, token: string, platform: PushPlatform): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO push_tokens (id, user_id, token, platform)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(token) DO UPDATE SET
           user_id = excluded.user_id,
           platform = excluded.platform,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
      )
      .bind(crypto.randomUUID(), userId, token, platform)
      .run();

    // Keep per-user device token rows bounded
    await this.db
      .prepare(
        `DELETE FROM push_tokens
         WHERE user_id = ?
           AND id NOT IN (
             SELECT id FROM push_tokens
             WHERE user_id = ?
             ORDER BY updated_at DESC
             LIMIT ?
           )`
      )
      .bind(userId, userId, MAX_TOKENS_PER_USER)
      .run();
  }

  async deleteForUser(userId: string, token: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM push_tokens WHERE user_id = ? AND token = ?')
      .bind(userId, token)
      .run();
  }

  async deleteAllForUser(userId: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM push_tokens WHERE user_id = ?')
      .bind(userId)
      .run();
  }

  async deleteTokens(tokens: string[]): Promise<void> {
    if (tokens.length === 0) return;
    const placeholders = tokens.map(() => '?').join(', ');
    await this.db
      .prepare(`DELETE FROM push_tokens WHERE token IN (${placeholders})`)
      .bind(...tokens)
      .run();
  }

  async listForUser(userId: string): Promise<PushTokenRow[]> {
    const result = await this.db
      .prepare(
        `SELECT token, platform
         FROM push_tokens
         WHERE user_id = ?
         ORDER BY updated_at DESC
         LIMIT ?`
      )
      .bind(userId, MAX_TOKENS_PER_USER)
      .all<PushTokenRow>();

    return result.results ?? [];
  }
}
