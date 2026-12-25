import argon2 from 'argon2';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { HttpError, unauthorized } from '../../lib/http-error.js';
import { validate } from '../../lib/validate.js';
import { requireAuth } from '../../middleware/require-auth.js';
import { Session, User, type UserDoc } from './auth.models.js';
import { createSession, rotateSession } from './tokens.js';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address.'));

const registerBody = z.strictObject({
  name: z.string().trim().min(1, 'Enter your name.').max(60),
  email,
  password: z.string().min(10, 'Use at least 10 characters.').max(128),
});
const loginBody = z.strictObject({ email, password: z.string().min(1, 'Enter your password.').max(128) });
const refreshBody = z.strictObject({ refreshToken: z.string().min(20).max(100) });

const publicUser = (user: UserDoc) => ({ id: String(user._id), name: user.name, email: user.email });

// Verified when the email is unknown, so response time does not reveal which emails exist.
const decoyHash = argon2.hash('no-such-user');

export function authRoutes({ attemptLimit }: { attemptLimit: number }) {
  const router = Router();
  const limiter = (limit: number) =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: () => {
        throw new HttpError(429, 'rate_limited', 'Too many attempts. Try again in a few minutes.');
      },
    });
  const attempts = limiter(attemptLimit);

  router.post('/register', attempts, async (req, res) => {
    const body = validate(registerBody, req.body);
    const passwordHash = await argon2.hash(body.password);
    let user: UserDoc;
    try {
      user = await User.create({ name: body.name, email: body.email, passwordHash });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const message = 'An account with this email already exists.';
      throw new HttpError(409, 'email_taken', message, { email: message });
    }
    res.status(201).json({ user: publicUser(user), ...(await createSession(user._id)) });
  });

  router.post('/login', attempts, async (req, res) => {
    const body = validate(loginBody, req.body);
    const user = await User.findOne({ email: body.email }).select('+passwordHash');
    const matches = await argon2.verify(user?.passwordHash ?? (await decoyHash), body.password);
    if (!user || !matches) throw unauthorized('Email or password is incorrect.', 'invalid_credentials');
    res.json({ user: publicUser(user), ...(await createSession(user._id)) });
  });

  router.post('/refresh', limiter(120), async (req, res) => {
    const { refreshToken } = validate(refreshBody, req.body);
    res.json(await rotateSession(refreshToken));
  });

  router.post('/logout', requireAuth, async (_req, res) => {
    const { sessionId, userId } = res.locals.auth;
    await Session.deleteOne({ _id: sessionId, userId });
    res.status(204).end();
  });

  router.get('/me', requireAuth, async (_req, res) => {
    const user = await User.findById(res.locals.auth.userId);
    if (!user) throw unauthorized();
    res.json({ user: publicUser(user) });
  });

  return router;
}
