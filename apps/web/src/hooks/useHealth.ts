import { useCallback, useEffect, useState } from 'react';
import { fetchHealth } from '../services/health.api';

export type HealthState = 'checking' | 'ok' | 'error';

export function useHealth() {
  const [status, setStatus] = useState<HealthState>('checking');

  const checkHealth = useCallback(async () => {
    setStatus('checking');
    try {
      const report = await fetchHealth();
      setStatus(report.status === 'ok' ? 'ok' : 'error');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchHealth()
      .then((report) => {
        if (!cancelled) {
          setStatus(report.status === 'ok' ? 'ok' : 'error');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { status, checkHealth };
}
