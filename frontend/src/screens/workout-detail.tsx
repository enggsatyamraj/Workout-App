import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { LoadError, Loading } from '@/components/state-view';
import { formatDay, formatDuration, formatKg, plural } from '@/lib/labels';
import { useDeleteWorkout, workoutQuery } from '@/lib/queries';
import { layout, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { formatValues, toValues } from '@/workout/metrics';

export function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data: workout, error, isPending, refetch } = useQuery(workoutQuery(id));
  const deletion = useDeleteWorkout();

  const confirmDelete = () =>
    Alert.alert('Delete this workout?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deletion.mutate(id, {
            onSuccess: () => router.back(),
            onError: (problem) => Alert.alert('Could not delete', problem.message),
          }),
      },
    ]);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ gap: layout.cardGap, padding: layout.screenPadding }}
    >
      {isPending ? <Loading /> : error ? <LoadError error={error} onRetry={() => refetch()} /> : (
        <>
          <AppText accessibilityRole="header" variant="screenTitle">{workout.name}</AppText>
          <AppText color="textSecondary" style={{ paddingBottom: spacing.sm }}>
            {[
              formatDay(workout.finishedAt),
              formatDuration(workout.startedAt, workout.finishedAt),
              plural(workout.setCount, 'set'),
              workout.volumeKg > 0 && formatKg(workout.volumeKg),
            ].filter(Boolean).join(' · ')}
          </AppText>
          {workout.exercises.map((exercise, index) => (
            <View
              key={`${exercise.exerciseId}-${index}`}
              style={{
                gap: spacing.sm,
                padding: layout.cardPadding,
                borderRadius: radii.card,
                borderCurve: 'continuous',
                backgroundColor: colors.surface,
              }}
            >
              <AppText variant="cardTitle">{exercise.name}</AppText>
              {exercise.sets.map((set, setIndex) => (
                <View key={setIndex} accessible style={{ flexDirection: 'row', gap: spacing.lg }}>
                  <AppText color="textMuted" style={{ width: 24, fontVariant: ['tabular-nums'] }}>{setIndex + 1}</AppText>
                  <AppText style={{ fontVariant: ['tabular-nums'] }}>
                    {formatValues(exercise.loggingType, toValues(set))}
                    {exercise.loggingType === 'reps_bodyweight' ? ' reps' : ''}
                  </AppText>
                </View>
              ))}
            </View>
          ))}
          <Button variant="danger" title="Delete workout" loading={deletion.isPending} onPress={confirmDelete} style={{ marginTop: spacing.lg }} />
        </>
      )}
    </ScrollView>
  );
}
