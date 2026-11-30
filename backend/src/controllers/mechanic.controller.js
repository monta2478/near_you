import { asyncHandler } from '../utils/asyncHandler.js';
import mechanicService from '../services/mechanic.service.js';
import requestService from '../services/request.service.js';

/**
 * PUT /api/v1/mechanic/profile
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const updated = await mechanicService.updateMechanicProfile(req.user.id, req.body);
  res.status(200).json({ data: updated });
});

/**
 * PATCH /api/v1/mechanic/availability
 */
export const updateAvailability = asyncHandler(async (req, res) => {
  const result = await mechanicService.setMechanicAvailability(req.user.id, req.body.is_available);
  res.status(200).json({ data: result });
});

/**
 * POST /api/v1/mechanic/nid
 */
export const submitNid = asyncHandler(async (req, res) => {
  const { nid_number } = req.body;
  const frontFile = req.files.front[0];
  const backFile = req.files.back[0];

  const result = await mechanicService.submitMechanicNid(
    req.user.id,
    nid_number,
    frontFile,
    backFile
  );

  res.status(201).json({
    data: {
      message: 'NID documents submitted successfully and are pending review',
      submission: result,
    },
  });
});

/**
 * GET /api/v1/mechanic/nid
 */
export const getNidStatus = asyncHandler(async (req, res) => {
  const status = await mechanicService.getMechanicNidStatus(req.user.id);
  res.status(200).json({ data: status });
});

/**
 * GET /api/v1/mechanic/incoming
 */
export const getIncoming = asyncHandler(async (req, res) => {
  const incoming = await requestService.getMechanicIncoming(req.user.id);
  res.status(200).json({ data: incoming });
});

/**
 * POST /api/v1/mechanic/dispatches/:id/accept
 */
export const acceptDispatch = asyncHandler(async (req, res) => {
  const accepted = await requestService.acceptDispatch(req.user.id, req.params.id);
  res.status(200).json({ data: accepted });
});

/**
 * POST /api/v1/mechanic/dispatches/:id/reject
 */
export const rejectDispatch = asyncHandler(async (req, res) => {
  const result = await requestService.rejectDispatch(req.user.id, req.params.id);
  res.status(200).json({ data: result });
});

/**
 * GET /api/v1/mechanic/active
 */
export const getActiveJob = asyncHandler(async (req, res) => {
  const activeJob = await requestService.getMechanicActiveJob(req.user.id);
  res.status(200).json({ data: activeJob });
});

/**
 * POST /api/v1/mechanic/requests/:id/complete
 */
export const completeRequest = asyncHandler(async (req, res) => {
  const completed = await requestService.completeMechanicRequest(req.user.id, req.params.id);
  res.status(200).json({ data: completed });
});

/**
 * POST /api/v1/mechanic/requests/:id/cancel
 */
export const cancelRequest = asyncHandler(async (req, res) => {
  const cancelled = await requestService.cancelMechanicRequest(
    req.user.id,
    req.params.id,
    req.body.reason
  );
  res.status(200).json({ data: cancelled });
});

/**
 * GET /api/v1/mechanic/history
 */
export const getHistory = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const history = await requestService.getMechanicHistory(req.user.id, {
    page: page ? Number(page) : 1,
    limit: limit ? Number(limit) : 10,
  });
  res.status(200).json({ data: history });
});

export default {
  updateProfile,
  updateAvailability,
  submitNid,
  getNidStatus,
  getIncoming,
  acceptDispatch,
  rejectDispatch,
  getActiveJob,
  completeRequest,
  cancelRequest,
  getHistory,
};
