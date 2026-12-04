'use strict';

const express = require('express');
const router = express.Router();
const { generateCsrfToken } = require('../middleware/csrf');

const EGYPT_GOVERNORATES = [
  { id: 'cairo', name_ar: 'القاهرة', name_en: 'Cairo', shipping_egp: 75 },
  { id: 'giza', name_ar: 'الجيزة', name_en: 'Giza', shipping_egp: 75 },
  { id: 'alexandria', name_ar: 'الإسكندرية', name_en: 'Alexandria', shipping_egp: 95 },
  { id: 'qalyubia', name_ar: 'القليوبية', name_en: 'Qalyubia', shipping_egp: 85 },
  { id: 'dakahlia', name_ar: 'الدقهلية', name_en: 'Dakahlia', shipping_egp: 110 },
  { id: 'sharqia', name_ar: 'الشرقية', name_en: 'Sharqia', shipping_egp: 110 },
  { id: 'gharbia', name_ar: 'الغربية', name_en: 'Gharbia', shipping_egp: 110 },
  { id: 'monufia', name_ar: 'المنوفية', name_en: 'Monufia', shipping_egp: 105 },
  { id: 'beheira', name_ar: 'البحيرة', name_en: 'Beheira', shipping_egp: 115 },
  { id: 'kafr-el-sheikh', name_ar: 'كفر الشيخ', name_en: 'Kafr El Sheikh', shipping_egp: 115 },
  { id: 'damietta', name_ar: 'دمياط', name_en: 'Damietta', shipping_egp: 115 },
  { id: 'port-said', name_ar: 'بورسعيد', name_en: 'Port Said', shipping_egp: 115 },
  { id: 'ismailia', name_ar: 'الإسماعيلية', name_en: 'Ismailia', shipping_egp: 110 },
  { id: 'suez', name_ar: 'السويس', name_en: 'Suez', shipping_egp: 110 },
  { id: 'fayoum', name_ar: 'الفيوم', name_en: 'Fayoum', shipping_egp: 120 },
  { id: 'beni-suef', name_ar: 'بني سويف', name_en: 'Beni Suef', shipping_egp: 125 },
  { id: 'minya', name_ar: 'المنيا', name_en: 'Minya', shipping_egp: 135 },
  { id: 'asyut', name_ar: 'أسيوط', name_en: 'Asyut', shipping_egp: 145 },
  { id: 'sohag', name_ar: 'سوهاج', name_en: 'Sohag', shipping_egp: 150 },
  { id: 'qena', name_ar: 'قنا', name_en: 'Qena', shipping_egp: 160 },
  { id: 'luxor', name_ar: 'الأقصر', name_en: 'Luxor', shipping_egp: 165 },
  { id: 'aswan', name_ar: 'أسوان', name_en: 'Aswan', shipping_egp: 180 },
  { id: 'red-sea', name_ar: 'البحر الأحمر', name_en: 'Red Sea', shipping_egp: 175 },
  { id: 'matrouh', name_ar: 'مطروح', name_en: 'Matrouh', shipping_egp: 170 },
  { id: 'north-sinai', name_ar: 'شمال سيناء', name_en: 'North Sinai', shipping_egp: 185 },
  { id: 'south-sinai', name_ar: 'جنوب سيناء', name_en: 'South Sinai', shipping_egp: 185 },
  { id: 'new-valley', name_ar: 'الوادي الجديد', name_en: 'New Valley', shipping_egp: 195 },
];

router.get('/payment', (_req, res) => {
  res.json({
    instapayNumber: process.env.INSTAPAY_NUMBER || '01000000000',
    instapayName: process.env.INSTAPAY_NAME || 'PC ZONE EGYPT',
    methods: ['cod', 'instapay'],
    governorates: EGYPT_GOVERNORATES,
  });
});

router.get('/shipping', (_req, res) => {
  res.json({ governorates: EGYPT_GOVERNORATES });
});

router.get('/csrf', (req, res) => {
  const token = generateCsrfToken();
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const isHttps = Boolean(req.secure || proto === 'https');
  const cookieOpts = {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    path: '/',
  };
  if (isHttps) {
    cookieOpts.partitioned = true;
  }
  res.cookie('pcz_csrf', token, cookieOpts);
  res.json({ csrfToken: token });
});

module.exports = {
  router,
  EGYPT_GOVERNORATES,
};
