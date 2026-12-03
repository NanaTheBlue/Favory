import type { InvitePreview } from '@favory/api';
import { PixelIcon } from '../ui/PixelIcon';
import styles from './InviteBanner.module.css';

interface InviteBannerProps {
  currentUserId: string;
  preview: InvitePreview | null;
  loading: boolean;
  accepting: boolean;
  error: string | null;
  onAccept: () => void;
  onDismiss: () => void;
}

export function InviteBanner({
  currentUserId,
  preview,
  loading,
  accepting,
  error,
  onAccept,
  onDismiss,
}: InviteBannerProps) {
  if (loading) {
    return (
      <div className={styles.banner}>
        <div className={styles.airmailStripe} aria-hidden="true" />
        <div className={styles.inner}>
          <p className={styles.text}>Opening airmail invite...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.banner} role="alert">
        <div className={styles.airmailStripe} aria-hidden="true" />
        <div className={styles.inner}>
          <p className={styles.text}>{error}</p>
          <div className={styles.actions}>
            <button type="button" className={styles.dismiss} onClick={onDismiss}>
              CLOSE
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!preview) return null;

  const isOwnInvite = preview.inviterId === currentUserId;

  return (
    <div className={styles.banner}>
      <div className={styles.airmailStripe} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.row}>
          <span className={styles.stampBox} aria-hidden="true">
            <PixelIcon name="letter" size={24} />
          </span>
          {isOwnInvite ? (
            <p className={styles.text}>
              This is your own invite link — send it to your partner so they can
              pair up!
            </p>
          ) : preview.status !== 'active' ? (
            <p className={styles.text}>
              This invite from <strong>{preview.inviterDisplayName}</strong> is
              already {preview.status}.
            </p>
          ) : (
            <p className={styles.text}>
              <strong>{preview.inviterDisplayName}</strong> sent you a
              love-letter invite!
            </p>
          )}
        </div>

        <div className={styles.actions}>
          {!isOwnInvite && preview.status === 'active' && (
            <button
              type="button"
              className={styles.accept}
              disabled={accepting}
              onClick={onAccept}
            >
              {accepting
                ? 'LINKING...'
                : `PAIR WITH ${preview.inviterDisplayName} ♥`}
            </button>
          )}
          <button
            type="button"
            className={styles.dismiss}
            disabled={accepting}
            onClick={onDismiss}
          >
            DISMISS
          </button>
        </div>
      </div>
    </div>
  );
}
