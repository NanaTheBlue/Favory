import type { FavorCategory, FavorStatus } from '@favory/api';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

export type AccentKey = 'rose' | 'amber' | 'emerald' | 'ice';

export interface AccentPreset {
  key: AccentKey;
  label: string;
  solid: string;
  soft: string;
  border: string;
  contrast: string;
}

export const ACCENT_PRESETS: Record<AccentKey, AccentPreset> = {
  rose: {
    key: 'rose',
    label: 'ROSE',
    solid: '#ff4d8d',
    soft: 'rgba(255, 77, 141, 0.12)',
    border: 'rgba(255, 77, 141, 0.58)',
    contrast: '#120c13',
  },
  amber: {
    key: 'amber',
    label: 'AMBER',
    solid: '#f5a623',
    soft: 'rgba(245, 166, 35, 0.12)',
    border: 'rgba(245, 166, 35, 0.58)',
    contrast: '#140f08',
  },
  emerald: {
    key: 'emerald',
    label: 'MINT',
    solid: '#34d399',
    soft: 'rgba(52, 211, 153, 0.12)',
    border: 'rgba(52, 211, 153, 0.58)',
    contrast: '#091410',
  },
  ice: {
    key: 'ice',
    label: 'ICE',
    solid: '#60a5fa',
    soft: 'rgba(96, 165, 250, 0.12)',
    border: 'rgba(96, 165, 250, 0.58)',
    contrast: '#0a1019',
  },
};

export const ACCENT_KEYS: readonly AccentKey[] = ['rose', 'amber', 'emerald', 'ice'];

export interface Palette {
  accentKey: AccentKey;
  backdrop: string;
  rail: string;
  surface: string;
  surfaceElevated: string;
  surfaceInset: string;
  border: string;
  borderStrong: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textDim: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  accentContrast: string;
  green: string;
  greenSoft: string;
  greenBorder: string;
  amber: string;
  amberSoft: string;
  amberBorder: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  scrim: string;
}

export function buildPalette(accentKey: AccentKey): Palette {
  const accent = ACCENT_PRESETS[accentKey];
  return {
    accentKey,
    backdrop: '#120d14',
    rail: '#141317',
    surface: '#17161c',
    surfaceElevated: '#1d1b23',
    surfaceInset: '#100f14',
    border: '#2c2834',
    borderStrong: '#403a4c',
    borderSubtle: '#211e28',
    text: '#f2eef7',
    textSecondary: '#b9b1c4',
    textMuted: '#7e778a',
    textDim: '#565061',
    accent: accent.solid,
    accentSoft: accent.soft,
    accentBorder: accent.border,
    accentContrast: accent.contrast,
    green: '#4ade80',
    greenSoft: 'rgba(74, 222, 128, 0.10)',
    greenBorder: 'rgba(74, 222, 128, 0.45)',
    amber: '#f5a623',
    amberSoft: 'rgba(245, 166, 35, 0.09)',
    amberBorder: 'rgba(245, 166, 35, 0.45)',
    danger: '#fb7185',
    dangerSoft: 'rgba(244, 63, 94, 0.10)',
    dangerBorder: 'rgba(244, 63, 94, 0.48)',
    scrim: 'rgba(8, 6, 11, 0.76)',
  };
}

export const MONO_FONT = Platform.select({
  web: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  android: 'monospace',
  ios: 'Menlo',
  default: 'monospace',
});

const ACCENT_STORAGE_KEY = 'partnerquest_accent';

function readStoredAccent(): AccentKey {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'rose';
  try {
    const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY) as AccentKey | null;
    return saved && saved in ACCENT_PRESETS ? saved : 'rose';
  } catch {
    return 'rose';
  }
}

export function useTheme() {
  const [accentKey, setAccentKeyState] = useState<AccentKey>(readStoredAccent);

  const setAccentKey = useCallback((next: AccentKey) => {
    setAccentKeyState(next);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(ACCENT_STORAGE_KEY, next);
      } catch {
        // Ignore private browsing storage restrictions
      }
    }
  }, []);

  // Ensure web document background matches dark backdrop with zero flash
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = '#120d14';
    document.body.style.backgroundColor = '#120d14';
    document.body.style.color = '#f2eef7';
  }, []);

  return {
    palette: buildPalette(accentKey),
    accentKey,
    setAccentKey,
  };
}

export function getCategoryLabel(category: FavorCategory): string {
  switch (category) {
    case 'errand':
      return 'ERRAND';
    case 'chore':
      return 'CHORE';
    case 'ride':
      return 'RIDE';
    case 'food':
      return 'FOOD';
    case 'other':
      return 'OTHER';
    case 'general':
    default:
      return 'GENERAL';
  }
}

export function getStatusStyle(
  status: FavorStatus,
  palette: Palette
): { dot: string; fg: string; bg: string; border: string; label: string } {
  switch (status) {
    case 'pending':
      return {
        dot: palette.amber,
        fg: palette.amber,
        bg: palette.amberSoft,
        border: palette.amberBorder,
        label: 'WAITING',
      };
    case 'accepted':
      return {
        dot: palette.green,
        fg: palette.green,
        bg: palette.greenSoft,
        border: palette.greenBorder,
        label: 'ACTIVE',
      };
    case 'completed':
      return {
        dot: palette.textMuted,
        fg: palette.textSecondary,
        bg: palette.surfaceInset,
        border: palette.border,
        label: 'DONE',
      };
    case 'declined':
      return {
        dot: palette.danger,
        fg: palette.danger,
        bg: palette.dangerSoft,
        border: palette.dangerBorder,
        label: 'DECLINED',
      };
    case 'cancelled':
      return {
        dot: palette.textDim,
        fg: palette.textMuted,
        bg: palette.surfaceInset,
        border: palette.border,
        label: 'CANCELLED',
      };
  }
}
