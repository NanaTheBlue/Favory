import type { Partner } from '@favory/api';
import { useState } from 'react';
import { PixelIcon } from '../ui/PixelIcon';
import styles from './PartnerList.module.css';

interface PartnerListProps {
  partners: Partner[];
  loading: boolean;
  removingPartnerId: string | null;
  onSelectPartnerForFavor: (partnerId: string) => void;
  onRemovePartner: (partnerId: string) => Promise<boolean>;
}

export function PartnerList({
  partners,
  loading,
  removingPartnerId,
  onSelectPartnerForFavor,
  onRemovePartner,
}: PartnerListProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  async function handleConfirmRemove(partnerId: string) {
    const removed = await onRemovePartner(partnerId);
    if (removed) {
      setConfirmingId(null);
    }
  }

  if (loading) {
    return <p className={styles.empty}>Loading partners...</p>;
  }

  if (partners.length === 0) {
    return (
      <p className={styles.empty}>
        No paired partners yet — make an invite link above and send it to your
        partner!
      </p>
    );
  }

  return (
    <ul className={styles.list}>
      {partners.map((partner) => {
        const isConfirming = confirmingId === partner.id;
        const isRemoving = removingPartnerId === partner.id;
        const anyRemoving = removingPartnerId !== null;

        return (
          <li key={partner.partnershipId} className={styles.item}>
            <div className={styles.person}>
              <PixelIcon name="double-heart" size={24} />
              <div>
                <p className={styles.name}>{partner.displayName}</p>
                <p className={styles.meta}>
                  {partner.email} · Since{' '}
                  {new Date(partner.pairedAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className={styles.actions}>
              {isConfirming ? (
                <>
                  <button
                    type="button"
                    className={styles.confirmRemoveBtn}
                    disabled={anyRemoving}
                    onClick={() => void handleConfirmRemove(partner.id)}
                  >
                    {isRemoving ? 'REMOVING...' : 'CONFIRM'}
                  </button>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    disabled={anyRemoving}
                    onClick={() => setConfirmingId(null)}
                  >
                    KEEP
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    disabled={anyRemoving}
                    onClick={() => onSelectPartnerForFavor(partner.id)}
                  >
                    + FAVOR
                  </button>
                  <button
                    type="button"
                    className={styles.removeBtn}
                    disabled={anyRemoving}
                    aria-label={`Remove ${partner.displayName}`}
                    onClick={() => setConfirmingId(partner.id)}
                  >
                    REMOVE
                  </button>
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
