import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { Server as SocketIOServer } from 'socket.io';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import { createServer as createViteServer } from 'vite';
import {
  EGYPT_GOVERNORATES,
  SEED_CATEGORIES,
  SEED_PC_PARTS,
  SEED_PRODUCTS,
} from './src/data/catalogSeed';
import type { ChatMessage, ChatRoom, OrderRecord, Product, StaffRole } from './src/types';

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'backend/uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const FALLBACK_JWT_SECRET = crypto.randomBytes(32).toString('hex');
const FALLBACK_CSRF_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : FALLBACK_JWT_SECRET;
}

function getCsrfSecret(): string {
  return process.env.CSRF_SECRET && process.env.CSRF_SECRET.trim().length >= 16
    ? process.env.CSRF_SECRET.trim()
    : FALLBACK_CSRF_SECRET;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// Optional PostgreSQL Pool if DATABASE_URL is configured
const pgPool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    })
  : null;

interface StaffUser {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  role: StaffRole;
  is_active: boolean;
  failed_login_attempts: number;
  locked_until: number | null;
  last_login_at: string | null;
  created_at: string;
}

interface BuildRecord {
  id: number;
  share_code: string;
  build_name: string;
  cpu_id: number | null;
  motherboard_id: number | null;
  gpu_id: number | null;
  ram_id: number | null;
  ssd_id: number | null;
  psu_id: number | null;
  case_id: number | null;
  cooler_id: number | null;
  monitor_id: number | null;
  total_price_egp: number;
  estimated_wattage: number;
  compatibility_status: string;
  compatibility_warnings: unknown[];
  created_at: string;
}

interface AuditLog {
  id: number;
  user_id: number | null;
  user_email: string;
  action_type: string;
  target_entity: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

interface CustomerAccount {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  password_hash: string;
  default_governorate: string | null;
  default_address: string | null;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

// Runtime catalog & state (synced with PostgreSQL when DATABASE_URL is active)
const store = {
  products: SEED_PRODUCTS.map((p) => ({ ...p })),
  orders: [] as OrderRecord[],
  builds: [] as BuildRecord[],
  users: [] as StaffUser[],
  customers: [] as CustomerAccount[],
  chatRooms: [] as ChatRoom[],
  chatMessages: [] as ChatMessage[],
  logs: [] as AuditLog[],
};

const DEFAULT_ADMIN_EMAIL = 'youseftawfi454@gmail.com';
const DEFAULT_ADMIN_NAME = 'Yousef Tawfik';
const DEFAULT_ADMIN_PASSWORD_HASH = '$2b$10$e3fQii1ULNeeqxdcmcjoQu3RP8TjAICqqnIkT5FteeXNA17666bw.';

function addAuditLog(entry: Omit<AuditLog, 'id' | 'created_at'>) {
  store.logs.unshift({
    id: store.logs.length + 1,
    created_at: new Date().toISOString(),
    ...entry,
  });
}

async function ensurePrimaryAdmin(): Promise<void> {
  const adminEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const hasCustomPassword = envPassword.length >= 6;
  const passwordHash = hasCustomPassword
    ? await bcrypt.hash(envPassword, 12)
    : DEFAULT_ADMIN_PASSWORD_HASH;

  if (pgPool) {
    try {
      await pgPool.query('SELECT 1');
      const sql = hasCustomPassword
        ? `INSERT INTO users (full_name, email, password_hash, role, is_active)
           VALUES ($1, $2, $3, 'full_admin', TRUE)
           ON CONFLICT (email) DO UPDATE SET
             role = 'full_admin',
             is_active = TRUE,
             password_hash = EXCLUDED.password_hash,
             failed_login_attempts = 0,
             locked_until = NULL
           RETURNING id, full_name, email, password_hash, role, is_active, last_login_at, created_at`
        : `INSERT INTO users (full_name, email, password_hash, role, is_active)
           VALUES ($1, $2, $3, 'full_admin', TRUE)
           ON CONFLICT (email) DO UPDATE SET
             role = 'full_admin',
             is_active = TRUE,
             failed_login_attempts = 0,
             locked_until = NULL
           RETURNING id, full_name, email, password_hash, role, is_active, last_login_at, created_at`;
      await pgPool.query(sql, [DEFAULT_ADMIN_NAME, adminEmail, passwordHash]);

      const usersRes = await pgPool.query(
        'SELECT id, full_name, email, password_hash, role, is_active, failed_login_attempts, locked_until, last_login_at, created_at FROM users ORDER BY id ASC'
      );
      store.users = usersRes.rows.map((u) => ({
        id: Number(u.id),
        full_name: String(u.full_name),
        email: String(u.email).trim().toLowerCase(),
        password_hash: String(u.password_hash),
        role: u.role as StaffRole,
        is_active: Boolean(u.is_active),
        failed_login_attempts: Number(u.failed_login_attempts || 0),
        locked_until: u.locked_until ? new Date(u.locked_until).getTime() : null,
        last_login_at: u.last_login_at ? new Date(u.last_login_at).toISOString() : null,
        created_at: u.created_at ? new Date(u.created_at).toISOString() : new Date().toISOString(),
      }));
      console.log(`[DB] PostgreSQL primary Full Admin verified: ${adminEmail}`);
      return;
    } catch (err) {
      console.error('[DB Startup Init Warning]', (err as Error).message);
    }
  }

  const existing = store.users.find((u) => u.email.toLowerCase() === adminEmail);
  if (existing) {
    existing.role = 'full_admin';
    existing.is_active = true;
    existing.failed_login_attempts = 0;
    existing.locked_until = null;
    if (hasCustomPassword) {
      existing.password_hash = passwordHash;
    }
  } else {
    store.users.unshift({
      id: Math.max(0, ...store.users.map((u) => u.id)) + 1,
      full_name: DEFAULT_ADMIN_NAME,
      email: adminEmail,
      password_hash: passwordHash,
      role: 'full_admin',
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      last_login_at: null,
      created_at: new Date().toISOString(),
    });
  }
  console.log(`[PC ZONE EGYPT] Primary Full Admin verified: ${adminEmail}`);
}

// Multer setup with strict whitelist & magic-byte validation
const BLOCKED_EXTS = new Set(['.php', '.js', '.mjs', '.cjs', '.exe', '.html', '.htm', '.sh', '.bat', '.svg']);

function makeUploader(allowedExts: string[]) {
  const allowedMimes = new Set(['image/jpeg', 'image/png']);
  if (allowedExts.includes('.webp')) allowedMimes.add('image/webp');

  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        cb(null, `${crypto.randomUUID()}${allowedExts.includes(ext) ? ext : '.png'}`);
      },
    }),
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (BLOCKED_EXTS.has(ext) || !allowedExts.includes(ext) || !allowedMimes.has(file.mimetype)) {
        return cb(new Error(`Invalid file type. Allowed: ${allowedExts.join(', ')}`));
      }
      cb(null, true);
    },
    limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  });
}

