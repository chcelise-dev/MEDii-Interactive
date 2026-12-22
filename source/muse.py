"""Run python3 source/muse.py after the main build and source/explorer.py. Requires beautifulsoup4."""
from pathlib import Path
from bs4 import BeautifulSoup as BS
from html import escape
import json
root=Path(__file__).resolve().parents[1]
products=json.loads((root/'products.json').read_text())
def svg(path):
    return f'<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.65" fill="none" stroke-linecap="round" stroke-linejoin="round">{path}</svg>'
def line(d):
    return svg(f'<path d="{d}"/>')
arrow=line('M4 12h16m-6-6 6 6-6 6')
ne=line('M5 19 19 5M6 5h13v13')
chev=line('m6 9 6 6 6-6')
heart=line('M12 21C9 18 2 14 2 8a5.3 5.3 0 0 1 10-2 5.3 5.3 0 0 1 10 2c0 6-7 10-10 13Z')
moon=line('M20.8 14a9 9 0 1 1-11-11 9 9 0 0 0 11 11Z')
sun=svg('<circle cx="12" cy="12" r="4.5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>')
search=svg('<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>')
play=svg('<path d="M7 4.75v14.5L19 12Z" fill="currentColor"/>')
pause=svg('<path d="M9 6v12m6-12v12" stroke-width="2.5"/>')
pulse=line('M2 12h4l3-9 5 18 3-9h5')
drops=svg('<path d="M10 3s-6 8-6 12a6 6 0 0 0 12 0c0-4-6-12-6-12Z"/><circle cx="18.5" cy="6.5" r="2.5"/>')
wave=line('M2 12c3-18 7 18 10 0s7 18 10 0M2 17c3-18 7 18 10 0s7 18 10 0')
close=line('M5 5l14 14M19 5 5 19')
menu=line('M3 6h18M3 12h18M3 18h18')
for lang,pre in enumerate(('','en-','cn-')):
    def read(n):
        return BS((root/(pre+n+'.html')).read_text(),'html.parser')
    def t(tc,en,sc=None):
        return (tc,en,sc or tc)[lang]
    def url(page):
        slug,_,hash=page.partition('#')
        return pre+slug+'.html'+('#'+hash if hash else '')
    def a(page,label,cls=''):
        return f'<a class="{cls}" href="{url(page)}">{label}</a>'
    home=read('index')
    saved=read('saved')
    idx=read('explorer')
    links={n['data-ix-item']:n.select_one('.ix-more')['href'] for n in idx.select('[data-ix-item]')}
    for k,v in list(links.items()):
        if v.endswith('/'):links[k]=v+'index.html'
    apollo='韓國醫美儀器/apollo-duet-cool-relax-深層導入/index.html'
    title=t('專業美容儀器及院線護理','Professional beauty devices in Hong Kong','专业美容仪器及院线护理')
    company=t('麥廸科技有限公司','MEDii Technology Limited','麦廸科技有限公司')
    book=t('預約試機','Book a demo','预约试机')
    more=t('產品詳情','View device','产品详情')
    cmp=t('比較美容儀器','Compare beauty devices','比较美容仪器')
    beauty=t('美容與健康','Beauty & wellbeing','美容与健康')
    salon=t('美容儀器','Beauty devices','美容仪器')
    care=t('院線護膚','Professional skincare','院线护肤')
    tests=t('建築材料測試','Materials testing','建筑材料测试')
    edu=t('教育器材','Education')
    seminar=t('業界研討會','Seminars','业界研讨会')
    about=t('關於麥廸','About MEDii','关于麦廸')
    faq=t('常見問題','FAQs','常见问题')
    catalogue=t('產品目錄','Catalogue','产品目录')
    savedLabel=t('收藏清單','Saved','收藏清单')
    contact=t('聯絡我們','Contact us','联系我们')
    show=t('觀看示範','Watch demo','观看示范')
    see=t('瀏覽產品','See products','浏览产品')
    devices=t('瀏覽美容儀器','Explore devices','浏览美容仪器')
    dismiss=t('關閉','Close','关闭')
    pref=t('切換深色模式','Dark mode','切换深色模式')
    labels=[t('暫停輪播','Pause slideshow','暂停轮播'),t('播放輪播','Play slideshow','播放轮播')]
    head=home.head
    head.title.string=title+' | MEDii'
    head.find('link',rel='stylesheet')['href']='muse/style.css'
    head.append(home.new_tag('link',rel='stylesheet',href='explorer/photos/style.css'))
    def popup(text,items):
        return '<details class="drop"><summary>'+text+chev+'</summary><div>'+''.join(items)+'</div></details>'
    def jump(hash,text):
        return f'<a href="#{hash}">{text}</a>'
    booking=f'<button class="btn primary" data-book>{book}</button>'
    html=f"""<!doctype html>
<html lang="{home.html['lang']}" data-lang="{lang}" data-page="muse" data-sector="" data-layout="a" data-banner="1" data-font="1" data-doors="1">
{str(head).replace('</head>','<script defer src="muse/app.js"></script></head>')}
<body id="top"><a class="skip" href="#main">{t('跳至主要內容','Skip to content','跳至主要内容')}</a>
<div class="utility"><div class="frame">
<a href="{url('catalogue#search')}">{search}{t('搜尋產品','Search','搜索产品')}</a>
<a href="{url('saved')}">{heart}{savedLabel} <span data-count>0</span></a>
<button class="theme" data-theme-toggle aria-label="{pref}" title="{pref}">{moon}{sun}</button>
<label class="lang"><select data-language aria-label="Language"><option value="0">繁中</option><option value="1">EN</option><option value="2">简中</option></select>{chev}</label></div></div>
<header class="header"><div class="frame">
<a href="#top" class="mark" aria-label="{company}"><img width="62" height="62" src="assets/logo.webp" alt="MEDii"></a>
<nav class="nav" id="nav" aria-label="{t('網站導覽','Navigation','网站导航')}">
{popup(beauty,[a('wellbeing',beauty),a('beauty',salon),a('care',care),a('health',t('健康與衛生','Health & hygiene','健康与卫生')),jump('compare',cmp)])}
{popup(t('產品及方案','Products','产品及方案'),[jump('solutions',t('業務範疇','Sectors','业务范畴')),a('testing',tests),a('education',edu),a('catalogue',catalogue),a('explorer',t('互動產品索引','Product index','互动产品索引'))])}
{popup(t('活動與資訊','Events & resources','活动与资讯'),[jump('events',t('展覽及研討會','Exhibitions & seminars','展览及研讨会')),a('seminars#kim',t('金學秀醫生講座','Dr Kim’s talks','金学秀医生讲座')),jump('interest',t('研討會登記','Seminar updates','研讨会登记')),jump('faq',faq)])}
{popup(about,[a('about',about),a('about#projects',t('工程項目','Infrastructure projects','工程项目')),a('about#services',t('售後服務','After-sales support','售后服务')),a('about#contact',contact)])}
</nav>{booking}<button class="nav-toggle" data-menu aria-controls="nav" aria-label="{t('選單','Menu','菜单')}">{menu}{close}</button></div></header>
<main id="main"><section class="intro" aria-label="{title}"><div class="frame stage">
<div class="copy-left"><p class="eyebrow">MEDii TECHNOLOGY <i></i> HONG KONG · 2004</p>
<h1>{t('專業美容儀器','Professional devices','专业美容仪器')}</h1>"""
    slides=[
      ('Apollo Duet',t('射頻與冷熱導入','RF & infusion','射频与冷热导入'),t('美容師可按護理需要，選用多極射頻或冷熱導入手柄。預約到尖沙咀陳列室，親身試用兩種模式。','Explore multipolar radiofrequency and hot or cold infusion with two different handpieces. Try them at our Tsim Sha Tsui showroom.','美容师可按护理需要，选用多极射频或冷热导入手柄。预约到尖沙咀陈列室，亲身试用两种模式。'),t('多極射頻 · 冷熱導入','Multipolar RF · Hot & cold','多极射频 · 冷热导入'),'apollo.webp',apollo,'apollo',pulse),
      ('AstrodomeFacial O₂ PLUS⁺',t('光氧噴霧護理','Light & oxygen','光氧喷雾护理'),t('透明太空罩在面部上方噴出細霧。觀看原廠示範，了解紅光、藍光及紫光模式的分別。','Watch a fine mist disperse inside the clear dome. See the red, blue and violet light modes in the manufacturer’s film.','透明太空罩在面部上方喷出细雾。观看原厂示范，了解红光、蓝光及紫光模式的分别。'),t('三種光色 · 氧氣噴霧','Three light modes · O₂ mist','三种光色 · 氧气喷雾'),'astrodome.jpg',links['astro'],'astrodome',drops),
      ('WayBalm',t('聚焦衝擊波','Focused shockwave','聚焦冲击波'),t('六款可更換的治療頭，配合面部及身體不同護理部位。透過實拍示範，了解手柄在腿部的移動方式。','Six interchangeable applicators suit different areas of the face and body. See how the handpiece moves along the leg.','六款可更换的治疗头，配合面部及身体不同护理部位。透过实拍示范，了解手柄在腿部的移动方式。'),t('非熱能 · 六款治療頭','Non-thermal · Six applicators','非热能 · 六款治疗头'),'way-leg.png',links['way'],'way',wave)]
    def stack(which,tag):
        return '<div class="stack '+tag+'">'+''.join(f'<div class="layer" data-slide="{i}"'+('' if not i else ' inert')+f'>{s[which]}</div>' for i,s in enumerate(slides))+'</div>'
    html+=stack(1,'line')+stack(2,'desc')+f'<div class="actions">{booking.replace("data-book","data-book data-current")}{a("beauty",devices,"btn secondary")}</div></div>'
    html+='<div class="visual stack"><div class="halo" aria-hidden="true"></div>'
    for i,(name,heading,detail,note,img,href,media,ico) in enumerate(slides):
        html+=f"""<div class="scene layer {media}" data-slide="{i}"{'' if i==0 else ' inert'}>
<div class="cutout"><img src="assets/demo/{img}" alt="{name} · {heading}" fetchpriority="{'high' if not i else 'auto'}"></div>
<a class="float model" href="{href}"><span class="medal">{ico}</span><span><b>{name}</b><small>{note}</small></span>{ne}</a>
<button class="float watch" data-watch="{media}" data-name="{name}" data-href="{href}"><span class="medal">{play}</span>{show}</button></div>"""
    paging=''.join(f'<button class="tick" data-goto="{i}" aria-label="{s[0]}" aria-pressed="{str(i==0).lower()}"><span></span></button>' for i,s in enumerate(slides))
    html+=f"""</div><div class="paging"><span class="number">01</span>{paging}<span>03</span>
<button class="pause" data-play="{labels[1]}" data-pause="{labels[0]}" aria-label="{labels[0]}">{pause}{play}</button></div>
</div></section>"""
    brands=[('OxygenCeuticals','astro'),('WayBalm','way'),('ELE International','26_19'),('Bellasonic','bella'),('TabCabby','35_1'),('Plami-Tri','tri'),('HIPRO','hipro')]
    strip=''.join(f'<a href="{links[key]}" class="brand-{key}">{name}</a>' for name,key in brands)
    html+=f"""<section class="brands wash"><h2>{t('品牌及產品系列','Brands & product lines','品牌及产品系列')}</h2><div class="ticker"><div class="belt"><div>{strip}</div><div inert aria-hidden="true">{strip}</div></div></div></section>"""

    # Company-level vertical index. Each detail link enters just one sector.
    chapters=[
     ('equipment',salon,t('美容儀器試用及示範','Beauty device demonstrations','美容仪器试用及示范'),t('美容師可親身試用不同儀器，比較手柄的握感和操作方式，再按院內療程選擇型號。','Compare handpieces and modes in person. Bring your treatment menu to a demo and explore which devices fit your salon.','美容师可亲身试用不同仪器，比较手柄的握感和操作方式，再按院内疗程选择型号。'),'ex2','beauty',t('現場示範','Live demonstration','现场示范'),t('預約到訪','Book a visit','预约到访')),
     ('skincare',care,'OxygenCeuticals',t('按護理步驟瀏覽安瓶、面膜和護膚霜，了解每款產品的用法及包裝。專業採購可直接向麥廸查詢。','Explore ampoules, masks and creams by treatment step. Check pack sizes and application notes, then ask MEDii about professional orders.','按护理步骤浏览安瓶、面膜和护肤霜，了解每款产品的用法及包装。专业采购可直接向麦廸查询。'),'sbp28-1','care','i Fill Ceuti-Shot',t('四星期套裝','Four-week set','四星期套装')),
     ('materials',tests,'ELE International',t('麥廸為工地及實驗室供應土壤、混凝土、水泥及骨料測試儀器，曾參與港珠澳大橋及香港機場第三跑道等工程。','We supply testing equipment for soil, concrete, cement and aggregates. Our project history includes the Hong Kong–Zhuhai–Macao Bridge and Hong Kong’s third runway.','麦廸为工地及实验室供应土壤、混凝土、水泥及骨料测试仪器，曾参与港珠澳大桥及香港机场第三跑道等工程。'),'project-hzmb','testing',t('港珠澳大橋','Hong Kong–Zhuhai–Macao','港珠澳大桥'),t('工程項目','Bridge project','工程项目')),
     ('schools',edu,t('校園充電及同步設備','Charging & syncing at school','校园充电及同步设备'),t('按課室空間、裝置數量和螢幕尺寸，選擇固定式充電櫃、流動充電車或同步設備。','Choose a cabinet, trolley or sync station based on your classroom layout, device count and screen size.','按课室空间、装置数量和屏幕尺寸，选择固定式充电柜、流动充电车或同步设备。'),'33_1','education','Lyte 32 Universal',t('流動充電車','Charging trolley','移动充电车'))]
    def photo(photoid,alt):
        return f'<img loading="lazy" src="assets/{photoid}.webp" alt="{alt}">'
    def art(ch):
        return photo(ch[4],ch[6])+ (photo('32_1','Lyte 10 Universal') if ch[0]=='schools' else '')
    html+=f"""<section id="solutions"><div class="frame chapters"><div class="side">
<h2>{t('按業務範疇<br>選擇設備','Equipment for<br>your sector','按业务范畴<br>选择设备')}</h2>
<nav class="chapter-nav" aria-label="{catalogue}">{''.join(f'<a data-to="{c[0]}" href="#{c[0]}">{c[1]}</a>' for c in chapters)}</nav></div><div class="stories">"""
    for i,c in enumerate(chapters):
        h,tab,name,desc,im,cat,sub,note=c
        extra=''
        if h=='materials':extra=f'<a class="inline" href="{url("about")}?from=testing#projects">{t("參與項目","View projects","参与项目")}{ne}</a>'
        html+=f"""<article class="story" id="{h}">
<a class="canvas {h}" href="{url(cat)}">{art(c)}<span class="caption"><span>{sub}</span><small>{note}</small></span></a>
<h3>{name}</h3><p>{desc}</p><div class="actions">{a(cat,see+arrow,'btn')}{extra}</div></article>"""
    html+='</div></div></section>'
    beautydb=[p for p in products if p['cat']=='beauty']
    def picker(n,key):
        opts=''.join('<option value="'+p['id']+'"'+(' selected' if p['id']==key else '')+'>'+p['name']+'</option>' for p in beautydb)
        return f'<div class="compare-col"><label><span class="model-name" aria-hidden="true"></span><select data-select-model aria-label="{t("選擇型號","Select device","选择型号")} {n}">{opts}</select>{chev}</label><div class="choice" aria-live="polite"></div></div>'
    html+=f"""<section id="compare" class="wash"><div class="frame">
<h2>{cmp}</h2><p>{t('選擇兩款儀器，對照功能和規格。','Select two models to see their features side by side.','选择两款仪器，对照功能和规格。')}</p>
<div class="compare-table ix">{picker(1,'hipro')}{picker(2,'tune')}</div>
{a('explorer#hipro+tune',t('查看完整比較','See full comparison','查看完整比较')+ne,'btn primary expand-pair')}</div></section>"""
    for p in beautydb:
        key=p['id']
        facts=[s[lang] for s in p['specs']]
        if key=='hipro' and '1.5' in p['desc'][lang] and '13' in p['desc'][lang]:
            facts=[facts[0],facts[1]+' (1.5–13 mm)',facts[2]]
        specs=''.join('<li>'+escape(s)+'</li>' for s in facts)
        html+=f"""<template id="model-{key}"><div class="ix-item"><a class="compare-img" href="{links[key]}">{photo(key,p["name"])}</a><button data-save="{key}" aria-label="{savedLabel}">{heart}</button><strong class="ix-name">{p['name']}</strong><p>{p['label'][lang]}</p><ul>{specs}</ul><a class="inline" href="{links[key]}">{more}{ne}</a></div></template>"""
    html+=f"""<section class="frame highlights" id="events"><h2>{t('展覽與業界交流','Exhibitions & seminars','展览与业界交流')}</h2>
<article class="split"><div class="shot">{photo('sbp28-5',t('麥廸科技展位','MEDii booth','麦廸科技展位'))}</div><div>
<p class="eyebrow">{t('2026 年 5 月 12 至 14 日','12–14 May 2026','2026 年 5 月 12 至 14 日')}</p>
<h3>{t('第 28 屆姊妹專業美容展','28th Sisters BeautyPro Trade Fair','第 28 届姊妹专业美容展')}</h3>
<p>{t('重溫香港會議展覽中心 F14–F15 展位現場，看看麥廸展出的專業儀器及院線護膚系列。','Visit MEDii’s stand at the Hong Kong Convention and Exhibition Centre in photos. Explore the devices and skincare ranges on display at F14–F15.','重温香港会议展览中心 F14–F15 展位现场，看看麦廸展出的专业仪器及院线护肤系列。')}</p>
{a('about#exhibitions',t('瀏覽展覽相片','View gallery','浏览展览照片')+arrow,'inline')}</div></article>
<article class="split reverse"><div class="shot duo">{photo("seminar26-1",seminar)}{photo("kim",t("金學秀醫生","Dr Kim Hak Su","金学秀医生"))}</div><div>
<p class="eyebrow">{t('2026 年 5 月 22 日','22 May 2026','2026 年 5 月 22 日')}</p>
<h3>{t('金學秀醫生研討會','A seminar with Dr Kim Hak Su','金学秀医生研讨会')}</h3>
<p>{t('韓國首爾 DR.BASIC Clinic 院長金學秀醫生來港參與麥廸研討會。當日活動包括 NMN Repair Oil 發布及 WayBalm 技術分享。','Dr Kim Hak Su, director of DR.BASIC Clinic in Seoul, joined MEDii in Hong Kong for the NMN Repair Oil launch and a discussion of WayBalm technology.','韩国首尔 DR.BASIC Clinic 院长金学秀医生来港参与麦廸研讨会。当日活动包括 NMN Repair Oil 发布及 WayBalm 技术分享。')}</p>
{a('seminars#kim',t('研討會回顧','Explore past seminars','研讨会回顾')+arrow,'inline')}</div></article></section>"""
    interest=home.select_one('#interest')
    for k in ('upcoming','up-side','up-tag'):
        item=interest if k=='upcoming' else interest.select_one('.'+k)
        item['class']=['mu-'+v if v==k else v for v in item['class']]
    html+=str(interest)+str(home.select_one('#faq'))
    html+=f'<section class="frame doors"><h2>{t("探索更多產品","Explore our ranges","探索更多产品")}</h2><div>'
    for chapter,text,cat in [(0,beauty,'wellbeing'),(2,tests,'testing'),(3,edu,'education')]:
        c=chapters[chapter]
        html+=a(cat,'<div class="doorimg '+c[0]+'">'+art(c)+'</div><strong>'+text+ne+'</strong>')
    html+=f"""</div></section>
<section class="cta wash"><h2>{t("想親身試用儀器？","Ready to try a device?","想亲身试用仪器？")}</h2><p>{t("預約到訪尖沙咀陳列室，讓我們為您示範。","Arrange a demonstration at our Tsim Sha Tsui showroom.","预约到访尖沙咀陈列室，让我们为您示范。")}</p>{booking}</section></main>"""
    footer=home.footer
    for anchor in footer.select('a[href$="/"]'):
        if not anchor['href'].startswith('http'):anchor['href']+='index.html'
    html+=str(footer)+f"""<dialog id="movie" aria-labelledby="movie-title"><div class="dialog-title"><h2 id="movie-title">{show}</h2><button aria-label="{dismiss}" data-close>{close}</button></div>
<div class="player"></div><div class="actions"><button class="btn primary" data-movie-book>{book}</button><a class="inline" data-movie-link href="{url('beauty')}">{more}{ne}</a></div></dialog>
<dialog id="booking" aria-labelledby="book-title"><div class="dialog-title"><h2 id="book-title">{book}</h2><button aria-label="{dismiss}" data-close>{close}</button></div>"""
    form=saved.select_one('#quote')
    form.h2.decompose()
    form.select_one('input[name="type"]')['checked']=''
    form.select_one('textarea')['rows']='2'
    form.select_one('textarea')['placeholder']=t("感興趣的型號、合適的日期或其他要求","Preferred model, date or other requests","感兴趣的型号、合适的日期或其他要求")
    html+='<div class="saved-list">'+''.join(f'<div data-item="{p["id"]}" hidden><a href="{links[p["id"]]}">{p["name"]}</a><button data-save="{p["id"]}" aria-label="{savedLabel}">{close}</button></div>' for p in products)+'</div>'+str(form)+'<p data-status aria-live="polite"></p>'+str(saved.select_one('#draft'))+'</dialog></body></html>'
    canonical=head.find('link',rel='canonical')
    html=html.replace(str(canonical),'<link rel="canonical" href="'+canonical['href']+'">')
    html=html.replace(str(head.find('meta',attrs={'name':'robots'})),'<meta name="robots" content="noindex">')
    html=html.replace('viewbox=', 'viewBox=')
    (root/url('muse')).write_text(html,encoding='utf8')

