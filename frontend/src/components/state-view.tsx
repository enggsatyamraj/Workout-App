import { ActivityIndicator, View } from 'react-native';

import { spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';
import { Button } from './button';

export function Loading() {
  const { colors } = useTheme();
  return (
    <View style={{ padding: spacing['3xl'], alignItems: 'center' }}>
      <ActivityIndicator accessibilityLabel="Loading" color={colors.primary} />
    </View>
  );
}

export function Message({ title, detail, action }: { title: string; detail?: string; action?: { title: string; onPress: () => void } }) {
  return (
    <View style={{ paddingVertical: spacing['3xl'], paddingHorizontal: spacing['2xl'], alignItems: 'center', gap: spacing.sm }}>
      <AppText variant="cardTitle" style={{ textAlign: 'center' }}>{title}</AppText>
      {detail && <AppText variant="bodyMuted" color="textMuted" style={{ textAlign: 'center' }}>{detail}</AppText>}
      {action && <Button variant="tonal" title={action.title} onPress={action.onPress} style={{ marginTop: spacing.sm }} />}
    </View>
  );
}

export function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return <Message title="Could not load this" detail={error.message} action={{ title: 'Try again', onPress: onRetry }} />;
}
