import type { Partner, PartnerInvite } from '@favory/api';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { buildInviteUrl } from '../hooks/usePartners';
import { IS_WEB } from '../services/api';
import { MONO_FONT, type Palette } from '../theme/palette';
import { ActionButton, Panel } from './Panel';

interface PartnersViewProps {
  partners: Partner[];
  activeInvites: PartnerInvite[];
  maxActiveInvites: number;
  loading: boolean;
  creatingInvite: boolean;
  revokingInviteId: string | null;
  removingPartnerId: string | null;
  palette: Palette;
  onCreateInvite: () => Promise<PartnerInvite | null>;
  onRevokeInvite: (inviteId: string) => Promise<boolean>;
  onSelectPartnerForFavor: (partnerId: string) => void;
  onRemovePartner: (partnerId: string) => Promise<boolean>;
  onSubmitInviteCode: (rawInput: string) => boolean;
}

export function PartnersView({
  partners,
  activeInvites,
  maxActiveInvites,
  loading,
  creatingInvite,
  revokingInviteId,
  removingPartnerId,
  palette,
  onCreateInvite,
  onRevokeInvite,
  onSelectPartnerForFavor,
  onRemovePartner,
  onSubmitInviteCode,
}: PartnersViewProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pasteInput, setPasteInput] = useState('');

  const atInviteLimit = activeInvites.length >= maxActiveInvites;
  const canNativeShare =
    !IS_WEB ||
    (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

  async function handleCopy(invite: PartnerInvite) {
    await Clipboard.setStringAsync(buildInviteUrl(invite.code));
    setCopiedId(invite.id);
    setTimeout(() => {
      setCopiedId((current) => (current === invite.id ? null : current));
    }, 2000);
  }

  async function handleShare(invite: PartnerInvite) {
    const url = buildInviteUrl(invite.code);
    try {
      if (IS_WEB && typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'Pair with me on PartnerQuest', url });
      } else {
        await Share.share({ message: `Pair with me on PartnerQuest: ${url}`, url });
      }
    } catch {
      // User dismissed share sheet
    }
  }

  async function handleConfirmRemove(partnerId: string) {
    if (await onRemovePartner(partnerId)) {
      setConfirmingId(null);
    }
  }

  return (
    <View style={styles.stack}>
      <Panel
        title="LINKED PARTNERS"
        meta={`${partners.length} SYNCED`}
        dotColor={palette.green}
        noPadding={partners.length > 0 && !loading}
        palette={palette}
      >
        {loading ? (
          <Text style={[styles.muted, { color: palette.textMuted }]}>
            loading partners...
          </Text>
        ) : partners.length === 0 ? (
          <Text style={[styles.muted, { color: palette.textMuted }]}>
            No linked partners yet. Generate an invite link below or paste one from
            your partner.
          </Text>
        ) : (
          <View>
            {partners.map((partner, idx) => {
              const isConfirming = confirmingId === partner.id;
              const isRemoving = removingPartnerId === partner.id;
              const anyRemoving = removingPartnerId !== null;
              const isLast = idx === partners.length - 1;

              return (
                <View
                  key={partner.partnershipId}
                  style={[
                    styles.partnerRow,
                    !isLast && {
                      borderBottomWidth: 1,
                      borderBottomColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <View style={styles.person}>
                    <Text style={[styles.checkGlyph, { color: palette.green }]}>
                      ✓
                    </Text>
                    <View style={styles.identity}>
                      <Text style={[styles.name, { color: palette.text }]}>
                        {partner.displayName.toUpperCase()}
                      </Text>
                      <Text style={[styles.meta, { color: palette.textMuted }]}>
                        {partner.email} · PAIRED{' '}
                        {new Date(partner.pairedAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.rowBtns}>
                    {isConfirming ? (
                      <>
                        <ActionButton
                          size="xs"
                          variant="danger"
                          disabled={anyRemoving}
                          accessibilityLabel={`Confirm removing ${partner.displayName}`}
                          label={isRemoving ? 'REMOVING...' : 'CONFIRM'}
                          palette={palette}
                          onPress={() => void handleConfirmRemove(partner.id)}
                        />
                        <ActionButton
                          size="xs"
                          variant="secondary"
                          disabled={anyRemoving}
                          label="KEEP"
                          palette={palette}
                          onPress={() => setConfirmingId(null)}
                        />
                      </>
                    ) : (
                      <>
                        <ActionButton
                          size="xs"
                          variant="accentOutline"
                          disabled={anyRemoving}
                          accessibilityLabel={`Send quest to ${partner.displayName}`}
                          label="+ QUEST"
                          palette={palette}
                          onPress={() => onSelectPartnerForFavor(partner.id)}
                        />
                        <ActionButton
                          size="xs"
                          variant="danger"
                          disabled={anyRemoving}
                          accessibilityLabel={`Remove ${partner.displayName}`}
                          label="UNPAIR"
                          palette={palette}
                          onPress={() => setConfirmingId(partner.id)}
                        />
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Panel>

      <Panel
        title="INVITE LINKS"
        meta={`${activeInvites.length}/${maxActiveInvites} ACTIVE · 7D TTL`}
        palette={palette}
      >
        <View style={styles.innerStack}>
          <View style={styles.inviteIntroRow}>
            <Text style={[styles.muted, { color: palette.textSecondary, flex: 1 }]}>
              {atInviteLimit
                ? `Limit reached (${activeInvites.length}/${maxActiveInvites}). Revoke an active link below to create a new one.`
                : `Single-use invite link valid for 7 days. Up to ${maxActiveInvites} active at a time.`}
            </Text>
            <ActionButton
              size="sm"
              variant="primary"
              disabled={creatingInvite || atInviteLimit}
              label={
                creatingInvite
                  ? 'CREATING...'
                  : atInviteLimit
                    ? `LIMIT (${activeInvites.length}/${maxActiveInvites})`
                    : '+ CREATE INVITE LINK'
              }
              palette={palette}
              onPress={() => void onCreateInvite()}
            />
          </View>

          {activeInvites.map((invite) => (
            <View
              key={invite.id}
              style={[
                styles.inviteBox,
                {
                  backgroundColor: palette.surfaceInset,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text selectable style={[styles.urlText, { color: palette.text }]}>
                {buildInviteUrl(invite.code)}
              </Text>
              <View style={styles.inviteFooter}>
                <Text style={[styles.meta, { color: palette.textDim }]}>
                  EXPIRES {new Date(invite.expiresAt).toLocaleDateString()}
                </Text>
                <View style={styles.rowBtns}>
                  <ActionButton
                    size="xs"
                    variant={copiedId === invite.id ? 'success' : 'secondary'}
                    label={copiedId === invite.id ? 'COPIED ✓' : 'COPY'}
                    palette={palette}
                    onPress={() => void handleCopy(invite)}
                  />
                  {canNativeShare && (
                    <ActionButton
                      size="xs"
                      variant="secondary"
                      label="SHARE"
                      palette={palette}
                      onPress={() => void handleShare(invite)}
                    />
                  )}
                  <ActionButton
                    size="xs"
                    variant="danger"
                    disabled={revokingInviteId !== null}
                    label={revokingInviteId === invite.id ? 'REVOKING...' : 'REVOKE'}
                    palette={palette}
                    onPress={() => void onRevokeInvite(invite.id)}
                  />
                </View>
              </View>
            </View>
          ))}

          <View style={[styles.redeemBox, { borderTopColor: palette.borderSubtle }]}>
            <Text style={[styles.redeemLabel, { color: palette.textMuted }]}>
              REDEEM INVITE LINK OR CODE
            </Text>
            <View style={styles.redeemRow}>
              <TextInput
                value={pasteInput}
                onChangeText={setPasteInput}
                aria-label="Invite link or code"
                placeholder="Paste URL or invite code..."
                placeholderTextColor={palette.textDim}
                autoCapitalize="none"
                autoCorrect={false}
                enterKeyHint="go"
                onSubmitEditing={() => {
                  if (pasteInput.trim() && onSubmitInviteCode(pasteInput)) {
                    setPasteInput('');
                  }
                }}
                style={[
                  styles.redeemInput,
                  {
                    backgroundColor: palette.surfaceInset,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
              />
              <ActionButton
                size="sm"
                variant="success"
                disabled={!pasteInput.trim()}
                label="OPEN"
                palette={palette}
                onPress={() => {
                  if (onSubmitInviteCode(pasteInput)) setPasteInput('');
                }}
              />
            </View>
          </View>
        </View>
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 14,
    width: '100%',
    maxWidth: 760,
  },
  innerStack: {
    gap: 12,
  },
  inviteIntroRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  partnerRow: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 180,
  },
  checkGlyph: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '800',
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  meta: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '500',
  },
  muted: {
    fontSize: 13,
    lineHeight: 19,
  },
  rowBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  inviteBox: {
    borderWidth: 1,
    padding: 11,
    gap: 9,
  },
  urlText: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '600',
  },
  inviteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  redeemBox: {
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 7,
  },
  redeemLabel: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  redeemRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'stretch',
  },
  redeemInput: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
  },
});
