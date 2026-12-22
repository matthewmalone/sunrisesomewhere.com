/* Sunrise Somewhere offline copy. Pages and files are kept on the device after the first visit, so the site opens at once and works without a connection.
   Pages show the kept copy straight away and refresh it in the background. Files are kept until the next version of the site. */
var VERSION = 'ss-45549d1404a67a1fd845a75689d4bb0f';
var CORE = ['./', 'index.html'].concat(['bootstrap.min.css?v=6a7df65a8257ebfa0ff1a63c735b6442', 'site.css?v=3be9fe318a38875934e67a8e9495b7e0', 'sky.css?v=019d23913c0e22166eb9504fa060a484', 'bootstrap.bundle.min.js?v=317e81e05e934631e1225cd38c94a9a9', 'site.js?v=9379feccef0f24101d51b979deea8339', 'sky-core.js?v=514dfd3ead18fafdaec82a7258469edc', 'calculators.js?v=0d92d389d8486210ae61e7def1bd1c47', 'city-top.js?v=bfd493d083faa29965b0f0e1ecb266e5', 'astronomy.min.js?v=007e65c53e9f162e2b6ec87ed0c08b96']);   /* the pages ask for each file by its MD5 hash */
self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));   /* fresh from the server, never an old copy */
});
self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});
function keep(req, res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
}
self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') { return; }
    var url = new URL(req.url);
    if (url.origin !== self.location.origin) { return; }
    var page = req.mode === 'navigate' || /\.html$/.test(url.pathname) || /\/$/.test(url.pathname);
    if (page) {                                                     /* the kept page at once, refreshed for next time */
        var key = new Request(url.origin + url.pathname);
        e.respondWith(caches.match(key).then(function (hit) {
            var net = fetch(req).then(function (res) { return keep(key, res); });
            if (hit) { e.waitUntil(net.catch(function () { return null; })); return hit; }
            return net.catch(function () { return caches.match('index.html'); });
        }));
        return;
    }
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(new Request(req, { cache: 'no-cache' })).then(function (res) { return keep(req, res); }); }));   /* checked with the server the first time */
});
