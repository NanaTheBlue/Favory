import type { Partner, PartnerInvite } from '@favory/api';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { buildInviteUrl } from '../hooks/usePartners';
import { IS_WEB } from '../services/api';
import { PIXEL_FONT, type Palette } from '../theme/palette';
import { Panel, PixelButton } from './Panel';

interface PartnersViewProps {
  partners: Partner[];
  activeInvites: PartnerInvite[];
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P2';
  return parts.length === 1
    ? parts[0]!.slice(0, 2).toUpperCase()
    : `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
}

export function PartnersView({
  partners,
  activeInvites,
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

  const canNativeShare =
    !IS_WEB ||
    (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

  const avatarThemes = [
    { bg: palette.skySoft, fg: palette.skyDeep },
    { bg: palette.peachSoft, fg: palette.peachDeep },
    { bg: palette.mintSoft, fg: palette.mintDeep },
  ];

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
        await navigator.share({ title: 'Pair with me on PartnerQuest 💖', url });
      } else {
        await Share.share({ message: `Pair with me on PartnerQuest 💖 ${url}`, url });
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
        title="PARTNERS"
        subtitle="Linked co-op roster"
        badge={String(partners.length)}
        variant="roster"
        palette={palette}
      >
        {loading ? (
          <Text style={[styles.muted, { color: palette.textMuted }]}>
            Loading linked partners...
          </Text>
        ) : partners.length === 0 ? (
          <Text style={[styles.muted, { color: palette.textMuted }]}>
            No linked partners yet — create an airmail invite below or paste one
            from your partner!
          </Text>
        ) : (
          <View style={styles.list}>
            {partners.map((partner, idx) => {
              const avatarTheme = avatarThemes[idx % avatarThemes.length]!;
              const isConfirming = confirmingId === partner.id;
              const isRemoving = removingPartnerId === partner.id;
              const anyRemoving = removingPartnerId !== null;

              return (
                <View
                  key={partner.partnershipId}
                  style={[
                    styles.partnerRow,
                    {
                      backgroundColor: palette.surfaceInset,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <View style={styles.person}>
                    <View
                      style={[
                        styles.avatar,
                        { backgroundColor: avatarTheme.bg, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.avatarText, { color: avatarTheme.fg }]}>
                        {getInitials(partner.displayName)}
                      </Text>
                    </View>
                    <View style={styles.identity}>
                      <Text style={[styles.name, { color: palette.text }]}>
                        {partner.displayName}
                      </Text>
                      <Text style={[styles.meta, { color: palette.textMuted }]}>
                        {partner.email} · Paired{' '}
                        {new Date(partner.pairedAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.rowBtns}>
                    {isConfirming ? (
                      <>
                        <PixelButton
                          size="sm"
                          disabled={anyRemoving}
                          accessibilityLabel={`Confirm removing ${partner.displayName}`}
                          label={isRemoving ? 'REMOVING...' : 'CONFIRM'}
                          bg={palette.dangerBg}
                          fg={palette.danger}
                          border={palette.danger}
                          onPress={() => void handleConfirmRemove(partner.id)}
                        />
                        <PixelButton
                          size="sm"
                          disabled={anyRemoving}
                          label="KEEP"
                          bg={palette.surface}
                          fg={palette.text}
                          border={palette.border}
                          onPress={() => setConfirmingId(null)}
                        />
                      </>
                    ) : (
                      <>
                        <PixelButton
                          size="sm"
                          disabled={anyRemoving}
                          accessibilityLabel={`Send favor to ${partner.displayName}`}
                          label="+ FAVOR"
                          bg={palette.butter}
                          fg={palette.accentContrast}
                          border={palette.border}
                          onPress={() => onSelectPartnerForFavor(partner.id)}
                        />
                        <PixelButton
                          size="sm"
                          disabled={anyRemoving}
                          accessibilityLabel={`Remove ${partner.displayName}`}
                          label="REMOVE"
                          bg={palette.surface}
                          fg={palette.danger}
                          border={palette.border}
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
        title="AIRMAIL INVITE"
        subtitle="Single-use 7-day link"
        variant="postcard"
        palette={palette}
      >
        <View style={styles.stack}>
          <Text style={[styles.muted, { color: palette.textMuted }]}>
            Send an invite link to your partner over Messages, WhatsApp, or any app.
          </Text>

          <PixelButton
            disabled={creatingInvite}
            label={creatingInvite ? 'CRAFTING LINK...' : '💌 MAKE INVITE LINK'}
            bg={palette.rose}
            fg={palette.accentContrast}
            border={palette.border}
            onPress={() => void onCreateInvite()}
          />

          {activeInvites.map((invite) => (
            <View
              key={invite.id}
              style={[
                styles.inviteBox,
                {
                  backgroundColor: palette.surfaceInset,
                  borderColor: palette.borderSoft,
                },
              ]}
            >
              <Text selectable style={[styles.urlText, { color: palette.text }]}>
                {buildInviteUrl(invite.code)}
              </Text>
              <View style={styles.inviteFooter}>
                <Text style={[styles.meta, { color: palette.textMuted }]}>
                  Expires {new Date(invite.expiresAt).toLocaleDateString()}
                </Text>
                <View style={styles.rowBtns}>
                  <PixelButton
                    size="sm"
                    label={copiedId === invite.id ? 'COPIED ♥' : 'COPY'}
                    bg={palette.skySoft}
                    fg={palette.skyDeep}
                    border={palette.border}
                    onPress={() => void handleCopy(invite)}
                  />
                  {canNativeShare && (
                    <PixelButton
                      size="sm"
                      label="SHARE"
                      bg={palette.butterSoft}
                      fg={palette.butterDeep}
                      border={palette.border}
                      onPress={() => void handleShare(invite)}
                    />
                  )}
                  <PixelButton
                    size="sm"
                    disabled={revokingInviteId !== null}
                    label={revokingInviteId === invite.id ? 'REVOKING...' : 'REVOKE'}
                    bg={palette.surface}
                    fg={palette.danger}
                    border={palette.border}
                    onPress={() => void onRevokeInvite(invite.id)}
                  />
                </View>
              </View>
            </View>
          ))}

          <View style={[styles.redeemBox, { borderTopColor: palette.borderSoft }]}>
            <Text style={[styles.redeemLabel, { color: palette.text }]}>
              Have an invite link or code?
            </Text>
            <View style={styles.redeemRow}>
              <TextInput
                value={pasteInput}
                onChangeText={setPasteInput}
                aria-label="Invite link or code"
                placeholder="Paste URL or code..."
                placeholderTextColor={palette.textMuted}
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
              <PixelButton
                size="sm"
                disabled={!pasteInput.trim()}
                label="OPEN"
                bg={palette.mint}
                fg={palette.accentContrast}
                border={palette.border}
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
  stack: { gap: 14 },
  list: { gap: 10 },
  partnerRow: { borderWidth: 2, padding: 11, gap: 10 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 38, height: 38, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: PIXEL_FONT, fontSize: 12, fontWeight: '900' },
  identity: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '800' },
  meta: { fontSize: 12, fontWeight: '600' },
  muted: { fontSize: 13, lineHeight: 19, fontWeight: '600' },
  rowBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  inviteBox: { borderWidth: 2, borderStyle: 'dashed', padding: 10, gap: 8 },
  urlText: { fontSize: 12, fontWeight: '700' },
  inviteFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  redeemBox: { paddingTop: 12, borderTopWidth: 2, borderStyle: 'dashed', gap: 8 },
  redeemLabel: { fontSize: 13, fontWeight: '800' },
  redeemRow: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  redeemInput: { flex: 1, borderWidth: 2, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, fontWeight: '600' },
});
