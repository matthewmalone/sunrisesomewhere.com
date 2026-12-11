/* map.lib.js – the planner's world map for other pages: Miller cylindrical projection centred on 11 deg E,
   from 84 deg N to 58 deg S, with Natural Earth outlines (planner-data.js) already projected and drawn as paths. */
(function () {
    'use strict';
    var RAD = Math.PI / 180, LON0 = 11, PN = 84, PS = -58;
    function mY(phi) { return 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * phi)); }
    function mLat(y) { return 2.5 * Math.atan(Math.exp(0.8 * y)) - 0.625 * Math.PI; }
    var XU = Math.PI, YN = mY(PN * RAD), YS = mY(PS * RAD), LAND = null, BORDER = null;
    function outline(str, close) {
        var path = new Path2D();
        str.split(';').forEach(function (r) {
            var v = r.split(','), x = 0, y = 0;
            for (var i = 0; i + 1 < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; if (i) { path.lineTo(x, y); } else { path.moveTo(x, y); } }
            if (close) { path.closePath(); }
        });
        return path;
    }
    function view(W) { var k = W / (2 * XU); return { W: W, H: Math.round((YN - YS) * k), k: k, cx: W / 2 }; }
    function project(v, lon, lat) {
        var x = lon - LON0;
        x -= 360 * Math.round(x / 360);
        return [v.cx + x * RAD * v.k, (YN - mY(Math.max(PS, Math.min(PN, lat)) * RAD)) * v.k];
    }
    function rowLat(v, y) { return mLat(YN - y / v.k) / RAD; }
    function css(name, fallback) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; }
    function drawBase(c, v, dpr) {                               /* sea, graticule, land, borders and coast */
        if (!LAND && window.MP_LAND) { LAND = outline(MP_LAND, true); BORDER = outline(MP_BORDER, false); }
        c.save();
        c.fillStyle = css('--wm-ocean', '#d6e2ec');
        c.fillRect(0, 0, v.W, v.H);
        c.strokeStyle = css('--wm-grid', 'rgba(70, 90, 110, 0.14)');
        c.lineWidth = 0.8;
        c.beginPath();
        for (var lon = -180; lon < 180; lon += 30) { var x = Math.round(project(v, lon, 0)[0]) + 0.5; c.moveTo(x, 0); c.lineTo(x, v.H); }
        [-30, 0, 30, 60].forEach(function (lat) { var y = Math.round(project(v, 0, lat)[1]) + 0.5; c.moveTo(0, y); c.lineTo(v.W, y); });
        c.stroke();
        if (LAND) {
            var u = v.k / 1000;
            c.setTransform(dpr * u, 0, 0, dpr * u, dpr * v.cx, dpr * YN * v.k);
            c.fillStyle = css('--wm-land', '#f6f4ef');
            c.fill(LAND, 'evenodd');
            c.strokeStyle = css('--wm-border', '#cdd3d9');
            c.lineWidth = 0.6 / u;
            c.stroke(BORDER);
            c.strokeStyle = css('--wm-coast', '#9eabb8');
            c.lineWidth = 0.7 / u;
            c.stroke(LAND);
        }
        c.restore();
    }
    function drawGrid(c, v, img, nx, ny) {                       /* a latitude-longitude image laid over the map, resampled smoothly */
        if (!(v.W > 0) || !(v.H > 0)) { return; }
        var pw = Math.min(Math.round(v.W), nx * 2), ph = Math.max(2, Math.round(v.H * pw / v.W)), out = c.createImageData(pw, ph), o = out.data, d = img.data;
        for (var r = 0; r < ph; r++) {
            var lat = rowLat(v, (r + 0.5) * v.H / ph), fj = Math.max(0, Math.min(ny - 1.001, (PN - lat) / (PN - PS) * ny - 0.5)), j0 = Math.floor(fj), tj = fj - j0;
            for (var q = 0; q < pw; q++) {
                var fi = Math.max(0, Math.min(nx - 1.001, (q + 0.5) / pw * nx - 0.5)), i0 = Math.floor(fi), ti = fi - i0, k = (r * pw + q) * 4;
                var a = (j0 * nx + i0) * 4, b = a + 4, e = a + nx * 4, f = e + 4;
                for (var ch = 0; ch < 4; ch++) { o[k + ch] = (d[a + ch] * (1 - ti) + d[b + ch] * ti) * (1 - tj) + (d[e + ch] * (1 - ti) + d[f + ch] * ti) * tj; }
            }
        }
        var src = document.createElement('canvas');
        src.width = pw;
        src.height = ph;
        src.getContext('2d').putImageData(out, 0, 0);
        c.save();
        c.imageSmoothingEnabled = true;
        c.drawImage(src, 0, 0, v.W, v.H);
        c.restore();
    }
    function cells(nx, ny) {                                     /* unit vectors to the centre of each cell, west to east from the map's left edge */
        var out = new Float32Array(nx * ny * 3), o = 0;
        for (var j = 0; j < ny; j++) {
            var lat = (PN - (j + 0.5) * (PN - PS) / ny) * RAD, cl = Math.cos(lat), sl = Math.sin(lat);
            for (var i = 0; i < nx; i++, o += 3) { var lon = (LON0 - 180 + (i + 0.5) * 360 / nx) * RAD; out[o] = cl * Math.cos(lon); out[o + 1] = cl * Math.sin(lon); out[o + 2] = sl; }
        }
        return out;
    }
    function rawXY(v, lon, lat) {                                /* no wrap or clamp: for shapes that run past the map's edge */
        return [v.cx + (lon - LON0) * RAD * v.k, (YN - mY(Math.max(-89.5, Math.min(89.5, lat)) * RAD)) * v.k];
    }
    function gridXY(v, nx, ny, fi, fj) { return rawXY(v, LON0 - 180 + (fi + 0.5) * 360 / nx, PN - (fj + 0.5) * (PN - PS) / ny); }
    /* Marching squares: closed rings where a grid crosses a level, in grid units. The grid is padded with one more cell
       on each side and then a ring of zeros, so every ring closes just outside the map and can be filled. The extra cell
       wraps round from the other side of the map (east meets west), and above and below it carries the slope of the last
       two rows on, so a line crossing the map's edge keeps its direction to the edge instead of turning straight down. */
    function contours(f, nx, ny, L) {
        var W = nx + 4, H = ny + 4, g = new Float32Array(W * H), pts = {}, segs = [], i, j;
        function cellAt(gi, gj) {
            gi = ((gi % nx) + nx) % nx;
            if (gj < 0) { return ny > 1 ? 2 * f[gi] - f[nx + gi] : f[gi]; }
            if (gj > ny - 1) { return ny > 1 ? 2 * f[(ny - 1) * nx + gi] - f[(ny - 2) * nx + gi] : f[gi]; }
            return f[gj * nx + gi];
        }
        for (j = 0; j < H; j++) {
            for (i = 0; i < W; i++) {
                g[j * W + i] = i >= 1 && i <= W - 2 && j >= 1 && j <= H - 2 ? cellAt(i - 2, j - 2) : 0;
            }
        }
        function pt(i, j, dir) {                                 /* dir 0: the edge to the right of (i, j), 1: the edge below it */
            var k = (j * W + i) * 2 + dir;
            if (!(k in pts)) {
                var a = g[j * W + i], b = dir ? g[(j + 1) * W + i] : g[j * W + i + 1], t = b === a ? 0.5 : (L - a) / (b - a);
                pts[k] = dir ? [i - 2, j + t - 2, i - 2, j - 2, i - 2, j - 1] : [i + t - 2, j - 2, i - 2, j - 2, i - 1, j - 2];   /* the point, then the grid edge it lies on */
            }
            return k;
        }
        for (j = 0; j < H - 1; j++) {
            for (i = 0; i < W - 1; i++) {
                var a = g[j * W + i], b = g[j * W + i + 1], c = g[(j + 1) * W + i + 1], d = g[(j + 1) * W + i];
                var idx = (a >= L ? 8 : 0) | (b >= L ? 4 : 0) | (c >= L ? 2 : 0) | (d >= L ? 1 : 0);
                if (idx === 0 || idx === 15) { continue; }
                var T = pt(i, j, 0), R = pt(i + 1, j, 1), B = pt(i, j + 1, 0), Lf = pt(i, j, 1), mid = (a + b + c + d) / 4 >= L;
                switch (idx) {
                case 1: case 14: segs.push([Lf, B]); break;
                case 2: case 13: segs.push([B, R]); break;
                case 3: case 12: segs.push([Lf, R]); break;
                case 4: case 11: segs.push([T, R]); break;
                case 6: case 9: segs.push([T, B]); break;
                case 7: case 8: segs.push([Lf, T]); break;
                case 5: if (mid) { segs.push([Lf, T], [B, R]); } else { segs.push([Lf, B], [T, R]); } break;
                case 10: if (mid) { segs.push([T, R], [Lf, B]); } else { segs.push([Lf, T], [B, R]); } break;
                }
            }
        }
        var at = {}, used = new Uint8Array(segs.length), rings = [];
        segs.forEach(function (sg, n) { (at[sg[0]] = at[sg[0]] || []).push(n); (at[sg[1]] = at[sg[1]] || []).push(n); });
        for (var n0 = 0; n0 < segs.length; n0++) {
            if (used[n0]) { continue; }
            used[n0] = 1;
            var ring = [pts[segs[n0][0]]], start = segs[n0][0], cur = segs[n0][1], guard = 0;
            while (cur !== start && guard++ < 200000) {
                ring.push(pts[cur]);
                var next = -1, list = at[cur];
                for (var q = 0; q < list.length; q++) { if (!used[list[q]]) { next = list[q]; break; } }
                if (next < 0) { break; }
                used[next] = 1;
                cur = segs[next][0] === cur ? segs[next][1] : segs[next][0];
            }
            if (ring.length > 2) { rings.push(ring); }
        }
        return rings;
    }
    function ringPath(c, v, nx, ny, rings) {                    /* rings in grid units, as one canvas path */
        c.beginPath();
        rings.forEach(function (r) {
            r.forEach(function (p, k) { var xy = gridXY(v, nx, ny, p[0], p[1]); if (k) { c.lineTo(xy[0], xy[1]); } else { c.moveTo(xy[0], xy[1]); } });
            c.closePath();
        });
    }
    function ringStroke(c, v, nx, ny, rings) {                  /* the outline only: the parts that close the rings outside the grid are left out */
        var e = 1e-6;                                           /* lines run on into the padding cell, past the map's edge, so they reach it */
        function inside(p) { return p[0] >= -1 - e && p[0] <= nx + e && p[1] >= -1 - e && p[1] <= ny + e; }
        c.beginPath();
        rings.forEach(function (r) {
            var pen = false;
            for (var k = 0; k <= r.length; k++) {
                var p = r[k % r.length], q = r[(k + 1) % r.length];
                if (k === r.length) { break; }
                if (inside(p) && inside(q)) {
                    var a = gridXY(v, nx, ny, p[0], p[1]), b = gridXY(v, nx, ny, q[0], q[1]);
                    if (!pen) { c.moveTo(a[0], a[1]); pen = true; }
                    c.lineTo(b[0], b[1]);
                } else { pen = false; }
            }
        });
    }
    function smooth(rings, passes) {                             /* Chaikin corner cutting, for closed rings */
        return rings.map(function (r) {
            for (var n = 0; n < passes; n++) {
                var out = [];
                for (var k = 0; k < r.length; k++) {
                    var a = r[k], b = r[(k + 1) % r.length];
                    out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
                }
                r = out;
            }
            return r;
        });
    }
    window.WMAP = { view: view, project: project, rawXY: rawXY, gridXY: gridXY, contours: contours, ringPath: ringPath, ringStroke: ringStroke, smooth: smooth, rowLat: rowLat, drawBase: drawBase, drawGrid: drawGrid, cells: cells, aspect: (YN - YS) / (2 * XU), PN: PN, PS: PS, LON0: LON0 };
})();
