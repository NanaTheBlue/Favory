import type { Partner } from '@favory/api';
import { PixelIcon } from '../ui/PixelIcon';
import styles from './PartnerList.module.css';

interface PartnerListProps {
  partners: Partner[];
  loading: boolean;
  onSelectPartnerForFavor: (partnerId: string) => void;
}

export function PartnerList({
  partners,
  loading,
  onSelectPartnerForFavor,
}: PartnerListProps) {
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
      {partners.map((partner) => (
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
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => onSelectPartnerForFavor(partner.id)}
          >
            + FAVOR
          </button>
        </li>
      ))}
    </ul>
  );
}
