import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { dispatchNext } from './dispatch.service.js';

/**
 * Creates a new service request (customer only)
 */
export const createServiceRequest = async (customerId, data) => {
  const {
    vehicle_type,
    problem_type,
    description,
    offered_charge,
    latitude,
    longitude,
    area_id,
    preferred_mechanic_id,
  } = data;

  // If coordinates not supplied, copy from customer's profile
  let reqLat = latitude;
  let reqLng = longitude;
  let reqAreaId = area_id;

  if (reqLat === undefined || reqLng === undefined) {
    const userRes = await query(
      `SELECT latitude, longitude, area_id FROM users WHERE id = $1`,
      [customerId]
    );

    if (userRes.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'User not found');
    }

    reqLat = reqLat ?? userRes.rows[0].latitude;
    reqLng = reqLng ?? userRes.rows[0].longitude;
    reqAreaId = reqAreaId ?? userRes.rows[0].area_id;
  }

  if (reqLat === null || reqLng === null || reqLat === undefined || reqLng === undefined) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Location coordinates (latitude and longitude) are required'
    );
  }

  const maxLifetimeMinutes = env.REQUEST_MAX_LIFETIME_MINUTES || 10;

  try {
    const insertRes = await query(
      `INSERT INTO service_requests (
         customer_id, area_id, latitude, longitude, vehicle_type, problem_type,
         description, offered_charge, status, expires_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, 'searching', now() + ($9 || ' minutes')::interval
       )
       RETURNING *`,
      [
        customerId,
        reqAreaId || null,
        reqLat,
        reqLng,
        vehicle_type,
        problem_type,
        description || null,
        offered_charge,
        maxLifetimeMinutes,
      ]
    );

    const newRequest = insertRes.rows[0];

    // Trigger sequential dispatch immediately (prioritizing preferred mechanic if chosen)
    await dispatchNext(newRequest.id, preferred_mechanic_id || null);

    const refreshedRes = await query(
      `SELECT * FROM service_requests WHERE id = $1`,
      [newRequest.id]
    );

    return refreshedRes.rows[0] || newRequest;
  } catch (err) {
    if (err.code === '23505' && err.constraint === 'uq_one_open_request_per_customer') {
      throw new AppError(
        409,
        'ACTIVE_REQUEST_EXISTS',
        'You already have an active request in progress'
      );
    }
    throw err;
  }
};

const formatReviewFields = (row) => {
  const review = row.review_id
    ? {
        id: row.review_id,
        request_id: row.id,
        rating: Number(row.review_rating),
        comment: row.review_comment || null,
        created_at: row.review_created_at,
      }
    : null;

  const formatted = {
    ...row,
    mechanic_average_rating:
      row.mechanic_average_rating !== undefined && row.mechanic_average_rating !== null
        ? Number(row.mechanic_average_rating)
        : 0,
    mechanic_total_reviews:
      row.mechanic_total_reviews !== undefined && row.mechanic_total_reviews !== null
        ? Number(row.mechanic_total_reviews)
        : 0,
    review,
  };

  delete formatted.review_id;
  delete formatted.review_rating;
  delete formatted.review_comment;
  delete formatted.review_created_at;

  return formatted;
};

/**
 * Returns customer's active request (searching or accepted) or most recent final status
 * Includes mechanic name/phone/garage ONLY when status === 'accepted' (phone never exposed after/before)
 */
