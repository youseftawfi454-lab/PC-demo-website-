'use strict';

const express = require('express');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { verifyToken, requireRoles, logStaffActivity } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, requireRoles('full_admin'), async (_req, res) => {
  try {
    const result = await db.query(
      'SELECT id, full_name, email, role, is_active, last_login_at, created_at FROM users ORDER BY id ASC'
    );
    res.json({ staff: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load staff accounts' });
  }
});

router.post(
  '/',
  verifyToken,
  requireRoles('full_admin'),
  [
    body('full_name').isString().isLength({ min: 2, max: 120 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isString().isLength({ min: 8, max: 128 }),
    body('role').isIn(['full_admin', 'sales', 'support']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Invalid staff member fields', details: errors.array() });
    }

    const { full_name, email, password, role } = req.body;
    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const result = await db.query(
        `INSERT INTO users (full_name, email, password_hash, role, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         RETURNING id, full_name, email, role, is_active, created_at`,
        [full_name.trim(), email, passwordHash, role]
      );

      await logStaffActivity({
        userId: req.user.id,
        userEmail: req.user.email,
        actionType: 'STAFF_CREATE',
        targetEntity: 'users',
        targetId: result.rows[0].id,
        details: { email, role },
        ipAddress: req.ip,
      });

      res.status(201).json({ member: result.rows[0] });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'Email already registered' });
      }
      res.status(500).json({ error: 'Failed to create staff member' });
    }
  }
);

router.patch('/:id', verifyToken, requireRoles('full_admin'), async (req, res) => {
  const targetId = Number(req.params.id);
  const { role, is_active } = req.body;

  if (!Number.isInteger(targetId)) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }
  if (role && !['full_admin', 'sales', 'support'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  if (targetId === req.user.id && is_active === false) {
    return res.status(400).json({ error: 'Cannot suspend your own active admin account' });
  }

  try {
    const result = await db.query(
      `UPDATE users
       SET role = COALESCE($1, role),
           is_active = COALESCE($2, is_active)
       WHERE id = $3
       RETURNING id, full_name, email, role, is_active`,
      [role || null, typeof is_active === 'boolean' ? is_active : null, targetId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    await logStaffActivity({
      userId: req.user.id,
      userEmail: req.user.email,
      actionType: 'STAFF_UPDATE',
      targetEntity: 'users',
      targetId,
      details: { role, is_active },
      ipAddress: req.ip,
    });

    res.json({ member: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update staff account' });
  }
});

router.delete('/:id', verifyToken, requireRoles('full_admin'), async (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }
  try {
    const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id, email', [targetId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }
    await logStaffActivity({
      userId: req.user.id,
      userEmail: req.user.email,
      actionType: 'STAFF_DELETE',
      targetEntity: 'users',
      targetId,
      details: { deletedEmail: result.rows[0].email },
      ipAddress: req.ip,
    });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete staff account' });
  }
});

router.get('/logs', verifyToken, requireRoles('full_admin'), async (_req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM staff_activity_logs ORDER BY created_at DESC LIMIT 200'
    );
    res.json({ logs: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load activity logs' });
  }
});

module.exports = router;
