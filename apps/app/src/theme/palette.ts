import type { FavorCategory, FavorStatus } from '@favory/api';
import { Platform, useColorScheme } from 'react-native';

export interface Palette {
  isDark: boolean;
  bg: string;
  bgGrid: string;
  surface: string;
  surfaceMuted: string;
  surfaceInset: string;
  text: string;
  textMuted: string;
  border: string;
  borderSoft: string;
  shadow: string;
  bezelBg: string;
  bezelText: string;
  bezelMuted: string;
  bezelChip: string;
  rose: string;
  roseSoft: string;
  roseDeep: string;
  mint: string;
  mintSoft: string;
  mintDeep: string;
  butter: string;
  butterSoft: string;
  butterDeep: string;
  sky: string;
  skySoft: string;
  skyDeep: string;
  lavender: string;
  lavenderSoft: string;
  lavenderDeep: string;
  peach: string;
  peachSoft: string;
  peachDeep: string;
  accentContrast: string;
  danger: string;
  dangerBg: string;
  dangerStrong: string;
}

export const LIGHT_PALETTE: Palette = {
  isDark: false,
  bg: '#fff6e6',
  bgGrid: '#f3dfbe',
  surface: '#fffdf9',
  surfaceMuted: '#f9eedc',
  surfaceInset: '#fdf5e7',
  text: '#2c1a2b',
  textMuted: '#6c5368',
  border: '#2c1a2b',
  borderSoft: '#d9bfa7',
  shadow: '#d2b494',
  bezelBg: '#362038',
  bezelText: '#fff8ed',
  bezelMuted: '#d7bfd9',
  bezelChip: '#503152',
  rose: '#ff70a0',
  roseSoft: '#ffe2ed',
  roseDeep: '#9c1f4e',
  mint: '#5bd39d',
  mintSoft: '#dbf9ea',
  mintDeep: '#13613e',
  butter: '#ffd166',
  butterSoft: '#fff2cc',
  butterDeep: '#7c4d00',
  sky: '#7cc6fa',
  skySoft: '#e0f2ff',
  skyDeep: '#144e7d',
  lavender: '#c2a6ff',
  lavenderSoft: '#f0e8ff',
  lavenderDeep: '#4c2794',
  peach: '#ffa670',
  peachSoft: '#ffe9db',
  peachDeep: '#8c390c',
  accentContrast: '#2c1a2b',
  danger: '#b42346',
  dangerBg: '#ffe0e8',
  dangerStrong: '#e33d62',
};

export const DARK_PALETTE: Palette = {
  isDark: true,
  bg: '#171324',
  bgGrid: '#25203a',
  surface: '#231e36',
  surfaceMuted: '#2e2747',
  surfaceInset: '#1b172b',
  text: '#fbf4ff',
  textMuted: '#bfb2d4',
  border: '#ecd7f8',
  borderSoft: '#5c4f7d',
  shadow: '#0b0814',
  bezelBg: '#120e1f',
  bezelText: '#fbf4ff',
  bezelMuted: '#b5a6cc',
  bezelChip: '#292140',
  rose: '#ff77a8',
  roseSoft: '#43223a',
  roseDeep: '#ffacc9',
  mint: '#53d19a',
  mintSoft: '#1a3b30',
  mintDeep: '#8bf0be',
  butter: '#f6c95e',
  butterSoft: '#3d311a',
  butterDeep: '#ffe08a',
  sky: '#74bff5',
  skySoft: '#1b324a',
  skyDeep: '#a3d7ff',
  lavender: '#b89aff',
  lavenderSoft: '#322652',
  lavenderDeep: '#d6c4ff',
  peach: '#ff9f68',
  peachSoft: '#42281c',
  peachDeep: '#ffc49e',
  accentContrast: '#1b0f21',
  danger: '#ff8fa6',
  dangerBg: '#471c2b',
  dangerStrong: '#ff6b8b',
};

export const PIXEL_FONT = Platform.select({
  android: 'monospace',
  ios: 'Courier New',
  default: 'monospace',
});

export function usePalette(): Palette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}

export function getCategoryColors(
  category: FavorCategory,
  palette: Palette
): { bg: string; fg: string; label: string; emoji: string } {
  switch (category) {
    case 'errand':
      return { bg: palette.butterSoft, fg: palette.butterDeep, label: 'Errand', emoji: '☕️' };
    case 'chore':
      return { bg: palette.skySoft, fg: palette.skyDeep, label: 'Chore', emoji: '✨' };
    case 'ride':
      return { bg: palette.lavenderSoft, fg: palette.lavenderDeep, label: 'Ride', emoji: '🚗' };
    case 'food':
      return { bg: palette.peachSoft, fg: palette.peachDeep, label: 'Food', emoji: '🍰' };
    case 'other':
      return { bg: palette.mintSoft, fg: palette.mintDeep, label: 'Other', emoji: '🎁' };
    case 'general':
    default:
      return { bg: palette.roseSoft, fg: palette.roseDeep, label: 'General', emoji: '💖' };
  }
}

export function getStatusColors(
  status: FavorStatus,
  palette: Palette
): { bg: string; fg: string; border: string } {
  switch (status) {
    case 'pending':
      return { bg: palette.butterSoft, fg: palette.butterDeep, border: palette.butterDeep };
    case 'accepted':
      return { bg: palette.skySoft, fg: palette.skyDeep, border: palette.skyDeep };
    case 'completed':
      return { bg: palette.mintSoft, fg: palette.mintDeep, border: palette.mintDeep };
    case 'declined':
    case 'cancelled':
      return { bg: palette.dangerBg, fg: palette.danger, border: palette.danger };
  }
}
