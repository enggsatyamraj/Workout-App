import { NativeTabs } from 'expo-router/native-tabs';

import { ActiveWorkoutAccessory } from '@/components/active-workout-accessory';
import { useTheme } from '@/theme/theme-provider';
import { useActiveWorkout } from '@/workout/active-workout';

/** The system tab bar: Liquid Glass on iOS 26 and later, Material 3 on Android. */
export default function TabsLayout() {
  const { colors } = useTheme();
  const { workout } = useActiveWorkout();

  return (
    <NativeTabs
      labelVisibilityMode="labeled"
      minimizeBehavior="onScrollDown"
      tintColor={colors.primary}
      // Android only: these would replace the glass on iOS
      {...(process.env.EXPO_OS === 'android' && {
        backgroundColor: colors.surface,
        indicatorColor: colors.primaryContainer,
      })}
    >
      {workout && (
        <NativeTabs.BottomAccessory>
          <ActiveWorkoutAccessory startedAt={workout.startedAt} name={workout.name} />
        </NativeTabs.BottomAccessory>
      )}
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="exercises">
        <NativeTabs.Trigger.Icon sf={{ default: 'dumbbell', selected: 'dumbbell.fill' }} md="exercise" />
        <NativeTabs.Trigger.Label>Exercises</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Icon sf={{ default: 'clock', selected: 'clock.fill' }} md="history" />
        <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
