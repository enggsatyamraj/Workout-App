import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Card } from '@/components/card';
import { Icon, type IconName } from '@/components/icon';
import { Message } from '@/components/state-view';
import type { Exercise } from '@/lib/types';
import type { ThemeColors } from '@/theme/colors';
import { layout, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';

export function HowToTab({ exercise }: { exercise: Exercise }) {
  const { colors } = useTheme();
  const { instructions, formCues, commonMistakes, safetyNotes } = exercise;
  if (!instructions.length && !formCues.length && !commonMistakes.length && !safetyNotes) {
    return <Message title="No instructions yet" />;
  }

  return (
    <>
      {instructions.length > 0 && (
        <Card title="Steps">
          {instructions.map((step, index) => (
            <View key={index} accessible style={{ flexDirection: 'row', gap: spacing.md }}>
              <View style={{ alignItems: 'center' }}>
                <View
                  style={{
                    minWidth: 28,
                    height: 28,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: radii.pill,
                    backgroundColor: colors.primaryContainer,
                  }}
                >
                  <AppText variant="button" color="onPrimaryContainer" maxFontSizeMultiplier={1.2}>{index + 1}</AppText>
                </View>
                {/* Joins this step to the next one, across the gap between them */}
                {index < instructions.length - 1 && (
                  <View style={{ flex: 1, width: 2, marginTop: spacing.xs, marginBottom: -spacing.sm, backgroundColor: colors.divider }} />
                )}
              </View>
              <AppText style={{ flex: 1, paddingTop: 2 }}>{step}</AppText>
            </View>
          ))}
        </Card>
      )}
      <Points title="Do" icon="check" color="completed" lines={formCues} />
      <Points title="Avoid" icon="close" color="danger" lines={commonMistakes} />
      {safetyNotes && (
        <View
          accessible
          style={{
            flexDirection: 'row',
            gap: spacing.md,
            padding: layout.cardPadding,
            borderRadius: radii.card,
            borderCurve: 'continuous',
            backgroundColor: colors.prBg,
          }}
        >
          <Icon name="warning" size={20} color="prText" />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText variant="cardTitle" color="prText">Safety</AppText>
            <AppText variant="bodyMuted">{safetyNotes}</AppText>
          </View>
        </View>
      )}
    </>
  );
}

function Points({ title, icon, color, lines }: { title: string; icon: IconName; color: keyof ThemeColors; lines: string[] }) {
  if (!lines.length) return null;
  return (
    <Card title={title}>
      {lines.map((line, index) => (
        <View key={index} style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ paddingTop: 2 }}>
            <Icon name={icon} size={16} color={color} />
          </View>
          <AppText variant="bodyMuted" style={{ flex: 1 }}>{line}</AppText>
        </View>
      ))}
    </Card>
  );
}
