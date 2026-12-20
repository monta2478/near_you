import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { query, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { normalizePhone } from '../utils/phone.js';
import {
  sha256Hex,
  hmacSha256Hex,
  randomToken,
  timingSafeEqualHex,
  calculateDistanceKm,
} from '../utils/crypto.js';
import {
  signAccessToken,
  createRefreshToken,
  createAdminRefreshToken,
} from './token.service.js';
import { sendSms } from './sms.service.js';

const DUMMY_HASH = '$2b$12$e80yqX3gZg5n5aW1H.WvEuWk4Z6c0oG2gX/2nZ2R3Xv1bVq0C3Mxe';

const parseVehicleTypes = (vt) => {
  if (Array.isArray(vt)) return vt;
  if (typeof vt === 'string') {
    return vt.replace(/^\{|\}$/g, '').split(',').filter(Boolean);
  }
  return [];
};

const sanitizeUser = (user, mechanicProfile = null) => {
  const sanitized = {
    id: user.id,
    role: user.role,
    full_name: user.full_name,
    phone: user.phone,
    area_id: user.area_id,
    area_name: user.area_name || null,
    thana_id: user.thana_id || null,
    thana_name: user.thana_name || null,
    district_id: user.district_id || null,
    district_name: user.district_name || null,
    address_line: user.address_line,
    latitude: user.latitude ? Number(user.latitude) : null,
    longitude: user.longitude ? Number(user.longitude) : null,
    created_at: user.created_at,
  };

  if (mechanicProfile || user.garage_name) {
    const rawTypes = mechanicProfile ? mechanicProfile.vehicle_types : user.vehicle_types;
    sanitized.mechanic_profile = {
      garage_name: mechanicProfile ? mechanicProfile.garage_name : user.garage_name,
      vehicle_types: parseVehicleTypes(rawTypes),
      experience_years: mechanicProfile ? mechanicProfile.experience_years : user.experience_years,
      is_available: mechanicProfile ? mechanicProfile.is_available : user.is_available,
      nid_status: mechanicProfile ? mechanicProfile.nid_status : user.nid_status,
    };
  }

  return sanitized;
};

const sanitizeAdmin = (admin) => ({
  id: admin.id,
  role: 'admin',
  full_name: admin.full_name,
  email: admin.email,
  created_at: admin.created_at,
});

/**
 * Register a customer or mechanic
 */
export const register = async (data) => {
  const normalizedPhone = normalizePhone(data.phone);

  // Check if phone is already registered
  const { rows: existingUser } = await query(
    'SELECT id FROM users WHERE phone = $1',
    [normalizedPhone]
  );
  if (existingUser.length > 0) {
    throw new AppError(409, 'CONFLICT', 'Phone number already registered');
  }

  // Verify area exists
  const { rows: areaRows } = await query(
    'SELECT id, name, latitude, longitude FROM areas WHERE id = $1',
    [data.area_id]
  );
  if (areaRows.length === 0) {
    throw new AppError(400, 'INVALID_AREA', 'Selected area does not exist');
  }

  const area = areaRows[0];
  let finalLat = Number(area.latitude);
  let finalLng = Number(area.longitude);

  if (data.latitude !== undefined && data.longitude !== undefined) {
    const dist = calculateDistanceKm(
      data.latitude,
      data.longitude,
      Number(area.latitude),
      Number(area.longitude)
    );
    if (dist > 15) {
      throw new AppError(
        400,
        'INVALID_COORDINATES',
        'Custom coordinates must be within 15 km of the selected area'
      );
    }
    finalLat = data.latitude;
    finalLng = data.longitude;
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const newUser = await withTransaction(async (client) => {
    const { rows: userRows } = await client.query(
      `INSERT INTO users (role, full_name, phone, password_hash, area_id, address_line, latitude, longitude, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
       RETURNING id, role, full_name, phone, area_id, address_line, latitude, longitude, created_at`,
      [
        data.role,
        data.full_name,
        normalizedPhone,
        passwordHash,
        data.area_id,
        data.address_line || null,
        finalLat,
        finalLng,
      ]
    );

    const createdUser = userRows[0];

    let createdProfile = null;
    if (data.role === 'mechanic') {
      const { rows: profileRows } = await client.query(
        `INSERT INTO mechanic_profiles (user_id, garage_name, vehicle_types, experience_years, is_available, nid_status)
         VALUES ($1, $2, $3, $4, FALSE, 'not_submitted')
         RETURNING garage_name, vehicle_types, experience_years, is_available, nid_status`,
        [
          createdUser.id,
          data.garage_name,
          data.vehicle_types,
          data.experience_years || 0,
        ]
      );
      createdProfile = profileRows[0];
    }

    return sanitizeUser(createdUser, createdProfile);
  });

  return newUser;
};

/**
 * Log in a user
 */
export const login = async ({ phone, password, role, userAgent, ip }) => {
  const normalizedPhone = normalizePhone(phone);

  const { rows: users } = await query(
    `SELECT u.*, mp.garage_name, mp.vehicle_types, mp.experience_years, mp.is_available, mp.nid_status,
            a.name AS area_name, t.id AS thana_id, t.name AS thana_name, d.id AS district_id, d.name AS district_name
     FROM users u
     LEFT JOIN mechanic_profiles mp ON mp.user_id = u.id
     LEFT JOIN areas a ON a.id = u.area_id
     LEFT JOIN thanas t ON t.id = a.thana_id
     LEFT JOIN districts d ON d.id = t.district_id
     WHERE u.phone = $1`,
    [normalizedPhone]
  );

  if (users.length === 0) {
    // Constant-time execution defense against user enumeration
    await bcrypt.compare(password, DUMMY_HASH);
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid phone or password');
  }

  const user = users[0];

  // Check if account is temporarily locked
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    throw new AppError(
      429,
      'ACCOUNT_LOCKED',
      'Too many failed attempts. Account is locked. Please try again after 15 minutes.'
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordValid) {
    const newCount = (user.failed_login_count || 0) + 1;
    let lockUntil = null;
    if (newCount >= 5) {
      lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    }
    await query(
      'UPDATE users SET failed_login_count = $1, locked_until = $2 WHERE id = $3',
      [newCount, lockUntil, user.id]
    );
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid phone or password');
  }

  if (!user.is_active) {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Account is deactivated');
  }

  // Enforce strict role matching when role is supplied (never lock out admin)
  if (role && user.role !== 'admin' && user.role !== role) {
    const actualRoleLabel = user.role === 'mechanic' ? 'Mechanic' : 'Customer';
    throw new AppError(
      403,
      'ROLE_MISMATCH',
      `This account is registered as a ${actualRoleLabel}. Please select ${actualRoleLabel} to sign in.`
    );
  }

  // Reset failed login counter on success
  await query(
    'UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE id = $1',
    [user.id]
  );

  const accessToken = signAccessToken(user);
  const refreshToken = await createRefreshToken(query, user.id, userAgent, ip);

  return {
    accessToken,
    rawRefreshToken: refreshToken.rawToken,
    user: sanitizeUser(user),
  };
};

/**
 * Log in an admin via email + password against dedicated admins table
 */
export const adminLogin = async ({ email, password, userAgent, ip }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const { rows: admins } = await query(
    `SELECT * FROM admins WHERE LOWER(email) = $1`,
    [normalizedEmail]
  );

  if (admins.length === 0) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const admin = admins[0];

  if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
    throw new AppError(
      429,
      'ACCOUNT_LOCKED',
      'Too many failed attempts. Account is locked. Please try again after 15 minutes.'
    );
  }

  const isPasswordValid = await bcrypt.compare(password, admin.password_hash);

  if (!isPasswordValid) {
    const newCount = (admin.failed_login_count || 0) + 1;
    let lockUntil = null;
    if (newCount >= 5) {
      lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    }
    await query(
      'UPDATE admins SET failed_login_count = $1, locked_until = $2 WHERE id = $3',
      [newCount, lockUntil, admin.id]
    );
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (!admin.is_active) {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Account is deactivated');
  }

  await query(
    'UPDATE admins SET failed_login_count = 0, locked_until = NULL WHERE id = $1',
    [admin.id]
  );

  const accessToken = signAccessToken({ id: admin.id, role: 'admin' });
  const refreshToken = await createAdminRefreshToken(query, admin.id, userAgent, ip);

  return {
    accessToken,
    rawRefreshToken: refreshToken.rawToken,
    user: sanitizeAdmin(admin),
  };
};

/**
 * Rotate admin refresh token with reuse detection
 */
const refreshAdminSession = async ({ tokenRecord, userAgent, ip }) => {
  if (tokenRecord.revoked_at) {
    const revokedTime = new Date(tokenRecord.revoked_at).getTime();
    if (Date.now() - revokedTime < 10000) {
      throw new AppError(401, 'TOKEN_RECENTLY_ROTATED', 'Token was recently rotated');
    }
    await query(
      'UPDATE admin_refresh_tokens SET revoked_at = now() WHERE family_id = $1',
      [tokenRecord.family_id]
    );
    throw new AppError(401, 'TOKEN_REUSE_DETECTED', 'Token reuse detected. Family revoked.');
  }

  if (new Date(tokenRecord.expires_at) < new Date()) {
    throw new AppError(401, 'TOKEN_EXPIRED', 'Refresh token expired');
  }

  const { rows: admins } = await query('SELECT * FROM admins WHERE id = $1', [
    tokenRecord.admin_id,
  ]);

  if (admins.length === 0 || !admins[0].is_active) {
    await query(
      'UPDATE admin_refresh_tokens SET revoked_at = now() WHERE family_id = $1',
      [tokenRecord.family_id]
    );
    throw new AppError(401, 'UNAUTHORIZED', 'Admin account not found or inactive');
  }

  const admin = admins[0];

  const nextToken = await withTransaction(async (client) => {
    const newRefresh = await createAdminRefreshToken(
      client,
      admin.id,
      userAgent,
      ip,
      tokenRecord.family_id
    );

    const { rows: newRows } = await client.query(
      'SELECT id FROM admin_refresh_tokens WHERE token_hash = $1',
      [newRefresh.tokenHash]
    );
    const newId = newRows[0].id;

    await client.query(
      'UPDATE admin_refresh_tokens SET revoked_at = now(), replaced_by = $1 WHERE id = $2',
      [newId, tokenRecord.id]
    );

    return newRefresh;
  });

  const accessToken = signAccessToken({ id: admin.id, role: 'admin' });

  return {
    accessToken,
    rawRefreshToken: nextToken.rawToken,
    user: sanitizeAdmin(admin),
  };
};

/**
 * Rotate refresh token with reuse detection
 */
export const refresh = async ({ rawRefreshToken, userAgent, ip }) => {
  if (!rawRefreshToken) {
    throw new AppError(401, 'UNAUTHORIZED', 'Refresh token required');
  }

  const tokenHash = sha256Hex(rawRefreshToken);

  const { rows: tokens } = await query(
    'SELECT * FROM refresh_tokens WHERE token_hash = $1',
    [tokenHash]
  );

  if (tokens.length === 0) {
    // Check admin refresh tokens table
    const { rows: adminTokens } = await query(
      'SELECT * FROM admin_refresh_tokens WHERE token_hash = $1',
      [tokenHash]
    );

    if (adminTokens.length === 0) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    }

    return refreshAdminSession({ tokenRecord: adminTokens[0], userAgent, ip });
  }

  const tokenRecord = tokens[0];

  // Token rotation & reuse detection
  if (tokenRecord.revoked_at) {
    const revokedTime = new Date(tokenRecord.revoked_at).getTime();
    if (Date.now() - revokedTime < 10000) {
      // 10s grace window for concurrent tab refreshes
      throw new AppError(401, 'TOKEN_RECENTLY_ROTATED', 'Token was recently rotated');
    }
    // Token reuse detected! Revoke entire family to stop attacker
    await query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1',
      [tokenRecord.family_id]
    );
    throw new AppError(401, 'TOKEN_REUSE_DETECTED', 'Token reuse detected. Family revoked.');
  }

  if (new Date(tokenRecord.expires_at) < new Date()) {
    throw new AppError(401, 'TOKEN_EXPIRED', 'Refresh token expired');
  }

  // Verify user is active
  const { rows: users } = await query(
    `SELECT u.*, mp.garage_name, mp.vehicle_types, mp.experience_years, mp.is_available, mp.nid_status,
            a.name AS area_name, t.id AS thana_id, t.name AS thana_name, d.id AS district_id, d.name AS district_name
     FROM users u
     LEFT JOIN mechanic_profiles mp ON mp.user_id = u.id
     LEFT JOIN areas a ON a.id = u.area_id
     LEFT JOIN thanas t ON t.id = a.thana_id
     LEFT JOIN districts d ON d.id = t.district_id
     WHERE u.id = $1`,
    [tokenRecord.user_id]
  );

  if (users.length === 0 || !users[0].is_active) {
    await query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1',
      [tokenRecord.family_id]
    );
    throw new AppError(401, 'UNAUTHORIZED', 'User not found or inactive');
  }

  const user = users[0];

  // Atomically rotate token
  const nextToken = await withTransaction(async (client) => {
    const newRefresh = await createRefreshToken(
      client,
      user.id,
      userAgent,
      ip,
      tokenRecord.family_id
    );

    // Get id of newly created token to link replaced_by
    const { rows: newRows } = await client.query(
      'SELECT id FROM refresh_tokens WHERE token_hash = $1',
      [newRefresh.tokenHash]
    );
    const newId = newRows[0].id;

    await client.query(
      'UPDATE refresh_tokens SET revoked_at = now(), replaced_by = $1 WHERE id = $2',
      [newId, tokenRecord.id]
    );

    return newRefresh;
  });

  const accessToken = signAccessToken(user);

  return {
    accessToken,
    rawRefreshToken: nextToken.rawToken,
    user: sanitizeUser(user),
  };
};

