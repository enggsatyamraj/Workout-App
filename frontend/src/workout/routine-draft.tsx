import * as Crypto from 'expo-crypto';
import { createContext, use, useState, type ReactNode } from 'react';

import type { ExerciseSummary, NewRoutine, Routine } from '@/lib/types';

export const DEFAULT_SETS = 3;
export const MAX_SETS = 20;

export interface DraftRoutineExercise {
  key: string; // the same exercise can be added twice
  exerciseId: string;
  name: string;
  setCount: number;
}

export interface DraftRoutine {
  /** null until it has been saved once */
  id: string | null;
  clientId: string;
  name: string;
  exercises: DraftRoutineExercise[];
  changed: boolean;
}

interface RoutineDraft {
  draft: DraftRoutine | null;
  open: (routine?: Routine) => void;
  rename: (name: string) => void;
  addExercises: (exercises: Pick<ExerciseSummary, 'id' | 'name'>[]) => void;
  removeExercise: (key: string) => void;
  moveExercise: (key: string, by: -1 | 1) => void;
  reorder: (exercises: DraftRoutineExercise[]) => void;
  setCount: (key: string, count: number) => void;
}

const RoutineDraftContext = createContext<RoutineDraft | null>(null);

/** The routine being edited, shared by the editor and the exercise picker above it. */
export function RoutineDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<DraftRoutine | null>(null);
  const change = (patch: (current: DraftRoutine) => Partial<DraftRoutine>) =>
    setDraft((current) => current && { ...current, ...patch(current), changed: true });

  return (
    <RoutineDraftContext
      value={{
        draft,
        open: (routine) =>
          setDraft({
            id: routine?.id ?? null,
            clientId: Crypto.randomUUID(),
            name: routine?.name ?? '',
            exercises: (routine?.exercises ?? []).map(({ exerciseId, name, setCount }) => ({
              key: Crypto.randomUUID(),
              exerciseId,
              name,
              setCount,
            })),
            changed: false,
          }),
        rename: (name) => change(() => ({ name })),
        addExercises: (added) =>
          change(({ exercises }) => ({
            exercises: [
              ...exercises,
              ...added.map(({ id, name }) => ({ key: Crypto.randomUUID(), exerciseId: id, name, setCount: DEFAULT_SETS })),
            ],
          })),
        removeExercise: (key) => change(({ exercises }) => ({ exercises: exercises.filter((e) => e.key !== key) })),
        moveExercise: (key, by) =>
          change(({ exercises }) => {
            const from = exercises.findIndex((e) => e.key === key);
            const moved = exercises[from];
            if (!moved || !exercises[from + by]) return {};
            return { exercises: exercises.toSpliced(from, 1).toSpliced(from + by, 0, moved) };
          }),
        reorder: (exercises) => change(() => ({ exercises })),
        setCount: (key, count) =>
          change(({ exercises }) => ({
            exercises: exercises.map((e) => (e.key === key ? { ...e, setCount: Math.min(MAX_SETS, Math.max(1, count)) } : e)),
          })),
      }}
    >
      {children}
    </RoutineDraftContext>
  );
}

export function useRoutineDraft(): RoutineDraft {
  const value = use(RoutineDraftContext);
  if (!value) throw new Error('useRoutineDraft must be used inside <RoutineDraftProvider>');
  return value;
}

export const toNewRoutine = ({ clientId, name, exercises }: DraftRoutine): NewRoutine => ({
  clientId,
  name: name.trim(),
  exercises: exercises.map(({ exerciseId, setCount }) => ({ exerciseId, setCount })),
});
