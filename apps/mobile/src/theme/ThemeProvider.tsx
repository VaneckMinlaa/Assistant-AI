import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  darkColors,
  lightColors,
  type ColorToken,
  spacing,
  typography,
  radii,
  motion,
  touchTarget,
  brandGradients,
  screenGradient,
} from './tokens';

const THEME_KEY = 'vaneck_theme';

type ThemeMode = 'light' | 'dark';

type Theme = {
  colors: ColorToken;
  spacing: typeof spacing;
  typography: typeof typography;
  radii: typeof radii;
  motion: typeof motion;
  touchTarget: number;
  isDark: boolean;
  toggleDark: () => void;
  setDark: (dark: boolean) => void;
  gradients: {
    screen: [string, string, string];
    welcomeCard: [string, string];
    wave: string[];
  };
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  // Default product preference: dark until user picks / store loads
  const [override, setOverride] = useState<ThemeMode | null>('dark');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(THEME_KEY);
        if (cancelled) return;
        if (saved === 'light' || saved === 'dark') {
          setOverride(saved);
        }
      } catch {
        // keep default
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const isDark = override ? override === 'dark' : system === 'dark';

  const persist = useCallback((mode: ThemeMode) => {
    setOverride(mode);
    void SecureStore.setItemAsync(THEME_KEY, mode);
  }, []);

  const value = useMemo<Theme>(
    () => ({
      colors: isDark ? darkColors : lightColors,
      spacing,
      typography,
      radii,
      motion,
      touchTarget,
      isDark,
      toggleDark: () => {
        const next: ThemeMode = isDark ? 'light' : 'dark';
        persist(next);
      },
      setDark: (dark: boolean) => persist(dark ? 'dark' : 'light'),
      gradients: {
        screen: screenGradient(isDark),
        welcomeCard: brandGradients.welcomeCard,
        wave: brandGradients.wave,
      },
    }),
    [isDark, persist],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