const uploadReceipt = makeUploader(['.jpg', '.jpeg', '.png']);
const uploadChatImg = makeUploader(['.jpg', '.jpeg', '.png', '.webp']);

function verifyMagicBytes(allowWebp: boolean) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!req.file) return next();
    const resolved = path.resolve(req.file.path);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload path' });
    }
    try {
      const fd = fs.openSync(resolved, 'r');
      const buf = Buffer.alloc(12);
      fs.readSync(fd, buf, 0, 12, 0);
      fs.closeSync(fd);

      const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      const isPng =
        buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
        buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
      const isWebp = allowWebp && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';

      if (!isJpeg && !isPng && !isWebp) {
        fs.unlinkSync(resolved);
        return res.status(400).json({ error: 'File content failed magic-byte image verification' });
      }
      next();
    } catch {
      if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
      return res.status(400).json({ error: 'Could not validate image file' });
    }
  };
}

interface AuthedRequest extends express.Request {
  staffUser?: { id: number; email: string; full_name: string; role: StaffRole };
  staffToken?: string;
}

interface CustomerRequest extends express.Request {
  customerUser?: CustomerAccount;
  customerToken?: string;
}

function getAuthCookieOptions(req: express.Request, maxAgeMs = 24 * 60 * 60 * 1000): express.CookieOptions & { partitioned?: boolean } {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const isHttps = Boolean(req.secure || proto === 'https');
  const opts: express.CookieOptions & { partitioned?: boolean } = {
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

function extractStaffToken(req: express.Request): string | null {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookieToken = req.cookies?.pcz_admin_token;
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }
  return null;
}

function extractCustomerToken(req: express.Request): string | null {
  const customAuth = req.headers['x-customer-authorization'];
  if (typeof customAuth === 'string' && customAuth.startsWith('Bearer ')) {
    return customAuth.slice(7).trim();
  }
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookieToken = req.cookies?.pcz_customer_token;
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }
  return null;
}

function signCustomerToken(c: CustomerAccount): string {
  return jwt.sign(
    {
      sub: c.id,
      email: c.email,
      phone: c.phone,
      fullName: c.full_name,
      role: 'customer',
      scope: 'customer',
    },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
}

function formatCustomerDto(c: CustomerAccount) {
  return {
    id: c.id,
    fullName: c.full_name,
    phone: c.phone,
    email: c.email,
    defaultGovernorate: c.default_governorate,
    defaultAddress: c.default_address,
    createdAt: c.created_at,
  };
}

function resolveOptionalCustomer(req: express.Request): CustomerAccount | null {
  const token = extractCustomerToken(req);
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      email: string;
      role: string;
      scope?: string;
    };
    if (decoded.scope !== 'customer' || decoded.role !== 'customer') return null;
    const found = store.customers.find(
      (c) => c.id === decoded.sub || c.email.toLowerCase() === String(decoded.email || '').toLowerCase()
    );
    if (!found || !found.is_active) return null;
    return found;
  } catch {
    return null;
  }
}

function verifyCustomerToken(req: CustomerRequest, res: express.Response, next: express.NextFunction) {
  const token = extractCustomerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Customer authentication required' });
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      email: string;
      role: string;
      scope?: string;
    };
    if (decoded.scope !== 'customer' || decoded.role !== 'customer') {
      return res.status(403).json({ error: 'Invalid customer session scope' });
    }
    const found = store.customers.find(
      (c) => c.id === decoded.sub || c.email.toLowerCase() === String(decoded.email || '').toLowerCase()
    );
    if (!found || !found.is_active) {
      return res.status(401).json({ error: 'Customer account is inactive or not found' });
    }
    req.customerUser = found;
    req.customerToken = token;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired customer session' });
  }
}

function verifyStaffToken(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
  const token = extractStaffToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      email: string;
      fullName: string;
      role: StaffRole | 'customer';
      scope?: string;
    };
    if (decoded.scope === 'customer' || decoded.role === 'customer') {
      return res.status(403).json({ error: 'Staff credentials required' });
    }
    const found = store.users.find((u) => u.id === decoded.sub || u.email.toLowerCase() === String(decoded.email || '').toLowerCase());
    if (!found || !found.is_active) {
      return res.status(401).json({ error: 'Account is inactive or not found' });
    }
    req.staffUser = {
      id: found.id,
      email: found.email,
      full_name: found.full_name,
      role: found.role,
    };
    req.staffToken = token;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

