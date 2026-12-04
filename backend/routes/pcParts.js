'use strict';

const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { type } = req.query;
    const params = [];
    let filterSql = '';
    if (type && String(type).trim()) {
      params.push(String(type).trim());
      filterSql = 'AND pp.part_type = $1';
    }

    const result = await db.query(
      `SELECT
         pp.part_type,
         pp.socket,
         pp.ram_type,
         pp.wattage,
         pp.form_factor,
         pp.max_gpu_length_mm,
         pp.capacity_gb,
         p.id,
         p.name_ar,
         p.name_en,
         p.brand,
         p.price_egp,
         p.stock,
         p.image_url,
         p.specs,
         COALESCE(pb.gaming_score, 75) AS gaming_score,
         COALESCE(pb.productivity_score, 75) AS productivity_score,
         COALESCE(pb.rendering_score, 70) AS rendering_score
       FROM pc_parts pp
       JOIN products p ON p.id = pp.product_id AND p.is_active = TRUE
       LEFT JOIN product_benchmarks pb ON pb.product_id = p.id
       WHERE 1=1 ${filterSql}
       ORDER BY pp.part_type ASC, p.price_egp ASC`,
      params
    );

    const grouped = {};
    for (const row of result.rows) {
      if (!grouped[row.part_type]) grouped[row.part_type] = [];
      grouped[row.part_type].push(row);
    }

    res.json({ parts: result.rows, grouped });
  } catch (err) {
    console.error('[GET /api/pc-parts Error]', err.message);
    res.status(500).json({ error: 'Failed to fetch PC parts' });
  }
});

module.exports = router;
