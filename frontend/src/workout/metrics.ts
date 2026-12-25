import type { KeyboardTypeOptions } from 'react-native';

import type { LoggedSet, LoggingType } from '@/lib/types';

export type Metric = 'weight' | 'reps' | 'time' | 'distance';
/** Text as typed, so "62." is allowed while editing. Missing key = empty field. */
export type MetricValues = Partial<Record<Metric, string>>;

interface MetricDefinition {
  column: string;
  spoken: string;
  width: number;
  keyboard: KeyboardTypeOptions;
  /** Returns the text to keep, or null to refuse the keystroke. */
  clean: (text: string) => string | null;
  parse: (text: string) => number | null;
}

const decimal = (text: string) => {
  const value = text.replace(',', '.');
  return /^\d{0,4}(\.\d{0,2})?$/.test(value) ? value : null;
};

/** Typing 130 gives 1:30, like a microwave. */
const clock = (text: string) => {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, 5);
  return digits ? `${digits.slice(0, -2) || '0'}:${digits.slice(-2).padStart(2, '0')}` : '';
};

const secondsFrom = (text: string) => {
  const [minutes = '', seconds = ''] = text.split(':');
  return Number(minutes) * 60 + Number(seconds);
};

export const metrics: Record<Metric, MetricDefinition> = {
  weight: {
    column: 'KG',
    spoken: 'weight in kilograms',
    width: 72,
    keyboard: 'decimal-pad',
    clean: decimal,
    parse: (text) => (/^\d/.test(text) && Number(text) <= 1500 ? Number(text) : null),
  },
  reps: {
    column: 'REPS',
    spoken: 'reps',
    width: 56,
    keyboard: 'number-pad',
    clean: (text) => (/^\d{0,3}$/.test(text) ? text : null),
    parse: (text) => (Number(text) > 0 ? Number(text) : null),
  },
  time: {
    column: 'TIME',
    spoken: 'time in minutes and seconds',
    width: 72,
    keyboard: 'number-pad',
    clean: clock,
    parse: (text) => (secondsFrom(text) > 0 ? secondsFrom(text) : null),
  },
  distance: {
    column: 'KM',
    spoken: 'distance in kilometres',
    width: 64,
    keyboard: 'decimal-pad',
    clean: decimal,
    parse: (text) => (Number(text) > 0 && Number(text) <= 1000 ? Number(text) : null),
  },
};

export const columnsFor: Record<LoggingType, { metric: Metric; required: boolean }[]> = {
  reps_weight: [{ metric: 'weight', required: true }, { metric: 'reps', required: true }],
  reps_bodyweight: [{ metric: 'reps', required: true }],
  time_only: [{ metric: 'time', required: true }],
  time_distance: [{ metric: 'distance', required: false }, { metric: 'time', required: true }],
  time_weight: [{ metric: 'weight', required: true }, { metric: 'time', required: true }],
};

export const formatSeconds = (total: number) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;

export function toValues(set: LoggedSet): MetricValues {
  return {
    ...(set.weightKg !== null && { weight: String(set.weightKg) }),
    ...(set.reps !== null && { reps: String(set.reps) }),
    ...(set.seconds !== null && { time: formatSeconds(set.seconds) }),
    ...(set.distanceKm !== null && { distance: String(set.distanceKm) }),
  };
}

export function toLoggedSet(type: LoggingType, values: MetricValues): LoggedSet {
  const read = (metric: Metric) =>
    columnsFor[type].some((column) => column.metric === metric) ? metrics[metric].parse(values[metric] ?? '') : null;
  return { weightKg: read('weight'), reps: read('reps'), seconds: read('time'), distanceKm: read('distance') };
}

/** "60 × 8", "8", "1:30" or "5 · 25:00" */
export function formatValues(type: LoggingType, values: MetricValues): string {
  const parts = columnsFor[type].flatMap(({ metric }) => values[metric] || []);
  return parts.join(type === 'time_distance' ? ' · ' : ' × ');
}
