import {
  type ComponentRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';
import { PIXEL_FONT, type Palette } from '../theme/palette';

const IS_WEB = Platform.OS === 'web';

export type PanelVariant = 'board' | 'composer' | 'postcard' | 'roster' | 'cartridge';

interface PanelProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  variant?: PanelVariant;
  tone?: 'rose' | 'mint';
  palette: Palette;
  children: ReactNode;
}

const AIRMAIL_PATTERN = [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2] as const;

export function Panel({
  title,
  subtitle,
  badge,
  variant = 'cartridge',
  tone = 'rose',
  palette,
  children,
}: PanelProps) {
  const headingId = useId();
  const headerBg =
    variant === 'board'
      ? palette.butter
      : variant === 'roster'
        ? palette.lavender
        : variant === 'postcard'
          ? palette.surface
          : variant === 'composer'
            ? tone === 'mint'
              ? palette.mintSoft
              : palette.roseSoft
            : palette.skySoft;

  const highContrastHeader = variant === 'board' || variant === 'roster';
  const stripeColors = [palette.rose, palette.surface, palette.sky];

  return (
    <View
      role="region"
      aria-labelledby={title ? headingId : undefined}
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          shadowColor: palette.shadow,
        },
      ]}
    >
      {variant === 'postcard' && (
        <View
          aria-hidden
          style={[styles.airmailRow, { borderBottomColor: palette.border }]}
        >
          {AIRMAIL_PATTERN.map((idx, pos) => (
            <View
              key={pos}
              style={[styles.airmailBlock, { backgroundColor: stripeColors[idx] }]}
            />
          ))}
        </View>
      )}

      {title && (
        <View
          style={[
            styles.header,
            {
              backgroundColor: headerBg,
              borderBottomColor:
                variant === 'postcard' ? palette.borderSoft : palette.border,
              borderStyle: variant === 'postcard' ? 'dashed' : 'solid',
            },
          ]}
        >
          <View style={styles.titleWrap}>
            <Text
              nativeID={headingId}
              role="heading"
              aria-level={2}
              style={[
                styles.title,
                { color: highContrastHeader ? palette.accentContrast : palette.text },
              ]}
            >
              {title}
            </Text>
            {subtitle && (
              <Text
                style={[
                  styles.subtitle,
                  {
                    color: highContrastHeader
                      ? palette.accentContrast
                      : palette.textMuted,
                  },
                ]}
              >
                {subtitle}
              </Text>
            )}
          </View>

          {badge ? (
            <View
              style={[
                styles.badge,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: palette.text }]}>{badge}</Text>
            </View>
          ) : variant === 'postcard' ? (
            <View
              aria-hidden
              style={[
                styles.stamp,
                { backgroundColor: palette.roseSoft, borderColor: palette.roseDeep },
              ]}
            >
              <Text style={[styles.stampText, { color: palette.roseDeep }]}>7D</Text>
            </View>
          ) : null}
        </View>
      )}

      <View style={styles.body}>{children}</View>
    </View>
  );
}

interface FormContainerProps {
  onSubmit: () => void;
  gap?: number;
  children: ReactNode;
}

/** Renders a real HTML <form> on web (enabling Chrome autofill/password generator & Enter submit) and a View on native. */
export function FormContainer({
  onSubmit,
  gap = 12,
  children,
}: FormContainerProps) {
  if (IS_WEB) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        style={{ display: 'flex', flexDirection: 'column', gap }}
      >
        {children}
      </form>
    );
  }

  return <View style={{ gap }}>{children}</View>;
}

interface PixelButtonProps {
  label: string;
  bg: string;
  fg: string;
  border: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  submit?: boolean;
  role?: 'button' | 'tab';
  selected?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

export function PixelButton({
  label,
  bg,
  fg,
  border,
  size = 'md',
  disabled = false,
  submit = false,
  role = 'button',
  selected,
  accessibilityLabel,
  style,
  onPress,
}: PixelButtonProps) {
  const [focused, setFocused] = useState(false);

  if (IS_WEB && submit) {
    return (
      <button
        type="submit"
        disabled={disabled}
        aria-label={accessibilityLabel}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          minHeight: size === 'sm' ? 32 : 45,
          borderWidth: 2,
          borderStyle: 'solid',
          borderColor: border,
          backgroundColor: bg,
          color: fg,
          paddingLeft: size === 'sm' ? 11 : 14,
          paddingRight: size === 'sm' ? 11 : 14,
          paddingTop: size === 'sm' ? 7 : 10,
          paddingBottom: size === 'sm' ? 7 : 10,
          fontFamily: PIXEL_FONT,
          fontSize: size === 'sm' ? 10 : 12,
          fontWeight: 900,
          opacity: disabled ? 0.55 : 1,
          cursor: disabled ? 'not-allowed' : 'pointer',
          outline: focused ? `3px solid ${border}` : 'none',
          outlineOffset: 2,
          borderRadius: 0,
        }}
      >
        {label}
      </button>
    );
  }

  return (
    <Pressable
      role={role}
      aria-selected={role === 'tab' ? selected : undefined}
      aria-label={accessibilityLabel}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPress={onPress}
      style={[
        size === 'sm' ? styles.btnSm : styles.btnMd,
        {
          backgroundColor: bg,
          borderColor: border,
          opacity: disabled ? 0.55 : 1,
        },
        focused && styles.focusedRing,
        style,
      ]}
    >
      <Text style={[size === 'sm' ? styles.btnTextSm : styles.btnTextMd, { color: fg }]}>
        {label}
      </Text>
    </Pressable>
  );
}

