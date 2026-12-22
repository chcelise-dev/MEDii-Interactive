/* MEDii demo app.js — local HTML + HTTP. External media is only requested on a visitor click.
   CSS contract: .header.open nav.nav{display:block} · .hero>.slide.is-active is the visible slide
   · html[data-layout|data-banner|data-font] select the design-preview version · [hidden]{display:none!important}
   · [data-save].is-saved = filled heart · html.reduce-motion *{transition:none!important;animation:none!important}
   · place [data-status] (aria-live="polite") outside #draft so messages show while the draft is hidden. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  var L = +root.dataset.lang || 0, page = root.dataset.page || 'index', P = ['', 'en-', 'cn-'];
  var FILE = location.protocol === 'file:', KEY = 'medii-saved';
  var IDS = 'astro way tri hipro bella deep procare tune p96 p38 p74 p56 37_1 39_1 26_19 27_1 26_6 32_1 33_1 35_1'.split(' ');
  var T = {
    save: ['加入收藏', 'Save to wishlist', '加入收藏'],
    remove: ['移除收藏', 'Remove from wishlist', '移除收藏'],
    count: ['已收藏 # 項', '# saved items', '已收藏 # 项'],
    title: ['MEDii 詢價草稿', 'MEDii quote request draft', 'MEDii 询价草稿'],
    org: ['機構', 'Organisation', '机构'],
    name: ['姓名', 'Name', '姓名'],
    email: ['電子郵件', 'Email', '电子邮箱'],
    type: ['查詢類型', 'Enquiry type', '查询类型'],
    reply: ['回覆方式', 'Reply by', '回复方式'],
    viaEmail: ['電郵', 'Email', '电邮'],
    general: ['一般查詢', 'General enquiry', '一般查询'],
    items: ['選擇的產品', 'Selected products', '所选产品'],
    notes: ['需求說明', 'Needs', '需求说明'],
    none: ['請先收藏至少一項產品。', 'Please save at least one product first.', '请先收藏至少一项产品。'],
    ready: ['草稿已產生。', 'Draft created.', '草稿已生成。'],
    stale: ['內容已變更，請重新產生草稿。', 'Details changed — please create the draft again.', '内容已更改，请重新生成草稿。'],
    copied: ['已複製。', 'Copied.', '已复制。'],
    copyFail: ['無法複製，請手動選取文字。', 'Copy failed — please select the text manually.', '无法复制，请手动选择文字。'],
    downloaded: ['已下載文字檔。', 'Text file downloaded.', '已下载文本文件。'],
    waOpen: ['已開啟 WhatsApp，請在對話中按「傳送」。', 'WhatsApp opened — press Send there to deliver it.', '已打开 WhatsApp，请在对话中按「发送」。']
  };
  function t(k) { return T[k][L] || T[k][1]; }

  /* ---- design preview: layout / banner / font, kept in localStorage and in the URL ---- */
  var PKEY = 'medii-demo', OK = { layout: ['a', 'b', 'c'], banner: ['1', '2', '3'], font: ['1', '2', '3'], doors: ['1', '2', '3'] };
  var PK = Object.keys(OK), st = {}, kick = null;
  (function () {
    var saved = {}, q = new URLSearchParams(location.search);
    try { saved = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) {}
    PK.forEach(function (k) {
      var v = (q.get(k) || '').toLowerCase();
      if (OK[k].indexOf(v) < 0) v = saved[k];
      if (OK[k].indexOf(v) < 0) v = OK[k][0];
      st[k] = v;
    });
  })();
  function stamp(u) { // default choices stay out of the URL
    PK.forEach(function (k) {
      if (st[k] === OK[k][0]) u.searchParams.delete(k); else u.searchParams.set(k, st[k]);
    });
    return u;
  }
  function applyPrefs() {
    PK.forEach(function (k) {
      root.setAttribute('data-' + k, st[k]);
      var s = $('.demobar [data-pref="' + k + '"]');
      if (s) s.value = st[k];
    });
    try { localStorage.setItem(PKEY, JSON.stringify(st)); } catch (e) {}
    if (kick) kick();
  }
  applyPrefs();

  /* ---- saved state: guarded storage + file:// query propagation ---- */
  function clean(a) { return Array.isArray(a) ? IDS.filter(function (id) { return a.indexOf(id) > -1; }) : []; }
  function load() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return []; } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) {} }
  function has(id) { return ids.indexOf(id) > -1; }
  function dir(p) { return p.slice(0, p.lastIndexOf('/') + 1); }
  var qp = new URL(location.href).searchParams, ids = load(), add = qp.get('add');
  if (FILE && qp.has('ids')) ids = clean(qp.get('ids').split(','));
  if (FILE && location.hash.indexOf('#selection=') === 0) { ids = clean(location.hash.slice(11).split(',')); store(); }
  /* ---- visitor's sector: the last of the three sectors browsed in this visit ----
     The About page uses it to show that sector's photos first. It lives in sessionStorage, so it is
     forgotten when the tab closes. about.html?from=beauty|testing|education sets it directly (for links
     in adverts or messages); on file:// it travels in the address, like the saved list.
     A sector page always counts as its own sector, whatever the address says. */
  var SKEY = 'medii-sector', SECS = ['beauty', 'testing', 'education'];
  var from = (function () {
    var v = root.dataset.sector || '';
    if (SECS.indexOf(v) > -1) return v;
    v = (qp.get('from') || '').toLowerCase();
    if (v === 'none') return ''; // about.html?from=none shows the default order whatever was browsed before
    if (SECS.indexOf(v) > -1) return v;
    try { v = sessionStorage.getItem(SKEY); } catch (e) { v = ''; }
    return SECS.indexOf(v) > -1 ? v : '';
  })();
  if (from) { try { sessionStorage.setItem(SKEY, from); } catch (e) {} }
  // One writer for the address bar: saved list (file:// only) + preview choice.
  // force: reload if the address cannot be rewritten · fallback: keep the saved list in the hash on file://
  function syncUrl(force, fallback) {
    var u = stamp(new URL(location.href));
    u.searchParams.delete('add');
    if (FILE) u.searchParams.set('ids', ids.join(','));
    if (u.hash.indexOf('#selection=') === 0) u.hash = '';
    if (u.href === location.href) return;
    try { history.replaceState(null, '', u.href); } catch (e) {
      if (force) location.replace(u.href);
      else if (fallback && FILE) {
        try { var h = new URL(location.href); h.hash = 'selection=' + ids.join(','); history.replaceState(null, '', h.href); } catch (e2) {}
      }
    }
  }
  if (add !== null) { // saved.html?add=id — apply once, then drop the param
    if (IDS.indexOf(add) > -1) ids = clean(ids.concat(add));
    store();
  }
  syncUrl(add !== null);
  function links() {
    if (!FILE) return;
    $$('a[href]').forEach(function (a) {
      try {
        if (a.getAttribute('href').charAt(0) === '#') return;
        var u = new URL(a.href);
        if (u.protocol !== 'file:') return; if(u.pathname.endsWith('/'))u.pathname+='index.html'; if (!/\.html?$/i.test(u.pathname)) return;
        u.searchParams.set('ids', ids.join(','));
        if (from) u.searchParams.set('from', from);
        a.href = u.href;
      } catch (e) {}
    });
  }
  function render() {
    $$('[data-count]').forEach(function (c) {
      var s = t('count').replace('#', ids.length);
      c.textContent = ids.length; c.title = s; c.setAttribute('aria-label', s);
    });
    $$('[data-save]').forEach(function (b) {
      var on = has(b.dataset.save), txt = t(on ? 'remove' : 'save'), s = $('[data-save-label]', b);
      b.classList.toggle('is-saved', on); b.setAttribute('aria-pressed', on);
      var model=b.closest('.card,.product,.saved-row,.ix-item'); var modelName=model && model.querySelector('h3,h1,strong,.ix-name'); b.setAttribute('aria-label',txt+(modelName?' '+modelName.textContent:'')); b.title = txt; if (s) s.textContent = txt;
    });
    $$('.saved-list [data-item]').forEach(function (r) { r.hidden = !has(r.dataset.item); });
    var e = $('[data-empty]'); if (e) e.hidden = ids.length > 0;
    links();
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-save]'); if (!b) return;
    e.preventDefault();
    var id = b.dataset.save; if (IDS.indexOf(id) < 0) return;
    ids = has(id) ? ids.filter(function (x) { return x !== id; }) : clean(ids.concat(id));
    store(); syncUrl(false, true); render(); stale();
  });
  // Internal links carry the preview choice, so it survives where storage is unavailable (some file:// setups).
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.protocol !== location.protocol || a.host !== location.host || (!/\.html$/.test(a.pathname) && !a.pathname.endsWith('/'))) return;
    a.href = stamp(new URL(a.href)).href;
  }, true);
  window.addEventListener('storage', function (e) { if (!FILE && e.key === KEY) { ids = load(); render(); stale(); } });

  /* ---- language switch: same page, keep hash and preview choice ---- */
  $$('select[data-language]').forEach(function (s) {
    s.value = L;
    s.addEventListener('change', function () {
      var v = +s.value; if (!(v in P)) return;
      var u = stamp(new URL(P[v] + page + '.html', document.baseURI || location.href));
      if (FILE) u.searchParams.set('ids', ids.join(','));
      if (from && (FILE || qp.has('from'))) u.searchParams.set('from', from);
      u.hash = location.hash.indexOf('#selection=') === 0 ? '' : location.hash;
      location.href = u.href;
    });
  });

  /* ---- light / dark mode: light by default, the visitor's choice is remembered ---- */
  $$('[data-theme-toggle]').forEach(function (b) {
    function set(dark) {
      if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
      b.setAttribute('aria-pressed', dark);
    }
    set(root.getAttribute('data-theme') === 'dark');
    b.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') !== 'dark';
      set(dark);
      try { localStorage.setItem('medii-theme', dark ? 'dark' : 'light'); } catch (e) {}
    });
  });

  /* ---- About page: the same sections for every visitor, their own sector's photos first ----
     The order in the HTML is the default (and what search engines read). Sections are moved, never
     added, removed or reworded. Education and unknown visitors keep the default order. */
  (function () {
    var ORDER = {
      beauty: ['intro', 'fair', 'exhibitions', 'company', 'projects'],
      testing: ['intro', 'projects', 'company', 'fair', 'exhibitions']
    };
    var want = ORDER[from], list = $$('[data-about-block]'), by = {};
    if (!want || list.length !== want.length) return;
    var parent = list[0].parentNode, after = list[list.length - 1].nextElementSibling;
    list.forEach(function (b) { if (b.parentNode === parent) by[b.getAttribute('data-about-block')] = b; });
    if (!want.every(function (k) { return by[k]; })) return;
    want.forEach(function (k) { parent.insertBefore(by[k], after); });
    root.setAttribute('data-from', from);
    // a link such as about.html#projects was scrolled to before the sections moved
    var target = null;
    try { target = location.hash.length > 1 && d.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
    if (target) target.scrollIntoView();
  })();

  /* ---- mobile menu ---- */
  var header = $('.header'), mb = $('[data-menu]');
  function menu(open) { if (!header) return; header.classList.toggle('open', open); if (mb) mb.setAttribute('aria-expanded', open); }
  if (mb) { mb.setAttribute('aria-expanded', false); mb.addEventListener('click', function () { menu(!header.classList.contains('open')); }); }
  $$('nav.nav a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header && header.classList.contains('open')) { menu(false); if (mb) mb.focus(); }
  });

  /* ---- design preview bar (home page) ---- */
  var bar = $('.demobar');
  if (bar) {
    bar.addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-pref');
      if (OK[k] && OK[k].indexOf(e.target.value) > -1) { st[k] = e.target.value; applyPrefs(); syncUrl(); }
    });
    var reset = $('[data-pref-reset]', bar);
    if (reset) reset.addEventListener('click', function () {
      PK.forEach(function (k) { st[k] = OK[k][0]; });
      applyPrefs(); syncUrl();
    });
  }

  /* ---- hero carousel: 6 s autoplay, dashes, pause, swipe ---- */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('reduce-motion');
  (function () {
    var hero = $('.hero');
    if (!hero) return;
    var slides = [].filter.call(hero.children, function (el) { return el.classList.contains('slide'); });
    var reel = $('.reel', hero);
    if (slides.length < 2) { if (reel) reel.hidden = true; return; }
    var dashes = reel ? $$('.reel-dash', reel) : [], tog = reel && $('.reel-toggle', reel);
    var n = slides.length, i = 0, timer = 0;
    var paused = root.classList.contains('reduce-motion');
    slides.forEach(function (s, k) { if (s.classList.contains('is-active')) i = k; });

    function run() {
      clearTimeout(timer);
      if (reel) reel.classList.remove('is-run');
      // no timer while paused, in a background tab, or when the chosen layout hides the banner
      if (paused || d.hidden || !hero.getClientRects().length) return;
      if (reel) { void reel.offsetWidth; reel.classList.add('is-run'); }
      timer = setTimeout(function () { show(i + 1); }, 6000);
    }
    function show(k) {
      i = (k % n + n) % n;
      slides.forEach(function (s, j) {
        var on = j === i;
        s.classList.toggle('is-active', on);
        s.inert = !on;
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      dashes.forEach(function (b, j) {
        if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      run();
    }
    function label() {
      if (!tog) return;
      tog.setAttribute('aria-label', tog.getAttribute(paused ? 'data-play' : 'data-pause'));
      tog.textContent = tog.getAttribute(paused ? 'data-play-text' : 'data-pause-text');
    }
    if (reel) {
      reel.addEventListener('click', function (e) {
        var b = e.target.closest('.reel-dash');
        if (b) show(+b.getAttribute('data-go'));
      });
      reel.addEventListener('keydown', function (e) {
        var k = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 }[e.key];
        if (k === undefined || !e.target.closest('.reel-dash')) return;
        e.preventDefault();
        show(k);
        if (dashes[i]) dashes[i].focus();
      });
    }
    if (tog) tog.addEventListener('click', function () { paused = !paused; label(); run(); });

    var x0 = null, y0 = 0;
    hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show(i + (dx < 0 ? 1 : -1));
    }, { passive: true });

    d.addEventListener('visibilitychange', run);
    kick = run; // restart when the preview bar switches layout or banner
    label();
    show(i);
  })();

  /* ---- featured rail: native swipe via scroll-snap, plus arrows and mouse drag ---- */
  $$('[data-rail]').forEach(function (rail) {
    var sec = rail.closest('section') || d, prev = $('[data-rail-prev]', sec), next = $('[data-rail-next]', sec);
    function ends() {
      if (prev) prev.disabled = rail.scrollLeft < 4;
      if (next) next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4;
    }
    function go(dir) { rail.scrollBy({ left: dir * rail.clientWidth * 0.85, behavior: root.classList.contains('reduce-motion') ? 'auto' : 'smooth' }); }
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    rail.addEventListener('scroll', ends, { passive: true });
    window.addEventListener('resize', ends);
    var down = false, moved = false, sx = 0, sl = 0;
    rail.addEventListener('mousedown', function (e) { down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; });
    window.addEventListener('mousemove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 6) { moved = true; rail.classList.add('is-drag'); }
      if (moved) rail.scrollLeft = sl - dx;
    });
    window.addEventListener('mouseup', function () { down = false; rail.classList.remove('is-drag'); });
    rail.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    rail.addEventListener('dragstart', function (e) { e.preventDefault(); });
    ends();
  });

  /* ---- live search: partial words, hyphens/spaces normalised; each box filters its own section ---- */
  function norm(s) { s = String(s || '').toLowerCase(); if (s.normalize) s = s.normalize('NFKC'); return s.replace(/[\u2010-\u2015\-_]+/g, ''); }
  $$('[data-search]').forEach(function (search) {
    var scope = search.closest('section') || d;
    function filter() {
      var words = norm(search.value).split(/\s+/).filter(Boolean), shown = 0;
      $$('.grid .card', scope).forEach(function (c) {
        var hay = norm(c.getAttribute('data-key') || c.textContent).replace(/\s+/g, '');
        var ok = words.every(function (w) { return hay.indexOf(w) > -1; });
        if (!words.length && c.hasAttribute('data-extra')) ok = false; // extra cards appear only for a query
        c.hidden = !ok; if (ok) shown++;
      });
      $$('.group', scope).forEach(function (g) { g.hidden = !$$('.card', g).some(function (c) { return !c.hidden; }); });
      var none = $('[data-none]', scope); if (none) none.hidden = shown > 0;
    }
    search.addEventListener('input', filter); filter();
  });

  /* ---- quote draft (never sent) ---- */
  var form = $('#quote'), draft = $('#draft'), ta = draft && $('textarea', draft), status = $('[data-status]');
  function say(k) { if (status) status.textContent = k ? t(k) : ''; }
  function stale() { if (draft && !draft.hidden) { draft.hidden = true; if (ta) ta.value = ''; say('stale'); } }
  function bindContactFields(form, seminar) {
    function waOn() { return $$('input[name="contact"]', form).some(function (r) { return r.checked && r.value === 'whatsapp'; }); }
    /* reply preference: WhatsApp asks for a number */
    var waRow = $('[data-wa]', form), phone = waRow && $('input', waRow);
    var syncWa = function () { var on = waOn(); if (waRow) waRow.hidden = !on; if (phone) phone.required = on; };
    form.addEventListener('change', syncWa); syncWa();
    /* email domain suggestions: tap to complete the address */
    var em = $('input[name="email"]', form), sg = $('[data-suggest]', form);
    if (em && sg) {
      var suggest = function () {
        var v = em.value.trim(), at = v.indexOf('@'), local = at < 0 ? v : v.slice(0, at), part = at < 0 ? '' : v.slice(at + 1).toLowerCase(), any = false;
        $$('[data-domain]', sg).forEach(function (b) {
          var dm = b.getAttribute('data-domain'), show = !!local && dm.indexOf(part) === 0 && dm !== part;
          b.hidden = !show; if (show) { any = true; b.textContent = local + '@' + dm; }
        });
        sg.hidden = !any;
      };
      em.addEventListener('input', suggest);
      sg.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-domain]'); if (!b) return;
        em.value = em.value.trim().split('@')[0] + '@' + b.getAttribute('data-domain');
        sg.hidden = true; stale(); if (em.focus) em.focus();
      });
    }
    if (seminar && em) {
      var prefer = function () {
        var wa = waOn();
        em.parentNode.hidden = wa; em.required = !wa; em.disabled = wa;
        if (wa && sg) sg.hidden = true;
        if (phone) phone.disabled = !wa;
      };
      form.addEventListener('change', prefer);
      prefer();
    }
    return waOn;
  }

  /* ---- send by WhatsApp: a chat with the sales number (form[data-wa-to], from site.json) opens with the
     filled-in details already typed. WhatsApp sends nothing by itself — the customer presses Send there. ---- */
  function waLink(form, text) { return 'https://wa.me/' + form.getAttribute('data-wa-to') + '?text=' + encodeURIComponent(text); }
  function waOpen(url) {
    var w = null;
    try { w = window.open(url, '_blank'); } catch (e) {}
    if (w) { try { w.opener = null; } catch (e) {} } else location.href = url; // pop-up blocked: continue in this tab
  }
  function waChosen(form) { // returns a check for "was this submit made with the form's WhatsApp button?"
    var last = null;
    form.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button[type="submit"]'); if (b) last = b; });
    return function (e) { var b = e.submitter || last; last = null; return !!(b && b.hasAttribute('data-wa-send') && form.getAttribute('data-wa-to')); };
  }

  var interest = $('#interest-form'), toggle = $('#interest-toggle');
  if (interest && toggle) {
    var emailLink = toggle.getAttribute('href'), original = toggle.textContent;
    var preferWa = bindContactFields(interest, true), interestViaWa = waChosen(interest);
    toggle.setAttribute('role', 'button');
    toggle.setAttribute('aria-controls', 'interest-form');
    toggle.setAttribute('aria-expanded', 'false');
    function expandInterest(open) {
      interest.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? toggle.getAttribute('data-collapse') : original;
      if (open) {
        var name = $('input[name="name"]', interest);
        name.focus({preventScroll:true});
        interest.scrollIntoView({behavior:'instant',block:'start'});
      } else {
        toggle.focus();
        toggle.scrollIntoView({block:'nearest'});
      }
    }
    toggle.addEventListener('click', function(e){e.preventDefault();expandInterest(interest.hidden);});
    toggle.addEventListener('keydown', function(e){if(e.key===' '){e.preventDefault();expandInterest(interest.hidden);}});
    interest.addEventListener('keydown', function(e){if(e.key==='Escape'){e.preventDefault();expandInterest(false);}});
    interest.addEventListener('submit', function(e) {
      e.preventDefault();
      var send = interestViaWa(e);
      if (!interest.reportValidity()) return;
      var f = interest.elements, wa = preferWa(), mail = new URL(emailLink);
      var rows = [mail.searchParams.get('body').split('\n')[0], '', t('name') + ' · ' + f.name.value.trim()];
      if (f.org.value.trim()) rows.push(t('org') + ' · ' + f.org.value.trim());
      if (f.role.value.trim()) rows.push(['職位','Role','职位'][L] + ' · ' + f.role.value.trim());
      if (f.topic.value.trim()) rows.push(['主題','Topic','主题'][L] + ' · ' + f.topic.value.trim());
      rows.push(t('reply') + ' · ' + (wa ? 'WhatsApp ' + f.phone.value.trim() : t('viaEmail') + ' ' + f.email.value.trim()));
      if (send) { waOpen(waLink(interest, rows.join('\n'))); return; }
      location.href = emailLink.split('&body=')[0] + '&body=' + encodeURIComponent(rows.join('\r\n'));
    });
  }
  if (form && draft && ta) {
    ta.readOnly = true;
    var originalTopics={"1":"主頁","2":"韓國醫美儀器","3":"WayBalm 3D毀滅線雕儀","4":"Plami-Tri 黑魔后","5":"Astrodome 光子注氧太空罩","6":"Bellasonic 2X Plus 細胞修復","7":"Deepwave 叮叮微波溶脂","8":"CELLEON 及 INSONIC 細胞美容機","9":"Hipro HIFU 系列","10":"Plami 無痕填充","11":"Apollo Duet & Cool Relax 深層導入","12":"SPONGE & Aqua Pro 漩渦淨化","13":"Bio-X 膠原逆齡槍","14":"Micool-S 冷凍溶脂","15":"ProCare XP 增肌減脂","16":"Gold Therapy 黃金銅離子","17":"YOZUM 肌能再生儀","18":"ACCUNIQ 體脂分析儀","19":"Miin 蜂巢激光","20":"Aroma 激光除毛","21":"Pentagon Grand 點陣激光","22":"CO₂ 激光儀","23":"Laser Pen 脫癦筆","24":"建築材料測試儀器","25":"ELE International 建築材料測試儀器","26":"混凝土測試儀器及壓磚機","27":"土壤測試儀器","28":"水泥測試儀器","29":"骨料測試儀器","30":"土木工程儀器","31":"教育器材","32":"手提電腦及平板電腦充電櫃","33":"手提電腦及平板電腦充電車","34":"輕便充電設備","35":"充電及同步設備","36":"衛生健康","37":"體脂分析儀及體脂磅","38":"Comalgum 鼻腔激光治療儀","39":"手術排煙器｜吸煙機","40":"關於麥廸","41":"聯絡麥廸科技"}, chosenTopic = qp.get('item');
    if (chosenTopic && /^\d+$/.test(chosenTopic) && originalTopics[chosenTopic] && form.elements.notes && !form.elements.notes.value) form.elements.notes.value = originalTopics[chosenTopic];
    var waOn = bindContactFields(form, false), viaWa = waChosen(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var send = viaWa(e);
      if (!form.checkValidity()) { form.reportValidity(); return; }

      var f = form.elements, wa = waOn();
      var types = $$('input[name="type"]', form).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      var out = [t('title'), new Date().toLocaleDateString('en-CA'), '',
        t('type') + ': ' + (types.length ? types.join(', ') : t('general')),
        t('name') + ': ' + f.name.value.trim(),
        t('org') + ': ' + f.org.value.trim(), t('email') + ': ' + f.email.value.trim(),
        t('reply') + ': ' + (wa ? 'WhatsApp ' + f.phone.value.trim() : t('viaEmail')), '',
        ids.length ? t('items') + ' (' + ids.length + ')' : t('general')];
      ids.forEach(function (id) {
        var a = $('.saved-list [data-item="' + id + '"] a');
        out.push('- ' + (a ? a.innerText.trim().replace(/\s+/g,' ') : id));
      });
      out.push('', t('notes') + ':', (f.notes && f.notes.value.trim()) || '-');
      ta.value = out.join('\n');
      var m = $('[data-mail]', draft), cc = form.getAttribute('data-cc');
      if (m) m.setAttribute('href', 'mailto:' + (form.getAttribute('data-to') || 'sales@medii.com.hk') + '?' + (cc ? 'cc=' + cc + '&' : '') +
        'subject=' + encodeURIComponent(t('title') + ' - ' + f.org.value.trim()) + '&body=' + encodeURIComponent(ta.value.replace(/\n/g, '\r\n')));
      var w = $('[data-wa-link]', draft), chat = form.getAttribute('data-wa-to') ? waLink(form, ta.value) : '';
      if (w && chat) w.setAttribute('href', chat);
      draft.hidden = false; say(send ? 'waOpen' : 'ready'); draft.scrollIntoView({block:'nearest'});
      if (send) waOpen(chat); // the draft stays on the page, with the same link, in case WhatsApp did not open
    });
    ['input', 'change'].forEach(function (ev) {
      form.addEventListener(ev, function (e) { if (!draft.contains(e.target)) stale(); });
    });
    var cp = $('[data-copy]'), dl = $('[data-download]');
    if (cp) cp.addEventListener('click', function () {
      function fb() { var r = false; ta.focus(); ta.select(); try { r = d.execCommand('copy'); } catch (e) {} say(r ? 'copied' : 'copyFail'); }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(function () { say('copied'); }, fb);
      else fb();
    });
    if (dl) dl.addEventListener('click', function () {
      var u = URL.createObjectURL(new Blob(['\ufeff', ta.value.replace(/\r?\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' }));
      var a = d.createElement('a'); a.href = u; a.download = 'medii-quote.txt';
      d.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 1000); say('downloaded');
    });
  }

  render();
})();

