import React, { useEffect, useState } from 'react';
import { Award, Scale, Trash2, TrendingUp } from 'lucide-react';
import type { Lang, Product } from '../types';
import { apiRequest } from '../utils/apiClient';
import { BenchmarkBars } from './BenchmarkBars';

interface ComparedProduct extends Product {
  average_score: number;
  value_ratio: number;
}

interface CompareViewProps {
  compareIds: number[];
  lang: Lang;
  onRemoveCompare: (id: number) => void;
  onClearCompare: () => void;
  onAddToCart: (p: Product) => void;
}

export const CompareView: React.FC<CompareViewProps> = ({
  compareIds,
  lang,
  onRemoveCompare,
  onClearCompare,
  onAddToCart,
}) => {
  const [data, setData] = useState<{
    products: ComparedProduct[];
    overallWinnerId: number;
    bestValueId: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (compareIds.length < 2) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    apiRequest<{
      products: ComparedProduct[];
      overallWinnerId: number;
      bestValueId: number;
    }>('/api/products/compare', {
      method: 'POST',
      body: JSON.stringify({ productIds: compareIds }),
    })
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [compareIds]);

  const currency = lang === 'ar' ? 'ج.م' : 'EGP';

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-[#2A3240]">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {lang === 'ar' ? 'مقارنة الهاردوير ومؤشرات الأداء' : 'Hardware & Benchmark Comparison'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {lang === 'ar'
              ? 'قارن بين 2 أو 3 منتجات جنباً إلى جنب مع حساب الفائز العام والأفضل كقيمة مقابل السعر.'
              : 'Compare 2 or 3 products side-by-side with automatic Overall Winner & Best Value badges.'}
          </p>
        </div>
        {compareIds.length > 0 && (
          <button
            type="button"
            onClick={onClearCompare}
            className="flex items-center gap-1.5 rounded-[4px] border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-red-500 hover:text-red-500 dark:border-[#2A3240] dark:text-slate-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'مسح المقارنة' : 'Clear All'}</span>
          </button>
        )}
      </div>

      {compareIds.length < 2 && (
        <div className="flex flex-col items-center justify-center rounded-[6px] border border-slate-200 bg-white p-12 text-center dark:border-[#2A3240] dark:bg-[#151A22]">
          <Scale className="mb-3 h-10 w-10 text-amber-500" />
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'ar'
              ? `تم تحديد ${compareIds.length} منتج. أضف منتجين أو 3 منتجات من الكتالوج لبدء المقارنة.`
              : `${compareIds.length} item selected. Add 2 or 3 products from the catalog to compare side-by-side.`}
          </p>
        </div>
      )}

      {loading && (
        <div className="py-12 text-center text-sm text-slate-500">
          {lang === 'ar' ? 'جاري حساب المقارنة...' : 'Calculating benchmarks...'}
        </div>
      )}

      {data && !loading && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.products.map((p) => {
            const isWinner = p.id === data.overallWinnerId;
            const isValue = p.id === data.bestValueId;
            const title = lang === 'ar' ? p.name_ar : p.name_en;
            return (
              <div
                key={p.id}
                className="flex flex-col rounded-[6px] border border-slate-200 bg-white p-5 dark:border-[#2A3240] dark:bg-[#151A22]"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2 text-xs font-bold">
                    {isWinner && (
                      <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Award className="h-4 w-4" />
                        {lang === 'ar' ? 'الفائز العام' : 'Overall Winner'}
                      </span>
                    )}
                    {isValue && (
                      <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                        <TrendingUp className="h-4 w-4" />
                        {lang === 'ar' ? 'الأفضل كقيمة مقابل السعر' : 'Best Value for Money'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveCompare(p.id)}
                    className="text-xs text-slate-400 hover:text-red-500"
                  >
                    {lang === 'ar' ? 'إزالة' : 'Remove'}
                  </button>
                </div>

                <div className="mb-4 aspect-[4/3] overflow-hidden rounded-[4px] bg-slate-100 dark:bg-[#0D1015]">
                  <img src={p.image_url} alt={title} className="h-full w-full object-cover" />
                </div>

                <h3 className="min-h-[3rem] text-base font-bold text-slate-900 dark:text-white">{title}</h3>
                <div className="my-2 font-mono-num text-xl font-bold text-amber-600 dark:text-amber-400">
                  {p.price_egp.toLocaleString('en-US')} {currency}
                </div>

                <div className="my-4 rounded-[4px] border border-slate-200 bg-slate-50 p-3.5 dark:border-[#2A3240] dark:bg-[#0D1015]">
                  <BenchmarkBars
                    gaming={p.gaming_score}
                    productivity={p.productivity_score}
                    rendering={p.rendering_score}
                    lang={lang}
                    compact
                  />
                </div>

                <table className="mb-4 w-full border-collapse text-xs">
                  <tbody>
                    <tr className="border-b border-slate-200 dark:border-[#222936]">
                      <th className="py-2 text-start text-slate-500">Rating</th>
                      <td className="py-2 font-mono-num text-end font-semibold">★ {p.rating.toFixed(1)}</td>
                    </tr>
                    <tr className="border-b border-slate-200 dark:border-[#222936]">
                      <th className="py-2 text-start text-slate-500">Warranty</th>
                      <td className="py-2 font-mono-num text-end">{p.warranty_months} Months</td>
                    </tr>
                    {Object.entries(p.specs).map(([k, v]) => (
                      <tr key={k} className="border-b border-slate-200 last:border-0 dark:border-[#222936]">
                        <th className="py-2 text-start uppercase text-slate-500">{k}</th>
                        <td className="py-2 text-end text-slate-800 dark:text-slate-200">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <button
                  type="button"
                  onClick={() => onAddToCart(p)}
                  className="mt-auto rounded-[4px] bg-amber-500 px-4 py-2 text-xs font-bold text-[#0D1015] hover:bg-amber-400"
                >
                  {lang === 'ar' ? 'أضف للسلة' : 'Add to Cart'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
