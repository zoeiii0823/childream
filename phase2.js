/* 序章第二阶段：再次醒来、办公室探索、限时补给与线索。 */
const PHASE2_SECONDS=210;
let officeDocKind='',officeDocPage=1,officeDrag=null,phase2Pulse=0,endingTimer=0,inventoryDragSession=null;

function defaultOffice(){return {seconds:PHASE2_SECONDS,timeLimit:PHASE2_SECONDS,supplyHintStage:0,ledgerRead:false,ledgerMoved:false,keyTaken:false,middleUnlocked:false,middleOpen:false,topOpen:false,bottomOpen:false,openDrawer:null,penOpen:false,lampOn:true,supplyTaken:false,supplyUsed:false,recordRead:false,selectedItem:null,computerUnlocked:false,medicalViewed:[],stockViewed:[],stock:{tick:0,cash:600,holdings:{ANL:0,LUC:0,MIR:0},costBasis:{ANL:0,LUC:0,MIR:0},history:[],bought:0,sold:0,selected:'ANL'},computerApp:'desktop',folderOpen:false,medicalTab:'患者档案',stockTab:'行情',tradeQty:1} }
function normalizeOfficeDrawer(o){const valid=['top','middle','bottom'];let drawer=valid.includes(o.openDrawer)?o.openDrawer:null;if(!drawer){if(o.bottomOpen)drawer='bottom';else if(o.middleOpen)drawer='middle';else if(o.topOpen)drawer='top'}o.openDrawer=drawer;o.topOpen=drawer==='top';o.middleOpen=drawer==='middle';o.bottomOpen=drawer==='bottom';return drawer}
function setOfficeDrawer(o,drawer){o.openDrawer=o.openDrawer===drawer?null:drawer;normalizeOfficeDrawer(o);return o.openDrawer}
function ensureOffice(){if(!state.office){state.office=defaultOffice();return}const d=defaultOffice(),old=state.office,oldLimit=Number(old.timeLimit)||360,seconds=oldLimit===PHASE2_SECONDS?old.seconds:Phase2Rules.migrateRemaining(old.seconds,oldLimit,PHASE2_SECONDS);state.office={...d,...old,seconds,timeLimit:PHASE2_SECONDS,stock:{...d.stock,...old.stock}};normalizeOfficeDrawer(state.office)}
function isPhase2Scene(){return state.chapter===2&&state.phase!=='menu'}
function isComputerActive(){return state.chapter===2&&state.phase==='office_computer'}
function enterPhase2(){
  clearDialog();closeAll();sceneArt.getAnimations().forEach(a=>a.cancel());
  const fade=$('fadeLayer');fade.classList.add('active');void fade.offsetWidth;
  $('stage').classList.remove('initial-body','body-dismissed','looking-down','home-stage','home-intro-body');$('stage').style.setProperty('--look-x','0px');$('stage').style.setProperty('--look-y','0px');$('stage').style.setProperty('--look-scale','1.19');
  state.chapter=2;state.scene='recoveryWard';state.phase='second_wake';state.objective='出门寻找药品';state.office=defaultOffice();
  const stats=Phase2Rules.initialStats(state.pill);state.stamina=stats.stamina;state.sanity=stats.sanity;
  try{$('menu').classList.add('hidden');$('game').classList.remove('hidden');startAudio();render()}catch(error){console.error('第二阶段渲染失败',error)}finally{requestAnimationFrame(()=>fade.classList.remove('active'))}
  setTimeout(flashStatusReveal,900);
  enqueue('','又是这间病房。窗外的光和刚才不一样。');
  setTimeout(()=>{if(state.phase!=='second_wake')return;state.phase='ward_revisit';$('stage').classList.remove('second-awakening');render();checkpoint('再次醒来')},3500);
}
function flashStatusReveal(){const button=$('statusButton');button.classList.remove('stat-reveal');void button.offsetWidth;button.classList.add('stat-reveal');tone(440,.25);setTimeout(()=>tone(660,.4),150)}
function softBreath(){if(!audioCtx)return;const len=Math.floor(audioCtx.sampleRate*.7),buffer=audioCtx.createBuffer(1,len,audioCtx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*.45;const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain(),now=audioCtx.currentTime;src.buffer=buffer;filter.type='lowpass';filter.frequency.value=650;gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.12,now+.23);gain.gain.exponentialRampToValueAtTime(.001,now+.69);src.connect(filter).connect(gain).connect(gainSfx);src.start();src.stop(now+.7)}
function officeSceneWithStates(o){let extra='<path d="M380 111l89-3v327l-89 16Z" fill="#6d8577" stroke="#365347" stroke-width="7"/><path d="M393 132l62-2v286l-62 11Z" fill="#95a797"/><circle cx="440" cy="296" r="7" fill="#d0bf98"/>';if(o.topOpen)extra+='<path d="M125 548l332-38 48 44-333 49Z" fill="#4b604f" stroke="#314739" stroke-width="5"/>';if(o.bottomOpen)extra+='<path d="M125 655l330-32 51 39-330 45Z" fill="#425a47" stroke="#2a4032" stroke-width="5"/><path d="M208 660l146-16 43 24-153 19Z" fill="#ddd5bd" stroke="#8c796c" stroke-width="3"/><path d="M232 664l119-12m-108 20 112-12" stroke="#9b9381" stroke-width="2"/>';if(o.penOpen)extra+='<path d="M1097 414l100-16 30-12-105 17Z" fill="#afbaaa" stroke="#435a4d" stroke-width="4"/>';if(!o.lampOn)extra+='<path d="M935 135h296v271H935Z" fill="#263d36" opacity=".22"/>';return officeSVG(o).replace('</svg>',extra+'</svg>')}
function handsWithOfficeItem(){const hasKey=state.office&&!state.office.middleUnlocked&&state.inventory.some(item=>item.id==='officeKey');return typeof phase2Hands3D==='function'?phase2Hands3D(hasKey):hands()}
function updateSurvivalDisplay(){
  const heading=$('survivalClock').querySelector('.clock-heading span');if(heading)heading.textContent='值班钟';
  const o=state.office,remaining=Math.max(0,Math.min(PHASE2_SECONDS,Number(o.seconds))),pressureLevel=Phase2Rules.timePressure(remaining,PHASE2_SECONDS),ratio=pressureLevel.ratio;
  $('clockText').textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;
  $('clockFill').style.width=`${ratio*100}%`;
  $('survivalClock').classList.toggle('urgent',remaining<=60);
  $('survivalClock').classList.toggle('critical',remaining<=15);
  const pressure=$('timePressure'),active=!o.supplyUsed&&state.phase!=='phase2_complete'&&state.phase!=='bad_ending';
  $('stage').classList.toggle('countdown-pressure',active&&remaining<=60);
  pressure.classList.toggle('hidden',!active);
  pressure.style.setProperty('--time-red',(active?pressureLevel.red:0).toFixed(3));
  pressure.style.setProperty('--time-blur',`${(active?pressureLevel.blur:0).toFixed(2)}px`);
}
function supplyHintTarget(o){if(!o||o.supplyUsed||o.supplyHintStage<1)return '';if(o.middleOpen&&!o.supplyTaken)return 'p2-supply';if(o.keyTaken&&!o.middleUnlocked)return 'p2-drawerMiddle';if(o.ledgerMoved&&!o.keyTaken)return 'p2-key';if(!o.ledgerMoved)return 'p2-ledger';return ''}
function supplyHintText(o,stage){if(o.supplyTaken&&!o.supplyUsed)return '刚取出的补给包装上画着一个贴近手臂的小图示。';if(o.middleOpen&&!o.supplyTaken)return '拉开的中层抽屉里，有一小包东西和文件的质地不同。';if(o.middleUnlocked&&!o.supplyTaken)return '中层抽屉的锁已经松开，里面似乎还有东西。';if(o.keyTaken&&!o.middleUnlocked)return stage<3?'钥匙边缘的磨损，和桌边某个锁孔很相似。':'钥匙齿口与中层抽屉锁孔的磨痕几乎能对上。';if(o.ledgerMoved&&!o.keyTaken)return '台灯下，登记簿原来的位置闪过一线金属光。';if(stage===1)return '台灯照过桌面，登记簿翘起的一角投下很细的影子。';if(stage===2)return '登记簿的一角下，偶尔闪过一线金属光。';return '纸页下面像压着一件很小的东西。'}
function maybeSupplyHint(){if(state.scene!=='office'||state.phase!=='office_explore'||modalStack.length)return;const o=state.office;if(!o||o.supplyUsed)return;const stage=o.seconds<=60?3:o.seconds<=105?2:o.seconds<=150?1:0;if(stage<=o.supplyHintStage)return;o.supplyHintStage=stage;const text=supplyHintText(o,stage);render();tone(320+stage*40,.18);enqueue('',text);persist()}
function renderPhase2(){
  ensureOffice();const o=state.office,computer=isComputerActive();
  $('stage').classList.remove('pill-animation-active');
  $('controlTutorial').classList.add('hidden');$('armGuide').classList.add('hidden');
  if(state.scene==='office'&&state.phase==='office_explore'&&o.supplyUsed&&o.computerUnlocked)state.objective=computerNextStep(o);
  $('stage').classList.remove('home-stage','home-intro-body');$('homeChoice').classList.add('hidden');
  $('stage').classList.toggle('hidden',computer||state.phase==='phase2_complete'||state.phase==='bad_ending');
  $('hud').classList.toggle('hidden',computer||state.phase==='phase2_complete'||state.phase==='bad_ending');
  $('objectivePanel').classList.toggle('hidden',computer||state.phase==='phase2_complete'||state.phase==='bad_ending');
  $('bottomBar').classList.toggle('hidden',computer||state.phase==='phase2_complete'||state.phase==='bad_ending');
  $('computerScreen').classList.toggle('hidden',!computer&&state.phase!=='phase2_complete');
  $('survivalClock').classList.toggle('hidden',o.supplyUsed||state.phase==='phase2_complete'||state.phase==='bad_ending');
  updateSurvivalDisplay();
  refreshObjective(state.objective);
  if(computer){renderComputer();return}
  if(state.phase==='phase2_complete'){renderChapterComplete();return}
  if(state.phase==='bad_ending')return;
  const fallbackScene=state.scene==='recoveryWard'?recoveryWardSVG():state.scene==='recoveryHall'?recoveryHallTransitionSVG():state.scene==='recoveryHall2'?recoveryHallSVG():officeSceneWithStates(o);
  sceneArt.innerHTML=typeof phase2ThreeDScene==='function'?phase2ThreeDScene(state.scene,o,fallbackScene):fallbackScene;
  if(typeof activatePhase2ThreeDPlate==='function')activatePhase2ThreeDPlate(sceneArt);
  $('handsLayer').innerHTML=handsWithOfficeItem();$('lookBody').classList.add('hidden');$('pillAnimation').classList.add('hidden');
  $('stage').classList.toggle('second-awakening',state.phase==='second_wake');
  $('stage').classList.toggle('low-stamina',state.stamina<35);$('stage').classList.toggle('low-sanity',state.sanity<35);
  let hs='';
  if(state.scene==='recoveryWard')hs+=hotspot('p2-bed','观察床铺',3,60,38,33)+hotspot('p2-wardDoor','走出病房',72,15,20,65);
  if(state.scene==='recoveryHall')hs+=hotspot('p2-hallWard','返回病房',3,19,25,64)+hotspot('p2-hallForward','沿走廊继续前行',34,32,32,56)+hotspot('p2-accidentNotice','查看事故说明',87.5,27.5,6.4,24.5);
  if(state.scene==='recoveryHall2')hs+=hotspot('p2-hallBack','返回上一段走廊',8,26,25,62)+hotspot('p2-hallOffice','进入医生办公室',72,17,25,65);
  if(state.scene==='office'){
    if(!o.ledgerMoved)hs+=hotspot('p2-ledger','拖动桌上的登记簿',42,60,16,11,'drag');
    else hs+=hotspot('p2-ledgerMoved','查看已挪开的登记簿',36.5,60,14.5,11.5);
    if(o.ledgerMoved&&!o.keyTaken)hs+=hotspot('p2-key','拿起钥匙',48,62,9,6);
    hs+=hotspot('p2-drawerTop','打开上层抽屉',5.5,56.5,9.4,10.4)+hotspot('p2-drawerMiddle',o.keyTaken&&!o.middleUnlocked?'用钥匙打开中层抽屉':'打开中层抽屉',5.5,67.2,9.4,10.4)+hotspot('p2-drawerBottom','打开下层抽屉',5.4,77.9,9.5,10.8);
    if(o.middleOpen){if(!o.supplyTaken)hs+=hotspot('p2-supply','取出补给药品',6,71,8,7);hs+=hotspot('p2-medRecord','查看药物使用记录',14,71,7,7)}
    if(o.bottomOpen)hs+=hotspot('p2-womanCase','查看下层抽屉里的病例',5,81,13,8);
    hs+=hotspot('p2-shelf','查看书架',3,5,28,51)+hotspot('p2-pen','打开文具盒',84,65,13,7,'drag')+hotspot('p2-lamp','拨动台灯',77,31,12,32)+hotspot('p2-computer','查看电脑',64,42,14,21)+hotspot('p2-officeExit','返回走廊',83,18,14,68);
  }
  hotspots.innerHTML=hs;const hintTarget=supplyHintTarget(o);if(hintTarget)hotspots.querySelector(`[data-id="${hintTarget}"]`)?.classList.add('clue-soft-pulse');bindPhase2Hotspots();
  $('locationName').textContent={recoveryWard:'精神科病房 · 再次醒来',recoveryHall:'医院走廊 · 过渡段',recoveryHall2:'医院走廊 · 办公室入口',office:'RUM 医生办公室'}[state.scene];
  if(typeof renderInventoryQuickbar==='function')renderInventoryQuickbar();
  $('staminaFill').style.width=state.stamina+'%';$('sanityFill').style.width=state.sanity+'%';
  $('staminaFill').classList.toggle('danger',state.stamina<35);$('sanityFill').classList.toggle('danger',state.sanity<35);
  $('staminaText').textContent=state.stamina;$('sanityText').textContent=state.sanity;
  document.querySelector('.stat-group').style.visibility='visible';$('hud').classList.remove('stats-hidden');
}
function openLedgerFromClick(){if(!state.office?.ledgerMoved&&!officeDrag)openOfficeDocument('ledger')}
function bindPhase2Hotspots(){hotspots.querySelectorAll('.hotspot').forEach(el=>{
  el.addEventListener('mouseenter',()=>hint(el.getAttribute('aria-label')));el.addEventListener('mouseleave',()=>hint(''));
  el.addEventListener('contextmenu',e=>{e.preventDefault();phase2Inspect(el.dataset.id)});
  if(el.dataset.kind==='drag'){el.addEventListener('pointerdown',officeDragStart);if(el.dataset.id==='p2-ledger')el.addEventListener('click',openLedgerFromClick)}
  else el.addEventListener('click',()=>phase2Act(el.dataset.id));
})}
function clearOfficeDrag(keepHands=false){const active=officeDrag;if(!active)return;officeDrag=null;active.el.removeEventListener('pointermove',officeDragMove);active.el.removeEventListener('pointerup',officeDragEnd);active.el.removeEventListener('pointercancel',cancelOfficeDrag);active.el.removeEventListener('lostpointercapture',cancelOfficeDrag);window.removeEventListener('pointermove',officeDragMove);window.removeEventListener('pointerup',officeDragEnd);window.removeEventListener('pointercancel',cancelOfficeDrag);window.removeEventListener('blur',cancelOfficeDrag);try{if(active.el.hasPointerCapture(active.pointerId))active.el.releasePointerCapture(active.pointerId)}catch(_){}if(!keepHands)$('handsLayer').classList.remove('raised')}
function cancelOfficeDrag(){clearOfficeDrag()}
function moveOfficeLedger(){const o=state.office;if(o.ledgerMoved)return;o.ledgerRead=true;o.ledgerMoved=true;setOfficeDrawer(o,null);state.objective='拿起登记簿下方的钥匙';render();persist();enqueue('','登记簿移开了，下面压着一把小钥匙。')}
function officeDragMove(e){if(!officeDrag||e.pointerId!==officeDrag.pointerId||officeDrag.id!=='p2-ledger')return;const d=Math.hypot(e.clientX-officeDrag.x,e.clientY-officeDrag.y);if(d<=8)return;clearOfficeDrag(true);setTimeout(()=>$('handsLayer').classList.remove('raised'),state.stamina<35?950:520);moveOfficeLedger()}
function officeDragStart(e){if(modalStack.length||e.button!==0||!e.isPrimary)return;if(e.pointerType==='touch')e.preventDefault();clearOfficeDrag();officeDrag={id:e.currentTarget.dataset.id,x:e.clientX,y:e.clientY,el:e.currentTarget,pointerId:e.pointerId};$('handsLayer').classList.add('raised');try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}e.currentTarget.addEventListener('pointermove',officeDragMove);e.currentTarget.addEventListener('pointerup',officeDragEnd);e.currentTarget.addEventListener('pointercancel',cancelOfficeDrag);e.currentTarget.addEventListener('lostpointercapture',cancelOfficeDrag);window.addEventListener('pointermove',officeDragMove);window.addEventListener('pointerup',officeDragEnd);window.addEventListener('pointercancel',cancelOfficeDrag);window.addEventListener('blur',cancelOfficeDrag)}
function officeDragEnd(e){if(!officeDrag||e.pointerId!==officeDrag.pointerId)return;const id=officeDrag.id,d=Math.hypot(e.clientX-officeDrag.x,e.clientY-officeDrag.y);clearOfficeDrag(true);setTimeout(()=>$('handsLayer').classList.remove('raised'),state.stamina<35?950:520);if(id==='p2-ledger'){if(d>8)moveOfficeLedger();else openOfficeDocument('ledger')}else if(id==='p2-pen'||id.startsWith('p2-drawer'))phase2Act(id);}
function phase2Inspect(id){if(id==='p2-ledger'||id==='p2-ledgerMoved')openOfficeDocument('ledger');else if(id==='p2-shelf')openOfficeDocument('shelf');else if(id==='p2-womanCase')openOfficeDocument('womanCase');else if(id==='p2-medRecord')openOfficeDocument('medRecord');else if(id==='p2-accidentNotice')openOfficeDocument('accidentNotice');else if(id==='p2-computer')phase2Act(id);else if(id==='p2-supply')enqueue('',Phase2Rules.supplyName(state.pill)+'。');else enqueue('','表面有长期使用留下的磨痕。')}
function phase2Act(id){if(modalStack.length)return;playClick();ensureOffice();const o=state.office;
  switch(id){
    case 'p2-bed':enqueue('','床单是新换的，床脚的位置却和刚才不太一样。');break;
    case 'p2-wardDoor':if(state.phase==='second_wake')return;sceneTo('recoveryHall','hall_revisit1',o.supplyUsed?'要不看看电脑有什么？':'寻找补给药品');break;
    case 'p2-hallWard':sceneTo('recoveryWard','ward_revisit',o.supplyUsed?'要不看看电脑有什么？':'出门寻找药品');break;
    case 'p2-hallForward':sceneTo('recoveryHall2','hall_revisit2',o.supplyUsed?'要不看看电脑有什么？':'寻找补给药品');break;
    case 'p2-hallBack':sceneTo('recoveryHall','hall_revisit1',o.supplyUsed?'要不看看电脑有什么？':'寻找补给药品');break;
    case 'p2-accidentNotice':openOfficeDocument('accidentNotice');break;
    case 'p2-hallOffice':sceneTo('office','office_explore',o.supplyUsed?'要不看看电脑有什么？':'寻找补给药品');enqueue('','办公室没有人。台灯还亮着。');break;
    case 'p2-officeExit':sceneTo('recoveryHall2','hall_revisit2',o.supplyUsed?'要不看看电脑有什么？':'寻找补给药品');break;
    case 'p2-ledgerMoved':openOfficeDocument('ledger');break;
    case 'p2-key':if(o.ledgerMoved&&!o.keyTaken){o.keyTaken=true;setOfficeDrawer(o,null);state.inventory.push({id:'officeKey',name:'中层抽屉钥匙',quantity:1});state.objective='使用钥匙打开中层抽屉';render();showInventoryNotice('中层抽屉钥匙已放入背包。点击中层抽屉即可使用。','officeKey');enqueue('','钥匙很轻，齿口的磨损像是来自中层抽屉。')}break;
    case 'p2-drawerTop':setOfficeDrawer(o,'top');enqueue('',o.topOpen?'上层抽屉什么都没有。':'上层抽屉合上了。');render();break;
    case 'p2-drawerBottom':setOfficeDrawer(o,'bottom');enqueue('',o.bottomOpen?'下层抽屉里有一份薄薄的病例。':'下层抽屉合上了。');render();break;
    case 'p2-drawerMiddle':if(!o.middleUnlocked){if(o.selectedItem==='officeKey'||state.inventory.some(item=>item.id==='officeKey')){o.middleUnlocked=true;setOfficeDrawer(o,'middle');o.selectedItem=null;state.inventory=state.inventory.filter(item=>item.id!=='officeKey');state.objective='取出中层抽屉里的补给药品';enqueue('','钥匙转动了一圈，随后留在了锁孔里。中层抽屉松开了。')}else enqueue('','中层抽屉上了锁。锁孔边缘有反复试钥匙留下的划痕。')}else setOfficeDrawer(o,'middle');render();break;
    case 'p2-supply':if(!o.supplyTaken){o.supplyTaken=true;state.inventory.push({id:'supply',name:Phase2Rules.supplyName(state.pill),quantity:1});state.objective='打开背包，点击补给药品使用';render();showInventoryNotice('补给药品已放入背包。点击物品格即可使用，也可以拖向身体。','supply');enqueue('','包装没有颜色标记，背面的小图示指向手臂。')}break;
    case 'p2-medRecord':openOfficeDocument('medRecord');o.recordRead=true;break;
    case 'p2-shelf':openOfficeDocument('shelf');break;
    case 'p2-womanCase':openOfficeDocument('womanCase');break;
    case 'p2-pen':o.penOpen=!o.penOpen;render();enqueue('',o.penOpen?'文具盒里有铅笔、尺子和一枚回形针。':'文具盒扣上了。');break;
    case 'p2-lamp':o.lampOn=!o.lampOn;render();flashOfficeLamp();tone(o.lampOn?260:130,.12);break;
    case 'p2-computer':enterComputer();break;
  }
  persist();
}
function useSupply(){const o=state.office;if(o.supplyUsed)return;o.supplyUsed=true;state.inventory=state.inventory.filter(i=>i.id!=='supply');const stats=Phase2Rules.applySupply(state,state.pill);state.stamina=stats.stamina;state.sanity=stats.sanity;resolveCriticalCountdownIfSafe();state.objective='要不看看电脑有什么？';closeAll();render();flashStatusReveal();enqueue('',state.pill==='red'?'雾化器发出轻响。周围的声音重新贴合在一起。':'贴片贴上手臂。沉重感缓慢散去。');checkpoint('办公室补给')}
function flashOfficeLamp(){const layer=$('lampFlash');if(!layer)return;layer.classList.remove('playing');void layer.offsetWidth;layer.classList.add('playing')}
const clueNotes={'医生资料':'RUM，安岚医院精神科，STAFF ID: 04721。其他记录仍是？？？。','成年男性病例':'一名 35 岁男性的病例：幻觉、梦样状态、短时谵妄，意识清晰度正常。','女性心脏病病例':'一份信息残缺的女性心脏病转介记录。','走廊事故说明':'夜间照明曾短时中断，详细记录仍是？？？。','书页圈注 0041':'Oneiroid State 第 14 页被圈出的数字：0041。','药物使用记录':'保管位置：办公室中层抽屉\n补给品：体力补给贴\n用途：短时缓解当前低落状态\n领用签名：RUM\nSTAFF ID: 04721\n关联患者：0417','电脑已解锁':'RUM 的工作终端已经解锁，可以继续查看医疗记录与其他程序。'};
function inventoryEntries(){const items=(state.inventory||[]).map(item=>({...item,isClue:false})),clues=(state.clues||[]).map((entry,index)=>typeof entry==='string'?{id:`clue-${index}`,name:entry,quantity:1,isClue:true}:{...entry,id:entry.id||`clue-${index}`,quantity:1,isClue:true});return {items,clues,all:[...items,...clues]}}
function inventoryArtSource(item){const homeArt={travelChecklist:'assets/3d_home/travel-checklist.png',octopusCompass:'assets/3d_home/blue-ring-octopus-charm.png',blueRingCharm:'assets/3d_home/blue-ring-octopus-charm.png',waveWoodPiece:'assets/3d_home/wave-wood-piece.png',sunWoodPiece:'assets/3d_home/sun-wood-piece.png',octopusWoodPiece:'assets/3d_home/octopus-wood-piece.png',windCoat:'assets/3d_home/wool-coat.png',waterCamera:'assets/3d_home/waterproof-camera.png',fjordBrochure:'assets/3d_home/fjord-brochure.png',mint:'assets/3d_home/mint-tin.png',kitchenSnack:'assets/3d_home/kitchen-food-tray.png',blueTablets:'assets/3d_home/blue-tablets.png',stockLossFile:'assets/3d_home/stock-loss-file.png',trustPassbook:'assets/3d_home/trust-passbook.svg',stockSlip:'assets/3d_home/stock-slip.svg',marginCallNotice:'assets/3d_home/margin-call-notice.svg','chapter07-red-pill':'assets/3d_phase2/props/red-capsule.png','chapter07-blue-pill':'assets/3d_home/blue-tablets.png','chapter07-james-blue-pill':'assets/3d_home/blue-tablets.png'};if(item.image)return item.image;if(homeArt[item.id])return homeArt[item.id];if(item.isClue)return 'assets/3d_phase2/props/patient-case-file.png';if(item.id==='officeKey')return 'assets/3d_phase2/props/office-key.png';if(item.id==='redPill')return 'assets/3d_phase2/props/red-capsule.png';if(item.id==='bluePill')return 'assets/3d_phase2/props/blue-capsule.png';if(item.id==='homeMedicine')return 'assets/3d_phase2/props/home-medicine-bottle.png';return 'assets/3d_phase2/props/medical-supply-kit.png'}
function inventoryIcon(item){const kind=item.isClue?'clue':item.id||'supply';return `<img class="inventory-item-art inventory-item-art--${kind}" src="${inventoryArtSource(item)}" alt="" draggable="false">`}
function inventoryDescription(item){return item.description||((typeof HOME_ITEM_CARDS!=='undefined'&&HOME_ITEM_CARDS[item.id]?.description))||(item.isClue?clueNotes[item.name]:'')||'这件物品仍保留在随身记录中。'}
function inventoryEscape(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
function sharedInventoryMarkup(items,clues,itemAttribute,clueAttribute){const tile=(item,index,attribute)=>`<button type="button" class="shared-inventory-tile" ${attribute}="${index}" title="${inventoryEscape(item.name)}"><img src="${inventoryEscape(inventoryArtSource(item))}" alt=""><span>${inventoryEscape(item.name)}</span>${item.quantity>1?`<b>×${item.quantity}</b>`:''}</button>`;return `<section class="shared-inventory-section"><h3>随身物品</h3><div class="shared-inventory-grid">${items.length?items.map((item,index)=>tile(item,index,itemAttribute)).join(''):'<p>暂无物品</p>'}</div></section><section class="shared-inventory-section"><h3>线索记录</h3><div class="shared-inventory-grid">${clues.length?clues.map((entry,index)=>tile(typeof entry==='string'?{id:`clue-${index}`,name:entry,isClue:true}:entry,index,clueAttribute)).join(''):'<p>暂无线索</p>'}</div></section>`}
function inspectInventoryItem(item){if(modalStack.includes('inventoryModal'))closeModal();if(item.isClue&&item.name==='药物使用记录'){openOfficeDocument('medRecord');return}if(typeof showHomeItemCard==='function'&&showHomeItemCard(item))return;const text=item.isClue?(clueNotes[item.name]||'这条线索已经记录下来，仍有部分内容无法确认。'):item.id==='officeKey'?'齿口有磨损。它也许对应某个小锁孔。':item.id==='homeMedicine'?'书房里留下的药瓶。标签有些磨损。':'包装上的用法很简单，直接用于身体。';inspect(item.name,text,item.isClue?'document':item.id==='officeKey'?'key':item.id==='homeMedicine'?'homeMedicine':'supply')}
function pointInside(rect,x,y){return x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom}
function activateInventoryItem(item){if(item.isClue){inspectInventoryItem(item);return}if(item.id==='supply'){useSupply();return}if(item.id==='homeMedicine'){useHomeMedicine();return}if(item.id==='blueTablets'&&typeof useBlueTablets==='function'){useBlueTablets();return}if(item.id==='mint'&&typeof useHomeMint==='function'){useHomeMint();return}if(item.id==='kitchenSnack'&&typeof useKitchenSnack==='function'){useKitchenSnack();return}if(item.id==='octopusCompass'&&typeof useHomeCompass==='function'){useHomeCompass();return}if(item.id==='fjordBrochure'&&typeof useFjordBrochure==='function'){useFjordBrochure();return}if(item.id==='blueRingCharm'&&typeof useBlueRingCharm==='function'){useBlueRingCharm();return}inspectInventoryItem(item)}
function showInventoryNotice(text,itemId='',kind='item'){const dock=$('inventoryDock');if(!dock)return;dock.classList.remove('item-notice','clue-notice');void dock.offsetWidth;dock.classList.add(kind==='clue'?'clue-notice':'item-notice');const slot=itemId?dock.querySelector(`[data-item="${itemId}"]`):null;if(slot){slot.classList.remove('item-new');void slot.offsetWidth;slot.classList.add('item-new')}document.querySelector('.inventory-acquired-toast')?.remove();const toast=document.createElement('div');toast.className=`inventory-acquired-toast ${kind}`;toast.textContent=text;$('game').appendChild(toast);hint(text);setTimeout(()=>{dock.classList.remove('item-notice','clue-notice');slot?.classList.remove('item-new');toast.remove();if($('interactionHint').textContent===text)hint('')},3200)}
function syncClueNotice(clues){const count=clues.length;if(!Number.isInteger(state.clueNoticeCount)){state.clueNoticeCount=count;return}if(count>state.clueNoticeCount){const latest=clues[count-1];showInventoryNotice(`新线索已收录：${latest.name||latest}`,'','clue')}state.clueNoticeCount=count}
function clearInventoryDragSession(){inventoryDragSession?.cleanup?.()}
function startInventoryDrag(e,item){if(e.button!==0||!e.isPrimary)return;clearInventoryDragSession();e.preventDefault();const slot=e.currentTarget,startX=e.clientX,startY=e.clientY,pointerId=e.pointerId,ghost=document.createElement('div');ghost.className='inventory-drag-ghost';ghost.innerHTML=inventoryIcon(item);document.body.appendChild(ghost);const session={slot,pointerId,ghost,finished:false,cleanup:null};const move=ev=>{if(ev.pointerId!==pointerId)return;ghost.style.left=ev.clientX+12+'px';ghost.style.top=ev.clientY+12+'px'};const cleanup=()=>{if(inventoryDragSession!==session)return;inventoryDragSession=null;ghost.remove();slot.removeEventListener('pointermove',move);slot.removeEventListener('pointerup',finish);slot.removeEventListener('pointercancel',cancel);slot.removeEventListener('lostpointercapture',cancel);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',visibilityCancel);try{if(slot.hasPointerCapture(pointerId))slot.releasePointerCapture(pointerId)}catch(_){}};const complete=ev=>{if(session.finished||ev.pointerId!==pointerId)return;session.finished=true;const distance=Math.hypot(ev.clientX-startX,ev.clientY-startY);cleanup();if(distance<12){activateInventoryItem(item);return}if(typeof isHomeScene==='function'&&isHomeScene()){if(['waterCamera','windCoat','fjordBrochure'].includes(item.id)){const target=hotspots.querySelector('[data-id="h-suitcase"]');if(target&&pointInside(target.getBoundingClientRect(),ev.clientX,ev.clientY)){if(modalStack.includes('inventoryModal'))closeModal();homePack(item.id,item.name,item.id==='windCoat'?25:item.id==='waterCamera'?15:0);return}}if(['waveWoodPiece','sunWoodPiece','octopusWoodPiece'].includes(item.id)){const target=hotspots.querySelector('[data-id="h-compassDrawer"]');if(target&&pointInside(target.getBoundingClientRect(),ev.clientX,ev.clientY)){if(modalStack.includes('inventoryModal'))closeModal();homeInsertCompassPiece(item.id);return}}}if(item.id==='officeKey'){const target=hotspots.querySelector('[data-id="p2-drawerMiddle"]');if(target&&pointInside(target.getBoundingClientRect(),ev.clientX,ev.clientY)){state.office.selectedItem='officeKey';if(modalStack.includes('inventoryModal'))closeModal();phase2Act('p2-drawerMiddle');return}}else if(item.id==='supply'||item.id==='homeMedicine'){const stageRect=$('stage').getBoundingClientRect(),panelRect=$('inventoryModal').getBoundingClientRect();if(pointInside(stageRect,ev.clientX,ev.clientY)&&!pointInside(panelRect,ev.clientX,ev.clientY)&&ev.clientY>stageRect.top+stageRect.height*.65){if(item.id==='homeMedicine')useHomeMedicine();else useSupply();return}}hint('把物品放到合适的位置。')};const finish=ev=>complete(ev);const cancel=ev=>{if(ev&&ev.pointerId!==undefined&&ev.pointerId!==pointerId)return;session.finished=true;cleanup()};const visibilityCancel=()=>{if(document.hidden)cancel()};session.cleanup=cleanup;inventoryDragSession=session;move(e);slot.addEventListener('pointermove',move);slot.addEventListener('pointerup',finish);slot.addEventListener('pointercancel',cancel);slot.addEventListener('lostpointercapture',cancel);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',cancel);window.addEventListener('lostpointercapture',cancel);window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',visibilityCancel);try{slot.setPointerCapture(pointerId)}catch(_){} }
function bindInventorySlot(slot,item,compact=false){
  slot.dataset.item=item.id;slot.tabIndex=0;slot.setAttribute('role','button');slot.title=item.name;
  const canUseBlueTablets=item.id==='blueTablets'&&typeof isHomeScene==='function'&&isHomeScene();
  const homeUse=item.id==='travelChecklist'?`${item.name}，点击查看`:item.id==='fjordBrochure'?`${item.name}，点击查看；拖到客厅旅行箱`:item.id==='octopusCompass'||item.id==='blueRingCharm'?`${item.name}，书房时拖到画面下方双手；峡湾时点击感应异常水域`:item.id==='blueTablets'?(canUseBlueTablets?`${item.name}，点击即可服用，恢复精神`:`${item.name}，点击查看，药片保留在背包`):item.id==='kitchenSnack'?`${item.name}，点击食用；体力 +25，精神降到危险线`:['waterCamera','windCoat','fjordBrochure'].includes(item.id)?`${item.name}，拖到客厅旅行箱`:['waveWoodPiece','sunWoodPiece','octopusWoodPiece'].includes(item.id)?`${item.name}，拖到电视柜木质圆盘`:`${item.name}，拖动到场景中使用，右键检查`;
  slot.setAttribute('aria-label',item.isClue?`${item.name}，已记录线索，点击查看`:item.id==='blueTablets'?homeUse:item.id==='supply'||item.id==='homeMedicine'||item.id==='kitchenSnack'?`${item.name}，点击直接使用`:homeUse);
  slot.innerHTML=`${inventoryIcon(item)}${compact?(item.quantity>1?`<span class="quick-count">×${item.quantity}</span>`:''):`<span class="item-name">${item.name}</span><span class="item-count">×${item.quantity}</span>`}`;
  if(item.isClue)slot.addEventListener('click',()=>inspectInventoryItem(item));else slot.addEventListener('pointerdown',e=>startInventoryDrag(e,item));
  slot.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();inspectInventoryItem(item)});
  slot.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activateInventoryItem(item)}})
}
function renderInventoryGrid(container,items,minSlots,kind){const total=Math.max(minSlots,Math.ceil(items.length/4)*4),grid=document.createElement('div');grid.className=`inventory-grid ${kind}-grid`;for(let n=0;n<total;n++){const item=items[n],slot=document.createElement('div');slot.className='inventory-slot'+(item?' filled':' empty')+(item?.isClue?' clue':'');if(item)bindInventorySlot(slot,item);else slot.setAttribute('aria-hidden','true');grid.appendChild(slot)}container.appendChild(grid)}
function renderInventoryQuickbar(){const box=$('inventoryQuickbar');if(!box)return;const entries=inventoryEntries();syncClueNotice(entries.clues);box.replaceChildren();for(let n=0;n<6;n++){const item=entries.items[n],slot=document.createElement('div');slot.className='quick-slot'+(item?' filled':' empty');if(item)bindInventorySlot(slot,item,true);else slot.setAttribute('aria-hidden','true');box.appendChild(slot)}$('inventoryCount').textContent=`物 ${entries.items.length} · 线 ${entries.clues.length}`;$('inventoryButton').title=`随身物品 ${entries.items.length} 件，已记录线索 ${entries.clues.length} 条`}
function homeInventoryHint(){
  const stage=state.home?.stage,f=state.home?.fjord||{};
  if(stage==='studyRoute'){
    if(state.home?.compassGuided)return '按住书房蓝光中的保险柜，取出旅行折页。';
    if(typeof homeCompassCanIndicate==='function'&&homeCompassCanIndicate())return '按住八爪指南针，从背包拖到画面下方的双手中。';
    if(state.home?.blueTabletsUsed)return state.inventory.some(item=>item.id==='kitchenSnack')?'点击厨房小食，让指南针重新产生反应。':'前往厨房寻找小食，让指南针重新产生反应。';
    return '八爪指南针目前没有反应。'
  }
  if(stage==='brochureReady')return '在客厅将《北境峡湾》旅行折页拖进行李箱；点击它可以查看。';
  if(stage==='fjordCabin')return f.octopusSeen?'沿木屋左侧出口前往海边。':'先调整望远镜的倍率和俯角，观察海面下方。';
  if(stage==='fjordShore')return f.familyCrossed?'八爪指南针会提醒你：那条海陆分界线并不安全。':'先和 Jin 与 Barn 说话，看看他们走向哪里。';
  if(stage==='fjordDepths')return '意识正在沉入海底。';
  return '旅行清单可点击查看。将相机、羊毛外套拖到客厅旅行箱；将海浪、太阳、章鱼木片拖到电视柜木质圆盘。'
}
function renderPhase2Inventory(){const box=$('inventoryItems'),entries=inventoryEntries(),home=typeof isHomeScene==='function'&&isHomeScene();$('inventoryHelp').textContent=home?homeInventoryHint():'补给与药瓶可以点击直接使用，也可以从格子拖向身体；钥匙可直接点击中层抽屉使用。线索收纳在下方，不占物品格。';box.className='inventory-sections';box.replaceChildren();const itemSection=document.createElement('section'),itemTitle=document.createElement('h3');itemSection.className='inventory-section physical-section';itemTitle.textContent='随身物品';itemSection.appendChild(itemTitle);renderInventoryGrid(itemSection,entries.items,8,'physical');box.appendChild(itemSection);const clueSection=document.createElement('section'),clueTitle=document.createElement('h3');clueSection.className='inventory-section clue-section';clueTitle.textContent='线索记录';clueSection.appendChild(clueTitle);renderInventoryGrid(clueSection,entries.clues,4,'clue');box.appendChild(clueSection);openModal('inventoryModal')}
$('inventoryButton').onclick=renderPhase2Inventory;
function showStatus(){if(state.phase==='menu')return;$('statusDetails').innerHTML=`<div class="status-row"><span>体力</span><strong>${state.stamina} / 100</strong></div><div class="status-row"><span>精神</span><strong>${state.sanity} / 100</strong></div>`;openModal('statusModal')}
$('statusButton').onclick=showStatus;$('closeStatus').onclick=closeModal;
setInterval(()=>{if(!isPhase2Scene()||state.phase==='second_wake'||state.office?.supplyUsed||['bad_ending','phase2_complete'].includes(state.phase)||modalStack.some(x=>['pauseModal','settingsModal','saveArchiveModal'].includes(x)))return;const o=state.office;o.seconds=Math.max(0,o.seconds-1);if(o.seconds%5===0)persist();updateSurvivalDisplay();maybeSupplyHint();if(o.seconds===0)showBadEnding(Phase2Rules.timeoutEnding(o.supplyTaken,state.pill));else if(o.seconds%28===0){if(state.stamina<35)softBreath();else if(state.sanity<35)tone(165,.28)}},1000);

