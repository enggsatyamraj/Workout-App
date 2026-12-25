import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable } from 'react-native';

import { AppText } from '@/components/app-text';
import { LoadError, Loading, Message } from '@/components/state-view';
import { formatDay, formatDuration, formatKg, plural } from '@/lib/labels';
import { workoutsQuery } from '@/lib/queries';
import type { WorkoutSummary } from '@/lib/types';
import { layout, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';

export function HistoryScreen() {
  const query = useInfiniteQuery(workoutsQuery);
  const [pulling, setPulling] = useState(false);

  return (
    <FlatList
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ gap: layout.cardGap, padding: layout.screenPadding }}
      data={query.data?.pages.flatMap((page) => page.items) ?? []}
      keyExtractor={(workout) => workout.id}
      renderItem={({ item }) => <HistoryCard workout={item} />}
      refreshing={pulling}
      onRefresh={async () => {
        setPulling(true);
        await query.refetch();
        setPulling(false);
      }}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetching) void query.fetchNextPage();
      }}
      ListEmptyComponent={
        query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <LoadError error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <Message title="No workouts yet" detail="Finished workouts are listed here." />
        )
      }
      ListFooterComponent={query.isFetchingNextPage ? <Loading /> : undefined}
    />
  );
}

function HistoryCard({ workout }: { workout: WorkoutSummary }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/history/${workout.id}`)}
      style={({ pressed }) => ({
        gap: spacing.xs,
        padding: layout.cardPadding,
        borderRadius: radii.card,
        borderCurve: 'continuous',
        backgroundColor: pressed ? colors.surfaceVariant : colors.surface,
      })}
    >
      <AppText variant="cardTitle" numberOfLines={1}>{workout.name}</AppText>
      <AppText variant="bodyMuted" color="textMuted">
        {[
          formatDay(workout.finishedAt),
          formatDuration(workout.startedAt, workout.finishedAt),
          plural(workout.setCount, 'set'),
          workout.volumeKg > 0 && formatKg(workout.volumeKg),
        ].filter(Boolean).join(' · ')}
      </AppText>
      <AppText variant="bodyMuted" color="textSecondary" numberOfLines={2}>{workout.exerciseNames.join(', ')}</AppText>
    </Pressable>
  );
}
