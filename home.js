/* 家庭住宅章节：始终保持第一人称，独立保存各房间物件状态。 */
const HOME_ROOMS=['study','homeHall','living','kitchen','dining','childRoom','fjordCabin','fjordShore','fjordDepths'];
const HOME_DANGER_SECONDS=210;
const HOME_DOCUMENT_CLUE_IDS=new Set(['marginCallNotice','stockSlip','trustPassbook']);
const HOME_3D_ROOT='assets/3d_home/';
const HOME_3D_ASSETS={study:'study-base.png',homeHall:'hall-base.png',living:'living-base.png',kitchen:'kitchen-base.png',dining:'dining-base.png',diningCorrupted:'dining-corrupted.png',childRoom:'child-room-base.png',fjordCabin:'fjord-cabin-base.png',fjordShore:'fjord-shore-base.png',fjordDepths:'fjord-depths-base.png'};
let HOME_LAST_GOOD_PLATE='';
let homeDrag=null,homeHoldTimer=0,homeIntroTimer=0,homePressureTimer=0,homePackingGuideTimer=0,homeFjordTimer=0,homeOctopusFinishTimer=0,homeSafeFoodHintTimer=0;
/* 家庭章节的新叙事状态。旧存档缺失字段时由 ensureHome 自动补齐。 */
function defaultFjord(){return {stage:'locked',scopeZoom:1,scopeTilt:0,octopusSeen:false,familyCrossed:false,fell:false,charmAwakened:false,charmHinted:false,depthObserved:false,depthResonated:false}}
function defaultHome(){return {seen:{},stage:'arrival',choice:null,puzzle:null,woodPiecePhoto:false,woodPieceCase:false,woodPieceOctopus:false,compassInserted:[],sonCalled:false,homeworkDone:false,packingList:false,photoObserved:false,calendarObserved:false,weatherObserved:false,caseObserved:false,cameraTaken:false,cameraDrawerUnlocked:false,octopusGameWon:false,octopusPowerJammed:false,coatTaken:false,compassPieces:0,compassTaken:false,compassGuided:false,caseItems:[],mintTaken:false,mintCollected:false,foodCollected:false,foodEaten:false,snackAfterBlueTablets:false,packingDropMisses:0,packingHinted:false,mealPrompted:false,mealDone:false,safeNormalClicks:0,safeFoodHintShown:false,dangerActive:false,dangerSeconds:HOME_DANGER_SECONDS,confused:false,route:'',folderTaken:false,safeOpened:false,safePhased:false,wallCrossed:false,folderOpen:false,notebookOpen:false,papersMoved:false,curtainOpen:false,lampOn:true,cupLifted:false,sinkOn:false,potOpen:false,calculatorCount:0,computerObserved:false,stockFileTaken:false,trustPassbookFound:false,stockSlipFound:false,marginNoticeFound:false,blueTabletsTaken:false,blueTabletsUsed:false,medicineDrawerUnlocked:false,fjord:defaultFjord()}}
function ensureHome(){const defaults=defaultHome(),old=state.home||{};state.home={...defaults,...old,seen:{...(old.seen||{})},fjord:{...defaults.fjord,...(old.fjord||{})}};if(Array.isArray(state.inventory)){const legacy=state.inventory.find(item=>item.id==='blueRingCharm'),compass=state.inventory.find(item=>item.id==='octopusCompass');if(legacy&&compass)state.inventory=state.inventory.filter(item=>item.id!=='blueRingCharm');else if(legacy){legacy.id='octopusCompass';legacy.name='八爪指南针';legacy.description='一个古朴的指南针，黄铜表壳的链尾挂着一只蓝环章鱼。似乎能带给精神不稳定者某种奇妙的指引。（拖到手中使用吧）';}const legacyDocuments=state.inventory.filter(item=>HOME_DOCUMENT_CLUE_IDS.has(item.id));for(const item of legacyDocuments)homeAddClue(item.id,item.name,item.description,false,false);if(legacyDocuments.length)state.inventory=state.inventory.filter(item=>!HOME_DOCUMENT_CLUE_IDS.has(item.id));if(state.inventory.some(item=>item.id==='octopusCompass'))state.home.compassTaken=true}if(state.home.marginNoticeFound)homeAddClue('marginCallNotice','保证金追加通知单',HOME_ITEM_CARDS.marginCallNotice.description,false,false);if(state.home.stockSlipFound)homeAddClue('stockSlip','证券成交交割单',HOME_ITEM_CARDS.stockSlip.description,false,false);if(state.home.trustPassbookFound)homeAddClue('trustPassbook','Barn 的教育信托存折',HOME_ITEM_CARDS.trustPassbook.description,false,false);if(!Array.isArray(state.home.compassInserted))state.home.compassInserted=[];if(state.home.puzzle?.type==='compass')state.home.puzzle={type:'compass'};if(state.home.mintTaken||state.inventory?.some(item=>item.id==='mint'))state.home.mintCollected=true;if(state.home.foodEaten)state.home.foodCollected=true;if(state.home.wallCrossed&&state.home.route==='confused')state.home.safePhased=true;if(state.home.folderTaken&&state.home.stage==='studyRoute')state.home.stage='brochureReady';if(state.home.folderTaken&&state.home.stage==='ending')state.home.stage='brochureReady';if(state.home.stage==='fjordTransition'){state.home.stage='fjordCabin';state.home.fjord.stage='cabin';state.scene='fjordCabin';state.phase='fjord_cabin';state.objective=homeObjective()}if(state.home.stage==='fjordFalling'){state.home.stage='fjordDepths';state.home.fjord.stage='depths';state.scene='fjordDepths';state.phase='fjord_depths';state.objective=homeObjective()}}
/* 所有家庭章节的可携带物品共用同一张“物品卡”，避免背包里只出现泛用说明。 */
const HOME_ITEM_CARDS=Object.freeze({
  travelChecklist:{name:'《旅行物品清单》',art:'assets/3d_home/travel-checklist.png',description:'Jin 用蓝笔列下北境峡湾之行需要准备的物品清单：\n• Barn 的防水相机\n• 八爪指南针（请随身携带）\n• 厚羊毛防风外套\n• 《北境峡湾》旅行折页'},
  waterCamera:{name:'Barn 的防水相机',art:'assets/3d_home/waterproof-camera.png',description:'Barn 想把北境峡湾的海面和科考船都拍下来。\n\n请把相机放入行李箱吧。'},
  windCoat:{name:'厚羊毛防风外套',art:'assets/3d_home/wool-coat.png',description:'厚实、带着一点樟脑味的羊毛外套。搬动它会消耗体力。\n\n将它从背包拖到客厅中央的旅行箱。'},
  waveWoodPiece:{name:'海浪木片',art:'assets/3d_home/wave-wood-piece.png',description:'刻着海浪纹路的木质嵌片。好像是某个机关的缺失部分。'},
  sunWoodPiece:{name:'太阳木片',art:'assets/3d_home/sun-wood-piece.png',description:'刻着太阳射线的木质嵌片。好像是某个机关的缺失部分。'},
  octopusWoodPiece:{name:'章鱼木片',art:'assets/3d_home/octopus-wood-piece.png',description:'刻着八条触手的木质嵌片。好像是某个机关的缺失部分。'},
  octopusCompass:{name:'八爪指南针',art:'assets/3d_home/blue-ring-octopus-charm.png',description:'一个古朴的指南针，黄铜表壳的链尾挂着一只蓝环章鱼。似乎能带给精神不稳定者某种奇妙的指引。（拖到手中使用吧）'},
  fjordBrochure:{name:'《北境峡湾》旅行折页',art:'assets/3d_home/fjord-brochure.png',description:'折页正面是海湾、渡船与峡湾航线。背面的出发日期被黑色重影油墨覆盖。找到客厅旅行箱后，把折页也放进去。'},
  mint:{name:'薄荷糖',art:'assets/3d_home/mint-tin.png',description:'备用回神道具。点击使用，会恢复部分精神状态。'},
  kitchenSnack:{name:'厨房小食',art:'assets/3d_home/kitchen-food-tray.png',description:'一份甜蜜的美食。似乎会让你更有力气，但好像暗藏风险。'},
  blueTablets:{name:'蓝色镇静片',art:'assets/3d_home/blue-tablets.png',description:'书房上锁抽屉里的蓝色镇静片，仅有一片。能恢复精神，也可以留待之后。'},
  stockLossFile:{name:'证券账户结算单',art:'assets/3d_home/stock-loss-file.png',description:'James H. 的融资账户结算单。\n\n09·14 / 19:42：保证金警报触发；当日净值 -68%；未接来电 3 通。\n\n红绿数字在纸面上像还没有停下来。'},
  trustPassbook:{name:'Barn 的教育信托存折',art:'assets/3d_home/trust-passbook.svg',description:'一本贴着“卑尔根海洋生物学院学费”标签的存折。账户余额似乎不太对劲。生成的对应物品图上，本该攒满的账户余额已经归零，所有钱都被转进了证券账户。'},
  stockSlip:{name:'证券成交交割单',art:'assets/3d_home/stock-slip.svg',description:'相框里装着一张股票成交交割单。正面记录了 2018 年 09 月 14 日的交易；背面写着“第一笔盈利！给 Jin 买项链。”'},
  marginCallNotice:{name:'保证金追加通知单',art:'assets/3d_home/margin-call-notice.svg',description:'证券账户因杠杆亏损跌破维持担保比例，已触发强制平仓预警。需要在当日 19:42 前补足差额。'},
  blueRingCharm:{name:'八爪指南针',art:'assets/3d_home/blue-ring-octopus-charm.png',description:'旧存档兼容项；加载后会合并为唯一的八爪指南针。'}
});
function homeItemCardData(item){if(!item)return null;const card=HOME_ITEM_CARDS[item.id];return card?{...card,name:item.name||card.name}:null}
function showHomeItemCard(item,acquired=false){const card=homeItemCardData(item);if(!card)return false;inspect(acquired?'获得：'+card.name:card.name,card.description,'document');$('inspectArt').innerHTML=`<div class="home-item-card-art"><img src="${card.art}" alt="${card.name}"></div>`;return true}
function homeAddClue(id,name,description,present=true,announce=true){state.clues??=[];if(state.clues.some(clue=>(typeof clue==='string'?clue===name:clue?.id===id||clue?.name===name)))return false;const clue={id,name,description};state.clues.push(clue);if(announce)showInventoryNotice(`新线索已收录：${name}`,'','clue');if(present)setTimeout(()=>{if(isHomeScene()&&state.clues.includes(clue))showHomeItemCard(clue,true)},0);return true}
function showHomeCalendar(){inspect('家庭挂历','红笔重圈：09 月 14 日 —— “幸运日”。\n\n蓝笔勾画：10 月 02 日 —— “全家出发：北境峡湾！”。\n\n两个日期都被写得格外用力。','document');$('inspectArt').innerHTML='<div class="home-item-card-art home-item-card-art--calendar"><img src="assets/3d_home/family-calendar.png" alt="家庭挂历，09 月 14 日被红圈标注，10 月 02 日被蓝圈标注"></div>'}
function homeTakeKitchenSnack(){const h=state.home;if(h.foodCollected)return;h.foodCollected=true;const existing=state.inventory.find(entry=>entry.id==='kitchenSnack');if(existing){existing.quantity=(existing.quantity||1)+1;showInventoryNotice('厨房小食 已放入背包。','kitchenSnack');setTimeout(()=>{if(isHomeScene())showHomeItemCard(existing,true)},0)}else homeAddItem('kitchenSnack','厨房小食','一份甜蜜的美食。似乎会让你更有力气，但好像暗藏风险。',true);enqueue('','将一份甜蜜的小食收进背包。要不要现在吃，之后再决定。');render();persist()}
function useKitchenSnack(){const h=state.home,item=state.inventory.find(entry=>entry.id==='kitchenSnack');if(!item)return;h.foodCollected=true;h.foodEaten=true;if(h.blueTabletsUsed)h.snackAfterBlueTablets=true;if((item.quantity||1)>1)item.quantity--;else state.inventory=state.inventory.filter(entry=>entry!==item);state.stamina=Math.min(100,state.stamina+25);state.sanity=14;closeAll();syncHomeDanger(true);state.objective=homeObjective();render();persist();flashStatusReveal();enqueue('','一份甜蜜的美食。似乎会让你更有力气，但好像暗藏风险。');}
function isHomeScene(){return state.chapter===3&&state.phase!=='menu'}
function homeAtDanger(){return state.stamina<CRITICAL_STATUS_THRESHOLD||state.sanity<CRITICAL_STATUS_THRESHOLD}
function homeCompassCanIndicate(){return state.sanity<CRITICAL_STATUS_THRESHOLD&&(!state.home?.blueTabletsUsed||state.home.snackAfterBlueTablets)}
function homeDangerLabel(){return state.stamina<CRITICAL_STATUS_THRESHOLD&&state.sanity<CRITICAL_STATUS_THRESHOLD?'体力值与精神值':state.stamina<CRITICAL_STATUS_THRESHOLD?'体力值':state.sanity<CRITICAL_STATUS_THRESHOLD?'精神值':'危险状态'}
function syncHomeDanger(announce=true){const h=state.home;if(!h)return false;const wasActive=!!h.dangerActive;if(typeof syncCriticalCountdown==='function')syncCriticalCountdown();const active=Number.isFinite(state.criticalCountdownSeconds);h.dangerActive=active;h.dangerSeconds=active?state.criticalCountdownSeconds:HOME_DANGER_SECONDS;if(active&&!wasActive){if(announce)enqueue('',homeDangerLabel()+'进入危险值。3:30 内将任一数值恢复到安全线，否则会失去意识。');flashStatusReveal();const stage=$('stage');stage.classList.remove('home-danger-hit');void stage.offsetWidth;stage.classList.add('home-danger-hit');setTimeout(()=>stage.classList.remove('home-danger-hit'),1050)}return active}
function enterHome(){
  if(transitioning)return;transitioning=true;clearDialog();closeAll();
  $('computerScreen').classList.add('hidden');$('stage').classList.remove('hidden');$('fadeLayer').style.transition='opacity .65s';$('fadeLayer').classList.add('active');
  state.chapter=3;state.scene='study';state.phase='home_arrival';state.objective='前往客厅，看看 Jin 在忙什么';state.home=defaultHome();
  $('stage').classList.remove('body-dismissed','initial-body','looking-down');$('stage').style.setProperty('--look-x','0px');$('stage').style.setProperty('--look-y','0px');$('stage').style.setProperty('--look-scale','1.16');cameraZoom=0;
  render();$('stage').classList.add('home-intro-body');checkpoint('家庭书房');
  homeIntroTimer=setTimeout(()=>{if(state.chapter!==3)return;$('fadeLayer').classList.remove('active');transitioning=false;enqueue('','电脑的蓝光熄灭了。抬手时，无名指上的婚戒映出一道温暖的光。');enqueue('','书桌上的灯还亮着。客厅传来衣物摩擦的轻响。')},740);
  setTimeout(()=>{if(state.chapter===3)$('stage').classList.remove('home-intro-body')},2400);
}
function homeObjective(){const h=state.home;
  if(h.stage==='packing'&&h.mealDone)return '继续收拾行李';
  if(h.stage==='studyRoute')return h.compassGuided?'按住蓝光中的保险柜，取出《北境峡湾》旅行折页':'书房好像还有物品没有取得';
  if(h.stage==='arrival')return '前往客厅，看看 Jin 在忙什么';
  if(h.stage==='callBarn')return '去儿童房……';
  if(h.stage==='homework')return '查看 Barn 书桌上的作业本';
  if(h.stage==='returnJin')return '回到客厅，找 Jin 领取旅行物品清单';
  if(h.stage==='packing')return '按旅行清单找齐物品并放入客厅旅行箱';
  if(h.stage==='meal')return state.stamina<CRITICAL_STATUS_THRESHOLD?'前往餐厅，先吃牛排':'前往餐厅，和家人一起吃晚餐';
  if(h.stage==='brochureReady')return '把《北境峡湾》旅行折页放进客厅旅行箱';
  if(h.stage==='fjordTransition')return '……';
  if(h.stage==='fjordCabin')return h.fjord?.octopusSeen?'离开木屋，前往海边':'调整望远镜的倍率与角度，观察海面下方';
  if(h.stage==='fjordShore')return h.fjord?.familyCrossed?'跟上 Jin 和 Barn 吧':'看看 Jin 和 Barn 在海边做什么';
  if(h.stage==='fjordFalling')return '……';
  if(h.stage==='fjordDepths')return h.fjord?.depthResonated?'深海的回声仍在耳边':h.fjord?.depthObserved?'打开背包，使用八爪指南针':'看向更深的海沟';
  return '在家中走走';
}
function homeMove(scene){if(!HOME_ROOMS.includes(scene)||transitioning)return;if(state.scene==='study'&&scene!=='study')state.home.cupLifted=false;playFootsteps();sceneTo(scene,state.home.confused?'home_confused':'home_explore',homeObjective())}
function fjordFallbackSVG(scene){if(scene==='fjordDepths')return svg('<rect width="1280" height="720" fill="#173b48"/><path d="M0 0h1280v150H0z" fill="#77abb5" opacity=".35"/><path d="M0 720 330 420l220 300m730 0L980 400l-220 320" fill="#122c39"/><circle cx="630" cy="400" r="8" fill="#c6e5de" opacity=".5"/>');if(scene==='fjordShore')return svg('<rect width="1280" height="720" fill="#abc4be"/><path d="M0 415h1280v305H0z" fill="#87a46e"/><path d="M0 370h1280v180H0z" fill="#4f8990" opacity=".8"/><path d="M0 552h1280" stroke="#e4d7a8" stroke-width="4"/>');return svg('<rect width="1280" height="720" fill="#6b402d"/><path d="M0 90h1280v395H0z" fill="#69969b"/><path d="M0 505h1280v215H0z" fill="#754d34"/><circle cx="1010" cy="390" r="96" fill="#b98e4a" stroke="#51341f" stroke-width="16"/>')}
function homeSceneSVG(){
  const h=state.home;let art;
  switch(state.scene){
    case 'study':art=homeStudySVG(h);break;
    case 'homeHall':art=homeHallSVG(h);break;
    case 'living':art=homeLivingSVG(h);break;
    case 'kitchen':art=homeKitchenSVG(h);break;
    case 'dining':art=homeDiningSVG(h);break;
    case 'childRoom':art=homeChildRoomSVG(h);break;
    case 'fjordCabin':case 'fjordShore':case 'fjordDepths':art=fjordFallbackSVG(state.scene);break;
    default:art=homeStudySVG(h);
  }
  const sideDoor=['living','dining'].includes(state.scene)?houseDoor(30,175,175,354,true):state.scene==='kitchen'?houseDoor(375,153,158,302,true):'';
  const anchor={living:'<path d="M78 379',kitchen:'<path d="M37 284',dining:'<path d="M89 363'}[state.scene];
  if(sideDoor&&anchor)art=art.replace(anchor,sideDoor+anchor);
  if(state.scene==='study'&&h.cupLifted){const start=art.indexOf('<ellipse cx="692" cy="575"'),end=art.indexOf('<path d="M311 318',start);if(start>=0&&end>start)art=art.slice(0,start)+art.slice(end)}
  if(state.scene==='kitchen'&&(h.sinkOn||h.potOpen)){
    const sink=h.sinkOn?'<path d="M231 300q-5 31 0 66" fill="none" stroke="#c4d3c4" opacity=".74" stroke-width="7"/>':'';
    const steam=h.potOpen?'<path d="M865 371q-18-22 4-43m25 46q-15-28 6-48" fill="none" stroke="#e7d8bb" opacity=".65" stroke-width="5"/>':'';
    art=art.replace('</svg>',sink+steam+'</svg>');
  }
  if(state.scene==='childRoom')art=art.replace(homeChildFigure(754,296,.94),homeChildGaming());
  return art
}
function homeThreeDCharacter(scene){const h=state.home||{};if(scene==='living'&&h.stage!=='studyRoute'&&!h.confused)return '<img class="home-3d-character home-3d-jin" src="assets/3d_home/jin-folding.png" alt="" draggable="false">';if(scene==='childRoom'&&!h.homeworkDone)return '<img class="home-3d-character home-3d-barn" src="assets/3d_home/barn-gaming.png" alt="" draggable="false">';if(scene==='fjordShore')return '<img class="home-3d-character fjord-family'+(h.fjord?.familyCrossed?' is-crossed':'')+'" src="assets/3d_home/fjord-jin-barn-shore.png" alt="Jin 与 Barn 在海边" draggable="false">';return ''}
function homeSuitcaseItems(h){if(!h?.caseItems?.length)return '';const art={waterCamera:'waterproof-camera.png',windCoat:'wool-coat.png',fjordBrochure:'fjord-brochure.png'};return `<div class="home-suitcase-items" aria-hidden="true">${h.caseItems.map(id=>art[id]?`<img src="${HOME_3D_ROOT+art[id]}" alt="" draggable="false">`:'').join('')}</div>`}
function homeStudyEvidenceProps(h){return `<div class="home-study-evidence" aria-hidden="true">${!h.trustPassbookFound?'<img class="home-evidence-passbook" src="assets/3d_home/trust-passbook.svg" alt="">':''}<div class="home-evidence-frame"><img src="assets/3d_home/stock-slip.svg" alt=""></div><div class="home-evidence-wall">${h.marginNoticeFound?'<img class="home-evidence-exposed" src="assets/3d_home/margin-call-notice.svg" alt="">':'<img class="home-evidence-tucked" src="assets/3d_home/margin-call-notice.svg" alt="">'}<svg viewBox="0 0 140 115"><path d="M65 6 54 28l14 13-22 19 16 14-20 34 27-17 8 14 9-31 22-17-25-12 12-26-22 14Z" fill="#243538" stroke="#b7b7a0" stroke-width="5"/><path d="M69 19 61 39l14 10-17 20 15 18 8-28 17-15-20-5 8-18Z" fill="#4c5750" stroke="#887b67" stroke-width="3"/></svg></div></div>`}
function homeSceneStateProps(scene){const h=state.home||{},f=h.fjord||{};let props='';if(scene==='living'){if(h.stage==='packing'){if(!h.woodPiecePhoto)props+='<i class="home-piece home-piece--photo" aria-hidden="true"></i>';if(!h.woodPieceCase)props+='<i class="home-piece home-piece--case" aria-hidden="true"></i>';if(!h.coatTaken)props+='<i class="home-living-coat" aria-hidden="true"></i>'}props+=homeSuitcaseItems(h)}if(scene==='childRoom'&&h.octopusPowerJammed&&!h.woodPieceOctopus)props+='<i class="home-console-blackout" aria-hidden="true"></i>';if(scene==='kitchen'&&!h.foodCollected)props+='<img class="home-kitchen-snack" src="assets/3d_home/sweet-snack.svg" alt="" draggable="false">';if(scene==='study'){props+=homeStudyEvidenceProps(h);if(h.compassGuided&&!h.folderTaken)props+='<i class="home-safe-compass-glow" aria-hidden="true"></i>';if(h.safeOpened)props+='<i class="home-safe-open" aria-hidden="true"></i>';if(h.safePhased)props+='<i class="home-safe-phase" aria-hidden="true"></i>'}if(scene==='fjordCabin')props+='<i class="fjord-telescope-halo" aria-hidden="true"></i>';if(scene==='fjordShore')props+='<i class="fjord-waterline'+(f.charmHinted?' is-hinted':'')+'" aria-hidden="true"></i>';if(scene==='fjordDepths')props+='<i class="fjord-bubbles" aria-hidden="true"></i>';return props}
function homeThreeDScene(scene,fallback){const key=scene==='dining'&&state.home?.confused?'diningCorrupted':scene,filename=HOME_3D_ASSETS[key];if(!filename)return fallback;const src=HOME_3D_ROOT+filename,underlay=HOME_LAST_GOOD_PLATE,confused=state.home?.confused?' home-3d--confused':'';return `<div class="home-3d${confused}" data-home-3d="${key}"><div class="home-3d-fallback" aria-hidden="true">${fallback}</div>${underlay?`<img class="home-3d-underlay" src="${underlay}" alt="" draggable="false">`:''}<img class="home-3d-plate" src="${src}" alt="" draggable="false">${homeThreeDCharacter(scene)}${homeSceneStateProps(scene)}<div class="home-3d-corruption" aria-hidden="true"></div><div class="home-3d-grain" aria-hidden="true"></div></div>`}
function activateHomeThreeDPlate(root){const scene=root.querySelector('.home-3d'),plate=root.querySelector('.home-3d-plate'),underlay=root.querySelector('.home-3d-underlay');if(!scene||!plate)return;let settled=false;const loaded=()=>{if(settled||!scene.isConnected)return;settled=true;HOME_LAST_GOOD_PLATE=plate.getAttribute('src')||'';scene.classList.add('is-loaded');if(underlay)setTimeout(()=>underlay.remove(),260)};const failed=()=>{if(settled||!scene.isConnected)return;settled=true;scene.classList.add('is-fallback')};plate.addEventListener('load',loaded,{once:true});plate.addEventListener('error',failed,{once:true});if(plate.complete)requestAnimationFrame(()=>plate.naturalWidth?loaded():failed())}
function renderHome(){
  ensureHome();const h=state.home,dead=state.phase==='bad_ending';
  if(h.stage==='studyRoute'&&!homeCompassCanIndicate())h.compassGuided=false;
  $('controlTutorial').classList.add('hidden');$('armGuide').classList.add('hidden');
  $('menu').classList.add('hidden');$('game').classList.remove('hidden');
  $('computerScreen').classList.add('hidden');$('stage').classList.toggle('hidden',dead);$('hud').classList.toggle('hidden',dead);$('objectivePanel').classList.toggle('hidden',dead);$('bottomBar').classList.toggle('hidden',dead);
  const dangerActive=!dead&&syncHomeDanger(true);if(!dead&&['meal','packing','studyRoute'].includes(h.stage))state.objective=homeObjective();$('survivalClock').classList.add('hidden');$('timePressure').classList.toggle('hidden',!dangerActive);
  $('stage').classList.add('home-stage');$('stage').classList.remove('second-awakening');if(!['fjordTransition','fjordFalling'].includes(h.stage))$('stage').classList.remove('fjord-brochure-read','fjord-transition','fjord-falling');$('stage').classList.toggle('low-stamina',state.stamina<30);$('stage').classList.toggle('low-sanity',h.confused||state.sanity<35);$('stage').classList.toggle('home-compass-guided',state.scene==='study'&&h.stage==='studyRoute'&&h.compassGuided&&!h.folderTaken);$('stage').classList.toggle('fjord-cabin-stage',state.scene==='fjordCabin');$('stage').classList.toggle('fjord-shore-stage',state.scene==='fjordShore');$('stage').classList.toggle('fjord-depths-stage',state.scene==='fjordDepths');
  $('pillAnimation').classList.add('hidden');$('handsLayer').innerHTML='<div class="home-james-hands" aria-hidden="true"><img src="assets/3d_home/james-wedding-hands.png" alt="" draggable="false">'+(state.scene==='study'&&h.stage==='studyRoute'&&h.compassGuided&&!h.folderTaken?'<img class="home-held-compass" src="assets/3d_home/blue-ring-octopus-charm.png" alt="" draggable="false">':'')+'</div>';$('lookBody').innerHTML=homeBody();$('lookBody').classList.remove('hidden');
  const fallbackScene=homeSceneSVG();sceneArt.innerHTML=homeThreeDScene(state.scene,fallbackScene);activateHomeThreeDPlate(sceneArt);
  if(dead)return;
  let hs='';
  if(state.scene==='study'){
    hs+=hotspot('h-studyDoor','走出书房',91,5,9,75);
    hs+=hotspot('h-studyComputer','观察显示器',43,39,17,25);
    hs+=hotspot('h-studyShelf',h.trustPassbookFound?'查看书房书架':'检查书房书架，寻找存折',3,18,27,66);
    hs+=hotspot('h-studyFrame','查看相框里的股票交割单',69,51,16,19);
    hs+=hotspot('h-studyWaveWall',h.marginNoticeFound?'放大查看缝隙外的通知单':'从蓝色墙纸裂缝中取出通知单',h.marginNoticeFound?66:73,28,h.marginNoticeFound?18:15,29);
    if(!h.blueTabletsTaken)hs+=hotspot('h-studyMedicineDrawer','查看给妻子准备的礼物',14,75,21,16);
    if(h.stage==='studyRoute')hs+=hotspot('h-studySafe',h.compassGuided?'按住蓝光中的保险柜，取出旅行折页':'观察老式保险柜',3,38,19,25,h.compassGuided?'hold':'')
  }else if(state.scene==='homeHall'){
    hs+=hotspot('h-hallStudy','书房门',0,0,18,86)+hotspot('h-hallChild','Barn 的房门',30,16,16,65)+hotspot('h-hallLiving','客厅门',55,18,20,65)+hotspot('h-hallKitchen','餐厅门',88,3,12,89);
    hs+=hotspot('h-hallLamp','看看走廊灯',43,0,14,20);
    if(h.urgent)hs+=hotspot('h-hallWall','观察书房侧面的墙',19,25,13,56,'drag');
  }else if(state.scene==='living'){
    hs+=hotspot('h-livingHall','前往走廊',85,10,6,57)+hotspot('h-livingDining','前往餐厅',92,16,8,55);
    hs+=hotspot('h-photo','查看家庭合影',18,45,10,15)+hotspot('h-calendar','查看家庭挂历',75,13,10,18)+hotspot('h-weather','听电视天气预报',61,32,17,20)+hotspot('h-suitcase','查看旅行箱',36,54,38,41);
    if(['arrival','returnJin','packing'].includes(h.stage))hs+=hotspot('h-jinLiving',h.stage==='returnJin'?'向 Jin 领取旅行物品清单':'和 Jin 交谈',1,14,27,80);
    if(h.stage==='packing'&&!h.compassTaken)hs+=hotspot('h-compassDrawer','打开电视柜底层抽屉',57,48,23,14);
    if(h.stage==='packing'&&!h.woodPiecePhoto)hs+=hotspot('h-piecePhoto','拾取相框下的海浪木片',14,45,10,15);
    if(h.stage==='packing'&&!h.woodPieceCase)hs+=hotspot('h-pieceCase','拾取旅行箱旁的太阳木片',38,70,12,15);
    if(h.stage==='packing'&&!h.coatTaken)hs+=hotspot('h-coat','取下客厅里的厚羊毛外套',22,48,20,30);
  }else if(state.scene==='kitchen'){
    hs+=hotspot('h-kitchenDining','回餐厅',87,8,13,85);
    if(!h.foodCollected)hs+=hotspot('h-kitchenFood','收起厨房小食',5,74,31,22);
  }else if(state.scene==='dining'){
    hs+=hotspot('h-diningLiving','去客厅',83,4,17,66);if(h.mealDone)hs+=hotspot('h-diningKitchen','去厨房',0,8,18,56);
    hs+=hotspot('h-diningBarn','观察 Barn',20,40,17,24)+hotspot('h-diningJin','观察 Jin',72,39,18,24);
    if(h.stage==='meal'){hs+=hotspot('h-diningPlate','食用煎牛排',35,61,31,29);if(!h.mintCollected)hs+=hotspot('h-mints','拿起薄荷糖',65,65,12,17)}
  }else if(state.scene==='childRoom'){
    hs+=hotspot('h-childHall','回走廊',88,0,12,79)+hotspot('h-barn','和 Barn 交谈',38,48,14,36);
    if(h.stage==='homework')hs+=hotspot('h-homework','查看作业本',57,40,15,12);
    if(!h.octopusGameWon)hs+=hotspot('h-console','启动《章鱼号潜艇》',18,27,23,26);
    if(h.octopusPowerJammed&&!h.woodPieceOctopus)hs+=hotspot('h-octopusPower','检查小电视的电源线',18,43,25,22);
    if(!h.cameraTaken)hs+=hotspot('h-cameraDrawer','尝试打开巴恩书桌抽屉',71,48,13,27);
  }else if(state.scene==='fjordCabin'){
    if(h.stage==='fjordCabin'){hs+=hotspot('f-telescope','调整望远镜',72,24,25,68);if(h.fjord.octopusSeen)hs+=hotspot('f-cabinExit','走出木屋，前往海边',4,12,28,76)}
  }else if(state.scene==='fjordShore'){
    if(h.stage==='fjordShore'){hs+=hotspot('f-family',h.fjord.familyCrossed?'看着 Jin 和 Barn 在水面上玩耍':'和 Jin 与 Barn 说话',43,38,32,43);if(h.fjord.familyCrossed)hs+=hotspot('f-waterline','跟上 Jin 和 Barn 吧',16,57,68,30)}
  }
  hotspots.innerHTML=hs;if(state.scene==='study'&&h.urgent&&h.enteredByWall&&!h.medicineFound)hotspots.querySelector('[data-id="h-studyMedicine"]')?.classList.add('home-medicine-hint');bindHomeHotspots();
  refreshObjective(state.objective);$('locationName').textContent={study:'家 · 书房',homeHall:'家 · 走廊',living:'家 · 客厅',kitchen:'家 · 厨房',dining:'家 · 餐厅',childRoom:'家 · 孩子的房间',fjordCabin:'北境峡湾 · 海边木屋',fjordShore:'北境峡湾 · 海陆交界',fjordDepths:'北境峡湾 · 深海'}[state.scene]||'北境峡湾';
  renderInventoryQuickbar();
  $('staminaFill').style.width=state.stamina+'%';$('sanityFill').style.width=state.sanity+'%';$('staminaText').textContent=state.stamina;$('sanityText').textContent=state.sanity;
  $('staminaFill').classList.toggle('danger',state.stamina<35);$('sanityFill').classList.toggle('danger',state.sanity<35);document.querySelector('.stat-group').style.visibility='visible';$('hud').classList.remove('stats-hidden');
  updateHomePressure();
  const choice=$('homeChoice');choice.classList.toggle('hidden',!h.choice&&!h.puzzle);choice.classList.toggle('home-choice--disc',h.puzzle?.type==='compass');choice.classList.toggle('home-choice--scope',h.puzzle?.type==='telescope');choice.classList.toggle('home-choice--mini',['cameraCode','medicineCode','octopusGame','shelfCache'].includes(h.puzzle?.type));if(h.puzzle){choice.innerHTML=homePuzzleMarkup(h.puzzle);choice.querySelectorAll('[data-home-puzzle]').forEach(b=>b.onclick=()=>homePuzzleAct(b.dataset.homePuzzle));if(h.puzzle.type==='octopusGame')bindOctopusGame()}else if(h.choice){choice.innerHTML=`<p>${h.choice.prompt}</p>${h.choice.options.map(o=>`<button data-home-choice="${o.id}">${o.label}</button>`).join('')}`;choice.querySelectorAll('[data-home-choice]').forEach(b=>b.onclick=()=>homeChoiceAct(b.dataset.homeChoice))}
}
function bindHomeHotspots(){hotspots.querySelectorAll('.hotspot').forEach(el=>{el.addEventListener('mouseenter',()=>hint(el.getAttribute('aria-label')));el.addEventListener('mouseleave',()=>hint(''));el.addEventListener('contextmenu',e=>{e.preventDefault();homeInspect(el.dataset.id)});if(el.dataset.kind==='drag')el.addEventListener('pointerdown',homeDragStart);else if(el.dataset.kind==='hold')el.addEventListener('pointerdown',homeHoldStart);else if(el.dataset.kind!=='drop')el.addEventListener('click',()=>homeAct(el.dataset.id))})}
function homeDragStart(e){if(modalStack.length||e.button!==0)return;homeDrag={id:e.currentTarget.dataset.id,x:e.clientX,y:e.clientY,el:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);$('handsLayer').classList.add('raised');e.currentTarget.addEventListener('pointerup',homeDragEnd,{once:true})}
function homeDragEnd(e){if(!homeDrag)return;const {id,x,y}=homeDrag;homeDrag=null;$('handsLayer').classList.remove('raised');const moved=Math.hypot(e.clientX-x,e.clientY-y)>15;if(id==='h-diningFork'){const plate=hotspots.querySelector('[data-id="h-diningPlate"]'),mouth=hotspots.querySelector('[data-id="h-diningMouth"]');if(!state.home.forkLoaded&&(moved||plate&&pointInside(plate.getBoundingClientRect(),e.clientX,e.clientY))){homeAct('h-diningFork');return}if(state.home.forkLoaded&&(moved||mouth&&pointInside(mouth.getBoundingClientRect(),e.clientX,e.clientY))){homeAct('h-diningMouth');return}}homeAct(id,moved)}
function homeHoldStart(e){if(modalStack.length||e.button!==0)return;const el=e.currentTarget,id=el.dataset.id,pointerId=e.pointerId;el.classList.add('home-hold-active');try{el.setPointerCapture(pointerId)}catch(_){};const cleanup=()=>{clearTimeout(homeHoldTimer);el.classList.remove('home-hold-active');el.removeEventListener('pointerup',cancel);el.removeEventListener('pointercancel',cancel);el.removeEventListener('lostpointercapture',cancel)};const cancel=()=>cleanup();homeHoldTimer=setTimeout(()=>{cleanup();homeAct(id,true)},900);el.addEventListener('pointerup',cancel,{once:true});el.addEventListener('pointercancel',cancel,{once:true});el.addEventListener('lostpointercapture',cancel,{once:true})}
function homeInspect(id){homeAct(id)}
function homeMark(id){state.home.seen[id]=true}
function homeAddItem(id,name,description,carry=false,present=true,quantity=1){
  if(state.inventory.some(item=>item.id===id))return false;
  const item={id,name,quantity,description,isClue:!carry};
  state.inventory.push(item);showInventoryNotice(name+' 已放入背包。',id);
  /* 先入库再展示：无论用关闭键、ESC 或右键关卡片，物品都会可靠保留在背包。 */
  if(present)setTimeout(()=>{if(isHomeScene()&&state.inventory.some(entry=>entry.id===id))showHomeItemCard(item,true)},0);
  return true
}
function homeSpendStamina(amount){if(!amount)return;state.stamina=Math.max(0,state.stamina-amount);flashStatusReveal();const stage=$('stage');stage.classList.remove('home-stamina-hit');void stage.offsetWidth;stage.classList.add('home-stamina-hit');setTimeout(()=>stage.classList.remove('home-stamina-hit'),820)}
function homePackingDragHint(){const h=state.home;if(h.stage!=='packing')return;h.packingDropMisses=(h.packingDropMisses||0)+1;if(h.packingDropMisses<2||h.packingHinted)return;h.packingHinted=true;const text='操作提示：打开背包，按住防水相机或羊毛外套，拖到客厅中央旅行箱的任意位置后松开。';enqueue('',text);hint(text);render();persist()}
function scheduleHomePackingHint(){clearTimeout(homePackingGuideTimer);homePackingGuideTimer=setTimeout(()=>{const h=state.home;if(!isHomeScene()||h.stage!=='packing'||h.packingHinted||(h.caseItems.includes('waterCamera')&&h.caseItems.includes('windCoat')))return;h.packingHinted=true;enqueue('','操作提示：可打开背包，将相机和外套拖到客厅中央的旅行箱。');render();persist()},14000)}
function homeBeginMealBreak(){const h=state.home;h.mealPrompted=true;h.stage='meal';state.phase='home_meal';state.stamina=14;state.objective='前往餐厅，先吃牛排';syncHomeDanger(true);enqueue('Jin','牛排煎好啦，先吃完再整理剩下的行李吧。');return true}
function homeCompletePackingIfReady(){const h=state.home,corePacked=h.caseItems.includes('waterCamera')&&h.caseItems.includes('windCoat');if(h.stage!=='packing'||!corePacked)return false;clearTimeout(homePackingGuideTimer);if(!h.mealDone)return homeBeginMealBreak();if(!h.compassTaken){state.objective='找齐三块木片，解开电视柜抽屉';return false}h.stage='studyRoute';state.phase=h.confused?'home_confused':'home_explore';state.objective=homeObjective();checkpoint('旅行行李整理完成');return true}
function homeInsertCompassPiece(id){const h=state.home,labels={waveWoodPiece:'海浪木片嵌入左侧缺口。',sunWoodPiece:'太阳木片嵌入右侧缺口。',octopusWoodPiece:'章鱼木片嵌入下方缺口。'};if(h.stage!=='packing'||!labels[id]||h.compassInserted.includes(id))return;h.compassInserted.push(id);state.inventory=state.inventory.filter(item=>item.id!==id);enqueue('',labels[id]);if(h.compassInserted.length===3){h.compassTaken=true;homeAddItem('octopusCompass','八爪指南针','一个古朴的指南针，黄铜表壳的链尾挂着一只蓝环章鱼。似乎能带给精神不稳定者某种奇妙的指引。（拖到手中使用吧）',true);enqueue('','三块木片严丝合缝，圆盘轻响一声。电视柜抽屉弹开，里面放着八爪指南针。');checkpoint('解开电视柜圆盘');homeCompletePackingIfReady()}else enqueue('','圆盘还缺 '+(3-h.compassInserted.length)+' 块木片。');h.puzzle={type:'compass'};render();persist()}
function homePack(id,name,stamina=0){const h=state.home,packingCore=h.stage==='packing'&&['waterCamera','windCoat'].includes(id),packingBrochure=h.stage==='brochureReady'&&id==='fjordBrochure';if((!packingCore&&!packingBrochure)||h.caseItems.includes(id)||!state.inventory.some(item=>item.id===id))return;const isLastCore=packingCore&&((id==='waterCamera'&&h.caseItems.includes('windCoat'))||(id==='windCoat'&&h.caseItems.includes('waterCamera')));if(isLastCore&&!h.mealDone)checkpoint('整理旅行行李前');h.caseItems.push(id);state.inventory=state.inventory.filter(item=>item.id!==id);homeSpendStamina(stamina);enqueue('',name+' 已放入旅行箱。');if(packingBrochure){render();persist();if(['waterCamera','windCoat','fjordBrochure'].every(item=>h.caseItems.includes(item))&&h.compassTaken)startFjordTransition();return}homeCompletePackingIfReady();render();persist()}
function scheduleSafeFoodHint(){const h=state.home;if(h.safeFoodHintShown||h.safeNormalClicks<2||homeSafeFoodHintTimer)return;homeSafeFoodHintTimer=setTimeout(()=>{homeSafeFoodHintTimer=0;const current=state.home;if(!isHomeScene()||current?.stage!=='studyRoute'||current.compassGuided||homeCompassCanIndicate()||current.safeFoodHintShown)return;current.safeFoodHintShown=true;enqueue('','厨房还有点食物');persist()},120000)}
function homeResolveBrochure(route){const h=state.home;if(h.folderTaken)return;h.folderTaken=true;h.route=route;h.safeOpened=route==='rational'||route==='compass';h.safePhased=route==='confused';h.stage='brochureReady';state.phase='home_brochure';state.objective=homeObjective();if(route==='confused')homeSpendStamina(12);if(route==='compass')homeSpendStamina(8);homeAddItem('fjordBrochure','《北境峡湾》旅行折页','折页背面隐约有重影的黑色油墨。',true);if(route==='compass')enqueue('','掌心的蓝环骤然发冷。手指越过冰凉的金属边缘，取出一张潮湿的《北境峡湾》旅行折页。');else if(route==='confused')enqueue('','指尖没有碰到金属阻力，反而穿过保险柜门板。掌心带出一张潮湿冰冷的旅行折页。');else enqueue('','0914。保险柜发出一声闷响，柜门弹开，里面放着《北境峡湾》旅行折页。');checkpoint(route==='compass'?'八爪指南针开启保险柜':route==='confused'?'穿过保险柜门板':'书房保险柜');render();persist()}

