/* ============================================================
   TOS Resources — Shared site script

   Owns:
   1. Mobile nav drawer (hamburger, focus trap, on-this-page)
   2. data-mobile-only <details>: auto-opens on desktop so
      badge legends, explainers, etc. are always visible ≥900px
   3. Literature filter bottom sheet (mobile only)

   Loaded with `defer` so the DOM is ready when this runs.
   ============================================================ */
(function () {
    var toggle = document.querySelector('.nav-toggle');
    var drawer = document.querySelector('.drawer');
    var backdrop = document.querySelector('.drawer-backdrop');
    var closeBtn = document.querySelector('.drawer-close');

    if (!toggle || !drawer || !backdrop) {
        return;
    }

    var body = document.body;
    var lastFocus = null;

    function focusableElements() {
        return drawer.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
    }

    function openDrawer() {
        lastFocus = document.activeElement;
        body.classList.add('drawer-open');
        toggle.setAttribute('aria-expanded', 'true');
        drawer.setAttribute('aria-hidden', 'false');
        var first = focusableElements()[0];
        if (first) {
            window.setTimeout(function () { first.focus(); }, 50);
        }
    }

    function closeDrawer() {
        body.classList.remove('drawer-open');
        toggle.setAttribute('aria-expanded', 'false');
        drawer.setAttribute('aria-hidden', 'true');
        if (lastFocus && typeof lastFocus.focus === 'function') {
            lastFocus.focus();
        }
    }

    function isOpen() {
        return body.classList.contains('drawer-open');
    }

    toggle.addEventListener('click', function () {
        if (isOpen()) { closeDrawer(); } else { openDrawer(); }
    });

    backdrop.addEventListener('click', closeDrawer);

    if (closeBtn) {
        closeBtn.addEventListener('click', closeDrawer);
    }

    document.addEventListener('keydown', function (e) {
        if (!isOpen()) { return; }
        if (e.key === 'Escape') {
            e.preventDefault();
            closeDrawer();
            return;
        }
        if (e.key === 'Tab') {
            var items = focusableElements();
            if (items.length === 0) { return; }
            var first = items[0];
            var last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    // Close the drawer after navigating to an in-page anchor. Clicking
    // a link to another page will navigate and close implicitly; this
    // handles same-page hash links (the "On this page" section).
    drawer.addEventListener('click', function (e) {
        var link = e.target.closest('a');
        if (!link) { return; }
        var href = link.getAttribute('href') || '';
        if (href.charAt(0) === '#') {
            closeDrawer();
        }
    });

    // Close if viewport grows past the desktop breakpoint while the
    // drawer is open (prevents a stuck scroll lock on rotation/resize).
    var desktopMQ = window.matchMedia('(min-width: 900px)');
    function handleBreakpoint(mq) {
        if (mq.matches && isOpen()) {
            closeDrawer();
        }
    }
    if (desktopMQ.addEventListener) {
        desktopMQ.addEventListener('change', handleBreakpoint);
    } else if (desktopMQ.addListener) {
        desktopMQ.addListener(handleBreakpoint);
    }

    // Populate the "On this page" list from H2 headings in the main
    // content. Skips headings inside the drawer, header, and nav.
    var onpageList = drawer.querySelector('.drawer-onpage');
    if (onpageList) {
        var usedIds = new Set();
        document.querySelectorAll('h2, h1').forEach(function (h) {
            if (h.id) { usedIds.add(h.id); }
        });

        function slugify(text) {
            var base = text
                .toLowerCase()
                .replace(/[^a-z0-9\s-]/g, '')
                .trim()
                .replace(/\s+/g, '-')
                .replace(/-+/g, '-');
            if (!base) { base = 'section'; }
            var candidate = base;
            var i = 2;
            while (usedIds.has(candidate)) {
                candidate = base + '-' + i;
                i++;
            }
            usedIds.add(candidate);
            return candidate;
        }

        var headings = Array.prototype.slice.call(document.querySelectorAll('h2'));
        headings = headings.filter(function (h) {
            if (drawer.contains(h)) { return false; }
            if (h.closest('.header-bar, .page-nav, .drawer, .drawer-backdrop')) {
                return false;
            }
            if (!h.textContent.trim()) { return false; }
            return true;
        });

        headings.forEach(function (h) {
            if (!h.id) {
                h.id = slugify(h.textContent);
            }
            var a = document.createElement('a');
            a.href = '#' + h.id;
            a.textContent = h.textContent.trim();
            onpageList.appendChild(a);
        });

        // Hide the "On this page" label if we found no headings.
        var label = drawer.querySelector('.drawer-onpage-label');
        if (headings.length === 0 && label) {
            label.style.display = 'none';
            var divider = drawer.querySelector('.drawer-divider');
            if (divider) { divider.style.display = 'none'; }
        }
    }
})();

/* ============================================================
   Auto-open data-mobile-only details on desktop (≥900px).
   CSS display:contents handles the badge legend; this JS
   ensures all other collapsible sections are open on desktop
   regardless of the user's prior on-mobile interaction.
   ============================================================ */
(function () {
    var mobileOnlyDetails = document.querySelectorAll('details[data-mobile-only]');
    if (!mobileOnlyDetails.length) { return; }

    function syncOpen(isDesktop) {
        mobileOnlyDetails.forEach(function (d) {
            if (isDesktop) { d.open = true; }
        });
    }

    var mq = window.matchMedia('(min-width: 900px)');
    syncOpen(mq.matches);
    var handler = function (e) { syncOpen(e.matches); };
    if (mq.addEventListener) { mq.addEventListener('change', handler); }
    else if (mq.addListener) { mq.addListener(handler); }
})();

/* ============================================================
   Literature filter bottom sheet (mobile <900px only).
   Opens a bottom sheet containing the topic chips, sort
   controls, and advanced search. Reuses the same backdrop/
   body-class pattern as the nav drawer.
   ============================================================ */
(function () {
    var filterToggle = document.getElementById('filter-toggle');
    var filterPanel = document.getElementById('filter-panel');
    var filterBackdrop = document.getElementById('filter-sheet-backdrop');
    var filterClose = document.getElementById('filter-panel-close');

    if (!filterToggle || !filterPanel) { return; }

    var body = document.body;

    function openSheet() {
        body.classList.add('filter-open');
        filterToggle.setAttribute('aria-expanded', 'true');
        if (filterPanel) { filterPanel.setAttribute('aria-hidden', 'false'); }
        if (filterClose) {
            window.setTimeout(function () { filterClose.focus(); }, 50);
        }
    }

    function closeSheet() {
        body.classList.remove('filter-open');
        filterToggle.setAttribute('aria-expanded', 'false');
        if (filterPanel) { filterPanel.setAttribute('aria-hidden', 'true'); }
        filterToggle.focus();
    }

    filterToggle.addEventListener('click', openSheet);

    if (filterClose) { filterClose.addEventListener('click', closeSheet); }
    if (filterBackdrop) { filterBackdrop.addEventListener('click', closeSheet); }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && body.classList.contains('filter-open')) {
            e.preventDefault();
            closeSheet();
        }
    });

    /* Close sheet after a topic chip or control button is tapped
       so the user immediately sees the updated results. */
    if (filterPanel) {
        filterPanel.addEventListener('click', function (e) {
            var t = e.target;
            if (t.classList.contains('topic-chip') || t.classList.contains('control-btn')) {
                window.setTimeout(closeSheet, 240);
            }
        });
    }

    /* Close if viewport grows past the mobile breakpoint while open. */
    var desktopMQ = window.matchMedia('(min-width: 900px)');
    function handleBreakpoint(mq) {
        if (mq.matches && body.classList.contains('filter-open')) {
            closeSheet();
        }
    }
    if (desktopMQ.addEventListener) { desktopMQ.addEventListener('change', handleBreakpoint); }
    else if (desktopMQ.addListener) { desktopMQ.addListener(handleBreakpoint); }
})();

