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
        className={`${styles.tab} ${activeTab === 'favors' ? styles.active : ''}`}
        aria-current={activeTab === 'favors' ? 'page' : undefined}
        onClick={() => onSelectTab('favors')}
      >
        <PixelIcon name="heart" size={16} />
        <span>FAVORS</span>
      </button>

      <button
        type="button"
        className={`${styles.tab} ${activeTab === 'partners' ? styles.active : ''}`}
        aria-current={activeTab === 'partners' ? 'page' : undefined}
        onClick={() => onSelectTab('partners')}
      >
        <PixelIcon name="letter" size={16} />
        <span>PARTNERS</span>
        <span className={styles.count}>{partnerCount}</span>
      </button>
    </nav>
  );
}
