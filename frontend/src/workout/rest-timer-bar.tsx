import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { GlassSurface } from '@/components/glass-surface';
import { Icon } from '@/components/icon';
import { layout, spacing } from '@/theme/layout';
import { formatClock, useNow } from './clock';
import { notifyHaptic } from './haptics';

interface RestTimerBarProps {
  /** Epoch ms. A fixed end time stays correct after the app has been in the background. */
  endsAt: number;
  onAddTime: () => void;
  onStop: () => void;
}

export function RestTimerBar({ endsAt, onAddTime, onStop }: RestTimerBarProps) {
  const insets = useSafeAreaInsets();
  const now = useNow();

  useEffect(() => {
    const left = endsAt - Date.now();
    const id = setTimeout(() => {
      // Silent when rest ended long ago, for example on reopening the app
      if (left > 0) notifyHaptic(Haptics.NotificationFeedbackType.Success);
      onStop();
    }, Math.max(0, left));
    return () => clearTimeout(id);
  }, [endsAt, onStop]);

  const time = formatClock(Math.ceil((endsAt - now) / 1000));

  return (
    <GlassSurface
      shape="pill"
      intensity="pill"
      style={{
        position: 'absolute',
        left: layout.screenPadding,
        right: layout.screenPadding,
        bottom: Math.max(insets.bottom, spacing.sm) + spacing.sm,
        minHeight: layout.floatingBarHeight,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingLeft: spacing.xl,
        paddingRight: spacing.xs,
      }}
    >
      <Icon name="timer" size={20} color="restTimerText" />
      <View
        accessible
        accessibilityRole="timer"
        accessibilityLabel={`Rest, ${time} left`}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}
      >
        <AppText variant="timerPill" color="restTimerText" maxFontSizeMultiplier={1.3}>{time}</AppText>
        <AppText variant="bodyMuted" color="textSecondary" maxFontSizeMultiplier={1.3}>rest</AppText>
      </View>
      <Button variant="text" title="+15 s" accessibilityLabel="Add 15 seconds" onPress={onAddTime} />
      <Button variant="text" title="Skip" accessibilityLabel="Skip rest" onPress={onStop} />
    </GlassSurface>
  );
}
