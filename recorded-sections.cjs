// Original MEDii catalogue sections from the public Jimdo pages. Keep photo, model, specs and Q&A together.
const data=require('./catalogue-source.json');
const esc=x=>String(x||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function clean(s){return s.replace(/^(?:[⭐️💫🌟✅☑️✴💎✨🌈📍🔥💡🌸🎯🔹👉🎉📌📞💧❄️✔️🥇✦●♦•▸🔸🛡️]+\s*)+/gu,'').replace(/\s*✴$/u,'').replace(/\n+/g,'\n').trim()}
function parts(arr){return arr.map(([k,v])=>[k,clean(v)]).filter(([,v])=>v&&!/^(FAQ\s*常見問題|FAQ|更多資訊|常見問題|常見問題 FAQ|立即聯絡|下載單張|立即了解|[.·:：\-→⬇]+)$/.test(v))}
function text(arr){
 const body=parts(arr);let html='',li=false;
 body.forEach(([t,v])=>{let h=esc(v).replace(/\n/g,'<br>');
 if(t==='li'){if(!li)html+='<ul>';li=true;html+='<li>'+h+'</li>';return}
 if(li)html+='</ul>';li=false;
 html+=/^h/.test(t)?'<h4>'+h+'</h4>':'<p>'+h+'</p>'});
 return html+(li?'</ul>':'');
}
function photo(file,alt){if(!file)return '';return '<img loading="lazy" decoding="async" width="540" height="395" src="assets/original/'+file+'" alt="'+esc(alt.replace(/\s+/g,' ').slice(0,85))+'">'}
function faq(items){
 let qs=[];for(let row of parts(items)){let v=row[1];if(/[?？]$/.test(v)&&v.length<108)qs.push({q:v,a:[]});else if(qs.length)qs[qs.length-1].a.push(row)}
 let out=qs.filter(x=>x.a.length&&!/電話|聯絡方法|地[址點]|公司|銷售|位置|辦公時間|辦工時間|政府/.test(x.q)).map(x=>'<details class="more"><summary>'+esc(x.q)+'</summary>'+text(x.a)+'</details>').join('');
 return out?'<div class="pd"><h2>常見問題</h2><div class="faq-list">'+out+'</div></div>':'';
}
function recorded(n){
 const r=data[n-1], gallery=[], qa=[], blank=[], top=[];
 const grid=n>=26&&n<=35, hasFAQ={6:99,8:5,9:8,10:4,15:4,18:2,19:3,24:6,26:7,30:5,37:2};
 if([1,2,25,31,36,41].includes(n))return '';
 if(n===40){
   const media=r.sections.find(s=>s.ix===2).body.slice(1);
   const photos=r.sections.find(s=>s.ix===3).cards.slice(2,7);
   return '<div class="pd"><h2>傳媒報道</h2><details class="more"><summary>專訪及產品報道</summary><ol>'+media.map(x=>'<li>'+esc(x[1].replace(/\n/g,' · '))+'</li>').join('')+'</ol><div class="pd-grid">'+photos.map(c=>'<figure>'+photo(c.photo,c.text[0]?.[1]||'麥廸科技專訪')+'<figcaption>'+esc(c.text[0]?.[1]||'')+'</figcaption></figure>').join('')+'</div></details></div>'
 }
 for(const b of r.sections){
   if(b.ix===hasFAQ[n]){qa.push(...b.body);continue}
   if(n===24)continue;
   if(n===6&&b.ix>1)continue;
   if(n===8&&b.ix<2)continue;
   if(n===30&&b.ix===1){
    top.push('<h3>'+esc(clean(b.body[0][1]))+'</h3>'+text(b.body.slice(4)));continue
   }
   if(b.body.length&&b.ix!==0){
     const a=parts(b.body);
     if(a.length===1&&a[0][1].length<140)gallery.push('<h3 class="series-heading">'+esc(a[0][1])+'</h3>');
     else if(a.length>1)gallery.push('<details class="more"><summary>'+esc(a[0][1].slice(0,96))+'</summary>'+text(a.slice(1))+'</details>');
   }
   let cards=b.cards.map((c,i)=>{
     const a=parts(c.text);
     if(!a.length){blank.push(c.photo);return ''}
     let title=a[0][1], body=a.slice(1);
     if(title.length>75){body=a;title=r.title}
     const visual=photo(c.photo,title);
     let copy=text(body);if(!grid&&body.length>4){const split=body.findIndex(([k],i)=>i>=1&&k.startsWith('h'));const at=split>0?split:2;copy=text(body.slice(0,at))+'<details class="more"><summary>詳細資料</summary>'+text(body.slice(at))+'</details>'}
     return '<article class="'+(grid?'pd-block':'series-item')+'">'+visual+'<div><h3>'+esc(title).replace(/\n/g,'<br>')+'</h3>'+copy+'</div></article>'
   }).join('');
   if(cards)gallery.push(grid?'<div class="pd-grid">'+cards+'</div>':cards);
 }
 if(blank.length)gallery.push('<div class="series-shots">'+blank.map(f=>photo(f,n===30?'土木工程儀器及混凝土養護設備':r.title)).join('')+'</div>');
 const title=grid?'型號及規格':(n===9?'Hipro 系列':n===8?'CELLEON 及 INSONIC':'產品資料');
 return (gallery.length?'<div class="pd"><h2>'+title+'</h2>'+top.join('')+gallery.join('')+'</div>':'')+faq(qa)
}
module.exports={recorded,photo,esc,data};
