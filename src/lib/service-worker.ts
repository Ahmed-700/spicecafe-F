// The service worker, served at /sw.js (src/app/sw.js/route.ts).
//
// It keeps only: the site's built files (/_next/static, their names change whenever their
// content does), the app icons, and the offline page.
// It never keeps pages, prices, photos, the admin panel, /api or Supabase data: those
// always come from the network.

/** Changes with every build; the page and the service worker compare it to spot an update. */
export const APP_VERSION = process.env.SITE_BUILT_AT ?? "dev";

export const OFFLINE_URL = "/offline.html";

const SHELL_FILES = [
  OFFLINE_URL,
  "/brand/spices-cafe-logo.webp",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];

export function serviceWorkerSource(version: string) {
  return `// Spices Cafe service worker (source: src/lib/service-worker.ts)
const VERSION = ${JSON.stringify(version)};
const OFFLINE_URL = ${JSON.stringify(OFFLINE_URL)};
const SHELL_FILES = ${JSON.stringify(SHELL_FILES)};
const SHELL_CACHE = "spices-shell-" + VERSION;
// shared between versions, so a tab still open on the old version keeps working
const STATIC_CACHE = "spices-static";
const MAX_STATIC_FILES = 200;

self.addEventListener("install", (event) => {
  // No skipWaiting() here: a new version waits until the visitor taps Update.
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.addAll(SHELL_FILES.map((url) => new Request(url, { cache: "reload" })))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("spices-shell-") && name !== SHELL_CACHE) await caches.delete(name);
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
  if (event.data === "GET_VERSION" && event.ports[0]) event.ports[0].postMessage(VERSION);
});

async function builtFile(request) {
  const cache = await caches.open(STATIC_CACHE);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.status === 200) {
    const copy = response.clone();
    // saving is a bonus: a full disk must not break the page
    cache
      .put(request, copy)
      .then(() => cache.keys())
      .then((keys) => Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_STATIC_FILES)).map((k) => cache.delete(k))))
      .catch(() => {});
  }
  return response;
}

async function shellFile(request) {
  const cache = await caches.open(SHELL_CACHE);
  return (await cache.match(request)) || fetch(request);
}

async function page(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const offline = await caches.match(OFFLINE_URL);
    if (offline) return offline;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (path === "/admin" || path.startsWith("/admin/") || path.startsWith("/api/")) return;

  if (path.startsWith("/_next/static/")) event.respondWith(builtFile(request));
  else if (request.mode === "navigate") event.respondWith(page(request));
  else if (SHELL_FILES.includes(path)) event.respondWith(shellFile(request));
});
`;
}
