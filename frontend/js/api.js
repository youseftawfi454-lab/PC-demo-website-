window.PCZ_API = (() => {
  let csrfToken = '';
  let authToken = null;
  let customerToken = null;

  async function initCsrf() {
    try {
      const res = await fetch('/api/config/csrf', { credentials: 'include' });
      const data = await res.json();
      csrfToken = data.csrfToken || '';
    } catch {
      csrfToken = '';
    }
  }

  function setAuthToken(token) {
    authToken = token || null;
  }

  function getAuthToken() {
    return authToken;
  }

  function setCustomerToken(token) {
    customerToken = token || null;
  }

  function getCustomerToken() {
    return customerToken;
  }

  function escapeText(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function request(url, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = {
      'X-Requested-With': 'XMLHttpRequest',
      ...(options.headers || {}),
    };
    if (authToken && !options.customerOnly) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    if (customerToken) {
      headers['X-Customer-Authorization'] = `Bearer ${customerToken}`;
    }
    if (method !== 'GET' && method !== 'HEAD') {
      if (!csrfToken) await initCsrf();
      if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
      if (!(options.body instanceof FormData) && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
    }

    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  return { initCsrf, setAuthToken, getAuthToken, setCustomerToken, getCustomerToken, escapeText, request };
})();
