/* ===== LuckyWin Xóc Đĩa — standalone preview ===== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const START_BALANCE = 10000000;
  const BET_MS = 15000;
  const SHAKE_MS = 3400;
  const REVEAL_MS = 4800;
  const STORAGE_KEY = 'lw_xocdia_balance';
  const HISTORY_MAX = 24;

  const BETS = {
    chan: { name: 'CHẴN', short: 'Chẵn', mult: 1.95 },
    le: { name: 'LẺ', short: 'Lẻ', mult: 1.95 },
    tai: { name: 'TÀI', short: 'Tài', mult: 2.6 },
    xiu: { name: 'XỈU', short: 'Xỉu', mult: 2.6 },
    tured: { name: 'TỨ ĐỎ', short: 'Tứ đỏ', mult: 12 },
    tutrang: { name: 'TỨ TRẮNG', short: 'Tứ trắng', mult: 12 }
  };

  function winningKeys(redCount) {
    const keys = [];
    if (redCount % 2 === 0) keys.push('chan'); else keys.push('le');
    if (redCount >= 3) keys.push('tai');
    if (redCount <= 1) keys.push('xiu');
    if (redCount === 4) keys.push('tured');
    if (redCount === 0) keys.push('tutrang');
    return keys;
  }

  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN') + 'đ';
  const fmtAmt = (n) => {
    n = Math.round(Number(n) || 0);
    if (n >= 1000000) return (n / 1000000).toLocaleString('vi-VN') + 'Tr';
    if (n >= 1000) return (n / 1000).toLocaleString('vi-VN') + 'K';
    return String(n);
  };

  const lwUser = () => (window.LW && window.LW.user) || null;
  let walletMode = false;
  let syncedBalance = 0;
  let pendingDelta = 0;
  let syncTimer = 0;
  let syncSending = false;
  let syncedBusyWait = 0;

  function loadGuestBalance() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw != null) {
        const v = Math.round(Number(raw));
        if (Number.isFinite(v) && v >= 0) return v;
      }
    } catch (_) { /* ignore */ }
    return START_BALANCE;
  }
  function saveGuestBalance() {
    try { localStorage.setItem(STORAGE_KEY, String(balance)); } catch (_) { /* ignore */ }
  }
  function scheduleWalletSync() {
    if (!walletMode || syncTimer) return;
    syncTimer = window.setTimeout(() => {
      syncTimer = 0;
      flushWalletSync(false);
    }, 850);
  }
  async function flushWalletSync(keepalive) {
    if (!walletMode || !lwUser()) return;
    if (syncSending) {
      if (keepalive) {
        for (let i = 0; i < 8 && syncSending; i++) {
          await new Promise((r) => setTimeout(r, 60));
        }
      } else {
        scheduleWalletSync();
        return;
      }
    }
    const delta = Math.round(pendingDelta);
    if (!delta) return;
    pendingDelta -= delta;
    syncSending = true;
    try {
      const res = await fetch('/api/xocdia/sync', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: !!keepalive,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta: delta })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'sync failed');
      const applied = Number(data.applied != null ? data.applied : delta);
      if (applied !== delta) {
        balance = Math.max(0, balance + (applied - delta));
        syncedBalance = balance;
        updateBalance();
        renderBets();
      } else {
        syncedBalance = balance;
      }
      if (data.balance != null && window.LW && window.LW.applyUser) {
        const cur = lwUser();
        if (cur) window.LW.applyUser(Object.assign({}, cur, { balance: data.balance }));
      }
    } catch (_) {
      pendingDelta += delta;
      if (!keepalive) scheduleWalletSync();
    } finally {
      syncSending = false;
      if (pendingDelta && !keepalive) scheduleWalletSync();
    }
  }
  function saveBalance() {
    if (walletMode && lwUser()) {
      const delta = Math.round(balance - syncedBalance);
      if (delta) {
        syncedBalance = balance;
        pendingDelta += delta;
        scheduleWalletSync();
      }
      return;
    }
    saveGuestBalance();
  }

  /* ---------- Elements ---------- */
  const el = {
    panel: document.querySelector('.table-panel'),
    betPanel: $('betPanel'),
    balance: $('balanceText'),
    roundNo: $('roundNo'),
    phasePill: $('phasePill'),
    btnShakeNow: $('btnShakeNow'),
    timerRing: $('timerRing'),
    timerText: $('timerText'),
    tableFelt: $('tableFelt'),
    plate: $('plate'),
    coins: $('coins'),
    bowl: $('bowl'),
    banner: $('resultBanner'),
    bannerRound: $('bannerRound'),
    resultLabel: $('resultLabel'),
    resultDetail: $('resultDetail'),
    resultWin: $('resultWin'),
    confettiLayer: $('confettiLayer'),
    historyList: $('historyList'),
    historyStats: $('historyStats'),
    betGrid: $('betGrid'),
    chipsRow: $('chipsRow'),
    chipLabel: $('chipLabel'),
    totalBet: $('totalBet'),
    maxWin: $('maxWin'),
    btnUndo: $('btnUndo'),
    btnClear: $('btnClear'),
    betHint: $('betHint'),
    btnRules: $('btnRules'),
    btnSound: $('btnSound'),
    btnRefill: $('btnRefill'),
    rulesModal: $('rulesModal'),
    btnCloseRules: $('btnCloseRules'),
    btnOkRules: $('btnOkRules'),
    toast: $('toast'),
    bgFx: $('bgFx')
  };

  /* ---------- State ---------- */
  let balance = loadGuestBalance();
  let roundNo = 1280;
  let phase = 'ready';
  let phaseEndsAt = 0;
  let lastTickSec = -1;
  let bets = { chan: 0, le: 0, tai: 0, xiu: 0, tured: 0, tutrang: 0 };
  let betStack = [];
  let selectedChip = 10000;
  let history = [];
  let currentResult = null;
  let spinCounter = 0;
  let settleTimer = 0;
  let toastTimer = 0;
  let soundOn = true;
  let actx = null;
  let rattleTimer = 0;

  const coinEls = [];
  const coinSlots = [
    { x: 31, y: 34 },
    { x: 69, y: 34 },
    { x: 31, y: 66 },
    { x: 69, y: 66 }
  ];
  const coinGlyphs = ['發', '財', '福', '祿'];
  const coinTilts = [-8, 6, -4, 9];
  const coinDirs = [-1, 1, 1, -1];

  /* ---------- Audio (WebAudio synth, no assets) ---------- */
  let bgmTimer = 0;
  let bgmStep = 0;
  const BGM_NOTES = [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66, 261.63, 329.63, 392, 440, 523.25, 659.25, 587.33, 523.25];

  function startBgmLoop() {
    if (bgmTimer) return;
    bgmStep = 0;
    bgmTimer = window.setInterval(() => {
      if (!soundOn || document.hidden || !actx || actx.state !== 'running') return;
      const step = bgmStep++;
      const f = BGM_NOTES[step % BGM_NOTES.length];
      blip(f, 0.34, 'triangle', 0.055);
      if (step % 4 === 0) blip(130.81, 0.32, 'sine', 0.08);
      if (step % 4 === 2) blip(196, 0.24, 'sine', 0.06);
      if (step % 2 === 1) blip(f * 2, 0.13, 'sine', 0.024);
    }, 330);
  }
  function audio() {
    if (!soundOn) return null;
    try {
      if (!actx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        actx = new C();
      }
      if (actx.state === 'suspended') actx.resume();
      startBgmLoop();
      return actx;
    } catch (_) { return null; }
  }
  document.addEventListener('pointerdown', () => { audio(); }, { passive: true });
  document.addEventListener('keydown', () => { audio(); });
  function blip(freq, dur, type, vol, delay) {
    const c = audio();
    if (!c) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.04), t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.03, dur || 0.12));
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + Math.max(0.04, dur || 0.12) + 0.03);
  }
  function noiseBurst(dur, vol, freq) {
    const c = audio();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq || 1500;
    f.Q.value = 0.9;
    const g = c.createGain();
    g.gain.value = vol || 0.04;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }
  function clickSfx() { blip(560, 0.07, 'triangle', 0.12); }
  function startRattle() {
    stopRattle();
    const tick = () => {
      if (!soundOn) return;
      noiseBurst(0.07, 0.11, 1000 + Math.random() * 900);
      blip(190 + Math.random() * 140, 0.06, 'triangle', 0.055);
    };
    tick();
    rattleTimer = window.setInterval(tick, 92);
  }
  function stopRattle() {
    if (rattleTimer) {
      clearInterval(rattleTimer);
      rattleTimer = 0;
    }
  }
  function coinClinkSfx(delay) {
    blip(1350 + Math.random() * 520, 0.1, 'triangle', 0.12, delay || 0);
    noiseBurst(0.035, 0.07, 2800);
  }
  function winSfx() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => blip(f, 0.38, 'triangle', 0.12, i * 0.075));
    blip(1567.98, 0.48, 'sine', 0.08, 0.32);
  }
  function loseSfx() {
    blip(196, 0.24, 'sawtooth', 0.075);
    blip(146.8, 0.32, 'sine', 0.09, 0.09);
  }
  function bumpSfx() { blip(180, 0.1, 'square', 0.09); }

  function syncSoundUI() {
    if (!el.btnSound) return;
    el.btnSound.textContent = soundOn ? '🔊' : '🔇';
    el.btnSound.setAttribute('aria-pressed', String(soundOn));
  }

  function showToast(msg, kind) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.toggle('win', kind === 'win');
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.toast.classList.remove('show'), 2300);
  }

  /* ---------- Coins DOM ---------- */
  function buildCoins() {
    if (!el.coins) return;
    el.coins.innerHTML = '';
    coinSlots.forEach((pos, i) => {
      const slot = document.createElement('div');
      slot.className = 'coin-slot';
      slot.style.setProperty('--x', pos.x + '%');
      slot.style.setProperty('--y', pos.y + '%');
      const coin = document.createElement('div');
      coin.className = 'coin';
      coin.innerHTML =
        '<div class="coin-face coin-red"><span>' + coinGlyphs[i] + '</span></div>' +
        '<div class="coin-face coin-white"><span>' + coinGlyphs[i] + '</span></div>';
      slot.appendChild(coin);
      el.coins.appendChild(slot);
      coinEls.push(coin);
    });
  }

  /* ---------- Balance & bets UI ---------- */
  function updateBalance() {
    if (el.balance) el.balance.textContent = fmt(balance);
  }
  function totalStake() {
    return Object.keys(bets).reduce((sum, key) => sum + bets[key], 0);
  }
  function bestPossibleWin() {
    let best = 0;
    for (let red = 0; red <= 4; red++) {
      let win = 0;
      for (const key of winningKeys(red)) {
        if (bets[key] > 0) win += Math.round(bets[key] * BETS[key].mult);
      }
      if (win > best) best = win;
    }
    return best;
  }
  function renderBets() {
    const locked = phase !== 'bet';
    Object.keys(BETS).forEach((key) => {
      const badge = document.querySelector('[data-amt="' + key + '"]');
      if (!badge) return;
      const amt = bets[key];
      badge.textContent = amt > 0 ? fmtAmt(amt) : '';
      badge.classList.toggle('show', amt > 0);
    });
    const total = totalStake();
    if (el.totalBet) el.totalBet.textContent = fmt(total);
    if (el.maxWin) el.maxWin.textContent = fmt(bestPossibleWin());
    if (el.btnUndo) el.btnUndo.disabled = locked || betStack.length === 0;
    if (el.btnClear) el.btnClear.disabled = locked || total === 0;
    if (el.betHint) {
      if (phase === 'bet') {
        el.betHint.textContent = total > 0
          ? 'Cược đã sẵn sàng! Chờ hết giờ hoặc bấm “Xóc ngay” để mở bát.'
          : 'Chọn chip rồi bấm vào cửa để đặt cược. Cược tự chốt khi hết giờ.';
      } else if (phase === 'shake') {
        el.betHint.textContent = 'Đang xóc đĩa… cược đã khóa, chờ mở bát nhé!';
      } else {
        el.betHint.textContent = 'Mở bát! Phiên tiếp theo sẽ mở cược ngay sau khi có kết quả.';
      }
    }
    el.betPanel.classList.toggle('locked', locked);
  }

  function placeBet(key) {
    if (!BETS[key]) return;
    const box = document.querySelector('.bet-box[data-bet="' + key + '"]');
    if (phase !== 'bet') {
      showToast('Cược đã khóa — chờ phiên sau nhé!');
      bumpSfx();
      if (box) {
        box.classList.remove('shake-no');
        void box.offsetWidth;
        box.classList.add('shake-no');
      }
      return;
    }
    if (balance < selectedChip) {
      showToast('Số dư demo không đủ cho chip ' + fmtAmt(selectedChip) + '!');
      bumpSfx();
      if (box) {
        box.classList.remove('shake-no');
        void box.offsetWidth;
        box.classList.add('shake-no');
      }
      return;
    }
    balance -= selectedChip;
    saveBalance();
    bets[key] += selectedChip;
    betStack.push({ key: key, amount: selectedChip });
    updateBalance();
    renderBets();
    clickSfx();
    if (box) {
      box.classList.remove('hit');
      void box.offsetWidth;
      box.classList.add('hit');
    }
  }

  function undoBet() {
    if (phase !== 'bet') return;
    const last = betStack.pop();
    if (!last) return;
    bets[last.key] = Math.max(0, bets[last.key] - last.amount);
    balance += last.amount;
    saveBalance();
    updateBalance();
    renderBets();
    clickSfx();
  }

  function clearBets() {
    if (phase !== 'bet') return;
    const refund = totalStake();
    if (!refund) return;
    balance += refund;
    saveBalance();
    bets = { chan: 0, le: 0, tai: 0, xiu: 0, tured: 0, tutrang: 0 };
    betStack = [];
    updateBalance();
    renderBets();
    clickSfx();
  }

  /* ---------- History ---------- */
  function parityWord(redCount) {
    return redCount % 2 === 0 ? 'CHẴN' : 'LẺ';
  }
  function renderHistory() {
    if (!el.historyList) return;
    if (!history.length) {
      el.historyList.innerHTML = '<span class="history-empty">Chưa có phiên nào — đặt cược và xóc thử nhé!</span>';
    } else {
      el.historyList.innerHTML = history.map((h) => {
        const cls = h.redCount % 2 === 0 ? 'chan' : 'le';
        const dots = h.coins.map((c) => '<i class="' + c + '"></i>').join('');
        const title = 'Phiên #' + h.round + ': ' + h.redCount + ' đỏ · ' + (4 - h.redCount) + ' trắng (' + parityWord(h.redCount) + ')';
        return '<div class="hist-item ' + cls + '" title="' + title + '">' +
          '<div class="hist-dots">' + dots + '</div>' +
          '<span class="hist-label">' + parityWord(h.redCount) + '</span>' +
          '<span class="hist-round">#' + h.round + '</span>' +
        '</div>';
      }).join('');
    }
    const chan = history.filter((h) => h.redCount % 2 === 0).length;
    const le = history.length - chan;
    if (el.historyStats) el.historyStats.textContent = 'Chẵn ' + chan + ' · Lẻ ' + le;
  }
  function pushHistory(entry) {
    history.unshift(entry);
    if (history.length > HISTORY_MAX) history.pop();
    renderHistory();
  }

  /* ---------- Phase UI & clock ---------- */
  function setPhaseUI() {
    if (el.panel) {
      el.panel.classList.remove('phase-bet', 'phase-shake', 'phase-reveal');
      el.panel.classList.add('phase-' + phase);
    }
    if (el.phasePill) {
      el.phasePill.classList.remove('shake', 'reveal');
      if (phase === 'bet') el.phasePill.textContent = 'ĐANG NHẬN CƯỢC';
      else if (phase === 'shake') {
        el.phasePill.textContent = 'ĐANG XÓC ĐĨA…';
        el.phasePill.classList.add('shake');
      } else {
        el.phasePill.textContent = 'MỞ BÁT';
        el.phasePill.classList.add('reveal');
      }
    }
    renderBets();
  }

  function updateClock() {
    if (phase === 'ready') return;
    const now = performance.now();
    const rem = Math.max(0, phaseEndsAt - now);
    const total = phase === 'bet' ? BET_MS : phase === 'shake' ? SHAKE_MS : REVEAL_MS;
    const pct = Math.max(0, Math.min(100, (rem / total) * 100));
    if (el.timerRing) el.timerRing.style.setProperty('--p', pct.toFixed(1));
    if (phase === 'bet') {
      const secs = Math.max(0, Math.ceil(rem / 1000));
      if (el.timerText) el.timerText.textContent = secs === 0 ? '0' : String(secs);
      if (el.timerRing) el.timerRing.classList.toggle('urgent', secs <= 5 && secs > 0);
      if (secs > 0 && secs <= 5 && secs !== lastTickSec) {
        lastTickSec = secs;
        blip(720, 0.055, 'triangle', 0.08);
      }
    } else if (phase === 'shake') {
      if (el.timerText) el.timerText.textContent = String(Math.max(1, Math.ceil(rem / 1000)));
      if (el.timerRing) el.timerRing.classList.remove('urgent');
    } else if (phase === 'reveal') {
      if (el.timerText) el.timerText.textContent = 'KQ';
      if (el.timerRing) el.timerRing.classList.remove('urgent');
    }
    if (rem <= 0) {
      if (phase === 'bet') startShakePhase();
      else if (phase === 'shake') startRevealPhase();
      else if (phase === 'reveal') startBetPhase();
    }
  }

  /* ---------- Round flow ---------- */
  function startBetPhase() {
    stopRattle();
    clearTimeout(settleTimer);
    roundNo += 1;
    phase = 'bet';
    currentResult = null;
    bets = { chan: 0, le: 0, tai: 0, xiu: 0, tured: 0, tutrang: 0 };
    betStack = [];
    lastTickSec = -1;
    phaseEndsAt = performance.now() + BET_MS;

    if (el.roundNo) el.roundNo.textContent = '#' + roundNo;
    if (el.banner) el.banner.hidden = true;
    if (el.confettiLayer) el.confettiLayer.innerHTML = '';
    if (el.tableFelt) el.tableFelt.classList.remove('shaking');
    if (el.bowl) {
      el.bowl.classList.add('bowl-reset');
      el.bowl.classList.remove('shaking', 'lifted');
      void el.bowl.offsetWidth;
      el.bowl.classList.remove('bowl-reset');
    }
    if (el.timerRing) el.timerRing.classList.remove('urgent');
    setPhaseUI();
    updateClock();
  }

  function startShakePhase() {
    if (phase !== 'bet') return;
    phase = 'shake';
    const coins = [];
    for (let i = 0; i < 4; i++) coins.push(Math.random() < 0.5 ? 'red' : 'white');
    const redCount = coins.filter((c) => c === 'red').length;
    currentResult = {
      round: roundNo,
      coins: coins,
      redCount: redCount,
      keys: winningKeys(redCount),
      settled: false
    };
    lastTickSec = -1;
    phaseEndsAt = performance.now() + SHAKE_MS;

    if (el.banner) el.banner.hidden = true;
    if (el.bowl) {
      el.bowl.classList.remove('lifted');
      el.bowl.classList.remove('shaking');
      void el.bowl.offsetWidth;
      el.bowl.classList.add('shaking');
    }
    if (el.tableFelt) el.tableFelt.classList.add('shaking');
    startRattle();
    setPhaseUI();
    updateClock();
  }

  function startRevealPhase() {
    if (phase !== 'shake') return;
    phase = 'reveal';
    stopRattle();
    lastTickSec = -1;
    phaseEndsAt = performance.now() + REVEAL_MS;

    if (el.tableFelt) el.tableFelt.classList.remove('shaking');
    if (el.bowl) {
      el.bowl.classList.remove('shaking');
      el.bowl.classList.add('lifted');
    }
    setPhaseUI();
    updateClock();

    const res = currentResult;
    if (res) {
      spinCounter += 720;
      res.coins.forEach((color, i) => {
        const coin = coinEls[i];
        if (!coin) return;
        const white = color === 'white';
        const angle = (spinCounter + (white ? 180 : 0)) * coinDirs[i];
        coin.style.transitionDelay = (i * 0.14) + 's';
        coin.style.transform = 'rotateY(' + angle + 'deg) rotateZ(' + coinTilts[i] + 'deg)';
        window.setTimeout(() => coinClinkSfx(0), 640 + i * 140);
      });
    }
    blip(196, 0.6, 'sine', 0.09);
    blip(392, 0.35, 'triangle', 0.06, 0.04);

    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settleRound, 1000);
  }

  function settleRound() {
    if (phase !== 'reveal' || !currentResult || currentResult.settled) return;
    const res = currentResult;
    res.settled = true;
    const stake = totalStake();
    let win = 0;
    for (const key of res.keys) {
      if (bets[key] > 0) win += Math.round(bets[key] * BETS[key].mult);
    }
    if (win > 0) {
      balance += win;
      saveBalance();
      updateBalance();
    }

    if (el.banner) {
      if (el.bannerRound) el.bannerRound.textContent = '#' + res.round;
      if (el.resultLabel) {
        el.resultLabel.textContent = parityWord(res.redCount);
        el.resultLabel.classList.toggle('le', res.redCount % 2 !== 0);
      }
      if (el.resultDetail) {
        el.resultDetail.textContent = res.redCount + ' ĐỎ · ' + (4 - res.redCount) + ' TRẮNG';
      }
      if (el.resultWin) {
        if (stake > 0) {
          if (win > 0) {
            el.resultWin.textContent = 'Thắng +' + fmt(win);
            el.resultWin.classList.remove('lose');
          } else {
            el.resultWin.textContent = 'Thua -' + fmt(stake);
            el.resultWin.classList.add('lose');
          }
        } else {
          el.resultWin.textContent = '';
          el.resultWin.classList.remove('lose');
        }
      }
      el.banner.hidden = false;
    }

    pushHistory({
      round: res.round,
      coins: res.coins,
      redCount: res.redCount,
      stake: stake,
      win: win
    });

    if (stake > 0) {
      if (win > 0) {
        burstConfetti(res.redCount === 4 ? 46 : 32);
        winSfx();
        showToast('Chúc mừng! Thắng +' + fmt(win), 'win');
      } else {
        loseSfx();
      }
    } else {
      blip(620, 0.14, 'triangle', 0.085);
    }
    updateClock();
  }

  function burstConfetti(count) {
    if (!el.confettiLayer) return;
    el.confettiLayer.innerHTML = '';
    const colors = ['#ffd76a', '#ff5a4a', '#fff1c8', '#f38b2d', '#9fe8f5'];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('i');
      p.className = 'confetti';
      p.style.left = (Math.random() * 96 + 2) + '%';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', (Math.random() * 160 - 80).toFixed(0) + 'px');
      p.style.setProperty('--rot', (Math.random() * 760 - 280).toFixed(0) + 'deg');
      p.style.setProperty('--dur', (1.2 + Math.random() * 0.8).toFixed(2) + 's');
      p.style.setProperty('--delay', (Math.random() * 0.25).toFixed(2) + 's');
      if (i % 3 === 0) p.style.width = '5px';
      if (i % 4 === 0) p.style.height = '7px';
      el.confettiLayer.appendChild(p);
    }
    window.setTimeout(() => {
      if (el.confettiLayer) el.confettiLayer.innerHTML = '';
    }, 2400);
  }

  /* ---------- Background gold dust ---------- */
  const bgCanvas = el.bgFx;
  let bgCtx = null;
  let bgParticles = [];
  let bgRaf = 0;
  function initBg() {
    if (!bgCanvas || !bgCanvas.getContext) return;
    bgCtx = bgCanvas.getContext('2d');
    resizeBg();
    window.addEventListener('resize', resizeBg);
    bgRaf = requestAnimationFrame(drawBg);
  }
  function resizeBg() {
    if (!bgCanvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCanvas.width = Math.max(1, Math.round(w * dpr));
    bgCanvas.height = Math.max(1, Math.round(h * dpr));
    if (bgCtx) bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(26, Math.min(70, Math.round((w * h) / 26000)));
    bgParticles = [];
    for (let i = 0; i < count; i++) {
      bgParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2.2,
        vy: 0.12 + Math.random() * 0.35,
        ph: Math.random() * Math.PI * 2,
        sp: 0.4 + Math.random() * 0.9,
        a: 0.12 + Math.random() * 0.32
      });
    }
  }
  let lastBgTs = 0;
  function drawBg(ts) {
    bgRaf = requestAnimationFrame(drawBg);
    if (document.hidden || !bgCtx) return;
    const now = ts || 0;
    const dt = Math.min(0.05, lastBgTs ? (now - lastBgTs) / 1000 : 0.016);
    lastBgTs = now;
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCtx.clearRect(0, 0, w, h);
    for (const p of bgParticles) {
      p.y -= p.vy * 60 * dt;
      p.x += Math.sin((now / 1000) * p.sp + p.ph) * 7 * dt;
      if (p.y < -8) {
        p.y = h + 8;
        p.x = Math.random() * w;
      }
      const glow = 0.75 + 0.25 * Math.sin((now / 1000) * 2 + p.ph);
      bgCtx.beginPath();
      bgCtx.fillStyle = 'rgba(255, 214, 130, ' + (p.a * glow).toFixed(3) + ')';
      bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      bgCtx.fill();
    }
  }

  /* ---------- Events ---------- */
  el.betGrid.addEventListener('click', (e) => {
    const box = e.target.closest('.bet-box');
    if (!box) return;
    placeBet(box.dataset.bet);
  });

  el.chipsRow.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    selectedChip = Number(chip.dataset.value) || 10000;
    el.chipsRow.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
    if (el.chipLabel) el.chipLabel.textContent = fmtAmt(selectedChip);
    clickSfx();
  });

  el.btnUndo.addEventListener('click', undoBet);
  el.btnClear.addEventListener('click', clearBets);

  el.btnShakeNow.addEventListener('click', () => {
    if (phase !== 'bet') return;
    clickSfx();
    startShakePhase();
  });

  el.btnRefill.addEventListener('click', () => {
    if (walletMode && lwUser()) {
      if (window.LW && typeof window.LW.openDepositModal === 'function') {
        clickSfx();
        window.LW.openDepositModal();
        return;
      }
      showToast('Coin demo được quản lý trong ví LuckyWin.');
      return;
    }
    balance = START_BALANCE;
    saveBalance();
    updateBalance();
    clickSfx();
    showToast('Đã nạp lại ' + fmt(START_BALANCE) + ' demo!');
  });

  el.btnSound.addEventListener('click', () => {
    soundOn = !soundOn;
    if (!soundOn) stopRattle();
    syncSoundUI();
    if (soundOn) {
      clickSfx();
      if (phase === 'shake') startRattle();
    }
  });

  function openRules(open) {
    if (!el.rulesModal) return;
    el.rulesModal.hidden = !open;
    if (open) {
      clickSfx();
      el.btnOkRules.focus();
    } else {
      el.btnRules.focus();
    }
  }
  el.btnRules.addEventListener('click', () => openRules(true));
  el.btnCloseRules.addEventListener('click', () => openRules(false));
  el.btnOkRules.addEventListener('click', () => openRules(false));
  el.rulesModal.addEventListener('click', (e) => {
    if (e.target === el.rulesModal) openRules(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.rulesModal.hidden) openRules(false);
  });

  window.addEventListener('lw:auth', (e) => {
    const user = e.detail && e.detail.user;
    if (user) {
      walletMode = true;
      balance = Math.max(0, Math.round(Number(user.balance) || 0));
      syncedBalance = balance;
      pendingDelta = 0;
      updateBalance();
      renderBets();
      updateHeaderIdentity();
    } else {
      if (walletMode) flushWalletSync(true);
      walletMode = false;
      balance = loadGuestBalance();
      syncedBalance = balance;
      pendingDelta = 0;
      updateBalance();
      renderBets();
      updateHeaderIdentity();
    }
  });

  function updateHeaderIdentity() {
    const card = document.querySelector('.balance-info small');
    if (!card) return;
    card.textContent = walletMode && lwUser() ? 'Coin demo · ' + lwUser().username : 'Số dư demo';
  }

  window.addEventListener('pagehide', () => {
    if (walletMode && pendingDelta) flushWalletSync(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && walletMode && pendingDelta) flushWalletSync(true);
  });

  /* ---------- Boot ---------- */
  async function bootGame() {
    if (window.LW && window.LW.ready && typeof window.LW.ready.then === 'function') {
      try {
        const user = await window.LW.ready;
        if (user) window.LW.applyUser(user);
      } catch (_) { /* guest */ }
    }
    const user = lwUser();
    if (user) {
      walletMode = true;
      balance = Math.max(0, Math.round(Number(user.balance) || 0));
      syncedBalance = balance;
      pendingDelta = 0;
    } else {
      walletMode = false;
      balance = loadGuestBalance();
      syncedBalance = balance;
    }
    buildCoins();
    updateBalance();
    syncSoundUI();
    updateHeaderIdentity();
    renderHistory();
    initBg();
    startBetPhase();
    window.setInterval(updateClock, 100);
  }
  bootGame();
})();
