import { Pressable, ScrollView, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { MuscleRadar } from '@/components/muscle-radar';
import { labelOf } from '@/lib/labels';
import { involvementOf } from '@/lib/muscle-groups';
import type { Exercise, ExerciseSummary } from '@/lib/types';
import { layout, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { Demo } from './demo';

interface SummaryTabProps {
  exercise: Exercise;
  onOpen: (exercise: ExerciseSummary) => void;
  /** Missing when the page is open over a workout. */
  onAdd?: () => void;
}

export function SummaryTab({ exercise, onOpen, onAdd }: SummaryTabProps) {
  const { name, media, bodyPart, difficulty, equipment, primaryMuscles, secondaryMuscles } = exercise;
  return (
    <>
      <Demo name={name} media={media} />
      <View>
        <AppText accessibilityRole="header" variant="screenTitle">{name}</AppText>
        <AppText variant="bodyMuted" color="textMuted">Primary: {primaryMuscles.map(labelOf).join(', ')}</AppText>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Fact label="Level" value={labelOf(difficulty)} />
        <Fact label="Body part" value={labelOf(bodyPart)} />
        <Fact label="Equipment" value={equipment.length ? equipment.map(labelOf).join(', ') : 'None'} />
      </View>

      {onAdd && <Button title="Add to workout" onPress={onAdd} />}

      <Card title="Target muscles">
        <MuscleRadar involvement={involvementOf(primaryMuscles, secondaryMuscles)} />
        <Muscles label="Main" muscles={primaryMuscles} filled />
        <Muscles label="Assisting" muscles={secondaryMuscles} />
      </Card>

      <Variations exercise={exercise} onOpen={onOpen} />
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      style={{ flex: 1, gap: spacing.xs, padding: spacing.md, borderRadius: radii.setRow, borderCurve: 'continuous', backgroundColor: colors.surface }}
    >
      <AppText variant="chipLabel" color="textMuted">{label}</AppText>
      <AppText variant="button" numberOfLines={3}>{value}</AppText>
    </View>
  );
}

/** The dots match the ones on the radar chart: solid for main, hollow for assisting. */
function Muscles({ label, muscles, filled = false }: { label: string; muscles: string[]; filled?: boolean }) {
  const { colors } = useTheme();
  if (!muscles.length) return null;
  return (
    <View accessible style={{ flexDirection: 'row', gap: spacing.sm }}>
      <View
        style={{
          width: 10,
          height: 10,
          marginTop: 5,
          borderRadius: radii.pill,
          borderWidth: 2,
          borderColor: colors.primary,
          backgroundColor: filled ? colors.primary : 'transparent',
        }}
      />
      <AppText variant="bodyMuted" color="textMuted" style={{ width: 68 }}>{label}</AppText>
      <AppText variant="bodyMuted" style={{ flex: 1 }}>{muscles.map(labelOf).join(', ')}</AppText>
    </View>
  );
}

function Variations({ exercise, onOpen }: { exercise: Exercise; onOpen: (exercise: ExerciseSummary) => void }) {
  const { colors } = useTheme();
  const seen = new Set<string>();
  const items = [
    ...exercise.regressions.map((item) => ({ item, tag: 'Easier' })),
    ...exercise.progressions.map((item) => ({ item, tag: 'Harder' })),
    ...exercise.alternatives.map((item) => ({ item, tag: 'Alternative' })),
  ].filter(({ item }) => !seen.has(item.id) && seen.add(item.id));
  if (!items.length) return null;

  return (
    <View style={{ gap: spacing.sm, paddingTop: spacing.sm }}>
      <AppText accessibilityRole="header" variant="cardTitle">Variations</AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -layout.screenPadding }}
        contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: layout.screenPadding }}
      >
        {items.map(({ item, tag }) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`${tag}: ${item.name}`}
            onPress={() => onOpen(item)}
            style={({ pressed }) => ({
              width: 160,
              gap: spacing.xs,
              padding: spacing.md,
              borderRadius: radii.setRow,
              borderCurve: 'continuous',
              backgroundColor: colors.surface,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <AppText variant="chipLabel" color="primary">{tag}</AppText>
            <AppText variant="button" numberOfLines={2}>{item.name}</AppText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
