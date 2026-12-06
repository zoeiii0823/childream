(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const assetRoot = 'assets/';
  const scenes = {
    homeLiving: `${assetRoot}3d_home/living-packed-v1.png`,
    homeStudy: `${assetRoot}3d_home/study-jin-pov-v1.png`,
    restraintRoom: `${assetRoot}3d_prologue/restraint-pov-bound-v1.png`,
    hospitalHall: `${assetRoot}3d_phase2/recovery-hall-base.png`,
    foldedMaze: `${assetRoot}3d_maze/folded-maze-hub-v1.png`,
    finalCliff: `${assetRoot}3d_home/final-fjord-shore-v1.png`,
    merged: `${assetRoot}3d_home/living-base.png`
  };
  const mazeRoomImages = {
    hub: scenes.foldedMaze,
    emergency: `${assetRoot}3d_phase2/recovery-ward-base.png`,
    cabin: `${assetRoot}3d_home/fjord-cabin-base.png`,
    study: `${assetRoot}3d_home/study-base.png`
  };
  const finalImages = {
    choice: scenes.finalCliff, dream: scenes.finalCliff,
    street: `${assetRoot}3d_phase2/final-hospital-window-v1.png`,
    reality: `${assetRoot}3d_home/final-real-sea-v1.png`,
    death: `${assetRoot}3d_phase2/final-news-broadcast-v1.png`
  };
  const balanceSway = ['right', 'left', 'right'];
  const keyGlyphs = { triangle: '△', circle: '○', square: '□' };
  const reverseLockOrder = ['triangle', 'circle', 'square'];
  const game = {
    scene: 'homeLiving', stamina: 16, sanity: 10, heart: 68,
    bottleRead: false, paperPulled: false, stockClosed: false, jamesTalked: false, comfortedJames: false,
    extraBluePills: 0, bluePillUsed: false, balanceStep: 0, balanceMisses: 0, balanceActive: false,
    mirrorSeen: false, mirrorAngle: 0, keyringPulled: false, keysTaken: false, lockSequence: [], restraintsReleased: false,
    nurseAway: false, windowOpen: false, ended: false,
    dialogue: null, transitioning: false,
    mazeRoom: 'hub', bluePills: 0, redPills: 0, cacheFound: false, cacheSequence: [],
    evidence: { loss: false, trust: false, medicine: false, article: false },
    deposited: { loss: false, trust: false, medicine: false, article: false },
    pendingDrop: '', redJumpReady: false, muralRevealed: false, merged: false,
    articleSequence: [], visitedRooms: { emergency: false, cabin: false, study: false },
    finalClarity: false, finalChoice: '', finalPhase: '', finalPullStep: 0,
    memoryAnchor: false, memoryAnchorSpent: false, carryoverBlueReserve: 0, mazeEntryInventory: [],
    mazeCriticalSeconds: null, mazeCriticalActive: false, earlyBlueUse: false, redPillExpiresAt: 0,
    chapter07Snapshot: null, recoveryFrom07: false
  };
  const checkpointKey = 'childdream.checkpoint.jin';
  const checkpointHistoryKey = 'childdream.checkpoint.jin.history';
  const checkpointFields = [
    'scene', 'stamina', 'sanity', 'heart', 'bottleRead', 'paperPulled', 'stockClosed', 'jamesTalked', 'comfortedJames', 'extraBluePills', 'bluePillUsed',
    'balanceStep', 'balanceMisses', 'balanceActive', 'mirrorSeen', 'mirrorAngle', 'keyringPulled', 'keysTaken', 'lockSequence', 'restraintsReleased', 'windowOpen',
    'ended', 'mazeRoom', 'bluePills', 'redPills', 'cacheFound', 'cacheSequence', 'evidence', 'deposited', 'pendingDrop', 'redJumpReady',
    'muralRevealed', 'merged', 'articleSequence', 'visitedRooms',
    'finalClarity', 'finalChoice', 'finalPhase', 'finalPullStep',
    'memoryAnchor', 'memoryAnchorSpent', 'carryoverBlueReserve', 'mazeEntryInventory',
    'mazeCriticalSeconds', 'mazeCriticalActive', 'earlyBlueUse', 'redPillExpiresAt', 'chapter07Snapshot', 'recoveryFrom07'
  ];
  function syncMainProgress(label, snapshot = null) {
    try {
      const stored = snapshot || Object.fromEntries(checkpointFields.map((key) => [key, game[key]]));
      state.chapter = 5;
      state.phase = 'jin_followup';
      state.scene = `jin_${game.scene}`;
      state.objective = game.scene === 'foldedMaze' && game.chapter07Snapshot?.version === 2 ? window.ChildDreamChapter07?.getObjective?.() || objective() : objective();
      state.stamina = game.stamina;
      state.sanity = game.sanity;
      state.criticalCountdownSeconds = null;
      state.criticalCountdownCause = null;
      state.jinFollowup = { label, state: stored, savedAt: Date.now() };
      persist();
    } catch (_) { /* 主游戏存档不可用时，仍保留本章节自己的检查点。 */ }
  }
  const root = $('jinFollowup');
  const chapterDialogueHistory = [];
  const scene = $('jfScene');
  const modal = $('jfModal');
  const modalBody = $('jfModalBody');
  const modalActions = $('jfModalActions');
  const hotspots = $('jfHotspots');
  let audioContext = null;
  let mazeDecayTimer = 0;
  let mazeCriticalTimer = 0;
  let redJumpTimer = 0;
  let nurseMirrorTimer = 0;
  let nurseMirrorStarted = 0;
  const balanceStepSeconds = 1.65;
  let balanceDeadline = 0;
  let balanceTimer = 0;
  let balanceTicker = 0;
  let dialogueTimer = 0;
  function stopBalanceClock() {
    clearTimeout(balanceTimer);
    clearInterval(balanceTicker);
    balanceTimer = 0;
    balanceTicker = 0;
    balanceDeadline = 0;
  }
  function armBalanceClock() {
    stopBalanceClock();
    balanceDeadline = performance.now() + balanceStepSeconds * 1000;
    balanceTimer = window.setTimeout(() => { if (game.balanceActive && !game.ended) failBalance(); }, balanceStepSeconds * 1000);
    balanceTicker = window.setInterval(() => {
      const remaining = Math.max(0, balanceDeadline - performance.now());
      const fill = document.querySelector('.jf-balance-time i');
      const label = document.querySelector('.jf-balance-time strong');
      if (fill) fill.style.width = `${remaining / (balanceStepSeconds * 1000) * 100}%`;
      if (label) label.textContent = `${(remaining / 1000).toFixed(1)} 秒`;
    }, 40);
  }

  function tone(frequency, duration = .12, type = 'sine', volume = .025) {
    try {
      const level = volume * (settings.masterVolume / 100) * (settings.sfxVolume / 100);
      if (level <= 0) return;
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(level, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch (_) { /* Audio only adds feedback. */ }
  }

  function heartbeat() {
    tone(94, .11, 'sine', .06);
    window.setTimeout(() => tone(70, .13, 'sine', .045), 170);
    window.setTimeout(() => tone(94, .11, 'sine', .06), 430);
  }

  function objective() {
    if (game.scene === 'homeLiving') return game.bottleRead ? '去书房找 James，请他帮忙。' : game.paperPulled ? '展开从空药瓶里取出的纸团。' : '查看边几上的急救药瓶。';
    if (game.scene === 'homeStudy') {
      if (!game.stockClosed) return '点击电脑屏幕右上角的叉号，关掉股票软件。';
      if (!game.jamesTalked) return '安抚 James，或催促他帮忙。';
      return '记忆正在断开……';
    }
    if (game.scene === 'restraintRoom') {
      if (!game.mirrorSeen) return '调整墙镜角度，读出倒映的松扣顺序。';
      if (!game.restraintsReleased) return '按照镜面线索，依次松开三处束带。';
      if (!game.keysTaken) return game.keyringPulled ? '钥匙串已勾到鞋边，伸手拾起。' : '用鞋尖把椅脚旁的钥匙串勾过来。';
      return '观察墙镜，趁护士的影子离开时推门。';
    }
    if (game.scene === 'hospitalHall') return game.windowOpen ? '翻过窗台，离开医院。' : '沿走廊到窗边，打开窗户。';
    if (game.scene === 'foldedMaze') {
      const evidenceCount = Object.values(game.evidence).filter(Boolean).length;
      if (game.mazeRoom === 'hub') return evidenceCount === 4 ? '四件证物已齐，进入中央记忆祭坛。' : `在错位的房间里寻找核心证物（${evidenceCount}/4）。`;
      if (game.mazeRoom === 'emergency') return !game.cacheFound ? '检查抢救室里的封存药柜。' : !game.evidence.medicine ? '找到抢救室遗落的急救药瓶。' : '返回折叠空间交汇处。';
      if (game.mazeRoom === 'cabin') return !game.evidence.trust ? '沿木屋边缘寻找信托回执。' : !game.evidence.article ? '找出写满真相的旧报纸。' : '返回折叠空间交汇处。';
      if (game.mazeRoom === 'study') return !game.evidence.loss ? '找出书房里的股票亏损单。' : '返回折叠空间交汇处。';
      if (game.mazeRoom === 'altar') return '把四件证物放入记忆祭坛。';
      if (game.mazeRoom === 'merge') return '走向抱头痛哭的 James。';
    }
    if (game.scene === 'finalCliff') {
      if (game.finalPhase === 'choice') return '回答 Jin 和 Barn：要不要走过去一起玩？';
      if (game.finalPhase === 'street') return '看清医院窗外的夜色。';
      return '最后的选择已经作出。';
    }
    return '……';
  }

  function renderStatus() {
    $('jfStaminaValue').textContent = game.stamina;
    $('jfSanityValue').textContent = game.sanity;
    $('jfHeartValue').textContent = game.heart;
    $('jfStaminaBar').style.width = `${game.stamina}%`;
    $('jfSanityBar').style.width = `${game.sanity}%`;
    $('jfHeartBar').style.width = `${game.heart}%`;
    $('jfHeartMeter').classList.toggle('jf-heart-danger', game.heart >= 82);
    scene.classList.toggle('jf-low-stamina', game.stamina <= 18);
    scene.classList.toggle('jf-low-sanity', game.sanity <= 18);
    scene.classList.toggle('jf-critical-state', game.stamina <= 5 || game.sanity <= 5);
    scene.classList.toggle('jf-maze-critical', game.scene === 'foldedMaze' && Number.isFinite(game.mazeCriticalSeconds));
    scene.classList.toggle('jf-heart-danger-state', game.heart >= 82 && game.scene.startsWith('home'));
    const mazeInventory = game.scene === 'foldedMaze' || game.scene === 'finalCliff';
    const blueCount = mazeInventory ? game.bluePills : game.extraBluePills;
    const redCount = mazeInventory ? game.redPills : 0;
    $('jfPillBadge').classList.toggle('hidden', blueCount + redCount === 0);
    $('jfPillBadge').textContent = blueCount + redCount ? (mazeInventory ? `蓝 ${blueCount} · 红 ${redCount}` : `蓝药 ×${blueCount}`) : '';
    const carried = (Array.isArray(state.inventory) ? state.inventory : []).filter(item => !item.isClue).slice(0, 6);
    const quickbar = $('jfInventoryQuickbar');
    quickbar.replaceChildren();
    for (let index = 0; index < 6; index++) {
      const item = carried[index], slot = document.createElement('button');
      slot.type = 'button'; slot.className = `jf-quick-slot${item ? ' filled' : ' empty'}`;
      if (item) { const icon = document.createElement('img'); icon.src = inventoryArtSource(item); icon.alt = ''; slot.appendChild(icon); slot.title = `${item.name || item.id} · 点击查看`; slot.onclick = () => showCarriedItem(item); }
      else { slot.disabled = true; slot.setAttribute('aria-hidden', 'true'); }
      quickbar.appendChild(slot);
    }
    $('jfObjective').textContent = objective();
    renderMazeCriticalClock();
  }

  function inheritedInventoryMarkup() {
    const carriedItems = Array.isArray(state.inventory) ? state.inventory : [];
    const carriedClues = Array.isArray(state.clues) ? state.clues : [];
    if (!carriedItems.length && !carriedClues.length) return '';
    const items = carriedItems.map((item) => `<li>${item.name || item.id}${item.quantity > 1 ? ` ×${item.quantity}` : ''}</li>`).join('');
    const clues = carriedClues.map((clue) => `<li>${typeof clue === 'string' ? clue : (clue.name || clue.id || '未命名线索')}</li>`).join('');
    return `<section class="jf-carried-record"><strong>此前记忆中保留的物品与线索</strong>${items ? `<p>物品</p><ul>${items}</ul>` : ''}${clues ? `<p>线索</p><ul>${clues}</ul>` : ''}</section>`;
  }

  function showCarriedItem(item) {
    const art = inventoryArtSource(item);
    const body = `<div class="shared-inventory-detail"><img src="${inventoryEscape(art)}" alt=""><p>${inventoryEscape(inventoryDescription(item))}</p></div>`;
    showModal({ eyebrow: item.isClue ? '线索记录' : '随身物品', title: item.name || '记录', body, actions: [action('inventory-open', '返回背包'), action('close', '关闭')] });
  }

  function openSharedInventory() {
    const items = Array.isArray(state.inventory) ? state.inventory : [];
    const clues = Array.isArray(state.clues) ? state.clues : [];
    const body = sharedInventoryMarkup(items, clues, 'data-jf-item-index', 'data-jf-clue-index') + (game.extraBluePills && !items.some(item => item.id === 'chapter07-james-blue-pill') ? `<section class="shared-inventory-section"><h3>备用药片</h3><button class="shared-inventory-tile" type="button" data-jf-action="use-extra-pill"><img src="assets/3d_home/blue-tablets.png" alt=""><span>James 给的蓝药</span></button></section>` : '');
    showModal({ eyebrow: '物品 / 线索', title: '收纳与线索', body, actions: [action('close', '关闭')] });
  }

  function saveCheckpoint(label = '记忆起点') {
    try {
      const snapshotState = Object.fromEntries(checkpointFields.map((key) => [key, game[key]]));
      const checkpoint = { label, state: snapshotState, inventory: JSON.parse(JSON.stringify(state.inventory || [])), clues: JSON.parse(JSON.stringify(state.clues || [])), savedAt: Date.now() };
      localStorage.setItem(checkpointKey, JSON.stringify(checkpoint));
      const history = readCheckpointHistory();
      history.push(checkpoint);
      localStorage.setItem(checkpointHistoryKey, JSON.stringify(history.slice(-8)));
      $('restoreCheckpointStart')?.classList.remove('hidden');
      syncMainProgress(label, snapshotState);
    } catch (_) { /* Checkpoints are optional when local storage is unavailable. */ }
  }

  function readCheckpointHistory() {
    try {
      const history = JSON.parse(localStorage.getItem(checkpointHistoryKey) || '[]');
      return Array.isArray(history) ? history : [];
    } catch (_) { return []; }
  }

  function readCheckpoint() {
    try { return JSON.parse(localStorage.getItem(checkpointKey) || 'null'); } catch (_) { return null; }
  }

  function restoreJinHospitalCheckpoint(selectedCheckpoint = null) {
    const checkpoint = selectedCheckpoint || readCheckpoint();
    if (!checkpoint?.state) return false;
    if (Array.isArray(checkpoint.inventory)) state.inventory = JSON.parse(JSON.stringify(checkpoint.inventory));
    if (Array.isArray(checkpoint.clues)) state.clues = JSON.parse(JSON.stringify(checkpoint.clues));
    stopMazeTimers();
    stopBalanceClock();
    clearTimeout(dialogueTimer);
    stopNurseMirror();
    Object.assign(game, checkpoint.state, { dialogue: null, transitioning: false, nurseAway: false });
    if (game.scene === 'foldedMaze' && game.chapter07Snapshot?.version === 2) {
      closeModal();
      $('menu').classList.add('hidden'); $('game').classList.add('hidden');
      root.classList.remove('hidden');
      $('jfSubtitle').classList.add('hidden'); $('jfEnd').classList.add('hidden');
      window.ChildDreamChapter07.resume(game.chapter07Snapshot, chapter07Bridge());
      syncMainProgress(checkpoint.label);
      return true;
    }
    if (game.scene === 'foldedMaze') {
      game.extraBluePills = game.comfortedJames && !game.bluePillUsed ? 1 : 0;
      startFoldedMaze();
      return true;
    }
    if (game.scene === 'finalCliff') { game.finalPhase = 'choice'; game.ended = false; }
    if (game.scene === 'restraintRoom' || game.scene === 'hospitalHall') {
      game.stamina = Math.max(45, game.stamina || 0);
      game.sanity = Math.max(40, game.sanity || 0);
    }
    if (game.balanceActive) { game.balanceActive = false; game.balanceStep = 0; game.balanceMisses = 0; }
    if (game.scene === 'foldedMaze') {
      game.ended = false;
      game.stamina = Math.max(22, game.stamina || 0);
      game.sanity = Math.max(22, game.sanity || 0);
    }
    closeModal();
    $('menu').classList.add('hidden');
    $('game').classList.add('hidden');
    root.classList.remove('hidden', 'jf-entering');
    $('jfSubtitle').classList.add('hidden');
    $('jfSubtitleChoices').classList.add('hidden');
    setFinalPortrait('');
    $('jfEnd').classList.add('hidden');
    $('jfEndVisual').classList.add('hidden');
    $('jfEndNews').classList.add('hidden');
    $('jfEnd').classList.remove('jf-end--death', 'jf-end--bad', 'jf-end--true', 'jf-end--wake', 'jf-end--dream', 'jf-end--reality', 'jf-end--news', 'jf-end--reveal');
    $('jfFinalFade').classList.remove('is-black');
    scene.classList.remove('jf-jump', 'jf-maze-phase', 'jf-maze-drop', 'jf-heart-overload');
    scene.style.transform = '';
    render();
    syncMainProgress(checkpoint.label);
    if (game.scene === 'foldedMaze') { startMazeDecay(); syncMazeCritical(); }
    showModal({ eyebrow: '设置 · 回档', title: '已恢复检查点', body: `<p>回到「${checkpoint.label}」。可以从这里继续。</p>`, actions: [action('close', '继续')] });
    return true;
  }

  function openPause() {
    showModal({ eyebrow: '暂停', title: '暂停', body: '', actions: [action('close', '继续游戏'), action('settings', '设置'), action('return-main-menu', '返回主菜单')] });
    modal.classList.add('jf-pause-modal');
  }

  function openSettings() {
    const range = (key, label, min = 0, max = 100) => `<label>${label}<input data-jf-setting="${key}" type="range" min="${min}" max="${max}" value="${settings[key]}"></label>`;
    const toggle = (key, label) => `<label>${label}<input data-jf-setting="${key}" type="checkbox" ${settings[key] ? 'checked' : ''}></label>`;
    const controls = `<div class="jf-settings-grid">${range('masterVolume', '主音量')}${range('musicVolume', '音乐音量')}${range('sfxVolume', '音效音量')}${toggle('subtitlesSetting', '字幕')}${range('subtitleSpeed', '字幕速度', 1, 5)}${toggle('fullscreenSetting', '全屏')}${range('sensitivity', '鼠标灵敏度', 1, 10)}${toggle('shakeSetting', '画面抖动')}${toggle('hintsSetting', '交互提示')}</div>`;
    showModal({
      eyebrow: '设置', title: '设置',
      body: controls,
      actions: [action('settings-defaults', '恢复默认'), action('open-save-archive', '回调存档'), action('pause-menu', '返回')]
    });
  }

  function openSaveArchive() {
    let entries = readCheckpointHistory().slice().reverse();
    if (!entries.length) {
      const latest = readCheckpoint();
      if (latest?.state) entries = [latest];
    }
    const list = entries.length
      ? `<div class="jf-archive-list">${entries.map((entry, index) => `<button type="button" data-jf-action="restore-jin-archive" data-archive-index="${index}"><b>${entry.label || '记忆检查点'}</b><span>${entry.savedAt ? new Date(entry.savedAt).toLocaleString('zh-CN') : ''}</span></button>`).join('')}</div>`
      : '<p>尚无存档。进入记忆后会自动保存重要节点。</p>';
    showModal({ eyebrow: '存档管理', title: '回调存档', body: list, actions: [game.ended ? null : action('save-current-checkpoint', '保存当前进度'), action('settings', '返回设置'), action('close', '返回游戏')].filter(Boolean) });
  }

  function hotspot(id, label, cssClass) {
    return `<button class="jf-hotspot ${cssClass}" data-jf-action="${id}" type="button" aria-label="${label}" title="${label}"></button>`;
  }

  function foldedMazeLayers() {
    const roomLabels = { emergency: '抢救室', cabin: '海边木屋', study: '客厅书房', hub: '三重交界', altar: '记忆祭坛', merge: '记忆重合' };
    return `<div class="jf-maze-world jf-maze-world--${game.mazeRoom}">
      <div class="jf-maze-panel jf-maze-panel--emergency"><img src="${mazeRoomImages.emergency}" alt=""><span>抢救室</span></div>
      <div class="jf-maze-panel jf-maze-panel--cabin"><img src="${mazeRoomImages.cabin}" alt=""><i class="jf-maze-sea"></i><span>海边木屋</span></div>
      <div class="jf-maze-panel jf-maze-panel--study"><img src="${mazeRoomImages.study}" alt=""><span>客厅书房</span></div>
      <div class="jf-maze-infinite" aria-hidden="true">${renderInfiniteFrame(0)}</div>
      <div class="jf-maze-seam jf-maze-seam--a"></div><div class="jf-maze-seam jf-maze-seam--b"></div>
      <div class="jf-maze-room-label">${roomLabels[game.mazeRoom] || '折叠空间'}</div>
      <div class="jf-maze-ring ${game.muralRevealed ? 'jf-maze-ring--revealed' : ''}" aria-hidden="true"><svg viewBox="0 0 120 120"><g fill="none" stroke="currentColor" stroke-width="2"><path d="M60 50C34 50 25 79 12 89M60 50C39 60 40 92 31 108M60 50C52 67 58 94 54 115M60 50C69 67 78 91 78 112M60 50C81 60 97 82 106 98M60 50C87 46 103 58 116 70M60 50C76 37 91 36 109 42M60 50C59 30 70 18 85 8"/><circle cx="60" cy="40" r="15"/></g></svg></div>
      ${game.cacheFound ? '<div class="jf-maze-cache-open">药柜已空</div>' : ''}
      ${game.evidence.loss ? '<div class="jf-maze-evidence-pin jf-pin-loss">亏损单</div>' : ''}
      ${game.evidence.trust ? '<div class="jf-maze-evidence-pin jf-pin-trust">信托回执</div>' : ''}
      ${game.evidence.medicine ? '<div class="jf-maze-evidence-pin jf-pin-medicine">急救药瓶</div>' : ''}
      ${game.evidence.article ? '<div class="jf-maze-evidence-pin jf-pin-article">旧报纸</div>' : ''}
      ${game.mazeRoom === 'merge' ? '<img class="jf-maze-james-portrait" src="assets/3d_home/james-seated-panic-v1.png" alt="" draggable="false">' : ''}
    </div>`;
  }

  function finalCliffLayers() {
    if (game.finalPhase === 'choice' || game.finalPhase === 'dream')
      return `<div class="jf-final-shore"><img class="jf-final-family" src="${assetRoot}3d_home/fjord-jin-barn-shore.png" alt="" aria-hidden="true"></div>`;
    if (game.finalPhase === 'street') return '<div class="jf-final-shatter" aria-hidden="true"></div>';
    return '';
  }

  function renderInfiniteFrame(depth) {
    const rooms = ['emergency', 'cabin', 'study', 'hub'];
    if (depth >= rooms.length) return '<div class="jf-infinite-vortex"><i></i><b></b></div>';
    const room = rooms[depth];
    const label = { emergency: '抢救室', cabin: '海边木屋', study: '客厅书房', hub: '三重交界' }[room];
    return `<div class="jf-infinite-frame jf-infinite-depth-${depth}"><img src="${mazeRoomImages[room]}" alt=""><span>${label}</span>${renderInfiniteFrame(depth + 1)}</div>`;
  }

  function renderLayers() {
    if (game.scene === 'homeLiving') {
      return `<img class="jf-bottle-scene" src="${assetRoot}3d_home/${game.paperPulled ? 'bottle-empty-cutout-v1.png' : 'bottle-paper-cutout-v1.png'}" alt="" aria-hidden="true"><img class="jf-jin-hands" src="${assetRoot}3d_home/jin-pov-hands-v1.png" alt="" aria-hidden="true">`;
    }
    if (game.scene === 'homeStudy') {
      return `<div class="jf-stock-screen ${game.stockClosed ? 'jf-stock-screen--off' : ''}">${game.stockClosed ? '' : '<small>MARKET / LOSS</small><strong>−482,600</strong><span>▼ 37.8%</span><i aria-hidden="true"></i><button class="jf-stock-close" type="button" data-jf-action="close-stock" aria-label="关闭股票软件" title="关闭股票软件">×</button>'}</div><img class="jf-james-seated ${game.stockClosed ? 'jf-james-still' : ''}" src="${assetRoot}3d_home/james-seated-panic-v1.png" alt="" aria-hidden="true"><img class="jf-jin-hands" src="${assetRoot}3d_home/jin-pov-hands-v1.png" alt="" aria-hidden="true">`;
    }
    if (game.scene === 'restraintRoom') {
      return `<div class="jf-restraint-mirror-reflection ${game.mirrorSeen ? 'jf-restraint-mirror-reflection--clue' : ''}" aria-hidden="true">${game.mirrorSeen ? '<span>□　○　△</span>' : ''}</div>${!game.keysTaken ? `<img class="jf-keyring-image ${game.keyringPulled ? 'jf-keyring-image--near' : ''}" src="${assetRoot}3d_prologue/attendant-keyring-v1.png" alt="" aria-hidden="true">` : ''}<div class="jf-door-shadow ${game.nurseAway ? 'jf-door-shadow--gone' : ''}" aria-hidden="true"></div>`;
    }
    if (game.scene === 'hospitalHall') return `<div class="jf-hall-window ${game.windowOpen ? 'jf-window-open' : ''}" aria-hidden="true"></div><img class="jf-james-hands" src="${assetRoot}3d_prologue/james-patient-hands-v1.png" alt="" aria-hidden="true">`;
    if (game.scene === 'foldedMaze') return foldedMazeLayers() + `<img class="jf-james-hands" src="${assetRoot}3d_prologue/james-patient-hands-v1.png" alt="" aria-hidden="true">`;
    if (game.scene === 'finalCliff') return finalCliffLayers() + (game.finalPhase === 'choice' ? `<img class="jf-james-hands" src="${assetRoot}3d_prologue/james-patient-hands-v1.png" alt="" aria-hidden="true">` : '');
    return '';
  }

  function mazeNavigation() {
    const room = game.mazeRoom;
    const links = room === 'hub' ? [
      ['maze-room-emergency', '前往抢救室'],
      ['maze-room-cabin', '前往海边木屋'],
      ['maze-room-study', '前往客厅书房'],
      ...(Object.values(game.evidence).every(Boolean) ? [['maze-altar', '四件证物已齐 · 进入祭坛']] : [])
    ] : room === 'emergency' ? [
      ['maze-cache', '检查封存药柜'],
      ...(!game.evidence.medicine ? [['evidence-medicine', '取急救药瓶']] : []),
      ['maze-hub', '返回三重交界']
    ] : room === 'cabin' ? [
      ...(!game.evidence.trust ? [['evidence-trust', '取信托回执']] : []),
      ...(!game.evidence.article ? [['evidence-article', '查看旧报纸']] : []),
      ['maze-hub', '返回三重交界']
    ] : room === 'study' ? [
      ...(!game.evidence.loss ? [['evidence-loss', '读取股票亏损单']] : []),
      ['maze-hub', '返回三重交界']
    ] : room === 'merge' ? [['approach-james', '走向 James · 继续结局']]
      : room === 'altar' ? [['maze-hub', '返回三重交界'], ['open-altar', '查看祭坛']]
      : [['maze-hub', '返回三重交界']];
    return `<nav class="jf-maze-navigation" aria-label="折叠迷宫路线"><small>证物 ${Object.values(game.evidence).filter(Boolean).length} / 4</small>${links.map(([id, label]) => `<button type="button" data-jf-action="${id}">${label}</button>`).join('')}</nav>`;
  }

  function renderHotspots() {
    if (game.scene === 'homeLiving' && game.balanceActive) {
      const sway = balanceSway[game.balanceStep];
      const direction = sway === 'right' ? '右' : '左';
      return `<div class="jf-balance-interface" role="group" aria-label="第一人称平衡校正">
        <div class="jf-balance-cue jf-balance-cue--${sway}"><small>身体倾斜</small><strong>${direction}倾</strong><span>点击相反方向稳住</span><i aria-hidden="true"></i></div>
        <div class="jf-balance-time" aria-live="off"><strong>${balanceStepSeconds.toFixed(1)} 秒</strong><span><i></i></span></div>
        <div class="jf-balance-progress" aria-label="平衡进度">${balanceSway.map((_, index) => `<i class="${index < game.balanceStep ? 'is-done' : ''} ${index === game.balanceStep ? 'is-current' : ''}"></i>`).join('')}</div>
        <button class="jf-balance-button jf-balance-button--left" data-jf-action="balance-left" type="button" aria-label="向左点击，校正重心"><b>←</b><span>向左</span></button>
        <button class="jf-balance-button jf-balance-button--right" data-jf-action="balance-right" type="button" aria-label="向右点击，校正重心"><b>→</b><span>向右</span></button>
      </div>`;
    }
    if (game.scene === 'homeLiving') return [
      hotspot('medicine', game.paperPulled ? '展开从瓶里拿出的纸团' : '查看边几上的急救药瓶', 'jf-hs-medicine'),
      hotspot('go-study', '急着赶去书房找 James', 'jf-hs-home-door')
    ].join('');
    if (game.scene === 'homeStudy') return [
      hotspot('james', '和 James 说话', 'jf-hs-james'),
      hotspot('go-living', '返回客厅', 'jf-hs-study-door')
    ].join('');
    if (game.scene === 'restraintRoom') {
      const parts = [
        hotspot('mirror', game.restraintsReleased ? '观察镜中护士的影子' : '拨动墙镜，寻找镜里的松扣线索', 'jf-hs-mirror'),
        hotspot('keyring', game.keysTaken ? '检查护工钥匙串' : game.keyringPulled ? '拾起鞋边的钥匙串' : '用脚尖勾近钥匙串', `jf-hs-keyring${game.keyringPulled ? ' jf-hs-keyring--near' : ''}`)
      ];
      if (!game.restraintsReleased) parts.push(hotspot('restraints', '检查腕带和腹部束带', 'jf-hs-restraints'));
      else parts.push(hotspot('door', '靠近门边，观察镜面等待空隙', 'jf-hs-door'));
      return parts.join('');
    }
    if (game.scene === 'hospitalHall') return hotspot('window', game.windowOpen ? '翻过窗台跳出去' : '检查走廊窗户', 'jf-hs-window');
    if (game.scene === 'foldedMaze') {
      if (game.mazeRoom === 'hub') {
        const parts = [
          hotspot('maze-room-emergency', '进入抢救室的错位门洞', 'jf-hs-maze-emergency'),
          hotspot('maze-room-cabin', '进入海边木屋', 'jf-hs-maze-cabin'),
          hotspot('maze-room-study', '进入客厅书房', 'jf-hs-maze-study'),
          hotspot('maze-octopus', '观察墙上的蓝环章鱼', 'jf-hs-maze-octopus')
        ];
        if (game.sanity <= 25) parts.push(hotspot('maze-phase-shortcut', '沿蓝环裂隙穿墙抄近路', 'jf-hs-maze-phase'));
        if (Object.values(game.evidence).every(Boolean)) parts.push(hotspot('maze-altar', '靠近中央记忆祭坛', 'jf-hs-maze-altar'));
        return parts.join('') + mazeNavigation();
      }
      if (game.mazeRoom === 'emergency') return [
        hotspot('maze-hub', '回到三重交界', 'jf-hs-maze-return'),
        ...(game.sanity <= 25 ? [hotspot('maze-phase-shortcut', '沿蓝环裂隙穿墙抄近路', 'jf-hs-maze-phase')] : []),
        hotspot('maze-cache', game.cacheFound ? '检查空药柜' : '检查封存药柜', 'jf-hs-maze-cache'),
        !game.evidence.medicine ? hotspot('evidence-medicine', '查看抢救床边的药瓶', 'jf-hs-evidence-medicine') : ''
      ].join('') + mazeNavigation();
      if (game.mazeRoom === 'cabin') return [
        hotspot('maze-hub', '回到三重交界', 'jf-hs-maze-return'),
        ...(game.sanity <= 25 ? [hotspot('maze-phase-shortcut', '沿蓝环裂隙穿墙抄近路', 'jf-hs-maze-phase')] : []),
        !game.evidence.trust ? hotspot('evidence-trust', '查看高处的信托回执', 'jf-hs-evidence-trust') : '',
        !game.evidence.article ? hotspot('evidence-article', '检查木板下的旧报纸', 'jf-hs-evidence-article') : ''
      ].join('') + mazeNavigation();
      if (game.mazeRoom === 'study') return [
        hotspot('maze-hub', '回到三重交界', 'jf-hs-maze-return'),
        ...(game.sanity <= 25 ? [hotspot('maze-phase-shortcut', '沿蓝环裂隙穿墙抄近路', 'jf-hs-maze-phase')] : []),
        !game.evidence.loss ? hotspot('evidence-loss', '查看书桌上的交易单', 'jf-hs-evidence-loss') : ''
      ].join('') + mazeNavigation();
      if (game.mazeRoom === 'altar') return hotspot('open-altar', '将证物放入记忆祭坛', 'jf-hs-open-altar') + mazeNavigation();
      if (game.mazeRoom === 'merge') return hotspot('approach-james', '走向抱头痛哭的 James', 'jf-hs-approach-james') + mazeNavigation();
    }
    if (game.scene === 'finalCliff') {
      return '';
    }
    return '';
  }

  function render() {
    const mazeImage = game.scene === 'foldedMaze' ? mazeRoomImages[game.mazeRoom] || scenes.foldedMaze : null;
    $('jfSceneImage').src = game.scene === 'restraintRoom' && game.restraintsReleased ? `${assetRoot}3d_prologue/restraint-pov-free-v1.png` : game.scene === 'finalCliff' ? finalImages[game.finalPhase] || scenes.finalCliff : mazeImage || scenes[game.scene];
    $('jfSceneImage').alt = game.scene === 'finalCliff' ? ({ choice: '北境峡湾的海岸', dream: 'Jin 和 Barn 等候的梦中海岸', street: '医院高处窗口外的夜色街道', reality: '八年后的真实海岸', death: '医院死亡事件的新闻播报' })[game.finalPhase] : ({ homeLiving: '家中客厅', homeStudy: '家庭书房', restraintRoom: '医院保护性约束室', hospitalHall: '医院走廊', foldedMaze: '由抢救室、海边木屋和书房折叠而成的迷宫' })[game.scene] || '记忆空间';
    scene.className = `jf-scene jf-scene--${game.scene}${game.scene === 'foldedMaze' ? ` jf-maze-focus--${game.mazeRoom}` : ''}${game.scene === 'finalCliff' ? ` jf-final--${game.finalPhase || 'choice'}` : ''}${game.balanceActive ? ` jf-balance-active jf-lean-${balanceSway[game.balanceStep]}` : ''}`;
    scene.classList.toggle('jf-heart-overload', game.heart >= 82 && game.scene.startsWith('home'));
    scene.classList.toggle('jf-room-blackout', game.scene === 'restraintRoom');
    $('jfLayers').innerHTML = renderLayers();
    hotspots.innerHTML = renderHotspots();
    $('jfChapterLabel').textContent = game.scene.startsWith('home') ? 'Jin · 悲剧当晚' : game.scene === 'foldedMaze' ? '詹姆斯 · 折叠迷宫' : game.scene === 'finalCliff' ? '终局 · 梦境 008 × 现实 007' : game.scene === 'merged' ? 'Jin 与 James · 记忆重合' : '詹姆斯 · 医院';
    const mazeNames = { hub: '三重交界', emergency: '错位的抢救室', cabin: '海边木屋', study: '客厅书房', altar: '记忆祭坛', merge: '记忆重合' };
    $('jfLocation').textContent = game.scene === 'foldedMaze' ? `折叠空间 · ${mazeNames[game.mazeRoom]}` : game.scene === 'finalCliff' ? ({ choice: '北境峡湾 · 海岸', dream: '北境峡湾 · 梦中海岸', street: '安岚医院 · 高处窗边', reality: '八年后 · 真正的海', death: '安岚医院 · 夜间新闻' })[game.finalPhase] || '北境峡湾 · 海岸' : ({ homeLiving: '家中 · 客厅', homeStudy: '家中 · 书房', restraintRoom: '安岚医院 · 保护性约束室', hospitalHall: '安岚医院 · 走廊' })[game.scene] || '';
    $('jfHeartMeter').classList.toggle('hidden', !game.scene.startsWith('home'));
    $('jfHeartFlash').classList.toggle('hidden', !game.scene.startsWith('home'));
    renderStatus();
  }

  function showModal({ eyebrow = '记忆', title, body = '', actions = [{ label: '知道了', id: 'close' }] }) {
    clearTimeout(dialogueTimer);
    stopNurseMirror();
    modal.classList.remove('jf-pause-modal');
    $('jfModalEyebrow').textContent = eyebrow;
    $('jfModalTitle').textContent = title;
    modalBody.innerHTML = body;
    modalActions.innerHTML = actions.map(({ id, label }) => `<button type="button" data-jf-action="${id}">${label}</button>`).join('');
    modal.classList.remove('hidden');
    $('jfModalClose').focus();
  }

  function closeModal() {
    stopNurseMirror();
    modal.classList.add('hidden'); modalBody.innerHTML = ''; modalActions.innerHTML = '';
    modal.classList.remove('jf-pause-modal');
    if (game.dialogue) scheduleDialogue();
    else if (game.scene === 'finalCliff' && game.finalPhase === 'choice' && !game.ended && $('jfSubtitle').classList.contains('hidden')) openFinalChoice();
  }
  const action = (id, label) => ({ id, label });

  function setFinalPortrait(speaker) {
    const source = game.scene === 'finalCliff' && ({ Jin: `${assetRoot}3d_home/fjord-jin-dialogue-v1.png`, Barn: `${assetRoot}3d_home/fjord-barn-dialogue-v1.png` })[speaker];
    const portrait = $('jfDialoguePortrait');
    portrait.classList.toggle('hidden', !source);
    root.classList.toggle('jf-final-dialogue', Boolean(source));
    if (source) { portrait.src = source; portrait.alt = `${speaker} 的海岸立绘`; }
  }

  function scheduleDialogue() {
    clearTimeout(dialogueTimer);
    if (!game.dialogue || !modal.classList.contains('hidden') || game.ended) return;
    const line = game.dialogue.lines[game.dialogue.index] || '';
    const speed = Math.max(1, Math.min(5, Number(settings.subtitleSpeed) || 3));
    const duration = Math.max(1900, Math.min(5600, (1200 + line.length * 115) * (1.36 - speed * .12)));
    dialogueTimer = window.setTimeout(nextLine, duration);
  }

  function showLines(lines, after, speaker = game.scene.startsWith('home') ? 'Jin' : '詹姆斯') {
    clearTimeout(dialogueTimer);
    $('jfSubtitleChoices').classList.add('hidden');
    setFinalPortrait(speaker);
    game.dialogue = { lines, index: 0, after, speaker };
    chapterDialogueHistory.push({ speaker, text: lines[0] });
    $('jfSpeaker').textContent = speaker;
    $('jfSubtitleText').textContent = lines[0];
    $('jfSubtitle').classList.remove('hidden');
    scheduleDialogue();
  }

  function nextLine() {
    if (!game.dialogue) return;
    clearTimeout(dialogueTimer);
    game.dialogue.index++;
    if (game.dialogue.index < game.dialogue.lines.length) {
      chapterDialogueHistory.push({ speaker: game.dialogue.speaker, text: game.dialogue.lines[game.dialogue.index] });
      $('jfSubtitleText').textContent = game.dialogue.lines[game.dialogue.index];
      scheduleDialogue();
      return;
    }
    $('jfSubtitle').classList.add('hidden');
    setFinalPortrait('');
    const callback = game.dialogue.after;
    game.dialogue = null;
    callback?.();
  }

  function skipDialogue() {
    if (!game.dialogue) return;
    clearTimeout(dialogueTimer);
    const callback = game.dialogue.after;
    game.dialogue = null;
    $('jfSubtitle').classList.add('hidden');
    setFinalPortrait('');
    callback?.();
  }

  function start(section = 'homeLiving') {
    stopMazeTimers();
    stopBalanceClock();
    stopNurseMirror();
    clearTimeout(dialogueTimer);
    chapterDialogueHistory.length = 0;
    window.childdreamCarryover = null;
    try { localStorage.removeItem('childdream.carryover.followup'); } catch (_) { /* A new attempt starts without stale carryover. */ }
    Object.assign(game, {
      scene: 'homeLiving', stamina: 16, sanity: 10, heart: 68,
      bottleRead: false, paperPulled: false, stockClosed: false, jamesTalked: false, comfortedJames: false,
      extraBluePills: 0, bluePillUsed: false, balanceStep: 0, balanceMisses: 0, balanceActive: false,
      mirrorSeen: false, mirrorAngle: 0, keyringPulled: false, keysTaken: false, lockSequence: [], restraintsReleased: false,
      nurseAway: false, windowOpen: false, ended: false, dialogue: null,
      transitioning: false, mazeRoom: 'hub', bluePills: 0, redPills: 0,
      cacheFound: false, cacheSequence: [], evidence: { loss: false, trust: false, medicine: false, article: false },
      deposited: { loss: false, trust: false, medicine: false, article: false }, pendingDrop: '',
      redJumpReady: false, muralRevealed: false, merged: false, articleSequence: [],
      visitedRooms: { emergency: false, cabin: false, study: false },
      finalClarity: false, finalChoice: '', finalPhase: '', finalPullStep: 0,
      memoryAnchor: false, memoryAnchorSpent: false, carryoverBlueReserve: 0, mazeEntryInventory: [],
      mazeCriticalSeconds: null, mazeCriticalActive: false, earlyBlueUse: false, redPillExpiresAt: 0,
      chapter07Snapshot: null, recoveryFrom07: false
    });
    $('menu').classList.add('hidden');
    $('game').classList.add('hidden');
    root.classList.remove('hidden');
    $('jfEnd').classList.add('hidden');
    $('jfEndVisual').classList.add('hidden');
    $('jfEndNews').classList.add('hidden');
    $('jfEnd').classList.remove('jf-end--death', 'jf-end--bad', 'jf-end--true', 'jf-end--wake', 'jf-end--dream', 'jf-end--reality', 'jf-end--news', 'jf-end--reveal');
    $('jfFinalFade').classList.remove('is-black');
    $('jfSubtitle').classList.add('hidden');
    $('jfSubtitleChoices').classList.add('hidden');
    setFinalPortrait('');
    root.classList.add('jf-entering');
    render();
    window.setTimeout(() => root.classList.remove('jf-entering'), 900);
    if (section === 'restraintRoom') {
      enterHospital();
      showHospitalAwakening();
    } else if (section === 'foldedMaze') {
      game.extraBluePills = 1; game.comfortedJames = true;
      startFoldedMaze();
    } else if (section === 'finalCliff') {
      game.stamina = 65; game.sanity = 65; game.merged = true;
      game.evidence = { loss: true, trust: true, medicine: true, article: true };
      game.deposited = { ...game.evidence };
      startFinalCliff();
    } else {
      saveCheckpoint('客厅 · 悲剧当晚');
      showLines([
        '胸口好闷……我得先找到急救药。',
        '边几上的药瓶还在。James 应该在书房。'
      ]);
    }
  }

  function openMedicine() {
    if (game.bottleRead) {
      showUnfoldedPaper();
      return;
    }
    if (game.paperPulled) {
      showModal({ eyebrow: '边几 · 纸团', title: '从瓶里拿出的纸团', body: paperBallMarkup(), actions: [action('unfold-paper', '展开纸团')] });
      return;
    }
    showModal({
      eyebrow: '边几 · 急救药瓶', title: '瓶里没有药片',
      body: `<button class="jf-bottle-inspect" type="button" data-jf-action="pull-paper" aria-label="从药瓶里取出纸团"><img src="${assetRoot}3d_home/bottle-paper-v1.png" alt="瓶里塞着一个纸团"><span>点击纸团，把它从瓶里取出</span></button>`,
      actions: [action('pull-paper', '取出纸团')]
    });
  }

  function paperBallMarkup() {
    return `<img class="jf-paper-ball-image" src="${assetRoot}3d_home/bank-notice-paper-ball-v1.png" alt="从空药瓶里取出的皱纸团">`;
  }

  function showUnfoldedPaper() {
    showModal({ eyebrow: '边几 · 展开的纸团', title: '银行账户冻结通知', body: `<div class="jf-unfolded-paper"><img src="${assetRoot}3d_home/bank-notice-unfolded-v1.png" alt="展开后满是折痕的银行通知"><div><strong>银行账户冻结通知</strong><p>教育信托账户已暂停取款。</p><p>账户持有人：James</p><p>通知日期：03 月 14 日</p></div></div>`, actions: [action('close', '去书房找 James')] });
  }

  function startBalance() {
    if (!game.bottleRead) {
      showModal({ eyebrow: '客厅门口', title: '头晕得站不稳', body: '<p>胸口急促地起伏。先看看茶几上的药瓶是什么。</p>', actions: [action('close', '扶住桌沿')] });
      return;
    }
    saveCheckpoint('悲剧当晚 · 平衡挑战前');
    game.heart = Math.max(game.heart, 75);
    game.balanceStep = 0; game.balanceMisses = 0; game.balanceActive = true;
    render(); heartbeat(); armBalanceClock();
  }

  function pulseOverload() {
    game.heart = Math.min(100, game.heart + 12);
    game.stamina = Math.max(3, game.stamina - 2);
    game.sanity = Math.max(2, game.sanity - 1);
    game.balanceMisses++;
    render();
    scene.classList.add('jf-heart-overload');
    scene.classList.add('jf-balance-mistake');
    $('jfHeartFlash').classList.add('jf-flash-on');
    heartbeat();
    window.setTimeout(() => {
      $('jfHeartFlash').classList.remove('jf-flash-on');
      scene.classList.remove('jf-balance-mistake');
      scene.classList.toggle('jf-heart-overload', game.heart >= 82);
    }, 700);
    if (game.balanceMisses >= 3 || game.heart >= 100) failBalance();
  }

  function failBalance() {
    if (game.ended) return;
    stopBalanceClock();
    game.balanceActive = false;
    game.ended = true;
    render();
    scene.classList.add('jf-balance-fall');
    heartbeat();
    window.setTimeout(() => {
      const endCard = $('jfEnd');
      endCard.classList.remove('jf-end--bad', 'jf-end--true', 'jf-end--wake');
      endCard.classList.add('jf-end--death');
      $('jfEndKicker').textContent = '悲剧当晚 · Jin 失衡倒下';
      $('jfEndTitle').textContent = '视野彻底暗了下去。';
      $('jfCarryoverNote').textContent = '心跳失序，Jin 摔倒在地。回到平衡挑战前的检查点，可以重新尝试。';
      endCard.classList.remove('hidden');
    }, 950);
  }

  function balanceChoice(direction) {
    if (!game.balanceActive || game.ended) return;
    if (performance.now() >= balanceDeadline) { failBalance(); return; }
    const sway = balanceSway[game.balanceStep];
    const correction = sway === 'right' ? 'left' : 'right';
    if (direction !== correction) {
      pulseOverload();
      return;
    }
    game.heart = Math.max(58, game.heart - 8);
    game.balanceStep++;
    if (game.balanceStep >= balanceSway.length) {
      stopBalanceClock();
      game.balanceActive = false;
      game.scene = 'homeStudy'; render();
      showLines(['我扶着墙一步一步挪进书房。屏幕上的数字正一路坠下。', 'James 坐在电脑前，仰起脸看我，肩膀抖得停不下来。'], () => showLines(['Jin……对不起，我真的不知道该怎么办。'], null, 'James'));
      return;
    }
    render(); heartbeat(); armBalanceClock();
  }

  function jamesInteraction() {
    if (!game.stockClosed) {
      showLines(['James 盯着屏幕上的数字，身体还在不停发抖。'], undefined, 'Jin');
      return;
    }
    if (game.jamesTalked) {
      cutToHospital();
      return;
    }
    showLines(['Jin？你怎么了？我马上想办法。', '他抬起头，脸色苍白，手还在发抖。'], () => showJamesChoices(), 'James');
  }

  function showJamesChoices() {
    showModal({
      eyebrow: '书房 · James 惊慌失措', title: '你要怎么回应？',
      body: '<p>电脑刚刚黑下去，屏幕上还留着被冻结账户的数字。James 看着你，像是没有听清你的话。</p>',
      actions: [action('comfort-james', '“看着我，慢慢呼吸。”'), action('urge-james', '“帮我找药，快一点！”')]
    });
  }

  function chooseJamesResponse(comfort) {
    game.jamesTalked = true;
    game.comfortedJames = comfort;
    game.memoryAnchor = comfort;
    game.extraBluePills = comfort ? 1 : 0;
    render(); closeModal();
    saveCheckpoint('书房 · 已回应 James');
    if (game.recoveryFrom07) {
      if (!comfort) {
        showLines(['James 仍在颤抖。那片没能看清的回执又从记忆里散开。', '再试着和他说话。'], showJamesChoices, '詹姆斯');
        return;
      }
      game.recoveryFrom07 = false;
      showLines(['James 慢慢平静下来，从抽屉里拿出一片蓝药。', '“拿着。先让自己看清楚。”'], startFoldedMaze, 'James');
      return;
    }
    if (comfort) {
      showLines(['他的呼吸稍微慢了一点。', '“看着我。别一个人撑着。”', '他把一片备用蓝药交给我。那句话像一根细线，暂时把你们从混乱里拉了回来。'], cutToHospital);
    } else {
      showLines(['他向后退了一步，视线又落回电脑。', '“我……我找不到了。”'], cutToHospital);
    }
  }

  function enterHospital() {
    stopNurseMirror();
    game.scene = 'restraintRoom';
    game.stamina = Math.max(55, game.stamina);
    game.sanity = Math.max(50, game.sanity);
    game.heart = Math.max(64, Math.min(game.heart, 78));
    game.mirrorSeen = false; game.mirrorAngle = 0;
    game.keyringPulled = false; game.keysTaken = false;
    game.lockSequence = []; game.restraintsReleased = false;
    game.nurseAway = false;
    render();
    saveCheckpoint('医院 · 约束室');
  }

  function cutToHospital() {
    if (game.transitioning) return;
    game.transitioning = true;
    closeModal();
    const fade = $('jfJumpFade');
    fade.classList.add('jf-cut-to-black');
    tone(58, .65, 'sine', .05);
    window.setTimeout(() => {
      enterHospital();
      window.setTimeout(() => {
        fade.classList.remove('jf-cut-to-black');
        game.transitioning = false;
        showHospitalAwakening();
      }, 260);
    }, 650);
  }

  function showHospitalAwakening() {
    showLines(['手腕和膝盖都被固定在椅上。', '左边的墙镜可以拨动。门缝下有护士走动的影子。', '鞋尖前还有一串钥匙；先想办法松开束带。'], undefined, '詹姆斯');
  }

  function openMirror() {
    const reflected = game.mirrorAngle >= 2;
    showModal({
      eyebrow: '墙镜 · 可调支架', title: reflected ? '镜中出现了三个反向扣环' : '调整镜面的角度',
      body: `<div class="jf-tilt-mirror jf-tilt-mirror--${game.mirrorAngle}">${reflected ? '<span>□　○　△</span>' : '<i></i>'}</div><p>${reflected ? '倒影从左至右是方、圆、三角。真正的束带顺序需要左右反过来。' : game.mirrorAngle === 1 ? '镜面掠过柜顶。再往右一点，金属扣环的倒影似乎就会进入镜框。' : '现在只能看见天花板的灯。支架可以向两侧转动。'}</p>`,
      actions: [action('mirror-left', '向左拨镜子'), action('mirror-right', '向右拨镜子'), action('close', '退回椅上')]
    });
  }

  function tiltMirror(direction) {
    game.mirrorAngle = Math.max(0, Math.min(2, game.mirrorAngle + direction));
    if (game.mirrorAngle === 2 && !game.mirrorSeen) { game.mirrorSeen = true; render(); tone(410, .15, 'triangle'); }
    openMirror();
  }

  function getKeyring() {
    if (game.keysTaken) {
      showModal({ eyebrow: '护工遗落的钥匙串', title: '门锁钥匙', body: '<p>钥匙串已在手中。等门外护士离开，便能试着打开病房门。</p>', actions: [action('close', '收好钥匙串')] });
      return;
    }
    if (!game.restraintsReleased) { showLines(['手腕还被固定着，鞋尖碰得到钥匙，却没法拿起来。'], undefined, '詹姆斯'); return; }
    if (!game.keyringPulled) {
      game.keyringPulled = true; renderStatus();
      $('jfLayers').querySelector('.jf-keyring-image')?.classList.add('jf-keyring-image--near');
      const keyHotspot = hotspots.querySelector('.jf-hs-keyring');
      keyHotspot?.classList.add('jf-hs-keyring--near');
      if (keyHotspot) { keyHotspot.setAttribute('aria-label', '拾起鞋边的钥匙串'); keyHotspot.title = '拾起鞋边的钥匙串'; }
      showLines(['鞋尖勾住了金属环。我把钥匙串拖到椅边。'], undefined, '詹姆斯');
      return;
    }
    game.keysTaken = true; render(); tone(540, .18, 'triangle');
    saveCheckpoint('医院 · 拿到护工钥匙');
    showLines(['我俯身捡起钥匙串。现在只要等护士走开。'], undefined, '詹姆斯');
  }

  function openRestraintPuzzle() {
    if (!game.mirrorSeen) {
      showModal({ eyebrow: '约束带', title: '扣环的顺序不明', body: '<p>三处束带都有不同形状的松扣片。墙镜可以调整角度，也许能照到背面的刻印。</p>', actions: [action('close', '再看墙镜')] });
      return;
    }
    game.lockSequence = [];
    showLockPuzzle();
  }

  function showLockPuzzle(message = '') {
    const chosen = game.lockSequence.map((key) => keyGlyphs[key]).join('　') || '—　—　—';
    showModal({
      eyebrow: `保护性束带 · ${game.lockSequence.length}/3`, title: '按镜中提示松开束带',
      body: `<p>镜中的顺序是 □　○　△。扣片就在手指能触到的位置，现实中的左右顺序相反。</p><div class="jf-picked-keys">已松开：${chosen}</div>${message ? `<p class="jf-error">${message}</p>` : ''}<div class="jf-key-buttons">${['triangle','circle','square'].map((key) => `<button type="button" data-jf-action="choose-lock-key" data-key="${key}">${keyGlyphs[key]}<small>${keyGlyphs[key]} 形松扣片</small></button>`).join('')}</div>`,
      actions: [action('close', '停一下')]
    });
  }

  function chooseLockKey(key) {
    const expected = reverseLockOrder[game.lockSequence.length];
    if (key !== expected) {
      game.lockSequence = [];
      game.stamina = Math.max(20, game.stamina - 2);
      render();
      showLockPuzzle('扣环重新卡住了。按镜面反向顺序重试。');
      return;
    }
    game.lockSequence.push(key);
    if (game.lockSequence.length === reverseLockOrder.length) {
      game.restraintsReleased = true;
      closeModal(); render(); tone(460, .22, 'triangle');
      showLines(['最后一处束带松开了。我终于能抬起手。', '钥匙串还在鞋尖前方，得先用脚把它勾过来。'], undefined, '詹姆斯');
      return;
    }
    showLockPuzzle();
  }

  const nurseMirrorCycleMs = 5200;
  function nurseMirrorPhase(now = Date.now()) {
    return ((now - nurseMirrorStarted) % nurseMirrorCycleMs + nurseMirrorCycleMs) % nurseMirrorCycleMs / nurseMirrorCycleMs;
  }

  function stopNurseMirror() {
    if (nurseMirrorTimer) window.clearInterval(nurseMirrorTimer);
    nurseMirrorTimer = 0;
    nurseMirrorStarted = 0;
    game.nurseAway = false;
  }

  function updateNurseMirror() {
    if (!nurseMirrorTimer || modal.classList.contains('hidden') || game.scene !== 'restraintRoom') return;
    const phase = nurseMirrorPhase();
    const safe = phase >= .67 && phase < .9;
    const shadow = modalBody.querySelector('.jf-nurse-mirror-shadow');
    const status = modalBody.querySelector('.jf-mirror-status');
    if (shadow) {
      shadow.style.left = `${phase < .67 ? 8 + phase / .67 * 90 : phase < .9 ? 106 : 8 + (phase - .9) / .1 * 22}%`;
      shadow.style.opacity = safe ? '0' : '.8';
    }
    const message = safe ? '影子离开了，立即推门！' : '影子还在镜中移动……';
    if (status && status.textContent !== message) status.textContent = message;
    game.nurseAway = safe;
  }

  function watchNurse() {
    if (!game.restraintsReleased || !game.keysTaken) { showLines(['先拿到椅脚边的钥匙串，门锁还打不开。'], undefined, '詹姆斯'); return; }
    stopNurseMirror();
    showModal({
      eyebrow: '墙镜 · 走廊倒影', title: '看准护士离开的空隙',
      body: '<div class="jf-nurse-mirror" role="img" aria-label="映出护士倒影的墙镜"><div class="jf-nurse-mirror-glass"><i class="jf-nurse-mirror-door"></i><i class="jf-nurse-mirror-shadow"></i></div></div><p class="jf-mirror-status" aria-live="polite">影子还在镜中移动……</p><p class="jf-quiet">影子离开镜面时推门；被护士看见会回到束缚椅。</p>',
      actions: [action('leave-room', '推门')]
    });
    nurseMirrorStarted = Date.now();
    nurseMirrorTimer = window.setInterval(updateNurseMirror, 50);
    updateNurseMirror();
  }

  function leaveRoom() {
    if (!game.keysTaken || !game.restraintsReleased) { watchNurse(); return; }
    if (!nurseMirrorTimer) { watchNurse(); return; }
    const phase = nurseMirrorPhase();
    if (phase < .67 || phase >= .9) {
      closeModal();
      enterHospital();
      showLines(['推门的声音惊动了护士。束带再次扣紧；我又回到了那张椅子上。'], undefined, '詹姆斯');
      return;
    }
    closeModal(); game.scene = 'hospitalHall'; render();
    saveCheckpoint('医院 · 逃出约束室');
    showLines(['护士的影子刚离开镜面。我趁交班的空隙推门出去。', '走廊尽头的窗户开着一条缝。'], undefined, '詹姆斯');
  }

  function stopMazeTimers() {
    if (mazeDecayTimer) window.clearInterval(mazeDecayTimer);
    if (redJumpTimer) window.clearTimeout(redJumpTimer);
    if (mazeCriticalTimer) window.clearInterval(mazeCriticalTimer);
    mazeDecayTimer = 0; redJumpTimer = 0; mazeCriticalTimer = 0;
  }

  function mazeAtDanger() {
    return game.scene === 'foldedMaze' && (game.stamina <= 15 || game.sanity <= 15);
  }

  function renderMazeCriticalClock() {
    const clock = $('jfMazeCriticalClock');
    if (!clock) return;
    const visible = game.scene === 'foldedMaze' && Number.isFinite(game.mazeCriticalSeconds);
    clock.classList.toggle('hidden', !visible);
    if (!visible) return;
    const seconds = Math.max(0, game.mazeCriticalSeconds);
    clock.textContent = `危险倒计时 ${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function syncMazeCritical() {
    if (game.scene !== 'foldedMaze' || game.ended) return;
    if (!mazeAtDanger()) {
      if (mazeCriticalTimer) window.clearInterval(mazeCriticalTimer);
      mazeCriticalTimer = 0;
      game.mazeCriticalActive = false;
      game.mazeCriticalSeconds = null;
      renderMazeCriticalClock();
      return;
    }
    if (!Number.isFinite(game.mazeCriticalSeconds)) game.mazeCriticalSeconds = 210;
    game.mazeCriticalActive = true;
    renderMazeCriticalClock();
    if (mazeCriticalTimer) return;
    mazeCriticalTimer = window.setInterval(() => {
      if (!mazeAtDanger() || game.ended) { syncMazeCritical(); return; }
      game.mazeCriticalSeconds = Math.max(0, game.mazeCriticalSeconds - 1);
      renderStatus();
      if (game.mazeCriticalSeconds <= 0) dieInMaze('折叠空间吞没了最后一点体力与意识。');
    }, 1000);
  }

  function startMazeDecay() {
    if (mazeDecayTimer) window.clearInterval(mazeDecayTimer);
    mazeDecayTimer = window.setInterval(() => {
      if (game.scene !== 'foldedMaze' || game.ended || !modal.classList.contains('hidden') || game.dialogue) return;
      game.stamina = Math.max(0, game.stamina - 2);
      game.sanity = Math.max(0, game.sanity - 2);
      renderStatus();
      syncMazeCritical();
      if (game.stamina <= 0 || game.sanity <= 0) dieInMaze('体力与精神在折叠空间里耗尽了。');
    }, 12000);
  }

  function spendMazeResources(staminaCost, sanityCost = 0) {
    game.stamina = Math.max(0, game.stamina - staminaCost);
    game.sanity = Math.max(0, game.sanity - sanityCost);
    renderStatus();
    if (typeof syncMazeCritical === 'function') syncMazeCritical();
    if (game.stamina <= 0 || game.sanity <= 0) {
      dieInMaze('你没能及时稳住身体与意识。');
      return false;
    }
    return true;
  }

  function dieInMaze(reason) {
    if (game.ended) return;
    stopMazeTimers();
    game.ended = true;
    game.transitioning = false;
    game.dialogue = null;
    closeModal();
    $('jfSubtitle').classList.add('hidden');
    $('jfEnd').classList.remove('jf-end--wake');
    $('jfEnd').classList.add('jf-end--death');
    $('jfEndKicker').textContent = '记忆断裂 · 坠楼';
    $('jfEndTitle').textContent = '詹姆斯从医院顶楼坠下。';
    $('jfCarryoverNote').textContent = `${reason} 下一次，你可以从最近的检查点重新开始。`;
    $('jfEnd').classList.remove('hidden');
    tone(48, 1.1, 'sine', .065);
  }

  function mazeEntryItems() {
    if (typeof state === 'undefined' || !Array.isArray(state.inventory)) return [];
    return state.inventory.map((item) => ({ id: item.id, name: item.name || item.id, quantity: Math.max(1, Number(item.quantity) || 1) }));
  }

  function countMazeBlueEcho(items = game.mazeEntryInventory) {
    return Math.min(1, items.reduce((total, item) => total + (['blueTablets', 'memoryBluePill', 'bluePill'].includes(item.id) ? item.quantity : 0), 0));
  }

  function startFoldedMaze() {
    stopMazeTimers();
    game.scene = 'foldedMaze'; game.ended = false; game.transitioning = false;
    game.chapter07Snapshot = null;
    closeModal(); $('jfSubtitle').classList.add('hidden');
    window.ChildDreamChapter07.start(chapter07Bridge());
  }

  function syncChapter07Inventory(snapshot) {
    const current = snapshot.data;
    state.inventory = Array.isArray(state.inventory) ? state.inventory : [];
    state.clues = Array.isArray(state.clues) ? state.clues : [];
    const pills = [
      ['chapter07-red-pill', '红药', current.red],
      ['chapter07-blue-pill', '蓝药', current.blue],
      ['chapter07-james-blue-pill', 'James 给的蓝药', current.jamesBlue ? 1 : 0]
    ];
    for (const [id, name, quantity] of pills) {
      const found = state.inventory.find(item => item.id === id);
      if (quantity && found) found.quantity = quantity;
      else if (quantity) state.inventory.push({ id, name, quantity });
      else if (found) state.inventory = state.inventory.filter(item => item !== found);
    }
    const records = { loss: ['股票亏损单', 'assets/3d_home/stock-loss-file.png'], trust: ['信托清零回执', 'assets/3d_home/trust-passbook.svg'], medicine: ['急救药瓶', 'assets/3d_home/bottle-paper-v1.png'], article: ['完整新闻报道', 'assets/3d_home/final-fjord-shore-v1.png'] };
    const stubId = 'chapter07-bank-stub', stub = state.clues.find(item => item?.id === stubId);
    if (current.bankStubFound && !stub) state.clues.push({ id: stubId, name: '银行冻结通知存根', image: 'assets/3d_home/bank-freeze-stub.svg', description: 'Barn 的教育信托账户。银行通知签发日期：03 月 14 日。存根提示核对账户回执上的日期。' });
    else if (!current.bankStubFound && stub) state.clues = state.clues.filter(item => item !== stub);
    for (const [key, [name, image]] of Object.entries(records)) {
      const id = `chapter07-${key}`, found = state.clues.find(item => item?.id === id);
      if (current.found[key] && !found) state.clues.push({ id, name, image, description: {loss:'James 的证券账户被强制平仓，信托账户的转入记录仍在流水上。',trust:'Barn 的教育信托余额归零，款项转入 James 的交易账户。',medicine:'Jin 的急救药瓶已经空了，瓶盖留下当晚的急救时间。',article:'安岚地方新闻报道：James 的证券账户出现重大亏损后，Barn 的教育信托资金被转入该账户。Jin 此后因急性心脏疾病接受抢救，最终去世。James 随后入院观察。'}[key] });
      else if (!current.found[key] && found) state.clues = state.clues.filter(item => item !== found);
    }
    game.extraBluePills = current.jamesBlue ? 1 : 0;
  }

  function chapter07Bridge() {
    return {
      hasJamesBlue: game.extraBluePills > 0,
      legacyInventory: Array.isArray(state.inventory) ? state.inventory : [],
      legacyClues: Array.isArray(state.clues) ? state.clues : [],
      getInventory: () => state.inventory,
      getClues: () => state.clues,
      artFor: (item) => inventoryArtSource(item),
      onSync: syncChapter07Inventory,
      getArchives: () => readCheckpointHistory().slice().reverse(),
      restoreArchive: (index) => { const selected = readCheckpointHistory().slice().reverse()[index]; if (selected?.state) restoreJinHospitalCheckpoint(selected); },
      getSettings: () => ({ ...settings }),
      setSetting: (key, value) => { if (key in settings) { settings[key] = value; saveSettings(); if (key === 'fullscreenSetting') toggleFullscreen(value); } },
      resetSettings: () => { settings = { ...defaults }; initSettings(); saveSettings(); toggleFullscreen(settings.fullscreenSetting); },
      onSave: (snapshot, label) => {
        syncChapter07Inventory(snapshot);
        game.scene = 'foldedMaze';
        game.chapter07Snapshot = snapshot;
        game.stamina = snapshot.data.stamina;
        game.sanity = snapshot.data.sanity;
        game.evidence = { ...snapshot.data.found };
        saveCheckpoint(label);
      },
      onFlashback: () => {
        state.inventory = (state.inventory || []).filter((item) => !String(item.id).startsWith('chapter07-'));
        state.clues = (state.clues || []).filter((item) => !String(item?.id).startsWith('chapter07-'));
        game.scene = 'homeStudy'; game.stockClosed = true;
        game.jamesTalked = false; game.recoveryFrom07 = true;
        game.chapter07Snapshot = null;
        game.stamina = 25; game.sanity = 25;
        render(); saveCheckpoint('05 · 与 James 再次对话');
        showJamesChoices();
      },
      onComplete: (result) => {
        game.stamina = result.stamina; game.sanity = result.sanity;
        game.extraBluePills = result.jamesBlue ? 1 : 0;
        game.bluePills = result.blue; game.redPills = result.red;
        game.evidence = { ...result.found };
        game.deposited = { ...result.found };
        game.merged = true; game.chapter07Snapshot = null;
        if (Array.isArray(state.clues)) {
          for (const [key, title] of Object.entries({ loss: '股票亏损单', trust: '信托清零回执', medicine: '急救药瓶', article: '完整新闻报道' })) {
            if (!state.clues.some((clue) => clue?.id === `chapter07-${key}`)) state.clues.push({ id: `chapter07-${key}`, name: title });
          }
        }
        startFinalCliff();
      }
    };
  }

  function showCachePuzzle(message = '') {
    const names = { power: '恢复供电', oxygen: '确认氧气', pulse: '检查脉搏' };
    const sequence = game.cacheSequence.map((key) => names[key]).join(' → ') || '— → — → —';
    const bypass = game.sanity <= 25 ? [action('phase-cache', '沿墙上蓝环裂隙挤过去')] : [];
    showModal({
      eyebrow: '抢救室 · 封存药柜', title: '三枚拨片卡在断电位置',
      body: `<div class="jf-paper"><strong>柜门内侧的值班便签</strong><p>停电后，先确认氧气，再检查脉搏，最后恢复供电。</p><p class="jf-quiet">拨片标记：氧气 / 脉搏 / 供电</p></div><p>正确顺序会松开封存柜的机械锁。</p><div class="jf-picked-keys">已拨：${sequence}</div>${message ? `<p class="jf-error">${message}</p>` : ''}<div class="jf-key-buttons">${[['oxygen','氧气'],['pulse','脉搏'],['power','恢复供电']].map(([key,label]) => `<button type="button" data-jf-action="cache-switch" data-switch="${key}">${label}</button>`).join('')}</div>`,
      actions: [...bypass, action('close', '稍后再试')]
    });
  }

  function openCachePuzzle() {
    if (game.cacheFound) {
      showModal({ eyebrow: '封存药柜 · 空了', title: '药品已经取出', body: '<p>柜门内只剩一条褪色的腕带。</p>', actions: [action('close', '合上柜门')] });
      return;
    }
    game.cacheSequence = [];
    showCachePuzzle();
  }

  function collectCache() {
    if (game.cacheFound) return;
    game.cacheFound = true;
    game.bluePills++;
    game.redPills += 2;
    render(); tone(590, .22, 'triangle');
    saveCheckpoint('抢救室 · 找到药品');
    showModal({
      eyebrow: '封存药柜 · 找到物品', title: '药盒与备用药片',
      body: '<div class="jf-key-list">蓝色药片 ×1<br>红色药片 ×2</div><p>柜底还压着一张写有“必要时使用”的用药提示。</p>',
      actions: [action('close', '收进背包'), action('use-blue', '服用蓝色药片'), action('use-red', '服用红色药片')]
    });
  }

  function pressCacheSwitch(name) {
    const order = ['oxygen', 'pulse', 'power'];
    if (name !== order[game.cacheSequence.length]) {
      game.cacheSequence = [];
      showCachePuzzle('拨片弹回原位，按便签上的先后顺序再试。');
      tone(170, .16, 'triangle');
      return;
    }
    game.cacheSequence.push(name);
    if (game.cacheSequence.length === order.length) { collectCache(); return; }
    showCachePuzzle();
  }

  function phaseThroughCache() {
    if (game.sanity > 25) {
      showCachePuzzle('墙缝正在收窄。它只在意识松动时才会张开。');
      return;
    }
    if (!spendMazeResources(2, 2)) return;
    closeModal(); scene.classList.add('jf-maze-phase');
    window.setTimeout(() => {
      scene.classList.remove('jf-maze-phase');
      collectCache();
    }, 700);
  }

  function useBluePill() {
    if (game.bluePills <= 0) {
      showModal({ eyebrow: '随身物品', title: '蓝色药片已经用完', body: '<p>掌心里只剩下空铝箔。</p>', actions: [action('close', '收好')] });
      return;
    }
    game.bluePills--;
    game.bluePillUsed = true;
    game.sanity = 84;
    if (game.scene === 'foldedMaze' && !game.evidence.article) game.earlyBlueUse = true;
    if (game.scene === 'finalCliff') game.finalClarity = true;
    closeModal(); render(); syncMazeCritical(); tone(480, .2, 'triangle');
    if (game.scene === 'foldedMaze') return;
    showLines(['苦味压住了耳边的杂音。', '折叠的墙面暂时有了清楚的边界。'], game.scene === 'finalCliff' ? openFinalChoice : undefined, '詹姆斯');
  }

  function useCarryoverBlueReserve() {
    if (game.scene !== 'foldedMaze' || game.carryoverBlueReserve <= 0) return;
    // 这是进入迷宫前物品在记忆中的映像；主背包本体保持不变。
    game.carryoverBlueReserve--;
    game.bluePillUsed = true;
    game.sanity = 84;
    if (!game.evidence.article) game.earlyBlueUse = true;
    closeModal(); render(); syncMazeCritical(); tone(480, .2, 'triangle');
    showLines(['旧药盒的触感在掌心一闪而过，杂音暂时退到了门外。'], undefined, '詹姆斯');
  }

  function useExtraBluePill() {
    if (game.extraBluePills <= 0) return;
    game.extraBluePills--;
    game.bluePillUsed = true;
    game.sanity = 100;
    closeModal(); render(); tone(480, .2, 'triangle');
    showLines(['蓝色药片在舌根化开，杂音立刻退远。', '视线清楚了些，不必等到抵达峡湾再服用。'], undefined, '詹姆斯');
  }

  function useRedPill() {
    if (game.scene !== 'foldedMaze' || game.redPills <= 0 || game.redJumpReady) return;
    game.redPills--;
    game.stamina = Math.min(100, game.stamina + 48);
    game.sanity = Math.min(game.sanity, 16);
    game.redJumpReady = true;
    game.redPillExpiresAt = Date.now() + 12000;
    if (redJumpTimer) window.clearTimeout(redJumpTimer);
    redJumpTimer = window.setTimeout(() => {
      redJumpTimer = 0;
      if (!game.redJumpReady || game.scene !== 'foldedMaze' || game.ended) return;
      game.redJumpReady = false; game.redPillExpiresAt = 0;
      render(); syncMazeCritical();
      showLines(['红色药效从四肢退去，脚下重新变得很远。'], undefined, '詹姆斯');
    }, 12000);
    closeModal(); render(); heartbeat();
    syncMazeCritical();
    showModal({
      eyebrow: '红色药片', title: '体力恢复，空间边缘松动',
      body: '<p>短暂的热量涌进四肢。折叠空间的落差似乎变得可以跨越，但这种感觉不会维持太久。</p>',
      actions: [action('close', '收好药片')]
    });
  }

  function openMazeInventory() {
    const evidenceLabels = { loss: '股票亏损单', trust: '信托清零回执', medicine: '急救药瓶', article: '完整新闻报道' };
    const evidenceList = Object.entries(game.evidence).filter(([,found]) => found).map(([key]) => evidenceLabels[key]);
    const evidenceCards = Object.keys(game.evidence).filter((key) => game.evidence[key]).map((key) => evidenceCardMarkup(key)).join('');
    const reserve = game.carryoverBlueReserve ? '<b>旧记忆中的蓝色药片　1</b>' : '';
    const items = `<div class="jf-maze-inventory"><b>蓝色药片　${game.bluePills}</b><b>红色药片　${game.redPills}</b>${reserve}</div><p>证物：${evidenceList.length ? evidenceList.join('、') : '暂时没有'}</p><div class="jf-evidence-archive">${evidenceCards}</div>${inheritedInventoryMarkup()}`;
    showModal({
      eyebrow: '随身物品', title: '折叠空间里的东西', body: items,
      actions: [
        game.bluePills > 0 ? action('use-blue', '服用蓝色药片') : null,
        game.redPills > 0 && !game.redJumpReady ? action('use-red', '服用红色药片') : null,
        game.carryoverBlueReserve > 0 ? action('use-carryover-blue', '服用旧记忆中的蓝色药片') : null,
        action('close', '收好')
      ].filter(Boolean)
    });
  }

  function openFinalInventory() {
    const blueAction = game.bluePills > 0 ? action('use-blue', game.bluePills === 1 ? '服下最后一片现实蓝药' : '服下一片现实蓝药') : null;
    const evidenceLabels = { loss: '股票亏损单', trust: '信托清零回执', medicine: '急救药瓶', article: '完整新闻报道' };
    const evidenceList = Object.entries(game.evidence).filter(([, found]) => found).map(([key]) => evidenceLabels[key]);
    showModal({
      eyebrow: '随身物品 · 北境海岸', title: '从上一段记忆带来的东西',
      body: `<div class="jf-maze-inventory"><b>蓝色药片　${game.bluePills}</b><b>红色药片　${game.redPills}</b></div><p>证物：${evidenceList.length ? evidenceList.join('、') : '暂时没有'}</p>${inheritedInventoryMarkup()}`,
      actions: [blueAction, action('close', '收好')].filter(Boolean)
    });
  }

  function revealMuralRoute() {
    if (game.muralRevealed) {
      showModal({ eyebrow: '蓝环壁画', title: '环纹已经显现', body: '<p>蓝色圆环标出了墙后的方向，可墙面依旧坚硬。你看见自己的影子仍被留在外侧。</p>', actions: [action('close', '离开壁画')] });
      return;
    }
    if (game.sanity > 25) {
      showModal({ eyebrow: '蓝环壁画', title: '圆环仍然模糊', body: '<p>蓝色纹路被过于清醒的视线压平了。它们像在等待另一种观看方式。</p>', actions: [action('close', '退开')] });
      return;
    }
    game.muralRevealed = true;
    render();
    showModal({ eyebrow: '蓝环壁画', title: '墙后的空间张开', body: '<p>八条触腕般的裂纹同时对齐。一条此前不存在的近路贴着墙面浮现出来。</p>', actions: [action('close', '沿裂隙前进')] });
  }

  const evidenceRecords = {
    loss: { title: '股票亏损单', art: `${assetRoot}3d_home/stock-loss-file.png`, text: '账户结算：追加保证金失败，投资账户已强制平仓。净值为负。交易流水中有多笔从教育信托账户转入的资金。' },
    trust: { title: '教育信托清零回执', art: `${assetRoot}3d_home/trust-passbook.svg`, text: '受益人：Barn。账户余额：0.00。款项转出后被用于股票保证金补仓。回执末尾有 James 的签名。' },
    medicine: { title: '急救药瓶', art: `${assetRoot}3d_home/bottle-paper-v1.png`, text: 'Jin 的心内科急救药瓶。瓶身标签仍在，药片已经空了；瓶盖夹着一小条当晚急救时间记录。' },
    article: { title: '旧报纸 · 调查报道', art: '', text: '财务人员 James 挪用儿子 Barn 的大学教育信托账户补仓，最终股票破产、家庭资金冻结。妻子 Jin 当晚突发心脏病，急救未能及时完成，抢救无效。James 随后精神恍惚入院，诊断为梦样状态。' }
  };

  function evidenceCardMarkup(id) {
    const record = evidenceRecords[id];
    if (!record) return '';
    const visual = record.art
      ? `<img src="${record.art}" alt="${record.title}">`
      : '<div class="jf-evidence-newspaper"><b>晚间调查报道</b><i></i><i></i><i></i><em>家庭信托资金去向仍待核实</em></div>';
    return `<div class="jf-evidence-card jf-evidence-card--${id}">${visual}<div><strong>${record.title}</strong><p>${record.text}</p></div></div>`;
  }

  function collectEvidence(id) {
    if (game.evidence[id]) return;
    game.evidence[id] = true;
    if (id === 'loss') game.sanity = Math.min(game.sanity, 28);
    render();
    saveCheckpoint(`已收集${evidenceRecords[id].title}`);
    showModal({ eyebrow: '核心证物 · 已收集', title: evidenceRecords[id].title, body: evidenceCardMarkup(id), actions: [action('close', '收进背包')] });
  }

  function readEvidence(id) {
    if (game.evidence[id]) {
      showModal({ eyebrow: '核心证物', title: evidenceRecords[id].title, body: evidenceCardMarkup(id), actions: [action('close', '放回背包')] });
      return;
    }
    if (id === 'loss') {
      if (!game.memoryAnchor) {
        showModal({ eyebrow: '客厅书房 · 账单', title: '缺少一句回应', body: '<p>数字本该组成一段完整的记忆，可其中最重要的那句话没有出现。纸张在眼前合拢，谁也没有回答你。</p>', actions: [action('close', '后退')] });
        return;
      }
      if (game.sanity < 60) {
        game.memoryAnchorSpent = true;
        game.sanity = 68;
        render(); syncMazeCritical();
        showModal({ eyebrow: '客厅书房 · 账单', title: '记忆短暂清晰', body: '<p>那句被留下的话穿过耳鸣。金额、日期和签名终于停在同一张纸上。</p>', actions: [action('collect-loss', '收起股票亏损单')] });
      } else {
        game.memoryAnchorSpent = true;
        collectEvidence(id);
      }
      return;
    }
    if (id === 'article') {
      if (!game.evidence.loss || !game.evidence.trust || !game.evidence.medicine) {
        showModal({ eyebrow: '海边木屋 · 旧报纸', title: '撕开的报道', body: '<p>报道被撕成几段。先把手里的单据和瓶身时间对上，才能读出完整内容。</p>', actions: [action('close', '收好碎片')] });
        return;
      }
      if (game.sanity < 65) {
        showModal({ eyebrow: '海边木屋 · 旧报纸', title: '字迹散成水纹', body: '<p>报纸上的字迹在水纹间分离。现在无法辨认它们的因果。</p>', actions: [game.bluePills > 0 ? action('use-blue', '服用蓝色药片') : null, game.carryoverBlueReserve > 0 ? action('use-carryover-blue', '服用旧记忆中的蓝色药片') : null, action('close', '稍后再读')].filter(Boolean) });
        return;
      }
      showArticleOrderPuzzle();
      return;
    }
  }

  function forceReadEvidence(id) {
    closeModal();
    if (id === 'loss') readEvidence('loss');
    if (id === 'article') readEvidence('article');
  }

  function showArticleOrderPuzzle(message = '') {
    const names = { trust: '信托转出', loss: '股票破产', medicine: '急救失败' };
    const chosen = game.articleSequence.map((part) => names[part]).join(' → ') || '— → — → —';
    showModal({ eyebrow: '旧报纸 · 时间顺序', title: '拼出报道的因果', body: `<p>按事件先后，把碎片排好。</p><div class="jf-picked-keys">已排：${chosen}</div>${message ? `<p class="jf-error">${message}</p>` : ''}<div class="jf-key-buttons">${[['trust','信托转出'],['loss','股票破产'],['medicine','急救失败']].map(([key,label]) => `<button type="button" data-jf-action="article-part" data-part="${key}">${label}</button>`).join('')}</div>`, actions: [action('close', '暂时合上')] });
  }

  function selectArticlePart(part) {
    const order = ['trust', 'loss', 'medicine'];
    if (part !== order[game.articleSequence.length]) {
      game.articleSequence = [];
      showArticleOrderPuzzle('时间顺序不对。转账、亏损和急救记录上的日期能互相核对。');
      return;
    }
    game.articleSequence.push(part);
    if (game.articleSequence.length === order.length) {
      game.articleSequence = [];
      collectEvidence('article');
      return;
    }
    showArticleOrderPuzzle();
  }

  function beginRedDrop(target) {
    if (game.evidence[target]) { readEvidence(target); return; }
    game.pendingDrop = target;
    if (game.redJumpReady) {
      showModal({ eyebrow: '高处 · 断裂的平台', title: '下方的地面正在错位', body: '<p>红药的热量还在四肢里。现在跳下去，或许能在空间重新折合前回来。</p>', actions: [action('perform-red-drop', '借药效跃下'), action('close', '暂时退开')] });
      return;
    }
    showModal({ eyebrow: '高处 · 断裂的平台', title: '落差下面有一件东西', body: '<p>下方的地面不断翻折。没有足够的力量，落下去就不会再有回来的路。</p>', actions: [game.redPills > 0 ? action('use-red-drop', '服用红色药片') : null, action('close', '暂时退开')].filter(Boolean) });
  }

  function prepareRedDrop() {
    if (!game.redPills || !game.pendingDrop) return;
    useRedPill();
    beginRedDrop(game.pendingDrop);
  }

  function performRedDrop() {
    const target = game.pendingDrop;
    if (!game.redJumpReady || !target) return;
    if (redJumpTimer) window.clearTimeout(redJumpTimer);
    if (redJumpTimer) window.clearTimeout(redJumpTimer);
    redJumpTimer = 0;
    game.redJumpReady = false; game.redPillExpiresAt = 0; game.pendingDrop = ''; game.transitioning = true;
    closeModal(); render();
    scene.classList.add('jf-maze-drop');
    tone(82, .38, 'sine', .05);
    redJumpTimer = window.setTimeout(() => {
      redJumpTimer = 0;
      scene.classList.remove('jf-maze-drop');
      game.transitioning = false;
      if (spendMazeResources(8, 2)) collectEvidence(target);
    }, 760);
  }

  function performRiskyDrop(method) {
    const target = game.pendingDrop;
    if (!target || game.scene !== 'foldedMaze' || game.ended) return;
    closeModal();
    if (!spendMazeResources(method === 'jump' ? 12 : 4, method === 'jump' ? 6 : 2)) return;
    game.pendingDrop = '';
    game.redJumpReady = false;
    game.transitioning = true;
    render();
    scene.classList.add('jf-maze-drop');
    tone(82, .38, 'sine', .05);
    redJumpTimer = window.setTimeout(() => {
      redJumpTimer = 0;
      scene.classList.remove('jf-maze-drop');
      game.transitioning = false;
      if (!game.ended && game.scene === 'foldedMaze') collectEvidence(target);
    }, 760);
  }

  function openAltar() {
    game.mazeRoom = 'altar'; render();
    const labels = { loss: '股票亏损单', trust: '信托清零回执', medicine: '急救药瓶', article: '旧报纸' };
    const missing = Object.keys(labels).filter((key) => !game.evidence[key]);
    if (missing.length) {
      showModal({ eyebrow: '记忆祭坛', title: '缺少证物', body: '<p>祭坛表面的四处凹槽还没有全部填满。</p>', actions: [action('maze-hub', '回到交汇处')] });
      return;
    }
    const notPlaced = Object.keys(labels).filter((key) => !game.deposited[key]);
    showModal({
      eyebrow: '记忆祭坛 · 控制台', title: '放入四件证物',
      body: `<div class="jf-altar-slots">${Object.keys(labels).map((key) => `<span class="${game.deposited[key] ? 'jf-slot-filled' : ''}">${game.deposited[key] ? '✓' : '○'} ${labels[key]}</span>`).join('')}</div><p>每放入一件，三重空间就会少转一圈。</p>`,
      actions: [...notPlaced.map((key) => action(`deposit-${key}`, `放入${labels[key]}`)), action('close', '退开')]
    });
  }

  function depositEvidence(key) {
    if (!game.evidence[key]) return;
    game.deposited[key] = true;
    if (Object.values(game.deposited).every(Boolean)) {
      closeModal(); game.mazeRoom = 'merge'; render();
      saveCheckpoint('记忆祭坛 · 四件证物已放入');
      return;
    }
    openAltar();
  }

  function enterMazeRoom(room) {
    if (!['hub', 'emergency', 'cabin', 'study'].includes(room)) return;
    if (room === 'cabin' && !game.evidence.loss) {
      showModal({ eyebrow: '海边木屋 · 折叠门洞', title: '门洞还没有打开', body: '<p>木屋被夹在书房背后的另一层纸页里。墙缝深处有蓝色的环纹一闪而过。</p>', actions: [action('close', '退回交界处')] });
      return;
    }
    if (room !== 'hub' && !spendMazeResources(1, 1)) return;
    game.mazeRoom = room;
    render();
    if (room !== 'hub' && !game.visitedRooms[room]) {
      game.visitedRooms[room] = true;
      saveCheckpoint(`进入${{ emergency: '抢救室', cabin: '海边木屋', study: '客厅书房' }[room]}`);
    }
  }

  function phaseMazeShortcut() {
    if (game.sanity > 25) {
      showModal({ eyebrow: '蓝环章鱼 · 墙缝', title: '环纹没有张开', body: '<p>墙面仍然坚硬。那些蓝色圆环像是在等待另一种视线。</p>', actions: [action('close', '退回原处')] });
      return;
    }
    const route = { hub: 'emergency', emergency: 'hub', cabin: 'emergency', study: 'cabin' };
    const destination = route[game.mazeRoom] || 'hub';
    if (!spendMazeResources(3, 4)) return;
    scene.classList.add('jf-maze-phase');
    tone(126, .3, 'sine', .04);
    window.setTimeout(() => {
      scene.classList.remove('jf-maze-phase');
      game.mazeRoom = destination;
      render();
    }, 520);
  }

  function useBlueOnMural() {
    if (!game.bluePills) return;
    game.bluePills--;
    game.sanity = Math.min(100, game.sanity + 72);
    if (!spendMazeResources(4, 0)) return;
    game.muralRevealed = true;
    closeModal(); render(); tone(510, .22, 'triangle');
    showLines(['圆环不再游动，八条触腕般的裂纹同时对齐。', '一条贴着墙面的近路显现出来。'], undefined, '詹姆斯');
  }

  function mergePerspective() {
    if (game.merged) return;
    stopMazeTimers();
    game.merged = true;
    game.ended = false;
    closeModal();
    showLines([
      '我走到他面前。那双颤抖的手，和我自己的手重叠了。',
      'Jin 的声音从很远的地方传来，像海面上最后一圈蓝光。',
      '四件证物落进记忆深处，所有房间收拢成一张照片。'
    ], startFinalCliff, '詹姆斯');
  }

  function startFinalCliff() {
    game.scene = 'finalCliff'; game.finalPhase = 'choice';
    game.finalClarity = false; game.finalChoice = ''; game.finalPullStep = 0;
    game.ended = false;
    stopMazeTimers();
    scene.classList.remove('jf-maze-drop', 'jf-maze-phase', 'jf-jump');
    render();
    saveCheckpoint('终局 · 北境峡湾海岸');
    showLines([
      '四件证物拼在一起，海风又吹到了脸上。我回到了北境峡湾的海岸。',
      'Jin 和 Barn 站在水边，像那次旅行从未结束。'
    ], () => showLines(['James，海水今天很暖。'], () => showLines(['爸爸，你要过来跟我们一起玩吗？'], openFinalChoice, 'Barn'), 'Jin'), '詹姆斯');
  }

  function openFinalChoice() {
    if (game.scene !== 'finalCliff' || game.ended || game.finalPhase !== 'choice') return;
    $('jfSpeaker').textContent = 'Barn';
    $('jfSubtitleText').textContent = '爸爸，你要过来跟我们一起玩吗？';
    $('jfSubtitleChoices').classList.remove('hidden');
    $('jfSubtitle').classList.remove('hidden');
    setFinalPortrait('Barn');
  }

  function clearFinalChoice() {
    $('jfSubtitleChoices').classList.add('hidden');
    $('jfSubtitle').classList.add('hidden');
    setFinalPortrait('');
  }

  function chooseFinalDream() {
    if (game.scene !== 'finalCliff' || game.ended || game.finalPhase !== 'choice') return;
    game.finalChoice = 'go'; game.finalPhase = 'dream';
    clearFinalChoice(); closeModal(); render();
    showLines(['我向他们走去。Barn 拉住我的手，Jin 笑着回头。', '潮水一次次漫过脚背，黄昏却永远没有过去。'], () => finishFinalEnding('dream'), '詹姆斯');
  }

  function chooseFinalReality() {
    if (game.scene !== 'finalCliff' || game.ended || game.finalPhase !== 'choice') return;
    game.finalChoice = 'stay'; game.finalPhase = 'street';
    clearFinalChoice(); closeModal(); render(); tone(86, .45, 'sine', .04);
    showLines(['海岸像玻璃一样裂开。脚边没有海水，只有医院高处的窗沿和楼下潮湿的街道。'], () => {
      if (game.sanity >= 45) {
        showLines(['我退回窗内，告诉值班医生我看见了什么。', '治疗并不轻松，但梦样状态终于慢慢退去。'], () => {
          game.finalPhase = 'reality'; render();
          showLines(['八年后，Barn 已健康长大，成为一名心理咨询师。我们一起去看真正的海。'], () => fadeToFinalEnding('reality'), '詹姆斯');
        }, '詹姆斯');
      } else {
        showLines(['街道是灰色的，可我仍坚信它只是下一层梦。', '我向窗外迈出一步，再没有回到病房。'], () => finishFinalEnding('death'), '詹姆斯');
      }
    }, '詹姆斯');
  }

  function finishFinalEnding(ending) {
    game.ended = true;
    game.finalPhase = ending;
    stopMazeTimers();
    render();
    const endCard = $('jfEnd');
    endCard.classList.remove('jf-end--death', 'jf-end--bad', 'jf-end--true', 'jf-end--wake', 'jf-end--dream', 'jf-end--reality', 'jf-end--news', 'jf-end--reveal');
    endCard.classList.add(ending === 'dream' ? 'jf-end--dream' : ending === 'reality' ? 'jf-end--reality' : 'jf-end--news');
    $('jfEndVisual').classList.remove('hidden');
    $('jfEndImage').src = finalImages[ending];
    $('jfEndImage').alt = ending === 'dream' ? '永恒梦乡里的北境海岸' : ending === 'reality' ? '八年后 James 和成年 Barn 一起看真正的海' : '安岚医院夜间新闻播报画面';
    $('jfEndDreamFamily').classList.toggle('hidden', ending !== 'dream');
    $('jfEndNews').classList.toggle('hidden', ending !== 'death');
    $('jfEndKicker').textContent = ending === 'dream' ? '结局一 · 永恒梦乡' : ending === 'reality' ? '结局二 · 回到现实' : '结局三 · 真正的死亡';
    $('jfEndTitle').textContent = ending === 'dream' ? '海岸上的黄昏从未结束。' : ending === 'reality' ? '八年后，他们看见真正的海。' : '安岚医院 · 夜间新闻';
    $('jfCarryoverNote').textContent = ending === 'dream' ? 'James 留在与 Jin 和 Barn 相伴的梦境里。' : ending === 'reality' ? 'James 接受治疗，走出梦样状态。成年后的 Barn 成为心理咨询师，父子一起看海。' : 'James 未能从梦样状态中醒来。';
    endCard.classList.remove('hidden');
    try {
      const key = 'childdream.jin.endings.v1';
      const unlocked = JSON.parse(localStorage.getItem(key) || '[]');
      if (!unlocked.includes(ending)) localStorage.setItem(key, JSON.stringify([...unlocked, ending]));
    } catch (_) { /* 结局仍会显示，浏览器存储不可用时只跳过记录。 */ }
    persistCarryover(ending);
    syncMainProgress(`Jin 后续 · ${ending === 'dream' ? '永恒梦乡' : ending === 'reality' ? '回到现实' : '真正的死亡'}`);
  }

  function fadeToFinalEnding(ending) {
    const fade = $('jfFinalFade');
    fade.classList.add('is-black');
    window.setTimeout(() => {
      if (game.scene === 'finalCliff' && game.finalPhase === ending && !game.ended) {
        finishFinalEnding(ending);
        $('jfEnd').classList.add('jf-end--reveal');
      }
      fade.classList.remove('is-black');
    }, 1350);
  }

  function openHospitalWindow() {
    if (!game.windowOpen) {
      showModal({ eyebrow: '医院走廊 · 窗边', title: '窗锁松了', body: '<p>窗把手没有完全扣紧。外面是夜色和一片深蓝的雾。</p>', actions: [action('open-window', '推开窗户'), action('close', '先观察走廊')] });
      return;
    }
    saveCheckpoint('医院走廊 · 窗边');
    closeModal(); scene.classList.add('jf-jump');
    tone(78, .55, 'sine', .05);
    window.setTimeout(startFoldedMaze, 1150);
  }

  function persistCarryover(ending = 'true') {
    const carryover = {
      extraBluePill: game.bluePills > 0,
      extraBluePills: game.bluePills,
      redPills: game.redPills,
      mazeComplete: true,
      ending,
      comfortedJames: game.comfortedJames,
      evidence: { ...game.evidence },
      restraintEscapeDone: true,
      obtainedAt: Date.now()
    };
    window.childdreamCarryover = carryover;
    try { localStorage.setItem('childdream.carryover.followup', JSON.stringify(carryover)); } catch (_) { /* Local saving is optional. */ }
  }

  function runAction(id, target) {
    if (id === 'close') { closeModal(); return; }
    if (id === 'settings') { openSettings(); return; }
    if (id === 'settings-defaults') { settings = { ...defaults }; initSettings(); saveSettings(); toggleFullscreen(settings.fullscreenSetting); openSettings(); return; }
    if (id === 'pause-menu') { openPause(); return; }
    if (id === 'save-current-checkpoint') {
      const roomNames = { homeLiving: '客厅', homeStudy: '书房', restraintRoom: '约束室', hospitalHall: '医院走廊', foldedMaze: '折叠迷宫', finalCliff: '终局海岸' };
      saveCheckpoint(`手动存档 · ${roomNames[game.scene] || '医院'}`);
      showModal({ eyebrow: '存档', title: '进度已保存', body: '<p>可以从设置里的「回调存档」选择这个节点继续。</p>', actions: [action('open-save-archive', '查看存档'), action('settings', '返回设置'), action('close', '继续游戏')] });
      return;
    }
    if (id === 'open-save-archive') { openSaveArchive(); return; }
    if (id === 'restore-jin-archive') {
      let entries = readCheckpointHistory().slice().reverse();
      if (!entries.length) { const latest = readCheckpoint(); if (latest?.state) entries = [latest]; }
      const selected = entries[Number(target?.dataset.archiveIndex)];
      if (selected?.state) restoreJinHospitalCheckpoint(selected);
      return;
    }
    if (id === 'return-main-menu') { stopMazeTimers(); stopBalanceClock(); window.location.href = 'index.html'; return; }
    if (id === 'medicine') { openMedicine(); return; }
    if (id === 'pull-paper') {
      game.paperPulled = true;
      render();
      showModal({ eyebrow: '边几 · 纸团', title: '从空药瓶里取出的纸团', body: paperBallMarkup(), actions: [action('unfold-paper', '展开纸团')] });
      return;
    }
    if (id === 'unfold-paper') { game.bottleRead = true; render(); showUnfoldedPaper(); return; }
    if (id === 'go-study') { startBalance(); return; }
    if (id === 'go-living') { game.scene = 'homeLiving'; render(); return; }
    if (id === 'balance-left') { balanceChoice('left'); return; }
    if (id === 'balance-right') { balanceChoice('right'); return; }
    if (id === 'close-stock') {
      if (game.scene !== 'homeStudy' || game.stockClosed) return;
      game.stockClosed = true; closeModal(); render();
      saveCheckpoint('书房 · 股票软件已关闭');
      showLines(['窗口暗了下去。James 转过身，终于看见了我。'], () => jamesInteraction(), 'Jin'); return;
    }
    if (id === 'james') { jamesInteraction(); return; }
    if (id === 'comfort-james') { chooseJamesResponse(true); return; }
    if (id === 'urge-james') { chooseJamesResponse(false); return; }
    if (id === 'mirror') { if (game.restraintsReleased) watchNurse(); else openMirror(); return; }
    if (id === 'mirror-left') { tiltMirror(-1); return; }
    if (id === 'mirror-right') { tiltMirror(1); return; }
    if (id === 'keyring') { getKeyring(); return; }
    if (id === 'restraints') { openRestraintPuzzle(); return; }
    if (id === 'choose-lock-key') { chooseLockKey(target.dataset.key); return; }
    if (id === 'door') { watchNurse(); return; }
    if (id === 'leave-room') { leaveRoom(); return; }
    if (id === 'window') { openHospitalWindow(); return; }
    if (id === 'open-window') { game.windowOpen = true; closeModal(); render(); showLines(['窗扇撞上墙面，冷风灌进走廊。']); return; }
    if (id.startsWith('maze-room-')) { enterMazeRoom(id.slice('maze-room-'.length)); return; }
    if (id === 'maze-hub') { enterMazeRoom('hub'); return; }
    if (id === 'maze-octopus') { revealMuralRoute(); return; }
    if (id === 'maze-phase-shortcut') { phaseMazeShortcut(); return; }
    if (id === 'maze-cache') { openCachePuzzle(); return; }
    if (id === 'cache-switch') { pressCacheSwitch(target.dataset.switch); return; }
    if (id === 'phase-cache') { phaseThroughCache(); return; }
    if (id === 'use-blue') { useBluePill(); return; }
    if (id === 'use-carryover-blue') { useCarryoverBlueReserve(); return; }
    if (id === 'use-red') { useRedPill(); return; }
    if (id === 'use-blue-mural') { useBlueOnMural(); return; }
    if (id === 'evidence-loss') { readEvidence('loss'); return; }
    if (id === 'collect-loss') { closeModal(); collectEvidence('loss'); return; }
    if (id === 'evidence-trust') { beginRedDrop('trust'); return; }
    if (id === 'evidence-medicine') { beginRedDrop('medicine'); return; }
    if (id === 'evidence-article') { readEvidence('article'); return; }
    if (id === 'force-read-loss') { forceReadEvidence('loss'); return; }
    if (id === 'force-read-article') { forceReadEvidence('article'); return; }
    if (id === 'article-part') { selectArticlePart(target.dataset.part); return; }
    if (id === 'use-red-drop') { prepareRedDrop(); return; }
    if (id === 'perform-red-drop') { performRedDrop(); return; }
    if (id === 'direct-grab') { performRiskyDrop('grab'); return; }
    if (id === 'direct-jump') { performRiskyDrop('jump'); return; }
    if (id === 'maze-altar' || id === 'open-altar') { openAltar(); return; }
    if (id.startsWith('deposit-')) { depositEvidence(id.slice('deposit-'.length)); return; }
    if (id === 'approach-james') { mergePerspective(); return; }
    if (id === 'final-go') { chooseFinalDream(); return; }
    if (id === 'final-stay') { chooseFinalReality(); return; }
    if (id === 'final-inventory') { openFinalInventory(); return; }
    if (id === 'restore-checkpoint') { restoreJinHospitalCheckpoint(); return; }
    if (id === 'restart-chapter') { closeModal(); start(); return; }
    if (id === 'use-extra-pill') { useExtraBluePill(); return; }
    if (id === 'inventory-open') { openSharedInventory(); return; }
  }

  hotspots.addEventListener('click', (event) => {
    if (!modal.classList.contains('hidden') || game.dialogue || game.ended || game.transitioning) return;
    const button = event.target.closest('[data-jf-action]');
    if (button) runAction(button.dataset.jfAction, button);
  });
  $('jfLayers').addEventListener('click', (event) => {
    if (!modal.classList.contains('hidden') || game.dialogue || game.ended || game.transitioning) return;
    const button = event.target.closest('[data-jf-action]');
    if (button?.dataset.jfAction === 'close-stock') runAction('close-stock', button);
  });
  modalActions.addEventListener('click', (event) => {
    const button = event.target.closest('[data-jf-action]');
    if (button) runAction(button.dataset.jfAction, button);
  });
  modalBody.addEventListener('click', (event) => {
    const button = event.target.closest('[data-jf-action]');
    if (button) runAction(button.dataset.jfAction, button);
  });
  modalBody.addEventListener('input', (event) => {
    const input = event.target.closest('[data-jf-setting]');
    if (!input) return;
    const key = input.dataset.jfSetting;
    if (!(key in settings)) return;
    settings[key] = input.type === 'checkbox' ? input.checked : Number(input.value);
    saveSettings();
    if (key === 'fullscreenSetting') toggleFullscreen(settings[key]);
  });
  $('jfSubtitleNext').addEventListener('click', nextLine);
  $('jfSubtitleSkip').addEventListener('click', skipDialogue);
  $('jfSubtitleChoices').addEventListener('click', (event) => {
    const button = event.target.closest('[data-jf-action]');
    if (button) runAction(button.dataset.jfAction, button);
  });
  $('jfModalClose').addEventListener('click', closeModal);
  $('jfSettingsButton').addEventListener('click', openPause);
  $('jfDialogueButton').addEventListener('click', () => {
    const entries = chapterDialogueHistory.slice(-80);
    const body = entries.length ? entries.map(entry => `<p><strong>${entry.speaker}</strong>　${entry.text}</p>`).join('') : '<p>还没有对话记录。</p>';
    showModal({ eyebrow: '对话记录', title: '已听到的对话', body, actions: [action('close', '返回')] });
  });
  $('jfEndMainMenu').addEventListener('click', () => runAction('return-main-menu'));
  $('jfInventoryButton').addEventListener('click', () => {
    if (game.transitioning || game.dialogue || game.ended) return;
    if (game.scene === 'foldedMaze') { openMazeInventory(); return; }
    if (game.scene === 'finalCliff') { openFinalInventory(); return; }
    openSharedInventory();
  });
  modalBody.addEventListener('click', event => {
    const item = event.target.closest('[data-jf-item-index]');
    const clue = event.target.closest('[data-jf-clue-index]');
    if (item) showCarriedItem(state.inventory[Number(item.dataset.jfItemIndex)]);
    if (clue) { const index = Number(clue.dataset.jfClueIndex), entry = state.clues[index]; showCarriedItem(typeof entry === 'string' ? { id: `clue-${index}`, name: entry, isClue: true } : { ...entry, isClue: true }); }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || root.classList.contains('hidden') || !$('chapter07').classList.contains('hidden')) return;
    if (!modal.classList.contains('hidden')) closeModal();
    else openPause();
  });

  window.startJinHospitalFollowup = start;
  window.startJinHospitalAt = (section) => start(section);
  window.restoreJinHospitalCheckpoint = restoreJinHospitalCheckpoint;
  window.getJinHospitalCheckpoint = readCheckpoint;
  window.restoreJinHospitalFromMain = (snapshot) => restoreJinHospitalCheckpoint(snapshot && { label: snapshot.label, state: snapshot.state });
  render();
})();
