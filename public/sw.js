const CACHE = "focusai-v1";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/today/", "/manifest.webmanifest", "/icon.svg"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("/today/"))),
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && url.pathname.startsWith("/_next/static/")) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

// Evening reminder. If there is an exam coming, the phone itself adds that: the server never knows.
function examLine() {
  return new Promise((resolve) => {
    const open = indexedDB.open("focusai");
    open.onerror = () => resolve(null);
    open.onupgradeneeded = () => open.transaction.abort();
    open.onsuccess = () => {
      try {
        const get = open.result.transaction("meta").objectStore("meta").get("exam");
        get.onerror = () => resolve(null);
        get.onsuccess = () => {
          const e = get.result && get.result.value;
          const days = e ? Math.ceil((new Date(e.date + "T00:00:00") - Date.now()) / 864e5) : -1;
          resolve(days > 0 ? `До экзамена «${e.subject}» ${days} дн. Открой план на завтра.` : null);
        };
      } catch {
        resolve(null);
      }
    };
  });
}
self.addEventListener("push", (e) => {
  const data = e.data ? e.data.json() : {};
  e.waitUntil(examLine().then((line) => self.registration.showNotification(data.title || "FocusAI", { body: line || data.body, icon: "/icon-192.png", tag: "focusai-reminder" })));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow("/today/"));
});
