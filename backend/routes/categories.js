'use strict';

const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const result = await db.query(
      `SELECT c.*, COUNT(p.id)::int AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_active = TRUE
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    );
    res.json({ categories: result.rows });
  } catch (err) {
    console.error('[Categories Error]', err.message);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

module.exports = router;
