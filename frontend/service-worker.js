const CACHE_NAME = 'pczone-egypt-v1';
const RUNTIME_CACHE = 'pczone-runtime-v1';

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/404.html',
  '/manifest.json',
  '/css/styles.css',
  '/js/i18n.js',
  '/js/api.js',
  '/js/pwa.js',
  '/js/builder.js',
  '/js/compare.js',
  '/js/chat.js',
  '/js/app.js',
  '/assets/icons/icon.svg',
  '/assets/icons/pwa-192x192.png',
  '/assets/icons/pwa-512x512.png',
  '/assets/images/hero_custom_pc_rig_1796339387615.jpg',
  '/assets/images/pc_tower_airflow_1796341751538.jpg',
  '/assets/images/gpu_rtx_flagship_1796339386923.jpg',
  '/assets/images/gpu_dual_fan_oc_1796341750058.jpg',
  '/assets/images/laptop_gaming_pro_1796339388716.jpg',
  '/assets/images/laptop_sleek_gaming_1796341750154.jpg',
  '/assets/images/cpu_processor_chip_1796339388774.jpg',
  '/assets/images/motherboard_atx_pro_1796341750480.jpg',
  '/assets/images/ram_ddr5_ssd_kit_1796341751122.jpg',
  '/assets/images/psu_modular_gold_1796341751127.jpg',
  '/assets/images/monitor_gaming_ultrawide_1796339388764.jpg',
  '/assets/images/peripherals_mech_setup_1796339389027.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.pathname.startsWith('/socket.io')) return;

  // Network-first for API GET requests with cached fallback for offline catalog browsing
  if (url.pathname.startsWith('/api/products') || url.pathname.startsWith('/api/categories') || url.pathname.startsWith('/api/pc-parts')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Navigation requests -> network first, fallback to offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/offline.html'))
    );
    return;
  }

  // Static assets & product images -> cache first, update in background
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response.ok && url.origin === self.location.origin) {
            const clone = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match('/offline.html'));
    })
  );
});
