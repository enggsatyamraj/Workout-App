import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { pinoHttp } from 'pino-http';
import { config } from './config.js';
import { HttpError } from './lib/http-error.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { requireAuth } from './middleware/require-auth.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { exerciseRoutes } from './modules/exercises/exercise.routes.js';
import { routineRoutes } from './modules/routines/routine.routes.js';
import { workoutRoutes } from './modules/workouts/workout.routes.js';

export function createApp({ authAttemptLimit = 10 } = {}) {
  const app = express();
  app.set('trust proxy', config.TRUST_PROXY);

  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGINS }));
  app.use(
    pinoHttp({
      logger,
      // Method, path and status only: headers and bodies carry tokens and passwords.
      serializers: {
        req: (req) => ({ id: req.id, method: req.method, path: String(req.url).split('?')[0] }),
        res: (res) => ({ status: res.statusCode }),
      },
    }),
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/health', (_req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'database_unavailable' });
  });

  app.use(
    '/api/v1',
    rateLimit({
      windowMs: 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: () => {
        throw new HttpError(429, 'rate_limited', 'Too many requests. Slow down for a moment.');
      },
    }),
  );
  app.use('/api/v1/auth', authRoutes({ attemptLimit: authAttemptLimit }));
  app.use('/api/v1/exercises', requireAuth, exerciseRoutes);
  app.use('/api/v1/routines', requireAuth, routineRoutes);
  app.use('/api/v1/workouts', requireAuth, workoutRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
