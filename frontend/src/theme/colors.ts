import type { BlurTint } from 'expo-blur';

/** Numbers and text sit on the solid tokens. Glass tokens are for floating chrome only. */
export const lightColors = {
  // Solid surfaces
  background: '#FFFFFF',
  backgroundSubtle: '#F8F9FA',
  surface: '#F0F4F9',
  surfaceVariant: '#E9EEF6',
  field: '#FFFFFF',
  outline: '#747775',
  divider: '#E0E2E0',

  // Interactive
  primary: '#0B57D0',
  onPrimary: '#FFFFFF',
  primaryContainer: '#C2E7FF',
  onPrimaryContainer: '#001D35',
  activeSetBg: '#D3E3FD',

  // Text
  textPrimary: '#1F1F1F',
  textSecondary: '#444746',
  textMuted: '#5F6368',

  // Workout meaning. Solid = fill or icon; *Text = readable on the matching *Bg.
  completed: '#188038',
  onCompleted: '#FFFFFF',
  completedBg: '#E6F4EA',
  completedText: '#137333',
  pr: '#E37400',
  prBg: '#FEF7E0',
  prText: '#945000',
  restTimer: '#007B83',
  restTimerBg: '#DDF3F2',
  restTimerText: '#006A6A',
  danger: '#D93025',
  onDanger: '#FFFFFF',
  dangerBg: '#FCE8E6',
  dangerText: '#B3261E',

  // Glass
  glassBg: 'rgba(255, 255, 255, 0.72)',
  glassBgStrong: 'rgba(255, 255, 255, 0.86)',
  glassSolid: '#FFFFFF',
  glassBorder: 'rgba(255, 255, 255, 0.65)',
  glassInnerShadow: 'rgba(15, 23, 42, 0.06)',
  scrim: 'rgba(0, 0, 0, 0.28)',
};

export type ThemeColors = typeof lightColors;
export type ColorScheme = 'light' | 'dark';

export const darkColors: ThemeColors = {
  background: '#131314',
  backgroundSubtle: '#191A1C',
  surface: '#1E1F20',
  surfaceVariant: '#282A2C',
  field: '#333537',
  outline: '#8E918F',
  divider: '#37393B',

  primary: '#A8C7FA',
  onPrimary: '#062E6F',
  primaryContainer: '#0842A0',
  onPrimaryContainer: '#D3E3FD',
  activeSetBg: '#1F3760',

  textPrimary: '#E3E3E3',
  textSecondary: '#C4C7C5',
  textMuted: '#8E918F',

  completed: '#81C995',
  onCompleted: '#0D3B1E',
  completedBg: '#1B3325',
  completedText: '#81C995',
  pr: '#FDD663',
  prBg: '#3B2F12',
  prText: '#FDD663',
  restTimer: '#80D5D4',
  restTimerBg: '#12383A',
  restTimerText: '#80D5D4',
  danger: '#F2B8B5',
  onDanger: '#601410',
  dangerBg: '#4A1F1D',
  dangerText: '#F2B8B5',

  glassBg: 'rgba(30, 31, 32, 0.68)',
  glassBgStrong: 'rgba(30, 31, 32, 0.84)',
  glassSolid: '#282A2C',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassInnerShadow: 'rgba(0, 0, 0, 0.35)',
  scrim: 'rgba(0, 0, 0, 0.28)',
};

export type GlassIntensity = 'subtle' | 'regular' | 'pill' | 'prominent';

export const blurIntensity: Record<GlassIntensity, number> = {
  subtle: 30,
  regular: 45,
  pill: 55,
  prominent: 70,
};

/**
 * iOS materials, pinned to one appearance. The unpinned names ('systemMaterial') follow
 * the phone's setting, so they would be wrong when the user overrides the theme in-app.
 */
export const blurTint: Record<ColorScheme, Record<GlassIntensity, BlurTint>> = {
  light: {
    subtle: 'systemUltraThinMaterialLight',
    regular: 'systemThinMaterialLight',
    pill: 'systemThinMaterialLight',
    prominent: 'systemMaterialLight',
  },
  dark: {
    subtle: 'systemUltraThinMaterialDark',
    regular: 'systemThinMaterialDark',
    pill: 'systemThinMaterialDark',
    prominent: 'systemMaterialDark',
  },
};
