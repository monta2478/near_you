import { AppError } from '../utils/AppError.js';

/**
 * Role-based authorization middleware
 * @param  {...string} allowedRoles - e.g. 'customer', 'mechanic', 'admin'
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action')
      );
    }
    next();
  };
};

export default authorize;
