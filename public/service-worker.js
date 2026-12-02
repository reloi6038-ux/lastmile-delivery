/* public/service-worker.js
   Last Mile PWA service worker.
   - Precaches the public shell for offline
   - Network-first for HTML navigation, cache-fallback offline
   - Cache-first for static assets
   - Never caches API responses (always network) */

const CACHE_VERSION = "v1";
const SHELL_CACHE = "lmd-shell-" + CACHE_VERSION;

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/track.html",
  "/pages/404.html",
  "/pages/login.html",
  "/pages/register-vendor.html",
  "/pages/register-rider.html",
  "/pages/faq.html",
  "/assets/css/theme.css",
  "/assets/css/main.css",
  "/assets/css/premium.css",
  "/assets/css/home.css",
  "/assets/css/track.css",
  "/assets/js/api.js",
  "/assets/js/ui.js",
  "/assets/js/public.js",
  "/assets/js/hero.js",
  "/assets/js/home.js",
  "/assets/js/track.js",
  "/assets/js/pwa.js",
  "/assets/js/format.js",
  "/shared/partials.js",
  "/assets/images/logo.svg",
  "/assets/icons/favicon.svg",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png",
  "/manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch((err) => {
        console.warn("[SW] Precache partial failure:", err);
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((n) => n.startsWith("lmd-shell-") && n !== SHELL_CACHE)
          .map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;

  // Only handle GET requests
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Skip cross-origin (fonts, Unsplash, Pravatar, Cloudinary) — let browser handle
  if (url.origin !== self.location.origin) return;

  // Skip non-http(s)
  if (!url.protocol.startsWith("http")) return;

  // Never cache API calls — always network, no fallback
  if (url.pathname.startsWith("/api/")) return;

  // Navigation requests (HTML): network-first, cache fallback, then 404 page
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Update cache with fresh HTML
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => {
          return caches.match(req).then((cached) => {
            return cached || caches.match("/pages/404.html");
          });
        })
    );
    return;
  }

  // Static assets: cache-first, network fallback with cache write
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && res.status === 200) {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => {
        // Offline + not cached: return a minimal SVG placeholder for images
        if (req.destination === "image") {
          return new Response(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#F7F8F5"/><text x="50" y="55" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#718096">Offline</text></svg>',
            { headers: { "Content-Type": "image/svg+xml" } }
          );
        }
        return Response.error();
      });
    })
  );
});

// Listen for messages from the page (e.g. skip waiting after update)
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});