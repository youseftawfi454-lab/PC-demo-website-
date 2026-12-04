'use strict';

const jwt = require('jsonwebtoken');
const db = require('../db');
const { getJwtSecret, getAuthCookieOptions } = require('./auth');

function signCustomerToken(customer) {
  return jwt.sign(
    {
      sub: customer.id,
      email: customer.email,
      phone: customer.phone,
      fullName: customer.full_name,
      role: 'customer',
      scope: 'customer',
    },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
}

function extractCustomerToken(req) {
  const customHeader = req.headers['x-customer-authorization'] || '';
  if (typeof customHeader === 'string' && customHeader.startsWith('Bearer ')) {
    return customHeader.slice(7).trim();
  }
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && typeof req.cookies.pcz_customer_token === 'string' && req.cookies.pcz_customer_token.trim()) {
    return req.cookies.pcz_customer_token.trim();
  }
  return null;
}

async function resolveOptionalCustomer(req) {
  const token = extractCustomerToken(req);
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.scope !== 'customer' || decoded.role !== 'customer') {
      return null;
    }
    const result = await db.query(
      'SELECT id, full_name, phone, email, default_governorate, default_address, is_active, created_at FROM customers WHERE id = $1',
      [decoded.sub]
    );
    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return null;
    }
    return { customer: result.rows[0], token };
  } catch {
    return null;
  }
}

async function verifyCustomerToken(req, res, next) {
  try {
    const token = extractCustomerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Customer authentication required' });
    }
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.scope !== 'customer' || decoded.role !== 'customer') {
      return res.status(403).json({ error: 'Invalid customer session scope' });
    }
    const result = await db.query(
      'SELECT id, full_name, phone, email, default_governorate, default_address, is_active, created_at FROM customers WHERE id = $1',
      [decoded.sub]
    );
    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(401).json({ error: 'Customer account is inactive or not found' });
    }
    req.customerUser = result.rows[0];
    req.customerToken = token;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired customer session' });
  }
}

module.exports = {
  signCustomerToken,
  extractCustomerToken,
  resolveOptionalCustomer,
  verifyCustomerToken,
  getAuthCookieOptions,
};
