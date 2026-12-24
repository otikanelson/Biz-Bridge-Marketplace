import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { dark, light, type Colors } from './tokens';

export type ThemePreference = 'system' | 'light' | 'dark';
const KEY = 'bizzbridge.theme';

type Theme = {
  colors: Colors;
  isDark: boolean;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPref] = useState<ThemePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark') setPref(v);
      })
      .catch(() => {});
  }, []);

  const isDark = preference === 'system' ? system === 'dark' : preference === 'dark';
  const colors = isDark ? dark : light;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors]);

  const value = useMemo(
    () => ({
      colors,
      isDark,
      preference,
      setPreference: (p: ThemePreference) => {
        setPref(p);
        AsyncStorage.setItem(KEY, p).catch(() => {});
      },
    }),
    [colors, isDark, preference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}

/** const s = useStyles(styles), where styles = (c: Colors) => StyleSheet.create({...}) */
export function useStyles<T>(factory: (c: Colors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}
