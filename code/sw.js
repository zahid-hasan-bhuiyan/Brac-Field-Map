// Offline map + offline app (service worker).
//
// Data offline already lives in store.js (row cache + FIFO queue). This file
// covers the *assets*: it keeps the app shell and every map asset the phone
// has already seen (the Maps script, its modules, the tiles of the area last
// viewed), so with no network the app still opens and the map still shows the
// area the staff member was looking at.
//
// Strategy: app shell = network first (a deploy is picked up, cache is the
// offline fallback); shell files and map assets = stale-while-revalidate.
// The asset cache is capped so a long demo cannot grow without limit.
// NOTE (demo): Google's terms restrict how long map content may be kept —
// confirm the licensing position before a production rollout.
const VERSION = "v1";
const SHELL = "fieldmap-shell-" + VERSION;
const ASSETS = "fieldmap-assets-" + VERSION;
const SHELL_URLS = ["./", "css/app.css", "js/config.js", "js/store.js", "js/map.js", "js/phone.js", "js/web.js", "js/main.js"];
const MAX_ASSETS = 400;                                  // tiles + Maps script files
const HOSTS = ["googleapis.com", "google.com", "gstatic.com", "gvt1.com", "googleusercontent.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_URLS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("fieldmap-") && k !== SHELL && k !== ASSETS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const prune = (cache, max) => cache.keys().then(keys => {
  if (keys.length > max) return Promise.all(keys.slice(0, keys.length - max).map(k => cache.delete(k)));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isAsset = sameOrigin || HOSTS.some(h => url.hostname === h || url.hostname.endsWith("." + h));
  if (!isAsset) return;                                  // anything else (API, other sites) goes straight to the network

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then(r => { const copy = r.clone(); caches.open(SHELL).then(c => c.put("./", copy)); return r; })
        .catch(() => caches.match("./"))
    );
    return;
  }

  const name = sameOrigin ? SHELL : ASSETS;
  e.respondWith(caches.open(name).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: sameOrigin });
    const refresh = fetch(req)
      .then(r => {
        if (r && (r.ok || r.type === "opaque")) {
          cache.put(req, r.clone());
          if (!sameOrigin) prune(cache, MAX_ASSETS);
        }
        return r;
      })
      .catch(() => null);
    if (cached) { refresh.catch(() => {}); return cached; } // stale-while-revalidate
    return (await refresh) || Response.error();
  }));
});
