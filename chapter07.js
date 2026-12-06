/* Chapter 07 uses the existing save and inventory bridge while keeping its room logic isolated. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const rooms = {
    study: { title: '书房 · 屏幕里的客厅', image: 'assets/3d_home/study-base.png', next: 'assets/3d_home/living-base.png' },
    living: { title: '客厅 · 电视里的木屋', image: 'assets/3d_home/living-base.png', next: 'assets/3d_home/fjord-cabin-base.png' },
    cabin: { title: '海边木屋 · 镜片里的病房', image: 'assets/3d_home/fjord-cabin-base.png', next: 'assets/3d_phase2/chapter07-resuscitation-room-v1.png' },
    emergency: { title: '抢救室 · 最后一份报道', image: 'assets/3d_phase2/chapter07-resuscitation-room-v1.png' }
  };
  const evidence = {
    loss: { title: '股票亏损单', image: 'assets/3d_home/stock-loss-file.png', text: '追加保证金失败，账户强制平仓。教育信托账户的转入记录仍留在流水上。' },
    trust: { title: '信托清零回执', image: 'assets/3d_home/trust-passbook.svg', text: '受益人 Barn，余额 0.00。款项转入 James 的交易账户，回执末尾留有他的签名。' },
    medicine: { title: '急救药瓶', image: 'assets/3d_home/bottle-paper-v1.png', text: 'Jin 的急救药瓶已经空了。瓶盖内侧留下当晚急救的时间记录。' },
    article: { title: '完整新闻报道', image: '', text: '安岚地方报：James 的证券账户出现重大亏损后，Barn 的教育信托资金被转入该账户。此后，Jin 因突发心脏疾病送医，经抢救无效去世。James 随后因意识状态异常入院接受观察。原定的北境峡湾之行未能成行。' }
  };
  const art = { compass: 'assets/3d_home/blue-ring-octopus-charm.png', red: 'assets/3d_phase2/props/red-capsule.png', blue: 'assets/3d_home/blue-tablets.png' };
  const bankStub = { id: 'chapter07-bank-stub', name: '银行冻结通知存根', image: 'assets/3d_home/bank-freeze-stub.svg', description: 'Barn 的教育信托账户。银行通知签发日期：03 月 14 日。存根提示核对账户回执上的日期。' };
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  let data = null;
  let entry = null;
  let bridge = null;
  let tick = 0;
  let gaze = 0;
  let hold = 0;
  let failureTimers = [];
  let drag = null;
  let note = '';
  let previousObjective = '';
  let previousMeters = null;

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const active = () => !!data && !$('chapter07').classList.contains('hidden');
  const allFound = () => Object.values(data.found).filter(Boolean).length;
  function queueFailure(fn, delay) {
    const id = window.setTimeout(() => { failureTimers = failureTimers.filter(timer => timer !== id); fn(); }, delay);
    failureTimers.push(id);
  }
  function clearFailure() {
    for (const id of failureTimers) clearTimeout(id);
    failureTimers = [];
    $('c07Death').classList.remove('is-black', 'is-flashback');
    $('c07DeathCaption').textContent = '记忆从高处坠落';
    $('c07FailureLine').textContent = '';
    $('c07FailureLine').classList.remove('is-visible');
  }
  function stateForNew(hasJamesBlue) {
    return { version: 2, room: 'study', stamina: 25, sanity: 25, red: 0, blue: 0,
      jamesBlue: !!hasJamesBlue, redFound: false, cabinBlueFound: false, bankStubFound: false, trustInspected: false,
      found: { loss: false, trust: false, medicine: false, article: false },
      focusDone: false, compassMarked: false, telescopeAligned: false,
      articleOrder: [], dangerLeft: null, elapsed: 0, naturalSeconds: 0, died: false, transitioning: false };
  }
  function snapshot() { return { version: 2, data: clone(data), entry: clone(entry) }; }
  function checkpoint(label) { bridge?.onSave?.(snapshot(), label); }
  function startClock() {
    clearInterval(tick);
    tick = window.setInterval(() => {
      if (!active() || data.died || data.transitioning || $('c07Modal').dataset.kind === 'pause') return;
      data.elapsed++;
      data.naturalSeconds++;
      if (data.naturalSeconds >= 30) {
        data.naturalSeconds = 0;
        data.stamina = Math.max(0, data.stamina - 1);
        data.sanity = Math.max(0, data.sanity - 1);
      }
      if (data.stamina <= 0 || data.sanity <= 0) { die('体力或精神耗尽，折叠空间吞没了你的意识。'); return; }
      if (data.stamina <= 15 || data.sanity <= 15) {
        if (data.dangerLeft === null) data.dangerLeft = 90;
        else data.dangerLeft--;
        if (data.dangerLeft <= 0) { die('危险状态持续了太久，James 从医院高处坠下。'); return; }
      } else data.dangerLeft = null;
      updateMeters();
    }, 1000);
  }
  function stop() {
    clearInterval(tick); clearInterval(gaze); clearTimeout(hold);
    clearFailure();
    drag?.cleanup?.(); drag = null;
    tick = 0; gaze = 0; hold = 0;
    $('chapter07').classList.add('hidden');
    $('c07Transition').classList.add('hidden');
    $('c07Transition').classList.remove('is-running', 'is-coast', 'is-dizzy');
    $('c07Octopus').classList.add('hidden');
    $('c07Death')?.classList.add('hidden');
  }
  function begin(options) {
    stop();
    bridge = options;
    previousObjective = ''; previousMeters = null;
    data = stateForNew(options.hasJamesBlue);
    entry = clone(data);
    $('chapter07').classList.remove('hidden');
    closeModal();
    note = '点击书桌抽屉和账单寻找线索。操作前会显示消耗。';
    render(); checkpoint('07 · 书房入口'); startClock();
  }
  function resume(saved, options) {
    if (!saved || saved.version !== 2 || !saved.data || !rooms[saved.data.room]) { begin(options); return; }
    stop(); bridge = options; data = clone(saved.data); entry = clone(saved.entry || saved.data);
    previousObjective = ''; previousMeters = null;
    data.died = false; data.transitioning = false;
    $('chapter07').classList.remove('hidden'); closeModal();
    note = '已恢复第七章检查点。'; render(); bridge?.onSync?.(snapshot()); startClock();
  }
  function updateMeters() {
    if (previousMeters) {
      for (const [key, element] of [['stamina', $('c07StaminaBar').parentElement], ['sanity', $('c07SanityBar').parentElement]]) {
        if (element && data[key] < previousMeters[key]) {
          element.classList.remove('c07-meter-loss'); void element.offsetWidth; element.classList.add('c07-meter-loss');
        }
      }
    }
    previousMeters = { stamina: data.stamina, sanity: data.sanity };
    $('c07Stamina').textContent = data.stamina;
    $('c07Sanity').textContent = data.sanity;
    $('c07StaminaBar').value = data.stamina;
    $('c07SanityBar').value = data.sanity;
    const clock = $('c07Countdown');
    clock.classList.toggle('hidden', data.dangerLeft === null);
    if (data.dangerLeft !== null) clock.textContent = `危险倒计时 ${String(Math.floor(data.dangerLeft / 60)).padStart(2, '0')}:${String(data.dangerLeft % 60).padStart(2, '0')}`;
    $('chapter07').classList.toggle('c07-danger', data.stamina <= 15 || data.sanity <= 15);
  }
  function button(id, label, disabled = false) { return `<button type="button" data-c07="${id}" ${disabled ? 'disabled' : ''}>${label}</button>`; }
  function objective() {
    if (data.room === 'study') return !data.found.loss ? '股票亏损了……那份账单还在书房。' : !data.focusDone ? '对，还有 Barn 的信托基金……我要去客厅找找。' : !data.compassMarked ? '屏幕里的客厅怎么会越来越近？指南针也许知道方向。' : '那间客厅像在等我。';
    if (data.room === 'living') return !data.found.trust ? (data.bankStubFound ? '银行的日期……相框背后的回执也许能对上。' : 'Barn 的信托基金……电视柜下层好像有张旧存根。') : !data.focusDone ? '钱到底去了哪里？电视里的木屋让我想起那次旅行。' : !data.compassMarked ? '画面深处有蓝光。指南针又在发烫。' : '我得看清木屋里还留下了什么。';
    if (data.room === 'cabin') return !data.found.medicine ? 'Jin 的药呢？旅行箱里应该还留着。' : '海面下有什么？那架望远镜还能用。';
    return !data.found.article ? '账单、回执和药瓶……还缺最后一段完整的记录。' : '照片上的海岸线……我记得那里。';
  }
  function inheritedItems() { return (bridge?.getInventory?.() || bridge?.legacyInventory || []).filter((item) => !String(item.id).startsWith('chapter07-')); }
  function inheritedClues() { return (bridge?.getClues?.() || bridge?.legacyClues || []).filter((item) => !String(item.id).startsWith('chapter07-')); }
  function inventoryItems() {
    const items = [];
    for (const item of inheritedItems()) items.push(item.id === 'octopusCompass'
      ? { id: 'compass', name: item.name || '八爪指南针', image: bridge?.artFor?.(item) || art.compass, count: 1, type: 'compass' }
      : { id: `old-${item.id}`, name: item.name || item.id, image: bridge?.artFor?.(item) || 'assets/3d_phase2/props/patient-case-file.png', count: item.quantity || 1, type: 'legacy', description: item.description || (typeof inventoryDescription === 'function' ? inventoryDescription(item) : '') });
    if (!items.some(item => item.type === 'compass')) items.push({ id: 'compass', name: '八爪指南针', image: art.compass, count: 1, type: 'compass', virtual: true });
    if (data.red) items.push({ id: 'red', name: '红药', image: art.red, count: data.red, type: 'medicine' });
    if (data.jamesBlue) items.push({ id: 'james-blue', name: 'James 给的蓝药', image: art.blue, count: 1, type: 'medicine' });
    if (data.blue) items.push({ id: 'blue', name: '蓝药', image: art.blue, count: data.blue, type: 'medicine' });
    return items;
  }
  function itemTile(item, quick = false) { return `<button type="button" class="c07-item${quick ? ' c07-item--quick' : ' shared-inventory-tile'}" data-c07-item="${escapeHtml(item.id)}" title="${escapeHtml(item.name)}${item.type === 'compass' ? ' · 拖到手中' : ''}"><img src="${escapeHtml(item.image)}" alt=""><span>${escapeHtml(item.name)}</span>${item.count > 1 ? `<b>×${item.count}</b>` : ''}</button>`; }
  function renderInventory() {
    const items = inventoryItems();
    $('c07Quickbar').innerHTML = items.slice(0, 6).map((item) => itemTile(item, true)).join('') + Array.from({ length: Math.max(0, 6 - items.length) }, () => '<span class="c07-empty-slot"></span>').join('');
  }
  function hotspot(id, label, css) { return `<button type="button" class="c07-hotspot ${css}" data-c07-hotspot="${id}" aria-label="${label}" title="${label}"></button>`; }
  function sceneHotspots() {
    if (data.room === 'study') return `${!data.redFound ? '<img class="c07-prop c07-prop--red" src="assets/3d_phase2/props/red-capsule.png" alt="">' + hotspot('take-red', '打开桌边药盒，体力 −2', 'c07-hs-red') : ''}${!data.found.loss ? hotspot('take-loss', '检查书桌上的股票亏损单，体力 −14、精神 −4', 'c07-hs-loss') : ''}`;
    if (data.room === 'living') return `${!data.bankStubFound ? '<img class="c07-prop c07-prop--stub" src="assets/3d_home/bank-freeze-stub.svg" alt="">' + hotspot('take-stub', '查看电视柜下层的旧存根', 'c07-hs-stub') : ''}${!data.found.trust ? hotspot('trust', '查看家庭合影后的银行回执，精神 −6', 'c07-hs-trust') : ''}`;
    if (data.room === 'cabin') return `${!data.cabinBlueFound ? '<img class="c07-prop c07-prop--blue" src="assets/3d_home/blue-tablets.png" alt="">' + hotspot('take-blue', '打开旅行箱侧袋，体力 −2', 'c07-hs-blue') : ''}${!data.found.medicine ? hotspot('take-medicine', '检查旅行箱底部的急救药瓶，体力 −8、精神 −5', 'c07-hs-medicine') : ''}${hotspot('scope-view', '查看望远镜里的海面', 'c07-hs-scope')}`;
    return !data.found.article ? hotspot('article', '检查打印机并核对报道，精神 −12、体力 −4', 'c07-hs-printer') : hotspot('coast', '展开报纸上的海岸照片', 'c07-hs-paper');
  }
  function actions() {
    if (data.room === 'study') return [
      !data.redFound && button('take-red', '打开药盒 · 体力 −2'),
      data.red > 0 && button('use-red', '服用红药 · 体力 +70'),
      !data.found.loss && button('take-loss', '核对账单并拉开文件柜 · 体力 −14 / 精神 −4'),
      data.found.loss && !data.focusDone && button('focus', '注视电脑中的客厅 · 精神持续下降至13'),
      data.focusDone && !data.compassMarked && button('compass', '使用八爪指南针 · 无消耗'),
      data.compassMarked && button('cross', '长按电脑屏幕 · 穿越体力 −12 / 精神 −2')
    ].filter(Boolean).join('');
    if (data.room === 'living') return [
      data.jamesBlue && button('use-james-blue', '服用 James 给的蓝药 · 精神 +80'),
      !data.found.trust && button('trust', '对照相框与通知 · 体力 −8 / 精神 −6；需精神≥50'),
      data.found.trust && !data.focusDone && button('focus', '注视电视中的木屋 · 精神持续下降至13'),
      data.focusDone && !data.compassMarked && button('compass', '使用八爪指南针 · 无消耗'),
      data.compassMarked && button('cross', '长按电视屏幕 · 穿越体力 −8 / 精神 −2')
    ].filter(Boolean).join('');
    if (data.room === 'cabin') return [
      !data.cabinBlueFound && button('take-blue', '打开旅行箱侧袋 · 体力 −2'),
      data.blue > 0 && button('use-blue', '服用蓝药 · 精神 +80'),
      !data.found.medicine && button('take-medicine', '检查箱底并取得急救药瓶 · 体力 −8 / 精神 −5；需精神≥50'),
      data.found.medicine && !data.telescopeAligned && button('scope', '调整望远镜 · 体力 −4'),
      data.telescopeAligned && button('cross', '长按望远镜 · 被章鱼拖入：体力 −6 / 精神 −5')
    ].filter(Boolean).join('');
    if (!data.found.article) return button('article', '核对时间并打印报道 · 精神 −12 / 体力 −4；需精神≥50');
    return button('coast', '长按报道的海岸照片 · 精神 −4');
  }
  function portal() {
    const wrap = $('c07Portal');
    const visible = data.room === 'study' || data.room === 'living';
    wrap.className = `c07-portal c07-portal--${data.room}${visible ? '' : ' hidden'}${data.compassMarked || data.telescopeAligned ? ' is-marked' : ''}`;
    if (visible) {
      $('c07PortalImage').src = rooms[data.room].next;
      $('c07PortalAction').setAttribute('aria-label', data.compassMarked || data.telescopeAligned ? '长按画面中的入口，进入下一层场景' : '查看画面中的下一层场景');
    }
  }
  function render() {
    if (!active()) return;
    $('c07SceneImage').src = rooms[data.room].image;
    $('c07Fusion').src = data.room === 'emergency' ? rooms.study.image : rooms[data.room].next;
    $('c07SceneImage').alt = rooms[data.room].title;
    $('c07Room').textContent = rooms[data.room].title;
    $('c07EvidenceCount').textContent = `证物 ${allFound()} / 4`;
    const nextObjective = objective();
    $('c07Objective').textContent = nextObjective;
    if (nextObjective !== previousObjective) {
      previousObjective = nextObjective;
      const panel = $('c07Objective').parentElement;
      if (panel) { panel.classList.remove('c07-objective-arrive'); void panel.offsetWidth; panel.classList.add('c07-objective-arrive'); }
      if (typeof playChime === 'function') playChime();
    }
    $('c07Actions').innerHTML = actions();
    $('c07Hotspots').innerHTML = sceneHotspots();
    $('c07Message').textContent = note;
    $('chapter07').dataset.room = data.room;
    $('c07Hands').classList.toggle('hidden', data.room !== 'study' && data.room !== 'living');
    $('c07Report').classList.toggle('hidden', data.room !== 'emergency' || !data.found.article);
    portal(); renderInventory(); updateMeters();
  }
  function modalView(eyebrow, title, body, buttons = [{ id: 'close', label: '收好' }], kind = 'info') {
    $('c07ModalEyebrow').textContent = eyebrow;
    $('c07ModalTitle').textContent = title;
    $('c07ModalBody').innerHTML = body;
    $('c07ModalActions').innerHTML = buttons.map((item) => button(item.id, item.label)).join('');
    $('c07Modal').dataset.kind = kind;
    $('c07Modal').classList.remove('hidden');
  }
  function closeModal() { $('c07Modal').classList.add('hidden'); $('c07Modal').dataset.kind = ''; }
  function evidenceMarkup(key) {
    const item = evidence[key];
    return `<div class="c07-evidence-card">${item.image ? `<img src="${item.image}" alt="${item.title}">` : '<div class="c07-paper-art"><img src="assets/3d_home/james-seated-panic-v1.png" alt="照片里抱头坐着的 James"><span>晚间调查报道<small>James · Jin · Barn</small></span></div>'}<p>${item.text}</p></div>`;
  }
  function collect(key) {
    data.found[key] = true;
    note = `${evidence[key].title}已收进背包线索栏。`;
    render(); checkpoint(`07 · 已取得${evidence[key].title}`);
    modalView('核心证物 · 已取得', evidence[key].title, evidenceMarkup(key));
  }
  function spend(stamina, sanity, reason) {
    data.stamina = Math.max(0, data.stamina - stamina);
    data.sanity = Math.max(0, data.sanity - sanity);
    if (data.stamina <= 0 || data.sanity <= 0) { die(reason || '体力或精神耗尽。'); return false; }
    if (data.stamina <= 15 || data.sanity <= 15) data.dangerLeft ??= 90;
    else data.dangerLeft = null;
    render(); return true;
  }
  function die(reason) {
    if (!active() || data.died) return;
    data.died = true; clearInterval(gaze); gaze = 0;
    note = reason; closeModal(); render();
    const ending = $('c07Death');
    ending?.classList.remove('is-black', 'is-flashback');
    $('c07DeathCaption').textContent = '记忆从高处坠落';
    ending?.classList.remove('hidden');
    if (typeof playSample === 'function') playSample('assets/audio/fjord-fall-splash.mp3', .55, 1);
    window.setTimeout(() => {
      if (!active() || !data.died) return;
      modalView('记忆断裂 · 坠楼', 'James 没能走出折叠空间', `<p>${reason}</p><p>从本场景入口重新尝试。</p>`, [{ id: 'retry', label: '返回本场景入口' }, { id: 'menu', label: '返回主菜单' }], 'death');
    }, 2400);
  }
  function retry() {
    data = clone(entry); data.died = false; data.transitioning = false;
    clearFailure();
    $('c07Death')?.classList.add('hidden');
    closeModal(); note = '回到了本场景入口。药片与证物恢复为进入时的状态。'; render(); checkpoint(`07 · ${rooms[data.room].title} · 重试`);
  }
  function missingJamesBlue() {
    if (!active() || data.transitioning) return;
    data.transitioning = true;
    clearInterval(tick); clearInterval(gaze); tick = 0; gaze = 0;
    closeModal();
    const ending = $('c07Death'), line = $('c07FailureLine');
    $('c07DeathCaption').textContent = '记忆正在裂开';
    ending.classList.remove('is-black');
    ending.classList.add('is-flashback');
    ending.classList.remove('hidden');
    queueFailure(() => {
      if (!active() || !data.transitioning) return;
      ending.classList.add('is-black');
      const monologue = [
        ['回执上的字迹散开了。', 800],
        ['我漏掉了 James 说过的那句话。', 2200],
        ['再回去，听他把话说完。', 3600]
      ];
      for (const [text, delay] of monologue) queueFailure(() => {
        if (!active() || !data.transitioning) return;
        line.classList.remove('is-visible');
        line.textContent = text;
        void line.offsetWidth;
        line.classList.add('is-visible');
      }, delay);
      queueFailure(() => { if (!active() || !data.transitioning) return; stop(); bridge?.onFlashback?.(); }, 5600);
    }, 2400);
  }
  function focusOnScreen() {
    if (!data.found[data.room === 'study' ? 'loss' : 'trust']) { note = '先找出这里的证物，再观察屏幕。'; render(); return; }
    if (gaze) return;
    note = data.room === 'study' ? '暴跌曲线反复重演，客厅映在屏幕深处。' : '天气预报循环播放，木屋的窗户慢慢贴近。';
    render();
    gaze = window.setInterval(() => {
      if (!active() || data.died || data.transitioning) { clearInterval(gaze); gaze = 0; return; }
      data.sanity = Math.max(13, data.sanity - 3);
      if (data.sanity <= 15) data.dangerLeft ??= 90;
      updateMeters();
      if (data.sanity === 13) {
        clearInterval(gaze); gaze = 0; data.focusDone = true;
        note = '画面边缘泛起蓝环。现在指南针会有反应。'; render(); checkpoint('07 · 屏幕异常显现');
      }
    }, 260);
  }
  function enterNext(costStamina, costSanity, next) {
    if (!spend(costStamina, costSanity, '穿越时体力或精神耗尽。')) return;
    data.transitioning = true; render();
    const transition = $('c07Transition');
    $('c07TransitionImage').src = rooms[data.room].next;
    transition.classList.remove('hidden');
    transition.classList.add('is-running');
    transition.classList.toggle('is-dizzy', data.room !== 'cabin');
    if (data.room === 'cabin') $('c07Octopus').classList.remove('hidden');
    window.setTimeout(() => {
      if (!active() || data.died) return;
      data.room = next; data.focusDone = false; data.compassMarked = false; data.telescopeAligned = false;
      data.transitioning = false; data.articleOrder = [];
      $('c07Octopus').classList.add('hidden');
      transition.classList.remove('is-running', 'is-dizzy'); transition.classList.add('hidden');
      entry = clone(data);
      note = next === 'living' ? '回执在合影旁。先稳住精神，才能看清签名。' : next === 'cabin' ? '旅行箱侧袋里似乎还有药。' : '前三件证物的时间能拼出最后的报道。';
      render(); checkpoint(`07 · ${rooms[next].title}`);
    }, 1150);
  }
  function showTrustPuzzle() {
    if (!data.bankStubFound) { note = '相框背后只有回执，日期已经模糊。电视柜下层好像有一张银行存根。'; render(); return; }
    if (!data.jamesBlue && data.sanity < 50) { missingJamesBlue(); return; }
    if (data.sanity < 50) { die('回执上的签名在眼前散开。你没有足够清晰的意识辨认日期。'); return; }
    if (!data.trustInspected) {
      if (!spend(0, 6, '查看相框时意识耗尽。')) return;
      data.trustInspected = true;
    }
    modalView('客厅 · 相框背面', '哪一天与银行通知相符？', '<p>合影背后的信托回执日期已经模糊。对照背包里的银行冻结通知存根，选出同一天。</p><p>选择错误会额外消耗精神 12。</p>', [
      { id: 'date-0914', label: '09 月 14 日' }, { id: 'date-0314', label: '03 月 14 日' }, { id: 'date-1002', label: '10 月 02 日' }, { id: 'close', label: '稍后再看' }
    ]);
  }
  function chooseDate(value) {
    closeModal();
    if (value !== '0314') {
      if (!spend(0, 12, '错误的日期让记忆彻底散开。')) return;
      if (data.sanity < 50) { die('连续的错误让回执无法辨认。'); return; }
      note = '日期不符。我得再看一眼背包里的银行通知存根。'; render(); return;
    }
    if (!spend(8, 0, '取回执时状态耗尽。')) return;
    collect('trust');
  }
  function showArticlePuzzle() {
    modalView('抢救室 · 监护屏', '拼合完整报道', `<p>打开背包，把三件核心证物拖到监护屏。缺失证物时无法完成报道。</p>${articleDropMarkup()}`, [{ id: 'inventory', label: '打开背包' }, { id: 'print-article', label: '打印报道 · 体力 −4 / 精神 −12' }, { id: 'close', label: '稍后再看' }], 'article');
  }
  function articleDropMarkup() {
    return `<div class="c07-proof-drop" data-c07-proof-drop="true"><strong>监护屏 · 证物记录区</strong><div>${['loss','trust','medicine'].map(key => `<span class="${data.articleOrder.includes(key)?'is-filled':''}">${data.articleOrder.includes(key)?evidence[key].title:'空缺的记录'}</span>`).join('')}</div><small>从背包线索栏拖入证物，顺序不限</small></div>`;
  }
  function printArticle() {
    if (['loss','trust','medicine'].some(key => !data.found[key] || !data.articleOrder.includes(key))) { die('报道缺少核心证物，监护屏上的事件无法闭合。James 的记忆坠入黑暗。'); return; }
    closeModal();
    if (data.sanity - 12 < 50) { die('精神不足以稳定读完最后的报道。'); return; }
    if (!spend(4, 12, '打印报道时状态耗尽。')) return;
    collect('article');
  }
  function finish() {
    if (!data.found.article) return;
    if (!spend(0, 4, '展开报道时意识消失了。')) return;
    data.transitioning = true;
    const transition = $('c07Transition');
    $('c07TransitionImage').src = 'assets/3d_home/final-fjord-shore-v1.png';
    transition.classList.remove('hidden'); transition.classList.add('is-running', 'is-coast');
    window.setTimeout(() => {
      const result = clone(data);
      stop(); transition.classList.remove('is-running', 'is-coast'); transition.classList.add('hidden');
      $('c07TransitionImage').src = rooms.study.next;
      bridge?.onComplete?.(result);
    }, 1750);
  }
  function showInventory() {
    const items = inventoryItems();
    const clues = bridge?.getClues?.() || bridge?.legacyClues || [];
    const currentClues = clues.map((entry, index) => typeof entry === 'string' ? { id: `clue-${index}`, name: entry, image: 'assets/3d_phase2/props/patient-case-file.png' } : entry);
    const acquired = Object.keys(data.found).filter(key => data.found[key] && !currentClues.some(item => item.id === `chapter07-${key}`)).map(key => ({ id: `chapter07-${key}`, name: evidence[key].title, image: evidence[key].image || 'assets/3d_home/final-fjord-shore-v1.png' }));
    if (data.bankStubFound && !currentClues.some(item => item.id === bankStub.id)) acquired.push(bankStub);
    const physical = `<section class="shared-inventory-section"><h3>随身物品</h3><div class="shared-inventory-grid">${items.map(item => itemTile(item)).join('')}</div></section>`;
    const clueTiles = [...currentClues, ...acquired].map((item, index) => { const proof = ['loss','trust','medicine'].find(key => item.id === `chapter07-${key}`); return `<button type="button" class="shared-inventory-tile${proof?' c07-proof-tile':''}" data-c07-old-clue="${index}" ${proof?`data-c07-proof="${proof}"`:''}><img src="${escapeHtml(item.image || bridge?.artFor?.({ ...item, isClue: true }) || 'assets/3d_phase2/props/patient-case-file.png')}" alt=""><span>${escapeHtml(item.name || item.id)}</span></button>`; }).join('');
    const printing = data.room === 'emergency' && !data.found.article;
    modalView('物品 / 线索', '收纳与线索', `<p class="c07-inventory-help">点击药片服用；把八爪指南针拖到手中。${printing?'把三件证物拖进下方监护屏。':''}</p>${printing?articleDropMarkup():''}${physical}<section class="shared-inventory-section"><h3>线索记录</h3><div class="shared-inventory-grid">${clueTiles || '<p>暂无线索</p>'}</div></section>`, printing ? [{ id: 'print-article', label: '打印报道 · 体力 −4 / 精神 −12' }, { id: 'close', label: '返回场景' }] : [{ id: 'close', label: '返回场景' }], 'inventory');
  }
  function showScope() {
    if (data.room !== 'cabin') return;
    modalView('海边木屋 · 望远镜', '海面与地板处于同一高度', '<div class="c07-scope-view"><img src="assets/3d_home/fjord-telescope-view.png" alt="望远镜里，蓝环章鱼在海面下游动"></div><p>深水里的蓝环逐渐靠近。继续观测会消耗体力 16、精神 5。</p>', [{ id: 'align-scope', label: '继续观测 · 体力 −16 / 精神 −5' }], 'scope');
  }
  function showSettings() {
    const values = bridge?.getSettings?.() || {};
    const range = (key, label, min = 0, max = 100) => `<label>${label}<input data-c07-setting="${key}" type="range" min="${min}" max="${max}" value="${Number(values[key] ?? 50)}"></label>`;
    const toggle = (key, label) => `<label>${label}<input data-c07-setting="${key}" type="checkbox" ${values[key] ? 'checked' : ''}></label>`;
    modalView('设置', '设置', `<div class="c07-settings-grid">${range('masterVolume', '主音量')}${range('musicVolume', '音乐音量')}${range('sfxVolume', '音效音量')}${toggle('subtitlesSetting', '字幕')}${range('subtitleSpeed', '字幕速度', 1, 5)}${toggle('fullscreenSetting', '全屏')}${range('sensitivity', '鼠标灵敏度', 1, 10)}${toggle('shakeSetting', '画面抖动')}${toggle('hintsSetting', '交互提示')}</div>`, [{ id: 'settings-defaults', label: '恢复默认' }, { id: 'archive', label: '回调存档' }, { id: 'pause', label: '返回' }], 'pause');
  }
  function showArchive() {
    const entries = bridge?.getArchives?.() || [];
    modalView('存档管理', '回调存档', entries.length ? `<div class="c07-archive-list">${entries.map((item, index) => `<button type="button" data-c07-archive="${index}"><b>${escapeHtml(item.label || '记忆检查点')}</b><span>${item.savedAt ? new Date(item.savedAt).toLocaleString('zh-CN') : ''}</span></button>`).join('')}</div>` : '<p>尚无存档。进入记忆后会自动保存重要节点。</p>', [{ id: 'save', label: '保存当前进度' }, { id: 'settings', label: '返回设置' }, { id: 'close', label: '返回游戏' }], 'pause');
  }
  function activateItem(id) {
    if (id === 'red') { closeModal(); act('use-red'); return; }
    if (id === 'james-blue') { closeModal(); act('use-james-blue'); return; }
    if (id === 'blue') { closeModal(); act('use-blue'); return; }
    if (id === 'compass') { note = '按住八爪指南针，拖到画面下方的手中使用。'; closeModal(); render(); return; }
    if (evidence[id]) { modalView('背包 · 核心证物', evidence[id].title, evidenceMarkup(id)); return; }
    const item = inventoryItems().find((entry) => entry.id === id);
    if (item) modalView('背包 · 此前物品', item.name, `<div class="c07-evidence-card"><img src="${escapeHtml(item.image)}" alt=""><p>${escapeHtml(item.description || '这件物品来自此前的旅程，仍保留在背包中。')}</p></div>`);
  }
  function startDrag(event, item) {
    if (item !== 'compass' || event.button !== 0) return;
    event.preventDefault(); drag?.cleanup?.();
    const ghost = document.createElement('img'); ghost.src = art.compass; ghost.alt = ''; ghost.className = 'c07-drag-ghost'; document.body.appendChild(ghost);
    $('c07Modal').classList.add('is-dragging');
    const pointerId = event.pointerId, startX = event.clientX, startY = event.clientY; let moved = false;
    const move = (e) => { if (e.pointerId !== pointerId) return; if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) moved = true; ghost.style.left = `${e.clientX + 9}px`; ghost.style.top = `${e.clientY + 9}px`; if (moved) $('c07Hands').classList.add('is-target'); };
    const cleanup = () => { ghost.remove(); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', finish); window.removeEventListener('pointercancel', cancel); window.removeEventListener('blur', cancel); $('c07Hands').classList.remove('is-target'); $('c07Modal').classList.remove('is-dragging'); drag = null; };
    const finish = (e) => {
      if (e.pointerId !== pointerId) return;
      const rect = $('c07Hands').getBoundingClientRect();
      const overHands = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top + rect.height * .5 && e.clientY <= rect.bottom;
      cleanup();
      if (moved) { suppressItemClick = true; window.setTimeout(() => { suppressItemClick = false; }, 0); }
      if (moved && overHands && (data.room === 'study' || data.room === 'living')) { closeModal(); act('compass'); }
      else if (moved) { note = '把八爪指南针拖到画面下方的双手中。'; render(); }
    };
    const cancel = () => cleanup();
    drag = { cleanup }; move(event);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', finish); window.addEventListener('pointercancel', cancel); window.addEventListener('blur', cancel);
  }
  function startProofDrag(event, key) {
    if (event.button !== 0 || data.room !== 'emergency' || !data.found[key]) return;
    event.preventDefault(); drag?.cleanup?.();
    const ghost = document.createElement('img'); ghost.src = evidence[key].image; ghost.alt = ''; ghost.className = 'c07-drag-ghost'; document.body.appendChild(ghost);
    const pointerId = event.pointerId; let moved = false;
    const move = e => { if (e.pointerId !== pointerId) return; ghost.style.left = `${e.clientX + 12}px`; ghost.style.top = `${e.clientY + 12}px`; if (Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)>8) moved = true; };
    const cleanup = () => { ghost.remove(); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', finish); window.removeEventListener('pointercancel', cleanup); window.removeEventListener('blur', cleanup); drag = null; };
    const finish = e => { if (e.pointerId !== pointerId) return; const target = $('c07ModalBody').querySelector?.('[data-c07-proof-drop]'), rect = target?.getBoundingClientRect(); cleanup(); if (moved) { suppressItemClick = true; window.setTimeout(() => { suppressItemClick = false; }, 0); } if (moved && rect && e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom) act(`deposit-${key}`); };
    drag = { cleanup }; move(event);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', finish); window.addEventListener('pointercancel', cleanup); window.addEventListener('blur', cleanup);
  }
  let suppressItemClick = false;
  function act(id) {
    if (!active()) return;
    if (id === 'close') { closeModal(); return; }
    if (id === 'retry') { retry(); return; }
    if (id === 'menu') { window.location.href = 'index.html'; return; }
    if (data.died || data.transitioning) return;
    if (id === 'pause') { modalView('暂停', '暂停', '', [{ id: 'close', label: '继续游戏' }, { id: 'settings', label: '设置' }, { id: 'save', label: '保存当前进度' }, { id: 'menu', label: '返回主菜单' }], 'pause'); return; }
    if (id === 'settings') { showSettings(); return; }
    if (id === 'settings-defaults') { bridge?.resetSettings?.(); showSettings(); return; }
    if (id === 'archive') { showArchive(); return; }
    if (id === 'save') { checkpoint(`手动存档 · ${rooms[data.room].title}`); modalView('存档', '进度已保存', '<p>可以从「回调存档」选择这个节点继续。</p>', [{ id: 'archive', label: '查看存档' }, { id: 'close', label: '继续游戏' }], 'pause'); return; }
    if (id === 'inventory') { showInventory(); return; }
    if (id === 'scope-view') { showScope(); return; }
    if (id === 'align-scope') { closeModal(); act('scope'); return; }
    if (data.died || data.transitioning || !$('c07Modal').classList.contains('hidden') && !id.startsWith('date-') && !id.startsWith('deposit-') && id !== 'print-article') return;
    if (id === 'take-red' && !data.redFound) { if (!spend(2, 0)) return; data.redFound = true; data.red++; note = '红药已放入背包。点击背包格可服用，只恢复体力。'; render(); checkpoint('07 · 取得红药'); modalView('获得新物品', '红药', `<div class="c07-evidence-card"><img src="${art.red}" alt="红药"><p>只恢复体力。已放入背包，可随时选择服用。</p></div>`); return; }
    if (id === 'use-red' && data.red > 0) { data.red--; data.stamina = Math.min(100, data.stamina + 70); data.dangerLeft = data.sanity <= 15 ? data.dangerLeft : null; note = '体力恢复了，精神没有变化。'; render(); checkpoint('07 · 服用红药'); return; }
    if (id === 'take-loss' && !data.found.loss) { if (!spend(14, 4, '未恢复体力就无法拉开文件柜。')) return; collect('loss'); return; }
    if (id === 'take-stub' && data.room === 'living' && !data.bankStubFound) { data.bankStubFound = true; note = '银行通知存根已收进背包线索栏。'; render(); checkpoint('07 · 取得银行通知存根'); modalView('获得新线索', bankStub.name, `<div class="c07-evidence-card"><img src="${bankStub.image}" alt="${bankStub.name}"><p>${bankStub.description}</p></div>`); return; }
    if (id === 'use-james-blue' && data.jamesBlue) { data.jamesBlue = false; data.sanity = Math.min(100, data.sanity + 80); data.focusDone = false; data.compassMarked = false; data.dangerLeft = data.stamina <= 15 ? data.dangerLeft : null; note = data.room === 'study' ? '蓝药让电脑屏幕重新清晰。仍可以再次注视屏幕，让意识滑入那间客厅。' : 'James 留下的蓝药让回执上的文字聚拢。之后仍能再次观察电视。'; render(); checkpoint('07 · 服用 James 的蓝药'); return; }
    if (id === 'trust' && !data.found.trust) { showTrustPuzzle(); return; }
    if (id.startsWith('date-')) { chooseDate(id.slice(5)); return; }
    if (id === 'take-blue' && !data.cabinBlueFound) { if (!spend(2, 0)) return; data.cabinBlueFound = true; data.blue++; note = '蓝药已放入背包。'; render(); checkpoint('07 · 取得蓝药'); modalView('获得新物品', '蓝药', `<div class="c07-evidence-card"><img src="${art.blue}" alt="蓝药"><p>恢复精神。点击背包格服用。</p></div>`); return; }
    if (id === 'use-blue' && data.blue > 0) { data.blue--; data.sanity = Math.min(100, data.sanity + 80); data.focusDone = false; data.compassMarked = false; data.dangerLeft = data.stamina <= 15 ? data.dangerLeft : null; note = '精神恢复了。若屏幕仍在眼前，可以再次观测。'; render(); checkpoint('07 · 服用蓝药'); return; }
    if (id === 'take-medicine' && !data.found.medicine) { if (data.sanity < 50) { die('药瓶上的时间无法辨认。'); return; } if (!spend(8, 5, '取药瓶时状态耗尽。')) return; collect('medicine'); return; }
    if (id === 'focus' && (data.room === 'study' || data.room === 'living')) { focusOnScreen(); return; }
    if (id === 'compass') { if (data.sanity > 15) { note = '好像没有效果。'; render(); return; } if (data.room !== 'study' && data.room !== 'living') { note = '这里好像没有异常。'; render(); return; } if (!data.focusDone) { note = '先注视屏幕里的场景。'; render(); return; } data.compassMarked = true; note = '指针渗出蓝环，屏幕深处的空间向你倾斜。按住屏幕穿行。'; render(); checkpoint('07 · 指南针标记入口'); return; }
    if (id === 'scope' && data.room === 'cabin') { enterNext(16, 5, 'emergency'); return; }
    if (id === 'cross') {
      if (data.room === 'study' && data.compassMarked) { enterNext(12, 2, 'living'); return; }
      if (data.room === 'living' && data.compassMarked) { enterNext(8, 2, 'cabin'); return; }
      if (data.room === 'cabin' && data.telescopeAligned) { enterNext(6, 5, 'emergency'); return; }
    }
    if (id === 'article') { showArticlePuzzle(); return; }
    if (id.startsWith('deposit-')) { const key = id.slice(8); if (data.room === 'emergency' && data.found[key] && ['loss','trust','medicine'].includes(key) && !data.articleOrder.includes(key)) { data.articleOrder.push(key); note = `${evidence[key].title}已放入监护屏。`; render(); checkpoint(`07 · 放入${evidence[key].title}`); showInventory(); } return; }
    if (id === 'print-article') { printArticle(); return; }
    if (id === 'coast') { finish(); return; }
  }
  $('c07Actions').addEventListener('click', (event) => {
    const button = event.target.closest('[data-c07]');
    if (button && button.dataset.c07 !== 'cross' && button.dataset.c07 !== 'coast') act(button.dataset.c07);
  });
  function inventoryClick(event) {
    const tile = event.target.closest('[data-c07-item]');
    if (!tile || suppressItemClick) return;
    activateItem(tile.dataset.c07Item);
  }
  function inventoryPointerDown(event) {
    const tile = event.target.closest('[data-c07-item]');
    if (tile) startDrag(event, tile.dataset.c07Item);
  }
  for (const id of ['c07Quickbar', 'c07ModalBody']) {
    $(id).addEventListener('click', inventoryClick);
    $(id).addEventListener('pointerdown', inventoryPointerDown);
  }
  $('c07ModalBody').addEventListener('click', (event) => {
    const clueButton = event.target.closest('[data-c07-old-clue]');
    if (!clueButton || suppressItemClick) return;
    const savedClues = bridge?.getClues?.() || bridge?.legacyClues || [];
    const missing = Object.keys(data.found).filter(key => data.found[key] && !savedClues.some(item => item?.id === `chapter07-${key}`)).map(key => ({ id: `chapter07-${key}`, name: evidence[key].title, image: evidence[key].image || 'assets/3d_home/final-fjord-shore-v1.png', description: evidence[key].text }));
    if (data.bankStubFound && !savedClues.some(item => item?.id === bankStub.id)) missing.push(bankStub);
    const clue = [...savedClues, ...missing][Number(clueButton.dataset.c07OldClue)];
    if (!clue) return;
    const title = typeof clue === 'string' ? clue : clue.name || clue.id;
    const image = typeof clue === 'string' ? 'assets/3d_phase2/props/patient-case-file.png' : clue.image || bridge?.artFor?.({ ...clue, isClue: true }) || 'assets/3d_phase2/props/patient-case-file.png';
    const description = typeof clue === 'string' ? (typeof clueNotes !== 'undefined' ? clueNotes[clue] : '') || '这条线索仍保留在此前的记录中。' : clue.description || (typeof inventoryDescription === 'function' ? inventoryDescription({...clue,isClue:true}) : '这条线索仍保留在此前的记录中。');
    modalView('背包 · 此前线索', title, `<div class="c07-evidence-card"><img src="${escapeHtml(image)}" alt=""><p>${escapeHtml(description)}</p></div>`);
  });
  $('c07ModalBody').addEventListener('pointerdown', event => { const tile = event.target.closest('[data-c07-proof]'); if (tile) startProofDrag(event, tile.dataset.c07Proof); });
  $('c07ModalBody').addEventListener('click', (event) => {
    const button = event.target.closest('[data-c07-archive]');
    if (button) bridge?.restoreArchive?.(Number(button.dataset.c07Archive));
  });
  $('c07ModalBody').addEventListener('change', (event) => {
    const input = event.target.closest('[data-c07-setting]');
    if (input) bridge?.setSetting?.(input.dataset.c07Setting, input.type === 'checkbox' ? input.checked : Number(input.value));
  });
  $('c07Hotspots').addEventListener('click', (event) => {
    const hotspot = event.target.closest('[data-c07-hotspot]');
    if (!hotspot) return;
    if (hotspot.dataset.c07Hotspot === 'scope-view' && data.telescopeAligned) { note = '按住望远镜一秒，进入镜片里的抢救室。'; render(); return; }
    act(hotspot.dataset.c07Hotspot);
  });
  $('c07Hotspots').addEventListener('pointerdown', (event) => {
    const hotspot = event.target.closest('[data-c07-hotspot="scope-view"]');
    if (!hotspot || !data.telescopeAligned || data.room !== 'cabin') return;
    hotspot.classList.add('is-holding');
    hold = window.setTimeout(() => { hold = 0; act('cross'); }, 1000);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $('c07Hotspots').addEventListener(type, () => {
    clearTimeout(hold); hold = 0;
    $('c07Hotspots').querySelector('.is-holding')?.classList.remove('is-holding');
  });
  function portalReady() { return active() && (data.compassMarked || data.telescopeAligned); }
  $('c07PortalAction').addEventListener('click', () => {
    if (!active() || data.transitioning || data.died) return;
    if (portalReady()) { note = '按住画面里的入口一秒，才能穿过这一层。'; render(); return; }
    if (data.room === 'cabin') act('scope');
    else if (!data.focusDone) act('focus');
    else { note = '蓝环已经浮现。先使用八爪指南针确认方向。'; render(); }
  });
  $('c07PortalAction').addEventListener('pointerdown', () => {
    if (!portalReady() || data.transitioning || data.died) return;
    $('c07PortalAction').classList.add('is-holding');
    hold = window.setTimeout(() => { hold = 0; $('c07PortalAction').classList.remove('is-holding'); act('cross'); }, 1000);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $('c07PortalAction').addEventListener(type, () => {
    clearTimeout(hold); hold = 0; $('c07PortalAction').classList.remove('is-holding');
  });
  $('c07PortalAction').addEventListener('keydown', (event) => {
    if (portalReady() && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); act('cross'); }
  });
  $('c07Actions').addEventListener('pointerdown', (event) => {
    const button = event.target.closest('[data-c07="cross"], [data-c07="coast"]');
    if (!button || !active()) return;
    button.classList.add('is-holding');
    hold = window.setTimeout(() => { hold = 0; button.classList.remove('is-holding'); act(button.dataset.c07); }, 1000);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $('c07Actions').addEventListener(type, () => {
    clearTimeout(hold); hold = 0;
    $('c07Actions').querySelector('.is-holding')?.classList.remove('is-holding');
  });
  $('c07Actions').addEventListener('keydown', (event) => {
    const button = event.target.closest('[data-c07="cross"], [data-c07="coast"]');
    if (button && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); act(button.dataset.c07); }
  });
  $('c07ModalActions').addEventListener('click', (event) => { const button = event.target.closest('[data-c07]'); if (button) act(button.dataset.c07); });
  $('c07ModalClose').addEventListener('click', () => { if (!data?.died) closeModal(); });
  $('c07Inventory').addEventListener('click', () => act('inventory'));
  $('c07Pause').addEventListener('click', () => act('pause'));
  $('chapter07').addEventListener('pointermove', event => {
    if (!active() || data.transitioning || !$('c07Modal').classList.contains('hidden') || drag) return;
    const scene = $('chapter07').getBoundingClientRect(), world = $('chapter07').querySelector?.('.c07-world');
    if (!world || !scene.width || !scene.height) return;
    world.style.setProperty('--c07-look-x', `${((event.clientX - scene.left) / scene.width - .5) * -18}px`);
    world.style.setProperty('--c07-look-y', `${((event.clientY - scene.top) / scene.height - .5) * -12}px`);
  });
  $('chapter07').addEventListener('pointerleave', () => {
    const world = $('chapter07').querySelector?.('.c07-world');
    world?.style.setProperty('--c07-look-x', '0px'); world?.style.setProperty('--c07-look-y', '0px');
  });
  document.addEventListener('keydown', (event) => {
    if (!active() || event.key !== 'Escape') return;
    if (data.died) return;
    if (!$('c07Modal').classList.contains('hidden')) closeModal(); else act('pause');
  });
  window.ChildDreamChapter07 = { start: begin, resume, stop, getSnapshot: snapshot, getObjective: objective, action: act };
})();