/* The trade fair photos stay on MEDii, including in the file preview. */
(function(){
  var dlg=document.querySelector('#expo-zoom');
  if (!dlg || !dlg.showModal) return;
  var items=Array.from(document.querySelectorAll('[data-expo-view] img'));
  var panel=dlg.querySelector('[data-photo]'), cap=dlg.querySelector('[aria-live]'), current=0, start;
  function show(i) {
    current=(i+items.length)%items.length;
    var img=items[current].cloneNode(false);
    img.loading='eager';
    panel.replaceChildren(img);
    cap.textContent=(current+1)+' / '+items.length+'　'+items[current].closest('figure').querySelector('figcaption').textContent;
  }
  items.forEach(function(img,i){img.parentNode.addEventListener('click',function(){show(i);dlg.showModal();});});
  dlg.querySelector('[data-close]').onclick=function(){dlg.close();};
  dlg.querySelector('[data-expo-prev]').onclick=function(){show(current-1);};
  dlg.querySelector('[data-expo-next]').onclick=function(){show(current+1);};
  dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close();});
  dlg.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(current-1);if(e.key==='ArrowRight')show(current+1);});
  panel.addEventListener('touchstart',function(e){start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  panel.addEventListener('touchend',function(e){if(!start)return;var x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;start=null;if(Math.abs(x)>48&&Math.abs(x)>Math.abs(y))show(current+(x>0?-1:1));},{passive:true});
})();

