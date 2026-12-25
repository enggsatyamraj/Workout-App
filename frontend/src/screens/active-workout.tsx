import { Redirect, router, Stack } from 'expo-router';
import { useCallback } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Message } from '@/components/state-view';
import { plural } from '@/lib/labels';
import { useSaveWorkout } from '@/lib/queries';
import { layout, spacing } from '@/theme/layout';
import { toNewWorkout, useActiveWorkout, type DraftWorkout } from '@/workout/active-workout';
import { formatClock, useNow } from '@/workout/clock';
import { ExerciseLogCard } from '@/workout/exercise-log-card';
import { RestTimerBar } from '@/workout/rest-timer-bar';

const ios = process.env.EXPO_OS === 'ios';
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function ActiveWorkoutScreen() {
  const { workout } = useActiveWorkout();
  // Reached only by a stale link: finishing and discarding both close the screen first
  if (!workout) return <Redirect href="/" />;
  return <Logger workout={workout} />;
}

function Logger({ workout }: { workout: DraftWorkout }) {
  const insets = useSafeAreaInsets();
  const { addRest, addSet, changeSet, clear, removeExercise, stopRest } = useActiveWorkout();
  const save = useSaveWorkout();

  const sets = workout.exercises.flatMap((e) => e.sets);
  const done = sets.filter((set) => set.completed).length;
  // Stable identity: the timer's timeout restarts whenever this changes
  const endRest = useCallback(() => stopRest(), [stopRest]);

  const submit = () =>
    save.mutate(toNewWorkout(workout), {
      onSuccess: () => {
        close();
        clear();
      },
      // The draft stays on the phone, and resending it can never save it twice
      onError: (error) => Alert.alert('Workout not saved yet', `${error.message}\n\nYour sets are safe on this phone.`),
    });

  const finish = () => {
    if (!done) {
      Alert.alert('No sets completed', 'Check off at least one set to finish.');
      return;
    }
    const open = sets.length - done;
    if (!open) return submit();
    Alert.alert('Finish workout?', `${plural(open, 'unchecked set')} will not be saved.`, [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Finish', onPress: submit },
    ]);
  };

  const discard = () =>
    Alert.alert('Discard this workout?', 'All sets from this session will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          close();
          clear();
        },
      },
    ]);

  const remove = (id: string, name: string, hasDone: boolean) => {
    if (!hasDone) return removeExercise(id);
    Alert.alert(`Remove ${name}?`, 'Its completed sets will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeExercise(id) },
    ]);
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerTransparent: ios,
          headerTitleAlign: 'center',
          headerTitle: () => <ElapsedTime startedAt={workout.startedAt} />,
          // On iOS 26 the system wraps these in Liquid Glass
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Minimise workout"
              onPress={close}
              hitSlop={8}
              style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="collapse" size={20} color="textPrimary" />
            </Pressable>
          ),
          headerRight: () => (
            <Button
              variant="text"
              title="Finish"
              loading={save.isPending}
              onPress={finish}
              style={{ minHeight: 36, paddingHorizontal: spacing.sm }}
            />
          ),
        }}
      />
      <KeyboardAvoidingView behavior="padding" enabled={process.env.EXPO_OS === 'android'} style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          automaticallyAdjustKeyboardInsets
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: layout.cardGap,
            paddingHorizontal: layout.screenPadding,
            paddingTop: spacing.md,
            paddingBottom: layout.floatingBarHeight + spacing['3xl'],
          }}
        >
          <AppText accessibilityRole="header" variant="screenTitle">{workout.name}</AppText>
          {workout.exercises.length === 0 && <Message title="No exercises yet" detail="Add your first exercise to start logging sets." />}
          {workout.exercises.map((exercise) => (
            <ExerciseLogCard
              key={exercise.id}
              exercise={exercise}
              onChangeSet={(setId, patch) => changeSet(exercise.id, setId, patch)}
              onAddSet={() => addSet(exercise.id)}
              onInfo={() => router.push(`/exercise-info/${exercise.exerciseId}`)}
              onRemove={() => remove(exercise.id, exercise.name, exercise.sets.some((set) => set.completed))}
            />
          ))}
          <View style={{ gap: spacing.sm }}>
            <Button variant={workout.exercises.length ? 'tonal' : 'primary'} title="Add exercise" onPress={() => router.push('/pick-exercises')} />
            <Button variant="text" title="Discard workout" onPress={discard} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {workout.restEndsAt !== null && <RestTimerBar endsAt={workout.restEndsAt} onAddTime={addRest} onStop={endRest} />}
      <View style={{ height: process.env.EXPO_OS === 'android' ? insets.bottom : 0 }} />
    </>
  );
}

function ElapsedTime({ startedAt }: { startedAt: string }) {
  const now = useNow();
  const time = formatClock(Math.floor((now - Date.parse(startedAt)) / 1000));
  return (
    <AppText accessibilityRole="timer" accessibilityLabel={`Workout time ${time}`} variant="timerPill" maxFontSizeMultiplier={1.3}>
      {time}
    </AppText>
  );
}
