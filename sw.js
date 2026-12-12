// Maqaar service worker: network-first, cache as offline fallback.
const CACHE = "maqaar-v18";
const PUSH_SERVER = "https://maqaar-pay.rijaal503.workers.dev";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "privacy.html", "terms.html", "caawimaad.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // Bogga (index.html) mar walba server-ka ayaa la weydiiyaa (ETag/304), si noocii ugu dambeeyay isla markiiba u muuqdo
  const fresh = req.mode === "navigate" || /\.html$|\/$/.test(new URL(req.url).pathname);
  e.respondWith(
    (fresh ? fetch(req, { cache: "no-cache" }) : fetch(req))
      .then(res => {
        if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then(m => m || caches.match("index.html")))
  );
});

// ---------- Ogeysiisyada taleefanka (xitaa marka app-ku xiran yahay) ----------
async function subId(endpoint) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 40);
}
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let m = { title: "Maqaar · Ballan cusub", body: "Ballan cusub ayaa kuu timid. Riix si aad u aragto.", url: "./?tab=admin", tag: "maqaar" };
    try {
      const s = await self.registration.pushManager.getSubscription();
      if (s) {
        const r = await fetch(`${PUSH_SERVER}/push/msg?id=${await subId(s.endpoint)}`);
        const j = await r.json();
        if (j && j.ok && j.title) m = j;
      }
    } catch (x) {}
    return self.registration.showNotification(m.title, {
      body: m.body, icon: "icon-192.png", badge: "icon-192.png", tag: m.tag || "maqaar", renotify: true,
      requireInteraction: !!m.urgent, vibrate: m.urgent ? [300, 100, 300, 100, 300] : [200, 100, 200], data: { url: m.url || "./?tab=admin" },
    });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./?tab=admin";
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if ("focus" in c) { try { await c.navigate(url); } catch (x) {} return c.focus(); } }
    return clients.openWindow(url);
  })());
});
