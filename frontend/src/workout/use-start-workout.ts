import { router } from 'expo-router';
import { Alert } from 'react-native';

import { useActiveWorkout, type NewExercise } from './active-workout';

/** Starts a workout and opens it. Asks first when another one is still running. */
export function useStartWorkout() {
  const { workout, start } = useActiveWorkout();

  return async (exercises: NewExercise[] = [], name?: string) => {
    if (workout && !(await confirmReplace(workout.name))) return;
    await start(exercises, name);
    router.push('/workout');
  };
}

const confirmReplace = (name: string) =>
  new Promise<boolean>((resolve) =>
    Alert.alert(
      'A workout is already running',
      `Starting a new one discards “${name}” and its sets.`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        {
          text: 'Resume it',
          onPress: () => {
            resolve(false);
            router.push('/workout');
          },
        },
        { text: 'Discard and start', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
