import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, Save, Scale, ShoppingCart, Zap } from 'lucide-react';
import type { Lang, PartType, PcPart, Product } from '../types';
import { apiRequest } from '../utils/apiClient';

interface PCBuilderViewProps {
  parts: PcPart[];
  lang: Lang;
  onAddBuildToCart: (items: Product[]) => void;
  onCompareParts: (ids: number[]) => void;
}

const SLOT_ORDER: Array<{ key: PartType; labelAr: string; labelEn: string }> = [
  { key: 'cpu', labelAr: 'المعالج (CPU)', labelEn: 'Processor (CPU)' },
  { key: 'motherboard', labelAr: 'اللوحة الأم (Motherboard)', labelEn: 'Motherboard' },
  { key: 'gpu', labelAr: 'كارت الشاشة (GPU)', labelEn: 'Graphics Card (GPU)' },
  { key: 'ram', labelAr: 'الرامات (RAM)', labelEn: 'Memory (RAM)' },
  { key: 'ssd', labelAr: 'التخزين (SSD / HDD)', labelEn: 'Storage (SSD)' },
  { key: 'psu', labelAr: 'الباور سبلاي (PSU)', labelEn: 'Power Supply (PSU)' },
  { key: 'case', labelAr: 'الكيسة (Case)', labelEn: 'PC Case' },
  { key: 'cooler', labelAr: 'مبرد المعالج (Cooler)', labelEn: 'CPU Cooler' },
  { key: 'monitor', labelAr: 'الشاشة (Monitor)', labelEn: 'Monitor' },
];

