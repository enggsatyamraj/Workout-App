import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { HttpError, notFound } from '../../lib/http-error.js';
import { validate } from '../../lib/validate.js';
import { Exercise } from '../exercises/exercise.model.js';
import { Routine } from './routine.model.js';

export const MAX_ROUTINES = 50;
const objectId = z.string().regex(/^[a-f0-9]{24}$/, 'Invalid routine id.');

const routineInput = z.strictObject({
  name: z.string().trim().min(1, 'Name this routine.').max(80),
  exercises: z
    .array(z.strictObject({ exerciseId: z.string().regex(/^[a-z0-9-]{1,120}$/), setCount: z.number().int().min(1).max(20) }))
    .min(1, 'Add at least one exercise.')
    .max(50),
});
const newRoutineInput = routineInput.extend({ clientId: z.uuid() });

async function findExercises(ids: string[]) {
  const found = await Exercise.find({ _id: mongoose.trusted({ $in: [...new Set(ids)] }) }, { name: 1, loggingType: 1 }).lean();
  return new Map(found.map((e) => [e._id, e]));
}

async function requireKnownExercises(exercises: { exerciseId: string }[]) {
  const catalogue = await findExercises(exercises.map((e) => e.exerciseId));
  const unknown = exercises.findIndex((e) => !catalogue.has(e.exerciseId));
  if (unknown >= 0) throw new HttpError(400, 'unknown_exercise', `Exercise ${unknown + 1} is not in the library.`);
}

export const routineRoutes = Router();

routineRoutes.get('/', async (_req, res) => {
  const routines = await Routine.find({ userId: res.locals.auth.userId })
    .sort({ createdAt: 1, _id: 1 })
    .limit(MAX_ROUTINES)
    .select('name exercises')
    .lean();
  const catalogue = await findExercises(routines.flatMap((r) => r.exercises.map((e) => e.exerciseId)));
  res.json({
    items: routines.map(({ _id, name, exercises }) => ({
      id: String(_id),
      name,
      // An exercise that has left the library is skipped
      exercises: exercises.flatMap(({ exerciseId, setCount }) => {
        const exercise = catalogue.get(exerciseId);
        return exercise ? [{ exerciseId, name: exercise.name, loggingType: exercise.loggingType, setCount }] : [];
      }),
    })),
  });
});

routineRoutes.post('/', async (req, res) => {
  const { userId } = res.locals.auth;
  const { clientId, name, exercises } = validate(newRoutineInput, req.body);
  await requireKnownExercises(exercises);

  // Resending after a dropped connection returns the saved routine, even at the limit
  const saved = await Routine.exists({ userId, clientId });
  if (!saved && (await Routine.countDocuments({ userId })) >= MAX_ROUTINES) {
    throw new HttpError(409, 'too_many_routines', `You can keep up to ${MAX_ROUTINES} routines. Delete one first.`);
  }
  const routine = await Routine.findOneAndUpdate(
    { userId, clientId },
    { $setOnInsert: { name, exercises } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  res.status(201).json({ id: String(routine._id) });
});

// Both routes below filter by userId, so another user's routine is simply "not found".
routineRoutes.put('/:id', async (req, res) => {
  const _id = validate(objectId, req.params.id);
  const { name, exercises } = validate(routineInput, req.body);
  await requireKnownExercises(exercises);
  const { matchedCount } = await Routine.updateOne(
    { _id, userId: res.locals.auth.userId },
    { $set: { name, exercises } },
    { runValidators: true },
  );
  if (!matchedCount) throw notFound('Routine');
  res.json({ id: _id });
});

routineRoutes.delete('/:id', async (req, res) => {
  const _id = validate(objectId, req.params.id);
  const { deletedCount } = await Routine.deleteOne({ _id, userId: res.locals.auth.userId });
  if (!deletedCount) throw notFound('Routine');
  res.status(204).end();
});
