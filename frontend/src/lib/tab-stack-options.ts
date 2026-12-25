/** Native large titles. On iOS the header is clear, so the system draws its glass over the content. */
export const tabStackOptions = {
  headerLargeTitleEnabled: true,
  headerLargeTitleShadowVisible: false,
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal',
  headerTransparent: process.env.EXPO_OS === 'ios',
} as const;
