(() => {
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* NAV */
  const nav = $('.nav');
  const onNav = () => nav.classList.toggle('solid', scrollY > innerHeight * 0.6);
  addEventListener('scroll', onNav, { passive: true }); onNav();
  $('#yr').textContent = new Date().getFullYear();

  /* LENS TEXT ON A CIRCLE */
  const lt = $('.lens-text');
  if (lt) {
    const txt = lt.textContent.repeat(2); lt.textContent = '';
    [...txt].forEach((ch, i, arr) => { const s = document.createElement('span'); s.textContent = ch; s.style.transform = 'rotate(' + (i * 360 / arr.length) + 'deg)'; lt.appendChild(s); });
  }

  /* HERO: scroll-scrubbed "through the lens" sequence */
  const hero = $('#hero');
  const FRAMES = window.CV_FRAMES || 92;
  const src = i => 'media/seq/f' + String(i + 1).padStart(3, '0') + '.jpg';
  if (RM) {
    hero.classList.add('static');
    $('.hero-fallback').style.setProperty('--clip', 'none');
    hero.style.setProperty('--clip', 'none');
    $('.lens').style.display = 'none';
  } else {
    const canvas = $('.hero-canvas'), ctx = canvas.getContext('2d');
    const imgs = new Array(FRAMES); let loaded = 0, current = -1;
    const load = (i, tries = 2) => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { imgs[i] = im; loaded++; res(); }; im.onerror = () => tries > 0 ? setTimeout(() => load(i, tries - 1).then(res), 700) : res(); im.src = src(i); });
    // first frame now, then keyframes, then the rest
    load(0).then(() => { draw(0, true, 0); const order = []; for (let s = 8; s >= 1; s = s >> 1) for (let i = 0; i < FRAMES; i += s) if (!order.includes(i)) order.push(i); let k = 0; const next = () => { if (k >= order.length) return; const batch = order.slice(k, k + 6); k += 6; Promise.all(batch.map(load)).then(() => { tick(); next(); }); }; next(); });
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * d; canvas.height = innerHeight * d; current = -1; tick(); };
    function nearest(i) { if (imgs[i]) return imgs[i]; for (let o = 1; o < FRAMES; o++) { if (imgs[i - o]) return imgs[i - o]; if (imgs[i + o]) return imgs[i + o]; } return null; }
    let lastS = -1;
    function draw(i, force, s) {
      if (s === undefined) s = lastS < 0 ? 0 : lastS;
      const im = nearest(i); if (!im || (i === current && s === lastS && !force)) return; current = i; lastS = s;
      const cw = canvas.width, ch = canvas.height, r = Math.max(cw / im.width, ch / im.height);
      const w0 = im.width * r, h0 = im.height * r, x0 = (cw - w0) / 2, y0 = (ch - h0) / 2;
      const ph = Math.min(ch * .78, 720 * (canvas.width / innerWidth)), pw = ph * im.width / im.height;
      const x1 = (cw - pw) / 2, y1 = (ch - ph) / 2, L = (a, b) => a + (b - a) * s;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(im, L(x0, x1), L(y0, y1), L(w0, pw), L(h0, ph));
    }
    const lens = $('.lens'), c0 = $('.c0'), cs = [$('.c1'), $('.c2'), $('.c3')], tc = $('.tc');
    const windows = [[.26, .44], [.47, .65], [.70, .88]];
    function tick() {
      const rect = hero.getBoundingClientRect();
      const total = hero.offsetHeight - innerHeight;
      const p = clamp(-rect.top / total);
      hero.style.setProperty('--p', p.toFixed(4));
      // frames
      const f = Math.round(p * (FRAMES - 1));
      const secs = f / 24; tc.textContent = '00:00:' + String(Math.floor(secs)).padStart(2, '0') + ':' + String(f % 24).padStart(2, '0');
      // aperture: circle opens, then reshapes into a 9:16 Reel
      const vmin = Math.min(innerWidth, innerHeight), diag = Math.hypot(innerWidth, innerHeight);
      const open = ease(seg(p, .06, .40));
      const shrink = ease(seg(p, .80, .98));
      draw(f, false, +shrink.toFixed(3));
      const portrait = innerWidth < innerHeight * .9;
      const sx = portrait ? 50 : 64, sy = portrait ? 29 : 50;
      const cx = sx + (50 - sx) * open, cy = sy + (50 - sy) * open;
      lens.style.left = cx + '%'; lens.style.top = cy + '%';
      let clip;
      if (shrink <= 0) { const rad = 0.30 * vmin + open * (diag * .75 - .30 * vmin); clip = 'circle(' + rad.toFixed(1) + 'px at ' + cx.toFixed(2) + '% ' + cy.toFixed(2) + '%)'; }
      else {
        const ph = Math.min(innerHeight * .78, 720), pw = ph * 9 / 16;
        const ty = (innerHeight - ph) / 2, tx = (innerWidth - pw) / 2;
        clip = 'inset(' + (ty * shrink).toFixed(1) + 'px ' + (tx * shrink).toFixed(1) + 'px ' + (ty * shrink).toFixed(1) + 'px ' + (tx * shrink).toFixed(1) + 'px round ' + (28 * shrink).toFixed(1) + 'px)';
      }
      canvas.style.setProperty('--clip', clip);
      canvas.style.setProperty('--zoom', (1.18 - .18 * open).toFixed(4));
      hero.style.setProperty('--lens', (1 + open * 5).toFixed(3));
      hero.style.setProperty('--lensO', (1 - seg(p, .08, .3)).toFixed(3));
      hero.style.setProperty('--vig', (.95 - .35 * open + .3 * shrink).toFixed(3));
      // copy
      const out = seg(p, .02, .12);
      c0.style.opacity = 1 - out; c0.style.transform = 'translateY(' + (-40 * out) + 'px)'; c0.style.pointerEvents = out > .5 ? 'none' : 'auto';
      cs.forEach((c, i) => { const [a, b] = windows[i]; const t = seg(p, a, a + .06) * (1 - seg(p, b - .06, b)); c.style.opacity = t; c.style.transform = 'translateY(calc(-40% + ' + ((1 - t) * 30) + 'px))'; });
    }
    let raf = 0; const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', size); size();
  }

  /* REELS */
  const REELS = [
    { v: 'r3', t: 'Fogão Gaúcho', s: 'Brazilian steakhouse · Vacaville', feature: true },
    { v: 'r8', t: 'Omni San Francisco', s: 'The stay · Hotel' },
    { v: 'r1', t: 'Mäksē', s: 'Bananas Foster · Tableside' },
    { v: 'r2', t: 'Hilton Garden Inn', s: 'Hotel · Fairfield' },
    { v: 'r6', t: 'Fogão Gaúcho', s: 'Rodizio night · Steakhouse' },
    { v: 'r5', t: 'Omni San Francisco', s: 'Holiday season · Hotel' },
    { v: 'r7', t: 'Omni San Francisco', s: 'In-room dining' },
    { v: 'r9', t: 'Omni San Francisco', s: 'Grand interiors' },
    { v: 'r4', t: 'After Dark', s: 'Lifestyle editorial' }
  ];
  const grid = $('#reels');
  REELS.forEach(r => {
    const el = document.createElement('button');
    el.className = 'reel reveal' + (r.feature ? ' reel-feature' : '');
    el.setAttribute('aria-label', 'Play ' + r.t + ' Reel with sound');
    el.innerHTML = '<video muted playsinline loop preload="none" poster="media/posters/' + r.v + '.jpg" data-src="media/reels/' + r.v + '.mp4"></video><span class="reel-play" aria-hidden="true">▶</span><span class="reel-meta"><b>' + r.t + '</b><span>' + r.s + '</span></span>';
    el.addEventListener('click', () => openLB(r));
    grid.appendChild(el);
    if (FINE && !RM) {
      el.addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; el.style.setProperty('--ry', (x * 10) + 'deg'); el.style.setProperty('--rx', (-y * 10) + 'deg'); });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    }
  });

  /* lazy video: load near view, play in view, pause out of view */
  const vids = $$('video[data-src]');
  const play = v => { if (!v.src) { v.src = v.dataset.src; } const pr = v.play(); if (pr) pr.catch(() => {}); };
  if (!RM && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting) play(v); else if (v.src) v.pause(); }), { threshold: .35 });
    vids.forEach(v => io.observe(v));
  } else {
    // reduced motion: posters only, play on hover/focus
    vids.forEach(v => { const host = v.closest('.reel') || v; host.addEventListener('mouseenter', () => play(v)); host.addEventListener('mouseleave', () => v.pause()); });
  }

  /* reveal */
  const rv = $$('.reveal, .section-head, .for-grid article, .steps li, .pkg, .faq details');
  if (!RM && 'IntersectionObserver' in window) {
    rv.forEach(el => el.classList.add('reveal'));
    const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -5% 0px' });
    rv.forEach((el, i) => { el.style.transitionDelay = ((i % 4) * 70) + 'ms'; io2.observe(el); });
  }

  /* lightbox */
  const lb = $('#lightbox'), lbv = $('video', lb), cap = $('.lb-cap', lb);
  function openLB(r) { vids.forEach(v => v.pause()); lbv.src = 'media/reels/' + r.v + '.mp4'; lbv.poster = 'media/posters/' + r.v + '.jpg'; lbv.muted = false; cap.textContent = r.t + ' · ' + r.s; if (lb.showModal) lb.showModal(); else lb.setAttribute('open', ''); lbv.play().catch(() => {}); }
  function closeLB() { lbv.pause(); lbv.removeAttribute('src'); lbv.load(); lb.close ? lb.close() : lb.removeAttribute('open'); }
  $('.lb-close').addEventListener('click', closeLB);
  lb.addEventListener('click', e => { if (e.target === lb) closeLB(); });
  lb.addEventListener('close', () => { lbv.pause(); });

  /* package buttons preselect */
  $$('[data-pkg]').forEach(a => a.addEventListener('click', () => { const s = $('select[name=pkg]'); [...s.options].forEach((o, i) => { if (o.text.startsWith(a.dataset.pkg)) s.selectedIndex = i; }); }));

  /* inquiry form -> mailto */
  $('#inquiry').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target; let ok = true;
    ['business', 'name'].forEach(n => { const i = f.elements[n]; const bad = !i.value.trim(); i.classList.toggle('invalid', bad); if (bad) ok = false; });
    if (!ok) { f.querySelector('.invalid').focus(); return; }
    const v = n => f.elements[n].value.trim();
    const subject = 'Reel inquiry: ' + v('business') + (v('city') ? ' (' + v('city') + ')' : '');
    const body = ['Business: ' + v('business'), 'Name: ' + v('name'), 'City: ' + v('city'), 'Instagram: ' + v('ig'), 'Package: ' + v('pkg'), '', v('msg')].join('\n');
    location.href = 'mailto:crenshawvisuals@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });
})();