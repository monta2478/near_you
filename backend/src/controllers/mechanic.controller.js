import { asyncHandler } from '../utils/asyncHandler.js';
import mechanicService from '../services/mechanic.service.js';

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

export default {
  updateProfile,
  updateAvailability,
  submitNid,
  getNidStatus,
};
