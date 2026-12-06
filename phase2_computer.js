/* 电脑全屏交互：密码、医疗系统与虚构证券交易。 */
const medTabs=['患者档案','病例','检查记录','药物记录'];
const stockTabs=['行情','资产','持仓及收益','交易记录'];
const symbols={ANL:'安岚医疗',LUC:'流明器材',MIR:'镜海传媒'};
const STOCK_TUTORIAL_VERSION=3;

function ensureStockTutorial(o){
  if(!o.stockTutorial||o.stockTutorial.version!==STOCK_TUTORIAL_VERSION){
    const previous=o.stockTutorial||{};
    o.stockTutorial={version:STOCK_TUTORIAL_VERSION,status:previous.version===STOCK_TUTORIAL_VERSION&&previous.status==='done'?'done':'active',lessonsSeen:0,sellQuoteRefreshed:false};
  }else{
    if(!['active','done'].includes(o.stockTutorial.status))o.stockTutorial.status='active';
    o.stockTutorial.lessonsSeen=Math.max(0,Math.min(4,Number(o.stockTutorial.lessonsSeen)||0));
    o.stockTutorial.sellQuoteRefreshed=!!o.stockTutorial.sellQuoteRefreshed;
  }
  return o.stockTutorial;
}
function stockTutorialStep(o){
  const guide=ensureStockTutorial(o),viewed=Array.isArray(o.stockViewed)?o.stockViewed:[],book=o.stock||{};
  if(guide.status==='done')return null;
  if(guide.lessonsSeen<4)return `lesson${guide.lessonsSeen+1}`;
  if(stockTabs.every(t=>viewed.includes(t))&&Number(book.bought)>0&&Number(book.sold)>0)return 'complete';
  if(Number(book.bought)<1)return 'buy';
  if(!viewed.includes('资产'))return 'assets';
  if(!viewed.includes('持仓及收益'))return 'holdings';
  if(!viewed.includes('交易记录'))return 'history';
  if(Number(book.sold)<1)return guide.sellQuoteRefreshed?'sell':'refreshSell';
  return 'complete';
}
function stockTutorialHTML(o,step){
  if(!step)return '';
  const holdings=o.stock&&o.stock.holdings?o.stock.holdings:{},held=Object.keys(symbols).find(s=>Number(holdings[s])>0),heldName=held?`${symbols[held]}（${held}）`:'仍有持仓的证券';
  const copy={
    lesson1:{progress:'1 / 4',title:'行情与报价',text:'先选中一只证券，查看它的名称和当前价格。刷新报价后，价格会随时间变化。'},
    lesson2:{progress:'2 / 4',title:'资产与余额',text:'资产页面会显示可用余额、持仓市值和总资产。下单前先确认余额够不够。'},
    lesson3:{progress:'3 / 4',title:'持仓及收益',text:'持仓页面会列出每只证券的数量、现价和浮动收益。卖出时不能超过持有数量。'},
    lesson4:{progress:'4 / 4',title:'交易记录',text:'交易记录会保存买入和卖出的方向、数量与成交价。看完四条指引后才能开始交易。'},
    buy:{progress:'开始交易',title:'完成一笔买入',text:'选中一只证券，在委托框输入数量，再点“买入”。总价不能超过可用余额。'},
    assets:{progress:'交易指引',title:'核对买入后的资产',text:'打开“资产”，查看买入后余额、持仓市值和总资产的变化。'},
    holdings:{progress:'交易指引',title:'查看持仓及收益',text:'打开“持仓及收益”，确认刚买入的证券数量和当前浮动收益。'},
    history:{progress:'交易指引',title:'核对交易记录',text:'打开“交易记录”，确认买入方向、数量和成交价已经写入。'},
    refreshSell:{progress:'交易指引',title:'刷新报价后卖出',text:'点“刷新下一报价”，再选中仍有持仓的证券。'},
    sell:{progress:'交易指引',title:'完成一笔卖出',text:`选中${heldName}，输入不超过持仓的数量，再点“卖出”。`},
    complete:{progress:'完成',title:'交易功能校验完成',text:'四个页面均已查看，买入与卖出也都留下了成交记录。'}
  }[step];
  const next=step.startsWith('lesson')?`<button id="stockTutorialNext" class="stock-tutorial-primary">${step==='lesson4'?'开始交易':'下一条'}</button>`:'';
  const finish=step==='complete'?'<button id="stockTutorialFinish" class="stock-tutorial-primary">收起指引</button>':'';
  return `<section class="stock-tutorial-card stock-tutorial-card--${step}" aria-live="polite"><div class="stock-tutorial-copy"><div class="stock-tutorial-heading"><strong>交易指引</strong><span>${copy.progress}</span></div><h3>${copy.title}</h3><p>${copy.text}</p></div>${next}${finish}</section>`;
}
function bindStockTutorial(){
  const o=state.office,guide=ensureStockTutorial(o);
  const next=document.getElementById('stockTutorialNext'),finish=document.getElementById('stockTutorialFinish');
  if(next)next.onclick=()=>{guide.lessonsSeen=Math.min(4,guide.lessonsSeen+1);persist();renderComputer()};
  if(finish)finish.onclick=()=>{guide.status='done';persist();renderComputer()};
}
function ensureStockTutorialStyles(){
  if(document.getElementById('stockTutorialStyles'))return;
  const style=document.createElement('style');style.id='stockTutorialStyles';style.textContent=`
    .stock-tutorial-card{position:fixed;top:15%;right:24px;z-index:60;display:flex;flex-direction:column;gap:14px;width:min(350px,30vw);min-width:270px;padding:18px 20px;border:1px solid var(--stock-guide-color,#d4ad70);border-left:5px solid var(--stock-guide-color,#d4ad70);background:linear-gradient(145deg,#26342fef,#17211ff2);box-shadow:0 12px 30px #0508079c;color:#e4ddc9;backdrop-filter:blur(8px)}
    .stock-app--guided main{padding-right:min(390px,34vw)}
    .stock-tutorial-card--lesson1,.stock-tutorial-card--buy{--stock-guide-color:#dfad6d}.stock-tutorial-card--lesson2,.stock-tutorial-card--assets{--stock-guide-color:#83b8a1}.stock-tutorial-card--lesson3,.stock-tutorial-card--holdings{--stock-guide-color:#8bb4ce}.stock-tutorial-card--lesson4,.stock-tutorial-card--history,.stock-tutorial-card--refreshSell,.stock-tutorial-card--sell{--stock-guide-color:#d68f7d}.stock-tutorial-card--complete{--stock-guide-color:#b9c993}
    .stock-tutorial-heading{display:flex;align-items:center;gap:12px;margin-bottom:8px;color:var(--stock-guide-color,#e4bd82);letter-spacing:.08em}.stock-tutorial-heading span{padding:2px 7px;border:1px solid color-mix(in srgb,var(--stock-guide-color,#796b50) 60%,transparent);color:#d5d0bf;font-size:12px;letter-spacing:0}
    .stock-tutorial-card h3{margin:2px 0 8px;font-size:19px;color:var(--stock-guide-color,#f0d09d)}.stock-tutorial-card p{margin:0;line-height:1.65;font-size:14px;color:#eee9db}
    .stock-tutorial-card button{align-self:flex-start;border:1px solid var(--stock-guide-color,#756b56);background:#34433b;color:#f5edd8;padding:9px 15px;font-size:14px}.stock-tutorial-card button.stock-tutorial-primary{background:var(--stock-guide-color,#71593c);color:#19211d;font-weight:700}
    .trade-actions button:disabled{opacity:.4;cursor:not-allowed;filter:grayscale(.8)}
    .stock-tutorial-target{position:relative;z-index:1;animation:stockTutorialTarget 1.8s ease-in-out infinite}
    @keyframes stockTutorialTarget{0%,100%{box-shadow:0 0 0 1px #d7b37166,0 0 0 #e9ca8f00}50%{box-shadow:0 0 0 1px #e8c98f,0 0 18px 3px #e9ca8f55}}
    @media(max-width:900px){.stock-tutorial-card{top:auto;right:12px;bottom:56px;width:min(340px,calc(100vw - 24px));min-width:0;padding:13px 15px}.stock-app--guided main{padding-right:12px}.stock-tutorial-card h3{font-size:16px}.stock-tutorial-card p{font-size:12px}}
  `;document.head.appendChild(style);
}
function enterComputer(){state.phase='office_computer';state.objective='';state.office.computerApp=state.office.computerUnlocked?'desktop':'lock';render();persist()}
function computerNextStep(o){return o.readyHome||Phase2Rules.canComplete(o)?'退出电脑，继续探索':'要不看看电脑有什么？'}
function exitComputer(){if(!isComputerActive())return;if(state.office.readyHome||Phase2Rules.canComplete(state.office)){enterHome();return}state.phase='office_explore';state.objective=state.office.supplyUsed?computerNextStep(state.office):'寻找补给药品';render();persist()}
function renderComputer(){const o=state.office,screen=$('computerScreen');ensureStockTutorialStyles();screen.className='computer-screen '+(o.computerApp==='stock'?'stock-mode':'medical-mode');
  if(!o.computerUnlocked){screen.innerHTML=`<div class="pc-lock"><p class="pc-caption">安岚医院 · 工作终端</p><h2>请输入四位密码</h2><p>提示：梦样状态病例初次接诊记录</p><input id="pcPassword" type="text" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="四位密码" placeholder="····"><div class="pc-keypad">${[1,2,3,4,5,6,7,8,9,'清除',0,'确认'].map(n=>`<button data-key="${n}">${n}</button>`).join('')}</div><p id="pcError" class="pc-error"></p><button id="pcLeave">离开电脑 [ESC]</button></div>`;bindPassword();return}
  let app='';if(o.computerApp==='desktop')app=`<div class="pc-desktop"><button id="openMedical" class="desktop-icon"><span class="desktop-glyph">✚</span><span>医疗系统</span></button><p class="pc-wallpaper">安岚医院 · 精神科工作站</p></div>`;
  if(o.computerApp==='medical')app=medicalHTML();
  if(o.computerApp==='stock')app=stockHTML();
  screen.innerHTML=`<div class="pc-topline"><span>ANLAN · WORKSTATION 04721</span><button id="pcExit">退出屏幕 [ESC]</button></div><div class="pc-app-area">${app}</div><div class="pc-taskbar"><button id="pcHome">桌面</button><button id="pcMedical">医疗系统</button><div class="pc-folder-wrap"><button id="pcFolder" class="folded-app">⌄ <i class="red-dot"></i></button>${o.folderOpen?`<div class="pc-folder-pop"><button id="pcStock">股票系统</button></div>`:''}</div><span class="pc-clock">STAFF ID: 04721</span></div>`;
  $('pcExit').onclick=exitComputer;$('pcHome').onclick=()=>{o.computerApp='desktop';renderComputer()};$('pcMedical').onclick=()=>openMedical();$('pcFolder').onclick=()=>{o.folderOpen=!o.folderOpen;renderComputer()};if($('pcStock'))$('pcStock').onclick=()=>openStock();if($('openMedical'))$('openMedical').onclick=()=>openMedical();
  if(o.computerApp==='medical')bindMedical();if(o.computerApp==='stock'){bindStock();bindStockTutorial()}
}
function bindPassword(){const input=$('pcPassword');input.focus();input.oninput=()=>input.value=input.value.replace(/\D/g,'').slice(0,4);input.onkeydown=e=>{if(e.key==='Enter')submitPassword()};document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{const k=b.dataset.key;if(k==='清除')input.value='';else if(k==='确认')submitPassword();else input.value=(input.value+k).slice(0,4);input.focus()});$('pcLeave').onclick=exitComputer}
function submitPassword(){const val=$('pcPassword').value;if(val==='0041'){state.office.computerUnlocked=true;state.office.computerApp='desktop';if(!state.clues.includes('电脑已解锁'))state.clues.push('电脑已解锁');tone(540,.22);renderComputer();if(state.office.supplyUsed)checkpoint('电脑解锁');else persist()}else{$('pcError').textContent=val==='0314'?'0314 像是一条日期线索。书架上或许有记录。':'密码不正确。';tone(95,.2)}}
function medicalTourHTML(o){
  const viewed=Array.isArray(o.medicalViewed)?o.medicalViewed:[],visitedCount=medTabs.filter(tab=>viewed.includes(tab)).length,next=medTabs.find(tab=>!viewed.includes(tab));
  const pageHelp={'患者档案':'核对档案号、年龄和当前资料状态。','病例':'查看初次接诊日期、症状描述与访谈结论。','检查记录':'对照体力和精神指标，留意记录人和备注。','药物记录':'查看当日补给和保管位置，确认药物信息。'};
  const nextHelp=next?`接下来点击左侧“${next}”继续查看。`:'四个页面都已查看，可以切换到桌面继续了解其他系统。';
  return `<section class="medical-tour" aria-live="polite"><div class="medical-tour-heading"><strong>医疗系统导览</strong><span>${visitedCount} / ${medTabs.length} 页面</span></div><h3>正在查看：${o.medicalTab}</h3><p>${pageHelp[o.medicalTab]||'查看当前页面的医疗记录。'}</p><small class="medical-tour-next">${nextHelp}</small></section>`;
}
function openMedical(){const o=state.office;o.computerApp='medical';o.medicalTab=o.medicalTab||medTabs[0];markViewed(o.medicalViewed,o.medicalTab);renderComputer();persist();maybeCompletePhase2()}
function medicalHTML(){const o=state.office,tab=o.medicalTab;let body='';
  if(tab==='患者档案')body=`<h2>患者档案</h2><div class="med-record"><p>档案号　C-0417</p><p>姓名　？？？　　性别　男　　年龄　35</p><p>资料状态　观察中</p></div>`;
  if(tab==='病例')body=`<h2>病例</h2><div class="med-record"><h3>C-0417</h3><p>初次接诊：2009-03-14</p><p>幻觉、梦样状态及短时谵妄。访谈时意识清晰度正常。</p></div>`;
  if(tab==='检查记录')body=`<h2>检查记录</h2><div class="med-record"><p>体力指标：${state.stamina} / 100</p><p>精神稳定指标：${state.sanity} / 100</p><p>记录人：RUM · 04721</p><p>备注：需继续观察。</p></div>`;
  if(tab==='药物记录')body=`<h2>药物记录</h2><div class="med-record"><p>当日补给：${o.supplyUsed?Phase2Rules.supplyName(state.pill)+' · 已领用':'待核对'}</p><p>保管处：办公室中层抽屉</p><p>其余记录：？？？</p></div>`;
  const viewed=Array.isArray(o.medicalViewed)?o.medicalViewed:[],nextTab=medTabs.find(t=>!viewed.includes(t));
  return `<div class="medical-app"><aside><h2>安岚医院</h2><p>医疗信息系统</p>${medTabs.map(t=>`<button class="med-tab ${t===tab?'selected':''} ${viewed.includes(t)?'viewed':''} ${t===nextTab?'tour-next':''}" data-medtab="${t}">${t}</button>`).join('')}</aside><main>${medicalTourHTML(o)}${body}</main></div>`;
}
function bindMedical(){document.querySelectorAll('[data-medtab]').forEach(b=>b.onclick=()=>{state.office.medicalTab=b.dataset.medtab;markViewed(state.office.medicalViewed,b.dataset.medtab);renderComputer();persist();maybeCompletePhase2()})}
function openStock(){const o=state.office;o.computerApp='stock';o.folderOpen=false;o.stockTab=o.stockTab||stockTabs[0];markViewed(o.stockViewed,o.stockTab);ensureStockTutorial(o);renderComputer();persist();maybeCompletePhase2()}
function stockHTML(){const o=state.office,b=o.stock,total=Phase2Rules.equity(b),tab=o.stockTab,guideStep=stockTutorialStep(o),guide=ensureStockTutorial(o),tradeLocked=guide.status!=='done'&&guide.lessonsSeen<4;let body='';
  if(tab==='行情')body=`<div class="stock-market"><div><h2>行情 · 第 ${b.tick+1} 报价</h2><div class="quotes">${Object.keys(symbols).map(s=>`<button class="quote ${b.selected===s?'selected':''}" data-symbol="${s}"><strong>${s}</strong><span>${symbols[s]}</span><b>${Phase2Rules.stockPrice(s,b.tick).toFixed(2)}</b></button>`).join('')}</div>${stockChart(b.selected,b.tick)}<button id="nextQuote" class="${guideStep==='refreshSell'?'stock-tutorial-target':''}">刷新下一报价</button></div><div class="trade-box ${guideStep==='buy'||guideStep==='sell'?'stock-tutorial-target':''}"><h3>委托交易</h3><p>${symbols[b.selected]} · ${Phase2Rules.stockPrice(b.selected,b.tick).toFixed(2)} / 股</p><label>数量 <input id="tradeQty" type="number" min="1" max="99" value="${o.tradeQty||1}"></label><div class="trade-actions"><button id="tradeBuy" ${tradeLocked?'disabled':''}>买入</button><button id="tradeSell" ${tradeLocked?'disabled':''}>卖出</button></div><p id="tradeMessage">${o.tradeMessage||''}</p></div></div>`;
  if(tab==='资产')body=`<h2>资产</h2><div class="stock-cards"><div>可用余额<strong>${b.cash.toFixed(2)}</strong></div><div>持仓市值<strong>${(total-b.cash).toFixed(2)}</strong></div><div>总资产<strong>${total.toFixed(2)}</strong></div></div>`;
  if(tab==='持仓及收益')body=`<h2>持仓及收益</h2><table><thead><tr><th>证券</th><th>数量</th><th>现价</th><th>浮动收益</th></tr></thead><tbody>${Object.keys(symbols).map(s=>`<tr><td>${symbols[s]}</td><td>${b.holdings[s]}</td><td>${Phase2Rules.stockPrice(s,b.tick).toFixed(2)}</td><td>${(b.holdings[s]*Phase2Rules.stockPrice(s,b.tick)-(b.costBasis?.[s]||0)).toFixed(2)}</td></tr>`).join('')}</tbody></table>`;
  if(tab==='交易记录')body=`<h2>交易记录</h2>${b.history.length?`<table><thead><tr><th>报价</th><th>方向</th><th>证券</th><th>数量</th><th>成交价</th></tr></thead><tbody>${b.history.map(h=>`<tr><td>${h.tick+1}</td><td>${h.side==='buy'?'买入':'卖出'}</td><td>${h.symbol}</td><td>${h.quantity}</td><td>${h.price.toFixed(2)}</td></tr>`).join('')}</tbody></table>`:'<p>暂无成交记录。</p>'}`;
  const targetTab={assets:'资产',holdings:'持仓及收益',history:'交易记录',refreshSell:'行情',sell:'行情'}[guideStep];
  return `<div class="stock-app ${guideStep?'stock-app--guided':''}"><header><div><strong>WAVE / MARKET</strong><small>模拟交易终端</small></div><div class="stock-equity">资产 ${total.toFixed(2)}</div></header><nav>${stockTabs.map(t=>`<button class="stock-tab ${t===tab?'selected':''} ${t===targetTab?'stock-tutorial-target':''}" data-stocktab="${t}">${t}</button>`).join('')}</nav><main>${stockTutorialHTML(o,guideStep)}${body}</main></div>`;
}
function stockChart(symbol,tick){const prices=[];for(let i=0;i<=tick;i++)prices.push(Phase2Rules.stockPrice(symbol,i));const points=prices.map((p,i)=>`${20+i*46},${150-p*3}`).join(' ');return `<svg class="stock-chart" viewBox="0 0 370 180" aria-label="${symbol} 行情走势"><path d="M20 150h335M20 30v120" stroke="#5d6f67" fill="none"/><polyline points="${points}" fill="none" stroke="#d0ad72" stroke-width="3"/>${prices.map((p,i)=>`<circle cx="${20+i*46}" cy="${150-p*3}" r="3" fill="#efd7aa"/>`).join('')}</svg>`}
function bindStock(){const o=state.office;document.querySelectorAll('[data-stocktab]').forEach(b=>b.onclick=()=>{o.stockTab=b.dataset.stocktab;markViewed(o.stockViewed,o.stockTab);renderComputer();persist();maybeCompletePhase2()});if(o.stockTab!=='行情')return;
  document.querySelectorAll('[data-symbol]').forEach(b=>b.onclick=()=>{o.stock.selected=b.dataset.symbol;renderComputer()});$('tradeQty').oninput=e=>o.tradeQty=Number(e.target.value)||1;
  $('tradeBuy').onclick=()=>executeTrade('buy');$('tradeSell').onclick=()=>executeTrade('sell');$('nextQuote').onclick=()=>{const guide=ensureStockTutorial(o);if(stockTutorialStep(o)==='refreshSell')guide.sellQuoteRefreshed=true;o.stock.tick=Math.min(7,o.stock.tick+1);o.tradeMessage='报价已刷新。';persist();if(Phase2Rules.equity(o.stock)<=0)showBadEnding(3);else renderComputer()};
}
function executeTrade(side){const o=state.office,guide=ensureStockTutorial(o);if(guide.status!=='done'&&guide.lessonsSeen<4){o.tradeMessage='请先看完右侧四条交易指引。';persist();renderComputer();return}const qty=Number($('tradeQty').value),result=Phase2Rules.trade(o.stock,side,o.stock.selected,qty);if(result.error)o.tradeMessage=result.error;else{o.stock=result.book;o.tradeMessage=`${side==='buy'?'买入':'卖出'}成交：${qty} 股 · ${symbols[o.stock.selected]}`;tone(side==='buy'?390:310,.14)}persist();if(Phase2Rules.equity(o.stock)<=0){showBadEnding(3);return}renderComputer();maybeCompletePhase2()}
function markViewed(list,value){if(!list.includes(value))list.push(value)}
function maybeCompletePhase2(){if(Phase2Rules.canComplete(state.office))completePhase2()}
function completePhase2(){if(state.office.readyHome)return;state.office.readyHome=true;checkpoint('双系统已浏览');if(state.phase==='office_computer'){renderComputer();tone(460,.13)}}
function renderChapterComplete(){$('computerScreen').className='computer-screen chapter-complete';$('computerScreen').innerHTML=`<div class="chapter-complete-content"><p>CHILDDREAM</p><h2>未完待续</h2><div class="thin-rule"></div><button id="completeMenu">返回主菜单</button></div>`;$('completeMenu').onclick=()=>{state.phase='menu';render()}}
