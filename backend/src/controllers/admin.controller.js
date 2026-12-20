import { asyncHandler } from '../utils/asyncHandler.js';
import adminService from '../services/admin.service.js';

/**
 * GET /api/v1/admin/nid
 */
export const listNids = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const result = await adminService.listNidVerifications({ status, page, limit });
  res.status(200).json({ data: result });
});

/**
 * GET /api/v1/admin/nid/:id
 */
export const getNidDetail = asyncHandler(async (req, res) => {
  const result = await adminService.getNidDetail(req.params.id);
  res.status(200).json({ data: result });
});

/**
 * GET /api/v1/admin/nid/:id/image/:side
 */
export const getNidImage = asyncHandler(async (req, res) => {
  const { id, side } = req.params;
  const { buffer, contentType } = await adminService.getNidImageFile(id, side);

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Content-Type', contentType);
  res.status(200).send(buffer);
});

/**
 * PATCH /api/v1/admin/nid/:id
 */
export const reviewNid = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { decision, reject_reason } = req.body;

  const result = await adminService.reviewNid(id, req.user.id, {
    decision,
    reject_reason,
  });

  res.status(200).json({
    data: {
      message: `NID verification successfully ${decision}`,
      result,
    },
  });
});

export default {
  listNids,
  getNidDetail,
  getNidImage,
  reviewNid,
};
