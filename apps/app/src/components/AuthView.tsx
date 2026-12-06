import type { InvitePreview, LoginInput, RegisterInput } from '@favory/api';
import { type ComponentRef, useRef, useState } from 'react';
import { StyleSheet, Text, type TextInput, View } from 'react-native';
import { IS_WEB } from '../services/api';
import { MONO_FONT, type Palette } from '../theme/palette';
import {
  ActionButton,
  ErrorBanner,
  FieldInput,
  FormContainer,
  NoticeBanner,
  Panel,
} from './Panel';

interface AuthViewProps {
  submitting: boolean;
  error: string | null;
  invitePreview: InvitePreview | null;
  palette: Palette;
  onClearError: () => void;
  onLogin: (input: LoginInput) => Promise<boolean>;
  onRegister: (input: RegisterInput) => Promise<boolean>;
}

export function AuthView({
  submitting,
  error,
  invitePreview,
  palette,
  onClearError,
  onLogin,
  onRegister,
}: AuthViewProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  // React Native Android maps `email`/`username` and `password`/`password-new`
  // (it rejects W3C web values `current-password`/`new-password` and disables autofill).
  const emailAutoComplete = mode === 'register' ? 'email' : 'username';
  const passwordAutoComplete = IS_WEB
    ? mode === 'register'
      ? 'new-password'
      : 'current-password'
    : mode === 'register'
      ? 'password-new'
      : 'password';

  function switchMode(nextMode: 'register' | 'login') {
    setMode(nextMode);
    onClearError();
  }

  async function handleSubmit() {
    if (submitting) return;
    if (mode === 'register') {
      await onRegister({ email: email.trim(), password });
    } else {
      await onLogin({ email: email.trim(), password });
    }
  }

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.hero,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.eyebrowRow}>
          <View style={[styles.liveDot, { backgroundColor: palette.accent }]} />
          <Text style={[styles.eyebrow, { color: palette.textMuted }]}>
            PARTNERQUEST · SHARED LOG
          </Text>
        </View>
        <Text style={[styles.headline, { color: palette.text }]}>
          QUESTS{' '}
          <Text style={{ color: palette.accent }}>FOR TWO.</Text>
        </Text>
        <Text style={[styles.subcopy, { color: palette.textMuted }]}>
          track favors, errands & offers between partners.
        </Text>
      </View>

      {invitePreview && invitePreview.status === 'active' && (
        <NoticeBanner
          tag="INVITE"
          tone="accent"
          palette={palette}
          message={`${invitePreview.inviterDisplayName} invited you to pair up. Sign in or create an account to continue.`}
        />
      )}

      {error && (
        <ErrorBanner message={error} palette={palette} onDismiss={onClearError} />
      )}

      <Panel
        title={mode === 'register' ? 'CREATE ACCOUNT' : 'SIGN IN'}
        meta={mode === 'register' ? 'STEP 1 / 2' : 'EXISTING'}
        palette={palette}
      >
        <View style={styles.modeRow} role="tablist" aria-label="Account mode">
          <ActionButton
            role="tab"
            selected={mode === 'register'}
            size="sm"
            variant={mode === 'register' ? 'accentOutline' : 'secondary'}
            label="REGISTER"
            palette={palette}
            style={styles.flexOne}
            onPress={() => switchMode('register')}
          />
          <ActionButton
            role="tab"
            selected={mode === 'login'}
            size="sm"
            variant={mode === 'login' ? 'accentOutline' : 'secondary'}
            label="SIGN IN"
            palette={palette}
            style={styles.flexOne}
            onPress={() => switchMode('login')}
          />
        </View>

        <FormContainer key={mode} gap={12} onSubmit={() => void handleSubmit()}>
          <FieldInput
            label="Email"
            name="email"
            required
            palette={palette}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            accessibilityHint="Account email address used to sign in"
            inputMode="email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={emailAutoComplete}
            importantForAutofill="yes"
            textContentType="username"
            enterKeyHint="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            maxLength={254}
            editable={!submitting}
          />

          <FieldInput
            inputRef={passwordInputRef}
            label="Password"
            name="password"
            required
            showPasswordToggle
            palette={palette}
            value={password}
            onChangeText={setPassword}
            placeholder={mode === 'register' ? '8+ characters' : 'Enter password'}
            accessibilityHint={
              mode === 'register'
                ? 'Choose a password with at least 8 characters'
                : 'Enter your account password'
            }
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={passwordAutoComplete}
            importantForAutofill="yes"
            textContentType={mode === 'register' ? 'newPassword' : 'password'}
            enterKeyHint="done"
            maxLength={128}
            editable={!submitting}
            onSubmitEditing={() => void handleSubmit()}
          />

          <ActionButton
            submit
            variant="primary"
            disabled={submitting}
            label={
              submitting
                ? 'LOADING...'
                : mode === 'register'
                  ? 'CREATE ACCOUNT →'
                  : 'SIGN IN →'
            }
            palette={palette}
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
  hero: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  liveDot: {
    width: 6,
    height: 6,
  },
  eyebrow: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  headline: {
    fontFamily: MONO_FONT,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
  },
  subcopy: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 17,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  flexOne: {
    flex: 1,
  },
});
