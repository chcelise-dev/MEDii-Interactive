const fs=require('fs');
const path=require('path');
const products=require('./products.json');
const DETAILS=require('./product-details.json'); // full brand descriptions, keyed by product id
let L=0;
const SITE='https://www.mediihk.com/';
const PRE=['','en-','cn-'];
const HL=['zh-Hant-HK','en','zh-Hans'];
const ORG=['麥廸科技有限公司','MEDii Technology Limited','麦廸科技有限公司'];
// Staff-editable settings live in site.json: enquiry addresses (to / cc), the sales WhatsApp number, social accounts and the FAQ.
const CFG=require('./site.json');
const MAIL={to:CFG.mail.to,cc:CFG.mail.cc||[]};
// Sales WhatsApp number as wa.me expects it: digits only, country code first. While it is empty, no Send by WhatsApp button is built.
const WA=String((CFG.whatsapp&&CFG.whatsapp.sales)||'').replace(/\D/g,'').replace(/^0+/,'');
if(WA&&!/^\d{10,15}$/.test(WA)) throw new Error('site.json: whatsapp.sales must be the full number with its country code, e.g. 852 followed by the 8-digit Hong Kong number (got "'+CFG.whatsapp.sales+'").');
const MAPS='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('South Seas Centre Tower 1, 75 Mody Road, Tsim Sha Tsui East, Hong Kong');
const asset=f=>fs.existsSync(path.join(__dirname,'assets',f));

// MEDii campaigns. Preserve the source dimensions for the vector windows and keep the original sequence.
const BANNERS=[
  {file:'hipro-v15.webp',w:2200,h:691,to:'hipro',name:'Hipro V15',
    label:['高強度聚焦超聲波（HIFU）','High-intensity focused ultrasound (HIFU)','高强度聚焦超声波（HIFU）'],
    alt:['Hipro V15 高強度聚焦超聲波系統橫幅','Hipro V15 high-intensity focused ultrasound system banner','Hipro V15 高强度聚焦超声波系统横幅']},
  {file:'plami.webp',w:2200,h:983,to:'beauty',zh:10,name:'Plami',
    label:['等離子及雙頻超聲波儀','Plasma with dual-frequency ultrasound','等离子及双频超声波仪'],
    alt:['Plami 等離子及雙頻混合超聲波儀橫幅','Plami plasma with dual-frequency ultrasound banner','Plami 等离子及双频混合超声波仪横幅']},
  {file:'celleon.webp',w:2200,h:693,to:'beauty',zh:8,name:'Celleon',
    label:['雙頻超聲波細胞修復儀','Dual-frequency ultrasound','双频超声波细胞修复仪'],
    alt:['Celleon 雙頻超聲波細胞修復儀橫幅','Celleon dual-frequency ultrasound device banner','Celleon 双频超声波细胞修复仪横幅']},
  {file:'procare-xp.webp',w:2200,h:690,to:'procare',name:'ProCare XP',
    label:['空化及射頻身體護理儀','Cavitation and RF body care device','空化及射频身体护理仪'],
    alt:['ProCare XP 身體護理儀橫幅','ProCare XP body care device banner','ProCare XP 身体护理仪横幅']},
  {file:'ele.webp',w:2200,h:775,to:'testing',zh:25,name:'ELE International',
    label:['混凝土、土壤、水泥及骨料測試儀器','Soil, concrete, cement and aggregate testing','混凝土、土壤、水泥及骨料测试仪器'],
    alt:['ELE International 建築測量設備橫幅','ELE International construction testing equipment banner','ELE International 建筑测量设备横幅']},
  {file:'charge-and-sync.webp',w:2200,h:691,to:'education',zh:35,name:'Charge & Sync',
    label:['平板電腦、手提電腦及智能電話充電與同步設備','Charging and syncing for tablets, laptops and phones','平板电脑、笔记本电脑及智能手机充电及同步设备'],
    alt:['Charge & Sync 充電及同步系列橫幅','Charge & Sync charging and sync range banner','Charge & Sync 充电及同步系列横幅']}
];
const demonstration=require('./demonstrations.cjs');
for(const b of BANNERS){
 b.src='assets/banners/'+b.file;
 if(!fs.existsSync(path.join(__dirname,b.src)))throw new Error('Missing '+b.src);
}

