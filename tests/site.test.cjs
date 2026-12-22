'use strict';
// Checks for the built demo site: static checks on every page, plus behavioural tests
// that execute the real app.js against a small simulated DOM (no browser or packages needed).
// Run after `node build.cjs`:   node tests/site.test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = process.argv[2] || path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) pass++; else { fail++; console.log('  FAIL: ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); }
}
function eq(a, b, name) { ok(JSON.stringify(a) === JSON.stringify(b), name, { got: a, want: b }); }

/* ---------------- mini DOM ---------------- */
const VOID = new Set(['meta', 'link', 'img', 'br', 'input', 'hr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const dec = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (m, k) => ENT[k]);

function parseSel(sel) {
  return sel.split(',').map(part => {
    const toks = part.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/);
    const chain = []; let comb = null;
    for (const tk of toks) {
      if (tk === '>') { comb = '>'; continue; }
      const m = /^([a-zA-Z0-9*]+)?((?:#[\w-]+|\.[\w-]+|\[[\w-]+(?:="[^"]*")?\])*)$/.exec(tk);
      if (!m) throw new Error('unsupported selector: ' + sel);
      const c = { tag: m[1] && m[1] !== '*' ? m[1].toLowerCase() : null, id: null, cls: [], attrs: [], comb: comb || ' ' };
      (m[2].match(/#[\w-]+|\.[\w-]+|\[[\w-]+(?:="[^"]*")?\]/g) || []).forEach(x => {
        if (x[0] === '#') c.id = x.slice(1);
        else if (x[0] === '.') c.cls.push(x.slice(1));
        else { const a = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(x); c.attrs.push([a[1], a[2]]); }
      });
      chain.push(c); comb = null;
    }
    return chain;
  });
}
function matchC(el, c) {
  if (c.tag && el.localName !== c.tag) return false;
  if (c.id && el.attrs.id !== c.id) return false;
  const cl = (el.attrs.class || '').split(/\s+/);
  if (!c.cls.every(x => cl.includes(x))) return false;
  return c.attrs.every(([n, v]) => n in el.attrs && (v === undefined || el.attrs[n] === v));
}
function matchChain(el, chain, i) {
  if (!matchC(el, chain[i])) return false;
  if (i === 0) return true;
  if (chain[i].comb === '>') return !!el.parentNode && matchChain(el.parentNode, chain, i - 1);
  for (let p = el.parentNode; p; p = p.parentNode) if (matchChain(p, chain, i - 1)) return true;
  return false;
}

class El {
  constructor(tag, attrs, env) {
    this.localName = tag; this.tagName = tag.toUpperCase(); this.attrs = attrs; this.env = env;
    this.children = []; this.childNodes = []; this.parentNode = null; this._l = {}; this.style = {}; this._v = undefined;
  }
  getAttribute(n) { return n in this.attrs ? this.attrs[n] : null; }
  setAttribute(n, v) { this.attrs[n] = String(v); }
  removeAttribute(n) { delete this.attrs[n]; }
  hasAttribute(n) { return n in this.attrs; }
  get id() { return this.attrs.id || ''; }
  get classList() {
    const el = this, get = () => (el.attrs.class || '').split(/\s+/).filter(Boolean), set = a => { el.attrs.class = a.join(' '); };
    return {
      contains: c => get().includes(c),
      add: c => { if (!get().includes(c)) set(get().concat(c)); },
      remove: c => set(get().filter(x => x !== c)),
      toggle: (c, on) => { const has = get().includes(c), want = on === undefined ? !has : !!on; if (want && !has) set(get().concat(c)); if (!want && has) set(get().filter(x => x !== c)); return want; }
    };
  }
  get dataset() {
    const el = this, k = p => 'data-' + String(p).replace(/[A-Z]/g, m => '-' + m.toLowerCase());
    return new Proxy({}, { get: (o, p) => el.attrs[k(p)], set: (o, p, v) => { el.attrs[k(p)] = String(v); return true; } });
  }
  get hidden() { return 'hidden' in this.attrs; }
  set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get inert() { return 'inert' in this.attrs; }
  set inert(v) { if (v) this.attrs.inert = ''; else delete this.attrs.inert; }
  get title() { return this.attrs.title || ''; }
  set title(v) { this.attrs.title = String(v); }
  get textContent() { return this.childNodes.map(n => n instanceof El ? n.textContent : n.text).join(''); }
  set textContent(v) { this.children = []; this.childNodes = [{ text: String(v) }]; }
  get innerText() { return this.textContent; }
  get value() {
    if (this._v !== undefined) return this._v;
    if (this.localName === 'select') { const o = this.querySelector('option[selected]') || this.querySelector('option'); return o ? o.attrs.value : ''; }
    return this.attrs.value || '';
  }
  set value(v) { this._v = String(v); }
  get href() { return new URL(this.attrs.href, this.env.location.href).href; }
  set href(v) { this.attrs.href = String(v); }
  get protocol() { return new URL(this.href).protocol; }
  get host() { return new URL(this.href).host; }
  get pathname() { return new URL(this.href).pathname; }
  matches(sel) { return parseSel(sel).some(ch => matchChain(this, ch, ch.length - 1)); }
  closest(sel) { for (let e = this; e; e = e.parentNode) if (e.matches(sel)) return e; return null; }
  contains(o) { for (let e = o; e; e = e.parentNode) if (e === this) return true; return false; }
  _all(out) { for (const c of this.children) { out.push(c); c._all(out); } return out; }
  querySelectorAll(sel) { const chains = parseSel(sel); return this._all([]).filter(e => chains.some(ch => matchChain(e, ch, ch.length - 1))); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  get nextElementSibling() { const p = this.parentNode; return (p && p.children[p.children.indexOf(this) + 1]) || null; }
  insertBefore(node, ref) {
    const old = node.parentNode;
    if (old) { old.children = old.children.filter(c => c !== node); old.childNodes = old.childNodes.filter(c => c !== node); }
    node.parentNode = this;
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i < 0) { this.children.push(node); this.childNodes.push(node); }
    else { this.childNodes.splice(this.childNodes.indexOf(ref), 0, node); this.children.splice(i, 0, node); }
    return node;
  }
  addEventListener(t, fn) { (this._l[t] = this._l[t] || []).push(fn); }
  getClientRects() { return this.env.displayed(this) ? [{}] : []; }
  get offsetWidth() { return 100; }
  focus() { this.env.document.activeElement = this; }
  scrollIntoView() {}
  remove() {}
}

// Strict on purpose: mis-nested or unclosed tags throw, so the parse doubles as a well-formedness check.
function parse(html, env) {
  const root = new El('#root', {}, env); let cur = root;
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|[^<]+/gi;
  let m;
  while ((m = re.exec(html))) {
    if (m[1]) {
      const tag = m[1].toLowerCase();
      if (cur.localName !== tag) throw new Error('</' + tag + '> closes while <' + cur.localName + '> is open, near: ' + html.slice(Math.max(0, m.index - 80), m.index + 20));
      cur = cur.parentNode;
    } else if (m[2]) {
      const tag = m[2].toLowerCase(), attrs = {};
      (m[3].match(/[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g) || []).forEach(a => {
        const k = a.indexOf('='); if (k < 0) { attrs[a.toLowerCase()] = ''; return; }
        let v = a.slice(k + 1).trim(); if (/^["']/.test(v)) v = v.slice(1, -1);
        attrs[a.slice(0, k).trim().toLowerCase()] = dec(v);
      });
      const el = new El(tag, attrs, env); el.parentNode = cur; cur.children.push(el); cur.childNodes.push(el);
      if (RAW.has(tag)) {
        const end = html.toLowerCase().indexOf('</' + tag, re.lastIndex);
        el.childNodes.push({ text: html.slice(re.lastIndex, end) });
        re.lastIndex = html.indexOf('>', end) + 1;
      } else if (!VOID.has(tag) && !m[4]) cur = el;
    } else if (m[0][0] !== '<') cur.childNodes.push({ text: dec(m[0]) });
  }
  if (cur !== root) throw new Error('unclosed <' + cur.localName + '>');
  return root;
}

/* ---------------- page environment ---------------- */
function loadPage(file, url, opts) {
  opts = opts || {};
  const env = { timers: [], now: 0, navigations: [], opened: [], docL: { cap: {}, bub: {} }, winL: {} };
  const root = opts.root || ROOT; // pages may come from a separate build (see 6c); app.js is always the project's own
  const store = new Map(Object.entries(opts.storage || {})), session = opts.session || new Map();
  let cur = new URL(url);
  env.location = {
    get href() { return cur.href; }, set href(v) { env.navigations.push(new URL(v, cur.href).href); },
    get protocol() { return cur.protocol; }, get host() { return cur.host; }, get search() { return cur.search; },
    get hash() { return cur.hash; }, get pathname() { return cur.pathname; },
    replace(v) { env.navigations.push('replace:' + new URL(v, cur.href).href); }
  };
  const tree = parse(fs.readFileSync(path.join(root, file), 'utf8'), env);
  const html = tree.children.find(c => c.localName === 'html');
  html.parentNode = null;
  // Stand-in for the stylesheet's display rules (see "Home layouts" in style.css).
  env.displayed = el => {
    const lay = html.attrs['data-layout'];
    for (let e = el; e; e = e.parentNode) {
      if (e.hidden) return false;
      const cl = (e.attrs.class || '').split(/\s+/);
      if ((cl.includes('hero') || cl.includes('gates')) && lay !== 'a') return false;
      if (cl.includes('features') && lay === 'c') return false;
      if (cl.includes('opener-b') && lay !== 'b') return false;
      if (cl.includes('opener-c') && lay !== 'c') return false;
    }
    return true;
  };
  const doc = env.document = {
    documentElement: html, hidden: false, readyState: 'interactive', activeElement: null,
    body: html.children.find(c => c.localName === 'body'),
    querySelectorAll: s => (html.matches(s) ? [html] : []).concat(html.querySelectorAll(s)),
    querySelector: s => doc.querySelectorAll(s)[0] || null,
    addEventListener: (t, fn, o) => { const b = (o === true || (o && o.capture)) ? env.docL.cap : env.docL.bub; (b[t] = b[t] || []).push(fn); },
    createElement: t => new El(t, {}, env), execCommand: () => true
  };
  env.fire = (el, type, props) => {
    const ev = Object.assign({ type, target: el, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }, props || {});
    (env.docL.cap[type] || []).forEach(f => f(ev));
    for (let e = el; e; e = e.parentNode) (e._l[type] || []).slice().forEach(f => f(ev));
    (env.docL.bub[type] || []).forEach(f => f(ev));
    return ev;
  };
  env.advance = ms => {
    const end = env.now + ms;
    for (;;) {
      const due = env.timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      env.timers = env.timers.filter(t => t !== due); env.now = due.at; due.fn();
    }
    env.now = end;
  };
  let tid = 0;
  const sandbox = {
    document: doc, location: env.location, URL, URLSearchParams, navigator: {}, console,
    history: { replaceState: (s, t, u) => { if (opts.noReplaceState) throw new Error('SecurityError'); cur = new URL(u, cur.href); } },
    localStorage: {
      getItem: k => { if (opts.noStorage) throw new Error('denied'); return store.has(k) ? store.get(k) : null; },
      setItem: (k, v) => { if (opts.noStorage) throw new Error('denied'); store.set(k, String(v)); }
    },
    sessionStorage: { // opts.session is a Map shared by the pages of one simulated visit
      getItem: k => { if (opts.noStorage) throw new Error('denied'); return session.has(k) ? session.get(k) : null; },
      setItem: (k, v) => { if (opts.noStorage) throw new Error('denied'); session.set(k, String(v)); }
    },
    setTimeout: (fn, ms) => { env.timers.push({ id: ++tid, fn, at: env.now + ms }); return tid; },
    clearTimeout: id => { env.timers = env.timers.filter(t => t.id !== id); },
    matchMedia: () => ({ matches: !!opts.reducedMotion }),
    addEventListener: (t, fn) => { (env.winL[t] = env.winL[t] || []).push(fn); },
    open: u => { if (opts.popupBlocked) return null; env.opened.push(String(u)); return {}; },
    isSecureContext: false
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  // inline head scripts first (the pre-paint snippet), then the deferred app.js — same order as a browser
  html.querySelectorAll('script').forEach(s => {
    if (!s.attrs.src && s.attrs.type !== 'application/ld+json') vm.runInContext(s.textContent, sandbox, { filename: file + ':inline' });
  });
  env.afterInline = [html.attrs['data-layout'], html.attrs['data-banner'], html.attrs['data-font']].join('');
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), sandbox, { filename: 'app.js' });
  env.html = html; env.store = store; env.q = s => doc.querySelector(s); env.qa = s => doc.querySelectorAll(s);
  env.url = () => cur;
  env.prefs = () => [html.attrs['data-layout'], html.attrs['data-banner'], html.attrs['data-font']].join('');
  return env;
}
const HTTP = 'http://localhost:8000/', FILEBASE = 'file:///site/';

/* ================= 1. static checks on every page ================= */
console.log('1. static checks');
const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html'));
const built = pages.filter(f => f !== 'workflow.html');
const idsOf = {}, trees = {};
for (const f of pages) {
  const env = { location: { href: HTTP + f }, displayed: () => true, document: {} };
  let tree;
  try { tree = parse(fs.readFileSync(path.join(ROOT, f), 'utf8'), env); } catch (e) { ok(false, f + ' is well-formed HTML', e.message); continue; }
  trees[f] = tree; pass++;
  const ids = tree._all([]).map(e => e.attrs.id).filter(Boolean);
  idsOf[f] = new Set(ids);
  ok(ids.length === idsOf[f].size, f + ': no duplicate ids', ids.filter((x, i) => ids.indexOf(x) !== i));
}
for (const f of pages) {
  const tree = trees[f]; if (!tree) continue;
  const all = tree._all([]);
  for (const e of all) {
    const src = e.attrs.src;
    if (src && !/^https?:/.test(src)) ok(fs.existsSync(path.join(ROOT, src.split('?')[0])), f + ': file exists ' + src);
    if (e.localName === 'link' && e.attrs.rel === 'stylesheet') ok(fs.existsSync(path.join(ROOT, e.attrs.href)), f + ': stylesheet exists');
    const bg = /url\(([^)]+)\)/.exec(e.attrs.style || '');
    if (bg) ok(fs.existsSync(path.join(ROOT, bg[1])), f + ': background image exists ' + bg[1]);
    if (e.localName === 'a' && 'href' in e.attrs) {
      const h = e.attrs.href;
      if (/^(https?:|mailto:|tel:)/.test(h)) continue;
      const m = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(h), target = m[1] || f;
      const exists = fs.existsSync(path.join(ROOT, target));
      ok(exists, f + ': link target exists ' + h);
      if (exists && m[3] && m[3].length > 1 && idsOf[target]) {
        const state = /(^|-)explorer[.]html$/.test(target) && m[3].match(/^#([a-z0-9_]+)[+]([a-z0-9_]+)$/);
        if (state) {
          const items = trees[target].querySelectorAll('[data-ix-item]').map(item=>item.attrs['data-ix-item']);
          ok(state[1] !== state[2] && items.includes(state[1]) && items.includes(state[2]), f+': comparison link points to two valid models');
        } else ok(idsOf[target].has(decodeURIComponent(m[3].slice(1))), f + ': anchor exists ' + h);
      }
    }
  }
  if (f !== 'workflow.html') {
    const html = tree.children.find(c => c.localName === 'html');
    eq(all.filter(e => e.localName === 'h1').length, 1, f + ': exactly one <h1>');
    eq([html.attrs['data-layout'], html.attrs['data-banner'], html.attrs['data-font']], ['a', '1', '1'], f + ': default preview attributes in markup');
    ok(all.some(e => e.localName === 'script' && !e.attrs.src && /medii-demo/.test(e.textContent)), f + ': pre-paint script present');
    const isHome = /(^|-)index\.html$/.test(f);
    eq(all.filter(e => (e.attrs.class || '') === 'demobar').length, isHome ? 1 : 0, f + ': preview bar only on the home page');
    ok(all.every(e => !('data-prev' in e.attrs) && !('data-next' in e.attrs)), f + ': old arrow controls are gone');
  }
}
eq(built.length, 99, 'page count: 33 pages × 3 languages');
ok(['seminars.html', 'en-seminars.html', 'cn-seminars.html'].every(f => pages.includes(f)), 'seminars page exists in three languages');
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
eq((css.match(/{/g) || []).length, (css.match(/}/g) || []).length, 'style.css braces balance');
eq((css.match(/\(/g) || []).length, (css.match(/\)/g) || []).length, 'style.css parentheses balance');
for (const k of ['layout="b"', 'layout="c"', 'banner="1"', 'banner="2"', 'banner="3"', 'font="1"', 'font="2"', 'font="3"'])
  ok(css.includes('[data-' + k + ']'), 'style.css has rules for data-' + k);
{ // the preview styles must not restyle or hide classes that the rest of the site already uses
  const lines = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8').split('\n');
  const cut = lines.findIndex(l => l.includes('DESIGN PREVIEW')) - 1;
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
  // the Dec 2026 revision block is deliberately site-wide (red accent, enquiry form, about page), so it is checked separately
  const rev = lines.findIndex(l => l.includes('Dec 2026 revision'));
  const added = strip(lines.slice(cut, rev < 0 ? undefined : rev).join('\n'));
  const bare = new Set(); // classes that open a selector in the added CSS, i.e. are styled wherever they appear
  added.replace(/([^{}]+)\{/g, (m, sel) => {
    let depth = 0, part = '';
    const done = () => { const c = /^\s*\.([a-zA-Z][\w-]*)/.exec(part); if (c) bare.add(c[1]); part = ''; };
    for (const ch of sel) { // split on top-level commas only, so :is(.a,.b) stays in one piece
      if (ch === '(') depth++; else if (ch === ')') depth--;
      if (ch === ',' && depth === 0) done(); else part += ch;
    }
    done();
  });
  for (const prefix of ['','en-','cn-']) {
    for (const slug of ['about','testing']) {
      const f=prefix+slug+'.html';
      const photos=trees[f]._all([]).filter(e=>e.localName==='img' && /^assets\/project-/.test(e.attrs.src)).map(e=>e.attrs.src);
      eq(photos,['hzmb','airport','tko-lam-tin','shatin-central','heung-yuen-wai'].map(k=>'assets/project-'+k+'.webp'),f+' preserves the five original infrastructure photos in source order');
    }
    for (const slug of ['index','about']) {
      const f=prefix+slug+'.html';
      const list=trees[f]._all([]).filter(e=>e.localName==='img' && /about_[237]\.webp/.test(e.attrs.src));
      eq(list.length,3,f+' contains the three Sisters exhibition pictures');
      const album = trees[f]._all([]).filter(e=>e.localName==='img' && /^assets\/sbp28-/.test(e.attrs.src)).map(e=>e.attrs.src);
      eq(album,[5,3,7,6,1,2,4].map(i=>'assets/sbp28-'+i+'.webp'),f+' all 7 original photos from 12 May 2026, booth first');
      const copy=trees[f].textContent;
      ok(copy.includes('F14–F15') && !copy.includes('20265') && !/存檔照片|存档照片|Archive photo/i.test(copy),f+' correct 2026 booth and captions');
    }
    const sem=trees[prefix+'seminars.html']._all([]), ids=sem.map(e=>e.attrs.id);
    ok(ids.indexOf('kim')>=0 && ids.indexOf('kim')<ids.indexOf('interest'),prefix+'seminar speaker before registration');
    const page=trees[prefix+'seminars.html'].textContent;
    ok(page.indexOf('NMN Repair Oil')>=0 && page.indexOf('NMN Repair Oil')<page.indexOf('Hotel ICON'),prefix+' 2026 seminar before 2025 recap');
    ok(sem.some(e=>e.attrs.src==='assets/seminar26-1.webp'),prefix+' seminar photo present');
    for(const [slug,h] of [['way','eq-notes'],['p96','pd']]){
      const cls=trees[prefix+slug+'.html']._all([]).map(e=>e.attrs.class);
      ok(cls.indexOf(h)>=0 && cls.indexOf(h)<cls.lastIndexOf('grid'),prefix+slug+' product details before related products');
    }
  }
  const elsewhere = new Set();
  // The two project sections intentionally reuse the home page photo cards.
  // All other parts of the about and testing pages are still checked.
  const inProjectGrid = e => {
    for (let n=e; n; n=n.parentNode) if(n.attrs && n.attrs.id==='projects') return true;
    return false;
  };
  built.filter(f => !/(^|-)(index|seminars|way)\.html$/.test(f)).forEach(f => trees[f]._all([]).filter(e=>!inProjectGrid(e)).forEach(e => (e.attrs.class || '').split(/\s+/).filter(Boolean).forEach(c => elsewhere.add(c))));
  // .footer is the one deliberate site-wide addition (underlined "Switch sector" link in the copyright line)
  eq([...bare].filter(c => elsewhere.has(c) && c !== 'footer').sort(), [], 'preview styles do not restyle classes used on untouched pages');
  const lead = ['catalogue.html', 'about.html', 'tri.html'].map(f => trees[f]._all([]).filter(e => e.localName === 'p' && e.attrs.class === 'lead').length);
  eq(lead, [1, 1, 1], 'intro paragraphs (p.lead) are still present on catalogue, about and product pages');
  ok(!/(^|[{},\s])\.lead\s*[{,:]/.test(added), 'preview styles never target .lead');
  for (const f of built) {
    const n = trees[f]._all([]).filter(e => (e.attrs.class || '').split(/\s+/).includes('opener')).length;
    eq(n, /(^|-)index\.html$/.test(f) ? 2 : 0, f + ': alternative first screens exist only on the home page');
  }
}
{ // every class used by the changed pages has a style rule (hooks without styling are listed explicitly)
  const used = new Set();
  ['index.html', 'seminars.html', 'way.html'].forEach(f => trees[f]._all([]).forEach(e => (e.attrs.class || '').split(/\s+/).filter(Boolean).forEach(c => used.add(c))));
  const hooks = ['icon', 'reveal', 'pt-tall', 'opener-b', 'gate', 'gate-text', 'hero-copy', 'features', 'exhibitions', 'expo-main', 'expo-side', 'slide'];
  const unstyled = [...used].filter(c => !hooks.includes(c) && !new RegExp('\\.' + c + '(?![\\w-])').test(css));
  eq(unstyled.sort(), [], 'no unstyled classes on the changed pages');
}

{ // all six MEDii campaigns have local original files, live text and a model-specific composition in every language
  const supplied = ['hipro-v15.webp','plami.webp','celleon.webp','procare-xp.webp','ele.webp','charge-and-sync.webp'];
  const from = path.join(ROOT, 'MEDii homepage photos');
  for (const f of supplied) {
    const copy = path.join(ROOT, 'assets/banners', f.toLowerCase());
    ok(fs.existsSync(copy) && (!fs.existsSync(path.join(from, f)) || fs.readFileSync(copy).equals(fs.readFileSync(path.join(from, f)))), 'home banner ' + f + ' is the supplied photo, unaltered');
  }
  for (const f of ['index.html', 'en-index.html', 'cn-index.html']) {
    const sec = trees[f]._all([]).filter(e => e.localName === 'section' && e.attrs.class === 'ob');
    eq(sec.length, 1, f + ': one original-banner section');
    if (!sec[0]) continue;
    const kids = trees[f]._all([]).filter(e => e.localName === 'section' && e.parentNode === sec[0].parentNode).map(e => e.attrs.class);
    eq(kids.indexOf('ob'), kids.indexOf('gates') + 1, f + ': the banners come straight after the first screen');
    const items=sec[0].querySelectorAll('a.ob-item');
    eq(items.map(e=>e.attrs['data-range']), supplied.map(x=>x.split('.')[0]), f+': six campaigns in the original order');
    eq(sec[0].querySelectorAll('.ob-row').map(r=>r.children.length), [2,2,2], f+': campaign pairs');
    eq(items.map(e=>e.querySelector('h3').textContent), ['Hipro V15','Plami','Celleon','ProCare XP','ELE International','Charge & Sync'], f+': model headings');
    ok(items.every(a=>a.querySelector('.ob-kind').textContent && a.querySelector('.ob-label').textContent && a.querySelector('.ob-go').textContent), f+': every link has readable text');
    ok(items.every(a=>a.querySelector('.ob-art').attrs['aria-hidden']==='true' && !a.querySelector('img[src="assets/banners/'+a.attrs['data-range']+'.webp"]')), f+': no full posters or redundant screen-reader text');
    const models=[['face','hipro'],['plami'],['console'],['fitness','procare'],['press','bridge','crane'],['cart','case','locker','hub']];
    items.forEach((a,j)=>ok(models[j].every(m=>a.querySelector('.ob-'+m)),f+': subjects match '+a.attrs['data-range']));
    const parts=sec[0].querySelectorAll('image');
    ok(parts.length===8 && parts.every(m=>fs.existsSync(path.join(ROOT,m.attrs.href)) && m.attrs.href.startsWith('assets/banners/') && m.attrs['clip-path'].startsWith('url(#medii-crop-')), f+': source photos inside the matching masks');
  }
  const en = trees['en-index.html']._all([]).filter(e => e.attrs.class === 'ob-item').map(a => a.attrs.href);
  eq(en, ['en-hipro.html', 'en-beauty.html', 'en-beauty.html', 'en-procare.html', 'en-testing.html', 'en-education.html'], 'English banners open English pages');
  ok(css.includes('.ob-row{grid-template-columns:minmax(0,1fr)}') && css.includes("data:image/webp;base64,"+fs.readFileSync(path.join(ROOT,'assets/campaign/celleon-machine-mask.webp')).toString('base64')), 'mobile stacking and Celleon subject mask');
}

/* ================= 2. preview switching ================= */
console.log('2. preview switching');
for (const [prefix, lang] of [['', 'zh-Hant'], ['en-', 'en'], ['cn-', 'zh-Hans']]) {
  const p = loadPage(prefix + 'index.html', HTTP + prefix + 'index.html');
  eq(p.prefs(), 'a11', lang + ': defaults are layout A, banner 1, font 1');
  eq(p.qa('.demobar select').map(s => s.value), ['a', '1', '1', '1'], lang + ': selects show the defaults');
  eq(p.qa('.demobar select').map(s => s.querySelectorAll('option').length), [3, 3, 3, 3], lang + ': three options per control');
  ok(p.displayed(p.q('.hero')) && !p.displayed(p.q('.opener-b')) && !p.displayed(p.q('.opener-c')), lang + ': layout A shows only the banner first screen');
  const sel = k => p.q('.demobar [data-pref="' + k + '"]');
  let combos = 0;
  for (const a of 'abc') for (const b of '123') for (const c of '123') {
    sel('layout').value = a; p.fire(sel('layout'), 'change');
    sel('banner').value = b; p.fire(sel('banner'), 'change');
    sel('font').value = c; p.fire(sel('font'), 'change');
    if (p.prefs() === a + b + c && JSON.stringify(JSON.parse(p.store.get('medii-demo'))) === JSON.stringify({ layout: a, banner: b, font: c, doors: '1' })) combos++;
  }
  eq(combos, 27, lang + ': all 27 layout × banner × font combinations apply and are remembered');
  eq(p.url().search, '?layout=c&banner=3&font=3', lang + ': the address reflects the choice');
  ok(!p.displayed(p.q('.hero')) && p.displayed(p.q('.opener-c')) && !p.displayed(p.q('.features')), lang + ': layout C swaps the first screen');
  sel('layout').value = 'b'; p.fire(sel('layout'), 'change');
  ok(!p.displayed(p.q('.hero')) && !p.displayed(p.q('.gates')) && p.displayed(p.q('.opener-b')) && p.displayed(p.q('.features')), lang + ': layout B swaps the first screen');
  eq(p.qa('.opener-b .trio-card').length, 3, lang + ': layout B has three division panels');
  sel('layout').value = 'zzz'; p.fire(sel('layout'), 'change');
  eq(p.prefs(), 'b33', lang + ': an invalid value is ignored');
  p.fire(p.q('[data-pref-reset]'), 'click');
  eq(p.prefs(), 'a11', lang + ': reset restores the defaults');
  eq(p.url().search, '', lang + ': reset clears the address');
  eq(p.qa('.demobar select').map(s => s.value), ['a', '1', '1', '1'], lang + ': reset updates the selects');
}
{
  const p = loadPage('index.html', HTTP + 'index.html?layout=C&banner=3&font=2');
  eq(p.afterInline, 'c32', 'pre-paint script applies the URL choice before app.js runs');
  eq(p.prefs(), 'c32', 'URL parameters select the version (case-insensitive)');
  eq(p.qa('.demobar select').map(s => s.value), ['c', '3', '2', '1'], 'selects follow the URL');
  eq(JSON.parse(p.store.get('medii-demo')), { layout: 'c', banner: '3', font: '2', doors: '1' }, 'URL choice is remembered');
}
{
  const mem = { 'medii-demo': JSON.stringify({ layout: 'b', banner: '2', font: '3' }) };
  const p = loadPage('index.html', HTTP + 'index.html', { storage: mem });
  eq(p.afterInline, 'b23', 'pre-paint script applies the remembered choice');
  eq(p.prefs(), 'b23', 'remembered choice is restored on the next visit');
  eq(p.url().search, '?layout=b&banner=2&font=3', 'remembered choice is written to the address');
  const q = loadPage('index.html', HTTP + 'index.html?layout=a', { storage: mem });
  eq([q.afterInline, q.prefs()], ['a23', 'a23'], 'an explicit URL value beats the remembered one');
}
{
  const p = loadPage('index.html', HTTP + 'index.html?layout=x&banner=9&font=%3Cscript%3E', { storage: { 'medii-demo': '{"layout":"q","banner":7,"font":["3"]}' } });
  eq([p.afterInline, p.prefs()], ['a11', 'a11'], 'garbage in URL and storage falls back to defaults');
  const q = loadPage('index.html', HTTP + 'index.html', { storage: { 'medii-demo': 'not json' } });
  eq([q.afterInline, q.prefs()], ['a11', 'a11'], 'corrupt storage is ignored');
}
{
  const p = loadPage('way.html', HTTP + 'way.html', { storage: { 'medii-demo': JSON.stringify({ layout: 'c', banner: '3', font: '2' }) } });
  eq(p.prefs(), 'c32', 'inner pages pick up the chosen version (the font applies site-wide)');
  ok(!p.q('.demobar'), 'inner pages have no preview bar');
  ok(!!p.q('.eq-notes'), 'WayBalm page has the technical notes');
  ok(!loadPage('tri.html', HTTP + 'tri.html').q('.eq-notes'), 'other product pages do not');
}

/* ================= 3. navigation keeps the choice ================= */
console.log('3. navigation');
{
  const p = loadPage('index.html', HTTP + 'index.html?layout=b&font=3');
  const a = p.q('.footer nav a');
  p.fire(a, 'click');
  eq(new URL(a.href).search, '?layout=b&font=3', 'internal links carry the choice');
  const x = loadPage('astro.html', HTTP + 'astro.html?font=3');
  const ext = x.qa('a[href]').find(a => /^https:/.test(a.attrs.href));
  const before = ext.attrs.href; x.fire(ext, 'click');
  eq(ext.attrs.href, before, 'external links are left untouched');
  const lang = p.q('select[data-language]'); lang.value = '1'; p.fire(lang, 'change');
  eq(p.navigations, [HTTP + 'en-index.html?layout=b&font=3'], 'language switch keeps the choice');
}
{
  const p = loadPage('seminars.html', HTTP + 'seminars.html#kim');
  const lang = p.q('select[data-language]'); lang.value = '2'; p.fire(lang, 'change');
  eq(p.navigations, [HTTP + 'cn-seminars.html#kim'], 'language switch works on the seminars page and keeps the anchor');
  ok(/^mailto:sales@medii\.com\.hk\?(cc=[^&]+&)?subject=/.test(p.q('#interest a.btn').attrs.href), 'registration link retains the email fallback');
  for (const f of ['index.html', 'en-index.html', 'cn-index.html', 'seminars.html', 'en-seminars.html', 'cn-seminars.html']) {
    const btns = trees[f]._all([]).filter(e => e.localName === 'a' && (e.attrs.class || '') === 'btn' && e.parentNode.attrs.class === 'up-side');
    const ui=loadPage(f,HTTP+f), trigger=ui.q('#interest-toggle'), panel=ui.q('#interest-form');
    ok(!!panel && panel.hidden, f+' form closed until requested');
    ui.fire(trigger,'click');
    ok(!panel.hidden && ui.navigations.length===0 && ui.document.activeElement===ui.q('#interest-form input[name="name"]'), f+' first click focuses visitor name without leaving');
    ui.fire(trigger,'click');ok(panel.hidden, f+' form closes on second activation');
    ok(btns.length === 1 && /^mailto:sales@medii\.com\.hk\?(cc=[^&]+&)?subject=[^&]+&body=/.test(btns[0].attrs.href), f + ': registration keeps the direct email fallback, with no second button');
    ok(!trees[f]._all([]).some(e => /#interest$/.test(e.attrs.href || '')) && !trees[f]._all([]).some(e => /sem-interest/.test(e.attrs.class || '')), f + ': no intermediate registration step');
  }
}
{ // file:// — how the demo is opened by double-clicking index.html
  const p = loadPage('index.html', FILEBASE + 'index.html?layout=c');
  eq(p.prefs(), 'c11', 'file://: URL choice applies');
  eq(p.url().search, '?layout=c&ids=', 'file://: address keeps the choice next to the saved list');
  const a = p.q('.footer nav a'); p.fire(a, 'click');
  const u = new URL(a.href);
  ok(u.protocol === 'file:' && u.searchParams.get('layout') === 'c' && u.searchParams.has('ids'), 'file://: links carry choice and saved list', a.href);
  const lang = p.q('select[data-language]'); lang.value = '1'; p.fire(lang, 'change');
  eq(p.navigations, [FILEBASE + 'en-index.html?layout=c&ids='], 'file://: language switch keeps both');
  const r = loadPage('index.html', FILEBASE + 'index.html', { noStorage: true, noReplaceState: true });
  eq(r.prefs(), 'a11', 'file:// with storage and history blocked: page still works');
  const s = r.q('.demobar [data-pref="banner"]'); s.value = '2'; r.fire(s, 'change');
  eq(r.prefs(), 'a21', 'file:// with storage and history blocked: switching still works');
  const b = r.q('.footer nav a'); r.fire(b, 'click');
  eq(new URL(b.href).searchParams.get('banner'), '2', 'file:// with storage blocked: links still carry the choice');
}

/* ================= 4. carousel ================= */
console.log('4. carousel');
{
  const p = loadPage('index.html', HTTP + 'index.html');
  const slides = p.qa('.hero .slide'), dashes = p.qa('.reel-dash'), tog = p.q('.reel-toggle'), reel = p.q('.reel');
  const active = () => slides.map(s => s.classList.contains('is-active') ? 'x' : '-').join('');
  const current = () => dashes.findIndex(b => b.attrs['aria-current'] === 'true');
  eq([slides.length, dashes.length], [3, 3], 'three slides, three dashes');
  eq([active(), current(), p.timers.length], ['x--', 0, 1], 'starts on slide 1 with autoplay running');
  ok(reel.classList.contains('is-run'), 'progress line animates');
  p.advance(5999); eq(active(), 'x--', 'still slide 1 just before 6 s');
  p.advance(1); eq([active(), current()], ['-x-', 1], 'advances to slide 2 at 6 s');
  eq(slides.map(s => s.inert), [true, false, true], 'inactive slides are inert');
  eq(slides.map(s => s.attrs['aria-hidden']), ['true', 'false', 'true'], 'inactive slides are aria-hidden');
  p.advance(12000); eq(active(), 'x--', 'wraps around after slide 3');
  p.fire(dashes[2], 'click'); eq([active(), current()], ['--x', 2], 'dash click jumps to that slide');
  p.advance(6000); eq(active(), 'x--', 'autoplay continues after a manual jump');
  p.fire(tog, 'click');
  eq([p.timers.length, tog.textContent, tog.attrs['aria-label'], reel.classList.contains('is-run')], [0, '播放', '開始自動播放', false], 'pause stops autoplay and relabels the button');
  p.advance(30000); eq(active(), 'x--', 'a paused carousel does not move');
  p.fire(dashes[0], 'keydown', { key: 'ArrowRight' }); eq(active(), '-x-', 'arrow keys move between slides while paused');
  p.fire(dashes[1], 'keydown', { key: 'End' }); eq(active(), '--x', 'End key goes to the last slide');
  p.fire(dashes[2], 'keydown', { key: 'ArrowRight' }); eq(active(), 'x--', 'ArrowRight wraps');
  p.fire(tog, 'click'); eq([p.timers.length, tog.textContent], [1, '暫停'], 'play resumes autoplay');
  const hero = p.q('.hero');
  p.fire(hero, 'touchstart', { touches: [{ clientX: 300, clientY: 100 }] });
  p.fire(hero, 'touchend', { changedTouches: [{ clientX: 200, clientY: 105 }] });
  eq(active(), '-x-', 'swipe left goes to the next slide');
  p.fire(hero, 'touchstart', { touches: [{ clientX: 200, clientY: 100 }] });
  p.fire(hero, 'touchend', { changedTouches: [{ clientX: 210, clientY: 300 }] });
  eq(active(), '-x-', 'vertical scrolling is not a swipe');
  const lay = p.q('.demobar [data-pref="layout"]');
  lay.value = 'b'; p.fire(lay, 'change');
  eq(p.timers.length, 0, 'autoplay stops while layout B hides the banner');
  lay.value = 'a'; p.fire(lay, 'change');
  eq(p.timers.length, 1, 'autoplay restarts when layout A is chosen again');
  p.document.hidden = true; (p.docL.bub.visibilitychange || []).forEach(f => f());
  eq(p.timers.length, 0, 'autoplay stops in a background tab');
  const r = loadPage('index.html', HTTP + 'index.html', { reducedMotion: true });
  eq([r.timers.length, r.q('.reel-toggle').textContent], [0, '播放'], 'reduced-motion visitors start paused');
  const en = loadPage('en-index.html', HTTP + 'en-index.html');
  eq([en.q('.reel-toggle').textContent, en.q('.reel-toggle').attrs['aria-label']], ['Pause', 'Pause autoplay'], 'English labels');
}

/* ================= 5. search ================= */
console.log('5. search');
{
  const p = loadPage('index.html', HTTP + 'index.html?layout=c');
  const box = p.q('#home-search'), cards = p.qa('.opener-c .grid .card'), vis = () => cards.filter(c => !c.hidden).map(c => c.attrs['data-id']);
  eq(cards.length, 44, 'search block holds the whole catalogue');
  eq(vis(), ['astro', 'way', 'tri', '26_19'], 'four models show before typing');
  const type = v => { box.value = v; p.fire(box, 'input'); };
  type('超聲波'); ok(vis().length >= 3 && vis().includes('bella') && vis().includes('hipro'), 'a query searches the extended catalogue', vis());
  type('concrete'); eq(vis(), ['record-26','record-30','26_19', '26_6'], 'English keyword finds the testing machines');
  type('bella sonic'); eq(vis(), ['bella'], 'split words still match the model name');
  type('zzzz'); eq([vis(), p.q('.opener-c [data-none]').hidden], [[], false], 'no match shows the empty message');
  eq(p.qa('.features .grid .card').filter(c => c.hidden).length, 0, 'the home search never hides cards in other sections');
  type(''); eq([vis(), p.q('.opener-c [data-none]').hidden], [['astro', 'way', 'tri', '26_19'], true], 'clearing the box restores the four models');
  const c = loadPage('catalogue.html', HTTP + 'catalogue.html');
  const cb = c.q('#search'), cc = c.qa('.grid .card');
  eq(cc.filter(x => !x.hidden).length, 44, 'catalogue lists 20 models and 24 additional entries');
  cb.value = 'waybalm'; c.fire(cb, 'input');
  eq(cc.filter(x => !x.hidden).map(x => x.attrs['data-id']), ['way'], 'catalogue search still works');
}

/* ================= 6. saved list regression ================= */
console.log('6. saved list');
{
  const p = loadPage('index.html', HTTP + 'index.html?layout=c');
  const heart = p.q('.opener-c .card [data-save="way"]');
  const ev = p.fire(heart, 'click');
  ok(ev.defaultPrevented, 'heart click does not follow the card link');
  eq(JSON.parse(p.store.get('medii-saved')), ['way'], 'saving stores the product');
  eq(p.q('[data-count]').textContent, '1', 'header counter updates');
  ok(p.qa('[data-save="way"]').length > 1 && p.qa('[data-save="way"]').every(b => b.classList.contains('is-saved')), 'every WayBalm heart on the page reflects the saved state');
  eq(p.url().search, '?layout=c', 'saving does not disturb the preview choice');
  p.fire(heart, 'click');
  eq(JSON.parse(p.store.get('medii-saved')), [], 'second click removes it');
  const s = loadPage('saved.html', HTTP + 'saved.html?add=tri&banner=2', { storage: { 'medii-saved': '["way"]' } });
  eq(JSON.parse(s.store.get('medii-saved')), ['way', 'tri'], 'saved.html?add= adds the product');
  eq(s.url().search, '?banner=2', '…and drops only the add parameter');
  eq(s.qa('.saved-list [data-item]').filter(r => !r.hidden).map(r => r.attrs['data-item']), ['way', 'tri'], 'saved rows are shown');
  const f = loadPage('saved.html', FILEBASE + 'saved.html?add=tri&ids=way', { noReplaceState: true });
  eq(f.navigations, ['replace:' + FILEBASE + 'saved.html?ids=way%2Ctri'], 'file:// without history support reloads with the updated list');
}

/* ================= 6b. Dec 2026 revision: bottom entrances, rail, grouped hub, enquiry form ================= */
console.log('6b. revision');
for (const pre of ['', 'en-', 'cn-']) {
  const p = loadPage(pre + 'index.html', HTTP + pre + 'index.html');
  eq(p.qa('.doors .door').map(a => a.attrs.href), ['wellbeing', 'testing', 'education'].map(s => pre ? pre+s+'.html':({wellbeing:'wellbeing.html',testing:'建築測量/',education:'教育器材/'})[s]), pre + 'index: bottom entrances link to the three sectors');
  ok(p.qa('.doors .door img').length === 3, pre + 'index: each bottom entrance has a picture');
  const d = p.q('.demobar [data-pref="doors"]'); d.value = '3'; p.fire(d, 'change');
  eq(p.q('html').attrs['data-doors'], '3', pre + 'index: bottom-entrance style switches');
  eq(JSON.parse(p.store.get('medii-demo')).doors, '3', pre + 'index: …and is remembered');
  eq(p.qa('.features [data-rail] .card').length, 8, pre + 'index: selected-equipment rail holds the eight beauty devices');
  ok(p.q('.features [data-rail-prev]') && p.q('.features [data-rail-next]'), pre + 'index: rail has previous/next buttons');
  ok(!/<circle cx="24" cy="24" r="17"/.test(fs.readFileSync(path.join(ROOT, pre + 'index.html'), 'utf8')), pre + 'index: target icon is gone from the beauty entrance');
  const w = loadPage(pre + 'wellbeing.html', HTTP + pre + 'wellbeing.html');
  eq(w.qa('.group').map(g => g.querySelectorAll('.card').length), pre?[8,4,2]:[8,4,2,13,1], pre + 'wellbeing: products are grouped as devices / skincare / health');
  ok(w.qa('.group')[2].querySelector('[data-id="39_1"]') && !w.qa('.group')[0].querySelector('[data-id="39_1"]'), pre + 'wellbeing: ViroVac sits under health, not beauty devices');
  const box = w.q('[data-search]'); box.value = 'virovac'; w.fire(box, 'input');
  eq(w.qa('.group').map(g => g.hidden), pre?[true,true,false]:[true,true,false,true,true], pre + 'wellbeing: empty groups hide while searching');
  ok(w.q('.nav a').textContent !== w.qa('.nav a')[1].textContent && !/美容|Beauty/.test(w.q('.nav a').textContent), pre + 'wellbeing: hub nav label no longer resembles the beauty-devices label');

  const s = loadPage(pre + 'saved.html', HTTP + pre + 'saved.html', { storage: { 'medii-saved': '["way"]' } });
  const form = s.q('#quote'), by = n => s.q('#quote [name="' + n + '"]');
  eq(form.attrs['data-to'], 'sales@medii.com.hk', pre + 'saved: enquiries are addressed to sales@medii.com.hk');
  ok(by('name') && 'required' in by('name').attrs, pre + 'saved: enquirer name is required');
  eq(s.qa('#quote input[name="type"]').length, 5, pre + 'saved: five enquiry-type chips');
  eq(s.qa('#quote input[name="contact"]').map(r => r.attrs.value), ['email', 'whatsapp'], pre + 'saved: reply by email or WhatsApp');
  const em = by('email'), sg = s.q('[data-suggest]');
  ok(sg.hidden, pre + 'saved: no email suggestions before typing');
  em.value = 'amy'; s.fire(em, 'input');
  eq(s.qa('[data-domain]').filter(b => !b.hidden).map(b => b.textContent).slice(0, 2), ['amy@gmail.com', 'amy@yahoo.com'], pre + 'saved: typing offers one-tap addresses');
  em.value = 'amy@y'; s.fire(em, 'input');
  eq(s.qa('[data-domain]').filter(b => !b.hidden).map(b => b.textContent), ['amy@yahoo.com', 'amy@yahoo.com.hk'], pre + 'saved: suggestions narrow by domain');
  s.fire(s.qa('[data-domain]')[1], 'click');
  eq([em.value, sg.hidden], ['amy@yahoo.com', true], pre + 'saved: tapping a suggestion completes the address');
  // submit (the mini DOM has no form API, so the minimum is supplied here)
  const types = s.qa('#quote input[name="type"]'); types[0].checked = true; types[1].checked = true;
  const radios = s.qa('#quote input[name="contact"]'); radios[0].checked = false; radios[1].checked = true;
  s.fire(form, 'change');
  ok(!s.q('[data-wa]').hidden && by('phone').required === true, pre + 'saved: choosing WhatsApp asks for a number');
  by('name').value = 'Amy Chan'; by('org').value = 'Glow Salon'; by('phone').value = '+852 9000 0000'; by('notes').value = 'Hello';
  form.elements = { name: by('name'), org: by('org'), email: em, phone: by('phone'), notes: by('notes') };
  form.checkValidity = () => true;
  s.fire(form, 'submit');
  const text = s.q('#draft textarea').value, href = s.q('[data-mail]').attrs.href;
  ok(!s.q('#draft').hidden && ['Amy Chan', 'Glow Salon', 'amy@yahoo.com', 'WhatsApp +852 9000 0000', 'WayBalm', types[0].attrs.value, types[1].attrs.value].every(x => text.includes(x)), pre + 'saved: draft carries name, types, reply preference and saved products');
  ok(/^mailto:sales@medii\.com\.hk\?(cc=[^&]+&)?subject=[^&]+&body=/.test(href) && decodeURIComponent(href).includes('Amy Chan'), pre + 'saved: send button opens an email to sales with the draft');
  eq(s.opened, [], pre + 'saved: preparing the draft does not open WhatsApp');
}

/* ================= 6c. send by WhatsApp ================= */
console.log('6c. send by WhatsApp');
{
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
  const digits = v => String(v || '').replace(/\D/g, '').replace(/^0+/, '');
  const live = digits(cfg.whatsapp && cfg.whatsapp.sales);
  // this build: the buttons exist exactly when site.json names the sales number, and they carry that number
  for (const f of ['saved.html', 'en-saved.html', 'cn-saved.html', 'seminars.html', 'en-seminars.html', 'cn-seminars.html', 'index.html']) {
    const all = trees[f]._all([]), form = all.find(e => e.attrs.id === 'quote' || e.attrs.id === 'interest-form');
    eq([all.filter(e => 'data-wa-send' in e.attrs).length, form.attrs['data-wa-to'] || ''], [live ? 1 : 0, live], f + ': WhatsApp button follows whatsapp.sales in site.json');
    eq(all.filter(e => 'data-wa-link' in e.attrs).map(a => a.attrs.href), live && /saved/.test(f) ? ['https://wa.me/' + live] : [], f + ': draft WhatsApp link follows whatsapp.sales');
  }
  // a separate build with a sample number, so the behaviour is covered whatever site.json currently holds
  const os = require('os'), cp = require('child_process');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'medii-wa-'));
  const rebuild = sales => {
    fs.writeFileSync(path.join(tmp, 'site.json'), JSON.stringify(Object.assign({}, cfg, { whatsapp: { sales } })));
    cp.execFileSync(process.execPath, [path.join(tmp, 'build.cjs')], { stdio: 'pipe' });
  };
  try {
    for(const d of ['original','source'])fs.cpSync(path.join(ROOT,d),path.join(tmp,d),{recursive:true});
    for (const f of ['build.cjs','collection-art.cjs','demonstrations.cjs','scroll-view.cjs','redirects.json','catalogue-source.json','recorded.css','recorded-sections.cjs','preserve.cjs','products.json', 'product-details.json']) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
    fs.symlinkSync(path.join(ROOT, 'assets'), path.join(tmp, 'assets'), 'dir');
    let refused = false;
    try { rebuild('9000 0000'); } catch (e) { refused = /country code/.test(String(e.stderr)); }
    ok(refused, 'build refuses a WhatsApp number without its country code');
    rebuild('+852 9000 0000');
    const WA = 'https://wa.me/85290000000?text=', said = u => decodeURIComponent(u.slice(WA.length));
    const press = (p, form, btn) => { p.fire(btn, 'click'); p.fire(form, 'submit'); };
    for (const pre of ['', 'en-', 'cn-']) {
      const s = loadPage(pre + 'saved.html', HTTP + pre + 'saved.html', { root: tmp, storage: { 'medii-saved': '["way"]' } });
      const form = s.q('#quote'), by = n => s.q('#quote [name="' + n + '"]');
      const subs = s.qa('#quote button[type="submit"]'), wa = s.q('#quote [data-wa-send]'), link = s.q('#draft [data-wa-link]');
      eq([subs.length, subs.indexOf(wa)], [2, 1], pre + 'saved: Send by WhatsApp sits after Prepare enquiry, which stays the default button');
      eq([link.attrs.href, link.attrs.target, link.attrs.rel], ['https://wa.me/85290000000', '_blank', 'noopener'], pre + 'saved: draft has a WhatsApp link to the sales number');
      by('name').value = 'Amy Chan'; by('org').value = 'Glow Salon'; by('email').value = 'amy@yahoo.com'; by('notes').value = 'Need 2 units & a demo?';
      form.elements = { name: by('name'), org: by('org'), email: by('email'), phone: by('phone'), notes: by('notes') };
      let valid = false; form.checkValidity = () => valid; form.reportValidity = () => valid;
      press(s, form, wa);
      eq([s.opened, s.q('#draft').hidden], [[], true], pre + 'saved: an incomplete form does not open WhatsApp');
      valid = true;
      press(s, form, subs[0]);
      eq(s.opened, [], pre + 'saved: Prepare enquiry after a refused WhatsApp attempt still only prepares the draft');
      press(s, form, wa);
      const text = s.q('#draft textarea').value;
      eq(s.opened.length, 1, pre + 'saved: Send by WhatsApp opens one chat');
      ok(s.opened[0].indexOf(WA) === 0 && said(s.opened[0]) === text, pre + 'saved: the chat goes to the sales number with the whole draft typed in');
      ok(['Amy Chan', 'Glow Salon', 'amy@yahoo.com', 'WayBalm', 'Need 2 units & a demo?'].every(x => text.includes(x)), pre + 'saved: WhatsApp message carries name, organisation, email, saved products and notes');
      ok(!s.q('#draft').hidden && link.attrs.href === s.opened[0] && s.navigations.length === 0, pre + 'saved: the draft stays on the page with the same WhatsApp link');
      ok(/WhatsApp/.test(s.q('[data-status]').textContent), pre + 'saved: status says WhatsApp was opened');
      const b = loadPage(pre + 'saved.html', HTTP + pre + 'saved.html', { root: tmp, popupBlocked: true });
      const bf = b.q('#quote'), bb = n => b.q('#quote [name="' + n + '"]');
      bb('name').value = 'Amy Chan'; bf.elements = { name: bb('name'), org: bb('org'), email: bb('email'), phone: bb('phone'), notes: bb('notes') }; bf.checkValidity = () => true;
      press(b, bf, b.q('#quote [data-wa-send]'));
      ok(b.navigations.length === 1 && b.navigations[0].indexOf(WA) === 0, pre + 'saved: with pop-ups blocked the chat opens in the same tab');

      for (const page of ['seminars.html', 'index.html']) {
        const p = loadPage(pre + page, HTTP + pre + page, { root: tmp });
        const f = p.q('#interest-form'), g = n => p.q('#interest-form [name="' + n + '"]'), w = p.q('#interest-form [data-wa-send]');
        const both = p.qa('#interest-form button[type="submit"]');
        eq([both.length, both.indexOf(w)], [2, 1], pre + page + ': Register by WhatsApp sits after Register by email');
        g('name').value = 'Amy Chan'; g('org').value = 'Glow Salon'; g('topic').value = 'NMN'; g('email').value = 'amy@yahoo.com';
        f.elements = { name: g('name'), org: g('org'), role: g('role'), topic: g('topic'), email: g('email'), phone: g('phone') };
        f.reportValidity = () => true;
        press(p, f, w);
        ok(p.opened.length === 1 && p.opened[0].indexOf(WA) === 0 && ['Amy Chan', 'Glow Salon', 'NMN', 'amy@yahoo.com'].every(x => said(p.opened[0]).includes(x)) && p.navigations.length === 0, pre + page + ': Register by WhatsApp opens a chat with sales carrying the filled-in details, not an email');
        press(p, f, both[0]);
        ok(p.opened.length === 1 && p.navigations.length === 1 && /^mailto:sales@medii\.com\.hk\?/.test(p.navigations[0]), pre + page + ': Register by email still opens the email');
      }
    }
    const used = new Set();
    for (const f of ['saved.html', 'seminars.html']) parse(fs.readFileSync(path.join(tmp, f), 'utf8'), {})._all([]).forEach(e => (e.attrs.class || '').split(/\s+/).filter(Boolean).forEach(c => used.add(c)));
    ok(['wa', 'send-row'].every(c => used.has(c) && new RegExp('\\.' + c + '(?![\\w-])').test(css)), 'WhatsApp button classes have style rules');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

{ // FAQ, theme toggle, staff settings
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
  ok(cfg.faq.length > 0 && cfg.faq.every(f => f.q.length === 3 && f.a.length === 3 && f.q.concat(f.a).every(Boolean)), 'site.json: every FAQ entry has three languages');
  for (const f of ['index.html', 'en-about.html', 'cn-index.html']) {
    const p = loadPage(f, HTTP + f);
    eq(p.qa('.faq details').length, cfg.faq.length, f + ': FAQ lists every question from site.json');
    eq([p.qa('.faq h2').length, p.qa('.faq .kicker').length], [1, 0], f + ': FAQ heading appears once, with no repeated label above it');
    eq(p.qa('.faq a').map(a => a.attrs.href), cfg.faq.filter(x => x.link).map(x => x.link.url), f + ': FAQ shows exactly the links set in site.json');
    const retail = p.qa('.faq details').find(d => /OxygenCeuticals/.test(d.querySelector('summary').textContent));
    const shop = retail && retail.querySelector('a');
    ok(shop && new URL(shop.attrs.href).host === 'oxygenceuticals.com.hk' && /oxygenceuticals\.com\.hk/.test(shop.textContent), f + ': retail answer shows the OxygenCeuticals website itself');
    ok(!p.q('html').attrs['data-theme'], f + ': light mode is the default');
    p.fire(p.q('[data-theme-toggle]'), 'click');
    eq([p.q('html').attrs['data-theme'], p.store.get('medii-theme')], ['dark', 'dark'], f + ': toggle switches to dark mode and remembers it');
    p.fire(p.q('[data-theme-toggle]'), 'click');
    eq([p.q('html').attrs['data-theme'], p.store.get('medii-theme')], [undefined, 'light'], f + ': toggle returns to light mode');
  }
  ok(cfg.faq.every(f => !f.link || (/^https:\/\//.test(f.link.url) && f.link.text)), 'site.json: FAQ links are https and have display text');
  for (const f of built) ok(!/存檔照片|存档照片|archive photo|· Archive/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), f + ': no "archive photo" wording');
  for (const f of built) { // no individual is named as a contact; the cc routing in the enquiry mailto is the only place staff addresses appear
    const shown = trees[f]._all([]).filter(e => e.localName === 'body')[0].textContent;
    ok(!/Terence|terence\.chan/i.test(shown), f + ': no named staff contact in the visible text');
  }
  for (const f of ['testing.html', 'en-testing.html', 'cn-testing.html']) {
    const d = trees[f]._all([]).find(e => e.attrs.class === 'direct'), a = d && d.querySelector('a');
    ok(a && a.attrs.href === 'mailto:' + cfg.mail.to && a.textContent === cfg.mail.to, f + ': testing enquiries point to the sales address');
  }
  const social = Object.values(cfg.social).filter(Boolean).length;
  eq(trees['index.html']._all([]).filter(e => e.localName === 'a' && e.parentNode.attrs.class === 'social').length, social, 'footer shows one icon per social account filled in site.json');
}

/* ================= 6c. About page: the visitor's own sector's photos come first ================= */
console.log('6c. about page by visitor sector');
{
  const DEFAULT = ['intro', 'fair', 'company', 'projects', 'exhibitions'];
  const BEAUTY = ['intro', 'fair', 'exhibitions', 'company', 'projects'];
  const TESTING = ['intro', 'projects', 'company', 'fair', 'exhibitions'];
  const order = p => p.qa('[data-about-block]').map(b => b.attrs['data-about-block']);
  const mainOf = p => p.q('#main').children.map(c => c.attrs['data-about-block'] || c.attrs.id || c.attrs.class);
  const imgs = p => p.qa('#main img').map(i => i.attrs.src).sort();
  for (const pre of ['', 'en-', 'cn-']) {
    const f = pre + 'about.html', plain = loadPage(f, HTTP + f);
    eq(order(plain), DEFAULT, f + ': a visitor with no sector sees the order written in the HTML');
    eq(mainOf(plain), DEFAULT.concat('faq', 'wrap about'), f + ': the blocks sit directly in <main>, before the FAQ and contact');
    ok(!('data-from' in plain.html.attrs), f + ': no sector is marked for such a visitor');
    for (const [from, want] of [['beauty', BEAUTY], ['testing', TESTING], ['education', DEFAULT], ['zzz', DEFAULT], ['%3Cscript%3E', DEFAULT]]) {
      const p = loadPage(f, HTTP + f + '?from=' + from);
      eq(order(p), want, f + '?from=' + from + ': section order');
      eq(mainOf(p), want.concat('faq', 'wrap about'), f + '?from=' + from + ': FAQ and contact stay last');
      eq(imgs(p), imgs(plain), f + '?from=' + from + ': the same pictures as every other visitor, only reordered');
      eq(p.q('#main').textContent.length, plain.q('#main').textContent.length, f + '?from=' + from + ': no text is added or removed');
      eq(p.html.attrs['data-from'], want === DEFAULT ? undefined : from, f + '?from=' + from + ': sector mark');
    }
    eq(order(loadPage(f, HTTP + f + '?from=TESTING')), TESTING, f + ': the from value is case-insensitive');
    // one visit: sector page first, then About (the header link carries nothing on http)
    for (const [first, want] of [['way.html', BEAUTY], ['seminars.html', BEAUTY], ['testing.html', TESTING], ['26_19.html', TESTING], ['education.html', DEFAULT]]) {
      const session = new Map();
      loadPage(pre + first, HTTP + pre + first, { session });
      loadPage(pre + 'index.html', HTTP + pre + 'index.html', { session }); // passing through the home page does not forget it
      eq(order(loadPage(f, HTTP + f, { session })), want, f + ': order after browsing ' + first);
    }
    const session = new Map();
    loadPage(pre + 'testing.html', HTTP + pre + 'testing.html', { session });
    loadPage(pre + 'beauty.html', HTTP + pre + 'beauty.html?from=testing', { session });
    eq(session.get('medii-sector'), 'beauty', pre + 'beauty: the sector page itself counts, not an old from value');
    eq(order(loadPage(f, HTTP + f, { session })), BEAUTY, f + ': the most recent sector wins');
    eq(order(loadPage(f, HTTP + f + '?from=testing', { session })), TESTING, f + ': an explicit from value beats the remembered sector');
    eq(order(loadPage(f, HTTP + f + '?from=none', { session })), DEFAULT, f + ': from=none shows the default order even after browsing a sector');
    eq(session.get('medii-sector'), 'testing', f + ': …and an explicit from value is remembered for the rest of the visit');
    eq(order(loadPage(f, HTTP + f, { session, noStorage: true })), DEFAULT, f + ': storage blocked → default order, page still works');
    eq(order(loadPage(f, HTTP + f, { session: new Map([['medii-sector', '<b>']]) })), DEFAULT, f + ': a garbage remembered value is ignored');
    // file:// — the sector travels in the address, like the saved list
    const t = loadPage(pre + 'testing.html', FILEBASE + pre + 'testing.html', { noStorage: true, noReplaceState: true });
    const toAbout = t.qa('.nav a').find(a => /about\.html|關於麥廸/.test(decodeURI(a.attrs.href)));
    eq(new URL(toAbout.href).searchParams.get('from'), 'testing', pre + 'testing on file://: the About link carries the sector');
    const a = loadPage(f, FILEBASE + f + '?from=testing', { noStorage: true, noReplaceState: true });
    eq(order(a), TESTING, f + ' on file:// with storage blocked: order follows the address');
    const lang = a.q('select[data-language]'); lang.value = pre === 'en-' ? '0' : '1'; a.fire(lang, 'change');
    eq(new URL(a.navigations[0]).searchParams.get('from'), 'testing', f + ' on file://: language switch keeps the sector');
    const h = loadPage(pre + 'index.html', HTTP + pre + 'index.html');
    ok(h.qa('a[href]').every(x => !/from=/.test(x.attrs.href)), pre + 'index on http: links are left clean');
  }
  // wording: Hong Kong usage in the Traditional Chinese page; the Simplified Chinese page keeps its own
  const h1 = f => trees[f]._all([]).find(e => e.localName === 'h1').textContent;
  ok(/^紮根香港 \d+ 年/.test(h1('about.html')) && /美容儀器/.test(h1('about.html')) && /材料測試儀器/.test(h1('about.html')), 'about.html: heading uses 紮根香港 and names what the company supplies', h1('about.html'));
  for (const f of built.filter(x => !/^(en|cn)-/.test(x))) ok(!/深耕/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), f + ': no 深耕 in the Traditional Chinese site');
  ok(/美容儀器/.test(trees['about.html']._all([]).find(e => e.localName === 'title').textContent), 'about.html: page title names the product category');
  ok(/^Serving Hong Kong for \d+ years$/.test(h1('en-about.html')) && /^深耕香港 \d+ 年$/.test(h1('cn-about.html')), 'English and Simplified Chinese headings are unchanged');
}

/* ================= 7. three separate sectors ================= */
console.log('7. sector separation');
{
  const sectorOfFile = {};
  const old = {'./':'index.html','韓國醫美儀器/':'beauty.html','建築測量/':'testing.html','衛生健康/':'health.html','教育器材/':'education.html','關於麥廸/':'about.html'};
  const logical=href=>{const [p,...h]=href.split('#');return (old[p]||p)+(h.length?'#'+h.join('#'):'')};
  for (const f of built) sectorOfFile[f] = trees[f].children.find(c => c.localName === 'html').attrs['data-sector'] || '';
  const count = { beauty: 0, testing: 0, education: 0, '': 0 };
  for (const f of built) {
    const sec = sectorOfFile[f]; count[sec]++;
    const links = trees[f]._all([]).filter(e => e.localName === 'a' && 'href' in e.attrs && !/^(https?:|mailto:|tel:|#)/.test(e.attrs.href));
    const targets = links.map(a => a.attrs.href.split(/[?#]/)[0]);
    if (sec) {
      const leaks = [...new Set(targets.filter(t => sectorOfFile[t] && sectorOfFile[t] !== sec))];
      eq(leaks, [], f + ' (' + sec + '): no link leads into another sector');
      ok(!targets.some(t => /(^|-)catalogue\.html$/.test(t)), f + ': no link to the mixed all-products list');
      const copy = trees[f]._all([]).find(e => e.attrs.class === 'copy');
      eq(copy.querySelectorAll('a').map(a => logical(a.attrs.href).replace(/^(en-|cn-)/, '')), ['index.html'], f + ': one small "Switch sector" link in the footer');
      const search = trees[f]._all([]).find(e => e.attrs.class === 'tools').querySelector('a');
      const home = { beauty: 'wellbeing', testing: 'testing', education: 'education' }[sec];
      eq(logical(search.attrs.href).replace(/^(en-|cn-)/, ''), home + '.html#search', f + ': header search stays inside the sector');
    } else if (/(^|-)explorer\.html$/.test(f)) {
      const cards=trees[f].querySelectorAll('[data-ix-item]');
      const products=JSON.parse(fs.readFileSync(path.join(ROOT,'products.json'),'utf8'));
      eq(cards.map(a=>a.attrs['data-ix-item']),products.map(p=>p.id), f+': all catalogue entries in order');
      eq(cards.map(a=>a.attrs['data-cat']),products.map(p=>p.cat),f+': each card belongs to its own category');
      eq(cards.map(a=>a.querySelector('.ix-name').textContent),products.map(p=>p.name),f+': all model names match');
      ok(cards.every(a=>a.querySelector('.ix-more').attrs.href===a.querySelector('.ix-photo').attrs.href), f+': photo and details agree');
      ok(trees[f].querySelector('.ix-rail') && trees[f].querySelector('[data-ix-compare]') && trees[f].querySelector('[data-ix-grid]'),f+': navigation, compare and grid present');
      ok(!trees[f].querySelector('.copy'),f+': standalone index has no sector footer');
    } else {
      eq(trees[f]._all([]).find(e => e.attrs.class === 'copy').querySelectorAll('a').length, 0, f + ': company-level page has no switch link');
    }
  }
  eq(count, { beauty: 57, testing: 12, education: 12, '': 18 }, 'pages per sector (beauty 19, testing 4, education 4, company-level 6, × 3 languages)');
  const navOf = f => trees[f]._all([]).find(e => e.attrs.class === 'nav').querySelectorAll('a').map(a => logical(a.attrs.href));
  eq(navOf('en-beauty.html'), ['en-wellbeing.html', 'en-beauty.html', 'en-care.html', 'en-health.html', 'en-seminars.html', 'en-about.html'], 'beauty header: its own pages only');
  eq(navOf('way.html'), ['wellbeing.html', 'beauty.html', 'care.html', 'health.html', 'seminars.html', 'about.html'], 'beauty product page uses the beauty header');
  eq(navOf('testing.html'), ['testing.html', 'about.html'], 'testing header: its own page only');
  eq(navOf('33_1.html'), ['education.html', 'about.html'], 'education product page uses the education header');
  eq(navOf('index.html'), ['wellbeing.html', 'testing.html', 'education.html', 'about.html'], 'home header offers the three sectors');
  const filtersOf = f => { const n = trees[f]._all([]).find(e => e.attrs.class === 'filters'); return n ? n.querySelectorAll('a').map(a => logical(a.attrs.href)) : null; };
  eq(filtersOf('beauty.html'), ['wellbeing.html', 'beauty.html', 'care.html', 'health.html'], 'beauty filter row has no testing or education');
  eq([filtersOf('testing.html'), filtersOf('education.html')], [null, null], 'single-category sectors have no filter row');
  eq(filtersOf('catalogue.html'), ['catalogue.html', 'wellbeing.html', 'testing.html', 'education.html'], 'all-products page lists the three sectors');
  const crumbsOf = f => trees[f]._all([]).find(e => e.attrs.class === 'crumbs').querySelectorAll('a').map(a => logical(a.attrs.href));
  eq(crumbsOf('way.html'), ['index.html', 'wellbeing.html', 'beauty.html'], 'product breadcrumb runs home → sector → category');
  eq(crumbsOf('26_19.html'), ['index.html', 'testing.html'], 'testing product breadcrumb has no mixed catalogue step');
  const p = loadPage('testing.html', HTTP + 'testing.html');
  eq(p.qa('.grid .card').map(c => c.attrs['data-cat']), Array(9).fill('testing'), 'testing page lists only testing products');
}

/* ================= 8. visitors stay on this site ================= */
console.log('8. outbound links');
{
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'products.json'), 'utf8'));
  ok(data.every(d => 'originBrand' in d && 'externalUrl' in d), 'every product records originBrand and externalUrl');
  ok(data.every(d => !d.externalUrl || d.originBrand === 'OxygenCeuticals'), 'only OxygenCeuticals-origin products carry an external URL');
  const oxy = new Set(data.filter(d => d.originBrand === 'OxygenCeuticals' && d.externalUrl).map(d => d.id));
  eq([...oxy].sort(), ['astro', 'p38', 'p56', 'p74', 'p96', 'tune'], 'OxygenCeuticals-origin products');
  eq(data.find(d => d.id === 'way').externalUrl, '', 'WayBalm (MEDii origin) has no external URL');
  for (const f of built) {
    const all = trees[f]._all([]);
    // footer social icons and FAQ answer links come from site.json and are checked with the FAQ above
    // the draft's Send by WhatsApp link (site.json whatsapp.sales) is checked in 6c
    const out = all.filter(e => e.localName === 'a' && /^https?:/.test(e.attrs.href || '') && e.parentNode.attrs.class !== 'social' && !e.closest('.faq') && !('data-wa-link' in e.attrs));
    const id = f.replace(/^(en-|cn-)/, '').replace(/\.html$/, '');
    if (oxy.has(id)) {
      eq(out.length, 1, f + ': exactly one outbound link');
      ok(out[0] && out[0].parentNode.attrs.class === 'retail' && new URL(out[0].attrs.href).host === 'oxygenceuticals.com.hk', f + ': it is the small retail-customer link to the brand site');
      ok(!(out[0].attrs.class || '').includes('btn'), f + ': the outbound link is not a button');
    } else if (id === 'about') {
      ok(out.length === 1 && new URL(out[0].attrs.href).host === 'www.google.com' && /^\/maps\//.test(new URL(out[0].attrs.href).pathname) && !(out[0].attrs.class || '').includes('btn'), f + ': the only outbound link is the Google Maps address link');
    } else eq(out.map(a => a.attrs.href), [], f + ': no outbound links');
    ok(all.filter(e => e.attrs.type === 'application/ld+json').every(s => !/sameAs/.test(s.textContent)), f + ': structured data does not point to another site');
    const prod = data.find(d => d.id === id);
    if (prod) ok(all.some(e => e.localName === 'a' && (e.attrs.class || '') === 'btn' && /saved\.html\?add=/.test(e.attrs.href)), f + ': primary button is the on-site quote request');
  }
  const s = trees['seminars.html']._all([]);
  eq(s.filter(e => e.localName === 'dt' && e.parentNode.parentNode.attrs.class === 'kim-roles').length, 7, 'seminars page lists Dr Kim\'s roles and collaborations');
  ok(!/oxygen/i.test(s.find(e => e.attrs.class === 'kim-roles').textContent), 'no unverified OxygenCeuticals link is claimed for Dr Kim');
}

/* ================= 9. full product description ================= */
console.log('9. full product description');
{
  const det = JSON.parse(fs.readFileSync(path.join(ROOT, 'product-details.json'), 'utf8'));
  ['', 'en-', 'cn-'].forEach((pre, l) => {
    const p = loadPage(pre + 'p96.html', HTTP + pre + 'p96.html'), text = p.q('.pd').textContent;
    const want = det.p96.sections.flatMap(s => [s.h[l]].concat(s.groups ? s.groups.flat() : s.items[l], s.note ? [s.note[l]] : []));
    eq(want.filter(x => !text.includes(x)), [], pre + 'p96: every line of the full description is on the page');
    eq(p.qa('.pd-block').length, det.p96.sections.length, pre + 'p96: one block per description section');
    ok(!/HK\$/.test(p.q('main').textContent), pre + 'p96: no retail price is shown');
    const tri=loadPage(pre+'tri.html',HTTP+pre+'tri.html'); ok(pre ? !tri.q('.pd') : !!(tri.q('.pd') && tri.q('.pd').textContent.trim().length>80 && tri.q('.pd img')),pre + 'the restored Plami-Tri description has text and its photograph, with no empty translation block');
  });
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
