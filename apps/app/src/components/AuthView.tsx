import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, type TextInput, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { IS_WEB, requestPasswordReset } from '../services/api';
import { getErrorMessage } from '../services/queries';
import { mono } from '../theme/palette';
import {
  ActionButton,
  ErrorBanner,
  FieldInput,
  FormContainer,
  NoticeBanner,
  Panel,
  StatusDot,
} from './Panel';

type AuthMode = 'register' | 'login' | 'forgot';

const MODE_COPY: Record<
  AuthMode,
  { title: string; meta: string; cta: string; busyCta: string }
> = {
  register: {
    title: 'CREATE ACCOUNT',
    meta: 'STEP 1 / 2',
    cta: 'CREATE ACCOUNT →',
    busyCta: 'LOADING...',
  },
  login: {
    title: 'SIGN IN',
    meta: 'EXISTING',
    cta: 'SIGN IN →',
    busyCta: 'LOADING...',
  },
  forgot: {
    title: 'RESET PASSWORD',
    meta: 'EMAIL LINK',
    cta: 'SEND RESET LINK →',
    busyCta: 'SENDING...',
  },
};

export function AuthView() {
  const { palette } = useTheme();
  const { submitting, error, clearError, login, register } = useAuth();
  const { invite } = useWorkspace();
  const { reset } = useLocalSearchParams<{ reset?: string }>();
  const invitePreview = invite.preview;

  const [mode, setMode] = useState<AuthMode>(() =>
    reset === '1' ? 'login' : 'register'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState<{ tag: string; message: string } | null>(() =>
    reset === '1'
      ? {
          tag: 'UPDATED',
          message: 'Your password was updated. Sign in with your new password.',
        }
      : null
  );
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const forgotMutation = useMutation({
    mutationFn: requestPasswordReset,
    meta: { localError: true },
    onMutate: () => setNotice(null),
    onSuccess: (message) => setNotice({ tag: 'CHECK EMAIL', message }),
  });

  useEffect(() => {
    if (reset === '1') {
      setMode('login');
      setNotice({
        tag: 'UPDATED',
        message: 'Your password was updated. Sign in with your new password.',
      });
    }
  }, [reset]);

  const copy = MODE_COPY[mode];
  const busy = submitting || forgotMutation.isPending;
  const activeError =
    mode === 'forgot'
      ? forgotMutation.error
        ? getErrorMessage(forgotMutation.error, 'Could not send reset link')
        : null
      : error;

  // React Native Android maps `email`/`username` and `password`/`password-new`
  // (it rejects W3C web values `current-password`/`new-password` and disables autofill).
  const passwordAutoComplete = IS_WEB
    ? mode === 'register'
      ? 'new-password'
      : 'current-password'
    : mode === 'register'
      ? 'password-new'
      : 'password';

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    clearError();
    forgotMutation.reset();
    setNotice(null);
  }

  async function handleSubmit() {
    if (busy) return;
    const trimmedEmail = email.trim();
    if (mode === 'forgot') {
      forgotMutation.mutate({ email: trimmedEmail });
    } else if (mode === 'register') {
      await register({ email: trimmedEmail, password });
    } else {
      await login({ email: trimmedEmail, password });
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
          <StatusDot color={palette.accent} />
          <Text style={[styles.eyebrow, { color: palette.textMuted }]}>
            PARTNERQUEST · SHARED LOG
          </Text>
        </View>
        <Text style={[styles.headline, { color: palette.text }]}>
          QUESTS <Text style={{ color: palette.accent }}>FOR TWO.</Text>
        </Text>
        <Text style={[styles.subcopy, { color: palette.textMuted }]}>
          track favors, errands & offers between partners.
        </Text>
      </View>

      {invitePreview?.status === 'active' && (
        <NoticeBanner
          tag="INVITE"
          tone="accent"
          message={`${invitePreview.inviterDisplayName} invited you to pair up. Sign in or create an account to continue.`}
        />
      )}

      {notice && (
        <NoticeBanner
          tag={notice.tag}
          tone="accent"
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      )}

      {activeError && (
        <ErrorBanner
          message={activeError}
          onDismiss={() => {
            clearError();
            forgotMutation.reset();
          }}
        />
      )}

      <Panel title={copy.title} meta={copy.meta}>
        {mode !== 'forgot' && (
          <View style={styles.modeRow} role="tablist" aria-label="Account mode">
            {(['register', 'login'] as const).map((tab) => (
              <ActionButton
                key={tab}
                role="tab"
                selected={mode === tab}
                size="sm"
                variant={mode === tab ? 'accentOutline' : 'secondary'}
                label={tab === 'register' ? 'REGISTER' : 'SIGN IN'}
                style={styles.flexOne}
                onPress={() => switchMode(tab)}
              />
            ))}
          </View>
        )}

        <FormContainer key={mode} gap={12} onSubmit={() => void handleSubmit()}>
          {mode === 'forgot' && (
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              enter your account email and we&apos;ll send a single-use reset link
              valid for 30 minutes.
            </Text>
          )}

          <FieldInput
            label="Email"
            name="email"
            required
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            inputMode="email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={mode === 'login' ? 'username' : 'email'}
            importantForAutofill="yes"
            textContentType="username"
            enterKeyHint={mode === 'forgot' ? 'send' : 'next'}
            submitBehavior="submit"
            onSubmitEditing={() =>
              mode === 'forgot'
                ? void handleSubmit()
                : passwordInputRef.current?.focus()
            }
            maxLength={254}
            editable={!busy}
          />

          {mode !== 'forgot' && (
            <FieldInput
              inputRef={passwordInputRef}
              label="Password"
              name="password"
              required
              showPasswordToggle
              value={password}
              onChangeText={setPassword}
              placeholder={mode === 'register' ? '8+ characters' : 'Enter password'}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={passwordAutoComplete}
              importantForAutofill="yes"
              textContentType={mode === 'register' ? 'newPassword' : 'password'}
              enterKeyHint="done"
              maxLength={128}
              editable={!busy}
              onSubmitEditing={() => void handleSubmit()}
            />
          )}

          <ActionButton
            submit
            variant="primary"
            disabled={busy || (mode === 'forgot' && !email.trim())}
            label={busy ? copy.busyCta : copy.cta}
            onPress={() => void handleSubmit()}
          />

          {mode === 'login' && (
            <Pressable
              role="button"
              disabled={busy}
              onPress={() => switchMode('forgot')}
              style={styles.forgotLink}
            >
              <Text style={[styles.forgotText, { color: palette.textMuted }]}>
                FORGOT PASSWORD?
              </Text>
            </Pressable>
          )}

          {mode === 'forgot' && (
            <ActionButton
              size="sm"
              variant="secondary"
              disabled={busy}
              label="← BACK TO SIGN IN"
              onPress={() => switchMode('login')}
            />
          )}
        </FormContainer>
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 12 },
  hero: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, gap: 6 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  eyebrow: mono(10, '700', 1.1),
  headline: mono(22, '900', 1),
  subcopy: mono(11, '400', undefined, { lineHeight: 17 }),
  hint: mono(11, '400', undefined, { lineHeight: 17 }),
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  flexOne: { flex: 1 },
  forgotLink: { alignSelf: 'center', paddingVertical: 4 },
  forgotText: mono(10, '700', 0.8),
});
