import { Stack } from 'expo-router';

import { tabStackOptions } from '@/lib/tab-stack-options';

export default function HistoryLayout() {
  return (
    <Stack screenOptions={tabStackOptions}>
      <Stack.Screen name="index" options={{ title: 'History' }} />
      <Stack.Screen name="[id]" options={{ title: '', headerLargeTitleEnabled: false }} />
    </Stack>
  );
}
