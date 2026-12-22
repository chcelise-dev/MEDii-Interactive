'use strict';
module.exports=function renderDemo(id,L=0){
 const t=(...s)=>s[L]||s[0];
 const source = 'assets/demo/';
 const local=(name,title)=>`<figure><video playsinline controls preload="none" aria-label="${title}" poster="${source}${name}.jpg" src="${source}${name}.mp4"></video><figcaption>${title}</figcaption></figure>`;
 const img=(f,alt)=>`<img loading="eager" src="${source+f}" alt="${alt}">`;
 const still=(f,alt)=>`<figure>${img(f,alt)}<figcaption>${alt}</figcaption></figure>`;
 const modes=(file,slides)=>`<div class="mode-set"><div class="mode-stage">${slides.map(([kind,caption],i)=>`<figure class="mode-photo"${i?' hidden':''}><div class="exposure ${kind}">${img(kind==='calf'?'way-calf.png':file,caption)}</div><figcaption>${caption}</figcaption></figure>`).join('')}</div><div class="mode-tabs">${slides.map(([,caption,label],i)=>`<button type="button" data-mode="${i}" aria-pressed="${!i}">${label}</button>`).join('')}</div></div>`;
 const panel=(title,body,media,note='')=>`<section class="device-story" id="demonstration"><div class="device-copy"><h2>${title}</h2><p>${body}</p>${note?`<small>${note}</small>`:''}</div><div class="device-view">${media}</div></section>`;
 const film=(vid,author,topic,desc)=>{
  const title=t('觀看影片','Watch video','观看影片');
  return panel(topic,desc,`<div class="intro-film"><button type="button" class="film-button" data-film="${vid}" aria-label="${title} · ${topic}"><i aria-hidden="true"></i><span>${title}<small>${author} · YouTube</small></span></button></div>`,t('選擇播放後，才會載入 YouTube 播放器。','The YouTube player loads only when you choose to play.','选择播放后，才会加载 YouTube 播放器。'))
 };
 const exp=t('每人的感受會因護理部位和設定而異。','Sensations vary with the area and settings.','每人的感受会因护理部位和设置而异。');
 switch(String(id)){
 case 'astro':{
  const title=t('太空罩內的三種光色','Three light modes under the dome','太空罩内的三种光色');
  const med=modes('dome.png',[
    ['violet',t('紫光由紅光和藍光組合而成。','Violet combines red and blue light.','紫光由红光和蓝光组合而成。'),t('紫光','Violet','紫光')],
    ['red',t('紅光模式，波長 630 nm。','Red light at 630 nm.','红光模式，波长 630 nm。'),t('紅光','Red','红光')],
    ['blue',t('藍光模式，波長 465 nm。','Blue light at 465 nm.','蓝光模式，波长 465 nm。'),t('藍光','Blue','蓝光')]
  ]);
  return panel(title,t('顧客躺下後，美容師將透明罩移至面部上方。罩身不貼着皮膚，細霧從罩內散開，顧客或會感到面上有輕柔的霧氣。按下光色名稱即可比較實拍照片。','The client reclines while the therapist positions the clear dome above the face. The dome sits clear of the skin. The client may feel a fine mist across the face. Choose a colour to compare photographs.','顾客躺下后，美容师将透明罩移至面部上方。罩身不接触皮肤，细雾从罩内散开，顾客可能会感到面部有轻柔的雾气。点击光色名称即可比较实拍照片。'),med,t('圖片由 OxygenCeuticals 發布，型號為 AstrodomeFacial O₂ PLUS⁺。','OxygenCeuticals photography of the AstrodomeFacial O₂ PLUS⁺.','图片由 OxygenCeuticals 发布，型号为 AstrodomeFacial O₂ PLUS⁺。'))+
  `<details class="demo-extra"><summary>${t('觀看太空罩及噴霧示範','Watch the dome and mist demonstrations','观看太空罩及喷雾示范')}</summary><div class="film-pair">${local('astrodome',t('AstrodomeFacial 系列 · 真人示範及光色轉換','AstrodomeFacial series · client demonstration and light modes','AstrodomeFacial 系列 · 真人示范及光色转换'))}${local('plus',t('O₂ PLUS⁺ · 機身及噴霧特寫','O₂ PLUS⁺ · machine and mist close-up','O₂ PLUS⁺ · 机身及喷雾特写'))}</div></details>`;
 }
 case 'way':return panel(t('腿部護理示範','A closer look at leg care','腿部护理示范'),t('顧客俯臥，操作人員將手柄貼近大腿或小腿，再沿護理範圍移動。機械脈衝帶來的感覺可能像有節奏的輕敲。','The client lies face down while the practitioner moves the applicator along the thigh or calf. Mechanical pulses may feel like rhythmic tapping.','顾客俯卧，操作人员将手柄贴近大腿或小腿，再沿护理范围移动。机械脉冲带来的感觉可能像有节奏的轻敲。'),modes('way-leg.png',[['thigh',t('大腿後側 · 可見主機及手柄位置','Back of the thigh · console and applicator position','大腿后侧 · 可见主机及手柄位置'),t('大腿','Thigh','大腿')],['calf',t('小腿 · 手柄接觸位置','Calf · applicator contact','小腿 · 手柄接触位置'),t('小腿','Calf','小腿')]]),exp);
 case 'tune':return panel(t('面部護理手柄如何使用','Facial handpieces in use','面部护理手柄如何使用'),t('美容師按護理項目選用手柄。相片可見手柄貼近額頭或面頰，射頻護理期間可能會感到溫暖。','The therapist selects a handpiece for each stage. The photographs show contact at the forehead or cheek. The radiofrequency stage may feel warm.','美容师按护理项目选用手柄。照片可见手柄贴近额头或面颊，射频护理期间可能会感到温暖。'),modes('tune.png',[['fd',t('OXY-FD · 面頰護理','OXY-FD · cheek','OXY-FD · 面颊护理'),'OXY-FD'],['fx',t('OXY-FX · 額頭護理','OXY-FX · forehead','OXY-FX · 额头护理'),'OXY-FX'],['fu',t('OXY-FU · 額頭護理','OXY-FU · forehead','OXY-FU · 额头护理'),'OXY-FU']]),exp);
 case 'tri':return panel(t('兩款超聲波手柄','The two ultrasound handpieces','两款超声波手柄'),t('從手柄前端可看到兩款接觸面的大小。試機時，可請我們分別示範手柄在不同部位的移動方式。','Compare the contact surfaces at the tips. During a demonstration, ask to see how the applicators move over different areas.','从手柄前端可看到两款接触面的大小。试机时，可请我们分别示范手柄在不同部位的移动方式。'),still('plami.png',t('Plami-Tri 手柄特寫','Plami-Tri handpieces','Plami-Tri 手柄特写')));
 case 'deep':return panel(t('手柄接觸面示意','Applicator contact','手柄接触面示意'),t('圖中顯示手柄的平面如何貼合皮膚。試機時可向操作人員了解接觸面的溫度和移動方式。','The illustration shows the flat applicator resting on the skin. At a demonstration, ask about the contact temperature and how the applicator moves.','图中显示手柄的平面如何贴合皮肤。试机时可向操作人员了解接触面的温度和移动方式。'),still('deep.jpg',t('Deepwave 技術示意圖','Deepwave technical illustration','Deepwave 技术示意图')));
 case 'bella':return film('pNbi45EEBZQ','LTRA GLOBAL',t('Bellasonic 2X Plus 原廠影片','Bellasonic 2X Plus product film','Bellasonic 2X Plus 原厂影片'),t('了解兩款超聲波手柄及其接觸面的分別，方便比較面部護理時的接觸範圍。','Compare the two ultrasound handpieces and their contact surfaces for facial care.','了解两款超声波手柄及其接触面的区别，方便比较面部护理时的接触范围。'));
 case 'procare':return film('a6838yjd3I4','Seorin Medicare',t('ProCare XP 身體護理','Body care with ProCare XP','ProCare XP 身体护理'),t('不同手柄的接觸方式各有不同。負壓吸附時，皮膚或會有被輕拉的感覺，與射頻的溫熱感不同。','The contact varies by applicator. Suction may feel like a gentle pull, while radiofrequency may feel warm.','不同手柄的接触方式各有不同。负压吸附时，皮肤可能有被轻拉的感觉，与射频的温热感不同。'));
 case '8':return film('CBqZ4W6BEo0','ULINK WORLD KORUST','CELLEON 超聲波技術','這段影片介紹 CELLEON 的雙頻超聲波。下方另列 INSONIC 的資料，方便比較兩款儀器。');
 case '11':return panel('Apollo Duet 面部護理','顧客躺下後，美容師將手柄貼近額頭。視乎所選模式，接觸面或會有涼感或暖意。',still('apollo.webp','Apollo Duet 額頭護理示範'),exp)+`<details class="demo-extra"><summary>觀看 Apollo Duet 原廠介紹</summary>${local('apollo','Apollo Duet · 手柄設計及冷熱模式')}</details>`;
 case '12':return film('ghdW50F99Dw','BABOR Beauty Spa Riga','SPONGE 面部護理示範','里加的美容中心示範如何使用 VOL DERM SPONGE 進行面部清潔。可留意美容師如何握持手柄及轉換護理部位。');
 case '13':return panel('Bio-X 探頭設計','探頭前端設有多個接觸點。圖中顯示接觸面與皮膚的相對位置。',still('biox.jpg','Bio-X 探頭示意圖'));
 case '14':return film('f6TPyqNbr8Q','林上立醫師','MiCool-S 護理部位','影片介紹不同身體部位的護理安排。試機前可先了解吸頭大小、接觸範圍和冷感。');
 case '16':return panel('Gold Therapy 手柄','不同手柄的弧度和接觸面各有不同，試機時可比較手柄如何貼合護理部位。',still('gold.jpg','Gold Therapy 手柄近照'));
 case '17':return panel('YOZUM 接觸方式','圖中顯示圓形手柄前端的接觸點如何貼近皮膚。',still('yozum.jpg','YOZUM 技術示意圖'));
 case '18':return film('Y_lmpgH2RzY','Progeo Medical','ACCUNIQ BC380 量度示範','影片示範站上量度平台後如何握持手柄，方便了解量度時的站姿。影片所示型號為 BC380。');
 case '19':return panel('MIIN 激光儀器介紹','原廠影片展示機身、手柄及光束示意，方便了解各部分的設計。',local('miin','MIIN · 機身與手柄特寫'));
 case '21':return film('1OZvMIUCMOE','Daeju Meditech Engineering','Pentagon Grand 操作示範','原廠影片包含近距離拍攝的激光操作過程。');
 case 'hipro':return panel(t('Hipro V15 的兩種輸出模式','Two Hipro V15 output modes','Hipro V15 的两种输出模式'),t('Hipro V15 設有直線和漩渦兩種輸出模式。預約試機時，可以請示範人員比較兩種模式的接觸範圍和節奏。','Hipro V15 offers linear and spiral output modes. At a demonstration, compare how much area the applicator covers and how the rhythm changes.','Hipro V15 设有直线和漩涡两种输出模式。预约试机时，可以请示范人员比较两种模式的接触范围和节奏。'),still('../banners/hipro-v15.webp',t('Hipro V15 · 機身及操作屏幕','Hipro V15 · console and controls','Hipro V15 · 机身及操作屏幕')),exp);
 case '10':return panel('PLAMI 的兩支手柄','左、右兩側分別配備等離子和雙頻超聲波手柄。圖中可比較兩款接觸面的形狀。','<figure><div class="exposure dual">'+img('plami-dual.jpg','PLAMI 手柄與控制面板')+'</div><figcaption>PLAMI · 等離子及雙頻超聲波</figcaption></figure>');
 case '20':return film('b9ILsWVytg8','Daeju Meditech Engineering','Aroma Grand 腋下護理示範','原廠影片以 Aroma Grand 示範腋下激光脫毛。可留意操作人員如何拿着手柄，令接觸面貼近皮膚。');
 case '22':return panel('Cosmo Pulse 關節臂','這張照片來自 Cosmo Pulse 產品單張，展示關節臂與手柄的位置。',still('cosmo.png','Cosmo Pulse · 手柄特寫'));
 case '23':return panel('雷射筆配件','雷射筆可配搭不同形狀的探頭。圖中可比較各款配件的開口及長度。','<figure><div class="exposure pen">'+img('pen.jpg','近紅外線雷射筆的不同探頭')+'</div><figcaption>近紅外線雷射筆 · 探頭特寫</figcaption></figure>');
 case '38':return '<p class="spec-link"><a href="assets/demo/comalgum-cm-wh22.pdf" class="textlink" download="Comalgum-CM-WH22.pdf">下載 CM-WH22 原廠規格表（PDF）</a></p>'+film('lFHcmf9OpNo','Comalgum Optowell','Comalgum 產品影片','透過品牌影片了解鼻腔激光治療儀的外形及佩戴方式。');
 default:return '';
 }
};
