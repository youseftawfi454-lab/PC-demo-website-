'use strict';

const rateLimit = require('express-rate-limit');

// Max 5 failed login attempts, locks out for 15 minutes
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many failed login attempts. Account locked for 15 minutes.',
    error_ar: 'تم تجاوز الحد الأقصى لمحاولات تسجيل الدخول الفاشلة. يرجى المحاولة بعد 15 دقيقة.',
  },
});

const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please slow down.',
  },
});

module.exports = {
  loginRateLimiter,
  apiRateLimiter,
};
