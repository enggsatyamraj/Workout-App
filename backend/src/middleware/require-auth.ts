import type { RequestHandler } from 'express';
import { unauthorized } from '../lib/http-error.js';
import { verifyAccessToken, type AuthContext } from '../modules/auth/tokens.js';

declare global {
  namespace Express {
    interface Locals {
      auth: AuthContext;
    }
  }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized('Please sign in.');
  res.locals.auth = await verifyAccessToken(token);
  next();
};
