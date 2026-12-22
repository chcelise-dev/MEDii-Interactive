// Check the built preview, including legacy paths. No network access needed.
const fs=require('fs'),path=require('path'),a=require('assert/strict'),R=path.join(__dirname,'..');
const site='https://www.mediihk.com',paths=require('../redirects.json').pages;
const original=new Set(Object.values(require('../original/urls.json')).map(u=>decodeURI(new URL(u).pathname)));
a.equal(original.size,41);a.equal(paths.length,original.size);
const content=new Map(),links=new Map(),canonical=new Set();
function load(p){
 const html=fs.readFileSync(path.join(R,p,p.endsWith('/')?'index.html':''),'utf8');
 const base=new URL((html.match(/<base href="(.*?)"/)||[])[1]||'',site+p);
 const m=html.match(/<main[\s\S]*?<\/main>/)?.[0];a(m,p);
 a.equal((m.match(/<h1\b/g)||[]).length,1,p);
 a(!/<meta http-equiv="refresh"/i.test(html),p);
 a(/<meta name="robots" content="noindex">/.test(html),'preview only '+p);
 a(!/存檔照片|陳先生|9622 ?0555|preview[12]@example/.test(m),p);
 const c=html.match(/<link rel="canonical" href="([^"]+)"/)[1];a(c.startsWith(site+'/'));canonical.add(c);
 let next=new Set();
 for(const [,raw] of html.matchAll(/<(?:a|img|script|link)\b[^>]*?\b(?:href|src)="([^"]+)"/g)){
  const u=new URL(raw.replace(/&amp;/g,'&'),base);if(u.origin!==site)continue;
  const key=decodeURIComponent(u.pathname).replace(/\/index\.html$/,'/');
  a(fs.existsSync(path.join(R,key,key.endsWith('/')?'index.html':'')),p+' → '+key);
  if(key.endsWith('/')||key.endsWith('.html'))next.add(key);
 }
 links.set(p,next);content.set(p,{c,html,m});
}
for(let r of paths){
 a(original.has(r.from)&&r.to===r.from);load(r.from);
 const {c,m}=content.get(r.from);
 a.equal(decodeURIComponent(new URL(c).pathname),r.n===18?paths[36].from:r.from);
 for(const word of ({8:['CELLEON','INSONIC'],9:['Hipro-Q','Hipro-S'],11:['Apollo','Relax'],12:['SPONGE','AQUA PRO'],18:['BC380'],22:['G Slim','Cosmo Pulse'],24:['港珠澳大橋','第三跑道'],28:['ADRP 250/25','0.75 litre'],34:['Lyte 20 USB'],37:['BC380'],39:['ViroVac'],40:['紮根香港','2004','傳媒報道'],41:['sales@medii.com.hk','2722 6181']})[r.n]||[])a(m.toLowerCase().includes(word.toLowerCase()),r.from+' missing '+word);
}
for(const f of fs.readdirSync(R).filter(f=>/\.html$/.test(f)&&!['workflow.html','index.html'].includes(f)))load('/'+f);
let visit=new Set(['/']);for(const p of visit)for(const link of links.get(p)||[])visit.add(link);
for(const u of original)a(visit.has(u),'orphaned path '+u);
console.log(original.size+' original paths reachable from home, '+content.size+' documents and '+canonical.size+' distinct canonical URLs verified.');
