import React, { useEffect, useState } from 'react';
import { LogOut, MapPin, MessageSquare, Package, Phone, ShoppingBag, User, X } from 'lucide-react';
import type { CustomerProfile, Governorate, Lang, OrderRecord } from '../types';
import { customerApiRequest, setCustomerAuthToken } from '../utils/apiClient';

interface CustomerModalProps {
  open: boolean;
  lang: Lang;
  customer: CustomerProfile | null;
  governorates: Governorate[];
  onClose: () => void;
  onAuthChange: (customer: CustomerProfile | null) => void;
  onOpenChat: () => void;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({
  open,
  lang,
  customer,
  governorates,
  onClose,
  onAuthChange,
  onOpenChat,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [defaultGov, setDefaultGov] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Order history for logged-in customer
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (!open || !customer) return;
    setLoadingOrders(true);
    customerApiRequest<{ orders: OrderRecord[] }>('/api/customer/orders')
      .then((res) => setOrders(res.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [open, customer]);

  if (!open) return null;

  const currency = lang === 'ar' ? 'ج.م' : 'EGP';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await customerApiRequest<{ token: string; customer: CustomerProfile }>('/api/auth/customer/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      setCustomerAuthToken(res.token);
      onAuthChange(res.customer);
      setPassword('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^01[0125][0-9]{8}$/.test(phone.trim())) {
      setError(
        lang === 'ar'
          ? 'يرجى إدخال رقم موبايل مصري صحيح (010 / 011 / 012 / 015)'
          : 'Enter a valid Egyptian mobile number (010/011/012/015)'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await customerApiRequest<{ token: string; customer: CustomerProfile }>(
        '/api/auth/customer/register',
        {
          method: 'POST',
          body: JSON.stringify({
            full_name: fullName.trim(),
            phone: phone.trim(),
            email: email.trim(),
            password: regPassword,
            default_governorate: defaultGov || null,
            default_address: defaultAddress.trim() || null,
          }),
        }
      );
      setCustomerAuthToken(res.token);
      onAuthChange(res.customer);
      setRegPassword('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await customerApiRequest('/api/auth/customer/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    setCustomerAuthToken(null);
    setOrders([]);
    onAuthChange(null);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[6px] border border-slate-200 bg-white shadow-2xl dark:border-[#2A3240] dark:bg-[#151A22]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-[#2A3240]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-amber-500/15 text-amber-500">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {customer
                  ? lang === 'ar'
                    ? 'حسابي وطلباتي'
                    : 'My Account & Orders'
                  : lang === 'ar'
                  ? 'حساب العميل — PC ZONE EGYPT'
                  : 'Customer Account — PC ZONE EGYPT'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {customer
                  ? customer.email
                  : lang === 'ar'
                  ? 'تابع طلباتك واحفظ محادثات الدعم الفني'
                  : 'Track orders & sync live support chat history'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            className="rounded-[4px] border border-slate-300 p-1.5 text-slate-500 hover:border-amber-500 hover:text-slate-900 dark:border-[#2A3240] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!customer ? (
            <div>
              <div className="mb-5 grid grid-cols-2 gap-2 rounded-[4px] bg-slate-100 p-1 dark:bg-[#0D1015]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`rounded-[4px] py-2 text-xs font-bold transition-colors ${
                    mode === 'login'
                      ? 'bg-amber-500 text-[#0D1015]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`rounded-[4px] py-2 text-xs font-bold transition-colors ${
                    mode === 'register'
                      ? 'bg-amber-500 text-[#0D1015]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {lang === 'ar' ? 'إنشاء حساب جديد' : 'Create Account'}
                </button>
              </div>

              {mode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {lang === 'ar' ? 'البريد الإلكتروني أو رقم الموبايل' : 'Email or Mobile Number'}
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={lang === 'ar' ? '010xxxxxxxx أو name@email.com' : '010xxxxxxxx or name@email.com'}
                      className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                    />
                  </div>

                  {error && (
                    <div className="rounded-[4px] border border-red-500 bg-red-500/10 p-2.5 text-xs text-red-600 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-[4px] bg-amber-500 py-2.5 text-sm font-bold text-[#0D1015] hover:bg-amber-400 disabled:opacity-50"
                  >
                    {submitting
                      ? lang === 'ar'
                        ? 'جاري الدخول...'
                        : 'Signing in...'
                      : lang === 'ar'
                      ? 'دخول لحسابي'
                      : 'Sign In'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {lang === 'ar' ? 'الاسم بالكامل *' : 'Full Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={lang === 'ar' ? 'أحمد محمد' : 'Ahmed Mohamed'}
                        className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {lang === 'ar' ? 'رقم الموبايل المصري *' : 'Egyptian Mobile *'}
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01012345678"
                        className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 font-mono-num text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {lang === 'ar' ? 'البريد الإلكتروني *' : 'Email Address *'}
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ahmed@example.com"
                        className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {lang === 'ar' ? 'كلمة المرور (6+ أحرف) *' : 'Password (6+ chars) *'}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {lang === 'ar' ? 'المحافظة الافتراضية (اختياري)' : 'Default Governorate (Optional)'}
                    </label>
                    <select
                      value={defaultGov}
                      onChange={(e) => setDefaultGov(e.target.value)}
                      className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                    >
                      <option value="">{lang === 'ar' ? '-- اختر المحافظة --' : '-- Select Governorate --'}</option>
                      {governorates.map((g) => (
                        <option key={g.id} value={g.id}>
                          {lang === 'ar' ? g.name_ar : g.name_en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {lang === 'ar' ? 'العنوان الافتراضي (اختياري)' : 'Default Address (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={defaultAddress}
                      onChange={(e) => setDefaultAddress(e.target.value)}
                      placeholder={lang === 'ar' ? 'الشارع، الدور، علامة مميزة' : 'Street, floor, landmark'}
                      className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
                    />
                  </div>

                  {error && (
                    <div className="rounded-[4px] border border-red-500 bg-red-500/10 p-2.5 text-xs text-red-600 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-[4px] bg-amber-500 py-2.5 text-sm font-bold text-[#0D1015] hover:bg-amber-400 disabled:opacity-50"
                  >
                    {submitting
                      ? lang === 'ar'
                        ? 'جاري إنشاء الحساب...'
                        : 'Creating account...'
                      : lang === 'ar'
                      ? 'إنشاء الحساب والدخول'
                      : 'Create Account'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Profile Summary Card */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-slate-200 bg-slate-50 p-4 dark:border-[#2A3240] dark:bg-[#0D1015]">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{customer.fullName}</div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1 font-mono-num">
                      <Phone className="h-3.5 w-3.5 text-amber-500" />
                      {customer.phone}
                    </span>
                    {customer.defaultGovernorate && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-amber-500" />
                        {governorates.find((g) => g.id === customer.defaultGovernorate)?.[
                          lang === 'ar' ? 'name_ar' : 'name_en'
                        ] || customer.defaultGovernorate}
                      </span>
                    )}
                  </div>
                  {customer.defaultAddress && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{customer.defaultAddress}</div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenChat();
                    }}
                    className="flex items-center gap-1.5 rounded-[4px] border border-amber-500/60 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 hover:bg-amber-500/20 dark:text-amber-400"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'محادثاتي' : 'My Chat'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 rounded-[4px] border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'خروج' : 'Sign Out'}</span>
                  </button>
                </div>
              </div>

              {/* Order History */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <Package className="h-4 w-4 text-amber-500" />
                    <span>
                      {lang === 'ar' ? 'سجل طلباتي' : 'Order History'} ({orders.length})
                    </span>
                  </h3>
                </div>

                {loadingOrders ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    {lang === 'ar' ? 'جاري تحميل الطلبات...' : 'Loading order history...'}
                  </div>
                ) : orders.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 rounded-[6px] border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500 dark:border-[#2A3240]">
                    <ShoppingBag className="h-6 w-6 text-slate-400" />
                    <span>
                      {lang === 'ar' ? 'لا توجد طلبات مسجلة على هذا الحساب بعد.' : 'No orders found on this account yet.'}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-[6px] border border-slate-200 bg-white p-3.5 text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-[#222936]">
                          <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                            {o.order_number}
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-500">
                            {new Date(o.created_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">{o.order_status}</span>
                          <span className="text-slate-600 dark:text-slate-400">{o.payment_status}</span>
                        </div>
                        {o.items && o.items.length > 0 && (
                          <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 dark:border-[#222936]">
                            {o.items.map((it, idx) => (
                              <div key={idx} className="flex justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                                <span className="truncate">
                                  {lang === 'ar' ? it.item_name_ar : it.item_name_en} × {it.quantity}
                                </span>
                                <span className="font-mono-num shrink-0">
                                  {it.line_total_egp.toLocaleString('en-US')} {currency}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 font-mono-num font-bold text-amber-600 dark:border-[#222936] dark:text-amber-400">
                          <span>{lang === 'ar' ? 'الإجمالي' : 'Total'}</span>
                          <span>
                            {o.total_egp.toLocaleString('en-US')} {currency}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
