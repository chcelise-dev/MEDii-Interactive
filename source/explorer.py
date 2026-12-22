# Run python3 source/explorer.py from the project root after refreshing the catalogue.
# Reads products.json and the three catalogue pages (for product links and category names).
import json, re, sys, html, os
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = lambda s: html.escape(str(s), quote=True)
prods = json.load(open(os.path.join(P, 'products.json'), encoding='utf-8'))
DIM = {'26_19':(1229,1280),'26_6':(1229,1280),'27_1':(1229,1280),'32_1':(480,480),'33_1':(800,800),'35_1':(480,480),
       '37_1':(989,1279),'39_1':(1598,1600),'astro':(796,1600),'bella':(312,544),'deep':(804,1600),'hipro':(1600,1600),
       'p38':(800,928),'p56':(800,928),'p74':(800,928),'p96':(800,928),'procare':(1600,1600),'tri':(675,1600),
       'tune':(711,1600),'way':(865,1600)}
CATS = ['beauty', 'care', 'health', 'testing', 'education']
ICON = lambda body: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>' % body
HEART = ICON('<path d="M12 20.5S3.5 15.4 3.5 9.2A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.3c0 6.2-8.5 11.3-8.5 11.3z"/>')
MOON = ICON('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>')
DUO = ICON('<rect x="3.5" y="8.5" width="9.5" height="12" rx="2.5"/><path d="M11 5.5A2 2 0 0 1 13 3.5h5.5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H16"/>')
SHARE = ICON('<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6"/>')
INFO = ICON('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>')
PLUS = ICON('<path d="M12 5v14M5 12h14"/>')
CLOSE = ICON('<path d="m6 6 12 12M18 6 6 18"/>')
SWAP = ICON('<path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/>')
S = [
 dict(pre='', lang='zh-Hant-HK', all='全部', title='產品索引', site='麥廸科技有限公司',
      desc='逐一瀏覽麥廸科技產品，並排比較型號與規格。', skip='跳至產品', grid='網格', cats='產品類別', models='產品型號',
      actions='產品操作', compare='比較', share='分享連結', specs='規格', pick='選擇比較產品', close='關閉', cmpActions='比較操作',
      swap='互換位置', change='更換比較產品', remove='移除比較', more='查看產品頁', save='收藏 %s', sep='：',
      t=dict(copied='已複製連結。', copyFail='無法複製，請從網址列複製連結。', versus='正在比較 {a} 與 {b}')),
 dict(pre='en-', lang='en', all='All', title='Product Index', site='MEDii Technology Limited',
      desc='Browse MEDii products one at a time and compare models side by side.', skip='Skip to products', grid='Grid',
      cats='Product categories', models='Models', actions='Product actions', compare='Compare', share='Share link',
      specs='Specifications', pick='Choose a product to compare', close='Close', cmpActions='Comparison actions',
      swap='Swap sides', change='Change compared product', remove='Remove comparison', more='View product page', save='Save %s', sep=': ',
      t=dict(copied='Link copied.', copyFail='Copy failed. Please copy the link from the address bar.', versus='Comparing {a} with {b}')),
 dict(pre='cn-', lang='zh-Hans', all='全部', title='产品索引', site='麦廸科技有限公司',
      desc='逐一浏览麦廸科技产品，并排比较型号与规格。', skip='跳至产品', grid='网格', cats='产品类别', models='产品型号',
      actions='产品操作', compare='比较', share='分享链接', specs='规格', pick='选择比较产品', close='关闭', cmpActions='比较操作',
      swap='互换位置', change='更换比较产品', remove='移除比较', more='查看产品页', save='收藏 %s', sep='：',
      t=dict(copied='已复制链接。', copyFail='无法复制，请从地址栏复制链接。', versus='正在比较 {a} 与 {b}')),
]
def one(rx, s, what):
    m = re.search(rx, s)
    if not m: sys.exit('not found: ' + what)
    return m