function fjordSubtitle(text,delay=0){setTimeout(()=>{if(!isHomeScene())return;$('speaker').textContent='';$('subtitleText').textContent=text;$('subtitleBox').classList.remove('hidden')},delay)}
function fjordSceneTo(scene,phase,stage,checkpointName,after){if(transitioning)return;transitioning=true;const fade=$('fadeLayer');fade.style.transition='opacity .35s';fade.classList.add('active');setTimeout(()=>{if(!isHomeScene()||!state.home){fade.classList.remove('active');fade.style.transition='';transitioning=false;return}const h=state.home;h.stage=stage;h.fjord.stage=stage==='fjordCabin'?'cabin':stage==='fjordShore'?'shore':'depths';state.scene=scene;state.phase=phase;state.objective=homeObjective();render();persist();checkpoint(checkpointName);fade.classList.remove('active');setTimeout(()=>{fade.style.transition='';transitioning=false;after?.()},360)},420)}
function awakenBlueRingCharm(){const h=state.home,f=h.fjord;if(f.charmAwakened)return;f.charmAwakened=true;const item=state.inventory.find(entry=>entry.id==='octopusCompass');if(!item)return;item.name='八爪指南针';item.description='一个古朴的指南针，黄铜表壳的链尾挂着一只蓝环章鱼。似乎能带给精神不稳定者某种奇妙的指引。（拖到手中使用吧）';showInventoryNotice('八爪指南针上的蓝环开始发亮。','octopusCompass')}
function fjordObserveDepths(){const h=state.home,f=h.fjord;if(h.stage!=='fjordDepths')return;if(!f.depthObserved){f.depthObserved=true;state.objective=homeObjective();render();persist();checkpoint('深海观察');enqueue('','深处的蓝环不是在发光，而像一扇缓慢开合的瞳孔。它围着一块平整的黑色表面，像沉在海底的地板。',0,'subtitle');return}if(!f.depthResonated){enqueue('','掌心的蓝环挂饰正在发冷。也许它能回应深沟里的微光。',0,'subtitle');return}enqueue('','蓝环仍在远处开合。每一次收缩，都像把海水之外的声音拉近了一点。',0,'subtitle')}
function useFjordCompass(){const h=state.home,f=h.fjord;if(!state.inventory.some(item=>item.id==='octopusCompass'))return;closeAll();if(state.scene==='fjordShore'&&!f.charmHinted){f.charmHinted=true;enqueue('','蓝环在掌心一明一灭。它没有指向海面，而是在提醒你：那里不该有路。');render();persist()}if(state.scene==='fjordDepths'){if(!f.depthObserved){enqueue('','蓝环在掌心发冷。深沟深处似乎有什么正在回应它。先看看那里。',0,'subtitle')}else if(!f.depthResonated){f.depthResonated=true;state.objective=homeObjective();render();persist();checkpoint('深海共鸣');enqueue('','掌心的蓝环骤然收紧，像有另一只手从深处握住了它。',0,'subtitle');enqueue('','Jin：James，别再往下看了。',0,'subtitle');enqueue('','可那声音的尾音，已经变成了心电监护仪的长鸣。',0,'subtitle')}else enqueue('','蓝环贴在掌心，八条细小触手都指向那片没有尽头的黑。',0,'subtitle')}showHomeItemCard({id:'octopusCompass'})}
function useBlueRingCharm(){useFjordCompass()}
function startFjordTransition(){const h=state.home;if(!isHomeScene()||h.stage!=='brochureReady'||transitioning)return;transitioning=true;clearTimeout(homeFjordTimer);clearDialog();h.stage='fjordTransition';h.fjord.stage='transition';state.phase='fjord_transition';state.objective=homeObjective();persist();const stage=$('stage');stage.classList.remove('fjord-brochure-read');void stage.offsetWidth;stage.classList.add('fjord-transition');fjordSubtitle('Jin：James？你刚才说什么？',160);fjordSubtitle('Barn：海的下面……有一盏蓝色的灯。',780);fjordSubtitle('Jin：别看太久，快把折页合上。',1480);fjordSubtitle('Barn：它已经看见我们了。',2220);fjordSubtitle('Jin：James，闭上眼睛。',2920);homeFjordTimer=setTimeout(()=>{if(!isHomeScene()||state.home?.stage!=='fjordTransition'){transitioning=false;return}stage.classList.remove('fjord-transition');state.home.stage='fjordCabin';state.home.fjord.stage='cabin';state.home.confused=false;state.scene='fjordCabin';state.phase='fjord_cabin';state.stamina=Math.max(45,state.stamina);state.sanity=Math.min(state.sanity,26);state.objective=homeObjective();clearDialog();render();persist();checkpoint('抵达北境峡湾木屋');setTimeout(()=>{transitioning=false;enqueue('','Jin：看，James。我们真的来了。北境峡湾比照片里还安静。',0,'subtitle');enqueue('','木屋的地板一直延伸到海边。海面平得像另一块地面。',0,'subtitle');enqueue('','太阳穴仍在抽痛。书桌上锁抽屉里的蓝色镇静片，或许能让视线稳定下来。',0,'subtitle')},220)},3800)}
function useFjordBrochure(){const h=state.home;if(!state.inventory.some(item=>item.id==='fjordBrochure'))return;if(h.stage!=='brochureReady'){showHomeItemCard({id:'fjordBrochure'});return}closeAll();showHomeItemCard({id:'fjordBrochure'});const stage=$('stage');stage.classList.add('fjord-brochure-read');clearTimeout(homeFjordTimer);homeFjordTimer=setTimeout(()=>{closeAll();startFjordTransition()},900)}
function fjordEnterShore(){const h=state.home;if(h.stage!=='fjordCabin'||!h.fjord.octopusSeen)return;fjordSceneTo('fjordShore','fjord_shore','fjordShore','抵达北境峡湾海边',()=>enqueue('','Jin 牵着 Barn 走向海面与草地交接的浅色分界线。',0,'subtitle'))}
function fjordFamilyCross(){const h=state.home;if(h.stage!=='fjordShore')return;if(h.fjord.familyCrossed){enqueue('','Barn 踩着平静的水面跑开，又笑着折返。Jin 没有回头，像是在等你跟上去。',0,'subtitle');return}h.fjord.familyCrossed=true;state.objective=homeObjective();render();persist();enqueue('','Barn：妈妈，水一点都不凉！',0,'subtitle');enqueue('','Jin：慢一点，别跑太远。',0,'subtitle');enqueue('','Barn：你看，它和地板连在一起了。',0,'subtitle');enqueue('','Jin：James，快来。这里的海好像不会弄湿鞋。',0,'subtitle')}
function fjordFall(){const h=state.home;if(h.stage!=='fjordShore'||!h.fjord.familyCrossed||transitioning)return;transitioning=true;h.stage='fjordFalling';h.fjord.stage='falling';h.fjord.fell=true;state.phase='fjord_falling';state.objective=homeObjective();clearDialog();render();const stage=$('stage');stage.classList.remove('fjord-falling');void stage.offsetWidth;stage.classList.add('fjord-falling');fjordSubtitle('脚尖越过那条线。',60);fjordSubtitle('本该有水的地方没有阻力。',470);fjordSubtitle('下一步，地面消失了。',880);persist();homeFjordTimer=setTimeout(()=>{if(!isHomeScene()||state.home?.stage!=='fjordFalling'){stage.classList.remove('fjord-falling');transitioning=false;return}stage.classList.remove('fjord-falling');state.home.stage='fjordDepths';state.home.fjord.stage='depths';state.scene='fjordDepths';state.phase='fjord_depths';state.objective=homeObjective();clearDialog();render();persist();checkpoint('坠入北境海底');transitioning=false;enqueue('','冰冷的海水从四面涌来。头顶那片平坦的“海面”正在远去。',0,'subtitle')},1450)}
function useHomeCompass(fromHand=false){const h=state.home;if(!state.inventory.some(item=>item.id==='octopusCompass'))return;if(['fjordCabin','fjordShore','fjordDepths'].includes(state.scene)){useFjordCompass();return}closeAll();if(h.stage==='studyRoute'&&state.scene==='study'){if(fromHand){h.compassGuided=true;state.objective=homeObjective();render();persist();enqueue('','八条触角依次收紧。书房的暖色褪成灰影，只有保险柜的缝隙亮起幽蓝的光。',0,'subtitle');return}enqueue('','操作提示：按住背包里的八爪指南针，拖到画面下方的双手中。',0,'subtitle');render();persist();showHomeItemCard({id:'octopusCompass'});return}if(h.stage==='studyRoute'){enqueue('','针尖不安地指向书房。回到书房后，把它拖到手中。')}else enqueue('','针尖仍平稳指向北方。它似乎在等待更不稳定的时刻。');render();persist();showHomeItemCard({id:'octopusCompass'})}
function homeFinishHomework(){const h=state.home;if(h.homeworkDone)return;h.homeworkDone=true;h.stage='returnJin';state.phase='home_return_jin';state.objective=homeObjective();enqueue('Barn','720！我算出来了！');enqueue('Barn','等我们去了北境峡湾，真的能看到会变色的深海拟态章鱼吗？我以后一定要考去卑尔根海洋生物学院！');enqueue('','Barn 合上本子，跑向客厅。该去找 Jin 领取旅行物品清单。');checkpoint('作业完成');render();persist()}
function showTravelChecklist(acquired=false){return showHomeItemCard({id:'travelChecklist'},acquired)}
function homeStartPacking(){const h=state.home;h.stage='packing';h.packingList=true;state.phase='home_packing';state.objective=homeObjective();homeAddItem('travelChecklist','旅行物品清单','Jin 列出的北境峡湾旅行物品清单。',true,false);enqueue('Jin','辛苦啦，大功臣。这是旅行物品清单。东西散在屋里，找齐后放进箱子吧。');checkpoint('接受旅行清单');render();persist();showTravelChecklist(true);scheduleHomePackingHint()}
function homeShowChoice(prompt,options){state.home.choice={prompt,options};render();persist()}
function homeClearChoice(){state.home.choice=null}
function homeOpenPuzzle(type){const h=state.home;h.choice=null;if(type==='compass')h.puzzle={type,inner:0,outer:0};else if(type==='safe')h.puzzle={type,digits:''};else h.puzzle={type};render();persist()}
function homeClosePuzzle(){clearTimeout(homeOctopusFinishTimer);state.home.puzzle=null}
function homePuzzleMarkup(p){if(p.type==='homework')return `<div class="home-puzzle home-puzzle--homework"><strong>算术应用题</strong><p>船票每张 120 克朗，一家三口往返需要多少？</p><i class="home-kline" aria-hidden="true"></i><div class="home-puzzle-actions"><button data-home-puzzle="sum480">480</button><button data-home-puzzle="sum720">720</button><button data-home-puzzle="sum840">840</button></div></div>`;if(p.type==='compass')return `<div class="home-puzzle home-puzzle--compass"><strong>电视柜的海洋转盘</strong><p>木片已嵌回原位。转动内、外圈，让章鱼触角、海浪与太阳射线同时接合。</p><div class="home-compass-ring" style="--inner:${p.inner*45}deg;--outer:${p.outer*45}deg"><i></i><b></b></div><div class="home-puzzle-actions"><button data-home-puzzle="innerLeft">转动内圈</button><button data-home-puzzle="outerRight">转动外圈</button><button data-home-puzzle="compassCheck">尝试打开抽屉</button></div></div>`;return `<div class="home-puzzle home-puzzle--safe"><strong>保险柜密码盘</strong><p>挂历上的“幸运日”：</p><output>${p.digits.padEnd(4,'·')}</output><div class="home-keypad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-home-puzzle="key${n}">${n}</button>`).join('')}<button data-home-puzzle="clear">清除</button><button data-home-puzzle="key0">0</button><button data-home-puzzle="enter">确认</button></div></div>`}
function homePuzzleAct(action){const h=state.home,p=h.puzzle;if(!p)return;if(p.type==='homework'){if(action==='sum720'){homeClosePuzzle();homeFinishHomework();return}enqueue('','这个数字不对。再看看：三个人、往返、每张 120 克朗。');render();return}if(p.type==='compass'){if(action==='innerLeft')p.inner=(p.inner+1)%8;if(action==='outerRight')p.outer=(p.outer+1)%8;if(action==='compassCheck'){if(p.inner===2&&p.outer===5){homeClosePuzzle();h.compassTaken=true;homeAddItem('octopusCompass','八爪指南针','一个古朴的指南针，黄铜表壳的链尾挂着一只蓝环章鱼。似乎能带给精神不稳定者某种奇妙的指引。（拖到手中使用吧）');enqueue('','触角、海浪和太阳射线严丝合缝。锁芯弹开。')}else enqueue('','木片的纹路还在边缘断开。');render();persist();return}render();persist();return}if(action==='clear')p.digits='';else if(action.startsWith('key')&&p.digits.length<4)p.digits+=action.slice(3);else if(action==='enter'){if(p.digits==='0914'){homeClosePuzzle();h.safeOpened=true;h.folderTaken=true;h.route='rational';homeAddItem('fjordBrochure','《北境峡湾》旅行折页','折页背面隐约有重影的黑色油墨。');h.stage='ending';enqueue('','0914。柜门弹开，里面放着《北境峡湾》旅行折页。');checkpoint('书房保险柜')}else{p.digits='';enqueue('','密码盘发出短促的错误声。')}render();persist()}}
function homeChoiceAct(id){const h=state.home;homeClearChoice();if(id==='barnGentle'||id==='barnFirm'){h.stage='homework';state.phase='homework';enqueue('Barn',id==='barnGentle'?'好嘛好嘛，我现在就写！':'知道了，我现在写。');state.objective=homeObjective();checkpoint('辅导作业');render();persist();return}if(id==='sum720'){homeFinishHomework();return}if(id==='sumWrong'){enqueue('','这个数字不对。再看看：三个人、往返、每张 120 克朗。');render();persist();return}if(id==='compassAlign'){h.compassTaken=true;homeAddItem('octopusCompass','八爪指南针','一个古朴的指南针，黄铜表壳的链尾挂着一只蓝环章鱼。似乎能带给精神不稳定者某种奇妙的指引。（拖到手中使用吧）');enqueue('','触角、海浪和太阳射线严丝合缝。锁芯弹开。');render();persist();return}if(id==='compassWrong'){enqueue('','纹路在边缘断开了。两圈还没有对齐。');render();persist();return}if(id==='safe0914'){h.safeOpened=true;h.folderTaken=true;h.route='rational';homeAddItem('fjordBrochure','《北境峡湾》旅行折页','折页背面隐约有重影的黑色油墨。');h.stage='ending';enqueue('','0914。柜门弹开，里面放着《北境峡湾》旅行折页。');checkpoint('书房保险柜');render();persist();return}if(id==='safeWrong'){enqueue('','密码盘发出短促的错误声。挂历上红圈标出的日期是 09 月 14 日。');render();persist()}}
function homeFinalReveal(){const h=state.home;if(h.stage!=='ending')return;inspect('《北境峡湾》旅行折页','折页背面的出发日期被重影油墨覆盖。\n\nSTK-0914 / 19:42\n\n“幸运日”刺眼地浮在纸上。', 'note');enqueue('','身后忽然安静下来。餐盘里的牛排褪成啃出牙印的白色医用香皂，落地窗外的阳光变成医院走廊的惨白灯光。');$('fadeLayer').classList.add('active');setTimeout(()=>{if(state.chapter!==3)return;state.chapter=2;state.scene='office';state.phase='office_explore';state.objective='环顾医生办公室';ensureOffice();$('stage').classList.remove('home-stage','low-sanity','low-stamina');$('fadeLayer').classList.remove('active');enqueue('','心电监护仪的长鸣穿过门框。');render();checkpoint('家庭梦境结束')},1450)}
function homeAct(id,moved=false){if(modalStack.length)return;const h=state.home;playClick();
  if(id==='f-telescope'){if(h.stage==='fjordCabin')homeOpenPuzzle('telescope');return}
  if(id==='f-cabinExit'){fjordEnterShore();return}
  if(id==='f-family'){fjordFamilyCross();return}
  if(id==='f-waterline'){fjordFall();return}
  if(id==='f-depthsLook'){fjordObserveDepths();return}
  const routes={'h-studyDoor':'homeHall','h-studyWallBack':'homeHall','h-hallStudy':'study','h-hallChild':'childRoom','h-hallLiving':'living','h-hallKitchen':'dining','h-livingHall':'homeHall','h-livingDining':'dining','h-kitchenDining':'dining','h-diningLiving':'living','h-diningKitchen':'kitchen','h-childHall':'homeHall'};
  if(routes[id]&&!(id==='h-studyDoor'&&h.stage==='ending')){homeMove(routes[id]);return}
  if(id==='h-jinLiving'){if(h.stage==='arrival'){h.stage='callBarn';state.phase='home_call_barn';state.objective=homeObjective();enqueue('Jin','James，忙完工作啦？把电脑关了吧。今天下午不准再看那些红红绿绿的数字了。');enqueue('Jin','去叫一下 Barn。他肯定又躲在屋里打游戏。咱们要把去北境峡湾的行李理一理。');checkpoint('客厅受托');render();persist();return}if(h.stage==='returnJin'){homeStartPacking();return}enqueue('Jin','旅行箱还开着。清单上的东西找齐了吗？');return}
  if(id==='h-barn'){if(h.stage==='callBarn'){enqueue('Barn','快快快！就差一点通关了——别碰我的章鱼号潜艇！');homeShowChoice('要怎样提醒 Barn？',[{id:'barnGentle',label:'“先把作业写完，我们再一起收拾行李。”'},{id:'barnFirm',label:'“现在关掉游戏，写完作业才能去北境峡湾。”'}]);return}enqueue('Barn',h.homeworkDone?'我会把章鱼模型也带上的！':'等一下，这关快结束了。');return}
  if(id==='h-jinKitchen'||id==='h-diningJin'){enqueue('Jin',h.stage==='meal'?'牛排刚出锅，趁热吃吧。':'行李和晚餐，我都会收拾好的。');return}
  if(id==='h-diningBarn'){enqueue('Barn',h.homeworkDone?'我把作业写完了！':'我一会儿就去写作业。');return}
  if(id==='h-homework'){if(h.stage!=='homework')return;homeOpenPuzzle('homework');return}
  if(id==='h-photo'){h.photoObserved=true;inspect('家庭合影','James、Jin 和年幼的 Barn 靠在一起大笑。Barn 手里抱着一只章鱼玩具。\n\n背面写着：\n“等 Barn 考完试就出发”。','photo');$('inspectArt').innerHTML=homePhotoArt();return}
  if(id==='h-calendar'){h.calendarObserved=true;persist();showHomeCalendar();return}
  if(id==='h-weather'){h.weatherObserved=true;enqueue('电视天气预报','北境峡湾今日晴朗，近海风力二级。');return}
  if(id==='h-kitchenFood'){homeTakeKitchenSnack();return}
  if(id==='h-studyMedicineDrawer'){if(h.blueTabletsTaken)return;homeOpenPuzzle('medicineCode');return}
  if(id==='h-suitcase'){if(h.stage==='packing'){enqueue('','打开背包，将防水相机和羊毛外套拖入旅行箱。八爪指南针需要随身携带。');return}enqueue('',h.caseItems.length?'旅行箱里整齐放着 '+h.caseItems.length+' 件物品。':'旅行箱打开着。还需要放入旅行物品。');return}
  if(id==='h-console'){if(!h.octopusGameWon)homeOpenPuzzle('octopusGame');else enqueue('','小电视仍是黑的。电源线旁似乎卡着什么。');return}
  if(id==='h-octopusPower'){if(!h.octopusPowerJammed||h.woodPieceOctopus)return;h.woodPieceOctopus=true;h.compassPieces++;homeAddItem('octopusWoodPiece','章鱼木片','从小电视电源线里取出的章鱼纹木质嵌片。',true);enqueue('','电源线缠住的不是灰尘，而是一块刻着八条触手的木片。');checkpoint('找到章鱼木片');render();persist();return}
  if(id==='h-cameraDrawer'){if(h.cameraTaken)return;homeOpenPuzzle('cameraCode');return}
  if(id==='h-coat'){if(h.coatTaken)return;h.coatTaken=true;homeAddItem('windCoat','厚羊毛防风外套','厚实的羊毛外套。把它拖入旅行箱时会消耗体力。',true);enqueue('','外套很沉，肩膀也跟着一沉。得把它放进旅行箱。');render();persist();return}
  if(id==='h-piecePhoto'||id==='h-pieceCase'){const specs={"h-piecePhoto":{field:'woodPiecePhoto',item:'waveWoodPiece',name:'海浪木片',text:'从相框下取出一块刻着海浪的木片。'},"h-pieceCase":{field:'woodPieceCase',item:'sunWoodPiece',name:'太阳木片',text:'从旅行箱旁取出一块刻着太阳射线的木片。'}};const spec=specs[id];if(h[spec.field])return;h[spec.field]=true;h.compassPieces++;homeAddItem(spec.item,spec.name,'电视柜木质圆盘缺失的扇形嵌片。',true);enqueue('',spec.text);if(h.woodPiecePhoto&&h.woodPieceCase&&h.woodPieceOctopus)enqueue('','三块木片都找到了。打开背包，把它们逐一拖到电视柜底层抽屉。');render();persist();return}
  if(id==='h-compassDrawer'){if(!h.compassTaken){homeOpenPuzzle('compass');return}enqueue('','电视柜抽屉已经打开，八爪指南针已收进背包。');return}
  if(id==='h-diningPlate'){if(h.stage!=='meal')return;h.mealDone=true;h.confused=true;h.stage='packing';state.phase='home_packing';state.stamina=Math.min(100,state.stamina+55);state.sanity=14;syncHomeDanger(true);enqueue('','咀嚼声里混进干涩的纸浆撕裂声。蝉鸣退去，只剩闷响的监护仪。');enqueue('Jin','James？你还好吗？剩下的行李慢慢整理就好。');homeCompletePackingIfReady();state.objective=homeObjective();checkpoint('晚餐后');render();persist();return}
  if(id==='h-mints'){if(!h.mintCollected){h.mintCollected=true;h.mintTaken=true;homeAddItem('mint','薄荷糖','备用回神道具。',true);enqueue('','薄荷糖已放入背包。需要时点击使用。');render();persist()}return}
  if(id==='h-studySafe'){
    if(h.stage!=='studyRoute')return;
    if(!h.compassGuided){if(homeCompassCanIndicate()){enqueue('','保险柜的轮廓被阴影吞没了。打开背包，把八爪指南针拖到画面下方的双手中。');return}h.safeNormalClicks=(h.safeNormalClicks||0)+1;scheduleSafeFoodHint();persist();enqueue('','保险柜锁死了，好像无法用正常手段打开。');return}
    if(!moved){enqueue('','蓝光正从保险柜门缝透出来。按住它，让手停在那里。');return}
    homeResolveBrochure('compass');return
  }
  if(id==='h-studyDoor'&&h.stage==='ending'){h.stage='brochureReady';state.phase='home_brochure';state.objective=homeObjective();render();persist();return}
  switch(id){
    case 'h-studyShelf':if(h.stockFileTaken)enqueue('','书架夹层已经空了，只剩下被反复抽取磨白的书脊。');else homeOpenPuzzle('shelfCache');break;
    case 'h-studyWindow':h.curtainOpen=!h.curtainOpen;enqueue('','窗外已经快暗了。');break;
    case 'h-studyComputer':h.computerObserved=true;enqueue('','显示器是黑的。鼠标还留在桌边。');break;
    case 'h-studyKeyboard':enqueue('','几颗键帽摸起来光滑，空格键边缘有一道浅划痕。');break;
    case 'h-studyPapers':h.papersMoved=!h.papersMoved;enqueue('','纸上是工作清单和随手记的电话号码。');break;
    case 'h-studyFolder':h.folderOpen=!h.folderOpen;enqueue('',h.folderOpen?'文件夹里夹着账单和会议便签，没有整理完。':'文件夹合上了。');break;
    case 'h-studyNotebook':h.notebookOpen=!h.notebookOpen;enqueue('',h.notebookOpen?'笔记本打开在今天这一页。上面写着买灯泡、修窗帘、回电话。':'笔记本合上了。');break;
    case 'h-studyCalculator':h.calculatorCount++;enqueue('','计算器按键弹了一下。屏幕上显示 '+String(h.calculatorCount).padStart(2,'0')+'。');break;
    case 'h-studyCup':h.cupLifted=!h.cupLifted;enqueue('',h.cupLifted?'杯底还有一点凉掉的咖啡，杯沿有旧的褐色印子。':'杯子放回桌面。');break;
    case 'h-studyLamp':h.lampOn=!h.lampOn;tone(h.lampOn?310:170,.13);break;
    case 'h-studyChair':enqueue('','椅面压出一道熟悉的折痕。');break;
    case 'h-studyDesk':enqueue('','桌面靠近键盘的地方磨得更亮。');break;
    case 'h-hallLamp':enqueue('','走廊灯亮着，书房门的影子却落在另一边。');break;
    case 'h-hallWall':if(!h.urgent){enqueue('','墙面没有特别的地方。');break}h.wallFound=true;if(moved||h.seen.wallTouched){h.enteredByWall=true;h.seen.wallTouched=true;enqueue('','指尖穿过了墙纸。身后的走廊声忽然远了。');enqueue('','……这里明明不是门，可身体记得该往前。');if(!h.medicineHinted){h.medicineHinted=true;enqueue('','落地时，我先看见书架上有一小块地方没有落灰。')}homeMove('study')}else{h.seen.wallTouched=true;enqueue('','墙纸下面像有一道门缝。')}break;
    case 'h-studyMedicine':if(!h.urgent){enqueue('','书架上是旧书。');break}if(!h.medicineFound){h.medicineFound=true;state.inventory.push({id:'homeMedicine',name:'书房药瓶',quantity:1});state.objective='打开背包，点击书房药瓶使用';render();showInventoryNotice('书房药瓶已放入背包。点击药瓶即可使用。','homeMedicine');enqueue('','书脊后面藏着一个磨旧的药瓶，瓶身还留着经常取放的指痕。')}else enqueue('','书架内侧已经空了。');break;
    case 'h-photo':h.photoObserved=true;inspect('家庭合照','三个人靠得很近。照片边角有被手指反复碰过的痕迹。','photo');$('inspectArt').innerHTML=homePhotoArt();break;
    case 'h-sofa':enqueue('','扶手上搭着一条薄毯，靠垫没有摆正。');break;
    case 'h-livingTable':enqueue('','杂志翻在一半，下面压着一张购物小票。');break;
    case 'h-livingWindow':enqueue('','玻璃上映出室内的灯。天色越来越暗。');break;
    case 'h-jenny':enqueue('Jenny',h.urgent?'你还好吗？药不是放在书房吗？':'马上开饭了。');break;
    case 'h-kitchenSink':h.sinkOn=!h.sinkOn;enqueue('',h.sinkOn?'水流进洗过的碗里。':'水龙头关上了。');tone(520,.08);break;
    case 'h-kitchenPot':h.potOpen=!h.potOpen;enqueue('',h.potOpen?'锅盖掀开，热气慢慢升起来。':'锅盖放回去了。');break;
    case 'h-kitchenBoard':enqueue('','砧板上有刚切过菜留下的水痕。');break;
    case 'h-diningSon':enqueue('儿子',h.mealDone?'妈让我先写作业。':'我已经把游戏机收起来了。');break;
    case 'h-diningJenny':enqueue('Jenny',h.mealDone?'你的药不是放在书房吗？':'先坐下吧。');break;
    case 'h-diningChair':beginDinnerConversation();h.seated=true;state.phase='home_meal';state.objective='回应 Jenny';enqueue('Jenny','你的股票怎么样了？今天还在继续买吗？');render();break;
    case 'h-diningPlate':if(h.replied&&h.seated&&!h.mealDone)enqueue('','先拿起餐叉。');break;
    case 'h-diningFork':if(!h.replied){enqueue('','Jenny 正看着你。');break}h.forkHeld=true;h.forkLoaded=true;enqueue('','叉尖挑起一小块菜。');render();break;
    case 'h-diningMouth':if(h.forkLoaded)homeEat();break;
    case 'h-child':enqueue('儿子','等一下，这关快结束了。');break;
    case 'h-console':enqueue('','游戏画面停在一处明亮的山坡上。手柄线缠在桌腿旁。');break;
    case 'h-childDesk':enqueue('','作业本摊开着，铅笔放在旁边。');break;
    case 'h-childBed':enqueue('','枕边放着一本翻旧的漫画。');break;
  }
  render();persist();
}
function homeReply(choice){const h=state.home;if(h.replied)return;h.replied=true;h.reply=choice;state.objective='夹菜吃饭';if(choice==='vague'){state.sanity=Math.max(0,state.sanity-8);enqueue('','你含糊地应了一声。脑后又隐隐作痛。')}else{state.stamina=Math.max(0,state.stamina-8);enqueue('','你没有回答。握着餐叉的手沉了一点。')}render();persist()}
function homeEat(){const h=state.home;if(h.mealDone)return;h.mealDone=true;h.forkLoaded=false;state.phase='home_meal';state.sanity=Math.max(12,state.sanity-43);syncHomeDanger(true);state.objective='回书房找药';render();flashStatusReveal();$('stage').classList.add('home-clink');setTimeout(()=>$('stage').classList.remove('home-clink'),2300);tone(1800,.42);setTimeout(()=>tone(2360,.32),100);setTimeout(()=>tone(870,.65),210);enqueue('','餐具碰到盘沿，声音突然大得刺耳。');enqueue('','说话声隔着一层水，盘子和桌沿一时对不齐。');enqueue('Jenny','你怎么了？脸色不太好。');enqueue('Jenny','是不是又头疼了？你的药不是放在书房吗？');if(!homeAtDanger())checkpoint('晚餐后');persist()}
function updateHomePressure(){const h=state.home,active=Number.isFinite(state.criticalCountdownSeconds)||!!h?.dangerActive,remaining=Math.max(0,Math.min(HOME_DANGER_SECONDS,Number(state.criticalCountdownSeconds??h?.dangerSeconds??HOME_DANGER_SECONDS))),ratio=remaining/HOME_DANGER_SECONDS;const heading=$('survivalClock').querySelector('.clock-heading span');if(heading)heading.textContent='危险倒计时';$('clockText').textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;$('clockFill').style.width=`${ratio*100}%`;$('survivalClock').classList.toggle('urgent',active&&remaining<=60);$('survivalClock').classList.toggle('critical',active&&remaining<=15);$('stage').classList.toggle('countdown-pressure',active&&remaining<=60);$('timePressure').style.setProperty('--time-red',(active?(1-ratio)*.7:0).toFixed(3));$('timePressure').style.setProperty('--time-blur',`${active?(1-ratio)*3:0}px`)}
function useHomeMedicine(){const h=state.home;if(!h?.dangerActive||h.medicineUsed)return;h.medicineUsed=true;state.inventory=state.inventory.filter(i=>i.id!=='homeMedicine');state.sanity=Math.max(58,state.sanity);resolveCriticalCountdownIfSafe();state.phase='home_recovered';state.objective='在家中走走';closeAll();syncHomeDanger(true);render();flashStatusReveal();enqueue('','瓶盖转开，苦味慢慢散开。餐厅的声音回到了原处。');if(!homeAtDanger())checkpoint('书房用药')}
function useHomeMint(){const h=state.home;if(!h?.mintTaken)return;h.mintTaken=false;state.inventory=state.inventory.filter(i=>i.id!=='mint');state.sanity=Math.max(62,state.sanity);h.confused=false;resolveCriticalCountdownIfSafe();closeAll();syncHomeDanger(true);render();flashStatusReveal();enqueue('','薄荷的凉意穿过舌根。散乱的声音重新分开，墙面暂时停止了起伏。');if(!homeAtDanger())checkpoint('使用薄荷糖');showHomeItemCard({id:'mint'})}
function useBlueTablets(){const h=state.home,item=state.inventory.find(entry=>entry.id==='blueTablets');if(!item)return;if(!isHomeScene()){showHomeItemCard(item);return}state.inventory=state.inventory.filter(entry=>entry!==item);h.blueTabletsUsed=true;state.sanity=100;h.confused=false;resolveCriticalCountdownIfSafe();state.objective=homeObjective();closeAll();syncHomeDanger(true);render();flashStatusReveal();const stage=$('stage');stage.classList.add('home-blue-tablet-use');setTimeout(()=>stage.classList.remove('home-blue-tablet-use'),850);enqueue('','蓝色药片在舌根化开，耳鸣慢慢退到更远的地方。精神值恢复正常。');checkpoint('服用蓝色镇静片')}
function homePhotoArt(){return '<div class="home-item-card-art home-item-card-art--portrait"><img src="assets/3d_home/family-portrait.png" alt="James、Jin 与 Barn 的家庭合影，Barn 抱着一只章鱼玩具"></div>'}
function homeHomeworkArt(){return `<svg viewBox="0 0 420 240" xmlns="http://www.w3.org/2000/svg"><rect x="22" y="14" width="376" height="212" rx="5" fill="#e4d8bd" stroke="#68594a" stroke-width="8"/><path d="M57 57h206m-206 26h274m-274 36h247m-247 26h165" stroke="#8e816c" stroke-width="4" opacity=".72"/><text x="61" y="168" fill="#544f49" font-family="monospace" font-size="28">120 × 3 × 2 = 720</text><path d="M64 200l52-12 47 19 55-49 67 28" fill="none" stroke="#7a3f3d" stroke-width="6" opacity=".65"/></svg>`}
const homeInventoryAction=$('inventoryButton').onclick;
/* 三槽圆盘：木片嵌入同一件电视柜机关，不再使用旋转小游戏。 */
function homeOpenPuzzle(type){const h=state.home;h.choice=null;if(type==='compass')h.puzzle={type:'compass'};else if(type==='safe'||type==='cameraCode'||type==='medicineCode')h.puzzle={type,digits:''};else if(type==='telescope')h.puzzle={type:'telescope'};else if(type==='octopusGame')h.puzzle={type,hookX:50,victory:false};else h.puzzle={type};render();persist()}
function bindOctopusGame(){const p=state.home?.puzzle,board=$('homeChoice')?.querySelector('[data-octo-board]');if(!board||p?.type!=='octopusGame'||p.victory)return;const setHook=e=>{const r=board.getBoundingClientRect(),x=Math.max(7,Math.min(93,((e.clientX-r.left)/r.width)*100));p.hookX=x;board.style.setProperty('--hook-x',x+'%')};board.addEventListener('pointermove',setHook);board.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();setHook(e);const target=board.querySelector('.home-octo-target');if(!target)return;const tRect=target.getBoundingClientRect(),distance=Math.abs(e.clientX-(tRect.left+tRect.width/2)),hit=distance<=Math.max(25,tRect.width*.38);board.classList.add('is-dropping');setTimeout(()=>{if(!board.isConnected||state.home?.puzzle!==p||p.victory)return;board.classList.remove('is-dropping');if(!hit){board.classList.add('is-missed');const status=board.querySelector('[data-octo-status]');if(status)status.textContent='差一点，章鱼从钩子旁游开了。';setTimeout(()=>board.isConnected&&board.classList.remove('is-missed'),340);return}p.victory=true;render();persist();clearTimeout(homeOctopusFinishTimer);homeOctopusFinishTimer=setTimeout(finishOctopusGame,920)},260)})}
function finishOctopusGame(){const h=state.home,p=h?.puzzle;if(!p||p.type!=='octopusGame'||!p.victory)return;h.octopusGameWon=true;h.octopusPowerJammed=true;homeClosePuzzle();render();persist();checkpoint('钓章鱼游戏异变');const stage=$('stage');stage.classList.add('home-console-stutter');setTimeout(()=>stage.classList.remove('home-console-stutter'),820);enqueue('James（心想）','没电了？怎么回事？',0,'subtitle');enqueue('','检查一下小电视的电源线。',650,'subtitle')}
function homePuzzleMarkup(p){const extra=homeAdditionalPuzzleMarkup(p);if(extra)return extra;
  if(p.type==='homework')return '<div class="home-puzzle home-puzzle--homework"><strong>算术应用题</strong><p>船票每张 120 克朗，一家三口往返需要多少？</p><i class="home-kline" aria-hidden="true"></i><div class="home-puzzle-actions"><button data-home-puzzle="sum480">480</button><button data-home-puzzle="sum720">720</button><button data-home-puzzle="sum840">840</button></div></div>';
  if(p.type==='compass'){const h=state.home,pieces={waveWoodPiece:'assets/3d_home/wave-wood-piece.png',sunWoodPiece:'assets/3d_home/sun-wood-piece.png',octopusWoodPiece:'assets/3d_home/octopus-wood-piece.png'},labels={waveWoodPiece:'海浪木片',sunWoodPiece:'太阳木片',octopusWoodPiece:'章鱼木片'},slot=(id,klass)=>{const filled=h.compassInserted.includes(id);return '<span class="home-disc-slot '+klass+(filled?' is-filled':' is-empty')+'" aria-label="'+labels[id]+' '+(filled?'已嵌入':'缺失')+'">'+(filled?'<img src="'+pieces[id]+'" alt="">':'<i>缺失</i>')+'</span>'},missing=Object.keys(labels).filter(id=>!h.compassInserted.includes(id)).map(id=>labels[id]).join('、');return '<div class="home-puzzle home-puzzle--disc"><strong>电视柜抽屉 · 木质圆盘</strong><p>圆盘缺少三块嵌片。收集木片后，从背包拖到电视柜抽屉即可填入。</p><div class="home-puzzle-disc"><img src="assets/3d_home/compass-puzzle-disc.png" alt="缺少三块嵌片的木质圆盘">'+slot('waveWoodPiece','home-disc-slot--wave')+slot('sunWoodPiece','home-disc-slot--sun')+slot('octopusWoodPiece','home-disc-slot--octopus')+'</div><p class="home-disc-status">'+(missing?'仍缺：'+missing:'三块木片已经嵌好，抽屉已解锁。')+'</p><div class="home-puzzle-actions"><button data-home-puzzle="close">关闭</button></div></div>'}
  if(p.type==='telescope'){const f=state.home.fjord,aligned=f.scopeZoom>=3&&f.scopeTilt<=-2,tilt=f.scopeTilt*6,scale=.66+f.scopeZoom*.12,offset=f.scopeTilt*-9;return '<div class="home-puzzle home-puzzle--scope"><strong>木屋望远镜</strong><p>调整倍率与俯角，对准那片比地面更低的海水。</p><div class="fjord-scope '+(aligned?'is-aligned':'')+'" style="--scope-scale:'+scale+';--scope-offset:'+offset+'px"><img src="assets/3d_home/fjord-telescope-view.png" alt="望远镜中的平静海面"></div><output class="fjord-scope-readout">倍率 ×'+f.scopeZoom+' · 俯角 '+(tilt>0?'+':'')+tilt+'°</output><div class="home-puzzle-actions"><button data-home-puzzle="scopeZoomDown">倍率 −</button><button data-home-puzzle="scopeZoomUp">倍率 +</button><button data-home-puzzle="scopeTiltUp">镜筒上抬</button><button data-home-puzzle="scopeTiltDown">镜筒下压</button><button data-home-puzzle="scopeCheck">确认观察</button><button data-home-puzzle="close">关闭</button></div></div>'}
  if(p.type==='safe')return '<div class="home-puzzle home-puzzle--safe"><strong>保险柜密码盘</strong><p>根据客厅挂历输入四位数日期。</p><output>'+p.digits.padEnd(4,'·')+'</output><div class="home-keypad">'+[1,2,3,4,5,6,7,8,9].map(n=>'<button data-home-puzzle="key'+n+'">'+n+'</button>').join('')+'<button data-home-puzzle="clear">清除</button><button data-home-puzzle="key0">0</button><button data-home-puzzle="enter">确认</button></div><div class="home-puzzle-actions"><button data-home-puzzle="close">关闭</button></div></div>';
  return ''
}
function homePuzzleAct(action){
  if(homeAdditionalPuzzleAction(action))return;
  const h=state.home,p=h.puzzle;if(!p)return;
  if(p.type==='homework'){if(action==='sum720'){homeClosePuzzle();homeFinishHomework();return}enqueue('','这个数字不对。再看看：三个人、往返、每张 120 克朗。');render();return}
  if(p.type==='compass'){if(action==='close'){homeClosePuzzle();render();persist()}return}
  if(p.type==='telescope'){
    const f=h.fjord;
    if(action==='close'){homeClosePuzzle();render();persist();return}
    if(action==='scopeZoomUp')f.scopeZoom=Math.min(3,f.scopeZoom+1);
    else if(action==='scopeZoomDown')f.scopeZoom=Math.max(1,f.scopeZoom-1);
    else if(action==='scopeTiltDown')f.scopeTilt=Math.max(-2,f.scopeTilt-1);
    else if(action==='scopeTiltUp')f.scopeTilt=Math.min(2,f.scopeTilt+1);
    else if(action==='scopeCheck'){
      if(f.scopeZoom>=3&&f.scopeTilt<=-2){f.octopusSeen=true;homeClosePuzzle();awakenBlueRingCharm();state.objective=homeObjective();render();persist();checkpoint('望远镜下的巨型蓝环章鱼');enqueue('','Barn：爸爸，下面有一只会发光的章鱼！',0,'subtitle');enqueue('','Jin：从屋里看就好，别靠得太近。',0,'subtitle');enqueue('','Barn：海和地板一样平……我想去看看。',0,'subtitle');enqueue('','Jin：好，只到那条浅色的分界线边上。',0,'subtitle');return}
      enqueue('','镜头里只有平得不自然的海面。也许该放大一些，再把镜筒压低。');
    }
    render();persist();return
  }
  if(action==='close'){homeClosePuzzle();render();persist();return}
  if(action==='clear')p.digits='';
  else if(action.startsWith('key')&&p.digits.length<4)p.digits+=action.slice(3);
  else if(action==='enter'){
    if(p.digits==='0914'){homeClosePuzzle();homeResolveBrochure('rational');return}
    p.digits='';enqueue('','密码盘发出短促的错误声。');
  }
  render();persist()
}
function homeAdditionalPuzzleMarkup(p){
  const h=state.home;
  if(p.type==='medicineCode'){
    const keys=[1,2,3,4,5,6,7,8,9].map(n=>'<button data-home-puzzle="key'+n+'">'+n+'</button>').join('');
    const hint='给妻子准备的结婚纪念日礼物。纸条上写着：“等那个日子，再亲手交给她。”';
    return '<div class="home-puzzle home-puzzle--medicine"><strong>给妻子准备的礼物</strong><p>'+hint+'</p><output>'+p.digits.padEnd(4,'·')+'</output><div class="home-keypad">'+keys+'<button data-home-puzzle="clear">清除</button><button data-home-puzzle="key0">0</button><button data-home-puzzle="enter">确认</button></div><div class="home-puzzle-actions"><button data-home-puzzle="close">关闭</button></div></div>';
  }
  if(p.type==='cameraCode'){
    const keys=[1,2,3,4,5,6,7,8,9].map(n=>'<button data-home-puzzle="key'+n+'">'+n+'</button>').join('');
    return '<div class="home-puzzle home-puzzle--camera"><strong>Barn 的相机抽屉</strong><p>抽屉锁牌写着：<b>“最期待的日子！”</b></p><output>'+p.digits.padEnd(4,'·')+'</output><div class="home-keypad">'+keys+'<button data-home-puzzle="clear">清除</button><button data-home-puzzle="key0">0</button><button data-home-puzzle="enter">确认</button></div><div class="home-puzzle-actions"><button data-home-puzzle="close">关闭</button></div></div>';
  }
  if(p.type==='octopusGame'){
    const victory=p.victory?' is-victory':'',hint=p.victory?'VICTORY!':'在画面内左右移动鼠标控制钩子，点击下钩。';
    return '<div class="home-puzzle home-puzzle--octopus-game"><strong>《章鱼号潜艇》</strong><p>钓起正在左右游动的卡通章鱼。</p><div class="home-octo-game'+victory+'" data-octo-board style="--hook-x:'+(p.hookX||50)+'%"><span class="home-octo-hook-line"><i class="home-octo-hook">⌄</i></span><img class="home-octo-target" src="assets/3d_home/cartoon-octopus-game.png" alt="左右游动的卡通章鱼"><b class="home-octo-victory">VICTORY!</b><small data-octo-status>'+hint+'</small></div>'+(p.victory?'':'<div class="home-puzzle-actions"><button data-home-puzzle="close">退出游戏</button></div>')+'</div>';
  }
  if(p.type==='shelfCache'){
    const stock=h.stockFileTaken?'<span class="home-shelf-taken">证券账户结算单 · 已取走</span>':'<button data-home-puzzle="takeStockFile">取出证券账户结算单</button>';
    return '<div class="home-puzzle home-puzzle--shelf"><strong>书架夹层</strong><p>一本《记忆与感知》被抽出后，后方露出一个薄薄的暗格。</p><div class="home-puzzle-actions">'+stock+'<button data-home-puzzle="close">合上书架夹层</button></div></div>';
  }
  return '';
}
function homeAdditionalPuzzleAction(action){
  const h=state.home,p=h.puzzle;
  if(!p)return false;
  if(p.type==='medicineCode'){
    if(action==='close'){homeClosePuzzle();render();persist();return true}
    if(action==='clear')p.digits='';
    else if(action.startsWith('key')&&p.digits.length<4)p.digits+=action.slice(3);
    else if(action==='enter'){
      if(p.digits==='0914'){
        h.medicineDrawerUnlocked=true;h.blueTabletsTaken=true;homeClosePuzzle();
        homeAddItem('blueTablets','蓝色镇静片','从书房上锁抽屉取出的药瓶，仅有一片蓝色镇静片。',true,true,1);
        enqueue('','0914。抽屉锁轻响一声，蓝色镇静片安静地躺在里面。');
        checkpoint('解开书房蓝药抽屉');
        render();persist();return true;
      }
      p.digits='';enqueue('','密码盘发出短促的错误声。客厅挂历上的“幸运日”也许是线索。');
    }
    render();persist();return true;
  }
  if(p.type==='cameraCode'){
    if(action==='close'){homeClosePuzzle();render();persist();return true}
    if(action==='clear')p.digits='';
    else if(action.startsWith('key')&&p.digits.length<4)p.digits+=action.slice(3);
    else if(action==='enter'){
      if(p.digits==='1002'){
        h.cameraDrawerUnlocked=true;h.cameraTaken=true;homeClosePuzzle();
        homeAddItem('waterCamera','Barn 的防水相机','请把相机放入行李箱吧。',true);
        enqueue('','抽屉滑开，防水相机安静地躺在里面。');
        checkpoint('解开巴恩的相机抽屉');
        render();persist();return true;
      }
      p.digits='';enqueue('','巴恩斯似乎在期待一场旅行呢！');
    }
    render();persist();return true;
  }
  if(p.type==='octopusGame'){
    if(action==='close'){homeClosePuzzle();render();persist();return true}
    return true;
  }
  if(p.type==='shelfCache'){
    if(action==='close'){homeClosePuzzle();render();persist();return true}
    if(action==='takeStockFile'&&!h.stockFileTaken){
      h.stockFileTaken=true;homeAddItem('stockLossFile','证券账户结算单','James H. 的融资账户结算单。',true);
      enqueue('','结算单背面有三道被擦掉又重写的数字：09·14 / 19:42。');
      checkpoint('发现证券账户结算单');
    }
    render();persist();return true;
  }
  return false;
}
$('inventoryButton').onclick=()=>{if(isHomeScene())renderPhase2Inventory();else homeInventoryAction()};
homePressureTimer=setInterval(()=>{if(!isHomeScene()||state.phase==='bad_ending'||modalStack.some(x=>['pauseModal','settingsModal','saveArchiveModal'].includes(x)))return;const active=syncHomeDanger(true);updateHomePressure();if(active&&Number.isFinite(state.criticalCountdownSeconds)&&state.criticalCountdownSeconds%18===0)softBreath()},1000);

const ensureHomeBase=ensureHome;
ensureHome=function(){ensureHomeBase();if(state.home?.puzzle?.type==='shelfCache')state.home.puzzle=null;state.inventory=(state.inventory||[]).filter(item=>item.id!=='stockLossFile')};
homeStockSlipSvg=function(back=false){return `<svg viewBox="0 0 420 240" xmlns="http://www.w3.org/2000/svg"><rect x="18" y="12" width="384" height="216" rx="7" fill="#76583d" stroke="#46392d" stroke-width="8"/><rect x="34" y="28" width="352" height="184" fill="#eee6d2" stroke="#b89768" stroke-width="7"/><g fill="#46544d" font-family="sans-serif">${back?'<text x="65" y="104" font-size="25" font-style="italic">第一笔盈利！</text><text x="82" y="150" font-size="22" font-style="italic">给 Jin 买项链。</text>':'<text x="55" y="77" font-size="20" font-weight="bold">证券成交交割单</text><text x="55" y="120" font-size="15">交易日期</text><text x="145" y="120" fill="#8e3c34" font-family="monospace" font-size="19" font-weight="bold">2018年09月14日</text><path d="M55 145h300m-300 20h270" stroke="#a99e88" stroke-width="2"/><text x="55" y="192" font-size="13">股票成交 · 结算确认</text>'}</g></svg>`};
homeStockFrameArt=function(){return `<div class="home-frame-stage"><div class="home-frame-card"><div class="home-frame-face home-frame-front">${homeStockSlipSvg(false)}</div><div class="home-frame-face home-frame-back">${homeStockSlipSvg(true)}</div></div></div>`};
homeInspectStockFrame=function(){inspect('相框里的股票成交交割单','正面记录着 2018 年 09 月 14 日的交易。翻到背面看看。','document');const art=$('inspectArt'),copy=$('inspectText');art.innerHTML=homeStockFrameArt();art.onpointerdown=null;art.onpointermove=null;art.onpointerup=null;copy.innerHTML='<span id="homeFrameDescription">交易日期：2018 年 09 月 14 日。相框背面似乎也留着字。</span> <button id="homeFrameFlip" type="button">翻看相框背面</button>';$('homeFrameFlip').onclick=()=>{const flipped=art.querySelector('.home-frame-card').classList.toggle('is-back');$('homeFrameDescription').textContent=flipped?'相框背面写着：“第一笔盈利！给 Jin 买项链。”':'交易日期：2018 年 09 月 14 日。相框背面似乎也留着字。';$('homeFrameFlip').textContent=flipped?'翻回正面':'翻看相框背面'}};
function revealMarginNotice(){
  const h=state.home;
  if(!h||h.marginNoticeFound)return;
  h.marginNoticeFound=true;
  homeAddClue('marginCallNotice','保证金追加通知单',HOME_ITEM_CARDS.marginCallNotice.description,false);
  render();persist();
  enqueue('','通知单已经露在墙纸裂缝外。点击纸张可放大查看；线索已收录。');
}
const homeActBase=homeAct;
homeAct=function(id,moved=false){
  const h=state.home;
  if(id==='h-studyShelf'){if(!h.trustPassbookFound){h.trustPassbookFound=true;homeAddClue('trustPassbook','Barn 的教育信托存折',HOME_ITEM_CARDS.trustPassbook.description,false);enqueue('','书架里夹着 Barn 的教育信托存折，标签写着“卑尔根海洋生物学院学费”。账户余额已经归零。');showHomeItemCard({id:'trustPassbook'},true)}else enqueue('','书架上的存折已经收进线索记录。');render();persist();return}
  if(id==='h-studyFrame'){if(!h.stockSlipFound){h.stockSlipFound=true;homeAddClue('stockSlip','证券成交交割单',HOME_ITEM_CARDS.stockSlip.description,false)}homeInspectStockFrame();persist();return}
  if(id==='h-studyWaveWall'){if(h.marginNoticeFound){showHomeItemCard({id:'marginCallNotice'});persist()}else revealMarginNotice();return}
  if(id==='h-suitcase'&&h.stage==='brochureReady'){enqueue('','把《北境峡湾》旅行折页拖进行李箱。装好相机、外套和折页后，就可以出发。');return}
  if(id==='f-depthsLook')return;
  return homeActBase(id,moved)
};
const useFjordCompassBase=useFjordCompass;
const homeSceneStatePropsFinalBase=homeSceneStateProps;
homeSceneStateProps=function(scene){return homeSceneStatePropsFinalBase(scene).replace('<img class="home-kitchen-snack" src="assets/3d_home/sweet-snack.svg" alt="" draggable="false">','<i class="home-kitchen-food" aria-hidden="true"></i>')};
const ensureHomeFinalBase=ensureHome;
ensureHome=function(){
  const snackCollected=state.home?.foodCollected,blueUseRecorded=Object.prototype.hasOwnProperty.call(state.home||{},'blueTabletsUsed');
  ensureHomeFinalBase();
  if(typeof snackCollected==='boolean')state.home.foodCollected=snackCollected;
  if(!blueUseRecorded&&state.home.blueTabletsTaken&&!state.inventory?.some(item=>item.id==='blueTablets'))state.home.blueTabletsUsed=true;
  if(state.home?.marginNoticePulling){state.home.marginNoticeFound=true;homeAddClue('marginCallNotice','保证金追加通知单',HOME_ITEM_CARDS.marginCallNotice.description,false,false);delete state.home.marginNoticePulling}
  if(['homework','safe'].includes(state.home?.puzzle?.type))state.home.puzzle=null
};
const homeMoveFinalBase=homeMove;
homeMove=function(scene){if(scene==='kitchen'&&state.scene!=='kitchen')state.home.foodCollected=false;return homeMoveFinalBase(scene)};
homeFinishHomework=function(){const h=state.home;if(h.homeworkDone)return;h.homeworkDone=true;h.stage='returnJin';state.phase='home_return_jin';state.objective=homeObjective();enqueue('Barn','作业写完啦！');enqueue('Barn','等我们去了北境峡湾，真的能看到会变色的深海拟态章鱼吗？我以后一定要考去卑尔根海洋生物学院！');enqueue('James','当然。只要你考得上。');enqueue('','Barn 合上本子，跑向客厅。该去找 Jin 领取旅行物品清单。');checkpoint('作业完成');render();persist()};
const homeActFinalBase=homeAct;
homeAct=function(id,moved=false){const h=state.home;if(id==='h-homework'&&h.stage==='homework'){homeFinishHomework();return}return homeActFinalBase(id,moved)};
const useHomeCompassFinalBase=useHomeCompass;
useHomeCompass=function(fromHand=false){
  if(isHomeScene()&&state.scene!=='study'){closeAll();enqueue('','这里好像没有异常',0,'subtitle');render();persist();showHomeItemCard({id:'octopusCompass'});return}
  if(isHomeScene()&&!homeCompassCanIndicate()){closeAll();enqueue('','好像没有效果',0,'subtitle');render();persist();showHomeItemCard({id:'octopusCompass'});return}
  return useHomeCompassFinalBase(fromHand)
};
useFjordCompass=function(){if(state.scene==='fjordDepths')return;if(!homeCompassCanIndicate()){closeAll();enqueue('','精神尚未跌入危险值，八爪指南针没有指出方向。');showHomeItemCard({id:'octopusCompass'});return}return useFjordCompassBase()};
startFjordTransition=function(){const h=state.home;if(!isHomeScene()||h.stage!=='brochureReady'||!h.compassTaken||!['waterCamera','windCoat','fjordBrochure'].every(item=>h.caseItems.includes(item))||transitioning)return;transitioning=true;clearTimeout(homeFjordTimer);clearDialog();h.stage='fjordTransition';h.fjord.stage='transition';state.phase='fjord_transition';state.objective=homeObjective();persist();const stage=$('stage');stage.classList.remove('fjord-brochure-read');void stage.offsetWidth;stage.classList.add('fjord-transition');fjordSubtitle('Jin：James？你刚才说什么？',160);fjordSubtitle('Barn：海的下面……有一盏蓝色的灯。',780);fjordSubtitle('Jin：别看太久，快把折页合上。',1480);fjordSubtitle('Barn：它已经看见我们了。',2220);fjordSubtitle('Jin：James，闭上眼睛。',2920);homeFjordTimer=setTimeout(()=>{if(!isHomeScene()||state.home?.stage!=='fjordTransition'||state.phase==='bad_ending'){transitioning=false;return}stage.classList.remove('fjord-transition');h.stage='fjordCabin';h.fjord.stage='cabin';h.confused=false;state.scene='fjordCabin';state.phase='fjord_cabin';state.stamina=Math.max(45,state.stamina);state.sanity=60;state.objective=homeObjective();clearDialog();render();persist();checkpoint('抵达北境峡湾木屋');setTimeout(()=>{transitioning=false;enqueue('','Jin：看，James。我们真的来了。北境峡湾比照片里还安静。',0,'subtitle');enqueue('','木屋的地板一直延伸到海边。海面平得像另一块地面。',0,'subtitle')},220)},3800)};
const startFjordTransitionFinalBase=startFjordTransition;
startFjordTransition=function(){startFjordTransitionFinalBase();if(!transitioning||state.home?.stage!=='fjordTransition')return;setTimeout(()=>{if(!isHomeScene()||state.home?.stage!=='fjordCabin'||state.scene!=='fjordCabin')return;state.sanity=60;resolveCriticalCountdownIfSafe();syncHomeDanger(false);state.objective=homeObjective();render();persist();checkpoint('抵达北境峡湾木屋')},3800)};
useFjordBrochure=function(){if(!state.inventory.some(item=>item.id==='fjordBrochure'))return;closeAll();showHomeItemCard({id:'fjordBrochure'});if(state.home?.stage==='brochureReady'){$('stage').classList.add('fjord-brochure-read');setTimeout(()=>$('stage').classList.remove('fjord-brochure-read'),900)}};
fjordFall=function(){const h=state.home;if(h.stage!=='fjordShore'||!h.fjord.familyCrossed||transitioning)return;transitioning=true;h.stage='fjordFalling';h.fjord.stage='falling';h.fjord.fell=true;state.phase='fjord_falling';state.objective=homeObjective();clearDialog();render();const stage=$('stage');stage.classList.remove('fjord-falling');void stage.offsetWidth;stage.classList.add('fjord-falling');playFjordFollowFootsteps();fjordSubtitle('脚尖越过那条线。',60);fjordSubtitle('本该有水的地方没有阻力。',470);setTimeout(()=>{playFjordFallSplash();fjordSubtitle('下一步，地面消失了。',0)},900);persist();homeFjordTimer=setTimeout(()=>{if(!isHomeScene()||h.stage!=='fjordFalling'||state.phase==='bad_ending'){transitioning=false;return}stage.classList.remove('fjord-falling');h.stage='fjordDepths';h.fjord.stage='depths';state.scene='fjordDepths';state.phase='fjord_depths';state.objective='意识正在沉入海底';clearDialog();render();persist();fjordSubtitle('冰冷的海水从四面涌来。',80);fjordSubtitle('意识越来越沉……',760);fjordSubtitle('你沉入海底，无法呼吸。',1520);homeFjordTimer=setTimeout(()=>{if(!isHomeScene()||state.phase==='bad_ending'||h.stage!=='fjordDepths'){transitioning=false;return}clearDialog();const fade=$('fadeLayer');fade.style.transition='opacity 1.05s';fade.classList.add('active');homeFjordTimer=setTimeout(()=>{if(state.phase==='bad_ending'){transitioning=false;return}stage.classList.remove('fjord-transition','fjord-falling','fjord-depths-stage','fjord-shore-stage','fjord-cabin-stage','home-stage','low-sanity','low-stamina');fade.classList.remove('active');fade.style.transition='';transitioning=false;if(typeof enterHospitalMemoryChapter==='function')enterHospitalMemoryChapter();else{state.chapter=2;state.scene='recoveryWard';state.phase='ward_revisit';state.objective='睁开眼睛。这里是医院病房。';ensureOffice();state.office.supplyUsed=true;render();persist();checkpoint('坠海后在医院病房醒来')}},1080)},2250)},2200)};
