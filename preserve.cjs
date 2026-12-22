'use strict';
// Render the original Jimdo paths on top of the reviewed MEDii demo.
// Only the public assets and built HTML belong in the web root.
const {recorded,photo,esc,data}=require('./recorded-sections.cjs');
const fs=require('node:fs'),path=require('node:path'),site='https://www.mediihk.com',root=__dirname;
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),put=(f,x)=>{const p=path.resolve(root,f);if(!p.startsWith(root+path.sep))throw Error('invalid path '+f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,x)};
const mapped={1:'index',2:'beauty',3:'way',4:'tri',5:'astro',6:'bella',7:'deep',9:'hipro',15:'procare',24:'testing',31:'education',36:'health',37:'37_1',39:'39_1',40:'about'};
const terms={1:'主頁',2:'韓國醫美儀器',8:'CELLEON 及 INSONIC 細胞美容機',9:'Hipro HIFU 系列',18:'ACCUNIQ 體脂分析儀',22:'CO₂ 激光儀',24:'建築材料測試儀器',25:'ELE International 建築材料測試儀器',26:'混凝土測試儀器及壓磚機',27:'土壤測試儀器',28:'水泥測試儀器',29:'骨料測試儀器',30:'土木工程儀器',31:'教育器材',32:'手提電腦及平板電腦充電櫃',33:'手提電腦及平板電腦充電車',34:'輕便充電設備',35:'充電及同步設備',36:'衛生健康',37:'體脂分析儀及體脂磅',38:'Comalgum 鼻腔激光治療儀',41:'聯絡麥廸科技'};
const title=n=>terms[n]||data[n-1].title, file=n=>data[n-1].path.slice(1)+'index.html';
const route=n=>data[n-1].path.slice(1), go=n=>route(n)||'./';
const cat=n=>n===18?'health':n<24?'beauty':n<=30?'testing':n<=35?'education':'health';
const home={beauty:2,testing:24,education:31,health:36};
const targets={beauty:[8,10,11,12,13,14,16,17,19,20,21,22,23],testing:[25,26,27,28,29,30],education:[32,33,34,35],health:[38]};
const inCat={beauty:'專業美容儀器',testing:'材料測試',education:'教育器材',health:'健康及衛生設備'};
function pictures(n){return data[n-1].sections.flatMap(s=>s.cards)}
function teaser(n){const cards=pictures(n);const pick=n===8?1:n===30?3:0;return cards[pick]?.photo}
const urls=Object.fromEntries(Object.entries(mapped).map(([n,slug])=>[slug+'.html',go(+n)]));
function cross(html){
 return html.replace(/(href=")([a-zA-Z0-9_-]+\.html)(?=["?#])/g,(m,a,f)=>a+(urls[f]||f))
 .replace(/https:\/\/www\.mediihk\.com\/([a-zA-Z0-9_-]+\.html)(?=["?#])/g,(m,f)=>urls[f]?site+data[Number(Object.keys(mapped).find(i=>mapped[i]+'.html'===f))-1].url.slice(site.length):m)
}
function alt(n){return '<link rel="canonical" href="'+data[n-1].url+'">'}
function card(n,hidden=false){
 let r=data[n-1],img=teaser(n);let tags=[r.title,title(n),...pictures(n).slice(n===8?1:0).map(c=>c.text[0]?.[1]||'')].join(' ').replace(/\s+/g,' ');
 return '<article class="card" data-id="record-'+n+'" data-cat="'+cat(n)+'" data-key="'+esc(tags)+'"'+(hidden?' data-extra hidden':'')+'><a href="'+go(n)+'"><div class="photo">'+photo(img,title(n))+'</div><h3>'+esc(title(n))+'</h3><p>'+esc(inCat[cat(n)])+'</p></a></article>'
}
const panel=(nums,heading)=>'<div class="group"><h2 class="group-h">'+esc(heading)+'</h2><div class="grid">'+nums.map(n=>card(n)).join('')+'</div></div>';
const insert=(s,t,content)=>{const i=s.indexOf(t);if(i<0)throw Error(t);return s.slice(0,i)+content+s.slice(i)};
function groups(s,slug){
 let list=targets[slug]? [slug]:slug==='wellbeing'?['beauty','health']:slug==='catalogue'?Object.keys(targets):[];
 if(list.length){
  s=s.replace(/(<p class="kicker">產品目錄) · \d+/, '$1');
  const x=list.map(k=>panel(targets[k],k==='beauty'?'更多美容儀器':k==='testing'?'按測試項目選擇':k==='education'?'按充電方式選擇':'其他健康設備')).join('');
  s=insert(s,'<p data-none',x);
 }else if(slug==='index'){
  s=s.replace('產品目錄 · 20','產品目錄');
  const i=s.indexOf('id="home-search"');if(i>=0){const j=s.indexOf('class="grid">',i)+'class="grid">'.length;s=s.slice(0,j)+Object.values(targets).flat().map(n=>card(n,true)).join('')+s.slice(j)}
 }
 return s;
}
function build(){
 const built=Object.fromEntries(fs.readdirSync(root).filter(x=>/^[\w-]+\.html$/.test(x)&&x!=='workflow.html').map(f=>[f,read(f)]));
 const cardsByN=new Map();
 for(const r of data){
  const n=r.n,k=mapped[n], c=cat(n),sections=n===5?recorded(n).replaceAll("三波長 LED 光源","三種 LED 光色模式"):recorded(n);let s;
  if(k){
   s=groups(built[k+'.html'],k);
   if(sections){let block='<div class="recorded">'+sections+'</div>';
    if(n===40)s=insert(s,'<h2 id="services">',block);
    else if(n===24)s=insert(s,'</main>','<section class="wrap">'+block+'</section>');
    else {let rev=s.indexOf('<h2>同類產品');if(rev<0)rev=s.lastIndexOf('</section>');s=s.slice(0,rev)+block+s.slice(rev)}
   }
  }else{
   const contact=n===41;
   s=built[(contact?'about':c)+'.html'];
   const crumb='<nav class="crumbs"><a href="index.html">主頁</a> / '+(contact?'':'<a href="'+go(home[c])+'">'+inCat[c]+'</a> / ')+'<span>'+esc(title(n))+'</span></nav>';
   let body;
   if(contact){
    const source=s.match(/<div id="contact">[\s\S]*?<\/div>\s*<\/section>/)[0].replace('<h2>聯絡我們</h2>','<h1>聯絡我們</h1>').replace('</address>','</address><p>傳真 +852 2722 6191</p>').replace('</section>','');
    body=source;
   }else{
    const intro=n===25?panel([26,27,28,29],'按測試項目選擇'):'';
    const relate=r.pages.filter(x=>!x.includes('#')&&built[x]&&n!==18).map(x=>'<a class="textlink" href="'+x+'">'+esc(built[x].match(/<h1[^>]*>(.*?)<\/h1>/)?.[1].replace(/<[^>]*>/g,'')||'詳細資料')+'</a>').join('　');
    const near=n===8?'<a class="textlink" href="bella.html">Bellasonic 2X Plus</a>':n===18?'<a class="textlink" href="37_1.html">ACCUNIQ i35</a>':n===22?'<p>如欲查詢 G Slim 或 Cosmo Pulse，請向銷售團隊確認型號及規格。</p>':'';
    body='<p class="kicker">'+esc(inCat[c])+'</p><h1>'+esc(title(n))+'</h1>'+intro+'<div class="recorded">'+sections+'</div><p>'+relate+near+'</p><p><a class="btn" href="saved.html?item='+n+'#quote">查詢報價</a></p>';
   }
   s=s.replace(/<main id="main">[\s\S]*?<\/main>/,'<main id="main"><section class="wrap">'+crumb+body+'</section></main>')
    .replace(/data-page="[^"]+"/,'data-page="original-'+n+'"').replace(/<select data-language[^>]*>[\s\S]*?<\/select>/,'')
    .replace(/ aria-current="page"/g,'').replace(/<link rel="alternate".*\n/g,'').replace(/<link rel="canonical".*>/,alt(n))
    .replace(/<title>.*<\/title>/,'<title>'+esc(title(n))+' | 麥廸科技有限公司</title>')
    .replace(/<meta name="description".*>/,'<meta name="description" content="'+esc(contact?'聯絡香港麥廸科技銷售團隊，查詢產品資料、報價、預約示範或前往尖沙咀辦公室。':('香港麥廸科技提供'+title(n)+'。'+(n===25?'查閱混凝土、土壤、水泥及骨料測試設備。':'查閱'+pictures(n).slice(n===8?1:0).map(c=>c.text[0]?.[1].split('\n')[0]).filter(t=>t&&t.length<42).slice(0,3).join('、')+'的產品資料及規格，向銷售團隊查詢報價。').replace('查閱的','查閱')).replace(/\s+/g,' '))+'">');
  }
  if(n===38)s=s.replace('<p><a class="btn" href="saved.html?item=38',m=>require('./demonstrations.cjs')(n,0)+m);
  if(!k && ![38,41].includes(n)) s=s.replace('<div class="recorded">', ()=>require('./demonstrations.cjs')(n,0)+'<div class="recorded">');
  if(n===37)s=s.replace('</main>','<section class="wrap"><a class="textlink" href="'+go(18)+'">ACCUNIQ 體脂分析儀系列</a></section></main>');
  if(n===6)s=s.replace('</main>','<section class="wrap"><a class="textlink" href="'+go(8)+'">CELLEON 及 INSONIC</a></section></main>');
  if(n===18)s=s.replace(alt(n),alt(37));
  if(n===8)s=s.replace('<h2>CELLEON 及 INSONIC</h2>','');
  if(n===22)s=s.replace(/<meta name="description".*>/,'<meta name="description" content="向麥廸科技查詢 CO₂ 激光儀的型號、技術規格及報價。">');
  let out=cross(s).replace('href="'+go(40)+'#contact"','href="'+go(41)+'"');
  if(n!==1)out=out.replace('<head>','<head>\n<base href="'+'../'.repeat(route(n).split('/').length-1)+'">');
  cardsByN.set(n,out);
 }
 for(const [f,s] of Object.entries(built)){
  const id=Object.keys(mapped).find(i=>mapped[i]+'.html'===f);
  let html=id?cardsByN.get(+id).replace(/<base href="[^"]+">/,''):cross(groups(s,f.slice(0,-5)));
  put(f,html);
 }
 for(const [n,html] of cardsByN)put(file(n),html);
 const js=read('app.js').replace("new URL(P[v] + page + '.html', location.href)","new URL(P[v] + page + '.html', document.baseURI || location.href)").replace("|| !/\\.html$/.test(a.pathname)","|| (!/\\.html$/.test(a.pathname) && !a.pathname.endsWith('/'))");
 const working=js.replace("if (u.protocol !== 'file:' || dir(u.pathname) !== dir(location.pathname) || !/\\.html?$/i.test(u.pathname)) return;", "if (u.protocol !== 'file:') return; if(u.pathname.endsWith('/'))u.pathname+='index.html'; if (!/\\.html?$/i.test(u.pathname)) return;");
 const topics=Object.fromEntries(data.map(r=>[r.n,title(r.n)]));
 put('app.js',working.replace("    ta.readOnly = true;", "    ta.readOnly = true;\n    var originalTopics="+JSON.stringify(topics)+", chosenTopic = qp.get('item');\n    if (chosenTopic && /^\\d+$/.test(chosenTopic) && originalTopics[chosenTopic] && form.elements.notes && !form.elements.notes.value) form.elements.notes.value = originalTopics[chosenTopic];"));
 put('style.css',read('style.css')+'\n'+read('recorded.css'));
}
module.exports=build;
