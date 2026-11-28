import type { HealthState } from '../../hooks/useHealth';
import styles from './HealthBadge.module.css';

interface HealthBadgeProps {
  status: HealthState;
  onRetry?: () => void;
}

const STATUS_LABELS: Record<HealthState, string> = {
  checking: 'Checking Worker & D1...',
  ok: 'Worker + D1 connected',
  error: 'Worker unreachable',
};

export function HealthBadge({ status, onRetry }: HealthBadgeProps) {
  const dotClass =
    status === 'ok'
      ? `${styles.dot} ${styles.ok}`
      : status === 'error'
        ? `${styles.dot} ${styles.error}`
        : styles.dot;

  return (
    <button
      type="button"
      className={styles.badge}
      aria-live="polite"
      onClick={onRetry}
      title="Click to re-check Worker and D1 health"
    >
      <span className={dotClass} aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </button>
  );
}
