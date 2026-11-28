import type { HealthReport } from '@favory/api';
import { api, throwApiError } from './client';

export async function fetchHealth(): Promise<HealthReport> {
  const res = await api.api.health.$get();
  if (!res.ok) return throwApiError(res, 'Worker health check failed');
  return res.json();
}
