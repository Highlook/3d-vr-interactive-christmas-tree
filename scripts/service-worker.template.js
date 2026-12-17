/* Generated into dist/sw.js by scripts/build-service-worker.mjs. */
/* Cache only fingerprint-named Vite assets and versioned project fonts.
   HTML, the service worker itself, gesture models and other origins are
   deliberately left to the network. */
const CACHE_PREFIX = "xm-static-";
const CACHE_NAME = CACHE_PREFIX + "__XM_REVISION__";
const PRECACHE_PATHS = __XM_PRECACHE__;

function scopedUrl(path) {
  return new URL(path, self.registration.scope).href;
}

function isVersionedStatic(url) {
  if (url.origin !== self.location.origin) return false;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return false;
  const relative = url.pathname.slice(scopePath.length);
  return relative.startsWith("assets/") || relative.startsWith("fonts/project/");
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Warm fingerprint-named chunks so the next launch does not refetch them.
    // A transient font failure must not keep this client on the old build:
    // font misses are filled by the fetch handler when they are next needed.
    await Promise.allSettled(PRECACHE_PATHS.map((path) =>
      cache.add(new Request(scopedUrl(path), { cache: "reload" })),
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Only our own static caches, including older schema/build revisions.
    // Gesture IndexedDB and any unrelated Cache Storage entries are untouched.
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.status === 200 && response.ok) {
    try {
      await cache.put(request, response.clone());
    } catch {
      // Storage quota or a private-mode restriction: still serve the network response.
    }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (!isVersionedStatic(url)) return;
  event.respondWith(cacheFirst(request));
});
