import { Pressable, View } from 'react-native';

import { labelOf } from '@/lib/labels';
import type { ExerciseSummary } from '@/lib/types';
import { layout, MIN_TOUCH, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';
import { ExerciseBadge } from './exercise-badge';
import { Icon } from './icon';

interface ExerciseRowProps {
  exercise: ExerciseSummary;
  onPress: () => void;
  /** Set only where rows can be picked. */
  selected?: boolean;
  onInfo?: () => void;
}

export function ExerciseRow({ exercise, onPress, selected, onInfo }: ExerciseRowProps) {
  const { colors } = useTheme();
  const muscle = exercise.primaryMuscles[0];
  const detail = [labelOf(exercise.bodyPart), muscle && labelOf(muscle)].filter(Boolean).join(' · ');

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: selected ? colors.activeSetBg : 'transparent' }}>
      <Pressable
        accessibilityRole={selected === undefined ? 'button' : 'checkbox'}
        accessibilityState={selected === undefined ? undefined : { checked: selected }}
        accessibilityLabel={`${exercise.name}, ${detail}`}
        onPress={onPress}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: 64,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.lg,
          paddingLeft: layout.screenPadding,
          paddingRight: onInfo ? 0 : layout.screenPadding,
          paddingVertical: spacing.sm,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <ExerciseBadge selected={selected} />
        <View style={{ flex: 1 }}>
          <AppText numberOfLines={1}>{exercise.name}</AppText>
          <AppText variant="bodyMuted" color="textMuted" numberOfLines={1}>{detail}</AppText>
        </View>
      </Pressable>
      {onInfo && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`About ${exercise.name}`}
          onPress={onInfo}
          style={{ width: MIN_TOUCH + spacing.sm, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="info" size={22} />
        </Pressable>
      )}
    </View>
  );
}
