/**
 * Loads data/exercises.json into the database in MONGODB_URI.
 * Safe to run again: it updates by id and never deletes anything.
 *   npm run seed -- --dry-run   check the file and show the target, write nothing
 */
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { z } from 'zod';
import { config } from '../src/config.js';
import { connectDb, disconnectDb } from '../src/lib/db.js';
import { Exercise, toExerciseDoc } from '../src/modules/exercises/exercise.model.js';
import { exerciseInput } from '../src/modules/exercises/exercise.schema.js';

const file = new URL('../data/exercises.json', import.meta.url);
const exercises = z.array(exerciseInput).min(1).parse(JSON.parse(await readFile(file, 'utf8')));

const ids = new Set(exercises.map((e) => e.id));
if (ids.size !== exercises.length) throw new Error('Duplicate exercise ids in the file.');
for (const e of exercises) {
  const broken = [...e.regressions, ...e.progressions, ...e.alternatives].filter((id) => !ids.has(id));
  if (broken.length) throw new Error(`${e.id} links to missing exercises: ${broken.join(', ')}`);
}

// Host and database name only. The full URI contains the password.
const target = new URL(config.MONGODB_URI.replace(/^mongodb(\+srv)?:/, 'http:').replace(/,[^/]*/, ''));
const database = target.pathname.slice(1);
if (!database) throw new Error('Add a database name to MONGODB_URI, for example ...mongodb.net/workout_app');
console.log(`${exercises.length} exercises are valid. Target: ${target.hostname} / ${database}`);

if (process.argv.includes('--dry-run')) {
  console.log('Dry run: nothing was written.');
} else {
  await connectDb();
  try {
    const result = await Exercise.bulkWrite(
      exercises.map(toExerciseDoc).map((doc) => ({
        replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true },
      })),
      // Without throwOnValidationError, Mongoose silently skips invalid rows.
      { ordered: false, throwOnValidationError: true },
    );
    const saved = await Exercise.countDocuments({ _id: mongoose.trusted({ $in: [...ids] }) });
    if (saved !== exercises.length) throw new Error(`Only ${saved} of ${exercises.length} exercises were saved.`);
    console.log(`Added ${result.upsertedCount}, updated ${result.modifiedCount}. All ${saved} are in the database.`);
  } finally {
    await disconnectDb();
  }
}
