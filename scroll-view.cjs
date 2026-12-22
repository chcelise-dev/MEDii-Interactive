module.exports=function scrollView({product,href,t,esc,L}){
 const keys=['way','tri','deep','bella'];
 return `<div id="exhibit" hidden>
 <div class="device-scene">
 <div class="view-text"><div class="view-index" aria-hidden="true">01 / 04</div>
 ${keys.map((id,i)=>`<div class="view-chapter" ${i?'hidden':''}><h3>${esc(product(id).name)}</h3><p>${esc(product(id).label[L])}</p><a class="textlink" href="${href(id)}">${t('查看產品','View product','查看产品')}</a></div>`).join('')}
 </div>
 <div class="view-stage" aria-hidden="true"><div class="orbit"></div><div class="orbit ring2"></div>
 ${keys.map((id,i)=>`<span class="view-model"><img src="assets/${id}.webp" alt="" loading="lazy"></span>`).join('')}</div>
 <div class="steps">${keys.map((id,i)=>`<button type="button" data-step="${i}" aria-label="${esc(product(id).name)}" aria-pressed="${!i}">0${i+1}</button>`).join('')}</div><button type="button" class="exit-view">${t('返回列表','Back to list','返回列表')}</button>
 </div></div>`;
}
