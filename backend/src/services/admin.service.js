import { fileTypeFromBuffer } from 'file-type';
import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import supabase from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { decryptAesGcm } from '../utils/crypto.js';

const parseVehicleTypes = (vt) => {
  if (Array.isArray(vt)) return vt;
  if (typeof vt === 'string') {
    return vt.replace(/^\{|\}$/g, '').split(',').filter(Boolean);
  }
  return [];
};

const safeDecryptNid = (encrypted) => {
  if (!encrypted) return null;
  try {
    return decryptAesGcm(encrypted, env.NID_ENCRYPTION_KEY);
  } catch {
    return '***DECRYPTION_ERROR***';
  }
};

/**
 * Gets paginated NID verification submissions (includes decrypted NID for admin queue)
 */
export const listNidVerifications = async ({ status, page = 1, limit = 20 }) => {
  const offset = (page - 1) * limit;
  const whereClauses = [];
  const params = [];

  if (status) {
    params.push(status);
    whereClauses.push(`nv.status = $${params.length}`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const countRes = await query(
    `SELECT COUNT(*) FROM nid_verifications nv ${whereSql}`,
    params
  );
  const total = parseInt(countRes.rows[0].count, 10);

  const listParams = [...params, limit, offset];
  const listSql = `
    SELECT 
      nv.id,
      nv.mechanic_id,
      u.full_name AS mechanic_name,
      u.phone AS mechanic_phone,
      mp.garage_name,
      mp.vehicle_types,
      mp.experience_years,
      nv.nid_number_encrypted,
      nv.nid_last4,
      nv.status,
      nv.reject_reason,
      nv.submitted_at,
      nv.reviewed_at,
      reviewer.full_name AS reviewer_name
    FROM nid_verifications nv
    JOIN users u ON u.id = nv.mechanic_id
    JOIN mechanic_profiles mp ON mp.user_id = nv.mechanic_id
    LEFT JOIN admins reviewer ON reviewer.id = nv.reviewed_by
    ${whereSql}
    ORDER BY nv.submitted_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const { rows } = await query(listSql, listParams);

  const submissions = rows.map((row) => {
    const nid_number = safeDecryptNid(row.nid_number_encrypted);
    const vehicle_types = parseVehicleTypes(row.vehicle_types);
    const { nid_number_encrypted, ...rest } = row;
    return {
      ...rest,
      vehicle_types,
      nid_number,
    };
  });

  return {
    submissions,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Gets detail of a single NID submission with decrypted NID number
 */
export const getNidDetail = async (id) => {
  const { rows } = await query(
    `SELECT 
      nv.id,
      nv.mechanic_id,
      u.full_name AS mechanic_name,
      u.phone AS mechanic_phone,
      mp.garage_name,
      mp.vehicle_types,
      mp.experience_years,
      nv.nid_number_encrypted,
      nv.nid_last4,
      nv.status,
      nv.reject_reason,
      nv.submitted_at,
      nv.reviewed_at,
      nv.reviewed_by,
      reviewer.full_name AS reviewer_name
    FROM nid_verifications nv
    JOIN users u ON u.id = nv.mechanic_id
    JOIN mechanic_profiles mp ON mp.user_id = nv.mechanic_id
    LEFT JOIN admins reviewer ON reviewer.id = nv.reviewed_by
    WHERE nv.id = $1`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'NID verification submission not found');
  }

  const submission = rows[0];
  const nidNumber = safeDecryptNid(submission.nid_number_encrypted);
  const vehicleTypes = parseVehicleTypes(submission.vehicle_types);

  delete submission.nid_number_encrypted;

  return {
    ...submission,
    vehicle_types: vehicleTypes,
    nid_number: nidNumber,
  };
};

/**
 * Downloads NID image (front or back) from private Supabase Storage bucket
 */
export const getNidImageFile = async (id, side) => {
  const column = side === 'front' ? 'front_image_path' : 'back_image_path';

  const { rows } = await query(
    `SELECT ${column} AS image_path FROM nid_verifications WHERE id = $1`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'NID verification submission not found');
  }

  const objectPath = rows[0].image_path;

  if (!objectPath || objectPath.includes('..') || objectPath.startsWith('/')) {
    throw new AppError(403, 'FORBIDDEN', 'Invalid storage object path');
  }

  const { data, error } = await supabase.storage
    .from(env.SUPABASE_NID_BUCKET)
    .download(objectPath);

  if (error || !data) {
    throw new AppError(
      404,
      'NOT_FOUND',
      'NID image file not found in Supabase storage'
    );
  }

  const buffer = Buffer.from(await data.arrayBuffer());
  const detected = await fileTypeFromBuffer(buffer).catch(() => null);
  const contentType = detected?.mime || data.type || 'image/jpeg';

  return { buffer, contentType };
};

/**
 * Reviews NID verification (approves or rejects)
 * Atomic update: WHERE id=$4 AND status='pending' RETURNING mechanic_id
 * 0 rows -> 409 conflict
 */
export const reviewNid = async (id, adminId, { decision, reject_reason }) => {
  return await withTransaction(async (client) => {
    const updateRes = await client.query(
      `UPDATE nid_verifications
       SET status = $1, reviewed_by = $2, reviewed_at = now(), reject_reason = $3
       WHERE id = $4 AND status = 'pending'
       RETURNING mechanic_id`,
      [decision, adminId, decision === 'rejected' ? reject_reason : null, id]
    );

    if (updateRes.rows.length === 0) {
      throw new AppError(
        409,
        'ALREADY_REVIEWED',
        'This submission has already been reviewed or does not exist'
      );
    }

    const { mechanic_id } = updateRes.rows[0];
    const isAvailableOnDecision = decision === 'approved';

    // Update mechanic profile status (set online automatically when approved, offline when rejected)
    await client.query(
      `UPDATE mechanic_profiles
       SET nid_status = $1, is_available = $2, updated_at = now()
       WHERE user_id = $3`,
      [decision, isAvailableOnDecision, mechanic_id]
    );

    return {
      id,
      mechanic_id,
      status: decision,
      reject_reason: decision === 'rejected' ? reject_reason : null,
    };
  });
};

export default {
  listNidVerifications,
  getNidDetail,
  getNidImageFile,
  reviewNid,
};
