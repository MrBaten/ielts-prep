const CACHE = "ielts-prep-20270101-2";
const AUDIO = "ielts-audio-v1"; // recordings are kept when the app updates
const SHELL = ["./", "./index.html", "./style.css", "./features-pro.css", "./data.js", "./data2.js", "./data3.js", "./data_ex.js", "./data4.js", "./data5.js", "./data_ex2.js", "./data6.js", "./data7.js", "./data8.js", "./audio/index.js", "./voice.js", "./app.js", "./cd-highlighter.js", "./cd-mock.js", "./analytics-plan.js", "./writing-speaking-pro.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./fonts/manrope-latin-400-normal.woff2", "./fonts/manrope-latin-500-normal.woff2", "./fonts/manrope-latin-600-normal.woff2", "./fonts/manrope-latin-700-normal.woff2", "./fonts/fraunces-latin-600-normal.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== AUDIO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (/\/audio\/[wl]\/[^/]+\.mp3$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.open(AUDIO).then(c => c.match(e.request.url).then(hit => hit || fetch(e.request).then(res => { if (res.status === 200) c.put(e.request.url, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(res => {
      if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
