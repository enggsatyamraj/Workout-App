import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { SegmentedControl } from '@/components/segmented-control';
import { useSession } from '@/lib/session';
import { layout, radii, spacing } from '@/theme/layout';
import { useTheme, type ThemeMode } from '@/theme/theme-provider';
import { useActiveWorkout } from '@/workout/active-workout';

const MODES: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function ProfileScreen() {
  const { user, signOut } = useSession();
  const { workout, clear } = useActiveWorkout();
  const { colors, mode, setMode } = useTheme();
  const [leaving, setLeaving] = useState(false);

  const leave = () => {
    setLeaving(true);
    clear();
    void signOut();
  };
  const confirmSignOut = () =>
    Alert.alert('Sign out?', workout ? 'Your unfinished workout will be deleted.' : undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: leave },
    ]);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ gap: spacing['2xl'], padding: layout.screenPadding }}
    >
      <View style={{ padding: layout.cardPadding, borderRadius: radii.card, borderCurve: 'continuous', backgroundColor: colors.surface }}>
        <AppText variant="cardTitle">{user?.name}</AppText>
        <AppText variant="bodyMuted" color="textMuted" selectable>{user?.email}</AppText>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText accessibilityRole="header" variant="button" color="textSecondary">Appearance</AppText>
        <SegmentedControl label="Appearance" options={MODES} selected={mode} onChange={setMode} />
      </View>

      <Button variant="danger" title="Sign out" loading={leaving} onPress={confirmSignOut} />
    </ScrollView>
  );
}
