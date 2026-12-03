import type { ReactNode } from 'react';
import {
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
        <View style={[styles.airmailRow, { borderBottomColor: palette.border }]}>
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

interface PixelButtonProps {
  label: string;
  bg: string;
  fg: string;
  border: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
}

export function PixelButton({
  label,
  bg,
  fg,
  border,
  size = 'md',
  disabled = false,
  style,
  onPress,
}: PixelButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        size === 'sm' ? styles.btnSm : styles.btnMd,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.55 : 1 },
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
  palette: Palette;
}

export function FieldInput({ label, palette, style, ...props }: FieldInputProps) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: palette.text }]}>{label}</Text>
      <TextInput
        placeholderTextColor={palette.textMuted}
        {...props}
        style={[
          styles.input,
          {
            backgroundColor: palette.surfaceInset,
            borderColor: palette.border,
            color: palette.text,
          },
          style,
        ]}
      />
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
      style={[
        styles.errorBanner,
        { backgroundColor: palette.dangerBg, borderColor: palette.danger },
      ]}
    >
      <Text style={[styles.errorText, { color: palette.danger }]}>{message}</Text>
      <Pressable onPress={onDismiss}>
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
  btnTextMd: { fontFamily: PIXEL_FONT, fontSize: 12, fontWeight: '900' },
  btnTextSm: { fontFamily: PIXEL_FONT, fontSize: 10, fontWeight: '800' },
  field: { gap: 5 },
  fieldLabel: { fontSize: 13, fontWeight: '800' },
  input: {
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '600',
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
  errorDismiss: { fontFamily: PIXEL_FONT, fontSize: 11, fontWeight: '900' },
});
