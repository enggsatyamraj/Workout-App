import { Stack } from 'expo-router';

import { tabStackOptions } from '@/lib/tab-stack-options';

export default function ExercisesLayout() {
  return (
    <Stack screenOptions={tabStackOptions}>
      <Stack.Screen name="index" options={{ title: 'Exercises' }} />
      <Stack.Screen name="[id]" options={{ title: '', headerLargeTitleEnabled: false, headerTransparent: false, headerTitleAlign: 'center' }} />
    </Stack>
  );
}
