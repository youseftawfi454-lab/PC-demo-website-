import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, ImagePlus, MessageSquare, Send, X } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import type { ChatMessage, ChatRoom, CustomerProfile, Lang } from '../types';
import { apiRequest, customerApiRequest, getCustomerAuthToken } from '../utils/apiClient';

interface LiveChatWidgetProps {
  lang: Lang;
  customer?: CustomerProfile | null;
  openSignal?: number;
}

function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const LiveChatWidget: React.FC<LiveChatWidgetProps> = ({ lang, customer, openSignal = 0 }) => {
  const [open, setOpen] = useState(false);
  const [joined, setJoined] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [staffTyping, setStaffTyping] = useState(false);
  const [staffOnline, setStaffOnline] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const prevCustomerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (openSignal > 0) setOpen(true);
  }, [openSignal]);

  // Reset room state when customer logs out or switches account
  useEffect(() => {
    const currentId = customer ? customer.id : null;
    if (prevCustomerIdRef.current !== null && currentId === null) {
      setJoined(false);
      setRoomCode(null);
      setMessages([]);
      setName('');
      setPhone('');
    }
    prevCustomerIdRef.current = currentId;

    if (customer) {
      setName(customer.fullName);
      setPhone(customer.phone);
      if (socketRef.current?.connected) {
        if (roomCode && !joined) {
          socketRef.current.emit('chat:join', {
            customerName: customer.fullName,
            customerPhone: customer.phone,
            roomCode,
            customerToken: getCustomerAuthToken(),
          });
        } else {
          setRestoring(true);
          socketRef.current.emit('chat:restore', { token: getCustomerAuthToken() });
        }
      }
    }
  }, [customer, roomCode, joined]);

  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch {
      // Audio playback blocked before interaction
    }
  };

  useEffect(() => {
    if (!open || socketRef.current) return;
    const socket = io({ withCredentials: true });
    socketRef.current = socket;

    const triggerCustomerRestore = () => {
      if (customer) {
        setRestoring(true);
        socket.emit('chat:restore', { token: getCustomerAuthToken() });
        customerApiRequest<{ room: ChatRoom | null; messages: ChatMessage[] }>('/api/chat/customer/history')
          .then((res) => {
            if (res.room) {
              setJoined(true);
              setRoomCode(res.room.room_code);
              setMessages(res.messages || []);
            }
          })
          .catch(() => {})
          .finally(() => setRestoring(false));
      } else if (roomCode && name && phone) {
        socket.emit('chat:join', { customerName: name, customerPhone: phone, roomCode });
      }
    };

    socket.on('connect', triggerCustomerRestore);

    socket.on('chat:joined', (payload: { room: { room_code: string }; messages: ChatMessage[]; staffOnline?: boolean }) => {
      setRestoring(false);
      setJoined(true);
      setRoomCode(payload.room.room_code);
      setMessages(payload.messages || []);
      if (typeof payload.staffOnline === 'boolean') {
        setStaffOnline(payload.staffOnline);
      }
    });

    socket.on('staff:presence', (data: { onlineCount: number }) => {
      setStaffOnline(Number(data?.onlineCount || 0) > 0);
    });

    socket.on('chat:message', (msg: ChatMessage) => {
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      if (msg.sender_type !== 'customer') playChime();
    });

    socket.on('chat:messages_read', () => {
      setMessages((prev) => prev.map((m) => (m.sender_type === 'customer' ? { ...m, is_read: true } : m)));
    });

    socket.on('chat:typing', (data: { senderType: string; isTyping: boolean }) => {
      if (data.senderType === 'staff') {
        setStaffTyping(data.isTyping);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, staffTyping, joined]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    socketRef.current?.emit('chat:join', {
      customerName: name.trim(),
      customerPhone: phone.trim(),
      roomCode,
      customerToken: getCustomerAuthToken(),
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !roomCode) return;
    socketRef.current?.emit('chat:message', {
      roomCode,
      messageText: input.trim(),
      senderType: 'customer',
    });
    socketRef.current?.emit('chat:typing', { roomCode, senderType: 'customer', isTyping: false });
    setInput('');
  };

  const handleAttachImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !roomCode) return;
    const fd = new FormData();
    fd.append('attachment', file);
    try {
      const res = await apiRequest<{ attachmentPath: string }>('/api/chat/upload', { method: 'POST', body: fd });
      socketRef.current?.emit('chat:message', {
        roomCode,
        messageText: lang === 'ar' ? 'صورة مرفقة' : 'Image attachment',
        attachmentPath: res.attachmentPath,
        senderType: 'customer',
      });
    } catch {
      // Ignore invalid attachment
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <div className="no-print fixed bottom-5 right-5 z-40">
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 rounded-full bg-amber-500 px-4 py-3 text-sm font-bold text-[#0D1015] shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-amber-400"
          >
            <MessageSquare className="h-4 w-4" />
            <span>{lang === 'ar' ? 'دعم مباشر' : 'Live Support'}</span>
          </button>
        ) : (
          <div className="flex h-[480px] max-h-[calc(100vh-5rem)] w-[370px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-[#2A3240] dark:bg-[#151A22]">
            {/* Sticky Messenger Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-[#2A3240] dark:bg-[#1E2530]">
              <div className="flex items-center gap-2.5">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 font-display text-sm font-bold text-[#0D1015]">
                  PZ
                  <span
                    className={`absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-[#1E2530] ${
                      staffOnline ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {lang === 'ar' ? 'دعم PC ZONE EGYPT' : 'PC ZONE Support'}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {staffOnline
                      ? lang === 'ar'
                        ? 'متصل الآن'
                        : 'Online now'
                      : 'هنرد عليك في اقرب وقت'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={lang === 'ar' ? 'إغلاق الدردشة' : 'Close chat'}
                className="rounded-full p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-[#2A3240] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!joined ? (
              restoring ? (
                <div className="flex flex-1 items-center justify-center p-6 text-xs text-slate-500">
                  {lang === 'ar' ? 'جاري استرجاع محادثتك السابقة...' : 'Restoring your saved chat history...'}
                </div>
              ) : (
                <form onSubmit={handleJoin} className="flex flex-1 flex-col justify-center space-y-3 p-5">
                  <div className="text-center">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang === 'ar' ? 'تحدث مع مهندسي الدعم الفني' : 'Chat with Hardware Specialists'}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {lang === 'ar'
                        ? 'أدخل اسمك ورقم موبايلك لبدء المحادثة فوراً'
                        : 'Enter your name and mobile number to start chatting'}
                    </p>
                  </div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'ar' ? 'الاسم بالكامل' : 'Your Name'}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none dark:border-[#2A3240] dark:bg-[#0D1015]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={lang === 'ar' ? 'رقم الموبايل (01xxxxxxxxx)' : 'Mobile Number'}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono-num text-sm focus:border-amber-500 focus:outline-none dark:border-[#2A3240] dark:bg-[#0D1015]"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-[#0D1015] transition-colors hover:bg-amber-400"
                  >
                    {lang === 'ar' ? 'بدء المحادثة' : 'Start Chat'}
                  </button>
                </form>
              )
            ) : (
              <>
                {/* Messenger Bubble Thread */}
                <div
                  ref={scrollRef}
                  className="flex-1 space-y-2.5 overflow-y-auto bg-[#F1F5F9] p-3.5 text-xs dark:bg-[#0D1015]"
                >
                  {messages.length === 0 && (
                    <div className="my-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
                      {lang === 'ar'
                        ? 'مرحباً بك في PC ZONE EGYPT! اكتب سؤالك وسيرد عليك فريقنا.'
                        : 'Welcome to PC ZONE EGYPT! Ask us about specs, stock, or builds.'}
                    </div>
                  )}
                  {messages.map((m) => {
                    if (m.sender_type === 'system') {
                      return (
                        <div key={m.id} className="flex justify-center py-1">
                          <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600 dark:border-[#2A3240] dark:bg-[#151A22] dark:text-slate-300">
                            {m.message_text}
                          </span>
                        </div>
                      );
                    }
                    const isCustomer = m.sender_type === 'customer';
                    return (
                      <div key={m.id} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] px-3.5 py-2 shadow-xs ${
                            isCustomer
                              ? 'rounded-2xl rounded-ee-xs bg-amber-500 text-[#0D1015]'
                              : 'rounded-2xl rounded-es-xs border border-slate-200 bg-white text-slate-800 dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-slate-100'
                          }`}
                        >
                          {!isCustomer && (
                            <div className="mb-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                              {m.sender_name}
                            </div>
                          )}
                          {m.message_text && (
                            <div className="leading-relaxed whitespace-pre-wrap break-words">{m.message_text}</div>
                          )}
                          {m.attachment_path && (
                            <button
                              type="button"
                              onClick={() => setLightboxImage(m.attachment_path)}
                              className="mt-1.5 block overflow-hidden rounded-lg border border-black/10"
                            >
                              <img
                                src={m.attachment_path}
                                alt="Attachment"
                                className="max-h-36 w-full object-cover transition-transform hover:scale-105"
                              />
                            </button>
                          )}
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 font-mono-num text-[10px] ${
                              isCustomer ? 'text-[#0D1015]/70' : 'text-slate-400'
                            }`}
                          >
                            <span>{formatMessageTime(m.created_at)}</span>
                            {isCustomer &&
                              (m.is_read ? (
                                <CheckCheck className="h-3.5 w-3.5 text-sky-900" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {staffTyping && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-1.5 rounded-2xl rounded-es-xs border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] text-slate-500 dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-slate-300">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-500 [animation-delay:-0.2s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-500 [animation-delay:-0.1s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-500" />
                        <span className="ms-1">{lang === 'ar' ? 'يكتب الآن...' : 'Typing...'}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Messenger Bottom Composer */}
                <form
                  onSubmit={handleSend}
                  className="flex shrink-0 items-center gap-1.5 border-t border-slate-200 bg-white p-2.5 dark:border-[#2A3240] dark:bg-[#151A22]"
                >
                  <label
                    title={lang === 'ar' ? 'إرفاق صورة' : 'Attach image'}
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-colors hover:border-amber-500 hover:text-amber-500 dark:border-[#2A3240]"
                  >
                    <ImagePlus className="h-4 w-4" />
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleAttachImage} className="hidden" />
                  </label>
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      socketRef.current?.emit('chat:typing', {
                        roomCode,
                        senderType: 'customer',
                        isTyping: e.target.value.length > 0,
                      });
                    }}
                    placeholder={lang === 'ar' ? 'اكتب رسالتك...' : 'Type a message...'}
                    className="flex-1 rounded-full border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-[#2A3240] dark:bg-[#0D1015] dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    aria-label={lang === 'ar' ? 'إرسال' : 'Send'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[#0D1015] transition-colors hover:bg-amber-400"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        )}
      </div>

      {/* Attachment Image Lightbox */}
      {lightboxImage && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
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
    </>
  );
};
