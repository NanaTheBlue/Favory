import type { HealthRepository } from '../repositories/health.repository';
import type { HealthReport } from '../types/item';

export class HealthService {
  constructor(private readonly healthRepo: HealthRepository) {}

  async checkHealth(): Promise<HealthReport> {
    try {
      const ok = await this.healthRepo.ping();
      return {
        status: ok ? 'ok' : 'error',
        database: ok ? 'connected' : 'unreachable',
        timestamp: new Date().toISOString(),
      };
    } catch {
      return {
        status: 'error',
        database: 'unreachable',
        timestamp: new Date().toISOString(),
      };
    }
  }
}
