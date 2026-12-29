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
import { useTheme } from '../context/ThemeContext';
import { MONO_FONT, mono, type Palette } from '../theme/palette';

const IS_WEB = Platform.OS === 'web';

export type PanelTone = 'default' | 'accent' | 'amber' | 'danger';

export function StatusDot({ color, size = 6 }: { color: string; size?: number }) {
  return (
    <View
      aria-hidden
      style={{ width: size, height: size, backgroundColor: color, flexShrink: 0 }}
    />
  );
}

interface ChipProps {
  label: string;
  count?: number;
  selected: boolean;
  tone?: 'accent' | 'green' | 'amber';
  disabled?: boolean;
  onPress: () => void;
}

export function Chip({
  label,
  count,
  selected,
  tone = 'accent',
  disabled = false,
  onPress,
}: ChipProps) {
  const { palette } = useTheme();
  const activeBorder =
    tone === 'green'
      ? palette.greenBorder
      : tone === 'amber'
        ? palette.amberBorder
        : palette.accentBorder;
  const activeBg =
    tone === 'green'
      ? palette.greenSoft
      : tone === 'amber'
        ? palette.amberSoft
        : palette.accentSoft;
  const activeFg =
    tone === 'green'
      ? palette.green
      : tone === 'amber'
        ? palette.amber
        : palette.accent;

  return (
    <Pressable
      role="button"
      aria-pressed={selected}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: selected ? activeBorder : palette.border,
          backgroundColor: selected ? activeBg : palette.surfaceInset,
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.chipLabel,
          { color: selected ? activeFg : palette.textMuted },
        ]}
      >
        {label}
      </Text>
      {typeof count === 'number' && (
        <Text
          style={[
            styles.chipCount,
            { color: selected ? activeFg : palette.textDim },
          ]}
        >
          {count}
        </Text>
      )}
    </Pressable>
  );
}

