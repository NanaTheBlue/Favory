import type { InvitePreview } from '@favory/api';
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '../theme/palette';
import { Panel, PixelButton } from './Panel';

interface InviteAlertProps {
  currentUserId: string;
  preview: InvitePreview | null;
  loading: boolean;
  accepting: boolean;
  error: string | null;
  palette: Palette;
  onAccept: () => void;
  onDismiss: () => void;
}

export function InviteAlert({
  currentUserId,
  preview,
  loading,
  accepting,
  error,
  palette,
  onAccept,
  onDismiss,
}: InviteAlertProps) {
  if (loading) {
    return (
      <Panel variant="postcard" palette={palette}>
        <Text style={[styles.text, { color: palette.text }]}>
          Opening airmail invite...
        </Text>
      </Panel>
    );
  }

  if (error) {
    return (
      <Panel variant="postcard" palette={palette}>
        <Text style={[styles.text, { color: palette.danger }]}>{error}</Text>
        <View style={styles.actions}>
          <PixelButton
            size="sm"
            label="CLOSE"
            bg={palette.surfaceInset}
            fg={palette.text}
            border={palette.border}
            onPress={onDismiss}
          />
        </View>
      </Panel>
    );
  }

  if (!preview) return null;

  const isOwnInvite = preview.inviterId === currentUserId;

  return (
    <Panel variant="postcard" palette={palette}>
      <Text style={[styles.text, { color: palette.text }]}>
        {isOwnInvite
          ? 'This is your own invite link — send it to your partner so they can pair up!'
          : preview.status !== 'active'
            ? `This invite from ${preview.inviterDisplayName} is already ${preview.status}.`
            : `✉ ${preview.inviterDisplayName} sent you a love-letter invite!`}
      </Text>

      <View style={styles.actions}>
        {!isOwnInvite && preview.status === 'active' && (
          <PixelButton
            size="sm"
            disabled={accepting}
            label={accepting ? 'LINKING...' : `PAIR WITH ${preview.inviterDisplayName} ♥`}
            bg={palette.mint}
            fg={palette.accentContrast}
            border={palette.border}
            onPress={onAccept}
          />
        )}
        <PixelButton
          size="sm"
          disabled={accepting}
          label="DISMISS"
          bg={palette.surfaceInset}
          fg={palette.text}
          border={palette.border}
          onPress={onDismiss}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
});
