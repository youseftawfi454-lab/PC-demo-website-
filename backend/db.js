'use strict';

const isPreview = !process.env.DATABASE_URL;
let pool = null;
let previewDb = null;

if (isPreview) {
  console.log('[DB] DATABASE_URL is not set. Operating in preview memory mode.');
  previewDb = require('./previewDb');
} else {
  const { Pool } = require('pg');
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  pool.on('error', (err) => {
    console.error('[PostgreSQL Pool Error]', err.message);
  });
}

function isPreviewMode() {
  return isPreview;
}

const bcrypt = require('bcrypt');

const DEFAULT_ADMIN_EMAIL = 'youseftawfi454@gmail.com';
const DEFAULT_ADMIN_NAME = 'Yousef Tawfik';
const DEFAULT_ADMIN_PASSWORD_HASH = '$2b$10$e3fQii1ULNeeqxdcmcjoQu3RP8TjAICqqnIkT5FteeXNA17666bw.';

/**
 * Execute a parameterized SQL query ($1, $2, ...).
 * @param {string} text
 * @param {Array<any>} params
 */
async function query(text, params = []) {
  if (isPreview) {
    return previewDb.query(text, params);
  }
  return pool.query(text, params);
}

/**
 * Acquire a client from the pool for explicit multi-statement transactions.
 */
async function getClient() {
  if (isPreview) {
    return previewDb.getClient();
  }
  return pool.connect();
}

/**
 * Idempotently verify and ensure the primary Full Admin account exists and stays active.
 * Never drops, truncates, or resets existing tables or records.
 */
async function ensurePrimaryAdmin() {
  const rawEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const hasCustomPassword = envPassword.length >= 6;
  const passwordHash = hasCustomPassword
    ? await bcrypt.hash(envPassword, 12)
    : DEFAULT_ADMIN_PASSWORD_HASH;

  const sql = hasCustomPassword
    ? `INSERT INTO users (full_name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'full_admin', TRUE)
       ON CONFLICT (email) DO UPDATE SET
         role = 'full_admin',
         is_active = TRUE,
         password_hash = EXCLUDED.password_hash,
         failed_login_attempts = 0,
         locked_until = NULL
       RETURNING id, email, role, is_active`
    : `INSERT INTO users (full_name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'full_admin', TRUE)
       ON CONFLICT (email) DO UPDATE SET
         role = 'full_admin',
         is_active = TRUE,
         failed_login_attempts = 0,
         locked_until = NULL
       RETURNING id, email, role, is_active`;

  const result = await query(sql, [DEFAULT_ADMIN_NAME, rawEmail, passwordHash]);
  return result.rows[0];
}

module.exports = {
  pool,
  query,
  getClient,
  ensurePrimaryAdmin,
  isPreviewMode,
};
