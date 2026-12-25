import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { HttpError, notFound } from '../../lib/http-error.js';
import { validate } from '../../lib/validate.js';
import { Exercise } from '../exercises/exercise.model.js';
import type { LOGGING_TYPES } from '../exercises/exercise.schema.js';
import { Workout } from './workout.model.js';

const HOUR = 60 * 60 * 1000;
const objectId = z.string().regex(/^[a-f0-9]{24}$/, 'Invalid workout id.');
const slug = z.string().regex(/^[a-z0-9-]{1,120}$/);

const setInput = z.strictObject({
  weightKg: z.number().min(0).max(1500).nullable(),
  reps: z.number().int().min(1).max(999).nullable(),
  seconds: z.number().int().min(1).max(86_400).nullable(),
  distanceKm: z.number().positive().max(1000).nullable(),
});
type SetInput = z.infer<typeof setInput>;

const workoutInput = z
  .strictObject({
    clientId: z.uuid(),
    name: z.string().trim().min(1).max(80),
    startedAt: z.iso.datetime().pipe(z.coerce.date()),
    finishedAt: z.iso.datetime().pipe(z.coerce.date()),
    exercises: z
      .array(z.strictObject({ exerciseId: slug, sets: z.array(setInput).min(1).max(50) }))
      .min(1, 'Complete at least one set first.')
      .max(50),
  })
  .refine((w) => w.finishedAt >= w.startedAt && +w.finishedAt - +w.startedAt <= 24 * HOUR, {
    path: ['finishedAt'],
    message: 'A workout must last between 0 and 24 hours.',
  })
  .refine((w) => +w.finishedAt <= Date.now() + HOUR, { path: ['finishedAt'], message: 'Finish time is in the future.' });

/** What each kind of exercise must record. */
const requiredMetrics: Record<(typeof LOGGING_TYPES)[number], (keyof SetInput)[]> = {
  reps_weight: ['weightKg', 'reps'],
  reps_bodyweight: ['reps'],
  time_only: ['seconds'],
  time_distance: ['seconds'],
  time_weight: ['weightKg', 'seconds'],
};

export const workoutRoutes = Router();

workoutRoutes.post('/', async (req, res) => {
  const { userId } = res.locals.auth;
  const body = validate(workoutInput, req.body);

  const ids = [...new Set(body.exercises.map((e) => e.exerciseId))];
  const found = await Exercise.find({ _id: mongoose.trusted({ $in: ids }) }, { name: 1, loggingType: 1 }).lean();
  const catalogue = new Map(found.map((e) => [e._id, e]));

  let setCount = 0;
  let volumeKg = 0;
  const exercises = body.exercises.map((entry, index) => {
    const exercise = catalogue.get(entry.exerciseId);
    if (!exercise) throw new HttpError(400, 'unknown_exercise', `Exercise ${index + 1} is not in the library.`);
    for (const set of entry.sets) {
      if (requiredMetrics[exercise.loggingType].some((key) => set[key] === null)) {
        throw new HttpError(400, 'incomplete_set', `${exercise.name} has a set with missing numbers.`);
      }
      setCount += 1;
      volumeKg += (set.weightKg ?? 0) * (set.reps ?? 0);
    }
    return { exerciseId: exercise._id, name: exercise.name, loggingType: exercise.loggingType, sets: entry.sets };
  });

  // Upsert on clientId: resending after a dropped connection returns the saved workout.
  const workout = await Workout.findOneAndUpdate(
    { userId, clientId: body.clientId },
    {
      $setOnInsert: {
        name: body.name,
        startedAt: body.startedAt,
        finishedAt: body.finishedAt,
        exercises,
        setCount,
        volumeKg: Math.round(volumeKg * 100) / 100,
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  res.status(201).json({ id: String(workout._id) });
});

const listQuery = z.strictObject({
  cursor: z.string().regex(/^\d{1,15}_[a-f0-9]{24}$/).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

workoutRoutes.get('/', async (req, res) => {
  const { cursor, limit } = validate(listQuery, req.query);
  const [time, lastId] = cursor?.split('_') ?? [];
  const before = time && lastId ? { finishedAt: new Date(Number(time)), _id: lastId } : null;

  const rows = await Workout.find({
    userId: res.locals.auth.userId,
    ...(before && {
      $or: [
        { finishedAt: mongoose.trusted({ $lt: before.finishedAt }) },
        { finishedAt: before.finishedAt, _id: mongoose.trusted({ $lt: before._id }) },
      ],
    }),
  })
    .sort({ finishedAt: -1, _id: -1 })
    .limit(limit + 1)
    .select('name startedAt finishedAt setCount volumeKg exercises.name')
    .lean();

  const page = rows.slice(0, limit);
  const last = page.at(-1);
  res.json({
    items: page.map(({ _id, exercises, ...rest }) => ({ id: String(_id), ...rest, exerciseNames: exercises.map((e) => e.name) })),
    nextCursor: rows.length > limit && last ? `${last.finishedAt.getTime()}_${last._id}` : null,
  });
});

/** Totals since a moment chosen by the phone, which knows the user's time zone. */
workoutRoutes.get('/summary', async (req, res) => {
  const { since } = validate(z.strictObject({ since: z.iso.datetime().pipe(z.coerce.date()) }), req.query);
  const [totals] = await Workout.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(res.locals.auth.userId), finishedAt: { $gte: since } } },
    { $group: { _id: null, workouts: { $sum: 1 }, sets: { $sum: '$setCount' }, volumeKg: { $sum: '$volumeKg' } } },
    { $project: { _id: 0 } },
  ]);
  res.json(totals ?? { workouts: 0, sets: 0, volumeKg: 0 });
});

/** The sets from the last time this exercise was done, for the PREV column. */
workoutRoutes.get('/last-sets/:exerciseId', async (req, res) => {
  const exerciseId = validate(slug, req.params.exerciseId);
  const workout = await Workout.findOne({ userId: res.locals.auth.userId, 'exercises.exerciseId': exerciseId })
    .sort({ finishedAt: -1 })
    .select('exercises')
    .lean();
  res.json({ sets: workout?.exercises.find((e) => e.exerciseId === exerciseId)?.sets ?? [] });
});

/** Every time this exercise was done, newest first, for its charts and records. */
workoutRoutes.get('/exercise-history/:exerciseId', async (req, res) => {
  const exerciseId = validate(slug, req.params.exerciseId);
  const workouts = await Workout.find({ userId: res.locals.auth.userId, 'exercises.exerciseId': exerciseId })
    .sort({ finishedAt: -1, _id: -1 })
    .limit(365)
    .select('name finishedAt exercises')
    .lean();
  res.json({
    items: workouts.map(({ _id, name, finishedAt, exercises }) => ({
      id: String(_id),
      name,
      finishedAt,
      sets: exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets),
    })),
  });
});

// Both routes below filter by userId, so another user's workout is simply "not found".
workoutRoutes.get('/:id', async (req, res) => {
  const _id = validate(objectId, req.params.id);
  const workout = await Workout.findOne({ _id, userId: res.locals.auth.userId })
    .select('name startedAt finishedAt setCount volumeKg exercises')
    .lean();
  if (!workout) throw notFound('Workout');
  const { _id: id, ...rest } = workout;
  res.json({ workout: { id: String(id), ...rest } });
});

workoutRoutes.delete('/:id', async (req, res) => {
  const _id = validate(objectId, req.params.id);
  const { deletedCount } = await Workout.deleteOne({ _id, userId: res.locals.auth.userId });
  if (!deletedCount) throw notFound('Workout');
  res.status(204).end();
});
