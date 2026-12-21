import { env } from '../config/env.js';
import { withTransaction, query } from '../config/db.js';

/**
 * Dispatches a service request to the nearest eligible mechanic.
 * Runs in a single DB transaction with SELECT ... FOR UPDATE.
 * Catches race unique violations and retries once.
 * Marks the request 'expired' if no eligible mechanic is found.
 *
 * @param {string} requestId
 * @param {string|null} preferredMechanicId
 * @returns {Promise<any>}
 */
export const dispatchNext = async (requestId, preferredMechanicId = null) => {
  const attemptDispatch = async () => {
    return await withTransaction(async (client) => {
      // 1. Lock the service request
      const reqRes = await client.query(
        `SELECT id, status, customer_id, latitude, longitude, vehicle_type, expires_at
         FROM service_requests
         WHERE id = $1
         FOR UPDATE`,
        [requestId]
      );

      if (reqRes.rows.length === 0) {
        return null;
      }

      const request = reqRes.rows[0];

      // If not searching, do nothing
      if (request.status !== 'searching') {
        return null;
      }

      // Check if request max lifetime expired
      const now = new Date();
      if (new Date(request.expires_at) <= now) {
        await client.query(
          `UPDATE service_requests
           SET status = 'expired'
           WHERE id = $1`,
          [requestId]
        );
        return null;
      }

      // 2. Check if the request currently has an active 'sent' dispatch (not expired)
      const activeDispatchRes = await client.query(
        `SELECT id, expires_at
         FROM request_dispatches
         WHERE request_id = $1 AND status = 'sent' AND expires_at > now()
         LIMIT 1`,
        [requestId]
      );

      if (activeDispatchRes.rows.length > 0) {
        return activeDispatchRes.rows[0];
      }

      // 3. Find the nearest eligible mechanic using the exact Haversine query from Section 7.2
      const candidateRes = await client.query(
        `SELECT * FROM (
          SELECT u.id AS mechanic_id,
            6371 * acos(LEAST(1.0, GREATEST(-1.0,
              cos(radians($1::float8)) * cos(radians(u.latitude::float8)) * cos(radians(u.longitude::float8) - radians($2::float8))
              + sin(radians($1::float8)) * sin(radians(u.latitude::float8))
            ))) AS distance_km
          FROM users u
          JOIN mechanic_profiles mp ON mp.user_id = u.id
          WHERE u.role = 'mechanic' AND u.is_active
            AND mp.nid_status = 'approved' AND mp.is_available
            AND $3::vehicle_type = ANY (mp.vehicle_types)
            -- not already offered this request
            AND NOT EXISTS (SELECT 1 FROM request_dispatches d WHERE d.request_id = $4 AND d.mechanic_id = u.id)
            -- not busy with an accepted job
            AND NOT EXISTS (SELECT 1 FROM service_requests sr WHERE sr.mechanic_id = u.id AND sr.status = 'accepted')
            -- not currently holding another live offer
            AND NOT EXISTS (SELECT 1 FROM request_dispatches d2 WHERE d2.mechanic_id = u.id AND d2.status = 'sent' AND d2.expires_at > now())
        ) t
        WHERE distance_km <= $5::float8
        ORDER BY (CASE WHEN $6::uuid IS NOT NULL AND mechanic_id = $6::uuid THEN 0 ELSE 1 END) ASC, distance_km ASC
        LIMIT 1`,
        [
          request.latitude,
          request.longitude,
          request.vehicle_type,
          requestId,
          env.SEARCH_RADIUS_KM,
          preferredMechanicId || null,
        ]
      );

      // If no eligible mechanic found, expire the request
      if (candidateRes.rows.length === 0) {
        await client.query(
          `UPDATE service_requests
           SET status = 'expired'
           WHERE id = $1`,
          [requestId]
        );
        return null;
      }

      const candidate = candidateRes.rows[0];

      // 4. Insert new dispatch
      const dispatchTimeoutSeconds = env.DISPATCH_TIMEOUT_SECONDS || 90;
      const insertRes = await client.query(
        `INSERT INTO request_dispatches (
           request_id, mechanic_id, status, distance_km, sent_at, expires_at
         ) VALUES (
           $1, $2, 'sent', $3, now(), now() + ($4 || ' seconds')::interval
         )
         RETURNING id, request_id, mechanic_id, status, distance_km, sent_at, expires_at`,
        [requestId, candidate.mechanic_id, candidate.distance_km, dispatchTimeoutSeconds]
      );

      return insertRes.rows[0];
    });
  };

  try {
    return await attemptDispatch();
  } catch (err) {
    // Unique violation on (request_id, mechanic_id) can happen in race condition
    if (err.code === '23505') {
      // Retry once
      return await attemptDispatch();
    }
    throw err;
  }
};

export default {
  dispatchNext,
};
