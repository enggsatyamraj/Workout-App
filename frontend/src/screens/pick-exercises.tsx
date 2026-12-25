import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ExerciseList } from '@/components/exercise-list';
import { ExerciseRow } from '@/components/exercise-row';
import { FilterChips } from '@/components/filter-chips';
import { Icon } from '@/components/icon';
import { BODY_PART_OPTIONS, plural } from '@/lib/labels';
import type { BodyPart, ExerciseSummary } from '@/lib/types';
import { layout, MIN_TOUCH, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { typography } from '@/theme/typography';
import { useActiveWorkout } from '@/workout/active-workout';
import { useRoutineDraft } from '@/workout/routine-draft';

export function PickExercisesScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const forRoutine = useLocalSearchParams<{ for?: string }>().for === 'routine';
  const { workout, addExercises } = useActiveWorkout();
  const routine = useRoutineDraft();
  const [search, setSearch] = useState('');
  const [bodyPart, setBodyPart] = useState<BodyPart | null>(null);
  const [picked, setPicked] = useState<ExerciseSummary[]>([]);
  const [adding, setAdding] = useState(false);

  const toggle = (exercise: ExerciseSummary) => {
    Keyboard.dismiss(); // uncovers the button at the bottom
    setPicked((current) =>
      current.some((e) => e.id === exercise.id) ? current.filter((e) => e.id !== exercise.id) : [...current, exercise],
    );
  };

  const add = async () => {
    if (forRoutine) {
      routine.addExercises(picked);
      router.back();
      return;
    }
    setAdding(true);
    const starting = !workout;
    await addExercises(picked);
    if (starting) router.replace('/workout');
    else router.back();
  };

  // iOS sheets lay out their list themselves. They need a header that stays a real view
  // (collapsable={false}) with the list right after it, and no wrapper around the two.
  const header = (
    <View collapsable={false} style={{ paddingTop: spacing['2xl'], backgroundColor: colors.background }}>
      <View
        style={{
          height: MIN_TOUCH,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          marginHorizontal: layout.screenPadding,
          paddingLeft: spacing.lg,
          borderRadius: radii.pill,
          backgroundColor: colors.surface,
        }}
      >
        <Icon name="search" size={20} />
        <TextInput
          accessibilityLabel="Search exercises"
          placeholder="Search exercises"
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={80}
          returnKeyType="search"
          value={search}
          onChangeText={setSearch}
          style={[typography.body, { flex: 1, height: '100%', lineHeight: undefined, padding: 0, color: colors.textPrimary }]}
        />
        {search !== '' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setSearch('')}
            style={{ width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="close" size={16} />
          </Pressable>
        )}
      </View>
      <FilterChips options={BODY_PART_OPTIONS} selected={bodyPart} onChange={setBodyPart} />
    </View>
  );

  return (
    <>
      {header}
      <ExerciseList
        search={search}
        bodyPart={bodyPart}
        contentInsetAdjustmentBehavior="never"
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}
        extraData={picked}
        renderExercise={(exercise) => (
          <ExerciseRow
            exercise={exercise}
            selected={picked.some((e) => e.id === exercise.id)}
            onPress={() => toggle(exercise)}
            onInfo={() => router.push(`/exercise-info/${exercise.id}`)}
          />
        )}
      />

      {picked.length > 0 && (
        <Button
          title={`${workout || forRoutine ? 'Add' : 'Start with'} ${plural(picked.length, 'exercise')}`}
          loading={adding}
          onPress={add}
          style={{
            position: 'absolute',
            left: layout.screenPadding,
            right: layout.screenPadding,
            bottom: insets.bottom + spacing.lg,
            minHeight: 52,
          }}
        />
      )}
    </>
  );
}
