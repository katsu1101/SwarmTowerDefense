const CACHE_NAME = "swarm-tower-defense-v2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./social-preview.png",
  "./llms.txt",
  "https://cdnjs.cloudflare.com/ajax/libs/pixi.js/7.3.2/pixi.min.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(APP_SHELL.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isPixi = url.origin === "https://cdnjs.cloudflare.com";
  if (url.origin !== self.location.origin && !isPixi) return;

  const isPage = request.mode === "navigate" || url.pathname.endsWith("/index.html");

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      if (isPage) {
        try {
          const response = await fetch(request);
          if (response.ok) cache.put(request, response.clone());
          return response;
        } catch {
          return (await cache.match(request)) || cache.match("./index.html");
        }
      }

      const cached = await cache.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok || response.type === "opaque") {
        cache.put(request, response.clone());
      }
      return response;
    })()
  );
});
