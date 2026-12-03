import type { FavorCategory, FavorRole, Partner } from '@favory/api';
import { type FormEvent, useId, useState } from 'react';
import type { CreateFavorPayload } from '../../services/favors.api';
import { categoryToPixelIcon, PixelIcon } from '../ui/PixelIcon';
import styles from './FavorForm.module.css';

const CATEGORIES: readonly FavorCategory[] = [
  'general',
  'errand',
  'chore',
  'ride',
  'food',
  'other',
];

interface FavorFormProps {
  partners: Partner[];
  preferredPartnerId: string;
  submitting: boolean;
  onRoleChange?: (role: FavorRole) => void;
  onCreateFavor: (payload: CreateFavorPayload) => Promise<boolean>;
  onOpenInviteTab: () => void;
}

export function FavorForm({
  partners,
  preferredPartnerId,
  submitting,
  onRoleChange,
  onCreateFavor,
  onOpenInviteTab,
}: FavorFormProps) {
  const partnerSelectId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const dueAtId = useId();

  const [selectedPartnerId, setSelectedPartnerId] = useState(preferredPartnerId);
  const [role, setRole] = useState<FavorRole>('request');
  const [category, setCategory] = useState<FavorCategory>('general');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAtLocal, setDueAtLocal] = useState('');

  function selectRole(nextRole: FavorRole) {
    setRole(nextRole);
    onRoleChange?.(nextRole);
  }

  if (partners.length === 0) {
    return (
      <div className={styles.emptyBox}>
        <span className={styles.emptyBadge}>
          <PixelIcon name="letter" size={30} />
        </span>
        <p className={styles.emptyText}>
          Link up with your partner first to start trading favor tickets!
        </p>
        <button
          type="button"
          className={styles.inviteRedirectBtn}
          onClick={onOpenInviteTab}
        >
          <PixelIcon name="heart" size={16} />
          <span>SEND INVITE LETTER</span>
        </button>
      </div>
    );
  }

  const effectivePartnerId = partners.some((p) => p.id === selectedPartnerId)
    ? selectedPartnerId
    : partners.some((p) => p.id === preferredPartnerId)
      ? preferredPartnerId
      : partners[0]!.id;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !effectivePartnerId) return;

    let dueAtIso: string | undefined;
    if (dueAtLocal) {
      const parsedMs = Date.parse(dueAtLocal);
      if (Number.isFinite(parsedMs)) {
        dueAtIso = new Date(parsedMs).toISOString();
      }
    }

    const ok = await onCreateFavor({
      partnerId: effectivePartnerId,
      role,
      category,
      title: trimmedTitle,
      description: description.trim(),
      dueAt: dueAtIso,
    });

    if (ok) {
      setTitle('');
      setDescription('');
      setDueAtLocal('');
      setCategory('general');
    }
  }

  return (
    <form className={styles.form} data-role={role} onSubmit={handleSubmit}>
      <div className={styles.roleToggle} role="group" aria-label="Favor direction">
        <button
          type="button"
          className={`${styles.roleBtn} ${styles.roleRequest} ${role === 'request' ? styles.roleActive : ''}`}
          aria-pressed={role === 'request'}
          onClick={() => selectRole('request')}
        >
          ASK PARTNER
        </button>
        <button
          type="button"
          className={`${styles.roleBtn} ${styles.roleOffer} ${role === 'offer' ? styles.roleActive : ''}`}
          aria-pressed={role === 'offer'}
          onClick={() => selectRole('offer')}
        >
          OFFER FAVOR
        </button>
      </div>

      <div className={styles.field}>
        <label htmlFor={partnerSelectId} className={styles.fieldLabel}>
          Partner
        </label>
        <select
          id={partnerSelectId}
          value={effectivePartnerId}
          onChange={(e) => setSelectedPartnerId(e.target.value)}
          disabled={submitting}
        >
          {partners.map((partner) => (
            <option key={partner.id} value={partner.id}>
              {partner.displayName} ({partner.email})
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label htmlFor={titleId} className={styles.fieldLabel}>
          {role === 'request' ? 'What do you need?' : 'What are you offering?'}
        </label>
        <input
          id={titleId}
          type="text"
          required
          maxLength={120}
          placeholder={
            role === 'request'
              ? 'Bring home strawberry boba?'
              : 'Cook cozy dinner tonight!'
          }
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <span className={styles.fieldLabel}>Category</span>
        <div className={styles.chips} role="group" aria-label="Favor category">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              data-category={cat}
              className={`${styles.chip} ${category === cat ? styles.chipSelected : ''}`}
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
              disabled={submitting}
            >
              <PixelIcon name={categoryToPixelIcon(cat)} size={14} />
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor={descriptionId} className={styles.fieldLabel}>
          Note <span className={styles.optionalTag}>(optional)</span>
        </label>
        <textarea
          id={descriptionId}
          rows={2}
          maxLength={1000}
          placeholder="Extra details or sweet notes..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor={dueAtId} className={styles.fieldLabel}>
          Due time <span className={styles.optionalTag}>(optional)</span>
        </label>
        <input
          id={dueAtId}
          type="datetime-local"
          value={dueAtLocal}
          onChange={(e) => setDueAtLocal(e.target.value)}
          disabled={submitting}
        />
      </div>

      <button
        type="submit"
        className={`${styles.submit} ${role === 'offer' ? styles.submitOffer : ''}`}
        disabled={submitting || !title.trim()}
      >
        {submitting
          ? 'PRINTING TICKET...'
          : role === 'request'
            ? 'SEND REQUEST TICKET ♥'
            : 'SEND OFFER TICKET ♥'}
      </button>
    </form>
  );
}
