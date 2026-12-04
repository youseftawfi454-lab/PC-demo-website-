import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Cpu,
  Globe,
  Home,
  Menu,
  Moon,
  Package,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sun,
  Truck,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import type { CartItem, Category, CustomerProfile, Governorate, Lang, PcPart, Product, Theme } from './types';
import { apiRequest, customerApiRequest, setCustomerAuthToken } from './utils/apiClient';
import { IMG_HERO_RIG } from './data/catalogSeed';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { PCBuilderView } from './components/PCBuilderView';
import { CompareView } from './components/CompareView';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { LiveChatWidget } from './components/LiveChatWidget';
import { AdminDashboard } from './components/AdminDashboard';
import { CustomerModal } from './components/CustomerModal';

type PageView = 'home' | 'catalog' | 'builder' | 'compare' | 'admin';

const BRANDS = ['Lenovo', 'HP', 'ASUS', 'MSI', 'Gigabyte', 'AMD', 'Intel', 'Razer', 'Logitech'];

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('pcz_lang') as Lang) || 'ar');
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('pcz_theme') as Theme) || 'dark');
  const parseViewFromPath = (): PageView => {
    const p = window.location.pathname.replace(/\/+$/, '');
    if (p === '/admin') return 'admin';
    if (p === '/builder') return 'builder';
    if (p === '/compare') return 'compare';
    if (p === '/catalog') return 'catalog';
    return 'home';
  };

  const [view, setViewState] = useState<PageView>(parseViewFromPath);

  const setView = (nextView: PageView) => {
    setViewState(nextView);
    const nextPath = nextView === 'home' ? '/' : `/${nextView}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
  };

  useEffect(() => {
    const onPopState = () => setViewState(parseViewFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [pcParts, setPcParts] = useState<PcPart[]>([]);
  const [governorates, setGovernorates] = useState<Governorate[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  // Interactive modals & drawers
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('pcz_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [chatOpenSignal, setChatOpenSignal] = useState(0);

  const isOnline = useOnlineStatus();

  const fetchCatalog = async () => {
    try {
      const [catRes, prodRes, partRes, govRes] = await Promise.all([
        apiRequest<{ categories: Category[] }>('/api/categories'),
        apiRequest<{ products: Product[] }>('/api/products'),
        apiRequest<{ parts: PcPart[] }>('/api/pc-parts'),
        apiRequest<{ governorates: Governorate[] }>('/api/config/shipping'),
      ]);
      setCategories(catRes.categories);
      setProducts(prodRes.products);
      setPcParts(partRes.parts);
      setGovernorates(govRes.governorates);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
    customerApiRequest<{ token?: string; customer: CustomerProfile }>('/api/auth/customer/me')
      .then((res) => {
        if (res.token) setCustomerAuthToken(res.token);
        setCustomer(res.customer);
      })
      .catch(() => {
        setCustomerAuthToken(null);
      });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('pcz_lang', lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('pcz_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('pcz_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!mobileDrawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileDrawerOpen]);

  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) => (i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name_ar: product.name_ar,
          name_en: product.name_en,
          price_egp: product.price_egp,
          image_url: product.image_url,
          quantity: 1,
        },
      ];
    });
    setCartOpen(true);
  };

  const handleAddBuildToCart = (items: Product[]) => {
    items.forEach((p) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.product_id === p.id);
        if (existing) {
          return prev.map((i) => (i.product_id === p.id ? { ...i, quantity: i.quantity + 1 } : i));
        }
        return [
          ...prev,
          {
            product_id: p.id,
            name_ar: p.name_ar,
            name_en: p.name_en,
            price_egp: p.price_egp,
            image_url: p.image_url,
            quantity: 1,
          },
        ];
      });
    });
    setCartOpen(true);
  };

  const handleToggleCompare = (productId: number) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) return prev.filter((x) => x !== productId);
      if (prev.length >= 3) return [...prev.slice(1), productId];
      return [...prev, productId];
    });
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategory !== 'all' && p.category_slug !== activeCategory) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      if (minPrice !== '' && p.price_egp < Number(minPrice)) return false;
      if (maxPrice !== '' && p.price_egp > Number(maxPrice)) return false;
      if (q) {
        return (
          p.name_ar.toLowerCase().includes(q) ||
          p.name_en.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price_egp - b.price_egp);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price_egp - a.price_egp);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    if (activeCategory === 'all') {
      const arranged: Product[] = [];
      const pool = [...list];
      while (pool.length > 0) {
        const lastImg = arranged[arranged.length - 1]?.image_url;
        const nextIdx = pool.findIndex((p) => p.image_url !== lastImg);
        arranged.push(...pool.splice(nextIdx >= 0 ? nextIdx : 0, 1));
      }
      return arranged;
    }
    return list;
  }, [products, activeCategory, selectedBrands, minPrice, maxPrice, searchQuery, sortBy]);

  const featuredHomeProducts = useMemo(() => {
    const candidates = products.filter((p) => p.is_featured || p.is_flash_deal);
    const source = candidates.length >= 8 ? candidates : products;
    const selected: Product[] = [];
    const seenImages = new Set<string>();

    for (const p of source) {
      if (selected.length >= 8) break;
      if (!seenImages.has(p.image_url)) {
        selected.push(p);
        seenImages.add(p.image_url);
      }
    }

    if (selected.length < 8) {
      for (const p of source) {
        if (selected.length >= 8) break;
        if (selected.some((s) => s.id === p.id)) continue;
        const lastImg = selected[selected.length - 1]?.image_url;
        if (p.image_url !== lastImg) selected.push(p);
      }
    }

    return selected;
  }, [products]);

  const useCaseBuilds = useMemo(() => {
    const definitions = [
      {
        productId: 5,
        tagAr: 'للألعاب والتنافسية · 1440p Ultra',
        tagEn: 'Competitive & 1440p Gaming',
        perfAr: '140+ FPS في الألعاب الحديثة · تبريد هوائي احترافي',
        perfEn: '140+ FPS AAA Ultra · Dual-tower airflow tuned',
      },
      {
        productId: 7,
        tagAr: 'للمونتاج والرندر · 4K & 3D',
        tagEn: 'Editing, 3D Render & AI Work',
        perfAr: '16GB VRAM + 64GB DDR5 لبرامج Premiere و Blender',
        perfEn: '16GB VRAM + 64GB DDR5 tuned for Premiere & Blender',
      },
      {
        productId: 8,
        tagAr: 'للدراسة والعمل والألعاب الخفيفة',
        tagEn: 'Office, Study & Esports 1080p',
        perfAr: 'أداء هادئ وسريع للبرمجة والألعاب التنافسية',
        perfEn: 'Quiet daily workstation & 1080p esports value',
      },
    ];
    return definitions
      .map((d) => ({ ...d, product: products.find((p) => p.id === d.productId) }))
      .filter((d): d is typeof d & { product: Product } => Boolean(d.product));
  }, [products]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => p.name_ar.toLowerCase().includes(q) || p.name_en.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q))
      .slice(0, 6);
  }, [products, searchQuery]);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const currency = lang === 'ar' ? 'ج.م' : 'EGP';

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-slate-900 transition-colors dark:bg-[#0D1015] dark:text-slate-100">
      {/* Top Bar Contract: Hamburger (Mobile) + Wordmark — 5 concise nav links (Desktop) — Primary Cart CTA */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-[#2A3240] dark:bg-[#151A22]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 md:gap-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label={lang === 'ar' ? 'فتح قائمة التنقل' : 'Open navigation menu'}
              aria-expanded={mobileDrawerOpen}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-slate-300 bg-white text-slate-800 transition-colors hover:border-amber-500 hover:text-amber-500 md:hidden dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setView('home')}
              className="font-display shrink-0 whitespace-nowrap text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              PC ZONE <span className="text-amber-500">EGYPT</span>
            </button>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
            {[
              { key: 'home', ar: 'الرئيسية', en: 'Home' },
              { key: 'catalog', ar: 'المنتجات', en: 'Catalog' },
              { key: 'builder', ar: 'صانع التجميعات', en: 'PC Builder' },
              { key: 'compare', ar: 'المقارنة', en: 'Compare' },
              { key: 'admin', ar: 'الإدارة', en: 'Admin' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.key as PageView)}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors ${
                  view === item.key
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {lang === 'ar' ? item.ar : item.en}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[4px] bg-amber-500 px-3.5 py-2 text-xs font-bold text-[#0D1015] hover:bg-amber-400"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>{lang === 'ar' ? 'السلة' : 'Cart'}</span>
              <span className="font-mono-num">({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Utility Toolbar: Live Search + Desktop Language/Theme Controls (no permanent install button) */}
        <div className="border-t border-slate-200 bg-slate-50 dark:border-[#222936] dark:bg-[#0D1015]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <div className="relative w-full flex-1 md:max-w-md">
              <Search className="pointer-events-none absolute top-2.5 start-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (view === 'home' && e.target.value.trim().length > 0) setView('catalog');
                }}
                placeholder={lang === 'ar' ? 'ابحث عن كارت شاشة، معالج، لابتوب...' : 'Search RTX 4060, Ryzen, Lenovo...'}
                className="w-full rounded-[4px] border border-slate-300 bg-white py-1.5 pe-3 ps-9 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-[#2A3240] dark:bg-[#151A22] dark:text-slate-100"
              />
              {searchFocused && searchSuggestions.length > 0 && (
                <div className="absolute start-0 end-0 top-full z-40 mt-1 rounded-[4px] border border-slate-200 bg-white shadow-xl dark:border-[#2A3240] dark:bg-[#151A22]">
                  {searchSuggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onMouseDown={() => {
                        setSelectedProduct(s);
                        setSearchFocused(false);
                      }}
                      className="flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-start text-xs last:border-0 hover:bg-slate-50 dark:border-[#222936] dark:hover:bg-[#1E2530]"
                    >
                      <span className="truncate font-medium">{lang === 'ar' ? s.name_ar : s.name_en}</span>
                      <span className="font-mono-num shrink-0 text-amber-500">
                        {s.price_egp.toLocaleString('en-US')} {currency}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => setCustomerModalOpen(true)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  customer
                    ? 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'border-slate-300 bg-white hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#151A22]'
                }`}
              >
                <User className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  {customer
                    ? customer.fullName.split(' ')[0]
                    : lang === 'ar'
                    ? 'تسجيل الدخول / حسابي'
                    : 'Sign In / Account'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
                className="flex items-center gap-1 whitespace-nowrap rounded-[4px] border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#151A22]"
              >
                <Globe className="h-3.5 w-3.5 text-amber-500" />
                <span>{lang === 'ar' ? 'EN' : 'العربية'}</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label="Toggle Theme"
                className="flex items-center gap-1 whitespace-nowrap rounded-[4px] border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#151A22]"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer + Backdrop Overlay */}
      <div className="no-print md:hidden">
        <div
          aria-hidden={!mobileDrawerOpen}
          onClick={() => setMobileDrawerOpen(false)}
          className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-[4px] transition-opacity duration-300 ease-out ${
            mobileDrawerOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
          }`}
        />

        <aside
          role="dialog"
          aria-modal={mobileDrawerOpen}
          aria-label={lang === 'ar' ? 'قائمة التنقل' : 'Navigation Menu'}
          aria-hidden={!mobileDrawerOpen}
          className={`fixed top-0 bottom-0 start-0 z-50 flex w-[290px] max-w-[85vw] flex-col border-e border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out dark:border-[#2A3240] dark:bg-[#151A22] ${
            mobileDrawerOpen
              ? 'translate-x-0'
              : lang === 'ar'
                ? 'translate-x-full'
                : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 dark:border-[#2A3240]">
            <button
              type="button"
              onClick={() => {
                setView('home');
                setMobileDrawerOpen(false);
              }}
              className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              PC ZONE <span className="text-amber-500">EGYPT</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label={lang === 'ar' ? 'إغلاق القائمة' : 'Close menu'}
              className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-slate-200 text-slate-600 transition-colors hover:border-amber-500 hover:text-amber-500 dark:border-[#2A3240] dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
            {[
              { key: 'home', ar: 'الرئيسية', en: 'Home', Icon: Home },
              { key: 'catalog', ar: 'المنتجات', en: 'Catalog', Icon: Package },
              { key: 'builder', ar: 'صانع التجميعات', en: 'PC Builder', Icon: Cpu },
              { key: 'compare', ar: 'المقارنة', en: 'Compare', Icon: Scale },
              { key: 'admin', ar: 'الإدارة', en: 'Admin', Icon: Shield },
            ].map(({ key, ar, en, Icon }) => {
              const active = view === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setView(key as PageView);
                    setMobileDrawerOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-[4px] border px-3.5 py-3 text-sm font-semibold transition-colors ${
                    active
                      ? 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : 'border-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#1E2530]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? 'text-amber-500' : 'text-slate-400'}`} />
                    <span>{lang === 'ar' ? ar : en}</span>
                  </span>
                  {key === 'compare' && compareIds.length > 0 && (
                    <span className="font-mono-num rounded-[4px] bg-amber-500 px-1.5 py-0.5 text-[11px] font-bold text-[#0D1015]">
                      {compareIds.length}/3
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-2.5 border-t border-slate-200 bg-slate-50 p-4 dark:border-[#2A3240] dark:bg-[#0D1015]">
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                setCustomerModalOpen(true);
              }}
              className={`flex w-full items-center justify-between rounded-[4px] border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                customer
                  ? 'border-amber-500/70 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-amber-500 bg-amber-500 text-[#0D1015] hover:bg-amber-400'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <User className="h-4 w-4 shrink-0" />
                <span>
                  {customer
                    ? lang === 'ar'
                      ? `حسابي (${customer.fullName.split(' ')[0]})`
                      : `My Account (${customer.fullName.split(' ')[0]})`
                    : lang === 'ar'
                    ? 'تسجيل الدخول / حسابي'
                    : 'Sign In / My Account'}
                </span>
              </span>
              {customer && (
                <span className="font-mono-num text-[11px] opacity-80">{customer.phone}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="flex w-full items-center justify-between rounded-[4px] border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#151A22] dark:text-slate-100"
            >
              <span className="flex items-center gap-2.5">
                {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
                <span>{lang === 'ar' ? 'المظهر' : 'Theme'}</span>
              </span>
              <span className="font-mono-num text-amber-600 dark:text-amber-400">
                {theme === 'dark'
                  ? lang === 'ar'
                    ? 'الوضع الفاتح'
                    : 'Switch to Light'
                  : lang === 'ar'
                    ? 'الوضع الداكن'
                    : 'Switch to Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
              className="flex w-full items-center justify-between rounded-[4px] border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#151A22] dark:text-slate-100"
            >
              <span className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-amber-500" />
                <span>{lang === 'ar' ? 'اللغة' : 'Language'}</span>
              </span>
              <span className="font-mono-num text-amber-600 dark:text-amber-400">
                {lang === 'ar' ? 'English (EN)' : 'العربية (AR)'}
              </span>
            </button>
          </div>
        </aside>
      </div>

      {!isOnline && (
        <div className="mx-auto mt-3 flex max-w-7xl items-center gap-2 rounded-[4px] border border-amber-500 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <WifiOff className="h-4 w-4" />
          <span>{lang === 'ar' ? 'أنت تتصفح في وضع عدم الاتصال — يتم استخدام البيانات المحفوظة' : 'Offline Mode — Cached catalog active'}</span>
        </div>
      )}

      {/* Main Content */}
      <main>
        {view === 'home' && (
          <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
            {/* Hero Showcase */}
            <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-[6px] border border-slate-200 bg-white lg:grid-cols-12 dark:border-[#2A3240] dark:bg-[#151A22]">
              <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6">
                <div className="mb-3 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  {lang === 'ar'
                    ? 'وسط البلد، القاهرة · توصيل خلال 24-48 ساعة'
                    : 'Downtown Cairo · 24-48h Nationwide Delivery'}
                </div>
                <h1 className="font-display text-3xl font-bold leading-tight text-slate-900 sm:text-5xl dark:text-white [text-wrap:balance]">
                  {lang === 'ar'
                    ? 'هاردوير وتجميعات PC احترافية بضمان حقيقي في مصر'
                    : 'Precision PC Hardware & Custom Rigs Across Egypt'}
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                  {lang === 'ar'
                    ? 'كروت NVIDIA RTX، معالجات AMD Ryzen و Intel Core، وشاشات الألعاب بأحدث أسعار السوق المصري 2026 مع محرك فحص التوافق.'
                    : 'Official-warranty NVIDIA RTX GPUs, Ryzen & Intel CPUs, and custom stress-tested builds with automated compatibility verification.'}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setView('builder')}
                    className="flex items-center gap-2 rounded-[4px] bg-amber-500 px-5 py-2.5 text-sm font-bold text-[#0D1015] hover:bg-amber-400"
                  >
                    <Cpu className="h-4 w-4" />
                    <span>{lang === 'ar' ? 'ابدأ تجميعتك الآن' : 'Launch PC Builder'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      setView('catalog');
                    }}
                    className="rounded-[4px] border border-slate-300 bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-900 hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#1E2530] dark:text-white"
                  >
                    {lang === 'ar' ? 'تصفح 40 منتج' : 'Browse 40 Products'}
                  </button>
                </div>
              </div>
              <div className="relative min-h-[260px] lg:col-span-6">
                <img
                  src={IMG_HERO_RIG}
                  alt="PC ZONE EGYPT Custom Liquid Cooled Rig"
                  className="h-full w-full object-cover"
                />
              </div>
            </section>

            {/* Hardware Trust & Pre-Delivery Testing Strip */}
            <section className="grid grid-cols-1 divide-y divide-slate-200 overflow-hidden rounded-[6px] border border-slate-200 bg-white md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse dark:divide-[#2A3240] dark:border-[#2A3240] dark:bg-[#151A22]">
              <div className="flex items-start gap-3.5 p-4 sm:p-5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {lang === 'ar' ? 'اختبار ضغط 24 ساعة قبل التسليم' : '24h Stress Testing Before Delivery'}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {lang === 'ar'
                      ? 'فحص ثبات المعالج والكارت ودرجات الحرارة وتحديث BIOS لكل تجميعة.'
                      : 'Thermal, benchmark stability, and BIOS verification on every custom rig.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 sm:p-5">
                <Award className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {lang === 'ar' ? 'ضمان وكيل حقيقي حتى 36 شهر' : 'Official Warranty Up to 36 Months'}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {lang === 'ar'
                      ? 'قطع أصلية بالسيريال وفاتورة معتمدة وخدمة ما بعد البيع في فرعنا.'
                      : 'Serialized distributor-backed parts with clear warranty coverage.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 sm:p-5">
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {lang === 'ar' ? 'فرع وسط البلد · توصيل 24-48 ساعة' : 'Downtown Branch · 24-48h Egypt Delivery'}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {lang === 'ar'
                      ? 'استلام فوري من الفرع أو شحن مؤمّن لـ 27 محافظة (COD / InstaPay).'
                      : 'Branch pickup or insured shipping to 27 governorates (COD / InstaPay).'}
                  </p>
                </div>
              </div>
            </section>

            {/* Ready Builds by Use-Case */}
            {useCaseBuilds.length > 0 && (
              <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      {lang === 'ar' ? 'تجميعات جاهزة حسب الاستخدام' : 'Ready Builds by Use-Case'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {lang === 'ar'
                        ? 'مواصفات متوازنة ومجربة للجيمنج، المونتاج والـ 3D، أو العمل والدراسة'
                        : 'Balanced, stress-tested desktop rigs configured for gaming, 3D creation, or study'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('builder')}
                    className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
                  >
                    {lang === 'ar' ? 'تخصيص تجميعة مخصصة ←' : 'Customize in PC Builder →'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  {useCaseBuilds.map(({ product, tagAr, tagEn, perfAr, perfEn }) => (
                    <article
                      key={product.id}
                      className="flex flex-col justify-between rounded-[6px] border border-slate-200 bg-white p-5 dark:border-[#2A3240] dark:bg-[#151A22]"
                    >
                      <div>
                        <div className="text-xs font-bold text-amber-600 dark:text-amber-400">
                          {lang === 'ar' ? tagAr : tagEn}
                        </div>
                        <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                          {lang === 'ar' ? product.name_ar : product.name_en}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {lang === 'ar' ? perfAr : perfEn}
                        </p>

                        <dl className="mt-4 divide-y divide-slate-100 border-y border-slate-100 text-xs dark:divide-[#222936] dark:border-[#222936]">
                          <div className="flex items-center justify-between gap-2 py-1.5">
                            <dt className="text-slate-500 dark:text-slate-400">CPU</dt>
                            <dd className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">{product.specs.cpu}</dd>
                          </div>
                          <div className="flex items-center justify-between gap-2 py-1.5">
                            <dt className="text-slate-500 dark:text-slate-400">GPU</dt>
                            <dd className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">{product.specs.gpu}</dd>
                          </div>
                          <div className="flex items-center justify-between gap-2 py-1.5">
                            <dt className="text-slate-500 dark:text-slate-400">RAM / SSD</dt>
                            <dd className="font-mono-num truncate font-semibold text-slate-800 dark:text-slate-200">
                              {product.specs.ram?.split(' ')[0]} · {product.specs.storage?.split(' ').slice(0, 2).join(' ')}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-mono-num text-lg font-bold text-amber-600 dark:text-amber-400">
                            {product.price_egp.toLocaleString('en-US')} {currency}
                          </div>
                          <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                            {lang === 'ar' ? `ضمان ${product.warranty_months} شهر` : `${product.warranty_months}M Warranty`}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="rounded-[4px] border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-amber-500 dark:border-[#2A3240] dark:text-slate-200"
                          >
                            {lang === 'ar' ? 'المواصفات' : 'Specs'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddToCart(product)}
                            className="rounded-[4px] bg-amber-500 px-3.5 py-2 text-xs font-bold text-[#0D1015] hover:bg-amber-400"
                          >
                            {lang === 'ar' ? 'أضف للسلة' : 'Add to Cart'}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 11 Categories Grid (11th item spans 2 cols to eliminate lone-card imbalance) */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {lang === 'ar' ? 'أقسام الهاردوير (11 قسم)' : 'Hardware Categories (11)'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setView('catalog');
                  }}
                  className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
                >
                  {lang === 'ar' ? 'عرض الكل' : 'View All'}
                </button>
              </div>
              <div className="grid grid-flow-dense grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {categories.map((cat, idx) => {
                  const isLast = idx === categories.length - 1;
                  const len = categories.length;
                  const mobileSpan = isLast && len % 2 === 1 ? 'col-span-2' : 'col-span-1';
                  const smSpan = !isLast
                    ? 'sm:col-span-1'
                    : len % 3 === 1
                    ? 'sm:col-span-3'
                    : len % 3 === 2
                    ? 'sm:col-span-2'
                    : 'sm:col-span-1';
                  const lgSpan = !isLast
                    ? 'lg:col-span-1'
                    : len % 4 === 1
                    ? 'lg:col-span-4'
                    : len % 4 === 2
                    ? 'lg:col-span-3'
                    : len % 4 === 3
                    ? 'lg:col-span-2'
                    : 'lg:col-span-1';

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.slug);
                        setView('catalog');
                      }}
                      className={`flex min-w-0 items-center justify-between gap-2 rounded-[6px] border border-slate-200 bg-white px-4 py-3.5 text-start transition-colors hover:border-amber-500 dark:border-[#2A3240] dark:bg-[#151A22] ${mobileSpan} ${smSpan} ${lgSpan}`}
                    >
                      <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {lang === 'ar' ? cat.name_ar : cat.name_en}
                      </span>
                      <span className="font-mono-num shrink-0 text-xs text-slate-500 dark:text-slate-400">
                        {cat.product_count ?? ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Featured Hardware & Flash Deals (Unique Hardware Photo per Card) */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {lang === 'ar' ? 'عروض اليوم والأكثر طلباً' : 'Flash Deals & Featured Hardware'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setView('catalog');
                  }}
                  className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
                >
                  {lang === 'ar' ? 'كل المنتجات (40)' : 'All 40 Products'}
                </button>
              </div>
              {loading ? (
                <div className="py-12 text-center text-sm text-slate-500">Loading hardware catalog...</div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {featuredHomeProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      lang={lang}
                      inCompare={compareIds.includes(product.id)}
                      onView={setSelectedProduct}
                      onAddToCart={handleAddToCart}
                      onToggleCompare={handleToggleCompare}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {view === 'catalog' && (
          <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <aside className="h-fit space-y-5 rounded-[6px] border border-slate-200 bg-white p-5 lg:col-span-3 dark:border-[#2A3240] dark:bg-[#151A22]">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-3 text-sm font-bold dark:border-[#2A3240]">
                  <SlidersHorizontal className="h-4 w-4 text-amber-500" />
                  <span>{lang === 'ar' ? 'تصفية المنتجات' : 'Filter Hardware'}</span>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {lang === 'ar' ? 'القسم' : 'Category'}
                  </label>
                  <select
                    value={activeCategory}
                    onChange={(e) => setActiveCategory(e.target.value)}
                    className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
                  >
                    <option value="all">{lang === 'ar' ? 'كل الأقسام (40)' : 'All Categories (40)'}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {lang === 'ar' ? c.name_ar : c.name_en} ({c.product_count})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {lang === 'ar' ? `السعر (${currency})` : 'Price Range (EGP)'}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      placeholder={lang === 'ar' ? 'من' : 'Min'}
                      className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono-num text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
                    />
                    <input
                      type="number"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder={lang === 'ar' ? 'إلى' : 'Max'}
                      className="w-full rounded-[4px] border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono-num text-xs dark:border-[#2A3240] dark:bg-[#0D1015]"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {lang === 'ar' ? 'العلامة التجارية' : 'Brands'}
                  </div>
                  <div className="space-y-1.5">
                    {BRANDS.map((brand) => (
                      <label key={brand} className="flex cursor-pointer items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={selectedBrands.includes(brand)}
                          onChange={() =>
                            setSelectedBrands((prev) =>
                              prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
                            )
                          }
                          className="rounded border-slate-400 accent-amber-500"
                        />
                        <span>{brand}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setSelectedBrands([]);
                    setMinPrice('');
                    setMaxPrice('');
                    setSearchQuery('');
                  }}
                  className="w-full rounded-[4px] border border-slate-300 py-2 text-xs font-semibold hover:border-amber-500 dark:border-[#2A3240]"
                >
                  {lang === 'ar' ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                </button>
              </aside>

              <div className="lg:col-span-9">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono-num text-sm font-semibold text-slate-600 dark:text-slate-400">
                    {filteredProducts.length} {lang === 'ar' ? 'منتج متاح' : 'Products'}
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded-[4px] border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#2A3240] dark:bg-[#151A22]"
                  >
                    <option value="featured">{lang === 'ar' ? 'المميز أولاً' : 'Featured'}</option>
                    <option value="price_asc">{lang === 'ar' ? 'السعر: من الأقل للأعلى' : 'Price: Low to High'}</option>
                    <option value="price_desc">{lang === 'ar' ? 'السعر: من الأعلى للأقل' : 'Price: High to Low'}</option>
                    <option value="rating">{lang === 'ar' ? 'الأعلى تقييماً' : 'Top Rated'}</option>
                  </select>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="rounded-[6px] border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-[#2A3240] dark:bg-[#151A22]">
                    {lang === 'ar' ? 'لا توجد منتجات مطابقة لخيارات البحث الحالية.' : 'No products match the active filters.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        lang={lang}
                        inCompare={compareIds.includes(product.id)}
                        onView={setSelectedProduct}
                        onAddToCart={handleAddToCart}
                        onToggleCompare={handleToggleCompare}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {view === 'builder' && (
          <PCBuilderView
            parts={pcParts}
            lang={lang}
            onAddBuildToCart={handleAddBuildToCart}
            onCompareParts={(ids) => {
              setCompareIds(ids);
              setView('compare');
            }}
          />
        )}

        {view === 'compare' && (
          <CompareView
            compareIds={compareIds}
            lang={lang}
            onRemoveCompare={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
            onClearCompare={() => setCompareIds([])}
            onAddToCart={handleAddToCart}
          />
        )}

        {view === 'admin' && <AdminDashboard lang={lang} onProductsUpdated={fetchCatalog} />}
      </main>

      {/* Floating Compare Bar when 1-3 items selected */}
      {compareIds.length > 0 && view !== 'compare' && (
        <div className="no-print fixed bottom-5 start-5 z-30 flex items-center gap-3 rounded-[6px] border border-slate-300 bg-white px-4 py-2.5 shadow-xl dark:border-[#2A3240] dark:bg-[#151A22]">
          <Scale className="h-4 w-4 text-amber-500" />
          <span className="font-mono-num text-xs font-semibold">
            {compareIds.length}/3 {lang === 'ar' ? 'للمقارنة' : 'Compare'}
          </span>
          <button
            type="button"
            onClick={() => setView('compare')}
            className="rounded-[4px] bg-amber-500 px-3 py-1 text-xs font-bold text-[#0D1015]"
          >
            {lang === 'ar' ? 'عرض المقارنة' : 'Compare Now'}
          </button>
        </div>
      )}

      {/* Footer */}
      <footer className="no-print mt-16 border-t border-slate-200 bg-white py-8 text-xs text-slate-500 dark:border-[#2A3240] dark:bg-[#151A22] dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div>
            <strong className="text-slate-900 dark:text-white">PC ZONE EGYPT</strong> ·{' '}
            {lang === 'ar' ? 'فرع وسط البلد — القاهرة' : 'Downtown Cairo Branch'}
          </div>
          <div>
            {lang === 'ar'
              ? 'الدفع المتاح: الدفع عند الاستلام (COD) أو إنستاباي (InstaPay) فقط'
              : 'Accepted Payments: Cash on Delivery (COD) & InstaPay Transfer'}
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      <ProductModal
        product={selectedProduct}
        lang={lang}
        inCompare={selectedProduct ? compareIds.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onToggleCompare={handleToggleCompare}
      />

      {/* Cart & Checkout Drawer */}
      <CartCheckoutDrawer
        open={cartOpen}
        cart={cart}
        governorates={governorates}
        customer={customer}
        lang={lang}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(pid, delta) =>
          setCart((prev) =>
            prev
              .map((i) => (i.product_id === pid ? { ...i, quantity: i.quantity + delta } : i))
              .filter((i) => i.quantity > 0)
          )
        }
        onRemoveItem={(pid) => setCart((prev) => prev.filter((i) => i.product_id !== pid))}
        onClearCart={() => setCart([])}
      />

      {/* Customer Account & Order History Modal */}
      <CustomerModal
        open={customerModalOpen}
        lang={lang}
        customer={customer}
        governorates={governorates}
        onClose={() => setCustomerModalOpen(false)}
        onAuthChange={(nextCust) => setCustomer(nextCust)}
        onOpenChat={() => setChatOpenSignal((s) => s + 1)}
      />

      {/* Real-Time Socket.io Customer Live Chat */}
      <LiveChatWidget lang={lang} customer={customer} openSignal={chatOpenSignal} />
    </div>
  );
}
