/* Sunrise Somewhere offline copy. Pages and files are kept on the device after the first visit, so the site opens at once and works without a connection.
   Pages show the kept copy straight away and refresh it in the background. Files are kept until the next version of the site. */
var VERSION = 'ss-e236b1784d';
var CORE = ['./', 'index.html', 'site.css', 'sky.css', 'site.js', 'sky-core.js', 'calculators.js', 'astronomy.min.js', 'city-top.js'];
self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});
function keep(req, res) {
    if (res && (res.ok || res.type === 'opaque')) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
}
self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') { return; }
    var url = new URL(req.url), same = url.origin === self.location.origin;
    if (!same && url.hostname !== 'cdn.jsdelivr.net') { return; }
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
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(function (res) { return keep(req, res); }); }));
});
