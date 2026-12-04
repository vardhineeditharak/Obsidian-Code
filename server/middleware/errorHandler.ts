import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../utils/errors';

/**
 * Wraps an async Express route handler and forwards rejected promises to Express error middleware.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Centralized Express error-handling middleware that formats JSON parse, Zod, and HttpError responses safely.
 */
export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response {
  const errObj = err as { type?: string; status?: number; statusCode?: number; message?: string };

  if (errObj?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body' });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      message: err.issues[0]?.message || 'Invalid request payload',
      issues: err.issues,
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      message: err.message,
      ...(err.code ? { code: err.code } : {}),
    });
  }

  console.error('[Server Error]', err);
  const status = errObj?.status || errObj?.statusCode || 500;
  return res.status(status).json({
    message: status >= 500 ? 'Internal server error' : errObj?.message || 'An error occurred',
  });
}