export const getActiveCustomerRequest = async (customerId) => {
  const selectSql = `
    SELECT 
       sr.id, sr.customer_id, sr.mechanic_id, sr.area_id, sr.latitude, sr.longitude,
       sr.vehicle_type, sr.problem_type, sr.description, sr.offered_charge, sr.agreed_charge,
       sr.status, sr.expires_at, sr.created_at, sr.accepted_at, sr.completed_at, sr.cancelled_at,
       sr.cancel_reason,
       u.full_name AS mechanic_name,
       u.phone AS mechanic_phone,
       mp.garage_name,
       mstats.average_rating AS mechanic_average_rating,
       mstats.total_reviews AS mechanic_total_reviews,
       rev.id AS review_id,
       rev.rating AS review_rating,
       rev.comment AS review_comment,
       rev.created_at AS review_created_at
     FROM service_requests sr
     LEFT JOIN users u ON u.id = sr.mechanic_id
     LEFT JOIN mechanic_profiles mp ON mp.user_id = sr.mechanic_id
     LEFT JOIN LATERAL (
       SELECT
         COUNT(*)::int AS total_reviews,
         COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0)::float8 AS average_rating
       FROM reviews r
       WHERE r.mechanic_id = sr.mechanic_id
     ) mstats ON sr.mechanic_id IS NOT NULL
     LEFT JOIN reviews rev ON rev.request_id = sr.id
  `;

  // First check if open request exists
  const openRes = await query(
    `${selectSql}
     WHERE sr.customer_id = $1 AND sr.status IN ('searching', 'accepted')
     ORDER BY sr.created_at DESC
     LIMIT 1`,
    [customerId]
  );

  let rawRequest = openRes.rows.length > 0 ? openRes.rows[0] : null;

  // If no open request, get most recent final status (completed, cancelled, expired)
  if (!rawRequest) {
    const recentRes = await query(
      `${selectSql}
       WHERE sr.customer_id = $1
       ORDER BY sr.created_at DESC
       LIMIT 1`,
      [customerId]
    );

    if (recentRes.rows.length > 0) {
      rawRequest = recentRes.rows[0];
    }
  }

  if (!rawRequest) {
    return null;
  }

  const request = formatReviewFields(rawRequest);

  // Privacy rule: Only show mechanic phone when status === 'accepted'; hide mechanic identity on searching/expired/cancelled
  if (request.status !== 'accepted') {
    delete request.mechanic_phone;
    if (request.status !== 'completed') {
      delete request.mechanic_name;
      delete request.garage_name;
      delete request.mechanic_average_rating;
      delete request.mechanic_total_reviews;
    }
  }

  return request;
};

/**
 * Customer cancels request (allowed in 'searching' or 'accepted')
 */
export const cancelCustomerRequest = async (customerId, requestId, cancelReason) => {
  return await withTransaction(async (client) => {
    const updateRes = await client.query(
      `UPDATE service_requests
       SET status = 'cancelled', cancelled_at = now(), cancelled_by = $1, cancel_reason = $2
       WHERE id = $3 AND customer_id = $1 AND status IN ('searching', 'accepted')
       RETURNING *`,
      [customerId, cancelReason || 'Cancelled by customer', requestId]
    );

    if (updateRes.rows.length === 0) {
      throw new AppError(
        400,
        'CANNOT_CANCEL',
        'Request cannot be cancelled or was not found in an active state'
      );
    }

    // Cancel any live sent dispatches
    await client.query(
      `UPDATE request_dispatches
       SET status = 'cancelled', responded_at = now()
       WHERE request_id = $1 AND status = 'sent'`,
      [requestId]
    );

    return updateRes.rows[0];
  });
};

/**
 * Returns paginated customer request history
 */
