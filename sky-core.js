/* sky-core.js – shared by the sky, time and date pages. Plain JavaScript.
   Positions, rise and set, twilight, phases and eclipses: Astronomy Engine (VSOP87 and a full lunar theory).
   Time zone rules come from the browser's Intl API (IANA database). Instants are held in milliseconds UTC.
   Each page calls SKY.start(page). The page draws its own sections in page.render(why, changed). */
(function () {
    'use strict';
    var FILES = {'city-data.js': '959686a5a2fdd4b6755427cf1b4d2fff', 'astronomy.min.js': '007e65c53e9f162e2b6ec87ed0c08b96', 'jspdf.min.js': '5224faf1086ff46ffd69a46e0ce4cd13', 'font-caveat.js': 'e0e86b293f4e4a8fb1e371ab201d302f', 'font-dancing.js': 'b4b838c12010a1334ce75d7dd6bf8e35', 'font-lato.js': 'da2aa1a136a19916085ef2dfdc28c1d2', 'font-lora.js': '9b981396f34030eb9d663348f68730eb', 'font-merriweather.js': '9793880adf354181760b9e6b87799b7c', 'font-montserrat.js': '733e2d4e1264af3ce06051e34e5560f8', 'font-nunito.js': 'a13971acab1724a6d214b93cf8799caf', 'font-opensans.js': '27c3dd137c53f06dc12044c1766b70e2', 'font-oswald.js': 'e5b8162442e389cd944a61ff03fa2df4', 'font-playfair.js': '8d3a790b130b125194b5eba6810f5d91', 'font-robotoslab.js': 'b873b3c82675a91a65e28d444a18b545'};                                              /* the MD5 hash of each file fetched later, filled in by the build, so a changed file has a new address and no browser keeps an old copy */
    function ver(name) { return FILES[name] ? name + '?v=' + FILES[name] : name; }

    var A = window.Astronomy, S = window.SKY = { ok: !!(window.Astronomy && (window.MP_CITY || window.MP_CITY_TOP)), A: A, hasCities: !!(window.MP_CITY || window.MP_CITY_TOP) };
    var $ = S.$ = function (id) { return document.getElementById(id); };

    /* Astronomical time runs ahead of clock time by a gap that grew to 69.184 seconds in 2017 and has stayed there since. Leap seconds end on 20 May 2027
       (General Conference on Weights and Measures, 2026, resolution 5), so the gap is now fixed. Without this, Astronomy Engine adds 5 seconds in 2026
       and over 2 minutes by 2100, which moves an event near midnight to the wrong date. The same tuning runs inside the workers below */
    function tune(A) {
        A.SetDeltaTFunction(function (ut) { var d = A.DeltaT_EspenakMeeus(ut); return ut > 0 ? Math.min(d, 69.184) : d; });   /* ut: days since noon on 1 January 2000 */
        /* Almanacs time the moon's quarters by where the sun appears, 20.5 arcseconds behind its true place. Astronomy Engine leaves that out, so its quarters come 40 seconds late */
        ['SearchMoonQuarter', 'NextMoonQuarter'].forEach(function (f) { var was = A[f]; A[f] = function (x) { var q = was(x); q.time = q.time.AddDays(-40.3 / 86400); return q; }; });
        var phase = A.SearchMoonPhase;
        A.SearchMoonPhase = function (lon, from, days) { return phase(((lon - 20.5 / 3600) % 360 + 360) % 360, from, days); };
        return A;
    }
    if (A) { tune(A); }

    var SANDBOX = S.SANDBOX = !!window.SKY_SANDBOX;
    var RAD = S.RAD = Math.PI / 180, MIN = S.MIN = 60000, HOUR = S.HOUR = 3600000, DAYMS = S.DAYMS = 86400000, AU = S.AU = 149597870.7, H0 = S.H0 = -0.833;
    var MON = S.MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var MONL = S.MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var DAY = S.DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var DAYL = S.DAYL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var QN = S.QN = ['New Moon', 'First Quarter', 'Full Moon', 'Third Quarter'];
    var BANDS = S.BANDS = [
        { name: 'Night', css: '--sm-night' },
        { name: 'Astronomical twilight', css: '--sm-astro' },
        { name: 'Nautical twilight', css: '--sm-naut' },
        { name: 'Civil twilight', css: '--sm-civil' },
        { name: 'Daylight', css: '--sm-day' }
    ];
    var TW = [{ k: 'astro', alt: -18 }, { k: 'naut', alt: -12 }, { k: 'civ', alt: -6 }];
    var KEY = 'worldTime.sky.v1', PLANNER_KEY = 'worldTime.planner.v2';

    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function norm(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    var probe = null;                                            /* drawings are always light, so their colours come from a light-themed element */
    function css(name) {
        if (!probe && document.body) { probe = document.createElement('div'); probe.setAttribute('data-bs-theme', 'light'); probe.hidden = true; document.body.appendChild(probe); }
        return getComputedStyle(probe || document.documentElement).getPropertyValue(name).trim();
    }
    function lightFigures(root) {                                /* every canvas holder and drawing takes the light theme and a white ground */
        (root || document).querySelectorAll('main canvas, main [role="img"]').forEach(function (el) {
            var t = el.tagName === 'CANVAS' ? el.parentElement : el;
            if (!t || t.closest('.sm-place') || t.classList.contains('sm-whitefig')) { return; }
            t.setAttribute('data-bs-theme', 'light'); t.classList.add('sm-whitefig');
        });
    }
    function font() { return css('--bs-body-font-family') || 'system-ui, sans-serif'; }

    /* ── Cities: [name, state or province, country, lat, lon, zone, population in thousands, national capital] ── */
    function cityRows(rows) {
        return rows.map(function (r) {
            var c = { name: r[0], adm: r[1], country: MP_COUNTRY[r[2]], lat: r[3], lon: r[4], tz: MP_TZ[r[5]], pop: r[6], cap: r[7] };
            c.n = norm(c.name);
            c.k = norm(c.adm + ' ' + c.country);
            return c;
        });
    }
    /* Most pages carry only the largest city in each time zone (city-top.js). The full list (city-data.js) loads when someone searches for a place. */
    var CITIES = window.MP_CITY ? cityRows(MP_CITY) : window.MP_CITY_TOP ? cityRows(MP_CITY_TOP) : [], citiesFull = !!window.MP_CITY, cityWait = null;
    function loadCities(then) {
        if (citiesFull) { then(); return; }
        if (cityWait) { cityWait.push(then); return; }
        cityWait = [then];
        var sc = document.createElement('script');
        function finish() { var w = cityWait; cityWait = null; w.forEach(function (f) { f(); }); }
        sc.onload = function () { if (window.MP_CITY) { var all = cityRows(MP_CITY); CITIES.length = 0; Array.prototype.push.apply(CITIES, all); citiesFull = true; } finish(); };
        sc.onerror = function () { finish(); };
        sc.src = ver('city-data.js');
        document.head.appendChild(sc);
    }
    S.loadCities = loadCities;
    function fromCity(c) { return { name: c.name, sub: c.adm ? c.adm + ', ' + c.country : c.country, tz: c.tz, lat: c.lat, lon: c.lon }; }
    function validZone(z) {
        if (typeof z !== 'string' || !z) { return false; }
        try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return true; } catch (e) { return false; }
    }
    /* Some browsers list old zone names (Asia/Calcutta). Show the current ones, and compare zones by what the browser resolves them to. */
    var MODERN = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon', 'Europe/Kiev': 'Europe/Kyiv',
        'America/Godthab': 'America/Nuuk', 'Atlantic/Faeroe': 'Atlantic/Faroe', 'Pacific/Enderbury': 'Pacific/Kanton', 'Pacific/Ponape': 'Pacific/Pohnpei', 'Pacific/Truk': 'Pacific/Chuuk',
        'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'America/Catamarca': 'America/Argentina/Catamarca', 'America/Cordoba': 'America/Argentina/Cordoba', 'America/Jujuy': 'America/Argentina/Jujuy',
        'America/Mendoza': 'America/Argentina/Mendoza', 'America/Indianapolis': 'America/Indiana/Indianapolis', 'America/Louisville': 'America/Kentucky/Louisville' };
    function modernZone(z) { var m = MODERN[z]; return m && validZone(m) ? m : z; }
    var CANON = {};
    function canonZone(z) { if (!(z in CANON)) { try { CANON[z] = new Intl.DateTimeFormat('en-US', { timeZone: z }).resolvedOptions().timeZone; } catch (e) { CANON[z] = z; } } return CANON[z]; }
    function sameZone(a, b) { return a === b || (!!a && !!b && canonZone(a) === canonZone(b)); }
    function cleanLoc(l) {
        if (!l || !validZone(l.tz) || typeof l.lat !== 'number' || typeof l.lon !== 'number' || !isFinite(l.lat) || !isFinite(l.lon)) { return null; }
        return { name: String(l.name || 'Location').slice(0, 80), sub: String(l.sub || '').slice(0, 120), tz: l.tz, lat: clamp(l.lat, -89.9, 89.9), lon: ((l.lon + 540) % 360) - 180 };
    }

    /* ── Time zones ── */
    var fmtCache = {}, WDN = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    function dtf(tz) {
        return fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', {
            timeZone: tz, hourCycle: 'h23', weekday: 'short', era: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'
        }));
    }
    function parts(tz, ms) {
        var o = {};
        dtf(tz).formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; });
        return { y: /^B/.test(o.era || '') ? 1 - o.year : +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second, wd: WDN[o.weekday] };
    }
    function UTC(y, mo, d, h, mi, s) {                           /* Date.UTC that also works for the years 0 to 99, by way of the 400-year cycle */
        return y >= 0 && y < 100 ? Date.UTC(y + 400, mo, d, h || 0, mi || 0, s || 0) - 146097 * 86400000 : Date.UTC(y, mo, d, h || 0, mi || 0, s || 0);
    }
    function offset(tz, ms) {
        var p = parts(tz, ms);
        return Math.round((UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000) / MIN);
    }
    function zoned(tz, y, m, d, h, mi) {                           /* the moment of a clock time in a zone. A time skipped when clocks go forward moves on by the size of the change. A time that happens twice when clocks go back is the first of the two */
        var guess = UTC(y, m - 1, d, h, mi), oa = offset(tz, guess - 864e5), ob = offset(tz, guess + 864e5);
        if (oa === ob) { return guess - oa * MIN; }
        var ta = guess - oa * MIN, tb = guess - ob * MIN;
        return offset(tz, ta) === oa ? ta : offset(tz, tb) === ob ? tb : ta;
    }
    var abbrCache = {};
    function abbr(tz, ms) {
        var o = offset(tz, ms), key = tz + '|' + o;
        if (key in abbrCache) { return abbrCache[key]; }
        var found = '';
        ['en-US', 'en-GB', 'en-AU', 'en-NZ', 'en-IN', 'en-CA', 'en-IE', 'en-ZA'].some(function (l) {
            try {
                var v = new Intl.DateTimeFormat(l, { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date(ms)).filter(function (x) { return x.type === 'timeZoneName'; })[0];
                v = v ? v.value : '';
                if (v && !/^(GMT|UTC)[+\-\u2212]/.test(v) && ((v !== 'GMT' && v !== 'UTC') || o === 0)) { found = v; return true; }
            } catch (e) { /* locale unavailable */ }
            return false;
        });
        return (abbrCache[key] = found);
    }
    var transCache = {};
    function transitions(tz, a, b) {                             /* clock changes: a week at a time, then to the minute */
        var key = tz + '|' + a + '|' + b;
        if (transCache[key]) { return transCache[key]; }
        var out = [], t = a, o = offset(tz, a);
        while (t < b) {
            var t2 = Math.min(t + 7 * DAYMS, b), o2 = offset(tz, t2);
            if (o2 !== o) {
                var lo = t, hi = t2;
                while (hi - lo > MIN) { var m = lo + Math.max(1, Math.floor((hi - lo) / 2 / MIN)) * MIN; if (offset(tz, m) === o) { lo = m; } else { hi = m; } }
                hi = Math.floor(hi / MIN) * MIN;                   /* clocks change on a whole minute, also when the search started part way through one */
                out.push({ t: hi, from: o, to: offset(tz, hi) });
            }
            t = t2;
            o = o2;
        }
        return (transCache[key] = out);
    }

    /* ── State and formatting ── */
    var state = S.state = { loc: null, t: 0, h12: true, live: true };
    S.prefs = {};
    var obs = null;
    function TZ() { return state.loc.tz; }
    function P(ms) { return parts(TZ(), ms); }
    function fTime(p) { return state.h12 ? (p.h % 12 || 12) + ':' + pad(p.mi) + '\u00a0' + (p.h < 12 ? 'am' : 'pm') : pad(p.h) + ':' + pad(p.mi); }
    function fHour(h) {
        if (!state.h12) { return pad(h % 24) + ':00'; }
        return h % 24 === 0 ? '12 am' : h === 12 ? '12 pm' : (h % 12) + (h < 12 ? ' am' : ' pm');
    }
    function sameDate(a, b) { return a.y === b.y && a.m === b.m && a.d === b.d; }
    function tm(ms, p0) {                                        /* a local time, with the weekday when it falls on another date */
        if (ms === null || ms === undefined) { return '\u2013'; }
        var p = P(ms);
        return fTime(p) + (p0 && !sameDate(p, p0) ? ' ' + DAY[p.wd] : '');
    }
    function fDay(p) { return DAY[p.wd] + ' ' + p.d + ' ' + MON[p.m - 1]; }
    function fDayY(p) { return fDay(p) + ' ' + p.y; }
    function fDayLong(p) { return DAYL[p.wd] + ' ' + p.d + ' ' + MONL[p.m - 1] + ' ' + p.y; }
    function fWhen(ms, withYear) { var p = P(ms); return (withYear ? fDayY(p) : fDay(p)) + ', ' + fTime(p); }
    function fOff(min) { var a = Math.abs(min); return 'UTC' + (min < 0 ? '\u2212' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + pad(a % 60) : ''); }
    function zoneText(ms) { var a = abbr(TZ(), ms), o = fOff(offset(TZ(), ms)); return a === 'UTC' ? 'UTC' : a ? a + ' (' + o + ')' : o; }
    function zoneAbbr(ms) { return abbr(TZ(), ms) || fOff(offset(TZ(), ms)); }
    var POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    function dir(az) { az = (az % 360 + 360) % 360; return Math.round(az) % 360 + '\u00b0\u00a0' + POINTS[Math.round(az / 22.5) % 16]; }
    function deg(a, d) { return (a < 0 ? '\u2212' : '') + Math.abs(a).toFixed(d === undefined ? 1 : d) + '\u00b0'; }
    function upDown(alt) { return alt >= 0 ? deg(alt) + ' up' : deg(-alt) + ' below the horizon'; }
    function fLatLon(lat, lon) { return Math.abs(lat).toFixed(2) + '\u00b0\u00a0' + (lat < 0 ? 'S' : 'N') + ', ' + Math.abs(lon).toFixed(2) + '\u00b0\u00a0' + (lon < 0 ? 'W' : 'E'); }
    function fLen(ms) { var m = Math.round(ms / MIN); return m >= 60 ? Math.floor(m / 60) + '\u00a0h' + (m % 60 ? ' ' + (m % 60) + '\u00a0min' : '') : m + '\u00a0min'; }
    function fHms(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); }
    function fDiff(ms) {
        var s = Math.round(Math.abs(ms) / 1000), m = Math.floor(s / 60), r = s % 60, h = Math.floor(m / 60);
        var body = h ? h + '\u00a0h ' + (m % 60) + '\u00a0min' : (m ? m + '\u00a0min ' : '') + r + '\u00a0s';
        return (ms < 0 ? '\u2212' : '+') + body;
    }
    function fChange(ms) { return Math.abs(ms) < 500 ? 'Same as the day before' : fDiff(ms).slice(1) + (ms > 0 ? ' longer' : ' shorter') + ' than the day before'; }
    function fMS(ms) { var s = Math.round(Math.abs(ms) / 1000); return s >= 3600 ? fLen(ms) : (Math.floor(s / 60) ? Math.floor(s / 60) + '\u00a0min ' : '') + (s % 60) + '\u00a0s'; }
    function fKm(km) { return Math.round(km).toLocaleString('en-AU') + '\u00a0km'; }
    function fMag(m) { var v = Math.abs(m).toFixed(1); return (m < 0 && +v ? '\u2212' : '') + v; }
    function pct(k) { var v = k * 100; return (v >= 0.05 && v < 1 ? v.toFixed(1) : v > 99 && v < 99.95 ? v.toFixed(1) : Math.round(v)) + '%'; }
    function shift(min) { var a = Math.abs(min), h = Math.floor(a / 60), m = a % 60; return (h ? h + (h === 1 ? ' hour' : ' hours') : '') + (h && m ? ' ' : '') + (m ? m + ' minutes' : ''); }

    /* ── Astronomy ── */
    function AT(ms) { return A.MakeTime(new Date(ms)); }
    function MS(t) { return t.date.getTime(); }
    function seen(g) {                                           /* height as seen, from height without refraction. Below the horizon the bending means nothing, so it fades to none by 3° down and twilight reads as 6°, 12° and 18° */
        return g <= -3 ? g : g < -1 ? g + A.Refraction('normal', -1) * (g + 3) / 2 : g + A.Refraction('normal', g);
    }
    function pos(body, ms) {                                     /* topocentric, of date. alt is as seen, with refraction. galt is without it, the altitude that sunrise (-0.833°) and twilight (-6°, -12°, -18°) are measured by */
        var t = AT(ms), e = A.Equator(body, t, obs, true, true), h = A.Horizon(t, obs, e.ra, e.dec, '');
        return { alt: seen(h.altitude), galt: h.altitude, az: h.azimuth, ra: e.ra, dec: e.dec, dist: e.dist };
    }
    function altSpans(body, lo, hi, a, b) {                      /* the spans of [a, b) with the body's altitude, without refraction, above lo and below hi. Either limit can be null. Any number of spans, so a day with the sun setting after midnight and rising again works */
        var ev = [a, b];
        [lo, hi].forEach(function (x) { if (x !== null) { ev = ev.concat(crossings(body, 1, a, b, x), crossings(body, -1, a, b, x)); } });
        ev.sort(function (p, q) { return p - q; });
        var out = [];
        for (var i = 0; i + 1 < ev.length; i++) {
            if (ev[i + 1] - ev[i] < 1000) { continue; }
            var g = pos(body, (ev[i] + ev[i + 1]) / 2).galt;
            if ((lo === null || g > lo) && (hi === null || g < hi)) {
                var last = out[out.length - 1];
                if (last && ev[i] - last[1] < 1000) { last[1] = ev[i + 1]; } else { out.push([ev[i], ev[i + 1]]); }
            }
        }
        return out;
    }
    function goldenHours(y, m, d) {                              /* golden hour (sun from -4° to 6°) and blue hour (-6° to -4°), morning and evening, for one day */
        var sd = sunDay(y, m, d), a = sd.t0, b = sd.t1, nt = sd.noon ? sd.noon.t : (a + b) / 2;
        return memo('gh' + sd.y + '.' + sd.m + '.' + sd.d, function () {
            function split(lo, hi) {                             /* any number of spans. One that runs through noon, as when a winter sun stays low, is the morning and the evening both */
                var L = altSpans('Sun', lo, hi, a, b), through = L.filter(function (w) { return w[0] < nt && w[1] > nt; })[0];
                var am = L.filter(function (w) { return w[1] <= nt; }), pm = L.filter(function (w) { return w[0] >= nt; });
                return { am: through || am[am.length - 1] || [null, null], pm: through || pm[0] || [null, null], through: !!through };
            }
            var g = split(-4, 6), bl = split(-6, -4);
            return { sd: sd, mB: bl.am, eB: bl.pm, mG: g.am, eG: g.pm, gAll: g.through, bAll: bl.through };
        });
    }
    function crossings(body, sign, a, b, alt) {                  /* every rise or set, or altitude crossing, in [a, b) */
        var out = [], s = a, guard = 0;
        while (s < b && guard++ < 4) {
            var lim = (b - s) / DAYMS, r;
            try { r = alt === undefined ? A.SearchRiseSet(body, obs, sign, AT(s), lim) : A.SearchAltitude(body, obs, sign, AT(s), lim, alt); } catch (e) { r = null; }
            if (!r) { break; }
            var m = MS(r);
            if (m >= b) { break; }
            out.push(m);
            s = m + 30 * MIN;
        }
        return out;
    }
    function bounds(y, m, d) { return { t0: zoned(TZ(), y, m, d, 0, 0), t1: zoned(TZ(), y, m, d + 1, 0, 0) }; }
    function ymd(y, m, d) { var x = new Date(UTC(y, m - 1, d)); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), wd: x.getUTCDay() }; }
    function monthDays(y, m) { return new Date(UTC(y, m, 0)).getUTCDate(); }
    var cache = {}, gcache = {};
    function memo(key, fn) { return key in cache ? cache[key] : (cache[key] = fn()); }
    function gmemo(key, fn) { return key in gcache ? gcache[key] : (gcache[key] = fn()); }
    function upTime(up, rises, sets, t0, t1) {                   /* time above the horizon within a day */
        var ev = rises.map(function (t) { return [t, 1]; }).concat(sets.map(function (t) { return [t, 0]; })).sort(function (a, b) { return a[0] - b[0]; });
        var total = 0, last = t0;
        ev.forEach(function (e) { if (up) { total += e[0] - last; } up = e[1] === 1; last = e[0]; });
        if (up) { total += t1 - last; }
        return total;
    }
    function sunDay(y, m, d) {
        var q = ymd(y, m, d);
        y = q.y; m = q.m; d = q.d;
        return memo('s' + y + '.' + m + '.' + d, function () {
            var b = bounds(y, m, d), o = { y: y, m: m, d: d, t0: b.t0, t1: b.t1 };
            o.rise = crossings('Sun', 1, b.t0, b.t1);
            o.set = crossings('Sun', -1, b.t0, b.t1);
            TW.forEach(function (w) { o[w.k] = [crossings('Sun', 1, b.t0, b.t1, w.alt), crossings('Sun', -1, b.t0, b.t1, w.alt)]; });
            var n = A.SearchHourAngle('Sun', obs, 0, AT(b.t0), 1);
            o.noon = MS(n.time) < b.t1 ? { t: MS(n.time), alt: pos('Sun', MS(n.time)).alt } : null;
            var first = o.rise.concat(o.set).sort(function (p, q) { return p - q; })[0];   /* up at midnight if the first event is a sunset. With none, by the altitude without refraction, as the events are */
            o.up0 = first !== undefined ? o.set.indexOf(first) >= 0 : pos('Sun', b.t0).galt > H0;
            o.len = upTime(o.up0, o.rise, o.set, b.t0, b.t1);
            o.polar = !o.rise.length && !o.set.length ? (o.up0 ? 'up' : 'down') : '';
            o.dist = A.GeoVector('Sun', AT(o.noon ? o.noon.t : (b.t0 + b.t1) / 2), true).Length() * AU;
            return o;
        });
    }
    function bandOf(alt) {                                       /* alt without refraction: pos().galt, or sunAltAz().alt */ return alt > H0 ? 4 : alt > -6 ? 3 : alt > -12 ? 2 : alt > -18 ? 1 : 0; }
    function periods(o) {                                        /* night, twilight and daylight spans of a day */
        var ev = [];
        function add(list, to) { list.forEach(function (t) { ev.push({ t: t, to: to }); }); }
        add(o.astro[0], 1); add(o.naut[0], 2); add(o.civ[0], 3); add(o.rise, 4);
        add(o.set, 3); add(o.civ[1], 2); add(o.naut[1], 1); add(o.astro[1], 0);
        ev.sort(function (a, b) { return a.t - b.t; });
        var out = [], band = bandOf(pos('Sun', o.t0).galt), from = o.t0;
        ev.forEach(function (e) {
            if (e.to === band) { return; }
            out.push({ band: band, a: from, b: e.t });
            band = e.to;
            from = e.t;
        });
        out.push({ band: band, a: from, b: o.t1 });
        return out.filter(function (x) { return x.b - x.a >= 30000; });
    }
    function quarters(y) {                                       /* moon quarters from 40 days before to 40 days after a year */
        return gmemo('q' + y, function () {
            var a = Date.UTC(y, 0, 1) - 40 * DAYMS, b = Date.UTC(y + 1, 0, 1) + 40 * DAYMS, out = [], q = A.SearchMoonQuarter(AT(a));
            while (MS(q.time) < b) { out.push({ q: q.quarter, t: MS(q.time) }); q = A.NextMoonQuarter(q); }
            return out;
        });
    }
    function solarSeen(e) {                                      /* a local solar eclipse from Astronomy Engine: the most of the sun covered while it is up here. With the maximum below the horizon, that is at sunset or sunrise */
        if (e.peak.altitude > 0) { return { t: MS(e.peak.time), cover: e.obscuration, low: '' }; }
        var up = e.partial_begin.altitude > 0, a = up ? MS(e.partial_begin.time) : MS(e.peak.time), b = up ? MS(e.peak.time) : MS(e.partial_end.time);
        for (var i = 0; i < 24; i++) { var m = (a + b) / 2; if ((pos('Sun', m).alt > 0) === up) { a = m; } else { b = m; } }
        var t = up ? a : b, s = pos('Sun', t), mo = pos('Moon', t), rs = Math.asin(695700 / (s.dist * AU)), rm = Math.asin(1737.4 / (mo.dist * AU)), r = RAD;
        var d = Math.acos(clamp(Math.sin(s.dec * r) * Math.sin(mo.dec * r) + Math.cos(s.dec * r) * Math.cos(mo.dec * r) * Math.cos((s.ra - mo.ra) * 15 * r), -1, 1)), ov;
        if (d >= rs + rm) { ov = 0; } else if (d <= Math.abs(rs - rm)) { ov = Math.PI * Math.min(rs, rm) * Math.min(rs, rm); }
        else { ov = rs * rs * Math.acos((d * d + rs * rs - rm * rm) / (2 * d * rs)) + rm * rm * Math.acos((d * d + rm * rm - rs * rs) / (2 * d * rm)) - 0.5 * Math.sqrt((-d + rs + rm) * (d + rs - rm) * (d - rs + rm) * (d + rs + rm)); }
        return { t: t, cover: Math.min(e.obscuration, ov / (Math.PI * rs * rs)), low: up ? 'set' : 'rise' };
    }
    function qUniq(list) {                                       /* one of each event. Lists for next door years overlap, and the same full moon found from two starting points can differ by a few milliseconds */
        var out = [];
        list.slice().sort(function (p, q) { return p.t - q.t; }).forEach(function (q) { var last = out[out.length - 1]; if (!last || last.q !== q.q || q.t - last.t > DAYMS) { out.push(q); } });
        return out;
    }
    function qBetween(a, b) {
        var y = new Date(a).getUTCFullYear(), list = quarters(y);
        for (var yy = y + 1; yy <= new Date(b).getUTCFullYear(); yy++) { list = list.concat(quarters(yy)); }
        return qUniq(list).filter(function (q) { return q.t >= a && q.t < b; });
    }
    function phaseName(elong, k) { return elong < 180 ? (k < 0.5 ? 'Waxing Crescent' : 'Waxing Gibbous') : (k > 0.5 ? 'Waning Gibbous' : 'Waning Crescent'); }
    function moonDay(y, m, d) {
        var q = ymd(y, m, d);
        y = q.y; m = q.m; d = q.d;
        return memo('m' + y + '.' + m + '.' + d, function () {
            var b = bounds(y, m, d), o = { y: y, m: m, d: d, t0: b.t0, t1: b.t1 };
            o.rise = crossings('Moon', 1, b.t0, b.t1);
            o.set = crossings('Moon', -1, b.t0, b.t1);
            var tr = A.SearchHourAngle('Moon', obs, 0, AT(b.t0), 1);
            o.transit = MS(tr.time) < b.t1 ? { t: MS(tr.time), alt: pos('Moon', MS(tr.time)).alt } : null;
            var ref = o.transit ? o.transit.t : zoned(TZ(), y, m, d, 12, 0), at = AT(ref);
            o.k = A.Illumination('Moon', at).phase_fraction;
            o.elong = A.MoonPhase(at);
            o.dist = A.GeoMoon(at).Length() * AU;
            o.events = qBetween(b.t0, b.t1);
            o.name = o.events.length ? QN[o.events[0].q] : phaseName(o.elong, o.k);
            return o;
        });
    }
    function parallactic(eq, t) {
        var lst = (A.SiderealTime(t) + state.loc.lon / 15) * 15 * RAD, H = lst - eq.ra * 15 * RAD, phi = state.loc.lat * RAD, d = eq.dec * RAD;
        return Math.atan2(Math.sin(H), Math.tan(phi) * Math.cos(d) - Math.sin(d) * Math.cos(H));
    }
    function moonNow(ms) {                                       /* phase, and how the moon sits in this sky */
        var t = AT(ms), m = A.Equator('Moon', t, obs, true, true), s = A.Equator('Sun', t, obs, true, true);
        var am = m.ra * 15 * RAD, dm = m.dec * RAD, as = s.ra * 15 * RAD, ds = s.dec * RAD;
        var chi = Math.atan2(Math.cos(ds) * Math.sin(as - am), Math.sin(ds) * Math.cos(dm) - Math.cos(ds) * Math.sin(dm) * Math.cos(as - am));
        var q = parallactic(m, t), ill = A.Illumination('Moon', t), hor = A.Horizon(t, obs, m.ra, m.dec, '');
        var j2000 = A.Equator('Moon', t, obs, false, true);
        return {
            k: ill.phase_fraction, elong: A.MoonPhase(t), limb: chi - q, north: -q, alt: seen(hor.altitude), az: hor.azimuth,
            dist: A.GeoMoon(t).Length() * AU, con: A.Constellation(j2000.ra, j2000.dec).name
        };
    }
    function sepPa(ra1, de1, ra2, de2) {                         /* separation and position angle from point 1 to point 2, radians */
        var a1 = ra1 * 15 * RAD, d1 = de1 * RAD, a2 = ra2 * 15 * RAD, d2 = de2 * RAD;
        return {
            sep: Math.acos(clamp(Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos(a2 - a1), -1, 1)),
            pa: Math.atan2(Math.sin(a2 - a1) * Math.cos(d2), Math.cos(d1) * Math.sin(d2) - Math.sin(d1) * Math.cos(d2) * Math.cos(a2 - a1))
        };
    }
    function sunLP(ms) {                                         /* short solar formula: declination and the longitude where the sun is overhead */
        var n = ms / 86400000 + 2440587.5 - 2451545.0;
        var L = (280.460 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * RAD;
        var lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD, eps = (23.439 - 0.0000004 * n) * RAD;
        var dec = Math.asin(Math.sin(eps) * Math.sin(lam)), ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / RAD;
        var gmst = (280.46061837 + 360.98564736629 * n) % 360;
        return { dec: dec / RAD, lon: ((ra - gmst) % 360 + 540) % 360 - 180 };
    }
    function seasonsAfter(ms) {
        var y = new Date(ms).getUTCFullYear(), out = [];
        [y, y + 1].forEach(function (yy) {
            var s = gmemo('sea' + yy, function () { return A.Seasons(yy); });
            [s.mar_equinox, s.jun_solstice, s.sep_equinox, s.dec_solstice].forEach(function (t, i) { out.push({ i: i, t: MS(t) }); });
        });
        return out.filter(function (x) { return x.t > ms; });
    }
    function seasonName(i) {
        var n = [['Spring equinox', 'Autumn equinox'], ['Summer solstice', 'Winter solstice'], ['Autumn equinox', 'Spring equinox'], ['Winter solstice', 'Summer solstice']][i];
        return n[state.loc.lat < 0 ? 1 : 0];
    }
    function cur() { var p = P(state.t); return { y: p.y, m: p.m, d: p.d, p: p, key: p.y + '.' + p.m + '.' + p.d }; }
    function weekStart(y, m, d) { var x = ymd(y, m, d); return ymd(x.y, x.m, x.d - (x.wd + 6) % 7); }   /* Monday */
    function daySamples() {                                      /* sun and moon every five minutes through the day shown */
        var d = cur();
        return memo('smp' + d.key, function () {
            var b = bounds(d.y, d.m, d.d), n = Math.round((b.t1 - b.t0) / (5 * MIN)), sun = [], moon = [];
            for (var i = 0; i <= n; i++) {
                var t = b.t0 + (b.t1 - b.t0) * i / n, s = pos('Sun', t), m = pos('Moon', t);
                sun.push({ t: t, alt: s.alt, galt: s.galt, az: s.az });
                moon.push({ t: t, alt: m.alt, galt: m.galt, az: m.az });
            }
            return { t0: b.t0, t1: b.t1, n: n, Sun: sun, Moon: moon };
        });
    }

    /* ── Drawing helpers ── */
    var forceDpr = null;
    function prep(cv, W, H) {
        var dpr = forceDpr || Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.max(1, Math.round(W * dpr));
        cv.height = Math.max(1, Math.round(H * dpr));
        var c = cv.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        return c;
    }
    function label(c, text, x, y, align, weight, size) {
        c.font = (weight || 500) + ' ' + (size || 11) + 'px ' + font();
        c.textAlign = align || 'left';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.lineWidth = 3;
        c.strokeStyle = css('--sm-halo');
        c.strokeText(text, x, y);
        c.fillStyle = css('--bs-emphasis-color') || '#000000';
        c.fillText(text, x, y);
    }
    function dirVec(a) { return [-Math.sin(a), -Math.cos(a)]; }  /* an angle counter-clockwise from up, as a canvas direction */
    /* ── A detailed moon: an albedo map and a height map of the near side, painted once (north up), then lit pixel by pixel ──
       Seas, craters and rays use their real places on the moon (latitude, longitude, size in km). The light follows the
       Lommel-Seeliger law, which keeps the full moon evenly bright to its edge. Craters show through the height map,
       so they stand out near the line between day and night and fade at full moon, as on the real moon. */
    var MARE = [                                                 /* seas: [darkness, lat, lon, lat, lon ...], east to the right */
        [0.86, 48, -12, 49, -5, 47, 0, 44, 3, 40, 6, 35, 5, 30, 3, 26, 1, 23, -3, 20, -7, 17, -12, 15, -18, 15, -24, 17, -30, 21, -36, 27, -39, 33, -40, 39, -38, 43, -37, 45, -33, 46, -28, 45, -24, 47, -18],
        [0.78, 39, 12, 40, 18, 38, 24, 34, 28, 28, 30, 22, 28, 18, 24, 17, 18, 18, 12, 22, 8, 28, 6, 34, 7],
        [1, 19, 22, 20, 27, 17, 33, 14, 37, 11, 42, 7, 46, 3, 47, -1, 44, -4, 39, -6, 33, -4, 27, -1, 23, 3, 21, 6, 17, 10, 17, 14, 19],
        [1, 24, 54, 25, 59, 23, 64, 19, 68, 14, 68, 10, 65, 9, 59, 10, 53, 14, 50, 19, 50],
        [0.86, 4, 44, 4, 50, 1, 55, -3, 58, -8, 60, -13, 61, -18, 58, -21, 53, -20, 48, -16, 44, -11, 42, -6, 42, 0, 42],
        [0.9, -10, 32, -10, 37, -13, 40, -17, 40, -21, 37, -21, 33, -18, 30, -14, 30],
        [0.8, -3, 25, -4, 29, -9, 31, -11, 29, -8, 25, -5, 24],
        [0.88, 17, 0, 17, 5, 14, 8, 11, 7, 10, 3, 11, -1, 14, -2],
        [0.62, 5, -3, 5, 4, 2, 6, -1, 4, -1, -1, 2, -4],
        [0.92, 14, -13, 14, -7, 11, -4, 8, -6, 8, -11, 11, -14],
        [0.8, 15, -25, 14, -18, 10, -14, 5, -15, 1, -20, 0, -27, 2, -34, 7, -38, 12, -36, 15, -31],
        [0.74, -6, -17, -6, -24, -9, -28, -13, -28, -15, -24, -13, -19, -10, -16],
        [0.72, -13, -9, -15, -5, -20, -5, -25, -8, -28, -13, -29, -19, -27, -24, -23, -27, -19, -25, -16, -21, -14, -15],
        [0.88, -18, -36, -19, -42, -23, -45, -28, -44, -31, -40, -30, -35, -26, -33, -21, -33],
        [0.84, 57, -52, 53, -45, 49, -40, 44, -38, 38, -40, 31, -41, 25, -38, 20, -36, 16, -35, 13, -37, 9, -40, 5, -38, 1, -32, -3, -29, -7, -30, -11, -33, -15, -37, -18, -42, -16, -48, -11, -53, -6, -57, -1, -60, 4, -62, 10, -65, 17, -69, 24, -72, 31, -73, 38, -70, 45, -66, 51, -62, 56, -58],
        [0.62, 61, -40, 59, -28, 58, -18, 58, -8, 57, 2, 58, 12, 58, 22, 57, 32, 56, 40, 53, 44, 52, 36, 53, 26, 53, 15, 52, 5, 52, -4, 53, -14, 54, -24, 56, -34, 58, -42],
        [0.58, 42, 27, 41, 33, 37, 36, 33, 34, 33, 29, 36, 27],
        [0.6, 27, -2, 28, 2, 25, 3, 24, 0],
        [0.6, -30, -24, -31, -30, -34, -32, -35, -27]
    ];
    var SPOTS = [                                                /* small round seas and dark floors: [darkness, lat, lon, radius in degrees] */
        [0.55, 45, 27, 3], [0.6, 7, 69, 2.5], [0.6, 1, 65, 2.5], [0.7, 13, 86, 5], [0.75, -1.3, 87.5, 6], [0.65, 57, 81, 4.5], [0.5, -39, 93, 8],
        [0.55, -19, -93, 6], [0.9, 51.6, -9.4, 1.65], [0.95, -5.2, -68.6, 2.6], [0.6, -3, -74.6, 2.2], [0.75, 53.6, 57, 2], [0.8, -13.8, -50.1, 0.8],
        [0.8, -16.7, -66.8, 0.75], [0.55, -49.6, -60.2, 1.4], [0.45, 26, -51, 3.5], [0.5, 20, 30.5, 1.6], [0.5, 19.5, 8, 2]
    ];
    var CRATERS = [                                              /* [latitude, longitude, diameter km, kind] */
        [-43.3, -11.2, 85, 'ray'], [9.6, -20.1, 93, 'ray'], [8.1, -38, 31, 'ray'], [23.7, -47.4, 40, 'bright'], [51.6, -9.4, 101], [-5.2, -68.6, 172],
        [-58.4, -14.4, 231], [-9.3, -1.9, 154], [-13.4, -3.2, 118], [-18.2, -1.9, 97], [-8.9, 60.9, 132], [-25.3, 60.4, 177], [-11.4, 26.4, 98], [-13.2, 24, 98],
        [-18, 23.4, 99], [31.9, 29.9, 95], [14.5, -11.3, 58], [29.7, -4, 81], [16.1, 46.8, 28, 'ray'], [-44.3, -55.3, 227], [-49.5, -21.7, 157], [-50, -6.2, 163],
        [-41.1, 6, 126], [-45.4, 40.3, 190], [-5.1, 5.2, 138], [-11.2, 4, 136], [-17.6, -40.1, 110], [-20.7, -22.2, 61], [14.5, 9.1, 39, 'bright'], [16.3, 16, 26, 'bright'],
        [50.2, 17.4, 87], [44.3, 16.3, 67], [46.7, 44.4, 87], [46.7, 39.1, 69], [53.6, 57, 123], [27.6, 55.5, 125], [-1.9, 47.6, 11, 'ray'], [-32.5, 54.2, 75, 'ray'],
        [-36, 60.6, 135], [-24.7, -65.3, 87], [63.5, -63, 142], [-70.6, -5.8, 114], [-41.8, 14, 114], [-33.1, 1, 128], [-25.5, -2.3, 118], [-28.4, -1, 126],
        [-32.5, -5.2, 256], [-49.6, -60.2, 84], [-29.8, -13.5, 106], [35.7, 79, 177], [-27, 80.9, 189], [-0.4, 32.7, 4, 'bright'], [-33.5, 59, 11, 'ray'],
        [73.4, -10.1, 50, 'ray'], [61.8, 50.3, 32, 'ray'], [-24.5, -63.7, 19, 'ray'], [8.1, -77.6, 43, 'ray'], [-8, 14.2, 11, 'bright'], [21.9, -1.4, 11, 'bright'],
        [-21.7, -31.1, 35], [-11.7, -44.7, 34], [12.2, -35, 21], [40.7, 9.1, 32, 'bright'], [-4.6, -1.5, 21], [-36.3, -8.1, 37]
    ];
    var TEXS = {};
    function moonTexture(TS) {                                   /* albedo and height maps at TS pixels, with smaller copies for small moons */
        if (TEXS[TS]) { return TEXS[TS]; }
        var R = TS / 2, seed = 11, sc = TS / 512;
        function rnd() { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
        function layer(n) { var cv = document.createElement('canvas'); cv.width = cv.height = n || TS; return cv; }
        function ctx(cv) { var c = cv.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; return c; }
        function proj(p, l) { return [R + R * Math.cos(p) * Math.sin(l), R - R * Math.sin(p), Math.cos(p) * Math.cos(l)]; }
        function dest(lat, lon, a, b) {                          /* the point a radians from (lat, lon) along bearing b */
            var p1 = lat * RAD, l1 = lon * RAD, p2 = Math.asin(Math.sin(p1) * Math.cos(a) + Math.cos(p1) * Math.sin(a) * Math.cos(b));
            return [p2, l1 + Math.atan2(Math.sin(b) * Math.sin(a) * Math.cos(p1), Math.cos(a) - Math.sin(p1) * Math.sin(p2))];
        }
        function resize(cv, n) {                                 /* halve or double in steps, which keeps edges smooth */
            var cur = cv;
            while (cur.width !== n) {
                var m = cur.width > n ? Math.max(n, Math.round(cur.width / 2)) : Math.min(n, cur.width * 2), t = layer(m);
                ctx(t).drawImage(cur, 0, 0, m, m);
                cur = t;
            }
            return cur;
        }
        function soft(cv, px) {                                  /* blur by shrinking and growing again, which every browser can do */
            return resize(resize(cv, Math.max(8, Math.round(TS / Math.max(1, px)))), TS);
        }
        function noise(cells) {                                  /* smooth random light and dark, about cells across */
            var s = layer(cells), c = ctx(s), im = c.createImageData(cells, cells);
            for (var i = 0; i < cells * cells; i++) { var v = rnd() * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
            c.putImageData(im, 0, 0);
            return resize(s, TS);
        }
        function outline(pts) {                                  /* a sea's edge with gentle natural bays and capes */
            var out = [], n = pts.length / 2, tot = n * 4, ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3], amp = 1.1 + rnd() * 0.5, idx = 0;
            for (var i = 0; i < n; i++) {
                var a = [pts[2 * i], pts[2 * i + 1]], b = [pts[(2 * i + 2) % pts.length], pts[(2 * i + 3) % pts.length]], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
                for (var s = 0; s < 4; s++, idx++) {
                    var f = s / 4, t = idx / tot * 2 * Math.PI, j = amp * (Math.sin(t * Math.max(3, n / 3) + ph[0]) * 0.6 + Math.sin(t * Math.max(5, n / 1.5) + ph[1]) * 0.3 + Math.sin(t * n * 1.3 + ph[2]) * 0.15);
                    var la = a[0] + (b[0] - a[0]) * f, lo = a[1] + (b[1] - a[1]) * f;
                    out.push(proj((la + j * (b[1] - a[1]) / len) * RAD, (lo - j * (b[0] - a[0]) / len) * RAD));
                }
            }
            return out;
        }
        function smooth(c, q) {
            var n = q.length, mid = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, s0 = mid(q[n - 1], q[0]);
            c.beginPath(); c.moveTo(s0[0], s0[1]);
            for (var k = 0; k < n; k++) { var m2 = mid(q[k], q[(k + 1) % n]); c.quadraticCurveTo(q[k][0], q[k][1], m2[0], m2[1]); }
            c.closePath();
        }
        function ell(c, lat, lon, rad) {                         /* a round patch on the sphere, squeezed toward the edge of the disc */
            var q = proj(lat * RAD, lon * RAD);
            if (q[2] <= 0.01) { return false; }
            c.beginPath(); c.ellipse(q[0], q[1], Math.max(0.5, rad * R * q[2]), Math.max(0.5, rad * R), Math.atan2(q[1] - R, q[0] - R), 0, 2 * Math.PI);
            return true;
        }
        /* Seas: one mask, darker where the sea is darker */
        var mask = layer(), mc = ctx(mask);
        MARE.forEach(function (m) { smooth(mc, outline(m.slice(1))); mc.fillStyle = 'rgba(0, 0, 0, ' + m[0] + ')'; mc.fill(); });
        SPOTS.forEach(function (m) { if (ell(mc, m[1], m[2], m[3] * RAD)) { mc.fillStyle = 'rgba(0, 0, 0, ' + m[0] + ')'; mc.fill(); } });
        mc.lineWidth = 9 * sc; mc.strokeStyle = 'rgba(0, 0, 0, 0.35)';  /* Serenity's darker rim */
        smooth(mc, outline(MARE[1].slice(1))); mc.stroke();
        mask = soft(mask, 3 * sc);
        var mdat = ctx(mask).getImageData(0, 0, TS, TS).data;
        function seaAt(x, y) { x = Math.max(0, Math.min(TS - 1, x | 0)); y = Math.max(0, Math.min(TS - 1, y | 0)); return mdat[(y * TS + x) * 4 + 3] / 255; }
        /* Albedo: bright highlands, broad mottling, the seas, then rays and bright and dark spots */
        var alb = layer(), ac = ctx(alb);
        ac.fillStyle = 'rgb(214, 214, 214)';
        ac.beginPath(); ac.arc(R, R, R, 0, 2 * Math.PI); ac.fill();
        ac.globalCompositeOperation = 'source-atop';
        [[5, 0.2], [12, 0.15], [30, 0.1], [80, 0.06], [200, 0.035]].forEach(function (o) { ac.globalAlpha = o[1]; ac.globalCompositeOperation = 'soft-light'; ac.drawImage(noise(o[0]), 0, 0); });
        ac.globalCompositeOperation = 'source-atop'; ac.globalAlpha = 0.5;
        ac.drawImage(mask, 0, 0);
        var mott = noise(16), mo = ctx(mott);                    /* lighter and darker flows within the seas */
        mo.globalAlpha = 0.5; mo.drawImage(noise(44), 0, 0); mo.globalAlpha = 1;
        mo.globalCompositeOperation = 'destination-in'; mo.drawImage(mask, 0, 0);
        ac.globalCompositeOperation = 'soft-light'; ac.globalAlpha = 0.4; ac.drawImage(mott, 0, 0);
        var rays = layer(), rc = ctx(rays);                      /* bright rays from the young craters, as streaks of soft dabs */
        CRATERS.forEach(function (m) {
            if (m[3] !== 'ray') { return; }
            var big = m[2] > 80 && m[0] < -40, count = big ? 46 : m[2] > 40 ? 40 : 9, reach = big ? 1700 : m[2] > 40 ? 650 : m[2] > 20 ? 380 : 260;
            for (var i = 0; i < count; i++) {
                var b = rnd() * 2 * Math.PI, len = (0.25 + Math.pow(rnd(), 0.7) * 0.75) * reach / 1737.4, w0 = (big ? 2.4 : 2.2) * sc * (0.5 + rnd()), a0 = big ? 0.14 + rnd() * 0.22 : m[2] > 40 ? 0.07 + rnd() * 0.12 : 0.05 + rnd() * 0.08, start = m[2] / 1737.4 * (0.9 + rnd()), wob = big ? 0.03 : 0.2;
                for (var s2 = 0; s2 < 40; s2++) {
                    var f = s2 / 40;
                    if (rnd() < 0.3) { continue; }
                    var bb = b + (rnd() - 0.5) * wob, d = dest(m[0], m[1], start + len * f, bb), d2 = dest(m[0], m[1], start + len * f + 0.01, bb), q = proj(d[0], d[1]), q2 = proj(d2[0], d2[1]);
                    if (q[2] <= 0.02) { continue; }
                    var dl = Math.hypot(q2[0] - q[0], q2[1] - q[1]) / (0.01 * R) || 1;   /* how much the streak shortens toward the edge */
                    rc.save(); rc.translate(q[0], q[1]); rc.rotate(Math.atan2(q2[1] - q[1], q2[0] - q[0]));
                    rc.beginPath(); rc.ellipse(0, 0, Math.max(0.5, w0 * (2 + 3 * rnd()) * (1.4 - f) * dl), Math.max(0.5, w0 * (1.4 - f) * 0.6), 0, 0, 2 * Math.PI);
                    rc.fillStyle = 'rgba(255, 255, 255, ' + (a0 * Math.min(1, 0.3 + f * 5) * (1 - f * 0.85)).toFixed(3) + ')'; rc.fill(); rc.restore();
                }
            }
            if (ell(rc, m[0], m[1], m[2] * (big ? 1.5 : 1.15) / 1737.4)) { rc.fillStyle = 'rgba(255, 255, 255, 0.32)'; rc.fill(); }
        });
        for (var y2 = 0; y2 < 220; y2++) {                        /* small fresh craters scattered as bright specks */
            var la = Math.asin(rnd() * 2 - 1) / RAD, lo = (rnd() * 2 - 1) * 88;
            if (ell(rc, la, lo, (2 + rnd() * 9) / 1737.4)) { rc.fillStyle = 'rgba(255, 255, 255, ' + (0.25 + rnd() * 0.45).toFixed(2) + ')'; rc.fill(); }
        }
        rays = soft(rays, 2.2 * sc);
        ac.globalCompositeOperation = 'screen'; ac.globalAlpha = 0.6; ac.drawImage(rays, 0, 0);
        var spot = layer(), spc = ctx(spot);                     /* the brightest crater floors and walls */
        CRATERS.forEach(function (m) { if ((m[3] === 'ray' || m[3] === 'bright') && ell(spc, m[0], m[1], m[2] * 0.45 / 1737.4)) { spc.fillStyle = '#fff'; spc.fill(); } });
        ac.globalAlpha = 0.6; ac.drawImage(soft(spot, 1.2 * sc), 0, 0);
        ac.globalCompositeOperation = 'destination-in'; ac.globalAlpha = 1;
        ac.beginPath(); ac.arc(R, R, R, 0, 2 * Math.PI); ac.fill();
        /* Height: craters as bowls with raised rims, many in the highlands and few in the seas */
        var hgt = layer(), hc = ctx(hgt);
        hc.fillStyle = 'rgb(128, 128, 128)'; hc.fillRect(0, 0, TS, TS);
        function bowl(lat, lon, km, depth) {
            var q = proj(lat * RAD, lon * RAD), r = km / 2 / 1737.4 * R;
            if (q[2] <= 0.05 || r < 0.6) { return; }
            hc.save(); hc.translate(q[0], q[1]); hc.rotate(Math.atan2(q[1] - R, q[0] - R)); hc.scale(Math.max(0.25, q[2]), 1);
            var g = hc.createRadialGradient(0, 0, 0, 0, 0, r * 1.35), a = Math.min(1, depth);
            g.addColorStop(0, 'rgba(0, 0, 0, ' + (0.5 * a).toFixed(3) + ')'); g.addColorStop(0.45, 'rgba(0, 0, 0, ' + (0.38 * a).toFixed(3) + ')'); g.addColorStop(0.62, 'rgba(0, 0, 0, ' + (0.1 * a).toFixed(3) + ')');
            g.addColorStop(0.74, 'rgba(255, 255, 255, ' + (0.42 * a).toFixed(3) + ')'); g.addColorStop(0.86, 'rgba(255, 255, 255, ' + (0.18 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255, 255, 255, 0)');
            hc.fillStyle = g; hc.beginPath(); hc.arc(0, 0, r * 1.35, 0, 2 * Math.PI); hc.fill(); hc.restore();
        }
        for (var k = 0, nk = Math.round(2000 * Math.min(1, TS / 768)); k < nk; k++) {   /* fewer craters on the smaller maps, where most would be under a pixel */
            var lat = Math.asin(rnd() * 2 - 1) / RAD, lon = (rnd() * 2 - 1) * 90, km = 5 + Math.pow(rnd(), 3.5) * 95, q = proj(lat * RAD, lon * RAD);
            if (seaAt(q[0], q[1]) > 0.35 && rnd() < 0.85) { continue; }
            bowl(lat, lon, km, 0.35 + 0.25 * Math.sqrt(km / 100));
        }
        CRATERS.forEach(function (m) { bowl(m[0], m[1], m[2], m[3] === 'ray' || m[3] === 'bright' ? 0.8 : 0.6); });
        var lv = {}, sa = alb, sh = hgt;
        for (var sz = TS; sz >= 32; sz /= 2) {
            var ca = sa, ch = sh;
            if (sz < TS) { ca = layer(sz); ctx(ca).drawImage(sa, 0, 0, sz, sz); ch = layer(sz); ctx(ch).drawImage(sh, 0, 0, sz, sz); }
            var da = ctx(ca).getImageData(0, 0, sz, sz).data, dh = ctx(ch).getImageData(0, 0, sz, sz).data, a = new Float32Array(sz * sz), h = new Float32Array(sz * sz);
            for (var j = 0; j < sz * sz; j++) { a[j] = da[j * 4 + 1] / 255; h[j] = dh[j * 4] / 255; }
            lv[sz] = { a: a, h: h };
            sa = ca; sh = ch;
        }
        return (TEXS[TS] = lv);
    }
    var MOONDARK = [41, 46, 58], MC = {}, MCK = [];
    function moonPixels(N, k, limb, north, rim) {                /* the moon lit by the sun, N device pixels across, kept for reuse when small */
        var key = N + '|' + k.toFixed(3) + '|' + limb.toFixed(3) + '|' + north.toFixed(3) + '|' + (rim ? 1 : 0);
        if (MC[key]) { return MC[key]; }
        var lv = moonTexture(N > 400 ? 1024 : N > 120 ? 512 : 256), TS = 32;   /* small moons use a smaller map, which is quicker to paint */
        while (TS < N && lv[TS * 2]) { TS *= 2; }
        var ta = lv[TS].a, th = lv[TS].h, D = MOONDARK, KR = 0.55 * TS / 512;
        var cv = document.createElement('canvas'), cx = cv.getContext('2d');
        cv.width = cv.height = N;
        var img = cx.createImageData(N, N), px = img.data;
        var i = Math.acos(clamp(2 * k - 1, -1, 1)), bv = dirVec(limb), sx = Math.sin(i) * bv[0], sy = Math.sin(i) * bv[1], sz = Math.cos(i);
        var nv = dirVec(north), rot = -(Math.atan2(nv[1], nv[0]) + Math.PI / 2), cr = Math.cos(rot), sr = Math.sin(rot), half = N / 2;
        var shine = 0.5 + 0.14 * (1 - k);                        /* earthshine on the dark side, a little stronger near new moon */
        for (var py = 0; py < N; py++) {
            var ny = (py + 0.5 - half) / half;
            for (var qx = 0; qx < N; qx++) {
                var nx = (qx + 0.5 - half) / half, rr = nx * nx + ny * ny, o = (py * N + qx) * 4;
                if (rr > 1) { continue; }
                var tx = nx * cr - ny * sr, ty = nx * sr + ny * cr, u = Math.min(TS - 2, Math.max(1, ((tx + 1) / 2 * TS) | 0)), v = Math.min(TS - 2, Math.max(1, ((ty + 1) / 2 * TS) | 0)), at = v * TS + u;
                var gx = (th[at + 1] - th[at - 1]) * KR, gy = (th[at + TS] - th[at - TS]) * KR, gsx = gx * cr + gy * sr, gsy = -gx * sr + gy * cr;
                var nz = Math.sqrt(1 - rr), mu0 = nx * sx + ny * sy + nz * sz - clamp(gsx * sx + gsy * sy, -0.09, 0.09);   /* the slope tilts the ground toward or away from the sun */
                var lit = mu0 > 0 ? 2 * mu0 / (mu0 + nz + 1e-6) : 0;
                lit *= mu0 < 0.03 ? Math.max(0, (mu0 + 0.005) / 0.035) : 1;
                var al = ta[at], ld = Math.sqrt(lit), lum = al * Math.min(1.1, ld) * (0.92 + 0.08 * nz) * 286, w = Math.min(1, ld * 2.2), e = shine + 0.6 * al, edge = (1 - Math.sqrt(rr)) * half;   /* square root: a crescent reads as bright, as the eye sees it */
                var dr = D[0] * e, dg = D[1] * e, db = D[2] * e;
                if (rim && edge < 1.4) { var lift = (1 - w) * 34 * (1 - edge / 1.4); dr += lift; dg += lift; db += lift * 1.1; }
                px[o] = Math.min(255, dr + (lum * 1.02 - dr) * w); px[o + 1] = Math.min(255, dg + (lum - dg) * w); px[o + 2] = Math.min(255, db + (lum * 0.95 - db) * w);
                px[o + 3] = 255 * Math.min(1, edge);
            }
        }
        cx.putImageData(img, 0, 0);
        if (N <= 160) { MC[key] = cv; MCK.push(key); if (MCK.length > 120) { delete MC[MCK.shift()]; } }
        return cv;
    }
    function paintMoon(c, x, y, r, k, limb, north, opt) {       /* the detailed moon at (x, y), radius r in CSS pixels */
        opt = opt || {};
        var m = c.getTransform ? c.getTransform() : { a: 1, b: 0 }, N = Math.max(8, Math.ceil(2 * r * Math.hypot(m.a, m.b)));
        var cv = moonPixels(N, k, limb, north, opt.rim !== false);
        c.save();
        if (opt.alpha !== undefined) { c.globalAlpha *= opt.alpha; }
        c.drawImage(cv, x - r, y - r, 2 * r, 2 * r);
        c.restore();
    }
    function moonURL(k, limb, north, N, type) {                  /* the same moon as an image, for pages and PDFs */
        var cv = moonPixels(N, k, limb, north, true), f = type === 'png' ? 'png' : 'webp', p = '_' + f;
        return cv[p] || (cv[p] = cv.toDataURL('image/' + f, 0.92));
    }
    function drawMoon(c, x, y, r, k, limb, north, opt) {         /* a small moon for charts, with a thin edge */
        opt = opt || {};
        paintMoon(c, x, y, r, k, limb, north, { alpha: opt.alpha });
        c.save();
        if (opt.alpha !== undefined) { c.globalAlpha *= opt.alpha; }
        c.beginPath();
        c.arc(x, y, r, 0, 2 * Math.PI);
        c.lineWidth = opt.edgeW || 1;
        c.strokeStyle = opt.edge || css('--sm-moon-edge');
        c.stroke();
        c.restore();
    }
    function simpleLimb(elong) {                                 /* the lit side for this hemisphere, without the exact tilt */
        var waxing = elong < 180, south = state.loc.lat < 0;
        return { limb: (waxing !== south ? -1 : 1) * Math.PI / 2, north: south ? Math.PI : 0 };
    }
    function svgMoon(k, elong, cls, px) {                        /* the moon for this hemisphere as a small picture, px pixels across */
        var sl = simpleLimb(elong);
        return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 20 20" aria-hidden="true" focusable="false"><image href="' + moonURL(k, sl.limb, sl.north, px || 48) + '" width="20" height="20"/></svg>';
    }
    function compassSvg(items, label, o) {                       /* items: { az, text, color, dash }. o.pad: room either side for the labels */
        var c = 130, r = 88, pad = o && o.pad !== undefined ? o.pad : 75, h = '<svg class="sm-compass" viewBox="' + (-pad) + ' 0 ' + (260 + 2 * pad) + ' 262" role="img" aria-label="' + esc(label || 'Compass') + '">';
        h += '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" class="sm-cp-ring"/>';
        for (var a = 0; a < 360; a += 15) { var q = a % 90 === 0, s = Math.sin(a * RAD), co = Math.cos(a * RAD), r1 = q ? r - 9 : a % 45 === 0 ? r - 6 : r - 4; h += '<line x1="' + (c + r1 * s).toFixed(1) + '" y1="' + (c - r1 * co).toFixed(1) + '" x2="' + (c + r * s).toFixed(1) + '" y2="' + (c - r * co).toFixed(1) + '" class="sm-cp-tick"/>'; }
        [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(function (k) { var s = Math.sin(k[1] * RAD), co = Math.cos(k[1] * RAD); h += '<text x="' + (c + (r - 20) * s).toFixed(1) + '" y="' + (c - (r - 20) * co + 4.5).toFixed(1) + '" class="sm-cp-pt">' + k[0] + '</text>'; });
        items.forEach(function (it) {
            var s = Math.sin(it.az * RAD), co = Math.cos(it.az * RAD), x = c + (r - 2) * s, y = c - (r - 2) * co, lr = it.inside ? r * 0.52 : r + 8, lx = c + lr * s, ly = c - lr * co;   /* inside: a label along the line, for a second set of directions */
            h += '<line x1="' + c + '" y1="' + c + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + it.color + '" stroke-width="2.4" stroke-linecap="round"' + (it.dash ? ' stroke-dasharray="5 4"' : '') + '/>';
            h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.5" fill="' + it.color + '"/>';
            var anchor = s > 0.25 ? 'start' : s < -0.25 ? 'end' : 'middle', dy = co > 0.6 ? -4 : co < -0.6 ? 12 : 4;
            if (it.inside) { anchor = 'middle'; dy = -6; }
            String(it.text).split('\n').forEach(function (line, i) { h += '<text x="' + lx.toFixed(1) + '" y="' + (ly + dy + i * 13).toFixed(1) + '" text-anchor="' + anchor + '" class="sm-cp-lab' + (i ? ' sm-cp-sub' : '') + (it.inside ? ' sm-cp-in' : '') + '">' + esc(line) + '</text>'; });
        });
        return h + '<circle cx="' + c + '" cy="' + c + '" r="3" class="sm-cp-hub"/></svg>';
    }
    function placeLabels(c, items, W, H, draw, fits) {          /* labels beside dots, moved to keep clear of each other */
        /* Items are placed in order. An optional label with no clear spot is left out. A fixed label is centred on its point.
           An obstacle has no label but keeps others off its dot. */
        var boxes = items.filter(function (it) { return it.r > 0; }).map(function (it) { return [it.x - it.r - 1, it.y - it.r - 1, 2 * it.r + 2, 2 * it.r + 2]; }), h = 13;
        items.forEach(function (it) {
            if (it.obstacle || !it.text) { return; }
            c.font = it.font || '600 11px ' + font();
            var w = c.measureText(it.text).width, r = it.r, spot = null, inside = null;
            var cands = it.fixed ? [[it.x - w / 2, it.y - h / 2], [it.x - w / 2, it.y - h / 2 - 12], [it.x - w / 2, it.y - h / 2 + 12]]
                : [[it.x + r + 4, it.y - h / 2], [it.x - r - 4 - w, it.y - h / 2], [it.x - w / 2, it.y - r - 3 - h], [it.x - w / 2, it.y + r + 3],
                    [it.x + r + 2, it.y - r - h], [it.x + r + 2, it.y + r], [it.x - r - 2 - w, it.y - r - h], [it.x - r - 2 - w, it.y + r],
                    [it.x + r + 4, it.y - h / 2 - h - 2], [it.x + r + 4, it.y + h / 2 + 2], [it.x - r - 4 - w, it.y - h / 2 - h - 2], [it.x - r - 4 - w, it.y + h / 2 + 2],
                    [it.x - w / 2, it.y - r - 5 - 2 * h], [it.x - w / 2, it.y + r + 5 + h]];
            function overlap(q) { var o = 0; boxes.forEach(function (b) { var ox = Math.min(q[0] + w + 1, b[0] + b[2] + 1) - Math.max(q[0], b[0]), oy = Math.min(q[1] + h, b[1] + b[3]) - Math.max(q[1], b[1]); if (ox > 0 && oy > 0) { o += ox * oy; } }); return o; }
            var bestO = Infinity;
            cands.some(function (q) {
                if (q[0] < 2 || q[1] < 2 || q[0] + w > W - 2 || q[1] + h > H - 2 || (fits && !fits(q[0], q[1], w, h))) { return false; }
                var o = overlap(q);
                if (o === 0) { spot = q; return true; }
                if (o < bestO) { bestO = o; inside = q; }               /* the least crowded spot, if none is clear */
                return false;
            });
            spot = spot || (it.optional ? null : inside);
            if (!spot) { return; }
            boxes.push([spot[0] - 1, spot[1], w + 2, h]);
            draw(it.text, spot[0], spot[1] + h / 2, it);
        });
    }
    function tipAt(tip, box, x, y, text) {
        tip.textContent = text;
        tip.hidden = false;
        tip.style.left = Math.max(4, Math.min(x + 14, box.clientWidth - tip.offsetWidth - 4)) + 'px';
        tip.style.top = Math.max(4, y - tip.offsetHeight - 10) + 'px';
    }

    /* ── One tooltip for every chart. A canvas or drawing registers what is under each spot with hits(); SVG marks can carry data-tip ── */
    var gtip = null, gtipBy = null, gtipTimer = 0;
    function showTip(x, y, text, touch, by) {
        if (!gtip) { gtip = document.createElement('div'); gtip.className = 'calc-tip sm-gtip'; gtip.setAttribute('role', 'tooltip'); document.body.appendChild(gtip); }
        gtip.textContent = text;
        gtip.hidden = false;
        gtipBy = by || null;
        var w = gtip.offsetWidth, h = gtip.offsetHeight, vw = document.documentElement.clientWidth;
        gtip.style.left = Math.max(4, Math.min(x + 14, vw - w - 4)) + 'px';
        gtip.style.top = (y - h - 12 < 4 ? y + 20 : y - h - 12) + 'px';
        clearTimeout(gtipTimer);
        if (touch) { gtipTimer = setTimeout(hideTip, 3500); }
    }
    function hideTip() { if (gtip) { gtip.hidden = true; gtipBy = null; } }
    function hoverTip(el, fn) {                                   /* fn(x, y) gives the text for a spot in the element, or nothing */
        function at(e) {
            var r = el.getBoundingClientRect(), text = fn(e.clientX - r.left, e.clientY - r.top);
            if (text) { showTip(e.clientX, e.clientY, text, e.pointerType !== 'mouse', el); } else if (gtipBy === el) { hideTip(); }
        }
        el.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { at(e); } });
        el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { at(e); } });
        el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && gtipBy === el) { hideTip(); } });
    }
    function hits(el) {                                           /* spots and boxes drawn on a canvas or drawing, with their text; text may be a function of the spot */
        if (el.smHits) { return el.smHits; }
        var pts = [], boxes = [];
        function txt(t, x, y) { return typeof t === 'function' ? t(x, y) : t; }
        var o = {
            reset: function () { pts.length = 0; boxes.length = 0; return o; },
            add: function (x, y, r, text) { pts.push([x, y, r, text]); return o; },
            box: function (x, y, w, h, text) { boxes.push([x, y, w, h, text]); return o; }
        };
        hoverTip(el, function (x, y) {
            var best = null, bd = 1e9;
            pts.forEach(function (p) { var d = Math.hypot(x - p[0], y - p[1]); if (d <= Math.max(p[2] + 4, 10) && d < bd) { bd = d; best = p; } });
            if (best) { return txt(best[3], x, y); }
            for (var i = boxes.length - 1; i >= 0; i--) { var b = boxes[i]; if (x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3]) { var t = txt(b[4], x, y); if (t) { return t; } } }
            return null;
        });
        el.smHits = o;
        return o;
    }
    S.hits = hits; S.hoverTip = hoverTip; S.showTip = showTip; S.hideTip = hideTip;
    document.addEventListener('pointerover', function (e) { var m = e.target.closest && e.target.closest('[data-tip]'); if (m && e.pointerType === 'mouse') { showTip(e.clientX, e.clientY, m.getAttribute('data-tip'), false, m); } });
    document.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || !gtip || gtip.hidden || !gtipBy || !gtipBy.hasAttribute || !gtipBy.hasAttribute('data-tip')) { return; }
        var m = e.target.closest && e.target.closest('[data-tip]');
        if (m) { showTip(e.clientX, e.clientY, m.getAttribute('data-tip'), false, m); } else { hideTip(); }
    });
    document.addEventListener('pointerdown', function (e) {
        var m = e.target.closest && e.target.closest('[data-tip]');
        if (m && e.pointerType !== 'mouse') { showTip(e.clientX, e.clientY, m.getAttribute('data-tip'), true, m); }
        else if (gtipBy && gtipBy.contains && !gtipBy.contains(e.target)) { hideTip(); }
    });
    window.addEventListener('scroll', function () { if (gtipBy && gtipBy.hasAttribute && gtipBy.hasAttribute('data-tip')) { hideTip(); } }, { passive: true });

    /* ── Colour tokens: one set for every drawing, from the --c-* values in sky.css ── */
    function col(name) { return css('--c-' + name) || '#6c757d'; }
    S.col = col;

    /* ── The shared chart: a white panel, a grid, axis labels, shaded spans, lines, marks, the "now" line and a tooltip ── */
    function n1(v) { return (Math.round(v * 10) / 10).toString(); }
    function svgChart(box, o) {
        var W = Math.round(o.W || Math.max(300, Math.min(o.maxW || 900, box.clientWidth || 760))), H = Math.round(o.H || Math.max(200, Math.min(380, W * (o.aspect || 0.42))));
        var pad = o.pad || {}, l = pad.l === undefined ? 46 : pad.l, r = pad.r === undefined ? 14 : pad.r, t = pad.t === undefined ? 14 : pad.t, b = pad.b === undefined ? 30 : pad.b;
        var x0 = o.x.min, x1 = o.x.max, y0 = o.y.min, y1 = o.y.max, id = 'ch' + (++svgChart.n);
        function X(v) { return l + (v - x0) / (x1 - x0) * (W - l - r); }
        function Y(v) { return H - b - (v - y0) / (y1 - y0) * (H - t - b); }
        var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" class="ch-svg">' +
            '<defs><clipPath id="' + id + '"><rect x="' + l + '" y="' + t + '" width="' + (W - l - r) + '" height="' + (H - t - b) + '"/></clipPath></defs>' +
            '<rect x="0.5" y="0.5" width="' + (W - 1) + '" height="' + (H - 1) + '" class="ch-bg"/>';
        (o.shade || []).forEach(function (s) {
            var a = X(Math.max(x0, s.x0)), z = X(Math.min(x1, s.x1));
            if (z > a) { g += '<rect x="' + n1(a) + '" y="' + t + '" width="' + n1(z - a) + '" height="' + (H - t - b) + '" fill="' + s.fill + '"' + (s.tip ? ' data-tip="' + esc(s.tip) + '"' : '') + '/>'; }
        });
        (o.y.ticks || []).forEach(function (k) {
            var y = Y(k[0]);
            g += '<line x1="' + l + '" y1="' + n1(y) + '" x2="' + (W - r) + '" y2="' + n1(y) + '" class="ch-grid"/><text x="' + (l - 6) + '" y="' + n1(y + 4) + '" text-anchor="end" class="ch-t">' + esc(k[1]) + '</text>';
        });
        (o.x.ticks || []).forEach(function (k, i, all) {
            var x = X(k[0]), anc = all.length > 1 && i === 0 && x - l < 16 ? 'start' : all.length > 1 && i === all.length - 1 && W - r - x < 16 ? 'end' : 'middle';
            g += '<line x1="' + n1(x) + '" y1="' + t + '" x2="' + n1(x) + '" y2="' + (H - b) + '" class="ch-grid"/><text x="' + n1(x) + '" y="' + (H - b + 18) + '" text-anchor="' + anc + '" class="ch-t">' + esc(k[1]) + '</text>';
        });
        g += '<line x1="' + l + '" y1="' + (H - b) + '" x2="' + (W - r) + '" y2="' + (H - b) + '" class="ch-axis"/>';
        if (o.y.title) { g += '<text x="' + l + '" y="' + (t - 3 < 10 ? 11 : t - 3) + '" class="ch-t ch-dim">' + esc(o.y.title) + '</text>'; }
        g += '<g clip-path="url(#' + id + ')">';
        (o.series || []).forEach(function (s) {
            var runs = [[]];
            s.pts.forEach(function (p) { if (p === null || p[1] === null || !isFinite(p[1])) { if (runs[runs.length - 1].length) { runs.push([]); } return; } runs[runs.length - 1].push(p); });
            runs.forEach(function (run) {
                if (run.length < 2) { return; }
                var d = run.map(function (p, i) { return (i ? 'L' : 'M') + n1(X(p[0])) + ' ' + n1(Y(Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), p[1])))); }).join('');
                if (s.area) { g += '<path d="' + d + 'L' + n1(X(run[run.length - 1][0])) + ' ' + (H - b) + 'L' + n1(X(run[0][0])) + ' ' + (H - b) + 'Z" fill="' + s.color + '" fill-opacity="0.12" stroke="none"/>'; }
                g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.width || 2.2) + '" stroke-linejoin="round" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : '') + '/>';
            });
        });
        g += '</g>';
        if (o.now && o.now.x >= x0 && o.now.x <= x1) {
            var nx = X(o.now.x);
            g += '<line x1="' + n1(nx) + '" y1="' + t + '" x2="' + n1(nx) + '" y2="' + (H - b) + '" class="ch-now"/>';
            if (o.now.label) { g += '<text x="' + n1(nx + (nx > W - 80 ? -4 : 4)) + '" y="' + (t + 11) + '" text-anchor="' + (nx > W - 80 ? 'end' : 'start') + '" class="ch-t ch-now-t">' + esc(o.now.label) + '</text>'; }
        }
        (o.marks || []).forEach(function (m) {
            if (m.x < x0 || m.x > x1 || m.y < y0 || m.y > y1) { return; }
            var mx = X(m.x), my = Y(m.y);
            g += '<circle cx="' + n1(mx) + '" cy="' + n1(my) + '" r="' + (m.r || 4.5) + '" fill="' + (m.color || col('ink')) + '" stroke="#ffffff" stroke-width="1.5"' + (m.tip ? ' data-tip="' + esc(m.tip) + '"' : '') + '/>';
            if (m.label) { var up = my - t > 22; g += '<text x="' + n1(Math.max(l + 4, Math.min(W - r - 4, mx))) + '" y="' + n1(up ? my - 9 : my + 17) + '" text-anchor="' + (mx < l + 60 ? 'start' : mx > W - r - 60 ? 'end' : 'middle') + '" class="ch-t ch-halo">' + esc(m.label) + '</text>'; }
        });
        if (o.extra) { g += o.extra(X, Y, W, H); }
        box.innerHTML = g + '</svg>';
        if (o.label) { box.setAttribute('role', 'img'); box.setAttribute('aria-label', o.label); }
        var svg = box.firstChild, HT = hits(svg).reset();
        if (o.tip) {
            HT.box(0, 0, 1e5, 1e5, function (x, y) {                   /* the pointer is in screen pixels, the drawing may be scaled */
                var sc = svg.getBoundingClientRect().width / W, sx = x / sc, sy = y / sc, v = x0 + (sx - l) / (W - l - r) * (x1 - x0);
                return sx >= l && sx <= W - r && sy >= t && sy <= H - b ? o.tip(v) : null;
            });
        }
        if (o.click) {                                             /* a click in the plot passes the value across, such as a time to show */
            svg.style.cursor = 'crosshair';
            svg.addEventListener('click', function (e) {
                var bb = svg.getBoundingClientRect(), sc = bb.width / W, sx = (e.clientX - bb.left) / sc, sy = (e.clientY - bb.top) / sc;
                if (sx >= l && sx <= W - r && sy >= t && sy <= H - b) { o.click(x0 + (sx - l) / (W - l - r) * (x1 - x0)); }
            });
        }
        return { X: X, Y: Y, W: W, H: H, svg: svg };
    }
    svgChart.n = 0;
    S.svgChart = svgChart;

    /* ── Day chart: altitude through the day over the colours of the sky ── */
    S.epoch = 0;
    function DayChart(box, cv, tip, bodies) {
        var base = document.createElement('canvas'), g = null, LABEL = { Sun: ['Sunrise', 'Sunset'], Moon: ['Moonrise', 'Moonset'] };
        function geom() { var W = box.clientWidth, H = box.clientHeight; return { W: W, H: H, l: 34, r: 8, t: 10, b: 22, pw: W - 42, ph: H - 32 }; }
        function drawBase(G) {
            var s = daySamples(), c = prep(base, G.W, G.H), d = cur();
            g = G;
            if (G.W < 50 || G.H < 50) { return; }
            var X = function (t) { return G.l + (t - s.t0) / (s.t1 - s.t0) * G.pw; }, Y = function (a) { return G.t + (90 - a) / 180 * G.ph; };
            g.X = X; g.Y = Y; g.s = s;
            var cols = BANDS.map(function (b) { return css(b.css); });
            for (var i = 0; i < s.n; i++) {
                c.fillStyle = cols[bandOf((s.Sun[i].galt + s.Sun[i + 1].galt) / 2)];
                c.fillRect(Math.floor(X(s.Sun[i].t)), G.t, Math.ceil(X(s.Sun[i + 1].t) - X(s.Sun[i].t)) + 1, G.ph);
            }
            c.lineWidth = 1;
            c.strokeStyle = css('--sm-grid');
            [-60, -30, 30, 60].forEach(function (a) { c.beginPath(); c.moveTo(G.l, Math.round(Y(a)) + 0.5); c.lineTo(G.l + G.pw, Math.round(Y(a)) + 0.5); c.stroke(); });
            c.font = '12px ' + font();
            c.fillStyle = col('dim');
            c.textBaseline = 'middle';
            c.textAlign = 'right';
            [90, 60, 30, 0, -30, -60, -90].forEach(function (a) { c.fillText((a < 0 ? '\u2212' : '') + Math.abs(a) + '\u00b0', G.l - 5, clamp(Y(a), G.t + 5, G.t + G.ph - 5)); });
            c.textBaseline = 'top';
            for (var h = 0; h <= 24; h += G.pw < 480 ? 6 : 3) {
                var t = zoned(TZ(), d.y, d.m, d.d + Math.floor(h / 24), h % 24, 0), x = X(t);
                c.strokeStyle = css('--sm-grid');
                c.beginPath(); c.moveTo(Math.round(x) + 0.5, G.t); c.lineTo(Math.round(x) + 0.5, G.t + G.ph); c.stroke();
                c.fillStyle = col('dim');
                c.textAlign = h === 0 ? 'left' : h === 24 ? 'right' : 'center';
                c.fillText(fHour(h), clamp(x, G.l, G.l + G.pw), G.t + G.ph + 5);
            }
            c.strokeStyle = css('--sm-horizon');
            c.lineWidth = 1.5;
            c.beginPath(); c.moveTo(G.l, Math.round(Y(0)) + 0.5); c.lineTo(G.l + G.pw, Math.round(Y(0)) + 0.5); c.stroke();
            bodies.forEach(function (b) {
                c.beginPath();
                s[b].forEach(function (p, i) { if (i) { c.lineTo(X(p.t), Y(p.alt)); } else { c.moveTo(X(p.t), Y(p.alt)); } });
                c.lineJoin = 'round';
                c.lineWidth = 5;
                c.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                c.stroke();
                c.lineWidth = 2.5;
                c.strokeStyle = col(b === 'Sun' ? 'sun' : 'moon');
                c.stroke();
            });
            var y0 = Y(0);
            bodies.forEach(function (b, k) {
                var day = b === 'Sun' ? sunDay(d.y, d.m, d.d) : moonDay(d.y, d.m, d.d), dy = k ? 11 : -10;
                day.rise.forEach(function (t) { label(c, LABEL[b][0] + ' ' + tm(t), clamp(X(t) + 4, G.l + 2, G.l + G.pw - 100), y0 + dy, 'left', 600); });
                day.set.forEach(function (t) { label(c, LABEL[b][1] + ' ' + tm(t), clamp(X(t) - 4, G.l + 100, G.l + G.pw - 2), y0 + dy, 'right', 600); });
            });
            c.strokeStyle = col('edge');
            c.lineWidth = 1;
            c.strokeRect(G.l + 0.5, G.t + 0.5, G.pw - 1, G.ph - 1);
            cv.setAttribute('aria-label', bodies.join(' and ') + ' altitude through ' + fDayLong(d.p) + ' in ' + state.loc.name);
        }
        function draw() {
            var G = geom(), key = cur().key + '|' + G.W + 'x' + G.H + '|' + S.epoch + '|' + forceDpr;
            if (!g || g.key !== key) { drawBase(G); g.key = key; }
            var c = prep(cv, G.W, G.H);
            if (!g.X) { return; }
            c.drawImage(base, 0, 0, G.W, G.H);
            var x = g.X(state.t);
            c.strokeStyle = col('now');
            c.lineWidth = 1.5;
            c.setLineDash([4, 3]);
            c.beginPath(); c.moveTo(x, g.t); c.lineTo(x, g.t + g.ph); c.stroke();
            c.setLineDash([]);
            if (bodies.indexOf('Moon') >= 0) {
                var mn = moonNow(state.t), mp = pos('Moon', state.t);
                drawMoon(c, x, g.Y(mp.alt), 7, mn.k, mn.limb, mn.north, { edgeW: 1.5 });
            }
            if (bodies.indexOf('Sun') >= 0) {
                var sp = pos('Sun', state.t);
                c.beginPath();
                c.arc(x, g.Y(sp.alt), 6.5, 0, 2 * Math.PI);
                c.fillStyle = col('sun');
                c.fill();
                c.lineWidth = 1.5;
                c.strokeStyle = 'rgba(20, 26, 38, 0.55)';
                c.stroke();
            }
        }
        function at(e) {
            var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            if (!g || !g.s || x < g.l || x > g.l + g.pw || y < g.t || y > g.t + g.ph) { return null; }
            var i = clamp(Math.round((x - g.l) / g.pw * g.s.n), 0, g.s.n);
            return { x: x, y: y, i: i, t: g.s.Sun[i].t };
        }
        cv.addEventListener('mousemove', function (e) {
            var h = at(e);
            if (!h) { tip.hidden = true; return; }
            var s = g.s, lines = [tm(h.t), BANDS[bandOf(s.Sun[h.i].galt)].name];
            bodies.forEach(function (b) { var p = s[b][h.i]; lines.push(b + ' ' + deg(p.alt) + ', ' + dir(p.az)); });
            tipAt(tip, box, h.x, h.y, lines.join('\n'));
        });
        cv.addEventListener('mouseleave', function () { tip.hidden = true; });
        cv.addEventListener('click', function (e) { var h = at(e); if (h) { setT(Math.round(h.t / MIN) * MIN, 'time'); } });
        return { draw: draw, hideTip: function () { tip.hidden = true; } };
    }

    /* ── Sky dial: plan view of the sky, north up, the zenith in the middle ── */
    function dial(cv, box, t) {
        var W = box.clientWidth, H = box.clientHeight, c = prep(cv, W, H);
        if (W < 60) { return null; }
        var Sz = Math.min(W, H), cx = W / 2, cy = H / 2, R = Sz / 2 - 18, sp = pos('Sun', t);
        c.beginPath();
        c.arc(cx, cy, R, 0, 2 * Math.PI);
        c.fillStyle = css(BANDS[bandOf(sp.galt)].css);
        c.fill();
        c.lineWidth = 1;
        c.strokeStyle = css('--sm-grid');
        [30, 60].forEach(function (a) { c.setLineDash([3, 4]); c.beginPath(); c.arc(cx, cy, (90 - a) / 90 * R, 0, 2 * Math.PI); c.stroke(); });
        c.setLineDash([]);
        c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke();
        c.beginPath();
        c.arc(cx, cy, R, 0, 2 * Math.PI);
        c.lineWidth = 1.5;
        c.strokeStyle = css('--sm-horizon');
        c.stroke();
        c.font = '600 12px ' + font();
        c.fillStyle = css('--bs-secondary-color');
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(function (k) { var a = k[1] * RAD; c.fillText(k[0], cx + (R + 10) * Math.sin(a), cy - (R + 10) * Math.cos(a)); });
        hits(cv).reset().box(cx - R, cy - R, 2 * R, 2 * R, function (x, y) {   /* the sun, moon and planets near the pointer, or the spot in the sky */
            var dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
            if (r > R) { return null; }
            var near = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].map(function (b) {
                var q = pos(b, t), rr = (90 - q.alt) / 90 * R, a = q.az * RAD;
                return q.alt > 0 ? [b, q, Math.hypot(cx + rr * Math.sin(a) - x, cy - rr * Math.cos(a) - y)] : null;
            }).filter(function (b) { return b && b[2] < 13; }).sort(function (a, b) { return a[2] - b[2]; })[0];
            if (near) { return near[0] + '\n' + deg(near[1].alt) + ' up, ' + dir(near[1].az); }
            var alt = 90 - r / R * 90, az = (Math.atan2(dx, -dy) / RAD + 360) % 360;
            return deg(alt, 0) + ' up, ' + dir(az);
        });
        return {
            c: c, R: R, cx: cx, cy: cy, sun: sp,
            at: function (alt, az) { var r = (90 - Math.max(alt, 0)) / 90 * R, a = az * RAD; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; },
            path: function (list, color, dash, width) {
                c.setLineDash(dash || []);
                c.lineJoin = 'round';
                [[width + 2, 'rgba(255, 255, 255, 0.85)'], [width, color]].forEach(function (pass) {
                    c.lineWidth = pass[0];
                    c.strokeStyle = pass[1];
                    var on = false;
                    c.beginPath();
                    list.forEach(function (p) {
                        if (p.alt > 0) { var q = this.at(p.alt, p.az); if (on) { c.lineTo(q[0], q[1]); } else { c.moveTo(q[0], q[1]); on = true; } } else { on = false; }
                    }, this);
                    c.stroke();
                }, this);
                c.setLineDash([]);
            }
        };
    }

    /* ── Toasts, files and sharing ── */
    var toastEl = $('toast');
    /* Live parts that change every second keep the tallest height they have had, so the page below never jumps up and down.
       Phones without scroll anchoring (Safari) would otherwise move the text being read when a line above wraps differently. */
    S.burst = function (el) {                                     /* a short burst of sun rays behind a count that has reached zero */
        if (!el) { return; }
        var b = document.createElement('div'), rays = '';
        for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, r0 = i % 2 ? 30 : 26; rays += 'M' + (50 + r0 * Math.cos(a)).toFixed(1) + ' ' + (50 + r0 * Math.sin(a)).toFixed(1) + 'L' + (50 + 49 * Math.cos(a)).toFixed(1) + ' ' + (50 + 49 * Math.sin(a)).toFixed(1); }
        b.className = 'ss-burst'; b.setAttribute('aria-hidden', 'true');
        b.innerHTML = '<svg viewBox="0 0 100 100"><path d="' + rays + '" stroke="#f59f00" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="50" cy="50" r="19" fill="#fcc419" opacity="0.35"/></svg>';
        el.classList.add('ss-burst-host'); el.appendChild(b);
        setTimeout(function () { if (b.parentNode) { b.parentNode.removeChild(b); } if (!el.querySelector('.ss-burst')) { el.classList.remove('ss-burst-host'); } }, 3400);
    };
    /* ── Colour themes and fonts for full screen, shared by the countdown, timer and clock board pages.
       Each theme runs through five shades from night to daylight. Alone, a dark theme uses its deepest shade with its palest for the text, and a light theme the other way round ── */
    S.THEMES = {
        night: { name: 'Night', bands: ['#070d1a', '#0f1c36', '#1b3157', '#7c9bd0', '#dbe4ff'] },
        dusk: { name: 'Dusk', bands: ['#2b2140', '#46305a', '#7d4a6e', '#e3906c', '#ffe6b3'] },
        sunrise: { name: 'Sunrise', bands: ['#4a1d2f', '#7a2e3a', '#a8423f', '#f59f6b', '#ffe8d1'], light: true },
        ocean: { name: 'Ocean', bands: ['#06283a', '#0b4058', '#14647c', '#62b2c6', '#d6f0f5'] },
        forest: { name: 'Forest', bands: ['#10261a', '#1c3b28', '#2e5c3d', '#7fb68f', '#e2f2e4'] },
        rose: { name: 'Rose', bands: ['#3d0f22', '#5a1e33', '#8c3557', '#e892b0', '#ffe3ec'] },
        lavender: { name: 'Lavender', bands: ['#241a47', '#3b2d6b', '#5f4b9e', '#b4a5f0', '#ede7ff'], light: true },
        sand: { name: 'Sand', bands: ['#3a2a12', '#5c4420', '#7d5f2c', '#d9b77a', '#f7ecd6'], light: true },
        mint: { name: 'Mint', bands: ['#0b3027', '#134a3c', '#1d6b56', '#7fd8b9', '#e3fbf1'], light: true },
        grey: { name: 'Grey', bands: ['#1f2328', '#33393f', '#575e66', '#adb5bd', '#f1f3f5'] },
        paper: { name: 'Paper', bands: ['#2b2418', '#4a4030', '#6e634c', '#e6dcc4', '#fffaf0'], light: true },
        dark: { name: 'Dark', solid: '#161b22', ink: '#f1f3f5' },
        light: { name: 'Light', solid: '#ffffff', ink: '#212529' },
        bw: { name: 'Black and white', solid: '#000000', ink: '#ffffff', strip: ['#333333', '#4d4d4d', '#737373', '#b3b3b3', '#ffffff'] },
        contrast: { name: 'High contrast', solid: '#000000', ink: '#ffd43b', strip: ['#4dabf7', '#4dabf7', '#4dabf7', '#ff922b', '#ffd43b'] }
    };
    S.themePair = function (k) {                                  /* [background, text] for one colour */
        var t = S.THEMES.hasOwnProperty(k) ? S.THEMES[k] : null;
        return !t ? null : t.solid ? [t.solid, t.ink] : t.light ? [t.bands[4], t.bands[0]] : [t.bands[0], t.bands[4]];
    };
    S.themeOptions = function (sel, first) {                      /* the page's own colours, every theme, then your own */
        sel.innerHTML = '<option value="' + first[0] + '">' + first[1] + '</option>' + Object.keys(S.THEMES).map(function (k) { return '<option value="' + k + '">' + S.THEMES[k].name + '</option>'; }).join('') + '<option value="custom">Your own</option>';
    };
    S.FONT_OPTIONS = "<optgroup label=\"Standard\"><option value=\"page\">Same as the page</option><option value=\"helvetica\">Helvetica, sans serif</option><option value=\"times\">Times, serif</option><option value=\"courier\">Courier, typewriter</option></optgroup><optgroup label=\"Device fonts, no download\"><option value=\"dev-rounded\">Rounded</option><option value=\"dev-industrial\">Industrial</option><option value=\"dev-oldstyle\">Old style serif</option><option value=\"dev-didone\">Didone, elegant serif</option><option value=\"dev-humanist\">Humanist sans</option><option value=\"dev-geometric\">Geometric sans</option><option value=\"dev-mono\">Monospace</option><option value=\"dev-hand\">Handwritten</option></optgroup>";
    S.stageLook = function (o) {                                  /* colours for full screen and a font for the time: o.stage, o.face, o.theme, o.bg, o.ink, o.custom, o.font, o.key, o.cls */
        var col = { theme: 'page', bg: '#0b1426', ink: '#f1f3f5', font: 'page' }, sv = null;
        try { sv = JSON.parse(localStorage.getItem(o.key) || 'null'); } catch (e) { sv = null; }
        if (sv && typeof sv === 'object') {
            if (sv.theme === 'page' || sv.theme === 'custom' || S.THEMES.hasOwnProperty(sv.theme)) { col.theme = sv.theme; }
            ['bg', 'ink'].forEach(function (k) { if (/^#[0-9a-f]{6}$/i.test(sv[k] || '')) { col[k] = sv[k]; } });
            if (sv.font === 'page' || S.FONTCSS.hasOwnProperty(sv.font)) { col.font = sv.font; }
        }
        try {                                                     /* a copied link brings its colours and font with it */
            var lq = new URLSearchParams(location.search), lk = lq.get('k'), lf = lq.get('kf');
            if (lk === 'page' || lk === 'custom' || S.THEMES.hasOwnProperty(lk)) {
                col.theme = lk;
                var lp = S.themePair(lk); if (lp) { col.bg = lp[0]; col.ink = lp[1]; }
                ['kb', 'ki'].forEach(function (x, i) { var v = lq.get(x); if (lk === 'custom' && /^[0-9a-f]{6}$/i.test(v || '')) { col[i ? 'ink' : 'bg'] = '#' + v.toLowerCase(); } });
            }
            if (lf === 'page' || S.FONTCSS.hasOwnProperty(lf)) { col.font = lf; }
        } catch (e) { /* no link */ }
        col.toLink = function (q) {                               /* the colours and font, for a copied link */
            q.set('k', col.theme);
            if (col.theme === 'custom') { q.set('kb', col.bg.slice(1)); q.set('ki', col.ink.slice(1)); }
            q.set('kf', col.font);
        };
        S.themeOptions(o.theme, ['page', 'Same as the page']);
        o.font.innerHTML = S.FONT_OPTIONS;
        function keep() { try { localStorage.setItem(o.key, JSON.stringify(col)); } catch (e) { /* storage unavailable */ } }
        function colours() {
            var c = col.theme === 'custom' ? [col.bg, col.ink] : S.themePair(col.theme);
            o.stage.classList.toggle(o.cls, !!c);
            o.stage.classList.toggle('ss-bwstage', col.theme === 'bw');
            if (c) { o.stage.style.setProperty('--cd-bg', c[0]); o.stage.style.setProperty('--cd-ink', c[1]); }
            o.theme.value = col.theme; o.bg.value = col.bg; o.ink.value = col.ink; o.custom.hidden = col.theme !== 'custom';
            keep();
        }
        function font() {
            var id = col.font;
            o.font.value = id; keep();
            if (id === 'page') { o.face.style.fontFamily = ''; return; }
            S.useFont(id, 'system-ui, sans-serif').then(function (fam) { if (col.font === id) { o.face.style.fontFamily = fam; } })
                .catch(function () { S.toast('That font did not load. Check the connection and try again.'); });
        }
        o.theme.addEventListener('change', function () { col.theme = this.value; var p = S.themePair(col.theme); if (p) { col.bg = p[0]; col.ink = p[1]; } colours(); });
        o.bg.addEventListener('input', function () { col.theme = 'custom'; col.bg = this.value; colours(); });
        o.ink.addEventListener('input', function () { col.theme = 'custom'; col.ink = this.value; colours(); });
        o.font.addEventListener('change', function () { col.font = this.value; font(); });
        colours(); font();
        return col;
    };
    S.steady = function (els, stage) {
        var w = 0;
        function clear() { els.forEach(function (e) { if (e) { e.style.minHeight = ''; e.smMax = 0; } }); }
        function run() {
            var full = stage && (stage.classList.contains('sm-full') || document.fullscreenElement === stage);
            if (full || window.innerWidth !== w) { w = full ? 0 : window.innerWidth; clear(); if (full) { return; } }
            els.forEach(function (e) { if (!e || !e.offsetParent) { return; } var h = e.offsetHeight; if (h > (e.smMax || 0)) { e.smMax = h; e.style.minHeight = h + 'px'; } });
        }
        run.reset = function () { w = 0; };
        return run;
    };
    function toast(msg) {
        $('toastBody').textContent = msg;
        if (window.bootstrap && window.bootstrap.Toast) { window.bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3500 }).show(); }
        else { toastEl.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(function () { toastEl.classList.remove('show'); }, 3500); }
    }
    function copy(text, msg) {
        function fallback() {
            var ta = document.createElement('textarea'), ok = false;
            ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            document.body.removeChild(ta);
            toast(ok ? msg : 'Copying is blocked here.');
        }
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { toast(msg); }, fallback); } else { fallback(); }
    }
    var downloads = null;                                        /* inside Claude, saving a file goes through its downloads permission */
    if (window.claude && typeof window.claude.use === 'function') {
        window.claude.use('downloads').then(function (dl) { downloads = dl; }, function () { downloads = null; });
    }
    function saveFile(data, name, type, done) {
        if (downloads) {
            downloads.save({ filename: name, data: data }).then(function () { toast(done); }, function (e) {
                if (!e || e.code !== 'declined') { toast('Could not save ' + name + '.'); }
            });
            return;
        }
        if (SANDBOX) { toast('Saving files works on your own site, not in this preview.'); return; }
        var blob = data instanceof Blob ? data : new Blob([data], { type: type }), link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = name;
        document.body.appendChild(link);
        link.click();
        setTimeout(function () { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
        toast(done);
    }
    function stem() { return state.loc.name.replace(/[^\p{L}\p{N}\- ]+/gu, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 40) || 'place'; }
    function shareLink() {
        var q = new URLSearchParams(), p = P(state.t), l = state.loc;
        q.set('p', [l.name, l.sub, l.lat.toFixed(4), l.lon.toFixed(4), l.tz].join('~'));
        q.set('d', p.y + '-' + pad(p.m) + '-' + pad(p.d));
        q.set('t', pad(p.h) + ':' + pad(p.mi));
        q.set('c', state.h12 ? '12' : '24');
        var keys = Object.keys((page && page.prefs) || {});              /* the page's own settings, so the link opens exactly the same view */
        if (keys.length) { var o = {}; keys.forEach(function (k) { o[k] = S.prefs[k]; }); q.set('o', JSON.stringify(o)); }
        return location.origin + location.pathname + '?' + q.toString();
    }
    function utcStamp(ms) { return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    function ics(name, events, loc) {                            /* events: { a, b, s, d } */
        function e(x) { return x.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }
        function fold(line) { var out = []; while (line.length > 74) { out.push(line.slice(0, 74)); line = ' ' + line.slice(74); } out.push(line); return out.join('\r\n'); }
        var l = loc || state.loc, lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sunrise Somewhere//Calculators//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + e(name)];
        events.forEach(function (x, i) {
            lines.push('BEGIN:VEVENT', 'UID:' + x.a + '-' + i + '@sunrisesomewhere.com', 'DTSTAMP:' + utcStamp(Date.now()), 'DTSTART:' + utcStamp(x.a), 'DTEND:' + utcStamp(x.b),
                'SUMMARY:' + e(x.s), 'DESCRIPTION:' + e(x.d), 'LOCATION:' + e(l.name + (l.sub ? ', ' + l.sub : '')), 'TRANSP:TRANSPARENT', 'END:VEVENT');
        });
        lines.push('END:VCALENDAR');
        return lines.map(fold).join('\r\n') + '\r\n';
    }
    function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n') + '\r\n'; }
    function hm(ms) { if (ms === null || ms === undefined) { return ''; } var p = P(ms); return pad(p.h) + ':' + pad(p.mi); }

    /* ── Save image: the page's canvases redrawn at 2.5 times, with the place and time above ── */
    function saveImage(build) {
        forceDpr = 2.5;
        S.epoch++;
        page.renderTime();
        var L = build(), sc = 2.5, todo = L.parts.filter(function (p) { return p.svg; }), left = todo.length;
        if (!left) { compose(L, sc); return; }
        todo.forEach(function (p) { svgCanvas(p.svg, p.w, p.h, sc, function (cv) { p.cv = cv; if (--left === 0) { compose(L, sc); } }); });
    }
    function svgCanvas(svg, w, h, sc, done) {                      /* a drawing as a canvas, with its styles written in */
        var PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'opacity', 'font-size', 'font-family', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'paint-order', 'display', 'visibility'];
        var clone = svg.cloneNode(true), a = svg.querySelectorAll('*'), b = clone.querySelectorAll('*');
        function inline(x, y) { var cs = getComputedStyle(x); y.setAttribute('style', PROPS.map(function (k) { return k + ':' + cs.getPropertyValue(k); }).join(';')); }
        for (var i = 0; i < a.length; i++) { inline(a[i], b[i]); }
        clone.setAttribute('width', w); clone.setAttribute('height', h); clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        var img = new Image();
        img.onload = function () { var cv = document.createElement('canvas'); cv.width = Math.round(w * sc); cv.height = Math.round(h * sc); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); done(cv); };
        img.onerror = function () { done(null); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
    }
    S.svgCanvas = svgCanvas;
    function compose(L, sc) {
        var head = 44, foot = 28, out = document.createElement('canvas'), c = out.getContext('2d');
        out.width = Math.round(L.W * sc);
        out.height = Math.round((L.H + head + foot) * sc);
        c.scale(sc, sc);
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, L.W, L.H + head + foot);
        c.textBaseline = 'middle';
        c.fillStyle = '#212529';
        c.font = '600 17px ' + font();
        c.fillText(L.title, 2, 14);
        c.fillStyle = '#6c757d';
        c.font = '12px ' + font();
        c.fillText(L.sub, 2, 34);
        L.parts.forEach(function (p) { if (p.cv) { c.drawImage(p.cv, p.x, head + p.y, p.w, p.h); } });
        c.font = '11px ' + font();
        c.fillText(L.foot, 2, head + L.H + foot / 2);
        forceDpr = null;
        S.epoch++;
        page.renderTime();
        out.toBlob(function (blob) {
            if (!blob) { toast('Could not create the image.'); return; }
            saveFile(blob, L.name, 'image/png', 'Image saved.');
        }, 'image/png');
    }

    /* ── Full screen: the page's picture fills the screen ── */
    function fullscreen(stage, btn, fit) {
        var cssFull = false;
        function nativeFull() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
        function isFull() { return nativeFull() === stage || cssFull; }
        function refit() {
            fit(isFull());
            stage.classList.toggle('sm-tall', isFull() && overflow(stage) > 0);   /* too tall for the screen: start at the top and scroll, so nothing is cut off */
            btn.textContent = isFull() ? 'Exit full screen' : 'Full screen';
            btn.setAttribute('aria-pressed', isFull() ? 'true' : 'false');
            S.epoch++;
            page.renderTime();
        }
        function cssMode(on) {
            cssFull = on;
            stage.classList.toggle('sm-full', on);
            document.body.classList.toggle('sm-noscroll', on);
            refit();
        }
        btn.addEventListener('click', function () {
            if (isFull()) {
                if (nativeFull()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else { cssMode(false); }
                return;
            }
            var go = stage.requestFullscreen || stage.webkitRequestFullscreen;
            if (!go) { cssMode(true); return; }
            try {
                var r = go.call(stage);
                if (r && r.catch) { r.catch(function () { cssMode(true); }); }
            } catch (e) { cssMode(true); }
        });
        document.addEventListener('fullscreenchange', refit);
        document.addEventListener('webkitfullscreenchange', refit);
        window.addEventListener('resize', function () { if (isFull()) { stage.classList.toggle('sm-tall', overflow(stage) > 0); } });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cssFull) { cssMode(false); } });
    }
    function overflow(stage) {                                   /* how far the stage's content runs past its height, margins and padding included */
        var cs = getComputedStyle(stage), top = Infinity, bottom = -Infinity;
        Array.prototype.forEach.call(stage.children, function (el) {
            var r = el.getBoundingClientRect(), es = getComputedStyle(el);
            if (!r.height || es.display === 'none' || es.position === 'fixed' || es.position === 'absolute') { return; }
            top = Math.min(top, r.top - parseFloat(es.marginTop)); bottom = Math.max(bottom, r.bottom + parseFloat(es.marginBottom));
        });
        return top === Infinity ? 0 : Math.ceil(bottom - top + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) - stage.clientHeight);
    }
    function shrinkToFit(stage, get, set, min) {                 /* take off what still spills over (margins, wrapped rows of large buttons) */
        for (var k = 0; k < 3; k++) {
            var over = overflow(stage), now = get();
            if (over <= 0 || now <= min) { return; }
            set(Math.max(min, now - over - 2));
        }
    }
    S.overflow = overflow;
    S.shrinkToFit = shrinkToFit;
    function fitFig(stage) {                                     /* full screen for a drawing: it takes the height the rest of the stage leaves */
        return function (on) {
            if (!on) { stage.style.removeProperty('--figh'); return; }
            var used = 0;
            Array.prototype.forEach.call(stage.children, function (el) { if (!el.classList.contains('sm-figzone')) { used += el.offsetHeight; } });
            stage.style.setProperty('--figh', Math.max(220, stage.clientHeight - used - 80) + 'px');
        };
    }
    S.fitFig = fitFig;
    S.spare = function (stage, keep) {                           /* full screen: the height left for one part once the rest of the stage has its room */
        var kc = getComputedStyle(keep), used = parseFloat(kc.marginTop) + parseFloat(kc.marginBottom), cs = getComputedStyle(stage);
        Array.prototype.forEach.call(stage.children, function (el) {
            if (el === keep) { return; }
            var c = getComputedStyle(el);
            if (c.display !== 'none') { used += el.offsetHeight + parseFloat(c.marginTop) + parseFloat(c.marginBottom); }
        });
        return stage.clientHeight - used - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4;
    };
    function figTools(stage, ids, o) {                            /* Full screen and Save image for pages drawn as SVG */
        if ($('fullBtn')) { fullscreen(stage, $('fullBtn'), o.fit || fitFig(stage)); }   /* o.fit: a chart beside a square uses fitSquare */
        if (!$('imgBtn')) { return; }
        $('imgBtn').addEventListener('click', function () {
            saveImage(function () {
                var parts = [], x = 0, H = 0, p = P(state.t);
                ids.forEach(function (id) {
                    var svg = $(id) && $(id).querySelector('svg');
                    if (!svg) { return; }
                    var r = svg.getBoundingClientRect(), w = +svg.getAttribute('width') || Math.round(r.width), h = +svg.getAttribute('height') || Math.round(r.height);
                    parts.push({ svg: svg, x: x, y: 0, w: w, h: h }); x += w + 16; H = Math.max(H, h);
                });
                return { W: Math.max(1, x - 16), H: H, title: state.loc.name + ': ' + ($('skyTime') ? $('skyTime').textContent : fDayY(p)), sub: o.sub ? o.sub() : '', parts: parts,
                    foot: o.foot || 'Astronomy Engine (MIT).', name: stem() + '-' + o.name + '-' + p.y + '-' + pad(p.m) + '-' + pad(p.d) + '.png' };
            });
        });
    }
    S.figTools = figTools;
    function fitSquare(stage) {                                  /* the usual fit: the chart and the square share the free height */
        return function (on) {
            if (!on) { stage.style.removeProperty('--skyh'); return; }
            var used = 0;
            Array.prototype.forEach.call(stage.children, function (el) { if (!el.classList.contains('sm-sky')) { used += el.offsetHeight; } });
            var h = Math.max(240, Math.floor(Math.min(stage.clientHeight - used - 90, (stage.clientWidth - 64) * 0.42)));
            stage.style.setProperty('--skyh', h + 'px');
            shrinkToFit(stage, function () { return h; }, function (v) { h = v; stage.style.setProperty('--skyh', h + 'px'); }, 160);
        };
    }

    /* ── Clocks in the sidebar: this place, then the planner's places ── */
    function plannerLocs() {
        try { var s = JSON.parse(localStorage.getItem(PLANNER_KEY) || 'null'); return s && Array.isArray(s.locs) ? s.locs.filter(function (l) { return l && validZone(l.tz); }) : []; } catch (e) { return []; }
    }
    function renderClocks() {
        if ($('topClock') && state.loc) { $('topClock').textContent = state.loc.name + ' ' + fTime(parts(state.loc.tz, Date.now())); }
    }
    function renderPlace() {
        var l = state.loc;
        $('placeName').textContent = l.name;
        $('placeSub').textContent = (l.sub ? l.sub + '. ' : '') + fLatLon(l.lat, l.lon) + '. ' + zoneText(state.t) + '.';
        if ($('placeHint')) { $('placeHint').textContent = 'Now: ' + l.name + (l.sub ? ', ' + l.sub : ''); }
    }
    function syncInputs() {
        if (!$('date')) { return; }
        var p = P(state.t);
        if (document.activeElement !== $('date')) { $('date').value = p.y + '-' + pad(p.m) + '-' + pad(p.d); }
        if ($('barDate') && document.activeElement !== $('barDate')) { $('barDate').value = p.y + '-' + pad(p.m) + '-' + pad(p.d); }
        if ($('time') && document.activeElement !== $('time')) { $('time').value = pad(p.h) + ':' + pad(p.mi); }
        $('dateHint').textContent = fDayY(p) + '. ' + zoneText(state.t) + '.';
    }
    function bar(place, value) { $('barPlace').textContent = place; $('barValue').textContent = value; }

    /* ── Rendering order: the page draws what changed ── */
    var page = null, last = { loc: '' };
    function save() {
        try {
            var o = {}, old = null;                                    /* keep the settings other pages saved */
            try { old = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { old = null; }
            if (old && typeof old === 'object' && !Array.isArray(old)) { Object.keys(old).forEach(function (k) { o[k] = old[k]; }); }
            [['loc', state.loc], ['t', state.t], ['live', state.live], ['at', Date.now()]].concat($('clock12') ? [['h12', state.h12]] : []).forEach(function (x) { o[x[0]] = x[1]; });   /* a page with no clock setting leaves the saved one alone */
            Object.keys(S.prefs).forEach(function (k) { o[k] = S.prefs[k]; });
            localStorage.setItem(KEY, JSON.stringify(o));
        } catch (e) { /* storage unavailable */ }
    }
    function render(why) {
        var d = cur(), w = weekStart(d.y, d.m, d.d), locKey = state.loc.name + '|' + state.loc.lat + '|' + state.loc.lon + '|' + state.loc.tz, ch = {};
        if (locKey !== last.loc) { cache = {}; obs = new A.Observer(state.loc.lat, state.loc.lon, 0); last = { loc: locKey }; S.epoch++; ch.loc = true; }
        if (why === 'clock' || why === 'theme') { last = { loc: locKey }; S.epoch++; }
        ch.day = d.key !== last.day;
        ch.month = d.y + '.' + d.m !== last.month;
        ch.year = String(d.y) !== last.year;
        ch.week = w.y + '.' + w.m + '.' + w.d !== last.week;
        renderPlace();
        syncInputs();
        page.render(why, ch);
        last.day = d.key; last.month = d.y + '.' + d.m; last.year = String(d.y); last.week = w.y + '.' + w.m + '.' + w.d;
        renderClocks();
        save();
    }
    function setT(t, why) {
        state.t = t;
        if (why !== 'live') { state.live = false; }
        render(why);
    }
    function moveTo(y, m, d) { var p = P(state.t), q = ymd(y, m, d); setT(zoned(TZ(), q.y, q.m, q.d, p.h, p.mi), 'date'); }
    function moveDays(n) { var p = P(state.t); moveTo(p.y, p.m, p.d + n); }
    function moveMonths(n) {
        var p = P(state.t), y = p.y, m = p.m + n;
        while (m < 1) { m += 12; y--; }
        while (m > 12) { m -= 12; y++; }
        moveTo(y, m, Math.min(p.d, monthDays(y, m)));
    }
    S.placeAt = function (lat, lon) {                            /* a point picked on a map: the nearest city if it is within 20 km, otherwise the point itself, with that city's time zone */
        loadCities(function () {
            var best = null, bd = 1e9;
            CITIES.forEach(function (c) { var dd = Math.pow(c.lat - lat, 2) + Math.pow(((c.lon - lon + 540) % 360 - 180) * Math.cos(lat * RAD), 2); if (dd < bd) { bd = dd; best = c; } });
            var km = best ? Math.sqrt(bd) * 111.2 : 1e9, n = Math.round(lon / 15), sea = n === 0 ? 'Etc/GMT' : 'Etc/GMT' + (n > 0 ? '-' : '+') + Math.abs(n);   /* far from any town: sea time for the longitude */
            var loc = km < 20 ? cleanLoc(fromCity(best)) : cleanLoc({ name: fLatLon(lat, lon), sub: km < 300 ? 'Near ' + best.name + ', ' + best.country : 'Picked on the map', tz: km < 300 ? best.tz : sea, lat: lat, lon: lon });
            if (loc) { setPlace(loc); }
        });
    };
    function setPlace(loc) {
        var p = P(state.t), keepLive = state.live;
        state.loc = loc;
        state.t = keepLive ? Math.floor(Date.now() / MIN) * MIN : zoned(loc.tz, p.y, p.m, p.d, p.h, p.mi);
        render('place');
        toast('Showing ' + loc.name + '.');
    }
    function daySlider(el, ticksEl) {                            /* a slider over the hours of the day shown */
        var raf = 0;
        el.addEventListener('input', function () {
            var d = cur(), b = bounds(d.y, d.m, d.d);
            state.t = b.t0 + (+el.value) * MIN;
            state.live = false;
            if (!raf) { raf = requestAnimationFrame(function () { raf = 0; page.renderTime(); }); }
        });
        el.addEventListener('change', function () { render('time'); });
        return function sync() {
            var d = cur(), b = bounds(d.y, d.m, d.d), p = P(state.t);
            el.max = Math.round((b.t1 - b.t0) / MIN) - 5;
            if (document.activeElement !== el) { el.value = Math.round((state.t - b.t0) / MIN / 5) * 5; }
            el.setAttribute('aria-valuetext', fTime(p));
            ticksEl.innerHTML = [0, 6, 12, 18, 24].map(function (h) {
                var t = zoned(TZ(), d.y, d.m, d.d + Math.floor(h / 24), h % 24, 0);
                return '<span style="left:' + clamp((t - b.t0) / (b.t1 - b.t0) * 100, 0, 100).toFixed(2) + '%">' + fHour(h) + '</span>';
            }).join('');
        };
    }

    /* ── Location search: cities, and time zones where a page asks for them ── */
    var ZONES = null;
    function zoneList() {
        if (ZONES) { return ZONES; }
        try { ZONES = Intl.supportedValuesOf('timeZone').slice(); } catch (e) { ZONES = window.MP_TZ ? MP_TZ.slice() : []; }
        ZONES = ZONES.map(modernZone).filter(function (z, i, a) { return a.indexOf(z) === i; });
        if (ZONES.indexOf('UTC') < 0) { ZONES.unshift('UTC'); }
        return ZONES;
    }
    function fromZone(z) {
        var utc = z === 'UTC' || z === 'Etc/UTC';
        return { name: utc ? 'UTC' : z.split('/').pop().replace(/_/g, ' '), sub: utc ? 'Coordinated Universal Time' : 'Time zone ' + z, tz: z, lat: null, lon: null };
    }
    function citySearch(input, list, onPick, opts) {
        opts = opts || {};
        input.addEventListener('focus', function () {
            if (citiesFull) { return; }
            loadCities(function () { if (input.value.trim()) { input.dispatchEvent(new Event('input')); } });
        });
        var found = [], active = -1, pre = input.id + 'Opt';
        function search(q) {
            q = norm(q.trim());
            if (!q) { return []; }
            var res = [], zq = q.replace(/ /g, '_');
            CITIES.forEach(function (c) {
                var s = c.n === q ? 100 : c.n.indexOf(q) === 0 ? 80 : (' ' + c.n).indexOf(' ' + q) >= 0 ? 60 : c.n.indexOf(q) >= 0 ? 40 : c.k.indexOf(q) >= 0 ? 30 : 0;
                if (s) { res.push({ c: c, s: s + Math.log(c.pop + 1) / Math.LN10 + (c.cap ? 0.5 : 0) }); }
            });
            res.sort(function (a, b) { return b.s - a.s; });
            var out = res.slice(0, 8).map(function (r) { return fromCity(r.c); });
            if (opts.zones) { zoneList().filter(function (z) { return norm(z).indexOf(zq) >= 0 || (zq === 'gmt' && z === 'UTC'); }).slice(0, out.length >= 6 ? 2 : 5).forEach(function (z) { out.push(fromZone(z)); }); }
            return out;
        }
        function show() {
            var now = Date.now();
            input.setAttribute('aria-expanded', input.value.trim() ? 'true' : 'false');
            list.hidden = !input.value.trim();
            if (!found.length) { list.innerHTML = '<div class="list-group-item small text-body-secondary">No place by that name. Try another.</div>'; input.removeAttribute('aria-activedescendant'); return; }
            list.innerHTML = found.map(function (l, i) {
                var p = parts(l.tz, now), on = i === active;
                return '<button type="button" role="option" id="' + pre + i + '" aria-selected="' + on + '" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-3' + (on ? ' active' : '') + '" data-i="' + i + '">' +
                    '<span class="text-truncate"><span class="fw-semibold">' + esc(l.name) + '</span> <span class="small' + (on ? '' : ' text-body-secondary') + '">' + esc(l.sub) + '</span></span>' +
                    '<span class="small calc-num">' + fTime(p) + '</span></button>';
            }).join('');
            if (active >= 0) { input.setAttribute('aria-activedescendant', pre + active); var el = $(pre + active); if (el) { el.scrollIntoView({ block: 'nearest' }); } } else { input.removeAttribute('aria-activedescendant'); }
        }
        function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; }
        function pick(i) {
            if (!found[i]) { return; }
            onPick(found[i]);
            input.value = '';
            found = [];
            close();
        }
        input.addEventListener('input', function () { found = search(input.value); active = found.length ? 0 : -1; show(); });
        input.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' && found.length) { active = (active + 1) % found.length; show(); e.preventDefault(); }
            else if (e.key === 'ArrowUp' && found.length) { active = (active - 1 + found.length) % found.length; show(); e.preventDefault(); }
            else if (e.key === 'Enter') { e.preventDefault(); pick(active >= 0 ? active : 0); }
            else if (e.key === 'Escape') { close(); }
        });
        input.addEventListener('blur', function () { setTimeout(close, 150); });
        list.addEventListener('mousedown', function (e) { e.preventDefault(); });
        list.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) { pick(+b.getAttribute('data-i')); } });
    }
    function wireSearch() {
        if (!$('placeInput')) { return; }
        citySearch($('placeInput'), $('placeList'), setPlace);
        var change = $('changePlace');
        if (change) {                                              /* Change goes down to the Location box, on every page */
            change.addEventListener('click', function (e) {
                e.preventDefault();
                $('placeInput').scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(function () { $('placeInput').focus({ preventScroll: true }); $('placeInput').select(); }, 450);
            });
        }
        $('geoBtn').addEventListener('click', function () {
            if (!navigator.geolocation) { toast('Location is not available in this browser.'); return; }
            /* The position only picks the nearest city in the list. The city becomes the place, so the exact position is never kept, saved or put in a link. */
            navigator.geolocation.getCurrentPosition(function (g) {
                var lat = g.coords.latitude, lon = g.coords.longitude;
                loadCities(function () {
                    var best = null, bd = 1e9, loc;
                    CITIES.forEach(function (c) { var dd = Math.pow(c.lat - lat, 2) + Math.pow((c.lon - lon) * Math.cos(lat * RAD), 2); if (dd < bd) { bd = dd; best = c; } });
                    loc = best ? cleanLoc(fromCity(best)) : null;
                    if (!loc) { toast('No city was found near you. Search for a place instead.'); return; }
                    setPlace(loc);
                    toast('Set to the nearest city, ' + best.name + '.');
                });
            }, function () { toast('Location was not shared.'); }, { timeout: 10000, maximumAge: 600000 });
        });
    }

    /* ── Start ── */
    function fromQuery() {
        var q;
        try { q = new URLSearchParams(location.search); } catch (e) { return null; }
        if (!q.get('p')) { return null; }
        var f = q.get('p').split('~'), loc = cleanLoc({ name: f[0], sub: f[1], lat: +f[2], lon: +f[3], tz: f[4] });
        if (!loc) { return null; }
        var dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(q.get('d') || ''), tmm = /^(\d{2}):(\d{2})$/.exec(q.get('t') || ''), prefs = null;
        try { prefs = JSON.parse(q.get('o') || 'null'); } catch (e) { prefs = null; }
        if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) { prefs = null; }
        return { loc: loc, h12: q.get('c') !== '24', date: dm ? [+dm[1], +dm[2], +dm[3]] : null, time: tmm ? [+tmm[1], +tmm[2]] : [12, 0], prefs: prefs };
    }
    function defaultLoc() {
        var pl = plannerLocs().filter(function (l) { return typeof l.lat === 'number'; })[0];
        if (pl) { var c = cleanLoc(pl); if (c) { return c; } }
        var here = 'Australia/Sydney';
        try { here = Intl.DateTimeFormat().resolvedOptions().timeZone || here; } catch (e) { /* default */ }
        var city = CITIES.filter(function (c) { return sameZone(c.tz, here); })[0] || CITIES.filter(function (c) { return c.name === 'Sydney'; })[0];
        return fromCity(city);
    }
    /* ── Background sums: a function that uses Astronomy Engine alone runs in a worker, so the page stays smooth.
       Where workers are not allowed (a page opened from a file, or a strict preview), it runs on the page after a short pause ── */
    var workerOK = null;
    function hashText(t) { var h = 5381; for (var i = 0; i < t.length; i++) { h = ((h << 5) + h + t.charCodeAt(i)) | 0; } return (h >>> 0).toString(36) + t.length; }
    function work(fn, args, done) {                               /* results are kept for the session, so going back or reloading does not redo them */
        var key = null, raw = done;
        try {
            var text = fn.toString().length + '|' + (fn.name || '') + '|' + JSON.stringify(args);
            key = 'sswork:' + hashText(fn.toString()) + ':' + hashText(text);
            var hit = window.sessionStorage.getItem(key);
            if (hit) { var v = JSON.parse(hit); setTimeout(function () { raw(v); }, 0); return; }
        } catch (e) { key = null; }
        done = function (r) {
            if (key) {
                try { var str = JSON.stringify(r); if (str.length < 1500000) { window.sessionStorage.setItem(key, str); } } catch (e) {   /* full: forget older results and try once more */
                    try { Object.keys(window.sessionStorage).forEach(function (k) { if (k.indexOf('sswork:') === 0) { window.sessionStorage.removeItem(k); } }); window.sessionStorage.setItem(key, JSON.stringify(r)); } catch (e2) { /* no room */ }
                }
            }
            raw(r);
        };
        function local() { setTimeout(function () { done(fn(A, args)); }, 15); }
        if (workerOK === false || !window.Worker || !window.Blob || !window.URL || location.protocol === 'file:') { local(); return; }
        var url = null, w = null, fin = false;
        function fail() { if (fin) { return; } fin = true; try { w.terminate(); } catch (e) { /* gone */ } workerOK = false; local(); }
        try {
            var src = 'self.onmessage = function (e) { try { importScripts(e.data.lib); var A = (' + tune.toString() + ')(self.Astronomy); var r = (' + fn.toString() + ')(A, e.data.args); self.postMessage({ ok: true, r: r }); } catch (err) { self.postMessage({ ok: false, err: String(err) }); } };';
            url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
            w = new Worker(url);
            w.onmessage = function (e) {
                if (fin) { return; }
                if (!e.data.ok) { fail(); return; }
                fin = true; workerOK = true; w.terminate(); URL.revokeObjectURL(url); done(e.data.r);
            };
            w.onerror = function (e) { if (e && e.preventDefault) { e.preventDefault(); } fail(); };
            w.postMessage({ lib: new URL(ver('astronomy.min.js'), location.href).href, args: args });
        } catch (e) { fail(); }
    }
    S.work = work;

    /* ── The Islamic calendar. From 1343 to 1500 AH (1 August 1924 to 16 November 2077) it is the Umm al-Qura calendar of Saudi Arabia: month lengths from the
       published tables (R.H. van Gent, as packaged by the hijridate project, MIT licence), two months to a hex digit, each 28 to 31 days less 28.
       From 1501 AH the months follow the rule that calendar has used since 1423 AH: the next day starts a month when, on the 29th, the new moon comes before
       sunset in Mecca and the moon sets after the sun. Worked out with PyEphem and Astronomy Engine, four months to a hex digit, 1 for 30 days. That rule gives 933 of the 936 months
       of the published tables from 1423 to 1500 AH. Browsers' own tables start one month in three a day late after 1450 AH.
       Before 1343 AH it is the arithmetic calendar that historians use (30 years of 10,631 days, leap years 2, 5, 7, 10, 13, 16, 18, 21, 24, 26 and 29) ── */
    var UQ_LEN = '9a6a2a59999999d8a65a69695a69a5999a5c999a8e6659a69995a69999999a66966669999999a6599a5999999aa65969a9965999999a99999999999999999a9998a999999a99999999999999999a999a6999999999666a66659a666666999a5a99996965a99996669a9999996666669999999a65999a69666699999999999a59a9a5999a59999a69999999999a999a6599999a59999a99599a9999699a65999a9966669999999a66666669a6599a666599a999666a665969a9965a69999999a66666669999669a66599a9996669a65969a9965a69a5966a66659a699996699a66599a9996669a6659aa6595aa69656a69996669a65999a66996669a6599a69965a9a65969a6966666999966a66659a69996669a59999a66666669a59969a96599a999666a66599a69966669999999a6696666a65966a69659a9999669a66599a69996669a65999a996666a59996a66665a66999666a665969a9965a6a65969a6665a6699999999a6659a6999666a66596a9996669a65999a66665a69a59699a9659a699996699a6599a6996666a65966a69659a6a59669a66599a669666669a6599a69965a6a65969a6965a66a59999a66659a6999666a66599a699666699a5999a69665a6a59666a66599a9996669a59999a666666669a5966a';
    var UQ_RULE = '64bb25b52da95b32b69574a75536a9ad52ea8ed26e936aaab54b6a57527a93b4aba55aa9ae4b729754b6a55d29ea2ed16e4aea56b52b6937497a4bb26b54b6a5ad2ae95752b6956ca6d4aea56d2ad555aaab64bb25d52da95b2ab5956caba53aa9b54aea975476936caad555aa5b52ba8bd45da55aaab555729754baa5b52b695751768b6a56d4ada95b49ba2bd15d4adaa5ad2b6957517a8db4ab5536c5762b6956aaad64bd25d92da55d2ad555acab653b25b62d695754b6a574ab6556a';
    var UQ_FIRST = -16589, UQ_LAST = 39402, UQ_MONTHS = ['Muharram', 'Safar', 'Rabi\u02bb I', 'Rabi\u02bb II', 'Jumada I', 'Jumada II', 'Rajab', 'Sha\u02bbban', 'Ramadan', 'Shawwal', 'Dhu\u02bbl-Qi\u02bbdah', 'Dhu\u02bbl-Hijjah'], uqStarts = null;
    function hijri(day, month, year, src) { return { day: day, month: month, year: year, name: UQ_MONTHS[month - 1], src: src }; }
    S.hijri = function (n) {                                     /* n: days since 1 January 1970. The day, month (1 to 12), year, month name and source: 'old' arithmetic, 'table' published, 'rule' worked out. Null before 622 and after 4 February 2201 */
        if (!uqStarts) {
            var add = function (len) { uqStarts.push(uqStarts[uqStarts.length - 1] + len); };
            uqStarts = [UQ_FIRST];
            for (var i = 0; i < UQ_LEN.length; i++) { var h = parseInt(UQ_LEN.charAt(i), 16); add(28 + (h >> 2)); add(28 + (h & 3)); }
            for (i = 0; i < UQ_RULE.length; i++) { h = parseInt(UQ_RULE.charAt(i), 16); add(29 + (h >> 3)); add(29 + (h >> 2 & 1)); add(29 + (h >> 1 & 1)); add(29 + (h & 1)); }
        }
        if (!(n >= -492148 && n < uqStarts[uqStarts.length - 1])) { return null; }   /* the arithmetic calendar begins on 16 July 622 (Julian) */
        if (n >= UQ_FIRST) {
            var lo = 0, hi = uqStarts.length - 1;
            while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (uqStarts[mid] <= n) { lo = mid; } else { hi = mid; } }
            return hijri(n - uqStarts[lo] + 1, lo % 12 + 1, 1343 + Math.floor(lo / 12), n < UQ_LAST ? 'table' : 'rule');
        }
        if (n >= UQ_FIRST - 29) { return hijri(n - UQ_FIRST + 30, 12, 1342, 'old'); }   /* the last month before the tables, moved a day so that it has its 29 days */
        var t = n + 492148, y = Math.floor((30 * t + 10646) / 10631), d = t - 354 * (y - 1) - Math.floor((3 + 11 * y) / 30), m = 1;
        while (m < 12 && d >= Math.ceil(29.5 * m)) { m++; }
        return hijri(d - Math.ceil(29.5 * (m - 1)) + 1, m, y, 'old');
    };

    /* ── The Chinese calendar, for the Chinese years 1799 to 2200. Four characters a year in base 32: the leap month (0 for none), then 13 months, 1 for 30 days.
       To 1912 these are the months of the Qing almanacs. Since then they are worked out from the new moons and solar terms in Beijing time, with UTC 69.184 seconds behind terrestrial
       time from 2017 on, as leap seconds end in 2027. Two separate sets of tables agree on every month to 1958, and two separate calculations (DE441 and PyEphem) on every month since.
       Microsoft .NET's table for 1901 to 2100 agrees on every month but the seventh of 2097. The Hong Kong Observatory starts month 9 of 2057 and
       month 7 of 2097 a day earlier, and marks both as uncertain ── */
    var CH_YEARS = '03ai15la03ba01bk0klm04je1ihe06hc074m1bai06qi02ra0pbd01as052s0mhd069a1mkl05l405mi12mq02lq015q0t2r052m1t9b059a05kk1dla05da02lm115n015e2ain02im039a1jcl02qk05ba12jd02as055e0qil06ik1v9a06la02qk1daq04lq02as155b054q26ib05ii05la1qml01dk04lq1aan029m054m0tib03ai25d903ba01bc1clm04je029e134m074k2naa06qi02qq1hbd01as04is1e9d069a06kk0uqa05mi1qmq02lm015q1cir04im059a16kl05kk05la0iml02lm1h5n015e02im1d9a079a03ak0tda05ba22bd02as055e1aid06ic06pa13al02mk04qq0iat02as1l4r054q06ia1el505l806mk0kmq04lm1q9n029e054m1dib03aa03d815dl01bc04le0i9f029e1j4m06kk07aa1bd902qq01bc0sje04is1u9d069a06kk1mqa05la02mk15ar015q04iq0m9b059a1tkl03ck05la1all02dk055m0qin02im259a079a03ak1lda05ba02bc155e055e02ic0v9606pa1qql02mk04mq1aat02aq054q16id06ia26l505l805mk1kmq04lm029m154n054m2lib03aa03d81ldk05bc04le1a9f029e034m0raa07aa23b502qo05bc1cjd04is069c16kl06kk06qa0iql02mk1tar015q04iq1e9b059a05kk15la05da2all02bk055m1iin02im059613kl03ak05da0idl02bc1l5e054s06ic1f9606l602qk0rba04mq2qat02aq054q1mib06ia06l41eqk05lk02mq0iar029m1t4n054m05aa1dl503d405dk0qlm04je229f029e034m1jaa07aa03b415bc05as04is0u9e069c1ukl06kk06qa1aql02mk056q12it02iq259b059a05kk1lla05da02lk155q055m02im0t9703961rij03ak05da1adl02bc055e12ie06hc279606l406qk1jba02mq02as154t054q06ha0mp506l41uqi05lk02lq1aar029m054m16ib05aa2dl503d405dc1ilm04je029e134n02km03aa0rd503ak1tba05aq02is1e9e059c06kk17aa06pa2qql02mk056q1iit02iq059a1ekl05ik05la0iml02lk1t5q055m02im1d8n038m03ii15la03ba2pdl02bc055e1ihe06hc078m1bai06qi02ra0pbd01as1t2t052q06ha1mkl05l406mi12qq02lq2har025m052m1l9b059a05kk1dli05da02lm0p5n025e1r2n02im039a1jcl02qk05ba12jd02as055e0iim06ik1n9a06la02qk1dba056q02as0t5b054q1uib05ii05la1iml01dk';
    var CH_FIRST = -62421, chStarts = null;
    /* New moons within three minutes of midnight in Beijing: the first day of the month here, and 1 where other tables start it a day later, or -1 a day earlier */
    var CH_NEAR = [[32048, -1], [43711, 1], [46606, -1], [53014, 1], [53457, 1], [59806, -1], [71560, -1], [74070, -1]];
    S.chinese = function (n) {                                   /* n: days since 1 January 1970. The Gregorian year in which the Chinese year begins, the month ('6bis' is the leap month after month 6), the day, and near (1 or -1, as above). Null outside the table */
        if (!chStarts) {
            chStarts = [CH_FIRST];
            for (var i = 0; i < CH_YEARS.length; i += 4) { chStarts.push(chStarts[chStarts.length - 1] + chLens(i / 4).reduce(function (a, b) { return a + b; }, 0)); }
        }
        if (!(n >= CH_FIRST && n < chStarts[chStarts.length - 1])) { return null; }
        var k = Math.min(chStarts.length - 2, Math.floor((n - CH_FIRST) / 365.2422) + 1), near = 0;
        while (chStarts[k] > n) { k--; }
        var L = chLens(k), leap = L.leap, m = 0, d = n - chStarts[k];
        while (d >= L[m]) { d -= L[m]; m++; }
        CH_NEAR.forEach(function (c) { if (n - d === c[0] || (c[1] < 0 && n === c[0] - 1)) { near = c[1]; } });   /* d: days since this month began */
        return { y: 1799 + k, month: leap && m >= leap ? (m === leap ? leap + 'bis' : String(m)) : String(m + 1), day: String(d + 1), near: near };
    };
    function chLens(k) {
        var v = parseInt(CH_YEARS.substr(4 * k, 4), 32), out = [], leap = v >> 13;
        for (var i = 12; i >= (leap ? 0 : 1); i--) { out.push(29 + (v >> i & 1)); }
        out.leap = leap;
        return out;
    }

    /* ── Rocket fuel: every engine side by side for one speed change and mass delivered (Launch to Earth Orbit, Launch to the Planets) ── */
    var ENGINES = [   /* name, specific impulse in seconds, fuel [name, density kg/m³], oxidiser [name, density], oxidiser to fuel by mass */
        ['Solid rocket', 280, ['Aluminium and binder', 1800], ['Ammonium perchlorate', 1800], 7 / 3],
        ['Kerosene and liquid oxygen', 340, ['Kerosene', 810], ['Liquid oxygen', 1141], 2.6],
        ['Methane and liquid oxygen', 370, ['Liquid methane', 422], ['Liquid oxygen', 1141], 3.6],
        ['Hydrogen and liquid oxygen', 450, ['Liquid hydrogen', 71], ['Liquid oxygen', 1141], 6.0],
        ['Nuclear thermal rocket', 900, ['Liquid hydrogen', 71], null, 0],
        ['Ion engine', 3000, ['Xenon', 1600], null, 0]];
    function tonnes(m) { return m >= 1e6 ? (m / 1e6).toFixed(1) + ' million t' : m >= 1000 ? Math.round(m).toLocaleString('en-AU') + ' t' : m >= 10 ? m.toFixed(1) + ' t' : m.toFixed(2) + ' t'; }
    S.tonnes = tonnes;
    S.fuelTable = function (dv, M, ground) {                    /* the table's inner HTML: the speed change in km/s, the mass delivered in tonnes, and whether the climb from the ground is in it */
        function kms(v) { return v.toFixed(1) + ' km/s'; }
        return '<thead class="table-light"><tr><th scope="col">Engine</th><th scope="col" class="text-end">Specific Impulse</th><th scope="col" class="text-end">Fuel Share</th><th scope="col" class="text-end">Starting Mass</th><th scope="col" class="text-end">Total Propellant</th><th scope="col">Fuel</th><th scope="col">Oxidiser</th><th scope="col" class="text-end">Volume</th></tr></thead><tbody>' +
            ENGINES.map(function (e) {
                var ve = e[1] * 9.80665 / 1000, ratio = Math.exp(dv / ve), prop = M * (ratio - 1), share = 1 - 1 / ratio, f = prop / (1 + e[4]), o = prop - f;
                var vol = (f / e[2][1] + (e[3] ? o / e[3][1] : 0)) * 1000, head = '<th scope="row" class="fw-normal">' + esc(e[0]) + '</th><td class="text-end">' + e[1].toLocaleString('en-AU') + ' s<span class="sm-sub">' + esc(kms(ve)) + ' exhaust</span></td>';
                if (ground && e[0] === 'Ion engine') { return '<tr>' + head + '<td colspan="6" class="text-body-secondary">Too weak to lift off from the ground</td></tr>'; }
                return '<tr>' + head + '<td class="text-end">' + (share * 100 >= 99.95 ? '99.9+' : (share * 100).toFixed(share > 0.99 ? 2 : 1)) + '%</td><td class="text-end">' + esc(tonnes(M * ratio)) + '</td><td class="text-end fw-semibold">' + esc(tonnes(prop)) + '</td>' +
                    '<td>' + esc(tonnes(f)) + '<span class="sm-sub">' + esc(e[2][0]) + '</span></td><td>' + (e[3] ? esc(tonnes(o)) + '<span class="sm-sub">' + esc(e[3][0]) + '</span>' : '<span class="text-body-secondary">None</span>') + '</td>' +
                    '<td class="text-end">' + (vol >= 1e6 ? (vol / 1e6).toFixed(1) + ' million m³' : vol >= 100 ? Math.round(vol).toLocaleString('en-AU') + ' m³' : vol.toFixed(1) + ' m³') + '</td></tr>';
            }).join('') + '</tbody>';
    };
    S.FUEL_NOTES = '<li>Specific impulse is how long one kilogram of propellant can push with one kilogram of force. Higher means less fuel for the same speed change.</li>' +
        '<li>Oxidiser to fuel by mass: kerosene 2.6, methane 3.6, hydrogen 6.0. A solid rocket grain is about 70% ammonium perchlorate, with aluminium and a rubber binder.</li>' +
        '<li>Volumes use liquid kerosene at 810 kg/m³, methane 422, hydrogen 71, oxygen 1,141, a solid grain at 1,800 and xenon stored at 1,600.</li>';

    /* ── Printing: the result is shrunk, when it needs to be, so it fits on one A4 page across ── */
    function fitPrint() {
        var main = document.querySelector('main.calc-page'), first = main && main.firstElementChild;
        if (!first || document.body.classList.contains('sm-print-chart')) { return; }
        first.style.zoom = '';
        var keep = main.style.cssText;
        main.style.width = '1020px'; main.style.maxWidth = '1020px';   /* measure at about the width of the paper */
        var z = Math.min(1, 500 / Math.max(1, first.scrollHeight), 1020 / Math.max(1, first.scrollWidth));   /* a margin for the print layout, which differs a little from the screen */
        main.style.cssText = keep;
        if (z < 0.999) { first.style.zoom = z.toFixed(3); }
    }
    window.addEventListener('beforeprint', fitPrint);
    window.addEventListener('afterprint', function () { var f = document.querySelector('main.calc-page > :first-child'); if (f) { f.style.zoom = ''; } });

    /* ── Play: runs the time forward a step at a time, about twenty steps a second, to the end of the span the page gives ── */
    function play(btn, opts) {                                   /* plays on from day to day until Pause: at the end of a span it moves to the next one */
        if (!btn) { return; }
        var on = false, last = 0, raf = 0, end = 0, dayKey = '', acc = 0, cost = 0, wait = 0, mine = 0;
        function stop() { if (!on) { return; } on = false; S.playing = false; cancelAnimationFrame(raf); btn.textContent = 'Play'; btn.setAttribute('aria-pressed', 'false'); render('time'); }
        function frame(ts) {                                       /* every screen frame the time moves on by the time passed, so the speed stays the same however often the page can redraw */
            if (!on) { return; }
            var dt = last ? Math.min(120, ts - last) : 16;
            last = ts;
            if (state.t !== mine) { acc = mine = state.t; }        /* the slider or a button moved the time: carry on from there */
            acc += opts.step * dt / 50;                            /* opts.step is the time moved in each twentieth of a second */
            wait -= dt;
            if (wait <= 0) {                                       /* a slow drawing skips frames rather than slowing the play down */
                var t0 = performance.now();
                state.t = Math.round(acc / MIN) * MIN;
                state.live = false;
                if (state.t > end) {                               /* past this day or night: on to the next one, skipping the gap between */
                    for (var k = 0; k < 220; k++) {
                        var f = opts.from(), u = opts.until();
                        if (u > state.t) { end = u; if (f > state.t) { state.t = f; } break; }
                        state.t += 10 * MIN;                       /* still in the gap, such as the day between two nights */
                    }
                    acc = state.t;
                }
                mine = state.t;
                if (cur().key !== dayKey) { dayKey = cur().key; render('time'); } else { page.renderTime(); }   /* a new day redraws the whole page */
                cost = cost * 0.8 + (performance.now() - t0) * 0.2;
                wait = cost > 12 ? cost * 1.5 : 0;
                S.playCost = cost;                                 /* the average time to draw a frame, for checking */
            }
            raf = requestAnimationFrame(frame);
        }
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', function () {
            if (on) { stop(); return; }
            var from = opts.from();
            end = opts.until();
            if (state.t >= end - opts.step || state.t < from) { state.t = from; }
            dayKey = cur().key;
            acc = mine = state.t; cost = 0; wait = 0;
            on = true; S.playing = true; last = 0; btn.textContent = 'Pause'; btn.setAttribute('aria-pressed', 'true');
            raf = requestAnimationFrame(frame);
        });
        document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); } });
        S.stopPlay = stop;
    }
    S.play = play;

    /* ── The bar at the top of each result: change the place and the day without scrolling to the form ── */
    function dateBar(stage) {
        var head = stage && stage.querySelector('.sm-place');
        if (!head || !$('placeInput')) { return; }
        var bar = document.createElement('div');
        bar.className = 'sm-datebar d-print-none';
        var unit = $('date') && $('date').getAttribute('data-unit') === 'year' ? 'year' : 'day';
        var what = page && page.stepName ? page.stepName : unit;     /* a page can step its own way, such as to the next conjunction */
        bar.innerHTML = ($('date') ? '<div class="input-group sm-db-date" role="group" aria-label="Date"><button type="button" class="btn btn-outline-secondary" data-db="-1" aria-label="Previous ' + what + '">&lsaquo;</button>' +
            '<input type="date" class="form-control" id="barDate" aria-label="Date"><button type="button" class="btn btn-outline-secondary" data-db="1" aria-label="Next ' + what + '">&rsaquo;</button>' +
            '<button type="button" class="btn btn-outline-secondary" data-db="0">Today</button></div>' : '');
        if (!$('date')) { return; }                                 /* no day to step: the place is changed in the Location section */
        head.parentNode.insertBefore(bar, head.nextSibling);
        bar.addEventListener('click', function (e) {
            var b = e.target.closest('[data-db]');
            if (!b) { return; }
            var n = +b.getAttribute('data-db'), now = P(Date.now());
            if (n && page && page.step) { page.step(n); return; }
            if (n) { if (unit === 'year') { moveMonths(12 * n); } else { moveDays(n); } } else { moveTo(now.y, now.m, now.d); }
        });
        if ($('barDate')) { $('barDate').addEventListener('change', function () { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(this.value); if (m) { moveTo(+m[1], +m[2], +m[3]); } }); }
    }
    /* ── A quick sideways swipe on a one-day result moves a day back or forward ── */
    function swipeDays(el) {
        var x0 = 0, y0 = 0, t0 = 0, on = false;
        el.addEventListener('touchstart', function (e) {
            on = e.touches.length === 1 && !e.target.closest('input, select, textarea, button, a, label, .sm-range, .sm-results, [data-noswipe]');
            if (on) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); }
        }, { passive: true });
        el.addEventListener('touchend', function (e) {
            if (!on) { return; }
            on = false;
            var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
            if (Date.now() - t0 < 600 && Math.abs(dx) > 70 && Math.abs(dy) < Math.abs(dx) * 0.5) { moveDays(dx < 0 ? 1 : -1); toast(fDayY(P(state.t))); }
        }, { passive: true });
    }
    S.start = function (pg) {
        page = pg;
        dateBar(pg.stage);
        if (pg.stage && $('time') && pg.swipe !== false) { swipeDays(pg.stage); }
        wireSearch();
        $('calcForm').addEventListener('submit', function (e) { e.preventDefault(); });
        if ($('date')) {
            $('date').addEventListener('change', function () { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(this.value); if (m) { moveTo(+m[1], +m[2], +m[3]); } });
            $('prevDay').addEventListener('click', function () { if (page && page.step) { page.step(-1); } else { moveDays(-1); } });
            $('nextDay').addEventListener('click', function () { if (page && page.step) { page.step(1); } else { moveDays(1); } });
            $('todayBtn').addEventListener('click', function () { var n = P(Date.now()); moveTo(n.y, n.m, n.d); });
        }
        if ($('time')) {
            $('time').addEventListener('change', function () {
                var m = /^(\d{1,2}):(\d{2})/.exec(this.value), p = P(state.t);
                if (m) { setT(zoned(TZ(), p.y, p.m, p.d, +m[1], +m[2]), 'time'); }
            });
        }
        if ($('clock12')) { ['clock12', 'clock24'].forEach(function (id) { $(id).addEventListener('change', function () { state.h12 = $('clock12').checked; render('clock'); }); }); }
        if ($('nowBtn')) { $('nowBtn').addEventListener('click', function () { state.live = true; setT(Math.floor(Date.now() / MIN) * MIN, 'live'); }); }
        document.querySelectorAll('main [data-step]').forEach(function (b) { b.addEventListener('click', function () { setT(state.t + +b.getAttribute('data-step') * HOUR, 'time'); }); });   /* the −1 h and +1 h buttons */
        if ($('copyLink')) { $('copyLink').addEventListener('click', function () { copy(shareLink(), 'Link copied.'); }); }
        if ($('printBtn')) { $('printBtn').addEventListener('click', function () { window.print(); }); }
        if (SANDBOX) {
            document.querySelectorAll('[data-host-only]').forEach(function (el) { el.hidden = true; });
            if ($('shareNote') && pg.sandboxNote) { $('shareNote').textContent = pg.sandboxNote; }
        }

        var shared = SANDBOX ? null : fromQuery(), saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
        if (saved && (typeof saved !== 'object' || Array.isArray(saved))) { saved = null; }
        if (shared) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ } }
        state.loc = (shared && shared.loc) || (saved && cleanLoc(saved.loc)) || defaultLoc();
        state.h12 = !$('clock12') ? true : shared ? shared.h12 : !(saved && saved.h12 === false);   /* pages with no clock setting use the 12-hour clock */
        if (saved) { Object.keys(pg.prefs || {}).forEach(function (k) { S.prefs[k] = k in saved && typeof saved[k] === typeof pg.prefs[k] ? saved[k] : pg.prefs[k]; }); } else { S.prefs = JSON.parse(JSON.stringify(pg.prefs || {})); }
        if (shared && shared.prefs) { Object.keys(pg.prefs || {}).forEach(function (k) { if (k in shared.prefs && typeof shared.prefs[k] === typeof pg.prefs[k]) { S.prefs[k] = shared.prefs[k]; } }); }   /* settings from a shared link; each page checks their range */
        if ($('clock12')) { $('clock12').checked = state.h12; $('clock24').checked = !state.h12; }
        if (shared && shared.date) { state.t = zoned(state.loc.tz, shared.date[0], shared.date[1], shared.date[2], shared.time[0], shared.time[1]); state.live = false; }
        else if (saved && saved.live === false && isFinite(saved.t) && Date.now() - saved.at < 3 * HOUR) { state.t = saved.t; state.live = false; }
        else { state.t = Math.floor(Date.now() / MIN) * MIN; state.live = true; }
        if (pg.init) { pg.init(); }

        var main = $('main'), lastW = 0;
        if (window.ResizeObserver) { new ResizeObserver(function () { if (main.clientWidth !== lastW) { lastW = main.clientWidth; S.epoch++; if (pg.onResize) { pg.onResize(); } } }).observe(main); }
        else { window.addEventListener('resize', function () { S.epoch++; if (pg.onResize) { pg.onResize(); } }); }
        if (window.MutationObserver) { new MutationObserver(function () { render('theme'); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] }); }
        setInterval(function () {
            renderClocks();
            if (state.live) { var now = Math.floor(Date.now() / MIN) * MIN; if (now !== state.t) { setT(now, 'live'); } }
        }, 15000);
        var barEl = $('calcBar');
        if ('IntersectionObserver' in window && pg.stage && barEl && !barEl.classList.contains('calc-bar-auto')) {   /* site.js runs the automatic bars */
            new IntersectionObserver(function (entries) { entries.forEach(function (e) { barEl.hidden = e.isIntersecting; }); }, { rootMargin: '0px 0px -10% 0px' }).observe(pg.stage);
        }
        render('start');
    };

    /* ── For pages without one place: the page object, host-only buttons, a top clock, and the sun from the short formula ── */
    S.usePage = function (pg) { page = pg; };
    S.hostOnly = function (note, text) {
        if (!SANDBOX) { return; }
        document.querySelectorAll('[data-host-only]').forEach(function (el) { el.hidden = true; });
        if (note && $(note) && text) { $(note).textContent = text; }
    };
    S.localClock = function (label) {
        var tz = 'UTC';
        try { tz = modernZone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'); } catch (e) { /* UTC */ }
        function tick() { if ($('topClock')) { $('topClock').textContent = (label || 'Local time') + ' ' + fTime(parts(tz, Date.now())); } }
        tick();
        setInterval(tick, 15000);
        return tz;
    };
    /* ── Lengths in metres or in feet and inches. Pages that use them keep a 'units' setting: 'm', 'ft', or '' for the browser's usual ── */
    S.units = function () { var u = S.prefs.units; if (u === 'm' || u === 'ft') { return u; } return /^en-US$/i.test(navigator.language || '') ? 'ft' : 'm'; };
    S.fLength = function (m, places) {
        if (!isFinite(m)) { return '\u221e'; }
        if (S.units() === 'm') { return m >= 1000 ? (m / 1000).toFixed(2) + '\u00a0km' : m >= 100 ? Math.round(m) + '\u00a0m' : m.toFixed(m >= 10 ? 1 : places === undefined ? 2 : places) + '\u00a0m'; }
        var inch = m / 0.0254;
        if (inch >= 5280 * 12) { return (inch / 63360).toFixed(2) + '\u00a0mi'; }
        var ft = Math.floor(inch / 12), r = Math.round(inch - ft * 12);
        if (r === 12) { ft++; r = 0; }
        return ft >= 100 ? Math.round(inch / 12).toLocaleString('en-US') + '\u00a0ft' : (ft ? ft + '\u00a0ft' + (r ? ' ' + r + '\u00a0in' : '') : r + '\u00a0in');
    };
    S.toInput = function (m) { return S.units() === 'ft' ? +(m / 0.3048).toFixed(2) : +m.toFixed(3); };   /* metres to the number shown in a box */
    S.fromInput = function (v) { return S.units() === 'ft' ? v * 0.3048 : v; };
    S.unitWord = function () { return S.units() === 'ft' ? 'ft' : 'm'; };
    S.unitSwitch = function (onChange) {                          /* the Metres / Feet and inches toggle: ids unitM and unitFt, and .unit-word labels */
        function sync() { var u = S.units(); $('unitM').checked = u === 'm'; $('unitFt').checked = u === 'ft'; document.querySelectorAll('.unit-word').forEach(function (el) { el.textContent = S.unitWord(); }); }
        ['unitM', 'unitFt'].forEach(function (id) { $(id).addEventListener('change', function () { S.prefs.units = $('unitFt').checked ? 'ft' : 'm'; sync(); S.save(); onChange(); }); });
        return sync;
    };
    /* ── Fonts: three built into every browser and PDF reader, and more from Google Fonts (font-<id>.js), loaded when chosen ── */
    S.FONTCSS = { helvetica: 'Helvetica, Arial, sans-serif', times: '"Times New Roman", Times, serif', courier: '"Courier New", Courier, monospace' };   /* built into the PDF maker too */
    S.FONT_BUILTIN = { helvetica: 1, times: 1, courier: 1 };
    /* Device fonts: the closest font each device already has, so nothing is downloaded. From Modern Font Stacks (public domain). Screen only: a PDF needs the font file */
    S.FONT_DEVICE = {
        'dev-rounded': ['Rounded', 'ui-rounded, "Hiragino Maru Gothic ProN", Quicksand, Comfortaa, Manjari, "Arial Rounded MT", "Arial Rounded MT Bold", Calibri, source-sans-pro, sans-serif'],
        'dev-industrial': ['Industrial', 'Bahnschrift, "DIN Alternate", "Franklin Gothic Medium", "Nimbus Sans Narrow", sans-serif-condensed, sans-serif'],
        'dev-oldstyle': ['Old style serif', '"Iowan Old Style", "Palatino Linotype", "URW Palladio L", P052, serif'],
        'dev-didone': ['Didone, elegant serif', 'Didot, "Bodoni MT", "Noto Serif Display", "URW Palladio L", P052, Sylfaen, serif'],
        'dev-humanist': ['Humanist sans', 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", source-sans-pro, sans-serif'],
        'dev-geometric': ['Geometric sans', 'Avenir, Montserrat, Corbel, "URW Gothic", source-sans-pro, sans-serif'],
        'dev-mono': ['Monospace', 'ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas, "DejaVu Sans Mono", monospace'],
        'dev-hand': ['Handwritten', '"Segoe Print", "Bradley Hand", Chilanka, TSCu_Comic, casual, cursive']
    };
    Object.keys(S.FONT_DEVICE).forEach(function (k) { S.FONTCSS[k] = S.FONT_DEVICE[k][1]; });
    var fontWait = {}, fontShown = {};
    S.loadFont = function (id) {                                  /* resolves once the font file has arrived */
        if (S.FONT_BUILTIN[id] || (window.SS_FONTS && window.SS_FONTS[id])) { return Promise.resolve(); }
        if (!fontWait[id]) {
            fontWait[id] = new Promise(function (ok, fail) {
                var sc = document.createElement('script');
                sc.src = ver('font-' + id + '.js');
                sc.onload = function () { if (window.SS_FONTS && window.SS_FONTS[id]) { ok(); } else { fail(); } };
                sc.onerror = function () { delete fontWait[id]; fail(); };
                document.head.appendChild(sc);
            });
        }
        return fontWait[id];
    };
    var libWait = {};
    S.loadScript = function (name, ready) {                       /* a script fetched only when it is needed */
        if (ready()) { return Promise.resolve(); }
        if (!libWait[name]) {
            libWait[name] = new Promise(function (ok, fail) {
                var sc = document.createElement('script');
                sc.src = ver(name);
                sc.onload = function () { if (ready()) { ok(); } else { fail(); } };
                sc.onerror = function () { delete libWait[name]; fail(); };
                document.head.appendChild(sc);
            });
        }
        return libWait[name];
    };
    S.loadPdf = function () { return S.loadScript('jspdf.min.js', function () { return !!(window.jspdf && window.jspdf.jsPDF); }); };   /* the PDF maker, only when someone asks for a PDF */
    S.pdfFail = function () { S.toast('The PDF maker did not load. Check the connection and try again.'); };
    function fontBytes(b64) { var bin = atob(b64), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) { out[i] = bin.charCodeAt(i); } return out.buffer; }
    S.useFont = function (id, fallback) {                         /* resolves to a CSS font-family for the font, loading it for the page first */
        if (S.FONT_BUILTIN[id] || S.FONT_DEVICE[id]) { return Promise.resolve(S.FONTCSS[id]); }
        return S.loadFont(id).then(function () {
            var f = window.SS_FONTS[id], fam = 'SS ' + f.name;
            if (!fontShown[id] && window.FontFace && document.fonts) {
                fontShown[id] = 1;
                [['normal', '400'], ['bold', '700']].forEach(function (w) { var ff = new FontFace(fam, fontBytes(f[w[0]]), { weight: w[1] }); document.fonts.add(ff); ff.load().catch(function () { /* the fallback font stays */ }); });
            }
            return '"' + fam + '", ' + (fallback || S.FONTCSS.helvetica);
        });
    };
    S.zoneCorr = function (t) {                                  /* minutes the clock runs ahead of local mean time at the place: within 12 hours either way, so a place such as
                                                                    Kiritimati (UTC+14, 157° W) gives +30 minutes and not a day and 30 minutes */
        var c = offset(TZ(), t) - state.loc.lon * 4;
        return ((c % 1440) + 2160) % 1440 - 720;
    };
    S.meanNoon = function (y, m, d) {                            /* the moment of local mean noon on a calendar date at the place */
        var civil = zoned(TZ(), y, m, d, 12, 0);
        return civil + S.zoneCorr(civil) * MIN;
    };
    S.sunAltAz = function (lat, lon, ms) {                       /* degrees, azimuth from north */
        var s = sunLP(ms), phi = lat * RAD, d = s.dec * RAD, H = (((lon - s.lon) % 360 + 540) % 360 - 180) * RAD;
        var alt = Math.asin(clamp(Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H), -1, 1));
        var az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(phi) - Math.cos(d) * Math.sin(phi) * Math.cos(H));
        return { alt: alt / RAD, az: ((az / RAD) + 360) % 360 };
    };

    /* the shared toolkit, for the page scripts */
    var api = {
        compassSvg: compassSvg,
        modernZone: modernZone, sameZone: sameZone,
        esc: esc, norm: norm, pad: pad, UTC: UTC, clamp: clamp, css: css, font: font, CITIES: CITIES, parts: parts, offset: offset, zoned: zoned, abbr: abbr, transitions: transitions,
        TZ: TZ, P: P, fTime: fTime, fHour: fHour, sameDate: sameDate, tm: tm, fDay: fDay, fDayY: fDayY, fDayLong: fDayLong, fWhen: fWhen, fOff: fOff, zoneText: zoneText, zoneAbbr: zoneAbbr,
        dir: dir, deg: deg, upDown: upDown, fLatLon: fLatLon, fLen: fLen, fHms: fHms, fDiff: fDiff, fChange: fChange, fMS: fMS, fKm: fKm, fMag: fMag, pct: pct, shift: shift,
        AT: AT, MS: MS, pos: pos, seen: seen, altSpans: altSpans, goldenHours: goldenHours, crossings: crossings, bounds: bounds, ymd: ymd, monthDays: monthDays, memo: memo, gmemo: gmemo, sunDay: sunDay, bandOf: bandOf, periods: periods,
        quarters: quarters, qUniq: qUniq, solarSeen: solarSeen, qBetween: qBetween, phaseName: phaseName, moonDay: moonDay, moonNow: moonNow, parallactic: parallactic, sepPa: sepPa, sunLP: sunLP,
        seasonsAfter: seasonsAfter, seasonName: seasonName, cur: cur, weekStart: weekStart, daySamples: daySamples,
        prep: prep, label: label, placeLabels: placeLabels, dirVec: dirVec, drawMoon: drawMoon, paintMoon: paintMoon, moonURL: moonURL, simpleLimb: simpleLimb, svgMoon: svgMoon, tipAt: tipAt, DayChart: DayChart, dial: dial,
        toast: toast, copy: copy, saveFile: saveFile, stem: stem, shareLink: shareLink, ics: ics, csv: csv, hm: hm, saveImage: saveImage, fullscreen: fullscreen, fitSquare: fitSquare,
        bar: bar, render: render, setT: setT, setPlace: setPlace, citySearch: citySearch, fromCity: fromCity, fromZone: fromZone, zoneList: zoneList, validZone: validZone, cleanLoc: cleanLoc, plannerLocs: plannerLocs, moveTo: moveTo, moveDays: moveDays, moveMonths: moveMonths, daySlider: daySlider, save: save,
        obs: function () { return obs; }
    };
    Object.keys(api).forEach(function (k) { S[k] = api[k]; });
    S.lightFigures = lightFigures;
    lightFigures();
})();