const shelfBooks=[
  {title:'睡眠与观察记录',subtitle:'Sleep & Observation Records',pages:[
    ['睡眠的生理结构','记录正常睡眠周期及各阶段的生理特征。'],['快速眼动睡眠','关于REM睡眠、梦境活动与眼球运动的观察。'],['非快速眼动睡眠','分析深度睡眠期间的意识活动与身体反应。'],['梦境的发生与记忆','探讨梦境形成、记忆加工及醒后遗忘现象。'],['睡眠障碍的临床表现','记录失眠、梦游、夜惊等常见睡眠异常。'],['夜间行为观察','对患者夜间言语、动作及情绪反应进行记录。'],['睡眠与意识状态','分析睡眠、清醒及意识模糊之间的关系。'],['异常梦境的持续性','记录反复出现的梦境及其对日常生活的影响。'],['睡眠剥夺实验','观察睡眠不足对注意力、判断力及感知的影响。'],['观察记录规范','统一夜间观察、访谈与临床记录的标准。']
  ]},
  {title:'临床精神病理札记',subtitle:'Clinical Psychopathology Notes · Vol. 02',pages:[
    ['精神病理学基础','对精神活动异常的基本分类及研究方法进行概述。'],['意识障碍的分类','整理意识清晰度、意识范围及意识连续性的异常。'],['思维形式障碍','记录思维迟缓、奔逸、破裂及逻辑紊乱等现象。'],['思维内容异常','关于妄想、强迫观念及异常信念的临床观察。'],['情感活动异常','分析情感淡漠、情绪不协调及情感反应异常。'],['意志与行为障碍','记录意志减退、冲动行为及行为组织异常。'],['自我意识异常','探讨人格解体、现实解体及自我认知障碍。'],['感知觉异常','整理幻觉、错觉及其他感知异常的表现。'],['病识感与判断力','研究患者对自身精神状态的认识与判断能力。'],['临床鉴别与综合判断','将不同精神病理表现结合起来进行综合分析。']
  ]},
  {title:'Oneiroid State（梦样状态）',subtitle:'Research on Oneiroid State',pages:[
    ['梦样状态概述','介绍梦样状态的基本概念、临床定义及研究历史。'],['临床表现与识别','整理梦样状态患者常见的意识、情感及行为表现。'],['梦境般的现实体验','研究患者如何将梦境般的体验与现实环境交织在一起。'],['意识活动的改变','分析意识范围、清晰度及现实定向能力的变化。'],['幻觉与场景体验','记录复杂视觉体验、听觉体验及具有连续性的场景感知。'],['时间与空间错位','探讨患者对时间流逝、空间位置及事件顺序的异常体验。'],['自我认知的改变','研究患者身份认知、主体感及自我定位的变化。'],['梦境与现实的交织','分析内部梦境体验与外部真实刺激之间的相互影响。'],['情感反应与行为表现','记录患者在梦样体验中表现出的恐惧、喜悦及行为反应。'],['记忆连续性障碍','研究患者对经历的记忆、回忆及现实事件的辨认能力。'],['临床病例分析','整理具有代表性的梦样状态病例及其病程变化。'],['鉴别诊断','与谵妄、精神病性障碍、解离状态及其他意识障碍进行鉴别。'],['病程与恢复观察','记录梦样体验的持续时间、缓解过程及恢复后的认知表现。'],['核心研究结论：现实定向与梦样体验','特别重要：梦样状态并非普通梦境，而是一种意识活动发生显著改变的病理状态。患者可能在真实环境中体验到具有梦境性质的完整场景，并将内部体验与外部现实混合。患者对自身经历的判断、记忆和现实定向可能出现明显异常。临床评估不能仅依据患者叙述的梦境内容，而必须同时观察其对真实环境的反应、意识状态及体验结束后的记忆情况。'],['后续研究方向','提出关于梦样体验、现实认知及记忆连续性的进一步研究问题。']
  ]},
  {title:'精神状态检查手册',subtitle:'Mental Status Examination Manual',pages:[
    ['检查基本原则','介绍精神状态检查的目的、流程与基本要求。'],['外表与行为观察','记录患者仪表、姿势、动作及整体行为表现。'],['意识与警觉程度','评估患者清醒程度及对周围环境的反应。'],['言语与表达','分析语速、音量、流畅度及语言组织能力。'],['情绪与情感','检查患者主观情绪及客观情感表现。'],['思维过程检查','评估思维连贯性、逻辑性与组织能力。'],['感知觉检查','识别幻觉、错觉及异常感知体验。'],['认知功能检查','评估注意力、记忆力、计算力与执行能力。'],['定向力检查','检查患者对时间、地点、人物及自身身份的认知。'],['综合评估记录','整理检查结果，形成完整的精神状态评估报告。']
  ]},
  {title:'记忆与感知',subtitle:'Memory & Perception',pages:[
    ['记忆的基本分类','介绍感觉记忆、短时记忆及长时记忆。'],['记忆的形成过程','分析信息编码、储存与提取的基本过程。'],['近期记忆与远期记忆','比较不同时间跨度下的记忆表现。'],['记忆缺失与遗忘','记录遗忘、记忆缺失及相关临床表现。'],['错误记忆与记忆重构','探讨记忆偏差、虚构及记忆内容的重构。'],['感觉与知觉的区别','分析外部刺激接收与主观知觉组织的关系。'],['感知觉错位','记录患者对真实刺激产生错误理解的现象。'],['主观体验与客观刺激','研究内部心理体验与外部环境信息之间的关系。'],['记忆与情感的联系','分析情绪状态对记忆形成及提取的影响。'],['记忆可靠性评估','探讨患者叙述与客观事件记录之间的差异。']
  ]},
  {title:'夜间值班纪事',subtitle:'Night Shift Clinical Records',pages:[
    ['夜班工作规范','记录夜间值班的基本流程及注意事项。'],['病房夜间巡视','整理患者夜间活动与睡眠情况的观察记录。'],['深夜异常言语','记录患者在夜间出现的异常言语及对话反应。'],['非自主行为观察','关于睡眠期间异常动作与行为的临床记录。'],['夜间意识变化','记录患者在夜间出现的意识状态波动。'],['重复性梦境报告','整理患者反复报告相似梦境的情况。'],['夜间情绪波动','记录恐惧、焦虑及其他情绪异常的发生情况。'],['特殊病例值班记录','汇总需要持续观察的特殊病例。'],['交接班注意事项','记录夜班与日班之间的重要信息交接。'],['未完成观察事项','留存尚未得到解释的临床现象及后续观察计划。']
  ]},
  {title:'认知错位案例',subtitle:'Cases of Cognitive Misalignment',pages:[
    ['认知错位概述','介绍认知加工与外部现实不一致的基本表现。'],['时间认知偏差','患者对事件发生时间及持续时间产生错误判断的案例。'],['空间定位异常','关于环境位置、方向及空间关系认知错误的记录。'],['人物身份误认','记录患者对熟悉人物及陌生人物产生身份混淆的情况。'],['场景熟悉感异常','研究似曾相识感与陌生感异常出现的案例。'],['事件顺序混淆','患者将不同时间发生的事件错误地联系在一起。'],['现实与想象混淆','关于内部心理体验被误认为外部真实事件的案例。'],['记忆与认知冲突','记录患者当前认知与既有记忆之间的矛盾。'],['判断偏差与行为','分析错误认知如何影响患者的实际行为。'],['典型病例综合分析','对不同认知错位案例进行比较与归纳。']
  ]},
  {title:'意识清晰度评估',subtitle:'Assessment of Consciousness',pages:[
    ['意识的基本概念','介绍意识、觉醒及认知活动之间的关系。'],['意识清晰度分级','整理从清醒到意识障碍的不同临床状态。'],['警觉程度评估','通过外界刺激反应判断患者的觉醒水平。'],['注意力与意识','分析注意力变化对意识活动的影响。'],['意识模糊状态','记录患者注意力下降、理解困难及反应迟缓等表现。'],['意识范围改变','探讨意识活动范围缩窄及异常扩展的表现。'],['意识连续性','研究意识活动中断、波动及连续性异常。'],['现实定向能力','评估患者对现实环境的辨认及定位能力。'],['意识状态动态监测','记录患者不同时间段的意识变化。'],['评估结果与临床应用','整理意识评估结果及其在临床诊断中的作用。']
  ]},
  {title:'梦境访谈方法',subtitle:'Dream Interview Techniques',pages:[
    ['梦境访谈基本原则','介绍梦境相关访谈的基本要求与注意事项。'],['建立访谈关系','通过非诱导性交流建立患者的信任感。'],['梦境内容采集','引导患者描述梦境中的人物、地点与事件。'],['时间顺序还原','帮助患者整理梦境发生的先后顺序。'],['情绪体验记录','记录梦境过程中及醒来后的情绪反应。'],['现实与梦境辨别','了解患者如何区分梦境体验与现实经历。'],['重复梦境访谈','针对反复出现的梦境开展持续性访谈。'],['记忆可靠性核查','对患者不同时间的梦境叙述进行比较。'],['非语言行为观察','记录访谈中的停顿、回避及异常情绪表现。'],['访谈报告整理','将访谈内容整理为标准化临床记录。']
  ]}
];
const shelfTitles=shelfBooks.map(book=>book.title);
function inventorySwapTargetAt(x,y,sourceSlot){const target=document.elementFromPoint(x,y)?.closest?.('.inventory-slot.filled:not(.clue)[data-item],.quick-slot.filled:not(.clue)[data-item]');return target&&target!==sourceSlot?target:null}
function swapInventoryItemPositions(sourceId,targetId){if(!sourceId||!targetId||sourceId===targetId)return false;const items=state.inventory||[],sourceIndex=items.findIndex(item=>item.id===sourceId),targetIndex=items.findIndex(item=>item.id===targetId);if(sourceIndex<0||targetIndex<0)return false;[items[sourceIndex],items[targetIndex]]=[items[targetIndex],items[sourceIndex]];persist();renderInventoryQuickbar();if(modalStack.includes('inventoryModal'))renderPhase2Inventory();hint('背包物品位置已交换。');return true}
function handleInventorySwap(e){const session=inventoryDragSession;if(!session||session.finished||e.pointerId!==session.pointerId)return;const distance=Math.hypot(e.clientX-session.startX,e.clientY-session.startY);if(distance<12)return;const target=inventorySwapTargetAt(e.clientX,e.clientY,session.slot),sourceId=session.slot.dataset.item,targetId=target?.dataset.item,items=state.inventory||[],sourceIndex=items.findIndex(item=>item.id===sourceId),targetIndex=items.findIndex(item=>item.id===targetId);if(!target||!sourceId||!targetId||sourceId===targetId||sourceIndex<0||targetIndex<0)return;e.preventDefault();e.stopImmediatePropagation();session.finished=true;session.cleanup();swapInventoryItemPositions(sourceId,targetId)}
document.addEventListener('pointerup',handleInventorySwap,true);
/* 覆盖旧拖拽实现：所有 pointer 终止路径均清理幽灵与监听器。 */
function startInventoryDrag(e,item){
  if(e.button!==0||!e.isPrimary)return;
  clearInventoryDragSession();e.preventDefault();
  const slot=e.currentTarget,startX=e.clientX,startY=e.clientY,pointerId=e.pointerId,ghost=document.createElement('div');
  ghost.className='inventory-drag-ghost';ghost.innerHTML=inventoryIcon(item);document.body.appendChild(ghost);
  const session={slot,pointerId,ghost,startX,startY,finished:false,cleanup:null};
  const move=ev=>{if(ev.pointerId!==pointerId)return;ghost.style.left=ev.clientX+12+'px';ghost.style.top=ev.clientY+12+'px'};
  const cleanup=()=>{if(inventoryDragSession!==session)return;inventoryDragSession=null;ghost.remove();slot.removeEventListener('pointermove',move);slot.removeEventListener('pointerup',finish);slot.removeEventListener('pointercancel',cancel);slot.removeEventListener('lostpointercapture',cancel);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',visibilityCancel);try{if(slot.hasPointerCapture(pointerId))slot.releasePointerCapture(pointerId)}catch(_){}};
  const homeDrop=ev=>{if(typeof isHomeScene!=='function'||!isHomeScene())return false;if(item.id==='octopusCompass'&&state.scene==='study'&&state.home?.stage==='studyRoute'){const stageRect=$('stage').getBoundingClientRect(),hands=document.querySelector('.home-james-hands>img:not(.home-held-compass)')?.getBoundingClientRect(),pad=hands?Math.max(22,hands.height*.12):0,onHands=hands&&ev.clientX>=hands.left-pad&&ev.clientX<=hands.right+pad&&ev.clientY>=hands.top-pad&&ev.clientY<=hands.bottom+pad||ev.clientY>stageRect.top+stageRect.height*.62;if(onHands){if(modalStack.includes('inventoryModal'))closeModal();useHomeCompass(true);return true}hint('将八爪指南针拖到画面下方的双手中。');return true}if(['waterCamera','windCoat','fjordBrochure'].includes(item.id)){const target=hotspots.querySelector('[data-id="h-suitcase"]'),rect=target?.getBoundingClientRect(),pad=rect?Math.max(42,rect.width*.35):0,onCase=rect&&ev.clientX>=rect.left-pad&&ev.clientX<=rect.right+pad&&ev.clientY>=rect.top-pad&&ev.clientY<=rect.bottom+pad;if(onCase){if(modalStack.includes('inventoryModal'))closeModal();homePack(item.id,item.name,item.id==='windCoat'?25:item.id==='waterCamera'?15:0);return true}if(typeof homePackingDragHint==='function')homePackingDragHint()}if(['waveWoodPiece','sunWoodPiece','octopusWoodPiece'].includes(item.id)){const disc=document.querySelector('#homeChoice.home-choice--disc .home-puzzle-disc'),drawer=hotspots.querySelector('[data-id="h-compassDrawer"]'),onDisc=disc&&pointInside(disc.getBoundingClientRect(),ev.clientX,ev.clientY),onDrawer=drawer&&pointInside(drawer.getBoundingClientRect(),ev.clientX,ev.clientY);if(onDisc||onDrawer){if(modalStack.includes('inventoryModal'))closeModal();homeInsertCompassPiece(item.id);return true}}return false};
  const complete=ev=>{if(session.finished||ev.pointerId!==pointerId)return;session.finished=true;const distance=Math.hypot(ev.clientX-startX,ev.clientY-startY);cleanup();if(distance<12){activateInventoryItem(item);return}if(homeDrop(ev))return;if(item.id==='officeKey'){const target=hotspots.querySelector('[data-id="p2-drawerMiddle"]');if(target&&pointInside(target.getBoundingClientRect(),ev.clientX,ev.clientY)){state.office.selectedItem='officeKey';if(modalStack.includes('inventoryModal'))closeModal();phase2Act('p2-drawerMiddle');return}}else if(item.id==='supply'||item.id==='homeMedicine'||item.id==='blueTablets'){const stageRect=$('stage').getBoundingClientRect(),panelRect=$('inventoryModal').getBoundingClientRect();if(pointInside(stageRect,ev.clientX,ev.clientY)&&!pointInside(panelRect,ev.clientX,ev.clientY)&&ev.clientY>stageRect.top+stageRect.height*.65){if(item.id==='homeMedicine')useHomeMedicine();else if(item.id==='blueTablets')useBlueTablets();else useSupply();return}}hint('把物品放到合适的位置。')};
  const finish=ev=>complete(ev),cancel=ev=>{if(ev&&ev.pointerId!==undefined&&ev.pointerId!==pointerId)return;session.finished=true;cleanup()},visibilityCancel=()=>{if(document.hidden)cancel()};
  session.cleanup=cleanup;inventoryDragSession=session;move(e);slot.addEventListener('pointermove',move);slot.addEventListener('pointerup',finish);slot.addEventListener('pointercancel',cancel);slot.addEventListener('lostpointercapture',cancel);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',cancel);window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',visibilityCancel);try{slot.setPointerCapture(pointerId)}catch(_){}
}
function openOfficeDocument(kind){officeDocKind=kind;if(kind!=='book')officeDocPage=1;if(kind==='ledger'&&!state.office.ledgerRead){state.office.ledgerRead=true;render();persist()}if(kind==='womanCase'&&!state.clues.includes('女性心脏病病例')){state.clues.push('女性心脏病病例');persist()}if(kind==='accidentNotice'&&!state.clues.includes('走廊事故说明')){state.clues.push('走廊事故说明');persist()}if(kind==='medRecord'&&!state.clues.includes('药物使用记录')){state.clues.push('药物使用记录');showInventoryNotice('新线索已收录：药物使用记录','','clue');persist()}renderInventoryQuickbar();renderOfficeDocument();openModal('officeDocumentModal')}
function renderOfficeDocument(){
  const title=$('officeDocumentTitle'),body=$('officeDocumentBody'),controls=$('officeDocumentControls');controls.replaceChildren();
  if(officeDocKind==='ledger'){
    title.textContent='预约登记簿';body.innerHTML=`<h3>预约登记簿</h3><div class="record-line">03 月 12 日　睡眠情况复查　姓名：？？？</div><div class="record-line">03 月 14 日　梦样状态 · 首次接诊　姓名：？？？</div><div class="record-line">03 月 18 日　阶段观察　姓名：？？？</div>${state.office.ledgerMoved?'':'<p class="quiet">登记簿的一角没有贴紧桌面，下面好像压着什么。</p>'}`;
  }else if(officeDocKind==='shelf'){
    title.textContent='书架 · 精神科资料';body.innerHTML='<h3>书架目录</h3>'+shelfBooks.map((book,i)=>`<button class="shelf-book" data-book="${i+1}">${String(i+1).padStart(2,'0')}　${book.title}<small>${book.subtitle}</small></button>`).join('');body.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{officeDocKind='book';officeDocPage=1;state.office.bookNumber=Number(b.dataset.book);renderOfficeDocument()});
  }else if(officeDocKind==='book'){
    const requested=Number(state.office.bookNumber)||3,n=Math.min(shelfBooks.length,Math.max(1,requested)),book=shelfBooks[n-1];
    officeDocPage=Math.min(book.pages.length,Math.max(1,officeDocPage));
    const [chapter,description]=book.pages[officeDocPage-1],special=n===3&&officeDocPage===14;
    title.textContent=`书架 ${String(n).padStart(2,'0')} · ${book.title}`;
    body.innerHTML=`<h3>${book.subtitle}</h3><h4>第 ${officeDocPage} 页 · ${chapter}</h4><p>${description}</p>${special?'<div class="circled-code">0041</div>':''}`;
    if(special&&!state.clues.includes('书页圈注 0041')){state.clues.push('书页圈注 0041');renderInventoryQuickbar();persist()}
    const prev=document.createElement('button');prev.textContent='上一页';prev.disabled=officeDocPage<=1;prev.onclick=()=>{officeDocPage--;renderOfficeDocument()};
    const input=document.createElement('input');input.type='number';input.min='1';input.max=String(book.pages.length);input.value=officeDocPage;input.setAttribute('aria-label','页码');input.onchange=()=>{officeDocPage=Math.min(book.pages.length,Math.max(1,Number(input.value)||1));renderOfficeDocument()};
    const next=document.createElement('button');next.textContent='下一页';next.disabled=officeDocPage>=book.pages.length;next.onclick=()=>{officeDocPage++;renderOfficeDocument()};controls.append(prev,input,next);
  }else if(officeDocKind==='medRecord'){
    title.textContent='药物使用记录';body.innerHTML='<h3>药物使用记录</h3><div class="record-line">保管位置：办公室中层抽屉</div><div class="record-line">补给品：体力补给贴</div><div class="record-line">用途：短时缓解当前低落状态</div><div class="record-line">领用签名：RUM</div><div class="record-line">STAFF ID: 04721</div><div class="record-line">关联患者：0417</div>';
  }else if(officeDocKind==='womanCase'){
    title.textContent='下层抽屉 · 病例';body.innerHTML=`<h3>门诊转介记录</h3><div class="record-line">姓名：？？？　性别：女</div><div class="record-line">接诊日期：？？？</div><div class="record-line">诊断摘要：心脏病。近期有急性发作记录。</div><p class="quiet">后半页缺失。</p>`;
  }else if(officeDocKind==='accidentNotice'){
    title.textContent='走廊 · 事故说明';body.innerHTML=`<h3>事故说明</h3><div class="record-line">地点：精神科走廊</div><div class="record-line">情况：夜间照明短时中断。</div><div class="record-line">处理：通道已恢复使用。</div><div class="record-line">详细记录：？？？</div>`;
  }
}
$('closeOfficeDocument').onclick=closeModal;
