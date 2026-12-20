import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { randomToken, sha256Hex } from '../utils/crypto.js';

/**
 * Signs access token (JWT HS256, 15 minutes)
 * @param {{ id: string, role: string }} user
 * @returns {string} JWT access token
 */
export const signAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: env.ACCESS_TOKEN_TTL,
    }
  );
};

/**
 * Verifies access token explicitly pinned to HS256
 * @param {string} token
 * @returns {jwt.JwtPayload}
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
  });
};

/**
 * Creates and stores a new refresh token in PostgreSQL
 * @param {import('pg').PoolClient | import('pg').Pool} dbClient
 * @param {string} userId
 * @param {string | undefined} userAgent
 * @param {string | undefined} ip
 * @param {string} [familyId]
 * @returns {Promise<{ rawToken: string, tokenHash: string, familyId: string, expiresAt: Date }>}
 */
export const createRefreshToken = async (dbExecutor, userId, userAgent, ip, familyId = null) => {
  const queryFn = typeof dbExecutor === 'function' ? dbExecutor : dbExecutor.query.bind(dbExecutor);
  const rawToken = randomToken(48);
  const tokenHash = sha256Hex(rawToken);
  const family = familyId || uuidv4();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await queryFn(
    `INSERT INTO refresh_tokens (user_id, family_id, token_hash, expires_at, user_agent, ip)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, family, tokenHash, expiresAt, userAgent || null, ip || null]
  );

  return {
    rawToken,
    tokenHash,
    familyId: family,
    expiresAt,
  };
};

/**
 * Creates and stores a new admin refresh token in PostgreSQL
 */
export const createAdminRefreshToken = async (dbExecutor, adminId, userAgent, ip, familyId = null) => {
  const queryFn = typeof dbExecutor === 'function' ? dbExecutor : dbExecutor.query.bind(dbExecutor);
  const rawToken = randomToken(48);
  const tokenHash = sha256Hex(rawToken);
  const family = familyId || uuidv4();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await queryFn(
    `INSERT INTO admin_refresh_tokens (admin_id, family_id, token_hash, expires_at, user_agent, ip)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [adminId, family, tokenHash, expiresAt, userAgent || null, ip || null]
  );

  return {
    rawToken,
    tokenHash,
    familyId: family,
    expiresAt,
  };
};

/**
 * Sets refresh token httpOnly cookie
 * @param {import('express').Response} res
 * @param {string} rawToken
 */
export const setRefreshCookie = (res, rawToken) => {
  res.cookie(env.REFRESH_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    path: '/api/v1/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
};

/**
 * Clears refresh token httpOnly cookie
 * @param {import('express').Response} res
 */
export const clearRefreshCookie = (res) => {
  res.clearCookie(env.REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    path: '/api/v1/auth',
  });
};

export default {
  signAccessToken,
  verifyAccessToken,
  createRefreshToken,
  createAdminRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
};
