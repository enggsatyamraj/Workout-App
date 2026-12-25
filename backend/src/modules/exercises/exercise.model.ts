import { model, Schema } from 'mongoose';
import { BODY_PARTS, CATEGORIES, LOGGING_TYPES, type ExerciseInput } from './exercise.schema.js';

const strings = { type: [String], default: [] };
const nullable = { type: String, default: null };

const exerciseSchema = new Schema(
  {
    _id: { type: String, required: true }, // kebab-case id from the dataset
    name: { type: String, required: true },
    searchText: { type: String, required: true, select: false },
    aliases: strings,
    category: { type: String, enum: CATEGORIES, required: true },
    loggingType: { type: String, enum: LOGGING_TYPES, required: true },
    mechanic: nullable,
    force: nullable,
    difficulty: { type: String, required: true },
    equipment: strings,
    bodyPart: { type: String, enum: BODY_PARTS, required: true },
    primaryMuscles: strings,
    secondaryMuscles: strings,
    unilateral: { type: Boolean, required: true },
    instructions: strings,
    formCues: strings,
    commonMistakes: strings,
    safetyNotes: nullable,
    regressions: strings,
    progressions: strings,
    alternatives: strings,
    metValue: { type: Number, default: null },
    media: {
      _id: false,
      type: new Schema(
        { kind: nullable, url: nullable, endPositionUrl: nullable, source: nullable, attribution: nullable },
        { _id: false },
      ),
      default: null, // null when no verified media exists
    },
  },
  { versionKey: false },
);
exerciseSchema.index({ bodyPart: 1, _id: 1 });
exerciseSchema.index({ equipment: 1, _id: 1 });

export const Exercise = model('Exercise', exerciseSchema);

/** Same folding for stored text and queries: "Push-Up" and "push up" both match. */
export const foldText = (value: string) =>
  value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9.]+/g, ' ').trim();

export function toExerciseDoc(e: ExerciseInput) {
  return {
    _id: e.id,
    name: e.name,
    searchText: [e.name, ...e.aliases].map(foldText).join(' | '),
    aliases: e.aliases,
    category: e.category,
    loggingType: e.logging_type,
    mechanic: e.mechanic,
    force: e.force,
    difficulty: e.difficulty,
    equipment: e.equipment,
    bodyPart: e.body_part,
    primaryMuscles: e.primary_muscles,
    secondaryMuscles: e.secondary_muscles,
    unilateral: e.unilateral,
    instructions: e.instructions,
    formCues: e.form_cues,
    commonMistakes: e.common_mistakes,
    safetyNotes: e.safety_notes,
    regressions: e.regressions,
    progressions: e.progressions,
    alternatives: e.alternatives,
    metValue: e.met_value,
    media:
      e.media_status === 'verified'
        ? {
            kind: e.media.type,
            url: e.media.url_primary,
            endPositionUrl: e.media.url_secondary_end_pos,
            source: e.media.source_name,
            attribution: e.media.license_and_attribution,
          }
        : null,
  };
}
