import { Pressable, ScrollView, View } from 'react-native';

import { layout, MIN_TOUCH, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';
import { Icon } from './icon';

interface FilterChipsProps<T extends string> {
  options: { value: T; label: string }[];
  selected: T | null;
  /** Tapping the selected chip clears it. */
  onChange: (value: T | null) => void;
}

export function FilterChips<T extends string>({ options, selected, onChange }: FilterChipsProps<T>) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: layout.screenPadding, paddingVertical: spacing.xs }}
    >
      {options.map(({ value, label }) => {
        const on = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(on ? null : value)}
            style={{ minHeight: MIN_TOUCH, justifyContent: 'center' }}
          >
            <View
              style={{
                minHeight: 32,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
                paddingHorizontal: spacing.md,
                borderRadius: radii.pill,
                borderWidth: 1,
                borderColor: on ? colors.activeSetBg : colors.outline,
                backgroundColor: on ? colors.activeSetBg : 'transparent',
              }}
            >
              {on && <Icon name="check" size={14} color="textPrimary" />}
              <AppText variant="chipLabel" color={on ? 'textPrimary' : 'textSecondary'}>{label}</AppText>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
