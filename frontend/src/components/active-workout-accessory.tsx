import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { spacing } from '@/theme/layout';
import { formatClock, useNow } from '@/workout/clock';
import { AppText } from './app-text';
import { Icon } from './icon';

/** Sits in the system glass above the tab bar (iOS 26 and later) while a workout is running. */
export function ActiveWorkoutAccessory({ name, startedAt }: { name: string; startedAt: string }) {
  const now = useNow();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Return to ${name}`}
      onPress={() => router.push('/workout')}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg }}
    >
      <Icon name="dumbbell" size={20} color="primary" />
      <View style={{ flex: 1 }}>
        <AppText variant="button" numberOfLines={1}>{name}</AppText>
      </View>
      <AppText variant="button" color="primary" style={{ fontVariant: ['tabular-nums'] }}>
        {formatClock(Math.floor((now - Date.parse(startedAt)) / 1000))}
      </AppText>
    </Pressable>
  );
}
