const CACHE_NAME = 'wwme-dop-portal-v6';
const IS_DEV_PREVIEW =
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1' ||
  self.location.hostname.startsWith('ais-dev-');
const STATIC_PRECACHE_URLS = [
  '/offline.html',
  '/manifest.webmanifest',
  '/manifest.json',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
];

// R.A. 10173 Safety: NEVER cache authenticated endpoints, APIs, Google Sheets sync,
// auth handlers, or pages that may carry personal/PII data.
const NETWORK_ONLY_PREFIXES = [
  '/api/',
  '/__/auth/',
  '/_next/data/',
  '/login',
  '/choose-view',
  '/dialogue',
  '/my-profile',
  '/zet',
  '/apply',
  '/weekend-admin-report',
];

const STATIC_ASSET_PREFIXES = [
  '/_next/static/',
  '/icons/',
  '/logos/',
  '/images/',
  '/assets/',
];

const STATIC_ASSET_EXT_RE = /\.(?:css|js|mjs|woff2?|ttf|otf|png|jpg|jpeg|webp|svg|ico)$/i;

function isNetworkOnlyPath(pathname) {
  return NETWORK_ONLY_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isStaticShellAsset(pathname) {
  if (STATIC_PRECACHE_URLS.includes(pathname)) return true;
  if (STATIC_ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return true;
  return STATIC_ASSET_EXT_RE.test(pathname);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_PRECACHE_URLS))
      .catch(() => undefined)
  );
  // Always activate immediately on dev preview hosts or first install.
  if (IS_DEV_PREVIEW || !self.registration.active) {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const { pathname } = url;

  // Never serve stale cached chunks in local/AI Studio dev preview environments
  if (IS_DEV_PREVIEW) {
    return;
  }

  // 1. Strict R.A. 10173 network-only bypass for APIs, Sheets sync, auth, and PII routes
  if (isNetworkOnlyPath(pathname)) {
    return;
  }

  // 2. Navigation requests: network-first, NEVER cache HTML (avoids leaking PII),
  //    fall back to /offline.html when connectivity drops at a retreat venue.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const offline = await caches.match('/offline.html');
        return offline || new Response('Offline — please reconnect.', { status: 503 });
      })
    );
    return;
  }

  // 3. Static shell assets (CSS, JS, fonts, icons, brand logos): stale-while-revalidate
  if (isStaticShellAsset(pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === 'basic') {
              const clone = response.clone();
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put(request, clone))
                .catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
