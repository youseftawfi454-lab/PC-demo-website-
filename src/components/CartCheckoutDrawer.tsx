import React, { useEffect, useState } from 'react';
import { Check, Copy, Printer, ShoppingBag, Upload, X } from 'lucide-react';
import type { CartItem, CustomerProfile, Governorate, Lang, OrderRecord } from '../types';
import { apiRequest } from '../utils/apiClient';

interface CartCheckoutDrawerProps {
  open: boolean;
  cart: CartItem[];
  governorates: Governorate[];
  customer?: CustomerProfile | null;
  lang: Lang;
  onClose: () => void;
  onUpdateQty: (productId: number, delta: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  cart,
  governorates,
  customer,
  lang,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [governorate, setGovernorate] = useState('cairo');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'instapay'>('cod');
  const [instapayConfig, setInstapayConfig] = useState({ instapayNumber: '', instapayName: 'PC ZONE EGYPT' });
  const [instapayRef, setInstapayRef] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    apiRequest<{ instapayNumber: string; instapayName: string }>('/api/config/payment')
      .then((res) => setInstapayConfig(res))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open || !customer) return;
    setCustomerName((prev) => prev || customer.fullName);
    setCustomerPhone((prev) => prev || customer.phone);
    if (customer.defaultGovernorate) {
      const matched = governorates.find(
        (g) =>
          g.id === customer.defaultGovernorate ||
          g.name_ar === customer.defaultGovernorate ||
          g.name_en === customer.defaultGovernorate
      );
      if (matched) setGovernorate(matched.id);
    }
    if (customer.defaultAddress) {
      setAddress((prev) => prev || customer.defaultAddress || '');
    }
  }, [open, customer, governorates]);

  if (!open) return null;

  const currency = lang === 'ar' ? 'ج.م' : 'EGP';
  const subtotal = cart.reduce((s, item) => s + item.price_egp * item.quantity, 0);
  const selectedGov = governorates.find((g) => g.id === governorate) || governorates[0];
  const shippingFee = selectedGov ? selectedGov.shipping_egp : 75;
  const total = subtotal + (cart.length > 0 ? shippingFee : 0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError(lang === 'ar' ? 'مسموح بصور JPG و PNG فقط' : 'Only .jpg and .png files are accepted');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError(lang === 'ar' ? 'الحد الأقصى لحجم الإيصال 2 ميجابايت' : 'Max receipt size is 2MB');
      return;
    }
    setError(null);
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  };

  const handleCopyInstapay = () => {
    navigator.clipboard?.writeText(instapayConfig.instapayNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cart.length === 0) {
      setError(lang === 'ar' ? 'السلة فارغة' : 'Cart is empty');
      return;
    }
    if (!/^01[0125][0-9]{8}$/.test(customerPhone.trim())) {
      setError(
        lang === 'ar'
          ? 'يرجى إدخال رقم موبايل مصري صحيح (010 / 011 / 012 / 015)'
          : 'Enter a valid Egyptian mobile number (010/011/012/015 + 8 digits)'
      );
      return;
    }
    if (paymentMethod === 'instapay' && !receiptFile) {
      setError(lang === 'ar' ? 'يرجى إرفاق صورة إيصال تحويل إنستاباي (.jpg أو .png)' : 'Please upload InstaPay receipt (.jpg/.png)');
      return;
    }

    setSubmitting(true);
    try {
      const itemsPayload = cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity }));
      let res: { order: OrderRecord };

      if (paymentMethod === 'instapay' && receiptFile) {
        const fd = new FormData();
        fd.append('customer_name', customerName);
        fd.append('customer_phone', customerPhone);
        fd.append('governorate', governorate);
        fd.append('address_details', address);
        fd.append('payment_method', 'instapay');
        fd.append('instapay_reference', instapayRef);
        fd.append('items', JSON.stringify(itemsPayload));
        fd.append('receipt', receiptFile);
        res = await apiRequest<{ order: OrderRecord }>('/api/orders', { method: 'POST', body: fd });
      } else {
        res = await apiRequest<{ order: OrderRecord }>('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            customer_name: customerName,
            customer_phone: customerPhone,
            governorate,
            address_details: address,
            payment_method: 'cod',
            items: itemsPayload,
          }),
        });
      }

      setConfirmedOrder(res.order);
      onClearCart();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-s border-slate-200 bg-white p-6 dark:border-[#2A3240] dark:bg-[#151A22]">
        <div className="no-print mb-5 flex items-center justify-between border-b border-slate-200 pb-4 dark:border-[#2A3240]">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <ShoppingBag className="h-5 w-5 text-amber-500" />
            <span>{lang === 'ar' ? 'سلة التسوق وإتمام الطلب' : 'Shopping Cart & Checkout'}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            className="rounded-[4px] border border-slate-300 p-1.5 text-slate-500 hover:text-slate-900 dark:border-[#2A3240] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="space-y-4 rounded-[6px] border border-emerald-500/50 bg-emerald-500/10 p-5">
            <div className="text-base font-bold text-emerald-700 dark:text-emerald-300">
              {confirmedOrder.payment_method === 'instapay'
                ? 'تم استلام طلبك، هنأكد التحويل ونكلمك'
                : lang === 'ar'
                ? 'تم تسجيل طلبك بنجاح — الدفع عند الاستلام'
                : 'Order confirmed — Cash on Delivery'}
            </div>
            <div className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
              {confirmedOrder.order_number}
            </div>
            <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
              <div>{confirmedOrder.customer_name} · {confirmedOrder.customer_phone}</div>
              <div>{confirmedOrder.governorate} — {confirmedOrder.address_details}</div>
              <div>{confirmedOrder.payment_status}</div>
            </div>
            <div className="border-t border-slate-300 pt-3 dark:border-[#2A3240]">
              {(confirmedOrder.items || []).map((it, i) => (
                <div key={i} className="flex justify-between py-1 text-xs">
                  <span>{lang === 'ar' ? it.item_name_ar : it.item_name_en} × {it.quantity}</span>
                  <span className="font-mono-num">{it.line_total_egp.toLocaleString('en-US')} {currency}</span>
                </div>
              ))}
              <div className="mt-2 flex justify-between border-t border-slate-300 pt-2 font-mono-num text-sm font-bold dark:border-[#2A3240]">
                <span>{lang === 'ar' ? 'الإجمالي شامل الشحن' : 'Total incl. Shipping'}</span>
                <span>{confirmedOrder.total_egp.toLocaleString('en-US')} {currency}</span>
              </div>
            </div>
            <div className="no-print flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-[4px] bg-amber-500 px-4 py-2 text-xs font-bold text-[#0D1015]"
              >
                <Printer className="h-4 w-4" />
                <span>{lang === 'ar' ? 'طباعة الفاتورة' : 'Print Receipt'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="rounded-[4px] border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-[#2A3240]"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 space-y-3">
              {cart.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  {lang === 'ar' ? 'السلة فارغة حالياً' : 'Your cart is currently empty.'}
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between gap-3 rounded-[4px] border border-slate-200 p-3 dark:border-[#2A3240]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {lang === 'ar' ? item.name_ar : item.name_en}
                      </div>
                      <div className="font-mono-num text-xs text-amber-600 dark:text-amber-400">
                        {item.price_egp.toLocaleString('en-US')} {currency}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product_id, -1)}
                        className="h-7 w-7 rounded-[4px] border border-slate-300 text-xs font-bold dark:border-[#2A3240]"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-mono-num text-xs">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product_id, 1)}
                        className="h-7 w-7 rounded-[4px] border border-slate-300 text-xs font-bold dark:border-[#2A3240]"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product_id)}
                        className="ms-1 text-xs text-red-500 hover:underline"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <form onSubmit={handleSubmit} className="space-y-3 border-t border-slate-200 pt-5 dark:border-[#2A3240]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'ar' ? 'بيانات الشحن والدفع' : 'Shipping & Payment Details'}
                </h3>

                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={lang === 'ar' ? 'الاسم بالكامل' : 'Customer Full Name'}
                  className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                />
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="010 / 011 / 012 / 015 XXXXXXXX"
                  className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 font-mono-num text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                />
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                >
                  {governorates.map((g) => (
                    <option key={g.id} value={g.id}>
                      {lang === 'ar' ? g.name_ar : g.name_en} (+{g.shipping_egp} {currency})
                    </option>
                  ))}
                </select>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={lang === 'ar' ? 'العنوان بالتفصيل (الشارع، الدور، علامة مميزة)' : 'Detailed Street Address & Landmark'}
                  className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                />

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`rounded-[4px] border px-3 py-2.5 text-xs font-bold ${
                      paymentMethod === 'cod'
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-slate-300 dark:border-[#2A3240]'
                    }`}
                  >
                    {lang === 'ar' ? 'الدفع عند الاستلام (COD)' : 'Cash on Delivery (COD)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('instapay')}
                    className={`rounded-[4px] border px-3 py-2.5 text-xs font-bold ${
                      paymentMethod === 'instapay'
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-slate-300 dark:border-[#2A3240]'
                    }`}
                  >
                    {lang === 'ar' ? 'الدفع عبر إنستاباي (InstaPay)' : 'InstaPay Transfer'}
                  </button>
                </div>

                {paymentMethod === 'cod' ? (
                  <div className="space-y-1 rounded-[4px] border border-emerald-500/50 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-300">
                    <div>• هتدفع كاش لما الاوردر يوصلك</div>
                    <div>• مصاريف الشحن هتتدفع مع الاوردر</div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-[4px] border border-amber-500/50 bg-amber-500/10 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-slate-600 dark:text-slate-300">
                          {lang === 'ar' ? 'رقم/حساب إنستاباي:' : 'InstaPay Account:'}{' '}
                          <strong className="font-mono-num text-sm text-slate-900 dark:text-white">
                            {instapayConfig.instapayNumber}
                          </strong>
                        </div>
                        <div className="text-slate-600 dark:text-slate-400">{instapayConfig.instapayName}</div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyInstapay}
                        className="flex items-center gap-1 rounded-[4px] border border-amber-500 bg-amber-500 px-2.5 py-1.5 font-bold text-[#0D1015]"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ رقم انستاباي' : 'Copy Number')}</span>
                      </button>
                    </div>

                    <div className="font-mono-num font-bold text-slate-900 dark:text-white">
                      {lang === 'ar' ? 'المبلغ المطلوب تحويله:' : 'Exact Amount Due:'} {total.toLocaleString('en-US')} {currency}
                    </div>

                    <input
                      type="text"
                      value={instapayRef}
                      onChange={(e) => setInstapayRef(e.target.value)}
                      placeholder="رقم التحويل أو اسم المحول منه (اختياري)"
                      className="w-full rounded-[4px] border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
                    />

                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-dashed border-amber-500 bg-white/60 px-3 py-3 text-xs font-semibold dark:bg-[#0D1015]">
                      <Upload className="h-4 w-4 text-amber-500" />
                      <span>
                        {receiptFile
                          ? receiptFile.name
                          : lang === 'ar'
                          ? 'ارفع صورة إيصال التحويل (.jpg أو .png بحد أقصى 2MB)'
                          : 'Upload InstaPay Receipt (.jpg or .png, max 2MB)'}
                      </span>
                      <input type="file" accept=".jpg,.jpeg,.png" onChange={handleFileChange} className="hidden" />
                    </label>

                    {receiptPreview && (
                      <img src={receiptPreview} alt="Receipt Preview" className="max-h-36 rounded-[4px] border border-slate-300" />
                    )}
                  </div>
                )}

                <div className="space-y-1 rounded-[4px] bg-slate-50 p-3 text-xs dark:bg-[#0D1015]">
                  <div className="flex justify-between">
                    <span>{lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}</span>
                    <span className="font-mono-num">{subtotal.toLocaleString('en-US')} {currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{lang === 'ar' ? 'مصاريف الشحن' : 'Shipping'}</span>
                    <span className="font-mono-num">{shippingFee.toLocaleString('en-US')} {currency}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 font-mono-num text-sm font-bold text-amber-600 dark:border-[#2A3240] dark:text-amber-400">
                    <span>{lang === 'ar' ? 'الإجمالي' : 'Total'}</span>
                    <span>{total.toLocaleString('en-US')} {currency}</span>
                  </div>
                </div>

                {error && (
                  <div className="rounded-[4px] border border-red-500 bg-red-500/10 p-2.5 text-xs text-red-600 dark:text-red-400">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-[4px] bg-amber-500 px-4 py-3 text-sm font-bold text-[#0D1015] hover:bg-amber-400 disabled:opacity-50"
                >
                  {submitting
                    ? lang === 'ar'
                      ? 'جاري التنفيذ...'
                      : 'Processing...'
                    : paymentMethod === 'instapay'
                    ? 'تأكيد الدفع'
                    : lang === 'ar'
                    ? 'تأكيد الطلب'
                    : 'Confirm Order'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};
