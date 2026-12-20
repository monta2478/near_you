import rateLimit from 'express-rate-limit';

const normalizeKey = (input) => {
  if (!input || typeof input !== 'string') return '';
  return input.trim().replace(/[\s-]/g, '');
};

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 2000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests from this IP, please try again after 15 minutes',
    },
  },
});

export const locationsLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many location requests from this IP, please try again in a minute',
    },
  },
});

export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many registration attempts from this IP, please try again after an hour',
    },
  },
});

export const loginIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many login attempts from this IP, please try again after 15 minutes',
    },
  },
});

export const loginPhoneLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const phone = req.body?.phone ? normalizeKey(req.body.phone) : req.ip;
    return `login_phone_${phone}`;
  },
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many login attempts for this phone number, please try again after 15 minutes',
    },
  },
});

export const loginEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : req.ip;
    return `login_email_${email}`;
  },
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many login attempts for this email, please try again after 15 minutes',
    },
  },
});

export const forgotPasswordIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many password reset requests from this IP, please try again after an hour',
    },
  },
});

export const forgotPasswordPhoneLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const phone = req.body?.phone ? normalizeKey(req.body.phone) : req.ip;
    return `forgot_phone_${phone}`;
  },
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many password reset requests for this phone number, please try again after an hour',
    },
  },
});

export default {
  globalLimiter,
  locationsLimiter,
  registerLimiter,
  loginIpLimiter,
  loginPhoneLimiter,
  forgotPasswordIpLimiter,
  forgotPasswordPhoneLimiter,
};

export const requestCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.user?.id ? `request_user_${req.user.id}` : req.ip;
  },
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests created. You can create at most 10 requests per hour.',
    },
  },
});
