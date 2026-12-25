import type { BodyPart } from './types';

/** "upper_arms" -> "Upper arms" */
export const labelOf = (value: string) => {
  const words = value.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const bodyParts: BodyPart[] = ['chest', 'back', 'shoulders', 'upper_arms', 'lower_arms', 'core', 'upper_legs', 'lower_legs', 'full_body'];
export const BODY_PART_OPTIONS = bodyParts.map((value) => ({ value, label: labelOf(value) }));

export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

export function formatDuration(startedAt: string, finishedAt: string) {
  const minutes = Math.max(1, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 60_000));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const formatKg = (kg: number) => `${Math.round(kg).toLocaleString()} kg`;
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
