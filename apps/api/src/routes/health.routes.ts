import { Hono } from 'hono';
import { D1HealthRepository } from '../repositories/health.repository';
import { HealthService } from '../services/health.service';
import type { D1DatabaseBinding } from '../types/cloudflare';
import type { AppEnv } from '../types/env';

function createHealthService(db: D1DatabaseBinding): HealthService {
  return new HealthService(new D1HealthRepository(db));
}

export const healthRoutes = new Hono<AppEnv>().get('/', async (c) => {
  const report = await createHealthService(c.env.DB).checkHealth();
  return c.json(report, report.status === 'ok' ? 200 : 503);
});
