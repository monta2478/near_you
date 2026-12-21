import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { createReviewBodySchema } from '../validators/review.validator.js';
import reviewController from '../controllers/review.controller.js';

export const reviewsRouter = Router();

// POST /api/v1/reviews (Customer role only)
reviewsRouter.post(
  '/',
  authenticate,
  authorize('customer'),
  validate({ body: createReviewBodySchema }),
  reviewController.createReview
);

export default reviewsRouter;
