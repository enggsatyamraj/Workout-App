import type { ReactNode } from 'react';
import { View } from 'react-native';

import { layout, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

/** A solid panel with an optional heading. */
export function Card({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={{ gap: spacing.md, padding: layout.cardPadding, borderRadius: radii.card, borderCurve: 'continuous', backgroundColor: colors.surface }}
    >
      {title && <AppText accessibilityRole="header" variant="cardTitle">{title}</AppText>}
      {children}
    </View>
  );
}
