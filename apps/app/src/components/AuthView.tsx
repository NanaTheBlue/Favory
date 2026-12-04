import type { InvitePreview, LoginInput, RegisterInput } from '@favory/api';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PIXEL_FONT, type Palette } from '../theme/palette';
import { ErrorBanner, FieldInput, FormContainer, Panel, PixelButton } from './Panel';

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
  const isDesktop = useWindowDimensions().width >= 900;
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const steps = [
    {
      emoji: '💖',
      title: '01 · CREATE SAVE FILE',
      desc: 'Sign up in seconds',
      stripe: palette.rose,
      bg: palette.roseSoft,
    },
    {
      emoji: '💌',
      title: '02 · SEND LOVE LETTER',
      desc: 'Share a one-tap invite URL across web & Android',
      stripe: palette.sky,
      bg: palette.skySoft,
    },
    {
      emoji: '🍰',
      title: '03 · TRADE FAVOR TICKETS',
      desc: 'Coffee runs, rides & cozy treats',
      stripe: palette.mint,
      bg: palette.mintSoft,
    },
  ];

  function switchMode(nextMode: 'register' | 'login') {
    setMode(nextMode);
    onClearError();
  }

  async function handleSubmit() {
    if (submitting) return;
    if (mode === 'register') {
      await onRegister({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
      });
    } else {
      await onLogin({ email: email.trim(), password });
    }
  }

  const inviteBanner =
    invitePreview && invitePreview.status === 'active' ? (
      <View
        style={[
          styles.inviteNote,
          { backgroundColor: palette.butterSoft, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.inviteNoteText, { color: palette.text }]}>
          💌 {invitePreview.inviterDisplayName} sent you a partner invite! Sign in or
          create an account to pair up.
        </Text>
      </View>
    ) : null;

  return (
    <View
      style={[
        styles.container,
        isDesktop ? styles.containerDesktop : styles.containerMobile,
      ]}
    >
      {isDesktop ? (
        <View style={[styles.column, styles.heroDesktop]}>
          <View
            style={[
              styles.heroScreen,
              { backgroundColor: palette.bezelBg, borderColor: palette.border },
            ]}
          >
            <View
              style={[
                styles.heroHeader,
                { backgroundColor: palette.bezelChip, borderBottomColor: palette.border },
              ]}
            >
              <Text style={[styles.heroTag, { color: palette.butter }]}>
                2-PLAYER CO-OP
              </Text>
              <View style={styles.dots}>
                {[palette.rose, palette.butter, palette.mint].map((color, i) => (
                  <View key={i} style={[styles.dot, { backgroundColor: color }]} />
                ))}
              </View>
            </View>

            <View style={styles.heroBody}>
              <Text style={[styles.heroTitle, { color: palette.bezelText }]}>
                PLAYER 1 + PLAYER 2
              </Text>
              <Text style={[styles.heroCopy, { color: palette.bezelMuted }]}>
                A cozy quest log for couples — send a love-letter link and trade
                coffee runs, rides, and sweet favors like collectible tickets.
              </Text>
            </View>
          </View>

          {inviteBanner}

          <View style={styles.stepsList}>
            {steps.map((step) => (
              <View
                key={step.title}
                style={[
                  styles.stepRow,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    borderLeftColor: step.stripe,
                  },
                ]}
              >
                <View
                  style={[
                    styles.stepIcon,
                    { backgroundColor: step.bg, borderColor: palette.border },
                  ]}
                >
                  <Text style={styles.stepEmoji}>{step.emoji}</Text>
                </View>
                <View style={styles.stepText}>
                  <Text style={[styles.stepLabel, { color: palette.text }]}>
                    {step.title}
                  </Text>
                  <Text style={[styles.stepDesc, { color: palette.textMuted }]}>
                    {step.desc}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.mobileIntro}>
          <View
            style={[
              styles.mobileBanner,
              { backgroundColor: palette.bezelBg, borderColor: palette.border },
            ]}
          >
            <View style={styles.mobileBannerText}>
              <Text style={[styles.heroTag, { color: palette.butter }]}>
                2-PLAYER CO-OP
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.mobileTagline, { color: palette.bezelMuted }]}
              >
                💖 Save · 💌 Invite · 🍰 Favors
              </Text>
            </View>
            <View style={styles.dots}>
              {[palette.rose, palette.butter, palette.mint].map((color, i) => (
                <View key={i} style={[styles.dot, { backgroundColor: color }]} />
              ))}
            </View>
          </View>
          {inviteBanner}
        </View>
      )}

      <View style={[styles.column, isDesktop && styles.formDesktop]}>
        {error && (
          <ErrorBanner message={error} palette={palette} onDismiss={onClearError} />
        )}

        <Panel
          title={mode === 'register' ? 'NEW SAVE SLOT' : 'CONTINUE GAME'}
          subtitle={
            mode === 'register'
              ? 'Start your shared favor board'
              : 'Pick up right where you left off'
          }
          variant="cartridge"
          palette={palette}
        >
          <View
            style={[styles.modeRow, !isDesktop && styles.modeRowCompact]}
            role="tablist"
            aria-label="Account mode"
          >
            <PixelButton
              role="tab"
              selected={mode === 'register'}
              label="REGISTER"
              bg={mode === 'register' ? palette.rose : palette.surfaceInset}
              fg={mode === 'register' ? palette.accentContrast : palette.textMuted}
              border={palette.border}
              style={styles.flexOne}
              onPress={() => switchMode('register')}
            />
            <PixelButton
              role="tab"
              selected={mode === 'login'}
              label="SIGN IN"
              bg={mode === 'login' ? palette.sky : palette.surfaceInset}
              fg={mode === 'login' ? palette.accentContrast : palette.textMuted}
              border={palette.border}
              style={styles.flexOne}
              onPress={() => switchMode('login')}
            />
          </View>

          <FormContainer
            key={mode}
            gap={isDesktop ? 12 : 10}
            onSubmit={() => void handleSubmit()}
          >
            {mode === 'register' && (
              <FieldInput
                label="Display name"
                name="name"
                required
                palette={palette}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Alex"
                maxLength={60}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                enterKeyHint="next"
                editable={!submitting}
              />
            )}

            <FieldInput
              label="Email"
              name="email"
              required
              palette={palette}
              value={email}
              onChangeText={setEmail}
              placeholder="alex@example.com"
              inputMode="email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={mode === 'register' ? 'email' : 'username'}
              textContentType={mode === 'register' ? 'emailAddress' : 'username'}
              enterKeyHint="next"
              maxLength={254}
              editable={!submitting}
            />

            <FieldInput
              label="Password"
              name="password"
              required
              showPasswordToggle
              palette={palette}
              value={password}
              onChangeText={setPassword}
              placeholder={mode === 'register' ? '8+ characters' : 'Your password'}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              textContentType={mode === 'register' ? 'newPassword' : 'password'}
              enterKeyHint="done"
              maxLength={128}
              editable={!submitting}
              onSubmitEditing={() => void handleSubmit()}
            />

            <PixelButton
              submit
              disabled={submitting}
              label={
                submitting
                  ? 'LOADING...'
                  : mode === 'register'
                    ? 'START TOGETHER ♥'
                    : 'ENTER APP ♥'
              }
              bg={mode === 'register' ? palette.rose : palette.sky}
              fg={palette.accentContrast}
              border={palette.border}
              onPress={() => void handleSubmit()}
            />
          </FormContainer>
        </Panel>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  containerMobile: { gap: 10, width: '100%', maxWidth: 460, alignSelf: 'center' },
  containerDesktop: { flexDirection: 'row', alignItems: 'flex-start', gap: 24, marginTop: 8 },
  column: { gap: 12 },
  mobileIntro: { gap: 8 },
  mobileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 2,
  },
  mobileBannerText: { flex: 1, gap: 2 },
  mobileTagline: { fontSize: 12, fontWeight: '700' },
  heroDesktop: { flex: 1.08 },
  formDesktop: { flex: 1 },
  flexOne: { flex: 1 },
  heroScreen: { borderWidth: 2 },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderBottomWidth: 2,
  },
  heroTag: { fontFamily: PIXEL_FONT, fontSize: 10, fontWeight: '800' },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 8, height: 8 },
  heroBody: { padding: 18, gap: 8 },
  heroTitle: { fontFamily: PIXEL_FONT, fontSize: 18, fontWeight: '900' },
  heroCopy: { fontSize: 14, lineHeight: 21, fontWeight: '600' },
  stepsList: { gap: 9 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 10, borderWidth: 2, borderLeftWidth: 6 },
  stepIcon: { width: 34, height: 34, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stepEmoji: { fontSize: 16 },
  stepText: { flex: 1, gap: 1 },
  stepLabel: { fontFamily: PIXEL_FONT, fontSize: 11, fontWeight: '800' },
  stepDesc: { fontSize: 13, fontWeight: '600' },
  inviteNote: { borderWidth: 2, padding: 10 },
  inviteNoteText: { fontSize: 13, fontWeight: '700', lineHeight: 18 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  modeRowCompact: { marginBottom: 10 },
});
