import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';
import { setRefreshCookie, clearRefreshCookie } from '../services/token.service.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  res.status(201).json({ data: user });
});

export const login = asyncHandler(async (req, res) => {
  const { phone, password, role } = req.body;
  const userAgent = req.headers['user-agent'];
  const ip = req.ip;

  const result = await authService.login({ phone, password, role, userAgent, ip });

  setRefreshCookie(res, result.rawRefreshToken);

  res.status(200).json({
    data: {
      accessToken: result.accessToken,
      user: result.user,
    },
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const userAgent = req.headers['user-agent'];
  const ip = req.ip;

  const result = await authService.adminLogin({ email, password, userAgent, ip });

  setRefreshCookie(res, result.rawRefreshToken);

  res.status(200).json({
    data: {
      accessToken: result.accessToken,
      user: result.user,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies[env.REFRESH_COOKIE_NAME];
  if (!rawRefreshToken) {
    throw new AppError(401, 'UNAUTHORIZED', 'Refresh token required');
  }

  const userAgent = req.headers['user-agent'];
  const ip = req.ip;

  const result = await authService.refresh({ rawRefreshToken, userAgent, ip });

  setRefreshCookie(res, result.rawRefreshToken);

  res.status(200).json({
    data: {
      accessToken: result.accessToken,
      user: result.user,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies[env.REFRESH_COOKIE_NAME];
  await authService.logout(rawRefreshToken);
  clearRefreshCookie(res);
  res.status(204).send();
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { phone } = req.body;
  const ip = req.ip;
  const result = await authService.forgotPassword({ phone, ip });
  res.status(200).json({ data: result });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const { phone, otp } = req.body;
  const result = await authService.verifyOtp({ phone, otp });
  res.status(200).json({ data: result });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;
  const result = await authService.resetPassword({ resetToken, newPassword });
  res.status(200).json({ data: result });
});

export default {
  register,
  login,
  adminLogin,
  refresh,
  logout,
  forgotPassword,
  verifyOtp,
  resetPassword,
};
