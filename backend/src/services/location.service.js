import { query } from '../config/db.js';

/**
 * Get all districts ordered by name
 * @returns {Promise<Array<{ id: number, name: string }>>}
 */
export const getDistricts = async () => {
  const result = await query(
    'SELECT id, name FROM districts ORDER BY name ASC;'
  );
  return result.rows;
};

/**
 * Get all thanas for a specific district ordered by name (including primary area metadata)
 * @param {number} districtId
 * @returns {Promise<Array<{ id: number, district_id: number, name: string, area_id: number | null, latitude: string | null, longitude: string | null }>>}
 */
export const getThanasByDistrictId = async (districtId) => {
  const result = await query(
    `SELECT * FROM (
       SELECT DISTINCT ON (t.id)
         t.id, t.district_id, t.name,
         a.id AS area_id, a.latitude, a.longitude
       FROM thanas t
       LEFT JOIN areas a ON a.thana_id = t.id
       WHERE t.district_id = $1
       ORDER BY t.id, a.id ASC
     ) sub
     ORDER BY name ASC;`,
    [districtId]
  );
  return result.rows;
};

/**
 * Get all areas for a specific thana ordered by name
 * @param {number} thanaId
 * @returns {Promise<Array<{ id: number, thana_id: number, name: string, latitude: string, longitude: string }>>}
 */
export const getAreasByThanaId = async (thanaId) => {
  const result = await query(
    'SELECT id, thana_id, name, latitude, longitude FROM areas WHERE thana_id = $1 ORDER BY name ASC;',
    [thanaId]
  );
  return result.rows;
};

export default {
  getDistricts,
  getThanasByDistrictId,
  getAreasByThanaId,
};
