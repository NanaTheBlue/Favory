import type { InvitePreview } from '@favory/api';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PIXEL_FONT, type Palette } from '../theme/palette';
import { ErrorBanner, FieldInput, FormContainer, Panel, PixelButton } from './Panel';

interface DisplayNameOnboardingProps {
  mode: 'onboarding' | 'edit';
  initialName: string;
  suggestedName: string;
  invitePreview: InvitePreview | null;
  submitting: boolean;
  error: string | null;
  palette: Palette;
  onClearError: () => void;
  onSave: (displayName: string) => Promise<boolean>;
  onCancel?: () => void;
}

export function DisplayNameOnboarding({
  mode,
  initialName,
  suggestedName,
  invitePreview,
  submitting,
  error,
  palette,
  onClearError,
  onSave,
  onCancel,
}: DisplayNameOnboardingProps) {
  const [displayName, setDisplayName] = useState(
    mode === 'edit' ? initialName : ''
  );

  const trimmed = displayName.trim();

  async function handleSubmit() {
    if (submitting || !trimmed) return;
    await onSave(trimmed);
  }

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.banner,
          { backgroundColor: palette.bezelBg, borderColor: palette.border },
        ]}
      >
        <View style={styles.bannerText}>
          <Text style={[styles.tag, { color: palette.butter }]}>
            {mode === 'onboarding' ? 'STEP 2 · PLAYER 1' : 'PLAYER 1 PROFILE'}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.tagline, { color: palette.bezelMuted }]}
          >
            {mode === 'onboarding'
              ? '💖 Pick what your partner calls you'
              : '✏️ Update your display name anytime'}
          </Text>
        </View>
        <View style={styles.dots}>
          {[palette.rose, palette.butter, palette.mint].map((color, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: color }]} />
          ))}
        </View>
      </View>

      {mode === 'onboarding' &&
        invitePreview &&
        invitePreview.status === 'active' && (
          <View
            style={[
              styles.inviteNote,
              { backgroundColor: palette.butterSoft, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.inviteNoteText, { color: palette.text }]}>
              💌 Pick your player name to finish pairing up with{' '}
              {invitePreview.inviterDisplayName}!
            </Text>
          </View>
        )}

      {error && (
        <ErrorBanner message={error} palette={palette} onDismiss={onClearError} />
      )}

      <Panel
        title={mode === 'onboarding' ? 'CHOOSE YOUR NAME' : 'EDIT PLAYER NAME'}
        subtitle={
          mode === 'onboarding'
            ? 'Shown to your partner on quests & notifications'
            : 'Updates everywhere on your shared quest board'
        }
        variant="cartridge"
        palette={palette}
      >
        <FormContainer gap={12} onSubmit={() => void handleSubmit()}>
          <FieldInput
            label="Display name"
            name="name"
            required
            palette={palette}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder={suggestedName || 'Alex'}
            accessibilityHint="The name your partner will see on quests and alerts"
            maxLength={60}
            autoFocus
            autoCapitalize="words"
            autoComplete="name"
            importantForAutofill="yes"
            textContentType="name"
            enterKeyHint="done"
            editable={!submitting}
            onSubmitEditing={() => void handleSubmit()}
          />

          {mode === 'edit' && onCancel ? (
            <View style={styles.actions}>
              <PixelButton
                disabled={submitting}
                label="CANCEL"
                bg={palette.surfaceInset}
                fg={palette.textMuted}
                border={palette.border}
                style={styles.flexOne}
                onPress={onCancel}
              />
              <View style={styles.flexOne}>
                <PixelButton
                  submit
                  disabled={submitting || !trimmed}
                  label={submitting ? 'SAVING...' : 'SAVE NAME ♥'}
                  bg={palette.rose}
                  fg={palette.accentContrast}
                  border={palette.border}
                  onPress={() => void handleSubmit()}
                />
              </View>
            </View>
          ) : (
            <PixelButton
              submit
              disabled={submitting || !trimmed}
              label={submitting ? 'SAVING...' : 'START QUESTING ♥'}
              bg={palette.rose}
              fg={palette.accentContrast}
              border={palette.border}
              onPress={() => void handleSubmit()}
            />
          )}
        </FormContainer>
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: 10,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 2,
  },
  bannerText: { flex: 1, gap: 2 },
  tag: { fontFamily: PIXEL_FONT, fontSize: 10, fontWeight: '800' },
  tagline: { fontSize: 12, fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 8, height: 8 },
  inviteNote: { borderWidth: 2, padding: 10 },
  inviteNoteText: { fontSize: 13, fontWeight: '700', lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8 },
  flexOne: { flex: 1 },
});
