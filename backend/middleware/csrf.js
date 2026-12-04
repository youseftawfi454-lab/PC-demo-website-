'use strict';

const crypto = require('crypto');

const FALLBACK_CSRF = crypto.randomBytes(32).toString('hex');

function getCsrfSecret() {
  return process.env.CSRF_SECRET && process.env.CSRF_SECRET.trim().length >= 16
    ? process.env.CSRF_SECRET.trim()
    : FALLBACK_CSRF;
}

function generateCsrfToken() {
  const nonce = crypto.randomBytes(24).toString('hex');
  const sig = crypto.createHmac('sha256', getCsrfSecret()).update(nonce).digest('hex');
  return `${nonce}.${sig}`;
}

function verifyCsrfTokenValue(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return false;
  }
  const [nonce, sig] = token.split('.');
  if (!nonce || !sig) return false;
  const expected = crypto.createHmac('sha256', getCsrfSecret()).update(nonce).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const headerToken = req.headers['x-csrf-token'];
  const cookieToken = req.cookies && req.cookies.pcz_csrf;
  if (!headerToken || !cookieToken || headerToken !== cookieToken || !verifyCsrfTokenValue(headerToken)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }
  next();
}

module.exports = {
  generateCsrfToken,
  verifyCsrfTokenValue,
  csrfProtection,
};