/**
 * Logout user by revoking refresh token family
 */
export const logout = async (rawRefreshToken) => {
  if (!rawRefreshToken) return;

  const tokenHash = sha256Hex(rawRefreshToken);
  await query(
    `UPDATE refresh_tokens 
     SET revoked_at = now() 
     WHERE family_id = (SELECT family_id FROM refresh_tokens WHERE token_hash = $1)`,
    [tokenHash]
  );
  await query(
    `UPDATE admin_refresh_tokens 
     SET revoked_at = now() 
     WHERE family_id = (SELECT family_id FROM admin_refresh_tokens WHERE token_hash = $1)`,
    [tokenHash]
  );
};

/**
 * Step 1 of forgot password: sends OTP via SMS
 */
export const forgotPassword = async ({ phone, ip }) => {
  const genericMessage = 'If this number is registered, an OTP has been sent';
  let normalizedPhone;

  try {
    normalizedPhone = normalizePhone(phone);
  } catch {
    return { message: genericMessage };
  }

  const { rows: users } = await query(
    'SELECT id, is_active FROM users WHERE phone = $1',
    [normalizedPhone]
  );

  if (users.length === 0 || !users[0].is_active) {
    return { message: genericMessage };
  }

  const user = users[0];

  // Cooldown check (60 seconds)
  const { rows: latestReset } = await query(
    'SELECT created_at FROM password_resets WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
    [user.id]
  );
  if (
    latestReset.length > 0 &&
    Date.now() - new Date(latestReset[0].created_at).getTime() <
      env.OTP_RESEND_COOLDOWN_SECONDS * 1000
  ) {
    return { message: genericMessage };
  }

  // Hourly cap check (max 5 per hour)
  const { rows: hourCount } = await query(
    "SELECT count(*)::int as count FROM password_resets WHERE user_id = $1 AND created_at > now() - interval '1 hour'",
    [user.id]
  );
  if (hourCount[0].count >= env.OTP_MAX_PER_HOUR) {
    return { message: genericMessage };
  }

  // Invalidate older unconsumed resets
  await query(
    'UPDATE password_resets SET consumed_at = now() WHERE user_id = $1 AND consumed_at IS NULL',
    [user.id]
  );

  // Generate 6-digit OTP
  const otp = crypto.randomInt(100000, 1000000).toString();
  const resetId = uuidv4();
  const otpHash = hmacSha256Hex(env.OTP_HMAC_SECRET, `${otp}:${resetId}`);
  const expiresAt = new Date(Date.now() + env.OTP_TTL_MINUTES * 60 * 1000);

  await query(
    'INSERT INTO password_resets (id, user_id, otp_hash, expires_at, ip) VALUES ($1, $2, $3, $4, $5)',
    [resetId, user.id, otpHash, expiresAt, ip || null]
  );

  await sendSms(
    normalizedPhone,
    `NearYou: Your password reset code is ${otp}. Valid for 5 minutes. Do not share it.`
  );

  return { message: genericMessage };
};

