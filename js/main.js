/* =========================================================
   Ayush — Portfolio
   One page, six "screens". Clicking a nav item opens a new
   screen with a red-moon wipe that grows from the click point.
   ========================================================= */
(() => {
    'use strict';

    const $  = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    const body    = document.body;
    const screens = $$('.screen');
    const ids     = screens.map(s => s.id);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* ---------- Footer in every screen ---------- */
    const footer = $('.site-footer');
    $('.year', footer).textContent = new Date().getFullYear();
    screens.forEach(s => s.appendChild(footer.cloneNode(true)));
    footer.remove();

    /* ---------- Split the name into letters ---------- */
    $$('[data-split]').forEach(el => {
        const text = el.textContent.trim();
        el.textContent = '';
        [...text].forEach((c, n) => {
            const ch = document.createElement('span');
            ch.className = 'ch';
            ch.style.setProperty('--n', n);
            const i = document.createElement('i');
            i.textContent = c;
            ch.appendChild(i);
            el.appendChild(ch);
        });
    });

    /* ---------- Typed role ---------- */
    const typedEl = $('#typed');
    let typeTimer = null;
    function typeRole(delay) {
        clearTimeout(typeTimer);
        const text = typedEl.dataset.text;
        typedEl.textContent = '';
        if (reduced) { typedEl.textContent = text; return; }
        let i = 0;
        const tick = () => {
            typedEl.textContent = text.slice(0, ++i);
            if (i < text.length) typeTimer = setTimeout(tick, 85);
        };
        typeTimer = setTimeout(tick, delay);
    }

    /* ---------- Nav pill ---------- */
    const nav = $('#nav');
    const pill = $('.nav-pill');
    let pillReady = false;
    function movePill() {
        const active = $('a.active', nav);
        if (!active || !nav.offsetWidth) return;
        if (!pillReady) pill.style.transition = 'none';
        pill.style.setProperty('--px', active.offsetLeft + 'px');
        pill.style.setProperty('--pw', active.offsetWidth + 'px');
        if (!pillReady) { void pill.offsetWidth; pill.style.transition = ''; pillReady = true; }
    }

    function setActiveLinks(id) {
        $$('[data-go]').forEach(a => {
            const on = a.dataset.go === id && a.closest('nav');
            a.classList.toggle('active', !!on);
            if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
        });
        movePill();
    }

    /* ---------- Mobile drawer ---------- */
    const drawer  = $('#drawer');
    const menuBtn = $('#menuBtn');
    function toggleDrawer(open) {
        const next = open ?? !drawer.classList.contains('open');
        drawer.classList.toggle('open', next);
        drawer.setAttribute('aria-hidden', String(!next));
        menuBtn.setAttribute('aria-expanded', String(next));
        menuBtn.setAttribute('aria-label', next ? 'Close menu' : 'Open menu');
    }
    menuBtn.addEventListener('click', () => toggleDrawer());
    addEventListener('keydown', e => { if (e.key === 'Escape') toggleDrawer(false); });

    /* ---------- Screen router ---------- */
    const wipe      = $('#wipe');
    const wipeLabel = $('#wipeLabel');
    let current = null;
    let firstShown = false;
    let busy = false;
    let pending = null;
    let lastPoint = null;

    const idFromHash = () => {
        const h = location.hash.slice(1);
        return ids.includes(h) ? h : 'home';
    };

    function show(id, { focus = true } = {}) {
        const prev = current;
        screens.forEach(s => s.classList.toggle('active', s.id === id));
        current = id;
        body.dataset.screen = id;
        const scr = $('#' + id);
        scr.scrollTop = 0;
        document.title = id === 'home' ? 'Ayush | Web Designer' : `${scr.dataset.title} | Ayush`;
        setActiveLinks(id);
        onLeave(prev);
        onEnter(id);
        if (focus) {
            const h = $('h1, h2', scr);
            if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
        }
    }

    async function navigate(id) {
        if (id === current) return;
        if (busy) { pending = id; return; }
        busy = true;

        if (reduced) {
            show(id);
            busy = false;
            return;
        }

        const p = lastPoint || { x: innerWidth / 2, y: innerHeight / 2 };
        lastPoint = null;
        const r = Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y)) + 24;

        wipe.style.clipPath = `circle(0px at ${p.x}px ${p.y}px)`;
        wipe.style.visibility = 'visible';
        wipeLabel.textContent = $('#' + id).dataset.title;

        const grow = wipe.animate(
            [{ clipPath: `circle(0px at ${p.x}px ${p.y}px)` }, { clipPath: `circle(${r}px at ${p.x}px ${p.y}px)` }],
            { duration: 640, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' }
        );
        wipeLabel.animate(
            [{ opacity: 0, transform: 'translateY(46px)' }, { opacity: 1, transform: 'none' }],
            { duration: 560, delay: 260, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }
        );
        await grow.finished;

        show(id);
        toggleDrawer(false);
        await sleep(200);

        const out = wipe.animate(
            [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.08)' }],
            { duration: 480, easing: 'ease', fill: 'forwards' }
        );
        await out.finished;
        wipe.getAnimations().forEach(a => a.cancel());
        wipeLabel.getAnimations().forEach(a => a.cancel());
        wipe.style.visibility = 'hidden';

        busy = false;
        if (pending && pending !== current) {
            const next = pending; pending = null;
            navigate(next);
        } else pending = null;
    }

    document.addEventListener('click', e => {
        const a = e.target.closest('[data-go]');
        if (!a) return;
        e.preventDefault();
        const id = a.dataset.go;
        if (id === current) { toggleDrawer(false); return; }
        if (e.clientX || e.clientY) lastPoint = { x: e.clientX, y: e.clientY };
        else {
            const b = a.getBoundingClientRect();
            lastPoint = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
        }
        if (location.hash.slice(1) === id) navigate(id);
        else location.hash = id;
    });
    addEventListener('hashchange', () => navigate(idFromHash()));

    /* ---------- Per-screen enter / leave ---------- */
    const skillEls = $$('.skill');

    function onEnter(id) {
        if (id === 'home') typeRole(current && firstShown ? 900 : 1900);
        if (id === 'skills') fillSkills();
        if (id === 'blogs') requestAnimationFrame(updateTrack);
    }
    function onLeave(id) {
        if (id === 'skills') resetSkills();
        if (id === 'home') clearTimeout(typeTimer);
    }

    function resetSkills() {
        skillEls.forEach(s => {
            $('.bar i', s).style.transition = 'none';
            $('.bar i', s).style.width = '0';
            $('.pct', s).textContent = '0%';
        });
    }
    function fillSkills() {
        resetSkills();
        void document.body.offsetWidth;
        skillEls.forEach((s, i) => {
            const level = +s.dataset.level;
            const bar = $('.bar i', s);
            const pct = $('.pct', s);
            setTimeout(() => {
                bar.style.transition = '';
                bar.style.width = level + '%';
                if (reduced) { pct.textContent = level + '%'; return; }
                const t0 = performance.now(), dur = 1600;
                const step = now => {
                    const k = Math.min((now - t0) / dur, 1);
                    const eased = 1 - Math.pow(1 - k, 4);
                    pct.textContent = Math.round(level * eased) + '%';
                    if (k < 1 && current === 'skills') requestAnimationFrame(step);
                };
                requestAnimationFrame(step);
            }, 650 + (i % 3) * 140 + (i > 2 ? 120 : 0));
        });
    }

    /* ---------- Embers canvas ---------- */
    const cv = $('#embers');
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, embers = [];

    function sizeCanvas() {
        dpr = Math.min(devicePixelRatio || 1, 2);
        W = innerWidth; H = innerHeight;
        cv.width = W * dpr; cv.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const n = Math.max(24, Math.min(70, Math.round((W * H) / 26000)));
        embers = Array.from({ length: n }, () => spawn(true));
    }
    function spawn(anywhere) {
        return {
            x: Math.random() * W,
            y: anywhere ? Math.random() * H : H + 10,
            r: Math.random() * 1.9 + 0.5,
            vy: Math.random() * 0.35 + 0.12,
            ph: Math.random() * Math.PI * 2,
            sw: Math.random() * 0.6 + 0.2,
            a: Math.random() * 0.5 + 0.2
        };
    }
    function drawEmbers(t) {
        ctx.clearRect(0, 0, W, H);
        for (const e of embers) {
            e.y -= e.vy;
            const x = e.x + Math.sin(t / 1800 + e.ph) * 22 * e.sw;
            if (e.y < -10) Object.assign(e, spawn(false));
            const fade = Math.min(1, e.y / (H * 0.35));
            ctx.beginPath();
            ctx.arc(x, e.y, e.r, 0, 6.2832);
            ctx.fillStyle = `rgba(90,240,180,${(e.a * fade).toFixed(3)})`;
            ctx.fill();
        }
    }
    sizeCanvas();
    addEventListener('resize', () => { sizeCanvas(); movePill(); updateTrack(); });
    if (reduced) drawEmbers(0);
    else {
        const loop = t => { drawEmbers(t); requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
    }

    /* ---------- Pointer effects (mouse only) ---------- */
    let bindTilt = () => {};   // filled in below; also used for cards rendered later
    if (finePointer && !reduced) {
        body.classList.add('has-pointer');
        const portrait = $('.portrait-frame');
        let raf = 0, mx = 0, my = 0;

        addEventListener('pointermove', e => {
            mx = e.clientX; my = e.clientY;
            if (raf) return;
            raf = requestAnimationFrame(() => {
                raf = 0;
                body.style.setProperty('--cx', mx + 'px');
                body.style.setProperty('--cy', my + 'px');
                document.documentElement.style.setProperty('--cx', mx + 'px');
                document.documentElement.style.setProperty('--cy', my + 'px');
                if (current === 'home') {
                    const nx = (mx / innerWidth - 0.5) * 2;
                    const ny = (my / innerHeight - 0.5) * 2;
                    portrait.style.setProperty('--ry', (nx * 7).toFixed(2) + 'deg');
                    portrait.style.setProperty('--rx', (-ny * 5).toFixed(2) + 'deg');
                    $('img', portrait).style.setProperty('--ix', (nx * -10).toFixed(1) + 'px');
                    $('img', portrait).style.setProperty('--iy', (ny * -8).toFixed(1) + 'px');
                }
            });
        }, { passive: true });

        // Card tilt + light follow
        bindTilt = card => {
            card.addEventListener('pointermove', e => {
                const b = card.getBoundingClientRect();
                const x = (e.clientX - b.left) / b.width;
                const y = (e.clientY - b.top) / b.height;
                card.style.setProperty('--ry', ((x - 0.5) * 7).toFixed(2) + 'deg');
                card.style.setProperty('--rx', ((0.5 - y) * 5).toFixed(2) + 'deg');
                card.style.setProperty('--gx', (x * 100) + '%');
                card.style.setProperty('--gy', (y * 100) + '%');
            });
            card.addEventListener('pointerleave', () => {
                card.style.setProperty('--ry', '0deg');
                card.style.setProperty('--rx', '0deg');
            });
        };
        $$('[data-tilt]').forEach(bindTilt);

        // Magnetic buttons and icons
        $$('[data-magnetic]').forEach(el => {
            el.addEventListener('pointermove', e => {
                const b = el.getBoundingClientRect();
                const dx = e.clientX - (b.left + b.width / 2);
                const dy = e.clientY - (b.top + b.height / 2);
                el.style.transform = `translate(${dx * 0.28}px, ${dy * 0.35}px)`;
            });
            el.addEventListener('pointerleave', () => { el.style.transform = ''; });
        });
    }

    /* ---------- Remote images: hide the broken icon if one fails ---------- */
    $$('.blog-img img, .gh-avatar').forEach(img => {
        const hide = () => { img.style.visibility = 'hidden'; };
        img.addEventListener('error', hide);
        if (img.complete && img.naturalWidth === 0 && img.src) hide();
    });

    /* ---------- Blog carousel ---------- */
    const track = $('#blogTrack');
    const bar = $('#trackBar');

    function updateTrack() {
        const max = track.scrollWidth - track.clientWidth;
        const box = bar.parentElement.clientWidth;
        if (max <= 0 || !box) { bar.style.width = '100%'; bar.style.transform = 'none'; return; }
        const w = Math.max(48, (track.clientWidth / track.scrollWidth) * box);
        const x = (track.scrollLeft / max) * (box - w);
        bar.style.width = w + 'px';
        bar.style.transform = `translateX(${x}px)`;
    }
    track.addEventListener('scroll', updateTrack, { passive: true });

    const step = () => ($('.blog-card', track).getBoundingClientRect().width + 22);
    $('#blogPrev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    $('#blogNext').addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));

    // mouse drag
    let down = false, startX = 0, startLeft = 0, moved = false;
    track.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        down = true; moved = false;
        startX = e.clientX; startLeft = track.scrollLeft;
    });
    addEventListener('pointermove', e => {
        if (!down) return;
        const dx = e.clientX - startX;
        if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('dragging'); }
        if (moved) track.scrollLeft = startLeft - dx;
    });
    addEventListener('pointerup', () => {
        if (!down) return;
        down = false;
        track.classList.remove('dragging');
    });


    /* ---------- Certificate lightbox ---------- */
    const lb = $('#lightbox');
    const lbImg = $('#lbImg');
    let lbOpener = null;
    function openCert(btn) {
        lbOpener = btn;
        lbImg.src = btn.dataset.cert;
        lbImg.alt = btn.dataset.alt || 'Certificate';
        lb.hidden = false;
        $('#lbClose').focus();
    }
    function closeCert() {
        if (lb.hidden) return;
        lb.hidden = true;
        lbImg.removeAttribute('src');
        if (lbOpener) lbOpener.focus();
    }
    document.addEventListener('click', e => {
        const t = e.target.closest('.cert-thumb');
        if (t) { openCert(t); return; }
        if (e.target === lb || e.target.closest('#lbClose')) closeCert();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') closeCert(); });


    /* ---------- Blog reader ---------- */
    const reader = $('#reader');
    let readerOpener = null;
    function openPost(btn) {
        const card = btn.closest('.blog-card');
        readerOpener = btn;
        $('#readerTitle').textContent = $('h3', card).textContent;
        $('#readerMeta').innerHTML = $('.post-meta', card).innerHTML;
        $('#readerBody').innerHTML = $('.post-src', card).innerHTML;
        $('.reader-panel', reader).scrollTop = 0;
        reader.hidden = false;
        $('#readerClose').focus();
    }
    function closePost() {
        if (reader.hidden) return;
        reader.hidden = true;
        if (readerOpener) readerOpener.focus();
    }
    document.addEventListener('click', e => {
        const b = e.target.closest('[data-post]');
        if (b) { openPost(b); return; }
        if (e.target === reader || e.target.closest('#readerClose')) closePost();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') closePost(); });

    /* ---------- Projects: built from the GitHub API ---------- */
    const GH_USER = 'Ayush-x007';
    const PROJECTS = {
        endpoint: `https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=pushed`,
        max: 6,                  // most cards to show
        hideForks: false,         // set to false to list forked repos as well
        exclude: [GH_USER, 'Cognifyz-web-developement-internship-all-tasks', 'feedback-ui-design', 'My-Portfolio'],   // repo names to skip (case-insensitive)
        featured: ['College-Attendence-App', 'DataMaster-AI', 'AI-Motion-Capture', 'ModVault', 'MarketPulse-Pro', '3D-boxes-background-'],  // shown first, in this order
        // local cover images for repos that already have one; everything else gets the GitHub social preview
        covers: {
            'college-attendence-app': 'assets/proj-attendance.webp',
            'datamaster-ai': 'assets/proj-datamaster.webp',
            'ai-motion-capture': 'assets/proj-motion.webp',
            'modvault': 'assets/proj-modvault.png',
            'marketpulse-pro': 'assets/proj-marketpulse.webp'
        },
        cacheKey: 'ghRepos:' + GH_USER,
        cacheMinutes: 5         // GitHub allows only 60 anonymous requests per hour per visitor
    };

    const projectGrid = $('#projectGrid');
    const projectStatus = $('#projectStatus');

    function el(tag, props = {}, kids = []) {
        const n = document.createElement(tag);
        Object.entries(props).forEach(([k, v]) => {
            if (k === 'text') n.textContent = v;
            else if (k === 'class') n.className = v;
            else n.setAttribute(k, v);
        });
        kids.forEach(k => n.appendChild(k));
        return n;
    }

    const prettyName = name => name.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
        .replace(/\b([a-z])/g, (_, c) => c.toUpperCase());

    function liveUrl(repo) {
        let u = (repo.homepage || '').trim();
        if (!u) return '';
        if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
        try { return new URL(u).href; } catch { return ''; }
    }

    function repoTags(repo) {
        const seen = new Set();
        const out = [];
        [repo.language, ...(repo.topics || []).map(t => t.replace(/-/g, ' '))].forEach(t => {
            if (!t) return;
            const k = t.toLowerCase();
            if (seen.has(k)) return;
            seen.add(k);
            out.push(t);
        });
        return out.slice(0, 5);
    }

    function pickRepos(all) {
        const ex = PROJECTS.exclude.map(n => n.toLowerCase());
        const feat = PROJECTS.featured.map(n => n.toLowerCase());
        const rank = r => { const i = feat.indexOf(r.name.toLowerCase()); return i === -1 ? feat.length : i; };
        return all
            .filter(r => !r.archived && !ex.includes(r.name.toLowerCase()) && !(PROJECTS.hideForks && r.fork && rank(r) === feat.length))
            .sort((a, b) => rank(a) - rank(b) || new Date(b.pushed_at) - new Date(a.pushed_at))
            .slice(0, PROJECTS.max);
    }

    function buildCard(repo) {
        const title = prettyName(repo.name);
        const cover = PROJECTS.covers[repo.name.toLowerCase()]
            || `https://opengraph.githubassets.com/1/${GH_USER}/${encodeURIComponent(repo.name)}`;

        const img = el('img', { src: cover, alt: `${title} cover`, loading: 'lazy' });
        img.addEventListener('error', () => { img.style.visibility = 'hidden'; });

        const tags = el('ul', { class: 'tags' }, repoTags(repo).map(t => el('li', { text: t })));

        const links = el('div', { class: 'project-links' });
        const live = liveUrl(repo);
        if (live) links.appendChild(el('a', { href: live, target: '_blank', rel: 'noopener', text: 'Live' }));
        links.appendChild(el('a', { href: repo.html_url, target: '_blank', rel: 'noopener', class: 'ghost', text: 'Code source' }));

        const bodyKids = [];
        if (tags.children.length) bodyKids.push(tags);
        bodyKids.push(
            el('h3', { text: title }),
            el('p', { text: repo.description || 'Project details coming soon. The full code is on GitHub.' }),
            links
        );

        const card = el('article', { class: 'project-card', 'data-tilt': '' }, [
            el('div', { class: 'project-image' }, [img]),
            el('div', { class: 'project-body' }, bodyKids)
        ]);
        bindTilt(card);
        return card;
    }

    function renderProjects(all) {
        const repos = pickRepos(all);
        projectGrid.setAttribute('aria-busy', 'false');
        projectGrid.textContent = '';
        if (!repos.length) {
            projectGrid.appendChild(el('p', { class: 'project-status', text: 'No public projects to show yet.' }));
            return;
        }
        repos.forEach(r => { try { projectGrid.appendChild(buildCard(r)); } catch (e) { console.error('Project card failed:', r.name, e); } });
    }

    function showProjectError() {
        projectGrid.setAttribute('aria-busy', 'false');
        projectGrid.textContent = '';
        const msg = el('p', { class: 'project-status' });
        msg.appendChild(document.createTextNode('Projects could not be loaded right now. '));
        msg.appendChild(el('a', { href: `https://github.com/${GH_USER}?tab=repositories`, target: '_blank', rel: 'noopener', text: 'See them all on GitHub' }));
        msg.appendChild(document.createTextNode('.'));
        projectGrid.appendChild(msg);
    }

    function readCache(allowStale) {
        try {
            const c = JSON.parse(sessionStorage.getItem(PROJECTS.cacheKey) || 'null');
            if (c && Array.isArray(c.data) && (allowStale || Date.now() - c.t < PROJECTS.cacheMinutes * 60000)) return c.data;
        } catch { /* storage blocked or corrupt: ignore */ }
        return null;
    }

    async function loadProjects() {
        const fresh = readCache(false);
        if (fresh) { renderProjects(fresh); return; }
        try {
            const res = await fetch(PROJECTS.endpoint, { headers: { Accept: 'application/vnd.github+json' } });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            if (!Array.isArray(data)) throw new Error('Unexpected response');
            try { sessionStorage.setItem(PROJECTS.cacheKey, JSON.stringify({ t: Date.now(), data })); } catch { /* ignore */ }
            renderProjects(data);
        } catch {
            const stale = readCache(true);
            if (stale) renderProjects(stale); else showProjectError();
        }
    }
    loadProjects();

    /* ---------- Live GitHub numbers (falls back to the printed ones) ---------- */
    fetch('https://api.github.com/users/Ayush-x007')
        .then(r => (r.ok ? r.json() : Promise.reject()))
        .then(u => {
            if (typeof u.public_repos === 'number') $('#ghRepos').textContent = u.public_repos;
            if (typeof u.followers === 'number') $('#ghFollowers').textContent = u.followers;
        })
        .catch(() => { $('#ghFollowers').closest('li').hidden = true; });

    /* ---------- Contact form (EmailJS, same IDs as before) ---------- */
    const form = $('#form');
    const btn = $('#button');
    const status = $('#formStatus');
    const btnLabel = $('span', btn);
    const defaultLabel = btnLabel.textContent;

    form.addEventListener('submit', e => {
        e.preventDefault();
        status.className = 'form-status';
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        if (typeof emailjs === 'undefined') {
            status.textContent = 'The mail service did not load. Check your connection and try again.';
            status.classList.add('err');
            return;
        }
        btn.disabled = true;
        btnLabel.textContent = 'Sending...';
        status.textContent = '';

        emailjs.sendForm('default_service', 'template_ctmvh3f', form).then(
            () => {
                btn.disabled = false;
                btnLabel.textContent = defaultLabel;
                status.textContent = 'Message sent successfully. I will get back to you soon.';
                status.classList.add('ok');
                form.reset();
            },
            err => {
                btn.disabled = false;
                btnLabel.textContent = defaultLabel;
                status.textContent = 'Message not sent' + (err && err.text ? ': ' + err.text : '. Please try again.');
                status.classList.add('err');
            }
        );
    });

    /* ---------- Start ---------- */
    show(idFromHash(), { focus: false });
    firstShown = true;
    // fonts change widths, so place the pill again once they are ready
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
    movePill();
})();
