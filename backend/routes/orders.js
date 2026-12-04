'use strict';

const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('../db');
const { EGYPT_GOVERNORATES } = require('./config');
const { verifyToken, requireRoles, logStaffActivity } = require('../middleware/auth');
const { resolveOptionalCustomer } = require('../middleware/customerAuth');
const { uploadReceipt, verifyImageMagicBytes } = require('../middleware/upload');

const router = express.Router();

const ALLOWED_ORDER_STATUSES = ['جديد', 'بيتجهز', 'تم الشحن', 'تم التوصيل', 'ملغي'];

function parseItemsField(rawItems) {
  if (Array.isArray(rawItems)) return rawItems;
  if (typeof rawItems === 'string') {
    try {
      const parsed = JSON.parse(rawItems);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

router.post(
  '/',
  (req, res, next) => {
    const ct = req.headers['content-type'] || '';
    if (ct.includes('multipart/form-data')) {
      return uploadReceipt.single('receipt')(req, res, (err) => {
        if (err) return res.status(400).json({ error: err.message });
        next();
      });
    }
    next();
  },
  verifyImageMagicBytes(false),
  async (req, res) => {
    const cleanupUploadedFile = () => {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    };

    try {
      const {
        customer_name,
        customer_phone,
        governorate,
        address_details,
        payment_method,
        instapay_reference = '',
        notes = '',
      } = req.body;

      const items = parseItemsField(req.body.items);

      if (!customer_name || String(customer_name).trim().length < 2) {
        cleanupUploadedFile();
        return res.status(400).json({ error: 'Customer full name is required' });
      }
      if (!/^01[0125][0-9]{8}$/.test(String(customer_phone || '').trim())) {
        cleanupUploadedFile();
        return res.status(400).json({ error: 'Valid Egyptian mobile number (010/011/012/015 + 8 digits) is required' });
      }

      const govObj = EGYPT_GOVERNORATES.find(
        (g) => g.id === governorate || g.name_ar === governorate || g.name_en === governorate
      );
      if (!govObj) {
        cleanupUploadedFile();
        return res.status(400).json({ error: 'Valid Egyptian governorate is required' });
      }

      if (!address_details || String(address_details).trim().length < 5) {
        cleanupUploadedFile();
        return res.status(400).json({ error: 'Detailed shipping address is required' });
      }

      if (!['cod', 'instapay'].includes(payment_method)) {
        cleanupUploadedFile();
        return res.status(400).json({ error: 'Payment method must be cod or instapay' });
      }

      if (payment_method === 'instapay' && !req.file) {
        return res.status(400).json({ error: 'InstaPay transfer receipt image (.jpg or .png) is required' });
      }

      if (items.length === 0) {
        cleanupUploadedFile();
        return res.status(400).json({ error: 'Order must contain at least one item' });
      }

      const productIds = items.map((i) => Number(i.product_id)).filter((id) => Number.isInteger(id) && id > 0);
      if (productIds.length === 0) {
        cleanupUploadedFile();
        return res.status(400).json({ error: 'Valid product IDs are required' });
      }

      const client = await db.getClient();
      try {
        await client.query('BEGIN');

        const prodRes = await client.query(
          'SELECT id, name_ar, name_en, price_egp, stock FROM products WHERE id = ANY($1) AND is_active = TRUE FOR UPDATE',
          [productIds]
        );
        const prodMap = new Map(prodRes.rows.map((p) => [p.id, p]));

        let subtotal = 0;
        const resolvedItems = [];

        for (const item of items) {
          const pid = Number(item.product_id);
          const qty = Math.max(1, Math.min(20, parseInt(item.quantity, 10) || 1));
          const product = prodMap.get(pid);
          if (!product) {
            throw new Error(`Product ID ${pid} is unavailable`);
          }
          if (product.stock < qty) {
            throw new Error(`Insufficient stock for ${product.name_en}`);
          }
          const unitPrice = Number(product.price_egp);
          const lineTotal = unitPrice * qty;
          subtotal += lineTotal;
          resolvedItems.push({
            product_id: pid,
            item_name_ar: product.name_ar,
            item_name_en: product.name_en,
            unit_price_egp: unitPrice,
            quantity: qty,
            line_total_egp: lineTotal,
          });
        }

        const shippingFee = Number(govObj.shipping_egp);
        const total = subtotal + shippingFee;
        const orderNumber = `PCZ-2026-${crypto.randomInt(1000, 9999)}`;
        const paymentStatus =
          payment_method === 'cod'
            ? 'الدفع عند الاستلام - بانتظار التوصيل'
            : 'InstaPay - بانتظار تأكيد التحويل';
        const receiptPublicPath = req.file ? `/uploads/${path.basename(req.file.path)}` : null;
        const resolvedCust = await resolveOptionalCustomer(req);
        const linkedCustomerId = resolvedCust ? resolvedCust.customer.id : null;
        const linkedCustomerEmail = resolvedCust
          ? resolvedCust.customer.email
          : req.body.customer_email
          ? String(req.body.customer_email).trim().toLowerCase()
          : null;

        const orderRes = await client.query(
          `INSERT INTO orders (
             order_number, customer_id, customer_name, customer_phone, customer_email, governorate, address_details,
             shipping_fee_egp, subtotal_egp, total_egp, payment_method, payment_status,
             order_status, instapay_reference, instapay_receipt_path, notes
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'جديد',$13,$14,$15)
           RETURNING *`,
          [
            orderNumber,
            linkedCustomerId,
            String(customer_name).trim(),
            String(customer_phone).trim(),
            linkedCustomerEmail,
            govObj.name_ar,
            String(address_details).trim(),
            shippingFee,
            subtotal,
            total,
            payment_method,
            paymentStatus,
            instapay_reference ? String(instapay_reference).trim() : null,
            receiptPublicPath,
            notes ? String(notes).trim() : null,
          ]
        );
        const order = orderRes.rows[0];

        for (const ri of resolvedItems) {
          await client.query(
            `INSERT INTO order_items (order_id, product_id, item_name_ar, item_name_en, unit_price_egp, quantity, line_total_egp)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [order.id, ri.product_id, ri.item_name_ar, ri.item_name_en, ri.unit_price_egp, ri.quantity, ri.line_total_egp]
          );
          await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [ri.quantity, ri.product_id]);
        }

        await client.query('COMMIT');
        res.status(201).json({ order, items: resolvedItems });
      } catch (txErr) {
        await client.query('ROLLBACK');
        cleanupUploadedFile();
        return res.status(400).json({ error: txErr.message || 'Failed to place order' });
      } finally {
        client.release();
      }
    } catch (err) {
      cleanupUploadedFile();
      console.error('[POST /api/orders Error]', err.message);
      res.status(500).json({ error: 'Order processing failed' });
    }
  }
);

router.get('/', verifyToken, requireRoles('full_admin', 'sales', 'support'), async (_req, res) => {
  try {
    const ordersRes = await db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200');
    const orderIds = ordersRes.rows.map((o) => o.id);
    const itemsByOrder = new Map();
    if (orderIds.length > 0) {
      const itemsRes = await db.query('SELECT * FROM order_items WHERE order_id = ANY($1)', [orderIds]);
      for (const item of itemsRes.rows) {
        if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
        itemsByOrder.get(item.order_id).push(item);
      }
    }

    const allOrders = ordersRes.rows.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) || [],
    }));

    const orders = allOrders.map((o) => {
      const matched = allOrders.filter(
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
  } catch (err) {
    console.error('[GET /api/orders Error]', err.message);
    res.status(500).json({ error: 'Failed to load orders' });
  }
});

router.get('/customer-history', verifyToken, requireRoles('full_admin', 'sales', 'support'), async (req, res) => {
  try {
    const customerId = req.query.customerId ? Number(req.query.customerId) : null;
    const phone = req.query.phone ? String(req.query.phone).trim() : '';
    const email = req.query.email ? String(req.query.email).trim().toLowerCase() : '';

    if (!customerId && !phone && !email) {
      return res.status(400).json({ error: 'Provide customerId, phone, or email' });
    }

    const ordersRes = await db.query(
      `SELECT *
       FROM orders
       WHERE ($1::int IS NOT NULL AND customer_id = $1)
          OR ($2::text <> '' AND customer_phone = $2)
          OR ($3::text <> '' AND customer_email IS NOT NULL AND LOWER(customer_email) = LOWER($3))
       ORDER BY created_at DESC
       LIMIT 100`,
      [Number.isInteger(customerId) ? customerId : null, phone, email]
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

    res.json({
      orders: ordersRes.rows.map((o) => ({
        ...o,
        items: itemsByOrder.get(o.id) || [],
      })),
    });
  } catch (err) {
    console.error('[GET /api/orders/customer-history Error]', err.message);
    res.status(500).json({ error: 'Failed to load customer order history' });
  }
});

router.patch('/:id/status', verifyToken, requireRoles('full_admin', 'sales'), async (req, res) => {
  const orderId = Number(req.params.id);
  const { order_status, instapay_action } = req.body;

  if (!Number.isInteger(orderId)) {
    return res.status(400).json({ error: 'Invalid order ID' });
  }

  try {
    let nextOrderStatus = order_status;
    let nextPaymentStatus = null;

    if (instapay_action === 'approve') {
      nextPaymentStatus = 'InstaPay - تم تأكيد التحويل';
      if (!nextOrderStatus) nextOrderStatus = 'بيتجهز';
    } else if (instapay_action === 'reject') {
      nextPaymentStatus = 'InstaPay - تم رفض التحويل';
      nextOrderStatus = 'ملغي';
    }

    if (nextOrderStatus && !ALLOWED_ORDER_STATUSES.includes(nextOrderStatus)) {
      return res.status(400).json({ error: 'Invalid order status' });
    }

    const result = await db.query(
      `UPDATE orders
       SET order_status = COALESCE($1, order_status),
           payment_status = COALESCE($2, payment_status),
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [nextOrderStatus || null, nextPaymentStatus, orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    await logStaffActivity({
      userId: req.user.id,
      userEmail: req.user.email,
      actionType: instapay_action ? `INSTAPAY_${instapay_action.toUpperCase()}` : 'ORDER_STATUS_UPDATE',
      targetEntity: 'orders',
      targetId: orderId,
      details: { order_status: nextOrderStatus, payment_status: nextPaymentStatus },
      ipAddress: req.ip,
    });

    res.json({ order: result.rows[0] });
  } catch (err) {
    console.error('[PATCH /api/orders/:id/status Error]', err.message);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

module.exports = router;
