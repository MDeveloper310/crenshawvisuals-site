(() => {
  /* posters: only the hero poster loads up front; others load when within ~1.5 screens */
  const posterVids = [...document.querySelectorAll('video[data-poster]')];
  const setPoster = v => { if (!v.poster && v.dataset.poster) v.poster = v.dataset.poster; };
  if ('IntersectionObserver' in window) {
    const pio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { setPoster(e.target); pio.unobserve(e.target); } }), { rootMargin: '150% 0px' });
    posterVids.forEach(v => pio.observe(v));
  } else posterVids.forEach(setPoster);

  const RM_PREF = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STOP = () => RM_PREF || document.documentElement.classList.contains('a11y-stop');
  let RM = STOP();
  const userPaused = new WeakSet();   // videos paused by the visitor or by Stop Animations
  const syncToggle = (btn, paused) => { if (!btn) return; btn.dataset.state = paused ? 'paused' : 'playing'; const base = btn.dataset.label || btn.getAttribute('aria-label').replace(/^(Pause|Play) /, ''); btn.dataset.label = base; btn.setAttribute('aria-label', (paused ? 'Play ' : 'Pause ') + base); const t = btn.querySelector('.vt-text'); if (t) t.textContent = (paused ? 'Play' : 'Pause') + (t.textContent.includes('previews') ? ' previews' : ''); };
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

  /* HERO: full-bleed montage video (phone 9:16, desktop 16:9) */
  const hv = $('.hero-video');
  if (hv) {
    const wide = matchMedia('(min-width: 900px)');
    const pick = () => {
      const d = wide.matches;
      hv.poster = d ? 'media/hero/hero-desktop.webp' : 'media/hero/hero-phone.webp';
      const want = d ? 'media/hero/hero-desktop.mp4' : 'media/hero/hero-phone.mp4';
      if (hv.getAttribute('src') !== want) { hv.setAttribute('src', want); hv.load(); }
      hv.muted = true; hv.defaultMuted = true; hv.setAttribute('muted', '');
      if (!STOP() && !userPaused.has(hv)) hv.play().catch(() => {});
    };
    const hbtn = $('.hero-toggle');
    if (hbtn) hbtn.addEventListener('click', () => { if (hv.paused) { userPaused.delete(hv); hv.play().catch(() => {}); } else { userPaused.add(hv); hv.pause(); } syncToggle(hbtn, hv.paused); });
    hv.addEventListener('play', () => syncToggle(hbtn, false)); hv.addEventListener('pause', () => syncToggle(hbtn, true));
    if (RM) { hv.removeAttribute('autoplay'); hv.pause(); pick(); hv.pause(); syncToggle(hbtn, true); }
    else {
      pick();
      wide.addEventListener ? wide.addEventListener('change', pick) : wide.addListener(pick);
      // iOS Low Power Mode blocks autoplay: start on first touch or scroll
      const kick = () => { if (hv.paused && !STOP() && !userPaused.has(hv)) hv.play().catch(() => {}); };
      ['touchstart', 'scroll', 'click'].forEach(ev => addEventListener(ev, kick, { passive: true, once: true }));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
      if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) kick(); else hv.pause(); }), { threshold: .05 }).observe(hv);
    }
  }

  /* SHOWCASE: Reel card grows from small to full screen, client names crossfade */
  const sc = $('#showcase');
  if (sc) document.documentElement.classList.toggle('rm', RM);
  if (sc && !RM) {
    const stage = $('.showcase-stage', sc), card = $('.sc-card', sc);
    const names = $$('.sc-name', sc), vids = $$('.sc-video', sc), dots = $$('.sc-dots i', sc);
    const cap = $('.sc-caption', sc);
    const CAPS = [['Omni San Francisco', 'The stay · Hotel'], ['Hilton Garden Inn', 'Hotel · Fairfield'], ['Fogão Gaúcho', 'Brazilian steakhouse · Vacaville'], ['Mäksē', 'Bananas Foster · Tableside']];
    let active = -1, visible = false, target = 1, cur = 1, raf = 0, running = false, queued = false;
    let scTop = 0, total = 1, S = 2;
    const measure = () => {
      const r = sc.getBoundingClientRect();
      scTop = r.top + scrollY;
      total = Math.max(1, sc.offsetHeight - stage.offsetHeight);
      const w = card.offsetWidth, h = card.offsetHeight;
      S = Math.max(stage.clientWidth / w, stage.clientHeight / h) * 1.02;
    };
    const loadClip = v => { if (!v.getAttribute('src')) { v.src = v.dataset.src; v.preload = 'auto'; v.load(); } };
    const startClip = v => { loadClip(v); v.play().catch(() => {}); };
    const setActive = i => {
      if (i === active) return; active = i;
      vids.forEach((v, k) => { v.classList.toggle('on', k === i); if (k === i) { if (visible && !STOP() && !userPaused.has(v)) startClip(v); } else if (v.getAttribute('src')) v.pause(); });
      if (vids[i + 1] && visible) loadClip(vids[i + 1]);
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      cap.innerHTML = '<b>' + CAPS[i][0] + '</b><span>' + CAPS[i][1] + '</span>';
    };
    const compute = () => {
      const p = clamp((scrollY - scTop) / total);
      target = 1 + (S - 1) * ease(seg(p, 0, .42));
      const slot = clamp((p - .08) / .92) * 4;
      const idx = Math.min(3, Math.floor(slot));
      names.forEach((n, k) => {
        let o;
        if (k === 0) o = 1 - seg(slot, .72, 1.12);
        else if (k === 3) o = seg(slot, 2.72, 3.12);
        else o = seg(slot, k - .28, k + .12) * (1 - seg(slot, k + .72, k + 1.12));
        n.style.opacity = o.toFixed(3);
        n.style.transform = 'scale(' + (1 + (1 - o) * .06).toFixed(3) + ')';
      });
      setActive(idx);
      sc.style.setProperty('--cap', (0.35 + .65 * ease(seg(p, .2, .42))).toFixed(3));
    };
    const loop = () => {
      raf = 0;
      if (queued) { queued = false; compute(); }
      cur += (target - cur) * .16;
      if (Math.abs(target - cur) < .0008) cur = target;
      card.style.setProperty('--s', cur.toFixed(4));
      if ((cur !== target || queued) && running) raf = requestAnimationFrame(loop);
    };
    const request = () => { queued = true; if (!raf && running) raf = requestAnimationFrame(loop); };
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', () => { measure(); request(); }, { passive: true });
    addEventListener('load', () => { measure(); request(); }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => {
        visible = e.isIntersecting; running = visible;
        if (visible) { measure(); queued = true; if (!raf) raf = requestAnimationFrame(loop); const v = vids[Math.max(0, active)]; if (v && !STOP() && !userPaused.has(v)) startClip(v); }
        else vids.forEach(v => { if (v.getAttribute('src')) v.pause(); });
      }), { threshold: 0 }).observe(sc);
      new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) loadClip(vids[0]); }), { rootMargin: '100% 0px' }).observe(sc);
    } else { visible = true; running = true; }
    measure(); setActive(0); compute(); cur = target; card.style.setProperty('--s', cur.toFixed(4));
    const sbtn = $('.sc-toggle', sc);
    if (sbtn) {
      sbtn.addEventListener('click', () => { const v = vids[Math.max(0, active)]; if (!v) return; if (v.paused) { userPaused.delete(v); startClip(v); syncToggle(sbtn, false); } else { userPaused.add(v); v.pause(); syncToggle(sbtn, true); } });
      vids.forEach(v => { v.addEventListener('play', () => { if (v.classList.contains('on')) syncToggle(sbtn, false); }); v.addEventListener('pause', () => { if (v.classList.contains('on') && userPaused.has(v)) syncToggle(sbtn, true); }); });
    }
    document.addEventListener('cv:a11y', e => { if (e.detail && e.detail.stop) { vids.forEach(v => v.pause()); } else if (!RM && visible) { const v = vids[Math.max(0, active)]; if (v && !userPaused.has(v)) startClip(v); } });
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
    { v: 'r4', t: 'Maria Marron', s: 'Managed Talent · Crenshaw Visuals Management' }
  ];
  const grid = $('#reels');
  REELS.forEach(r => {
    const el = document.createElement('button');
    el.className = 'reel reveal' + (r.feature ? ' reel-feature' : '');
    
    el.innerHTML = '<video muted playsinline loop preload="none" data-poster="media/posters/' + r.v + '.webp" data-src="media/preview/' + r.v + '.mp4"></video><span class="reel-play" aria-hidden="true">▶</span><span class="reel-meta"><b>' + r.t + '</b><span>' + r.s + '</span></span><span class="sr-only">, play Reel with sound</span>';
    el.addEventListener('click', () => openLB(r));
    grid.appendChild(el);
    if (FINE && !RM) {
      el.addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; el.style.setProperty('--ry', (x * 10) + 'deg'); el.style.setProperty('--rx', (-y * 10) + 'deg'); });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    }
  });

  /* lazy video: load near view, play in view, pause out of view */
  const vids = $$('video[data-src]:not(.sc-video)');
  const play = v => { if (!v.getAttribute('src')) { v.src = v.dataset.src; } const pr = v.play(); if (pr) pr.catch(() => {}); };
  const inView = new WeakSet();
  const aboutBtn = $('.about-toggle') || $('.talent-toggle'), bookBtn = $('.book-toggle'), reelsBtn = $('.reels-toggle');
  const btnFor = v => v.closest('.about-media') ? aboutBtn : v.closest('.talent-media') ? talentBtn : v.closest('.book-bg') ? bookBtn : null;
  const bindToggle = (btn, getVids) => { if (!btn) return; btn.addEventListener('click', () => { const vs = getVids(); const anyPlaying = vs.some(v => !v.paused); vs.forEach(v => { if (anyPlaying) { userPaused.add(v); v.pause(); } else { userPaused.delete(v); play(v); } }); syncToggle(btn, anyPlaying); }); };
  bindToggle(aboutBtn, () => [$('video', $('.about-media'))]);
  const talentBtn = $('.talent-toggle');
  bindToggle(talentBtn, () => [$('video', $('.talent-media'))]);
  $$('.talent-media video').forEach(v => { v.addEventListener('play', () => syncToggle(talentBtn, false)); v.addEventListener('pause', () => syncToggle(talentBtn, true)); });
  bindToggle(bookBtn, () => [$('video', $('.book-bg'))]);
  bindToggle(reelsBtn, () => $$('.reel video'));
  $$('video[data-src]').forEach(v => { const b = btnFor(v); if (b) { v.addEventListener('play', () => syncToggle(b, false)); v.addEventListener('pause', () => syncToggle(b, true)); } });
  document.addEventListener('cv:a11y', e => {
    const stop = !!(e.detail && e.detail.stop);
    if (hv) { if (stop) { userPaused.add(hv); hv.pause(); } else { userPaused.delete(hv); if (!RM) hv.play().catch(() => {}); } }
    $$('video[data-src]').forEach(v => { if (stop) { userPaused.add(v); v.pause(); } else { userPaused.delete(v); if (!RM && inView.has(v)) play(v); } });
  });
  if (!RM && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting) { if (!STOP() && !userPaused.has(v) && !(reelsBtn && reelsBtn.dataset.state === 'paused' && v.closest('.reel'))) play(v); } else if (v.src) v.pause(); }), { threshold: .35 });
    vids.forEach(v => io.observe(v));
    const ioT = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) inView.add(e.target); else inView.delete(e.target); }), { threshold: .35 });
    vids.forEach(v => ioT.observe(v));
  } else {
    // reduced motion: posters only, play on hover/focus
    vids.forEach(v => { const host = v.closest('.reel') || v; host.addEventListener('mouseenter', () => play(v)); host.addEventListener('mouseleave', () => v.pause()); host.addEventListener('focus', () => play(v)); host.addEventListener('blur', () => v.pause()); });
    [aboutBtn, talentBtn, bookBtn, reelsBtn].forEach(b => syncToggle(b, true));
  }

  /* reveal */
  const rv = $$('.reveal, .section-head, .for-grid article, .steps li, .pkg, .faq details');
  if (!RM && 'IntersectionObserver' in window) {
    rv.forEach(el => el.classList.add('reveal'));
    const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -5% 0px' });
    rv.forEach((el, i) => { el.style.transitionDelay = ((i % 4) * 70) + 'ms'; io2.observe(el); });
  }

  /* reduced-motion grid: show looping clips only if motion is allowed by the widget later; keep posters under reduced motion */
  const gridVids = $$('video[data-rm-grid]');


  /* lightbox */
  const lb = $('#lightbox'), lbv = $('video', lb), cap = $('.lb-cap', lb);
  function openLB(r) { vids.forEach(v => v.pause()); lbv.src = 'media/reels/' + r.v + '.mp4'; lbv.poster = 'media/posters/' + r.v + '.webp'; lbv.muted = false; cap.textContent = r.t + ' · ' + r.s; if (lb.showModal) lb.showModal(); else lb.setAttribute('open', ''); lbv.play().catch(() => {}); }
  function closeLB() { lbv.pause(); lbv.removeAttribute('src'); lbv.load(); lb.close ? lb.close() : lb.removeAttribute('open'); }
  $('.lb-close').addEventListener('click', closeLB);
  lb.addEventListener('click', e => { if (e.target === lb) closeLB(); });
  lb.addEventListener('close', () => { lbv.pause(); });


  /* INQUIRY FORM: chips, quantity sliders, budget slider, attachments -> FormSubmit */
  const form = $('#inquiry');
  if (form) {
    const STEPS = {
      reels: [['1 to 2', '1-2'], ['3 to 4', '3-4'], ['5 to 6', '5-6'], ['7 to 8', '7-8'], ['8 or more', '8+']],
      photos: [['1 to 2', '1-2'], ['3 to 4', '3-4'], ['5 to 6', '5-6'], ['7 to 8', '7-8'], ['8 or more', '8+']],
      website: [['1', '1'], ['2 to 3', '2-3'], ['4 to 6', '4-6'], ['7 or more', '7+']]
    };
    const UNIT = { reels: ' Reels', photos: ' photos or menu items', website: ' pages' };
    const BUDGET = [['$300', 300], ['$500', 500], ['$650', 650], ['$1,000', 1000], ['$1,500', 1500], ['$2,500', 2500], ['$5,000 or more', 5000]];
    const ALLOWED = ['suisun city', 'suisun', 'fairfield', 'vacaville', 'dixon', 'benicia', 'rio vista', 'davis', 'winters', 'napa', 'concord', 'walnut creek', 'san ramon', 'danville', 'pleasanton', 'sacramento', 'west sacramento', 'elk grove', 'roseville', 'folsom', 'woodland', 'livermore', 'dublin', 'lafayette', 'orinda', 'moraga', 'pleasant hill', 'clayton', 'martinez', 'rocklin', 'lincoln', 'granite bay', 'el dorado hills'];
    const chips = $$('input[data-chip]', form);
    const syncChips = () => chips.forEach(c => { const q = $('#qty-' + c.dataset.chip); if (q) { q.hidden = !c.checked; const r = $('input', q); r.disabled = !c.checked; } });
    chips.forEach(c => c.addEventListener('change', syncChips)); syncChips();
    const syncQty = k => { const r = $('#r-' + k); const [txt, short] = STEPS[k][+r.value]; r.setAttribute('aria-valuetext', txt + UNIT[k]); $('#o-' + k).textContent = short; };
    ['reels', 'photos', 'website'].forEach(k => { const r = $('#r-' + k); r.addEventListener('input', () => syncQty(k)); syncQty(k); });
    const rb = $('#r-budget');
    const syncBudget = () => { const [txt, n] = BUDGET[+rb.value]; rb.setAttribute('aria-valuetext', txt); $('#o-budget').textContent = txt.replace(' or more', '+'); $('#budget_flag').value = n < 650 ? 'under_floor' : ''; };
    rb.addEventListener('input', syncBudget); syncBudget();
    const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
    const syncCity = () => { const c = norm($('#f-city').value); $('#service_area').value = !c ? '' : (ALLOWED.some(a => c === a || c.split(' ca')[0].trim() === a || new RegExp('(^| )' + a + '( |$)').test(c)) ? 'in' : 'check'); };
    $('#f-city').addEventListener('input', syncCity);

    /* presets from CTAs */
    const PRESET = { 'Talent booking': 'talent', 'Website design': 'website', 'Reels': 'reels' };
    $$('[data-pkg]').forEach(a => a.addEventListener('click', () => { const k = PRESET[a.dataset.pkg]; const c = chips.find(x => x.dataset.chip === k); if (c && !c.checked) { c.checked = true; syncChips(); } }));

    /* attachments */
    const fi = $('#f-files'), list = $('#file-list'), ferr = $('#files-err'), fstat = $('#files-status'), zone = $('#attach');
    let files = [];
    const fmt = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
    const commit = () => { const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); fi.files = dt.files; };
    const render = () => {
      list.innerHTML = '';
      files.forEach((f, i) => { const li = document.createElement('li'); const nm = document.createElement('span'); nm.textContent = f.name + ' (' + fmt(f.size) + ')'; const b = document.createElement('button'); b.type = 'button'; b.className = 'file-remove'; b.setAttribute('aria-label', 'Remove ' + f.name); b.textContent = 'Remove'; b.addEventListener('click', () => { files.splice(i, 1); commit(); render(); fstat.textContent = f.name + ' removed'; const nx = $$('.file-remove', list)[Math.min(i, files.length - 1)]; (nx || fi).focus(); }); li.append(nm, b); list.appendChild(li); });
      const total = files.reduce((a, f) => a + f.size, 0); const over = total > 10 * 1048576; ferr.hidden = !over; fi.setAttribute('aria-invalid', over ? 'true' : 'false');
      return !over;
    };
    const addFiles = fl => { [...fl].forEach(f => { if (!files.some(x => x.name === f.name && x.size === f.size)) files.push(f); }); commit(); render(); fstat.textContent = files.length + (files.length === 1 ? ' file selected' : ' files selected'); };
    fi.addEventListener('change', () => { const picked = [...fi.files].filter(f => !files.includes(f)); const fresh = [...fi.files]; files = []; addFiles(fresh.length ? fresh : picked); });
    ['dragenter', 'dragover'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove('drag'); }));
    zone.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });

    /* validation */
    const checks = [
      ['name', i => !!i.value.trim()],
      ['email', i => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.value.trim())],
      ['business_or_instagram', i => !!i.value.trim()]
    ];
    const errId = { name: 'err-name', email: 'err-email', business_or_instagram: 'err-biz' };
    const label = { name: 'your name', email: 'a valid email address', business_or_instagram: 'your business name or Instagram handle' };
    const setErr = (n, bad) => { const i = form.elements[n]; i.classList.toggle('invalid', bad); i.setAttribute('aria-invalid', bad ? 'true' : 'false'); $('#' + errId[n]).hidden = !bad; };
    checks.forEach(([n]) => form.elements[n].addEventListener('input', () => { if (checks.find(c => c[0] === n)[1](form.elements[n])) setErr(n, false); }));
    form.addEventListener('submit', e => {
      const bad = [];
      checks.forEach(([n, ok]) => { const good = ok(form.elements[n]); setErr(n, !good); if (!good) bad.push(n); });
      const filesOk = render();
      const box = $('#form-errors');
      if (bad.length || !filesOk) {
        e.preventDefault();
        const msgs = bad.map(n => label[n]); if (!filesOk) msgs.push('attachments under 10 MB total');
        box.hidden = false; box.textContent = 'Please check: ' + msgs.join(', ') + '.';
        (bad.length ? form.elements[bad[0]] : fi).focus();
        return;
      }
      box.hidden = true;
      syncCity(); syncBudget();
      // send readable slider values
      ['reels', 'photos', 'website'].forEach(k => { const r = $('#r-' + k); if (!r.disabled) r.dataset.keep = r.value; });
      rb.dataset.keep = rb.value; rb.type = 'hidden'; rb.value = BUDGET[+rb.dataset.keep][0];
      ['reels', 'photos', 'website'].forEach(k => { const r = $('#r-' + k); r.type = 'hidden'; r.value = STEPS[k][+r.dataset.keep][1]; });
      const btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = 'Sending...';
    });
  }
})();