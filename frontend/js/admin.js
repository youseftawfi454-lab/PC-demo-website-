(() => {
  const { escapeText, request, initCsrf, setAuthToken, getAuthToken } = window.PCZ_API;
  let currentUser = null;
  let socket = null;
  let activeChatRoom = null;

  async function loadDashboard() {
    document.getElementById('admin-login-view').style.display = 'none';
    document.getElementById('admin-panel-view').style.display = 'block';
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) logoutBtn.style.display = 'inline-flex';
    document.getElementById('staff-badge').textContent = `${currentUser.fullName} (${currentUser.role})`;

    const [ordersRes, productsRes, chatRes] = await Promise.all([
      request('/api/orders'),
      request('/api/products'),
      ['full_admin', 'support'].includes(currentUser.role) ? request('/api/chat') : Promise.resolve({ rooms: [] }),
    ]);

    renderOrders(ordersRes.orders || []);
    renderProducts(productsRes.products || []);
    renderChatRooms(chatRes.rooms || []);

    if (currentUser.role === 'full_admin') {
      const [staffRes, logsRes] = await Promise.all([request('/api/staff'), request('/api/staff/logs')]);
      renderStaff(staffRes.staff || []);
      renderLogs(logsRes.logs || []);
    }

    if (typeof window.io === 'function' && !socket) {
      socket = window.io({ withCredentials: true });
      socket.emit('staff:online', { token: getAuthToken() });
      socket.on('chat:new_room', (room) => {
        loadDashboard();
        void room;
      });
      socket.on('chat:message', (msg) => {
        const box = document.getElementById('admin-chat-messages');
        if (box && activeChatRoom) {
          box.insertAdjacentHTML('beforeend', renderAdminBubble(msg));
          box.scrollTop = box.scrollHeight;
        }
      });
      socket.on('chat:typing', ({ roomCode, senderType, isTyping }) => {
        if (senderType === 'customer' && (!roomCode || roomCode === activeChatRoom)) {
          const el = document.getElementById('admin-chat-typing');
          if (el) el.textContent = isTyping ? 'العميل يكتب الآن...' : '';
        }
      });
    }
  }

  function renderAdminBubble(m) {
    if (m.sender_type === 'system') {
      return `<div class="msg-row sys"><div class="msg-bubble sys">${escapeText(m.message_text)}</div></div>`;
    }
    const isStaff = m.sender_type === 'staff';
    const time = new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `
      <div class="msg-row ${isStaff ? 'out' : 'in'}">
        <div class="msg-bubble ${isStaff ? 'out' : 'in'}">
          <div class="msg-sender" style="${isStaff ? 'color:#0D1015;' : ''}">${escapeText(m.sender_name)}</div>
          ${m.message_text ? `<div>${escapeText(m.message_text)}</div>` : ''}
          ${m.attachment_path ? `<img src="${escapeText(m.attachment_path)}" class="msg-img" data-admin-lightbox="${escapeText(m.attachment_path)}" alt="Attachment" />` : ''}
          <div class="msg-meta mono">${escapeText(time)}${isStaff ? ' &#10003;&#10003;' : ''}</div>
        </div>
      </div>`;
  }

  async function openHistoryModal(customerId, phone, email, name) {
    const backdrop = document.getElementById('admin-history-modal');
    const card = document.getElementById('admin-history-card');
    if (!backdrop || !card) return;
    backdrop.style.display = 'flex';
    card.innerHTML = `<div style="padding:20px;text-align:center;">جاري التحميل...</div>`;
    try {
      const qs = new URLSearchParams();
      if (customerId) qs.set('customerId', String(customerId));
      if (phone) qs.set('phone', phone);
      if (email) qs.set('email', email);
      const res = await request(`/api/orders/customer-history?${qs.toString()}`);
      const list = res.orders || [];
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div>
            <strong style="font-size:16px;">سجل طلبات: ${escapeText(name)}</strong>
            <div class="mono" style="font-size:12px;color:var(--text-secondary);">${escapeText(phone)}</div>
          </div>
          <button id="close-admin-hist" class="btn" type="button" style="padding:4px 10px;">&#10005;</button>
        </div>
        ${list
          .map(
            (ho) => `
          <div class="card" style="padding:12px;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;">
              <strong class="mono">${escapeText(ho.order_number)}</strong>
              <span class="mono" style="color:var(--text-secondary);">${escapeText(new Date(ho.created_at).toLocaleString())}</span>
            </div>
            <div style="font-size:12px;color:var(--accent-emerald);margin-top:4px;">${escapeText(ho.order_status)} · ${escapeText(ho.payment_status)}</div>
            <div class="mono" style="font-size:13px;font-weight:700;color:var(--accent-amber);margin-top:4px;">${Number(ho.total_egp).toLocaleString()} EGP</div>
          </div>`
          )
          .join('')}`;
      document.getElementById('close-admin-hist')?.addEventListener('click', () => {
        backdrop.style.display = 'none';
      });
    } catch {
      card.innerHTML = `<div class="alert-error">تعذر تحميل السجل</div>`;
    }
  }

  function renderOrders(orders) {
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;
    tbody.innerHTML = orders
      .map((o) => {
        const count = Number(o.customer_order_count || 1);
        const isRet = Boolean(o.is_returning_customer || count > 1);
        const badge = isRet
          ? `<button type="button" class="cust-badge-returning view-cust-hist" data-cid="${escapeText(o.customer_id || '')}" data-phone="${escapeText(o.customer_phone)}" data-email="${escapeText(o.customer_email || '')}" data-name="${escapeText(o.customer_name)}">عميل سابق (${count} طلبات)</button>`
          : `<span class="cust-badge-first">عميل أول مرة</span>`;
        return `
      <tr>
        <td class="mono">${escapeText(o.order_number)}</td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong>${escapeText(o.customer_name)}</strong>
            ${badge}
          </div>
          <span class="mono" style="color:var(--text-secondary);font-size:12px;">${escapeText(o.customer_phone)}</span>
        </td>
        <td class="mono">${Number(o.total_egp).toLocaleString()} EGP</td>
        <td>
          <div>${escapeText(o.payment_status)}</div>
          ${o.instapay_receipt_path ? `<a href="${escapeText(o.instapay_receipt_path)}" target="_blank" style="color:var(--accent-amber);">عرض الإيصال</a>` : ''}
        </td>
        <td>
          <select class="select order-status-sel" data-id="${o.id}">
            ${['جديد', 'بيتجهز', 'تم الشحن', 'تم التوصيل', 'ملغي']
              .map((st) => `<option value="${st}" ${o.order_status === st ? 'selected' : ''}>${st}</option>`)
              .join('')}
          </select>
        </td>
        <td>
          ${
            o.payment_method === 'instapay' && o.payment_status.includes('بانتظار')
              ? `<button class="btn btn-success ip-action" data-id="${o.id}" data-act="approve">تأكيد التحويل</button>
                 <button class="btn btn-danger ip-action" data-id="${o.id}" data-act="reject">رفض التحويل</button>`
              : '-'
          }
        </td>
      </tr>`;
      })
      .join('');

    tbody.querySelectorAll('.view-cust-hist').forEach((btn) => {
      btn.addEventListener('click', () => {
        openHistoryModal(btn.dataset.cid, btn.dataset.phone, btn.dataset.email, btn.dataset.name);
      });
    });

    tbody.querySelectorAll('.order-status-sel').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await request(`/api/orders/${sel.dataset.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ order_status: sel.value }),
        });
        loadDashboard();
      });
    });

    tbody.querySelectorAll('.ip-action').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await request(`/api/orders/${btn.dataset.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ instapay_action: btn.dataset.act }),
        });
        loadDashboard();
      });
    });
  }

  function renderProducts(products) {
    const tbody = document.getElementById('products-tbody');
    if (!tbody) return;
    tbody.innerHTML = products
      .map(
        (p) => `
      <tr>
        <td class="mono">${escapeText(p.sku)}</td>
        <td>${escapeText(p.name_ar)}</td>
        <td><input type="number" class="input prod-price" data-id="${p.id}" value="${Number(p.price_egp)}" style="width:110px;" /></td>
        <td><input type="number" class="input prod-stock" data-id="${p.id}" value="${p.stock}" style="width:75px;" /></td>
        <td>
          <input type="number" class="input bm-g" data-id="${p.id}" value="${p.gaming_score}" min="0" max="100" style="width:60px;" />
          <input type="number" class="input bm-w" data-id="${p.id}" value="${p.productivity_score}" min="0" max="100" style="width:60px;" />
          <input type="number" class="input bm-r" data-id="${p.id}" value="${p.rendering_score}" min="0" max="100" style="width:60px;" />
        </td>
        <td><button class="btn btn-primary save-prod-btn" data-id="${p.id}">حفظ</button></td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('.save-prod-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const price = tbody.querySelector(`.prod-price[data-id="${id}"]`).value;
        const stock = tbody.querySelector(`.prod-stock[data-id="${id}"]`).value;
        const g = tbody.querySelector(`.bm-g[data-id="${id}"]`).value;
        const w = tbody.querySelector(`.bm-w[data-id="${id}"]`).value;
        const r = tbody.querySelector(`.bm-r[data-id="${id}"]`).value;
        await request(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify({ price_egp: Number(price), stock: Number(stock) }) });
        await request(`/api/benchmarks/${id}`, { method: 'PUT', body: JSON.stringify({ gaming_score: Number(g), productivity_score: Number(w), rendering_score: Number(r) }) });
        btn.textContent = 'تم';
      });
    });
  }

  function renderStaff(staff) {
    const tbody = document.getElementById('staff-tbody');
    if (!tbody) return;
    tbody.innerHTML = staff
      .map(
        (m) => `
      <tr>
        <td>${escapeText(m.full_name)}</td>
        <td class="mono">${escapeText(m.email)}</td>
        <td class="mono">${escapeText(m.role)}</td>
        <td>${m.is_active ? 'نشط' : 'موقوف'}</td>
        <td>
          <button class="btn toggle-staff" data-id="${m.id}" data-active="${!m.is_active}">${m.is_active ? 'إيقاف' : 'تفعيل'}</button>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('.toggle-staff').forEach((b) => {
      b.addEventListener('click', async () => {
        await request(`/api/staff/${b.dataset.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_active: b.dataset.active === 'true' }),
        });
        loadDashboard();
      });
    });
  }

  function renderLogs(logs) {
    const tbody = document.getElementById('logs-tbody');
    if (!tbody) return;
    tbody.innerHTML = logs
      .map(
        (l) => `
      <tr>
        <td class="mono">${escapeText(new Date(l.created_at).toLocaleString())}</td>
        <td class="mono">${escapeText(l.user_email)}</td>
        <td class="mono">${escapeText(l.action_type)}</td>
        <td class="mono">${escapeText(l.target_entity)} #${escapeText(l.target_id || '-')}</td>
      </tr>`
      )
      .join('');
  }

  function renderChatRooms(rooms) {
    const list = document.getElementById('admin-chat-rooms');
    if (!list) return;
    list.innerHTML = rooms
      .map(
        (r) => `
      <button class="btn open-room ${activeChatRoom === r.room_code ? 'btn-primary' : ''}" data-code="${escapeText(r.room_code)}" data-name="${escapeText(r.customer_name)}" data-phone="${escapeText(r.customer_phone)}" style="width:100%;justify-content:space-between;">
        <span style="text-align:start;overflow:hidden;text-overflow:ellipsis;">
          <strong>${escapeText(r.customer_name)}</strong><br/>
          <span style="font-size:11px;opacity:0.8;">${escapeText(r.last_message || r.customer_phone)}</span>
        </span>
        <span class="mono">${r.unread_count || 0}</span>
      </button>`
      )
      .join('');

    list.querySelectorAll('.open-room').forEach((btn) => {
      btn.addEventListener('click', async () => {
        activeChatRoom = btn.dataset.code;
        socket && socket.emit('staff:join_room', { roomCode: activeChatRoom });
        const hdr = document.getElementById('admin-chat-active-header');
        if (hdr) {
          hdr.style.display = 'flex';
          hdr.innerHTML = `<div><strong>${escapeText(btn.dataset.name)}</strong><div class="mono" style="font-size:11px;color:var(--text-secondary);">${escapeText(btn.dataset.phone)}</div></div><span class="mono" style="font-size:11px;color:var(--accent-amber);">${escapeText(activeChatRoom)}</span>`;
        }
        const hist = await request(`/api/chat/${activeChatRoom}`);
        const box = document.getElementById('admin-chat-messages');
        box.innerHTML = (hist.messages || []).map(renderAdminBubble).join('');
        box.scrollTop = box.scrollHeight;
      });
    });
  }

  window.addEventListener('DOMContentLoaded', async () => {
    await initCsrf();

    try {
      const me = await request('/api/auth/me');
      if (me && me.user) {
        if (me.token) setAuthToken(me.token);
        currentUser = me.user;
        await loadDashboard();
      }
    } catch {
      setAuthToken(null);
      currentUser = null;
    }

    document.getElementById('admin-logout-btn')?.addEventListener('click', async () => {
      try {
        await request('/api/auth/logout', { method: 'POST' });
      } catch {
        // ignore logout error
      }
      setAuthToken(null);
      currentUser = null;
      if (socket) {
        socket.disconnect();
        socket = null;
      }
      document.getElementById('admin-panel-view').style.display = 'none';
      document.getElementById('admin-login-view').style.display = 'block';
      document.getElementById('admin-logout-btn').style.display = 'none';
      document.getElementById('staff-badge').textContent = '';
    });

    document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('login-error');
      errEl.style.display = 'none';
      try {
        const res = await request('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: document.getElementById('login-email').value,
            password: document.getElementById('login-password').value,
          }),
        });
        setAuthToken(res.token);
        currentUser = res.user;
        await loadDashboard();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
      }
    });

    document.getElementById('add-staff-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await request('/api/staff', {
        method: 'POST',
        body: JSON.stringify({
          full_name: document.getElementById('st-name').value,
          email: document.getElementById('st-email').value,
          password: document.getElementById('st-pass').value,
          role: document.getElementById('st-role').value,
        }),
      });
      e.target.reset();
      loadDashboard();
    });

    document.getElementById('admin-chat-messages')?.addEventListener('click', (e) => {
      const img = e.target.closest('[data-admin-lightbox]');
      const lb = document.getElementById('admin-chat-lightbox');
      const lbImg = document.getElementById('admin-lightbox-img');
      if (img && lb && lbImg) {
        lbImg.src = img.dataset.adminLightbox;
        lb.style.display = 'flex';
      }
    });
    document.getElementById('admin-lightbox-close')?.addEventListener('click', () => {
      const lb = document.getElementById('admin-chat-lightbox');
      if (lb) lb.style.display = 'none';
    });
    document.getElementById('admin-history-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'admin-history-modal') e.target.style.display = 'none';
    });
    document.getElementById('admin-chat-input')?.addEventListener('input', (e) => {
      if (socket && activeChatRoom) {
        socket.emit('chat:typing', { roomCode: activeChatRoom, senderType: 'staff', isTyping: e.target.value.length > 0 });
      }
    });

    document.getElementById('admin-chat-reply-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('admin-chat-input');
      if (socket && activeChatRoom && inp.value.trim()) {
        socket.emit('chat:message', {
          roomCode: activeChatRoom,
          messageText: inp.value.trim(),
          senderType: 'staff',
        });
        socket.emit('chat:typing', { roomCode: activeChatRoom, senderType: 'staff', isTyping: false });
        inp.value = '';
      }
    });
  });
})();
