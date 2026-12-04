import React from 'react';
import { MapPin, Scale, ShieldCheck, ShoppingCart, Truck, X } from 'lucide-react';
import type { Lang, Product } from '../types';
import { BenchmarkBars } from './BenchmarkBars';

interface ProductModalProps {
  product: Product | null;
  lang: Lang;
  inCompare: boolean;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onToggleCompare: (productId: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  lang,
  inCompare,
  onClose,
  onAddToCart,
  onToggleCompare,
}) => {
  if (!product) return null;

  const title = lang === 'ar' ? product.name_ar : product.name_en;
  const currency = lang === 'ar' ? 'ج.م' : 'EGP';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[6px] border border-slate-200 bg-white p-6 dark:border-[#2A3240] dark:bg-[#151A22]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 end-4 rounded-[4px] border border-slate-300 p-2 text-slate-600 hover:bg-slate-100 dark:border-[#2A3240] dark:text-slate-300 dark:hover:bg-[#1E2530]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div className="aspect-[4/3] overflow-hidden rounded-[6px] border border-slate-200 bg-slate-100 dark:border-[#2A3240] dark:bg-[#0D1015]">
              <img
                src={product.image_url}
                alt={title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="rounded-[6px] border border-slate-200 bg-slate-50 p-4 dark:border-[#2A3240] dark:bg-[#0D1015]">
              <h4 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'ar' ? 'مؤشرات الأداء (0 - 100)' : 'Hardware Benchmark Scores (0 - 100)'}
              </h4>
              <BenchmarkBars
                gaming={product.gaming_score}
                productivity={product.productivity_score}
                rendering={product.rendering_score}
                lang={lang}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span>{product.brand}</span>
              <span className="mx-1.5">·</span>
              <span className="font-mono-num">{product.sku}</span>
              <span className="mx-1.5">·</span>
              <span className="font-mono-num">★ {product.rating.toFixed(1)} ({product.reviews_count})</span>
            </div>

            <h2 className="text-xl font-bold leading-snug text-slate-900 dark:text-white">{title}</h2>

            <div className="flex items-baseline gap-3">
              <span className="font-mono-num text-2xl font-bold text-amber-600 dark:text-amber-400">
                {product.price_egp.toLocaleString('en-US')} {currency}
              </span>
              {product.old_price_egp && (
                <span className="font-mono-num text-sm text-slate-400 line-through">
                  {product.old_price_egp.toLocaleString('en-US')} {currency}
                </span>
              )}
            </div>

            <div className="space-y-2 rounded-[6px] border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-[#2A3240] dark:bg-[#0D1015]">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{lang === 'ar' ? product.branch_availability_ar : product.branch_availability_en}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Truck className="h-4 w-4 shrink-0 text-amber-500" />
                <span>{lang === 'ar' ? product.delivery_estimate_ar : product.delivery_estimate_en}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  {lang === 'ar'
                    ? `ضمان ${product.warranty_months} شهر · متبقي ${product.stock} قطعة`
                    : `${product.warranty_months}-Month Warranty · ${product.stock} in stock`}
                </span>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  onAddToCart(product);
                  onClose();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-[4px] bg-amber-500 px-4 py-2.5 text-sm font-bold text-[#0D1015] hover:bg-amber-400 disabled:opacity-50"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>{lang === 'ar' ? 'أضف للسلة' : 'Add to Cart'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(product.id)}
                className={`flex items-center justify-center gap-1.5 rounded-[4px] border px-4 py-2.5 text-sm font-semibold ${
                  inCompare
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'border-slate-300 bg-slate-100 text-slate-800 dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-slate-200'
                }`}
              >
                <Scale className="h-4 w-4" />
                <span>{lang === 'ar' ? 'أضف للمقارنة' : 'Add to Compare'}</span>
              </button>
            </div>

            <div className="mt-1 overflow-hidden rounded-[6px] border border-slate-200 dark:border-[#2A3240]">
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {Object.entries(product.specs).map(([k, v]) => (
                    <tr key={k} className="border-b border-slate-200 last:border-0 dark:border-[#222936]">
                      <th className="w-1/3 bg-slate-50 px-3 py-2 text-start font-semibold uppercase text-slate-600 dark:bg-[#0D1015] dark:text-slate-400">
                        {k}
                      </th>
                      <td className="px-3 py-2 text-slate-800 dark:text-slate-200">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
