import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import type { ThemeColors } from '@/theme/colors';
import { MIN_TOUCH, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

const variants = {
  primary: { background: 'primary', text: 'onPrimary' },
  tonal: { background: 'activeSetBg', text: 'primary' },
  text: { background: null, text: 'primary' },
  danger: { background: 'dangerBg', text: 'dangerText' },
} satisfies Record<string, { background: keyof ThemeColors | null; text: keyof ThemeColors }>;

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: keyof typeof variants;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, variant = 'primary', loading = false, disabled = false, accessibilityLabel, style }: ButtonProps) {
  const { colors } = useTheme();
  const { background, text } = variants[variant];
  const blocked = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: MIN_TOUCH,
          paddingHorizontal: variant === 'text' ? spacing.md : spacing['2xl'],
          borderRadius: radii.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background ? colors[background] : 'transparent',
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={colors[text]} /> : <AppText variant="button" color={text}>{title}</AppText>}
    </Pressable>
  );
}
