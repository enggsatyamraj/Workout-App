import { infiniteQueryOptions, keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from './api';
import type { BodyPart, Exercise, ExerciseSession, ExerciseSummary, LoggedSet, NewRoutine, NewWorkout, Routine, Workout, WorkoutSummary } from './types';

const query = (params: Record<string, string | number | null | undefined>) => {
  const entries = Object.entries(params).filter(([, value]) => value !== null && value !== undefined && value !== '');
  return entries.length ? `?${entries.map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`).join('&')}` : '';
};

export const exercisesQuery = (filters: { q: string; bodyPart: BodyPart | null }) =>
  infiniteQueryOptions({
    queryKey: ['exercises', filters],
    queryFn: ({ pageParam }) =>
      api<{ items: ExerciseSummary[]; nextOffset: number | null }>(`/exercises${query({ ...filters, offset: pageParam })}`),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset,
    placeholderData: keepPreviousData,
    staleTime: 60 * 60_000, // the library rarely changes
  });

export const exerciseQuery = (id: string) =>
  queryOptions({
    queryKey: ['exercise', id],
    queryFn: async () => (await api<{ exercise: Exercise }>(`/exercises/${encodeURIComponent(id)}`)).exercise,
    staleTime: 60 * 60_000,
  });

export const workoutsQuery = infiniteQueryOptions({
  queryKey: ['workouts', 'list'],
  queryFn: ({ pageParam }) => api<{ items: WorkoutSummary[]; nextCursor: string | null }>(`/workouts${query({ cursor: pageParam })}`),
  initialPageParam: null as string | null,
  getNextPageParam: (page) => page.nextCursor,
});

export const workoutQuery = (id: string) =>
  queryOptions({
    queryKey: ['workouts', 'detail', id],
    queryFn: async () => (await api<{ workout: Workout }>(`/workouts/${encodeURIComponent(id)}`)).workout,
  });

export const summaryQuery = (since: string) =>
  queryOptions({
    queryKey: ['workouts', 'summary', since],
    queryFn: () => api<{ workouts: number; sets: number; volumeKg: number }>(`/workouts/summary${query({ since })}`),
  });

export const lastSetsQuery = (exerciseId: string) =>
  queryOptions({
    queryKey: ['workouts', 'last-sets', exerciseId],
    queryFn: async () => (await api<{ sets: LoggedSet[] }>(`/workouts/last-sets/${encodeURIComponent(exerciseId)}`)).sets,
  });

export const exerciseHistoryQuery = (exerciseId: string) =>
  queryOptions({
    queryKey: ['workouts', 'exercise-history', exerciseId],
    queryFn: async () =>
      (await api<{ items: ExerciseSession[] }>(`/workouts/exercise-history/${encodeURIComponent(exerciseId)}`)).items,
  });

export function useSaveWorkout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (workout: NewWorkout) => api<{ id: string }>('/workouts', { method: 'POST', body: workout }),
    onSuccess: () => void client.invalidateQueries({ queryKey: ['workouts'] }),
  });
}

export function useDeleteWorkout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<null>(`/workouts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: (_result, id) => {
      client.removeQueries({ queryKey: ['workouts', 'detail', id] });
      void client.invalidateQueries({ queryKey: ['workouts'] });
    },
  });
}

export const routinesQuery = queryOptions({
  queryKey: ['routines'],
  queryFn: async () => (await api<{ items: Routine[] }>('/routines')).items,
});

/** Resolves once the list is up to date, so the editor closes onto the saved routine. */
export function useSaveRoutine() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, routine: { clientId, ...rest } }: { id: string | null; routine: NewRoutine }) =>
      id
        ? api<{ id: string }>(`/routines/${encodeURIComponent(id)}`, { method: 'PUT', body: rest })
        : api<{ id: string }>('/routines', { method: 'POST', body: { clientId, ...rest } }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['routines'] }),
  });
}

export function useDeleteRoutine() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<null>(`/routines/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['routines'] }),
  });
}

/** Monday 00:00 on this phone. */
export function startOfWeek(now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date.toISOString();
}
