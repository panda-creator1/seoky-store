/* SEOKY offline support — versioned cache with resilient optional assets. */
const CACHE_NAME = "seoky-cache-v4";
const BASE_PATH = new URL(".", self.registration.scope).pathname;

const CORE_FILES = [
  BASE_PATH,
  BASE_PATH + "index.html",
  BASE_PATH + "style.css",
  BASE_PATH + "script.js",
  BASE_PATH + "manifest.json"
];

const OPTIONAL_FILES = [
  "favicon.svg", "favicon-32.png", "favicon-16.png", "apple-touch-icon.png",
  "icon-192.png", "icon-512.png", "icon-maskable-512.png",
  "seoky-campaign.png", "seoky-campaign2.png", "seoky-campaign3.png",
  "black-tee.png", "black-2.png",
  "gray-tee.png", "gray-2.png",
  "white-tee.png", "white-2.png",
  "navy-blue-tee.png", "navy-blue-2.png",
  "olive-green-tee.png", "olive-green-2.png",
  "sand-tee.png", "sand-2.png",
  "burgundy-tee.png", "burgundy-2.png",
  "faded-blue-tee.png", "faded-blue-2.png",
  "chocolate-brown-tee.png", "chocolate-brown-2.png"
].map(name => BASE_PATH + name);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_FILES);
    await Promise.allSettled(OPTIONAL_FILES.map(url => cache.add(url)));
    // Keep the update prompt controlled by the page; do not skip waiting here.
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("seoky-cache-") && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(BASE_PATH)) return;

  const networkPromise = fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      return caches.open(CACHE_NAME)
        .then(cache => cache.put(request, copy))
        .then(() => response);
    }
    return response;
  });

  if (request.mode === "navigate") {
    event.respondWith(networkPromise.catch(async () => {
      return (await caches.match(request)) ||
        (await caches.match(BASE_PATH + "index.html")) ||
        (await caches.match(BASE_PATH));
    }));
    return;
  }

  // Start revalidation immediately and keep it alive while serving a cached copy.
  event.waitUntil(networkPromise.catch(() => undefined));
  event.respondWith(caches.match(request).then(cached => cached || networkPromise));
});
