/*
 * 第二阶段医院 3D 美术层。
 * 只替换“再次醒来 → 医生办公室”的视觉资源；原 SVG 始终保留为图片加载失败时的回退。
 */
const PHASE2_3D_ROOT='assets/3d_phase2/';
const PHASE2_3D_ASSETS={
  recoveryWard:'recovery-ward-base.png',
  recoveryHall:'recovery-hall-base.png',
  recoveryHall2:'recovery-hall-office.png',
  office:'office-base.png'
};
const PHASE2_3D_STATE_ASSETS={
  recoveryHallNotice:'recovery-hall-noticeboard.png',
  officeKey:'office-key-revealed.png',
  officeLedgerMoved:'office-ledger-moved.png',
  officeFileTop:'office-file-cabinet-top-open.png',
  officeFileMiddle:'office-file-cabinet-middle-open.png',
  officeFileBottom:'office-file-cabinet-bottom-open.png'
};
const PHASE2_3D_PRELOADS=[];
let PHASE2_LAST_GOOD_PLATE='';

function phase2ThreeDPath(name){return PHASE2_3D_ROOT+PHASE2_3D_ASSETS[name]}

function phase2ThreeDPlateAsset(scene,o){
  if(scene==='recoveryHall')return {name:'recoveryHallNotice',src:PHASE2_3D_ROOT+PHASE2_3D_STATE_ASSETS.recoveryHallNotice};
  if(scene==='office'&&o.openDrawer==='top')return {name:'officeFileTop',src:PHASE2_3D_ROOT+PHASE2_3D_STATE_ASSETS.officeFileTop};
  if(scene==='office'&&o.openDrawer==='middle')return {name:'officeFileMiddle',src:PHASE2_3D_ROOT+PHASE2_3D_STATE_ASSETS.officeFileMiddle};
  if(scene==='office'&&o.openDrawer==='bottom')return {name:'officeFileBottom',src:PHASE2_3D_ROOT+PHASE2_3D_STATE_ASSETS.officeFileBottom};
  if(scene==='office'&&o.ledgerMoved&&!o.keyTaken)return {name:'officeKey',src:PHASE2_3D_ROOT+PHASE2_3D_STATE_ASSETS.officeKey};
  if(scene==='office'&&o.ledgerMoved)return {name:'officeLedgerMoved',src:PHASE2_3D_ROOT+PHASE2_3D_STATE_ASSETS.officeLedgerMoved};
  return {name:scene,src:phase2ThreeDPath(scene)};
}

function phase2ThreeDOfficeProps(o){
  let props='';
  if(o.penOpen)props+='<i class="phase2-3d-pen-open" aria-hidden="true"></i>';
  if(!o.lampOn)props+='<i class="phase2-3d-lamp-off" aria-hidden="true"></i>'+phase2OctopusRevealMarkup();
  if(o.computerUnlocked)props+='<i class="phase2-3d-monitor-on" aria-hidden="true"></i>';
  return props;
}

function phase2OctopusRevealMarkup(){
  return `<div class="phase2-3d-octopus-reveal" aria-hidden="true"><svg viewBox="0 0 280 230" xmlns="http://www.w3.org/2000/svg">
    <defs><filter id="blueRingGlow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g fill="none" stroke="#153c49" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" opacity=".84">
      <path d="M103 91C80 100 77 123 57 137C43 147 28 142 31 130C33 122 41 120 47 125"/><path d="M111 98C96 114 101 136 82 151C67 163 53 177 63 186C71 194 84 185 91 177"/>
      <path d="M123 101C115 122 122 141 111 159C102 174 98 188 110 193C122 198 130 184 132 173"/><path d="M137 101C148 119 143 141 151 158C160 177 172 185 182 178C192 171 183 158 176 151"/>
      <path d="M151 96C172 104 174 126 192 138C207 148 222 143 223 132C224 124 216 120 209 124"/><path d="M99 85C78 78 63 91 47 98C34 104 24 97 28 88C31 81 38 81 44 85"/>
      <path d="M157 83C177 75 192 88 209 94C222 99 232 92 228 83C225 76 218 77 211 81"/>
    </g>
    <g fill="#09252d" stroke="#4bd9f1" stroke-width="3" filter="url(#blueRingGlow)">
      <path d="M92 61C90 35 106 18 132 18C158 18 175 38 171 63C168 84 151 99 132 101C111 97 95 82 92 61Z"/>
      <path d="M101 83C85 99 72 118 57 137M110 94C99 115 95 139 82 151M123 99C118 123 120 143 111 159M139 99C148 120 143 140 151 158M156 92C174 106 179 125 192 138M96 79C75 78 62 91 47 98M161 77C181 75 195 88 209 94" fill="none" stroke="#35bcd4" stroke-width="8"/>
      <ellipse cx="111" cy="49" rx="7" ry="5" fill="none"/><ellipse cx="137" cy="42" rx="7" ry="5" fill="none"/><ellipse cx="154" cy="58" rx="7" ry="5" fill="none"/>
      <ellipse cx="59" cy="136" rx="6" ry="4" fill="none"/><ellipse cx="82" cy="151" rx="6" ry="4" fill="none"/><ellipse cx="111" cy="160" rx="6" ry="4" fill="none"/>
      <ellipse cx="151" cy="158" rx="6" ry="4" fill="none"/><ellipse cx="191" cy="138" rx="6" ry="4" fill="none"/><ellipse cx="47" cy="98" rx="6" ry="4" fill="none"/><ellipse cx="209" cy="94" rx="6" ry="4" fill="none"/>
    </g>
    <g fill="#d8fbff"><circle cx="119" cy="67" r="3"/><circle cx="146" cy="67" r="3"/></g>
  </svg></div>`;
}

