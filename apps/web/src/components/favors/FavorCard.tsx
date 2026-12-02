import type { Favor, UpdatableFavorStatus } from '@favory/api';
import { categoryToPixelIcon, PixelIcon } from '../ui/PixelIcon';
import styles from './FavorCard.module.css';

interface FavorCardProps {
  favor: Favor;
  currentUserId: string;
  busy: boolean;
  onUpdateStatus: (favorId: string, status: UpdatableFavorStatus) => Promise<boolean>;
}

function formatDirection(favor: Favor, currentUserId: string): string {
  const isRequester = favor.requesterId === currentUserId;
  const createdAsOffer = favor.createdById === favor.recipientId;

  if (createdAsOffer) {
    return isRequester
      ? `${favor.recipientName} offered you a favor`
      : `You offered a favor to ${favor.requesterName}`;
  }

  return isRequester
    ? `You asked ${favor.recipientName}`
    : `${favor.requesterName} asked you`;
}

export function FavorCard({
  favor,
  currentUserId,
  busy,
  onUpdateStatus,
}: FavorCardProps) {
  const isRequester = favor.requesterId === currentUserId;
  const isRecipient = favor.recipientId === currentUserId;
  const isFinal =
    favor.status === 'completed' ||
    favor.status === 'declined' ||
    favor.status === 'cancelled';

  const statusClass =
    favor.status === 'completed'
      ? `${styles.statusBadge} ${styles.statusCompleted}`
      : favor.status === 'declined' || favor.status === 'cancelled'
        ? `${styles.statusBadge} ${styles.statusNegative}`
        : styles.statusBadge;

  return (
    <li className={styles.card}>
      <div className={styles.topRow}>
        <div className={styles.whoGroup}>
          <span className={styles.iconBox}>
            <PixelIcon name={categoryToPixelIcon(favor.category)} size={18} />
          </span>
          <span className={styles.direction}>
            {formatDirection(favor, currentUserId)}
          </span>
        </div>

        <span className={statusClass}>{favor.status}</span>
      </div>

      <h3 className={styles.title}>{favor.title}</h3>
      {favor.description && (
        <p className={styles.description}>{favor.description}</p>
      )}

      <p className={styles.meta}>
        {favor.dueAt ? `Due ${new Date(favor.dueAt).toLocaleString()} · ` : ''}
        {favor.category.toUpperCase()} · {new Date(favor.createdAt).toLocaleDateString()}
      </p>

      {!isFinal && (
        <div className={styles.actions}>
          {isRecipient && favor.status === 'pending' && (
            <button
              type="button"
              className={`${styles.btn} ${styles.primaryBtn}`}
              disabled={busy}
              onClick={() => void onUpdateStatus(favor.id, 'accepted')}
            >
              ACCEPT ♥
            </button>
          )}

          {favor.status === 'accepted' && (
            <button
              type="button"
              className={styles.btn}
              disabled={busy}
              onClick={() => void onUpdateStatus(favor.id, 'completed')}
            >
              <PixelIcon name="check" size={14} />
              <span>DONE</span>
            </button>
          )}

          {isRecipient && favor.status === 'pending' && (
            <button
              type="button"
              className={`${styles.btn} ${styles.dangerBtn}`}
              disabled={busy}
              onClick={() => void onUpdateStatus(favor.id, 'declined')}
            >
              DECLINE
            </button>
          )}

          {isRequester && (
            <button
              type="button"
              className={`${styles.btn} ${styles.dangerBtn}`}
              disabled={busy}
              onClick={() => void onUpdateStatus(favor.id, 'cancelled')}
            >
              CANCEL
            </button>
          )}
        </div>
      )}
    </li>
  );
}
