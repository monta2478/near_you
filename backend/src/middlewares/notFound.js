import { AppError } from '../utils/AppError.js';

export const notFound = (req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', `Cannot ${req.method} ${req.originalUrl}`));
};

export default notFound;
