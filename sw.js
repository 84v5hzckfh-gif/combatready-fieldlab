const VERSIE = "crfield-v6";
const BESTANDEN = ["./","./index.html","./a.bin","./manifest.webmanifest","./apple-touch-icon.png","./icon-192.png","./icon-512.png","./i/","./i/index.html","./i/a.bin","./i/manifest.webmanifest","./d/","./d/index.html","./d/a.bin","./d/manifest.webmanifest","./b/","./b/index.html","./b/a.bin"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSIE).then(c => c.addAll(BESTANDEN.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("crfield-") && k !== VERSIE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const MAP = new URL("./", self.location).href;
const EIGEN = new Set(BESTANDEN.map(u => new URL(u, self.location).href));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || !url.href.startsWith(MAP)) return;
  const adres = url.origin + url.pathname;
  if (req.mode === "navigate" && EIGEN.has(adres + "/")) return e.respondWith(Response.redirect(adres + "/" + url.search, 302));
  if (req.mode === "navigate" && !EIGEN.has(adres)) return e.respondWith(Response.redirect(MAP, 302));
  e.respondWith(caches.open(VERSIE).then(async cache => {
    const hit = await cache.match(adres) || (req.mode === "navigate" ? await cache.match(MAP + "index.html") : null);
    const net = fetch(req, { cache: "no-cache" }).then(res => { if (EIGEN.has(adres) && res && res.ok && !res.redirected) cache.put(adres, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response("Offline", { status: 503 });
  }));
});

self.addEventListener("message", e => {
  if (e.data === "recache") e.waitUntil(caches.open(VERSIE).then(c => c.addAll(BESTANDEN.map(u => new Request(u, { cache: "no-cache" })))).catch(() => {}));
});
