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
      ? `${favor.recipientName} offered you`
      : `You offered ${favor.requesterName}`;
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
  const createdAsOffer = favor.createdById === favor.recipientId;
  const isFinal =
    favor.status === 'completed' ||
    favor.status === 'declined' ||
    favor.status === 'cancelled';

  return (
    <li
      className={styles.card}
      data-kind={createdAsOffer ? 'offer' : 'request'}
      data-category={favor.category}
      data-status={favor.status}
    >
      <div className={styles.topRow}>
        <div className={styles.whoGroup}>
          <span className={styles.iconBox}>
            <PixelIcon name={categoryToPixelIcon(favor.category)} size={17} />
          </span>
          <div className={styles.whoText}>
            <span className={styles.kindTag}>
              {createdAsOffer ? 'OFFER' : 'REQUEST'}
            </span>
            <span className={styles.direction}>
              {formatDirection(favor, currentUserId)}
            </span>
          </div>
        </div>

        <span className={styles.statusBadge}>{favor.status}</span>
      </div>

      <div className={styles.content}>
        <h3 className={styles.title}>{favor.title}</h3>
        {favor.description && (
          <p className={styles.description}>{favor.description}</p>
        )}
      </div>

      <div className={styles.metaRow}>
        <span className={styles.categoryTag}>{favor.category}</span>
        <span className={styles.metaText}>
          {favor.dueAt ? `Due ${new Date(favor.dueAt).toLocaleString()} · ` : ''}
          {new Date(favor.createdAt).toLocaleDateString()}
        </span>
      </div>

      {!isFinal && (
        <div className={styles.actions}>
          {isRecipient && favor.status === 'pending' && (
            <button
              type="button"
              className={`${styles.btn} ${styles.acceptBtn}`}
              disabled={busy}
              onClick={() => void onUpdateStatus(favor.id, 'accepted')}
            >
              ACCEPT ♥
            </button>
          )}

          {favor.status === 'accepted' && (
            <button
              type="button"
              className={`${styles.btn} ${styles.doneBtn}`}
              disabled={busy}
              onClick={() => void onUpdateStatus(favor.id, 'completed')}
            >
              <PixelIcon name="check" size={14} />
              <span>MARK DONE</span>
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
