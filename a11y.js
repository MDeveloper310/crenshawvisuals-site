/* Crenshaw Visuals accessibility tools. Native vanilla JS, no third-party overlay. */
(function () {
  'use strict';
  var KEY = 'cv-a11y';
  var root = document.documentElement;
  var DEF = { text: 100, contrast: false, gray: false, light: false, underline: false, readable: false, hlLinks: false, hlHeads: false, stop: false, guide: false };
  var state = {};
  try { state = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { state = Object.assign({}, DEF); }
  var ICON = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false"><circle cx="12" cy="4.2" r="2.2" fill="currentColor"/><path fill="currentColor" d="M3.6 7.1c2.7.8 5.5 1.2 8.4 1.2s5.7-.4 8.4-1.2a1 1 0 0 1 .6 1.9c-1.9.6-3.9 1-6 1.2v3.1l2.1 6.2a1 1 0 0 1-1.9.6L13.2 14h-2.4l-2 6.1a1 1 0 0 1-1.9-.6L9 13.3v-3.1c-2.1-.2-4.1-.6-6-1.2a1 1 0 0 1 .6-1.9z"/></svg>';

  var wrap = document.createElement('div');
  wrap.className = 'a11y';
  wrap.innerHTML =
    '<button class="a11y-btn" type="button" aria-label="Accessibility options" aria-haspopup="dialog" aria-expanded="false" aria-controls="a11y-panel">' + ICON + '</button>' +
    '<div class="a11y-overlay" hidden></div>' +
    '<div class="a11y-panel" id="a11y-panel" role="dialog" aria-modal="true" aria-labelledby="a11y-title" hidden>' +
      '<div class="a11y-head"><h2 id="a11y-title">Accessibility</h2><button class="a11y-close" type="button" aria-label="Close accessibility options">&times;</button></div>' +
      '<div class="a11y-body"><ul class="a11y-list"></ul>' +
      '<p class="a11y-status" role="status" aria-live="polite"></p></div>' +
      '<div class="a11y-foot"><button class="a11y-reset" type="button">Reset all settings</button><a class="a11y-stmt" href="accessibility.html">Accessibility statement</a></div>' +
    '</div>';
  document.body.appendChild(wrap);

  var btn = wrap.querySelector('.a11y-btn'), panel = wrap.querySelector('.a11y-panel'), overlay = wrap.querySelector('.a11y-overlay');
  var closeBtn = wrap.querySelector('.a11y-close'), list = wrap.querySelector('.a11y-list'), status = wrap.querySelector('.a11y-status');
  var ITEMS = [
    ['textUp', 'Increase Text', 'action'],
    ['textDown', 'Decrease Text', 'action'],
    ['contrast', 'High Contrast', 'toggle'],
    ['gray', 'Grayscale', 'toggle'],
    ['light', 'Dark Mode / Light Mode', 'toggle'],
    ['underline', 'Underline Links', 'toggle'],
    ['readable', 'Readable Font', 'toggle'],
    ['hlLinks', 'Highlight Links', 'toggle'],
    ['hlHeads', 'Highlight Headings', 'toggle'],
    ['stop', 'Stop Animations', 'toggle'],
    ['guide', 'Reading Guide', 'toggle']
  ];
  var rows = {};
  ITEMS.forEach(function (it) {
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'a11y-row'; b.dataset.key = it[0];
    b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', 'false');
    b.innerHTML = '<span class="a11y-label">' + it[1] + '</span><span class="a11y-state" aria-hidden="true"><span class="a11y-track"><i></i></span><span class="a11y-onoff">OFF</span></span>';
    b.addEventListener('click', function () { onRow(it[0]); });
    li.appendChild(b); list.appendChild(li); rows[it[0]] = b;
  });

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function setSwitch(k, on, text) {
    var b = rows[k]; b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.querySelector('.a11y-onoff').textContent = text || (on ? 'ON' : 'OFF');
    b.classList.toggle('is-on', !!on);
  }
  function syncUI() {
    setSwitch('textUp', state.text > 100, state.text > 100 ? state.text + '%' : 'OFF');
    setSwitch('textDown', state.text < 100, state.text < 100 ? state.text + '%' : 'OFF');
    ['contrast', 'gray', 'light', 'underline', 'readable', 'hlLinks', 'hlHeads', 'stop', 'guide'].forEach(function (k) { setSwitch(k, state[k]); });
    rows.light.querySelector('.a11y-label').textContent = state.light ? 'Dark Mode / Light Mode (Light)' : 'Dark Mode / Light Mode';
  }
  function fx() {
    var f = [];
    if (state.gray) f.push('grayscale(100%)');
    return f.join(' ');
  }
  function apply() {
    root.classList.toggle('a11y-contrast', !!state.contrast);
    root.classList.toggle('a11y-gray', !!state.gray);
    root.classList.toggle('a11y-light', !!state.light);
    root.classList.toggle('a11y-underline', !!state.underline);
    root.classList.toggle('a11y-readable', !!state.readable);
    root.classList.toggle('a11y-hl-links', !!state.hlLinks);
    root.classList.toggle('a11y-hl-heads', !!state.hlHeads);
    root.classList.toggle('a11y-stop', !!state.stop);
    root.classList.toggle('a11y-guide', !!state.guide);
    root.style.fontSize = state.text !== 100 ? state.text + '%' : '';
    var filter = fx();
    [].forEach.call(document.body.children, function (el) {
      if (el === wrap || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) return;
      el.style.filter = filter;
    });
    guide.hidden = !state.guide;
    syncUI();
    try { document.dispatchEvent(new CustomEvent('cv:a11y', { detail: { stop: !!state.stop } })); } catch (e) {}
  }
  function onRow(k) {
    if (k === 'textUp') { state.text = state.text < 160 ? Math.min(160, state.text + 10) : 100; status.textContent = 'Text size ' + state.text + '%'; }
    else if (k === 'textDown') { state.text = state.text > 80 ? Math.max(80, state.text - 10) : 100; status.textContent = 'Text size ' + state.text + '%'; }
    else { state[k] = !state[k]; status.textContent = rows[k].querySelector('.a11y-label').textContent + (state[k] ? ' on' : ' off'); }
    save(); apply();
  }
  wrap.querySelector('.a11y-reset').addEventListener('click', function () { state = Object.assign({}, DEF); save(); apply(); status.textContent = 'All accessibility settings reset'; });

  // reading guide
  var guide = document.createElement('div');
  guide.className = 'a11y-guide-bar'; guide.setAttribute('aria-hidden', 'true'); guide.hidden = true;
  document.body.appendChild(guide);
  function moveGuide(y) { guide.style.transform = 'translateY(' + (y - 18) + 'px)'; }
  document.addEventListener('mousemove', function (e) { if (state.guide) moveGuide(e.clientY); }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (state.guide && e.touches[0]) moveGuide(e.touches[0].clientY); }, { passive: true });
  document.addEventListener('touchstart', function (e) { if (state.guide && e.touches[0]) moveGuide(e.touches[0].clientY); }, { passive: true });

  // dialog behavior
  var lastFocus = null;
  function focusables() { return [].filter.call(panel.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])'), function (el) { return !el.disabled && el.offsetParent !== null; }); }
  function open() {
    lastFocus = document.activeElement;
    panel.hidden = false; overlay.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('a11y-open');
    closeBtn.focus();
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true; overlay.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('a11y-open');
    if (btn.offsetParent === null) { var fb = document.querySelector('#inquiry input, #inquiry select, #inquiry button'); if (fb) fb.focus(); return; }
    (lastFocus && lastFocus.focus ? lastFocus : btn).focus();
    if (document.activeElement !== btn) btn.focus();
  }
  btn.addEventListener('click', function () { panel.hidden ? open() : close(); });
  [].forEach.call(document.querySelectorAll('[data-a11y-open]'), function (b) { b.addEventListener('click', function () { open(); }); });
  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (panel.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      var f = focusables(); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  });
  // keep background inert for screen readers while open
  var mo = new MutationObserver(function () {
    var on = !panel.hidden;
    [].forEach.call(document.body.children, function (el) { if (el !== wrap && el !== guide && el.tagName !== 'SCRIPT') { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } });
  });
  mo.observe(panel, { attributes: true, attributeFilter: ['hidden'] });

  apply();

  // never cover the inquiry form: move the button (and panel) to the top-left while the booking section is on screen
  var book = document.getElementById('book');
  if (book && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { document.body.classList.toggle('form-in-view', e.isIntersecting); }); }, { threshold: 0 }).observe(book);
  }
})();
