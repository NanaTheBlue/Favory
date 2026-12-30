import type { Favor, UpdatableFavorStatus } from '@favory/api';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getCategoryLabel, getStatusStyle, mono } from '../theme/palette';
import { formatDueBadge } from '../utils/due-dates';
import { ActionButton, StatusDot } from './Panel';

interface FavorTicketProps {
  favor: Favor;
  busy: boolean;
  onUpdateStatus: (
    favorId: string,
    status: UpdatableFavorStatus,
    note?: string
  ) => void;
  onRepeat?: (favor: Favor) => void;
}

function formatDirection(favor: Favor, currentUserId: string): string {
  const isRequester = favor.requesterId === currentUserId;
  if (favor.createdById === favor.recipientId) {
    return isRequester
      ? `OFFER FROM ${favor.recipientName.toUpperCase()}`
      : `OFFERED TO ${favor.requesterName.toUpperCase()}`;
  }
  return isRequester
    ? `ASKED ${favor.recipientName.toUpperCase()}`
    : `FROM ${favor.requesterName.toUpperCase()}`;
}

function getNoteAuthor(favor: Favor, currentUserId: string): string {
  if (!favor.statusNoteById) return 'NOTE';
  if (favor.statusNoteById === currentUserId) return 'YOU';
  return (
    favor.statusNoteById === favor.requesterId
      ? favor.requesterName
      : favor.recipientName
  ).toUpperCase();
}