/* ============================================================
   Reading progress — desktop: horizontal top bar via --progress
   custom property. Mobile: SVG ring around back-to-top button.
   ============================================================ */
(function () {
    var bar = document.querySelector('.reading-progress');
    if (!bar) return;

    var btt = document.getElementById('back-to-top');
    var circle = null;
    var circumference = 0;

    if (btt) {
        var buttonSize = Math.max(btt.offsetWidth || 44, btt.offsetHeight || 44);
        var size = buttonSize + 8;
        var strokeWidth = 5;
        var radius = (size - strokeWidth) / 2;
        circumference = 2 * Math.PI * radius;

        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'progress-ring');
        svg.setAttribute('width', size);
        svg.setAttribute('height', size);
        svg.setAttribute('aria-hidden', 'true');

        circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('class', 'progress-ring__circle');
        circle.setAttribute('stroke-width', strokeWidth);
        circle.setAttribute('r', radius);
        circle.setAttribute('cx', size / 2);
        circle.setAttribute('cy', size / 2);
        circle.style.strokeDasharray = circumference;
        circle.style.strokeDashoffset = circumference;

        svg.appendChild(circle);
        btt.style.position = btt.style.position || 'fixed';
        btt.appendChild(svg);
    }

    window.addEventListener('scroll', function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        var pct = h > 0 ? window.scrollY / h : 0;
        bar.style.setProperty('--progress', (pct * 100) + '%');
        if (circle) {
            circle.style.strokeDashoffset = circumference * (1 - pct);
        }
    }, { passive: true });
})();

