'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const db = require('./db');
const { getJwtSecret } = require('./middleware/auth');
const { apiRateLimiter } = require('./middleware/rateLimiter');
const { sanitizeInput, escapeHtml } = require('./middleware/sanitize');
const { csrfProtection } = require('./middleware/csrf');
const { UPLOADS_DIR } = require('./middleware/upload');

const { router: configRouter } = require('./routes/config');
const authRouter = require('./routes/auth');
const customerAuthRouter = require('./routes/customerAuth');
const customerRouter = require('./routes/customer');
const categoriesRouter = require('./routes/categories');
const productsRouter = require('./routes/products');
const benchmarksRouter = require('./routes/benchmarks');
const pcPartsRouter = require('./routes/pcParts');
const buildsRouter = require('./routes/builds');
const ordersRouter = require('./routes/orders');
const chatRouter = require('./routes/chat');
const staffRouter = require('./routes/staff');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT && process.env.PORT !== '8080' ? Number(process.env.PORT) : 3000;
const FRONTEND_DIR = path.resolve(__dirname, '../frontend');

const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return cb(null, true);
    }
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
};

const io = new Server(server, {
  cors: corsOptions,
});

app.set('trust proxy', 1);
app.use(
  helmet({
    frameguard: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", 'ws:', 'wss:'],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-origin' },
  })
);
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(sanitizeInput);
app.use('/api', apiRateLimiter);

// Serve uploaded receipts & chat images safely (no script execution)
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  },
  express.static(UPLOADS_DIR)
);

// Public read & CSRF bootstrap routes
app.use('/api/config', configRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/pc-parts', pcPartsRouter);
app.use('/api/auth/customer', customerAuthRouter);
app.use('/api/auth', authRouter);

// State-changing CSRF & Origin validation for API mutations (when cookie-backed session/CSRF is active)
app.use('/api', (req, res, next) => {
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    req.cookies &&
    (req.cookies.pcz_admin_token || req.cookies.pcz_customer_token)
  ) {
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
  if (req.cookies && req.cookies.pcz_csrf) {
    return csrfProtection(req, res, next);
  }
  next();
});

app.use('/api/customer', customerRouter);
app.use('/api/products', productsRouter);
app.use('/api/benchmarks', benchmarksRouter);
app.use('/api/builds', buildsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/chat', chatRouter);
app.use('/api/staff', staffRouter);

app.get('/api/logs', async (req, res, next) => {
  req.url = '/logs';
  staffRouter(req, res, next);
});

app.get('/api/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', database: db.isPreviewMode() ? 'preview-memory' : 'postgresql' });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'disconnected' });
  }
});

// Serve frontend static PWA files
app.use(express.static(FRONTEND_DIR));

app.get('/admin', (_req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'admin.html'));
});

