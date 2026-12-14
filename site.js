/* site.js – mobile sidebar, sidebar menu toggles and scrollspy */
(function () {
    var sidebar = document.getElementById('sidebar');
    var sidebarToggle = document.getElementById('sidebarToggle');
    var sidebarClose = document.getElementById('sidebarClose');
    var backdrop = document.getElementById('sidebarBackdrop');
    var main = document.getElementById('main');
    var topbar = document.querySelector('.topbar');
    var mobileQuery = window.matchMedia('(max-width: 991.98px)');

    /* ── Mobile sidebar (off-canvas below 992px) ── */
    function setSidebar(open, returnFocus) {
        if (!sidebar) { return; }
        sidebar.classList.toggle('open', open);
        document.body.classList.toggle('sidebar-open', open);
        if (sidebarToggle) { sidebarToggle.setAttribute('aria-expanded', open ? 'true' : 'false'); }
        if (backdrop) { backdrop.hidden = !open; }
        if (main) { main.inert = open; }
        if (open) {
            sidebar.focus();
        } else if (returnFocus && sidebarToggle) {
            sidebarToggle.focus();
        }
    }

    if (sidebar) {
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', function () { setSidebar(!sidebar.classList.contains('open')); });
        }
        if (sidebarClose) {
            sidebarClose.addEventListener('click', function () { setSidebar(false, true); });
        }
        if (backdrop) {
            backdrop.addEventListener('click', function () { setSidebar(false, true); });
        }
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && sidebar.classList.contains('open')) { setSidebar(false, true); }
        });
        /* Tapping a link closes the panel on small screens */
        sidebar.addEventListener('click', function (e) {
            if (mobileQuery.matches && e.target.closest('.toc a, .chapter-menu a, .sidebar-title')) { setSidebar(false); }
        });
        /* Rotating or resizing up to desktop width resets the panel */
        var onBreakpoint = function (e) { if (!e.matches) { setSidebar(false); } };
        if (mobileQuery.addEventListener) {
            mobileQuery.addEventListener('change', onBreakpoint);
        } else if (mobileQuery.addListener) {
            mobileQuery.addListener(onBreakpoint);
        }
    }

    /* ── Sidebar menu toggles: each starts as its button's aria-expanded says, and a change is remembered ── */
    document.querySelectorAll('.chapter-toggle[aria-controls]').forEach(function (btn) {
        var list = document.getElementById(btn.getAttribute('aria-controls'));
        if (!list) { return; }
        var key = 'site.menu2.' + list.id;
        var setMenu = function (open) {
            list.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        var savedState = null;
        try { savedState = localStorage.getItem(key); } catch (e) { /* storage unavailable: use the default */ }
        setMenu(savedState ? savedState === 'open' : btn.getAttribute('aria-expanded') === 'true');
        btn.addEventListener('click', function () {
            var open = !list.classList.contains('open');
            setMenu(open);
            try { localStorage.setItem(key, open ? 'open' : 'closed'); } catch (e) { /* ignore */ }
        });
    });

    /* ── The / key goes to the calculator search box, as on many sites. Not while typing in a box or in full screen ── */
    document.addEventListener('keydown', function (e) {
        if (e.key !== '/' || e.defaultPrevented) { return; }
        var altGr = e.getModifierState && e.getModifierState('AltGraph');
        if (!altGr && (e.ctrlKey || e.metaKey || e.altKey)) { return; }
        var el = e.target, tag = el && el.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) { return; }
        if (document.fullscreenElement || document.webkitFullscreenElement || document.querySelector('.sm-full')) { return; }
        var box = document.getElementById('menuSearch');
        if (!box) { return; }
        e.preventDefault();
        if (mobileQuery.matches && sidebar && !sidebar.classList.contains('open')) { setSidebar(true); }
        var btn = document.getElementById('calcMenuBtn');
        if (btn && btn.getAttribute('aria-expanded') !== 'true') { btn.click(); }
        box.focus();
        box.select();
    });

    /* ── Scrollspy ── */
    var sections = document.querySelectorAll('main section[id]');
    var tocLinks = document.querySelectorAll('.sidebar .toc a');
    if (sections.length && tocLinks.length) {
        var ticking = false;

        /* A clicked entry stays highlighted until the reader scrolls the page themselves.
           This covers headings near the end that cannot be scrolled up to the top of the window. */
        var lockedTarget = null;
        var lockSettled = false;
        var settleTimer = null;

        var isTocTarget = function (id) {
            for (var i = 0; i < tocLinks.length; i++) {
                if (tocLinks[i].getAttribute('href') === '#' + id) { return true; }
            }
            return false;
        };
        var setActive = function (id) {
            tocLinks.forEach(function (link) {
                var match = link.getAttribute('href') === '#' + id;
                link.classList.toggle('active', match);
                if (match) { link.setAttribute('aria-current', 'location'); } else { link.removeAttribute('aria-current'); }
            });
        };
        /* Allow for the sticky mobile top bar; must exceed the CSS scroll-margin-top */
        var spyOffset = function () { return 40 + (topbar ? topbar.offsetHeight : 0); };
        var updateActive = function () {
            ticking = false;
            if (lockedTarget !== null) { setActive(lockedTarget); return; }
            var current = '';
            if ((window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 2)) {
                current = sections[sections.length - 1].id;
            } else {
                var offset = spyOffset();
                sections.forEach(function (s) { if (s.getBoundingClientRect().top <= offset) { current = s.id; } });
            }
            setActive(current || sections[0].id);
        };
        var requestUpdate = function () {
            if (!ticking) { ticking = true; window.requestAnimationFrame(updateActive); }
        };
        var settleAfter = function (ms) {
            clearTimeout(settleTimer);
            settleTimer = setTimeout(function () { lockSettled = true; }, ms);
        };
        var lockTo = function (id) {
            lockedTarget = id;
            lockSettled = false;
            settleAfter(300); /* if the page cannot move, there are no scroll events to wait for */
            setActive(id);
        };
        var releaseLock = function () {
            if (lockedTarget === null) { return; }
            lockedTarget = null;
            clearTimeout(settleTimer);
            requestUpdate();
        };

        tocLinks.forEach(function (link) {
            link.addEventListener('click', function () { lockTo(link.getAttribute('href').substring(1)); });
        });
        window.addEventListener('hashchange', function () {
            var id = decodeURIComponent(location.hash.substring(1));
            if (id && isTocTarget(id)) { lockTo(id); }
        });
        window.addEventListener('scroll', function () {
            if (lockedTarget !== null) {
                if (lockSettled) { releaseLock(); } else { settleAfter(150); }
                return;
            }
            requestUpdate();
        }, { passive: true });

        /* Wheel, touch-drag or keyboard scrolling of the page releases the highlight at once;
           scrolling inside the sidebar's own list does not */
        var onReaderScroll = function (e) {
            if (sidebar && sidebar.contains(e.target)) { return; }
            releaseLock();
        };
        window.addEventListener('wheel', onReaderScroll, { passive: true });
        window.addEventListener('touchmove', onReaderScroll, { passive: true });
        document.addEventListener('keydown', function (e) {
            if (/^(PageUp|PageDown|Home|End)$/.test(e.key) && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { releaseLock(); }
        });
        window.addEventListener('resize', requestUpdate);

        var initialId = decodeURIComponent(location.hash.substring(1));
        if (initialId && isTocTarget(initialId)) { lockTo(initialId); } else { updateActive(); }
    }
})();

