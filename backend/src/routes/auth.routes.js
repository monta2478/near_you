import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { originCheck } from '../middlewares/originCheck.js';
import {
  registerLimiter,
  loginIpLimiter,
  loginPhoneLimiter,
  loginEmailLimiter,
  forgotPasswordIpLimiter,
  forgotPasswordPhoneLimiter,
} from '../middlewares/rateLimiters.js';
import {
  registerSchema,
  loginSchema,
  adminLoginSchema,
  forgotPasswordSchema,
  verifyOtpSchema,
  resetPasswordSchema,
} from '../validators/auth.validator.js';
import * as authController from '../controllers/auth.controller.js';

export const authRouter = Router();

// POST /api/v1/auth/register
authRouter.post(
  '/register',
  registerLimiter,
  validate({ body: registerSchema }),
  authController.register
);

// POST /api/v1/auth/login
authRouter.post(
  '/login',
  loginIpLimiter,
  loginPhoneLimiter,
  validate({ body: loginSchema }),
  authController.login
);

// POST /api/v1/auth/admin/login
authRouter.post(
  '/admin/login',
  loginIpLimiter,
  loginEmailLimiter,
  validate({ body: adminLoginSchema }),
  authController.adminLogin
);

// POST /api/v1/auth/refresh
authRouter.post('/refresh', originCheck, authController.refresh);

// POST /api/v1/auth/logout
authRouter.post('/logout', originCheck, authController.logout);

// POST /api/v1/auth/forgot-password
authRouter.post(
  '/forgot-password',
  forgotPasswordIpLimiter,
  forgotPasswordPhoneLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);

// POST /api/v1/auth/verify-otp
authRouter.post(
  '/verify-otp',
  validate({ body: verifyOtpSchema }),
  authController.verifyOtp
);

// POST /api/v1/auth/reset-password
authRouter.post(
  '/reset-password',
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);

export default authRouter;
