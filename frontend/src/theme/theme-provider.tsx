import Storage from 'expo-sqlite/kv-store';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Appearance, useColorScheme } from 'react-native';

import { darkColors, lightColors, type ColorScheme, type ThemeColors } from './colors';

export type ThemeMode = 'system' | ColorScheme;

interface Theme {
  colors: ThemeColors;
  scheme: ColorScheme;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** iOS "Reduce Transparency". Always false on Android, which has no such setting. */
  reduceTransparency: boolean;
}

const STORAGE_KEY = 'theme-mode';
const ThemeContext = createContext<Theme | null>(null);

// Overriding the app's appearance, not just our colors, keeps native tabs, headers,
// keyboards and glass in the same theme.
const applyMode = (mode: ThemeMode) => Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);

function loadMode(): ThemeMode {
  const saved = Storage.getItemSync(STORAGE_KEY);
  const mode = saved === 'light' || saved === 'dark' ? saved : 'system';
  if (mode !== 'system') applyMode(mode);
  return mode;
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState(loadMode);
  const scheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const reduceTransparency = useReduceTransparency();

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    applyMode(next);
    Storage.setItemSync(STORAGE_KEY, next);
  };

  return (
    <ThemeContext value={{ colors: scheme === 'dark' ? darkColors : lightColors, scheme, mode, setMode, reduceTransparency }}>
      {children}
    </ThemeContext>
  );
}

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <AppThemeProvider>');
  return theme;
}

function useReduceTransparency(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => active && setEnabled(value))
      .catch(() => {}); // keep the default if the setting cannot be read
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setEnabled);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return enabled;
}
