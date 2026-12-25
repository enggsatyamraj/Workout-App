import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { MIN_TOUCH } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

interface UnderlineTabsProps<T extends string> {
  tabs: { value: T; label: string }[];
  selected: T;
  /** Where the pager below is, in tabs: 0.5 is halfway from the first to the second. */
  position: SharedValue<number>;
  onChange: (value: T) => void;
}

/** Sections of one page. Stays put under the header while the section scrolls. */
export function UnderlineTabs<T extends string>({ tabs, selected, position, onChange }: UnderlineTabsProps<T>) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const tabWidth = width / tabs.length;
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() * tabWidth }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
        backgroundColor: colors.background,
      }}
    >
      {tabs.map(({ value, label }) => (
        <Pressable
          key={value}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === selected }}
          onPress={() => onChange(value)}
          style={{ flex: 1, minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' }}
        >
          <AppText variant="button" color={value === selected ? 'primary' : 'textMuted'}>{label}</AppText>
        </Pressable>
      ))}
      <Animated.View
        style={[{ position: 'absolute', bottom: 0, left: 0, width: tabWidth, height: 3, backgroundColor: colors.primary }, indicator]}
      />
    </View>
  );
}