for L, s in enumerate(S):
    cat_page = open(os.path.join(P, s['pre'] + 'catalogue.html'), encoding='utf-8').read()
    U = lambda x: html.unescape(x)
    href = {m.group(1): U(m.group(2)) for m in re.finditer(r'<article class="card" data-id="([^"]+)"[^>]*><a href="([^"]*)"', cat_page)}
    catname = {m.group(2): U(m.group(1)) for m in re.finditer(r'<h2 class="group-h"><a href="[^"]*">([^<]*)</a><small>\d+</small></h2><div class="grid"><article class="card" data-id="[^"]*" data-cat="([^"]*)"', cat_page)}
    home = U(one(r'<a class="brand" href="([^"]*)"', cat_page, 'home').group(1))
    m = one(r'<a href="([^"]*saved[^"]*)" aria-label="([^"]*)"', cat_page, 'saved'); saved, savedL = U(m.group(1)), U(m.group(2))
    m = one(r'<a class="btn" href="([^"]*)">([^<]*)', cat_page, 'contact'); contact, contactL = U(m.group(1)), U(m.group(2))
    dark = U(one(r'data-theme-toggle aria-pressed="false" aria-label="([^"]*)"', cat_page, 'dark').group(1))
    langL = U(one(r'<select data-language aria-label="([^"]*)">', cat_page, 'lang').group(1))
    m = one(r'<a href="([^"]*catalogue[^"]*)" aria-current="page">([^<]*)', cat_page, 'catalogue'); cata, cataL = U(m.group(1)), U(m.group(2))
    pre_script = one(r'<script>\(function\(\)\{var r=document\.documentElement.*?</script>', cat_page, 'pre-script').group(0)
    htmltag = one(r'<html [^>]*>', cat_page, 'html tag').group(0).replace('data-page="catalogue"', 'data-page="explorer"')
    for c in CATS:
        if c not in catname: sys.exit('no category name: ' + c)
    count = {c: sum(1 for p in prods if p['cat'] == c) for c in CATS}
    o = []
    o.append('<!doctype html>\n' + htmltag + '\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">')
    o.append('<title>%s | %s</title>' % (E(s['title']), E(s['site'])))
    o.append('<meta name="description" content="%s">' % E(s['desc']))
    o.append('<meta name="robots" content="noindex">')
    o.append('<link rel="canonical" href="https://www.mediihk.com/%sexplorer.html">' % s['pre'])
    for hl, pre in (('zh-Hant-HK', ''), ('en', 'en-'), ('zh-Hans', 'cn-'), ('x-default', '')):
        o.append('<link rel="alternate" hreflang="%s" href="https://www.mediihk.com/%sexplorer.html">' % (hl, pre))
    o.append(pre_script)
    o.append('<link rel="icon" href="assets/logo.webp">\n<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="explorer/style.css">')
    o.append('<script src="app.js" defer></script>\n<script src="explorer/app.js" defer></script>\n<link rel="stylesheet" href="explorer/photos/style.css">\n</head>')
    o.append('<body class="ix-body">\n<a class="ix-skip" href="#main">%s</a>\n<div class="ix" data-ix>' % E(s['skip']))
    # rail
    o.append('<header class="ix-rail">')
    o.append('<a class="ix-logo" href="%s" aria-label="%s"><img src="assets/logo.webp" alt="MEDii" width="38" height="38"></a>' % (E(home), E(s['site'])))
    o.append('<label class="ix-switch" data-ix-js hidden><span>%s</span><input type="checkbox" role="switch" data-ix-grid></label>' % E(s['grid']))
    opts = ''.join('<option value="%d"%s>%s</option>' % (i, ' selected' if i == L else '', n) for i, n in enumerate(['繁', 'EN', '简']))
    o.append('<div class="ix-tools"><a href="%s" aria-label="%s">%s<span data-count>0</span></a><button type="button" data-theme-toggle aria-pressed="false" aria-label="%s" title="%s">%s</button><select data-language aria-label="%s">%s</select></div>'
             % (E(saved), E(savedL), HEART, E(dark), E(dark), MOON, E(langL), opts))
    o.append('<p class="ix-credit">© 2026 MEDii<a href="%s">%s</a><a href="%s">%s</a></p>' % (E(cata), E(cataL), E(contact), E(contactL)))
    o.append('</header>')
    # tabs
    tabs = ['<button type="button" data-ix-cat="all" aria-pressed="true">%s <span>%d</span></button>' % (E(s['all']), len(prods))]
    tabs += ['<button type="button" data-ix-cat="%s" aria-pressed="false">%s <span>%d</span></button>' % (c, E(catname[c]), count[c]) for c in CATS]
    o.append('<div class="ix-top" data-ix-js hidden><div class="ix-tabs" role="group" aria-label="%s">%s</div></div>' % (E(s['cats']), ''.join(tabs)))
    # main
    o.append('<main class="ix-main" id="main" tabindex="-1">\n<h1 class="ix-title">%s</h1>' % E(s['title']))
    o.append('<div class="ix-wheel" data-ix-wheel data-ix-js hidden><ol role="listbox" aria-label="%s" aria-orientation="vertical"></ol></div>' % E(s['models']))
    o.append('<div class="ix-stage">\n<div class="ix-track" data-ix-track>')
    for n, p in enumerate(prods, 1):
        pid, name = p['id'], p['name']
        if pid not in href or pid not in DIM: sys.exit('missing link or size: ' + pid)
        w, h = DIM[pid]
        specs = ''.join('<li>%s</li>' % E(x[L]) for x in p['specs'])
        o.append(
            '<article class="ix-item" data-ix-item="%s" data-cat="%s">' % (E(pid), E(p['cat'])) +
            '<header class="ix-meta"><span class="ix-no" aria-hidden="true">%02d</span><div class="ix-head"><div class="ix-line"><h2 class="ix-name">%s</h2><span class="ix-cat">%s</span></div><p class="ix-sub">%s</p></div></header>'
            % (n, E(name), E(catname[p['cat']]), E(p['label'][L])) +
            '<div class="ix-card"><a class="ix-photo" href="%s"><img src="assets/%s.webp" alt="%s" width="%d" height="%d" loading="%s" decoding="async"></a>'
            % (E(href[pid]), E(pid), E(name), w, h, 'eager' if n == 1 else 'lazy') +
            '<button class="ix-save" type="button" data-save="%s" aria-pressed="false" aria-label="%s">%s</button>' % (E(pid), E(s['save'] % name), HEART) +
            '<div class="ix-info"><div class="ix-info-in"><div class="ix-info-pad"><p class="ix-desc">%s</p><ul class="ix-specs">%s</ul><a class="ix-more" href="%s">%s<span class="ix-vh">%s%s</span> <span aria-hidden="true">→</span></a></div></div></div>'
            % (E(p['desc'][L]), specs, E(href[pid]), E(s['more']), E(s['sep']), E(name)) +
            '</div></article>')
    o.append('</div>')
    o.append('<div class="ix-sheet" data-ix-js hidden><div class="ix-now" aria-hidden="true"><span class="ix-no" data-ix-now-no></span><div class="ix-head"><strong data-ix-now-name></strong><p class="ix-sub" data-ix-now-sub></p></div><span class="ix-count" data-ix-count></span></div>'
             '<div class="ix-bar" role="toolbar" aria-label="%s"><button type="button" data-ix-save aria-pressed="false">%s</button>' % (E(s['actions']), HEART) +
             '<button type="button" data-ix-pick aria-expanded="false" aria-label="%s" title="%s">%s</button>' % (E(s['compare']), E(s['compare']), DUO) +
             '<button type="button" data-ix-share aria-label="%s" title="%s">%s</button>' % (E(s['share']), E(s['share']), SHARE) +
             '<button type="button" data-ix-info aria-expanded="false" aria-label="%s" title="%s">%s</button></div></div>' % (E(s['specs']), E(s['specs']), INFO))
    o.append('</div>')
    o.append('<aside class="ix-compare" data-ix-compare data-ix-js hidden data-state="empty" aria-label="%s">' % E(s['compare']) +
             '<button class="ix-add" type="button" data-ix-pick aria-expanded="false"><span class="ix-plus">%s</span><span>%s</span></button>' % (PLUS, E(s['compare'])) +
             '<div class="ix-picker" data-ix-picker hidden role="group" aria-label="%s"><div class="ix-picker-h"><span>%s</span><button class="ix-x" type="button" data-ix-close aria-label="%s" title="%s">%s</button></div><ul class="ix-options" data-ix-options></ul></div>'
             % (E(s['pick']), E(s['pick']), E(s['close']), E(s['close']), CLOSE) +
             '<div class="ix-versus" data-ix-versus hidden><div class="ix-slots"><div data-ix-slot="a"></div><div data-ix-slot="b"></div></div>'
             '<div class="ix-bar" role="toolbar" aria-label="%s">' % E(s['cmpActions']) +
             '<button type="button" data-ix-swap aria-label="%s" title="%s">%s</button>' % (E(s['swap']), E(s['swap']), SWAP) +
             '<button type="button" data-ix-pick aria-expanded="false" aria-label="%s" title="%s">%s</button>' % (E(s['change']), E(s['change']), DUO) +
             '<button type="button" data-ix-clear aria-label="%s" title="%s">%s</button></div></div></aside>' % (E(s['remove']), E(s['remove']), CLOSE))
    o.append('</main>')
    o.append('<p class="ix-vh" data-ix-live aria-live="polite"></p>\n<p class="ix-toast" data-ix-status role="status"></p>\n</div>')
    o.append('<script type="application/json" id="ix-t">%s</script>' % json.dumps(s['t'], ensure_ascii=False).replace('<', '\\u003c'))
    o.append('</body>\n</html>')
    out = os.path.join(P, s['pre'] + 'explorer.html')
    open(out, 'w', encoding='utf-8').write('\n'.join(o) + '\n')
    print('wrote', os.path.basename(out), len('\n'.join(o)))
