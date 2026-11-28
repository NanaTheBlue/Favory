import type { HealthReport } from '@favory/api';
import { api, assertOk } from './client';

export async function fetchHealth(): Promise<HealthReport> {
  const res = await api.api.health.$get();
  await assertOk(res, 'Worker health check failed');
  return res.json();
}
