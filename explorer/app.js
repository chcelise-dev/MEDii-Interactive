/* MEDii Product Index — explorer.html (demo). Runs after app.js.
   The page is a plain product grid in the HTML. This script adds the "stage": one product at a
   time, with category tabs, a name wheel, a compare slot, sharing and a spec sheet.
   CSS contract (explorer.css): .ix[data-view="stage"|"grid"] · .ix[data-info="1"] opens the spec sheets
   · .ix-item.is-active is the product on stage · wheel buttons read --o (offset) and --a (distance)
   · .ix-compare[data-state="empty"|"picking"|"filled"].
   Saving stays in app.js: the toolbar heart clicks the product's own [data-save] button and mirrors it.
   The address keeps the selection as #id or #id+comparedId, so a link reopens the same view. */
(function () {
  'use strict';

  /* ---- pure helpers ---- */
  var core = {
    // "#astro" or "#astro+way" -> { a: 'astro', b: 'way' }; ids not in the list are dropped
    parseHash: function (hash, ids) {
      var p = String(hash || '').replace(/^#/, ''), out = { a: '', b: '' };
      try { p = decodeURIComponent(p); } catch (e) {}
      p = p.split('+');
      if (ids.indexOf(p[0]) > -1) out.a = p[0];
      if (out.a && p.length > 1 && p[1] !== out.a && ids.indexOf(p[1]) > -1) out.b = p[1];
      return out;
    },
    formatHash: function (a, b) { return a ? '#' + a + (b && b !== a ? '+' + b : '') : ''; },
    // the list has two ends: stepping past them stays on the first or last product
    step: function (i, delta, n) { return n > 0 ? Math.min(n - 1, Math.max(0, i + delta)) : -1; },
    // index of the value closest to target (-1 for an empty list)
    nearest: function (values, target) {
      var best = -1, gap = Infinity;
      values.forEach(function (v, i) { var g = Math.abs(v - target); if (g < gap) { gap = g; best = i; } });
      return best;
    }
  };
  if (typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = core; return; }

  var d = document, root = d.documentElement, app = d.querySelector('[data-ix]');
  if (!app) return;
  function $(s, c) { return (c || app).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || app).querySelectorAll(s)); }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt); }

  var track = $('[data-ix-track]'), items = track ? $$('[data-ix-item]', track) : [];
  if (!items.length) return;
  var ALL = items.map(function (el) { return el.getAttribute('data-ix-item'); });
  var T = {};
  try { T = JSON.parse(d.getElementById('ix-t').textContent) || {}; } catch (e) {}
  function t(k) { return T[k] || ''; }

  var tabs = $$('[data-ix-cat]'), gridSwitch = $('[data-ix-grid]'), wheel = $('[data-ix-wheel]'), list = wheel && $('ol', wheel);
  var saveBtn = $('[data-ix-save]'), infoBtn = $('[data-ix-info]'), shareBtn = $('[data-ix-share]');
  var nowNo = $('[data-ix-now-no]'), nowName = $('[data-ix-now-name]'), nowSub = $('[data-ix-now-sub]'), counter = $('[data-ix-count]');
  var cmp = $('[data-ix-compare]'), addBtn = cmp && $('.ix-add', cmp), picker = cmp && $('[data-ix-picker]', cmp);
  var options = cmp && $('[data-ix-options]', cmp), versus = cmp && $('[data-ix-versus]', cmp);
  var slotA = cmp && $('[data-ix-slot="a"]', cmp), slotB = cmp && $('[data-ix-slot="b"]', cmp);
  var live = $('[data-ix-live]'), toast = $('[data-ix-status]');
  var small = window.matchMedia ? matchMedia('(max-width:900px)') : { matches: false };
  var VKEY = 'medii-explorer';

  var cat = 'all', cur = '', other = '', view = 'stage', info = false, state = 'empty', ready = false, opener = null;

  function byId(id) { return items[ALL.indexOf(id)] || null; }
  function shown() { return items.filter(function (el) { return cat === 'all' || el.getAttribute('data-cat') === cat; }); }
  function text(el, sel) { var n = el && $(sel, el); return n ? n.textContent.trim() : ''; }
  function nameOf(id) { return text(byId(id), '.ix-name'); }
  function calm() { return root.classList.contains('reduce-motion'); }
  function say(msg) { if (live) live.textContent = msg; }
  var toastTimer = 0;
  function notify(msg) {
    if (!toast) return;
    toast.textContent = msg; clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.textContent = ''; }, 2600);
  }

  /* ---- name wheel: one option per product, built from the cards ---- */
  var opts = [];
  if (list) {
    items.forEach(function (el, i) {
      var li = d.createElement('li'), b = d.createElement('button');
      li.setAttribute('role', 'presentation');
      b.type = 'button'; b.id = 'ix-o-' + ALL[i];
      b.setAttribute('role', 'option'); b.setAttribute('data-ix-go', ALL[i]);
      b.setAttribute('aria-selected', 'false'); b.tabIndex = -1;
      b.textContent = nameOf(ALL[i]);
      li.appendChild(b); list.appendChild(li); opts.push(b);
    });
    on(list, 'click', function (e) {
      var b = e.target.closest && e.target.closest('[data-ix-go]');
      if (b) select(b.getAttribute('data-ix-go'));
    });
    on(list, 'keydown', function (e) {
      var vis = shown(), k = vis.indexOf(byId(cur)), n = vis.length, to;
      var delta = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[e.key];
      if (e.key === 'Home') to = 0; else if (e.key === 'End') to = n - 1;
      else if (delta) to = core.step(k, delta, n); else return;
      e.preventDefault();
      if (to < 0) return;
      select(vis[to].getAttribute('data-ix-item'));
      var b = opts[ALL.indexOf(cur)]; if (b) b.focus();
    });
  }
  function paintWheel(vis, el) {
    var k = vis.indexOf(el);
    opts.forEach(function (b, i) {
      var j = vis.indexOf(items[i]), o = j - k, a = Math.abs(o);
      b.parentNode.hidden = j < 0;
      b.style.setProperty('--o', String(o)); b.style.setProperty('--a', String(Math.min(a, 6)));
      b.classList.toggle('is-far', a > 5);
      b.setAttribute('aria-selected', String(j > -1 && o === 0));
      b.tabIndex = j > -1 && o === 0 ? 0 : -1;
    });
  }

  /* ---- selection ---- */
  function reveal(el) { // phones: bring the card to the middle of the swipe track
    if (view !== 'stage' || !small.matches || !track.scrollTo) return;
    track.scrollTo({ left: el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2, behavior: 'auto' });
  }
  function select(id, o) {
    o = o || {};
    var vis = shown(), el = byId(id);
    if (!el || vis.indexOf(el) < 0) el = vis[0];
    if (!el) return;
    cur = el.getAttribute('data-ix-item');
    if (other === cur) { other = ''; if (state === 'filled') setState('empty'); }
    items.forEach(function (it) { it.classList.toggle('is-active', it === el); });
    var k = vis.indexOf(el), place = (k + 1) + ' / ' + vis.length;
    paintWheel(vis, el);
    if (nowNo) nowNo.textContent = text(el, '.ix-no');
    if (nowName) nowName.textContent = nameOf(cur);
    if (nowSub) nowSub.textContent = text(el, '.ix-sub');
    if (counter) counter.textContent = place;
    mirrorSave(); fillSlots(); writeHash();
    if (!o.fromScroll) reveal(el);
    if (o.announce) say(nameOf(cur) + ' · ' + place);
  }
  function move(delta, announce) {
    var vis = shown(), k = core.step(vis.indexOf(byId(cur)), delta, vis.length);
    if (k > -1) select(vis[k].getAttribute('data-ix-item'), { announce: announce });
  }
  function writeHash() {
    if (!ready) return;
    var h = core.formatHash(cur, other);
    if (h === location.hash) return;
    try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) {}
  }

  /* ---- category tabs ---- */
  function setCat(c, o) {
    cat = tabs.some(function (b) { return b.getAttribute('data-ix-cat') === c; }) ? c : 'all';
    tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ix-cat') === cat)); });
    items.forEach(function (el) { el.hidden = !(cat === 'all' || el.getAttribute('data-cat') === cat); });
    if (state === "picking") closePicker(false);
    if (other && shown().indexOf(byId(other)) === -1) { other = ""; setState("empty"); }
    select(cur, o);
  }
  tabs.forEach(function (b) { on(b, 'click', function () { setCat(b.getAttribute('data-ix-cat'), { announce: true }); }); });

  /* ---- grid / stage ---- */
  function setView(v) {
    view = v === 'grid' ? 'grid' : 'stage';
    app.setAttribute('data-view', view);
    if (gridSwitch) gridSwitch.checked = view === 'grid';
    try { localStorage.setItem(VKEY, view); } catch (e) {}
    if (view === 'grid' && state === 'picking') closePicker(false);
    shield();
    select(cur);
  }
  on(gridSwitch, 'change', function () { setView(gridSwitch.checked ? 'grid' : 'stage'); });
  on(track, 'click', function (e) { // in the grid, a card opens on the stage instead of leaving the page
    if (view !== 'grid' || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('.ix-photo'), el = a && a.closest('[data-ix-item]');
    if (!el) return;
    e.preventDefault();
    cur = el.getAttribute('data-ix-item');
    setView('stage');
  });

  /* ---- toolbar: heart (app.js does the saving), spec sheet, share ---- */
  function mirrorSave() {
    var el = byId(cur), src = el && $('[data-save]', el);
    if (!src || !saveBtn) return;
    var saved = src.getAttribute('aria-pressed') === 'true';
    saveBtn.classList.toggle('is-saved', saved);
    saveBtn.setAttribute('aria-pressed', String(saved));
    saveBtn.setAttribute('aria-label', src.getAttribute('aria-label') || '');
    saveBtn.title = src.title || '';
  }
  on(saveBtn, 'click', function () {
    var el = byId(cur), src = el && $('[data-save]', el);
    if (src) src.click();
    mirrorSave();
  });
  if (window.MutationObserver) new MutationObserver(mirrorSave).observe(track, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });

  function setInfo(open) {
    info = !!open;
    app.setAttribute('data-info', info ? '1' : '0');
    if (infoBtn) infoBtn.setAttribute('aria-expanded', String(info));
  }
  on(infoBtn, 'click', function () { setInfo(!info); });

  function copy(s) {
    function fallback() {
      var ta = d.createElement('textarea'), ok = false;
      ta.value = s; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select();
      try { ok = d.execCommand('copy'); } catch (e) {}
      ta.remove(); if (shareBtn) shareBtn.focus();
      notify(t(ok ? 'copied' : 'copyFail'));
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(function () { notify(t('copied')); }, fallback);
    else fallback();
  }
  on(shareBtn, 'click', function () {
    var u = new URL(location.href);
    u.searchParams.delete('ids'); u.searchParams.delete('add');
    u.hash = core.formatHash(cur, other);
    var title = nameOf(cur) + (other ? ' / ' + nameOf(other) : '');
    if (navigator.share && /^https?:$/.test(u.protocol)) {
      navigator.share({ title: title, url: u.href }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(u.href); });
    } else copy(u.href);
  });

  /* ---- compare ---- */
  function shield() { // phones: compare covers the page, so the page behind it leaves the tab order
    var cover = view === 'stage' && small.matches && state !== 'empty';
    [$('.ix-rail'), $('.ix-top'), wheel, $('.ix-stage')].forEach(function (el) { if (el) el.inert = cover; });
  }
  function setState(s) {
    state = s;
    if (!cmp) return;
    cmp.setAttribute('data-state', s);
    if (addBtn) addBtn.hidden = s !== 'empty';
    if (picker) picker.hidden = s !== 'picking';
    if (versus) versus.hidden = s !== 'filled';
    $$('[data-ix-pick]').forEach(function (b) { b.setAttribute('aria-expanded', String(s === 'picking')); });
    shield();
  }
  function clone(id) {
    var c = byId(id).cloneNode(true);
    c.removeAttribute('data-ix-item'); c.setAttribute('data-ix-copy', id);
    c.classList.remove('is-active'); c.hidden = false;
    $$('img', c).forEach(function (img) { img.loading = 'eager'; });
    return c;
  }
  function fillSlots() {
    [[slotA, other ? cur : ''], [slotB, other]].forEach(function (p) {
      var slot = p[0], id = p[1];
      if (!slot || (slot.getAttribute('data-id') || '') === id) return;
      slot.setAttribute('data-id', id);
      if (id) slot.replaceChildren(clone(id)); else slot.replaceChildren();
    });
  }
  function openPicker(from) {
    if (!picker || !options) return;
    opener = from || null;
    options.replaceChildren.apply(options, ALL.filter(function (id) { return id !== cur && (cat === "all" || byId(id).getAttribute("data-cat") === cat); }).map(function (id) {
      var li = d.createElement('li'), b = d.createElement('button'), el = byId(id), img = $('img', el);
      var pic = d.createElement('img'), label = d.createElement('span'), strong = d.createElement('strong'), sub = d.createElement('small');
      b.type = 'button'; b.setAttribute('data-ix-option', id);
      if (id === other) b.setAttribute('aria-current', 'true');
      pic.src = img ? img.getAttribute('src') : ''; pic.alt = ''; pic.width = 40; pic.height = 40;
      strong.textContent = nameOf(id); sub.textContent = text(el, '.ix-sub');
      label.appendChild(strong); label.appendChild(sub); b.appendChild(pic); b.appendChild(label);
      li.appendChild(b); return li;
    }));
    setState('picking');
    var first = $('[aria-current="true"]', options) || $('button', options);
    if (first) first.focus();
  }
  function closePicker(refocus) {
    setState(other ? 'filled' : 'empty');
    if (refocus && opener && opener.focus && !opener.hidden) opener.focus();
  }
  function choose(id, quiet) {
    if (ALL.indexOf(id) < 0 || id === cur) return;
    other = id;
    setInfo(true); fillSlots(); setState('filled'); writeHash();
    if (quiet) return;
    var b = versus && $('[data-ix-swap]', versus); if (b) b.focus();
    say(t('versus').replace('{a}', nameOf(cur)).replace('{b}', nameOf(other)));
  }
  function clearCompare() {
    other = ''; fillSlots(); setState('empty'); writeHash();
    var b = small.matches || !addBtn ? $('.ix-sheet [data-ix-pick]') : addBtn;
    if (b) b.focus();
  }
  function swap() {
    if (!other) return;
    var a = cur, b = other;
    other = '';
    if (shown().indexOf(byId(b)) < 0) setCat('all'); // the compared product may be in another category
    select(b);
    choose(a);
  }
  on(app, 'click', function (e) {
    var el = e.target.closest && e.target.closest('[data-ix-pick],[data-ix-option],[data-ix-close],[data-ix-swap],[data-ix-clear]');
    if (!el) return;
    if (el.hasAttribute('data-ix-option')) choose(el.getAttribute('data-ix-option'));
    else if (el.hasAttribute('data-ix-close')) closePicker(true);
    else if (el.hasAttribute('data-ix-swap')) swap();
    else if (el.hasAttribute('data-ix-clear')) clearCompare();
    else if (state === 'picking') closePicker(true);
    else openPicker(el);
  });

  /* ---- keyboard, mouse wheel, touch ---- */
  on(d, 'keydown', function (e) {
    var tg = e.target, inside = function (sel) { return !!(tg && tg.closest && tg.closest(sel)); };
    if (e.key === 'Escape') { if (state === 'picking') { e.preventDefault(); closePicker(true); } return; }
    if (view !== 'stage' || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if (inside('select,input,textarea,[role="listbox"],[data-ix-compare]')) return;
    e.preventDefault();
    move(e.key === 'ArrowRight' ? 1 : -1, true);
  });
  var acc = 0, lastWheel = 0, lastStep = 0;
  function onWheel(e) { // desktop stage: the wheel turns the name list; at either end the page scrolls as usual
    if (view !== 'stage' || small.matches || e.ctrlKey) return;
    var sheet = e.target.closest && e.target.closest('.ix-info-in');
    if (sheet && sheet.scrollHeight > sheet.clientHeight + 1) return;
    var dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    if (!dy || Math.abs(e.deltaX) > Math.abs(dy)) return;
    var vis = shown(), k = vis.indexOf(byId(cur)), now = Date.now();
    if ((dy < 0 && k <= 0) || (dy > 0 && k >= vis.length - 1)) { acc = 0; return; }
    e.preventDefault();
    if (now - lastWheel > 400) acc = 0;
    lastWheel = now; acc += dy;
    if (Math.abs(acc) < 50 || now - lastStep < 160) return;
    lastStep = now; move(acc > 0 ? 1 : -1, true); acc = 0;
  }
  on(wheel, 'wheel', onWheel, { passive: false });
  on(track, 'wheel', onWheel, { passive: false });
  var x0 = null, y0 = 0;
  on(track, 'touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  on(track, 'touchend', function (e) { // tablets in the desktop layout; phones scroll the track natively
    if (x0 === null || view !== 'stage' || small.matches) { x0 = null; return; }
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0, far = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    x0 = null;
    if (Math.abs(far) > 40) move(far < 0 ? 1 : -1, true);
  }, { passive: true });
  var waiting = false;
  on(track, 'scroll', function () { // phones: the card nearest the middle is the selected one
    if (waiting || view !== 'stage' || !small.matches) return;
    waiting = true;
    requestAnimationFrame(function () {
      waiting = false;
      if (view !== 'stage' || !small.matches) return;
      var vis = shown(), mid = track.scrollLeft + track.clientWidth / 2;
      var k = core.nearest(vis.map(function (el) { return el.offsetLeft + el.offsetWidth / 2; }), mid);
      if (k > -1 && vis[k].getAttribute('data-ix-item') !== cur) select(vis[k].getAttribute('data-ix-item'), { fromScroll: true, announce: true });
    });
  }, { passive: true });

  /* ---- address and layout changes ---- */
  function fromHash(quiet) {
    var h = core.parseHash(location.hash, ALL);
    if (!h.a) return false;
    if (shown().indexOf(byId(h.a)) < 0) setCat('all');
    if (other && other !== h.b) { other = ''; fillSlots(); setState('empty'); }
    select(h.a);
    if (h.b && h.b !== other) choose(h.b, quiet);
    return true;
  }
  on(window, 'hashchange', function () { fromHash(true); });
  function relayout() { shield(); select(cur); }
  if (small.addEventListener) small.addEventListener('change', relayout); else if (small.addListener) small.addListener(relayout);

  /* ---- start ---- */
  $$('[data-ix-js]').forEach(function (el) { el.hidden = false; });
  var v = 'stage';
  try { if (localStorage.getItem(VKEY) === 'grid') v = 'grid'; } catch (e) {}
  setInfo(false); setState('empty');
  cur = core.parseHash(location.hash, ALL).a || ALL[0];
  if (core.parseHash(location.hash, ALL).a) v = 'stage'; // a shared link opens on the product itself
  setView(v);
  fromHash(true);
  ready = true;
})();
