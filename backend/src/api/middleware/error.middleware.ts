import type { ErrorRequestHandler } from 'express';
import { AppError } from '../../utils/errors';
import { formatError } from '../../utils/response';

export const errorMiddleware: ErrorRequestHandler = (
  err: unknown,
  _req,
  res,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next,
): void => {
  if (err instanceof AppError) {
    console.error(`[AppError] ${err.code} (${err.statusCode}): ${err.message}`);
    res.status(err.statusCode).json(formatError(err.code, err.message));
    return;
  }
  console.error('[UnhandledError]', err);
  res.status(500).json(formatError('INTERNAL_ERROR', 'An internal server error occurred.'));
};
