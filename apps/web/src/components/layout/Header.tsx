import type { User } from '@favory/api';
import type { HealthState } from '../../hooks/useHealth';
import { HealthBadge } from '../ui/HealthBadge';
import { PixelIcon } from '../ui/PixelIcon';
import styles from './Header.module.css';

interface HeaderProps {
  user: User | null;
  health: HealthState;
  onRefreshHealth: () => void;
  onLogout: () => void;
}

export function Header({
  user,
  health,
  onRefreshHealth,
  onLogout,
}: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.brandGroup}>
        <span className={styles.logoTile} aria-hidden="true">
          <PixelIcon name="heart" size={20} />
        </span>
        <div className={styles.brandText}>
          <h1 className={styles.title}>FAVORY</h1>
          <span className={styles.editionTag}>CO-OP POCKET</span>
        </div>
      </div>

      <div className={styles.rightGroup}>
        <HealthBadge status={health} onRetry={onRefreshHealth} />
        {user && (
          <>
            <span className={styles.userChip}>
              <span className={styles.playerTag}>P1</span>
              <span>{user.displayName}</span>
            </span>
            <button type="button" className={styles.signOut} onClick={onLogout}>
              EXIT
            </button>
          </>
        )}
      </div>
    </header>
  );
}
