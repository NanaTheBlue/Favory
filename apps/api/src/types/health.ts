export interface HealthReport {
  status: 'ok' | 'error';
  database: 'connected' | 'unreachable';
  timestamp: string;
}
