import crypto from 'crypto';

/**
 * Computes SHA-256 hex digest of string or buffer
 * @param {string | Buffer} data
 * @returns {string} 64-char hex string
 */
export const sha256Hex = (data) => {
  return crypto.createHash('sha256').update(data).digest('hex');
};

/**
 * Computes HMAC-SHA-256 hex digest using a secret key
 * @param {string} secret
 * @param {string | Buffer} data
 * @returns {string} 64-char hex string
 */
export const hmacSha256Hex = (secret, data) => {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
};

/**
 * Generates cryptographically secure random base64url token
 * @param {number} [bytes=32]
 * @returns {string}
 */
export const randomToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString('base64url');
};

/**
 * Performs timing-safe comparison of two hex strings
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export const timingSafeEqualHex = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Encrypts plaintext using AES-256-GCM
 * @param {string} text
 * @param {string} base64Key - 32 bytes encoded in base64
 * @returns {string} iv:tag:ciphertext (all base64)
 */
export const encryptAesGcm = (text, base64Key) => {
  const key = Buffer.from(base64Key, 'base64');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const ciphertext = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('base64')}:${tag.toString('base64')}:${ciphertext.toString('base64')}`;
};

/**
 * Decrypts AES-256-GCM encrypted string (iv:tag:ciphertext)
 * @param {string} encryptedString
 * @param {string} base64Key - 32 bytes encoded in base64
 * @returns {string} plaintext utf8
 */
export const decryptAesGcm = (encryptedString, base64Key) => {
  const parts = encryptedString.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted string format. Expected iv:tag:ciphertext');
  }

  const [ivB64, tagB64, ciphertextB64] = parts;
  const key = Buffer.from(base64Key, 'base64');
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(ciphertextB64, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
};

/**
 * Calculates distance between two coordinates in kilometers (Haversine formula)
 * @param {number} lat1
 * @param {number} lon1
 * @param {number} lat2
 * @param {number} lon2
 * @returns {number} distance in km
 */
export const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export default {
  sha256Hex,
  hmacSha256Hex,
  randomToken,
  timingSafeEqualHex,
  encryptAesGcm,
  decryptAesGcm,
  calculateDistanceKm,
};
