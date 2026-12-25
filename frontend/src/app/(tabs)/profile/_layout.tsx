import { Stack } from 'expo-router';

import { tabStackOptions } from '@/lib/tab-stack-options';

export default function ProfileLayout() {
  return (
    <Stack screenOptions={tabStackOptions}>
      <Stack.Screen name="index" options={{ title: 'Profile' }} />
    </Stack>
  );
}
