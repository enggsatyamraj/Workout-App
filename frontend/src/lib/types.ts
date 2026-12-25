export type LoggingType = 'reps_weight' | 'reps_bodyweight' | 'time_only' | 'time_distance' | 'time_weight';

export type BodyPart = 'chest' | 'back' | 'shoulders' | 'upper_arms' | 'lower_arms' | 'core' | 'upper_legs' | 'lower_legs' | 'full_body';

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface ExerciseSummary {
  id: string;
  name: string;
  bodyPart: BodyPart;
  equipment: string[];
  primaryMuscles: string[];
  loggingType: LoggingType;
  media: { kind: string; url: string } | null;
}

export interface Exercise extends Omit<ExerciseSummary, 'media'> {
  aliases: string[];
  category: string;
  difficulty: string;
  secondaryMuscles: string[];
  instructions: string[];
  formCues: string[];
  commonMistakes: string[];
  safetyNotes: string | null;
  regressions: ExerciseSummary[];
  progressions: ExerciseSummary[];
  alternatives: ExerciseSummary[];
  media: { kind: string; url: string; endPositionUrl: string | null; source: string | null; attribution: string | null } | null;
}

export interface LoggedSet {
  weightKg: number | null;
  reps: number | null;
  seconds: number | null;
  distanceKm: number | null;
}

/** One workout's sets of a single exercise. */
export interface ExerciseSession {
  id: string;
  name: string;
  finishedAt: string;
  sets: LoggedSet[];
}

export interface WorkoutSummary {
  id: string;
  name: string;
  startedAt: string;
  finishedAt: string;
  setCount: number;
  volumeKg: number;
  exerciseNames: string[];
}

export interface Workout extends Omit<WorkoutSummary, 'exerciseNames'> {
  exercises: { exerciseId: string; name: string; loggingType: LoggingType; sets: LoggedSet[] }[];
}

/** A saved plan, such as "Chest + Triceps", that a workout can start from. */
export interface Routine {
  id: string;
  name: string;
  exercises: { exerciseId: string; name: string; loggingType: LoggingType; setCount: number }[];
}

export interface NewRoutine {
  clientId: string;
  name: string;
  exercises: { exerciseId: string; setCount: number }[];
}

export interface NewWorkout {
  clientId: string;
  name: string;
  startedAt: string;
  finishedAt: string;
  exercises: { exerciseId: string; sets: LoggedSet[] }[];
}
