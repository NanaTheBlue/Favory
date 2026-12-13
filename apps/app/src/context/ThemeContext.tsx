import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import {
  ACCENT_PRESETS,
  type AccentKey,
  buildPalette,
  type Palette,
} from '../theme/palette';

const ACCENT_STORAGE_KEY = 'partnerquest_accent';

export interface ThemeContextValue {
  palette: Palette;
  accentKey: AccentKey;
  setAccentKey: (next: AccentKey) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredAccent(): AccentKey {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'rose';
  try {
    const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY) as AccentKey | null;
    return saved && saved in ACCENT_PRESETS ? saved : 'rose';
  } catch {
    return 'rose';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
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

  const palette = useMemo(() => buildPalette(accentKey), [accentKey]);
  const value = useMemo<ThemeContextValue>(
    () => ({ palette, accentKey, setAccentKey }),
    [palette, accentKey, setAccentKey]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return ctx;
}
