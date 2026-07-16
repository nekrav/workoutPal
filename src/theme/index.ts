/**
 * WorkoutPal design language — "the world's most playful gym".
 * Bold flat colors, chunky rounded shapes, and tactile 3D buttons,
 * following the Duolingo school of friendly, game-like UI.
 */

export const colors = {
  // Brand
  primary: '#58CC02',
  primaryEdge: '#46A302',
  primarySoft: '#D7FFB8',

  blue: '#1CB0F6',
  blueEdge: '#1899D6',
  blueSoft: '#DDF4FF',

  gold: '#FFC800',
  goldEdge: '#E5A600',
  goldSoft: '#FFF5D3',

  red: '#FF4B4B',
  redEdge: '#EA2B2B',
  redSoft: '#FFDFE0',

  purple: '#CE82FF',
  purpleSoft: '#F3E0FF',

  // Neutrals (eel / wolf / hare / swan in Duolingo speak)
  text: '#4B4B4B',
  textSecondary: '#777777',
  textMuted: '#AFAFAF',
  border: '#E5E5E5',
  background: '#FFFFFF',
  backgroundAlt: '#F7F7F7',
  white: '#FFFFFF',

  disabled: '#E5E5E5',
  disabledText: '#AFAFAF',
} as const;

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