;(function browserDemo(){
 if(typeof document==='undefined'||!document.documentElement||!document.documentElement.style)return;
 const find=(q,p=document)=>p.querySelector(q),many=(q,p=document)=>Array.from(p.querySelectorAll(q));
 many('.mode-set').forEach(set=>{const tabs=many('[data-mode]',set),pics=many('.mode-photo',set);tabs.forEach((btn,i)=>btn.addEventListener('click',()=>{tabs.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));pics[j].hidden=i!==j;});}));});
 many('[data-film]').forEach(btn=>btn.addEventListener('click',()=>{
   const id=btn.dataset.film;if(!/^[A-Za-z0-9_-]{11}$/.test(id))return;
   const wrap=btn.parentElement,iframe=document.createElement('iframe'),anchor=document.createElement('a'),v=document.documentElement.lang;
   anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.href='https://www.youtube.com/watch?v='+id;
   anchor.textContent=v==='en'?'If the player is unavailable, open the original film':v==='zh-Hans'?'无法播放时，可在 YouTube 查看原片':'如未能播放，可在 YouTube 觀看原片';
   anchor.className='film-alternative';
   if(location.protocol==='file:'){btn.replaceWith(anchor);anchor.focus();return}
   iframe.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0';
   iframe.title=btn.getAttribute('aria-label');iframe.allowFullscreen=true;
   iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
   btn.replaceWith(iframe);wrap.appendChild(anchor);iframe.focus();
 }));
 many('.demo-extra').forEach(el=>el.addEventListener('toggle',()=>{if(!el.open)many('video',el).forEach(v=>v.pause())}));
 const box=find('#exhibit'),toggle=find('.motion-trigger');
 if(!box||!toggle||!window.requestAnimationFrame)return;
 const section=find('#equipment'),models=many('.view-model',box),steps=many('.steps button',box),chapters=many('.view-chapter',box),frame=find('.device-scene',box),reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
 const max=steps.length-1;
 let scheduled=false,which=-1,chosen=0;
 const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
 function draw(){
  scheduled=false;if(box.hidden)return;
  const br=box.getBoundingClientRect(),top=parseFloat(getComputedStyle(frame).top)||0;
  const shift=reduce.matches?chosen:limit((top-br.top)*max/Math.max(1,br.height-frame.offsetHeight),0,max);
  const active=Math.round(shift);
  if(which!==active){
   which=active;find('.view-index',box).textContent='0'+(which+1)+' / 04';
   steps.forEach((e,i)=>{chapters[i].hidden=i!==active;e.setAttribute('aria-pressed',String(i===active))});
  }
  frame.style.setProperty('--sweep',(shift*38)+'deg');
  models.forEach((e,i)=>{
    const d=i-shift,amt=Math.abs(d),delta=limit(d,-1.6,1.6);
    e.style.zIndex=String(6-Math.round(amt*2));
    e.style.opacity=String(limit(1-.66*amt,0,1));
    e.style.transform=`translate3d(${delta*55}%,${-delta*14}%,${-Math.abs(delta)*230}px) rotateY(${delta*-26}deg) rotateZ(${delta*5}deg) scale(${1-.18*Math.min(amt,1)})`;
  });
 }
 function redraw(){if(!box.hidden&&!scheduled){scheduled=true;requestAnimationFrame(draw)}}
 function step(n,first=false){
   chosen=n;draw();const r=box.getBoundingClientRect(),offset=parseFloat(getComputedStyle(frame).top)||0;
   const y=scrollY+r.top-(reduce.matches?98:offset)+(reduce.matches?0:n*(r.height-frame.offsetHeight)/max);
   if(first||!reduce.matches)window.scrollTo({top:y,behavior:reduce.matches?'instant':'smooth'});
 }
 function open(on){
  box.hidden=!on;toggle.setAttribute('aria-expanded',String(on));
  if(on){which=-1;step(0,true);find('.exit-view',box).focus({preventScroll:true})}
  else{toggle.focus({preventScroll:true});section.scrollIntoView({behavior:'instant',block:'start'})}
 }
 toggle.addEventListener('click',()=>open(box.hidden));find('.exit-view',box).addEventListener('click',()=>open(false));
 steps.forEach((e,i)=>e.addEventListener('click',()=>step(i)));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)open(false)});
 window.addEventListener('scroll',redraw,{passive:true});window.addEventListener('resize',redraw);
 if(reduce.addEventListener)reduce.addEventListener('change',redraw);
 if(new URLSearchParams(location.search).get('motion')==='1'&&section.getClientRects().length){
   const begin=()=>{open(true);requestAnimationFrame(()=>{window.scrollTo({top:scrollY+box.getBoundingClientRect().top-(reduce.matches?98:(parseFloat(getComputedStyle(frame).top)||0)),behavior:'instant'});draw()})};
   if(document.readyState==='complete')begin();else window.addEventListener('load',begin,{once:true});
 }
})();
