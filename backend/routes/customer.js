'use strict';

const express = require('express');
const db = require('../db');
const { verifyCustomerToken } = require('../middleware/customerAuth');

const router = express.Router();

router.get('/orders', verifyCustomerToken, async (req, res) => {
  try {
    const cust = req.customerUser;
    const ordersRes = await db.query(
      `SELECT *
       FROM orders
       WHERE customer_id = $1
          OR customer_phone = $2
          OR (customer_email IS NOT NULL AND LOWER(customer_email) = LOWER($3))
       ORDER BY created_at DESC
       LIMIT 100`,
      [cust.id, cust.phone, cust.email]
    );

    const orderIds = ordersRes.rows.map((o) => o.id);
    const itemsByOrder = new Map();
    if (orderIds.length > 0) {
      const itemsRes = await db.query('SELECT * FROM order_items WHERE order_id = ANY($1)', [orderIds]);
      for (const item of itemsRes.rows) {
        if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
        itemsByOrder.get(item.order_id).push(item);
      }
    }

    const orders = ordersRes.rows.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) || [],
    }));
    res.json({ orders });
  } catch (err) {
    console.error('[GET /api/customer/orders Error]', err.message);
    res.status(500).json({ error: 'Failed to load your order history' });
  }
});

module.exports = router;
