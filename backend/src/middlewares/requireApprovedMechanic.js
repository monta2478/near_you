import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

/**
 * Checks if mechanic user has approved NID verification
 */
export const requireApprovedMechanic = async (req, res, next) => {
  if (!req.user || req.user.role !== 'mechanic') {
    return next(new AppError(403, 'FORBIDDEN', 'Mechanic access required'));
  }

  try {
    const { rows } = await query(
      'SELECT nid_status FROM mechanic_profiles WHERE user_id = $1',
      [req.user.id]
    );

    if (rows.length === 0 || rows[0].nid_status !== 'approved') {
      return next(
        new AppError(
          403,
          'NID_NOT_APPROVED',
          'Your NID verification must be approved before you can perform this action'
        )
      );
    }

    next();
  } catch (error) {
    next(error);
  }
};

export default requireApprovedMechanic;
