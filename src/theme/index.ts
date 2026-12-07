/**
 * RepBreak design language — "the world's most playful gym".
 * Bold flat colors, chunky rounded shapes, and tactile 3D buttons,
 * following the Duolingo school of friendly, game-like UI.
 */

export {colors, darkColors} from './palette';
export type {ThemeColors} from './palette';
export {ThemeProvider, useTheme, useThemedStyles} from './ThemeProvider';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const type = {
  hero: {fontSize: 32, fontWeight: '900' as const, letterSpacing: -0.5},
  title: {fontSize: 24, fontWeight: '800' as const},
  heading: {fontSize: 18, fontWeight: '800' as const},
  body: {fontSize: 16, fontWeight: '500' as const, lineHeight: 24},
  caption: {fontSize: 13, fontWeight: '700' as const},
  timer: {fontSize: 72, fontWeight: '900' as const, letterSpacing: 2},
} as const;
