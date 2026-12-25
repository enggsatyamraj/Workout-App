import { useInfiniteQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { FlatList, type FlatListProps } from 'react-native';

import { exercisesQuery } from '@/lib/queries';
import type { BodyPart, ExerciseSummary } from '@/lib/types';
import { useDebounced } from '@/lib/use-debounced';
import { LoadError, Loading, Message } from './state-view';

interface ExerciseListProps extends Omit<FlatListProps<ExerciseSummary>, 'data' | 'renderItem'> {
  search: string;
  bodyPart: BodyPart | null;
  renderExercise: (exercise: ExerciseSummary) => ReactElement;
}

/** The searchable library, shared by the Exercises tab and the picker. */
export function ExerciseList({ search, bodyPart, renderExercise, ...props }: ExerciseListProps) {
  const q = useDebounced(search.trim());
  const query = useInfiniteQuery(exercisesQuery({ q, bodyPart }));

  return (
    <FlatList
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      {...props}
      data={query.data?.pages.flatMap((page) => page.items) ?? []}
      keyExtractor={(exercise) => exercise.id}
      renderItem={({ item }) => renderExercise(item)}
      onEndReachedThreshold={1}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetching) void query.fetchNextPage();
      }}
      ListEmptyComponent={
        query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <LoadError error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <Message title="No exercises found" detail="Try a shorter name or another muscle group." />
        )
      }
      ListFooterComponent={query.isFetchingNextPage ? <Loading /> : undefined}
    />
  );
}