/* ============================================================
   Readability refresh (December 2026)
   1. Unwrap section-level <details class="section-collapse">
      into a plain <h2> so every section reads the same way.
   2. "Short version first": each section with a .short-version
      block shows that summary and folds the rest behind a
      "Read the full section" button. Content stays findable
      with Cmd+F (hidden="until-found") and opens for anchors.
   3. "On this page" list folds on phones.
   4. Back-to-top shows only when scrolling up, so it never
      sits on top of the text you are reading.
   ============================================================ */
(function () {
    var article = document.querySelector('.topic-content');
    var mqDesktop = window.matchMedia('(min-width: 900px)');

    if (article) {
        article.querySelectorAll('section > details.section-collapse').forEach(function (d) {
            var summary = d.querySelector(':scope > summary');
            var h2 = document.createElement('h2');
            h2.innerHTML = summary ? summary.innerHTML : '';
            var frag = document.createDocumentFragment();
            frag.appendChild(h2);
            Array.prototype.slice.call(d.childNodes).forEach(function (n) {
                if (n !== summary) frag.appendChild(n);
            });
            d.parentNode.replaceChild(frag, d);
        });

        var bodies = [];
        article.querySelectorAll('section').forEach(function (section) {
            var sv = section.querySelector('.short-version');
            if (!sv) return;
            // Make sure the short version is a direct child of the section.
            if (sv.parentNode !== section) return;
            var rest = [];
            var n = sv.nextSibling;
            // Figures marked .keep-visible right after the short version stay visible.
            while (n && (n.nodeType !== 1 || n.classList.contains('keep-visible'))) {
                if (n.nodeType === 1 || n.textContent.trim()) {
                    if (n.nodeType !== 1) break;
                }
                n = n.nextSibling;
            }
            while (n) { rest.push(n); n = n.nextSibling; }
            var hasContent = rest.some(function (x) {
                return x.nodeType === 1 || (x.nodeType === 3 && x.textContent.trim());
            });
            if (!hasContent) return;

            var body = document.createElement('div');
            body.className = 'section-body';
            body.id = (section.id || 'section') + '-full';
            rest.forEach(function (x) { body.appendChild(x); });

            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'section-more-toggle';
            btn.setAttribute('aria-controls', body.id);

            var h2 = section.querySelector('h2');
            var title = h2 ? h2.textContent.trim() : '';
            section.appendChild(btn);
            section.appendChild(body);
            var endBtn = document.createElement('button');
            endBtn.type = 'button';
            endBtn.className = 'section-more-toggle section-less-end';
            endBtn.setAttribute('aria-controls', body.id);
            body.appendChild(endBtn);

            function set(open) {
                if (open) { body.removeAttribute('hidden'); body.classList.add('is-open'); }
                else { body.setAttribute('hidden', 'until-found'); body.classList.remove('is-open'); }
                btn.setAttribute('aria-expanded', open ? 'true' : 'false');
                btn.innerHTML = (open ? 'Show less' : 'Read the full section') +
                    (title ? '<span class="sr-only">: ' + title.replace(/[<>&]/g, '') + '</span>' : '');
                endBtn.innerHTML = 'Show less' + (title ? '<span class="sr-only">: ' + title.replace(/[<>&]/g, '') + '</span>' : '');
            }
            body._set = set;
            set(false);
            btn.addEventListener('click', function () {
                set(btn.getAttribute('aria-expanded') !== 'true');
                syncAll();
            });
            endBtn.addEventListener('click', function () {
                set(false);
                syncAll();
                var top = section.getBoundingClientRect().top + window.scrollY - 80;
                if (window.scrollY > top) window.scrollTo({ top: top });
                btn.focus({ preventScroll: true });
            });
            body.addEventListener('beforematch', function () { set(true); syncAll(); });
            bodies.push(body);
        });

        var allBtn = null;
        function syncAll() {
            if (!allBtn) return;
            var allOpen = bodies.every(function (b) { return !b.hasAttribute('hidden'); });
            allBtn.textContent = allOpen ? 'Collapse to short versions' : 'Expand every section';
        }

        if (bodies.length) {
            var bar = document.createElement('div');
            bar.className = 'expand-all-bar';
            var note = document.createElement('span');
            note.textContent = 'Each section starts with a short version.';
            allBtn = document.createElement('button');
            allBtn.type = 'button';
            allBtn.className = 'expand-all-btn';
            allBtn.addEventListener('click', function () {
                var open = bodies.some(function (b) { return b.hasAttribute('hidden'); });
                bodies.forEach(function (b) { b._set(open); });
                syncAll();
            });
            bar.appendChild(note);
            bar.appendChild(allBtn);
            article.parentNode.insertBefore(bar, article);
            syncAll();
        }

        // Printing: show every section in full, then put things back.
        var beforePrintState = null;
        window.addEventListener('beforeprint', function () {
            beforePrintState = bodies.map(function (b) { return !b.hasAttribute('hidden'); });
            bodies.forEach(function (b) { b._set(true); });
        });
        window.addEventListener('afterprint', function () {
            if (!beforePrintState) return;
            bodies.forEach(function (b, i) { b._set(beforePrintState[i]); });
            beforePrintState = null;
            syncAll();
        });

        function openForHash() {
            if (!location.hash) return;
            var t;
            try { t = document.querySelector(decodeURIComponent(location.hash)); } catch (e) { return; }
            if (!t) return;
            var b = t.closest && t.closest('.section-body');
            if (b && b._set && b.hasAttribute('hidden')) {
                b._set(true); syncAll();
                window.setTimeout(function () { t.scrollIntoView(); }, 0);
            }
        }
        openForHash();
        window.addEventListener('hashchange', openForHash);
    }

    // Badge key starts folded everywhere.
    document.querySelectorAll('.badge-legend details[data-mobile-only]').forEach(function (d) {
        d.removeAttribute('data-mobile-only');
        d.open = false;
    });

    // "On this page" folds on phones.
    var tocInner = document.querySelector('.topic-toc-inner');
    if (tocInner && !tocInner.querySelector('.toc-collapse')) {
        var h = tocInner.querySelector('h2');
        var list = tocInner.querySelector('ol, ul');
        if (h && list) {
            var det = document.createElement('details');
            det.className = 'toc-collapse';
            var sum = document.createElement('summary');
            var count = list.querySelectorAll('li').length;
            sum.innerHTML = '<span>' + h.textContent + '<span class="toc-count">' + count + ' sections</span></span>';
            det.appendChild(sum);
            det.appendChild(list);
            if (h.id) { det.id = h.id; }
            h.parentNode.replaceChild(det, h);
            var syncToc = function (e) { det.open = e.matches; };
            syncToc(mqDesktop);
            if (mqDesktop.addEventListener) mqDesktop.addEventListener('change', syncToc);
        }
    }

    // Back to top: visible only while scrolling up, past the first screen.
    var btt = document.getElementById('back-to-top');
    if (btt) {
        var lastY = window.scrollY;
        var hideTimer = null;
        window.addEventListener('scroll', function () {
            var y = window.scrollY;
            var up = y < lastY - 4;
            var down = y > lastY + 4;
            if (y < 600) btt.classList.remove('btt-show');
            else if (up) {
                btt.classList.add('btt-show');
                window.clearTimeout(hideTimer);
                hideTimer = window.setTimeout(function () { btt.classList.remove('btt-show'); }, 2500);
            } else if (down) btt.classList.remove('btt-show');
            if (up || down) lastY = y;
        }, { passive: true });
    }
})();
