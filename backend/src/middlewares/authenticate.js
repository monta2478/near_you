import { verifyAccessToken } from '../services/token.service.js';
import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

/**
 * Authenticates user via Bearer JWT access token
 * Verifies HS256 explicitly, loads user role and is_active from DB
 */
export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token required'));
  }

  const token = authHeader.split(' ')[1];

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError(401, 'TOKEN_EXPIRED', 'Access token has expired'));
    }
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid access token'));
  }

  // Load account from database to ensure fresh role and active state
  try {
    if (decoded.role === 'admin') {
      const { rows } = await query(
        'SELECT id, is_active FROM admins WHERE id = $1',
        [decoded.sub]
      );

      if (rows.length === 0 || !rows[0].is_active) {
        return next(new AppError(401, 'UNAUTHORIZED', 'Admin account not found or inactive'));
      }

      req.user = {
        id: rows[0].id,
        role: 'admin',
      };

      return next();
    }

    const { rows } = await query(
      'SELECT id, role, is_active FROM users WHERE id = $1',
      [decoded.sub]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return next(new AppError(401, 'UNAUTHORIZED', 'User account not found or inactive'));
    }

    // Attach fresh DB values
    req.user = {
      id: rows[0].id,
      role: rows[0].role,
    };

    next();
  } catch (dbErr) {
    next(dbErr);
  }
};

export default authenticate;
