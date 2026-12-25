import { createHash, randomBytes } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import mongoose, { type Types } from 'mongoose';
import { config } from '../../config.js';
import { unauthorized } from '../../lib/http-error.js';
import { Session } from './auth.models.js';

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_MS = 60 * 24 * 60 * 60 * 1000;
/** A dropped response must not sign someone out, so the last token works briefly after rotation. */
const ROTATION_GRACE_MS = 60 * 1000;

const ISSUER = 'workout-api';
const AUDIENCE = 'workout-app';
const secret = new TextEncoder().encode(config.JWT_SECRET);

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

export interface AuthContext {
  userId: string;
  sessionId: string;
}

function signAccessToken({ userId, sessionId }: AuthContext) {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(secret);
}

export async function verifyAccessToken(token: string): Promise<AuthContext> {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'], issuer: ISSUER, audience: AUDIENCE });
    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') throw new Error('Missing claims');
    return { userId: payload.sub, sessionId: payload.sid };
  } catch {
    throw unauthorized('Your session has expired.', 'token_expired');
  }
}

export async function createSession(userId: Types.ObjectId) {
  const refreshToken = newToken();
  const session = await Session.create({
    userId,
    tokenHash: hash(refreshToken),
    rotatedAt: new Date(),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  return {
    accessToken: await signAccessToken({ userId: String(userId), sessionId: String(session._id) }),
    refreshToken,
  };
}

export async function rotateSession(refreshToken: string) {
  const presented = hash(refreshToken);
  const next = newToken();
  const now = Date.now();

  // One atomic update, so two parallel refreshes cannot both win with a stale read.
  const session = await Session.findOneAndUpdate(
    {
      expiresAt: mongoose.trusted({ $gt: new Date(now) }),
      $or: [
        { tokenHash: presented },
        { previousTokenHash: presented, rotatedAt: mongoose.trusted({ $gt: new Date(now - ROTATION_GRACE_MS) }) },
      ],
    },
    {
      tokenHash: hash(next),
      previousTokenHash: presented,
      rotatedAt: new Date(now),
      expiresAt: new Date(now + REFRESH_TTL_MS),
    },
    { returnDocument: 'after' },
  );

  if (!session) {
    // An already-used token means it was copied: end that session for everyone holding it.
    await Session.deleteOne({ previousTokenHash: presented });
    throw unauthorized();
  }

  return {
    accessToken: await signAccessToken({ userId: String(session.userId), sessionId: String(session._id) }),
    refreshToken: next,
  };
}
