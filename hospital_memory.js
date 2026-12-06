/* 坠海后的医院记忆章节：沿用主游戏状态、背包、存档与 HUD。 */
const HOSPITAL_MEMORY_CHAPTER=4;
const HOSPITAL_MEMORY_ASSETS={ward:'assets/3d_phase2/recovery-ward-base.png',hall:'assets/3d_phase2/recovery-hall-noticeboard.png',office:'assets/3d_phase2/office-base.png'};
const HOSPITAL_MEMORY_OPEN_BOOKCASE_ASSET='assets/3d_phase2/office-bookcase-open-v1.png';
const HOSPITAL_MEMORY_APPLE_ASSET='assets/3d_phase2/props/hospital-memory-apple-v1.png';
const HOSPITAL_MEMORY_DEFAULTS=()=>({scene:'ward',started:false,reportRead:false,clockSolved:false,clockHour:146,clockMinute:218,bluePillTaken:false,bluePillUsed:false,appleEaten:false,bookcaseOpen:false,manualRead:false,lampStep:0,lampOff:false,computerUnlocked:false,loginUsername:'',patientRecordRead:false,market:null,collapsed:false});

function isHospitalMemoryScene(){return state.chapter===HOSPITAL_MEMORY_CHAPTER&&String(state.phase||'').startsWith('memory_')}
function ensureHospitalMemory(){state.hospitalMemory={...HOSPITAL_MEMORY_DEFAULTS(),...(state.hospitalMemory||{})};return state.hospitalMemory}
function hmAddClue(name){state.clues??=[];if(!state.clues.includes(name)){state.clues.push(name);showInventoryNotice(`新线索已收录：${name}`,'','clue')}}
function hmAddItem(id,name,description){state.inventory??=[];let item=state.inventory.find(entry=>entry.id===id);if(item){item.quantity=(item.quantity||1)+1}else{item={id,name,description,quantity:1};state.inventory.push(item)}showInventoryNotice(`获得：${name}`,id);return item}
function hmRemoveItem(id){const item=state.inventory?.find(entry=>entry.id===id);if(!item)return false;if((item.quantity||1)>1)item.quantity--;else state.inventory=state.inventory.filter(entry=>entry!==item);return true}
function hmSceneLabel(scene){return {ward:'安岚医院 · 观察病房',hall:'安岚医院 · 断电走廊',office:'安岚医院 · 旧办公室'}[scene]||'安岚医院'}
function hmBlueOctopusMarkup(){return `<div class="hospital-memory-ring" aria-hidden="true"><svg viewBox="0 0 160 160"><defs><filter id="hmOctopusGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g class="hm-octopus-body" filter="url(#hmOctopusGlow)" fill="none" stroke="#a4f0ef" stroke-width="4" stroke-linecap="round"><path class="hm-tentacle hm-tentacle-1" d="M79 82 C54 72 45 52 27 46 C13 41 10 54 22 56"/><path class="hm-tentacle hm-tentacle-2" d="M75 84 C49 83 30 69 17 78 C6 87 17 98 28 91"/><path class="hm-tentacle hm-tentacle-3" d="M74 89 C50 100 43 117 26 119 C11 121 9 108 21 105"/><path class="hm-tentacle hm-tentacle-4" d="M77 91 C64 113 64 132 52 140 C41 147 34 137 43 129"/><path class="hm-tentacle hm-tentacle-5" d="M83 91 C96 113 96 132 108 140 C119 147 126 137 117 129"/><path class="hm-tentacle hm-tentacle-6" d="M86 89 C110 100 117 117 134 119 C149 121 151 108 139 105"/><path class="hm-tentacle hm-tentacle-7" d="M85 84 C111 83 130 69 143 78 C154 87 143 98 132 91"/><path class="hm-tentacle hm-tentacle-8" d="M81 82 C106 72 115 52 133 46 C147 41 150 54 138 56"/><path d="M58 74 C57 50 64 31 80 30 C96 31 103 50 102 74 C101 91 59 91 58 74Z" fill="#478e96" fill-opacity=".37"/><circle cx="70" cy="67" r="2" fill="#e4ffff"/><circle cx="90" cy="67" r="2" fill="#e4ffff"/></g></svg></div>`}
function hmJinDossierMarkup(revealed=false){return `<div class="hm-jin-dossier" role="img" aria-label="带 Jin 证件照的安岚医院纸质档案"><img src="assets/3d_phase2/props/jin-hospital-dossier-v1.png" alt="Jin 的纸质医院档案与证件照"><div class="hm-jin-dossier-heading"><strong>安岚医院 · 心内科档案</strong><span>患者：Jin</span>${revealed?'<span>到院：03 月 14 日 凌晨</span>':'<span>姓名被匆忙划掉，又重新写下。</span>'}</div><div class="hm-jin-dossier-notes">${revealed?'<p>既往史：冠状动脉疾病</p><p>急性胸痛、呼吸困难</p><p>现场家属：James</p><p>急救药物未能及时取得</p><p>心肺复苏持续 32 分钟</p><strong>抢救无效</strong>':'<p>纸上只留下断续数字。</p><p>医院资产登记标签压在纸角。</p><p>“Jin”被反复写下，又划去。</p>'}</div></div>`}
function hmManualRevealMarkup(){return `<div class="hm-manual-reveal"><div class="hm-manual-book"><div class="hm-manual-cover">NORD<br><span>北境峡湾</span></div><div class="hm-manual-page hm-manual-page-left"><b>海湾与潮汐</b><i></i><i></i><i></i></div><div class="hm-manual-page hm-manual-page-right"><b>旅行记录</b><i></i><i></i><div class="hm-manual-insert"><strong>入院评估表</strong><small>夹在扉页里面</small></div></div></div><p>翻开手册，一张夹页从内页间滑出。</p></div><div class="hm-assessment-paper"><h3>安岚医院入院评估表</h3><p>病例编号 <strong>C-0417</strong></p><p>医生 <strong>RUM</strong>　STAFF ID: <strong>04721</strong></p><p>姓名：James　年龄：36 岁　职业：财务</p><p>诊断记录：梦样状态（Oneiroid State），伴随退行性幻觉。</p><p>照片上的成年男性，和你在水面里的倒影一模一样。</p></div>`}
function hmHallClockMarkup(){
  const ticks=Array.from({length:60},(_,index)=>{const angle=index*Math.PI/30,outer=120+Math.sin(angle)*91,outerY=120-Math.cos(angle)*91,inner=120+Math.sin(angle)*(index%5===0?79:85),innerY=120-Math.cos(angle)*(index%5===0?79:85);return `<line x1="${inner.toFixed(2)}" y1="${innerY.toFixed(2)}" x2="${outer.toFixed(2)}" y2="${outerY.toFixed(2)}" class="${index%5===0?'major':'minor'}"/>`}).join('');
  const numbers=Array.from({length:12},(_,index)=>{const number=index+1,angle=number*Math.PI/6,x=120+Math.sin(angle)*66,y=120-Math.cos(angle)*66;return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}">${number}</text>`}).join('');
  return `<div class="hm-wall-clock" role="img" aria-label="走廊墙上倒挂的机械钟">
    <svg viewBox="0 0 240 240" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hmClockRim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d2d0bd"/><stop offset=".18" stop-color="#66716a"/><stop offset=".5" stop-color="#303a36"/><stop offset=".82" stop-color="#a8a795"/><stop offset="1" stop-color="#39423d"/></linearGradient>
        <radialGradient id="hmClockFace" cx="43%" cy="34%" r="72%"><stop stop-color="#c0bba5"/><stop offset=".55" stop-color="#737a6d"/><stop offset="1" stop-color="#303a35"/></radialGradient>
        <linearGradient id="hmClockGlass" x1=".12" y1="0" x2=".9" y2="1"><stop stop-color="#e5e5d4" stop-opacity=".26"/><stop offset=".42" stop-color="#f2edda" stop-opacity=".02"/><stop offset="1" stop-color="#e5e5d4" stop-opacity=".11"/></linearGradient>
        <filter id="hmClockShadow" x="-.3" y="-.3" width="1.7" height="1.8"><feGaussianBlur stdDeviation="5"/></filter>
      </defs>
      <ellipse cx="124" cy="132" rx="105" ry="106" fill="#080d0c" opacity=".72" filter="url(#hmClockShadow)"/>
      <path d="M104 15q16-11 32 0l4 20h-40Z" fill="#5b625a" stroke="#a5a58f" stroke-width="2"/>
      <circle cx="120" cy="120" r="112" fill="#1c2522" stroke="#121816" stroke-width="4"/>
      <circle cx="120" cy="120" r="108" fill="url(#hmClockRim)" stroke="#c1c0ad" stroke-opacity=".65" stroke-width="2"/>
      <circle cx="120" cy="120" r="100" fill="#27312d" stroke="#202a26" stroke-width="2"/>
      <circle cx="120" cy="120" r="95" fill="url(#hmClockFace)" stroke="#d1c9ad" stroke-opacity=".35" stroke-width="1.5"/>
      <g class="hm-wall-clock-inverted" transform="rotate(180 120 120)">
        <circle cx="120" cy="120" r="88" fill="none" stroke="#ded9c3" stroke-opacity=".17"/>
        <g class="hm-wall-clock-ticks">${ticks}</g>
        <g class="hm-wall-clock-numbers">${numbers}</g>
        <g><path d="M120 123 114 77q6-9 12 0l-3 46Z" class="hm-wall-clock-hour" transform="rotate(33 120 120)"/><animateTransform attributeName="transform" type="rotate" from="0 120 120" to="-360 120 120" dur="7200s" repeatCount="indefinite"/></g>
        <g><path d="M120 123 117 51q3-7 6 0l1 72Z" class="hm-wall-clock-minute" transform="rotate(104 120 120)"/><animateTransform attributeName="transform" type="rotate" from="0 120 120" to="-360 120 120" dur="600s" repeatCount="indefinite"/></g>
        <g><path d="M120 124 119 39h2l-1 85 9 8-1 2-10-6-9 6-1-2Z" class="hm-wall-clock-second" transform="rotate(247 120 120)"/><animateTransform attributeName="transform" type="rotate" from="0 120 120" to="-360 120 120" dur="60s" calcMode="discrete" repeatCount="indefinite"/></g>
        <circle cx="120" cy="120" r="7" fill="#b69d6e" stroke="#313a35" stroke-width="2"/>
        <circle cx="120" cy="120" r="2" fill="#eee2bf"/>
      </g>
      <path d="M67 50a77 77 0 0 1 95-9q-29-4-55 5-22 7-42 28Z" fill="url(#hmClockGlass)"/>
      <circle cx="120" cy="120" r="105" fill="none" stroke="#f1ebd4" stroke-opacity=".2" stroke-width="2"/>
      <circle cx="120" cy="14" r="2" fill="#cbc7b1"/><circle cx="226" cy="120" r="2" fill="#333d37"/>
    </svg>
    <span class="hm-wall-clock-tag">逆行中</span>
  </div>`;
}
function hmObjective(h=ensureHospitalMemory()){
  if(h.collapsed)return '……';
  if(h.scene==='ward'){
    if(!h.clockSolved)return '前往走廊，查看事故报告与倒转的时钟';
    if(!h.bluePillTaken)return '打开床边柜，收好蓝色药片';
    if(!h.appleEaten)return '吃下床边那颗苹果，补充体力';
    return '沿走廊前进；蓝色圆环正指向尽头的墙面';
  }
  if(h.scene==='hall'){
    if(!h.reportRead)return '查看墙上的事故报告与夜班记录';
    if(!h.clockSolved)return '修复故障的机械钟，尝试打开锁扣';
    if(!h.bluePillTaken)return '回病房，打开床边柜拿到蓝色药片';
    if(!h.appleEaten)return '走廊被封死了，试试别的办法吧';
    return '按住走廊尽头的蓝环裂隙，持续向前穿墙';
  }
  if(!h.bluePillUsed)return '打开背包，服下蓝色药片恢复清醒';
  if(!h.manualRead)return h.bookcaseOpen?'从打开的书架取下《北境峡湾旅行手册》':'看看书架吧';
  if(!h.market?.cleared)return '在 WAVE / MARKET 核对那笔没有结束的交易';
  if(!h.lampOff)return '拆下台灯灯罩，断开间歇短路的电路';
  if(!h.computerUnlocked)return '根据入院评估表填写用户名和密码，登录医疗系统';
  return '在医院医疗系统里查询心内科档案';
}

function enterHospitalMemoryChapter(){
  clearDialog();closeAll();
  const h=HOSPITAL_MEMORY_DEFAULTS();h.started=true;
  state.chapter=HOSPITAL_MEMORY_CHAPTER;state.hospitalMemory=h;state.scene='memoryWard';state.phase='memory_fall';
  state.stamina=34;state.sanity=38;state.criticalCountdownSeconds=null;state.criticalCountdownCause=null;
  state.objective='从高处坠落，重新回到病床上……';
  $('stage').classList.remove('home-stage','fjord-transition','fjord-falling','fjord-depths-stage','fjord-shore-stage','fjord-cabin-stage','low-sanity','low-stamina');
  $('stage').classList.add('hospital-memory-stage','hospital-memory-fall');
  render();persist();
  setTimeout(()=>{
    if(!isHospitalMemoryScene())return;
    $('stage').classList.remove('hospital-memory-fall');state.phase='memory_ward';state.objective=hmObjective();render();persist();checkpoint('坠海后 · 新医院病房');
    enqueue('','我从很高的地方掉下来。',0,'subtitle');
    enqueue('','可身下不是地面……是医院的病床。',520,'subtitle');
    enqueue('','窗外没有天空。只有很深、很深的水。',1080,'subtitle');
  },1550);
}

function renderHospitalMemory(){
  const h=ensureHospitalMemory();
  syncCriticalCountdown();updateCriticalCountdownDisplay();
  $('menu').classList.add('hidden');$('game').classList.remove('hidden');
  const stage=$('stage');stage.classList.add('hospital-memory-stage');stage.classList.toggle('hospital-memory-fall',state.phase==='memory_fall');stage.classList.toggle('hospital-memory-low-sanity',state.sanity<=22);stage.classList.toggle('hospital-memory-lamp-off',!!h.lampOff);
  $('lookBody').classList.add('hidden');$('pillAnimation').classList.add('hidden');$('handsLayer').innerHTML=typeof firstStageHands3D==='function'?firstStageHands3D():hands();$('handsLayer').classList.remove('raised');$('armGuide').classList.add('hidden');
  const sceneAsset=h.scene==='office'&&h.bookcaseOpen?HOSPITAL_MEMORY_OPEN_BOOKCASE_ASSET:HOSPITAL_MEMORY_ASSETS[h.scene];
  sceneArt.innerHTML=`<div class="hospital-memory-scene hospital-memory-scene--${h.scene}${h.bookcaseOpen?' hm-bookcase-open':''}"><img src="${sceneAsset}" alt="${hmSceneLabel(h.scene)}" draggable="false"><i class="hospital-memory-tint"></i>${h.scene==='hall'?`${hmHallClockMarkup()}<i class="hospital-memory-mist"></i>${hmBlueOctopusMarkup()}`:''}${h.scene==='ward'&&!h.appleEaten?`<img class="hospital-memory-apple" src="${HOSPITAL_MEMORY_APPLE_ASSET}" alt="" draggable="false">`:''}${h.scene==='ward'&&h.clockSolved&&!h.bluePillTaken?'<i class="hospital-memory-pill" aria-hidden="true"></i>':''}</div>`;
  let hs='';
  if(h.scene==='ward')hs+=hotspot('hm-exit','走出病房',81,17,17,65)+hotspot('hm-cabinet',h.clockSolved?'打开床边柜':'床边柜锁着',64,48,18,30)+hotspot('hm-apple',h.appleEaten?'查看空盘子':'检查床边那颗苹果',68,41,16,14);
  if(h.scene==='hall')hs+=hotspot('hm-back','返回病房',1,12,19,68)+hotspot('hm-notice','查看事故报告与夜班记录',85,19,13,34)+hotspot('hm-clock','查看倒转的走廊时钟',73,5,12,23)+hotspot('hm-wall',h.appleEaten&&h.bluePillTaken&&state.sanity<=22?'按住蓝环裂隙，持续向前':'走廊尽头被封死',40,35,28,48,h.appleEaten&&h.bluePillTaken&&state.sanity<=22?'hold':'');
  if(h.scene==='office')hs+=hotspot('hm-shelf',h.bookcaseOpen?'查看打开的书架':'打开办公室书架',1,7,30,67)+hotspot('hm-manual','取下《北境峡湾旅行手册》',10,26,14,29)+hotspot('hm-lamp',h.lampOff?'查看拆下的台灯灯罩':'检查台灯线路',76,27,18,38)+hotspot('hm-computer','查看旧式电脑',64,39,18,27)+hotspot('hm-desk','查看办公桌上的纸',29,54,43,25);
  hotspots.innerHTML=hs;bindHospitalMemoryHotspots();
  refreshObjective(state.objective=hmObjective(h));$('locationName').textContent=hmSceneLabel(h.scene);
  $('staminaFill').style.width=state.stamina+'%';$('sanityFill').style.width=state.sanity+'%';$('staminaFill').classList.toggle('danger',state.stamina<=35);$('sanityFill').classList.toggle('danger',state.sanity<=35);$('staminaText').textContent=state.stamina;$('sanityText').textContent=state.sanity;
  $('hud').classList.remove('stats-hidden');document.querySelector('.stat-group').style.visibility='visible';
  renderInventoryQuickbar();
  if(h.market?.active&&state.phase==='memory_market')setTimeout(()=>{if(isHospitalMemoryScene()&&ensureHospitalMemory().market?.active)hmRenderMarket()},0);
  else $('computerScreen').classList.add('hidden');
}

function bindHospitalMemoryHotspots(){hotspots.querySelectorAll('.hotspot').forEach(button=>{button.addEventListener('mouseenter',()=>hint(button.getAttribute('aria-label')));button.addEventListener('mouseleave',()=>hint(''));button.addEventListener('contextmenu',event=>{event.preventDefault();hmInspect(button.dataset.id)});if(button.dataset.kind==='hold'){button.addEventListener('pointerdown',hmBeginWallHold);button.addEventListener('pointerup',hmCancelWallHold);button.addEventListener('pointercancel',hmCancelWallHold);button.addEventListener('lostpointercapture',hmCancelWallHold)}else button.addEventListener('click',()=>hmAct(button.dataset.id))})}
function hmInspect(id){const h=ensureHospitalMemory();if(id==='hm-apple')inspect('床边的苹果',h.appleEaten?'盘沿留着一圈细小的蓝色圆斑，像什么东西留下的吸盘印。':'苹果颜色过于鲜亮，表皮湿润得像刚从水里捞出。','supply');else if(id==='hm-desk')hmDocument('办公桌上的纸',hmJinDossierMarkup(false),[{label:'放回',action:closeModal}])}
function hmSwitchScene(scene){const h=ensureHospitalMemory();h.scene=scene;state.scene=`memory${scene[0].toUpperCase()+scene.slice(1)}`;state.phase=`memory_${scene}`;state.objective=hmObjective(h);render();persist();checkpoint(scene==='hall'?'新医院 · 断电走廊':scene==='office'?'新医院 · 穿过蓝环裂隙':'新医院 · 观察病房')}
function hmDocument(title,body,actions=[]){$('officeDocumentTitle').textContent=title;$('officeDocumentBody').innerHTML=body;const controls=$('officeDocumentControls');controls.replaceChildren();for(const {label,action} of actions){const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=action;controls.appendChild(button)}openModal('officeDocumentModal')}
function hmOpenReport(){const h=ensureHospitalMemory();h.reportRead=true;hmAddClue('新医院 · 夜班事故报告');persist();checkpoint('已查看新医院事故报告');render();hmDocument('夜班事故报告','<h3>安岚医院 · 设备故障登记</h3><div class="record-line">03 月 14 日　凌晨 2:14　夜班断电时段</div><p>医生办公室台灯发生间歇性短路，夜班期间两次触发病区照明断电。请停止使用该台灯，并由值班人员拆除故障灯罩后再进行线路检查。</p><p>维修备注：走廊机械钟的玻璃发生左右反射，须将事故时间拨到正确位置，锁扣才会释放</p>',[{label:'合上报告',action:closeModal}])}
function hmOpenClock(){const h=ensureHospitalMemory();if(h.clockSolved){hmDocument('倒转的机械钟','<p>反射玻璃里的指针已经停在事故时间的镜像位置。</p>',[{label:'退开',action:closeModal}]);return}const numbers=Array.from({length:12},(_,index)=>{const number=index+1,angle=number*Math.PI/6,x=50+Math.sin(angle)*37,y=50-Math.cos(angle)*37;return `<span class="hm-clock-number" style="left:${x}%;top:${y}%">${number}</span>`}).join('');const ticks=Array.from({length:60},(_,index)=>{const angle=index*Math.PI/30,x=50+Math.sin(angle)*43,y=50-Math.cos(angle)*43;return `<i class="hm-clock-tick ${index%5===0?'major':''}" style="left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${index*6}deg)"></i>`}).join('');hmDocument('校准镜像中的时间',`<p>玻璃把钟面左右反了过来。请根据事故报告，把事故时刻拨到镜中的位置。</p><div id="hmClock" class="hm-clock" aria-label="可拖动指针的时钟"><i class="hm-clock-mirror-axis" aria-hidden="true"></i>${ticks}${numbers}<button id="hmClockHour" class="hm-clock-hand hm-clock-hour" type="button" aria-label="时针，可按住拖动" style="transform:rotate(${h.clockHour}deg)"></button><button id="hmClockMinute" class="hm-clock-hand hm-clock-minute" type="button" aria-label="分针，可按住拖动" style="transform:rotate(${h.clockMinute}deg)"></button><i class="hm-clock-center" aria-hidden="true"></i><i class="hm-clock-glass" aria-hidden="true"></i></div><p id="hmClockFeedback" class="quiet">拖动两根指针，校准事故发生时的镜像时间。</p>`,[{label:'确认时间',action:hmConfirmClock},{label:'稍后再试',action:closeModal}]);hmBindClock()}
function hmAngleDistance(first,second){return Math.abs(((first-second+540)%360)-180)}
function hmClockAligned(h=ensureHospitalMemory()){return hmAngleDistance(h.clockHour,293)<=14&&hmAngleDistance(h.clockMinute,276)<=16}
function hmUpdateClockFeedback(){const h=ensureHospitalMemory(),feedback=$('hmClockFeedback'),aligned=hmClockAligned(h);if(feedback)feedback.textContent=!aligned?'指针仍在错位。请继续调整两根指针。':!h.reportRead?'位置似乎对上了，但你还没有查看事故报告。':'位置已对齐。点击“确认时间”。';return aligned}
function hmConfirmClock(){const h=ensureHospitalMemory();if(!hmClockAligned(h)||!h.reportRead){hmUpdateClockFeedback();return}h.clockSolved=true;persist();checkpoint('已解开新医院走廊时钟');closeModal();render();enqueue('','两根指针落在镜面里的同一时刻。走廊深处传来一声柜锁弹开的轻响。',0,'subtitle')}
function hmBindClock(){
  const face=$('hmClock'),h=ensureHospitalMemory();if(!face)return;
  const hands={hour:$('hmClockHour'),minute:$('hmClockMinute')};let active='',pointerId=null,startPointer=0,startHand=0;
  const angle=event=>{const rect=face.getBoundingClientRect(),x=event.clientX-(rect.left+rect.width/2),y=(rect.top+rect.height/2)-event.clientY;return(Math.atan2(x,y)*180/Math.PI+360)%360};
  const renderHand=kind=>hands[kind].style.transform=`rotate(${kind==='hour'?h.clockHour:h.clockMinute}deg)`;
  const resolve=hmUpdateClockFeedback;
  const end=event=>{if(!active||(event&&event.pointerId!==pointerId))return;hands[active].classList.remove('is-dragging');active='';pointerId=null;resolve()};
  face.addEventListener('pointerdown',event=>{const hand=event.target.closest('.hm-clock-hand');if(!hand)return;event.preventDefault();active=hand===hands.hour?'hour':'minute';pointerId=event.pointerId;startPointer=angle(event);startHand=active==='hour'?h.clockHour:h.clockMinute;hand.setPointerCapture?.(pointerId);hand.classList.add('is-dragging')});
  face.addEventListener('pointermove',event=>{if(!active||event.pointerId!==pointerId)return;const delta=((angle(event)-startPointer+540)%360)-180;if(active==='hour')h.clockHour=(startHand+delta+360)%360;else h.clockMinute=(startHand+delta+360)%360;renderHand(active)});
  face.addEventListener('pointerup',end);face.addEventListener('pointercancel',end);hands.hour.addEventListener('lostpointercapture',end);hands.minute.addEventListener('lostpointercapture',end);
  Object.entries(hands).forEach(([kind,hand])=>hand.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();const delta=event.key==='ArrowRight'?1:-1;if(kind==='hour')h.clockHour=(h.clockHour+delta+360)%360;else h.clockMinute=(h.clockMinute+delta+360)%360;renderHand(kind);resolve()}));
}
function hmTakePill(){const h=ensureHospitalMemory();if(!h.clockSolved){hmDocument('床边柜','<p>锁芯卡得很紧。锁孔旁沾着一圈褪色的蓝漆。</p>',[{label:'退开',action:closeModal}]);return}if(h.bluePillTaken){hmDocument('床边柜','<p>抽屉里只剩一张撕开的药品标签。</p>',[{label:'合上抽屉',action:closeModal}]);return}h.bluePillTaken=true;hmAddItem('memoryBluePill','蓝色药片','从新医院床边柜取出的蓝色药片。精神不稳定时可服用。');persist();checkpoint('新医院 · 取得蓝色药片');render();hmDocument('获得 · 蓝色药片','<p>药片压在药盒的铝箔里。包装上写着“必要时服用”。先收好，也许要等看清办公室后再吃。</p>',[{label:'放进背包',action:closeModal}])}
function hmEatApple(){const h=ensureHospitalMemory();if(h.appleEaten){hmInspect('hm-apple');return}hmDocument('一颗颜色过于鲜亮的苹果','<p>咬下去会补充体力，也会让精神变得更不稳定。</p>',[{label:'咬一口',action:()=>{h.appleEaten=true;state.stamina=Math.min(100,state.stamina+28);state.sanity=Math.max(12,state.sanity-26);closeModal();persist();render();enqueue('','苹果的甜味里有一股纸浆泡水的味道。窗玻璃上浮起细细的蓝色圆环。',0,'subtitle')}},{label:'先不吃',action:closeModal}])}
let hmWallTimer=0;
function hmBeginWallHold(event){const h=ensureHospitalMemory();if(!h.appleEaten||!h.bluePillTaken||state.sanity>22)return;event.preventDefault();event.currentTarget.setPointerCapture?.(event.pointerId);hint('保持按住，穿过蓝环裂隙……');hmWallTimer=setTimeout(()=>{hmWallTimer=0;hint('');hmSwitchScene('office');enqueue('','指尖穿过墙面。另一侧传来电脑风扇声。',0,'subtitle')},2050)}
function hmCancelWallHold(){if(hmWallTimer){clearTimeout(hmWallTimer);hmWallTimer=0;hint('松开得太早了。再按住蓝环裂隙。')}}
let hmBookTimer=0;
function hmOpenShelf(){const h=ensureHospitalMemory();if(hmBookTimer)return;if(h.bookcaseOpen){hmOpenManual();return}sceneArt.querySelector('.hospital-memory-scene')?.classList.add('hm-approach-shelf');hmBookTimer=setTimeout(()=>{hmBookTimer=0;if(!isHospitalMemoryScene()||h.scene!=='office')return;h.bookcaseOpen=true;persist();render();checkpoint('新医院 · 打开办公室书架');enqueue('','书架门缓缓打开，最里面有一本书脊泛蓝的旅行手册。',0,'subtitle')},850)}
function hmOpenManual(){const h=ensureHospitalMemory();if(hmBookTimer)return;if(!h.bookcaseOpen){hmOpenShelf();return}const show=()=>{if(!h.manualRead){h.manualRead=true;hmAddClue('新医院 · James 入院评估表');persist();checkpoint('新医院 · 找到入院评估表')}hmDocument('《北境峡湾旅行手册》',hmManualRevealMarkup(),[{label:'合上手册',action:closeModal}]);render()};if(h.manualRead){show();return}sceneArt.querySelector('.hospital-memory-scene')?.classList.add('hm-approach-manual');hmBookTimer=setTimeout(()=>{hmBookTimer=0;if(isHospitalMemoryScene()&&h.scene==='office')show()},720)}
function hmUseBluePill(){const h=ensureHospitalMemory();if(!h.bluePillTaken){inspect('随身物品','背包里没有这类药片。','supply');return}if(h.scene!=='office'){inspect('蓝色药片','药片还在手里微微发亮。等穿过那面墙、看清办公室之后再服用。','supply');return}h.bluePillTaken=false;h.bluePillUsed=true;hmRemoveItem('memoryBluePill');state.sanity=84;resolveCriticalCountdownIfSafe();persist();checkpoint('新医院 · 服下蓝药');render();enqueue('','药片滑过喉咙，苦味慢慢散开。墙面、书架和桌上的纸都重新有了边界。',0,'subtitle')}
function hmToggleLamp(){const h=ensureHospitalMemory();if(h.lampOff){hmDocument('拆下来的台灯灯罩','<p>灯泡已经熄灭。电线外皮有焦黑的裂口。</p>',[{label:'放下灯罩',action:closeModal}]);return}if(h.lampStep===0){hmDocument('办公桌 · 台灯','<p>灯罩一侧的螺丝已经松脱。每次灯光闪烁，显示器都会跟着暗一下。</p>',[{label:'掀开灯罩',action:()=>{h.lampStep=1;closeModal();hmToggleLamp()}},{label:'稍后再试',action:closeModal}]);return}hmDocument('办公桌 · 台灯线路','<p>一根铜线碰着灯座。把它从接线端拔下来，才能彻底断开线路。</p>',[{label:'拔下电线',action:()=>{h.lampOff=true;closeModal();persist();checkpoint('新医院 · 切断台灯电路');render();enqueue('','啪。办公室的灯灭了。电脑屏幕却亮起一行旧式登录提示。',0,'subtitle')}},{label:'先放回去',action:closeModal}])}
function hmAct(id){if(modalStack.length||hmBookTimer)return;const h=ensureHospitalMemory();if(id==='hm-exit'){hmSwitchScene('hall');if(!h.appleEaten)enqueue('','走廊尽头被一整面墙堵住了。墙上的时钟在倒着走。',0,'subtitle');return}if(id==='hm-back'){hmSwitchScene('ward');return}if(id==='hm-notice'){hmOpenReport();return}if(id==='hm-clock'){hmOpenClock();return}if(id==='hm-cabinet'){hmTakePill();return}if(id==='hm-apple'){hmEatApple();return}if(id==='hm-shelf'){hmOpenShelf();return}if(id==='hm-manual'){hmOpenManual();return}if(id==='hm-lamp'){hmToggleLamp();return}if(id==='hm-desk'){hmInspect(id);return}if(id==='hm-computer'){hmOpenHospitalComputer();return}}

