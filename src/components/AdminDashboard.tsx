import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, ExternalLink, History, ImagePlus, MessageSquare, Send, Shield, Users, X } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import type { ChatMessage, ChatRoom, Lang, OrderRecord, Product, StaffRole } from '../types';
import { apiRequest, getStaffAuthToken, setStaffAuthToken } from '../utils/apiClient';

interface AdminDashboardProps {
  lang: Lang;
  onProductsUpdated: () => void;
}

interface StaffMember {
  id: number;
  full_name: string;
  email: string;
  role: StaffRole;
  is_active: boolean;
}

interface AuditLog {
  id: number;
  user_email: string;
  action_type: string;
  target_entity: string;
  target_id: string | null;
  created_at: string;
}

function formatChatTime(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ lang, onProductsUpdated }) => {
  const [checkingSession, setCheckingSession] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<{ id: number; fullName: string; email: string; role: StaffRole } | null>(null);
  const [tab, setTab] = useState<'orders' | 'products' | 'chat' | 'staff' | 'logs'>('orders');

  // Login / First-run setup form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Admin data
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [roomMessages, setRoomMessages] = useState<ChatMessage[]>([]);
  const [chatReply, setChatReply] = useState('');
  const [customerTypingRoom, setCustomerTypingRoom] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const activeRoomRef = useRef<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Returning Customer History Modal state
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyCustomerName, setHistoryCustomerName] = useState('');
  const [historyCustomerPhone, setHistoryCustomerPhone] = useState('');
  const [historyOrders, setHistoryOrders] = useState<OrderRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Add staff form
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPass, setNewStaffPass] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('sales');

  useEffect(() => {
    activeRoomRef.current = activeRoomCode;
  }, [activeRoomCode]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [roomMessages, customerTypingRoom]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await apiRequest<{
          token?: string;
          user: { id: number; fullName: string; email: string; role: StaffRole };
        }>('/api/auth/me');
        if (!active) return;
        if (me.token) setStaffAuthToken(me.token);
        setUser(me.user);
        setNeedsSetup(false);
      } catch {
        setStaffAuthToken(null);
        try {
          const status = await apiRequest<{ needsSetup: boolean }>('/api/auth/bootstrap-status');
          if (active) setNeedsSetup(status.needsSetup);
        } catch {
          // ignore
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadAllData = async (role: StaffRole) => {
    const [ordRes, prodRes] = await Promise.all([
      apiRequest<{ orders: OrderRecord[] }>('/api/orders'),
      apiRequest<{ products: Product[] }>('/api/products'),
    ]);
    setOrders(ordRes.orders);
    setProducts(prodRes.products);

    if (role === 'full_admin' || role === 'support') {
      const chatRes = await apiRequest<{ rooms: ChatRoom[] }>('/api/chat');
      setRooms(chatRes.rooms);
    }
    if (role === 'full_admin') {
      const [staffRes, logsRes] = await Promise.all([
        apiRequest<{ staff: StaffMember[] }>('/api/staff'),
        apiRequest<{ logs: AuditLog[] }>('/api/staff/logs'),
      ]);
      setStaff(staffRes.staff);
      setLogs(logsRes.logs);
    }
  };

  useEffect(() => {
    if (!user) return;
    loadAllData(user.role);

    const s = io({ withCredentials: true });
    setSocket(s);
    s.emit('staff:online', { token: getStaffAuthToken() });

    s.on('chat:new_room', (room: ChatRoom) => {
      setRooms((prev) => (prev.some((r) => r.room_code === room.room_code) ? prev : [room, ...prev]));
    });

    s.on('chat:room_activity', (payload: { roomCode: string; message: ChatMessage }) => {
      setRooms((prev) =>
        prev.map((r) =>
          r.room_code === payload.roomCode
            ? {
                ...r,
                last_message: payload.message.message_text,
                last_message_at: payload.message.created_at,
                unread_count:
                  activeRoomRef.current === payload.roomCode
                    ? 0
                    : (r.unread_count || 0) + (payload.message.sender_type === 'customer' ? 1 : 0),
              }
            : r
        )
      );
    });

    s.on('chat:message', (msg: ChatMessage) => {
      setRoomMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    });

    s.on('chat:typing', (data: { roomCode?: string; senderType: string; isTyping: boolean }) => {
      if (data.senderType === 'customer' && (!data.roomCode || data.roomCode === activeRoomRef.current)) {
        setCustomerTypingRoom(data.isTyping ? activeRoomRef.current : null);
      }
    });

    return () => {
      s.disconnect();
    };
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const endpoint = needsSetup ? '/api/auth/bootstrap' : '/api/auth/login';
      const body = needsSetup ? { full_name: fullName, email, password } : { email, password };
      const res = await apiRequest<{
        token: string;
        user: { id: number; fullName: string; email: string; role: StaffRole };
      }>(endpoint, { method: 'POST', body: JSON.stringify(body) });

      setStaffAuthToken(res.token);
      setUser(res.user);
      setNeedsSetup(false);
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const handleOrderAction = async (orderId: number, payload: Record<string, string>) => {
    await apiRequest(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    if (user) loadAllData(user.role);
  };

  const handleOpenCustomerHistory = async (order: OrderRecord) => {
    setHistoryCustomerName(order.customer_name);
    setHistoryCustomerPhone(order.customer_phone);
    setHistoryModalOpen(true);
    setHistoryLoading(true);
    try {
      const params = new URLSearchParams();
      if (order.customer_id) params.set('customerId', String(order.customer_id));
      if (order.customer_phone) params.set('phone', order.customer_phone);
      if (order.customer_email) params.set('email', order.customer_email);
      const res = await apiRequest<{ orders: OrderRecord[] }>(`/api/orders/customer-history?${params.toString()}`);
      setHistoryOrders(res.orders || []);
    } catch {
      setHistoryOrders([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleSaveProduct = async (p: Product) => {
    await apiRequest(`/api/products/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({ price_egp: p.price_egp, stock: p.stock }),
    });
    await apiRequest(`/api/benchmarks/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        gaming_score: p.gaming_score,
        productivity_score: p.productivity_score,
        rendering_score: p.rendering_score,
      }),
    });
    onProductsUpdated();
    if (user) loadAllData(user.role);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/staff', {
      method: 'POST',
      body: JSON.stringify({
        full_name: newStaffName,
        email: newStaffEmail,
        password: newStaffPass,
        role: newStaffRole,
      }),
    });
    setNewStaffName('');
    setNewStaffEmail('');
    setNewStaffPass('');
    if (user) loadAllData(user.role);
  };

  const handleOpenRoom = async (roomCode: string) => {
    setActiveRoomCode(roomCode);
    setCustomerTypingRoom(null);
    setRooms((prev) => prev.map((r) => (r.room_code === roomCode ? { ...r, unread_count: 0 } : r)));
    socket?.emit('staff:join_room', { roomCode });
    const res = await apiRequest<{ messages: ChatMessage[] }>(`/api/chat/${roomCode}`);
    setRoomMessages(res.messages);
  };

  const handleSendChatReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatReply.trim() || !activeRoomCode || !socket) return;
    socket.emit('chat:message', {
      roomCode: activeRoomCode,
      messageText: chatReply.trim(),
      senderType: 'staff',
    });
    socket.emit('chat:typing', { roomCode: activeRoomCode, senderType: 'staff', isTyping: false });
    setChatReply('');
  };

  const handleStaffAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeRoomCode || !socket) return;
    const fd = new FormData();
    fd.append('attachment', file);
    try {
      const res = await apiRequest<{ attachmentPath: string }>('/api/chat/upload', { method: 'POST', body: fd });
      socket.emit('chat:message', {
        roomCode: activeRoomCode,
        messageText: lang === 'ar' ? 'صورة مرفقة' : 'Image attachment',
        attachmentPath: res.attachmentPath,
        senderType: 'staff',
      });
    } catch {
      // Ignore invalid attachment
    } finally {
      e.target.value = '';
    }
  };

  if (checkingSession) {
    return (
      <section className="mx-auto max-w-md px-4 py-14 text-center text-xs text-slate-500 dark:text-slate-400">
        {lang === 'ar' ? 'جاري التحقق من جلسة الإدارة...' : 'Verifying admin session...'}
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-[6px] border border-slate-200 bg-white p-6 dark:border-[#2A3240] dark:bg-[#151A22]">
          <div className="mb-4 flex items-center gap-2 text-amber-500">
            <Shield className="h-5 w-5" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              {needsSetup
                ? lang === 'ar'
                  ? 'إعداد حساب المدير الأول'
                  : 'Initial Admin Setup'
                : lang === 'ar'
                ? 'تسجيل دخول الإدارة والموظفين'
                : 'Staff & Admin Login'}
            </h1>
          </div>
          <p className="mb-4 text-xs text-slate-600 dark:text-slate-400">
            {needsSetup
              ? lang === 'ar'
                ? 'أنشئ أول حساب مدير (Full Admin) للوصول إلى لوحة التحكم وإدارة الطلبات والموظفين.'
                : 'Claim the initial Full Admin account to unlock order verification, benchmarks, and RBAC staff controls.'
              : lang === 'ar'
              ? 'أدخل بيانات حسابك للوصول إلى لوحة التحكم.'
              : 'Sign in with your staff email and password.'}
          </p>
          <form onSubmit={handleAuthSubmit} className="space-y-3">
            {needsSetup && (
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Youseftawfi454@gmail.com"
              className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={lang === 'ar' ? 'كلمة المرور (8 أحرف فأكثر)' : 'Password (8+ characters)'}
              className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-[#2A3240] dark:bg-[#0D1015]"
            />
            {authError && (
              <div className="rounded-[4px] border border-red-500 bg-red-500/10 p-2.5 text-xs text-red-500">
                {authError}
              </div>
            )}
            <button
              type="submit"
              className="w-full rounded-[4px] bg-amber-500 py-2.5 text-sm font-bold text-[#0D1015] hover:bg-amber-400"
            >
              {needsSetup
                ? lang === 'ar'
                  ? 'إنشاء حساب المدير والدخول'
                  : 'Create Admin & Enter'
                : lang === 'ar'
                ? 'تسجيل الدخول'
                : 'Sign In'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const activeRoomObj = rooms.find((r) => r.room_code === activeRoomCode) || null;
  const currency = lang === 'ar' ? 'ج.م' : 'EGP';

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#2A3240]">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {lang === 'ar' ? 'لوحة تحكم PC ZONE EGYPT' : 'PC ZONE EGYPT Admin Console'}
          </h1>
          <div className="text-xs text-slate-500">
            {user.fullName} · <span className="font-mono-num text-amber-500">{user.role}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['orders', 'products', 'chat', 'staff', 'logs'] as const).map((tKey) => {
            if ((tKey === 'staff' || tKey === 'logs' || tKey === 'products') && user.role !== 'full_admin') return null;
            if (tKey === 'chat' && user.role === 'sales') return null;
            return (
              <button
                key={tKey}
                type="button"
                onClick={() => setTab(tKey)}
                className={`rounded-[4px] px-3 py-1.5 text-xs font-semibold capitalize ${
                  tab === tKey ? 'bg-amber-500 text-[#0D1015]' : 'border border-slate-300 dark:border-[#2A3240]'
                }`}
              >
                {tKey}
              </button>
            );
          })}
          <button
            type="button"
            onClick={async () => {
              try {
                await apiRequest('/api/auth/logout', { method: 'POST' });
              } catch {
                // ignore logout network error
              }
              setStaffAuthToken(null);
              setUser(null);
            }}
            className="rounded-[4px] border border-red-500/50 px-3 py-1.5 text-xs font-semibold text-red-500"
          >
            {lang === 'ar' ? 'خروج' : 'Logout'}
          </button>
        </div>
      </div>

      {tab === 'orders' && (
        <div className="overflow-x-auto rounded-[6px] border border-slate-200 bg-white dark:border-[#2A3240] dark:bg-[#151A22]">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1015]">
              <tr>
                <th className="p-3 text-start">Order #</th>
                <th className="p-3 text-start">Customer & History</th>
                <th className="p-3 text-start">Total</th>
                <th className="p-3 text-start">Payment & Receipt</th>
                <th className="p-3 text-start">Order Status</th>
                <th className="p-3 text-start">InstaPay Verification</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    {lang === 'ar' ? 'لا توجد طلبات حتى الآن.' : 'No orders placed yet.'}
                  </td>
                </tr>
              )}
              {orders.map((o) => {
                const count = o.customer_order_count || 1;
                const isReturning = Boolean(o.is_returning_customer || count > 1);
                return (
                  <tr key={o.id} className="border-t border-slate-200 dark:border-[#222936]">
                    <td className="p-3 font-mono-num font-bold">{o.order_number}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">{o.customer_name}</span>
                        {isReturning ? (
                          <button
                            type="button"
                            onClick={() => handleOpenCustomerHistory(o)}
                            className="inline-flex items-center gap-1 rounded-[4px] border border-amber-500/60 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 transition-colors hover:bg-amber-500/25 dark:text-amber-300"
                          >
                            <History className="h-3 w-3" />
                            <span>
                              {lang === 'ar' ? `عميل سابق (${count} طلبات)` : `Returning (${count} orders)`}
                            </span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            {lang === 'ar' ? 'عميل أول مرة' : 'First-Time Buyer'}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 font-mono-num text-slate-500">
                        {o.customer_phone} · {o.governorate}
                      </div>
                    </td>
                    <td className="p-3 font-mono-num font-bold text-amber-500">
                      {o.total_egp.toLocaleString('en-US')} EGP
                    </td>
                    <td className="p-3">
                      <div>{o.payment_status}</div>
                      {o.instapay_receipt_path && (
                        <a
                          href={o.instapay_receipt_path}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-amber-500 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>{lang === 'ar' ? 'معاينة الإيصال' : 'View Receipt'}</span>
                        </a>
                      )}
                    </td>
                    <td className="p-3">
                      <select
                        value={o.order_status}
                        disabled={user.role === 'support'}
                        onChange={(e) => handleOrderAction(o.id, { order_status: e.target.value })}
                        className="rounded-[4px] border border-slate-300 bg-slate-50 px-2 py-1 dark:border-[#2A3240] dark:bg-[#0D1015]"
                      >
                        {['جديد', 'بيتجهز', 'تم الشحن', 'تم التوصيل', 'ملغي'].map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3">
                      {o.payment_method === 'instapay' && o.payment_status.includes('بانتظار') && user.role !== 'support' ? (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOrderAction(o.id, { instapay_action: 'approve' })}
                            className="flex items-center gap-1 rounded-[4px] bg-emerald-500 px-2.5 py-1 font-bold text-[#0D1015]"
                          >
                            <Check className="h-3 w-3" />
                            <span>تأكيد التحويل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOrderAction(o.id, { instapay_action: 'reject' })}
                            className="flex items-center gap-1 rounded-[4px] bg-red-500 px-2.5 py-1 font-bold text-white"
                          >
                            <X className="h-3 w-3" />
                            <span>رفض التحويل</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'products' && (
        <div className="overflow-x-auto rounded-[6px] border border-slate-200 bg-white dark:border-[#2A3240] dark:bg-[#151A22]">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1015]">
              <tr>
                <th className="p-3 text-start">SKU</th>
                <th className="p-3 text-start">Product</th>
                <th className="p-3 text-start">Price (EGP)</th>
                <th className="p-3 text-start">Stock</th>
                <th className="p-3 text-start">Gaming / Work / Render</th>
                <th className="p-3 text-start">Save</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-slate-200 dark:border-[#222936]">
                  <td className="p-3 font-mono-num">{p.sku}</td>
                  <td className="p-3 font-medium">{lang === 'ar' ? p.name_ar : p.name_en}</td>
                  <td className="p-3">
                    <input
                      type="number"
                      value={p.price_egp}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, price_egp: Number(e.target.value) } : x))
                        )
                      }
                      className="w-24 rounded-[4px] border border-slate-300 bg-slate-50 px-2 py-1 font-mono-num dark:border-[#2A3240] dark:bg-[#0D1015]"
                    />
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      value={p.stock}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, stock: Number(e.target.value) } : x))
                        )
                      }
                      className="w-16 rounded-[4px] border border-slate-300 bg-slate-50 px-2 py-1 font-mono-num dark:border-[#2A3240] dark:bg-[#0D1015]"
                    />
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1.5">
                      {(['gaming_score', 'productivity_score', 'rendering_score'] as const).map((field) => (
                        <input
                          key={field}
                          type="number"
                          min={0}
                          max={100}
                          value={p[field]}
                          onChange={(e) =>
                            setProducts((prev) =>
                              prev.map((x) => (x.id === p.id ? { ...x, [field]: Number(e.target.value) } : x))
                            )
                          }
                          className="w-14 rounded-[4px] border border-slate-300 bg-slate-50 px-1.5 py-1 font-mono-num dark:border-[#2A3240] dark:bg-[#0D1015]"
                        />
                      ))}
                    </div>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => handleSaveProduct(p)}
                      className="rounded-[4px] bg-amber-500 px-3 py-1 font-bold text-[#0D1015]"
                    >
                      {lang === 'ar' ? 'حفظ' : 'Save'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'chat' && (
        <div className="grid h-[540px] grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:grid-cols-12 dark:border-[#2A3240] dark:bg-[#151A22]">
          {/* Inbox Sidebar */}
          <div className="flex flex-col border-b border-slate-200 md:col-span-4 md:border-e md:border-b-0 dark:border-[#2A3240]">
            <div className="border-b border-slate-200 px-4 py-3.5 dark:border-[#2A3240]">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <MessageSquare className="h-4 w-4 text-amber-500" />
                <span>{lang === 'ar' ? 'محادثات العملاء' : 'Customer Inbox'}</span>
                <span className="font-mono-num text-xs text-slate-500">({rooms.length})</span>
              </h3>
            </div>
            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto dark:divide-[#222936]">
              {rooms.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500">
                  {lang === 'ar' ? 'لا توجد محادثات نشطة حالياً.' : 'No active customer conversations.'}
                </div>
              )}
              {rooms.map((r) => {
                const active = activeRoomCode === r.room_code;
                const initials = (r.customer_name || 'C').trim().slice(0, 2).toUpperCase();
                return (
                  <button
                    key={r.room_code}
                    type="button"
                    onClick={() => handleOpenRoom(r.room_code)}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-start transition-colors ${
                      active
                        ? 'bg-amber-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-[#1E2530]'
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/20 font-display text-xs font-bold text-amber-600 dark:text-amber-400">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {r.customer_name}
                        </span>
                        <span className="font-mono-num shrink-0 text-[10px] text-slate-400">
                          {formatChatTime(r.last_message_at)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {r.last_message || r.customer_phone}
                        </span>
                        {(r.unread_count || 0) > 0 && (
                          <span className="font-mono-num flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-[#0D1015]">
                            {r.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Messenger Conversation Area */}
          <div className="flex flex-col md:col-span-8">
            {activeRoomObj ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-[#2A3240] dark:bg-[#1E2530]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 font-display text-xs font-bold text-[#0D1015]">
                      {activeRoomObj.customer_name.trim().slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {activeRoomObj.customer_name}
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                        {activeRoomObj.customer_phone}
                        {activeRoomObj.customer_email ? ` · ${activeRoomObj.customer_email}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] text-amber-500">{activeRoomObj.room_code}</span>
                </div>

                <div
                  ref={chatScrollRef}
                  className="flex-1 space-y-2.5 overflow-y-auto bg-[#F1F5F9] p-4 text-xs dark:bg-[#0D1015]"
                >
                  {roomMessages.map((m) => {
                    if (m.sender_type === 'system') {
                      return (
                        <div key={m.id} className="flex justify-center py-1">
                          <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-[11px] text-slate-500 dark:border-[#2A3240] dark:bg-[#151A22]">
                            {m.message_text}
                          </span>
                        </div>
                      );
                    }
                    const isStaff = m.sender_type === 'staff';
                    return (
                      <div key={m.id} className={`flex ${isStaff ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] px-3.5 py-2 shadow-xs ${
                            isStaff
                              ? 'rounded-2xl rounded-ee-xs bg-amber-500 text-[#0D1015]'
                              : 'rounded-2xl rounded-es-xs border border-slate-200 bg-white text-slate-800 dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-slate-100'
                          }`}
                        >
                          <div
                            className={`mb-0.5 text-[10px] font-bold ${
                              isStaff ? 'text-[#0D1015]/80' : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {m.sender_name}
                          </div>
                          {m.message_text && (
                            <div className="leading-relaxed whitespace-pre-wrap break-words">{m.message_text}</div>
                          )}
                          {m.attachment_path && (
                            <button
                              type="button"
                              onClick={() => setLightboxImage(m.attachment_path)}
                              className="mt-1.5 block overflow-hidden rounded-lg border border-black/10"
                            >
                              <img src={m.attachment_path} alt="Attachment" className="max-h-36 object-cover" />
                            </button>
                          )}
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 font-mono-num text-[10px] ${
                              isStaff ? 'text-[#0D1015]/70' : 'text-slate-400'
                            }`}
                          >
                            <span>{formatChatTime(m.created_at)}</span>
                            {isStaff && <CheckCheck className="h-3.5 w-3.5 text-sky-900" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {customerTypingRoom === activeRoomCode && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-1.5 rounded-2xl rounded-es-xs border border-slate-200 bg-white px-3.5 py-2 text-[11px] text-slate-500 dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-slate-300">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-500 [animation-delay:-0.2s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-500 [animation-delay:-0.1s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-500" />
                        <span className="ms-1">{lang === 'ar' ? 'العميل يكتب الآن...' : 'Customer is typing...'}</span>
                      </div>
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleSendChatReply}
                  className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-[#2A3240] dark:bg-[#151A22]"
                >
                  <label className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:border-amber-500 hover:text-amber-500 dark:border-[#2A3240]">
                    <ImagePlus className="h-4 w-4" />
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleStaffAttach} className="hidden" />
                  </label>
                  <input
                    type="text"
                    value={chatReply}
                    onChange={(e) => {
                      setChatReply(e.target.value);
                      socket?.emit('chat:typing', {
                        roomCode: activeRoomCode,
                        senderType: 'staff',
                        isTyping: e.target.value.length > 0,
                      });
                    }}
                    placeholder={lang === 'ar' ? 'اكتب ردك للعميل...' : 'Reply to customer...'}
                    className="flex-1 rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-xs focus:border-amber-500 focus:bg-white focus:outline-none dark:border-[#2A3240] dark:bg-[#0D1015]"
                  />
                  <button
                    type="submit"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[#0D1015] hover:bg-amber-400"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-[#F1F5F9] p-8 text-center text-xs text-slate-500 dark:bg-[#0D1015]">
                <MessageSquare className="h-8 w-8 text-slate-400" />
                <span>
                  {lang === 'ar'
                    ? 'اختر محادثة من القائمة لعرض الرسائل والرد مباشرة'
                    : 'Select a customer conversation from the inbox to reply live'}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'staff' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateStaff}
            className="flex flex-wrap items-center gap-2.5 rounded-[6px] border border-slate-200 bg-white p-4 dark:border-[#2A3240] dark:bg-[#151A22]"
          >
            <Users className="h-4 w-4 text-amber-500" />
            <input
              type="text"
              required
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              placeholder="Staff Name"
              className="rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
            />
            <input
              type="email"
              required
              value={newStaffEmail}
              onChange={(e) => setNewStaffEmail(e.target.value)}
              placeholder="staff@pczone-egypt.com"
              className="rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newStaffPass}
              onChange={(e) => setNewStaffPass(e.target.value)}
              placeholder="Password (8+)"
              className="rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
            />
            <select
              value={newStaffRole}
              onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
              className="rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
            >
              <option value="sales">sales (مبيعات)</option>
              <option value="support">support (دعم)</option>
              <option value="full_admin">full_admin (ادمن كامل)</option>
            </select>
            <button type="submit" className="rounded-[4px] bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-[#0D1015]">
              {lang === 'ar' ? 'إضافة موظف' : 'Add Staff'}
            </button>
          </form>

          <div className="overflow-x-auto rounded-[6px] border border-slate-200 bg-white dark:border-[#2A3240] dark:bg-[#151A22]">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-slate-50 dark:bg-[#0D1015]">
                <tr>
                  <th className="p-3 text-start">Name</th>
                  <th className="p-3 text-start">Email</th>
                  <th className="p-3 text-start">Role</th>
                  <th className="p-3 text-start">Status</th>
                  <th className="p-3 text-start">Action</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((m) => (
                  <tr key={m.id} className="border-t border-slate-200 dark:border-[#222936]">
                    <td className="p-3 font-medium">{m.full_name}</td>
                    <td className="p-3 font-mono-num">{m.email}</td>
                    <td className="p-3 font-mono-num">{m.role}</td>
                    <td className="p-3">{m.is_active ? 'Active' : 'Suspended'}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/staff/${m.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ is_active: !m.is_active }),
                          });
                          loadAllData(user.role);
                        }}
                        className="rounded-[4px] border border-slate-300 px-2.5 py-1 dark:border-[#2A3240]"
                      >
                        {m.is_active ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="overflow-x-auto rounded-[6px] border border-slate-200 bg-white dark:border-[#2A3240] dark:bg-[#151A22]">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1015]">
              <tr>
                <th className="p-3 text-start">Timestamp</th>
                <th className="p-3 text-start">Staff Email</th>
                <th className="p-3 text-start">Action</th>
                <th className="p-3 text-start">Target</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-t border-slate-200 dark:border-[#222936]">
                  <td className="p-3 font-mono-num">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="p-3 font-mono-num">{l.user_email}</td>
                  <td className="p-3 font-mono-num text-amber-500">{l.action_type}</td>
                  <td className="p-3 font-mono-num">
                    {l.target_entity} #{l.target_id}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Returning Customer Past Orders Modal */}
      {historyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryModalOpen(false);
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[6px] border border-slate-200 bg-white shadow-2xl dark:border-[#2A3240] dark:bg-[#151A22]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-[#2A3240]">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <History className="h-4 w-4 text-amber-500" />
                  <span>
                    {lang === 'ar' ? `سجل طلبات العميل: ${historyCustomerName}` : `Order History: ${historyCustomerName}`}
                  </span>
                </h2>
                <div className="font-mono-num text-xs text-slate-500">{historyCustomerPhone}</div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="rounded-[4px] border border-slate-300 p-1.5 text-slate-500 hover:text-slate-900 dark:border-[#2A3240] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              {historyLoading ? (
                <div className="py-8 text-center text-slate-500">
                  {lang === 'ar' ? 'جاري تحميل الطلبات السابقة...' : 'Loading customer history...'}
                </div>
              ) : historyOrders.length === 0 ? (
                <div className="py-8 text-center text-slate-500">
                  {lang === 'ar' ? 'لا توجد طلبات مسجلة.' : 'No orders found.'}
                </div>
              ) : (
                historyOrders.map((ho) => (
                  <div
                    key={ho.id}
                    className="rounded-[6px] border border-slate-200 bg-slate-50 p-3.5 dark:border-[#2A3240] dark:bg-[#0D1015]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-[#222936]">
                      <span className="font-mono-num font-bold text-slate-900 dark:text-white">{ho.order_number}</span>
                      <span className="font-mono-num text-slate-500">
                        {new Date(ho.created_at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap justify-between gap-2">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">{ho.order_status}</span>
                      <span className="text-slate-600 dark:text-slate-300">{ho.payment_status}</span>
                    </div>
                    {ho.items && ho.items.length > 0 && (
                      <div className="mt-2 space-y-1 border-t border-slate-200 pt-2 dark:border-[#222936]">
                        {ho.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between gap-2 text-[11px]">
                            <span>
                              {lang === 'ar' ? it.item_name_ar : it.item_name_en} × {it.quantity}
                            </span>
                            <span className="font-mono-num">
                              {it.line_total_egp.toLocaleString('en-US')} {currency}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-mono-num font-bold text-amber-600 dark:border-[#222936] dark:text-amber-400">
                      <span>{lang === 'ar' ? 'الإجمالي' : 'Total'}</span>
                      <span>
                        {ho.total_egp.toLocaleString('en-US')} {currency}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox for Chat Image Attachments */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 end-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Chat Attachment Preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-lg border border-white/15 object-contain shadow-2xl"
          />
        </div>
      )}
    </section>
  );
};
