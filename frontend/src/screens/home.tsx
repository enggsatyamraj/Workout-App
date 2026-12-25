import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { MoreMenu } from '@/components/more-menu';
import { LoadError, Loading, Message } from '@/components/state-view';
import { formatDay, formatDuration, plural } from '@/lib/labels';
import { routinesQuery, startOfWeek, summaryQuery, useDeleteRoutine, workoutQuery, workoutsQuery } from '@/lib/queries';
import type { Routine, WorkoutSummary } from '@/lib/types';
import { layout, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { useActiveWorkout } from '@/workout/active-workout';
import { useRoutineDraft } from '@/workout/routine-draft';
import { useStartWorkout } from '@/workout/use-start-workout';

const RECENT = 3;

export function HomeScreen() {
  const client = useQueryClient();
  const { workout } = useActiveWorkout();
  const recent = useInfiniteQuery(workoutsQuery);
  const start = useStartWorkout();
  const [pulling, setPulling] = useState(false);

  const workouts = recent.data?.pages[0]?.items.slice(0, RECENT) ?? [];
  const refresh = async () => {
    setPulling(true);
    await Promise.all(['workouts', 'routines'].map((key) => client.invalidateQueries({ queryKey: [key] })));
    setPulling(false);
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} />}
      contentContainerStyle={{
        gap: layout.cardGap,
        paddingHorizontal: layout.screenPadding,
        paddingTop: spacing.sm,
        paddingBottom: spacing['3xl'],
      }}
    >
      <WeekCard />
      <EmptyWorkoutButton running={workout !== null} onPress={() => (workout ? router.push('/workout') : start())} />
      <Routines />

      <AppText accessibilityRole="header" variant="cardTitle" style={{ paddingTop: spacing.md }}>Recent workouts</AppText>
      {recent.isPending ? (
        <Loading />
      ) : workouts.length ? (
        workouts.map((item) => <RecentCard key={item.id} workout={item} />)
      ) : recent.isError ? (
        <LoadError error={recent.error} onRetry={() => recent.refetch()} />
      ) : (
        <Message title="No workouts yet" detail="Finished workouts show up here, ready to repeat." />
      )}
    </ScrollView>
  );
}

/** The quick way in: exercises are added along the way. */
function EmptyWorkoutButton({ running, onPress }: { running: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 60,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: layout.cardPadding,
        borderRadius: radii.card,
        borderCurve: 'continuous',
        backgroundColor: colors.activeSetBg,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={running ? 'dumbbell' : 'add'} size={22} color="primary" />
      <AppText variant="cardTitle" color="primary">{running ? 'Resume workout' : 'Start empty workout'}</AppText>
    </Pressable>
  );
}

function Routines() {
  const { data: routines, error, isPending, refetch } = useQuery(routinesQuery);
  const draft = useRoutineDraft();
  const edit = (routine?: Routine) => {
    draft.open(routine);
    router.push('/routine');
  };

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm }}>
        <AppText accessibilityRole="header" variant="cardTitle">My routines{routines?.length ? ` (${routines.length})` : ''}</AppText>
        {!!routines?.length && <Button variant="text" title="New routine" onPress={() => edit()} />}
      </View>
      {isPending ? (
        <Loading />
      ) : routines ? (
        routines.length ? (
          routines.map((routine) => <RoutineCard key={routine.id} routine={routine} onEdit={() => edit(routine)} />)
        ) : (
          <NoRoutines onCreate={() => edit()} />
        )
      ) : (
        <LoadError error={error} onRetry={() => refetch()} />
      )}
    </>
  );
}

function NoRoutines({ onCreate }: { onCreate: () => void }) {
  return (
    <Card title="Plan your workouts once">
      <AppText color="textSecondary">
        Make a routine for each day, such as Chest + Triceps or Back + Biceps. Add its exercises, then start it whenever you train.
      </AppText>
      <Button title="Create a routine" onPress={onCreate} />
    </Card>
  );
}

