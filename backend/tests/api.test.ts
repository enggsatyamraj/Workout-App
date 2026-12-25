import { randomUUID } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/lib/db.js';
import { Session } from '../src/modules/auth/auth.models.js';
import { Exercise, toExerciseDoc } from '../src/modules/exercises/exercise.model.js';
import { exerciseInput } from '../src/modules/exercises/exercise.schema.js';
import data from '../data/exercises.json' with { type: 'json' };

const app = createApp({ authAttemptLimit: 1000 });
const api = '/api/v1';
let mongo: MongoMemoryServer;

const password = 'correct horse battery';
async function register(name = 'Test') {
  const { body } = await request(app).post(`${api}/auth/register`).send({ name, email: `${randomUUID()}@example.com`, password }).expect(201);
  return body as { user: { id: string; email: string }; accessToken: string; refreshToken: string };
}
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

function workout(overrides = {}) {
  return {
    clientId: randomUUID(),
    name: 'Push day',
    startedAt: new Date(Date.now() - 3_600_000).toISOString(),
    finishedAt: new Date().toISOString(),
    exercises: [
      {
        exerciseId: 'barbell-bench-press',
        sets: [
          { weightKg: 60, reps: 8, seconds: null, distanceKm: null },
          { weightKg: 62.5, reps: 6, seconds: null, distanceKm: null },
        ],
      },
    ],
    ...overrides,
  };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri('test'));
  await Exercise.insertMany(data.map((entry) => toExerciseDoc(exerciseInput.parse(entry))));
});
afterAll(async () => {
  await disconnectDb();
  await mongo?.stop();
});

