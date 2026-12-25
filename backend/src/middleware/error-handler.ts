import type { ErrorRequestHandler, RequestHandler } from 'express';
import { HttpError } from '../lib/http-error.js';
import { logger } from '../lib/logger.js';

export const notFoundHandler: RequestHandler = () => {
  throw new HttpError(404, 'not_found', 'Route not found.');
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  let known: HttpError;
  if (error instanceof HttpError) known = error;
  else if (error?.type === 'entity.parse.failed') known = new HttpError(400, 'invalid_json', 'Request body is not valid JSON.');
  else if (error?.type === 'entity.too.large') known = new HttpError(413, 'too_large', 'Request is too large.');
  else {
    (req.log ?? logger).error({ err: error }, 'Unhandled error');
    known = new HttpError(500, 'internal', 'Something went wrong. Please try again.');
  }

  res.status(known.status).json({ error: { code: known.code, message: known.message, fields: known.fields } });
};