interface PanelProps {
  title?: string;
  meta?: string;
  tone?: PanelTone;
  dotColor?: string;
  noPadding?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function Panel({
  title,
  meta,
  tone = 'default',
  dotColor,
  noPadding = false,
  compact = false,
  style,
  children,
}: PanelProps) {
  const { palette } = useTheme();
  const headingId = useId();
  const borderColor =
    tone === 'accent'
      ? palette.accentBorder
      : tone === 'amber'
        ? palette.amberBorder
        : tone === 'danger'
          ? palette.dangerBorder
          : palette.border;
  const bgColor =
    tone === 'amber'
      ? palette.amberSoft
      : tone === 'danger'
        ? palette.dangerSoft
        : palette.surface;
  const indicatorColor =
    dotColor ??
    (tone === 'amber'
      ? palette.amber
      : tone === 'danger'
        ? palette.danger
        : palette.accent);

  return (
    <View
      role="region"
      aria-labelledby={title ? headingId : undefined}
      style={[
        styles.card,
        { backgroundColor: bgColor, borderColor },
        style,
      ]}
    >
      {title && (
        <View
          style={[
            styles.header,
            compact && styles.headerCompact,
            {
              borderBottomColor:
                tone === 'default' ? palette.borderSubtle : borderColor,
            },
          ]}
        >
          <View style={styles.headerLeft}>
            <StatusDot color={indicatorColor} />
            <Text style={[styles.slash, { color: palette.textDim }]}>//</Text>
            <Text
              nativeID={headingId}
              role="heading"
              aria-level={2}
              numberOfLines={1}
              style={[
                styles.title,
                { color: tone === 'amber' ? palette.amber : palette.text },
              ]}
            >
              {title}
            </Text>
          </View>

          {meta ? (
            <Text style={[styles.meta, { color: palette.textMuted }]}>{meta}</Text>
          ) : null}
        </View>
      )}

      <View style={!noPadding && (compact ? styles.bodyCompact : styles.body)}>
        {children}
      </View>
    </View>
  );
}

interface FormContainerProps {
  onSubmit: () => void;
  gap?: number;
  children: ReactNode;
}

/** Renders a real HTML <form> on web (enabling browser autofill & Enter submit) and a View on native. */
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

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accentOutline'
  | 'success'
  | 'danger'
  | 'ghost';

interface ActionButtonProps {
  label: string;
  variant?: ButtonVariant;
  size?: 'xs' | 'sm' | 'md';
  disabled?: boolean;
  submit?: boolean;
  role?: 'button' | 'tab';
  selected?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

function getButtonColors(variant: ButtonVariant, palette: Palette) {
  switch (variant) {
    case 'primary':
      return {
        bg: palette.accent,
        fg: palette.accentContrast,
        border: palette.accent,
      };
    case 'accentOutline':
      return {
        bg: palette.accentSoft,
        fg: palette.accent,
        border: palette.accentBorder,
      };
    case 'success':
      return {
        bg: palette.greenSoft,
        fg: palette.green,
        border: palette.greenBorder,
      };
    case 'danger':
      return {
        bg: palette.dangerSoft,
        fg: palette.danger,
        border: palette.dangerBorder,
      };
    case 'ghost':
      return {
        bg: 'transparent',
        fg: palette.textMuted,
        border: 'transparent',
      };
    case 'secondary':
    default:
      return {
        bg: palette.surfaceElevated,
        fg: palette.text,
        border: palette.borderStrong,
      };
  }
}

const BUTTON_SIZES = {
  xs: {
    minHeight: 28,
    padX: 9,
    padY: 4,
    fontSize: 10,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
  },
  sm: {
    minHeight: 32,
    padX: 11,
    padY: 6,
    fontSize: 11,
    fontWeight: '700' as const,
    letterSpacing: 0.6,
  },
  md: {
    minHeight: 42,
    padX: 14,
    padY: 9,
    fontSize: 12,
    fontWeight: '800' as const,
    letterSpacing: 0.7,
  },
};

export function ActionButton({
  label,
  variant = 'secondary',
  size = 'md',
  disabled = false,
  submit = false,
  role = 'button',
  selected,
  accessibilityLabel,
  style,
  onPress,
}: ActionButtonProps) {
  const { palette } = useTheme();
  const [focused, setFocused] = useState(false);
  const colors = getButtonColors(variant, palette);
  const metrics = BUTTON_SIZES[size];

  if (IS_WEB && submit) {
    return (
      <button
        type="submit"
        disabled={disabled}
        aria-label={accessibilityLabel}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          minHeight: metrics.minHeight,
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: focused ? palette.accent : colors.border,
          backgroundColor: colors.bg,
          color: colors.fg,
          paddingLeft: metrics.padX,
          paddingRight: metrics.padX,
          paddingTop: metrics.padY,
          paddingBottom: metrics.padY,
          fontFamily: MONO_FONT,
          fontSize: metrics.fontSize,
          fontWeight: Number(metrics.fontWeight),
          letterSpacing: `${metrics.letterSpacing}px`,
          opacity: disabled ? 0.45 : 1,
          cursor: disabled ? 'not-allowed' : 'pointer',
          outline: focused ? `2px solid ${palette.accentBorder}` : 'none',
          outlineOffset: 1,
          borderRadius: 1,
          width: '100%',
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
      style={({ pressed }) => [
        styles.btnBase,
        {
          minHeight: metrics.minHeight,
          paddingHorizontal: metrics.padX,
          paddingVertical: metrics.padY,
          backgroundColor: colors.bg,
          borderColor: focused ? palette.accent : colors.border,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.btnText,
          {
            fontSize: metrics.fontSize,
            fontWeight: metrics.fontWeight,
            letterSpacing: metrics.letterSpacing,
            color: colors.fg,
          },
        ]}
      >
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
  style,
  ...props
}: FieldInputProps) {
  const { palette } = useTheme();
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
        style={[styles.fieldLabel, { color: palette.textMuted }]}
      >
        {label.toUpperCase()}
      </Text>
      <View style={styles.inputRow}>
        <TextInput
          {...props}
          ref={inputRef}
          id={inputId}
          aria-labelledby={labelId}
          accessibilityLabel={label}
          aria-required={required}
          placeholderTextColor={palette.textDim}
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
              borderColor: focused ? palette.accent : palette.border,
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
                backgroundColor: palette.surfaceElevated,
                borderColor: focused ? palette.accent : palette.border,
              },
            ]}
          >
            <Text style={[styles.toggleText, { color: palette.textMuted }]}>
              {revealed ? 'HIDE' : 'SHOW'}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

interface NoticeBannerProps {
  tag: string;
  message: string;
  tone?: 'accent' | 'amber' | 'danger';
  actions?: ReactNode;
  onDismiss?: () => void;
}

export function NoticeBanner({
  tag,
  message,
  tone = 'accent',
  actions,
  onDismiss,
}: NoticeBannerProps) {
  const { palette } = useTheme();
  const colors =
    tone === 'danger'
      ? { bg: palette.dangerSoft, border: palette.dangerBorder, fg: palette.danger }
      : tone === 'amber'
        ? { bg: palette.amberSoft, border: palette.amberBorder, fg: palette.amber }
        : { bg: palette.accentSoft, border: palette.accentBorder, fg: palette.accent };

  return (
    <View
      role={tone === 'danger' ? 'alert' : 'status'}
      aria-live={tone === 'danger' ? 'assertive' : 'polite'}
      style={[
        styles.noticeBox,
        { backgroundColor: colors.bg, borderColor: colors.border },
      ]}
    >
      <View style={styles.noticeRow}>
        <View style={[styles.noticeTag, { borderColor: colors.border }]}>
          <Text style={[styles.noticeTagText, { color: colors.fg }]}>{tag}</Text>
        </View>
        <Text style={[styles.noticeText, { color: palette.text }]}>{message}</Text>
        {onDismiss && (
          <Pressable
            role="button"
            aria-label="Dismiss"
            onPress={onDismiss}
            style={styles.dismissBtn}
          >
            <Text style={[styles.dismissGlyph, { color: palette.textMuted }]}>×</Text>
          </Pressable>
        )}
      </View>
      {actions ? <View style={styles.noticeActions}>{actions}</View> : null}
    </View>
  );
}

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <NoticeBanner
      tag="ERROR"
      message={message}
      tone="danger"
      onDismiss={onDismiss}
    />
  );
}

