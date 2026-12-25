import type { ThemeColors } from '@/theme/colors';

/** The system search field in the navigation bar. */
export const searchBarOptions = (setSearch: (text: string) => void, colors: ThemeColors) => ({
  placeholder: 'Search exercises',
  // Android draws these black by default, even in dark mode
  headerIconColor: colors.textPrimary,
  textColor: colors.textPrimary,
  hintTextColor: colors.textMuted,
  autoCapitalize: 'none' as const,
  hideWhenScrolling: false,
  onChangeText: (event: { nativeEvent: { text: string } }) => setSearch(event.nativeEvent.text),
  onCancelButtonPress: () => setSearch(''),
  onClose: () => setSearch(''),
});
