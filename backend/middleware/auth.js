'use strict';

const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../db');

const FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret() {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : FALLBACK_SECRET;
}

function signStaffToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
    },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
}

function getAuthCookieOptions(req, maxAgeMs = 24 * 60 * 60 * 1000) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const isHttps = Boolean(req.secure || proto === 'https');
  const opts = {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
  if (isHttps) {
    opts.partitioned = true;
  }
  return opts;
}

function extractStaffToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && typeof req.cookies.pcz_admin_token === 'string' && req.cookies.pcz_admin_token.trim()) {
    return req.cookies.pcz_admin_token.trim();
  }
  return null;
}

async function verifyToken(req, res, next) {
  try {
    const token = extractStaffToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.scope === 'customer' || decoded.role === 'customer') {
      return res.status(403).json({ error: 'Staff credentials required' });
    }

    const result = await db.query(
      'SELECT id, full_name, email, role, is_active FROM users WHERE id = $1',
      [decoded.sub]
    );
    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(401).json({ error: 'Account is inactive or not found' });
    }
    req.user = result.rows[0];
    req.staffToken = token;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this action' });
    }
    next();
  };
}

async function logStaffActivity({ userId, userEmail, actionType, targetEntity, targetId, details = {}, ipAddress = '' }) {
  try {
    await db.query(
      `INSERT INTO staff_activity_logs (user_id, user_email, action_type, target_entity, target_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [userId || null, userEmail, actionType, targetEntity, targetId ? String(targetId) : null, JSON.stringify(details), ipAddress]
    );
  } catch (err) {
    console.error('[Audit Log Error]', err.message);
  }
}

module.exports = {
  getJwtSecret,
  getAuthCookieOptions,
  signStaffToken,
  verifyToken,
  requireRoles,
  logStaffActivity,
};
