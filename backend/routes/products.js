'use strict';

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { verifyToken, requireRoles, logStaffActivity } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const {
      search = '',
      category = '',
      brand = '',
      minPrice = '',
      maxPrice = '',
      sort = 'featured',
      featured = '',
      flashDeal = '',
    } = req.query;

    const conditions = ['p.is_active = TRUE'];
    const params = [];

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      const idx = params.length;
      conditions.push(`(p.name_ar ILIKE $${idx} OR p.name_en ILIKE $${idx} OR p.brand ILIKE $${idx} OR p.sku ILIKE $${idx})`);
    }

    if (category && String(category).trim() && category !== 'all') {
      if (/^\d+$/.test(String(category))) {
        params.push(Number(category));
        conditions.push(`p.category_id = $${params.length}`);
      } else {
        params.push(String(category).trim());
        conditions.push(`c.slug = $${params.length}`);
      }
    }

    if (brand && String(brand).trim()) {
      const brandList = String(brand)
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean);
      if (brandList.length > 0) {
        params.push(brandList);
        conditions.push(`p.brand = ANY($${params.length})`);
      }
    }

    if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      params.push(Number(minPrice));
      conditions.push(`p.price_egp >= $${params.length}`);
    }

    if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      params.push(Number(maxPrice));
      conditions.push(`p.price_egp <= $${params.length}`);
    }

    if (featured === 'true') {
      conditions.push('p.is_featured = TRUE');
    }
    if (flashDeal === 'true') {
      conditions.push('p.is_flash_deal = TRUE');
    }

    let orderBy = 'p.is_featured DESC, p.id ASC';
    if (sort === 'price_asc') orderBy = 'p.price_egp ASC';
    else if (sort === 'price_desc') orderBy = 'p.price_egp DESC';
    else if (sort === 'rating') orderBy = 'p.rating DESC, p.reviews_count DESC';
    else if (sort === 'newest') orderBy = 'p.id DESC';

    const sql = `
      SELECT
        p.*,
        c.slug AS category_slug,
        c.name_ar AS category_name_ar,
        c.name_en AS category_name_en,
        COALESCE(pb.gaming_score, 70) AS gaming_score,
        COALESCE(pb.productivity_score, 70) AS productivity_score,
        COALESCE(pb.rendering_score, 65) AS rendering_score
      FROM products p
      JOIN categories c ON c.id = p.category_id
      LEFT JOIN product_benchmarks pb ON pb.product_id = p.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}
    `;

    const result = await db.query(sql, params);
    res.json({ products: result.rows });
  } catch (err) {
    console.error('[GET /api/products Error]', err.message);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

async function runCompareLogic(ids, ip, res) {
  try {
    const result = await db.query(
      `SELECT
         p.*,
         c.name_ar AS category_name_ar,
         c.name_en AS category_name_en,
         COALESCE(pb.gaming_score, 70) AS gaming_score,
         COALESCE(pb.productivity_score, 70) AS productivity_score,
         COALESCE(pb.rendering_score, 65) AS rendering_score
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_benchmarks pb ON pb.product_id = p.id
       WHERE p.id = ANY($1) AND p.is_active = TRUE`,
      [ids]
    );

    if (result.rows.length < 2) {
      return res.status(404).json({ error: 'Products not found for comparison' });
    }

    const items = result.rows.map((p) => {
      const avgScore = Math.round((p.gaming_score + p.productivity_score + p.rendering_score) / 3);
      const valueRatio = Number((avgScore / (Number(p.price_egp) / 1000)).toFixed(2));
      return { ...p, average_score: avgScore, value_ratio: valueRatio };
    });

    const overallWinner = items.reduce((best, curr) =>
      curr.average_score > best.average_score ? curr : best
    );
    const bestValue = items.reduce((best, curr) =>
      curr.value_ratio > best.value_ratio ? curr : best
    );

    await db.query(
      'INSERT INTO comparisons (session_token, product_ids) VALUES ($1, $2)',
      [ip || 'anonymous', ids]
    ).catch(() => {});

    res.json({
      products: items,
      overallWinnerId: overallWinner.id,
      bestValueId: bestValue.id,
    });
  } catch (err) {
    console.error('[Compare Products Error]', err.message);
    res.status(500).json({ error: 'Failed to compare products' });
  }
}

router.get('/compare', async (req, res) => {
  const rawIds = req.query.ids || req.query.productIds || '';
  const ids = String(rawIds)
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (ids.length < 2 || ids.length > 3) {
    return res.status(400).json({ error: 'Select 2 or 3 product IDs in ?ids=1,2' });
  }
  return runCompareLogic(ids, req.ip, res);
});

router.post(
  '/compare',
  [body('productIds').isArray({ min: 2, max: 3 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Select 2 or 3 products to compare' });
    }

    const ids = req.body.productIds.map(Number).filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length < 2 || ids.length > 3) {
      return res.status(400).json({ error: 'Valid 2 or 3 product IDs required' });
    }

    return runCompareLogic(ids, req.ip, res);
  }
);

router.get('/:id', async (req, res) => {
  try {
    const idParam = req.params.id;
    const isNumeric = /^\d+$/.test(idParam);
    const result = await db.query(
      `SELECT
         p.*,
         c.slug AS category_slug,
         c.name_ar AS category_name_ar,
         c.name_en AS category_name_en,
         COALESCE(pb.gaming_score, 70) AS gaming_score,
         COALESCE(pb.productivity_score, 70) AS productivity_score,
         COALESCE(pb.rendering_score, 65) AS rendering_score
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_benchmarks pb ON pb.product_id = p.id
       WHERE ${isNumeric ? 'p.id = $1' : 'p.slug = $1'} AND p.is_active = TRUE`,
      [isNumeric ? Number(idParam) : idParam]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product: result.rows[0] });
  } catch (err) {
    console.error('[GET /api/products/:id Error]', err.message);
    res.status(500).json({ error: 'Failed to load product' });
  }
});

