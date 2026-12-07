import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {NativeModules, Platform} from 'react-native';
import {colors as lightColors, darkColors, ThemeColors} from './palette';
export type ThemeMode = 'light' | 'dark';
export const THEME_KEY = 'appearance.mode.v1';
type ThemeValue = {
  mode: ThemeMode;
  colors: ThemeColors;
  ready: boolean;
  setMode: (mode: ThemeMode) => Promise<void>;
};
const ThemeContext = createContext<ThemeValue>({
  mode: 'light',
  colors: lightColors,
  ready: true,
  setMode: async () => {},
});
// Load storage only when a provider mounts; presentational components remain usable alone.
function storage(): typeof import('../database/workoutDatabase') {
  return require('../database/workoutDatabase');
}
export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  const [mode, updateMode] = useState<ThemeMode>('light');
  const [ready, setReady] = useState(false);
  const changed = useRef(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    let alive = true;
    storage()
      .getSetting(THEME_KEY)
      .then(value => {
        if (alive && !changed.current) {
          updateMode(value === 'dark' ? 'dark' : 'light');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) {
          setReady(true);
        }
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (Platform.OS === 'ios') {
      NativeModules.RepBreakAppearance?.setMode(mode);
    }
  }, [mode]);
  const value = useMemo<ThemeValue>(
    () => ({
      mode,
      ready,
      colors: mode === 'dark' ? darkColors : lightColors,
      setMode: next => {
        changed.current = true;
        const pending = queue.current
          .catch(() => {})
          .then(async () => {
            await storage().setSetting(THEME_KEY, next);
            updateMode(next);
          });
        queue.current = pending;
        return pending;
      },
    }),
    [mode, ready],
  );
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}
export function useThemedStyles<T>(factory: (colors: ThemeColors) => T): T {
  const {colors} = useTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}