/* ── Result bar on phones and tablets: a one-line summary of the page's main result while it is off screen ── */
(function () {
    var bar = document.getElementById('calcBar');
    if (!bar || !bar.classList.contains('calc-bar-auto')) { return; }
    var link = bar.querySelector('a'), target = document.getElementById((link.getAttribute('href') || '').slice(1));
    var sel = bar.getAttribute('data-source'), srcs = sel ? sel.split('+').map(function (x) { return document.querySelector(x); }).filter(Boolean) : [], src = srcs[0] || (target && (target.querySelector('.sm-facts') || target.querySelector('.dc-answer') || target.querySelector('[aria-live]')));
    var place = document.getElementById('barPlace'), value = document.getElementById('barValue'), from = document.getElementById('placeName');
    if (!target || !src || !place || !value) { bar.parentNode.removeChild(bar); return; }
    value.removeAttribute('role');                                   /* the summary changes often, so it is not announced */
    function clean(t) { return (t || '').replace(/\s+/g, ' ').trim(); }
    function cellText(c) {                                         /* a table cell without its small print */
        var k = c.cloneNode(true);
        Array.prototype.forEach.call(k.querySelectorAll('.sm-sub, small, .small, .text-body-secondary'), function (x) { x.parentNode.removeChild(x); });
        return clean(k.textContent);
    }
    function summary() {
        if (srcs.length > 1) { return srcs.map(function (x) { return clean(x.innerText); }).filter(Boolean).join(' \u00b7 '); }
        if (src.classList.contains('dc-answer')) { return clean((src.firstElementChild || src).textContent); }
        if (src.classList.contains('sm-facts')) {                    /* the first two facts: label and value */
            return Array.prototype.slice.call(src.children, 0, 2).map(function (d) {
                var dt = d.querySelector('dt'), dd = d.querySelector('dd'), small = dd && dd.querySelector('small'), v = dd ? clean(dd.textContent.replace(small ? small.textContent : '', '')) : '';
                return v ? clean(dt ? dt.textContent : '') + ' ' + v : '';
            }).filter(Boolean).join(' \u00b7 ');
        }
        if (src.tagName === 'TABLE') { return Array.prototype.slice.call(src.querySelectorAll('tbody tr'), 0, 2).map(function (r) { return Array.prototype.slice.call(r.cells, 0, 2).map(cellText).join(' '); }).join(' \u00b7 '); }
        if (src.id === 'boardGrid') {
            return Array.prototype.slice.call(src.querySelectorAll('.wc-card'), 0, 4).map(function (c) {
                var n = c.querySelector('.wc-name'), t = c.querySelector('.wc-hm'), a = c.querySelector('.wc-ampm');
                return clean((n ? n.textContent : '') + ' ' + (t ? t.textContent : '') + (a ? ' ' + a.textContent : ''));
            }).join(' \u00b7 ');
        }
        return clean(src.innerText);
    }
    var last = 0, timer = 0;
    function update() {
        timer = 0; last = Date.now();
        var t = summary();
        value.textContent = t.length > 140 ? t.slice(0, 137) + '\u2026' : t;
        place.textContent = from ? clean(from.textContent) : '';
    }
    function soon() { if (!timer) { timer = setTimeout(update, Math.max(0, 250 - (Date.now() - last))); } }
    if (window.MutationObserver) {
        (srcs.length ? srcs : [src]).forEach(function (x) { new MutationObserver(soon).observe(x, { childList: true, subtree: true, characterData: true }); });
        if (from) { new MutationObserver(soon).observe(from, { childList: true, subtree: true, characterData: true }); }
    }
    update();
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) { entries.forEach(function (e) { bar.hidden = e.isIntersecting || !value.textContent; }); }, { rootMargin: '0px 0px -10% 0px' }).observe(target);
    }
})();

