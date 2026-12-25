import { router, Stack } from 'expo-router';
import { useState } from 'react';

import { ExerciseList } from '@/components/exercise-list';
import { ExerciseRow } from '@/components/exercise-row';
import { FilterChips } from '@/components/filter-chips';
import { BODY_PART_OPTIONS } from '@/lib/labels';
import { searchBarOptions } from '@/lib/search-bar';
import type { BodyPart } from '@/lib/types';
import { useTheme } from '@/theme/theme-provider';

export function ExercisesScreen() {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [bodyPart, setBodyPart] = useState<BodyPart | null>(null);

  return (
    <>
      <Stack.Screen options={{ headerSearchBarOptions: searchBarOptions(setSearch, colors) }} />
      <ExerciseList
        search={search}
        bodyPart={bodyPart}
        ListHeaderComponent={<FilterChips options={BODY_PART_OPTIONS} selected={bodyPart} onChange={setBodyPart} />}
        renderExercise={(exercise) => <ExerciseRow exercise={exercise} onPress={() => router.push(`/exercises/${exercise.id}`)} />}
      />
    </>
  );
}
