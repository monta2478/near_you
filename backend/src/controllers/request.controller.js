import { asyncHandler } from '../utils/asyncHandler.js';
import requestService from '../services/request.service.js';

/**
 * POST /api/v1/requests
 */
export const createRequest = asyncHandler(async (req, res) => {
  const newRequest = await requestService.createServiceRequest(req.user.id, req.body);
  res.status(201).json({ data: newRequest });
});

/**
 * GET /api/v1/requests/active
 */
export const getActiveRequest = asyncHandler(async (req, res) => {
  const active = await requestService.getActiveCustomerRequest(req.user.id);
  res.status(200).json({ data: active });
});

/**
 * PATCH /api/v1/requests/:id/cancel
 */
export const cancelRequest = asyncHandler(async (req, res) => {
  const cancelled = await requestService.cancelCustomerRequest(
    req.user.id,
    req.params.id,
    req.body?.cancel_reason
  );
  res.status(200).json({ data: cancelled });
});

/**
 * GET /api/v1/requests/my
 */
export const getMyRequests = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const history = await requestService.getCustomerHistory(req.user.id, {
    page: page ? Number(page) : 1,
    limit: limit ? Number(limit) : 10,
  });
  res.status(200).json({ data: history });
});

export default {
  createRequest,
  getActiveRequest,
  cancelRequest,
  getMyRequests,
};
