import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { locationsLimiter } from '../middlewares/rateLimiters.js';
import { locationIdParamSchema } from '../validators/location.validator.js';
import * as locationController from '../controllers/location.controller.js';

export const locationsRouter = Router();

// Apply light rate limiter (60 req / min / IP) to all location routes
locationsRouter.use(locationsLimiter);

// GET /api/v1/locations/districts (ordered by name)
locationsRouter.get('/districts', locationController.getDistricts);

// GET /api/v1/locations/districts/:id/thanas (ordered by name)
locationsRouter.get(
  '/districts/:id/thanas',
  validate({ params: locationIdParamSchema }),
  locationController.getThanas
);

// GET /api/v1/locations/thanas/:id/areas (returns id, name, latitude, longitude, ordered by name)
locationsRouter.get(
  '/thanas/:id/areas',
  validate({ params: locationIdParamSchema }),
  locationController.getAreas
);

export default locationsRouter;