function hmOpenHospitalComputer(){const h=ensureHospitalMemory();if(!h.lampOff){hmDocument('医生办公室电脑','<p>旧电脑没有启动。台灯的线路仍在发出细微电流声。</p>',[{label:'退开',action:closeModal}]);return}if(!h.bluePillUsed){hmDocument('医生办公室电脑','<p>字符在屏幕上漂移。先让视线稳定下来。</p>',[{label:'后退',action:closeModal}]);return}if(!h.manualRead){hmDocument('医生办公室电脑','<p>屏幕提示缺少患者初诊记录。先去书架翻找旅行手册。</p>',[{label:'退开',action:closeModal}]);return}hmOpenHospitalMarket()}
const HM_MARKET_SYMBOLS={ANL:'安岚医疗',LUC:'流明器材',MIR:'镜海传媒'};
const HM_MARKET_PRICES={ANL:[168,99,58,27,8,0],LUC:[192,113,66,30,9,0],MIR:[224,132,77,35,10,0]};
function hmMarketPrice(symbol,tick){const values=HM_MARKET_PRICES[symbol]||[];return values[Math.max(0,Math.min(values.length-1,tick))]||0}
function hmStartMarket(){const h=ensureHospitalMemory();if(!h.market){const earlier=state.office?.stock||{},symbols=Object.keys(HM_MARKET_SYMBOLS),holdings={},costBasis={};for(const symbol of symbols){holdings[symbol]=Math.max(0,Math.floor(Number(earlier.holdings?.[symbol])||0));costBasis[symbol]=Math.max(0,Number(earlier.costBasis?.[symbol])||0)}h.market={tick:0,cash:Math.max(0,Number(earlier.cash)||600),holdings,costBasis,history:[],selected:earlier.selected&&HM_MARKET_SYMBOLS[earlier.selected]?earlier.selected:'ANL',quantity:1,bought:false,soldAfterDrop:false,active:false,cleared:false,message:''}}return h.market}
function hmMarketEquity(m){return m.cash+Object.keys(HM_MARKET_SYMBOLS).reduce((sum,symbol)=>sum+m.holdings[symbol]*hmMarketPrice(symbol,m.tick),0)}
function hmMarketChart(m){const points=HM_MARKET_PRICES[m.selected].slice(0,m.tick+1).map((price,index)=>`${18+index*48},${128-Math.min(price,240)*.45}`).join(' ');return `<svg class="stock-chart" viewBox="0 0 270 145" role="img" aria-label="${HM_MARKET_SYMBOLS[m.selected]}报价走势"><path d="M15 130h245M15 18v112" stroke="#52645a" fill="none"/><polyline points="${points}" fill="none" stroke="#d0ad72" stroke-width="3"/>${HM_MARKET_PRICES[m.selected].slice(0,m.tick+1).map((price,index)=>`<circle cx="${18+index*48}" cy="${128-Math.min(price,240)*.45}" r="3" fill="#efd7aa"/>`).join('')}</svg>`}
function hmMarketBody(m,equity,price){
  if(m.tab==='行情'){
    const note=['新一轮报价已更新。核对可用余额。','盘面出现回调。','卖盘持续增加。','市场风险提示：请检查账户状态。','交易所正准备临时停牌。','交易所已触发强制平仓。'][m.tick];
    const quotes=Object.keys(HM_MARKET_SYMBOLS).map(symbol=>`<button class="quote ${m.selected===symbol?'selected':''}" data-hm-market-symbol="${symbol}"><strong>${symbol}</strong><span>${HM_MARKET_SYMBOLS[symbol]}</span><b>${hmMarketPrice(symbol,m.tick).toFixed(2)}</b></button>`).join('');
    return `<div class="stock-market"><div><h2>行情 · 第 ${m.tick+1} 报价</h2><p class="stock-note">${note}</p><div class="quotes">${quotes}</div>${hmMarketChart(m)}<button id="hmMarketRefresh">刷新下一报价</button></div><div class="trade-box"><h3>委托交易</h3><p>${HM_MARKET_SYMBOLS[m.selected]} · ${price.toFixed(2)} / 股</p><label>数量 <input id="hmMarketQty" type="number" min="1" max="99" value="${m.quantity||1}"></label><div class="trade-actions"><button id="hmMarketBuy">买入</button><button id="hmMarketSell">卖出</button></div><p id="hmMarketMessage">${m.message||''}</p><small class="stock-note">必须完成一笔买入、在报价下跌后卖出，才能看到最后的记录。</small></div></div>`;
  }
  if(m.tab==='资产')return `<h2>资产</h2><div class="stock-cards"><div>可用余额<strong>${m.cash.toFixed(2)}</strong></div><div>持仓市值<strong>${(equity-m.cash).toFixed(2)}</strong></div><div>总资产<strong>${equity.toFixed(2)}</strong></div></div><p class="stock-note">这份账户与先前的交易记录相互重叠。</p>`;
  if(m.tab==='持仓及收益'){
    const rows=Object.keys(HM_MARKET_SYMBOLS).map(symbol=>`<tr><td>${HM_MARKET_SYMBOLS[symbol]}</td><td>${m.holdings[symbol]}</td><td>${hmMarketPrice(symbol,m.tick).toFixed(2)}</td><td>${(m.holdings[symbol]*hmMarketPrice(symbol,m.tick)-m.costBasis[symbol]).toFixed(2)}</td></tr>`).join('');
    return `<h2>持仓及收益</h2><table><thead><tr><th>证券</th><th>数量</th><th>现价</th><th>浮动收益</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  const rows=m.history.map(record=>`<tr><td>${record.tick+1}</td><td>${record.side==='buy'?'买入':'卖出'}</td><td>${record.symbol}</td><td>${record.quantity}</td><td>${record.price.toFixed(2)}</td></tr>`).join('');
  return `<h2>交易记录</h2>${rows?`<table><thead><tr><th>报价</th><th>方向</th><th>证券</th><th>数量</th><th>成交价</th></tr></thead><tbody>${rows}</tbody></table>`:'<p>暂无成交记录。</p>'}`;
}
function hmMarketMarkup(m){
  const equity=hmMarketEquity(m),price=hmMarketPrice(m.selected,m.tick),tabs=['行情','资产','持仓及收益','交易记录'].map(tab=>`<button class="stock-tab ${m.tab===tab?'selected':''}" data-hm-market-tab="${tab}">${tab}</button>`).join('');
  return `<div class="pc-topline"><span>ANLAN · WAVE / MARKET</span><button id="hmMarketExit">退出屏幕 [ESC]</button></div><div class="pc-app-area"><div class="stock-app hm-stock-app"><header><div><strong>WAVE / MARKET</strong><small>记忆中的交易终端</small></div><div class="stock-equity">资产 ${equity.toFixed(2)}</div></header><nav>${tabs}</nav><main>${hmMarketBody(m,equity,price)}</main></div></div><div class="pc-taskbar"><button id="hmMarketHome">医疗系统</button><span class="pc-clock">STAFF ID: 04721</span></div>`;
}
function hmRenderMarket(){const h=ensureHospitalMemory(),m=hmStartMarket();m.active=true;state.phase='memory_market';$('computerScreen').className='computer-screen stock-mode';$('computerScreen').innerHTML=hmMarketMarkup(m);$('computerScreen').classList.remove('hidden');$('hmMarketExit').onclick=hmTryLeaveMarket;$('hmMarketHome').onclick=hmTryLeaveMarket;document.querySelectorAll('[data-hm-market-tab]').forEach(button=>button.onclick=()=>{m.tab=button.dataset.hmMarketTab;hmRenderMarket()});document.querySelectorAll('[data-hm-market-symbol]').forEach(button=>button.onclick=()=>{m.selected=button.dataset.hmMarketSymbol;m.tab='行情';hmRenderMarket()});$('hmMarketBuy').onclick=()=>hmMarketTrade('buy');$('hmMarketSell').onclick=()=>hmMarketTrade('sell');$('hmMarketRefresh').onclick=hmMarketRefresh}
function hmTryLeaveMarket(){const m=hmStartMarket();if(!m.cleared){m.message='屏幕没有退出选项。先完成这笔还在下跌的交易。';hmRenderMarket();return}$('computerScreen').classList.add('hidden');ensureHospitalMemory().market.active=false;state.phase='memory_office';render();persist()}
function hmMarketTrade(side){
  const m=hmStartMarket(),quantity=Math.floor(Number($('hmMarketQty')?.value)||0),price=hmMarketPrice(m.selected,m.tick);
  m.quantity=quantity||1;
  if(!Number.isInteger(quantity)||quantity<1||quantity>99){m.message='数量需为 1–99 的整数。'}
  else if(side==='buy'&&m.cash<price*quantity){m.message='可用余额不足。'}
  else if(side==='sell'&&m.holdings[m.selected]<quantity){m.message='持仓数量不足。'}
  else{
    if(side==='buy'){
      m.cash-=price*quantity;m.costBasis[m.selected]+=price*quantity;m.holdings[m.selected]+=quantity;m.bought=true;
    }else{
      const average=m.holdings[m.selected]?m.costBasis[m.selected]/m.holdings[m.selected]:0;
      m.cash+=price*quantity;m.costBasis[m.selected]=Math.max(0,m.costBasis[m.selected]-average*quantity);m.holdings[m.selected]-=quantity;
      if(m.tick>=1)m.soldAfterDrop=true;
    }
    m.history.unshift({side,symbol:m.selected,quantity,price,tick:m.tick});
    m.message=(side==='buy'?'买入':'卖出')+'成交：'+quantity+' 股 · '+HM_MARKET_SYMBOLS[m.selected]+'。';
  }
  persist();hmRenderMarket();
}
function hmMarketRefresh(){const m=hmStartMarket();if(!m.bought){m.message='先买入一笔证券，再刷新报价。';hmRenderMarket();return}if(m.tick>=1&&!m.soldAfterDrop){m.message='报价已经下跌。先卖出一笔持仓，再继续刷新。';hmRenderMarket();return}m.tick=Math.min(5,m.tick+1);m.message='报价已刷新。';if(m.tick>=5){hmMarketBankruptcy();return}persist();hmRenderMarket()}
function hmMarketBankruptcy(){const h=ensureHospitalMemory(),m=hmStartMarket();m.tick=5;m.cash=0;for(const symbol of Object.keys(HM_MARKET_SYMBOLS)){m.holdings[symbol]=0;m.costBasis[symbol]=0}m.cleared=true;m.active=false;m.message='交易所强制平仓。账户权益：0.00';if(state.office?.stock){state.office.stock={...state.office.stock,cash:0,holdings:{ANL:0,LUC:0,MIR:0},costBasis:{ANL:0,LUC:0,MIR:0}}}persist();checkpoint('WAVE / MARKET · 账户清算');$('computerScreen').innerHTML='<div class="pc-topline"><span>ANLAN · WAVE / MARKET</span></div><div class="pc-app-area"><section class="hm-bankruptcy"><p>交易所触发强制平仓</p><h2>账户权益　0.00</h2><span>所有持仓已被系统清算。</span><button id="hmBankruptcyClose">离开终端</button></section></div>';$('hmBankruptcyClose').onclick=()=>{$('computerScreen').classList.add('hidden');state.phase='memory_office';render();enqueue('','报价停在零。那一夜的屏幕，终于黑了下去。',0,'subtitle')}}
function hmOpenHospitalMarket(){const h=ensureHospitalMemory();const m=hmStartMarket();if(m.cleared){hmOpenMedicalLock();return}closeAll();hmRenderMarket()}
function hmOpenMedicalLock(){const h=ensureHospitalMemory();if(h.computerUnlocked){hmOpenJinSearch();return}const body=`<form id="hmMedicalLogin" class="hm-medical"><p>ANLAN · MEDICAL RECORDS</p><h3>医疗系统登录</h3><label for="hmLoginUsername">用户名 <small>提示：安岚-ID，英文字母均大写</small></label><input id="hmLoginUsername" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="请输入用户名" maxlength="12" required><label for="hmLoginPassword">密码 <small>提示：特殊病例编号</small></label><input id="hmLoginPassword" type="password" inputmode="numeric" autocomplete="off" placeholder="请输入四位密码" maxlength="4" required><p id="hmLoginFeedback" class="hm-login-feedback" role="status" aria-live="polite"></p><button type="submit">登录系统</button></form>`;hmDocument('医院医疗系统 · 员工登录',body,[{label:'退出系统',action:closeModal}]);const form=$('hmMedicalLogin'),username=$('hmLoginUsername'),password=$('hmLoginPassword'),feedback=$('hmLoginFeedback');username.value=h.loginUsername||'';form.onsubmit=event=>{event.preventDefault();h.loginUsername=username.value.trim();const enteredPassword=password.value.trim();if(h.loginUsername==='AL-04721'&&enteredPassword==='0417'){h.computerUnlocked=true;persist();checkpoint('新医院 · 医疗系统解锁');hmOpenJinSearch()}else{feedback.textContent='用户名或密码不匹配，请查看入院评估表。';password.select();persist()}};username.focus()}
function hmOpenJinSearch(){hmDocument('患者档案查询','<p>请输入患者姓名或病历编号。</p><input id="hmPatient" type="text" placeholder="姓名 / 病历编号"><button id="hmSearch">查询档案</button>',[{label:'退出系统',action:closeModal}]);$('hmSearch').onclick=()=>{if($('hmPatient').value.trim().toLowerCase()==='jin')hmRevealJinRecord();else $('hmPatient').focus()}}
function hmRevealJinRecord(){const h=ensureHospitalMemory();h.patientRecordRead=true;hmAddClue('新医院 · Jin 抢救记录');persist();checkpoint('新医院 · 发现 Jin 抢救记录');hmDocument('Jin · 抢救记录',hmJinDossierMarkup(true),[{label:'继续',action:hmCollapseToJin}])}
function hmCollapseToJin(){const h=ensureHospitalMemory();h.collapsed=true;state.sanity=0;persist();render();enqueue('','Jin。不是“某位女性患者”。是 Jin。',0,'subtitle');enqueue('','那晚我盯着屏幕，以为只要关掉股票软件，一切就会停下来。',620,'subtitle');enqueue('','她在等我回头。她一直在等我回头。',1260,'subtitle');setTimeout(()=>{if(isHospitalMemoryScene()&&ensureHospitalMemory().collapsed)window.startJinHospitalFollowup?.()},4700)}

const renderBeforeHospitalMemory=render;
render=function(){if(isHospitalMemoryScene()){renderHospitalMemory();return}renderBeforeHospitalMemory()};
const continueGameBeforeHospitalMemory=continueGame;
continueGame=function(){
  const saved=localStorage.getItem(SAVE_KEY);if(!saved)return;
  try{
    const snapshot=JSON.parse(saved);
    if(snapshot?.chapter===5&&snapshot.jinFollowup?.state&&typeof window.restoreJinHospitalFromMain==='function'){
      clearDialog();closeAll();state={...initial(),...snapshot};window.restoreJinHospitalFromMain(snapshot.jinFollowup);startAudio();return;
    }
  }catch(_){/* 交给原有继续流程处理损坏的存档。 */}
  continueGameBeforeHospitalMemory();
};
$('continueGame').onclick=continueGame;
const activateInventoryItemBeforeHospitalMemory=activateInventoryItem;
activateInventoryItem=function(item){if(isHospitalMemoryScene()&&item?.id==='memoryBluePill'){hmUseBluePill();return}activateInventoryItemBeforeHospitalMemory(item)};
const inventoryArtBeforeHospitalMemory=inventoryArtSource;
inventoryArtSource=function(item){if(item?.id==='memoryBluePill')return 'assets/3d_phase2/props/blue-capsule.png';return inventoryArtBeforeHospitalMemory(item)};
const inspectInventoryBeforeHospitalMemory=inspectInventoryItem;
inspectInventoryItem=function(item){if(item?.id==='memoryBluePill'){inspect('蓝色药片','从新医院床边柜取出的蓝色药片。进入办公室后服用，可让视线重新稳定。','supply');return}inspectInventoryBeforeHospitalMemory(item)};
const renderInventoryBeforeHospitalMemory=renderPhase2Inventory;
renderPhase2Inventory=function(){renderInventoryBeforeHospitalMemory();if(isHospitalMemoryScene())$('inventoryHelp').textContent='背包与线索沿用整个游戏。点击蓝色药片可在新医院办公室中服用。'};
$('inventoryButton').onclick=renderPhase2Inventory;
