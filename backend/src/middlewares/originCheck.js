import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Rejects requests if Origin header is present and does not match CLIENT_ORIGIN
 * Used as defense-in-depth on cookie-based endpoints (e.g. /auth/refresh, /auth/logout)
 */
export const originCheck = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && origin !== env.CLIENT_ORIGIN) {
    return next(new AppError(403, 'FORBIDDEN_ORIGIN', 'Origin not allowed'));
  }
  next();
};

export default originCheck;
