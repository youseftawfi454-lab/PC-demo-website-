'use strict';

const express = require('express');
const crypto = require('crypto');
const db = require('../db');

const router = express.Router();

function evaluateBuildCompatibility(partsMap) {
  const alerts = [];
  let status = 'compatible';
  let estimatedWattage = 0;

  for (const [type, part] of Object.entries(partsMap)) {
    if (!part || type === 'psu' || type === 'monitor') continue;
    estimatedWattage += Number(part.wattage || 0);
  }
  if (estimatedWattage > 0) estimatedWattage += 35; // system fans & VRM overhead

  const cpu = partsMap.cpu;
  const mb = partsMap.motherboard;
  const ram = partsMap.ram;
  const psu = partsMap.psu;
  const gpu = partsMap.gpu;
  const pcCase = partsMap.case;

  if (cpu && mb && cpu.socket && mb.socket && cpu.socket !== mb.socket) {
    status = 'incompatible';
    alerts.push({
      level: 'error',
      code: 'SOCKET_MISMATCH',
      message_ar: 'غير متوافق — تعارض في سوكيت المعالج واللوحة الأم',
      message_en: `Incompatible — CPU socket (${cpu.socket}) does not match Motherboard socket (${mb.socket})`,
    });
  }

  if (mb && ram && mb.ram_type && ram.ram_type && mb.ram_type !== ram.ram_type) {
    status = 'incompatible';
    alerts.push({
      level: 'error',
      code: 'RAM_MISMATCH',
      message_ar: `غير متوافق — اللوحة الأم تدعم ${mb.ram_type} بينما الرامات المختارة ${ram.ram_type}`,
      message_en: `Incompatible — Motherboard requires ${mb.ram_type} RAM, selected ${ram.ram_type}`,
    });
  }

  if (cpu && ram && cpu.ram_type && ram.ram_type && cpu.ram_type !== ram.ram_type) {
    status = 'incompatible';
    alerts.push({
      level: 'error',
      code: 'CPU_RAM_MISMATCH',
      message_ar: `غير متوافق — المعالج يدعم ${cpu.ram_type} فقط`,
      message_en: `Incompatible — CPU supports ${cpu.ram_type} memory only`,
    });
  }

  if (gpu && pcCase && gpu.max_gpu_length_mm && pcCase.max_gpu_length_mm && gpu.max_gpu_length_mm > pcCase.max_gpu_length_mm) {
    status = 'incompatible';
    alerts.push({
      level: 'error',
      code: 'CASE_GPU_CLEARANCE',
      message_ar: 'غير متوافق — طول كارت الشاشة أكبر من المساحة المتاحة في الكيسة',
      message_en: 'Incompatible — GPU length exceeds PC case clearance',
    });
  }

  if (psu && estimatedWattage > 0) {
    const requiredWithHeadroom = Math.ceil(estimatedWattage * 1.2);
    if (requiredWithHeadroom > Number(psu.wattage || 0)) {
      if (status !== 'incompatible') status = 'warning';
      alerts.push({
        level: 'warning',
        code: 'PSU_UNDERPOWERED',
        message_ar: 'تنبيه: الباور سبلاي ضعيف على مكونات التجميعة',
        message_en: `Warning: PSU (${psu.wattage}W) is below recommended ${requiredWithHeadroom}W (build draw + 20% headroom)`,
      });
    }
  }

  return { status, estimatedWattage, alerts };
}

router.post('/', async (req, res) => {
  try {
    const {
      build_name = 'Custom PC ZONE Build',
      cpu_id = null,
      motherboard_id = null,
      gpu_id = null,
      ram_id = null,
      ssd_id = null,
      psu_id = null,
      case_id = null,
      cooler_id = null,
      monitor_id = null,
    } = req.body;

    const slotIds = {
      cpu: cpu_id ? Number(cpu_id) : null,
      motherboard: motherboard_id ? Number(motherboard_id) : null,
      gpu: gpu_id ? Number(gpu_id) : null,
      ram: ram_id ? Number(ram_id) : null,
      ssd: ssd_id ? Number(ssd_id) : null,
      psu: psu_id ? Number(psu_id) : null,
      case: case_id ? Number(case_id) : null,
      cooler: cooler_id ? Number(cooler_id) : null,
      monitor: monitor_id ? Number(monitor_id) : null,
    };

    const selectedIds = Object.values(slotIds).filter((v) => Number.isInteger(v) && v > 0);
    if (selectedIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one component to save a build' });
    }

    const partsRes = await db.query(
      `SELECT pp.*, p.price_egp, p.name_ar, p.name_en
       FROM pc_parts pp
       JOIN products p ON p.id = pp.product_id
       WHERE p.id = ANY($1) AND p.is_active = TRUE`,
      [selectedIds]
    );

    const byId = new Map(partsRes.rows.map((r) => [r.product_id, r]));
    const partsMap = {};
    let totalPrice = 0;

    for (const [slot, pid] of Object.entries(slotIds)) {
      if (pid && byId.has(pid)) {
        const part = byId.get(pid);
        partsMap[slot] = part;
        totalPrice += Number(part.price_egp);
      }
    }

    const evaluation = evaluateBuildCompatibility(partsMap);
    const shareCode = `PCZ-BLD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const insertRes = await db.query(
      `INSERT INTO builds (
         share_code, build_name, cpu_id, motherboard_id, gpu_id, ram_id, ssd_id, psu_id, case_id, cooler_id, monitor_id,
         total_price_egp, estimated_wattage, compatibility_status, compatibility_warnings
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        shareCode,
        build_name,
        slotIds.cpu,
        slotIds.motherboard,
        slotIds.gpu,
        slotIds.ram,
        slotIds.ssd,
        slotIds.psu,
        slotIds.case,
        slotIds.cooler,
        slotIds.monitor,
        totalPrice,
        evaluation.estimatedWattage,
        evaluation.status,
        JSON.stringify(evaluation.alerts),
      ]
    );

    res.status(201).json({
      build: insertRes.rows[0],
      evaluation,
    });
  } catch (err) {
    console.error('[POST /api/builds Error]', err.message);
    res.status(500).json({ error: 'Failed to save PC build' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const idParam = req.params.id;
    const isNumeric = /^\d+$/.test(idParam);
    const result = await db.query(
      `SELECT * FROM builds WHERE ${isNumeric ? 'id = $1' : 'share_code = $1'}`,
      [isNumeric ? Number(idParam) : idParam]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Saved build not found' });
    }
    res.json({ build: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch saved build' });
  }
});

module.exports = router;
