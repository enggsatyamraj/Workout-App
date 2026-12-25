import type { LoggedSet, LoggingType } from '@/lib/types';
import { formatSeconds } from './metrics';

/** One way to measure progress. `measure` reads all the sets of one workout. */
export interface ProgressMeasure {
  key: string;
  label: string;
  format: (value: number) => string;
  measure: (sets: LoggedSet[]) => number | null;
}

const round = (value: number) => Math.round(value * 10) / 10;
const kg = (value: number) => `${round(value).toLocaleString()} kg`;
const km = (value: number) => `${(Math.round(value * 100) / 100).toLocaleString()} km`;
const reps = (value: number) => `${round(value)} reps`;
const clock = (value: number) => formatSeconds(Math.round(value));

const best = (read: (set: LoggedSet) => number | null) => (sets: LoggedSet[]) => {
  const values = sets.map(read).filter((value) => value !== null);
  return values.length ? Math.max(...values) : null;
};
const total = (read: (set: LoggedSet) => number | null) => (sets: LoggedSet[]) => sets.reduce((sum, set) => sum + (read(set) ?? 0), 0);

const setVolume = ({ weightKg, reps: count }: LoggedSet) => (weightKg !== null && count !== null ? weightKg * count : null);
/** Epley formula. It overestimates on long sets, so those are left out. */
const oneRepMax = ({ weightKg, reps: count }: LoggedSet) =>
  weightKg === null || count === null || count > 12 ? null : count === 1 ? weightKg : weightKg * (1 + count / 30);

const heaviest: ProgressMeasure = { key: 'weight', label: 'Heaviest weight', format: kg, measure: best((set) => set.weightKg) };
const mostReps: ProgressMeasure = { key: 'reps', label: 'Most reps', format: reps, measure: best((set) => set.reps) };
const longest: ProgressMeasure = { key: 'time', label: 'Longest time', format: clock, measure: best((set) => set.seconds) };

export const progressMeasures: Record<LoggingType, ProgressMeasure[]> = {
  reps_weight: [
    heaviest,
    { key: 'one-rep-max', label: 'Est. one-rep max', format: kg, measure: best(oneRepMax) },
    { key: 'set-volume', label: 'Best set volume', format: kg, measure: best(setVolume) },
    { key: 'volume', label: 'Workout volume', format: kg, measure: total(setVolume) },
  ],
  reps_bodyweight: [mostReps, { key: 'total-reps', label: 'Total reps', format: reps, measure: total((set) => set.reps) }],
  time_only: [longest, { key: 'total-time', label: 'Total time', format: clock, measure: total((set) => set.seconds) }],
  time_distance: [{ key: 'distance', label: 'Longest distance', format: km, measure: best((set) => set.distanceKm) }, longest],
  time_weight: [heaviest, longest],
};
