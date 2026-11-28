export interface HealthRepository {
  ping(): Promise<boolean>;
}

export class D1HealthRepository implements HealthRepository {
  constructor(private readonly db: D1Database) {}

  async ping(): Promise<boolean> {
    const row = await this.db.prepare('SELECT 1 AS ok').first<{ ok: number }>();
    return row?.ok === 1;
  }
}
