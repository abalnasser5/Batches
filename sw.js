/* Adwan Batch Finder - offline cache (bump VERSION on each release) */
var VERSION = "v20";
var CORE = ["./", "index.html", "manifest.webmanifest", "icon-512-v10.png", "icon-1024-v10.png", "apple-touch-icon-v10.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request; if (r.method !== "GET") return;
  if (r.url.indexOf("status.json") > -1) return;  /* stop switch: always from the network */
  /* pages: network first (so updates arrive), fall back to cache offline */
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then(function (res) { if (res.ok) { var cp = res.clone(); caches.open(VERSION).then(function (c) { c.put("index.html", cp); }); } return res; })
      .catch(function () { return caches.match("index.html"); }));
    return;
  }
  /* everything else (icons, fonts): cache first, then network and remember */
  e.respondWith(caches.match(r).then(function (hit) {
    return hit || fetch(r).then(function (res) { var cp = res.clone(); caches.open(VERSION).then(function (c) { c.put(r, cp); }); return res; });
  }));
});
