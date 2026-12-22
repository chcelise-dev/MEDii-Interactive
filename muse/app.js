/* MEDii. Runs with the existing catalogue, wishlist, language and enquiry handlers. */
(() => {
'use strict';
const $=(s,c=document)=>c.querySelector(s), all=(s,c=document)=>Array.from(c.querySelectorAll(s));
const root=document.documentElement, lang=Number(root.dataset.lang), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width:760px)'), header=$('.header');
const hideNav=()=>{
  all('.drop').forEach(d=>d.open=false);
  header.classList.remove('open'); $('[data-menu]').setAttribute('aria-expanded','false');
};
all('.drop').forEach(d=>d.addEventListener('toggle',()=>{
  if(d.open)all('.drop').filter(x=>x!==d).forEach(x=>x.open=false);
}));
document.addEventListener('click',ev=>{if(!ev.target.closest('.header')||ev.target.closest('.header a')) hideNav()});
document.addEventListener('keydown',e=>{if(e.key==='Escape') hideNav()});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))hideNav()});
const watch=all('[data-watch]'), hero=$('.intro'), layers=all('[data-slide]'), ticks=all('[data-goto]'), pause=$('.pause');
let slide=0, elapsed=0, last=0, stopped=reduced.matches, raf=0, visible=true;
const duration=7600;
function turn(n){
  slide=(n+ticks.length)%ticks.length;
  for(const el of layers)el.inert=Number(el.dataset.slide)!==slide;
  ticks.forEach((el,i)=>el.setAttribute('aria-pressed',String(slide===i)));
  $('.number').textContent='0'+(slide+1);
  elapsed=0;last=0; draw();
}
function draw(){hero.style.setProperty('--elapsed',stopped?'1':String(Math.max(.035,elapsed/duration)))}
function run(ts){
  raf=0;
  if(stopped||!visible||document.hidden||$('dialog[open]')||hero.contains(document.activeElement)&&!document.activeElement.closest('.paging')){last=0;return}
  if(last)elapsed+=Math.min(125,ts-last);last=ts;
  if(elapsed>=duration)turn(slide+1);
  draw();raf=requestAnimationFrame(run);
}
function sync(){
  root.classList.toggle('stopped',stopped);
  const label=stopped?pause.dataset.play:pause.dataset.pause;
  pause.setAttribute('aria-label',label);pause.title=label;
  if(!raf)raf=requestAnimationFrame(run);draw();
}
reduced.addEventListener('change',()=>{stopped=reduced.matches;sync()});
pause.onclick=()=>{stopped=!stopped;sync()};
ticks.forEach((el,i)=>el.onclick=()=>turn(i));
document.addEventListener('visibilitychange',sync);
hero.addEventListener('focusout',sync);
new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync()}).observe(hero);
let start=null;
const visual=$('.visual');
visual.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
visual.addEventListener('touchend',e=>{
 if(!start)return;
 const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY;
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.25)turn(slide+(dx<0?1:-1));
 start=null;
},{passive:true});
turn(0);sync();
const stories=all('.story'), nav=$('.chapter-nav'), toc=all('[data-to]');
let current=-1, scheduled=0;
function locate(){
  scheduled=0;root.classList.toggle('scrolled',scrollY>42);
  const y=mobile.matches?Math.max(173,innerHeight*.35):Math.max(145,innerHeight*.41);
  let next=0;
  stories.forEach((s,i)=>{if(s.getBoundingClientRect().top<=y)next=i});
  if(next===current)return;
  current=next;
  toc.forEach((el,i)=>{if(i===next)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')});
  nav.style.setProperty('--i',next);
  if(mobile.matches){
    const b=toc[next];nav.scrollTo({left:b.offsetLeft+b.offsetWidth/2-nav.offsetWidth/2,behavior:reduced.matches?'instant':'smooth'});
  }
}
function queue(){if(!scheduled)scheduled=requestAnimationFrame(locate)}
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',()=>{current=-1;queue()});locate();
all('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 const dest=document.getElementById(a.hash.slice(1));if(!dest)return;
 e.preventDefault();hideNav();
 try{if(location.hash!==a.hash)history.pushState(null,'',a.hash)}catch{}
 dest.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
}));
if(!reduced.matches){
 const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
   if(e.isIntersecting){e.target.classList.remove('photos-enter');reveal.unobserve(e.target)}
 }),{rootMargin:'0px 0px 3% 0px'});
 all('.story,.split').forEach(el=>{if(el.getBoundingClientRect().top>innerHeight)el.classList.add('photos-enter');reveal.observe(el)});
}
const pickers=all('[data-select-model]'), full=$('.expand-pair');
function pairs(){
 pickers.forEach((sel,i)=>{
    const other=pickers[1-i];
    if(sel.value===other.value)other.value=sel.dataset.previously;
    const choice=sel.closest('.compare-col').querySelector('.choice');
    if(choice.dataset.id!==sel.value){
      const card=$('#model-'+sel.value).content.cloneNode(true);
      choice.replaceChildren(card);choice.dataset.id=sel.value;
    }
    sel.dataset.previously=sel.value;
    $('.model-name',sel.parentElement).textContent=sel.selectedOptions[0].textContent;
    Array.from(sel.options).forEach(o=>o.disabled=o.value===other.value);
 });
 full.hash=pickers.map(s=>s.value).join('+');refresh();
}
function refresh(){
 const ids=all('.saved-list [data-item]').filter(e=>!e.hidden).map(e=>e.dataset.item);
 all('.ix-item [data-save]').forEach(el=>{
  const active=ids.includes(el.dataset.save);
  el.setAttribute('aria-pressed',String(active));el.classList.toggle('is-saved',active);
  const msg=(active?['移除收藏','Remove from saved','移除收藏']:['加入收藏','Save','加入收藏'])[lang];
  el.setAttribute('aria-label',msg+' '+$('.ix-name',el.closest('.ix-item')).textContent);
 });
 if(location.protocol==='file:'){
   all('.choice a').forEach(a=>{const url=new URL(a.href);if(url.pathname.endsWith('.html'))url.searchParams.set('ids',ids.join(','));a.href=url.href});
 }
}
pickers.forEach(el=>el.addEventListener('change',pairs));pairs();addEventListener('pageshow',pairs);
const film=$('#movie'), box=$('.player'), quote=$('#booking');
function appointment(name){
  hideNav();
  const notes=$('textarea[name=notes]',quote);
  if(!notes.value||notes.value===notes.dataset.auto){
    notes.value=name||'';notes.dataset.auto=notes.value;notes.dispatchEvent(new Event('input',{bubbles:true}));
  }
  quote.showModal();quote.scrollTop=0;
  $('#quote input[name=name]').focus({preventScroll:true});
}
all('[data-book]').forEach(b=>b.addEventListener('click',()=>appointment(b.hasAttribute('data-current')?watch[slide].dataset.name:'')));
watch.forEach(b=>b.addEventListener('click',()=>{
 const {watch:id,name,href}=b.dataset;
 $('#movie-title').textContent=name;
 $('[data-movie-link]').href=href;
 if(id==='way'){
   ['way-leg','way-calf'].forEach((key,i)=>{
     const pic=new Image();pic.src='assets/demo/'+key+'.png';pic.alt=[['大腿','Thigh','大腿'],['小腿','Calf','小腿']][i][lang];box.appendChild(pic);
   });
 }else{
   const video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='metadata';
   video.src='assets/demo/'+id+'.mp4';video.poster='assets/demo/'+id+'.jpg';box.appendChild(video);video.play().catch(()=>{});
 }
 film.showModal();
}));
$('[data-movie-book]').onclick=()=>{film.close();appointment($('#movie-title').textContent)};
all('dialog').forEach(d=>{
 $('[data-close]',d).onclick=()=>d.close();
 d.addEventListener('click',e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
 });
 d.addEventListener('close',()=>{box.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});box.replaceChildren();sync()});
});
})();
