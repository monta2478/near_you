import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';
import { setRefreshCookie } from '../services/token.service.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id, req.user.role);
  res.status(200).json({ data: user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateMe(req.user.id, req.body);
  res.status(200).json({ data: user });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userAgent = req.headers['user-agent'];
  const ip = req.ip;

  const result = await authService.updatePassword({
    userId: req.user.id,
    currentPassword,
    newPassword,
    userAgent,
    ip,
  });

  setRefreshCookie(res, result.rawRefreshToken);

  res.status(200).json({
    data: {
      accessToken: result.accessToken,
      user: result.user,
    },
  });
});

export default {
  getMe,
  updateMe,
  updatePassword,
};
