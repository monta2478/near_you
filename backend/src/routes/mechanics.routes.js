import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { locationsLimiter } from '../middlewares/rateLimiters.js';
import {
  mechanicIdParamSchema,
  nearbyMechanicsQuerySchema,
} from '../validators/review.validator.js';
import reviewController from '../controllers/review.controller.js';

export const mechanicsRouter = Router();

// GET /api/v1/mechanics/nearby
mechanicsRouter.get(
  '/nearby',
  locationsLimiter,
  validate({ query: nearbyMechanicsQuerySchema }),
  reviewController.getNearbyMechanics
);

// GET /api/v1/mechanics/:mechanicId/reviews
mechanicsRouter.get(
  '/:mechanicId/reviews',
  locationsLimiter,
  validate({ params: mechanicIdParamSchema }),
  reviewController.getMechanicReviews
);

export default mechanicsRouter;
