/*
 * 第一阶段 3D 美术实验层。
 * 只替换“首次醒来 → 服药昏迷”的视觉资源；原 SVG 始终保留为图片加载失败时的回退。
 */
const FIRST_STAGE_3D_ROOT='assets/3d_prologue/';
const PHASE2_PROP_ROOT='assets/3d_phase2/props/';
const FIRST_STAGE_3D_ASSETS={
  ward:'ward-base.png',
  hallWestOut:'hall-west-out.png',
  hallExamOut:'hall-exam-out.png',
  hallExamReturn:'hall-exam-return.png',
  hallWardReturn:'hall-ward-return.png',
  exam:'exam-base.png',
  doctor:'rum-doctor.png',
  doctorDialogue:'rum-doctor-dialogue.png',
  hands:'boy-hands.png',
  gown:'boy-gown-body.png'
};
const FIRST_STAGE_3D_PRELOADS=[];
let FIRST_STAGE_LAST_GOOD_PLATE='';

function firstStage3DPath(name){return FIRST_STAGE_3D_ROOT+FIRST_STAGE_3D_ASSETS[name]}

function firstStage3DSceneKey(scene,phase){
  if(scene==='ward')return 'ward';
  if(scene==='exam')return 'exam';
  const returning=String(phase||'').startsWith('return');
  if(scene==='hall1')return returning?'hallWardReturn':'hallWestOut';
  if(scene==='hall2')return returning?'hallExamReturn':'hallExamOut';
  return 'ward';
}

function firstStage3DDoctor(scene,phase){
  const visible=(scene==='ward'&&['wake','ward_explore','follow'].includes(phase))||
    (scene==='hall1'&&phase==='hall_out1')||
    (scene==='hall2'&&phase==='hall_out2')||scene==='exam';
  if(!visible)return '';
  let placement='exam';
  if(scene==='ward')placement=phase==='follow'?'ward-follow':'ward';
  else if(scene==='hall1')placement='hall-west';
  else if(scene==='hall2')placement='hall-exam';
  else if(scene==='exam'&&['exam_arm','exam_hold'].includes(phase))placement='exam-check';
  return `<img class="scene3d-foreground scene3d-doctor scene3d-doctor--${placement}" src="${firstStage3DPath('doctor')}" alt="" draggable="false">`;
}

function firstStage3DProps(scene,phase){
  let props='';
  if(scene==='ward'){
    props+='<div class="scene3d-sign scene3d-sign--ward">精神科-巴恩</div>';
    if(phase==='ward_pill')props+='<div class="scene3d-foreground scene3d-pill-tray" aria-hidden="true"><img class="red" src="'+PHASE2_PROP_ROOT+'red-capsule.png" alt=""><img class="blue" src="'+PHASE2_PROP_ROOT+'blue-capsule.png" alt=""></div>';
  }
  if(scene==='hall1'&&!String(phase).startsWith('return'))props+='<div class="scene3d-sign scene3d-sign--ward-hall">精神科-巴恩</div>';
  if(scene==='hall2'&&!String(phase).startsWith('return'))props+='<div class="scene3d-sign scene3d-sign--exam">检查区域</div>';
  return props;
}

function firstStage3DScene(scene,phase,fallbackMarkup){
  const key=firstStage3DSceneKey(scene,phase);
  const plateSrc=firstStage3DPath(key);
  const currentGood=document.querySelector('#sceneArt .scene3d.is-loaded .scene3d-plate')?.getAttribute('src')||'';
  const underlay=FIRST_STAGE_LAST_GOOD_PLATE||currentGood;
  return `<div class="scene3d scene3d--${key}" data-scene3d="${key}">
    <div class="scene3d-fallback" aria-hidden="true">${fallbackMarkup}</div>
    ${underlay?`<img class="scene3d-underlay" src="${underlay}" alt="" draggable="false">`:''}
    <img class="scene3d-plate" src="${plateSrc}" alt="" draggable="false">
    ${firstStage3DDoctor(scene,phase)}${firstStage3DProps(scene,phase)}
    <div class="scene3d-grain" aria-hidden="true"></div>
  </div>`;
}

function activateFirstStage3DPlate(root){
  const scene=root.querySelector('.scene3d'),plate=root.querySelector('.scene3d-plate'),underlay=root.querySelector('.scene3d-underlay');
  if(!scene||!plate)return;
  let settled=false;
  const loaded=()=>{if(settled||scene.isConnected===false)return;settled=true;FIRST_STAGE_LAST_GOOD_PLATE=plate.getAttribute('src')||'';scene.classList.add('is-loaded');if(underlay)setTimeout(()=>{if(scene.isConnected!==false)underlay.remove()},220)};
  const failed=()=>{if(settled||scene.isConnected===false)return;settled=true;scene.classList.add('is-fallback')};
  plate.addEventListener('load',loaded,{once:true});plate.addEventListener('error',failed,{once:true});
  if(plate.complete){
    requestAnimationFrame(()=>{if(plate.naturalWidth)loaded();else failed()});
  }
}

function preloadFirstStage3D(){
  if(typeof Image==='undefined')return;
  Object.keys(FIRST_STAGE_3D_ASSETS).forEach(key=>{const image=new Image();image.src=firstStage3DPath(key);FIRST_STAGE_3D_PRELOADS.push(image)});
}

function firstStageHands3D(pillColor=null){
  const pill=pillColor==='red'?'red-capsule.png':pillColor==='blue'?'blue-capsule.png':'';
  return `<div class="hands3d" aria-hidden="true"><img src="${firstStage3DPath('hands')}" alt="" draggable="false">${pill?`<img class="hands3d-pill" src="${PHASE2_PROP_ROOT}${pill}" alt="">`:''}</div>`;
}

function firstStageBody3D(){
  return `<div class="body3d" aria-hidden="true"><img src="${firstStage3DPath('gown')}" alt="" draggable="false"></div>`;
}

function firstStageInspection3D(type){
  if(type==='hands')return `<div class="inspection3d inspection3d--hands">${firstStageHands3D()}</div>`;
  if(type==='gown')return `<div class="inspection3d inspection3d--gown">${firstStageBody3D()}</div>`;
  if(type==='band')return '<div class="inspection3d inspection3d--wristband"><img src="assets/3d_prologue/barn-wristband-inspect-v1.png" alt="精神科-巴恩的病人腕带" draggable="false"><span>精神科-巴恩</span></div>';
  return '';
}

function firstStageDoctorPortrait3D(){
  return `<img class="doctor3d-portrait" src="${firstStage3DPath('doctorDialogue')}" alt="RUM 医生" draggable="false">`;
}

