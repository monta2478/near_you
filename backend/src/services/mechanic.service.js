import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import supabase from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { encryptAesGcm } from '../utils/crypto.js';

/**
 * Updates mechanic profile details
 */
export const updateMechanicProfile = async (userId, { garage_name, vehicle_types, experience_years }) => {
  const { rows } = await query(
    `UPDATE mechanic_profiles
     SET garage_name = $1, vehicle_types = $2, experience_years = $3, updated_at = now()
     WHERE user_id = $4
     RETURNING garage_name, vehicle_types, experience_years, is_available, nid_status, updated_at`,
    [garage_name, vehicle_types, experience_years, userId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Mechanic profile not found');
  }

  return rows[0];
};

/**
 * Updates mechanic availability
 * Allowed to set true only if nid_status === 'approved'
 */
export const setMechanicAvailability = async (userId, isAvailable) => {
  const profileRes = await query(
    'SELECT nid_status FROM mechanic_profiles WHERE user_id = $1',
    [userId]
  );

  if (profileRes.rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Mechanic profile not found');
  }

  const { nid_status } = profileRes.rows[0];

  if (isAvailable && nid_status !== 'approved') {
    throw new AppError(
      403,
      'NID_NOT_APPROVED',
      'Cannot become available until NID verification is approved'
    );
  }

  const { rows } = await query(
    `UPDATE mechanic_profiles
     SET is_available = $1, updated_at = now()
     WHERE user_id = $2
     RETURNING is_available, nid_status`,
    [isAvailable, userId]
  );

  return rows[0];
};

/**
 * Uploads a single NID image buffer to private Supabase Storage bucket
 */
const uploadNidImageToSupabase = async (objectPath, buffer, contentType) => {
  const { error } = await supabase.storage
    .from(env.SUPABASE_NID_BUCKET)
    .upload(objectPath, buffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new AppError(
      502,
      'STORAGE_UPLOAD_FAILED',
      `Failed to upload NID image to storage: ${error.message}`
    );
  }
};

/**
 * Submits mechanic NID with front and back images
 * Uploads to private Supabase Storage bucket (never saved locally on disk).
 * Allowed only when nid_status is 'not_submitted' or 'rejected'.
 */
export const submitMechanicNid = async (userId, nidNumber, frontFile, backFile) => {
  const uploadedPaths = [];

  try {
    return await withTransaction(async (client) => {
      // 1. Check current mechanic profile nid_status
      const profileRes = await client.query(
        'SELECT nid_status FROM mechanic_profiles WHERE user_id = $1 FOR UPDATE',
        [userId]
      );

      if (profileRes.rows.length === 0) {
        throw new AppError(404, 'NOT_FOUND', 'Mechanic profile not found');
      }

      const { nid_status } = profileRes.rows[0];

      if (nid_status !== 'not_submitted' && nid_status !== 'rejected') {
        throw new AppError(
          400,
          'NID_ALREADY_SUBMITTED',
          `NID cannot be submitted when status is '${nid_status}'`
        );
      }

      // 2. Encrypt NID number and extract last 4 digits
      const nidEncrypted = encryptAesGcm(nidNumber, env.NID_ENCRYPTION_KEY);
      const nidLast4 = nidNumber.slice(-4);

      // 3. Upload front & back images with random UUID names to private Supabase Storage bucket
      const frontStoragePath = `${userId}/${uuidv4()}.${frontFile.detectedExt || 'jpg'}`;
      const backStoragePath = `${userId}/${uuidv4()}.${backFile.detectedExt || 'jpg'}`;

      await uploadNidImageToSupabase(
        frontStoragePath,
        frontFile.buffer,
        frontFile.detectedMime || 'image/jpeg'
      );
      uploadedPaths.push(frontStoragePath);

      await uploadNidImageToSupabase(
        backStoragePath,
        backFile.buffer,
        backFile.detectedMime || 'image/jpeg'
      );
      uploadedPaths.push(backStoragePath);

      // 4. Insert nid_verifications storing Supabase object paths
      const insertRes = await client.query(
        `INSERT INTO nid_verifications (
           mechanic_id, nid_number_encrypted, nid_last4, front_image_path, back_image_path, status
         ) VALUES ($1, $2, $3, $4, $5, 'pending')
         RETURNING id, nid_last4, status, submitted_at`,
        [userId, nidEncrypted, nidLast4, frontStoragePath, backStoragePath]
      );

      // 5. Update mechanic_profiles: nid_status='pending', is_available=false
      await client.query(
        `UPDATE mechanic_profiles
         SET nid_status = 'pending', is_available = FALSE, updated_at = now()
         WHERE user_id = $1`,
        [userId]
      );

      return insertRes.rows[0];
    });
  } catch (err) {
    // Clean up any uploaded files from Supabase if transaction failed
    if (uploadedPaths.length > 0) {
      await supabase.storage
        .from(env.SUPABASE_NID_BUCKET)
        .remove(uploadedPaths)
        .catch(() => {});
    }
    throw err;
  }
};

/**
 * Gets mechanic's own NID status & reject reason
 * Never returns images or decrypted NID number
 */
export const getMechanicNidStatus = async (userId) => {
  const profileRes = await query(
    'SELECT nid_status FROM mechanic_profiles WHERE user_id = $1',
    [userId]
  );

  if (profileRes.rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Mechanic profile not found');
  }

  const { rows } = await query(
    `SELECT id, nid_last4, status, reject_reason, submitted_at, reviewed_at
     FROM nid_verifications
     WHERE mechanic_id = $1
     ORDER BY submitted_at DESC
     LIMIT 1`,
    [userId]
  );

  return {
    nid_status: profileRes.rows[0].nid_status,
    verification: rows.length > 0 ? rows[0] : null,
  };
};

export default {
  updateMechanicProfile,
  setMechanicAvailability,
  submitMechanicNid,
  getMechanicNidStatus,
};
