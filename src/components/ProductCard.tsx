import React, { useState } from 'react';
import { Check, Cpu, Scale, ShoppingCart } from 'lucide-react';
import type { Lang, Product } from '../types';

interface ProductCardProps {
  product: Product;
  lang: Lang;
  inCompare: boolean;
  onView: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleCompare: (productId: number) => void;
}

const shortenSpec = (val?: string) => {
  if (!val) return '';
  return val
    .replace(/^NVIDIA\s+/i, '')
    .replace(/^GeForce\s+/i, '')
    .replace(/^AMD\s+/i, '')
    .replace(/^Intel\s+Core\s+/i, '')
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
};

function getCardSpecItems(product: Product): string[] {
  const s = product.specs || {};
  const slug = product.category_slug;
  const items: string[] = [];

  if (slug === 'laptops' || slug === 'prebuilt-pcs') {
    if (s.gpu) items.push(shortenSpec(s.gpu).split(' ').slice(0, 3).join(' '));
    if (s.cpu) items.push(shortenSpec(s.cpu).split(' ').slice(0, 2).join(' '));
    if (s.ram) items.push(shortenSpec(s.ram).split(' ').slice(0, 2).join(' '));
    if (s.storage) items.push(shortenSpec(s.storage).split(' ').slice(0, 2).join(' '));
  } else if (slug === 'gpus') {
    if (s.gpu) items.push(shortenSpec(s.gpu).split(' ').slice(0, 3).join(' '));
    if (s.bus) items.push(s.bus);
    if (s.recommended_psu) items.push(`PSU ${s.recommended_psu}+`);
  } else if (slug === 'cpus') {
    if (s.socket) items.push(s.socket);
    if (s.cpu) items.push(shortenSpec(s.cpu).replace(/\s*up to.*/i, ''));
    if (s.tdp) items.push(`TDP ${s.tdp}`);
  } else if (slug === 'motherboards') {
    if (s.socket) items.push(s.socket);
    if (s.ram_type) items.push(shortenSpec(s.ram_type));
    if (s.form_factor) items.push(s.form_factor);
  } else if (slug === 'ram') {
    if (s.ram) items.push(shortenSpec(s.ram));
    if (s.speed) items.push(s.speed);
  } else if (slug === 'storage') {
    if (s.storage) items.push(shortenSpec(s.storage));
    if (s.read_speed) items.push(s.read_speed);
    if (s.rpm) items.push(s.rpm);
  } else if (slug === 'psu') {
    if (s.wattage) items.push(s.wattage.split(' ')[0]);
    if (s.efficiency) items.push(s.efficiency);
  } else if (slug === 'monitors') {
    if (s.display) items.push(s.display.replace(/\s+\d+x\d+/, ''));
    if (s.refresh_rate) items.push(s.refresh_rate);
    if (s.response_time) items.push(s.response_time);
  } else {
    Object.entries(s)
      .filter(([k]) => k !== 'warranty')
      .slice(0, 3)
      .forEach(([, v]) => items.push(shortenSpec(v)));
  }

  return items.filter(Boolean).slice(0, 3);
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  lang,
  inCompare,
  onView,
  onAddToCart,
  onToggleCompare,
}) => {
  const [imgError, setImgError] = useState(false);
  const title = lang === 'ar' ? product.name_ar : product.name_en;
  const categoryName = lang === 'ar' ? product.category_name_ar : product.category_name_en;
  const branchText = lang === 'ar' ? product.branch_availability_ar : product.branch_availability_en;
  const currency = lang === 'ar' ? 'ج.م' : 'EGP';
  const specItems = getCardSpecItems(product);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[6px] border border-slate-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 dark:border-[#2A3240] dark:bg-[#151A22]">
      <button
        type="button"
        onClick={() => onView(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-start dark:bg-[#0D1015]"
      >
        {!imgError ? (
          <img
            src={product.image_url}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#151A22] to-[#0D1015] p-4 text-slate-400">
            <Cpu className="h-8 w-8 text-amber-500" />
            <span className="line-clamp-1 text-xs font-medium">{product.brand}</span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{product.brand}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{product.warranty_months}M</span>
        </div>

        <h3
          onClick={() => onView(product)}
          className="line-clamp-2 min-h-[2.75rem] cursor-pointer text-[15px] font-semibold leading-snug text-slate-900 hover:text-amber-600 dark:text-slate-100 dark:hover:text-amber-400"
        >
          {title}
        </h3>

        {specItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {specItems.map((spec, idx) => (
              <span
                key={`${product.id}-spec-${idx}`}
                className="font-mono-num rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-[#222936] dark:bg-[#0D1015] dark:text-slate-300"
              >
                {spec}
              </span>
            ))}
          </div>
        )}

        <div className="text-xs text-emerald-700 dark:text-emerald-400">
          {product.stock > 0 ? branchText : lang === 'ar' ? 'نفد المخزون' : 'Out of Stock'}
        </div>

        <div className="mt-auto border-t border-slate-100 pt-3 dark:border-[#222936]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono-num text-lg font-bold text-amber-600 dark:text-amber-400">
              {product.price_egp.toLocaleString('en-US')} {currency}
            </span>
            {product.old_price_egp && (
              <span className="font-mono-num text-xs text-slate-400 line-through">
                {product.old_price_egp.toLocaleString('en-US')}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => onAddToCart(product)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-amber-500 px-3 py-2 text-xs font-bold text-[#0D1015] transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'أضف للسلة' : 'Add to Cart'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              title={lang === 'ar' ? 'أضف للمقارنة' : 'Add to Compare'}
              className={`flex items-center justify-center gap-1 rounded-[4px] border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                inCompare
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-slate-200'
              }`}
            >
              {inCompare ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
              <span>{lang === 'ar' ? 'قارن' : 'Compare'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
