import { PixelIcon } from '../ui/PixelIcon';
import styles from './TabNav.module.css';

export type ActiveTab = 'favors' | 'partners';

interface TabNavProps {
  activeTab: ActiveTab;
  partnerCount: number;
  onSelectTab: (tab: ActiveTab) => void;
}

export function TabNav({ activeTab, partnerCount, onSelectTab }: TabNavProps) {
  return (
    <nav className={styles.nav} aria-label="Main navigation">
      <button
        type="button"
        data-tab="favors"
        className={`${styles.tab} ${activeTab === 'favors' ? styles.active : ''}`}
        aria-current={activeTab === 'favors' ? 'page' : undefined}
        onClick={() => onSelectTab('favors')}
      >
        <span className={styles.shoulderKey} aria-hidden="true">
          L
        </span>
        <PixelIcon name="sparkle" size={16} />
        <span>QUESTS</span>
      </button>

      <button
        type="button"
        data-tab="partners"
        className={`${styles.tab} ${activeTab === 'partners' ? styles.active : ''}`}
        aria-current={activeTab === 'partners' ? 'page' : undefined}
        onClick={() => onSelectTab('partners')}
      >
        <PixelIcon name="letter" size={16} />
        <span>PARTNERS</span>
        <span className={styles.count}>{partnerCount}</span>
        <span className={styles.shoulderKey} aria-hidden="true">
          R
        </span>
      </button>
    </nav>
  );
}