// SPA virtual routes
app.get(['/catalog', '/builder', '/compare', '/cart'], (_req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

// API 404 handler
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Custom styled 404 page for unknown frontend routes
app.use((_req, res) => {
  res.status(404).sendFile(path.join(FRONTEND_DIR, '404.html'));
});

// Global Error Handler
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

// Socket.io Real-Time Support Chat with PostgreSQL Persistence
const onlineStaffSockets = new Map();

function parseSocketCookie(cookieHeader, name) {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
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
      if (!token) return;
      const decoded = jwt.verify(token, getJwtSecret());
      if (decoded.scope !== 'customer' && ['full_admin', 'support', 'sales'].includes(decoded.role)) {
        onlineStaffSockets.set(socket.id, {
          userId: decoded.sub,
          fullName: decoded.fullName,
          role: decoded.role,
        });
        socket.join('staff_lobby');
        io.emit('staff:presence', { onlineCount: onlineStaffSockets.size });
      }
    } catch {
      // Ignore invalid staff socket auth
    }
  });

  socket.on('chat:restore', async ({ token } = {}) => {
    try {
      const resolvedToken = token || parseSocketCookie(socket.handshake.headers.cookie, 'pcz_customer_token');
      if (!resolvedToken) return;
      const decoded = jwt.verify(resolvedToken, getJwtSecret());
      if (decoded.scope !== 'customer' || decoded.role !== 'customer') return;

      const custRes = await db.query(
        'SELECT id, full_name, phone, email, is_active FROM customers WHERE id = $1',
        [decoded.sub]
      );
      if (custRes.rows.length === 0 || !custRes.rows[0].is_active) return;
      const cust = custRes.rows[0];

      let roomRes = await db.query(
        `SELECT * FROM chat_rooms
         WHERE customer_id = $1 OR customer_phone = $2 OR (customer_email IS NOT NULL AND LOWER(customer_email) = LOWER($3))
         ORDER BY last_message_at DESC LIMIT 1`,
        [cust.id, cust.phone, cust.email]
      );

      let room;
      if (roomRes.rows.length > 0) {
        room = roomRes.rows[0];
        if (!room.customer_id) {
          await db.query(
            'UPDATE chat_rooms SET customer_id = $1, customer_email = COALESCE(customer_email, $2) WHERE id = $3',
            [cust.id, cust.email, room.id]
          );
          room.customer_id = cust.id;
        }
      } else {
        const code = `ROOM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const created = await db.query(
          `INSERT INTO chat_rooms (room_code, customer_id, customer_name, customer_phone, customer_email, status)
           VALUES ($1, $2, $3, $4, $5, 'open') RETURNING *`,
          [code, cust.id, cust.full_name, cust.phone, cust.email]
        );
        room = created.rows[0];
        io.to('staff_lobby').emit('chat:new_room', room);
      }

      socket.join(`room:${room.room_code}`);
      const history = await db.query(
        'SELECT * FROM chat_messages WHERE room_id = $1 ORDER BY created_at ASC',
        [room.id]
      );
      socket.emit('chat:joined', {
        room,
        messages: history.rows,
        staffOnline: onlineStaffSockets.size > 0,
      });
    } catch {
      // Ignore invalid customer restore
    }
  });

  socket.on('chat:join', async ({ customerName, customerPhone, roomCode, customerToken }) => {
    try {
      const safeName = escapeHtml(String(customerName || '').trim()).slice(0, 80);
      const safePhone = escapeHtml(String(customerPhone || '').trim()).slice(0, 20);
      if (!safeName || !safePhone) {
        return socket.emit('chat:error', { error: 'Name and mobile number are required' });
      }

      let linkedCustomer = null;
      const rawToken = customerToken || parseSocketCookie(socket.handshake.headers.cookie, 'pcz_customer_token');
      if (rawToken) {
        try {
          const decoded = jwt.verify(rawToken, getJwtSecret());
          if (decoded.scope === 'customer' && decoded.role === 'customer') {
            const cRes = await db.query('SELECT id, email FROM customers WHERE id = $1 AND is_active = TRUE', [decoded.sub]);
            if (cRes.rows.length > 0) linkedCustomer = cRes.rows[0];
          }
        } catch {
          // ignore
        }
      }

      let room;
      if (roomCode) {
        const existing = await db.query('SELECT * FROM chat_rooms WHERE room_code = $1', [roomCode]);
        if (existing.rows.length > 0) room = existing.rows[0];
      }
      if (!room) {
        const byPhone = await db.query(
          'SELECT * FROM chat_rooms WHERE customer_phone = $1 ORDER BY last_message_at DESC LIMIT 1',
          [safePhone]
        );
        if (byPhone.rows.length > 0) room = byPhone.rows[0];
      }

      if (!room) {
        const code = `ROOM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const created = await db.query(
          `INSERT INTO chat_rooms (room_code, customer_id, customer_name, customer_phone, customer_email, status)
           VALUES ($1, $2, $3, $4, $5, 'open') RETURNING *`,
          [code, linkedCustomer ? linkedCustomer.id : null, safeName, safePhone, linkedCustomer ? linkedCustomer.email : null]
        );
        room = created.rows[0];
        io.to('staff_lobby').emit('chat:new_room', room);
      } else if (linkedCustomer && !room.customer_id) {
        await db.query(
          'UPDATE chat_rooms SET customer_id = $1, customer_email = COALESCE(customer_email, $2) WHERE id = $3',
          [linkedCustomer.id, linkedCustomer.email, room.id]
        );
      }

      socket.join(`room:${room.room_code}`);
      const history = await db.query(
        'SELECT * FROM chat_messages WHERE room_id = $1 ORDER BY created_at ASC',
        [room.id]
      );
      socket.emit('chat:joined', {
        room,
        messages: history.rows,
        staffOnline: onlineStaffSockets.size > 0,
      });
    } catch (err) {
      socket.emit('chat:error', { error: 'Could not start chat session' });
    }
  });

  socket.on('staff:join_room', async ({ roomCode }) => {
    if (!onlineStaffSockets.has(socket.id) || !roomCode) return;
    socket.join(`room:${roomCode}`);
    await db.query(
      `UPDATE chat_messages SET is_read = TRUE
       WHERE room_id = (SELECT id FROM chat_rooms WHERE room_code = $1) AND sender_type = 'customer'`,
      [roomCode]
    );
    io.to(`room:${roomCode}`).emit('chat:messages_read', { roomCode });
  });

  socket.on('chat:typing', ({ roomCode, senderType, isTyping }) => {
    if (!roomCode) return;
    socket.to(`room:${roomCode}`).emit('chat:typing', {
      roomCode,
      senderType: senderType === 'staff' ? 'staff' : 'customer',
      isTyping: Boolean(isTyping),
    });
  });

  socket.on('chat:message', async ({ roomCode, messageText, attachmentPath = null, senderType = 'customer' }) => {
    try {
      const cleanText = escapeHtml(String(messageText || '').trim()).slice(0, 1500);
      if (!roomCode || (!cleanText && !attachmentPath)) return;

      const roomRes = await db.query('SELECT * FROM chat_rooms WHERE room_code = $1', [roomCode]);
      if (roomRes.rows.length === 0) return;
      const room = roomRes.rows[0];

      const isStaff = senderType === 'staff' && onlineStaffSockets.has(socket.id);
      const staffInfo = isStaff ? onlineStaffSockets.get(socket.id) : null;

      const inserted = await db.query(
        `INSERT INTO chat_messages (room_id, sender_type, sender_name, staff_id, message_text, attachment_path)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [
          room.id,
          isStaff ? 'staff' : 'customer',
          isStaff ? staffInfo.fullName : room.customer_name,
          isStaff ? staffInfo.userId : null,
          cleanText,
          attachmentPath,
        ]
      );

      await db.query('UPDATE chat_rooms SET last_message_at = NOW() WHERE id = $1', [room.id]);
      const msg = inserted.rows[0];
      io.to(`room:${room.room_code}`).emit('chat:message', msg);
      io.to('staff_lobby').emit('chat:room_activity', { roomCode: room.room_code, message: msg });

      // Auto-reply if no staff/admin is connected
      if (!isStaff && onlineStaffSockets.size === 0) {
        const autoReply = await db.query(
          `INSERT INTO chat_messages (room_id, sender_type, sender_name, message_text)
           VALUES ($1, 'system', 'PC ZONE Support', 'هنرد عليك في اقرب وقت') RETURNING *`,
          [room.id]
        );
        io.to(`room:${room.room_code}`).emit('chat:message', autoReply.rows[0]);
      }
    } catch (err) {
      socket.emit('chat:error', { error: 'Failed to send message' });
    }
  });

  socket.on('disconnect', () => {
    if (onlineStaffSockets.has(socket.id)) {
      onlineStaffSockets.delete(socket.id);
      io.emit('staff:presence', { onlineCount: onlineStaffSockets.size });
    }
  });
});

async function start() {
  try {
    await db.query('SELECT 1');
    const admin = await db.ensurePrimaryAdmin();
    console.log(`[DB] ${db.isPreviewMode() ? 'Preview Memory DB' : 'PostgreSQL'} connected. Primary Full Admin verified: ${admin.email}`);
  } catch (err) {
    console.error('[DB Startup Init Warning]', err.message);
  }

  server.listen(PORT, () => {
    console.log(`[PC ZONE EGYPT] Server running on port ${PORT}`);
  });
}

start();