/* ── Long tables on phones: the first rows, with a button to show the rest ── */
(function () {
    var LIMIT = 6, MIN = 9;
    function rowsOf(t) { var out = []; Array.prototype.forEach.call(t.tBodies, function (b) { out = out.concat(Array.prototype.slice.call(b.rows)); }); return out; }
    function apply(t) {
        var rows = rowsOf(t), btn = t.smMoreBtn;
        if (rows.length < MIN) {
            t.classList.remove('sm-collapsed');
            rows.forEach(function (r) { r.classList.remove('sm-more'); });
            if (btn) { btn.hidden = true; }
            return;
        }
        rows.forEach(function (r, i) { r.classList.toggle('sm-more', i >= LIMIT); });
        if (!btn) {
            btn = t.smMoreBtn = document.createElement('button');
            btn.type = 'button'; btn.className = 'btn btn-outline-secondary mt-2 sm-more-btn d-print-none';
            var wrap = t.closest('.table-responsive') || t;
            wrap.parentNode.insertBefore(btn, wrap.nextSibling);
            btn.addEventListener('click', function () { t.smOpen = !t.smOpen; apply(t); if (!t.smOpen) { (t.closest('section') || t).scrollIntoView({ block: 'start' }); } });
        }
        btn.hidden = false;
        t.classList.toggle('sm-collapsed', !t.smOpen);
        btn.textContent = t.smOpen ? 'Show fewer rows' : 'Show all ' + rows.length + ' rows';
        btn.setAttribute('aria-expanded', t.smOpen ? 'true' : 'false');
    }
    function start() {
        Array.prototype.forEach.call(document.querySelectorAll('main table.sm-table, main table.dc-table'), function (t) {
            if (t.hasAttribute('data-all')) { return; }
            apply(t);
            if (window.MutationObserver) { new MutationObserver(function () { apply(t); }).observe(t, { childList: true }); }
        });
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();

/* ── Keys on date and time pages: left and right arrows change the day, T goes to today, N goes to now. No hint is shown ── */
(function () {
    var prev = document.getElementById('prevDay'), next = document.getElementById('nextDay'), today = document.getElementById('todayBtn'), now = document.getElementById('nowBtn');
    if (!prev && !next && !today && !now) { return; }
    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) { return; }
        var el = e.target, tag = el && el.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable) || document.body.classList.contains('sidebar-open')) { return; }
        var b = e.key === 'ArrowLeft' ? prev : e.key === 'ArrowRight' ? next : (e.key === 't' || e.key === 'T') ? today : (e.key === 'n' || e.key === 'N') ? now : null;
        if (b && !b.disabled && b.offsetParent !== null) { e.preventDefault(); b.click(); }
    });
})();

