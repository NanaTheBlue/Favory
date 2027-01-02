import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, type TextInput, View } from 'react-native';
import { AppShell } from '../components/AppShell';
import {
  ActionButton,
  ErrorBanner,
  FieldInput,
  FormContainer,
  NoticeBanner,
  Panel,
} from '../components/Panel';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { IS_WEB, resetPassword } from '../services/api';
import { getErrorMessage } from '../services/queries';
import { mono } from '../theme/palette';

export default function ResetPasswordScreen() {
  const { clearSession } = useAuth();
  const { palette } = useTheme();
  const { token } = useLocalSearchParams<{ token?: string | string[] }>();
  const router = useRouter();
  const paramToken = (Array.isArray(token) ? token[0] : token)?.trim() ?? '';
  const [rawToken, setRawToken] = useState(paramToken);

  useEffect(() => {
    if (paramToken) setRawToken(paramToken);
    if (!IS_WEB || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has('token')) return;
    url.searchParams.delete('token');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, [paramToken]);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);

  const resetMutation = useMutation({
    mutationFn: resetPassword,
    meta: { localError: true },
    onMutate: () => setValidationError(null),
    onSuccess: () => {
      clearSession();
      router.replace({ pathname: '/login', params: { reset: '1' } });
    },
  });

  const error =
    validationError ??
    (resetMutation.error
      ? getErrorMessage(resetMutation.error, 'Could not reset password')
      : null);
  const sharedPasswordProps = {
    required: true,
    showPasswordToggle: true,
    secureTextEntry: true,
    autoCapitalize: 'none' as const,
    autoCorrect: false,
    autoComplete: (IS_WEB ? 'new-password' : 'password-new') as
      | 'new-password'
      | 'password-new',
    importantForAutofill: 'yes' as const,
    textContentType: 'newPassword' as const,
    maxLength: 128,
    editable: !resetMutation.isPending,
  };

  function handleSubmit() {
    if (resetMutation.isPending || !rawToken) return;
    if (password.length < 8) {
      setValidationError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setValidationError('Passwords do not match');
      return;
    }
    resetMutation.mutate({ token: rawToken, password });
  }

  return (
    <AppShell centered>
      <View style={styles.container}>
        {error && (
          <ErrorBanner
            message={error}
            onDismiss={() => {
              setValidationError(null);
              resetMutation.reset();
            }}
          />
        )}

        {!rawToken ? (
          <NoticeBanner
            tag="INVALID LINK"
            tone="danger"
            message="This password reset link is missing a token. Request a fresh link from the sign-in screen."
            actions={
              <ActionButton
                size="sm"
                variant="primary"
                label="GO TO SIGN IN →"
                onPress={() => router.replace('/login')}
              />
            }
          />
        ) : (
          <Panel title="CHOOSE NEW PASSWORD" meta="RESET">
            <FormContainer gap={12} onSubmit={handleSubmit}>
              <Text style={[styles.hint, { color: palette.textMuted }]}>
                pick a new password (8+ characters). all existing sessions will be
                signed out automatically.
              </Text>

              <FieldInput
                {...sharedPasswordProps}
                label="New password"
                name="new-password"
                value={password}
                onChangeText={setPassword}
                placeholder="8+ characters"
                enterKeyHint="next"
                submitBehavior="submit"
                onSubmitEditing={() => confirmRef.current?.focus()}
              />

              <FieldInput
                {...sharedPasswordProps}
                inputRef={confirmRef}
                label="Confirm new password"
                name="confirm-password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter password"
                enterKeyHint="done"
                onSubmitEditing={handleSubmit}
              />

              <ActionButton
                submit
                variant="primary"
                disabled={resetMutation.isPending || !password || !confirmPassword}
                label={resetMutation.isPending ? 'UPDATING...' : 'UPDATE PASSWORD →'}
                onPress={handleSubmit}
              />

              <ActionButton
                size="sm"
                variant="secondary"
                disabled={resetMutation.isPending}
                label="← BACK TO SIGN IN"
                onPress={() => router.replace('/login')}
              />
            </FormContainer>
          </Panel>
        )}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 12 },
  hint: mono(11, '400', undefined, { lineHeight: 17 }),
});
