(() => {
  const { escapeText, request, initCsrf, setCustomerToken, getCustomerToken } = window.PCZ_API;

  const state = {
    lang: localStorage.getItem('pcz_lang') || 'ar',
    theme: localStorage.getItem('pcz_theme') || 'dark',
    view: 'home',
    categories: [],
    products: [],
    selectedProduct: null,
    governorates: [],
    paymentConfig: { instapayNumber: '', instapayName: 'PC ZONE EGYPT' },
    cart: JSON.parse(localStorage.getItem('pcz_cart') || '[]'),
    activeCategory: 'all',
    selectedBrands: [],
    minPrice: '',
    maxPrice: '',
    sortBy: 'featured',
    searchQuery: '',
    compareResult: null,
    lastOrder: null,
    customer: null,
    customerModalMode: 'login',
  };

  function t(key) {
    return (window.PCZ_I18N[state.lang] && window.PCZ_I18N[state.lang][key]) || key;
  }

  function formatPrice(val) {
    const num = Number(val || 0).toLocaleString('en-US');
    return `${num} ${t('currency')}`;
  }

  function saveCart() {
    localStorage.setItem('pcz_cart', JSON.stringify(state.cart));
    const badge = document.getElementById('cart-count');
    if (badge) badge.textContent = String(state.cart.reduce((s, i) => s + i.quantity, 0));
  }

  function addToCart(product, qty = 1) {
    const existing = state.cart.find((i) => i.product_id === product.id);
    if (existing) existing.quantity += qty;
    else {
      state.cart.push({
        product_id: product.id,
        name_ar: product.name_ar,
        name_en: product.name_en,
        price_egp: Number(product.price_egp),
        image_url: product.image_url,
        quantity: qty,
      });
    }
    saveCart();
  }

  function applyThemeAndLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.classList.toggle('light', state.theme === 'light');
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
    const langBtn = document.getElementById('toggle-lang');
    const themeBtn = document.getElementById('toggle-theme');
    const drawerLangLabel = document.getElementById('drawer-lang-label');
    const drawerThemeLabel = document.getElementById('drawer-theme-label');
    if (langBtn) langBtn.textContent = state.lang === 'ar' ? 'EN' : 'AR';
    if (themeBtn) themeBtn.textContent = state.theme === 'dark' ? 'Light' : 'Dark';
    if (drawerLangLabel) drawerLangLabel.textContent = state.lang === 'ar' ? 'EN' : 'AR';
    if (drawerThemeLabel) drawerThemeLabel.textContent = state.theme === 'dark' ? 'Light' : 'Dark';
  }

  function productTitle(p) {
    return state.lang === 'ar' ? p.name_ar : p.name_en;
  }

  function renderBenchBars(p) {
    const rows = [
      { label: t('gamingBench'), score: Number(p.gaming_score || 70) },
      { label: t('workBench'), score: Number(p.productivity_score || 70) },
      { label: t('renderBench'), score: Number(p.rendering_score || 65) },
    ];
    return rows
      .map((r) => {
        const cls = window.PCZ_COMPARE.benchColorClass(r.score);
        const tier = r.score >= 75 ? t('excellent') : r.score >= 45 ? t('average') : t('weak');
        return `
          <div style="margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
              <span>${escapeText(r.label)}</span>
              <span class="mono">${r.score}/100 · ${escapeText(tier)}</span>
            </div>
            <div class="bench-track"><div class="bench-fill ${cls}" style="width:${r.score}%"></div></div>
          </div>`;
      })
      .join('');
  }

  function getCardSpecItems(p) {
    const s = p.specs || {};
    const slug = p.category_slug;
    const clean = (v) =>
      String(v || '')
        .replace(/^NVIDIA\s+|^GeForce\s+|^AMD\s+|^Intel\s+Core\s+/gi, '')
        .replace(/\s*\([^)]*\)/g, '')
        .trim();
    const out = [];
    if (slug === 'laptops' || slug === 'prebuilt-pcs') {
      if (s.gpu) out.push(clean(s.gpu).split(' ').slice(0, 3).join(' '));
      if (s.cpu) out.push(clean(s.cpu).split(' ').slice(0, 2).join(' '));
      if (s.ram) out.push(clean(s.ram).split(' ').slice(0, 2).join(' '));
    } else if (slug === 'gpus') {
      if (s.gpu) out.push(clean(s.gpu).split(' ').slice(0, 3).join(' '));
      if (s.bus) out.push(s.bus);
      if (s.recommended_psu) out.push(`PSU ${s.recommended_psu}+`);
    } else {
      Object.entries(s)
        .filter(([k]) => k !== 'warranty')
        .slice(0, 3)
        .forEach(([, v]) => out.push(clean(v)));
    }
    return out.filter(Boolean).slice(0, 3);
  }

  function renderProductCard(p) {
    const compareIds = window.PCZ_COMPARE.getIds();
    const inCompare = compareIds.includes(Number(p.id));
    const specsHtml = getCardSpecItems(p)
      .map((item) => `<span class="spec-chip">${escapeText(item)}</span>`)
      .join('');
    return `
      <article class="card">
        <img src="${escapeText(p.image_url)}" alt="${escapeText(productTitle(p))}" loading="lazy" />
        <div class="card-body">
          <div style="font-size:12px;color:var(--text-secondary);">
            ${escapeText(p.brand)} · ${escapeText(state.lang === 'ar' ? p.category_name_ar : p.category_name_en)} · <span class="mono">${p.warranty_months || 24}M</span>
          </div>
          <h3 style="margin:0;font-size:15px;cursor:pointer;" data-action="view-product" data-id="${p.id}">
            ${escapeText(productTitle(p))}
          </h3>
          ${specsHtml ? `<div class="spec-chips">${specsHtml}</div>` : ''}
          <div style="font-size:12px;color:var(--accent-emerald);">
            ${escapeText(state.lang === 'ar' ? p.branch_availability_ar : p.branch_availability_en)}
          </div>
          <div style="margin-top:auto;padding-top:8px;">
            <div class="mono" style="font-size:17px;font-weight:700;color:var(--accent-amber);">
              ${escapeText(formatPrice(p.price_egp))}
            </div>
            <div style="display:flex;gap:8px;margin-top:10px;">
              <button class="btn btn-primary" style="flex:1;" data-action="add-cart" data-id="${p.id}">${escapeText(t('addToCart'))}</button>
              <button class="btn ${inCompare ? 'btn-success' : ''}" data-action="toggle-compare" data-id="${p.id}">${escapeText(t('addToCompare'))}</button>
            </div>
          </div>
        </div>
      </article>`;
  }

  async function render() {
    const root = document.getElementById('app-main');
    if (!root) return;

    if (state.view === 'home') {
      const candidates = state.products.filter((p) => p.is_featured || p.is_flash_deal);
      const source = candidates.length >= 8 ? candidates : state.products;
      const featured = [];
      const seenImgs = new Set();
      for (const p of source) {
        if (featured.length >= 8) break;
        if (!seenImgs.has(p.image_url)) {
          featured.push(p);
          seenImgs.add(p.image_url);
        }
      }
      for (const p of source) {
        if (featured.length >= 8) break;
        if (!featured.some((x) => x.id === p.id)) featured.push(p);
      }

      const useCases = [
        { id: 5, ar: 'للألعاب والتنافسية · 1440p', en: 'Competitive 1440p Gaming' },
        { id: 7, ar: 'للمونتاج والرندر · 4K & 3D', en: 'Editing & 3D Workstation' },
        { id: 8, ar: 'للدراسة والعمل والألعاب', en: 'Office, Study & Esports' },
      ]
        .map((u) => ({ ...u, p: state.products.find((pr) => Number(pr.id) === u.id) }))
        .filter((u) => u.p);

      root.innerHTML = `
        <section class="card" style="margin:20px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:center;">
          <div style="padding:28px;">
            <h1 style="margin:0 0 12px;font-size:32px;line-height:1.2;">${escapeText(t('heroTitle'))}</h1>
            <p style="color:var(--text-secondary);margin:0 0 20px;">${escapeText(t('heroSubtitle'))}</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap;">
              <button class="btn btn-primary" data-nav="builder">${escapeText(t('heroCta'))}</button>
              <button class="btn" data-nav="catalog">${escapeText(t('browseCatalog'))}</button>
            </div>
          </div>
          <img src="/assets/images/hero_custom_pc_rig_1796339387615.jpg" alt="PC ZONE EGYPT Custom Rig" style="width:100%;height:100%;max-height:360px;object-fit:cover;" />
        </section>

        <section class="trust-strip">
          <div class="trust-item">
            <strong style="font-size:14px;">${state.lang === 'ar' ? 'اختبار ضغط 24 ساعة قبل التسليم' : '24h Pre-Delivery Stress Testing'}</strong>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${state.lang === 'ar' ? 'فحص الحرارة وثبات الأداء وتحديث BIOS' : 'Thermal stability & BIOS checks before shipping'}</div>
          </div>
          <div class="trust-item">
            <strong style="font-size:14px;">${state.lang === 'ar' ? 'ضمان وكيل حقيقي حتى 36 شهر' : 'Official Warranty Up to 36 Months'}</strong>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${state.lang === 'ar' ? 'قطع أصلية بالسيريال وفاتورة معتمدة' : 'Serialized official hardware coverage'}</div>
          </div>
          <div class="trust-item">
            <strong style="font-size:14px;">${state.lang === 'ar' ? 'فرع وسط البلد · توصيل 24-48 ساعة' : 'Downtown Branch · 24-48h Delivery'}</strong>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${state.lang === 'ar' ? 'تغطية 27 محافظة (COD / InstaPay)' : '27 Egyptian governorates (COD / InstaPay)'}</div>
          </div>
        </section>

        ${useCases.length ? `
          <section style="margin:24px 0;">
            <h2 style="font-size:20px;margin-bottom:14px;">${state.lang === 'ar' ? 'تجميعات جاهزة حسب الاستخدام' : 'Ready Builds by Use-Case'}</h2>
            <div class="usecase-grid">
              ${useCases.map(({ p, ar, en }) => `
                <article class="card" style="padding:18px;gap:10px;">
                  <div style="font-size:12px;font-weight:700;color:var(--accent-amber);">${escapeText(state.lang === 'ar' ? ar : en)}</div>
                  <h3 style="margin:0;font-size:16px;">${escapeText(productTitle(p))}</h3>
                  <div style="font-size:12px;color:var(--text-secondary);">${escapeText((p.specs && p.specs.cpu) || '')} · ${escapeText((p.specs && p.specs.gpu) || '')}</div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:10px;border-top:1px solid var(--border-subtle);">
                    <span class="mono" style="font-weight:700;color:var(--accent-amber);">${escapeText(formatPrice(p.price_egp))}</span>
                    <div style="display:flex;gap:8px;">
                      <button class="btn" data-action="view-product" data-id="${p.id}">${state.lang === 'ar' ? 'المواصفات' : 'Specs'}</button>
                      <button class="btn btn-primary" data-action="add-cart" data-id="${p.id}">${escapeText(t('addToCart'))}</button>
                    </div>
                  </div>
                </article>`).join('')}
            </div>
          </section>` : ''}

        <section style="margin:24px 0;">
          <h2 style="font-size:20px;margin-bottom:14px;">${escapeText(t('allCategories'))}</h2>
          <div class="category-grid">
            ${state.categories
              .map((c, idx) => {
                const isLast = idx === state.categories.length - 1;
                const spanCls = isLast && state.categories.length % 2 === 1 ? 'category-span-last' : '';
                return `
              <button class="btn ${spanCls}" style="justify-content:space-between;padding:12px;" data-cat="${escapeText(c.slug)}">
                <span style="overflow:hidden;text-overflow:ellipsis;">${escapeText(state.lang === 'ar' ? c.name_ar : c.name_en)}</span>
                <span class="mono" style="color:var(--text-secondary);">${c.product_count}</span>
              </button>`;
              })
              .join('')}
          </div>
        </section>

        <section style="margin:28px 0;">
          <h2 style="font-size:20px;margin-bottom:14px;">${escapeText(t('featuredProducts'))}</h2>
          <div class="grid-products">${featured.map(renderProductCard).join('')}</div>
        </section>
      `;
    } else if (state.view === 'catalog') {
      const brands = ['Lenovo', 'HP', 'ASUS', 'MSI', 'Gigabyte', 'AMD', 'Intel', 'Razer', 'Logitech'];
      const filtered = state.products.filter((p) => {
        if (state.activeCategory !== 'all' && p.category_slug !== state.activeCategory) return false;
        if (state.selectedBrands.length > 0 && !state.selectedBrands.includes(p.brand)) return false;
        if (state.minPrice && Number(p.price_egp) < Number(state.minPrice)) return false;
        if (state.maxPrice && Number(p.price_egp) > Number(state.maxPrice)) return false;
        if (state.searchQuery) {
          const q = state.searchQuery.toLowerCase();
          if (!p.name_ar.toLowerCase().includes(q) && !p.name_en.toLowerCase().includes(q) && !p.brand.toLowerCase().includes(q)) {
            return false;
          }
        }
        return true;
      });
      if (state.sortBy === 'price_asc') filtered.sort((a, b) => Number(a.price_egp) - Number(b.price_egp));
      if (state.sortBy === 'price_desc') filtered.sort((a, b) => Number(b.price_egp) - Number(a.price_egp));

      root.innerHTML = `
        <div style="display:grid;grid-template-columns:260px 1fr;gap:20px;margin:24px 0;">
          <aside class="card" style="padding:16px;align-self:start;gap:14px;">
            <label>
              <span style="font-size:13px;font-weight:600;">Category / القسم</span>
              <select id="cat-filter" class="select" style="margin-top:6px;">
                <option value="all">${escapeText(t('allCategories'))}</option>
                ${state.categories
                  .map(
                    (c) =>
                      `<option value="${escapeText(c.slug)}" ${state.activeCategory === c.slug ? 'selected' : ''}>${escapeText(state.lang === 'ar' ? c.name_ar : c.name_en)}</option>`
                  )
                  .join('')}
              </select>
            </label>
            <div>
              <div style="font-size:13px;font-weight:600;margin-bottom:6px;">Price (EGP)</div>
              <div style="display:flex;gap:8px;">
                <input id="min-price" type="number" class="input" placeholder="Min" value="${escapeText(state.minPrice)}" />
                <input id="max-price" type="number" class="input" placeholder="Max" value="${escapeText(state.maxPrice)}" />
              </div>
            </div>
            <div>
              <div style="font-size:13px;font-weight:600;margin-bottom:6px;">Brands</div>
              ${brands
                .map(
                  (b) => `
                <label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:4px;">
                  <input type="checkbox" class="brand-cb" value="${b}" ${state.selectedBrands.includes(b) ? 'checked' : ''} />
                  <span>${b}</span>
                </label>`
                )
                .join('')}
            </div>
          </aside>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:12px;flex-wrap:wrap;">
              <div class="mono" style="font-size:13px;color:var(--text-secondary);">${filtered.length} Products</div>
              <select id="sort-filter" class="select" style="max-width:220px;">
                <option value="featured" ${state.sortBy === 'featured' ? 'selected' : ''}>Featured</option>
                <option value="price_asc" ${state.sortBy === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
                <option value="price_desc" ${state.sortBy === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
              </select>
            </div>
            <div class="grid-products">${filtered.map(renderProductCard).join('')}</div>
          </div>
        </div>`;

      document.getElementById('cat-filter')?.addEventListener('change', (e) => {
        state.activeCategory = e.target.value;
        render();
      });
      document.getElementById('sort-filter')?.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        render();
      });
      document.getElementById('min-price')?.addEventListener('change', (e) => {
        state.minPrice = e.target.value;
        render();
      });
      document.getElementById('max-price')?.addEventListener('change', (e) => {
        state.maxPrice = e.target.value;
        render();
      });
      document.querySelectorAll('.brand-cb').forEach((cb) => {
        cb.addEventListener('change', () => {
          state.selectedBrands = Array.from(document.querySelectorAll('.brand-cb:checked')).map((el) => el.value);
          render();
        });
      });
    } else if (state.view === 'product' && state.selectedProduct) {
      const p = state.selectedProduct;
      const specs = p.specs || {};
      root.innerHTML = `
        <div class="card" style="margin:24px 0;padding:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px;">
          <img src="${escapeText(p.image_url)}" alt="${escapeText(productTitle(p))}" style="border-radius:6px;" />
          <div>
            <div style="font-size:13px;color:var(--text-secondary);">${escapeText(p.brand)} · SKU: <span class="mono">${escapeText(p.sku)}</span></div>
            <h1 style="margin:8px 0 12px;font-size:26px;">${escapeText(productTitle(p))}</h1>
            <div class="mono" style="font-size:26px;font-weight:700;color:var(--accent-amber);margin-bottom:12px;">${escapeText(formatPrice(p.price_egp))}</div>
            <div style="font-size:13px;color:var(--accent-emerald);margin-bottom:6px;">
              ${escapeText(state.lang === 'ar' ? p.branch_availability_ar : p.branch_availability_en)} · ${escapeText(state.lang === 'ar' ? p.delivery_estimate_ar : p.delivery_estimate_en)}
            </div>
            <div style="margin:18px 0;">${renderBenchBars(p)}</div>
            <div style="display:flex;gap:10px;margin:16px 0;">
              <button class="btn btn-primary" data-action="add-cart" data-id="${p.id}">${escapeText(t('addToCart'))}</button>
              <button class="btn" data-action="toggle-compare" data-id="${p.id}">${escapeText(t('addToCompare'))}</button>
            </div>
            <table class="spec-table">
              ${Object.entries(specs)
                .map(([k, v]) => `<tr><th>${escapeText(k)}</th><td>${escapeText(v)}</td></tr>`)
                .join('')}
            </table>
          </div>
        </div>`;
    } else if (state.view === 'builder') {
      const grouped = window.PCZ_BUILDER.state.groupedParts;
      const evalRes = window.PCZ_BUILDER.evaluateCompatibility();
      root.innerHTML = `
        <div style="margin:24px 0;">
          <h1 style="margin:0 0 14px;font-size:26px;">${escapeText(t('navBuilder'))}</h1>
          ${evalRes.alerts
            .map(
              (a) =>
                `<div class="${a.type === 'error' ? 'alert-error' : 'alert-warn'}" style="margin-bottom:10px;">${escapeText(state.lang === 'ar' ? a.ar : a.en)}</div>`
            )
            .join('')}
          <div style="display:grid;grid-template-columns:1fr 320px;gap:20px;">
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${window.PCZ_BUILDER.SLOTS.map((slot) => {
                const options = grouped[slot] || [];
                const current = window.PCZ_BUILDER.state.selected[slot];
                return `
                  <div class="card" style="padding:14px;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                    <strong style="min-width:110px;text-transform:uppercase;" class="mono">${escapeText(slot)}</strong>
                    <select class="select builder-slot" data-slot="${slot}" style="flex:1;min-width:220px;">
                      <option value="">-- Select ${escapeText(slot)} --</option>
                      ${options
                        .map(
                          (opt) =>
                            `<option value="${opt.id}" ${current && Number(current.id) === Number(opt.id) ? 'selected' : ''}>${escapeText(state.lang === 'ar' ? opt.name_ar : opt.name_en)} (${escapeText(formatPrice(opt.price_egp))})</option>`
                        )
                        .join('')}
                    </select>
                  </div>`;
              }).join('')}
            </div>
            <div class="card" style="padding:18px;align-self:start;gap:12px;">
              <div style="font-size:13px;color:var(--text-secondary);">Estimated Wattage</div>
              <div class="mono" style="font-size:22px;font-weight:700;">${evalRes.wattage} W</div>
              <div style="font-size:13px;color:var(--text-secondary);">Total Build Price</div>
              <div class="mono" style="font-size:24px;font-weight:700;color:var(--accent-amber);">${escapeText(formatPrice(evalRes.total))}</div>
              <button id="builder-add-cart" class="btn btn-primary">أضف التجميعة للسلة / Add Build to Cart</button>
              <button id="builder-save" class="btn">احفظ التجميعة / Save Build</button>
              <div id="builder-save-msg" class="mono" style="font-size:12px;color:var(--accent-emerald);"></div>
            </div>
          </div>
        </div>`;

      document.querySelectorAll('.builder-slot').forEach((sel) => {
        sel.addEventListener('change', (e) => {
          window.PCZ_BUILDER.selectPart(e.target.dataset.slot, e.target.value);
          render();
        });
      });
      document.getElementById('builder-add-cart')?.addEventListener('click', () => {
        Object.values(window.PCZ_BUILDER.state.selected).forEach((part) => {
          if (part) addToCart(part, 1);
        });
        state.view = 'cart';
        render();
      });
      document.getElementById('builder-save')?.addEventListener('click', async () => {
        const msgEl = document.getElementById('builder-save-msg');
        try {
          const res = await window.PCZ_BUILDER.saveBuild('Custom PC ZONE Rig');
          if (msgEl) msgEl.textContent = `Saved: ${res.build.share_code}`;
        } catch (err) {
          if (msgEl) msgEl.textContent = err.message;
        }
      });
    } else if (state.view === 'compare') {
      const ids = window.PCZ_COMPARE.getIds();
      root.innerHTML = `
        <div style="margin:24px 0;">
          <h1 style="margin:0 0 14px;font-size:26px;">${escapeText(t('navCompare'))} (${ids.length}/3)</h1>
          ${
            ids.length < 2
              ? `<div class="alert-warn">اختر منتجين أو 3 منتجات من المتجر للمقارنة بينها / Select 2 or 3 products from catalog to compare.</div>`
              : !state.compareResult
              ? `<button id="run-compare" class="btn btn-primary">عرض المقارنة التفصيلية</button>`
              : `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;">
                  ${state.compareResult.products
                    .map((p) => {
                      const isWinner = p.id === state.compareResult.overallWinnerId;
                      const isBestValue = p.id === state.compareResult.bestValueId;
                      return `
                        <div class="card" style="padding:16px;gap:10px;">
                          <img src="${escapeText(p.image_url)}" alt="${escapeText(productTitle(p))}" style="border-radius:4px;" />
                          <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;font-weight:700;">
                            ${isWinner ? `<span style="color:var(--accent-emerald);">★ ${escapeText(t('overallWinner'))}</span>` : ''}
                            ${isBestValue ? `<span style="color:var(--accent-amber);">★ ${escapeText(t('bestValue'))}</span>` : ''}
                          </div>
                          <h3 style="margin:0;font-size:16px;">${escapeText(productTitle(p))}</h3>
                          <div class="mono" style="font-size:18px;font-weight:700;color:var(--accent-amber);">${escapeText(formatPrice(p.price_egp))}</div>
                          ${renderBenchBars(p)}
                          <table class="spec-table">
                            ${Object.entries(p.specs || {})
                              .map(([k, v]) => `<tr><th>${escapeText(k)}</th><td>${escapeText(v)}</td></tr>`)
                              .join('')}
                          </table>
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>`;
      document.getElementById('run-compare')?.addEventListener('click', async () => {
        state.compareResult = await window.PCZ_COMPARE.runComparison();
        render();
      });
    } else if (state.view === 'cart') {
      const subtotal = state.cart.reduce((s, i) => s + i.price_egp * i.quantity, 0);
      root.innerHTML = `
        <div style="margin:24px 0;display:grid;grid-template-columns:1fr 380px;gap:20px;">
          <div class="card" style="padding:18px;">
            <h1 style="margin:0 0 16px;font-size:22px;">${escapeText(t('navCart'))}</h1>
            ${
              state.cart.length === 0
                ? `<p style="color:var(--text-secondary);">السلة فارغة / Your cart is empty.</p>`
                : state.cart
                    .map(
                      (item, idx) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--border-subtle);gap:12px;">
                    <div>
                      <div style="font-weight:600;">${escapeText(state.lang === 'ar' ? item.name_ar : item.name_en)}</div>
                      <div class="mono" style="color:var(--accent-amber);">${escapeText(formatPrice(item.price_egp))}</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <button class="btn" data-qty-dec="${idx}">-</button>
                      <span class="mono">${item.quantity}</span>
                      <button class="btn" data-qty-inc="${idx}">+</button>
                      <button class="btn btn-danger" data-qty-rem="${idx}">x</button>
                    </div>
                  </div>`
                    )
                    .join('')
            }
          </div>
          <form id="checkout-form" class="card" style="padding:18px;gap:12px;">
            <h2 style="margin:0;font-size:18px;">إتمام الطلب / Checkout</h2>
            <input id="co-name" class="input" required placeholder="الاسم بالكامل / Full Name" value="${escapeText((state.customer && state.customer.fullName) || '')}" />
            <input id="co-phone" class="input" required pattern="^01[0125][0-9]{8}$" placeholder="010/011/012/015XXXXXXXX" value="${escapeText((state.customer && state.customer.phone) || '')}" />
            <select id="co-gov" class="select" required>
              ${state.governorates
                .map(
                  (g) =>
                    `<option value="${escapeText(g.id)}" data-fee="${g.shipping_egp}" ${state.customer && state.customer.defaultGovernorate === g.id ? 'selected' : ''}>${escapeText(state.lang === 'ar' ? g.name_ar : g.name_en)} (+${g.shipping_egp} EGP)</option>`
                )
                .join('')}
            </select>
            <textarea id="co-address" class="textarea" required rows="2" placeholder="العنوان بالتفصيل / Detailed Address">${escapeText((state.customer && state.customer.defaultAddress) || '')}</textarea>
            <div style="display:flex;gap:8px;">
              <label style="flex:1;display:flex;align-items:center;gap:6px;padding:8px;border:1px solid var(--border-subtle);border-radius:4px;">
                <input type="radio" name="paymethod" value="cod" checked /> <span>COD</span>
              </label>
              <label style="flex:1;display:flex;align-items:center;gap:6px;padding:8px;border:1px solid var(--border-subtle);border-radius:4px;">
                <input type="radio" name="paymethod" value="instapay" /> <span>InstaPay</span>
              </label>
            </div>
            <div id="cod-box" class="alert-ok" style="font-size:13px;">
              <div>${escapeText(t('codNotice1'))}</div>
              <div>${escapeText(t('codNotice2'))}</div>
            </div>
            <div id="instapay-box" class="alert-warn" style="display:none;font-size:13px;">
              <div><strong>InstaPay:</strong> <span class="mono" id="ip-num">${escapeText(state.paymentConfig.instapayNumber)}</span> (${escapeText(state.paymentConfig.instapayName)})</div>
              <button type="button" id="copy-ip-btn" class="btn" style="margin:8px 0;">${escapeText(t('copyInstapay'))}</button>
              <input id="ip-ref" class="input" placeholder="رقم التحويل أو اسم المحول منه (اختياري)" style="margin-bottom:8px;" />
              <input id="ip-file" type="file" accept=".jpg,.jpeg,.png" class="input" />
              <img id="ip-preview" style="display:none;margin-top:8px;max-height:140px;border-radius:4px;" />
            </div>
            <div class="mono" style="font-size:16px;font-weight:700;" id="co-total-line">Subtotal: ${escapeText(formatPrice(subtotal))}</div>
            <div id="co-error" class="alert-error" style="display:none;"></div>
            <button type="submit" id="co-submit-btn" class="btn btn-primary">${escapeText(t('confirmOrder'))}</button>
          </form>
        </div>`;

      root.querySelectorAll('[data-qty-inc]').forEach((b) =>
        b.addEventListener('click', () => {
          state.cart[Number(b.dataset.qtyInc)].quantity += 1;
          saveCart();
          render();
        })
      );
      root.querySelectorAll('[data-qty-dec]').forEach((b) =>
        b.addEventListener('click', () => {
          const i = Number(b.dataset.qtyDec);
          if (state.cart[i].quantity > 1) state.cart[i].quantity -= 1;
          else state.cart.splice(i, 1);
          saveCart();
          render();
        })
      );
      root.querySelectorAll('[data-qty-rem]').forEach((b) =>
        b.addEventListener('click', () => {
          state.cart.splice(Number(b.dataset.qtyRem), 1);
          saveCart();
          render();
        })
      );

      const radios = document.querySelectorAll('input[name="paymethod"]');
      radios.forEach((r) =>
        r.addEventListener('change', () => {
          const isIp = document.querySelector('input[name="paymethod"]:checked').value === 'instapay';
          document.getElementById('cod-box').style.display = isIp ? 'none' : 'block';
          document.getElementById('instapay-box').style.display = isIp ? 'block' : 'none';
          document.getElementById('co-submit-btn').textContent = isIp ? t('confirmPayment') : t('confirmOrder');
        })
      );

      document.getElementById('copy-ip-btn')?.addEventListener('click', () => {
        navigator.clipboard?.writeText(state.paymentConfig.instapayNumber || '');
        document.getElementById('copy-ip-btn').textContent = t('copied');
      });

      document.getElementById('ip-file')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        const prev = document.getElementById('ip-preview');
        if (file && prev) {
          prev.src = URL.createObjectURL(file);
          prev.style.display = 'block';
        }
      });

      document.getElementById('checkout-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('co-error');
        errBox.style.display = 'none';
        try {
          if (state.cart.length === 0) throw new Error('Cart is empty');
          const payMethod = document.querySelector('input[name="paymethod"]:checked').value;
          const payloadItems = state.cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity }));
          let res;
          if (payMethod === 'instapay') {
            const fileInput = document.getElementById('ip-file');
            if (!fileInput.files[0]) throw new Error('Please attach your InstaPay receipt (.jpg or .png)');
            const fd = new FormData();
            fd.append('customer_name', document.getElementById('co-name').value);
            fd.append('customer_phone', document.getElementById('co-phone').value);
            fd.append('governorate', document.getElementById('co-gov').value);
            fd.append('address_details', document.getElementById('co-address').value);
            fd.append('payment_method', 'instapay');
            fd.append('instapay_reference', document.getElementById('ip-ref').value);
            fd.append('items', JSON.stringify(payloadItems));
            fd.append('receipt', fileInput.files[0]);
            res = await request('/api/orders', { method: 'POST', body: fd });
          } else {
            res = await request('/api/orders', {
              method: 'POST',
              body: JSON.stringify({
                customer_name: document.getElementById('co-name').value,
                customer_phone: document.getElementById('co-phone').value,
                governorate: document.getElementById('co-gov').value,
                address_details: document.getElementById('co-address').value,
                payment_method: 'cod',
                items: payloadItems,
              }),
            });
          }
          state.lastOrder = res.order;
          state.cart = [];
          saveCart();
          state.view = 'success';
          render();
        } catch (err) {
          errBox.textContent = err.message;
          errBox.style.display = 'block';
        }
      });
    } else if (state.view === 'success' && state.lastOrder) {
      const o = state.lastOrder;
      root.innerHTML = `
        <div class="card" style="max-width:640px;margin:32px auto;padding:28px;gap:12px;">
          <div class="alert-ok">
            <strong>${escapeText(o.payment_method === 'instapay' ? t('instapaySuccess') : t('codSuccess'))}</strong>
          </div>
          <div class="mono" style="font-size:22px;font-weight:700;">Order #${escapeText(o.order_number)}</div>
          <div>Status: ${escapeText(o.payment_status)}</div>
          <div class="mono">Total: ${escapeText(formatPrice(o.total_egp))}</div>
          <div style="display:flex;gap:10px;margin-top:12px;" class="no-print">
            <button class="btn btn-primary" onclick="window.print()">طباعة الفاتورة / Print Receipt</button>
            <button class="btn" data-nav="home">العودة للمتجر</button>
          </div>
        </div>`;
    }
  }

  async function init() {
    applyThemeAndLang();
    saveCart();
    window.PCZ_PWA.init('pwa-install-btn', 'offline-banner');
    await initCsrf();

    try {
      const [catRes, prodRes, govRes, payRes] = await Promise.all([
        request('/api/categories'),
        request('/api/products'),
        request('/api/config/shipping'),
        request('/api/config/payment'),
      ]);
      state.categories = catRes.categories || [];
      state.products = prodRes.products || [];
      state.governorates = govRes.governorates || [];
      state.paymentConfig = payRes;
      await window.PCZ_BUILDER.loadParts();
    } catch (err) {
      console.error('Init error:', err.message);
    }

    function updateCustomerButtons() {
      const desktopBtn = document.getElementById('open-customer-btn');
      const drawerLbl = document.getElementById('drawer-customer-label');
      const drawerPhone = document.getElementById('drawer-customer-phone');
      if (state.customer) {
        const first = state.customer.fullName.split(' ')[0];
        if (desktopBtn) desktopBtn.textContent = `${state.lang === 'ar' ? 'حسابي' : 'Account'} (${first})`;
        if (drawerLbl) drawerLbl.textContent = `${state.lang === 'ar' ? 'حسابي' : 'My Account'} (${first})`;
        if (drawerPhone) drawerPhone.textContent = state.customer.phone;
      } else {
        if (desktopBtn) desktopBtn.textContent = state.lang === 'ar' ? 'تسجيل الدخول / حسابي' : 'Sign In / Account';
        if (drawerLbl) drawerLbl.textContent = state.lang === 'ar' ? 'تسجيل الدخول / حسابي' : 'Sign In / Account';
        if (drawerPhone) drawerPhone.textContent = '';
      }
    }

    try {
      const me = await request('/api/auth/customer/me', { customerOnly: true });
      if (me && me.customer) {
        if (me.token) setCustomerToken(me.token);
        state.customer = me.customer;
      }
    } catch {
      setCustomerToken(null);
      state.customer = null;
    }
    updateCustomerButtons();

    const drawer = document.getElementById('mobile-drawer');
    const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');
    const menuBtn = document.getElementById('mobile-menu-btn');
    const drawerCloseBtn = document.getElementById('mobile-drawer-close');

    function setDrawerOpen(open) {
      if (!drawer || !drawerBackdrop) return;
      drawer.classList.toggle('open', open);
      drawerBackdrop.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      drawerBackdrop.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    }

    menuBtn?.addEventListener('click', () => setDrawerOpen(true));
    drawerCloseBtn?.addEventListener('click', () => setDrawerOpen(false));
    drawerBackdrop?.addEventListener('click', () => setDrawerOpen(false));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    });

    document.body.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        state.view = navBtn.dataset.nav;
        setDrawerOpen(false);
        render();
        return;
      }
      const catBtn = e.target.closest('[data-cat]');
      if (catBtn) {
        state.activeCategory = catBtn.dataset.cat;
        state.view = 'catalog';
        render();
        return;
      }
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        const id = Number(actionBtn.dataset.id);
        const product = state.products.find((p) => Number(p.id) === id);
        if (!product) return;
        if (actionBtn.dataset.action === 'view-product') {
          state.selectedProduct = product;
          state.view = 'product';
          render();
        } else if (actionBtn.dataset.action === 'add-cart') {
          addToCart(product, 1);
        } else if (actionBtn.dataset.action === 'toggle-compare') {
          window.PCZ_COMPARE.toggle(id);
          state.compareResult = null;
          render();
        }
      }
    });

    const handleToggleLang = () => {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem('pcz_lang', state.lang);
      applyThemeAndLang();
      render();
    };

    const handleToggleTheme = () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('pcz_theme', state.theme);
      applyThemeAndLang();
    };

    document.getElementById('toggle-lang')?.addEventListener('click', handleToggleLang);
    document.getElementById('drawer-toggle-lang')?.addEventListener('click', handleToggleLang);
    document.getElementById('toggle-theme')?.addEventListener('click', handleToggleTheme);
    document.getElementById('drawer-toggle-theme')?.addEventListener('click', handleToggleTheme);

    document.getElementById('global-search')?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      if (state.view !== 'catalog' && state.searchQuery.trim().length > 0) {
        state.view = 'catalog';
      }
      render();
    });

    // Customer Modal Rendering
    const custBackdrop = document.getElementById('customer-modal-backdrop');
    const custCard = document.getElementById('customer-modal-card');

    async function openCustomerModal() {
      if (!custBackdrop || !custCard) return;
      custBackdrop.style.display = 'flex';
      await renderCustomerModal();
    }

    function closeCustomerModal() {
      if (custBackdrop) custBackdrop.style.display = 'none';
    }

    async function renderCustomerModal() {
      if (!custCard) return;
      if (!state.customer) {
        const isLogin = state.customerModalMode === 'login';
        custCard.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <strong style="font-size:16px;">${state.lang === 'ar' ? 'حساب العميل — PC ZONE EGYPT' : 'Customer Account'}</strong>
            <button id="cust-modal-close" class="btn" type="button" style="padding:4px 10px;">&#10005;</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
            <button id="cust-tab-login" class="btn ${isLogin ? 'btn-primary' : ''}" type="button">${state.lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}</button>
            <button id="cust-tab-reg" class="btn ${!isLogin ? 'btn-primary' : ''}" type="button">${state.lang === 'ar' ? 'إنشاء حساب جديد' : 'Register'}</button>
          </div>
          ${
            isLogin
              ? `<form id="cust-login-form" style="display:flex;flex-direction:column;gap:10px;">
                   <input id="cl-id" class="input" required placeholder="${state.lang === 'ar' ? 'البريد الإلكتروني أو رقم الموبايل' : 'Email or Mobile'}" />
                   <input id="cl-pass" type="password" class="input" required minLength="6" placeholder="••••••" />
                   <div id="cust-auth-err" class="alert-error" style="display:none;"></div>
                   <button class="btn btn-primary" type="submit">${state.lang === 'ar' ? 'دخول لحسابي' : 'Sign In'}</button>
                 </form>`
              : `<form id="cust-reg-form" style="display:flex;flex-direction:column;gap:10px;">
                   <input id="cr-name" class="input" required placeholder="${state.lang === 'ar' ? 'الاسم بالكامل' : 'Full Name'}" />
                   <input id="cr-phone" class="input" required placeholder="010/011/012/015XXXXXXXX" />
                   <input id="cr-email" type="email" class="input" required placeholder="Email" />
                   <input id="cr-pass" type="password" class="input" required minLength="6" placeholder="${state.lang === 'ar' ? 'كلمة المرور (6+ أحرف)' : 'Password (6+ chars)'}" />
                   <select id="cr-gov" class="select">
                     <option value="">-- ${state.lang === 'ar' ? 'المحافظة الافتراضية (اختياري)' : 'Default Governorate (Optional)'} --</option>
                     ${state.governorates.map((g) => `<option value="${escapeText(g.id)}">${escapeText(state.lang === 'ar' ? g.name_ar : g.name_en)}</option>`).join('')}
                   </select>
                   <input id="cr-addr" class="input" placeholder="${state.lang === 'ar' ? 'العنوان الافتراضي (اختياري)' : 'Default Address (Optional)'}" />
                   <div id="cust-auth-err" class="alert-error" style="display:none;"></div>
                   <button class="btn btn-primary" type="submit">${state.lang === 'ar' ? 'إنشاء الحساب والدخول' : 'Create Account'}</button>
                 </form>`
          }`;
        document.getElementById('cust-modal-close')?.addEventListener('click', closeCustomerModal);
        document.getElementById('cust-tab-login')?.addEventListener('click', () => {
          state.customerModalMode = 'login';
          renderCustomerModal();
        });
        document.getElementById('cust-tab-reg')?.addEventListener('click', () => {
          state.customerModalMode = 'register';
          renderCustomerModal();
        });
        document.getElementById('cust-login-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const errEl = document.getElementById('cust-auth-err');
          try {
            const res = await request('/api/auth/customer/login', {
              customerOnly: true,
              method: 'POST',
              body: JSON.stringify({
                identifier: document.getElementById('cl-id').value.trim(),
                password: document.getElementById('cl-pass').value,
              }),
            });
            setCustomerToken(res.token);
            state.customer = res.customer;
            updateCustomerButtons();
            window.PCZ_CHAT.restoreCustomerChat(res.token);
            renderCustomerModal();
            render();
          } catch (err) {
            errEl.textContent = err.message;
            errEl.style.display = 'block';
          }
        });
        document.getElementById('cust-reg-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const errEl = document.getElementById('cust-auth-err');
          try {
            const res = await request('/api/auth/customer/register', {
              customerOnly: true,
              method: 'POST',
              body: JSON.stringify({
                full_name: document.getElementById('cr-name').value.trim(),
                phone: document.getElementById('cr-phone').value.trim(),
                email: document.getElementById('cr-email').value.trim(),
                password: document.getElementById('cr-pass').value,
                default_governorate: document.getElementById('cr-gov').value || null,
                default_address: document.getElementById('cr-addr').value.trim() || null,
              }),
            });
            setCustomerToken(res.token);
            state.customer = res.customer;
            updateCustomerButtons();
            window.PCZ_CHAT.restoreCustomerChat(res.token);
            renderCustomerModal();
            render();
          } catch (err) {
            errEl.textContent = err.message;
            errEl.style.display = 'block';
          }
        });
        return;
      }

      let orders = [];
      try {
        const res = await request('/api/customer/orders', { customerOnly: true });
        orders = res.orders || [];
      } catch {
        orders = [];
      }

      custCard.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div>
            <strong style="font-size:16px;">${escapeText(state.customer.fullName)}</strong>
            <div class="mono" style="font-size:12px;color:var(--text-secondary);">${escapeText(state.customer.phone)} · ${escapeText(state.customer.email)}</div>
          </div>
          <button id="cust-modal-close" class="btn" type="button" style="padding:4px 10px;">&#10005;</button>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:16px;">
          <button id="cust-open-chat" class="btn btn-primary" type="button">${state.lang === 'ar' ? 'فتح محادثاتي' : 'Open My Chat'}</button>
          <button id="cust-logout-btn" class="btn btn-danger" type="button">${state.lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</button>
        </div>
        <h3 style="margin:0 0 10px;font-size:14px;">${state.lang === 'ar' ? 'سجل طلباتي' : 'My Orders'} (${orders.length})</h3>
        ${
          orders.length === 0
            ? `<div style="font-size:12px;color:var(--text-secondary);">${state.lang === 'ar' ? 'لا توجد طلبات مسجلة بعد.' : 'No orders yet.'}</div>`
            : orders
                .map(
                  (o) => `
                <div class="card" style="padding:12px;margin-bottom:10px;">
                  <div style="display:flex;justify-content:space-between;font-size:12px;">
                    <strong class="mono">${escapeText(o.order_number)}</strong>
                    <span class="mono" style="color:var(--text-secondary);">${escapeText(new Date(o.created_at).toLocaleDateString())}</span>
                  </div>
                  <div style="font-size:12px;color:var(--accent-emerald);margin-top:4px;">${escapeText(o.order_status)} · ${escapeText(o.payment_status)}</div>
                  <div class="mono" style="font-size:13px;font-weight:700;color:var(--accent-amber);margin-top:4px;">${escapeText(formatPrice(o.total_egp))}</div>
                </div>`
                )
                .join('')
        }`;

      document.getElementById('cust-modal-close')?.addEventListener('click', closeCustomerModal);
      document.getElementById('cust-open-chat')?.addEventListener('click', () => {
        closeCustomerModal();
        const cw = document.getElementById('chat-window');
        if (cw) cw.style.display = 'flex';
        window.PCZ_CHAT.restoreCustomerChat(getCustomerToken());
      });
      document.getElementById('cust-logout-btn')?.addEventListener('click', async () => {
        try {
          await request('/api/auth/customer/logout', { method: 'POST', customerOnly: true });
        } catch {
          // ignore
        }
        setCustomerToken(null);
        state.customer = null;
        window.PCZ_CHAT.resetRoom();
        document.getElementById('chat-join-form').style.display = 'flex';
        document.getElementById('chat-thread').style.display = 'none';
        document.getElementById('chat-messages').innerHTML = '';
        updateCustomerButtons();
        renderCustomerModal();
        render();
      });
    }

    document.getElementById('open-customer-btn')?.addEventListener('click', openCustomerModal);
    document.getElementById('drawer-customer-btn')?.addEventListener('click', () => {
      setDrawerOpen(false);
      openCustomerModal();
    });
    custBackdrop?.addEventListener('click', (e) => {
      if (e.target === custBackdrop) closeCustomerModal();
    });

    // Live Chat Widget Wiring (Modern Messenger UI + Saved Customer History)
    const chatFab = document.getElementById('chat-fab');
    const chatWin = document.getElementById('chat-window');
    const lightbox = document.getElementById('chat-lightbox');
    const lightboxImg = document.getElementById('chat-lightbox-img');

    function formatMsgTime(iso) {
      try {
        return new Date(iso || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } catch {
        return '';
      }
    }

    function buildMsgBubbleHtml(m) {
      if (m.sender_type === 'system') {
        return `<div class="msg-row sys"><div class="msg-bubble sys">${escapeText(m.message_text)}</div></div>`;
      }
      const isOut = m.sender_type === 'customer';
      const ticks = isOut ? (m.is_read ? ' &#10003;&#10003;' : ' &#10003;') : '';
      return `
        <div class="msg-row ${isOut ? 'out' : 'in'}">
          <div class="msg-bubble ${isOut ? 'out' : 'in'}">
            ${!isOut ? `<div class="msg-sender">${escapeText(m.sender_name)}</div>` : ''}
            ${m.message_text ? `<div>${escapeText(m.message_text)}</div>` : ''}
            ${m.attachment_path ? `<img src="${escapeText(m.attachment_path)}" class="msg-img" data-lightbox-src="${escapeText(m.attachment_path)}" alt="Attachment" />` : ''}
            <div class="msg-meta mono">${escapeText(formatMsgTime(m.created_at))}${ticks}</div>
          </div>
        </div>`;
    }

    function updatePresenceUI(online) {
      const dot = document.getElementById('chat-presence-dot');
      const txt = document.getElementById('chat-status-text');
      if (dot) dot.classList.toggle('online', Boolean(online));
      if (txt) txt.textContent = online ? (state.lang === 'ar' ? 'متصل الآن' : 'Online now') : 'هنرد عليك في اقرب وقت';
    }

    chatFab?.addEventListener('click', () => {
      if (!chatWin) return;
      const opening = chatWin.style.display === 'none';
      chatWin.style.display = opening ? 'flex' : 'none';
      if (opening && state.customer) {
        window.PCZ_CHAT.restoreCustomerChat(getCustomerToken());
      }
    });
    document.getElementById('chat-close')?.addEventListener('click', () => {
      if (chatWin) chatWin.style.display = 'none';
    });
    document.getElementById('chat-lightbox-close')?.addEventListener('click', () => {
      if (lightbox) lightbox.style.display = 'none';
    });
    lightbox?.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.style.display = 'none';
    });
    document.getElementById('chat-messages')?.addEventListener('click', (e) => {
      const img = e.target.closest('[data-lightbox-src]');
      if (img && lightbox && lightboxImg) {
        lightboxImg.src = img.dataset.lightboxSrc;
        lightbox.style.display = 'flex';
      }
    });

    window.PCZ_CHAT.connect({
      onConnect: () => {
        if (state.customer) {
          window.PCZ_CHAT.restoreCustomerChat(getCustomerToken());
        }
      },
      onJoined: ({ messages, staffOnline }) => {
        document.getElementById('chat-join-form').style.display = 'none';
        document.getElementById('chat-thread').style.display = 'flex';
        updatePresenceUI(staffOnline);
        const box = document.getElementById('chat-messages');
        box.innerHTML = (messages || []).map(buildMsgBubbleHtml).join('');
        box.scrollTop = box.scrollHeight;
      },
      onMessage: (m) => {
        const box = document.getElementById('chat-messages');
        if (!box) return;
        box.insertAdjacentHTML('beforeend', buildMsgBubbleHtml(m));
        box.scrollTop = box.scrollHeight;
      },
      onRead: () => {
        document.querySelectorAll('#chat-messages .msg-row.out .msg-meta').forEach((el) => {
          el.textContent = el.textContent.replace(/\s*\u2713+$/, '') + ' \u2713\u2713';
        });
      },
      onPresence: ({ onlineCount }) => updatePresenceUI(onlineCount > 0),
      onTyping: ({ isTyping, senderType }) => {
        if (senderType !== 'staff') return;
        const el = document.getElementById('chat-typing');
        if (el) el.textContent = isTyping ? 'يكتب الآن...' : '';
      },
    });

    document.getElementById('chat-join-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('chat-name').value;
      const phone = document.getElementById('chat-phone').value;
      window.PCZ_CHAT.joinRoom(name, phone, getCustomerToken());
    });

    document.getElementById('chat-msg-input')?.addEventListener('input', (e) => {
      window.PCZ_CHAT.sendTyping(e.target.value.length > 0);
    });

    document.getElementById('chat-file-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('attachment', file);
      try {
        const res = await request('/api/chat/upload', { method: 'POST', body: fd });
        window.PCZ_CHAT.sendMessage(state.lang === 'ar' ? 'صورة مرفقة' : 'Image attachment', res.attachmentPath);
      } catch {
        // ignore invalid file
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('chat-send-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-msg-input');
      if (input.value.trim()) {
        window.PCZ_CHAT.sendMessage(input.value.trim());
        window.PCZ_CHAT.sendTyping(false);
        input.value = '';
      }
    });

    render();
  }

  window.addEventListener('DOMContentLoaded', init);
})();