describe('auth', () => {
  it('registers, signs in and never returns the password hash', async () => {
    const { user, accessToken } = await register();
    const login = await request(app).post(`${api}/auth/login`).send({ email: user.email.toUpperCase(), password }).expect(200);
    expect(JSON.stringify(login.body)).not.toContain('argon2');
    await request(app).get(`${api}/auth/me`).set(bearer(accessToken)).expect(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { user } = await register();
    const wrong = await request(app).post(`${api}/auth/login`).send({ email: user.email, password: 'nope' }).expect(401);
    const unknown = await request(app).post(`${api}/auth/login`).send({ email: 'nobody@example.com', password: 'nope' }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('rejects duplicates, short passwords, extra fields and operator injection', async () => {
    const { user } = await register();
    await request(app).post(`${api}/auth/register`).send({ name: 'A', email: user.email, password }).expect(409);
    await request(app).post(`${api}/auth/register`).send({ name: 'A', email: 'a@example.com', password: 'short' }).expect(400);
    await request(app).post(`${api}/auth/register`).send({ name: 'A', email: 'a@example.com', password, role: 'admin' }).expect(400);
    await request(app).post(`${api}/auth/login`).send({ email: { $ne: null }, password: { $ne: null } }).expect(400);
  });

  it('rotates refresh tokens, tolerates a quick retry and ends the session on later reuse', async () => {
    const { refreshToken } = await register();
    const refresh = (token: string) => request(app).post(`${api}/auth/refresh`).send({ refreshToken: token });
    await refresh(refreshToken).expect(200);
    const retried = await refresh(refreshToken).expect(200);

    await Session.updateMany({}, { rotatedAt: new Date(Date.now() - 120_000) });
    await refresh(refreshToken).expect(401);
    await refresh(retried.body.refreshToken).expect(401);
  });

  it('ends the session on logout', async () => {
    const { accessToken, refreshToken } = await register();
    await request(app).post(`${api}/auth/logout`).set(bearer(accessToken)).expect(204);
    await request(app).post(`${api}/auth/refresh`).send({ refreshToken }).expect(401);
  });

  it('limits repeated attempts', async () => {
    const strict = createApp({ authAttemptLimit: 2 });
    const attempt = () => request(strict).post(`${api}/auth/login`).send({ email: 'x@example.com', password: 'x' });
    await attempt().expect(401);
    await attempt().expect(401);
    await attempt().expect(429);
  });
});

describe('exercises', () => {
  it('needs a token', () => request(app).get(`${api}/exercises`).expect(401));

  it('pages without repeats and searches names and aliases', async () => {
    const { accessToken } = await register();
    const list = async (query: object) => (await request(app).get(`${api}/exercises`).query(query).set(bearer(accessToken)).expect(200)).body;

    const first = await list({ bodyPart: 'chest', limit: 20 });
    const second = await list({ bodyPart: 'chest', limit: 20, offset: first.nextOffset });
    const ids = [...first.items, ...second.items].map((e: { id: string }) => e.id);
    expect(new Set(ids).size).toBe(40);

    expect((await list({ q: 'push up' })).items[0].id).toBe('push-up');
    expect((await list({ q: 'bench press' })).items[0].id).toBe('barbell-bench-press');
    await list({ q: '$name' }); // must not be read as a field path
    expect((await list({ q: '.*' })).items.length).toBe(0);
  });

  it('returns details with linked exercises, and 404 for unknown ids', async () => {
    const { accessToken } = await register();
    const { body } = await request(app).get(`${api}/exercises/1-5-rep-bench-press`).set(bearer(accessToken)).expect(200);
    expect(body.exercise.regressions[0].name).toBe('Barbell Bench Press');
    await request(app).get(`${api}/exercises/not-real`).set(bearer(accessToken)).expect(404);
  });
});

describe('workouts', () => {
  it('saves once when the same workout is sent twice, and totals it', async () => {
    const { accessToken } = await register();
    const body = workout();
    const send = () => request(app).post(`${api}/workouts`).set(bearer(accessToken)).send(body).expect(201);
    const [a, b] = [await send(), await send()];
    expect(a.body.id).toBe(b.body.id);

    const summary = await request(app).get(`${api}/workouts/summary`).query({ since: body.startedAt }).set(bearer(accessToken)).expect(200);
    expect(summary.body).toEqual({ workouts: 1, sets: 2, volumeKg: 855 });
    const last = await request(app).get(`${api}/workouts/last-sets/barbell-bench-press`).set(bearer(accessToken)).expect(200);
    expect(last.body.sets).toHaveLength(2);
  });

  it('rejects unknown exercises, missing numbers and impossible times', async () => {
    const { accessToken } = await register();
    const send = (body: object) => request(app).post(`${api}/workouts`).set(bearer(accessToken)).send(body).expect(400);
    const set = { weightKg: 60, reps: null, seconds: null, distanceKm: null };
    await send(workout({ exercises: [{ exerciseId: 'nope', sets: [{ ...set, reps: 5 }] }] }));
    await send(workout({ exercises: [{ exerciseId: 'barbell-bench-press', sets: [set] }] }));
    await send(workout({ finishedAt: new Date(Date.now() + 86_400_000).toISOString() }));
    await send(workout({ userId: 'someone-else' }));
  });

  it("hides and protects other people's workouts", async () => {
    const owner = await register();
    const stranger = await register();
    const { body } = await request(app).post(`${api}/workouts`).set(bearer(owner.accessToken)).send(workout()).expect(201);
    await request(app).get(`${api}/workouts/${body.id}`).set(bearer(stranger.accessToken)).expect(404);
    await request(app).delete(`${api}/workouts/${body.id}`).set(bearer(stranger.accessToken)).expect(404);
    await request(app).get(`${api}/workouts/${body.id}`).set(bearer(owner.accessToken)).expect(200);
  });

  it("lists one exercise's past sets, only for their owner", async () => {
    const owner = await register();
    const stranger = await register();
    await request(app).post(`${api}/workouts`).set(bearer(owner.accessToken)).send(workout()).expect(201);
    const history = async (token: string, id: string) =>
      (await request(app).get(`${api}/workouts/exercise-history/${id}`).set(bearer(token)).expect(200)).body.items;

    const [session] = await history(owner.accessToken, 'barbell-bench-press');
    expect(session.name).toBe('Push day');
    expect(session.sets.map((set: { weightKg: number }) => set.weightKg)).toEqual([60, 62.5]);
    expect(await history(owner.accessToken, 'plank')).toEqual([]);
    expect(await history(stranger.accessToken, 'barbell-bench-press')).toEqual([]);
    await request(app).get(`${api}/workouts/exercise-history/$ne`).set(bearer(owner.accessToken)).expect(400);
  });

  it('pages history newest first', async () => {
    const { accessToken } = await register();
    for (let i = 0; i < 5; i++) await request(app).post(`${api}/workouts`).set(bearer(accessToken)).send(workout({ name: `W${i}` })).expect(201);
    const names: string[] = [];
    let cursor: string | undefined;
    do {
      const { body } = await request(app).get(`${api}/workouts`).query({ limit: 2, cursor }).set(bearer(accessToken)).expect(200);
      names.push(...body.items.map((w: { name: string }) => w.name));
      cursor = body.nextCursor ?? undefined;
    } while (cursor);
    expect(names).toEqual(['W4', 'W3', 'W2', 'W1', 'W0']);
  });
});

describe('routines', () => {
  const routine = (overrides = {}) => ({
    clientId: randomUUID(),
    name: 'Chest + Triceps',
    exercises: [{ exerciseId: 'barbell-bench-press', setCount: 4 }],
    ...overrides,
  });

  it('needs a token', () => request(app).get(`${api}/routines`).expect(401));

  it('saves once when sent twice, then edits and deletes', async () => {
    const auth = bearer((await register()).accessToken);
    const body = routine();
    const first = await request(app).post(`${api}/routines`).set(auth).send(body).expect(201);
    const second = await request(app).post(`${api}/routines`).set(auth).send(body).expect(201);
    expect(second.body.id).toBe(first.body.id);

    const { clientId: _, ...edit } = routine({ name: 'Chest day', exercises: [{ exerciseId: 'barbell-bench-press', setCount: 2 }] });
    await request(app).put(`${api}/routines/${first.body.id}`).set(auth).send(edit).expect(200);
    const list = await request(app).get(`${api}/routines`).set(auth).expect(200);
    expect(list.body.items).toEqual([
      {
        id: first.body.id,
        name: 'Chest day',
        exercises: [{ exerciseId: 'barbell-bench-press', name: 'Barbell Bench Press', loggingType: 'reps_weight', setCount: 2 }],
      },
    ]);

    await request(app).delete(`${api}/routines/${first.body.id}`).set(auth).expect(204);
    await request(app).delete(`${api}/routines/${first.body.id}`).set(auth).expect(404);
  });

  it('rejects bad input', async () => {
    const auth = bearer((await register()).accessToken);
    const bad = [
      { name: '  ' },
      { exercises: [] },
      { exercises: [{ exerciseId: 'not-an-exercise', setCount: 3 }] },
      { exercises: [{ exerciseId: 'barbell-bench-press', setCount: 0 }] },
      { exercises: [{ exerciseId: { $ne: null }, setCount: 3 }] },
      { userId: 'someone-else' },
    ];
    for (const overrides of bad) await request(app).post(`${api}/routines`).set(auth).send(routine(overrides)).expect(400);
  });

  it("hides and protects other people's routines", async () => {
    const owner = bearer((await register()).accessToken);
    const other = bearer((await register()).accessToken);
    const { body } = await request(app).post(`${api}/routines`).set(owner).send(routine()).expect(201);
    const { clientId: _, ...edit } = routine({ name: 'Mine now' });
    await request(app).put(`${api}/routines/${body.id}`).set(other).send(edit).expect(404);
    await request(app).delete(`${api}/routines/${body.id}`).set(other).expect(404);
    expect((await request(app).get(`${api}/routines`).set(other)).body.items).toEqual([]);
    expect((await request(app).get(`${api}/routines`).set(owner)).body.items[0].name).toBe('Chest + Triceps');
  });

  it('stops at the limit, but still answers a resend', async () => {
    const auth = bearer((await register()).accessToken);
    const first = routine();
    await request(app).post(`${api}/routines`).set(auth).send(first).expect(201);
    for (let i = 1; i < 50; i += 1) await request(app).post(`${api}/routines`).set(auth).send(routine()).expect(201);
    await request(app).post(`${api}/routines`).set(auth).send(routine()).expect(409);
    await request(app).post(`${api}/routines`).set(auth).send(first).expect(201);
  });
});