/**
 * Step 2 of forgot password: verify OTP and issue single-use resetToken
 */
export const verifyOtp = async ({ phone, otp }) => {
  const normalizedPhone = normalizePhone(phone);

  const { rows: users } = await query(
    'SELECT id FROM users WHERE phone = $1',
    [normalizedPhone]
  );
  if (users.length === 0) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired code');
  }

  const userId = users[0].id;

  const { rows: resets } = await query(
    `SELECT * FROM password_resets 
     WHERE user_id = $1 AND consumed_at IS NULL AND expires_at > now()
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  if (resets.length === 0) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired code');
  }

  const reset = resets[0];

  if (reset.attempts >= env.OTP_MAX_ATTEMPTS) {
    throw new AppError(
      400,
      'MAX_ATTEMPTS_EXCEEDED',
      'Maximum verification attempts exceeded. Please request a new code.'
    );
  }

  // Increment attempts counter before comparison
  await query(
    'UPDATE password_resets SET attempts = attempts + 1 WHERE id = $1',
    [reset.id]
  );

  const expectedHash = hmacSha256Hex(env.OTP_HMAC_SECRET, `${otp}:${reset.id}`);
  const isMatch = timingSafeEqualHex(expectedHash, reset.otp_hash);

  if (!isMatch) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired code');
  }

  const resetToken = randomToken(32);
  const resetTokenHash = sha256Hex(resetToken);
  const resetTokenExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await query(
    `UPDATE password_resets 
     SET verified_at = now(), reset_token_hash = $1, reset_token_expires_at = $2 
     WHERE id = $3`,
    [resetTokenHash, resetTokenExpiresAt, reset.id]
  );

  return { resetToken };
};

/**
 * Step 3 of forgot password: reset password and revoke all sessions
 */
export const resetPassword = async ({ resetToken, newPassword }) => {
  const resetTokenHash = sha256Hex(resetToken);

  const { rows: resets } = await query(
    `SELECT * FROM password_resets 
     WHERE reset_token_hash = $1 
       AND verified_at IS NOT NULL 
       AND consumed_at IS NULL 
       AND reset_token_expires_at > now()`,
    [resetTokenHash]
  );

  if (resets.length === 0) {
    throw new AppError(400, 'INVALID_RESET_TOKEN', 'Invalid or expired reset token');
  }

  const reset = resets[0];
  const newPasswordHash = await bcrypt.hash(newPassword, 12);

  await withTransaction(async (client) => {
    // 1. Update password and reset failure counter
    await client.query(
      `UPDATE users 
       SET password_hash = $1, failed_login_count = 0, locked_until = NULL, updated_at = now() 
       WHERE id = $2`,
      [newPasswordHash, reset.user_id]
    );

    // 2. Consume reset token
    await client.query(
      'UPDATE password_resets SET consumed_at = now() WHERE id = $1',
      [reset.id]
    );

    // 3. Revoke all refresh tokens for this user
    await client.query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1',
      [reset.user_id]
    );
  });

  return { message: 'Password reset successful. Please log in with your new password.' };
};

/**
 * Get profile for authenticated user
 */
export const getMe = async (userId, role = null) => {
  if (role === 'admin') {
    const { rows } = await query(
      `SELECT id, full_name, email, created_at
       FROM admins
       WHERE id = $1`,
      [userId]
    );

    if (rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Admin profile not found');
    }

    return sanitizeAdmin(rows[0]);
  }

  const { rows } = await query(
    `SELECT u.id, u.role, u.full_name, u.phone, u.area_id, u.address_line, u.latitude, u.longitude, u.created_at,
            mp.garage_name, mp.vehicle_types, mp.experience_years, mp.is_available, mp.nid_status,
            a.name AS area_name, t.id AS thana_id, t.name AS thana_name, d.id AS district_id, d.name AS district_name
     FROM users u
     LEFT JOIN mechanic_profiles mp ON mp.user_id = u.id
     LEFT JOIN areas a ON a.id = u.area_id
     LEFT JOIN thanas t ON t.id = a.thana_id
     LEFT JOIN districts d ON d.id = t.district_id
     WHERE u.id = $1`,
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'User profile not found');
  }

  return sanitizeUser(rows[0]);
};

/**
 * Update whitelisted profile fields
 */
export const updateMe = async (userId, data) => {
  const fields = [];
  const values = [];
  let index = 1;

  if (data.full_name !== undefined) {
    fields.push(`full_name = $${index++}`);
    values.push(data.full_name);
  }
  if (data.address_line !== undefined) {
    fields.push(`address_line = $${index++}`);
    values.push(data.address_line.trim() || null);
  }
  if (data.area_id !== undefined) {
    const { rows: areaRows } = await query(
      'SELECT id, latitude, longitude FROM areas WHERE id = $1',
      [data.area_id]
    );
    if (areaRows.length === 0) {
      throw new AppError(400, 'INVALID_AREA', 'Selected area does not exist');
    }
    fields.push(`area_id = $${index++}`);
    values.push(data.area_id);

    if (data.latitude === undefined && data.longitude === undefined) {
      fields.push(`latitude = $${index++}`);
      values.push(Number(areaRows[0].latitude));
      fields.push(`longitude = $${index++}`);
      values.push(Number(areaRows[0].longitude));
    }
  }

  if (data.latitude !== undefined && data.longitude !== undefined) {
    fields.push(`latitude = $${index++}`);
    values.push(data.latitude);
    fields.push(`longitude = $${index++}`);
    values.push(data.longitude);
  }

  if (fields.length === 0) {
    return getMe(userId);
  }

  fields.push(`updated_at = now()`);
  values.push(userId);

  await query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${index}`,
    values
  );

  return getMe(userId);
};