export const getCustomerHistory = async (customerId, { page = 1, limit = 10 }) => {
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const offset = (page - 1) * safeLimit;

  const countRes = await query(
    `SELECT COUNT(*) FROM service_requests WHERE customer_id = $1`,
    [customerId]
  );
  const total = parseInt(countRes.rows[0].count, 10);

  const { rows } = await query(
    `SELECT 
       sr.id, sr.mechanic_id, sr.vehicle_type, sr.problem_type, sr.description, sr.offered_charge,
       sr.agreed_charge, sr.status, sr.created_at, sr.accepted_at, sr.completed_at,
       sr.cancelled_at, sr.cancel_reason,
       u.full_name AS mechanic_name,
       mp.garage_name,
       mstats.average_rating AS mechanic_average_rating,
       mstats.total_reviews AS mechanic_total_reviews,
       rev.id AS review_id,
       rev.rating AS review_rating,
       rev.comment AS review_comment,
       rev.created_at AS review_created_at
     FROM service_requests sr
     LEFT JOIN users u ON u.id = sr.mechanic_id
     LEFT JOIN mechanic_profiles mp ON mp.user_id = sr.mechanic_id
     LEFT JOIN LATERAL (
       SELECT
         COUNT(*)::int AS total_reviews,
         COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0)::float8 AS average_rating
       FROM reviews r
       WHERE r.mechanic_id = sr.mechanic_id
     ) mstats ON sr.mechanic_id IS NOT NULL
     LEFT JOIN reviews rev ON rev.request_id = sr.id
     WHERE sr.customer_id = $1
     ORDER BY sr.created_at DESC
     LIMIT $2 OFFSET $3`,
    [customerId, safeLimit, offset]
  );

  return {
    requests: rows.map(formatReviewFields),
    pagination: {
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

/**
 * Mechanic incoming dispatch:
 * Returns the mechanic's 'sent' dispatch where expires_at > now() and request status='searching'
 * Limits fields per privacy rule: customer's first name only, no phone number!
 */
export const getMechanicIncoming = async (mechanicId) => {
  const { rows } = await query(
    `SELECT 
       d.id AS dispatch_id,
       d.request_id,
       d.distance_km,
       d.sent_at,
       d.expires_at,
       EXTRACT(EPOCH FROM (d.expires_at - now()))::int AS seconds_left,
       sr.vehicle_type,
       sr.problem_type,
       sr.description,
       sr.offered_charge,
       a.name AS area_name,
       u.full_name AS customer_full_name
     FROM request_dispatches d
     JOIN service_requests sr ON sr.id = d.request_id
     JOIN users u ON u.id = sr.customer_id
     LEFT JOIN areas a ON a.id = sr.area_id
     WHERE d.mechanic_id = $1
       AND d.status = 'sent'
       AND d.expires_at > now()
       AND sr.status = 'searching'
     ORDER BY d.sent_at DESC
     LIMIT 1`,
    [mechanicId]
  );

  if (rows.length === 0) {
    return null;
  }

  const incoming = rows[0];

  // Privacy rule: first name only, never return customer phone before accept
  const firstName = incoming.customer_full_name
    ? incoming.customer_full_name.trim().split(' ')[0]
    : 'Customer';

  delete incoming.customer_full_name;

  return {
    ...incoming,
    customer_name: firstName,
    seconds_left: Math.max(0, incoming.seconds_left || 0),
  };
};

/**
 * Mechanic accepts dispatch:
 * Atomic transaction from Section 7.3
 */
export const acceptDispatch = async (mechanicId, dispatchId) => {
  try {
    return await withTransaction(async (client) => {
      // 1) Claim request atomically
      const updateReqRes = await client.query(
        `UPDATE service_requests sr
         SET status = 'accepted', mechanic_id = $1, agreed_charge = sr.offered_charge, accepted_at = now()
         WHERE sr.id = (SELECT request_id FROM request_dispatches WHERE id = $2 AND mechanic_id = $1)
           AND sr.status = 'searching'
           AND EXISTS (SELECT 1 FROM request_dispatches d
                       WHERE d.id = $2 AND d.mechanic_id = $1 AND d.status = 'sent' AND d.expires_at > now())
         RETURNING sr.*`,
        [mechanicId, dispatchId]
      );

      if (updateReqRes.rows.length === 0) {
        throw new AppError(409, 'REQUEST_UNAVAILABLE', 'Request is no longer available');
      }

      // 2) Update request_dispatches
      await client.query(
        `UPDATE request_dispatches
         SET status = 'accepted', responded_at = now()
         WHERE id = $1`,
        [dispatchId]
      );

      return updateReqRes.rows[0];
    });
  } catch (err) {
    if (err.code === '23505' && err.constraint === 'uq_one_active_job_per_mechanic') {
      throw new AppError(409, 'ACTIVE_JOB_EXISTS', 'Finish your current job first');
    }
    throw err;
  }
};

/**
 * Mechanic rejects dispatch:
 * Marks rejected, then immediately calls dispatchNext
 */
export const rejectDispatch = async (mechanicId, dispatchId) => {
  const { rows } = await query(
    `UPDATE request_dispatches
     SET status = 'rejected', responded_at = now()
     WHERE id = $1 AND mechanic_id = $2 AND status = 'sent'
     RETURNING request_id`,
    [dispatchId, mechanicId]
  );

  if (rows.length === 0) {
    throw new AppError(400, 'CANNOT_REJECT', 'Dispatch offer not found or expired');
  }

  const requestId = rows[0].request_id;
  await dispatchNext(requestId);

  return { success: true };
};

/**
 * Mechanic active job:
 * Current accepted job including customer name and phone
 */
export const getMechanicActiveJob = async (mechanicId) => {
  const { rows } = await query(
    `SELECT 
       sr.id, sr.customer_id, sr.latitude, sr.longitude, sr.vehicle_type, sr.problem_type,
       sr.description, sr.offered_charge, sr.agreed_charge, sr.status, sr.created_at,
       sr.accepted_at,
       a.name AS area_name,
       u.full_name AS customer_name,
       u.phone AS customer_phone
     FROM service_requests sr
     JOIN users u ON u.id = sr.customer_id
     LEFT JOIN areas a ON a.id = sr.area_id
     WHERE sr.mechanic_id = $1 AND sr.status = 'accepted'
     LIMIT 1`,
    [mechanicId]
  );

  return rows.length > 0 ? rows[0] : null;
};

/**
 * Mechanic completes request:
 * Atomic update to 'completed'
 */
export const completeMechanicRequest = async (mechanicId, requestId) => {
  const { rows } = await query(
    `UPDATE service_requests
     SET status = 'completed', completed_at = now()
     WHERE id = $1 AND mechanic_id = $2 AND status = 'accepted'
     RETURNING *`,
    [requestId, mechanicId]
  );

  if (rows.length === 0) {
    throw new AppError(
      409,
      'CANNOT_COMPLETE',
      'Request is not in accepted status or does not belong to you'
    );
  }

  return rows[0];
};

/**
 * Mechanic cancels request:
 * Requires reason; resets request back to searching, clears mechanic_id, agreed_charge, accepted_at;
 * marks that dispatch cancelled; then calls dispatchNext (after transaction commits).
 */
export const cancelMechanicRequest = async (mechanicId, requestId, reason) => {
  const updatedRequest = await withTransaction(async (client) => {
    const updateRes = await client.query(
      `UPDATE service_requests
       SET status = 'searching', mechanic_id = NULL, agreed_charge = NULL, accepted_at = NULL
       WHERE id = $1 AND mechanic_id = $2 AND status = 'accepted'
       RETURNING *`,
      [requestId, mechanicId]
    );

    if (updateRes.rows.length === 0) {
      throw new AppError(
        409,
        'CANNOT_CANCEL',
        'Request is not currently accepted by you'
      );
    }

    // Mark mechanic's dispatch as cancelled
    await client.query(
      `UPDATE request_dispatches
       SET status = 'cancelled', responded_at = now()
       WHERE request_id = $1 AND mechanic_id = $2 AND status = 'accepted'`,
      [requestId, mechanicId]
    );

    return updateRes.rows[0];
  });

  // Call dispatchNext after transaction has committed
  await dispatchNext(requestId);

  return updatedRequest;
};

/**
 * Returns paginated mechanic job history
 */
export const getMechanicHistory = async (mechanicId, { page = 1, limit = 10 }) => {
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const offset = (page - 1) * safeLimit;

  const countRes = await query(
    `SELECT COUNT(*) FROM service_requests WHERE mechanic_id = $1`,
    [mechanicId]
  );
  const total = parseInt(countRes.rows[0].count, 10);

  const { rows } = await query(
    `SELECT 
       sr.id, sr.vehicle_type, sr.problem_type, sr.description, sr.agreed_charge,
       sr.status, sr.created_at, sr.accepted_at, sr.completed_at, sr.cancelled_at,
       sr.cancel_reason,
       u.full_name AS customer_name
     FROM service_requests sr
     JOIN users u ON u.id = sr.customer_id
     WHERE sr.mechanic_id = $1
     ORDER BY sr.created_at DESC
     LIMIT $2 OFFSET $3`,
    [mechanicId, safeLimit, offset]
  );

  return {
    requests: rows,
    pagination: {
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

export default {
  createServiceRequest,
  getActiveCustomerRequest,
  cancelCustomerRequest,
  getCustomerHistory,
  getMechanicIncoming,
  acceptDispatch,
  rejectDispatch,
  getMechanicActiveJob,
  completeMechanicRequest,
  cancelMechanicRequest,
  getMechanicHistory,
};
