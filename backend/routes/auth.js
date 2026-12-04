'use strict';

const express = require('express');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { signStaffToken, verifyToken, logStaffActivity, getAuthCookieOptions } = require('../middleware/auth');
const { loginRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post(
  '/login',
  loginRateLimiter,
  [
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').isString().isLength({ min: 6, max: 128 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Invalid email or password format' });
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;
    try {
      const result = await db.query(
        'SELECT id, full_name, email, password_hash, role, is_active, failed_login_attempts, locked_until FROM users WHERE LOWER(email) = LOWER($1)',
        [email]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = result.rows[0];
      if (!user.is_active) {
        return res.status(403).json({ error: 'Account has been suspended by administrator' });
      }

      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        return res.status(429).json({
          error: 'Account temporarily locked due to 5 failed login attempts. Try again in 15 minutes.',
        });
      }

      const validPassword = await bcrypt.compare(password, user.password_hash);
      if (!validPassword) {
        const attempts = (user.failed_login_attempts || 0) + 1;
        const lockUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
        await db.query(
          'UPDATE users SET failed_login_attempts = $1, locked_until = $2 WHERE id = $3',
          [attempts >= 5 ? 0 : attempts, lockUntil, user.id]
        );
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      await db.query(
        'UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW() WHERE id = $1',
        [user.id]
      );

      const token = signStaffToken(user);
      res.cookie('pcz_admin_token', token, getAuthCookieOptions(req, 24 * 60 * 60 * 1000));

      await logStaffActivity({
        userId: user.id,
        userEmail: user.email,
        actionType: 'STAFF_LOGIN',
        targetEntity: 'users',
        targetId: user.id,
        ipAddress: req.ip,
      });

      res.json({
        token,
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (err) {
      console.error('[Auth Login Error]', err.message);
      res.status(500).json({ error: 'Authentication service error' });
    }
  }
);

router.get('/me', verifyToken, (req, res) => {
  res.json({
    token: req.staffToken,
    user: {
      id: req.user.id,
      fullName: req.user.full_name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

router.post('/logout', (req, res) => {
  res.clearCookie('pcz_admin_token', getAuthCookieOptions(req, 0));
  res.json({ ok: true });
});

module.exports = router;