export function NoPartnerPanel({
  title,
  meta,
  message,
  compact = false,
  onOpenPartners,
}: {
  title: string;
  meta?: string;
  message: string;
  compact?: boolean;
  onOpenPartners: () => void;
}) {
  const { palette } = useTheme();
  if (compact) {
    return (
      <View
        role="region"
        aria-label={title}
        style={[
          styles.compactCallout,
          {
            backgroundColor: palette.amberSoft,
            borderColor: palette.amberBorder,
          },
        ]}
      >
        <StatusDot color={palette.amber} />
        <Text
          numberOfLines={2}
          style={[styles.compactCalloutText, { color: palette.textSecondary }]}
        >
          {message}
        </Text>
        <ActionButton
          size="xs"
          variant="primary"
          label="PARTNERS →"
          onPress={onOpenPartners}
        />
      </View>
    );
  }
  return (
    <Panel title={title} meta={meta} tone="amber" dotColor={palette.amber}>
      <View style={styles.calloutRow}>
        <Text style={[styles.calloutText, { color: palette.textSecondary }]}>
          {message}
        </Text>
        <ActionButton
          size="sm"
          variant="primary"
          label="OPEN PARTNERS →"
          onPress={onOpenPartners}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerCompact: {
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 0,
  },
  slash: mono(11, '700'),
  title: mono(12, '800', 1.1, { flexShrink: 1 }),
  meta: mono(10, '600', 0.7),
  body: { padding: 14 },
  bodyCompact: { padding: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  chipLabel: mono(10, '700', 0.6),
  chipCount: mono(10, '700'),
  btnBase: {
    borderWidth: 1,
    borderRadius: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontFamily: MONO_FONT },
  field: { gap: 6 },
  fieldLabel: mono(10, '700', 0.9),
  inputRow: { flexDirection: 'row', alignItems: 'stretch' },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '500',
  },
  inputWithToggle: { borderRightWidth: 0 },
  toggleBtn: {
    borderWidth: 1,
    borderRadius: 1,
    paddingHorizontal: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: mono(10, '700', 0.6),
  noticeBox: {
    borderWidth: 1,
    borderRadius: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  noticeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  noticeTag: { borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2 },
  noticeTagText: mono(10, '800', 0.8),
  noticeText: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: '500' },
  noticeActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dismissBtn: { paddingHorizontal: 6, paddingVertical: 2 },
  dismissGlyph: mono(16, '700'),
  calloutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  calloutText: { flex: 1, minWidth: 200, fontSize: 13, lineHeight: 19 },
  compactCallout: {
    borderWidth: 1,
    borderRadius: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactCalloutText: { flex: 1, fontSize: 12, lineHeight: 16 },
});
