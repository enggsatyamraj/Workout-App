import { Text, type TextProps } from 'react-native';

import type { ThemeColors } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';
import { typography, type TypographyVariant } from '@/theme/typography';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: keyof ThemeColors;
}

export function AppText({ variant = 'body', color = 'textPrimary', style, ...props }: AppTextProps) {
  const { colors } = useTheme();
  return <Text {...props} style={[typography[variant], { color: colors[color] }, style]} />;
}
