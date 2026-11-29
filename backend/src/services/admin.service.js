import path from 'path';
import fs from 'fs';
import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { decryptAesGcm } from '../utils/crypto.js';

const resolvedStorageDir = path.resolve(env.NID_STORAGE_DIR);

/**
 * Gets paginated NID verification submissions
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

  // Get total count
  const countRes = await query(
    `SELECT COUNT(*) FROM nid_verifications nv ${whereSql}`,
    params
  );
  const total = parseInt(countRes.rows[0].count, 10);

  // Get records with user info
  const listParams = [...params, limit, offset];
  const listSql = `
    SELECT 
      nv.id,
      nv.mechanic_id,
      u.full_name AS mechanic_name,
      u.phone AS mechanic_phone,
      mp.garage_name,
      nv.nid_last4,
      nv.status,
      nv.reject_reason,
      nv.submitted_at,
      nv.reviewed_at
    FROM nid_verifications nv
    JOIN users u ON u.id = nv.mechanic_id
    JOIN mechanic_profiles mp ON mp.user_id = nv.mechanic_id
    ${whereSql}
    ORDER BY nv.submitted_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const { rows } = await query(listSql, listParams);

  return {
    submissions: rows,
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
    LEFT JOIN users reviewer ON reviewer.id = nv.reviewed_by
    WHERE nv.id = $1`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'NID verification submission not found');
  }

  const submission = rows[0];

  // Decrypt NID number for admin
  let nidNumber = null;
  try {
    nidNumber = decryptAesGcm(submission.nid_number_encrypted, env.NID_ENCRYPTION_KEY);
  } catch (err) {
    nidNumber = '***DECRYPTION_ERROR***';
  }

  delete submission.nid_number_encrypted;

  return {
    ...submission,
    nid_number: nidNumber,
  };
};

/**
 * Resolves and verifies safe file path for NID image (front or back)
 * Prevents path traversal
 */
export const getNidImagePath = async (id, side) => {
  const column = side === 'front' ? 'front_image_path' : 'back_image_path';

  const { rows } = await query(
    `SELECT ${column} AS image_path FROM nid_verifications WHERE id = $1`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'NID verification submission not found');
  }

  const relativePath = rows[0].image_path;
  const fullPath = path.resolve(resolvedStorageDir, relativePath);

  // Path traversal check: must start strictly with resolvedStorageDir
  const relativeToStorage = path.relative(resolvedStorageDir, fullPath);
  if (relativeToStorage.startsWith('..') || path.isAbsolute(relativeToStorage)) {
    throw new AppError(403, 'FORBIDDEN', 'Access denied to file path');
  }

  if (!fs.existsSync(fullPath)) {
    throw new AppError(404, 'NOT_FOUND', 'NID image file not found on disk');
  }

  return fullPath;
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

    // Update mechanic profile status
    await client.query(
      `UPDATE mechanic_profiles
       SET nid_status = $1, is_available = FALSE, updated_at = now()
       WHERE user_id = $2`,
      [decision, mechanic_id]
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
  getNidImagePath,
  reviewNid,
};