function t(tc,en,sc){return [tc,en,sc][L];}
function file(slug,l){return PRE[l]+slug+'.html';}
function href(slug){const i=slug.indexOf('#');return i<0?file(slug,L):file(slug.slice(0,i),L)+slug.slice(i);}
function product(id){return products.find(p=>p.id===id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

const ICONS={
  arrow:'<path d="M7 17 17 7M8 7h9v9"/>',
  right:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  left:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
  heart:'<path d="M12 20.5S3.5 15.4 3.5 9.2A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.3c0 6.2-8.5 11.3-8.5 11.3z"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  theme:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.500z"/>',
  whatsapp:'<path d="M4 20l1.2-4.2A8 8 0 1 1 8.2 18.9z"/><path d="M9.5 9.2c.3 2.5 2.2 4.6 4.8 5.2"/>',
  instagram:'<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".6"/>',
  facebook:'<path d="M14 8.500V7c0-.8.4-1.2 1.2-1.200H17V3h-2.500C12 3 10.5 4.5 10.5 7v1.500H8v3h2.500V21h3.500v-9.500h2.600l.4-3z"/>'
};
function icon(n){return '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[n]||'')+'</svg>';}

function card(p,extra){
  const x=extra===true?' data-extra hidden':'';
  const key=[p.name,category(p.cat),...p.label,...p.desc].concat(p.specs.map(s=>s[L])).join(' ').toLowerCase();
  return '<article class="card" data-id="'+esc(p.id)+'" data-cat="'+esc(p.cat)+'" data-key="'+esc(key)+'"'+x+'>'
    +'<a href="'+href(p.id)+'"><div class="photo"><img src="assets/'+esc(p.id)+'.webp" alt="'+esc(p.name)+'" loading="lazy" width="600" height="600"></div>'
    +'<h3>'+esc(p.name)+'</h3><p>'+esc(p.label[L])+'</p></a>'
    +'<button class="heart" type="button" data-save="'+esc(p.id)+'" aria-pressed="false" aria-label="'+esc(t('收藏','Save','收藏')+' '+p.name)+'">'+icon('heart')+'</button></article>';
}

const CATS={
  index:['首頁','Home','首页'],
  catalogue:['產品目錄','Catalogue','产品目录'],
  wellbeing:['美容與健康','Wellbeing','美容与健康'],
  beauty:['美容儀器','Beauty Devices','美容仪器'],
  care:['院線護膚','Skincare','院线护肤'],
  health:['健康與衛生','Health & Hygiene','健康与卫生'],
  testing:['材料測試','Materials Testing','材料测试'],
  education:['教育器材','Education','教育器材'],
  seminars:['研討會','Seminars','研讨会'],
  about:['關於我們','About','关于我们'],
  saved:['收藏清單','Saved','收藏清单']
};
function category(slug){const c=CATS[slug];return c?c[L]:'';}

// Search-facing page titles that differ from the menu label. An empty entry keeps the menu label.
const TITLES={
  about:['關於我們 — 香港美容儀器及材料測試儀器供應商','','']
};

const DESCS={
  index:['麥廸科技有限公司於香港供應專業美容儀器、護膚、健康、測試及教學設備。','MEDii Technology Limited supplies professional beauty devices, skincare, health, testing and education equipment in Hong Kong.','麦廸科技有限公司于香港供应专业美容仪器、护肤、健康、测试及教学设备。'],
  catalogue:['瀏覽及搜尋麥廸科技產品型號與技術規格。','Search MEDii products by model, application or specification.','浏览及搜索麦廸科技产品型号与技术规格。'],
  wellbeing:['美容儀器、專業護膚及健康產品一覽。','An overview of beauty devices, professional skincare and health products.','美容仪器、专业护肤及健康产品一览。'],
  beauty:['專業美容院適用的美容儀器系列。','Beauty devices for professional salons and clinics.','专业美容院适用的美容仪器系列。'],
  care:['OxygenCeuticals 專業護膚產品系列。','The OxygenCeuticals professional skincare range.','OxygenCeuticals 专业护肤产品系列。'],
  health:['麥廸科技健康產品系列。','The MEDii range of health products.','麦廸科技健康产品系列。'],
  testing:['實驗室及工業用測試儀器。','Testing instruments for laboratory and industrial use.','实验室及工业用测试仪器。'],
  education:['學校及培訓機構適用的教學設備。','Education equipment for schools and training institutions.','学校及培训机构适用的教学设备。'],
  seminars:['MEDii 業界研討會預告，以及過往活動回顧。','Upcoming MEDii industry seminars, with a recap of past events.','MEDii 业界研讨会预告，以及过往活动回顾。'],
  about:['麥廸科技 2004 年於香港成立，為美容院、醫療機構、工程團隊及學校供應專業美容儀器、院線護膚品及建築材料測試儀器。歡迎聯絡銷售團隊。','Learn about MEDii Technology Limited and contact our sales team.','认识麦廸科技有限公司，并与我们的销售团队联络。'],
  saved:['檢視您已收藏的產品，方便查詢。','Review the products you have saved for enquiry.','查看您已收藏的产品，方便查询。']
};

// Three separate sectors. A visitor who has entered one sees only its pages in the header,
// filters, breadcrumbs and footer; the footer keeps one small "Switch sector" link back to the home page.
const SECTORS={
  beauty:{home:'wellbeing',pages:['wellbeing','beauty','care','health','seminars']},
  testing:{home:'testing',pages:['testing']},
  education:{home:'education',pages:['education']}
};
const TOP=['wellbeing','testing','education'];
function sectorOf(slug){const p=product(slug),c=p?p.cat:slug;return Object.keys(SECTORS).find(k=>SECTORS[k].pages.includes(c))||null;}

// Applies the saved design-preview choice before first paint (app.js keeps it in sync afterwards).
const PREPAINT="(function(){var r=document.documentElement,o={layout:'abc',banner:'123',font:'123',doors:'123'},s={},q=null,k,v;try{s=JSON.parse(localStorage.getItem('medii-demo'))||{}}catch(e){}try{q=new URLSearchParams(location.search)}catch(e){}try{if(localStorage.getItem('medii-theme')==='dark')r.setAttribute('data-theme','dark')}catch(e){}for(k in o){v=String((q&&q.get(k))||'').toLowerCase();if(v.length!==1||o[k].indexOf(v)<0)v=s[k];if(typeof v!=='string'||v.length!==1||o[k].indexOf(v)<0)v=o[k].charAt(0);r.setAttribute('data-'+k,v)}})()";

function layout(slug,body){
  const p=product(slug), org=ORG[L];
  const title=p?p.name+' — '+p.label[L]+' | '+org
    :slug==='index'?org+t(' — 專業美容、測試及教學設備',' — Beauty, Testing & Education Equipment',' — 专业美容、测试及教学设备')
    :(TITLES[slug]&&TITLES[slug][L]||category(slug))+' | '+org;
  const desc=p?p.desc[L]:DESCS[slug][L];
  const alts=[0,1,2].map(l=>'<link rel="alternate" hreflang="'+HL[l]+'" href="'+SITE+file(slug,l)+'">').join('\n')
    +'\n<link rel="alternate" hreflang="x-default" href="'+SITE+file(slug,0)+'">';
  const ld=[{'@context':'https://schema.org','@type':'Organization',name:'MEDii Technology Limited',alternateName:'麥廸科技有限公司',url:SITE,logo:SITE+'assets/logo.webp',email:'sales@medii.com.hk',telephone:'+852 2722 6181'}];
  if(p)ld.push({'@context':'https://schema.org','@type':'Product',name:p.name,category:category(p.cat),description:p.desc[L],image:SITE+'assets/'+p.id+'.webp',url:SITE+file(slug,L)});
  const cur=p?p.cat:slug;
  const sec=sectorOf(slug), S=sec?SECTORS[sec]:null;
  const link=s=>'<a href="'+href(s)+'"'+(s===cur?' aria-current="page"':'')+'>'+esc(S&&S.pages.length>1&&s===S.home?t('總覽','Overview','总览'):category(s))+'</a>';
  // Inside a sector only that sector's pages are offered; the three sectors meet only on company-level pages.
  const nav=(S?S.pages.concat('about'):TOP.concat('about')).map(link).join('');
  const foot=(S?S.pages.concat('about','saved'):TOP.concat('catalogue','about','saved')).map(link).join('');
  const swap=S?' · <a href="'+href('index')+'">'+t('切換業務範疇','Switch sector','切换业务范畴')+'</a>':'';
  const opts=['繁','EN','简'].map((n,l)=>'<option value="'+l+'"'+(l===L?' selected':'')+'>'+n+'</option>').join('');
  return '<!doctype html>\n<html lang="'+HL[L]+'" data-lang="'+L+'" data-page="'+esc(slug)+'" data-sector="'+(sec||'')+'" data-layout="a" data-banner="1" data-font="1" data-doors="1">\n<head>\n<meta charset="utf-8">\n'
    +'<meta name="viewport" content="width=device-width,initial-scale=1">\n'
    +'<title>'+esc(title)+'</title>\n<meta name="description" content="'+esc(desc)+'">\n'
    +'<meta name="robots" content="noindex">\n'
    +'<link rel="canonical" href="'+SITE+file(slug,L)+'">\n'+alts+'\n'
    +'<script>'+PREPAINT+'</script>\n'
    +'<link rel="icon" href="assets/logo.webp">\n<link rel="stylesheet" href="style.css">\n'
    +'<script type="application/ld+json">'+JSON.stringify(ld).replace(/</g,'\\u003c')+'</script>\n'
    +'<script src="app.js" defer></script>\n</head>\n<body>\n'
    +demoBar(slug)
    +'<header class="header"><div class="wrap">'
    +'<a class="brand" href="'+href('index')+'" aria-label="'+esc(org)+'"><img src="assets/logo.webp" alt="MEDii" width="44" height="44"></a>'
    +'<nav class="nav" aria-label="'+t('主要導覽','Main','主要导航')+'">'+nav+'</nav>'
    +'<div class="tools">'
    +'<a href="'+href((S?S.home:'catalogue')+'#search')+'" aria-label="'+t('搜尋','Search','搜索')+'">'+icon('search')+'</a>'
    +'<a href="'+href('saved')+'" aria-label="'+esc(category('saved'))+'">'+icon('heart')+'<span data-count>0</span></a>'
    +'<button type="button" data-theme-toggle aria-pressed="false" aria-label="'+t('深色模式','Dark mode','深色模式')+'" title="'+t('深色模式','Dark mode','深色模式')+'">'+icon('theme')+'</button>'
    +'<select data-language aria-label="'+t('語言','Language','语言')+'">'+opts+'</select>'
    +'<a class="btn" href="'+href('about#contact')+'">'+t('聯絡我們','Contact','联系我们')+'</a>'
    +'<button type="button" data-menu aria-expanded="false" aria-label="'+t('選單','Menu','菜单')+'">'+icon('menu')+'</button>'
    +'</div></div></header>\n'
    +'<main id="main">\n'+body+'\n</main>\n'
    +'<footer class="footer"><div class="wrap">'
    +'<div><img src="assets/logo.webp" alt="" width="44" height="44" loading="lazy"><p><strong>'+esc(org)+'</strong></p>'
    +'<p><a href="mailto:sales@medii.com.hk">sales@medii.com.hk</a><br><a href="tel:+85227226181">+852 2722 6181</a></p>'+social()+'</div>'
    +'<nav aria-label="'+t('頁尾導覽','Footer','页脚导航')+'">'+foot+'</nav>'
    +'<p class="copy">© '+new Date().getFullYear()+' '+esc(org)+t('　版權所有','. All rights reserved.','　版权所有')+swap+'</p>'
    +'</div></footer>\n</body>\n</html>\n';
}

// Render loop (home, catalogue, detail, about, saved are hoisted from later modules)
for(L=0;L<3;L++){
  const out=(slug,body)=>fs.writeFileSync(path.join(__dirname,file(slug,L)),layout(slug,body));
  out('index',home());
  ['catalogue','wellbeing','beauty','care','health','testing','education'].forEach(s=>out(s,catalogue(s)));
  products.forEach(p=>out(p.id,detail(p)));
  out('seminars',seminars());
  out('about',about());
  out('saved',saved());
}


// Keep Fable’s coverage check. Each original path now renders content directly.
{
  L=0;
  const moved=require('./redirects.json').pages, seen=new Set();
  for(const m of moved){
    const where='redirects.json: "'+m.from+'"';
    const parts=String(m.from).split('/');
    if(parts[0]!==''||parts[parts.length-1]!==''||parts.slice(1,-1).some(x=>!x||x==='.'||x==='..'||/[\\\0?#%]/.test(x))) throw new Error(where+' must be a plain path that starts and ends with "/".');
    if(seen.has(m.from)) throw new Error(where+' is listed twice.');
    seen.add(m.from);
    const r=require('./catalogue-source.json')[m.n-1];
    if (!r || r.path!==m.from || m.to!==m.from) throw new Error(where+' does not match original entry '+m.n);
  }
  for(const u of Object.values(require('./original/urls.json'))){
    const x=new URL(u), from=decodeURIComponent(x.pathname);
    if(x.origin+'/'!==SITE) throw new Error('original/urls.json: '+u+' is not an address of '+SITE);
    if(!seen.has(from)) throw new Error('redirects.json has no destination for the original address '+from+' — add one, so the page does not disappear from search results.');
  }
}



fs.copyFileSync(path.join(__dirname,'source/style.css'),path.join(__dirname,'style.css'));
fs.copyFileSync(path.join(__dirname,'source/app.js'),path.join(__dirname,'app.js'));
require('./preserve.cjs')();

function home() {
  const slides = [
    { id: 'astro', a: 'AstrodomeFacial', b: 'O₂ PLUS⁺',
      eye: t('OxygenCeuticals　專業美容儀器', 'OxygenCeuticals · Aesthetics', 'OxygenCeuticals　专业美容仪器'),
      sub: t('穹頂式高濃度氧氣面部護理系統', 'Dome oxygen facial system', '穹顶式高浓度氧气面部护理系统'),
      copy: t('透過透明太空罩，看看紅光、藍光和紫光護理的實際情況。', 'See red, blue and violet light in use under the clear dome.', '透过透明太空罩，看看红光、蓝光和紫光护理的实际情况。'),
      tech: '855 nm  ·  50% O₂' },
    { id: 'way', a: 'WayBalm', b: 'Shockwave',
      eye: t('非熱能衝擊波', 'Non-thermal Shockwave', '非热能冲击波'),
      sub: t('非熱能衝擊波美容儀器', 'Non-thermal shockwave device', '非热能冲击波美容仪器'),
      copy: t('配備六款可更換的能量治療頭，適用於面部及身體護理。', 'Six interchangeable applicators for face and body care.', '配备六款可更换的能量治疗头，适用于面部及身体护理。'),
      tech: t('非熱能衝擊波', 'Non-thermal shockwave', '非热能冲击波') },
    { id: 'tri', a: 'Plami-Tri', b: 'Cold Plasma',
      eye: t('冷等離子 × 超聲波', 'Cold Plasma × Ultrasound', '冷等离子 × 超声波'),
      sub: t('冷等離子及雙超聲波儀器', 'Cold plasma with dual ultrasound', '冷等离子及双超声波仪器'),
      copy: t('兩支雙頻手柄分別提供 1／3 MHz 及 3／10 MHz。', 'Two ultrasound handpieces with 1/3 MHz and 3/10 MHz settings.', '两支双频手柄分别提供 1／3 MHz 及 3／10 MHz。'),
      tech: t('冷等離子 · 雙超聲波', 'Cold plasma · Dual ultrasound', '冷等离子 · 双超声波') }
  ];
  const svg = d => `<svg class="gate-icon" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const gates = [
    { slug: 'wellbeing', img: 'way', cats: ['beauty', 'care', 'health'], h: t('美容與健康', 'Beauty & Wellbeing', '美容与健康'),
      s: t('美容儀器 · 護膚產品 · 健康設備', 'Beauty devices · Skincare · Health equipment', '美容仪器 · 护肤产品 · 健康设备'),
      i: svg('<path d="M13 22c0-8 4.6-14 11-14s11 6 11 14c0 10-4.8 18-11 18s-11-8-11-18z"/><path d="M13.4 19c4.4-.4 8.4-2.8 10.6-6.4 2.2 3.6 6.2 6 10.6 6.4"/><path d="M17.8 24.4c1.1 1.1 3.1 1.1 4.2 0M26 24.4c1.1 1.1 3.1 1.1 4.2 0M20.6 32c2 1.6 4.8 1.6 6.8 0"/><path d="M41 4v7M37.5 7.5h7"/>') },
    { slug: 'testing', img: '26_19', cats: ['testing'], h: t('建築材料測試', 'Materials Testing', '建筑材料测试'),
      s: t('混凝土抗壓測試 · 土壤含水量測試', 'Concrete compression · Soil moisture', '混凝土抗压测试 · 土壤含水量测试'),
      i: svg('<path d="M6 40h36M12 40V28M20 40V16M28 40V22M36 40V10"/><circle cx="36" cy="7" r="3"/><path d="M6 12h8"/>') },
    { slug: 'education', img: '33_1', cats: ['education'], h: t('教育方案', 'Education Solutions', '教育方案'),
      s: t('充電櫃 · 充電車 · 同步設備', 'Charging cabinets · Trolleys · Sync', '充电柜 · 充电车 · 同步设备'),
      i: svg('<path d="M4 18 24 8l20 10-20 10z"/><path d="M12 23v10c6 5 18 5 24 0V23M44 18v12"/>') }
  ];
  return `
<section class="hero" aria-roledescription="carousel" aria-label="${esc(t('重點產品', 'Featured products', '重点产品'))}">
${slides.map((s, i) => {
    const p = product(s.id);
    const H = i ? 'h2' : 'h1';
    return `<div class="slide${i ? '' : ' is-active'}" data-slide="${i}"${i ? ' inert' : ''}>
  <div class="wrap">
    <div class="hero-copy">
      <p class="eyebrow"><i class="dash"></i>${esc(s.eye)}</p>
      <${H} class="hero-title" lang="en"><span>${s.a}</span> <span class="blue">${s.b}</span></${H}>
      <p class="hero-sub">${esc(s.sub)}</p>
      <p class="hero-text">${esc(s.copy)}</p>
      <p class="hero-actions">
        <a class="btn" href="${href(s.id)}">${esc(t('查看產品', 'View product', '查看产品'))} ${icon('arrow')}</a>
        <a class="textlink" href="${href('beauty')}">${esc(t('全部美容儀器', 'All beauty devices', '全部美容仪器'))}</a>
      </p>
    </div>
    <div class="stage${i===0?' has-client':''}">
      ${i===0?`<a class="client-link" href="${href(s.id)}#demonstration" aria-label="${t('比較三種光色','Compare three light modes','比较三种光色')}"><span class="exposure violet"><img src="assets/demo/dome.png" width="850" height="4421" alt="${t('顧客躺在透明太空罩下接受紫光護理','Client under violet light in the transparent dome','顾客躺在透明太空罩下接受紫光护理')}" fetchpriority="high"></span><span class="client-label">${t('查看三種光色','Explore light modes','查看三种光色')} ${icon('right')}</span></a>`:''}
      <img src="assets/${s.id}.webp" alt="${esc(p.name)}" width="600" height="1200"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>
      <p class="callout"><i class="dot"></i><i class="line"></i><span>${esc(s.tech)}</span></p>
    </div>
  </div>
</div>`;
  }).join('\n')}
  ${carouselControls(slides.length)}
</section>

${leadB(gates)}

${leadC()}

<section class="gates">
  <div class="wrap">
${gates.map(g => `    <a class="gate reveal" href="${href(g.slug)}">
      ${g.i}
      <span class="gate-text"><strong>${esc(g.h)}</strong><small>${esc(g.s)}</small></span>
      ${icon('right')}
    </a>`).join('\n')}
  </div>
</section>

${collections()}

<section class="features" id="equipment">
  <div class="wrap">
    <header class="section-head reveal">
      <div>
        <p class="kicker">${esc(t('精選設備', 'Selected Equipment', '精选设备'))}</p>
        <h2>${esc(t('專業院線儀器', 'Professional salon devices', '专业院线仪器'))}</h2>
      </div>
      <p class="shortcuts">
        <button type="button" class="motion-trigger" aria-controls="exhibit" aria-expanded="false">${t('捲動展示','Scroll view','滚动展示')}</button>
        <span class="rail-nav"><button type="button" data-rail-prev aria-label="${esc(t('上一組', 'Previous', '上一组'))}">${icon('left')}</button><button type="button" data-rail-next aria-label="${esc(t('下一組', 'Next', '下一组'))}">${icon('right')}</button></span>
        <a class="textlink" href="${href('beauty')}">${esc(t('美容儀器', 'Beauty devices', '美容仪器'))}</a>
        <a class="textlink" href="${href('care')}">${esc(t('護膚產品', 'Skincare', '护肤产品'))}</a>
      </p>
    </header>
    ${require('./scroll-view.cjs')({product,href,t,esc,L})}
    <div class="grid rail-track reveal" data-rail tabindex="0" aria-label="${esc(t('精選設備，可左右滑動', 'Selected equipment, swipe sideways', '精选设备，可左右滑动'))}">
${['way', 'tri', 'deep', 'bella', 'astro', 'hipro', 'procare', 'tune'].map(id => card(product(id))).join('\n')}
    </div>
    <p class="rail-hint">${esc(t('向左右滑動，查看更多儀器', 'Swipe sideways to see more devices', '向左右滑动，查看更多仪器'))}</p>
  </div>
</section>

${exhibitions()}

${upcoming(true)}

${partners()}

${faq()}

${doors(gates)}`;
}


// One fully clickable link per range. Keep the original source, reading order and destination.
function collections() {
  const collectionArt=require("./collection-art.cjs");
  const original = n => require('./catalogue-source.json')[n - 1].path.slice(1);
  const item = b => {
    const key=b.file.replace('.webp','');
    const kind = ({
      'hipro-v15':t('面部及身體護理','Face & body','面部及身体护理'),
      plami:t('面部護理','Facial care','面部护理'),
      celleon:t('面部護理','Facial care','面部护理'),
      'procare-xp':t('身體護理','Body care','身体护理'),
      ele:t('建築材料測試','Materials testing','建筑材料测试'),
      'charge-and-sync':t('教育設備','Education','教育设备')
    })[key];
    const detail=({
      'hipro-v15':t('15 種深度，由 1.5 至 13 mm','15 depths, 1.5–13 mm','15 种深度，从 1.5 至 13 mm'),
      plami:t('兩支手柄可同時使用','Two handpieces for simultaneous use','两支手柄可同时使用'),
      celleon:t('DDU 雙重動態超聲波技術','Double Dynamic Ultrasound (DDU)','DDU 双重动态超声波技术'),
      'procare-xp':t('六合一，附面部及身體手柄','Six functions with face and body handpieces','六合一，附面部及身体手柄')
    })[key];
    const group=['testing','education'].includes(b.to)||(L!==0&&b.to==='beauty');
    const action=group?t('瀏覽系列','Explore range','浏览系列'):t('查看詳情','View details','查看详情');
    return `      <a class="ob-item" href="${esc(L === 0 && b.zh ? original(b.zh) : href(b.to))}" data-range="${key}">
        <div class="ob-cap">
          <span class="ob-kind">${esc(kind)}</span>
          <h3 lang="en">${esc(b.name)}</h3>
          <span class="ob-label">${esc(b.label[L])}</span>${detail?'<span class="ob-desc">'+esc(detail)+'</span>':''}
          <span class="ob-go">${action}</span>
        </div>
        <div class="ob-art" aria-hidden="true"><span class="ob-light"></span>${collectionArt(b,key)}</div>
      </a>`;
  };
  const rows=[];
  for(let i=0;i<BANNERS.length;i+=2)rows.push('<div class="ob-row">'+BANNERS.slice(i,i+2).map(item).join('\n')+'</div>');
  return `<section class="ob" id="collections" aria-labelledby="collections-title">
  <div class="wrap">
    <header class="section-head"><h2 id="collections-title">${esc(t('重點產品系列','Featured product ranges','重点产品系列'))}</h2></header>
    ${rows.join('\n')}
  </div>
</section>`;
}
function catalogue(slug){
  const all=['beauty','care','health','testing','education'];
  const cats=slug==='catalogue'?all:slug==='wellbeing'?['beauty','care','health']:[slug];
  const nm=s=>s==='catalogue'?t('全部產品','All products','全部产品'):category(s);
  const G={
    catalogue:['請先按用途選擇類別，再把合適型號加入查詢清單，以便一併索取報價。','Choose a category by intended use first, then save suitable models so that one quote request covers them all.','请先按用途选择类别，再把合适型号加入查询清单，以便一次索取报价。'],
    wellbeing:['請先確定需要的是療程儀器、專業護膚品還是健康設備，再比較各型號的規格。','Decide first whether you need a treatment device, professional skincare or health equipment, then compare specifications.','请先确定需要的是疗程仪器、专业护肤品还是健康设备，再比较各型号的规格。'],
    beauty:['選購儀器時，請按療程項目核對能量技術及探頭配置，並於報價時查詢培訓及保養安排。','When choosing a device, match its energy technology and handpieces to your treatment menu, and ask about training and maintenance in your quote request.','选购仪器时，请按疗程项目核对能量技术及探头配置，并于报价时查询培训及保养安排。'],
    care:['請按膚質及療程後護理步驟挑選產品，並於查詢時註明所需容量及數量。','Select by skin type and post-treatment step, and state the sizes and quantities you need when enquiring.','请按肤质及疗程后护理步骤挑选产品，并于查询时注明所需容量及数量。'],
    health:['請先確認使用對象、場地空間及電源要求，再索取報價。','Confirm the intended users, available space and power requirements before requesting a quote.','请先确认使用对象、场地空间及电源要求，再索取报价。'],
    testing:['請先核對適用的測試標準、量度範圍及校正安排，並於查詢時說明測試物料。','Check the applicable test standard, measuring range and calibration arrangements, and describe the material to be tested in your enquiry.','请先核对适用的测试标准、量度范围及校正安排，并于查询时说明测试物料。'],
    education:['請於查詢時說明裝置數量、螢幕尺寸及同步需求，以便建議合適配置。','State the device count, screen sizes and sync requirements so that a suitable configuration can be proposed.','请于查询时说明设备数量、屏幕尺寸及同步需求，以便建议合适配置。']
  };
  const list=products.filter(p=>cats.includes(p.cat));
  // Breadcrumbs and filters stay inside the visitor's sector; only the all-products page lists the three sectors.
  const S=SECTORS[sectorOf(slug)];
  const trail=!S?[slug]:S.home===slug?[slug]:[S.home,slug];
  const tabs=!S?['catalogue'].concat(TOP):S.pages.filter(s=>s===S.home||all.includes(s));
  return `<section class="wrap">
<nav class="crumbs"><a href="${href('index')}">${t('主頁','Home','主页')}</a>${trail.map(s=>s===slug?` / <span>${esc(nm(s))}</span>`:` / <a href="${href(s)}">${esc(nm(s))}</a>`).join('')}</nav>
<p class="kicker">${t('產品目錄','Catalogue','产品目录')} · ${list.length}</p>
<h1>${esc(nm(slug))}</h1>
<p class="lead">${t(...G[slug])}</p>${slug==='testing'?TC():''}
${tabs.length>1?`<nav class="filters">${tabs.map(s=>`<a href="${href(s)}"${s===slug?' aria-current="page"':''}>${esc(S&&S.pages.length>1&&s===S.home?t('全部','All','全部'):nm(s))}</a>`).join('')}</nav>`:''}
<label class="search">${icon('search')}<input id="search" type="search" data-search placeholder="${t('搜尋型號或用途','Search model or use','搜索型号或用途')}" aria-label="${t('搜尋產品','Search products','搜索产品')}"></label>
${cats.length>1?cats.map(c=>`<div class="group"><h2 class="group-h"><a href="${href(c)}">${esc(category(c))}</a><small>${list.filter(x=>x.cat===c).length}</small></h2><div class="grid">${list.filter(x=>x.cat===c).map(x=>card(x)).join('')}</div></div>`).join('\n'):`<div class="grid">${list.map(x=>card(x)).join('')}</div>`}
<p data-none role="status" hidden>${t('找不到相符的產品，請嘗試其他關鍵字。','No matching products. Please try another keyword.','找不到相符的产品，请尝试其他关键字。')}</p>
</section>${slug==='testing'?infrastructure():''}`;
}

// Full brand description for a product page. Text lives in product-details.json, keyed by product id,
// each entry as [繁, EN, 简]. Retail prices and customer reviews are deliberately not carried over.
function fullDetails(p){
  const d=DETAILS[p.id];
  if(!d)return '';
  const block=s=>{
    const tag=s.ordered?'ol':'ul';
    const body=s.groups
      ?`<dl class="pd-inci">${s.groups.map(g=>`<dt>${esc(g[0])}</dt><dd>${esc(g[1])}</dd>`).join('')}</dl>`
      :`<${tag}>${s.items[L].map(x=>`<li>${esc(x)}</li>`).join('')}</${tag}>`;
    return `<article class="pd-block${s.wide?' pd-wide':''}"><h3>${esc(s.h[L])}</h3>${body}${s.note?`<p class="pd-note">${esc(s.note[L])}</p>`:''}</article>`;
  };
  return `<div class="pd" id="details">
<p class="kicker">${esc(d.kicker[L])}</p>
<h2>${esc(d.title[L])}</h2>
<p class="pd-tag">${esc(d.tagline[L])}</p>
<div class="pd-grid">
${d.sections.map(block).join('\n')}
</div>
</div>
`;
}

function detail(p){
  const rel=products.filter(x=>x.cat===p.cat&&x.id!==p.id).slice(0,4);
  const home=SECTORS[sectorOf(p.id)].home;
  // This site is the destination: only OxygenCeuticals-origin items carry one small link for retail customers.
  const retail=p.originBrand==='OxygenCeuticals'&&p.externalUrl
    ?`\n<p class="retail"><a href="${esc(p.externalUrl)}" target="_blank" rel="noopener">${t('零售顧客請按此前往品牌網站','Retail customers: visit the brand site','零售顾客请按此前往品牌网站')}</a></p>`:'';
  return `<section class="wrap">
<nav class="crumbs"><a href="${href('index')}">${t('主頁','Home','主页')}</a>${home===p.cat?'':` / <a href="${href(home)}">${esc(category(home))}</a>`} / <a href="${href(p.cat)}">${esc(category(p.cat))}</a> / <span>${esc(p.name)}</span></nav>
<div class="product">
<div class="product-visual"><img src="assets/${esc(p.id)}.webp" alt="${esc(p.name)}"></div>
<div class="product-info">
<p class="kicker">${esc(category(p.cat))}</p>
<h1>${esc(p.name)}</h1>
<p class="lead">${esc(p.label[L])}</p>
<p>${esc(p.desc[L])}</p>
<ul class="specs">${p.specs.map(s=>`<li>${esc(s[L])}</li>`).join('')}</ul>
<p class="actions"><a class="btn" href="${href('saved')}?add=${encodeURIComponent(p.id)}">${t('索取報價','Request a quote','索取报价')} ${icon('right')}</a>
<button class="save" type="button" data-save="${esc(p.id)}">${icon('heart')}<span data-save-label>${t('收藏','Save','收藏')}</span></button></p>${retail}
</div></div>
${demonstration(p.id,L)}${fullDetails(p)}${equipmentNotes(p)}${rel.length?`<h2>${t('同類產品','Related products','同类产品')}</h2><div class="grid">${rel.map(x=>card(x)).join('')}</div>`:''}
</section>`;
}

// Hong Kong incorporation on 2 January 2004. Recalculate completed years on each build.
function infrastructure(){
  const records=[
    ['hzmb','港珠澳大橋建設工程','Hong Kong–Zhuhai–Macao Bridge','港珠澳大桥建设工程'],
    ['airport','香港國際機場第三跑道建設與相關工程','Hong Kong International Airport Third Runway and associated works','香港国际机场第三跑道建设与相关工程'],
    ['tko-lam-tin','將軍澳至藍田隧道主隧道工程（CEDD）','Tseung Kwan O–Lam Tin Tunnel main tunnel works (CEDD)','将军澳至蓝田隧道主隧道工程（CEDD）'],
    ['shatin-central','港鐵沙中綫工程','MTR Sha Tin to Central Link','港铁沙中线工程'],
    ['heung-yuen-wai','蓮塘／香園圍口岸與相關工程','Liantang / Heung Yuen Wai Boundary Control Point and associated works','莲塘／香园围口岸与相关工程']
  ];
  return `<section class="wrap partners" id="projects">
<h2>${t('參與的基建項目','Infrastructure projects','参与的基建项目')}</h2>
<p>${t('麥廸的建築測量團隊為工程及實驗室客戶提供土壤、混凝土、水泥和骨料測試設備，服務範圍涵蓋採樣、測量及校正。以下是麥廸曾參與的五項基建工程。','MEDii’s materials testing team supplies equipment for soil, concrete, cement and aggregate testing, with support for sampling, measurement and calibration. MEDii has participated in the following five infrastructure projects.','麦廸的建筑测量团队为工程及实验室客户提供土壤、混凝土、水泥和骨料测试设备，服务范围涵盖采样、测量及校正。以下是麦廸曾参与的五项基建工程。')}</p>
<div class="pt-grid">${records.map(([id,...title])=>`<article class="pt-card"><img src="assets/project-${id}.webp" alt="${esc(t(...title))}" width="640" height="213" loading="lazy" style="aspect-ratio:640/213;object-fit:contain"><h3>${esc(t(...title))}</h3></article>`).join('')}</div>
</section>`;
}

function about(){
  const now=new Date(Date.now()+8*60*60*1000);
  const years=now.getUTCFullYear()-2004-(now.getUTCMonth()===0&&now.getUTCDate()<2?1:0);
  const facts=[
    [t(years+' 年',years+' years',years+' 年'),t('2004 年於香港成立','Founded in Hong Kong in 2004','2004 年于香港成立')],
    ['3',t('業務範疇：美容與健康、建築材料測試、教育','Divisions: beauty & health, materials testing, education','业务范畴：美容与健康、建筑材料测试、教育')],
    ['4',t('主要貨源地：日本、韓國、歐洲、美國','Sourcing regions: Japan, Korea, Europe, USA','主要货源地：日本、韩国、欧洲、美国')],
    [t('港澳及內地','HK · Macau · Mainland','港澳及内地'),t('服務地區','Markets served','服务地区')]
  ];
  const areas=[
    ['wellbeing',t('美容與健康','Beauty & Health','美容与健康'),t('專業美容儀器、OxygenCeuticals 院線護膚，以及身體成分分析儀等健康衛生設備。','Professional beauty devices, OxygenCeuticals salon skincare, and health and hygiene equipment such as body composition analysers.','专业美容仪器、OxygenCeuticals 院线护肤，以及人体成分分析仪等健康卫生设备。')],
    ['testing',t('建築材料測試','Materials Testing','建筑材料测试'),t('供應 ELE International 的土壤、水泥、混凝土及骨料測試儀器，供實驗室及工地使用。','ELE International testing instruments for soil, cement, concrete and aggregates, for laboratory and site use.','供应 ELE International 的土壤、水泥、混凝土及骨料测试仪器，供实验室及工地使用。')],
    ['education',t('教育方案','Education Solutions','教育方案'),t('為學校及培訓機構供應平板及手提電腦的充電櫃、充電車及同步設備。','Charging cabinets, trolleys and sync units for tablets and laptops in schools and training institutions.','为学校及培训机构供应平板及笔记本电脑的充电柜、充电车及同步设备。')]
  ];
  // The page is cut into blocks so app.js can put the photos of the visitor's sector first
  // (beauty → trade fairs, testing → infrastructure projects). This source order is the default
  // and is what search engines read; the blocks and their text are the same for every visitor.
  const block=(name,html)=>html.replace('<section ','<section data-about-block="'+name+'" ');
  return `<section class="wrap about" data-about-block="intro">
<nav class="crumbs"><a href="${href('index')}">${t('主頁','Home','主页')}</a> / <span>${t('關於我們','About','关于我们')}</span></nav>
<p class="kicker">MEDii Technology Limited</p>
<h1>${t('紮根香港 '+years+' 年<span>美容儀器及材料測試儀器供應商</span>','Serving Hong Kong for '+years+' years','深耕香港 '+years+' 年')}</h1>
<p class="lead">${t('麥廸科技自 2004 年起為美容院、醫療機構、工程團隊和學校供應專業儀器。我們從日本、韓國、歐洲及美國採購產品，服務香港、內地及澳門的客戶。','Since 2004, MEDii has supplied professional equipment to salons, clinics, engineering teams and schools. We source products from Japan, Korea, Europe and the US for customers in Hong Kong, mainland China and Macao.','麦廸科技自 2004 年起为美容院、医疗机构、工程团队和学校供应专业仪器。我们从日本、韩国、欧洲及美国采购产品，服务香港、内地及澳门的客户。')}</p>
<dl class="facts">${facts.map(f=>`<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>
</section>
<section class="wrap about" data-about-block="fair">
<figure><img src="assets/about_9.webp" alt="${t('MEDii 與韓國製造商於亞太區美容展','MEDii with Korean manufacturers at Cosmoprof Asia','MEDii 与韩国制造商于亚太区美容展')}"><figcaption>${t('MEDii 與韓國製造商攝於亞太區美容展 Cosmoprof Asia。','MEDii with Korean manufacturers at Cosmoprof Asia.','MEDii 与韩国制造商摄于亚太区美容展 Cosmoprof Asia。')}</figcaption></figure>
</section>
<section class="wrap about" data-about-block="company">
<h2>${t('三大業務範疇','Three business divisions','三大业务范畴')}</h2>
<div class="about-areas">${areas.map(a=>`<a href="${href(a[0])}"><h3>${esc(a[1])}</h3><p>${esc(a[2])}</p><span class="textlink">${t('瀏覽產品','Browse products','浏览产品')} ${icon('right')}</span></a>`).join('')}</div>
<h2 id="services">${t('專業服務團隊','Our team and services','专业服务团队')}</h2>
<div class="about-areas">
<div><h3>${t('售前規劃','Consultation','售前规划')}</h3><p>${t('我們專業及具備經驗的團隊會與客戶緊密合作，提供最合適的解決方案。客戶可預約時間親臨本公司試機，我們會了解您的需求並給予建議。','Our professional and experienced team works closely with you to provide the most suitable solution. You are welcome to book a demonstration session at our office, where we learn your needs and advise accordingly.','我们专业及具备经验的团队会与客户紧密合作，提供最合适的解决方案。客户可预约时间亲临本公司试机，我们会了解您的需求并给予建议。')}</p></div>
<div><h3>${t('售後服務','After-sales service','售后服务')}</h3><p>${t('我們代理的所有儀器均有一年免費原廠保養。我們亦可提供儀器海報及單張，並訂製 Foamboard 展板；專業團隊會積極為您解決疑難。','All equipment we distribute carries a one-year free warranty from the original manufacturer. We also provide posters and leaflets and custom-made foamboard displays, and our team actively helps you solve any problems.','我们代理的所有仪器均有一年免费原厂保修。我们也可提供仪器海报及单张，并订制 Foamboard 展板；专业团队会积极为您解决疑难。')}</p></div>
<div><h3>${t('購機後操作培訓','Post-purchase equipment training','购机后操作培训')}</h3><p>${t('儀器送抵並成功安裝後，我們會安排資歷豐富的專業培訓師，為您的美容團隊提供儀器培訓，確保療程安全穩定地進行。','After the equipment is delivered and installed, we arrange a professional trainer to train your aesthetic team, so that treatments are carried out safely and consistently.','仪器送抵并成功安装后，我们会安排资历丰富的专业培训师，为您的美容团队提供仪器培训，确保疗程安全稳定地进行。')}</p></div>
</div>
<p><a class="textlink" href="${href('seminars')}">${t('研討會','Industry seminars','研讨会')}</a></p>
<h2>${t('更多資料','More about MEDii','更多资料')}</h2>
<details class="more"><summary>${t('代理品牌','Brands we represent','代理品牌')}</summary><p>${t('MEDii 是韓國專業護膚品牌 OxygenCeuticals 的香港獨家代理，亦是 ELE International 建築材料測試儀器的合作夥伴。','MEDii is the exclusive Hong Kong distributor of the Korean professional skincare brand OxygenCeuticals, and a partner of ELE International for construction materials testing instruments.','MEDii 是韩国专业护肤品牌 OxygenCeuticals 的香港独家代理，也是 ELE International 建筑材料测试仪器的合作伙伴。')}</p></details>

</section>
${block('projects',infrastructure())}
${block('exhibitions',exhibitions())}
${faq()}
<section class="wrap about"><div id="contact"><h2>${t('聯絡我們','Contact','联系我们')}</h2>
<p><a class="textlink" href="mailto:${MAIL.to}">${MAIL.to}</a><br><a class="textlink" href="tel:+85227226181">+852 2722 6181</a></p>
<address>${t('香港尖沙咀東麼地道 75 號南洋中心第一座 5 樓 502 室','Office 502, 5/F, Tower 1, South Seas Centre, 75 Mody Rd, Tsim Sha Tsui East, Hong Kong','香港尖沙咀东么地道 75 号南洋中心第一座 5 楼 502 室')}</address>
<p><a class="textlink" href="${MAPS}" target="_blank" rel="noopener">${t('在 Google 地圖開啟','Open in Google Maps','在 Google 地图打开')} ${icon('arrow')}</a></p>
<p><a class="btn" href="${href('saved')}">${t('準備報價查詢','Prepare a quote enquiry','准备报价查询')} ${icon('right')}</a></p></div>
</section>`;
}

// Second submit button of an enquiry form: app.js opens a WhatsApp chat with the sales number, the filled-in details already typed.
function waButton(label){return `<button class="btn wa" type="submit" data-wa-send>${icon('whatsapp')} ${label}</button>`;}

function contactFields(seminar=false){
  const domains=['gmail.com','yahoo.com','yahoo.com.hk','hotmail.com','outlook.com','icloud.com'];
  return `<label>${t('姓名','Your name','姓名')}<input name="name" required autocomplete="name"></label>
<label>${seminar?t('機構名稱（選填）','Organisation (optional)','机构名称（选填）'):t('機構名稱','Organisation','机构名称')}<input name="org"${seminar?'':' required'} autocomplete="organization"></label>
${seminar?`<label>${t('職位（選填）','Role (optional)','职位（选填）')}<input name="role" autocomplete="organization-title" maxlength="80"></label>
<label>${t('感興趣的主題（選填）','Preferred topic (optional)','感兴趣的主题（选填）')}<input name="topic" maxlength="160"></label>`:''}
<label>${t('電郵','Email','电邮')}<input name="email" type="email" required autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"></label>
<p class="suggest" data-suggest hidden aria-label="${t('電郵建議','Email suggestions','电邮建议')}">${domains.map(x=>`<button type="button" data-domain="${x}">@${x}</button>`).join('')}</p>
<fieldset class="pick"><legend>${t('希望我們如何回覆您？','How should we reply to you?','希望我们如何回复您？')}</legend>
<label class="chip"><input type="radio" name="contact" value="email" checked><span>${t('電郵','Email','电邮')}</span></label>
<label class="chip"><input type="radio" name="contact" value="whatsapp"><span>WhatsApp</span></label></fieldset>
<label data-wa hidden>${t('WhatsApp 號碼','WhatsApp number','WhatsApp 号码')}<input name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+852"></label>`;
}

function saved(){
  const types=[
    t('試用儀器／預約示範','Try a device / book a demo','试用仪器／预约示范'),
    t('查詢清單報價','Price for my saved list','查询清单报价'),
    t('索取產品資料','Product information','索取产品资料'),
    t('培訓及售後支援','Training & after-sales','培训及售后支持'),
    t('其他','Other','其他')
  ];
  return `<section class="wrap">
<nav class="crumbs"><a href="${href('index')}">${t('主頁','Home','主页')}</a> / <span>${t('查詢清單','Saved items','查询清单')}</span></nav>
<h1>${t('查詢清單及報價','Saved items and quote','查询清单及报价')}</h1>
<div class="saved-list">${products.map(p=>`<div class="saved-row" data-item="${esc(p.id)}" hidden><img src="assets/${esc(p.id)}.webp" alt="" width="72" height="72"><a href="${href(p.id)}"><strong>${esc(p.name)}</strong><span>${esc(p.label[L])}</span></a><button type="button" data-save="${esc(p.id)}">${t('移除','Remove','移除')}</button></div>`).join('')}</div>
<p data-empty>${t('清單暫時沒有產品。您可以先瀏覽','No saved products yet. You can browse the','清单暂时没有产品。您可以先浏览')} <a class="textlink" href="${href('catalogue')}">${t('產品目錄','catalogue','产品目录')}</a>${t('，亦可直接草擬一般查詢。',', or simply write a general enquiry below.','，也可直接起草一般查询。')}</p>
<form id="quote" data-to="${esc(MAIL.to)}" data-cc="${esc(MAIL.cc.join(','))}"${WA?` data-wa-to="${WA}"`:''}>
<h2>${t('草擬查詢','Draft your enquiry','草拟查询')}</h2>
<fieldset class="pick"><legend>${t('想查詢甚麼？（可多選）','What would you like to ask? (choose any)','想查询什么？（可多选）')}</legend>
${types.map(x=>`<label class="chip"><input type="checkbox" name="type" value="${esc(x)}"><span>${esc(x)}</span></label>`).join('')}</fieldset>
${contactFields()}
<label>${t('備註（可選）','Notes (optional)','备注（可选）')}<textarea name="notes" rows="4"></textarea></label>
<p class="note">${t('按「準備查詢」後可先檢視內容，再按「以電郵發送」。郵件會在您自己的電郵程式開啟，收件人為 '+MAIL.to+'；本網站不會儲存或代您傳送資料，收藏紀錄亦只儲存在本機。','Press “Prepare enquiry” to review the text, then “Send by email”. The message opens in your own email app, addressed to '+MAIL.to+'. This site does not store or send your details for you, and saved items are stored only on this device.','按「准备查询」后可先查看内容，再按「以电邮发送」。邮件会在您自己的邮件程序开启，收件人为 '+MAIL.to+'；本网站不会储存或代您传送资料，收藏记录也只存储在本机。')}${WA?t(' 您亦可按「以 WhatsApp 發送」：WhatsApp 會開啟與我們銷售團隊的對話，並預先填好以上內容，您只需按「傳送」。',' You can also press “Send by WhatsApp”: WhatsApp opens a chat with our sales team with these details already typed in, and you only need to press Send.',' 您也可按「以 WhatsApp 发送」：WhatsApp 会打开与我们销售团队的对话，并预先填好以上内容，您只需按「发送」。'):''}</p>
${WA?`<div class="send-row"><button class="btn" type="submit">${t('準備查詢','Prepare enquiry','准备查询')}</button> ${waButton(t('以 WhatsApp 發送','Send by WhatsApp','以 WhatsApp 发送'))}</div>`:`<button class="btn" type="submit">${t('準備查詢','Prepare enquiry','准备查询')}</button>`}
</form>
<div id="draft" hidden>
<h2>${t('查詢草稿','Enquiry draft','查询草稿')}</h2>
<textarea rows="14" aria-label="${t('查詢草稿','Enquiry draft','查询草稿')}"></textarea>
<p class="draft-actions"><a class="btn" data-mail href="mailto:${esc(MAIL.to)}">${t('以電郵發送','Send by email','以电邮发送')} ${icon('right')}</a>${WA?` <a class="btn wa" data-wa-link href="https://wa.me/${WA}" target="_blank" rel="noopener">${icon('whatsapp')} ${t('以 WhatsApp 發送','Send by WhatsApp','以 WhatsApp 发送')}</a>`:''} <button type="button" data-copy>${t('複製','Copy','复制')}</button> <button type="button" data-download>${t('下載文字檔','Download text file','下载文本文件')}</button> <span data-status role="status"></span></p>
<p class="note">${t('如電郵程式未有開啟，請複製草稿並自行電郵至 '+MAIL.to+'。','If your email app does not open, copy the draft and email it to '+MAIL.to+' yourself.','如邮件程序没有开启，请复制草稿并自行电邮至 '+MAIL.to+'。')}${WA?t(' 使用 WhatsApp 時，草稿會預先填入與銷售團隊的對話，請在 WhatsApp 內按「傳送」。',' With WhatsApp, the draft is typed into a chat with our sales team — press Send in WhatsApp to deliver it.',' 使用 WhatsApp 时，草稿会预先填入与销售团队的对话，请在 WhatsApp 内按「发送」。'):''}</p>
</div>
</section>`;
}

// Testing enquiries go through the shared sales address (set in site.json); no individual is named on the site.
function TC() { return `<p class="direct">${t('土木工程及建築測量查詢，請電郵','For civil engineering and construction testing enquiries, email','土木工程及建筑测量查询，请电邮')} <a class="textlink" href="mailto:${esc(MAIL.to)}">${esc(MAIL.to)}</a></p>`; }

// Social accounts come from site.json; an icon appears only when its address is filled in.
function social() {
  const s = CFG.social || {}, names = { instagram: 'Instagram', facebook: 'Facebook' };
  const a = Object.keys(names).filter(k => /^https:\/\//.test(s[k] || '')).map(k => `<a href="${esc(s[k])}" target="_blank" rel="noopener" aria-label="${names[k]}">${icon(k)}</a>`);
  return a.length ? `<p class="social">${a.join('')}</p>` : '';
}

// Questions and answers come from site.json; each opens on click so the page stays short.
// An entry may name one https link (link.url, link.text), shown at the end of its answer.
function faq() {
  const more = f => f.link && /^https:\/\//.test(f.link.url || '')
    ? ` <a href="${esc(f.link.url)}" target="_blank" rel="noopener">${esc(f.link.text || f.link.url)}</a>` : '';
  return `<section class="wrap faq" id="faq">
<h2>${esc(t('常見問題', 'Frequently asked questions', '常见问题'))}</h2>
<div class="faq-list">
${CFG.faq.map(f => `<details class="more"><summary>${esc(f.q[L])}</summary><p>${esc(f.a[L])}${more(f)}</p></details>`).join('\n')}
</div>
</section>`;
}

// Bottom-of-page sector entrances; html[data-doors] picks one of three looks.
function doors(gates) {
  return `<section class="doors" aria-label="${esc(t('三大業務入口', 'Three division entrances', '三大业务入口'))}">
  <div class="wrap">
    <header class="section-head">
      <div>
        <p class="kicker">${esc(t('三大業務', 'Our divisions', '三大业务'))}</p>
        <h2>${esc(t('繼續探索 MEDii', 'Continue exploring MEDii', '继续探索 MEDii'))}</h2>
      </div>
    </header>
    <div class="doors-grid">
${gates.map((g, i) => {
    const n = products.filter(p => g.cats.includes(p.cat)).length;
    return `      <a class="door" href="${href(g.slug)}">
        <span class="door-photo"><img src="assets/${g.img}.webp" alt="" loading="lazy"></span>
        <span class="door-body">
          <span class="door-num">0${i + 1}</span>
          <strong>${esc(g.h)}</strong>
          <small>${esc(g.s)}</small>
          <span class="door-go">${esc(t(`瀏覽 ${n} 項產品`, `Browse ${n} products`, `浏览 ${n} 项产品`))} ${icon('right')}</span>
        </span>
      </a>`;
  }).join('\n')}
    </div>
  </div>
</section>`;
}


/* ===== Design preview: switchable home layouts, banner looks and heading fonts ===== */

function demoBar(slug) {
  if (slug && slug !== 'index') return '';
  const sel = (key, label, opts) =>
    `<label class="demobar-f"><span>${esc(label)}</span><select data-pref="${key}">${opts
      .map(([v, x]) => `<option value="${v}">${esc(v.toUpperCase() + ' · ' + x)}</option>`)
      .join('')}</select></label>`;
  return `<aside class="demobar" aria-label="${esc(t('設計預覽選項', 'Design preview options', '设计预览选项'))}">
<strong class="demobar-t">${esc(t('設計預覽', 'Design preview', '设计预览'))}</strong>
${sel('layout', t('版面', 'Layout', '版面'), [
    ['a', t('儀器優先', 'Machines first', '仪器优先')],
    ['b', t('三大業務優先', 'Three divisions first', '三大业务优先')],
    ['c', t('搜尋優先', 'Search first', '搜索优先')]
  ])}
${sel('banner', t('橫幅', 'Banner', '横幅'), [
    ['1', t('雅緻象牙', 'Atelier ivory', '雅致象牙')],
    ['2', t('臨床冰藍', 'Clinical ice', '临床冰蓝')],
    ['3', t('淺藍雜誌風', 'Editorial light blue', '浅蓝杂志风')]
  ])}
${sel('font', t('字體', 'Font', '字体'), [
    ['1', t('典雅襯線', 'Elegant serif', '典雅衬线')],
    ['2', t('現代無襯線', 'Modern sans', '现代无衬线')],
    ['3', t('雜誌風格', 'Editorial', '杂志风格')]
  ])}
${sel('doors', t('頁底入口', 'Bottom entrances', '页底入口'), [
    ['1', t('圖片卡', 'Photo cards', '图片卡')],
    ['2', t('大圖展示', 'Large showcase', '大图展示')],
    ['3', t('雜誌列表', 'Editorial list', '杂志列表')]
  ])}
<button type="button" class="demobar-r" data-pref-reset>${esc(t('重設', 'Reset', '重置'))}</button>
</aside>
`;
}

function carouselControls(n = 3) {
  const pause = t('暫停自動播放', 'Pause autoplay', '暂停自动播放');
  const play = t('開始自動播放', 'Start autoplay', '开始自动播放');
  let dashes = '';
  for (let i = 0; i < n; i++) {
    const label = t(`顯示第 ${i + 1} 項，共 ${n} 項`, `Show slide ${i + 1} of ${n}`, `显示第 ${i + 1} 项，共 ${n} 项`);
    dashes += `<button type="button" class="reel-dash" data-go="${i}" aria-label="${esc(label)}"${i ? '' : ' aria-current="true"'}><i></i></button>`;
  }
  return `<div class="reel" role="group" aria-label="${esc(t('橫幅控制', 'Banner controls', '横幅控制'))}">
<div class="reel-dashes">${dashes}</div>
<button type="button" class="reel-toggle" data-pause="${esc(pause)}" data-play="${esc(play)}" data-pause-text="${esc(t('暫停', 'Pause', '暂停'))}" data-play-text="${esc(t('播放', 'Play', '播放'))}" aria-label="${esc(pause)}">${esc(t('暫停', 'Pause', '暂停'))}</button>
</div>`;
}

// Layout B first screen: three equal division panels (shown only when html[data-layout="b"]).
function leadB(gates) {
  return `<section class="opener opener-b" aria-label="${esc(t('三大業務', 'Three divisions', '三大业务'))}">
  <div class="wrap">
    <p class="eyebrow"><i class="dash"></i>${esc(ORG[L])}</p>
    <p class="opener-title" role="heading" aria-level="1">${esc(t('三大業務範疇', 'Three business divisions', '三大业务范畴'))}</p>
    <p class="opener-text">${esc(DESCS.index[L])}</p>
    <div class="trio">
${gates.map((g, i) => {
    const n = products.filter(p => g.cats.includes(p.cat)).length;
    return `      <a class="trio-card" href="${href(g.slug)}">
        <span class="trio-photo"><img src="assets/${g.img}.webp" alt="" loading="lazy"></span>
        <span class="trio-num">0${i + 1}</span>
        <h2>${esc(g.h)}</h2>
        <small>${esc(g.s)}</small>
        <span class="trio-go">${esc(t(`瀏覽 ${n} 項產品`, `Browse ${n} products`, `浏览 ${n} 项产品`))} ${icon('right')}</span>
      </a>`;
  }).join('\n')}
    </div>
  </div>
</section>`;
}

// Layout C first screen: catalogue search (shown only when html[data-layout="c"]).
// Four models show by default; the rest of the catalogue appears as soon as a query is typed.
function leadC() {
  const first = ['astro', 'way', 'tri', '26_19'];
  const rest = products.filter(p => !first.includes(p.id));
  const chips = ['catalogue', 'beauty', 'care', 'health', 'testing', 'education'];
  return `<section class="opener opener-c" aria-label="${esc(t('搜尋產品', 'Search products', '搜索产品'))}">
  <div class="wrap">
    <p class="eyebrow"><i class="dash"></i>${esc(t('產品目錄', 'Catalogue', '产品目录'))} · ${products.length}</p>
    <p class="opener-title" role="heading" aria-level="1">${esc(t('搜尋儀器、型號或用途', 'Search by device, model or use', '搜索仪器、型号或用途'))}</p>
    <label class="search">${icon('search')}<input id="home-search" type="search" data-search placeholder="${esc(t('例如 AstrodomeFacial、超聲波、混凝土', 'e.g. AstrodomeFacial, ultrasound, concrete', '例如 AstrodomeFacial、超声波、混凝土'))}" aria-label="${esc(t('搜尋產品', 'Search products', '搜索产品'))}"></label>
    <nav class="chips" aria-label="${esc(t('產品類別', 'Product categories', '产品类别'))}">${chips.map(s => `<a href="${href(s)}">${esc(s === 'catalogue' ? t('全部產品', 'All products', '全部产品') : category(s))}</a>`).join('')}</nav>
    <div class="grid">
${first.map(id => card(product(id))).concat(rest.map(p => card(p, true))).join('\n')}
    </div>
    <p data-none role="status" hidden>${esc(t('找不到相符的產品，請嘗試其他關鍵字。', 'No matching products. Please try another keyword.', '找不到相符的产品，请尝试其他关键字。'))}</p>
  </div>
</section>`;
}


/* ===== Partners, seminars and WayBalm technical notes ===== */

// assets/kim.webp is not in the project yet: a neutral placeholder is rendered until the file is added.
function kimPhoto() {
  const alt = t('金學秀醫生', 'Dr Kim Hak Su', '金学秀医生');
  return asset('kim.webp')
    ? `<img src="assets/kim.webp" alt="${alt}" loading="lazy">`
    : `<div class="pt-ph" role="img" aria-label="${t('金學秀醫生照片待補', 'Photo of Dr Kim Hak Su to be added', '金学秀医生照片待补')}">${t('照片待補', 'Photo to be added', '照片待补')}</div>`;
}

// Dr Kim's roles beyond the MEDii seminar. Sources read on 22 Dec 2026: Dr. Basic Clinic official profile
// (drbasic.co.kr), lapeauan.com, MD Journal 25 Mar 2022 (By lapeau.an), ParagonCare Thailand press release Dec 2026.
// No public source links him to OxygenCeuticals, so none is claimed. Confirm the list with Dr Kim before launch.
function kimRoles() {
  const rows = [
    [t('護膚品牌', 'Skincare brand', '护肤品牌'),
      t('lapeau.an Cosmetic 首席化妝品研究員；品牌旗下設 NMN 系列 RÉJUVIQUE。', 'Chief cosmetic researcher at lapeau.an Cosmetic, whose range includes the NMN line RÉJUVIQUE.', 'lapeau.an Cosmetic 首席化妆品研究员；品牌旗下设 NMN 系列 RÉJUVIQUE。')],
    [t('醫生網絡', 'Physician network', '医生网络'),
      t('帶頭成立「By lapeau.an」醫生群組，成員共同研習化妝品學並交流臨床經驗。', 'Led the formation of “By lapeau.an”, a group of physicians who study cosmetic science and share clinical experience.', '带头成立「By lapeau.an」医生群组，成员共同研习化妆品学并交流临床经验。')],
    [t('學術顧問', 'Academic advisory', '学术顾问'),
      t('日本美容皮膚科個人化治療學院（Academy of Customized Treatment for Aesthetic Dermatology）特別顧問。', 'Special advisor to the Academy of Customized Treatment for Aesthetic Dermatology, Japan.', '日本美容皮肤科个性化治疗学院（Academy of Customized Treatment for Aesthetic Dermatology）特别顾问。')],
    [t('現任臨床顧問', 'Clinical advisor', '现任临床顾问'), 'REMED · LTRA GLOBAL · Wellcomet · Iontocomed Asia'],
    [t('曾任臨床顧問', 'Former clinical advisor', '曾任临床顾问'), 'Merz Asia · Creative ilooda · Jeisys Medical'],
    [t('海外交流', 'International', '海外交流'),
      t('2026 年 12 月以 lapeau.an 創辦人及品牌總監身份，出席 ParagonCare Thailand 於曼谷舉行的護膚產品發布研討會並擔任講者。', 'In December 2026 he spoke at ParagonCare Thailand’s skincare portfolio launch symposium in Bangkok, listed as founder and brand director of lapeau.an.', '2026 年 12 月以 lapeau.an 创办人及品牌总监身份，出席 ParagonCare Thailand 于曼谷举行的护肤产品发布研讨会并担任讲者。')],
    [t('學歷及培訓', 'Education and training', '学历及培训'),
      t('忠南大學醫學系；首爾峨山醫院實習及駐院培訓；亞洲大學研究院化妝品學。', 'Medicine at Chungnam National University; internship and residency at Asan Medical Center, Seoul; graduate studies in cosmetic science at Ajou University.', '忠南大学医学系；首尔峨山医院实习及驻院培训；亚洲大学研究院化妆品学。')]
  ];
  return `<details class="kim-roles">
<summary>${t('專業職務及合作', 'Professional roles and collaborations', '专业职务及合作')}</summary>
<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>
<p class="note">${t('資料來源：Dr. Basic Clinic 官方網站、lapeau.an 官方網站、MD Journal（2022 年 3 月）、HK Beauty 及 ParagonCare Thailand 新聞稿（2026 年 12 月）。', 'Sources: Dr. Basic Clinic official website, lapeau.an official website, MD Journal (March 2022), HK Beauty, and a ParagonCare Thailand press release (December 2026).', '资料来源：Dr. Basic Clinic 官方网站、lapeau.an 官方网站、MD Journal（2022 年 3 月）、HK Beauty 及 ParagonCare Thailand 新闻稿（2026 年 12 月）。')}</p>
</details>`;
}

function partners() {
  return `<section class="wrap partners">
<p class="kicker">${t('專業夥伴', 'Professional partners', '专业伙伴')}</p>
<h2>${t('品牌與專家，同場交流', 'Brands and experts we work alongside', '品牌与专家，同场交流')}</h2>
<div class="pt-grid">
<article class="pt-card">
<img src="assets/ex2.webp" alt="${t('OxygenCeuticals 展位示範', 'OxygenCeuticals booth demonstration', 'OxygenCeuticals 展位示范')}" loading="lazy">
<h3>OxygenCeuticals</h3>
<p class="pt-role">${t('MEDii 為香港獨家代理', 'MEDii is the exclusive Hong Kong distributor', 'MEDii 为香港独家代理')}</p>
<p>${t('韓國專業護膚品牌。MEDii 直接向美容院及專業機構供應全線護膚產品，並提供產品資料及店內應用支援。', 'A Korean professional skincare brand. MEDii supplies the range directly to salons and professional practices, with product information and in-salon application support.', '韩国专业护肤品牌。MEDii 直接向美容院及专业机构供应全线护肤产品，并提供产品资料及店内应用支持。')}</p>
<a class="textlink" href="${href('care')}">${t('查看護膚系列', 'View the skincare range', '查看护肤系列')}</a>
</article>
<article class="pt-card pt-tall">
${kimPhoto()}
<h3>${t('金學秀醫生 Dr Kim Hak Su, M.D.', 'Dr Kim Hak Su, M.D.', '金学秀医生 Dr Kim Hak Su, M.D.')}</h3>
<p class="pt-role">${t('首爾 Dr. Basic Clinic 院長｜lapeau.an 首席化妝品研究員', 'Director, Dr. Basic Clinic, Seoul · Chief cosmetic researcher, lapeau.an', '首尔 Dr. Basic Clinic 院长｜lapeau.an 首席化妆品研究员')}</p>
<p>${t('2025 年 8 月 25 日，金醫生應邀出席 MEDii 於香港唯港薈舉行的研討會，以「The Recovery」為題講解療程後肌膚修復，介紹 lapeau.an 兩個 NMN 系列 Expert Booster 及 RÉJUVIQUE，並示範 Plami 與 Bellasonic 2X Plus。金醫生同時擔任多間醫學美容儀器及護膚企業的臨床顧問。', 'On 25 August 2025, Dr Kim was guest speaker at the MEDii seminar at Hotel ICON, Hong Kong. His talk, “The Recovery”, covered post-treatment skin repair and introduced the two lapeau.an NMN lines, Expert Booster and RÉJUVIQUE, with demonstrations on Plami and Bellasonic 2X Plus. Dr Kim also serves as clinical advisor to several aesthetic device and skincare companies.', '2025 年 8 月 25 日，金医生应邀出席 MEDii 于香港唯港荟举行的研讨会，以「The Recovery」为题讲解疗程后肌肤修复，介绍 lapeau.an 两个 NMN 系列 Expert Booster 及 RÉJUVIQUE，并示范 Plami 与 Bellasonic 2X Plus。金医生同时担任多间医学美容仪器及护肤企业的临床顾问。')}</p>
<a class="textlink" href="${href('seminars')}#kim">${t('研討會回顧及專業合作', 'Seminar recap and collaborations', '研讨会回顾及专业合作')}</a>
</article>
</div>
</section>`;
}

function exhibitions(){
  const entries=[
    [2,'2022','第 20 屆姊妹專業美容展','20th Sisters BeautyPro Trade Fair','第 20 届姊妹专业美容展'],
    [3,'2022','第 21 屆姊妹專業美容展','21st Sisters BeautyPro Trade Fair','第 21 届姊妹专业美容展'],
    [7,'2021','第 19 屆姊妹專業美容展','19th Sisters BeautyPro Trade Fair','第 19 届姊妹专业美容展']
  ];
  const photos=[
    [5,'麥廸科技展位全景','MEDii booth overview','麦廸科技展位全景'],
    [3,'院線護膚及儀器展示','Professional skincare and equipment','院线护肤及仪器展示'],
    [7,'F14–F15 展位入口','Booth entrance, F14–F15','F14–F15 展位入口'],
    [6,'OxygenCeuticals 及儀器展示','OxygenCeuticals and equipment display','OxygenCeuticals 及仪器展示'],
    [1,'i Fill Ceuti-Shot 套裝','i Fill Ceuti-Shot kit','i Fill Ceuti-Shot 套装'],
    [2,'NMN 系列及安瓶','NMN range and ampoules','NMN 系列及安瓶'],
    [4,'護膚產品展示區','Skincare display','护肤产品展示区']
  ];
  function photo([n,...captions],i){
    const caption=t(...captions), zoom=t('放大相片','Enlarge photo','放大照片');
    return `<figure class="expo-${i===1?'side':'main'}"><button type="button" data-expo-view aria-haspopup="dialog" aria-label="${esc(zoom+' · '+caption)}"><img src="assets/sbp28-${n}.webp" alt="${esc('MEDii · '+caption)}" loading="lazy"></button><figcaption>${esc(caption)}</figcaption></figure>`;
  }
  return `<section class="exhibitions" id="exhibitions"><div class="wrap">
    <header class="section-head reveal"><div><p class="kicker">MEDii · ${t('香港','Hong Kong','香港')}</p><h2>${t('姊妹專業美容展','Sisters BeautyPro Trade Fair','姊妹专业美容展')}</h2></div>
    <a class="textlink" href="${href('about#contact')}">${t('聯絡 MEDii','Contact MEDii','联系 MEDii')}</a></header>
    <div class="expo-next"><b>${t('2026 年 5 月 12 至 14 日','12–14 May 2026','2026 年 5 月 12 至 14 日')}</b><span>${t('第 28 屆 · 香港會議展覽中心 · 展位 F14–F15','28th edition · Hong Kong Convention and Exhibition Centre · Booth F14–F15','第 28 届 · 香港会议展览中心 · 展位 F14–F15')}</span></div>
    <div class="expo" data-may>${photos.slice(0,2).map(photo).join('')}</div>
    <details class="more"><summary>${t('更多展位相片（5 張）','More booth photos (5)','更多展位照片（5 张）')}</summary>
      <div class="expo" data-extra>${photos.slice(2).map(photo).join('')}</div></details>
    <dialog id="expo-zoom" aria-label="${t('第 28 屆展位相片','28th fair booth photos','第 28 届展位照片')}">
      <button type="button" data-close aria-label="${t('關閉','Close','关闭')}" autofocus>×</button>
      <div data-photo></div><div data-controls><button type="button" data-expo-prev>${t('上一張','Previous','上一张')}</button><span aria-live="polite"></span><button type="button" data-expo-next>${t('下一張','Next','下一张')}</button></div>
    </dialog>
    <details class="more"><summary>${t('歷屆參展紀錄（2021–2025）','Previous exhibitions (2021–2025)','历届参展记录（2021–2025）')}</summary>
    <p>${t('2025 年 5 月 20 至 22 日 · 第 26 屆姊妹專業美容展 · 展位 F14–F16','20–22 May 2025 · 26th Sisters BeautyPro Trade Fair · Booth F14–F16','2025 年 5 月 20 至 22 日 · 第 26 届姊妹专业美容展 · 展位 F14–F16')}</p>
    <p>${t('2024 年 · 麥廸於姊妹專業美容展展出韓國 Weero 的 Apollo Duet。','In 2024, MEDii presented Weero Korea’s Apollo Duet at the Sisters BeautyPro Trade Fair.','2024 年 · 麦廸于姊妹专业美容展展出韩国 Weero 的 Apollo Duet。')}</p>
    <div class="expo" data-old>${entries.map(([n,date,...titles],i)=>`<figure class="expo-${i===1?'side':'main'}"><img src="assets/about_${n}.webp" alt="MEDii · ${esc(t(...titles))} ${date}" loading="lazy"><figcaption><b>${date}</b> · ${esc(t(...titles))}</figcaption></figure>`).join('')}</div></details>
  </div></section>`;
}

function upcoming(homepage=false) {
  // Enhance the email link with the existing on-page contact fields when JavaScript is available.
  const subject = t('研討會意向登記', 'Seminar interest', '研讨会意向登记');
  const body = t(
    '您好，請於下一場業界研討會日期確定後通知我。\n\n機構名稱：\n職位：\n希望了解的主題：\n',
    'Hello, please notify me when the next industry seminar is confirmed.\n\nOrganisation:\nRole:\nPreferred topic:\n',
    '您好，请于下一场业界研讨会日期确定后通知我。\n\n机构名称：\n职位：\n希望了解的主题：\n');
  const mail = 'mailto:' + MAIL.to + '?' + (MAIL.cc.length ? 'cc=' + MAIL.cc.join(',') + '&' : '') + 'subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  return `<section class="wrap upcoming" id="interest">
<div>
<p class="kicker">${t('專為美容院東主及管理層而設', 'For Salon Owners & Management', '专为美容院东主及管理层而设')}</p>
<h2>${t('業界研討會預告', 'Upcoming Professional Seminars', '业界研讨会预告')}</h2>
<p>${t('歡迎美容院東主及管理團隊登記，接收有關院線護理、產品發表及專家分享的研討會消息。下一場的日期及講者尚未公布。','Salon owners and managers can register for updates on professional skincare, product launches and guest talks. The next date and speaker have yet to be announced.','欢迎美容院东主及管理团队登记，接收有关院线护理、产品发布及专家分享的研讨会消息。下一场的日期及讲者尚未公布。')}</p>
${homepage?`<a class="textlink" href="${href('seminars#kim')}">${t('金學秀醫生研討會回顧','Past seminars with Dr Kim','金学秀医生研讨会回顾')}</a>`:''}
</div>
<div class="up-side">
<span class="up-tag">${t('日期待定', 'Date to be confirmed', '日期待定')}</span>
<a class="btn" id="interest-toggle" href="${esc(mail)}" data-collapse="${t('收起表格','Close form','收起表格')}">${t('登記意向', 'Register interest', '登记意向')}</a>
</div>
<form id="interest-form" aria-label="${subject}" method="post"${WA?` data-wa-to="${WA}"`:''} hidden>
${contactFields(true)}
<p class="up-note">${t('填妥後，請在電郵程式確認並發送給 ','After filling in your details, review and send the message in your email app to ','填妥后，请在邮件程序确认并发送给 ')}${esc(MAIL.to)}${WA?t('；或按「以 WhatsApp 登記」，在 WhatsApp 內按「傳送」送出已填好的訊息',', or press “Register by WhatsApp” and press Send in WhatsApp on the message already typed for you','；或按「以 WhatsApp 登记」，在 WhatsApp 内按「发送」送出已填好的信息'):''}${t('。網站不會儲存你的資料。','. The site does not store your details.','。网站不会储存你的资料。')}</p>
${WA?`<div class="send-row"><button type="submit" class="btn">${t('以電郵登記','Register by email','以邮件登记')}</button> ${waButton(t('以 WhatsApp 登記','Register by WhatsApp','以 WhatsApp 登记'))}</div>`:`<button type="submit" class="btn">${t('以電郵登記','Register by email','以邮件登记')}</button>`}
</form>
</section>`;
}

function seminars() {
  return `<section class="wrap sem-head">
<p class="kicker">${t('專業交流', 'Professional exchange', '专业交流')}</p>
<h1>${t('研討會', 'Industry seminars', '研讨会')}</h1>
</section>
<section class="wrap sem-kim" id="kim">
<div><h2>${t("金學秀醫生","Dr Kim Hak Su","金学秀医生")}</h2>
<p class="pt-role">${t("韓國首爾 · DR.BASIC Clinic 院長","Director, DR.BASIC Clinic · Seoul, Korea","韩国首尔 · DR.BASIC Clinic 院长")}</p>
${kimPhoto()}</div>
<div>
<p class="kicker">${t('活動回顧', 'Past events', '活动回顾')}</p>
<h2>${t('NMN Repair Oil 發布及 WayBalm 技術分享','NMN Repair Oil launch and WayBalm seminar','NMN Repair Oil 发布及 WayBalm 技术分享')}</h2>
<p class="sem-meta">${t('2026 年 5 月 22 日｜香港','22 May 2026 · Hong Kong','2026 年 5 月 22 日｜香港')}</p>
<p>${t('金醫生參與了麥廸的研討會。當日發表了 NMN Repair Oil，並介紹 WayBalm 的 3D 聚焦衝擊波技術。','Dr Kim joined MEDii for a seminar featuring the launch of NMN Repair Oil and an introduction to WayBalm’s 3D focused shockwave technology.','金医生参与了麦廸的研讨会。当日发布了 NMN Repair Oil，并介绍 WayBalm 的 3D 聚焦冲击波技术。')}</p>
<a class="textlink" href="${href('way')}">${t('了解 WayBalm','About WayBalm','了解 WayBalm')}</a>
<img class="may-session" src="assets/seminar26-1.webp" alt="${t('2026 年 5 月麥廸研討會現場的 NMN Repair Oil 展示','NMN Repair Oil presentation at the May 2026 MEDii seminar','2026 年 5 月麦廸研讨会现场的 NMN Repair Oil 展示')}" loading="lazy">
<h2>${t('MEDii × lapeau.an 免針水光分享研討會', 'MEDii × lapeau.an needle-free skin booster seminar', 'MEDii × lapeau.an 免针水光分享研讨会')}</h2>
<p class="sem-meta">${t('2025 年 8 月 25 日｜香港唯港薈 Hotel ICON', '25 August 2025 | Hotel ICON, Hong Kong', '2025 年 8 月 25 日｜香港唯港荟 Hotel ICON')}</p>
<p>${t('主講嘉賓金學秀醫生是 lapeau.an 首席化妝品研究員。他在香港與美容院東主及專業團隊分享護理後的肌膚修復經驗。','Guest speaker Dr Kim Hak Su, chief cosmetic researcher at lapeau.an, shared his experience in post-treatment skincare with salon owners and professional teams in Hong Kong.','主讲嘉宾金学秀医生是 lapeau.an 首席化妆品研究员。他在香港与美容院东主及专业团队分享护理后的肌肤修复经验。')}</p>
<ul>
<li>${t('專題講座：「The Recovery」，講解療程後肌膚修復', 'Talk: “The Recovery”, on post-treatment skin repair', '专题讲座：「The Recovery」，讲解疗程后肌肤修复')}</li>
<li>${t('產品介紹：lapeau.an 兩個 NMN 系列 Expert Booster 及 RÉJUVIQUE', 'Products introduced: the two lapeau.an NMN lines, Expert Booster and RÉJUVIQUE', '产品介绍：lapeau.an 两个 NMN 系列 Expert Booster 及 RÉJUVIQUE')}</li>
<li>${t('現場示範：Plami 及 Bellasonic 2X Plus', 'Live demonstrations: Plami and Bellasonic 2X Plus', '现场示范：Plami 及 Bellasonic 2X Plus')}</li>
</ul>
<a class="textlink" href="${href('bella')}">${t('了解 Bellasonic 2X Plus', 'About Bellasonic 2X Plus', '了解 Bellasonic 2X Plus')}</a>
${kimRoles()}
</div>
</section>
${upcoming()}`;
}

function equipmentNotes(p) {
  if (!p || p.id !== 'way') return '';
  return `<section class="eq-notes">
<p class="kicker">${t('專業用戶技術概覽', 'Technical overview for professionals', '专业用户技术概览')}</p>
<h2>WayBalm OW-5800</h2>
<div class="eq-grid">
<article>
<h3>${t('技術原理', 'Technology', '技术原理')}</h3>
<p>${t('韓國製柔性聲波儀器，以 3D 聚焦機械脈衝輸出能量，屬非熱能技術，適用於面部及身體項目。', 'A Korean soft acoustic wave device that delivers 3D focused mechanical pulses. The technology is non-thermal and is used for both face and body applications.', '韩国制柔性声波仪器，以 3D 聚焦机械脉冲输出能量，属非热能技术，适用于面部及身体项目。')}</p>
</article>
<article>
<h3>${t('六款治療頭', 'Six applicators', '六款治疗头')}</h3>
<p>${t('隨機配備六款治療頭，分別標示 0、5、10、15、20 及 25 mm，操作者可按部位及項目選配。', 'Supplied with six applicators marked 0, 5, 10, 15, 20 and 25 mm, selected by the operator to suit the area and application.', '随机配备六款治疗头，分别标示 0、5、10、15、20 及 25 mm，操作者可按部位及项目选配。')}</p>
<ul class="eq-chips">${[0, 5, 10, 15, 20, 25].map(n => `<li>${n} mm</li>`).join('')}</ul>
</article>
<article>
<h3>${t('主機規格', 'Console', '主机规格')}</h3>
<dl>
<dt>${t('尺寸', 'Dimensions', '尺寸')}</dt><dd>375 × 320 × 90 mm</dd>
<dt>${t('重量', 'Weight', '重量')}</dt><dd>5.8 kg</dd>
<dt>${t('操作介面', 'Interface', '操作界面')}</dt><dd>${t('7 吋觸控屏幕', '7-inch touchscreen', '7 英寸触控屏幕')}</dd>
</dl>
</article>
</div>
</section>`;
}
