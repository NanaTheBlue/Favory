import type { HealthState } from '../../hooks/useHealth';
import { API_TARGET_LABEL } from '../../services/client';
import { HealthBadge } from '../ui/HealthBadge';
import styles from './Header.module.css';

interface HeaderProps {
  health: HealthState;
  onRefreshHealth: () => void;
}

export function Header({ health, onRefreshHealth }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div>
        <h1 className={styles.title}>Favory</h1>
        <p className={styles.subtitle}>
          React on Cloudflare Pages → Hono API on Workers + D1 SQLite
        </p>
        <p className={styles.meta}>
          API target: <code>{API_TARGET_LABEL}</code>
        </p>
      </div>

      <HealthBadge status={health} onRetry={onRefreshHealth} />
    </header>
  );
}
