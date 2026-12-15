/* ===== LuckyWin - Tài Xỉu 3D game client ===== */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  const MIN_BET = 1000;
  const MAX_BET = 10000000;
  const CHIPS = [1000, 5000, 10000, 50000, 100000, 500000];
  const SUM_MULT = {
    3: 190, 4: 64, 5: 32, 6: 19, 7: 13, 8: 9, 9: 8, 10: 7,
    11: 7, 12: 8, 13: 9, 14: 13, 15: 19, 16: 32, 17: 64, 18: 190,
  };
  const PIP_MAP = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const RING_C = 2 * Math.PI * 20;

  const diceEls = [$('#die0'), $('#die1'), $('#die2')];
  const ringFg = $('#ringFg');
  ringFg.style.strokeDasharray = String(RING_C);

  const state = {
    round: null,
    myBets: { items: [], total: 0 },
    lastRound: null,
    myLastResult: null,
    history: [],
    stats: null,
    offset: 0,
    localPhase: null,
    diceMode: 'idle',
    diceRoundNo: 0,
    seenRound: Number(localStorage.getItem('lw_seen_result_round') || 0),
    sound: localStorage.getItem('lw_sound') !== 'off',
    busyBet: false,
    polling: false,
    rollInterval: null,
    bannerTimer: null,
    historyKey: '',
    hasState: false,
  };

  // ---------- Helpers ----------
  function categoryOf(round) {
    if (round.isTriple) return 'bao';
    return round.total >= 11 ? 'tai' : 'xiu';
  }
  function outcomeLabel(cat) {
    return cat === 'bao' ? 'BÃO' : cat === 'tai' ? 'TÀI' : 'XỈU';
  }
  function replayClass(el, cls, ms) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    window.setTimeout(() => el.classList.remove(cls), ms);
  }
  function currentAmount() {
    return Math.floor(Number($('#betAmount').value));
  }

  // ---------- Dice rendering ----------
  function renderDie(el, value) {
    el.innerHTML = '';
    if (!value) {
      el.classList.add('die-empty');
      const q = document.createElement('span');
      q.className = 'die-q';
      q.textContent = '?';
      el.appendChild(q);
      return;
    }
    el.classList.remove('die-empty');
    const pips = PIP_MAP[value] || [];
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('i');
      if (pips.includes(i)) cell.className = 'pip';
      el.appendChild(cell);
    }
  }
  function renderAllDice(values) {
    for (let i = 0; i < 3; i++) renderDie(diceEls[i], values ? values[i] : null);
  }

  // ---------- Sound ----------
  let audioCtx = null;
  function ensureAudio() {
    if (!state.sound) return null;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (err) {
      return null;
    }
  }
  function beep(freq, start, dur, type, vol) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + (start || 0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.04, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (err) {
      // ignore audio errors
    }
  }
  function playSound(kind) {
    if (!state.sound) return;
    if (kind === 'chip') beep(880, 0, 0.07, 'triangle', 0.035);
    else if (kind === 'roll') [170, 130, 110, 150].forEach((f, i) => beep(f, i * 0.12, 0.09, 'square', 0.018));
    else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.09, 0.24, 'sine', 0.055));
    else if (kind === 'lose') [330, 247].forEach((f, i) => beep(f, i * 0.14, 0.22, 'sine', 0.04));
    else beep(440, 0, 0.1, 'sine', 0.028);
  }

  const soundBtn = $('#soundToggle');
  function syncSoundBtn() {
    soundBtn.textContent = state.sound ? '🔊' : '🔇';
    soundBtn.classList.toggle('is-off', !state.sound);
    soundBtn.title = state.sound ? 'Tắt âm thanh' : 'Bật âm thanh';
  }
  soundBtn.addEventListener('click', () => {
    state.sound = !state.sound;
    localStorage.setItem('lw_sound', state.sound ? 'on' : 'off');
    syncSoundBtn();
    if (state.sound) playSound('chip');
  });
  syncSoundBtn();

  // ---------- Confetti ----------
  function spawnConfetti() {
    const layer = document.createElement('div');
    layer.className = 'confetti-layer';
    const colors = ['#fbbf24', '#a78bfa', '#34d399', '#f472b6', '#38bdf8', '#fde68a'];
    for (let i = 0; i < 44; i++) {
      const p = document.createElement('span');
      p.style.left = Math.random() * 100 + '%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.random() * 0.25 + 's';
      p.style.animationDuration = 0.9 + Math.random() * 0.7 + 's';
      p.style.setProperty('--drift', Math.random() * 180 - 90 + 'px');
      p.style.setProperty('--spin', Math.random() * 720 - 360 + 'deg');
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 1900);
  }

  // ---------- Chips & amount ----------
  const chipsEl = $('#chips');
  CHIPS.forEach((value) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.chip = String(value);
    btn.textContent = value / 1000 + 'K';
    btn.addEventListener('click', () => setAmount(value));
    chipsEl.appendChild(btn);
  });

  function syncChips() {
    const amount = currentAmount();
    chipsEl.querySelectorAll('.chip-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.chip) === amount);
    });
  }
  function setAmount(value) {
    $('#betAmount').value = String(Math.max(MIN_BET, Math.min(MAX_BET, Math.round(value))));
    syncChips();
    updateBetHint();
  }
  function pulseBalance() {
    document.querySelectorAll('[data-balance]').forEach((el) => {
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
      window.setTimeout(() => el.classList.remove('bump'), 480);
    });
  }
  function updateBetHint() {
    const hint = $('#betBalanceHint');
    const wrap = $('#amountInputWrap');
    const amount = currentAmount();
    if (LW.user) {
      hint.textContent = 'Số dư: ' + LW.fmt(LW.user.balance) + 'đ';
    } else {
      hint.textContent = 'Chưa đăng nhập';
    }
    const over = !Number.isFinite(amount) || amount < MIN_BET || amount > MAX_BET || (LW.user && amount > LW.user.balance);
    wrap.classList.toggle('is-invalid', !!over);
  }
  $('#betAmount').addEventListener('input', () => {
    syncChips();
    updateBetHint();
  });
  $('#doubleBet').addEventListener('click', () => setAmount(currentAmount() * 2));
  $('#maxBet').addEventListener('click', () => {
    const cap = LW.user ? Math.min(MAX_BET, LW.user.balance) : MAX_BET;
    setAmount(Math.max(MIN_BET, cap));
  });
  syncChips();

  // ---------- Sum grid ----------
  const sumGrid = $('#sumGrid');
  for (let n = 3; n <= 18; n++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sum-btn';
    btn.dataset.bet = 'sum_' + n;
    btn.innerHTML = `<span class="sum-num">${n}</span><small>x${SUM_MULT[n]}</small>`;
    sumGrid.appendChild(btn);
  }
  $('#toggleSum').addEventListener('click', (e) => {
    const open = sumGrid.hidden;
    sumGrid.hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', String(open));
    e.currentTarget.textContent = open ? '− Ẩn cược tổng chính xác' : '＋ Cược tổng chính xác (x7 – x190)';
  });

  // ---------- Bet actions ----------
  const betArea = document.querySelector('.bet-area');
  betArea.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bet]');
    if (!btn) return;
    placeBet(btn.dataset.bet, btn);
  });

  function setBetBusy(busy, btn) {
    betArea.classList.toggle('is-busy', busy);
    if (btn) btn.classList.toggle('placing', busy);
    renderMyBets();
  }
  function flashBetButton(type) {
    const btn = document.querySelector(`.bet-btn[data-bet="${type}"]`);
    if (btn) replayClass(btn, 'flash', 340);
  }

  async function placeBet(type, btn) {
    if (!LW.user) {
      LW.openAuthModal('login');
      return;
    }
    if (state.localPhase !== 'betting') {
      LW.toast('Phiên này đã khóa cược, vui lòng chờ phiên tiếp theo.', 'error');
      return;
    }
    if (state.busyBet) return;
    const amount = currentAmount();
    if (!Number.isFinite(amount) || amount < MIN_BET) {
      LW.toast('Mức cược tối thiểu ' + LW.fmt(MIN_BET) + 'đ.', 'error');
      return;
    }
    if (amount > MAX_BET) {
      LW.toast('Mức cược tối đa ' + LW.fmt(MAX_BET) + 'đ mỗi lần.', 'error');
      return;
    }
    if (amount > LW.user.balance) {
      LW.toast('Số dư không đủ. Hãy giảm mức cược hoặc nạp thêm trong trang quản trị.', 'error');
      return;
    }
    state.busyBet = true;
    setBetBusy(true, btn);
    try {
      const res = await LW.api('/game/bet', {
        method: 'POST',
        body: { type, amount, roundId: state.round ? state.round.id : undefined },
      });
      LW.applyUser({ ...LW.user, balance: res.balance });
      state.myBets = res.myBets || state.myBets;
      renderMyBets();
      pulseBalance();
      flashBetButton(type);
      playSound('chip');
      LW.toast('Đã đặt ' + LW.labelOf(type) + ' ' + LW.fmt(amount) + 'đ', 'success');
    } catch (err) {
      LW.toast(err.message, 'error');
      fetchState();
    } finally {
      state.busyBet = false;
      setBetBusy(false, btn);
    }
  }

  $('#cancelBets').addEventListener('click', async () => {
    if (state.busyBet) return;
    if (state.localPhase !== 'betting') {
      LW.toast('Đã hết thời gian hủy cược.', 'error');
      return;
    }
    state.busyBet = true;
    try {
      const res = await LW.api('/game/cancel-bet', { method: 'POST' });
      LW.applyUser({ ...LW.user, balance: res.balance });
      state.myBets = res.myBets || { items: [], total: 0 };
      pulseBalance();
      LW.toast('Đã hủy cược và hoàn tiền.', 'info');
    } catch (err) {
      LW.toast(err.message, 'error');
      fetchState();
    } finally {
      state.busyBet = false;
      renderMyBets();
    }
  });

  // ---------- Betting UI render ----------
  function renderMyBets() {
    const list = $('#myBetsList');
    const cancelBtn = $('#cancelBets');
    const items = state.myBets && state.myBets.items ? state.myBets.items : [];
    document.querySelectorAll('.bet-placed').forEach((el) => {
      el.hidden = true;
      el.textContent = '';
    });
    if (!items.length) {
      list.innerHTML = LW.user
        ? '<span class="muted">Chưa có cược nào cho phiên này</span>'
        : '<span class="muted">Đăng nhập để bắt đầu đặt cược</span>';
      cancelBtn.hidden = true;
      return;
    }
    const chipsHtml = items.map((it) => {
      const cls = it.type === 'tai' ? 'tai' : it.type === 'xiu' ? 'xiu' : it.type === 'bao' ? 'bao' : 'sum';
      return `<span class="my-bet-chip ${cls}">${LW.escape(LW.labelOf(it.type))} <b>${LW.fmt(it.amount)}đ</b></span>`;
    }).join('');
    list.innerHTML = chipsHtml + `<span class="my-bet-total">Tổng cược: <b>${LW.fmt(state.myBets.total)}đ</b></span>`;
    items.forEach((it) => {
      const marker = document.querySelector(`.bet-placed[data-placed="${it.type}"]`);
      if (marker) {
        marker.hidden = false;
        marker.textContent = LW.fmt(it.amount);
      }
    });
    cancelBtn.hidden = state.localPhase !== 'betting' || state.busyBet;
  }

  function updateBetButtons() {
    const locked = state.localPhase !== 'betting';
    betArea.classList.toggle('is-locked', locked);
    betArea.querySelectorAll('[data-bet]').forEach((btn) => {
      btn.classList.toggle('is-locked', locked);
      btn.dataset.locked = String(locked);
    });
  }

  // ---------- Phase / countdown ----------
  const PHASE_META = {
    betting: { text: 'Đang nhận cược', cls: 'phase-betting' },
    rolling: { text: 'Đang lắc xúc xắc', cls: 'phase-rolling' },
    waiting: { text: 'Chờ kết quả', cls: 'phase-waiting' },
  };
  const phasePill = $('#phasePill');
  const countdownEl = $('#countdown');
  const stageCaption = $('#stageCaption');
  const diceStage = $('#diceStage');
  const diceRow = $('#diceRow');
  const resultBanner = $('#resultBanner');

  function applyPhaseUI(phase) {
    const meta = PHASE_META[phase] || PHASE_META.waiting;
    phasePill.textContent = meta.text;
    phasePill.className = 'phase-pill ' + meta.cls;
    document.body.classList.toggle('is-betting', phase === 'betting');
    document.body.classList.toggle('is-rolling', phase === 'rolling');
    renderMyBets();
    updateBetButtons();
  }

  function clearBannerTimer() {
    if (state.bannerTimer) {
      window.clearTimeout(state.bannerTimer);
      state.bannerTimer = null;
    }
  }
  function hideBanner() {
    clearBannerTimer();
    resultBanner.classList.remove('show', 'win', 'lose', 'neutral');
    resultBanner.hidden = true;
  }

  function startRolling() {
    if (state.diceMode === 'rolling' && state.rollInterval) return;
    state.diceMode = 'rolling';
    diceStage.classList.remove('is-idle');
    hideBanner();
    diceRow.classList.remove('revealed');
    diceRow.classList.add('rolling');
    playSound('roll');
    if (state.rollInterval) window.clearInterval(state.rollInterval);
    state.rollInterval = window.setInterval(() => {
      for (let i = 0; i < 3; i++) renderDie(diceEls[i], 1 + Math.floor(Math.random() * 6));
    }, 90);
    stageCaption.textContent = 'Đang lắc xúc xắc...';
  }
  function stopRolling() {
    if (state.rollInterval) {
      window.clearInterval(state.rollInterval);
      state.rollInterval = null;
    }
    diceRow.classList.remove('rolling');
    if (state.diceMode === 'rolling') state.diceMode = 'result';
  }

  function revealResult(round) {
    stopRolling();
    state.diceMode = 'result';
    state.diceRoundNo = round.roundNo;
    diceStage.classList.remove('is-idle');
    renderAllDice(round.dice);
    replayClass(diceRow, 'revealed', 520);

    const cat = categoryOf(round);
    const outcome = outcomeLabel(cat);
    stageCaption.innerHTML = `Kết quả phiên <b>#${round.roundNo}</b> · <b>${outcome}</b> · Tổng <b>${round.total}</b>`;
    stageCaption.className = 'stage-caption result-' + cat;

    const mine = state.myLastResult && state.myLastResult.roundNo === round.roundNo ? state.myLastResult : null;
    clearBannerTimer();
    resultBanner.className = 'result-banner';
    if (mine) {
      if (mine.net > 0) {
        resultBanner.classList.add('win');
        resultBanner.innerHTML = `<span class="rb-main">🎉 Thắng +${LW.fmt(mine.net)}đ</span><span class="rb-sub">#${round.roundNo} · ${outcome} ${round.total}</span>`;
        spawnConfetti();
        playSound('win');
      } else if (mine.net < 0) {
        resultBanner.classList.add('lose');
        resultBanner.innerHTML = `<span class="rb-main">Thua ${LW.fmt(-mine.net)}đ</span><span class="rb-sub">#${round.roundNo} · ${outcome} ${round.total}</span>`;
        playSound('lose');
      } else {
        resultBanner.classList.add('neutral');
        resultBanner.innerHTML = `<span class="rb-main">Hòa vốn</span><span class="rb-sub">#${round.roundNo} · ${outcome} ${round.total}</span>`;
        playSound('neutral');
      }
    } else {
      resultBanner.classList.add('neutral');
      resultBanner.innerHTML = `<span class="rb-main">${outcome} · Tổng ${round.total}</span><span class="rb-sub">Kết quả phiên #${round.roundNo}</span>`;
      playSound('neutral');
    }
    resultBanner.hidden = false;
    void resultBanner.offsetWidth;
    resultBanner.classList.add('show');
    state.bannerTimer = window.setTimeout(() => {
      resultBanner.classList.remove('show');
      resultBanner.hidden = true;
      state.bannerTimer = null;
    }, 4500);
  }

  function showIdleResult(round) {
    stopRolling();
    state.diceMode = 'result';
    state.diceRoundNo = round.roundNo;
    renderAllDice(round.dice);
    diceStage.classList.add('is-idle');
    const cat = categoryOf(round);
    stageCaption.className = 'stage-caption result-' + cat;
    stageCaption.innerHTML = `Kết quả phiên <b>#${round.roundNo}</b> · <b>${outcomeLabel(cat)}</b> · Tổng <b>${round.total}</b> — phiên mới đang nhận cược`;
  }

  function handleRoundData() {
    if (!state.round) return;
    $('#roundNo').textContent = state.round.roundNo;

    if (state.round.roundNo < state.seenRound) {
      state.seenRound = state.lastRound ? state.lastRound.roundNo - 1 : 0;
    }
    if (state.lastRound && state.lastRound.roundNo > state.seenRound) {
      state.seenRound = state.lastRound.roundNo;
      try {
        localStorage.setItem('lw_seen_result_round', String(state.seenRound));
      } catch (err) {
        // ignore storage errors
      }
      revealResult(state.lastRound);
    } else if (state.lastRound && state.diceMode !== 'rolling' && state.diceRoundNo !== state.lastRound.roundNo) {
      showIdleResult(state.lastRound);
    } else if (!state.lastRound && state.diceMode !== 'rolling') {
      state.diceMode = 'idle';
      state.diceRoundNo = 0;
      renderAllDice(null);
      stageCaption.className = 'stage-caption';
      stageCaption.textContent = 'Chọn cửa và đặt cược trước khi hết giờ';
    }
  }

  function tick() {
    if (!state.round) return;
    const r = state.round;
    const now = Date.now() + state.offset;
    let phase;
    let remain;
    let total;
    if (r.phase === 'betting' && now < r.betEndAt) {
      phase = 'betting';
      remain = r.betEndAt - now;
      total = r.betEndAt - r.startAt;
    } else if (now < r.settleAt) {
      phase = 'rolling';
      remain = r.settleAt - now;
      total = r.settleAt - r.betEndAt;
    } else {
      phase = 'waiting';
      remain = 0;
      total = 1;
    }

    countdownEl.textContent = phase === 'waiting' ? '…' : String(Math.max(1, Math.ceil(remain / 1000)));
    const ratio = phase === 'waiting' ? 0 : Math.max(0, Math.min(1, remain / total));
    ringFg.style.strokeDashoffset = String(RING_C * (1 - ratio));
    ringFg.classList.toggle('is-rolling', phase === 'rolling');

    if (phase !== state.localPhase) {
      const prev = state.localPhase;
      state.localPhase = phase;
      applyPhaseUI(phase);
      if (phase === 'rolling') {
        startRolling();
      } else if (phase === 'waiting') {
        if (prev === 'rolling') {
          stopRolling();
          stageCaption.className = 'stage-caption';
          stageCaption.textContent = 'Đang chờ kết quả...';
        }
      } else if (phase === 'betting') {
        if (state.diceMode === 'rolling') stopRolling();
      }
    }
    updateBetButtons();
  }

  // ---------- History / stats ----------
  function renderHistory() {
    const key = state.history
      .slice(0, 25)
      .map((r) => r.roundNo + ':' + r.total + (r.isTriple ? 'b' : ''))
      .join(',');
    if (key === state.historyKey) return;
    state.historyKey = key;
    const body = $('#historyBody');
    if (!state.history.length) {
      body.innerHTML = '<tr><td colspan="4" class="table-empty">Chưa có phiên nào</td></tr>';
      return;
    }
    body.innerHTML = state.history
      .slice(0, 25)
      .map((r, idx) => {
        const cat = categoryOf(r);
        return `<tr class="${idx === 0 ? 'is-new' : ''}">
          <td class="h-round">#${r.roundNo}</td>
          <td class="h-dice">${r.dice.join(' · ')}</td>
          <td class="h-total">${r.total}</td>
          <td><span class="tag tag-${cat}">${outcomeLabel(cat)}</span></td>
        </tr>`;
      })
      .join('');
  }

  function renderStats() {
    const stats = state.stats;
    if (!stats) return;
    $('#statsSample').textContent = stats.sample ? stats.sample + ' phiên gần nhất' : '';

    const beads = $('#beads');
    const hist = state.history.slice(0, 30);
    if (!hist.length) {
      beads.innerHTML = '<span class="muted">Chưa có dữ liệu cầu</span>';
    } else {
      beads.innerHTML = hist
        .map((r) => {
          const cat = categoryOf(r);
          const letter = cat === 'bao' ? 'B' : cat === 'tai' ? 'T' : 'X';
          return `<span class="bead bead-${cat}" title="Phiên #${r.roundNo} · ${outcomeLabel(cat)} · Tổng ${r.total}">${letter}</span>`;
        })
        .join('');
    }

    const streakEl = $('#streakCard');
    if (stats.streak && stats.streak.count > 0) {
      const side = stats.streak.side;
      const label = outcomeLabel(side);
      streakEl.innerHTML = `<div class="streak-badge side-${side}">${label}</div>
        <div class="streak-text"><span>Cầu hiện tại</span><strong>${stats.streak.count} phiên ${label} liên tiếp</strong></div>`;
    } else {
      streakEl.innerHTML = '<div class="streak-text"><span>Cầu hiện tại</span><strong>Chưa có dữ liệu</strong></div>';
    }

    const sample = stats.sample || 0;
    const freq = [
      { key: 'tai', label: 'TÀI', count: stats.tai || 0 },
      { key: 'xiu', label: 'XỈU', count: stats.xiu || 0 },
      { key: 'bao', label: 'BÃO', count: stats.bao || 0 },
    ];
    $('#freqBars').innerHTML = freq
      .map((f) => {
        const pct = sample ? Math.round((f.count / sample) * 100) : 0;
        return `<div class="freq-row">
          <span class="freq-label ${f.key}">${f.label}</span>
          <div class="freq-track"><div class="freq-fill ${f.key}" style="width:${pct}%"></div></div>
          <span class="freq-val">${f.count} · ${pct}%</span>
        </div>`;
      })
      .join('');
  }

  // ---------- Polling ----------
  async function fetchState() {
    if (state.polling) return;
    state.polling = true;
    try {
      const data = await LW.api('/game/state');
      const measured = data.now - Date.now();
      state.offset = state.offset === 0 ? measured : state.offset * 0.7 + measured * 0.3;

      const prevUser = LW.user;
      const nextUser = data.user || null;
      if (JSON.stringify(prevUser) !== JSON.stringify(nextUser)) {
        LW.applyUser(nextUser);
      }

      state.round = data.round;
      state.myBets = data.myBets || { items: [], total: 0 };
      state.lastRound = data.lastRound || null;
      state.myLastResult = data.myLastResult || null;
      state.stats = data.stats || null;
      state.history = data.history || [];
      state.hasState = true;

      handleRoundData();
      renderHistory();
      renderStats();
      renderMyBets();
      updateBetHint();
    } catch (err) {
      if (!state.hasState) {
        stageCaption.textContent = 'Mất kết nối máy chủ — đang thử lại...';
        phasePill.textContent = 'Mất kết nối';
        phasePill.className = 'phase-pill phase-waiting';
      }
    } finally {
      state.polling = false;
    }
  }

  // ---------- Events ----------
  window.addEventListener('lw:user', () => {
    updateBetHint();
    renderMyBets();
    updateBetButtons();
  });
  window.addEventListener('lw:auth', () => {
    fetchState();
  });

  // ---------- Init ----------
  renderAllDice(null);
  updateBetHint();
  updateBetButtons();
  fetchState();
  window.setInterval(fetchState, 500);
  window.setInterval(tick, 80);
})();
