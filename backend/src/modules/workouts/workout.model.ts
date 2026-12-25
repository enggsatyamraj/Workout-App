import { model, Schema } from 'mongoose';

const metric = { type: Number, default: null };
const setSchema = new Schema({ weightKg: metric, reps: metric, seconds: metric, distanceKm: metric }, { _id: false });

const workoutSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    clientId: { type: String, required: true }, // made on the phone, so retries never save twice
    name: { type: String, required: true },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date, required: true },
    exercises: [
      new Schema(
        {
          exerciseId: { type: String, ref: 'Exercise', required: true },
          name: { type: String, required: true }, // kept as it was on the day
          loggingType: { type: String, required: true },
          sets: [setSchema],
        },
        { _id: false },
      ),
    ],
    setCount: { type: Number, required: true },
    volumeKg: { type: Number, required: true },
  },
  { timestamps: true },
);
workoutSchema.index({ userId: 1, clientId: 1 }, { unique: true });
workoutSchema.index({ userId: 1, finishedAt: -1, _id: -1 });
workoutSchema.index({ userId: 1, 'exercises.exerciseId': 1, finishedAt: -1 });

export const Workout = model('Workout', workoutSchema);
