import { z } from 'zod';

export const BODY_PARTS = ['chest', 'back', 'shoulders', 'upper_arms', 'lower_arms', 'core', 'upper_legs', 'lower_legs', 'full_body'] as const;
export const LOGGING_TYPES = ['reps_weight', 'reps_bodyweight', 'time_only', 'time_distance', 'time_weight'] as const;
export const CATEGORIES = ['strength', 'calisthenics', 'olympic', 'plyometrics', 'cardio', 'mobility', 'stretching', 'rehab'] as const;

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120);
const text = z.string().min(1).max(2000);
const httpsUrl = z.url({ protocol: /^https$/ }).max(1000);

/** One entry of data/exercises.json. The keys match the merged dataset. */
export const exerciseInput = z.strictObject({
  id: slug,
  name: z.string().min(1).max(160),
  aliases: z.array(z.string().max(160)),
  category: z.enum(CATEGORIES),
  logging_type: z.enum(LOGGING_TYPES),
  mechanic: z.enum(['compound', 'isolation']).nullable(),
  force: z.enum(['push', 'pull', 'static', 'dynamic']).nullable(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  equipment: z.array(z.string().max(60)),
  body_part: z.enum(BODY_PARTS),
  primary_muscles: z.array(z.string().max(60)),
  secondary_muscles: z.array(z.string().max(60)),
  unilateral: z.boolean(),
  instructions: z.array(text),
  form_cues: z.array(text),
  common_mistakes: z.array(text),
  safety_notes: text.nullable(),
  regressions: z.array(slug),
  progressions: z.array(slug),
  alternatives: z.array(slug),
  met_value: z.number().positive().nullable(),
  media: z.strictObject({
    type: z.string().max(20).nullable(),
    url_primary: httpsUrl.nullable(),
    url_secondary_end_pos: httpsUrl.nullable(),
    source_name: z.string().max(100).nullable(),
    license_and_attribution: z.string().max(1000).nullable(),
    watermarked: z.boolean(),
  }),
  media_status: z.enum(['verified', 'missing']),
});

export type ExerciseInput = z.infer<typeof exerciseInput>;