function phase2Hands3D(hasKey=false){
  return `<div class="hands3d phase2-hands3d" aria-hidden="true"><img src="assets/3d_prologue/boy-hands.png" alt="" draggable="false">${hasKey?'<img class="phase2-hand-key" src="assets/3d_phase2/props/office-key.png" alt="" draggable="false">':''}</div>`;
}

function phase2Inspection3D(type){
  const assets={key:'office-key.png',supply:'medical-supply-kit.png',homeMedicine:'home-medicine-bottle.png',document:'patient-case-file.png'};
  const filename=assets[type];
  if(!filename)return '';
  return `<div class="inspection3d phase2-inspection3d"><img src="assets/3d_phase2/props/${filename}" alt="" draggable="false"></div>`;
}

function phase2ThreeDScene(scene,o,fallbackMarkup){
  const key=Object.prototype.hasOwnProperty.call(PHASE2_3D_ASSETS,scene)?scene:'recoveryWard';
  const plate=phase2ThreeDPlateAsset(key,o);
  const props=key==='office'?phase2ThreeDOfficeProps(o):'';
  const currentGood=document.querySelector('#sceneArt .phase2-3d.is-loaded .phase2-3d-plate')?.getAttribute('src')||'';
  const underlay=PHASE2_LAST_GOOD_PLATE||currentGood;
  return `<div class="phase2-3d phase2-3d--${key}" data-phase2-3d="${key}">
    <div class="phase2-3d-fallback" aria-hidden="true">${fallbackMarkup}</div>
    ${underlay?`<img class="phase2-3d-underlay" src="${underlay}" alt="" draggable="false">`:''}
    <img class="phase2-3d-plate" src="${plate.src}" alt="" draggable="false">
    ${props}<div class="phase2-3d-grain" aria-hidden="true"></div>
  </div>`;
}

function activatePhase2ThreeDPlate(root){
  const scene=root.querySelector('.phase2-3d'),plate=root.querySelector('.phase2-3d-plate'),underlay=root.querySelector('.phase2-3d-underlay');
  if(!scene||!plate)return;
  let settled=false;
  const loaded=()=>{if(settled||scene.isConnected===false)return;settled=true;PHASE2_LAST_GOOD_PLATE=plate.getAttribute('src')||'';scene.classList.add('is-loaded');if(underlay)setTimeout(()=>{if(scene.isConnected!==false)underlay.remove()},260)};
  const failed=()=>{if(settled||scene.isConnected===false)return;settled=true;scene.classList.add('is-fallback')};
  plate.addEventListener('load',loaded,{once:true});
  plate.addEventListener('error',failed,{once:true});
  if(plate.complete){
    requestAnimationFrame(()=>{if(plate.naturalWidth)loaded();else failed()});
  }
}

function preloadPhase2ThreeD(){
  if(typeof Image==='undefined')return;
  Object.keys(PHASE2_3D_ASSETS).forEach(key=>{const image=new Image();image.src=phase2ThreeDPath(key);PHASE2_3D_PRELOADS.push(image)});
  Object.values(PHASE2_3D_STATE_ASSETS).forEach(filename=>{const image=new Image();image.src=PHASE2_3D_ROOT+filename;PHASE2_3D_PRELOADS.push(image)});
}

preloadPhase2ThreeD();
