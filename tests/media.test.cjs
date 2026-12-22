'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pages=require('../catalogue-source.json'),sources=require('../demo-sources.json');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const readPage=n=>read(pages[n-1].path.slice(1)+'index.html');
const section=(html,cls)=>html.match(new RegExp('<section class="'+cls+'"[^>]*>([\\s\\S]*?)</section>'))[1];
const a=section(readPage(1),'ob');
assert.deepEqual([...a.matchAll(/<a class="ob-item" href="([^"]+)"/g)].map(m=>m[1]),[9,10,8,15,25,35].map(n=>pages[n-1].path.slice(1)));
const embeds=new Set(),local=new Set();let count=0;
for(const [title,record] of Object.entries(sources)){
 if(title==='Homepage')continue;
 const h=read(record.url+(record.url.endsWith('/')?'index.html':''));
 assert.equal((h.match(/id="demonstration"/g)||[]).length,1,title);
 assert(!h.includes('<iframe'),title);
 for(const [,id] of h.matchAll(/data-film="([\w-]{11})"/g)){
  assert(Object.values(record.sources).some(s=>s.endsWith('='+id)),title);embeds.add(id)
 }
 for(const [,f] of h.matchAll(/(?:src|poster|href)="(assets\/demo\/[^"]+)"/g)){
  assert(fs.statSync(path.join(__dirname,'..',f)).size>1000,f);
  if(f.endsWith('.mp4'))local.add(f)
 }
 count++
}
assert.equal(count,23);assert.equal(embeds.size,9);assert.equal(local.size,4);
for(const lang of ['','en-','cn-']){
 const home=read(lang+'index.html');
 assert(home.indexOf('class="client-link"')<home.indexOf('id="collections"') && home.indexOf('id="collections"')<home.indexOf('id="equipment"'));
 assert.equal((home.match(/class="view-model"/g)||[]).length,4);
 for(const [slug,n] of [['astro',3],['tune',3],['way',2]])assert.equal((read(lang+slug+'.html').match(/data-mode="/g)||[]).length,n);
}
const nose=readPage(38);
assert(nose.indexOf('class="recorded"')<nose.indexOf('comalgum-cm-wh22.pdf')&&nose.indexOf('comalgum-cm-wh22.pdf')<nose.indexOf('data-film="lFHcmf9OpNo"')&&nose.indexOf('data-film="lFHcmf9OpNo"')<nose.indexOf('item=38#quote'));
assert(!readPage(5).includes('三波長 LED'));
console.log(count+' product and series pages, '+embeds.size+' embedded films, '+local.size+' local films. Home artwork, controls and Comalgum sequence checked.');
