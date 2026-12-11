/* Close views of the planets: vectors, a planet's place and tilt in our sky, and globes with cloud bands drawn in SVG.
   Used by the Jupiter's Moons and Saturn's Rings pages. Positions: Astronomy Engine, J2000 equator frame. */
window.PlanetView = function (S) {
    'use strict';
    var A = S.A, RAD = S.RAD, AT = S.AT, AU_KM = S.AU, LIGHT_S = 499.004784;
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function unit(a) { var l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
    function radec(ra, dec) { var a = ra * RAD, d = dec * RAD; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; }
    var POLE = { Jupiter: radec(268.056595, 64.495303), Saturn: radec(40.589, 83.537) };   /* north poles, IAU values */
    function view(body, ms, quick) {                              /* a planet in our sky: its direction, the sky's north and east there, the turn for "up is overhead", the tilt of its pole and the sun's direction */
        var at = AT(ms), V = A.GeoVector(body, at, true), dist = V.Length(), n = [V.x / dist, V.y / dist, V.z / dist], pole = POLE[body];
        var e = unit([-n[1], n[0], 0]), no = cross(n, e), lt = dist * LIGHT_S * 1000;
        var H = A.HelioVector(body, AT(ms - lt)), hs = H.Length(), s = [-H.x / hs, -H.y / hs, -H.z / hs];
        var rot = 0, hor = quick ? null : S.pos(body, ms), eye = !quick && S.prefs.jmView !== 'north';   /* up is overhead turns smoothly through the day, also while the planet is below the horizon */
        if (eye) { var eq = A.EquatorFromVector(V); rot = S.parallactic({ ra: eq.ra, dec: eq.dec }, at); }
        var o = { n: n, e: e, no: no, dist: dist, lt: lt, s: s, pole: pole, rot: rot, eye: eye, B: Math.asin(-dot(pole, n)) / RAD, Bsun: Math.asin(dot(pole, s)) / RAD, hor: hor };
        o.xy = function (d) { var dE = dot(d, e), dN = dot(d, no), c = Math.cos(rot), sn = Math.sin(rot); return [-dE * c + dN * sn, dE * sn + dN * c]; };   /* screen right and up */
        var pp = o.xy(pole);
        o.poleAng = Math.atan2(pp[0], pp[1]) / RAD;               /* the turn of the planet's north pole from screen up, clockwise */
        return o;
    }
    /* A globe seen from latitude B, in units of its equator radius, north up. Bands are painted as caps from the equator outwards */
    function capPath(phi, side, B, flat) {
        var b = 1 - flat, beta = Math.atan(b * Math.tan(phi * RAD)), sB = Math.sin(B * RAD), cB = Math.cos(B * RAD), pts = [], vis = [];
        for (var i = 0; i < 72; i++) {
            var l = i * 5 * RAD;
            pts.push([Math.cos(beta) * Math.cos(l), -(b * Math.sin(beta) * cB - Math.cos(beta) * Math.sin(l) * sB)]);
            vis.push(b * Math.sin(beta) * sB + Math.cos(beta) * Math.sin(l) * cB >= 0);
        }
        function f(p) { return p[0].toFixed(4) + ' ' + p[1].toFixed(4); }
        var nv = vis.filter(Boolean).length;
        if (nv === 72) { return 'M' + pts.map(f).join('L') + 'Z'; }
        if (!nv) { return (side > 0 ? B > phi : B < phi) ? 'M-3 -3H3V3H-3Z' : ''; }
        var s0 = 0;
        while (!(vis[s0] && !vis[(s0 + 71) % 72])) { s0++; }
        var run = [];
        for (var j = 0; j < 72 && vis[(s0 + j) % 72]; j++) { run.push(pts[(s0 + j) % 72]); }
        var a = run[0], z = run[run.length - 1], far = -3 * side;
        return 'M' + run.map(f).join('L') + 'L' + (z[0] < 0 ? -3 : 3) + ' ' + z[1].toFixed(4) + 'L' + (z[0] < 0 ? -3 : 3) + ' ' + far + 'L' + (a[0] < 0 ? -3 : 3) + ' ' + far + 'L' + (a[0] < 0 ? -3 : 3) + ' ' + a[1].toFixed(4) + 'Z';
    }
    function globe(id, k, B, flat, base, north, south) {          /* an oblate globe with cloud bands and a darker edge, in a group already turned and scaled */
        var ry = Math.sqrt(Math.pow(Math.sin(B * RAD), 2) + Math.pow((1 - flat) * Math.cos(B * RAD), 2));
        var o = '<defs><clipPath id="' + id + 'c"><ellipse cx="0" cy="0" rx="1" ry="' + ry.toFixed(4) + '"/></clipPath>' +
            '<radialGradient id="' + id + 'g" cx="0.5" cy="0.5" r="0.5"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="0.9" stop-color="#1a0f05" stop-opacity="0.28"/><stop offset="1" stop-color="#1a0f05" stop-opacity="0.55"/></radialGradient></defs>';
        o += '<g clip-path="url(#' + id + 'c)"><rect x="-1.1" y="-1.1" width="2.2" height="2.2" fill="' + base + '"/>';
        north.forEach(function (c) { var d = capPath(c[0], 1, B, flat); if (d) { o += '<path d="' + d + '" fill="' + c[1] + '"/>'; } });
        south.forEach(function (c) { var d = capPath(c[0], -1, B, flat); if (d) { o += '<path d="' + d + '" fill="' + c[1] + '"/>'; } });
        o += '<ellipse cx="0" cy="0" rx="1" ry="' + ry.toFixed(4) + '" fill="url(#' + id + 'g)"/></g>';
        o += '<ellipse cx="0" cy="0" rx="1" ry="' + ry.toFixed(4) + '" fill="none" stroke="#3b2a17" stroke-opacity="0.5" stroke-width="' + (0.8 / k).toFixed(4) + '"/>';
        return { svg: o, ry: ry };
    }
    function scaleBar(px1, W, H) {                                /* a bar of a round number of arcseconds, px1 pixels for each arcsecond */
        var opts = [5, 10, 20, 30, 60, 120, 300, 600, 1200], as = opts.filter(function (a) { return a * px1 >= 40 && a * px1 <= 170; })[0] || 60, w = as * px1;
        var x1 = W - 16, x0 = x1 - w, y = H - 16, lab = as >= 60 ? as / 60 + '′' : as + '″';
        return '<line x1="' + x0.toFixed(1) + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" class="jm-scale"/><line x1="' + x0.toFixed(1) + '" y1="' + (y - 4) + '" x2="' + x0.toFixed(1) + '" y2="' + (y + 4) + '" class="jm-scale"/>' +
            '<line x1="' + x1 + '" y1="' + (y - 4) + '" x2="' + x1 + '" y2="' + (y + 4) + '" class="jm-scale"/><text x="' + ((x0 + x1) / 2).toFixed(1) + '" y="' + (y - 7) + '" text-anchor="middle" class="jm-t jm-dim">' + lab + '</text>';
    }
    function compass(v, x, y, id) {                               /* north and east on the sky at this spot */
        var o = '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#868e96"/></marker></defs><circle cx="' + x + '" cy="' + y + '" r="2" fill="#868e96"/>', L = 22;
        [[v.xy([v.no[0], v.no[1], v.no[2]]), 'N'], [v.xy([v.e[0], v.e[1], v.e[2]]), 'E']].forEach(function (a) {
            var dx = a[0][0] * L, dy = -a[0][1] * L;
            o += '<line x1="' + x + '" y1="' + y + '" x2="' + (x + dx).toFixed(1) + '" y2="' + (y + dy).toFixed(1) + '" class="jm-axis" marker-end="url(#' + id + ')"/><text x="' + (x + dx * 1.45).toFixed(1) + '" y="' + (y + dy * 1.45 + 4).toFixed(1) + '" text-anchor="middle" class="jm-t jm-dim">' + a[1] + '</text>';
        });
        return o;
    }
    function viewNote(v, body) {
        var how = v.eye ? 'Up is overhead, as you would see it from here. ' : 'North up, east left, as on a star map. ';
        return how + (v.hor.alt > 0 ? body + ' is ' + S.deg(v.hor.alt, 0) + ' up in the ' + S.dir(v.hor.az).replace(/^\d+°\s/, '') + '.' : body + ' is below the horizon at this time.');
    }
    function viewTag(v) { return v.eye ? 'Up is overhead' : 'North up, east left'; }
    function fPeriod(d) { var h = Math.round(d * 24), dd = Math.floor(h / 24); return dd + ' d ' + (h - dd * 24) + ' h'; }

    return { dot: dot, cross: cross, unit: unit, radec: radec, POLE: POLE, view: view, capPath: capPath, globe: globe, scaleBar: scaleBar, compass: compass, viewNote: viewNote, viewTag: viewTag, fPeriod: fPeriod, AU_KM: AU_KM, LIGHT_S: LIGHT_S };
};
