import * as Crypto from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import { createContext, use, useState, type ReactNode } from 'react';

import { lastSetsQuery } from '@/lib/queries';
import { queryClient } from '@/lib/query-client';
import type { ExerciseSummary, LoggedSet, LoggingType, NewWorkout } from '@/lib/types';
import { DEFAULT_SETS } from './routine-draft';
import { toLoggedSet, toValues, type MetricValues } from './metrics';

export const REST_MS = 90_000;

export interface DraftSet {
  id: string;
  previous: MetricValues | null;
  values: MetricValues;
  completed: boolean;
}

export interface DraftExercise {
  id: string;
  exerciseId: string;
  name: string;
  loggingType: LoggingType;
  sets: DraftSet[];
}

export interface DraftWorkout {
  ownerId: string;
  clientId: string;
  name: string;
  startedAt: string;
  restEndsAt: number | null;
  exercises: DraftExercise[];
}

export type SetPatch = Partial<Pick<DraftSet, 'values' | 'completed'>>;

/** `setCount` comes from a routine; without it the last session decides. */
export type NewExercise = Pick<ExerciseSummary, 'id' | 'name' | 'loggingType'> & { setCount?: number };

interface ActiveWorkout {
  workout: DraftWorkout | null;
  /** Replaces any workout in progress. */
  start: (exercises: NewExercise[], name?: string) => Promise<void>;
  /** Adds to the workout in progress, or starts one. */
  addExercises: (exercises: NewExercise[]) => Promise<void>;
  removeExercise: (id: string) => void;
  changeSet: (exerciseId: string, setId: string, patch: SetPatch) => void;
  addSet: (exerciseId: string) => void;
  addRest: () => void;
  stopRest: () => void;
  clear: () => void;
}

const STORAGE_KEY = 'active-workout';
const ActiveWorkoutContext = createContext<ActiveWorkout | null>(null);

function load(ownerId: string): DraftWorkout | null {
  try {
    const saved = JSON.parse(Storage.getItemSync(STORAGE_KEY) ?? 'null') as DraftWorkout | null;
    return saved?.ownerId === ownerId ? saved : null;
  } catch {
    return null;
  }
}

function defaultName() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Morning workout' : hour < 17 ? 'Afternoon workout' : 'Evening workout';
}

function newSets(last: LoggedSet[], count = last.length || DEFAULT_SETS): DraftSet[] {
  return Array.from({ length: count }, (_, index) => ({
    id: Crypto.randomUUID(),
    previous: last[index] ? toValues(last[index]) : null,
    values: {},
    completed: false,
  }));
}

function draftExercises(exercises: NewExercise[]) {
  return Promise.all(
    exercises.map(async (exercise): Promise<DraftExercise> => {
      // No history or no signal: the exercise is still added, just without PREV
      const last = await queryClient.fetchQuery({ ...lastSetsQuery(exercise.id), retry: false }).catch(() => []);
      return {
        id: Crypto.randomUUID(),
        exerciseId: exercise.id,
        name: exercise.name,
        loggingType: exercise.loggingType,
        sets: newSets(last, exercise.setCount),
      };
    }),
  );
}

/** Every change is written to disk at once, so closing the app never loses a set. */
export function ActiveWorkoutProvider({ ownerId, children }: { ownerId: string; children: ReactNode }) {
  const [workout, setWorkout] = useState(() => load(ownerId));

  const update = (change: (current: DraftWorkout | null) => DraftWorkout | null) =>
    setWorkout((current) => {
      const next = change(current);
      if (next) Storage.setItemSync(STORAGE_KEY, JSON.stringify(next));
      else Storage.removeItemSync(STORAGE_KEY);
      return next;
    });

  const fresh = (exercises: DraftExercise[], name = defaultName()): DraftWorkout => ({
    ownerId,
    clientId: Crypto.randomUUID(),
    name,
    startedAt: new Date().toISOString(),
    restEndsAt: null,
    exercises,
  });

  const updateSets = (exerciseId: string, change: (sets: DraftSet[]) => DraftSet[], extra?: Partial<DraftWorkout>) =>
    update(
      (current) =>
        current && {
          ...current,
          ...extra,
          exercises: current.exercises.map((e) => (e.id === exerciseId ? { ...e, sets: change(e.sets) } : e)),
        },
    );

  return (
    <ActiveWorkoutContext
      value={{
        workout,
        start: async (exercises, name) => {
          const next = fresh(await draftExercises(exercises), name);
          update(() => next);
        },
        addExercises: async (exercises) => {
          const added = await draftExercises(exercises);
          const next = fresh(added);
          update((current) => (current ? { ...current, exercises: [...current.exercises, ...added] } : next));
        },
        removeExercise: (id) =>
          update((current) => current && { ...current, exercises: current.exercises.filter((e) => e.id !== id) }),
        changeSet: (exerciseId, setId, patch) =>
          updateSets(
            exerciseId,
            (sets) => sets.map((set) => (set.id === setId ? { ...set, ...patch } : set)),
            patch.completed === undefined ? undefined : { restEndsAt: patch.completed ? Date.now() + REST_MS : null },
          ),
        addSet: (exerciseId) =>
          updateSets(exerciseId, (sets) => {
            const last = sets.at(-1);
            const previous = last ? { ...last.previous, ...last.values } : null;
            return [...sets, { id: Crypto.randomUUID(), previous, values: {}, completed: false }];
          }),
        addRest: () => update((current) => current && { ...current, restEndsAt: (current.restEndsAt ?? Date.now()) + 15_000 }),
        stopRest: () => update((current) => current && { ...current, restEndsAt: null }),
        clear: () => update(() => null),
      }}
    >
      {children}
    </ActiveWorkoutContext>
  );
}

export function useActiveWorkout(): ActiveWorkout {
  const value = use(ActiveWorkoutContext);
  if (!value) throw new Error('useActiveWorkout must be used inside <ActiveWorkoutProvider>');
  return value;
}

/** Only completed sets are saved. */
export function toNewWorkout(draft: DraftWorkout): NewWorkout {
  return {
    clientId: draft.clientId,
    name: draft.name,
    startedAt: draft.startedAt,
    finishedAt: new Date().toISOString(),
    exercises: draft.exercises
      .map((e) => ({
        exerciseId: e.exerciseId,
        sets: e.sets.filter((set) => set.completed).map((set) => toLoggedSet(e.loggingType, set.values)),
      }))
      .filter((e) => e.sets.length > 0),
  };
}