function RoutineCard({ routine, onEdit }: { routine: Routine; onEdit: () => void }) {
  const { colors } = useTheme();
  const start = useStartWorkout();
  const deletion = useDeleteRoutine();
  const [starting, setStarting] = useState(false);
  const { exercises, id, name } = routine;

  const begin = async () => {
    setStarting(true);
    await start(exercises.map(({ exerciseId, ...exercise }) => ({ id: exerciseId, ...exercise })), name);
    setStarting(false);
  };

  const confirmDelete = () =>
    Alert.alert(`Delete ${name}?`, 'Workouts you already did stay in your history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deletion.mutate(id, { onError: (problem) => Alert.alert('Could not delete', problem.message) }),
      },
    ]);

  return (
    <View
      style={{
        gap: spacing.md,
        padding: layout.cardPadding,
        paddingTop: spacing.sm,
        borderRadius: radii.card,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
        opacity: deletion.isPending ? 0.5 : 1,
      }}
    >
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -spacing.md }}>
          <AppText accessibilityRole="header" variant="cardTitle" numberOfLines={2} style={{ flex: 1 }}>{name}</AppText>
          <MoreMenu
            label={`Options for ${name}`}
            actions={[
              { id: 'edit', title: 'Edit routine', image: 'pencil', onPress: onEdit },
              { id: 'delete', title: 'Delete routine', image: 'trash', attributes: { destructive: true }, onPress: confirmDelete },
            ]}
          />
        </View>
        <AppText variant="bodyMuted" color="textMuted" numberOfLines={2}>{exercises.map((e) => e.name).join(', ')}</AppText>
      </View>
      <Button title="Start routine" accessibilityLabel={`Start ${name}`} loading={starting} onPress={begin} />
    </View>
  );
}

function WeekCard() {
  const { colors } = useTheme();
  const { data } = useQuery(summaryQuery(startOfWeek()));
  const stats = [
    { label: 'Workouts', value: data?.workouts },
    { label: 'Sets', value: data?.sets },
    { label: 'Volume (kg)', value: data && Math.round(data.volumeKg) },
  ];

  return (
    <View
      style={{
        gap: spacing.md,
        padding: layout.cardPadding,
        borderRadius: radii.card,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
      }}
    >
      <AppText variant="button" color="textSecondary">This week</AppText>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        {stats.map(({ label, value }) => (
          <View key={label} accessible style={{ flex: 1 }}>
            <AppText variant="timerPill">{value?.toLocaleString() ?? '–'}</AppText>
            <AppText variant="chipLabel" color="textMuted">{label}</AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

function RecentCard({ workout }: { workout: WorkoutSummary }) {
  const { colors } = useTheme();
  const client = useQueryClient();
  const { workout: running } = useActiveWorkout();
  const start = useStartWorkout();
  const [loading, setLoading] = useState(false);

  const repeat = async () => {
    setLoading(true);
    try {
      const { exercises, name } = await client.fetchQuery(workoutQuery(workout.id));
      await start(exercises.map((e) => ({ id: e.exerciseId, name: e.name, loggingType: e.loggingType })), name);
    } catch (error) {
      Alert.alert('Could not start this workout', (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingRight: layout.cardPadding,
        borderRadius: radii.card,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
      }}
    >
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/history/${workout.id}`)}
        style={({ pressed }) => ({ flex: 1, padding: layout.cardPadding, paddingRight: 0, opacity: pressed ? 0.6 : 1 })}
      >
        <AppText variant="cardTitle" numberOfLines={1}>{workout.name}</AppText>
        <AppText variant="bodyMuted" color="textMuted" numberOfLines={1}>
          {formatDay(workout.finishedAt)} · {plural(workout.exerciseNames.length, 'exercise')} · {formatDuration(workout.startedAt, workout.finishedAt)}
        </AppText>
      </Pressable>
      {!running && (
        <Button
          variant="tonal"
          title="Repeat"
          accessibilityLabel={`Repeat ${workout.name}`}
          loading={loading}
          onPress={repeat}
          style={{ paddingHorizontal: spacing.lg, minWidth: 84 }}
        />
      )}
    </View>
  );
}
