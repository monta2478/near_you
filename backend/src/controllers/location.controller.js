import { asyncHandler } from '../utils/asyncHandler.js';
import * as locationService from '../services/location.service.js';

/**
 * GET /api/v1/locations/districts
 */
export const getDistricts = asyncHandler(async (req, res) => {
  const districts = await locationService.getDistricts();
  res.status(200).json({ data: districts });
});

/**
 * GET /api/v1/locations/districts/:id/thanas
 */
export const getThanas = asyncHandler(async (req, res) => {
  const thanas = await locationService.getThanasByDistrictId(req.params.id);
  res.status(200).json({ data: thanas });
});

/**
 * GET /api/v1/locations/thanas/:id/areas
 */
export const getAreas = asyncHandler(async (req, res) => {
  const areas = await locationService.getAreasByThanaId(req.params.id);
  res.status(200).json({ data: areas });
});

export default {
  getDistricts,
  getThanas,
  getAreas,
};
