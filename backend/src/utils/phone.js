import { AppError } from './AppError.js';

/**
 * Normalizes a Bangladeshi phone number
 * Accepts formats:
 * - 01XXXXXXXXX
 * - 8801XXXXXXXXX
 * - +8801XXXXXXXXX
 * Strips whitespace and dashes.
 * Validates against regex: ^01[3-9]\d{8}$
 * @param {string} input
 * @returns {string} 11-digit normalized phone number
 */
export const normalizePhone = (input) => {
  if (!input || typeof input !== 'string') {
    throw new AppError(400, 'INVALID_PHONE', 'Phone number is required');
  }

  // Remove spaces, dashes, and other non-digit characters except leading +
  let cleaned = input.trim().replace(/[\s-]/g, '');

  if (cleaned.startsWith('+8801')) {
    cleaned = cleaned.substring(3); // Remove +88
  } else if (cleaned.startsWith('8801')) {
    cleaned = cleaned.substring(2); // Remove 88
  }

  const phoneRegex = /^01[3-9]\d{8}$/;
  if (!phoneRegex.test(cleaned)) {
    throw new AppError(
      400,
      'INVALID_PHONE',
      'Invalid phone number format. Must be an 11-digit Bangladeshi mobile number starting with 013-019'
    );
  }

  return cleaned;
};

export default normalizePhone;
