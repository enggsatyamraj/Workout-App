import { Stack } from 'expo-router';

import { useSession } from '@/lib/session';
import { tabStackOptions } from '@/lib/tab-stack-options';

export default function HomeLayout() {
  const { user } = useSession();
  return (
    <Stack screenOptions={tabStackOptions}>
      <Stack.Screen name="index" options={{ title: `Hi ${user?.name.split(' ')[0] ?? ''}`.trim() }} />
    </Stack>
  );
}