export function FavorTicket({
  favor,
  busy,
  onUpdateStatus,
  onRepeat,
}: FavorTicketProps) {
  const { user } = useAuth();
  const { palette } = useTheme();
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const currentUserId = user?.id ?? '';
  const isRequester = favor.requesterId === currentUserId;
  const isRecipient = favor.recipientId === currentUserId;
  const isFinal =
    favor.status === 'completed' ||
    favor.status === 'declined' ||
    favor.status === 'cancelled';

  const status = getStatusStyle(favor.status, palette);
  const category = getCategoryLabel(favor.category);
  const dueBadge = formatDueBadge(favor.dueAt, isFinal);
  const defaultSubmitStatus: UpdatableFavorStatus | null =
    isRecipient && favor.status === 'pending'
      ? 'accepted'
      : favor.status === 'accepted'
        ? 'completed'
        : null;

  function submitStatus(nextStatus: UpdatableFavorStatus) {
    const trimmed = noteDraft.trim();
    onUpdateStatus(favor.id, nextStatus, trimmed || undefined);
    setNoteDraft('');
    setShowNoteInput(false);
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isFinal ? palette.surfaceInset : palette.surfaceElevated,
          borderColor: palette.border,
          opacity:
            favor.status === 'declined' || favor.status === 'cancelled' ? 0.65 : 1,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <StatusDot color={status.dot} />
          <Text style={[styles.title, { color: palette.text }]}>{favor.title}</Text>
        </View>
        <Text style={[styles.statusLabel, { color: status.fg }]}>
          {status.label}
        </Text>
      </View>

      <View style={styles.metaRow}>
        <Text style={[styles.direction, { color: palette.textMuted }]}>
          {formatDirection(favor, currentUserId)}
        </Text>
        <View style={[styles.catBadge, { borderColor: palette.border }]}>
          <Text style={[styles.catText, { color: palette.textMuted }]}>
            {category}
          </Text>
        </View>
        {dueBadge && (
          <View
            style={[
              styles.catBadge,
              {
                borderColor:
                  dueBadge.tone === 'danger'
                    ? palette.dangerBorder
                    : dueBadge.tone === 'amber'
                      ? palette.amberBorder
                      : palette.border,
                backgroundColor:
                  dueBadge.tone === 'danger'
                    ? palette.dangerSoft
                    : dueBadge.tone === 'amber'
                      ? palette.amberSoft
                      : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.catText,
                {
                  color:
                    dueBadge.tone === 'danger'
                      ? palette.danger
                      : dueBadge.tone === 'amber'
                        ? palette.amber
                        : palette.textDim,
                },
              ]}
            >
              {dueBadge.label}
            </Text>
          </View>
        )}
        <Text style={[styles.dateText, { color: palette.textDim }]}>
          {new Date(favor.createdAt).toLocaleDateString()}
        </Text>
      </View>

      {Boolean(favor.description) && (
        <Text style={[styles.description, { color: palette.textSecondary }]}>
          {favor.description}
        </Text>
      )}

      {Boolean(favor.statusNote) && (
        <View
          style={[
            styles.noteBox,
            {
              backgroundColor: palette.surfaceInset,
              borderColor: palette.borderSubtle,
              borderLeftColor: isFinal ? palette.borderStrong : status.dot,
            },
          ]}
        >
          <Text
            style={[
              styles.noteAuthor,
              { color: isFinal ? palette.textDim : status.fg },
            ]}
          >
            {`> ${getNoteAuthor(favor, currentUserId)}`}
          </Text>
          <Text style={[styles.noteBody, { color: palette.textSecondary }]}>
            {favor.statusNote}
          </Text>
        </View>
      )}

      {!isFinal ? (
        <View style={[styles.actionsWrap, { borderTopColor: palette.borderSubtle }]}>
          {showNoteInput && (
            <TextInput
              value={noteDraft}
              onChangeText={setNoteDraft}
              aria-label="Status note"
              placeholder={
                favor.status === 'accepted'
                  ? 'Completion note (e.g. left on the counter!)'
                  : 'Quick reply (e.g. on my way, got oat milk)'
              }
              placeholderTextColor={palette.textDim}
              maxLength={240}
              editable={!busy}
              autoFocus
              enterKeyHint={defaultSubmitStatus ? 'send' : 'done'}
              onSubmitEditing={() => {
                if (defaultSubmitStatus && !busy) {
                  submitStatus(defaultSubmitStatus);
                }
              }}
              style={[
                styles.noteInput,
                {
                  backgroundColor: palette.surfaceInset,
                  borderColor: palette.borderStrong,
                  color: palette.text,
                },
              ]}
            />
          )}

          <View style={styles.actions}>
            {isRecipient && favor.status === 'pending' && (
              <ActionButton
                size="xs"
                variant="success"
                disabled={busy}
                label="ACCEPT"
                onPress={() => submitStatus('accepted')}
              />
            )}
            {favor.status === 'accepted' && (
              <ActionButton
                size="xs"
                variant="primary"
                disabled={busy}
                label="✓ MARK DONE"
                onPress={() => submitStatus('completed')}
              />
            )}
            {isRecipient && favor.status === 'pending' && (
              <ActionButton
                size="xs"
                variant="danger"
                disabled={busy}
                label="DECLINE"
                onPress={() => submitStatus('declined')}
              />
            )}
            {isRequester && (
              <ActionButton
                size="xs"
                variant="secondary"
                disabled={busy}
                label="CANCEL"
                onPress={() => submitStatus('cancelled')}
              />
            )}
            <ActionButton
              size="xs"
              variant={showNoteInput ? 'accentOutline' : 'secondary'}
              disabled={busy}
              accessibilityLabel={
                showNoteInput ? 'Hide status note input' : 'Add a status note'
              }
              label={showNoteInput ? '× NOTE' : '+ NOTE'}
              onPress={() => setShowNoteInput((open) => !open)}
            />
          </View>
        </View>
      ) : onRepeat ? (
        <View style={[styles.actionsWrap, { borderTopColor: palette.borderSubtle }]}>
          <View style={styles.actions}>
            <ActionButton
              size="xs"
              variant="secondary"
              accessibilityLabel={`Repeat ${favor.title}`}
              label="↻ REPEAT"
              onPress={() => onRepeat(favor)}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 1, padding: 12, gap: 7 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  title: { fontSize: 14, fontWeight: '700', lineHeight: 19, flex: 1 },
  statusLabel: mono(10, '800', 0.7, { paddingTop: 2 }),
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
    paddingLeft: 14,
  },
  direction: mono(10, '700', 0.4),
  catBadge: { borderWidth: 1, paddingHorizontal: 5, paddingVertical: 1 },
  catText: mono(9, '700', 0.5),
  dateText: mono(10, '500'),
  description: { fontSize: 13, lineHeight: 18, paddingLeft: 14 },
  noteBox: {
    marginLeft: 14,
    borderWidth: 1,
    borderLeftWidth: 2,
    paddingHorizontal: 9,
    paddingVertical: 6,
    gap: 2,
  },
  noteAuthor: mono(9, '800', 0.7),
  noteBody: { fontSize: 12, lineHeight: 17 },
  actionsWrap: {
    paddingTop: 9,
    marginTop: 2,
    borderTopWidth: 1,
    gap: 8,
  },
  noteInput: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
});
