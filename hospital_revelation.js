(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ASSETS = {
    ward: 'assets/3d_phase2/recovery-ward-base.png',
    hall: 'assets/3d_phase2/recovery-hall-noticeboard.png',
    office: 'assets/3d_phase2/office-base.png'
  };
  const INCIDENT_HOUR_ANGLE = 2 * 30 + 14 * .5;
  const INCIDENT_MINUTE_ANGLE = 14 * 6;
  const MIRRORED_HOUR_ANGLE = (360 - INCIDENT_HOUR_ANGLE) % 360;
  const MIRRORED_MINUTE_ANGLE = (360 - INCIDENT_MINUTE_ANGLE) % 360;
  const game = {
    scene: 'ward', stamina: 34, sanity: 38, hasPill: false, pillUsed: false,
    ateApple: false, reportRead: false, clockSolved: false, manualRead: false,
    lampOff: false, lampStep: 0, computerUnlocked: false, finished: false, dialogue: null,
    clockHourAngle: 146, clockMinuteAngle: 218, computerInput: '', bookcaseOpen: false
  };
  const checkpointKey = 'childdream.checkpoint.hospital';
  const checkpointFields = ['scene', 'stamina', 'sanity', 'hasPill', 'pillUsed', 'ateApple', 'reportRead', 'clockSolved', 'manualRead', 'lampOff', 'lampStep', 'computerUnlocked', 'finished', 'clockHourAngle', 'clockMinuteAngle', 'computerInput', 'bookcaseOpen'];
  const scene = $('scene');
  const modal = $('modal');
  const modalBody = $('modalBody');
  const modalActions = $('modalActions');
  let holdTimer = 0;
  let audioContext = null;
  let bookMovementTimer = 0;
  let bookMoving = false;

  function tone(frequency, duration = .12, type = 'sine', volume = .025) {
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch (_) { /* Audio is decorative; the scene works without it. */ }
  }

  function updateHUD() {
    $('staminaValue').textContent = game.stamina;
    $('sanityValue').textContent = game.sanity;
    $('staminaBar').style.width = `${game.stamina}%`;
    $('sanityBar').style.width = `${game.sanity}%`;
    $('pillBadge').classList.toggle('hidden', !game.hasPill);
    scene.classList.toggle('scene--low-sanity', game.sanity <= 22);
    scene.classList.toggle('scene--low-stamina', game.stamina <= 25);
    scene.classList.toggle('scene--critical', game.sanity <= 8 || game.stamina <= 8);
    $('objectiveText').textContent = objective();
  }

  function saveCheckpoint(label = '病房') {
    try {
      const state = Object.fromEntries(checkpointFields.map(key => [key, game[key]]));
      localStorage.setItem(checkpointKey, JSON.stringify({ label, state, savedAt: Date.now() }));
      updateRestoreButton();
    } catch (_) { /* Checkpoints are optional when local storage is unavailable. */ }
  }

  function readCheckpoint() {
    try { return JSON.parse(localStorage.getItem(checkpointKey) || 'null'); } catch (_) { return null; }
  }

  function restoreHospitalCheckpoint() {
    const checkpoint = readCheckpoint();
    if (!checkpoint?.state) return false;
    clearTimeout(bookMovementTimer); bookMovementTimer = 0; bookMoving = false;
    Object.assign(game, checkpoint.state, { dialogue: null });
    cancelWallClip();
    closeModal();
    $('startScreen').classList.add('hidden');
    $('collapseScreen').classList.add('hidden');
    $('subtitle').classList.add('hidden');
    scene.classList.remove('scene--falling', 'scene--impact', 'scene--collapse', 'scene--blackout');
    scene.style.transform = '';
    renderScene();
    showModal({ eyebrow: '设置 · 回档', title: '已恢复检查点', body: `<p>回到「${checkpoint.label}」。可以从这里继续。</p>`, actions: [actionButton('close', '继续')] });
    return true;
  }

  function hasAnyCheckpoint() {
    try { return Boolean(localStorage.getItem(checkpointKey) || localStorage.getItem('childdream.checkpoint.jin')); } catch (_) { return false; }
  }

  function updateRestoreButton() {
    const button = $('restoreCheckpointStart');
    if (button) button.classList.toggle('hidden', !hasAnyCheckpoint());
  }

  function restoreLatestCheckpoint() {
    const hospital = readCheckpoint();
    let jin = null;
    try { jin = JSON.parse(localStorage.getItem('childdream.checkpoint.jin') || 'null'); } catch (_) { /* Ignore invalid saved data. */ }
    if (jin && (!hospital || jin.savedAt > hospital.savedAt) && window.restoreJinHospitalCheckpoint?.()) return true;
    return restoreHospitalCheckpoint();
  }

  function openSettings() {
    const checkpoint = readCheckpoint();
    let jin = null;
    try { jin = JSON.parse(localStorage.getItem('childdream.checkpoint.jin') || 'null'); } catch (_) { /* Ignore invalid saved data. */ }
    const mostRecent = jin && (!checkpoint || jin.savedAt > checkpoint.savedAt) ? jin : checkpoint;
    const label = mostRecent?.label || '暂无检查点';
    showModal({ eyebrow: '设置', title: '记忆进度', body: `<p>最近检查点：${label}</p><p class="quiet-note">回档会保留到最近一次完成的重要行动。</p>`, actions: [actionButton('restore-latest-checkpoint', '回到检查点'), actionButton('restart-chapter', '重新开始本段'), actionButton('close', '返回游戏')] });
  }

  function objective() {
    if (game.finished) return '……';
    if (game.scene === 'ward') {
      if (!game.clockSolved) return '查看走廊事故报告，弄清反向时钟停在几点。';
      if (!game.hasPill) return '回病房，打开床边柜拿到蓝色药片。';
      if (!game.ateApple) return '吃下床边那颗苹果，让脑中的噪声停下来。';
      if (game.sanity > 22) return '沿走廊前进；玻璃上的蓝色圆环似乎在等你。';
      return '去走廊尽头，贴住蓝环出现的墙面。';
    }
    if (game.scene === 'hall') {
      if (!game.reportRead) return '查看墙上的事故报告与夜班记录。';
      if (!game.clockSolved) return '把事故记录里的时间调到反向钟面的镜像位置。';
      if (!game.hasPill) return '回病房床边柜取出蓝药。';
      if (!game.ateApple) return '回病房，吃下床边那颗苹果。';
      if (game.sanity > 22) return '苹果已经吃下。继续观察，直到蓝环在玻璃上显现。';
      return '按住走廊尽头的蓝环裂隙，持续向前穿墙。';
    }
    if (!game.pillUsed) return '打开背包，服下蓝药恢复清醒。';
    if (!game.manualRead) return game.bookcaseOpen ? '从打开的书架取下《北境峡湾》，翻找夹页。' : '走到书架前，打开柜门寻找旅行手册。';
    if (!game.lampOff) return '拆下台灯灯罩，断开间歇短路的电路。';
    if (!game.computerUnlocked) return '用入院评估表上的日期解开医疗系统查询锁。';
    return '在医院医疗系统里查询心内科档案。';
  }

  function setLocation(name) {
    $('locationLabel').textContent = name;
  }

  function officeBookcaseMarkup() {
    if (game.scene !== 'office' || !game.bookcaseOpen) return '';
    return `<div class="office-bookcase-3d" aria-hidden="true">
      <div class="office-bookcase-back"></div>
      <div class="office-bookcase-shelf shelf-one"><i></i></div>
      <div class="office-bookcase-shelf shelf-two"><i></i><b></b></div>
      <div class="office-bookcase-shelf shelf-three"><i></i></div>
      <div class="office-bookcase-shelf shelf-four"><i></i></div>
      <div class="office-manual-spine"><span>北境峡湾</span></div>
      <div class="office-bookcase-door door-left"><i></i></div>
      <div class="office-bookcase-door door-right"><i></i></div>
      <div class="office-bookcase-frame"></div>
    </div>`;
  }

  function addHotspot(id, label, cls, extra = '') {
    return `<button class="hotspot ${cls}" type="button" data-action="${id}" aria-label="${label}" title="${label}" ${extra}></button>`;
  }

  function renderScene() {
    $('sceneImage').src = ASSETS[game.scene];
    scene.classList.remove('scene--ward', 'scene--hall', 'scene--office');
    scene.classList.add(`scene--${game.scene}`);
    scene.classList.toggle('scene--lamp-off', game.lampOff);
    scene.classList.toggle('scene--bookcase-open', game.scene === 'office' && game.bookcaseOpen);
    $('sceneProps').innerHTML = officeBookcaseMarkup();
    $('seaMist').classList.toggle('hidden', game.scene !== 'hall');
    $('octopusMark').classList.toggle('hidden', game.scene !== 'hall');
    $('wallClip').classList.toggle('hidden', game.scene !== 'hall' || game.sanity > 22 || !game.ateApple || !game.hasPill);

    const hotspots = $('sceneHotspots');
    if (game.scene === 'ward') {
      hotspots.innerHTML = [
        !game.ateApple ? '<div class="apple-prop" aria-hidden="true"></div>' : '',
        game.clockSolved && !game.hasPill && !game.pillUsed ? '<div class="blue-pill-prop" aria-hidden="true"></div>' : '',
        addHotspot('ward-exit', '走出病房', 'hotspot--ward-exit'),
        addHotspot('cabinet', game.clockSolved ? (game.hasPill ? '床边柜已打开' : '打开床边柜，拿蓝药') : '床边柜锁着', 'hotspot--cabinet'),
        addHotspot('apple', game.ateApple ? '空下来的苹果盘' : '检查床边那颗苹果', 'hotspot--apple')
      ].join('');
      setLocation('安岚医院 · 观察病房');
    } else if (game.scene === 'hall') {
      hotspots.innerHTML = [
        '<div class="clock-prop" aria-hidden="true"><b></b><i></i></div>',
        addHotspot('clock', '查看倒转的走廊时钟', 'hotspot--clock'),
        addHotspot('notice', '查看事故报告与夜班记录', 'hotspot--notice'),
        addHotspot('window', '观察窗外的深海迷雾', 'hotspot--window'),
        addHotspot('hall-back', '返回病房', 'hotspot--hall-back'),
        addHotspot('wall', game.sanity <= 22 && game.ateApple ? '按住蓝环裂隙穿墙' : '走廊尽头被封死', 'hotspot--wall')
      ].join('');
      const clock = hotspots.querySelector('.clock-prop');
      if (clock) clock.style.transform = game.clockSolved ? 'scaleX(1)' : 'scaleX(-1)';
      setLocation('精神科 · 北侧走廊');
    } else {
      hotspots.innerHTML = [
        !game.bookcaseOpen ? addHotspot('shelf', '走到书架前打开柜门', 'hotspot--shelf') : addHotspot('manual', game.manualRead ? '拿起已翻开的旅行手册' : '从书架中抽出旅行手册', 'hotspot--manual'),
        addHotspot('lamp', game.lampOff ? '检查已经拆开的台灯' : '拆下台灯灯罩', 'hotspot--lamp'),
        addHotspot('computer', '查看医生办公室电脑', 'hotspot--computer'),
        addHotspot('desk', '检查办公桌上的文件', 'hotspot--desk')
      ].join('');
      setLocation('RUM 医生办公室');
    }
    updateHUD();
  }

  function showModal({ eyebrow = '医院记录', title, body = '', actions = [{ label: '知道了', id: 'close' }] }) {
    $('modalEyebrow').textContent = eyebrow;
    $('modalTitle').textContent = title;
    modalBody.innerHTML = body;
    modalActions.innerHTML = actions.map(action => `<button type="button" data-action="${action.id}">${action.label}</button>`).join('');
    modal.classList.remove('hidden');
    const first = modalActions.querySelector('button');
    first?.focus();
  }

  function closeModal() { modal.classList.add('hidden'); modalBody.innerHTML = ''; modalActions.innerHTML = ''; }

  function actionButton(id, label) { return { id, label }; }

  function showLines(lines, after) {
    game.dialogue = { lines, index: 0, after };
    $('subtitle').classList.remove('hidden');
    $('subtitleSpeaker').textContent = '詹姆斯';
    $('subtitleText').textContent = lines[0];
  }

  function nextLine() {
    if (!game.dialogue) return;
    game.dialogue.index++;
    if (game.dialogue.index < game.dialogue.lines.length) {
      $('subtitleText').textContent = game.dialogue.lines[game.dialogue.index];
      return;
    }
    $('subtitle').classList.add('hidden');
    const after = game.dialogue.after;
    game.dialogue = null;
    after?.();
  }

  function skipDialogue() {
    if (!game.dialogue) return;
    const after = game.dialogue.after;
    game.dialogue = null;
    $('subtitle').classList.add('hidden');
    after?.();
  }

  function beginFall() {
    $('startScreen').classList.add('hidden');
    saveCheckpoint('病房起点');
    scene.classList.add('scene--falling');
    tone(115, .9, 'sawtooth', .018);
    window.setTimeout(() => {
      scene.classList.remove('scene--falling');
      scene.classList.add('scene--impact');
      tone(52, .34, 'sine', .07);
      window.setTimeout(() => scene.classList.remove('scene--impact'), 520);
      showLines([
        '我从很高的地方掉下来。',
        '可身下不是地面……是医院的病床。',
        '窗外没有天空。只有很深、很深的水。'
      ], () => {
        updateHUD();
        showLines(['先离开病房。医生办公室里的记录，也许能解释股票系统为什么会出现在这里。']);
      });
    }, 1800);
  }

  function openReport() {
    game.reportRead = true;
    saveCheckpoint('已查看事故报告');
    renderScene();
    showModal({
      eyebrow: '走廊墙面 · 夜班事故报告',
      title: '断电记录',
      body: '<div class="document-paper"><strong>安岚医院 · 设备故障登记</strong><p>03 月 14 日　夜班断电时段</p><p>医生办公室台灯发生间歇性短路，夜班期间两次触发病区照明断电。请停止使用该台灯，并由值班人员拆除故障灯罩后再进行线路检查。</p><p>紧急药柜临时封存。维修备注：走廊机械钟的玻璃发生左右反射，须将事故时间拨到镜像位置，锁扣才会释放。</p><p>记录人：夜班护工　　签字：________</p></div>',
      actions: [actionButton('close', '合上报告'), actionButton('open-clock', '查看走廊时钟')]
    });
  }

  function openClock() {
    if (game.clockSolved) {
      showModal({ eyebrow: '机械钟 · 已经停住', title: '柜锁已经弹开', body: '<p>反射玻璃里的指针停在事故时间的镜像位置。</p>', actions: [actionButton('close', '退开')] });
      return;
    }
    const numbers = Array.from({ length: 12 }, (_, index) => {
      const number = index + 1;
      const angle = number * Math.PI / 6;
      const x = 50 + Math.sin(angle) * 37;
      const y = 50 - Math.cos(angle) * 37;
      return `<span class="clock-number" style="left:${x}%;top:${y}%">${number}</span>`;
    }).join('');
    showModal({
      eyebrow: '机械钟 · 指针正在倒转',
      title: '校准镜像中的时间',
      body: `<p>事故报告里的时间被水迹洇开。玻璃把钟面左右反了过来，试着从报告和指针的位置里找出对应关系。</p><div class="clock-workbench"><div class="clock-face" id="clockPuzzle" aria-label="可拖动指针的时钟"><div class="clock-mirror-axis" aria-hidden="true"></div>${numbers}<button id="clockHourHand" class="clock-hand clock-hour" type="button" data-clock-hand="hour" aria-label="时针，可按住拖动" style="transform:rotate(${game.clockHourAngle}deg)"></button><button id="clockMinuteHand" class="clock-hand minute" type="button" data-clock-hand="minute" aria-label="分针，可按住拖动" style="transform:rotate(${game.clockMinuteAngle}deg)"></button><i class="clock-center"></i></div></div><p id="clockFeedback" class="clock-feedback" aria-live="polite">拖动指针，找出事故时间在镜中的位置。</p>`,
      actions: [actionButton('close', '稍后再试')]
    });
    bindClockHands();
  }

  function angleDistance(first, second) {
    return Math.abs(((first - second + 540) % 360) - 180);
  }

  function bindClockHands() {
    const face = $('clockPuzzle');
    const hands = { hour: $('clockHourHand'), minute: $('clockMinuteHand') };
    let activeHand = null;
    let activePointer = null;
    let dragStartPointerAngle = 0;
    let dragStartHandAngle = 0;
    const pointerAngle = (event) => {
      const rect = face.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = (rect.top + rect.height / 2) - event.clientY;
      return (Math.atan2(x, y) * 180 / Math.PI + 360) % 360;
    };
    const moveHand = (hand, event) => {
      const pointerDelta = ((pointerAngle(event) - dragStartPointerAngle + 540) % 360) - 180;
      const angle = (dragStartHandAngle + pointerDelta + 360) % 360;
      if (hand === 'hour') game.clockHourAngle = angle;
      else game.clockMinuteAngle = angle;
      hands[hand].style.transform = `rotate(${angle}deg)`;
    };
    const checkAlignment = () => {
      const hourAligned = angleDistance(game.clockHourAngle, MIRRORED_HOUR_ANGLE) <= 5;
      const minuteAligned = angleDistance(game.clockMinuteAngle, MIRRORED_MINUTE_ANGLE) <= 6;
      const feedback = $('clockFeedback');
      if (hourAligned && minuteAligned && game.reportRead) {
        game.clockSolved = true;
        saveCheckpoint('已解开走廊时钟');
        closeModal(); renderScene(); tone(620, .24, 'triangle');
        showLines(['两根指针落在镜面里的同一时刻。', '走廊深处传来一声柜锁弹开的轻响。']);
        return;
      }
      if (hourAligned && minuteAligned && !game.reportRead) {
        feedback.textContent = '位置似乎对上了，但你还不知道事故发生的具体时间。';
      } else if (hourAligned) {
        feedback.textContent = '时针接近镜像位置。再核对报告里的分钟。';
      } else if (minuteAligned) {
        feedback.textContent = '分针接近镜像位置。时针还没有对准。';
      } else {
        feedback.textContent = '指针仍在错位。回想事故时间，再把钟面左右反过来。';
      }
    };
    face.addEventListener('pointerdown', (event) => {
      const hand = event.target.closest('[data-clock-hand]');
      if (!hand) return;
      event.preventDefault();
      activeHand = hand.dataset.clockHand;
      activePointer = event.pointerId;
      dragStartPointerAngle = pointerAngle(event);
      dragStartHandAngle = activeHand === 'hour' ? game.clockHourAngle : game.clockMinuteAngle;
      hand.setPointerCapture(event.pointerId);
      hand.classList.add('is-dragging');
    });
    face.addEventListener('pointermove', (event) => {
      if (!activeHand || event.pointerId !== activePointer) return;
      moveHand(activeHand, event);
    });
    const finishDrag = (event) => {
      if (!activeHand || (event && event.pointerId !== activePointer)) return;
      hands[activeHand].classList.remove('is-dragging');
      activeHand = null;
      activePointer = null;
      checkAlignment();
    };
    face.addEventListener('pointerup', finishDrag);
    face.addEventListener('pointercancel', finishDrag);
    face.addEventListener('keydown', (event) => {
      const hand = event.target.closest('[data-clock-hand]')?.dataset.clockHand;
      if (!hand || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      if (hand === 'hour') game.clockHourAngle = (game.clockHourAngle + delta + 360) % 360;
      else game.clockMinuteAngle = (game.clockMinuteAngle + delta + 360) % 360;
      hands[hand].style.transform = `rotate(${hand === 'hour' ? game.clockHourAngle : game.clockMinuteAngle}deg)`;
      checkAlignment();
    });
  }

  function takePill() {
    if (!game.clockSolved) {
      showModal({ eyebrow: '床边柜', title: '抽屉锁着', body: '<p>锁芯卡得很紧。锁孔旁沾着一圈褪色的蓝漆。</p>', actions: [actionButton('close', '退开')] });
      return;
    }
    if (game.hasPill || game.pillUsed) {
      showModal({ eyebrow: '床边柜', title: '空药盒', body: '<p>只剩一张撕开的药品标签。</p>', actions: [actionButton('close', '合上抽屉')] });
      return;
    }
    game.hasPill = true;
    saveCheckpoint('已取到蓝药');
    renderScene(); tone(420, .1);
    showModal({ eyebrow: '床边柜 · 找到物品', title: '蓝色药片', body: '<p>药片压在药盒的铝箔里。包装上写着“必要时服用”。</p><p class="quiet-note">先收好。也许要等看清房间之后再吃。</p>', actions: [actionButton('close', '放进背包')] });
  }

  function eatApple() {
    if (game.ateApple) {
      showModal({ eyebrow: '床边柜', title: '空下来的盘子', body: '<p>盘沿留着一圈细小的蓝色圆斑，像什么东西留下的吸盘印。</p>', actions: [actionButton('close', '退开')] });
      return;
    }
    showModal({
      eyebrow: '床边小桌', title: '一颗颜色过于鲜亮的苹果',
      body: '<p>苹果表面湿润发亮。咬下去会补充体力，也会让精神变得更不稳定。</p>',
      actions: [actionButton('eat-apple', '咬一口'), actionButton('close', '先不吃')]
    });
  }

  function consumeApple() {
    game.ateApple = true;
    game.stamina = Math.min(100, game.stamina + 28);
    game.sanity = Math.max(12, game.sanity - 26);
    saveCheckpoint('已吃下苹果');
    closeModal(); renderScene(); tone(245, .22, 'sine', .035);
    showLines([
      '苹果的甜味里有一股纸浆泡水的味道。',
      '窗玻璃上浮起细细的蓝色圆环。',
      '它们一圈圈排向走廊尽头。'
    ]);
  }

  function switchScene(next) {
    saveCheckpoint(game.scene === 'ward' ? '病房 · 进入走廊前' : game.scene === 'hall' ? '走廊 · 进入办公室前' : '办公室 · 返回前');
    game.scene = next;
    renderScene();
    scene.classList.remove('scene--blackout');
    if (next === 'hall' && !game.ateApple) {
      showLines(['走廊尽头被一整面墙堵住了。', '墙上的时钟在倒着走。窗外却像有深海在呼吸。']);
    } else if (next === 'office') {
      tone(280, .2);
      showLines(['我进来了。', '这间办公室的布局，和刚才梦里的书房几乎一样。']);
    }
  }

  function beginWallClip(button) {
    if (game.sanity > 22 || !game.ateApple || !game.hasPill) {
      showModal({ eyebrow: '走廊尽头', title: '封死的墙', body: '<p>蓝环只在视线边缘出现了一下。你现在还无法看清墙面上的裂隙。</p>', actions: [actionButton('close', '后退')] });
      return;
    }
    const guide = $('wallClip');
    guide.classList.add('is-holding');
    guide.querySelector('b').textContent = '墙的另一侧传来电脑风扇声……';
    holdTimer = window.setTimeout(() => {
      holdTimer = 0;
      guide.classList.remove('is-holding');
      guide.querySelector('b').textContent = '贴住墙面，持续向前';
      tone(90, .35, 'sawtooth', .025);
      scene.classList.add('scene--low-sanity');
      scene.style.transform = 'scale(1.09) translateX(3%)';
      window.setTimeout(() => {
        scene.style.transform = '';
        switchScene('office');
      }, 480);
    }, 2050);
  }

  function cancelWallClip() {
    if (holdTimer) window.clearTimeout(holdTimer);
    holdTimer = 0;
    const guide = $('wallClip');
    guide.classList.remove('is-holding');
    guide.querySelector('b').textContent = '贴住墙面，持续向前';
  }

  function approachBookcase() {
    if (bookMoving || game.bookcaseOpen) return;
    bookMoving = true;
    scene.classList.add('scene--walk-to-shelf');
    tone(116, .32, 'sine', .018);
    bookMovementTimer = window.setTimeout(() => {
      bookMovementTimer = 0; bookMoving = false;
      game.bookcaseOpen = true;
      renderScene();
      saveCheckpoint('已打开医生办公室书架');
    }, 850);
  }

  function showTravelManual() {
    showModal({
      eyebrow: '书架夹页 · 已找到', title: '《北境峡湾旅行手册》',
      body: `<div class="manual-reveal-stage"><div class="manual-book-3d"><div class="manual-cover-3d">NORD<br><span>北境峡湾</span></div><div class="manual-page manual-page-left"><b>海湾与潮汐</b><i></i><i></i><i></i></div><div class="manual-page manual-page-right"><b>旅行记录</b><i></i><i></i><div class="manual-insert-3d"><strong>精神科入院评估表</strong><small>患者签名处被纸页压住</small></div></div></div><p>翻开手册，夹页从内页间滑了出来。</p></div><div class="document-paper"><strong>夹在扉页里的《精神科入院评估表》</strong><p>姓名：James　　年龄：36 岁</p><p>职业：财务</p><p>初次接诊：03 月 14 日</p><p>诊断记录：梦样状态（Oneiroid State），伴随退行性幻觉。</p><p>照片上的成年男性，和你在水面里的倒影一模一样。</p></div>`,
      actions: [actionButton('close', '合上手册')]
    });
  }

  function openBook() {
    if (!game.bookcaseOpen) { approachBookcase(); return; }
    if (bookMoving) return;
    if (game.manualRead) { showTravelManual(); return; }
    bookMoving = true;
    scene.classList.add('scene--walk-to-book');
    tone(148, .28, 'sine', .02);
    bookMovementTimer = window.setTimeout(() => {
      bookMovementTimer = 0; bookMoving = false;
      game.manualRead = true;
      renderScene(); updateHUD();
      saveCheckpoint('已找到入院评估表');
      showTravelManual();
    }, 720);
  }

  function toggleLamp() {
    if (game.lampOff) {
      showModal({ eyebrow: '办公桌', title: '拆下来的台灯灯罩', body: '<p>灯泡已经熄灭。电线外皮有焦黑的裂口，灯座还残留着一点温热。</p>', actions: [actionButton('close', '放下灯罩')] });
      return;
    }
    if (game.lampStep === 0) {
      showModal({ eyebrow: '办公桌 · 台灯', title: '灯罩卡在转轴上', body: '<p>灯罩一侧的螺丝已经松脱。每次灯光闪烁，显示器都会跟着暗一下。</p><p class="quiet-note">从松脱的一侧掀开灯罩，才能看到电线。</p>', actions: [actionButton('remove-lamp-shade', '掀开灯罩'), actionButton('close', '稍后再试')] });
      return;
    }
    showModal({ eyebrow: '办公桌 · 台灯线路', title: '焦黑的电线裸露出来', body: '<p>一根铜线碰着灯座。你可以把它从接线端拔下来，彻底断开这盏灯的线路。</p>', actions: [actionButton('unplug-lamp', '拔下电线'), actionButton('close', '先放回去')] });
  }

  function unplugLamp() {
    game.lampOff = true;
    saveCheckpoint('已切断台灯电路');
    closeModal();
    scene.classList.add('scene--blackout');
    tone(72, .55, 'sawtooth', .025);
    window.setTimeout(() => {
      scene.classList.remove('scene--blackout');
      renderScene();
      showLines(['啪。', '办公室的灯灭了。电脑屏幕却亮起一行旧式登录提示。']);
    }, 550);
  }

  function usePill() {
    if (!game.hasPill) {
      showModal({ eyebrow: '随身物品', title: '没有药片', body: '<p>背包里没有蓝色药片。</p>', actions: [actionButton('close', '关闭')] });
      return;
    }
    if (game.scene !== 'office') {
      showModal({ eyebrow: '随身物品', title: '蓝色药片', body: '<p>药片还在手里微微发亮。等穿过那面墙、看清办公室之后再服用。</p>', actions: [actionButton('close', '收好')] });
      return;
    }
    game.hasPill = false; game.pillUsed = true; game.sanity = 84;
    saveCheckpoint('已服下蓝药');
    closeModal(); renderScene(); tone(510, .18, 'triangle');
    showLines(['药片滑过喉咙，苦味慢慢散开。', '墙面、书架和桌上的纸都重新有了边界。', '我能看清这里了。']);
  }

  function openComputer() {
    if (!game.lampOff) {
      showModal({ eyebrow: '医生办公室电脑', title: '屏幕没有响应', body: '<p>旧电脑没有启动。台灯的线路还在发出细微的电流声，显示器一直黑着。</p>', actions: [actionButton('close', '退开')] });
      return;
    }
    if (!game.pillUsed) {
      showModal({ eyebrow: '医生办公室电脑', title: '屏幕泛着冷光', body: '<p>字符在屏幕上漂移，像海水里的浮游物。先让视线稳定下来。</p>', actions: [actionButton('close', '后退')] });
      return;
    }
    if (game.computerUnlocked) { openMedicalSearch(); return; }
    game.computerInput = '';
    showModal({
      eyebrow: '医院医疗系统 · 基础查询锁', title: '请输入初诊日期',
      body: `<div class="computer"><header><span>ANLAN · MEDICAL RECORDS</span><span>基础查询</span></header><p>请输入评估表上的初诊日期（月日）。</p><div id="computerDisplay" class="code-display">____</div><div class="keypad">${'123456789'.split('').map(n => `<button type="button" data-action="computer-digit" data-digit="${n}">${n}</button>`).join('')}<button type="button" data-action="computer-clear">清</button><button type="button" data-action="computer-digit" data-digit="0">0</button><button type="button" data-action="computer-submit">查询</button></div></div>`,
      actions: [actionButton('close', '退出系统')]
    });
  }

  function computerKey(digit) {
    if (game.computerInput.length >= 4) game.computerInput = '';
    game.computerInput += digit;
    $('computerDisplay').textContent = game.computerInput.padEnd(4, '＿');
  }

  function submitComputer() {
    if (game.computerInput === '0314' && game.manualRead) {
      game.computerUnlocked = true;
      saveCheckpoint('已解锁医疗系统');
      tone(620, .17, 'triangle');
      openMedicalSearch();
    } else {
      game.computerInput = '';
      $('computerDisplay').textContent = '____';
      $('modalBody').insertAdjacentHTML('beforeend', '<p class="error-note">日期不匹配。线索还在那张入院评估表上。</p>');
      tone(160, .18, 'triangle');
    }
  }

  function openMedicalSearch() {
    showModal({
      eyebrow: '医院医疗系统 · 已解锁', title: '患者档案查询',
      body: '<div class="computer"><header><span>ANLAN · MEDICAL RECORDS</span><span>访问级别：基础</span></header><p>输入患者姓名或病历编号。</p><label>姓名 / 病历编号<input id="patientQuery" type="text" value="" placeholder="请输入查询信息" autocomplete="off"></label><button type="button" data-action="search-patient">查询档案</button></div>',
      actions: [actionButton('close', '退出系统')]
    });
  }

  function revealJinRecord() {
    showModal({
      eyebrow: '患者档案 · 心内科', title: 'Jin · 抢救记录',
      body: '<div class="computer"><header><span>急诊 / 心内科</span><span class="redacted">抢救失败</span></header><div class="record"><strong>就诊摘要</strong><p>既往史：冠状动脉疾病。</p><p>入院原因：急性胸痛、呼吸困难。</p><p>到院时间：03 月 14 日　凌晨</p><p>现场家属：James。急救药物未能及时取得。</p><p class="redacted">心肺复苏持续 32 分钟；抢救无效。</p><p>记录状态：已归档。</p></div></div>',
      actions: [actionButton('collapse', '继续')] 
    });
  }

  function collapseWithThoughts() {
    closeModal();
    game.sanity = 0; game.finished = true; updateHUD();
    showLines([
      'Jin。不是“某位女性患者”。是 Jin。',
      '那晚我盯着屏幕，以为只要关掉股票软件，一切就会停下来。',
      '她在等我回头。她一直在等我回头。',
      '我听见了提示音，却没有听见她叫我。'
    ], () => {
      scene.classList.add('scene--collapse');
      tone(56, 1.4, 'sine', .055);
      window.setTimeout(() => $('collapseScreen').classList.remove('hidden'), 1750);
    });
  }

  function replay() {
    clearTimeout(bookMovementTimer); bookMovementTimer = 0; bookMoving = false;
    Object.assign(game, {
      scene: 'ward', stamina: 34, sanity: 38, hasPill: false, pillUsed: false,
      ateApple: false, reportRead: false, clockSolved: false, manualRead: false,
      lampOff: false, lampStep: 0, computerUnlocked: false, finished: false, dialogue: null,
      clockHourAngle: 146, clockMinuteAngle: 218, computerInput: '', bookcaseOpen: false
    });
    $('collapseScreen').classList.add('hidden');
    $('subtitle').classList.add('hidden');
    $('startScreen').classList.remove('hidden');
    scene.classList.remove('scene--falling', 'scene--impact', 'scene--collapse', 'scene--blackout', 'scene--low-sanity', 'scene--low-stamina', 'scene--critical', 'scene--bookcase-open', 'scene--walk-to-shelf', 'scene--walk-to-book');
    renderScene();
    saveCheckpoint('病房起点');
  }

  function runAction(id, target) {
    if (id === 'close') { closeModal(); return; }
    if (id === 'ward-exit') { switchScene('hall'); return; }
    if (id === 'hall-back') { switchScene('ward'); return; }
    if (id === 'notice') { openReport(); return; }
    if (id === 'clock' || id === 'open-clock') { openClock(); return; }
    if (id === 'cabinet') { takePill(); return; }
    if (id === 'apple') { eatApple(); return; }
    if (id === 'eat-apple') { consumeApple(); return; }
    if (id === 'wall') { return; }
    if (id === 'shelf') { approachBookcase(); return; }
    if (id === 'manual') { openBook(); return; }
    if (id === 'lamp') { toggleLamp(); return; }
    if (id === 'remove-lamp-shade') { game.lampStep = 1; closeModal(); toggleLamp(); return; }
    if (id === 'unplug-lamp') { unplugLamp(); return; }
    if (id === 'computer') { openComputer(); return; }
    if (id === 'desk') {
      showModal({ eyebrow: '办公桌', title: '一叠被压住的纸', body: '<div class="document-paper"><strong>账户结算草稿</strong><p>纸张上只有几条断续的数字。最底下压着医院资产登记标签。</p><p>“Jin”这个名字被反复写下，又被匆忙划掉。</p></div>', actions: [actionButton('close', '放回原处')] }); return;
    }
    if (id === 'use-pill') { usePill(); return; }
    if (id === 'computer-digit') { computerKey(target.dataset.digit); return; }
    if (id === 'computer-clear') { game.computerInput = ''; $('computerDisplay').textContent = '____'; return; }
    if (id === 'computer-submit') { submitComputer(); return; }
    if (id === 'search-patient') {
      const query = $('patientQuery')?.value.trim().toLowerCase();
      if (query === 'jin') { revealJinRecord(); }
      else {
        $('patientQuery')?.focus();
        $('modalBody').insertAdjacentHTML('beforeend', '<p class="error-note">没有匹配记录。核对姓名或病历编号后再试。</p>');
      }
      return;
    }
    if (id === 'collapse') { collapseWithThoughts(); return; }
    if (id === 'restore-latest-checkpoint') { restoreLatestCheckpoint(); return; }
    if (id === 'restart-chapter') { closeModal(); replay(); return; }
  }

  $('sceneHotspots').addEventListener('click', (event) => {
    if (!modal.classList.contains('hidden') || bookMoving) return;
    const button = event.target.closest('[data-action]');
    if (!button) return;
    if (game.dialogue) {
      if (game.scene !== 'ward' || !game.ateApple || button.dataset.action !== 'ward-exit') return;
      skipDialogue();
    }
    runAction(button.dataset.action, button);
  });
  $('sceneHotspots').addEventListener('pointerdown', (event) => {
    const button = event.target.closest('[data-action="wall"]');
    if (!button || game.dialogue || !modal.classList.contains('hidden')) return;
    event.preventDefault();
    beginWallClip(button);
  });
  $('sceneHotspots').addEventListener('pointerup', cancelWallClip);
  $('sceneHotspots').addEventListener('pointercancel', cancelWallClip);
  $('sceneHotspots').addEventListener('lostpointercapture', cancelWallClip);
  window.addEventListener('pointerup', cancelWallClip);
  window.addEventListener('pointercancel', cancelWallClip);
  modalActions.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button) runAction(button.dataset.action, button);
  });
  modalBody.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button) runAction(button.dataset.action, button);
  });
  $('modalClose').addEventListener('click', closeModal);
  $('inventoryButton').addEventListener('click', () => {
    showModal({ eyebrow: '随身物品', title: game.hasPill ? '蓝色药片' : '空着的手', body: game.hasPill ? '<p>一颗蓝色药片。药盒边角已经被汗浸软。</p>' : '<p>没有可以查看的物品。</p>', actions: game.hasPill ? [actionButton('use-pill', '服下蓝药'), actionButton('close', '收好')] : [actionButton('close', '关闭')] });
  });
  $('settingsButton').addEventListener('click', openSettings);
  $('subtitleNext').addEventListener('click', nextLine);
  $('subtitleSkip').addEventListener('click', skipDialogue);
  $('startButton').addEventListener('click', beginFall);
  $('restoreCheckpointStart').addEventListener('click', restoreLatestCheckpoint);
  $('continueMemoryButton').addEventListener('click', () => window.startJinHospitalFollowup?.());
  $('replayButton').addEventListener('click', replay);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.classList.contains('hidden')) { closeModal(); return; }
    if (event.key === 'Escape' && game.dialogue) { nextLine(); return; }
    if (/^\d$/.test(event.key) && !modal.classList.contains('hidden') && $('computerDisplay')) computerKey(event.key);
    if (event.key === 'Enter' && !modal.classList.contains('hidden')) {
      if ($('computerDisplay')) submitComputer();
    }
  });

  window.restoreHospitalCheckpoint = restoreHospitalCheckpoint;
  window.getHospitalCheckpoint = readCheckpoint;
  updateRestoreButton();
  renderScene();
})();