export const PCBuilderView: React.FC<PCBuilderViewProps> = ({
  parts,
  lang,
  onAddBuildToCart,
  onCompareParts,
}) => {
  const [selected, setSelected] = useState<Partial<Record<PartType, PcPart>>>({});
  const [buildName, setBuildName] = useState('PC ZONE Custom Rig');
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map: Record<string, PcPart[]> = {};
    for (const p of parts) {
      if (!map[p.part_type]) map[p.part_type] = [];
      map[p.part_type].push(p);
    }
    return map;
  }, [parts]);

  const evaluation = useMemo(() => {
    const alerts: Array<{ level: 'error' | 'warning'; text: string }> = [];
    let wattage = 0;
    let total = 0;

    for (const slot of SLOT_ORDER) {
      const part = selected[slot.key];
      if (!part) continue;
      total += part.price_egp;
      if (slot.key !== 'psu' && slot.key !== 'monitor') {
        wattage += part.wattage || 0;
      }
    }
    if (wattage > 0) wattage += 35;

    const { cpu, motherboard, ram, psu, gpu, case: pcCase } = selected;

    if (cpu && motherboard && cpu.socket && motherboard.socket && cpu.socket !== motherboard.socket) {
      alerts.push({
        level: 'error',
        text:
          lang === 'ar'
            ? 'غير متوافق — تعارض في سوكيت المعالج واللوحة الأم'
            : `Incompatible — CPU socket (${cpu.socket}) does not match Motherboard socket (${motherboard.socket})`,
      });
    }

    if (motherboard && ram && motherboard.ram_type && ram.ram_type && motherboard.ram_type !== ram.ram_type) {
      alerts.push({
        level: 'error',
        text:
          lang === 'ar'
            ? `غير متوافق — اللوحة الأم تدعم ${motherboard.ram_type} بينما الرامات المختارة ${ram.ram_type}`
            : `Incompatible — Motherboard requires ${motherboard.ram_type} RAM, selected ${ram.ram_type}`,
      });
    }

    if (cpu && ram && cpu.ram_type && ram.ram_type && cpu.ram_type !== ram.ram_type) {
      alerts.push({
        level: 'error',
        text:
          lang === 'ar'
            ? `غير متوافق — المعالج يدعم ${cpu.ram_type} فقط`
            : `Incompatible — CPU supports ${cpu.ram_type} memory only`,
      });
    }

    if (
      gpu &&
      pcCase &&
      gpu.max_gpu_length_mm &&
      pcCase.max_gpu_length_mm &&
      gpu.max_gpu_length_mm > pcCase.max_gpu_length_mm
    ) {
      alerts.push({
        level: 'error',
        text:
          lang === 'ar'
            ? 'غير متوافق — طول كارت الشاشة يتجاوز مساحة الكيسة'
            : `Incompatible — GPU length (${gpu.max_gpu_length_mm}mm) exceeds case clearance (${pcCase.max_gpu_length_mm}mm)`,
      });
    }

    if (psu && wattage > 0) {
      const requiredWithHeadroom = Math.ceil(wattage * 1.2);
      if (requiredWithHeadroom > (psu.wattage || 0)) {
        alerts.push({
          level: 'warning',
          text:
            lang === 'ar'
              ? 'تنبيه: الباور سبلاي ضعيف على مكونات التجميعة'
              : `Warning: PSU (${psu.wattage}W) is below recommended ${requiredWithHeadroom}W (build + 20% headroom)`,
        });
      }
    }

    return { alerts, wattage, total };
  }, [selected, lang]);

  const selectedList = useMemo(
    () => SLOT_ORDER.map((s) => selected[s.key]).filter((p): p is PcPart => Boolean(p)),
    [selected]
  );

  const handleSaveBuild = async () => {
    setErrorMsg(null);
    setSavedCode(null);
    if (selectedList.length === 0) {
      setErrorMsg(lang === 'ar' ? 'اختر قطعة واحدة على الأقل لحفظ التجميعة' : 'Select at least one component first');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ build: { share_code: string } }>('/api/builds', {
        method: 'POST',
        body: JSON.stringify({
          build_name: buildName,
          cpu_id: selected.cpu?.id || null,
          motherboard_id: selected.motherboard?.id || null,
          gpu_id: selected.gpu?.id || null,
          ram_id: selected.ram?.id || null,
          ssd_id: selected.ssd?.id || null,
          psu_id: selected.psu?.id || null,
          case_id: selected.case?.id || null,
          cooler_id: selected.cooler?.id || null,
          monitor_id: selected.monitor?.id || null,
        }),
      });
      setSavedCode(res.build.share_code);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleCompareKeyParts = () => {
    const ids = selectedList.slice(0, 3).map((p) => p.id);
    if (ids.length >= 2) {
      onCompareParts(ids);
    } else {
      setErrorMsg(lang === 'ar' ? 'اختر قطعتين على الأقل للمقارنة' : 'Select at least 2 parts to compare');
    }
  };

  const currency = lang === 'ar' ? 'ج.م' : 'EGP';

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-[#2A3240]">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {lang === 'ar' ? 'صانع التجميعات الذكي (PC Builder)' : 'Interactive PC Builder'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {lang === 'ar'
              ? 'اختر مكونات جهازك مع فحص تلقائي لتوافق السوكيت والرامات والباور سبلاي.'
              : 'Configure every component with live socket, RAM generation, and PSU headroom verification.'}
          </p>
        </div>
        <input
          type="text"
          value={buildName}
          onChange={(e) => setBuildName(e.target.value)}
          placeholder={lang === 'ar' ? 'اسم التجميعة' : 'Build Name'}
          className="rounded-[4px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-[#2A3240] dark:bg-[#151A22] dark:text-slate-100"
        />
      </div>

      {evaluation.alerts.length > 0 && (
        <div className="mb-6 space-y-2.5">
          {evaluation.alerts.map((a, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-3 rounded-[6px] border px-4 py-3 text-sm font-semibold ${
                a.level === 'error'
                  ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                  : 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
              }`}
            >
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{a.text}</span>
            </div>
          ))}
        </div>
      )}

      {evaluation.alerts.length === 0 && selectedList.length >= 2 && (
        <div className="mb-6 flex items-center gap-3 rounded-[6px] border border-emerald-500/60 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>
            {lang === 'ar'
              ? 'جميع القطع المختارة متوافقة تماماً وجاهزة للتشغيل.'
              : 'All selected components pass compatibility and PSU headroom checks.'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {SLOT_ORDER.map((slot, index) => {
            const options = grouped[slot.key] || [];
            const current = selected[slot.key];
            return (
              <div
                key={slot.key}
                className="flex flex-col gap-3 rounded-[6px] border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#2A3240] dark:bg-[#151A22]"
              >
                <div className="min-w-[190px]">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {String(index + 1).padStart(2, '0')}. {lang === 'ar' ? slot.labelAr : slot.labelEn}
                  </div>
                  {current && (
                    <div className="mt-0.5 font-mono-num text-xs font-semibold text-amber-600 dark:text-amber-400">
                      {current.price_egp.toLocaleString('en-US')} {currency}
                      {current.socket ? ` · ${current.socket}` : ''}
                      {current.ram_type ? ` · ${current.ram_type}` : ''}
                      {current.wattage ? ` · ${current.wattage}W` : ''}
                    </div>
                  )}
                </div>

                <select
                  value={current?.id || ''}
                  onChange={(e) => {
                    const pid = Number(e.target.value);
                    const found = options.find((o) => o.id === pid);
                    setSelected((prev) => ({ ...prev, [slot.key]: found }));
                  }}
                  className="w-full flex-1 rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-[#2A3240] dark:bg-[#0D1015] dark:text-slate-100"
                >
                  <option value="">
                    {lang === 'ar' ? `-- اختر ${slot.labelAr} --` : `-- Select ${slot.labelEn} --`}
                  </option>
                  {options.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {(lang === 'ar' ? opt.name_ar : opt.name_en)} — {opt.price_egp.toLocaleString('en-US')} {currency}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        <aside className="h-fit space-y-4 rounded-[6px] border border-slate-200 bg-white p-5 dark:border-[#2A3240] dark:bg-[#151A22]">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-[#2A3240]">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {lang === 'ar' ? 'ملخص التجميعة' : 'Build Summary'}
            </span>
            <span className="font-mono-num text-xs text-slate-500">
              {selectedList.length}/9 {lang === 'ar' ? 'قطعة' : 'Parts'}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-[4px] bg-slate-50 p-3 dark:bg-[#0D1015]">
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <Zap className="h-4 w-4 text-amber-500" />
              <span>{lang === 'ar' ? 'الاستهلاك المقدر' : 'Estimated Wattage'}</span>
            </div>
            <span className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
              {evaluation.wattage} W
            </span>
          </div>

          <div className="flex items-center justify-between rounded-[4px] bg-slate-50 p-3 dark:bg-[#0D1015]">
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <Cpu className="h-4 w-4 text-amber-500" />
              <span>{lang === 'ar' ? 'السعر الإجمالي' : 'Total Build Price'}</span>
            </div>
            <span className="font-mono-num text-xl font-bold text-amber-600 dark:text-amber-400">
              {evaluation.total.toLocaleString('en-US')} {currency}
            </span>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={selectedList.length === 0}
              onClick={() => onAddBuildToCart(selectedList)}
              className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-amber-500 px-4 py-2.5 text-sm font-bold text-[#0D1015] hover:bg-amber-400 disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>{lang === 'ar' ? 'أضف التجميعة للسلة' : 'Add Build to Cart'}</span>
            </button>

            <button
              type="button"
              disabled={saving || selectedList.length === 0}
              onClick={handleSaveBuild}
              className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-slate-100 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{lang === 'ar' ? 'احفظ التجميعة' : 'Save Build'}</span>
            </button>

            <button
              type="button"
              onClick={handleCompareKeyParts}
              className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-amber-500 dark:border-[#2A3240] dark:text-slate-300"
            >
              <Scale className="h-4 w-4" />
              <span>{lang === 'ar' ? 'قارن التجميعة' : 'Compare Build'}</span>
            </button>
          </div>

          {savedCode && (
            <div className="rounded-[4px] border border-emerald-500/60 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
              {lang === 'ar' ? 'تم حفظ التجميعة بنجاح. كود المشاركة:' : 'Build saved. Shareable ID:'}{' '}
              <strong className="font-mono-num">{savedCode}</strong>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-[4px] border border-red-500/60 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
              {errorMsg}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};