/* ── Ready mark: set once the page has loaded and drawn twice, so automated checks know when to look ── */
(function () {
    var done = false;
    function mark() { if (!done) { done = true; document.documentElement.setAttribute('data-ready', '1'); } }
    function after() { requestAnimationFrame(function () { requestAnimationFrame(mark); }); setTimeout(mark, 250); }
    if (document.readyState === 'complete') { after(); } else { window.addEventListener('load', after); }
})();
/* The offline copy: on the published site only, not in previews or files opened from disk */
(function () {
    'use strict';
    try { if (!('serviceWorker' in navigator) || window.SKY_SANDBOX || !/^https?:$/.test(location.protocol) || window.self !== window.top) { return; } } catch (e) { return; }
    window.addEventListener('load', function () { try { navigator.serviceWorker.register('sw.js').catch(function () { /* not available here */ }); } catch (e) { /* not allowed here */ } });
})();

/* ── A table or panel that scrolls sideways can take keyboard focus, so it can be scrolled without a mouse ── */
(function () {
    var timer;
    function mark() {
        Array.prototype.forEach.call(document.querySelectorAll('main .table-responsive'), function (w) {
            var over = w.scrollWidth > w.clientWidth + 1;
            if (over && !w.hasAttribute('tabindex')) {
                w.setAttribute('tabindex', '0'); w.smScroll = true;
                if (!w.hasAttribute('aria-label')) { var s = w.closest('section'), h = s && s.querySelector('h2'); w.setAttribute('role', 'region'); w.setAttribute('aria-label', (h ? h.textContent : 'Table') + ', scrolls sideways'); }
            } else if (!over && w.smScroll) { w.removeAttribute('tabindex'); w.smScroll = false; }
        });
    }
    function soon() { if (!timer) { timer = setTimeout(function () { timer = 0; mark(); }, 300); } }   /* at most about three times a second, even while a page keeps redrawing */
    function start() {
        soon();
        window.addEventListener('resize', soon);
        var main = document.querySelector('main');
        if (main && window.MutationObserver) { new MutationObserver(soon).observe(main, { childList: true, subtree: true }); }
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();

/* ── Phones: buttons that share a row are the same width, two to a line. If any label is too long for half the line,
   every button in that row takes a full line, so they still match ── */
(function () {
    var mq = window.matchMedia ? window.matchMedia('(max-width: 575.98px)') : null, SEL = 'main .d-flex.flex-wrap, main .d-flex.justify-content-end', queued = false;
    function fit() {
        queued = false;
        Array.prototype.forEach.call(document.querySelectorAll(SEL), function (row) {
            row.classList.remove('sm-btn-full');
            if (!mq || !mq.matches) { return; }
            var items = Array.prototype.filter.call(row.children, function (el) { return el.offsetParent && (el.matches('.btn:not(.btn-close)') || el.matches('.dropdown')); });
            if (items.length < 2) { return; }
            var long = items.some(function (el) { var b = el.matches('.dropdown') ? el.querySelector('.btn') : el; return b && b.scrollWidth > b.clientWidth + 1; });
            if (long) { row.classList.add('sm-btn-full'); }
        });
    }
    function later() { if (!queued) { queued = true; requestAnimationFrame(fit); } }
    function start() {
        fit();
        if (window.ResizeObserver) {                          /* buttons that appear or change later resize their row */
            var ro = new ResizeObserver(later);
            Array.prototype.forEach.call(document.querySelectorAll(SEL), function (row) { ro.observe(row); });
        }
        window.addEventListener('resize', later);
        window.addEventListener('load', later);
        if (document.fonts && document.fonts.ready) { document.fonts.ready.then(later); }
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
