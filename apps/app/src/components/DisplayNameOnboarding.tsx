import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { MONO_FONT } from '../theme/palette';
import {
  ActionButton,
  ErrorBanner,
  FieldInput,
  FormContainer,
  NoticeBanner,
  Panel,
} from './Panel';

export function DisplayNameOnboarding() {
  const { palette } = useTheme();
  const { user, submitting, error, clearError, updateDisplayName } = useAuth();
  const { invite } = useWorkspace();
  const router = useRouter();
  const invitePreview = invite.preview;
  const suggestedName = user?.displayName ?? '';
  const [displayName, setDisplayName] = useState('');

  const trimmed = displayName.trim();

  async function handleSubmit() {
    if (submitting || !trimmed) return;
    if (await updateDisplayName(trimmed)) {
      router.replace('/');
    }
  }

  return (
    <View style={styles.container}>
      {invitePreview && invitePreview.status === 'active' && (
        <NoticeBanner
          tag="INVITE"
          tone="accent"
          message={`Choose your display name to finish pairing with ${invitePreview.inviterDisplayName}.`}
        />
      )}

      {error && <ErrorBanner message={error} onDismiss={clearError} />}

      <Panel title="CHOOSE DISPLAY NAME" meta="STEP 2 / 2">
        <Text style={[styles.hint, { color: palette.textMuted }]}>
          this is the name your partner sees on quests and notifications.
        </Text>

        <FormContainer gap={12} onSubmit={() => void handleSubmit()}>
          <FieldInput
            label="Display name"
            name="name"
            required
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

          <ActionButton
            submit
            variant="primary"
            disabled={submitting || !trimmed}
            label={submitting ? 'SAVING...' : 'CONTINUE →'}
            onPress={() => void handleSubmit()}
          />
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
});
