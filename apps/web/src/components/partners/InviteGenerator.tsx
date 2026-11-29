import type { PartnerInvite } from '@favory/api';
import { useState } from 'react';
import { buildInviteUrl } from '../../hooks/usePartners';
import { PixelIcon } from '../ui/PixelIcon';
import styles from './InviteGenerator.module.css';

interface InviteGeneratorProps {
  invites: PartnerInvite[];
  creating: boolean;
  onCreateInvite: () => Promise<PartnerInvite | null>;
}

export function InviteGenerator({
  invites,
  creating,
  onCreateInvite,
}: InviteGeneratorProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const canNativeShare = typeof navigator !== 'undefined' && 'share' in navigator;

  async function handleCopy(invite: PartnerInvite) {
    const url = buildInviteUrl(invite.code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(invite.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === invite.id ? null : current));
      }, 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  async function handleShare(invite: PartnerInvite) {
    const url = buildInviteUrl(invite.code);
    try {
      await navigator.share({
        title: 'Pair with me on Favory ♥',
        text: 'Open my invite link to pair up and trade favors on Favory:',
        url,
      });
    } catch {
      // User dismissed native share sheet
    }
  }

  return (
    <div className={styles.stack}>
      <p className={styles.helper}>
        Generate a single-use invite link and send it to your partner over text,
        iMessage, or WhatsApp!
      </p>

      <button
        type="button"
        className={styles.createBtn}
        disabled={creating}
        onClick={() => void onCreateInvite()}
      >
        <PixelIcon name="letter" size={18} />
        <span>{creating ? 'CRAFTING LINK...' : 'MAKE INVITE LINK'}</span>
      </button>

      {invites.length > 0 && (
        <ul className={styles.inviteList}>
          {invites.map((invite) => {
            const url = buildInviteUrl(invite.code);
            return (
              <li key={invite.id} className={styles.inviteItem}>
                <input
                  type="text"
                  readOnly
                  aria-label="Partner invite link"
                  className={styles.urlBox}
                  value={url}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <div className={styles.rowActions}>
                  <span className={styles.expires}>
                    Valid until {new Date(invite.expiresAt).toLocaleDateString()}
                  </span>
                  <div className={styles.btnGroup}>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => void handleCopy(invite)}
                    >
                      {copiedId === invite.id ? 'COPIED ♥' : 'COPY'}
                    </button>
                    {canNativeShare && (
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => void handleShare(invite)}
                      >
                        SHARE
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
