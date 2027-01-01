const SHELL_CACHE = "momken-quran-shell-v1";
const RUNTIME_CACHE = "momken-quran-runtime-v1";

const PRECACHE_URLS = [
  "/",
  "/manifest.webmanifest",
  "/icon.svg",
  "/apple-touch-icon.png",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/pwa-maskable-512x512.png",
  "/qvp/qvp.js",
  "/qvp/qvp_ffi.wasm",
  "/assets/quran-ws/surah-headers/mushaf-hafs-madinah-mumtaza.svg",
  "/assets/quran-ws/surah-headers/mushaf-hafs-madinah-kabir.svg",
  "/assets/quran-ws/surah-headers/mushaf-qalon.svg",
  "/assets/quran-ws/surah-headers/mushaf-warsh.svg",
  "/assets/quran-ws/surah-headers/mushaf-douri.svg",
  "/assets/quran-ws/surah-headers/mushaf-shubah.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) => cache.add(url).catch(() => null))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) =>
                name.startsWith("momken-quran-shell-") && name !== SHELL_CACHE
            )
            .concat(
              names.filter(
                (name) =>
                  name.startsWith("momken-quran-runtime-") &&
                  name !== RUNTIME_CACHE
              )
            )
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept Next.js dev HMR / RSC internal polling streams.
  if (
    url.pathname.startsWith("/_next/webpack-hmr") ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  // Static app shell assets, QVP WASM, and vendored Surah header SVGs: cache-first.
  if (
    url.pathname.startsWith("/qvp/") ||
    url.pathname.startsWith("/assets/quran-ws/") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.startsWith("/_next/static/")
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches
                .open(RUNTIME_CACHE)
                .then((cache) => cache.put(request, copy))
                .catch(() => null);
            }
            return res;
          })
          .catch(() => cached || Response.error());
      })
    );
    return;
  }

  // API lookups (tajweed, qiraat, tafsir, word, search, qvp): network-first with cache fallback.
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => null);
          }
          return res;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || Response.error())
        )
    );
    return;
  }

  // Navigation requests: network-first, falling back to cached app shell.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches
              .open(SHELL_CACHE)
              .then((cache) => cache.put("/", copy))
              .catch(() => null);
          }
          return res;
        })
        .catch(() =>
          caches.match(request).then((m) => m || caches.match("/"))
        )
    );
  }
});
