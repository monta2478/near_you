import { asyncHandler } from '../utils/asyncHandler.js';
import reviewService from '../services/review.service.js';

/**
 * POST /api/v1/reviews
 */
export const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.user.id, req.body);
  res.status(201).json({ data: review });
});

/**
 * GET /api/v1/mechanics/nearby
 */
export const getNearbyMechanics = asyncHandler(async (req, res) => {
  const mechanics = await reviewService.getNearbyMechanics(req.query);
  res.status(200).json({ data: { mechanics } });
});

/**
 * GET /api/v1/mechanics/:mechanicId/reviews
 */
export const getMechanicReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.getMechanicReviews(req.params.mechanicId);
  res.status(200).json({ data: result });
});

export default {
  createReview,
  getNearbyMechanics,
  getMechanicReviews,
};
