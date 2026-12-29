import type { PartnerInvite } from '@favory/api';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { buildInviteUrl } from '../hooks/useInviteLink';
import { IS_WEB } from '../services/api';
import {
  useCreateInvite,
  usePartnersQuery,
  useRemovePartner,
  useRevokeInvite,
} from '../services/queries';
import { mono } from '../theme/palette';
import { ActionButton, Panel } from './Panel';

export function PartnersView() {
  const { palette } = useTheme();
  const { partners, activeInvites, maxActiveInvites, loading } = usePartnersQuery();
  const createInvite = useCreateInvite();
  const revokeInvite = useRevokeInvite();
  const removePartner = useRemovePartner();
  const { invite } = useWorkspace();
  const router = useRouter();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pasteInput, setPasteInput] = useState('');

  const removingPartnerId = removePartner.isPending ? removePartner.variables : null;
  const revokingInviteId = revokeInvite.isPending ? revokeInvite.variables : null;
  const atInviteLimit = activeInvites.length >= maxActiveInvites;
  const canNativeShare =
    !IS_WEB ||
    (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

  async function handleCopy(item: PartnerInvite) {
    await Clipboard.setStringAsync(buildInviteUrl(item.code));
    setCopiedId(item.id);
    setTimeout(() => {
      setCopiedId((current) => (current === item.id ? null : current));
    }, 2000);
  }

  async function handleShare(item: PartnerInvite) {
    const url = buildInviteUrl(item.code);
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

  return (
    <View style={styles.stack}>
      <Panel
        title="LINKED PARTNERS"
        meta={`${partners.length} SYNCED`}
        dotColor={palette.green}
        noPadding={partners.length > 0 && !loading}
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
                          onPress={() =>
                            removePartner.mutate(partner.id, {
                              onSuccess: () => setConfirmingId(null),
                            })
                          }
                        />
                        <ActionButton
                          size="xs"
                          variant="secondary"
                          disabled={anyRemoving}
                          label="KEEP"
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
                          onPress={() =>
                            router.push({
                              pathname: '/new',
                              params: { partnerId: partner.id },
                            })
                          }
                        />
                        <ActionButton
                          size="xs"
                          variant="danger"
                          disabled={anyRemoving}
                          accessibilityLabel={`Remove ${partner.displayName}`}
                          label="UNPAIR"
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
              disabled={createInvite.isPending || atInviteLimit}
              label={
                createInvite.isPending
                  ? 'CREATING...'
                  : atInviteLimit
                    ? `LIMIT (${activeInvites.length}/${maxActiveInvites})`
                    : '+ CREATE INVITE LINK'
              }
              onPress={() => createInvite.mutate()}
            />
          </View>

          {activeInvites.map((item) => (
            <View
              key={item.id}
              style={[
                styles.inviteBox,
                {
                  backgroundColor: palette.surfaceInset,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text selectable style={[styles.urlText, { color: palette.text }]}>
                {buildInviteUrl(item.code)}
              </Text>
              <View style={styles.inviteFooter}>
                <Text style={[styles.meta, { color: palette.textDim }]}>
                  EXPIRES {new Date(item.expiresAt).toLocaleDateString()}
                </Text>
                <View style={styles.rowBtns}>
                  <ActionButton
                    size="xs"
                    variant={copiedId === item.id ? 'success' : 'secondary'}
                    label={copiedId === item.id ? 'COPIED ✓' : 'COPY'}
                    onPress={() => void handleCopy(item)}
                  />
                  {canNativeShare && (
                    <ActionButton
                      size="xs"
                      variant="secondary"
                      label="SHARE"
                      onPress={() => void handleShare(item)}
                    />
                  )}
                  <ActionButton
                    size="xs"
                    variant="danger"
                    disabled={revokingInviteId !== null}
                    label={revokingInviteId === item.id ? 'REVOKING...' : 'REVOKE'}
                    onPress={() => revokeInvite.mutate(item.id)}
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
                  if (pasteInput.trim() && invite.inspectInviteInput(pasteInput)) {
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
                onPress={() => {
                  if (invite.inspectInviteInput(pasteInput)) setPasteInput('');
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
  stack: { gap: 14, width: '100%', maxWidth: 760 },
  innerStack: { gap: 12 },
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
  checkGlyph: mono(13, '800'),
  identity: { flex: 1, gap: 2 },
  name: mono(12, '800', 0.7),
  meta: mono(10, '500'),
  muted: { fontSize: 13, lineHeight: 19 },
  rowBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  inviteBox: { borderWidth: 1, padding: 11, gap: 9 },
  urlText: mono(11, '600'),
  inviteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  redeemBox: { paddingTop: 12, borderTopWidth: 1, gap: 7 },
  redeemLabel: mono(10, '700', 0.9),
  redeemRow: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  redeemInput: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
  },
});