router.post(
  '/',
  verifyToken,
  requireRoles('full_admin'),
  [
    body('category_id').isInt({ min: 1 }),
    body('name_ar').isString().isLength({ min: 2, max: 220 }),
    body('name_en').isString().isLength({ min: 2, max: 220 }),
    body('brand').isString().isLength({ min: 1, max: 80 }),
    body('price_egp').isFloat({ min: 1 }),
    body('stock').isInt({ min: 0 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Invalid product fields', details: errors.array() });
    }

    const {
      category_id,
      sku,
      name_ar,
      name_en,
      brand,
      price_egp,
      old_price_egp = null,
      stock,
      warranty_months = 24,
      image_url = '/assets/images/hero_custom_pc_rig_1796339387615.jpg',
      specs = {},
      gaming_score = 80,
      productivity_score = 80,
      rendering_score = 75,
    } = req.body;

    const generatedSku = sku || `PCZ-${Date.now().toString().slice(-6)}`;
    const generatedSlug = `${name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      const productRes = await client.query(
        `INSERT INTO products (category_id, sku, slug, name_ar, name_en, brand, price_egp, old_price_egp, stock, warranty_months, image_url, specs)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING *`,
        [
          Number(category_id),
          generatedSku,
          generatedSlug,
          name_ar,
          name_en,
          brand,
          Number(price_egp),
          old_price_egp ? Number(old_price_egp) : null,
          Number(stock),
          Number(warranty_months),
          image_url,
          JSON.stringify(specs),
        ]
      );
      const created = productRes.rows[0];

      await client.query(
        `INSERT INTO product_benchmarks (product_id, gaming_score, productivity_score, rendering_score, updated_by)
         VALUES ($1, $2, $3, $4, $5)`,
        [created.id, Number(gaming_score), Number(productivity_score), Number(rendering_score), req.user.id]
      );
      await client.query('COMMIT');

      await logStaffActivity({
        userId: req.user.id,
        userEmail: req.user.email,
        actionType: 'PRODUCT_CREATE',
        targetEntity: 'products',
        targetId: created.id,
        details: { name_en, price_egp, stock },
        ipAddress: req.ip,
      });

      res.status(201).json({ product: created });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('[POST /api/products Error]', err.message);
      res.status(500).json({ error: 'Failed to create product' });
    } finally {
      client.release();
    }
  }
);

router.put(
  '/:id',
  verifyToken,
  requireRoles('full_admin'),
  async (req, res) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId)) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const { price_egp, old_price_egp, stock, name_ar, name_en, is_featured, is_flash_deal } = req.body;
    try {
      const result = await db.query(
        `UPDATE products
         SET price_egp = COALESCE($1, price_egp),
             old_price_egp = $2,
             stock = COALESCE($3, stock),
             name_ar = COALESCE($4, name_ar),
             name_en = COALESCE($5, name_en),
             is_featured = COALESCE($6, is_featured),
             is_flash_deal = COALESCE($7, is_flash_deal),
             updated_at = NOW()
         WHERE id = $8
         RETURNING *`,
        [
          price_egp !== undefined ? Number(price_egp) : null,
          old_price_egp !== undefined && old_price_egp !== null ? Number(old_price_egp) : null,
          stock !== undefined ? Number(stock) : null,
          name_ar || null,
          name_en || null,
          typeof is_featured === 'boolean' ? is_featured : null,
          typeof is_flash_deal === 'boolean' ? is_flash_deal : null,
          productId,
        ]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      await logStaffActivity({
        userId: req.user.id,
        userEmail: req.user.email,
        actionType: 'PRODUCT_UPDATE',
        targetEntity: 'products',
        targetId: productId,
        details: { price_egp, stock },
        ipAddress: req.ip,
      });

      res.json({ product: result.rows[0] });
    } catch (err) {
      console.error('[PUT /api/products/:id Error]', err.message);
      res.status(500).json({ error: 'Failed to update product' });
    }
  }
);

router.delete('/:id', verifyToken, requireRoles('full_admin'), async (req, res) => {
  const productId = Number(req.params.id);
  try {
    const result = await db.query('UPDATE products SET is_active = FALSE WHERE id = $1 RETURNING id', [productId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    await logStaffActivity({
      userId: req.user.id,
      userEmail: req.user.email,
      actionType: 'PRODUCT_ARCHIVE',
      targetEntity: 'products',
      targetId: productId,
      ipAddress: req.ip,
    });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to archive product' });
  }
});

module.exports = router;
