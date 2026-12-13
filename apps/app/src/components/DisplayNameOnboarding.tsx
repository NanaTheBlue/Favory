import type { InvitePreview } from '@favory/api';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { MONO_FONT } from '../theme/palette';
import {
  ActionButton,
  ErrorBanner,
  FieldInput,
  FormContainer,
  NoticeBanner,
  Panel,
} from './Panel';

interface DisplayNameOnboardingProps {
  mode: 'onboarding' | 'edit';
  invitePreview: InvitePreview | null;
  onSaved: () => void;
  onCancel?: () => void;
}

export function DisplayNameOnboarding({
  mode,
  invitePreview,
  onSaved,
  onCancel,
}: DisplayNameOnboardingProps) {
  const { palette } = useTheme();
  const { user, submitting, error, clearError, updateDisplayName } = useAuth();
  const currentName = user?.displayName ?? '';
  const [displayName, setDisplayName] = useState(
    mode === 'edit' ? currentName : ''
  );

  const trimmed = displayName.trim();

  async function handleSubmit() {
    if (submitting || !trimmed) return;
    if (await updateDisplayName(trimmed)) {
      onSaved();
    }
  }

  return (
    <View style={styles.container}>
      {mode === 'onboarding' &&
        invitePreview &&
        invitePreview.status === 'active' && (
          <NoticeBanner
            tag="INVITE"
            tone="accent"
            message={`Choose your display name to finish pairing with ${invitePreview.inviterDisplayName}.`}
          />
        )}

      {error && <ErrorBanner message={error} onDismiss={clearError} />}

      <Panel
        title={mode === 'onboarding' ? 'CHOOSE DISPLAY NAME' : 'EDIT DISPLAY NAME'}
        meta={mode === 'onboarding' ? 'STEP 2 / 2' : 'PROFILE'}
      >
        <Text style={[styles.hint, { color: palette.textMuted }]}>
          {mode === 'onboarding'
            ? 'this is the name your partner sees on quests and notifications.'
            : 'updates your name across all shared quests.'}
        </Text>

        <FormContainer gap={12} onSubmit={() => void handleSubmit()}>
          <FieldInput
            label="Display name"
            name="name"
            required
            value={displayName}
            onChangeText={setDisplayName}
            placeholder={currentName || 'Alex'}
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
              <ActionButton
                variant="secondary"
                disabled={submitting}
                label="CANCEL"
                style={styles.flexOne}
                onPress={() => {
                  clearError();
                  onCancel();
                }}
              />
              <View style={styles.flexOne}>
                <ActionButton
                  submit
                  variant="primary"
                  disabled={submitting || !trimmed}
                  label={submitting ? 'SAVING...' : 'SAVE NAME'}
                  onPress={() => void handleSubmit()}
                />
              </View>
            </View>
          ) : (
            <ActionButton
              submit
              variant="primary"
              disabled={submitting || !trimmed}
              label={submitting ? 'SAVING...' : 'CONTINUE →'}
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
    maxWidth: 420,
    alignSelf: 'center',
    gap: 12,
  },
  hint: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 17,
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  flexOne: {
    flex: 1,
  },
});
