import { model, Schema } from 'mongoose';

const routineSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    clientId: { type: String, required: true }, // made on the phone, so retries never save twice
    name: { type: String, required: true },
    exercises: [
      new Schema(
        {
          exerciseId: { type: String, ref: 'Exercise', required: true },
          setCount: { type: Number, required: true },
        },
        { _id: false },
      ),
    ],
  },
  { timestamps: true },
);
routineSchema.index({ userId: 1, clientId: 1 }, { unique: true });
routineSchema.index({ userId: 1, createdAt: 1, _id: 1 });

export const Routine = model('Routine', routineSchema);
