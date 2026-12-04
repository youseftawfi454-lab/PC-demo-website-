'use strict';

const express = require('express');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const {
  signCustomerToken,
  verifyCustomerToken,
  getAuthCookieOptions,
} = require('../middleware/customerAuth');
const { loginRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

function formatCustomer(c) {
  return {
    id: c.id,
    fullName: c.full_name,
    phone: c.phone,
    email: c.email,
    defaultGovernorate: c.default_governorate || null,
    defaultAddress: c.default_address || null,
    createdAt: c.created_at,
  };
}

router.post(
  '/register',
  loginRateLimiter,
  [
    body('full_name').isString().trim().isLength({ min: 2, max: 120 }),
    body('phone').isString().trim().matches(/^01[0125][0-9]{8}$/),
    body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
    body('password').isString().isLength({ min: 6, max: 128 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Please enter a valid name, Egyptian mobile (010/011/012/015), email, and password (6+ chars)',
      });
    }

    const fullName = String(req.body.full_name).trim();
    const phone = String(req.body.phone).trim();
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);
    const defaultGov = req.body.default_governorate ? String(req.body.default_governorate).trim().slice(0, 80) : null;
    const defaultAddr = req.body.default_address ? String(req.body.default_address).trim().slice(0, 400) : null;

    try {
      const existing = await db.query(
        'SELECT id FROM customers WHERE LOWER(email) = LOWER($1) OR phone = $2',
        [email, phone]
      );
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'An account with this email or mobile number already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const inserted = await db.query(
        `INSERT INTO customers (full_name, phone, email, password_hash, default_governorate, default_address, last_login_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING id, full_name, phone, email, default_governorate, default_address, is_active, created_at`,
        [fullName, phone, email, passwordHash, defaultGov, defaultAddr]
      );

      const customer = inserted.rows[0];
      // Link any prior guest chat rooms or orders with matching mobile number
      await db.query(
        'UPDATE chat_rooms SET customer_id = $1, customer_email = COALESCE(customer_email, $2) WHERE customer_id IS NULL AND customer_phone = $3',
        [customer.id, customer.email, customer.phone]
      ).catch(() => {});
      await db.query(
        'UPDATE orders SET customer_id = $1, customer_email = COALESCE(customer_email, $2) WHERE customer_id IS NULL AND customer_phone = $3',
        [customer.id, customer.email, customer.phone]
      ).catch(() => {});

      const token = signCustomerToken(customer);
      res.cookie('pcz_customer_token', token, getAuthCookieOptions(req, 24 * 60 * 60 * 1000));

      res.status(201).json({
        token,
        customer: formatCustomer(customer),
      });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'An account with this email or mobile number already exists' });
      }
      console.error('[Customer Register Error]', err.message);
      res.status(500).json({ error: 'Could not register customer account' });
    }
  }
);

router.post(
  '/login',
  loginRateLimiter,
  [
    body('password').isString().isLength({ min: 6, max: 128 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Valid email/mobile and password are required' });
    }

    const identifier = String(req.body.identifier || req.body.email || '').trim();
    const password = String(req.body.password || '');
    if (!identifier) {
      return res.status(400).json({ error: 'Email or mobile number is required' });
    }

    try {
      const result = await db.query(
        'SELECT * FROM customers WHERE LOWER(email) = LOWER($1) OR phone = $2',
        [identifier.toLowerCase(), identifier]
      );
      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const customer = result.rows[0];
      if (!customer.is_active) {
        return res.status(403).json({ error: 'Customer account is inactive' });
      }

      const valid = await bcrypt.compare(password, customer.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      await db.query('UPDATE customers SET last_login_at = NOW() WHERE id = $1', [customer.id]);
      await db.query(
        'UPDATE chat_rooms SET customer_id = $1, customer_email = COALESCE(customer_email, $2) WHERE customer_id IS NULL AND customer_phone = $3',
        [customer.id, customer.email, customer.phone]
      ).catch(() => {});

      const token = signCustomerToken(customer);
      res.cookie('pcz_customer_token', token, getAuthCookieOptions(req, 24 * 60 * 60 * 1000));

      res.json({
        token,
        customer: formatCustomer(customer),
      });
    } catch (err) {
      console.error('[Customer Login Error]', err.message);
      res.status(500).json({ error: 'Customer login failed' });
    }
  }
);

router.get('/me', verifyCustomerToken, (req, res) => {
  res.json({
    token: req.customerToken,
    customer: formatCustomer(req.customerUser),
  });
});

router.post('/logout', (req, res) => {
  res.clearCookie('pcz_customer_token', getAuthCookieOptions(req, 0));
  res.json({ ok: true });
});

module.exports = router;