function requireStaffRoles(...roles: StaffRole[]) {
  return (req: AuthedRequest, res: express.Response, next: express.NextFunction) => {
    if (!req.staffUser || !roles.includes(req.staffUser.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

async function startServer() {
  await ensurePrimaryAdmin();

  const app = express();
  const httpServer = http.createServer(app);

  const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (process.env.APP_URL) {
    allowedOrigins.push(process.env.APP_URL.trim());
  }

  const io = new SocketIOServer(httpServer, {
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
      try {
        if (expectedHost && new URL(origin).host.toLowerCase() === expectedHost) {
          return callback(null, true);
        }
      } catch {
        // ignore invalid origin
      }
      return callback('Origin not allowed', false);
    },
  });

  app.set('trust proxy', 1);
  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
    let isAllowed = !origin;
    if (origin) {
      if (allowedOrigins.includes(origin)) {
        isAllowed = true;
      } else if (expectedHost) {
        try {
          isAllowed = new URL(origin).host.toLowerCase() === expectedHost;
        } catch {
          isAllowed = false;
        }
      }
    }
    if (origin && isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Customer-Authorization,X-CSRF-Token,X-Requested-With');
    }
    if (req.method === 'OPTIONS') {
      return isAllowed ? res.sendStatus(204) : res.sendStatus(403);
    }
    next();
  });
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.use('/api', (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && (req.cookies?.pcz_admin_token || req.cookies?.pcz_customer_token)) {
      const origin = req.headers.origin;
      const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
      let originMatches = false;
      if (origin && expectedHost) {
        try {
          originMatches = new URL(origin).host.toLowerCase() === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      const hasCustomHeader = Boolean(req.headers['x-requested-with'] || req.headers['x-csrf-token']);
      if (!originMatches && !hasCustomHeader) {
        return res.status(403).json({ error: 'Cross-site request blocked' });
      }
    }
    next();
  });

  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(UPLOADS_DIR)
  );

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    skipSuccessfulRequests: true,
    message: { error: 'Too many failed login attempts. Try again in 15 minutes.' },
  });

  // Config & CSRF endpoints
  app.get('/api/config/payment', (_req, res) => {
    res.json({
      instapayNumber: process.env.INSTAPAY_NUMBER || '01000000000',
      instapayName: process.env.INSTAPAY_NAME || 'PC ZONE EGYPT',
      methods: ['cod', 'instapay'],
    });
  });

  app.get('/api/config/shipping', (_req, res) => {
    res.json({ governorates: EGYPT_GOVERNORATES });
  });

  app.get('/api/config/csrf', (req, res) => {
    const nonce = crypto.randomBytes(20).toString('hex');
    const sig = crypto.createHmac('sha256', getCsrfSecret()).update(nonce).digest('hex');
    const token = `${nonce}.${sig}`;
    res.cookie('pcz_csrf', token, getAuthCookieOptions(req, 24 * 60 * 60 * 1000));
    res.json({ csrfToken: token });
  });

  app.get('/api/health', async (_req, res) => {
    if (pgPool) {
      try {
        await pgPool.query('SELECT 1');
        return res.json({ status: 'ok', database: 'postgresql' });
      } catch {
        return res.json({ status: 'ok', database: 'runtime-fallback' });
      }
    }
    res.json({ status: 'ok', database: 'runtime-store' });
  });

  // Categories
  app.get('/api/categories', (_req, res) => {
    const categories = SEED_CATEGORIES.map((c) => ({
      ...c,
      product_count: store.products.filter((p) => p.category_id === c.id).length,
    }));
    res.json({ categories });
  });

  // Products
  app.get('/api/products', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || 'all').trim();
    const brand = String(req.query.brand || '').trim();
    const minPrice = Number(req.query.minPrice);
    const maxPrice = Number(req.query.maxPrice);
    const sort = String(req.query.sort || 'featured');

    let list = [...store.products];
    if (search) {
      list = list.filter(
        (p) =>
          p.name_ar.toLowerCase().includes(search) ||
          p.name_en.toLowerCase().includes(search) ||
          p.brand.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search)
      );
    }
    if (category && category !== 'all') {
      list = list.filter((p) => p.category_slug === category || String(p.category_id) === category);
    }
    if (brand) {
      const brandSet = new Set(brand.split(',').map((b) => b.trim()));
      list = list.filter((p) => brandSet.has(p.brand));
    }
    if (!Number.isNaN(minPrice) && req.query.minPrice !== '') {
      list = list.filter((p) => p.price_egp >= minPrice);
    }
    if (!Number.isNaN(maxPrice) && req.query.maxPrice !== '') {
      list = list.filter((p) => p.price_egp <= maxPrice);
    }

    if (sort === 'price_asc') list.sort((a, b) => a.price_egp - b.price_egp);
    else if (sort === 'price_desc') list.sort((a, b) => b.price_egp - a.price_egp);
    else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);

    res.json({ products: list });
  });

  app.get('/api/products/:id', (req, res) => {
    const param = req.params.id;
    const found = store.products.find((p) => String(p.id) === param || p.slug === param);
    if (!found) return res.status(404).json({ error: 'Product not found' });
    res.json({ product: found });
  });

  app.post('/api/products/compare', (req, res) => {
    const ids: number[] = Array.isArray(req.body?.productIds)
      ? req.body.productIds.map((v: unknown) => Number(v))
      : [];
    if (ids.length < 2 || ids.length > 3) {
      return res.status(400).json({ error: 'Select 2 or 3 products to compare' });
    }
    const items = ids
      .map((id: number) => store.products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .map((p: Product) => {
        const avg = Math.round((p.gaming_score + p.productivity_score + p.rendering_score) / 3);
        const valueRatio = Number((avg / (p.price_egp / 1000)).toFixed(2));
        return { ...p, average_score: avg, value_ratio: valueRatio };
      });

    if (items.length < 2) return res.status(404).json({ error: 'Products not found' });
    const overallWinner = items.reduce((a, b) => (b.average_score > a.average_score ? b : a));
    const bestValue = items.reduce((a, b) => (b.value_ratio > a.value_ratio ? b : a));

    res.json({
      products: items,
      overallWinnerId: overallWinner.id,
      bestValueId: bestValue.id,
    });
  });

  app.put('/api/products/:id', verifyStaffToken, requireStaffRoles('full_admin'), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const product = store.products.find((p) => p.id === id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    if (req.body.price_egp !== undefined) product.price_egp = Math.max(0, Number(req.body.price_egp));
    if (req.body.stock !== undefined) product.stock = Math.max(0, parseInt(req.body.stock, 10));
    if (req.body.name_ar) product.name_ar = escapeHtml(String(req.body.name_ar));
    if (req.body.name_en) product.name_en = escapeHtml(String(req.body.name_en));

    addAuditLog({
      user_id: req.staffUser!.id,
      user_email: req.staffUser!.email,
      action_type: 'PRODUCT_UPDATE',
      target_entity: 'products',
      target_id: String(id),
      details: { price_egp: product.price_egp, stock: product.stock },
    });

    res.json({ product });
  });

  app.post('/api/products', verifyStaffToken, requireStaffRoles('full_admin'), (req: AuthedRequest, res) => {
    const { category_id = 1, name_ar, name_en, brand = 'ASUS', price_egp, stock = 10, warranty_months = 24 } = req.body || {};
    if (!name_ar || !name_en || !price_egp) {
      return res.status(400).json({ error: 'Missing required product fields' });
    }
    const cat = SEED_CATEGORIES.find((c) => c.id === Number(category_id)) || SEED_CATEGORIES[0];
    const nextId = Math.max(0, ...store.products.map((p) => p.id)) + 1;
    const newProd: Product = {
      id: nextId,
      category_id: cat.id,
      category_slug: cat.slug,
      category_name_ar: cat.name_ar,
      category_name_en: cat.name_en,
      sku: `PCZ-NEW-${nextId}`,
      slug: `product-${nextId}`,
      name_ar: escapeHtml(String(name_ar)),
      name_en: escapeHtml(String(name_en)),
      brand: escapeHtml(String(brand)),
      price_egp: Number(price_egp),
      old_price_egp: null,
      stock: Number(stock),
      warranty_months: Number(warranty_months),
      branch_availability_ar: 'متوفر في فرع وسط البلد',
      branch_availability_en: 'Available at Downtown Branch',
      delivery_estimate_ar: 'الشحن خلال 24-48 ساعة',
      delivery_estimate_en: 'Delivery in 24-48 hours',
      image_url: '/src/assets/images/hero_custom_pc_rig_1796339387615.jpg',
      specs: { warranty: `${warranty_months} Months` },
      rating: 4.8,
      reviews_count: 1,
      is_featured: false,
      is_flash_deal: false,
      gaming_score: 80,
      productivity_score: 80,
      rendering_score: 75,
    };
    store.products.unshift(newProd);

    addAuditLog({
      user_id: req.staffUser!.id,
      user_email: req.staffUser!.email,
      action_type: 'PRODUCT_CREATE',
      target_entity: 'products',
      target_id: String(nextId),
      details: { name_en: newProd.name_en, price_egp: newProd.price_egp },
    });

    res.status(201).json({ product: newProd });
  });

  // Benchmarks
  app.get('/api/benchmarks/:product_id', (req, res) => {
    const product = store.products.find((p) => p.id === Number(req.params.product_id));
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({
      benchmark: {
        product_id: product.id,
        gaming_score: product.gaming_score,
        productivity_score: product.productivity_score,
        rendering_score: product.rendering_score,
      },
    });
  });

  app.put('/api/benchmarks/:product_id', verifyStaffToken, requireStaffRoles('full_admin'), (req: AuthedRequest, res) => {
    const id = Number(req.params.product_id);
    const product = store.products.find((p) => p.id === id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
    product.gaming_score = clamp(Number(req.body.gaming_score ?? product.gaming_score));
    product.productivity_score = clamp(Number(req.body.productivity_score ?? product.productivity_score));
    product.rendering_score = clamp(Number(req.body.rendering_score ?? product.rendering_score));

    addAuditLog({
      user_id: req.staffUser!.id,
      user_email: req.staffUser!.email,
      action_type: 'BENCHMARK_UPDATE',
      target_entity: 'product_benchmarks',
      target_id: String(id),
      details: {
        gaming_score: product.gaming_score,
        productivity_score: product.productivity_score,
        rendering_score: product.rendering_score,
      },
    });

    res.json({
      benchmark: {
        product_id: id,
        gaming_score: product.gaming_score,
        productivity_score: product.productivity_score,
        rendering_score: product.rendering_score,
      },
    });
  });

  // PC Parts & Builds
  app.get('/api/pc-parts', (_req, res) => {
    const grouped: Record<string, typeof SEED_PC_PARTS> = {};
    for (const part of SEED_PC_PARTS) {
      if (!grouped[part.part_type]) grouped[part.part_type] = [];
      grouped[part.part_type].push(part);
    }
    res.json({ parts: SEED_PC_PARTS, grouped });
  });

  app.post('/api/builds', (req, res) => {
    const body = req.body || {};
    const slots = ['cpu_id', 'motherboard_id', 'gpu_id', 'ram_id', 'ssd_id', 'psu_id', 'case_id', 'cooler_id', 'monitor_id'];
    const selectedIds = slots.map((k) => Number(body[k])).filter((n) => Number.isInteger(n) && n > 0);
    if (selectedIds.length === 0) return res.status(400).json({ error: 'Select at least one component' });

    const partsById = new Map(SEED_PC_PARTS.map((p) => [p.id, p]));
    let totalPrice = 0;
    let estimatedWattage = 0;
    for (const id of selectedIds) {
      const part = partsById.get(id);
      if (!part) continue;
      totalPrice += part.price_egp;
      if (part.part_type !== 'psu' && part.part_type !== 'monitor') {
        estimatedWattage += part.wattage;
      }
    }
    if (estimatedWattage > 0) estimatedWattage += 35;

    const shareCode = `PCZ-BLD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const build: BuildRecord = {
      id: store.builds.length + 1,
      share_code: shareCode,
      build_name: escapeHtml(String(body.build_name || 'Custom PC ZONE Build')),
      cpu_id: body.cpu_id || null,
      motherboard_id: body.motherboard_id || null,
      gpu_id: body.gpu_id || null,
      ram_id: body.ram_id || null,
      ssd_id: body.ssd_id || null,
      psu_id: body.psu_id || null,
      case_id: body.case_id || null,
      cooler_id: body.cooler_id || null,
      monitor_id: body.monitor_id || null,
      total_price_egp: totalPrice,
      estimated_wattage: estimatedWattage,
      compatibility_status: 'compatible',
      compatibility_warnings: [],
      created_at: new Date().toISOString(),
    };
    store.builds.push(build);
    res.status(201).json({ build });
  });

  app.get('/api/builds/:id', (req, res) => {
    const param = req.params.id;
    const found = store.builds.find((b) => String(b.id) === param || b.share_code === param);
    if (!found) return res.status(404).json({ error: 'Build not found' });
    res.json({ build: found });
  });

  // Orders (COD & InstaPay)
  app.post(
    '/api/orders',
    (req, res, next) => {
      if ((req.headers['content-type'] || '').includes('multipart/form-data')) {
        return uploadReceipt.single('receipt')(req, res, (err) => {
          if (err) return res.status(400).json({ error: err.message });
          next();
        });
      }
      next();
    },
    verifyMagicBytes(false),
    (req, res) => {
      const cleanup = () => {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      };

      const { customer_name, customer_phone, governorate, address_details, payment_method, instapay_reference = '' } = req.body || {};
      let rawItems = req.body?.items;
      if (typeof rawItems === 'string') {
        try {
          rawItems = JSON.parse(rawItems);
        } catch {
          rawItems = [];
        }
      }
      const items = Array.isArray(rawItems) ? rawItems : [];

      if (!customer_name || String(customer_name).trim().length < 2) {
        cleanup();
        return res.status(400).json({ error: 'Customer name is required' });
      }
      if (!/^01[0125][0-9]{8}$/.test(String(customer_phone || '').trim())) {
        cleanup();
        return res.status(400).json({ error: 'Valid Egyptian mobile number (010/011/012/015) is required' });
      }
      const gov = EGYPT_GOVERNORATES.find(
        (g) => g.id === governorate || g.name_ar === governorate || g.name_en === governorate
      );
      if (!gov) {
        cleanup();
        return res.status(400).json({ error: 'Valid Egyptian governorate is required' });
      }
      if (!address_details || String(address_details).trim().length < 5) {
        cleanup();
        return res.status(400).json({ error: 'Detailed shipping address is required' });
      }
      if (!['cod', 'instapay'].includes(payment_method)) {
        cleanup();
        return res.status(400).json({ error: 'Payment method must be cod or instapay' });
      }
      if (payment_method === 'instapay' && !req.file) {
        return res.status(400).json({ error: 'InstaPay transfer receipt (.jpg / .png) is required' });
      }
      if (items.length === 0) {
        cleanup();
        return res.status(400).json({ error: 'Cart is empty' });
      }

      let subtotal = 0;
      const resolvedItems: NonNullable<OrderRecord['items']> = [];
      for (const item of items) {
        const prod = store.products.find((p) => p.id === Number(item.product_id));
        const qty = Math.max(1, Math.min(20, parseInt(item.quantity, 10) || 1));
        if (!prod) {
          cleanup();
          return res.status(400).json({ error: 'Invalid product in order' });
        }
        if (prod.stock < qty) {
          cleanup();
          return res.status(400).json({ error: `Insufficient stock for ${prod.name_en}` });
        }
        prod.stock -= qty;
        const lineTotal = prod.price_egp * qty;
        subtotal += lineTotal;
        resolvedItems.push({
          item_name_ar: prod.name_ar,
          item_name_en: prod.name_en,
          unit_price_egp: prod.price_egp,
          quantity: qty,
          line_total_egp: lineTotal,
        });
      }

      const shippingFee = gov.shipping_egp;
      const total = subtotal + shippingFee;
      const loggedCustomer = resolveOptionalCustomer(req);
      const order: OrderRecord = {
        id: store.orders.length + 1,
        order_number: `PCZ-2026-${crypto.randomInt(1000, 9999)}`,
        customer_id: loggedCustomer ? loggedCustomer.id : null,
        customer_name: escapeHtml(String(customer_name).trim()),
        customer_phone: escapeHtml(String(customer_phone).trim()),
        customer_email: loggedCustomer
          ? loggedCustomer.email
          : req.body?.customer_email
          ? String(req.body.customer_email).trim().toLowerCase()
          : null,
        governorate: gov.name_ar,
        address_details: escapeHtml(String(address_details).trim()),
        shipping_fee_egp: shippingFee,
        subtotal_egp: subtotal,
        total_egp: total,
        payment_method,
        payment_status:
          payment_method === 'cod'
            ? 'الدفع عند الاستلام - بانتظار التوصيل'
            : 'InstaPay - بانتظار تأكيد التحويل',
        order_status: 'جديد',
        instapay_reference: instapay_reference ? escapeHtml(String(instapay_reference).trim()) : null,
        instapay_receipt_path: req.file ? `/uploads/${path.basename(req.file.path)}` : null,
        created_at: new Date().toISOString(),
        items: resolvedItems,
      };
      store.orders.unshift(order);
      res.status(201).json({ order, items: resolvedItems });
    }
  );

  app.get('/api/orders', verifyStaffToken, requireStaffRoles('full_admin', 'sales', 'support'), (_req, res) => {
    const orders = store.orders.map((o) => {
      const matched = store.orders.filter(
        (other) =>
          (o.customer_id && other.customer_id === o.customer_id) ||
          (o.customer_phone && other.customer_phone === o.customer_phone) ||
          (o.customer_email && other.customer_email && o.customer_email.toLowerCase() === other.customer_email.toLowerCase())
      );
      return {
        ...o,
        customer_order_count: matched.length,
        is_returning_customer: matched.length > 1,
      };
    });
    res.json({ orders });
  });

  app.get('/api/orders/customer-history', verifyStaffToken, requireStaffRoles('full_admin', 'sales', 'support'), (req, res) => {
    const customerId = req.query.customerId ? Number(req.query.customerId) : null;
    const phone = req.query.phone ? String(req.query.phone).trim() : '';
    const email = req.query.email ? String(req.query.email).trim().toLowerCase() : '';
    if (!customerId && !phone && !email) {
      return res.status(400).json({ error: 'Provide customerId, phone, or email' });
    }
    const orders = store.orders.filter(
      (o) =>
        (customerId && o.customer_id === customerId) ||
        (phone && o.customer_phone === phone) ||
        (email && o.customer_email && o.customer_email.toLowerCase() === email)
    );
    res.json({ orders });
  });

  app.patch('/api/orders/:id/status', verifyStaffToken, requireStaffRoles('full_admin', 'sales'), (req: AuthedRequest, res) => {
    const order = store.orders.find((o) => o.id === Number(req.params.id));
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const { order_status, instapay_action } = req.body || {};
    if (instapay_action === 'approve') {
      order.payment_status = 'InstaPay - تم تأكيد التحويل';
      order.order_status = order_status || 'بيتجهز';
    } else if (instapay_action === 'reject') {
      order.payment_status = 'InstaPay - تم رفض التحويل';
      order.order_status = 'ملغي';
    } else if (order_status) {
      order.order_status = order_status;
    }

    addAuditLog({
      user_id: req.staffUser!.id,
      user_email: req.staffUser!.email,
      action_type: instapay_action ? `INSTAPAY_${String(instapay_action).toUpperCase()}` : 'ORDER_STATUS_UPDATE',
      target_entity: 'orders',
      target_id: String(order.id),
      details: { order_status: order.order_status, payment_status: order.payment_status },
    });

    res.json({ order });
  });

  // Auth (Auto-seeded Full Admin + bcrypt login + 24h HttpOnly JWT session validation)
  app.get('/api/auth/bootstrap-status', (_req, res) => {
    res.json({ needsSetup: store.users.length === 0 });
  });

  app.post('/api/auth/bootstrap', async (req, res) => {
    if (store.users.length > 0) {
      return res.status(403).json({ error: 'Admin account already initialized' });
    }
    const { full_name, email, password } = req.body || {};
    if (!full_name || !email || !password || String(password).length < 8) {
      return res.status(400).json({ error: 'Valid name, email, and password (8+ chars) required' });
    }
    const passwordHash = await bcrypt.hash(String(password), 10);
    const admin: StaffUser = {
      id: 1,
      full_name: escapeHtml(String(full_name).trim()),
      email: String(email).trim().toLowerCase(),
      password_hash: passwordHash,
      role: 'full_admin',
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      last_login_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    store.users.push(admin);
    const token = jwt.sign(
      { sub: admin.id, email: admin.email, role: admin.role, fullName: admin.full_name },
      getJwtSecret(),
      { expiresIn: '24h' }
    );
    res.cookie('pcz_admin_token', token, getAuthCookieOptions(req, 24 * 60 * 60 * 1000));
    addAuditLog({
      user_id: admin.id,
      user_email: admin.email,
      action_type: 'ADMIN_BOOTSTRAP',
      target_entity: 'users',
      target_id: '1',
      details: { role: 'full_admin' },
    });
    res.status(201).json({
      token,
      user: { id: admin.id, fullName: admin.full_name, email: admin.email, role: admin.role },
    });
  });

  app.post('/api/auth/login', loginLimiter, async (req, res) => {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (!user.is_active) return res.status(403).json({ error: 'Account suspended' });
    if (user.locked_until && user.locked_until > Date.now()) {
      return res.status(429).json({ error: 'Account locked for 15 minutes after 5 failed attempts' });
    }

    const ok = await bcrypt.compare(String(password || ''), user.password_hash);
    if (!ok) {
      user.failed_login_attempts += 1;
      if (user.failed_login_attempts >= 5) {
        user.failed_login_attempts = 0;
        user.locked_until = Date.now() + 15 * 60 * 1000;
      }
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    user.failed_login_attempts = 0;
    user.locked_until = null;
    user.last_login_at = new Date().toISOString();
    if (pgPool) {
      pgPool.query(
        'UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW() WHERE id = $1',
        [user.id]
      ).catch(() => {});
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role, fullName: user.full_name },
      getJwtSecret(),
      { expiresIn: '24h' }
    );
    res.cookie('pcz_admin_token', token, getAuthCookieOptions(req, 24 * 60 * 60 * 1000));

    addAuditLog({
      user_id: user.id,
      user_email: user.email,
      action_type: 'STAFF_LOGIN',
      target_entity: 'users',
      target_id: String(user.id),
      details: {},
    });

    res.json({
      token,
      user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role },
    });
  });

  app.get('/api/auth/me', verifyStaffToken, (req: AuthedRequest, res) => {
    res.json({
      token: req.staffToken,
      user: {
        id: req.staffUser!.id,
        fullName: req.staffUser!.full_name,
        email: req.staffUser!.email,
        role: req.staffUser!.role,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('pcz_admin_token', getAuthCookieOptions(req, 0));
    res.json({ ok: true });
  });

  // Staff & Audit Logs
  app.get('/api/staff', verifyStaffToken, requireStaffRoles('full_admin'), (_req, res) => {
    res.json({
      staff: store.users.map(({ password_hash: _ph, ...rest }) => rest),
    });
  });

  app.post('/api/staff', verifyStaffToken, requireStaffRoles('full_admin'), async (req: AuthedRequest, res) => {
    const { full_name, email, password, role } = req.body || {};
    if (!full_name || !email || !password || String(password).length < 8 || !['full_admin', 'sales', 'support'].includes(role)) {
      return res.status(400).json({ error: 'Invalid staff member fields' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (store.users.some((u) => u.email === cleanEmail)) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const member: StaffUser = {
      id: store.users.length + 1,
      full_name: escapeHtml(String(full_name).trim()),
      email: cleanEmail,
      password_hash: await bcrypt.hash(String(password), 10),
      role,
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      last_login_at: null,
      created_at: new Date().toISOString(),
    };
    store.users.push(member);
    addAuditLog({
      user_id: req.staffUser!.id,
      user_email: req.staffUser!.email,
      action_type: 'STAFF_CREATE',
      target_entity: 'users',
      target_id: String(member.id),
      details: { email: member.email, role },
    });
    const { password_hash: _ph, ...safeMember } = member;
    res.status(201).json({ member: safeMember });
  });

  app.patch('/api/staff/:id', verifyStaffToken, requireStaffRoles('full_admin'), (req: AuthedRequest, res) => {
    const target = store.users.find((u) => u.id === Number(req.params.id));
    if (!target) return res.status(404).json({ error: 'Staff member not found' });
    if (req.body.role && ['full_admin', 'sales', 'support'].includes(req.body.role)) target.role = req.body.role;
    if (typeof req.body.is_active === 'boolean') target.is_active = req.body.is_active;

    addAuditLog({
      user_id: req.staffUser!.id,
      user_email: req.staffUser!.email,
      action_type: 'STAFF_UPDATE',
      target_entity: 'users',
      target_id: String(target.id),
      details: { role: target.role, is_active: target.is_active },
    });
    const { password_hash: _ph, ...safeMember } = target;
    res.json({ member: safeMember });
  });

  app.get('/api/staff/logs', verifyStaffToken, requireStaffRoles('full_admin'), (_req, res) => {
    res.json({ logs: store.logs });
  });

  // Customer Auth & Order History (Strictly separate from Staff/Admin)
  app.post('/api/auth/customer/register', loginLimiter, async (req, res) => {
    const { full_name, phone, email, password, default_governorate, default_address } = req.body || {};
    const cleanName = escapeHtml(String(full_name || '').trim()).slice(0, 120);
    const cleanPhone = String(phone || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPass = String(password || '');

    if (cleanName.length < 2 || !/^01[0125][0-9]{8}$/.test(cleanPhone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || rawPass.length < 6) {
      return res.status(400).json({
        error: 'Please enter a valid name, Egyptian mobile (010/011/012/015), email, and password (6+ chars)',
      });
    }

    if (store.customers.some((c) => c.email.toLowerCase() === cleanEmail || c.phone === cleanPhone)) {
      return res.status(409).json({ error: 'An account with this email or mobile number already exists' });
    }

    const passwordHash = await bcrypt.hash(rawPass, 12);
    const customer: CustomerAccount = {
      id: Math.max(0, ...store.customers.map((c) => c.id)) + 1,
      full_name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      password_hash: passwordHash,
      default_governorate: default_governorate ? escapeHtml(String(default_governorate).trim().slice(0, 80)) : null,
      default_address: default_address ? escapeHtml(String(default_address).trim().slice(0, 400)) : null,
      is_active: true,
      last_login_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    store.customers.push(customer);

    // Link existing guest orders & chat rooms by mobile number
    for (const o of store.orders) {
      if (!o.customer_id && o.customer_phone === customer.phone) {
        o.customer_id = customer.id;
        o.customer_email = o.customer_email || customer.email;
      }
    }
    for (const r of store.chatRooms) {
      if (!r.customer_id && r.customer_phone === customer.phone) {
        r.customer_id = customer.id;
        r.customer_email = r.customer_email || customer.email;
      }
    }

    const token = signCustomerToken(customer);
    res.cookie('pcz_customer_token', token, getAuthCookieOptions(req, 24 * 60 * 60 * 1000));
    res.status(201).json({ token, customer: formatCustomerDto(customer) });
  });

  app.post('/api/auth/customer/login', loginLimiter, async (req, res) => {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim();
    const rawPass = String(req.body?.password || '');
    if (!identifier || !rawPass) {
      return res.status(400).json({ error: 'Email/mobile and password are required' });
    }
    const cleanId = identifier.toLowerCase();
    const customer = store.customers.find(
      (c) => c.email.toLowerCase() === cleanId || c.phone === identifier
    );
    if (!customer) return res.status(401).json({ error: 'Invalid credentials' });
    if (!customer.is_active) return res.status(403).json({ error: 'Customer account is inactive' });

    const ok = await bcrypt.compare(rawPass, customer.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    customer.last_login_at = new Date().toISOString();
    for (const r of store.chatRooms) {
      if (!r.customer_id && r.customer_phone === customer.phone) {
        r.customer_id = customer.id;
        r.customer_email = r.customer_email || customer.email;
      }
    }

    const token = signCustomerToken(customer);
    res.cookie('pcz_customer_token', token, getAuthCookieOptions(req, 24 * 60 * 60 * 1000));
    res.json({ token, customer: formatCustomerDto(customer) });
  });

  app.get('/api/auth/customer/me', verifyCustomerToken, (req: CustomerRequest, res) => {
    res.json({
      token: req.customerToken,
      customer: formatCustomerDto(req.customerUser!),
    });
  });

  app.post('/api/auth/customer/logout', (req, res) => {
    res.clearCookie('pcz_customer_token', getAuthCookieOptions(req, 0));
    res.json({ ok: true });
  });

  app.get('/api/customer/orders', verifyCustomerToken, (req: CustomerRequest, res) => {
    const c = req.customerUser!;
    const orders = store.orders.filter(
      (o) =>
        o.customer_id === c.id ||
        o.customer_phone === c.phone ||
        (o.customer_email && o.customer_email.toLowerCase() === c.email.toLowerCase())
    );
    res.json({ orders });
  });

  // Chat REST endpoints
  app.get('/api/chat', verifyStaffToken, requireStaffRoles('full_admin', 'support'), (_req, res) => {
    const rooms = store.chatRooms.map((r) => {
      const msgs = store.chatMessages.filter((m) => m.room_id === r.id);
      return {
        ...r,
        last_message: msgs[msgs.length - 1]?.message_text || '',
        unread_count: msgs.filter((m) => m.sender_type === 'customer' && !m.is_read).length,
      };
    });
    res.json({ rooms });
  });

  app.get('/api/chat/customer/history', verifyCustomerToken, (req: CustomerRequest, res) => {
    const cust = req.customerUser!;
    const room = store.chatRooms.find(
      (r) =>
        r.customer_id === cust.id ||
        r.customer_phone === cust.phone ||
        (r.customer_email && r.customer_email.toLowerCase() === cust.email.toLowerCase())
    );
    if (!room) {
      return res.json({ room: null, messages: [] });
    }
    if (!room.customer_id) {
      room.customer_id = cust.id;
      room.customer_email = room.customer_email || cust.email;
    }
    const messages = store.chatMessages.filter((m) => m.room_id === room.id);
    res.json({ room, messages });
  });

  app.get('/api/chat/:roomCode', (req, res) => {
    const room = store.chatRooms.find((r) => r.room_code === req.params.roomCode);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    const messages = store.chatMessages.filter((m) => m.room_id === room.id);
    res.json({ room, messages });
  });

  app.post(
    '/api/chat/upload',
    (req, res, next) => {
      uploadChatImg.single('attachment')(req, res, (err) => {
        if (err) return res.status(400).json({ error: err.message });
        next();
      });
    },
    verifyMagicBytes(true),
    (req, res) => {
      if (!req.file) return res.status(400).json({ error: 'No valid image uploaded' });
      res.status(201).json({ attachmentPath: `/uploads/${path.basename(req.file.path)}` });
    }
  );

  // Socket.io Real-Time Support Chat
  const onlineStaffSockets = new Map<string, { id: number; fullName: string; role: StaffRole }>();

  function parseSocketCookie(cookieHeader: string | undefined, name: string): string | null {
    if (!cookieHeader) return null;
    for (const part of cookieHeader.split(';')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      if (part.slice(0, idx).trim() === name) {
        return decodeURIComponent(part.slice(idx + 1).trim());
      }
    }
    return null;
  }

  io.on('connection', (socket) => {
    socket.on('staff:online', ({ token }) => {
      try {
        const decoded = jwt.verify(String(token || ''), getJwtSecret()) as unknown as {
          sub: number;
          fullName: string;
          role: StaffRole | 'customer';
          scope?: string;
        };
        if (decoded.scope !== 'customer' && ['full_admin', 'support', 'sales'].includes(decoded.role)) {
          onlineStaffSockets.set(socket.id, {
            id: decoded.sub,
            fullName: decoded.fullName,
            role: decoded.role as StaffRole,
          });
          socket.join('staff_lobby');
          io.emit('staff:presence', { onlineCount: onlineStaffSockets.size });
        }
      } catch {
        // Ignore invalid socket token
      }
    });

    socket.on('chat:restore', ({ token }: { token?: string } = {}) => {
      try {
        const resolvedToken = token || parseSocketCookie(socket.handshake.headers.cookie, 'pcz_customer_token');
        if (!resolvedToken) return;
        const decoded = jwt.verify(resolvedToken, getJwtSecret()) as unknown as {
          sub: number;
          email: string;
          role: string;
          scope?: string;
        };
        if (decoded.scope !== 'customer' || decoded.role !== 'customer') return;
        const cust = store.customers.find((c) => c.id === decoded.sub && c.is_active);
        if (!cust) return;

        let room = store.chatRooms.find(
          (r) =>
            r.customer_id === cust.id ||
            r.customer_phone === cust.phone ||
            (r.customer_email && r.customer_email.toLowerCase() === cust.email.toLowerCase())
        );

        if (!room) {
          room = {
            id: store.chatRooms.length + 1,
            room_code: `ROOM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
            customer_id: cust.id,
            customer_name: cust.full_name,
            customer_phone: cust.phone,
            customer_email: cust.email,
            status: 'open',
            last_message_at: new Date().toISOString(),
          };
          store.chatRooms.unshift(room);
          io.to('staff_lobby').emit('chat:new_room', room);
        } else if (!room.customer_id) {
          room.customer_id = cust.id;
          room.customer_email = room.customer_email || cust.email;
        }

        socket.join(`room:${room.room_code}`);
        const messages = store.chatMessages.filter((m) => m.room_id === room!.id);
        socket.emit('chat:joined', {
          room,
          messages,
          staffOnline: onlineStaffSockets.size > 0,
        });
      } catch {
        // ignore invalid token
      }
    });

    socket.on('chat:join', ({ customerName, customerPhone, roomCode, customerToken }) => {
      const safeName = escapeHtml(String(customerName || '').trim()).slice(0, 80);
      const safePhone = escapeHtml(String(customerPhone || '').trim()).slice(0, 20);
      if (!safeName || !safePhone) return;

      let linkedCust: CustomerAccount | undefined;
      const rawTok = customerToken || parseSocketCookie(socket.handshake.headers.cookie, 'pcz_customer_token');
      if (rawTok) {
        try {
          const decoded = jwt.verify(rawTok, getJwtSecret()) as unknown as { sub: number; role: string; scope?: string };
          if (decoded.scope === 'customer' && decoded.role === 'customer') {
            linkedCust = store.customers.find((c) => c.id === decoded.sub && c.is_active);
          }
        } catch {
          // ignore
        }
      }

      let room = roomCode ? store.chatRooms.find((r) => r.room_code === roomCode) : undefined;
      if (!room) {
        room = store.chatRooms.find((r) => r.customer_phone === safePhone);
      }
      if (!room) {
        room = {
          id: store.chatRooms.length + 1,
          room_code: `ROOM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          customer_id: linkedCust ? linkedCust.id : null,
          customer_name: safeName,
          customer_phone: safePhone,
          customer_email: linkedCust ? linkedCust.email : null,
          status: 'open',
          last_message_at: new Date().toISOString(),
        };
        store.chatRooms.unshift(room);
        io.to('staff_lobby').emit('chat:new_room', room);
      } else if (linkedCust && !room.customer_id) {
        room.customer_id = linkedCust.id;
        room.customer_email = room.customer_email || linkedCust.email;
      }

      socket.join(`room:${room.room_code}`);
      const messages = store.chatMessages.filter((m) => m.room_id === room!.id);
      socket.emit('chat:joined', {
        room,
        messages,
        staffOnline: onlineStaffSockets.size > 0,
      });
    });

    socket.on('staff:join_room', ({ roomCode }) => {
      if (!onlineStaffSockets.has(socket.id) || !roomCode) return;
      socket.join(`room:${roomCode}`);
      const room = store.chatRooms.find((r) => r.room_code === roomCode);
      if (room) {
        for (const m of store.chatMessages) {
          if (m.room_id === room.id && m.sender_type === 'customer') {
            m.is_read = true;
          }
        }
        io.to(`room:${roomCode}`).emit('chat:messages_read', { roomCode });
      }
    });

    socket.on('chat:typing', ({ roomCode, senderType, isTyping }) => {
      if (!roomCode) return;
      socket.to(`room:${roomCode}`).emit('chat:typing', {
        roomCode,
        senderType: senderType === 'staff' ? 'staff' : 'customer',
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('chat:message', ({ roomCode, messageText, attachmentPath = null, senderType = 'customer' }) => {
      const room = store.chatRooms.find((r) => r.room_code === roomCode);
      if (!room) return;
      const cleanText = escapeHtml(String(messageText || '').trim()).slice(0, 1500);
      if (!cleanText && !attachmentPath) return;

      const isStaff = senderType === 'staff' && onlineStaffSockets.has(socket.id);
      const staff = isStaff ? onlineStaffSockets.get(socket.id)! : null;

      const msg: ChatMessage = {
        id: store.chatMessages.length + 1,
        room_id: room.id,
        sender_type: isStaff ? 'staff' : 'customer',
        sender_name: isStaff ? staff!.fullName : room.customer_name,
        message_text: cleanText,
        attachment_path: attachmentPath || null,
        is_read: isStaff,
        created_at: new Date().toISOString(),
      };
      store.chatMessages.push(msg);
      room.last_message_at = msg.created_at;
      io.to(`room:${room.room_code}`).emit('chat:message', msg);
      io.to('staff_lobby').emit('chat:room_activity', { roomCode: room.room_code, message: msg });

      if (!isStaff && onlineStaffSockets.size === 0) {
        const autoReply: ChatMessage = {
          id: store.chatMessages.length + 1,
          room_id: room.id,
          sender_type: 'system',
          sender_name: 'PC ZONE Support',
          message_text: 'هنرد عليك في اقرب وقت',
          attachment_path: null,
          is_read: true,
          created_at: new Date().toISOString(),
        };
        store.chatMessages.push(autoReply);
        io.to(`room:${room.room_code}`).emit('chat:message', autoReply);
      }
    });

    socket.on('disconnect', () => {
      if (onlineStaffSockets.has(socket.id)) {
        onlineStaffSockets.delete(socket.id);
        io.emit('staff:presence', { onlineCount: onlineStaffSockets.size });
      }
    });
  });

  app.get('/api/logs', verifyStaffToken, requireStaffRoles('full_admin'), (_req, res) => {
    res.json({ logs: store.logs });
  });

  app.use('/assets/images', express.static(path.resolve(process.cwd(), 'src/assets/images')));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  if (process.env.NODE_ENV !== 'production') {
    process.env.DISABLE_HMR = process.env.DISABLE_HMR || 'true';
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`import "/@vite/env";
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => {
        lastInsertedStyle = undefined;
      }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== "." && url[0] !== "/")) return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
        allowedHosts: true,
        forwardConsole: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[PC ZONE EGYPT] Express + Socket.io + Vite running on port ${PORT}`);
  });
}

startServer();
