'use strict';

const express = require('express');
const path = require('path');
const db = require('../db');
const { verifyToken, requireRoles } = require('../middleware/auth');
const { verifyCustomerToken } = require('../middleware/customerAuth');
const { uploadChatImage, verifyImageMagicBytes } = require('../middleware/upload');

const router = express.Router();

router.get('/', verifyToken, requireRoles('full_admin', 'support'), async (_req, res) => {
  try {
    const result = await db.query(
      `SELECT cr.*,
              (SELECT message_text FROM chat_messages cm WHERE cm.room_id = cr.id ORDER BY cm.created_at DESC LIMIT 1) AS last_message,
              (SELECT COUNT(*)::int FROM chat_messages cm WHERE cm.room_id = cr.id AND cm.sender_type = 'customer' AND cm.is_read = FALSE) AS unread_count
       FROM chat_rooms cr
       ORDER BY cr.last_message_at DESC
       LIMIT 100`
    );
    res.json({ rooms: result.rows });
  } catch (err) {
    console.error('[GET /api/chat Error]', err.message);
    res.status(500).json({ error: 'Failed to load chat rooms' });
  }
});

router.get('/customer/history', verifyCustomerToken, async (req, res) => {
  try {
    const cust = req.customerUser;
    const roomRes = await db.query(
      `SELECT *
       FROM chat_rooms
       WHERE customer_id = $1
          OR customer_phone = $2
          OR (customer_email IS NOT NULL AND LOWER(customer_email) = LOWER($3))
       ORDER BY last_message_at DESC
       LIMIT 1`,
      [cust.id, cust.phone, cust.email]
    );
    if (roomRes.rows.length === 0) {
      return res.json({ room: null, messages: [] });
    }
    const room = roomRes.rows[0];
    if (!room.customer_id) {
      await db.query(
        'UPDATE chat_rooms SET customer_id = $1, customer_email = COALESCE(customer_email, $2) WHERE id = $3',
        [cust.id, cust.email, room.id]
      );
      room.customer_id = cust.id;
    }
    const msgRes = await db.query(
      'SELECT * FROM chat_messages WHERE room_id = $1 ORDER BY created_at ASC',
      [room.id]
    );
    res.json({ room, messages: msgRes.rows });
  } catch (err) {
    console.error('[GET /api/chat/customer/history Error]', err.message);
    res.status(500).json({ error: 'Failed to load customer chat history' });
  }
});

router.get('/:roomId', async (req, res) => {
  const roomParam = req.params.roomId;
  try {
    const isNumeric = /^\d+$/.test(roomParam);
    const roomRes = await db.query(
      `SELECT * FROM chat_rooms WHERE ${isNumeric ? 'id = $1' : 'room_code = $1'}`,
      [isNumeric ? Number(roomParam) : roomParam]
    );
    if (roomRes.rows.length === 0) {
      return res.status(404).json({ error: 'Chat room not found' });
    }
    const room = roomRes.rows[0];
    const msgRes = await db.query(
      'SELECT * FROM chat_messages WHERE room_id = $1 ORDER BY created_at ASC',
      [room.id]
    );
    res.json({ room, messages: msgRes.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load chat history' });
  }
});

router.post(
  '/upload',
  (req, res, next) => {
    uploadChatImage.single('attachment')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  verifyImageMagicBytes(true),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No valid image uploaded' });
    }
    res.status(201).json({ attachmentPath: `/uploads/${path.basename(req.file.path)}` });
  }
);

module.exports = router;
