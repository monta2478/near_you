import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let details = err.details;

  // Handle Postgres Unique Violation (code 23505)
  if (err.code === '23505') {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'A record with this identifier already exists';
    details = env.NODE_ENV === 'production' ? undefined : err.detail;
  }

  // Handle JSON body parse errors (e.g. malformed JSON)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'BAD_REQUEST';
    message = 'Malformed JSON payload';
  }

  // Handle payload too large
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request payload exceeds allowable limit (10kb)';
  }

  // If in production, never leak 500 error stack traces or raw details
  if (statusCode === 500 && env.NODE_ENV === 'production') {
    message = 'An unexpected internal server error occurred';
    details = undefined;
  }

  // Log error if internal server error (never log secrets/auth bodies)
  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      ...(env.NODE_ENV === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
    },
  });
};

export default errorHandler;