interface FieldInputProps extends TextInputProps {
  label: string;
  name?: string;
  required?: boolean;
  showPasswordToggle?: boolean;
  inputRef?: RefObject<ComponentRef<typeof TextInput> | null>;
  palette: Palette;
}

export function FieldInput({
  label,
  name,
  required,
  showPasswordToggle = false,
  inputRef: externalRef,
  secureTextEntry,
  onFocus,
  onBlur,
  palette,
  style,
  ...props
}: FieldInputProps) {
  const inputId = useId();
  const labelId = useId();
  const internalRef = useRef<ComponentRef<typeof TextInput>>(null);
  const inputRef = externalRef ?? internalRef;
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  // Forward HTML `name` & `required` attributes on web so browser password managers identify fields reliably
  useEffect(() => {
    if (!IS_WEB) return;
    const node = inputRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.setAttribute !== 'function') return;
    if (name) node.setAttribute('name', name);
    if (required) node.setAttribute('required', '');
    else node.removeAttribute('required');
  }, [inputRef, name, required]);

  const effectiveSecure = Boolean(secureTextEntry) && !revealed;

  return (
    <View style={styles.field}>
      <Text
        nativeID={labelId}
        onPress={() => inputRef.current?.focus()}
        style={[styles.fieldLabel, { color: palette.text }]}
      >
        {label}
      </Text>
      <View style={styles.inputRow}>
        <TextInput
          {...props}
          ref={inputRef}
          id={inputId}
          aria-labelledby={labelId}
          accessibilityLabel={label}
          aria-required={required}
          placeholderTextColor={palette.textMuted}
          secureTextEntry={effectiveSecure}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            showPasswordToggle && styles.inputWithToggle,
            {
              backgroundColor: palette.surfaceInset,
              borderColor: focused ? palette.skyDeep : palette.border,
              color: palette.text,
            },
            style,
          ]}
        />
        {showPasswordToggle && (
          <Pressable
            role="button"
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
            onPress={() => setRevealed((prev) => !prev)}
            style={[
              styles.toggleBtn,
              {
                backgroundColor: palette.surfaceMuted,
                borderColor: focused ? palette.skyDeep : palette.border,
              },
            ]}
          >
            <Text style={[styles.toggleText, { color: palette.text }]}>
              {revealed ? 'HIDE' : 'SHOW'}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function ErrorBanner({
  message,
  palette,
  onDismiss,
}: {
  message: string;
  palette: Palette;
  onDismiss: () => void;
}) {
  return (
    <View
      role="alert"
      aria-live="assertive"
      style={[
        styles.errorBanner,
        { backgroundColor: palette.dangerBg, borderColor: palette.danger },
      ]}
    >
      <Text style={[styles.errorText, { color: palette.danger }]}>{message}</Text>
      <Pressable
        role="button"
        aria-label="Dismiss error"
        onPress={onDismiss}
        style={styles.dismissPad}
      >
        <Text style={[styles.errorDismiss, { color: palette.danger }]}>OK</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2,
    elevation: 3,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 0,
  },
  airmailRow: { flexDirection: 'row', height: 9, borderBottomWidth: 2 },
  airmailBlock: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 2,
  },
  titleWrap: { flex: 1, gap: 2 },
  title: { fontFamily: PIXEL_FONT, fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  subtitle: { fontSize: 12, fontWeight: '600', opacity: 0.85 },
  badge: { borderWidth: 2, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: PIXEL_FONT, fontSize: 11, fontWeight: '800' },
  stamp: { borderWidth: 2, borderStyle: 'dashed', paddingHorizontal: 7, paddingVertical: 3 },
  stampText: { fontFamily: PIXEL_FONT, fontSize: 10, fontWeight: '800' },
  body: { padding: 14 },
  btnMd: {
    minHeight: 45,
    borderWidth: 2,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSm: {
    borderWidth: 2,
    paddingHorizontal: 11,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusedRing: {
    transform: [{ translateY: -1 }],
  },
  btnTextMd: { fontFamily: PIXEL_FONT, fontSize: 12, fontWeight: '900' },
  btnTextSm: { fontFamily: PIXEL_FONT, fontSize: 10, fontWeight: '800' },
  field: { gap: 5 },
  fieldLabel: { fontSize: 13, fontWeight: '800' },
  inputRow: { flexDirection: 'row', alignItems: 'stretch' },
  input: {
    flex: 1,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '600',
  },
  inputWithToggle: {
    borderRightWidth: 0,
  },
  toggleBtn: {
    borderWidth: 2,
    paddingHorizontal: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    fontFamily: PIXEL_FONT,
    fontSize: 10,
    fontWeight: '800',
  },
  errorBanner: {
    borderWidth: 2,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '700' },
  dismissPad: { paddingHorizontal: 6, paddingVertical: 4 },
  errorDismiss: { fontFamily: PIXEL_FONT, fontSize: 11, fontWeight: '900' },
});
