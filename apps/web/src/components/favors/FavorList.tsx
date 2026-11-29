import type { Favor, Partner, UpdatableFavorStatus } from '@favory/api';
import { PixelIcon } from '../ui/PixelIcon';
import { FavorCard } from './FavorCard';
import styles from './FavorList.module.css';

interface FavorListProps {
  favors: Favor[];
  partners: Partner[];
  currentUserId: string;
  filterPartnerId: string;
  loading: boolean;
  pendingFavorId: string | null;
  onSelectFilterPartner: (partnerId: string) => void;
  onUpdateStatus: (favorId: string, status: UpdatableFavorStatus) => Promise<boolean>;
}

export function FavorList({
  favors,
  partners,
  currentUserId,
  filterPartnerId,
  loading,
  pendingFavorId,
  onSelectFilterPartner,
  onUpdateStatus,
}: FavorListProps) {
  const pendingCount = favors.filter((f) => f.status === 'pending').length;
  const acceptedCount = favors.filter((f) => f.status === 'accepted').length;
  const completedCount = favors.filter((f) => f.status === 'completed').length;

  return (
    <div className={styles.stack}>
      <div className={styles.scoreboard} aria-label="Favor summary">
        <div className={styles.scoreTile}>
          <span className={styles.scoreValue}>{pendingCount}</span>
          <span className={styles.scoreLabel}>WAITING</span>
        </div>
        <div className={styles.scoreTile}>
          <span className={styles.scoreValue}>{acceptedCount}</span>
          <span className={styles.scoreLabel}>ACTIVE</span>
        </div>
        <div className={styles.scoreTile}>
          <span className={styles.scoreValue}>{completedCount}</span>
          <span className={styles.scoreLabel}>DONE ♥</span>
        </div>
      </div>

      {partners.length > 1 && (
        <div className={styles.filterRow} role="group" aria-label="Filter by partner">
          <button
            type="button"
            className={`${styles.filterPill} ${!filterPartnerId ? styles.filterActive : ''}`}
            onClick={() => onSelectFilterPartner('')}
          >
            ALL
          </button>
          {partners.map((partner) => (
            <button
              key={partner.id}
              type="button"
              className={`${styles.filterPill} ${
                filterPartnerId === partner.id ? styles.filterActive : ''
              }`}
              onClick={() => onSelectFilterPartner(partner.id)}
            >
              {partner.displayName}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className={styles.emptyWrap}>
          <p className={styles.emptyTitle}>LOADING QUEST BOARD...</p>
        </div>
      ) : favors.length === 0 ? (
        <div className={styles.emptyWrap}>
          <PixelIcon name="sparkle" size={32} />
          <p className={styles.emptyTitle}>QUEST BOARD EMPTY</p>
          <p className={styles.empty}>
            Send your first favor request or sweet surprise from the composer!
          </p>
        </div>
      ) : (
        <ul className={styles.list}>
          {favors.map((favor) => (
            <FavorCard
              key={favor.id}
              favor={favor}
              currentUserId={currentUserId}
              busy={pendingFavorId === favor.id}
              onUpdateStatus={onUpdateStatus}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
