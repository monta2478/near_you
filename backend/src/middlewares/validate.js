import { AppError } from '../utils/AppError.js';

/**
 * Zod validation middleware for body, params, and query
 * @param {{ body?: import('zod').ZodSchema, params?: import('zod').ZodSchema, query?: import('zod').ZodSchema }} schemas
 */
export const validate = (schemas) => (req, res, next) => {
  const targets = ['body', 'params', 'query'];

  for (const target of targets) {
    const schema = schemas[target];
    if (schema) {
      const result = schema.safeParse(req[target]);
      if (!result.success) {
        const details = result.error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        return next(new AppError(400, 'VALIDATION_ERROR', 'Validation failed', details));
      }
      // Replace with validated and stripped data
      req[target] = result.data;
    }
  }

  next();
};

export default validate;
