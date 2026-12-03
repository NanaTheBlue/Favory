import type { Favor, UpdatableFavorStatus } from '@favory/api';
import { StyleSheet, Text, View } from 'react-native';
import {
  getCategoryColors,
  getStatusColors,
  PIXEL_FONT,
  type Palette,
} from '../theme/palette';
import { PixelButton } from './Panel';

interface FavorTicketProps {
  favor: Favor;
  currentUserId: string;
  busy: boolean;
  palette: Palette;
  onUpdateStatus: (favorId: string, status: UpdatableFavorStatus) => Promise<boolean>;
}

function formatDirection(favor: Favor, currentUserId: string): string {
  const isRequester = favor.requesterId === currentUserId;
  if (favor.createdById === favor.recipientId) {
    return isRequester
      ? `${favor.recipientName} offered you`
      : `You offered ${favor.requesterName}`;
  }
  return isRequester
    ? `You asked ${favor.recipientName}`
    : `${favor.requesterName} asked you`;
}

export function FavorTicket({
  favor,
  currentUserId,
  busy,
  palette,
  onUpdateStatus,
}: FavorTicketProps) {
  const isRequester = favor.requesterId === currentUserId;
  const isRecipient = favor.recipientId === currentUserId;
  const createdAsOffer = favor.createdById === favor.recipientId;
  const isFinal =
    favor.status === 'completed' ||
    favor.status === 'declined' ||
    favor.status === 'cancelled';

  const cat = getCategoryColors(favor.category, palette);
  const statusTheme = getStatusColors(favor.status, palette);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isFinal ? palette.surfaceInset : palette.surface,
          borderColor: palette.border,
          borderLeftColor: createdAsOffer ? palette.mint : palette.rose,
          opacity:
            favor.status === 'declined' || favor.status === 'cancelled' ? 0.78 : 1,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.whoRow}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: cat.bg, borderColor: palette.border },
            ]}
          >
            <Text style={styles.emoji}>{cat.emoji}</Text>
          </View>

          <View style={styles.whoText}>
            <View
              style={[
                styles.kindTag,
                {
                  backgroundColor: createdAsOffer ? palette.mintSoft : palette.roseSoft,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.kindText,
                  { color: createdAsOffer ? palette.mintDeep : palette.roseDeep },
                ]}
              >
                {createdAsOffer ? 'OFFER' : 'REQUEST'}
              </Text>
            </View>
            <Text style={[styles.direction, { color: palette.textMuted }]}>
              {formatDirection(favor, currentUserId)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusTheme.bg, borderColor: statusTheme.border },
          ]}
        >
          <Text style={[styles.statusText, { color: statusTheme.fg }]}>
            {favor.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={[styles.title, { color: palette.text }]}>{favor.title}</Text>
      {Boolean(favor.description) && (
        <Text style={[styles.description, { color: palette.textMuted }]}>
          {favor.description}
        </Text>
      )}

      <View style={styles.metaRow}>
        <View
          style={[
            styles.categoryPill,
            { backgroundColor: cat.bg, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.categoryText, { color: cat.fg }]}>{cat.label}</Text>
        </View>
        <Text style={[styles.metaText, { color: palette.textMuted }]}>
          {favor.dueAt ? `Due ${new Date(favor.dueAt).toLocaleDateString()} · ` : ''}
          {new Date(favor.createdAt).toLocaleDateString()}
        </Text>
      </View>

      {!isFinal && (
        <View style={[styles.actions, { borderTopColor: palette.borderSoft }]}>
          {isRecipient && favor.status === 'pending' && (
            <PixelButton
              size="sm"
              disabled={busy}
              label="ACCEPT ♥"
              bg={palette.mint}
              fg={palette.accentContrast}
              border={palette.border}
              onPress={() => void onUpdateStatus(favor.id, 'accepted')}
            />
          )}
          {favor.status === 'accepted' && (
            <PixelButton
              size="sm"
              disabled={busy}
              label="✓ MARK DONE"
              bg={palette.sky}
              fg={palette.accentContrast}
              border={palette.border}
              onPress={() => void onUpdateStatus(favor.id, 'completed')}
            />
          )}
          {isRecipient && favor.status === 'pending' && (
            <PixelButton
              size="sm"
              disabled={busy}
              label="DECLINE"
              bg={palette.surface}
              fg={palette.danger}
              border={palette.border}
              onPress={() => void onUpdateStatus(favor.id, 'declined')}
            />
          )}
          {isRequester && (
            <PixelButton
              size="sm"
              disabled={busy}
              label="CANCEL"
              bg={palette.surface}
              fg={palette.danger}
              border={palette.border}
              onPress={() => void onUpdateStatus(favor.id, 'cancelled')}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 2, borderLeftWidth: 6, padding: 13, gap: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  whoRow: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  iconBox: { width: 34, height: 34, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 16 },
  whoText: { flex: 1, gap: 2 },
  kindTag: { alignSelf: 'flex-start', borderWidth: 1, paddingHorizontal: 5, paddingVertical: 1 },
  kindText: { fontFamily: PIXEL_FONT, fontSize: 9, fontWeight: '800' },
  direction: { fontSize: 12, fontWeight: '700' },
  statusBadge: { borderWidth: 2, paddingHorizontal: 7, paddingVertical: 3 },
  statusText: { fontFamily: PIXEL_FONT, fontSize: 9, fontWeight: '800' },
  title: { fontSize: 16, fontWeight: '800', lineHeight: 22 },
  description: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  categoryPill: { borderWidth: 1, paddingHorizontal: 7, paddingVertical: 2 },
  categoryText: { fontSize: 11, fontWeight: '800' },
  metaText: { fontSize: 12, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 10, borderTopWidth: 2, borderStyle: 'dashed' },
});
