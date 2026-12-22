// kanjilookup offline cache:
//  - network-first for page navigations (so updates show up) and for the
//    unhashed data/font assets, falling back to cache offline
//  - cache-first for hashed static assets (JS/WASM/icons)
const CACHE = "kanjilookup-v3";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Buffer the body before storing it: Chromium's Cache API refuses to
// stream-cache a single network response larger than ~10 MB (db.json is ~25 MB),
// while a Response built from an ArrayBuffer caches fine.
async function store(req, net) {
  const resp = await net;
  if (!resp.ok || resp.type !== "basic") return;
  const copy = resp.clone();
  const body = await copy.arrayBuffer();
  const headers = {
    "content-type": copy.headers.get("content-type") || "application/octet-stream",
  };
  const cache = await caches.open(CACHE);
  await cache.put(
    req,
    new Response(body, { status: resp.status, statusText: resp.statusText, headers })
  );
}

function networkFirst(event, req) {
  const net = fetch(req);
  event.waitUntil(store(req, net).catch(() => {}));
  event.respondWith(
    net.catch(() => caches.match(req).then((hit) => hit || caches.match("./")))
  );
}

function cacheFirst(event, req) {
  const hit = caches.match(req);
  let net;
  const start = () => (net ??= fetch(req));
  event.waitUntil(
    hit
      .then((cached) => (cached ? undefined : store(req, start())))
      .catch(() => {})
  );
  event.respondWith(hit.then((cached) => cached || start()));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    networkFirst(event, req);
    return;
  }
  if (url.pathname.includes("/data/") || url.pathname.includes("/fonts/")) {
    networkFirst(event, req);
    return;
  }
  cacheFirst(event, req);
});
