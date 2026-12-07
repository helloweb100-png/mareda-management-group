/* ==========================================================================
   MAREDA MANAGEMENT GROUP · script.js
   Cada efecto es una mejora: si algo falla (CDN, navegador sin soporte),
   la página se ve completa. Los revelados llevan respaldo por geometría.
   ========================================================================== */

/* Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos). */
const WHATSAPP_NUMBER = '529983196964';

(() => {
  'use strict';

  const doc = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const RM = doc.classList.contains('rm');
  const FINE = window.matchMedia('(pointer: fine)').matches;
  const DESK = () => window.matchMedia('(min-width: 1024px)').matches;
  const vh = () => window.innerHeight;
  const ease = t => 1 - Math.pow(1 - t, 4);

  /* Interpolación propia (no depende de librerías) */
  function tween(ms, fn, done) {
    const t0 = performance.now();
    (function step(now) {
      const t = clamp((now - t0) / ms);
      fn(ease(t));
      if (t < 1) requestAnimationFrame(step); else if (done) done();
    })(t0);
  }

  /* ---------------------------------------------------------------- WhatsApp */
  const waUrl = text => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  function initWhatsApp() {
    const els = $$('[data-wa]');
    if (!WHATSAPP_NUMBER) {
      els.forEach(e => { e.hidden = true; });
      const sub = $('#form-submit'); if (sub) sub.hidden = true;
      return;
    }
    els.forEach(a => {
      a.href = waUrl(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const f = $('.wa-float');
    if (f && !RM) {
      setTimeout(() => f.classList.add('show'), 6000);
      setTimeout(() => f.classList.remove('show'), 12000);
    }
  }

  /* ---------------------------------------------------------------- Cargador */
  let readyDone = false;
  function setReady() {
    if (readyDone) return;
    readyDone = true;
    doc.classList.add('is-ready');
  }
  function initLoader() {
    const L = $('#loader');
    if (!L) { setReady(); return; }
    const A = window.anime;
    const cnt = $('.ld-count', L), bar = $('.ld-bar i', L);
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      L.classList.add('is-out');
      setReady();
      setTimeout(() => { L.style.display = 'none'; }, 900);
    };
    if (RM) { L.style.display = 'none'; setReady(); return; }

    if (A) {
      A({ targets: '.ld-stroke path', strokeDashoffset: [1, 0], duration: 1000, delay: A.stagger(80), easing: 'easeInOutSine' });
      A({ targets: '.ld-fill', opacity: [0, 1], duration: 400, delay: 1000, easing: 'linear' });
      A({ targets: '.ld-word span', opacity: [0, 1], translateY: [14, 0], delay: A.stagger(60, { start: 300 }), duration: 600, easing: 'easeOutExpo' });
    } else {
      L.classList.add('ld-static');
    }
    tween(1500, p => {
      const n = Math.round(p * 100);
      if (cnt) cnt.textContent = String(n).padStart(2, '0');
      if (bar) bar.style.transform = `scaleX(${p})`;
    }, () => { if (cnt) cnt.textContent = '100'; });
    setTimeout(finish, 1600);
    setTimeout(finish, 2300);
  }

  /* ---------------------------------------------------------------- Revelado */
  const hooks = new WeakSet();
  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    $$('[data-count]', el).forEach(startCount);
  }
  function startCount(el) {
    if (hooks.has(el)) return; hooks.add(el);
    const target = parseInt(el.dataset.count, 10);
    if (RM || isNaN(target)) return;
    const A = window.anime;
    if (A) {
      const o = { v: 0 };
      A({ targets: o, v: target, round: 1, duration: 1800, easing: 'easeOutExpo', update: () => { el.textContent = o.v; } });
    } else {
      tween(1800, p => { el.textContent = Math.round(p * target); });
    }
    el.textContent = '0';
  }
  function initReveal() {
    const items = $$('[data-reveal]');
    const wm = $('.wordmark'); if (wm) { wm.dataset.reveal = 'plain'; items.push(wm); $$('span', wm).forEach((s, i) => s.style.setProperty('--li', i)); }
    const pil = $('.pillars'); if (pil && !items.includes(pil)) items.push(pil);
    // escalonado de las teselas
    $$('.tile').forEach((t, i) => t.style.setProperty('--rd', (i * 0.09) + 's'));
    $$('[data-reveal=""]').forEach(el => { if (el.closest('.ct-grid')) el.style.setProperty('--rd', '.1s'); });

    const check = () => {
      const h = vh();
      items.forEach(el => {
        if (el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.height === 0 && r.width === 0) return;
        if (r.top < h * 0.92 && r.bottom > 0) reveal(el);
      });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      items.forEach(el => io.observe(el));
    }
    let raf = 0;
    const sched = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; check(); }); };
    addEventListener('scroll', sched, { passive: true });
    addEventListener('resize', sched);
    setTimeout(check, 400);
    setTimeout(check, 2000);
    if (RM) items.forEach(reveal);
    check();
  }

  /* ---------------------------------------------------------------- Encabezado, menú, progreso */
  const header = $('.site-header');
  function initMenu() {
    const b = $('.burger'), m = $('#menu');
    if (!b || !m) return;
    const set = open => {
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.classList.toggle('open', open);
      m.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('menu-open', open);
    };
    b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true'));
    $$('a', m).forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    addEventListener('resize', () => { if (DESK()) set(false); });
  }

  /* ---------------------------------------------------------------- Hero: canvas */
  const heroEl = $('#inicio');
  let heroVisible = true;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let canvasDraw = null;
  function initCanvas() {
    const c = $('#hero-canvas');
    if (!c || RM || !c.getContext) return;
    const ctx = c.getContext('2d');
    let W = 0, H = 0, dpr = 1, parts = [], blds = [];
    const small = innerWidth < 768;
    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * dpr; c.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = small ? 35 : 70;
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + .4,
        vy: Math.random() * .35 + .08, ph: Math.random() * 6.28, amp: Math.random() * 20 + 6, sp: Math.random() * .6 + .2,
        gold: Math.random() > .45, d: Math.random() * .6 + .4
      }));
      blds = [];
      let x = -10; const base = H * 0.93;
      while (x < W + 40) {
        const w = 26 + Math.random() * 46, h = H * (.1 + Math.random() * .27);
        const cols = Math.max(2, Math.floor(w / 11)), rows = Math.max(3, Math.floor(h / 15));
        const wins = [];
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          if (Math.random() > .55) wins.push({ x: 6 + i * ((w - 12) / cols), y: 8 + j * ((h - 14) / rows), lit: Math.random() > .88, a: 0 });
        }
        blds.push({ x, w, h, base, wins });
        x += w + 4 + Math.random() * 8;
      }
    }
    build();
    addEventListener('resize', build);
    let t = 0;
    canvasDraw = () => {
      if (!heroVisible) return;
      t += .016;
      ctx.clearRect(0, 0, W, H);
      const ox = pointer.x * -14, oy = pointer.y * -8;
      // ciudad en líneas finas
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(169,182,204,.18)';
      blds.forEach(b => {
        ctx.strokeRect(b.x + ox * .5, b.base - b.h + oy * .3, b.w, b.h);
        b.wins.forEach(w => {
          if (Math.random() < .0009) w.lit = !w.lit;
          w.a = lerp(w.a, w.lit ? 1 : 0, .05);
          if (w.a > .02) { ctx.fillStyle = `rgba(230,203,134,${(w.a * .85).toFixed(3)})`; ctx.fillRect(b.x + ox * .5 + w.x, b.base - b.h + oy * .3 + w.y, 3, 4); }
        });
      });
      // polvo dorado y plata
      parts.forEach(p => {
        p.y -= p.vy; p.ph += p.sp * .016;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        const x = p.x + Math.sin(p.ph) * p.amp + ox * p.d, y = p.y + oy * p.d;
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283);
        ctx.fillStyle = p.gold ? 'rgba(230,203,134,.75)' : 'rgba(210,220,236,.55)';
        ctx.fill();
      });
    };
  }

  /* ---------------------------------------------------------------- Bucle continuo */
  const glow = $('.cursor-glow');
  const glowPos = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
  const mark3d = $('.mark3d');
  const tilt = { rx: 0, ry: 0 };
  let lenis = null;
  function loop(now) {
    if (lenis) lenis.raf(now);
    pointer.x = lerp(pointer.x, pointer.tx, .08);
    pointer.y = lerp(pointer.y, pointer.ty, .08);
    if (heroVisible && mark3d && !RM) {
      tilt.rx = lerp(tilt.rx, -pointer.ty * 9, .08);
      tilt.ry = lerp(tilt.ry, pointer.tx * 9, .08);
      mark3d.style.setProperty('--rx', tilt.rx.toFixed(2) + 'deg');
      mark3d.style.setProperty('--ry', tilt.ry.toFixed(2) + 'deg');
    }
    if (canvasDraw) canvasDraw();
    if (glow && FINE) {
      glowPos.x = lerp(glowPos.x, glowPos.tx, .12); glowPos.y = lerp(glowPos.y, glowPos.ty, .12);
      glow.style.transform = `translate3d(${glowPos.x}px,${glowPos.y}px,0)`;
    }
    requestAnimationFrame(loop);
  }
  function initPointer() {
    if (!FINE) return;
    addEventListener('pointermove', e => {
      pointer.tx = (e.clientX / innerWidth - .5) * 2;
      pointer.ty = (e.clientY / innerHeight - .5) * 2;
      glowPos.tx = e.clientX; glowPos.ty = e.clientY;
      if (glow) glow.classList.add('on');
    }, { passive: true });
    // botones magnéticos
    $$('.mag').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    // tarjetas de servicios en 3D
    $$('.svc-card').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = `perspective(900px) rotateX(${(-y * 12).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
    // placa del logo
    const pl = $('.plaque');
    if (pl) {
      pl.addEventListener('pointermove', e => {
        const r = pl.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        pl.style.setProperty('--prx', ((.5 - y) * 14).toFixed(2) + 'deg');
        pl.style.setProperty('--pry', ((x - .5) * 14).toFixed(2) + 'deg');
        pl.style.setProperty('--gx', (x * 100) + '%'); pl.style.setProperty('--gy', (y * 100) + '%');
      });
      pl.addEventListener('pointerleave', () => { pl.style.setProperty('--prx', '0deg'); pl.style.setProperty('--pry', '0deg'); });
    }
  }
  function initHeroVisibility() {
    if (!heroEl || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; }, { threshold: 0 }).observe(heroEl);
  }

  /* ---------------------------------------------------------------- Manifiesto: palabras */
  const mf = { words: [], sec: $('#promesa') };
  function initManifest() {
    const t = $('.manifest-text');
    if (!t || RM) return;
    const wrapWords = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span'); s.className = 'mw'; s.textContent = part; frag.appendChild(s); mf.words.push(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrapWords(n);
      });
    };
    wrapWords(t);
    mf.words.forEach(w => { w.style.opacity = '.14'; });
  }
  function updManifest() {
    if (!mf.words.length || !mf.sec) return;
    const r = mf.sec.getBoundingClientRect(), h = vh();
    const p = clamp((h * .78 - r.top) / (r.height * .6 + h * .1));
    const n = mf.words.length;
    mf.words.forEach((w, i) => { w.style.opacity = (.14 + .86 * clamp((p * (n + 5) - i) / 5)).toFixed(3); });
  }

  /* ---------------------------------------------------------------- Servicios: scroll horizontal fijado */
  const svc = { sec: $('#servicios'), track: $('.svc-track'), bg: $('.svc-bgtext'), idx: $('.svc-idx'), bar: $('.svc-prog u'), cards: $$('.svc-card') };
  function updServices() {
    const { sec, track } = svc;
    if (!sec || !track) return;
    if (RM || !DESK()) { track.style.transform = ''; if (svc.bg) svc.bg.style.setProperty('--bx', '0px'); return; }
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - vh();
    if (total <= 0) return;
    const p = clamp(-r.top / total);
    const max = Math.max(0, track.scrollWidth - innerWidth);
    track.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
    if (svc.bg) svc.bg.style.setProperty('--bx', (p * 14 - 7).toFixed(2) + 'vw');
    const i = Math.round(p * 5) + 1;
    if (svc.idx) svc.idx.textContent = String(i).padStart(2, '0');
    if (svc.bar) svc.bar.style.transform = `scaleX(${(.1667 + p * .8333).toFixed(3)})`;
  }
  function initServicesMobile() {
    // El carrusel nativo hace el resto; solo reiniciamos el transform al cambiar de modo.
    addEventListener('resize', updServices);
  }

  /* ---------------------------------------------------------------- Método: plano que se dibuja */
  const met = { sec: $('#metodo'), paths: $$('.plan path'), box: $('.plan-box'), nodes: $$('.plan-nodes circle'), steps: $$('.step'), list: $('.steps') };
  function initMethod() {
    if (!met.sec || RM) return;
    met.paths.forEach(p => { p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; });
    if (met.list) met.list.classList.add('live');
  }
  function updMethod() {
    if (!met.sec || RM || !met.paths.length) return;
    const r = met.sec.getBoundingClientRect(), h = vh();
    const p = clamp((h * .55 - r.top) / (r.height - h * .1));
    met.paths.forEach((path, i) => {
      const d = clamp((p * 1.25 - i * .16) / .3);
      path.style.strokeDashoffset = (1 - d).toFixed(3);
    });
    // paso activo: el más cercano al centro de la ventana
    let best = 0, bd = Infinity;
    met.steps.forEach((s, i) => {
      const sr = s.getBoundingClientRect(); const d = Math.abs(sr.top + sr.height / 2 - h * .5);
      if (d < bd) { bd = d; best = i; }
    });
    const first = met.steps[0].getBoundingClientRect();
    const started = first.top < h * .8;
    met.steps.forEach((s, i) => s.classList.toggle('is-active', started && i === best));
    const n = started ? best + 1 : 0;
    met.nodes.forEach((c, i) => c.classList.toggle('on', i < n));
    if (met.box) met.box.classList.toggle('lit', n >= 4);
    if (met.list) {
      const lr = met.list.getBoundingClientRect();
      met.list.style.setProperty('--lp', clamp((h * .55 - lr.top) / lr.height).toFixed(3));
    }
  }

  /* ---------------------------------------------------------------- Expansión: la foto se abre */
  const ex = { sec: $('#expansion') };
  function updExpand() {
    if (!ex.sec || RM) return;
    const r = ex.sec.getBoundingClientRect();
    const total = ex.sec.offsetHeight - vh();
    const p = clamp(-r.top / total);
    ex.sec.style.setProperty('--p', p.toFixed(4));
    ex.sec.style.setProperty('--t', clamp((p - .8) / .15).toFixed(3));
  }

  /* ---------------------------------------------------------------- Mosaico: parallax interno */
  const tiles = $$('.tile img');
  function updTiles() {
    if (RM) return;
    const h = vh();
    tiles.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -50 || r.top > h + 50) return;
      const k = clamp(((r.top + r.height / 2) - h / 2) / (h / 2 + r.height / 2), -1, 1);
      img.style.setProperty('--py', (k * -5).toFixed(2) + '%');
    });
  }

  /* ---------------------------------------------------------------- Reel: parallax opuesto */
  function updReel() {
    if (RM || !DESK()) return;
    const frames = $$('.reel-frame'); if (!frames.length) return;
    const sec = $('#reel'); const r = sec.getBoundingClientRect(), h = vh();
    const k = clamp((h / 2 - (r.top + r.height / 2)) / (h / 2 + r.height / 2), -1, 1);
    frames.forEach((f, i) => f.style.setProperty('--rp', ((i ? 1 : -1) * k * 40).toFixed(1) + 'px'));
  }
  function initReel() {
    const vids = $$('.reel video'); if (!vids.length) return;
    let failed = 0;
    const fail = v => {
      if (v.dataset.failed) return; v.dataset.failed = '1'; failed++;
      v.hidden = true;
      if (failed >= vids.length) { const s = $('#reel'); if (s) s.hidden = true; }
    };
    vids.forEach(v => {
      v.addEventListener('error', () => fail(v), true);
      const src = $('source', v); if (src) src.addEventListener('error', () => fail(v));
    });
    if ('IntersectionObserver' in window && !RM) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        const v = e.target;
        if (e.isIntersecting) { if (v.preload !== 'auto') { v.preload = 'auto'; } const p = v.play(); if (p && p.catch) p.catch(() => {}); }
        else v.pause();
      }), { threshold: .35 });
      vids.forEach(v => io.observe(v));
    }
  }

  /* ---------------------------------------------------------------- Pestañas */
  function initTabs() {
    const tabs = $$('.tab'), ind = $('.tab-ind');
    if (!tabs.length) return;
    const place = () => {
      const i = Math.max(0, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'));
      const t = tabs[i];
      if (ind && t.offsetWidth) { ind.style.width = t.offsetWidth + 'px'; ind.style.transform = `translateX(${t.offsetLeft - 4}px)`; }
    };
    const select = (i, focus) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
        const pn = document.getElementById(t.getAttribute('aria-controls'));
        if (pn) pn.hidden = !on;
      });
      place();
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { e.preventDefault(); select((i + 1) % tabs.length, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); select((i + tabs.length - 1) % tabs.length, true); }
      });
    });
    place(); addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  }

  /* ---------------------------------------------------------------- FAQ con transición */
  function initFaq() {
    $$('.faq-list details').forEach(d => {
      const s = $('summary', d);
      s.addEventListener('click', e => {
        if (RM) return;
        e.preventDefault();
        if (d.open) {
          d.classList.remove('is-open');
          setTimeout(() => { if (!d.classList.contains('is-open')) d.open = false; }, 420);
        } else {
          d.open = true;
          void d.offsetHeight;
          requestAnimationFrame(() => d.classList.add('is-open'));
        }
      });
      if (RM) d.classList.add('is-open');
    });
  }

  /* ---------------------------------------------------------------- Formulario → WhatsApp */
  function initForm() {
    const f = $('#form'); if (!f) return;
    const nombre = $('#f-nombre'), err = $('#e-nombre'), ok = $('#form-ok');
    nombre.addEventListener('input', () => { if (nombre.value.trim()) { err.textContent = ''; nombre.removeAttribute('aria-invalid'); } });
    f.addEventListener('submit', e => {
      e.preventDefault();
      ok.textContent = '';
      if (!nombre.value.trim()) {
        err.textContent = 'Cuéntanos tu nombre para poder atenderte.';
        nombre.setAttribute('aria-invalid', 'true'); nombre.focus(); return;
      }
      if (!WHATSAPP_NUMBER) { ok.textContent = 'Por ahora escríbenos al correo maredamanagement@gmail.com.'; return; }
      const needs = $$('input[name="need"]:checked', f).map(i => i.value);
      const tel = $('#f-tel').value.trim(), msg = $('#f-msg').value.trim();
      let t = `Hola Mareda Management Group, soy ${nombre.value.trim()}.`;
      t += needs.length ? ` Quiero información sobre: ${needs.join(', ')}.` : ' Quiero información sobre sus servicios inmobiliarios.';
      if (msg) t += ` ${msg}`;
      if (tel) t += ` Mi teléfono: ${tel}.`;
      ok.textContent = 'Abriendo WhatsApp…';
      window.open(waUrl(t), '_blank', 'noopener');
    });
  }

  /* ---------------------------------------------------------------- Scroll maestro */
  const bar = $('.progress i');
  const light = $$('[data-theme="light"]');
  let lastY = scrollY, ticking = false;
  function onScroll() {
    const y = scrollY, h = vh();
    const max = doc.scrollHeight - h;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    // encabezado: se oculta al bajar, vuelve al subir; claro/oscuro según la sección bajo él
    if (header && !document.body.classList.contains('menu-open')) {
      header.classList.toggle('is-hidden', y > lastY + 4 && y > 240);
      if (y < lastY - 4 || y < 240) header.classList.remove('is-hidden');
      const probe = 40;
      const over = light.some(s => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; });
      header.classList.toggle('hd--light', over);
    }
    lastY = y;
    if (heroEl && !RM) heroEl.style.setProperty('--sp', clamp(y / h).toFixed(4));
    updManifest(); updServices(); updMethod(); updExpand(); updTiles(); updReel();
  }
  function schedule() { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); }

  function initLenis() {
    if (RM || !window.Lenis || !DESK() || !FINE) return;
    try {
      lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
      doc.classList.add('lenis');
      lenis.on('scroll', schedule);
      $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href'); if (id.length < 2) return;
        const t = document.querySelector(id); if (!t) return;
        e.preventDefault(); lenis.scrollTo(t, { offset: -70 });
      }));
    } catch (err) { lenis = null; }
  }

  function initMisc() {
    const tt = $('#to-top');
    if (tt) tt.addEventListener('click', () => { if (lenis) lenis.scrollTo(0); else scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });
  }

  /* ---------------------------------------------------------------- Arranque */
  function init() {
    initWhatsApp();
    initLoader();
    initMenu();
    initReveal();
    initManifest();
    initMethod();
    initServicesMobile();
    initTabs();
    initFaq();
    initForm();
    initReel();
    initMisc();
    initPointer();
    initHeroVisibility();
    initCanvas();
    initLenis();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    onScroll();
    setTimeout(onScroll, 600);
    setTimeout(onScroll, 2000);
    window.addEventListener('load', onScroll);
    if (!RM) requestAnimationFrame(loop);
    else if (lenis) requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
