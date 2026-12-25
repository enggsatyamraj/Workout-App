import { Platform, type TextStyle } from 'react-native';

/**
 * System fonts by default: SF Pro on iOS, Roboto on Android.
 * For Google Sans or Plus Jakarta Sans, load the files with expo-font and put their
 * names here, for example medium: { fontFamily: 'PlusJakartaSans_500Medium' }.
 */
const regular: TextStyle = Platform.select<TextStyle>({
  android: { fontFamily: 'sans-serif', fontWeight: '400' },
  default: { fontWeight: '400' },
});
const medium: TextStyle = Platform.select<TextStyle>({
  android: { fontFamily: 'sans-serif-medium' },
  default: { fontWeight: '500' },
});

/** Add to any text whose digits change or line up in columns. */
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

export const typography = {
  screenTitle: { ...medium, fontSize: 28, lineHeight: 36, letterSpacing: 0, textAlign: 'left' },
  timerDisplay: { ...medium, ...tabularNums, fontSize: 40, lineHeight: 48, letterSpacing: -0.5 },
  timerPill: { ...medium, ...tabularNums, fontSize: 20, lineHeight: 28, letterSpacing: -0.2 },
  cardTitle: { ...medium, fontSize: 17, lineHeight: 24, letterSpacing: -0.1 },
  body: { ...regular, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodyMuted: { ...regular, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  button: { ...medium, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  tableHeader: { ...medium, fontSize: 11, lineHeight: 16, letterSpacing: 0.6 },
  chipLabel: { ...medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  numericInput: { ...medium, ...tabularNums, fontSize: 16, lineHeight: 24, letterSpacing: 0, textAlign: 'center' },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/** Dense set rows stop growing here so columns stay aligned at large system text sizes. */
export const TABLE_MAX_FONT_SCALE = 1.3;
