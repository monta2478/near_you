import { query, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Create a review for a completed service request (Customer only, once per request)
 */
export const createReview = async (customerId, { request_id, rating, comment }) => {
  const cleanComment = typeof comment === 'string' && comment.trim() ? comment.trim() : null;

  try {
    return await withTransaction(async (client) => {
      const reqRes = await client.query(
        `SELECT id, customer_id, mechanic_id, status
         FROM service_requests
         WHERE id = $1
         FOR UPDATE`,
        [request_id]
      );

      if (reqRes.rows.length === 0) {
        throw new AppError(404, 'NOT_FOUND', 'Service request not found');
      }

      const serviceRequest = reqRes.rows[0];

      if (serviceRequest.customer_id !== customerId) {
        throw new AppError(
          403,
          'FORBIDDEN',
          'You can only review your own service requests'
        );
      }

      if (serviceRequest.status !== 'completed') {
        throw new AppError(
          400,
          'REQUEST_NOT_COMPLETED',
          'Only completed service requests can be reviewed'
        );
      }

      if (!serviceRequest.mechanic_id) {
        throw new AppError(
          400,
          'INVALID_REQUEST',
          'No mechanic was assigned to this service request'
        );
      }

      const existingRes = await client.query(
        'SELECT id FROM reviews WHERE request_id = $1',
        [request_id]
      );

      if (existingRes.rows.length > 0) {
        throw new AppError(
          409,
          'ALREADY_REVIEWED',
          'You have already reviewed this service request'
        );
      }

      const insertRes = await client.query(
        `INSERT INTO reviews (request_id, customer_id, mechanic_id, rating, comment)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, request_id, customer_id, mechanic_id, rating, comment, created_at`,
        [request_id, customerId, serviceRequest.mechanic_id, rating, cleanComment]
      );

      return insertRes.rows[0];
    });
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(
        409,
        'ALREADY_REVIEWED',
        'You have already reviewed this service request'
      );
    }
    throw err;
  }
};

/**
 * Search nearby approved & available mechanics within radius, including average_rating & total_reviews
 * Never returns mechanic phone numbers in search results.
 */
export const getNearbyMechanics = async ({
  latitude,
  longitude,
  vehicle_type = null,
  radius_km = env.SEARCH_RADIUS_KM || 5,
}) => {
  const { rows } = await query(
    `SELECT * FROM (
       SELECT
         u.id,
         u.full_name,
         mp.garage_name,
         mp.vehicle_types,
         mp.experience_years,
         mp.is_available,
         a.name AS area_name,
         t.name AS thana_name,
         6371 * acos(LEAST(1.0, GREATEST(-1.0,
           cos(radians($1::float8)) * cos(radians(u.latitude::float8)) * cos(radians(u.longitude::float8) - radians($2::float8))
           + sin(radians($1::float8)) * sin(radians(u.latitude::float8))
         ))) AS distance_km,
         COALESCE(mstats.average_rating, 0)::float8 AS average_rating,
         COALESCE(mstats.total_reviews, 0)::int AS total_reviews
       FROM users u
       JOIN mechanic_profiles mp ON mp.user_id = u.id
       LEFT JOIN areas a ON a.id = u.area_id
       LEFT JOIN thanas t ON t.id = a.thana_id
       LEFT JOIN LATERAL (
         SELECT
           COUNT(*)::int AS total_reviews,
           COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0)::float8 AS average_rating
         FROM reviews r
         WHERE r.mechanic_id = u.id
       ) mstats ON TRUE
       WHERE u.role = 'mechanic'
         AND u.is_active
         AND mp.nid_status = 'approved'
         AND mp.is_available
         AND ($3::vehicle_type IS NULL OR $3::vehicle_type = ANY (mp.vehicle_types))
         AND NOT EXISTS (
           SELECT 1 FROM service_requests sr
           WHERE sr.mechanic_id = u.id AND sr.status = 'accepted'
         )
         AND NOT EXISTS (
           SELECT 1 FROM request_dispatches d2
           WHERE d2.mechanic_id = u.id AND d2.status = 'sent' AND d2.expires_at > now()
         )
     ) sub
     WHERE distance_km <= $4::float8
     ORDER BY distance_km ASC, average_rating DESC
     LIMIT 20`,
    [latitude, longitude, vehicle_type || null, radius_km]
  );

  return rows.map((row) => {
    const rawTypes = row.vehicle_types;
    const vehicleTypes = Array.isArray(rawTypes)
      ? rawTypes
      : typeof rawTypes === 'string'
      ? rawTypes.replace(/^\{|\}$/g, '').split(',').filter(Boolean)
      : [];

    return {
      ...row,
      vehicle_types: vehicleTypes,
      distance_km: Number(Number(row.distance_km).toFixed(2)),
      average_rating: Number(row.average_rating || 0),
      total_reviews: Number(row.total_reviews || 0),
    };
  });
};

/**
 * Fetch a mechanic's reviews along with average_rating and total_reviews
 */
export const getMechanicReviews = async (mechanicId) => {
  const mechCheck = await query(
    `SELECT u.id, u.full_name AS mechanic_name, mp.garage_name
     FROM users u
     LEFT JOIN mechanic_profiles mp ON mp.user_id = u.id
     WHERE u.id = $1 AND u.role = 'mechanic'`,
    [mechanicId]
  );

  if (mechCheck.rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Mechanic not found');
  }

  const statsRes = await query(
    `SELECT
       COUNT(*)::int AS total_reviews,
       COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float8 AS average_rating
     FROM reviews
     WHERE mechanic_id = $1`,
    [mechanicId]
  );

  const reviewsRes = await query(
    `SELECT
       r.id,
       r.request_id,
       r.rating,
       r.comment,
       r.created_at,
       u.full_name AS customer_name,
       sr.vehicle_type,
       sr.problem_type
     FROM reviews r
     JOIN users u ON u.id = r.customer_id
     LEFT JOIN service_requests sr ON sr.id = r.request_id
     WHERE r.mechanic_id = $1
     ORDER BY r.created_at DESC
     LIMIT 50`,
    [mechanicId]
  );

  return {
    mechanic_id: mechanicId,
    mechanic_name: mechCheck.rows[0].mechanic_name,
    garage_name: mechCheck.rows[0].garage_name || null,
    average_rating: Number(statsRes.rows[0]?.average_rating || 0),
    total_reviews: Number(statsRes.rows[0]?.total_reviews || 0),
    reviews: reviewsRes.rows,
  };
};

export default {
  createReview,
  getNearbyMechanics,
  getMechanicReviews,
};