/**
 * Update password for logged in user (revokes all refresh tokens and issues fresh session)
 */
export const updatePassword = async ({ userId, currentPassword, newPassword, userAgent, ip }) => {
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  const isValid = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!isValid) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect');
  }

  const newPasswordHash = await bcrypt.hash(newPassword, 12);

  const tokens = await withTransaction(async (client) => {
    // 1. Update password
    await client.query(
      'UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2',
      [newPasswordHash, userId]
    );

    // 2. Revoke all existing refresh tokens
    await client.query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1',
      [userId]
    );

    // 3. Issue fresh refresh token
    const newRefresh = await createRefreshToken(client, userId, userAgent, ip);
    return newRefresh;
  });

  const { rows: updatedUser } = await query(
    `SELECT u.*, mp.garage_name, mp.vehicle_types, mp.experience_years, mp.is_available, mp.nid_status,
            a.name AS area_name, t.id AS thana_id, t.name AS thana_name, d.id AS district_id, d.name AS district_name
     FROM users u
     LEFT JOIN mechanic_profiles mp ON mp.user_id = u.id
     LEFT JOIN areas a ON a.id = u.area_id
     LEFT JOIN thanas t ON t.id = a.thana_id
     LEFT JOIN districts d ON d.id = t.district_id
     WHERE u.id = $1`,
    [userId]
  );

  const accessToken = signAccessToken(updatedUser[0]);

  return {
    accessToken,
    rawRefreshToken: tokens.rawToken,
    user: sanitizeUser(updatedUser[0]),
  };
};

export default {
  register,
  login,
  adminLogin,
  refresh,
  logout,
  forgotPassword,
  verifyOtp,
  resetPassword,
  getMe,
  updateMe,
  updatePassword,
};
