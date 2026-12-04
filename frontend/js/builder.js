window.PCZ_BUILDER = (() => {
  const SLOTS = ['cpu', 'motherboard', 'gpu', 'ram', 'ssd', 'psu', 'case', 'cooler', 'monitor'];
  const state = {
    groupedParts: {},
    selected: {},
  };

  function evaluateCompatibility() {
    const alerts = [];
    let wattage = 0;
    for (const slot of SLOTS) {
      const part = state.selected[slot];
      if (!part || slot === 'psu' || slot === 'monitor') continue;
      wattage += Number(part.wattage || 0);
    }
    if (wattage > 0) wattage += 35;

    const { cpu, motherboard, ram, psu, gpu, case: pcCase } = state.selected;
    if (cpu && motherboard && cpu.socket && motherboard.socket && cpu.socket !== motherboard.socket) {
      alerts.push({
        type: 'error',
        ar: 'غير متوافق — تعارض في سوكيت المعالج واللوحة الأم',
        en: `Incompatible — CPU (${cpu.socket}) vs Motherboard (${motherboard.socket}) socket mismatch`,
      });
    }
    if (motherboard && ram && motherboard.ram_type && ram.ram_type && motherboard.ram_type !== ram.ram_type) {
      alerts.push({
        type: 'error',
        ar: `غير متوافق — اللوحة الأم تتطلب ${motherboard.ram_type} وليس ${ram.ram_type}`,
        en: `Incompatible — Motherboard requires ${motherboard.ram_type}, selected ${ram.ram_type}`,
      });
    }
    if (cpu && ram && cpu.ram_type && ram.ram_type && cpu.ram_type !== ram.ram_type) {
      alerts.push({
        type: 'error',
        ar: `غير متوافق — المعالج يدعم ${cpu.ram_type} فقط`,
        en: `Incompatible — CPU supports ${cpu.ram_type} only`,
      });
    }
    if (gpu && pcCase && gpu.max_gpu_length_mm && pcCase.max_gpu_length_mm && gpu.max_gpu_length_mm > pcCase.max_gpu_length_mm) {
      alerts.push({
        type: 'error',
        ar: 'غير متوافق — طول كارت الشاشة أكبر من الكيسة المختارة',
        en: 'Incompatible — GPU length exceeds case max clearance',
      });
    }
    if (psu && wattage > 0 && Math.ceil(wattage * 1.2) > Number(psu.wattage || 0)) {
      alerts.push({
        type: 'warn',
        ar: 'تنبيه: الباور سبلاي ضعيف على مكونات التجميعة',
        en: `Warning: PSU (${psu.wattage}W) is weak for ~${Math.ceil(wattage * 1.2)}W recommended`,
      });
    }

    const total = Object.values(state.selected).reduce((sum, p) => sum + (p ? Number(p.price_egp) : 0), 0);
    return { alerts, wattage, total };
  }

  async function loadParts() {
    const data = await window.PCZ_API.request('/api/pc-parts');
    state.groupedParts = data.grouped || {};
    return state.groupedParts;
  }

  function selectPart(slot, productId) {
    const list = state.groupedParts[slot] || [];
    state.selected[slot] = list.find((p) => Number(p.id) === Number(productId)) || null;
    return evaluateCompatibility();
  }

  async function saveBuild(buildName) {
    const payload = { build_name: buildName || 'Custom PC ZONE Build' };
    for (const slot of SLOTS) {
      payload[`${slot}_id`] = state.selected[slot] ? state.selected[slot].id : null;
    }
    return window.PCZ_API.request('/api/builds', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  return { SLOTS, state, loadParts, selectPart, evaluateCompatibility, saveBuild };
})();
