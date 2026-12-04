'use strict';

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { verifyToken, requireRoles, logStaffActivity } = require('../middleware/auth');

const router = express.Router();

router.get('/:product_id', async (req, res) => {
  const productId = Number(req.params.product_id);
  if (!Number.isInteger(productId)) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }
  try {
    const result = await db.query(
      'SELECT * FROM product_benchmarks WHERE product_id = $1',
      [productId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Benchmarks not found' });
    }
    res.json({ benchmark: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load benchmarks' });
  }
});

router.put(
  '/:product_id',
  verifyToken,
  requireRoles('full_admin'),
  [
    body('gaming_score').isInt({ min: 0, max: 100 }),
    body('productivity_score').isInt({ min: 0, max: 100 }),
    body('rendering_score').isInt({ min: 0, max: 100 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Scores must be integers between 0 and 100' });
    }
    const productId = Number(req.params.product_id);
    const { gaming_score, productivity_score, rendering_score } = req.body;

    try {
      const result = await db.query(
        `INSERT INTO product_benchmarks (product_id, gaming_score, productivity_score, rendering_score, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (product_id) DO UPDATE SET
           gaming_score = EXCLUDED.gaming_score,
           productivity_score = EXCLUDED.productivity_score,
           rendering_score = EXCLUDED.rendering_score,
           updated_by = EXCLUDED.updated_by,
           updated_at = NOW()
         RETURNING *`,
        [productId, Number(gaming_score), Number(productivity_score), Number(rendering_score), req.user.id]
      );

      await logStaffActivity({
        userId: req.user.id,
        userEmail: req.user.email,
        actionType: 'BENCHMARK_UPDATE',
        targetEntity: 'product_benchmarks',
        targetId: productId,
        details: { gaming_score, productivity_score, rendering_score },
        ipAddress: req.ip,
      });

      res.json({ benchmark: result.rows[0] });
    } catch (err) {
      console.error('[PUT /api/benchmarks Error]', err.message);
      res.status(500).json({ error: 'Failed to update benchmark scores' });
    }
  }
);

module.exports = router;
