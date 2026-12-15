/* ===== LuckyWin - Tài Xỉu MD5 (Big Small MD5) ===== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const MM = {
    data: null,
    selectedTable: 0,
    serverOffset: 0,
    betSide: 'tai',
    betAmount: 0,
    betPanelOpen: false,
    seenSettledNo: null,
    lastPhase: null,
    lastRoundNo: null,
    lastCountdown: null,
    revealRoundNo: null,
    flashTimer: 0,
    tumbleTimer: 0,
    rollingTimer: 0,
    tablesJson: '',
    beadsJson: '',
    resultBarMode: 'md5',
    lastSettled: null,
    lastUserJson: '',
    applyingUser: false,
    lastResultShown: '',
    myBets: { tai: 0, xiu: 0 },
    soundOn: true,
    chat: [
      { name: 'Hệ thống', text: 'Chào mừng bạn đến với Tài Xỉu MD5! Chúc bạn may mắn.', system: true },
      { name: 'MinhAnh', text: 'Kỳ này tôi theo TÀI nhé 🍀' },
      { name: 'HoàngTử', text: 'MD5 kỳ trước về XỈU 8, cầu đang đẹp.' }
    ]
  };

  try {
    MM.soundOn = localStorage.getItem('lw_md5_sound') !== '0';
  } catch (_) { /* ignore */ }

  /* ---------- Sound ---------- */
  let audioCtx = null;
  function playTone(freq, dur, type, vol, toFreq) {
    if (!MM.soundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), now + dur);
      gain.gain.setValueAtTime(vol || 0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (_) { /* ignore */ }
  }
  function playNoise(dur, vol, filterType, f0, f1) {
    if (!MM.soundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const frames = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
      const buffer = audioCtx.createBuffer(1, frames, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.setValueAtTime(f0 || 800, now);
      if (f1) filter.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
      filter.Q.value = 0.9;
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(vol || 0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    } catch (_) { /* ignore */ }
  }
  const sfx = {
    click: () => playTone(520, 0.05, 'square', 0.025, 640),
    bet: () => playTone(660, 0.08, 'triangle', 0.04, 940),
    tick: () => playTone(280 + Math.random() * 160, 0.03, 'square', 0.012),
    countTick: (strong) => playTone(strong ? 430 : 300, 0.045, 'square', strong ? 0.035 : 0.018, strong ? 540 : 340),
    result: () => playTone(620, 0.18, 'sine', 0.035, 920),
    reveal: () => {
      playNoise(0.45, 0.09, 'bandpass', 1400, 220);
      playTone(190, 0.35, 'sawtooth', 0.04, 55);
      setTimeout(() => playTone(880, 0.16, 'triangle', 0.04, 1320), 90);
    },
    flash: () => {
      playNoise(0.32, 0.06, 'highpass', 500, 2200);
      playTone(760, 0.16, 'sine', 0.03, 1240);
    },
    land: () => {
      playNoise(0.1, 0.11, 'lowpass', 900, 260);
      playTone(145, 0.12, 'triangle', 0.06, 70);
    },
    win: () => {
      playTone(523, 0.12, 'triangle', 0.05, 660);
      setTimeout(() => playTone(784, 0.14, 'triangle', 0.05, 988), 110);
      setTimeout(() => playTone(1046, 0.2, 'sine', 0.05, 1318), 230);
    },
    lose: () => playTone(240, 0.25, 'triangle', 0.04, 140)
  };

  function syncSoundUI() {
    const btn = $('soundToggle');
    if (!btn) return;
    btn.classList.toggle('muted', !MM.soundOn);
    btn.title = MM.soundOn ? 'Tắt âm thanh' : 'Bật âm thanh';
    btn.setAttribute('aria-pressed', MM.soundOn ? 'true' : 'false');
  }

  /* ---------- Toast ---------- */
  function toast(message, kind) {
    const wrap = $('toasts');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'md5-toast' + (kind ? ' ' + kind : '');
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.22s ease, transform 0.22s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      setTimeout(() => el.remove(), 240);
    }, 2600);
  }

  /* ---------- Helpers ---------- */
  function fmt(n) {
    return Math.round(Number(n) || 0).toLocaleString('vi-VN');
  }
  function fmtShort(n) {
    n = Math.round(Number(n) || 0);
    if (n >= 1000000) {
      const v = n / 1000000;
      return (Number.isInteger(v) ? String(v) : String(v.toFixed(1)).replace('.0', '')) + 'M';
    }
    if (n >= 1000) {
      const v = n / 1000;
      return (Number.isInteger(v) ? String(v) : String(v.toFixed(1)).replace('.0', '')) + 'K';
    }
    return String(n);
  }
  function roundPillText(round) {
    const ts = (round && (round.startAt || round.betEndAt)) || Date.now();
    const d = new Date(ts);
    const p = (x) => String(x).padStart(2, '0');
    return '#S666-' + String(d.getFullYear()).slice(-2) + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes());
  }
  function resultString(r) {
    if (!r) return '—';
    const md5 = r.md5 || r.commitment || '';
    if (!md5 || !Array.isArray(r.dice)) return '—';
    const dice = r.dice.join('-');
    return '#' + r.roundNo + '_' + md5.slice(0, 4) + '(' + dice + ')' + md5.slice(4);
  }
  function categoryLabel(cat) {
    if (cat === 'tai') return 'TÀI';
    if (cat === 'xiu') return 'XỈU';
    if (cat === 'bao') return 'BÃO';
    return String(cat || '').toUpperCase();
  }
  function catOfTotal(total) {
    if (total >= 11) return 'tai';
    return 'xiu';
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  function copyText(text) {
    sfx.click();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        toast('Đã copy: ' + text.slice(0, 46) + (text.length > 46 ? '…' : ''), 'success');
      }).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast('Đã copy vào bộ nhớ tạm!', 'success');
    } catch (_) {
      toast('Không thể copy tự động, vui lòng copy thủ công.', 'error');
    }
    ta.remove();
  }
  function currentRoundCopyText() {
    const r = MM.data && MM.data.round;
    if (!r) return 'LuckyWin Tài Xỉu MD5';
    let text = 'LuckyWin Tài Xỉu MD5 | Kỳ #' + r.roundNo + ' | Mã MD5 #' + (r.code || '-----');
    if (Array.isArray(r.dice)) {
      const triple = r.dice[0] === r.dice[1] && r.dice[1] === r.dice[2];
      const cat = triple ? 'bao' : (r.total >= 11 ? 'tai' : 'xiu');
      text += ' | Xúc xắc: ' + r.dice.join('-') + ' | Tổng: ' + r.total + ' | Kết quả: ' + categoryLabel(cat);
    }
    return text + ' | Cam kết md5(serverSeed): ' + (r.commitment || '') +
      ' | Công thức: md5(serverSeed:clientSeed:roundNo)';
  }
  function verifyText(r) {
    if (!r) return '';
    return 'LuckyWin Tài Xỉu MD5 | Kỳ #' + r.roundNo +
      ' | Xúc xắc: ' + (r.dice || []).join('-') +
      ' | Tổng: ' + r.total +
      ' | Kết quả: ' + categoryLabel(r.category) +
      ' | Mã MD5: #' + (r.code || '') +
      ' | serverSeed: ' + (r.serverSeed || '') +
      ' | clientSeed: ' + (r.clientSeed || '') +
      ' | md5(serverSeed:clientSeed:roundNo): ' + (r.md5 || '') +
      ' | Chuỗi xác minh: ' + (r.verify || '');
  }

  /* ---------- Clock ---------- */
  function updateClock() {
    const el = $('clock');
    if (!el) return;
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    el.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  /* ---------- Tables sidebar ---------- */
  function renderTables(tables) {
    const wrap = $('tableList');
    if (!wrap) return;
    if (!tables || !tables.length) {
      wrap.innerHTML = '<div class="md5-table-empty">Chưa có dữ liệu bàn.</div>';
      return;
    }
    wrap.innerHTML = tables.map((t, idx) => {
      const active = idx === MM.selectedTable;
      const side = t.streak && t.streak.side ? t.streak.side : 'tai';
      const balls = (t.items || []).map((total) => {
        const cat = catOfTotal(total);
        return '<span class="md5-ball ' + cat + '">' + total + '</span>';
      }).join('');
      const streakHtml = t.streak && t.streak.count >= 3
        ? '<span class="md5-table-streak ' + side + '">' + t.streak.count + ' NHẢY LIÊN</span>'
        : '';
      return '<button type="button" class="md5-table-card' + (active ? ' active' : '') + '" data-table-idx="' + idx + '">' +
        '<div class="md5-table-head">' +
          '<span class="md5-table-name">' + escapeHtml(t.name) + '</span>' +
          streakHtml +
        '</div>' +
        '<div class="md5-table-grid">' + balls + '</div>' +
      '</button>';
    }).join('');
  }

  function renderBeads(data) {
    const wrap = $('beadStrip');
    if (!wrap) return;
    const hist = (data.history || []).filter((r) => Array.isArray(r.dice) && r.dice.length === 3);
    const total = 21;
    const recent = hist.slice(0, total).reverse();
    const slots = [];
    const pad = total - recent.length;
    for (let i = 0; i < pad; i++) slots.push({ cls: (i + pad) % 2 === 0 ? 'b' : 'w' });
    for (const r of recent) {
      const cat = r.category || (r.isTriple ? 'bao' : (r.total >= 11 ? 'tai' : 'xiu'));
      slots.push({ cls: cat === 'tai' ? 'tai' : cat === 'xiu' ? 'xiu' : 'bao', label: r.total });
    }
    const sig = slots.map((s) => s.cls + (s.label == null ? '' : s.label)).join(',');
    if (sig === MM.beadsJson) return;
    MM.beadsJson = sig;
    wrap.innerHTML = slots.map((s) =>
      '<span class="md5-bead ' + s.cls + '"' + (s.label == null ? '' : ' title="' + s.label + '"') + '></span>'
    ).join('');
  }

  function isMobileLayout() {
    return window.matchMedia('(max-width: 1099px)').matches;
  }
  function openSidebar() {
    const layout = document.querySelector('.md5-layout');
    if (!layout) return;
    if (isMobileLayout()) {
      layout.classList.add('sidebar-open');
      const backdrop = $('sidebarBackdrop');
      if (backdrop) backdrop.hidden = false;
    } else {
      layout.classList.remove('sidebar-collapsed');
    }
  }
  function closeSidebar() {
    const layout = document.querySelector('.md5-layout');
    if (!layout) return;
    if (isMobileLayout()) {
      layout.classList.remove('sidebar-open');
      const backdrop = $('sidebarBackdrop');
      if (backdrop) backdrop.hidden = true;
    } else {
      layout.classList.add('sidebar-collapsed');
    }
  }
  function toggleSidebar() {
    const layout = document.querySelector('.md5-layout');
    if (!layout) return;
    if (isMobileLayout()) {
      if (layout.classList.contains('sidebar-open')) closeSidebar();
      else openSidebar();
    } else {
      layout.classList.toggle('sidebar-collapsed');
    }
    sfx.click();
  }

  /* ---------- Dice visuals & reveal effects ---------- */
  function setDice(dice) {
    const row = $('diceRow');
    if (!row) return;
    const els = row.querySelectorAll('.md5-die');
    els.forEach((el, i) => {
      el.dataset.face = String(dice && dice[i] != null ? dice[i] : 0);
    });
  }
  function startRolling() {
    const row = $('diceRow');
    if (!row) return;
    row.classList.remove('landed');
    row.classList.add('tumbling');
    if (MM.rollingTimer) clearInterval(MM.rollingTimer);
    MM.rollingTimer = setInterval(() => {
      row.querySelectorAll('.md5-die').forEach((die) => {
        die.dataset.face = String(1 + Math.floor(Math.random() * 6));
      });
    }, 85);
  }
  function stopRolling() {
    const row = $('diceRow');
    if (row) row.classList.remove('tumbling');
    if (MM.rollingTimer) {
      clearInterval(MM.rollingTimer);
      MM.rollingTimer = 0;
    }
    if (MM.tumbleTimer) {
      clearTimeout(MM.tumbleTimer);
      MM.tumbleTimer = 0;
    }
  }
  function landDice(dice) {
    const row = $('diceRow');
    if (!row) return;
    stopRolling();
    setDice(dice);
    row.classList.remove('landed');
    void row.offsetWidth;
    row.classList.add('landed');
    popBadge();
    triggerOrbRing();
    shakeArena(false);
    sfx.land();
  }
  function triggerOrbFlash() {
    const el = $('orbFlash');
    if (!el) return;
    el.classList.remove('burst');
    void el.offsetWidth;
    el.classList.add('burst');
    clearTimeout(MM.flashTimer);
    MM.flashTimer = setTimeout(() => el.classList.remove('burst'), 900);
  }
  function triggerOrbRing() {
    const el = $('orbRing');
    if (!el) return;
    el.classList.remove('burst');
    void el.offsetWidth;
    el.classList.add('burst');
    setTimeout(() => el.classList.remove('burst'), 780);
  }
  function triggerParticles() {
    const wrap = $('orbParticles');
    if (!wrap) return;
    wrap.innerHTML = '';
    const count = 14;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('i');
      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.35);
      const dist = 58 + Math.random() * 72;
      const size = 3 + Math.random() * 5;
      p.style.setProperty('--tx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      p.style.setProperty('--ty', (Math.sin(angle) * dist).toFixed(1) + 'px');
      p.style.setProperty('--sz', size.toFixed(1) + 'px');
      p.style.setProperty('--dur', (0.65 + Math.random() * 0.45).toFixed(2) + 's');
      p.style.setProperty('--delay', (Math.random() * 0.12).toFixed(2) + 's');
      wrap.appendChild(p);
    }
    setTimeout(() => { wrap.innerHTML = ''; }, 1300);
  }
  function shakeArena(strong) {
    const arena = document.querySelector('.md5-arena');
    if (!arena) return;
    arena.classList.remove('shaking', 'shaking-soft');
    void arena.offsetWidth;
    arena.classList.add(strong ? 'shaking' : 'shaking-soft');
    setTimeout(() => arena.classList.remove('shaking', 'shaking-soft'), strong ? 430 : 310);
  }
  function popBadge() {
    const el = $('orbBadge');
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    setTimeout(() => el.classList.remove('pop'), 480);
  }
  function triggerScreenFlash() {
    const el = $('screenFlash');
    if (!el) return;
    el.classList.remove('burst');
    void el.offsetWidth;
    el.classList.add('burst');
    setTimeout(() => el.classList.remove('burst'), 680);
  }
  function triggerReveal(round) {
    if (!round || MM.revealRoundNo === round.roundNo) return;
    MM.revealRoundNo = round.roundNo;
    triggerOrbFlash();
    triggerOrbRing();
    triggerParticles();
    shakeArena(true);
    triggerScreenFlash();
    sfx.reveal();
    startRolling();
    if ($('orbBadge')) $('orbBadge').textContent = '?';
    MM.tumbleTimer = setTimeout(() => {
      const cur = MM.data && MM.data.round;
      if (!cur || cur.roundNo !== round.roundNo || cur.phase !== 'rolling') return;
      landDice(round.dice || [0, 0, 0]);
      if ($('orbBadge')) $('orbBadge').textContent = round.total != null ? String(round.total) : '?';
    }, 720);
  }
  function showResultPop(r, myRes) {
    if (!r) return;
    const cat = r.category || (r.isTriple ? 'bao' : (r.total >= 11 ? 'tai' : 'xiu'));
    const label = categoryLabel(cat);
    const diceTxt = (r.dice || []).join('-');
    if (myRes) {
      if (myRes.payout > 0) {
        toast('🎉 Thắng ' + label + ' ' + r.total + ' (' + diceTxt + ') · +' + fmt(myRes.payout) + 'đ', 'success');
        sfx.win();
      } else {
        toast('Kỳ #' + r.roundNo + ' về ' + label + ' ' + r.total + ' (' + diceTxt + ') · -' + fmt(myRes.stake) + 'đ', 'error');
        sfx.lose();
      }
    } else {
      toast('Kỳ #' + r.roundNo + ' · ' + label + ' ' + r.total + ' (' + diceTxt + ')', 'info');
      sfx.result();
    }
    const pop = $('resultPop');
    if (pop) {
      pop.classList.remove('show');
      pop.hidden = true;
    }
  }

  /* ---------- State rendering ---------- */
  function updateMyBetsUI() {
    const betting = MM.data && MM.data.round && MM.data.round.phase === 'betting';
    const render = (el, amount) => {
      if (!el) return;
      el.classList.toggle('has-bet', amount > 0);
      el.innerHTML = fmt(amount) + (amount > 0 && betting
        ? ' <button type="button" class="md5-cancel-mini" data-cancel-bet>Hủy</button>'
        : '');
    };
    render($('myBetTai'), MM.myBets.tai || 0);
    render($('myBetXiu'), MM.myBets.xiu || 0);
  }

  function applyState(data, initial) {
    MM.data = data;
    MM.serverOffset = data.now - Date.now();
    const round = data.round;

    if (data.user) {
      const uj = JSON.stringify(data.user);
      if (uj !== MM.lastUserJson) {
        MM.lastUserJson = uj;
        MM.applyingUser = true;
        LW.applyUser(data.user);
        MM.applyingUser = false;
      }
    } else if (MM.lastUserJson !== 'null') {
      MM.lastUserJson = 'null';
      MM.applyingUser = true;
      LW.applyUser(null);
      MM.applyingUser = false;
    }

    if (round) {
      if ($('roundPill')) $('roundPill').textContent = roundPillText(round);
      if ($('totalTai')) $('totalTai').textContent = fmt(round.totals ? round.totals.tai : 0);
      if ($('totalXiu')) $('totalXiu').textContent = fmt(round.totals ? round.totals.xiu : 0);
      const no = Number(round.roundNo) || 0;
      if ($('countTai')) $('countTai').textContent = String(900 + ((no * 97 + 13) % 900));
      if ($('countXiu')) $('countXiu').textContent = String(900 + ((no * 61 + 77) % 900));
    }

    const items = (data.myBets && data.myBets.items) || [];
    MM.myBets = { tai: 0, xiu: 0 };
    for (const it of items) {
      if (it.type === 'tai' || it.type === 'xiu') MM.myBets[it.type] += it.amount;
    }
    updateMyBetsUI();

    const tablesJson = JSON.stringify(data.md5Tables || []);
    if (tablesJson !== MM.tablesJson) {
      MM.tablesJson = tablesJson;
      renderTables(data.md5Tables || []);
    }
    renderBeads(data);

    if ($('lastResultText')) {
      if (data.lastRound) {
        const lr = data.lastRound;
        $('lastResultText').textContent = 'Kỳ #' + lr.roundNo + ' · ' + categoryLabel(lr.category) + ' ' + lr.total +
          ' · Xúc xắc ' + (lr.dice || []).join('-') + ' · Mã #' + (lr.code || '-----');
      } else {
        $('lastResultText').textContent = 'Chưa có kết quả';
      }
    }

    if (data.lastRound) {
      const lr = data.lastRound;
      if (MM.seenSettledNo === null) {
        MM.seenSettledNo = lr.roundNo;
        MM.lastSettled = lr;
        if (Array.isArray(lr.dice)) setDice(lr.dice);
      } else if (lr.roundNo !== MM.seenSettledNo) {
        MM.seenSettledNo = lr.roundNo;
        MM.lastSettled = lr;
        triggerOrbFlash();
        triggerOrbRing();
        triggerScreenFlash();
        sfx.flash();
        showResultPop(lr, data.myLastResult);
      }
    }

    if (round) {
      const prevRoundNo = MM.lastRoundNo;
      const prevPhase = MM.lastPhase;
      const sameRound = prevRoundNo === round.roundNo;
      if (round.phase === 'rolling') {
        if (sameRound && prevPhase === 'betting') {
          triggerReveal(round);
        } else if (!sameRound || MM.revealRoundNo !== round.roundNo) {
          MM.revealRoundNo = round.roundNo;
          stopRolling();
          if (Array.isArray(round.dice)) {
            setDice(round.dice);
            const row = $('diceRow');
            if (row) {
              row.classList.remove('tumbling');
              row.classList.add('landed');
            }
          }
        }
      } else if (round.phase === 'betting') {
        stopRolling();
        const row = $('diceRow');
        if (row) row.classList.remove('landed');
        if (data.lastRound && Array.isArray(data.lastRound.dice)) setDice(data.lastRound.dice);
        else setDice([0, 0, 0]);
      }
      MM.lastRoundNo = round.roundNo;
      MM.lastPhase = round.phase;
    }
    updateTickerAndPhase();
    if (MM.betPanelOpen) updateBetPanelUI(true);
  }

  function updateResultBar() {
    const data = MM.data;
    const round = data && data.round;
    const rolling = round && round.phase === 'rolling' && Array.isArray(round.dice);
    const tab = $('resultTab');
    const code = $('resultCode');
    const mode = rolling ? 'result' : 'md5';
    if (rolling) {
      if (tab) tab.textContent = 'KẾT QUẢ';
      if (code) code.textContent = resultString(round);
    } else {
      if (tab) tab.textContent = 'CHUỖI MD5';
      if (code) code.textContent = (round && round.commitment) ? round.commitment : '—';
    }
    if (mode !== MM.resultBarMode) {
      MM.resultBarMode = mode;
      const bar = document.querySelector('.md5-resultbar');
      if (bar) {
        bar.classList.remove('flash');
        void bar.offsetWidth;
        bar.classList.add('flash');
        setTimeout(() => bar.classList.remove('flash'), 700);
      }
    }
  }

  function updateOrb(round, rem) {
    const rolling = round.phase === 'rolling';
    const orb = $('centerOrb');
    const white = $('orbWhite');
    const darkEl = $('orbDark');
    if (white) white.hidden = rolling;
    if (darkEl) darkEl.hidden = !rolling;
    if (orb) {
      orb.classList.toggle('is-betting', !rolling);
      orb.classList.toggle('urgent', !rolling && rem <= 5 && rem > 0);
      orb.classList.toggle('rolling', rolling);
    }
    if (rolling) {
      const row = $('diceRow');
      const tumbling = row && row.classList.contains('tumbling');
      if (Array.isArray(round.dice) && !tumbling) setDice(round.dice);
      if ($('orbBadge')) $('orbBadge').textContent = (tumbling || round.total == null) ? '?' : String(round.total);
    } else if ($('orbNum')) {
      $('orbNum').textContent = String(rem);
    }
  }

  function updateTickerAndPhase() {
    const data = MM.data;
    if (!data || !data.round) return;
    const round = data.round;
    const now = Date.now() + MM.serverOffset;
    const isBetting = round.phase === 'betting';
    const target = isBetting ? round.betEndAt : round.settleAt;
    const rem = Math.max(0, Math.ceil((target - now) / 1000));

    const ticker = $('tickerText');
    if (ticker) {
      const t = (data.md5Tables || [])[MM.selectedTable];
      const tableName = t ? t.name : '';
      const streak = data.stats && data.stats.streak;
      let text = '';
      if (isBetting) {
        text = 'Kỳ #' + round.roundNo + ' đang nhận cược · ' + rem + 's';
      } else if (round.phase === 'rolling') {
        text = 'Kỳ #' + round.roundNo + ' đang lắc & công bố · ' + rem + 's';
      } else {
        text = 'Kỳ #' + round.roundNo + ' đang chốt kết quả';
      }
      if (streak && streak.count > 0 && streak.side) {
        text = streak.count + ' kỳ gần nhất liên tiếp mở (' + categoryLabel(streak.side).toLowerCase() + ') · ' + text;
      }
      if (tableName) text = 'Bàn ' + tableName + ' · ' + text;
      ticker.textContent = text;
    }

    if (isBetting && rem !== MM.lastCountdown) {
      if (MM.lastCountdown !== null && rem > 0 && rem <= 10) sfx.countTick(rem <= 5);
      if (MM.lastCountdown !== null && rem > 0) {
        const num = $('orbNum');
        if (num && typeof num.animate === 'function') {
          try {
            num.animate(
              [{ transform: 'translateY(-2px) scale(1.1)' }, { transform: 'translateY(-2px) scale(1)' }],
              { duration: 340, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }
            );
          } catch (_) { /* ignore */ }
        }
      }
      MM.lastCountdown = rem;
    } else if (!isBetting) {
      MM.lastCountdown = null;
    }

    updateOrb(round, rem);
    updateResultBar();

    const canBet = isBetting && rem > 0;
    document.querySelectorAll('.md5-bet-btn').forEach((btn) => { btn.disabled = !canBet; });
    if (MM.betPanelOpen) {
      const confirm = $('confirmBetBtn');
      if (confirm) confirm.disabled = !canBet;
      const x2 = $('x2Btn');
      if (x2) x2.disabled = !canBet;
      updateBetPanelUI(true);
    }
  }

  /* ---------- Polling ---------- */
  let pollBusy = false;
  let pollTimer = 0;
  async function loadState(initial) {
    if (pollBusy) return;
    pollBusy = true;
    try {
      const data = await LW.api('/game/state');
      applyState(data, !!initial);
    } catch (err) {
      if (initial) {
        const ticker = $('tickerText');
        if (ticker) ticker.textContent = 'Không kết nối được máy chủ, đang thử lại...';
      }
    } finally {
      pollBusy = false;
    }
  }
  function startPolling() {
    loadState(true);
    clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      loadState(false);
    }, 600);
    setInterval(updateTickerAndPhase, 220);
    updateClock();
    setInterval(updateClock, 1000);
  }

  /* ---------- Inline bet panel ---------- */
  function showBetError(message) {
    const el = $('betError');
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = '';
    } else {
      el.hidden = false;
      el.textContent = message;
    }
  }

  function betPanelCanBet() {
    const round = MM.data && MM.data.round;
    if (!round) return false;
    const now = Date.now() + MM.serverOffset;
    return round.phase === 'betting' && now < round.betEndAt;
  }

  function updateBetPanelUI(keepError) {
    document.querySelectorAll('.md5-bet-btn').forEach((btn) => {
      const isSide = btn.dataset.side === MM.betSide;
      btn.classList.toggle('selected', MM.betPanelOpen && isSide);
      if (MM.betPanelOpen && isSide) {
        btn.textContent = MM.betAmount > 0 ? fmtShort(MM.betAmount) : '0';
      } else {
        btn.textContent = 'CƯỢC';
      }
    });
    document.querySelectorAll('#betAmounts .md5-pchip').forEach((btn) => {
      btn.classList.toggle('selected', MM.betAmount > 0 && Number(btn.dataset.amount) === Number(MM.betAmount));
    });
    if (!keepError) showBetError('');
    const canBet = betPanelCanBet();
    const confirm = $('confirmBetBtn');
    if (confirm) confirm.disabled = !canBet;
    const x2 = $('x2Btn');
    if (x2) x2.disabled = !canBet;
  }

  function openBetPanel(side) {
    if (!LW.user) {
      toast('Vui lòng đăng nhập để đặt cược.', 'info');
      LW.openAuthModal('login');
      return;
    }
    if (!MM.data || !MM.data.round) {
      toast('Đang tải dữ liệu, vui lòng thử lại.', 'info');
      return;
    }
    const round = MM.data.round;
    const now = Date.now() + MM.serverOffset;
    if (round.phase !== 'betting' || now >= round.betEndAt) {
      toast('Phiên này đã khóa cược, vui lòng chờ kỳ tiếp theo.', 'error');
      return;
    }
    const nextSide = side === 'xiu' ? 'xiu' : 'tai';
    if (!MM.betPanelOpen) {
      MM.betAmount = 0;
      MM.betSide = nextSide;
    } else if (MM.betSide !== nextSide) {
      MM.betSide = nextSide;
    }
    MM.betPanelOpen = true;
    const panel = $('betPanel');
    if (panel) panel.hidden = false;
    updateBetPanelUI(false);
    sfx.click();
  }

  function closeBetPanel() {
    const panel = $('betPanel');
    if (panel) panel.hidden = true;
    MM.betPanelOpen = false;
    MM.betAmount = 0;
    showBetError('');
    updateBetPanelUI(false);
  }

  async function confirmBet() {
    if (!LW.user) {
      closeBetPanel();
      LW.openAuthModal('login');
      return;
    }
    if (!MM.data || !MM.data.round) return;
    if (!betPanelCanBet()) {
      showBetError('Phiên này đã khóa cược, vui lòng chờ kỳ tiếp theo.');
      return;
    }
    const amount = Number(MM.betAmount);
    if (!Number.isInteger(amount) || amount < 1000) {
      showBetError('Vui lòng chọn mức cược (tối thiểu 1.000đ).');
      return;
    }
    if (amount > 10000000) {
      showBetError('Mức cược tối đa 10.000.000đ mỗi lần.');
      return;
    }
    const btn = $('confirmBetBtn');
    if (btn) btn.disabled = true;
    try {
      const res = await LW.api('/game/bet', {
        method: 'POST',
        body: { type: MM.betSide, amount, roundId: MM.data.round.id }
      });
      sfx.bet();
      if (res.balance != null && LW.user) {
        LW.applyUser(Object.assign({}, LW.user, { balance: res.balance }));
        MM.lastUserJson = JSON.stringify(LW.user);
      }
      toast('Đặt cược ' + categoryLabel(MM.betSide) + ' ' + fmt(amount) + 'đ thành công!', 'success');
      MM.betAmount = 0;
      showBetError('');
      updateBetPanelUI(true);
      loadState(false);
    } catch (err) {
      showBetError(err.message || 'Không thể đặt cược, vui lòng thử lại.');
      if (btn) btn.disabled = false;
    }
  }

  function doubleBet() {
    if (!MM.data || !MM.data.round) return;
    if (!betPanelCanBet()) {
      showBetError('Phiên này đã khóa cược, vui lòng chờ kỳ tiếp theo.');
      return;
    }
    let next = MM.betAmount > 0 ? MM.betAmount * 2 : 10000;
    if (next > 10000000) {
      next = 10000000;
      showBetError('Mức cược tối đa 10.000.000đ mỗi lần.');
    } else {
      showBetError('');
    }
    MM.betAmount = next;
    updateBetPanelUI(true);
    sfx.click();
  }

  async function cancelMyBets() {
    if (!LW.user) {
      LW.openAuthModal('login');
      return;
    }
    try {
      const res = await LW.api('/game/cancel-bet', { method: 'POST', body: {} });
      sfx.click();
      if (res.balance != null && LW.user) {
        LW.applyUser(Object.assign({}, LW.user, { balance: res.balance }));
        MM.lastUserJson = JSON.stringify(LW.user);
      }
      toast('Đã hủy toàn bộ cược trong kỳ này.', 'success');
      loadState(false);
    } catch (err) {
      toast(err.message || 'Không thể hủy cược.', 'error');
    }
  }

  /* ---------- Info modals ---------- */
  function openLayer(el) {
    if (el) el.hidden = false;
  }
  function closeLayer(el) {
    if (el) el.hidden = true;
  }
  function closeAllModals() {
    closeLayer($('infoModal'));
    if (MM.betPanelOpen) closeBetPanel();
  }

  function buildHistoryBody(data) {
    const hist = data.history || [];
    if (!hist.length) {
      return '<div class="md5-activity-empty">Chưa có kỳ nào hoàn tất. Hãy chờ kết quả đầu tiên!</div>' +
        '<div class="md5-rule-card"><h4>Mã MD5 kỳ hiện tại</h4><p>Kỳ <b>#' + data.round.roundNo + '</b> · Mã <b>#' + (data.round.code || '-----') +
        '</b><br><code>Cam kết md5(serverSeed): ' + escapeHtml(data.round.commitment || '') + '</code></p></div>';
    }
    const rows = hist.slice(0, 30).map((r, i) => {
      const cat = r.category || (r.isTriple ? 'bao' : (r.total >= 11 ? 'tai' : 'xiu'));
      const dice = (r.dice || []).map((d) => '<span class="md5-mini-die">' + d + '</span>').join('');
      return '<div class="md5-history-row">' +
        '<span class="h-round">Kỳ #' + r.roundNo + '</span>' +
        '<span class="h-dice">' + dice + '<b style="margin-left:4px;color:#fde047">' + r.total + '</b></span>' +
        '<span><span class="h-result ' + cat + '">' + categoryLabel(cat) + '</span>' +
        '<span class="h-meta">' + (r.md5
          ? 'Mã #' + (r.code || '-----') + ' · MD5 ' + escapeHtml(String(r.md5).slice(0, 12)) + '…'
          : 'Kỳ cũ trước nâng cấp MD5') + '</span></span>' +
        (r.md5 && r.serverSeed
          ? '<button type="button" class="h-copy" data-copy-history="' + i + '">Copy</button>'
          : '<span></span>') +
      '</div>';
    }).join('');
    return '<div class="md5-rule-card"><h4>Minh bạch & xác minh MD5</h4><p>Mỗi kết quả gắn với <code>md5(serverSeed:clientSeed:kỳ)</code>. Bấm <b>Copy</b> ở từng kỳ để lấy đầy đủ serverSeed, clientSeed, hash MD5 và 3 xúc xắc nhằm kiểm chứng.</p></div>' +
      '<div class="md5-history-list">' + rows + '</div>';
  }

  function buildVerifyBody(data) {
    const r = data.round;
    const lr = data.lastRound;
    let html = '<div class="md5-rule-card"><h4>Cam kết kỳ hiện tại</h4>' +
      '<p>Kỳ <b>#' + r.roundNo + '</b> · Mã MD5 <b>#' + (r.code || '-----') + '</b></p>' +
      '<div class="md5-verify-box" style="margin-top:8px">' +
        '<b>commitment</b> = md5(serverSeed) = ' + escapeHtml(r.commitment || 'đang cập nhật') + '<br>' +
        '<b>công thức</b> = md5(serverSeed:clientSeed:' + r.roundNo + ')<br>' +
        '<b>clientSeed</b> = ' + escapeHtml(data.md5 ? data.md5.clientSeed : '') +
      '</div></div>';
    if (lr) {
      html += '<div class="md5-rule-card"><h4>Kết quả kỳ gần nhất — đã công bố serverSeed</h4>' +
        '<p>Kỳ <b>#' + lr.roundNo + '</b> · Xúc xắc <b>' + (lr.dice || []).join(' - ') + '</b> · Tổng <b>' + lr.total + '</b> · ' +
        categoryLabel(lr.category) + '</p>' +
        '<div class="md5-verify-box" style="margin-top:8px">' +
          '<b>serverSeed</b> = ' + escapeHtml(lr.serverSeed || '') + '<br>' +
          '<b>clientSeed</b> = ' + escapeHtml(lr.clientSeed || '') + '<br>' +
          '<b>md5</b> = ' + escapeHtml(lr.md5 || '') + '<br>' +
          '<b>chuỗi xác minh</b> = ' + escapeHtml(lr.verify || '') +
        '</div>' +
        '<div style="margin-top:9px"><button type="button" class="md5-copy-btn" data-copy-last="1">Copy thông tin xác minh</button></div>' +
        '<p style="margin-top:8px;font-size:11px;color:#b89a6f">Cách kiểm chứng: tạo chuỗi <code>serverSeed:clientSeed:kỳ</code> rồi băm MD5, so khớp với <b>md5</b> ở trên. 3 xúc xắc lấy từ 3 byte đầu của hash: <code>mỗi byte % 6 + 1</code>.</p>' +
      '</div>';
    } else {
      html += '<div class="md5-activity-empty">Chưa có kết quả nào hoàn tất để công bố serverSeed.</div>';
    }
    return html;
  }

  function buildStatsBody(data) {
    const hist = data.history || [];
    let tai = 0, xiu = 0, bao = 0;
    for (const r of hist) {
      const cat = r.category || (r.isTriple ? 'bao' : (r.total >= 11 ? 'tai' : 'xiu'));
      if (cat === 'tai') tai++;
      else if (cat === 'xiu') xiu++;
      else bao++;
    }
    const streak = data.stats && data.stats.streak;
    const streakText = streak && streak.count > 0 ? streak.count + ' kỳ ' + categoryLabel(streak.side) + ' liên tiếp' : 'Chưa có chuỗi';
    const chips = hist.slice(0, 24).map((r) => {
      const cat = r.category || (r.isTriple ? 'bao' : (r.total >= 11 ? 'tai' : 'xiu'));
      return '<span class="md5-ball ' + cat + '">' + r.total + '</span>';
    }).join('');
    return '<div class="md5-stats-grid">' +
      '<div class="md5-stat-box tai"><b>' + tai + '</b><span>TÀI</span></div>' +
      '<div class="md5-stat-box xiu"><b>' + xiu + '</b><span>XỈU</span></div>' +
      '<div class="md5-stat-box"><b>' + bao + '</b><span>BÃO</span></div>' +
      '</div>' +
      '<div class="md5-rule-card"><h4>Chuỗi hiện tại</h4><p>' + escapeHtml(streakText) + ' · Mẫu ' + hist.length + ' kỳ gần nhất</p></div>' +
      (chips ? '<div class="md5-rule-card"><h4>24 kỳ gần nhất</h4><div class="md5-table-grid">' + chips + '</div></div>' : '');
  }

  function buildBetSlipBody(data) {
    if (!LW.user) {
      return '<div class="md5-activity-empty">Bạn cần đăng nhập để xem đơn cược.<br><br><button type="button" class="md5-confirm-bet" style="max-width:220px;margin:0 auto" data-open-auth="login">Đăng nhập ngay</button></div>';
    }
    const round = data.round;
    const parts = [];
    if (MM.myBets.tai > 0) parts.push('<div class="md5-rule-card"><h4>Cửa TÀI</h4><p><b>' + fmt(MM.myBets.tai) + 'đ</b> · Thắng nhận ' + fmt(MM.myBets.tai * 2) + 'đ (x2)</p></div>');
    if (MM.myBets.xiu > 0) parts.push('<div class="md5-rule-card"><h4>Cửa XỈU</h4><p><b>' + fmt(MM.myBets.xiu) + 'đ</b> · Thắng nhận ' + fmt(MM.myBets.xiu * 2) + 'đ (x2)</p></div>');
    let html = '<div class="md5-rule-card"><h4>Đơn cược kỳ #' + round.roundNo + '</h4>' +
      (parts.length ? parts.join('') : '<p>Bạn chưa có cược trong kỳ này. Hãy chọn TÀI hoặc XỈU để đặt cược.</p>') +
      '</div>';
    if (data.myLastResult) {
      const mr = data.myLastResult;
      html += '<div class="md5-rule-card"><h4>Kết quả kỳ #' + mr.roundNo + ' của bạn</h4>' +
        '<p>Vốn cược <b>' + fmt(mr.stake) + 'đ</b> · Nhận về <b>' + fmt(mr.payout) + 'đ</b> · ' +
        (mr.net >= 0 ? '<span style="color:#86efac">Lãi ' + fmt(mr.net) + 'đ</span>' : '<span style="color:#fca5a5">Lỗ ' + fmt(-mr.net) + 'đ</span>') + '</p></div>';
    }
    html += '<p style="font-size:11px;color:#b89a6f;text-align:center">Lịch sử cược & giao dịch đầy đủ có tại <a href="/account" style="color:#f8d47c">Trung tâm tài khoản</a>.</p>';
    return html;
  }

  function buildActivityBody(data) {
    const hist = (data.history || []).slice(0, 10);
    let html = '';
    if (data.myLastResult) {
      const mr = data.myLastResult;
      html += '<div class="md5-rule-card"><h4>Kỳ gần nhất của bạn #' + mr.roundNo + '</h4><p>Vốn ' + fmt(mr.stake) + 'đ · Nhận ' + fmt(mr.payout) + 'đ · ' +
        (mr.net >= 0 ? '<span style="color:#86efac">+' + fmt(mr.net) + 'đ</span>' : '<span style="color:#fca5a5">-' + fmt(-mr.net) + 'đ</span>') + '</p></div>';
    }
    if (hist.length) {
      html += '<div class="md5-rule-card"><h4>10 kỳ gần nhất</h4><div class="md5-table-grid">' +
        hist.map((r) => {
          const cat = r.category || (r.isTriple ? 'bao' : (r.total >= 11 ? 'tai' : 'xiu'));
          return '<span class="md5-ball ' + cat + '">' + r.total + '</span>';
        }).join('') + '</div></div>';
    } else {
      html += '<div class="md5-activity-empty">Chưa có hoạt động nào.</div>';
    }
    html += '<div class="md5-rule-card"><h4>Hoạt động khác</h4><p>Xem lịch sử giao dịch, nạp/rút và ưu đãi tại <a href="/account" style="color:#f8d47c">Trung tâm tài khoản</a>.</p></div>';
    return html;
  }

  function buildRankBody() {
    const rows = [
      ['Nguyễn Văn A', '128.560.000'],
      ['Trần Thị B', '96.240.500'],
      ['Lê Văn C', '74.315.000'],
      ['Phạm Minh D', '52.980.000'],
      ['Hoàng E', '41.260.000'],
      ['Đặng F', '33.705.000'],
      ['Bùi G', '28.440.000']
    ].map((row, i) =>
      '<div class="md5-rank-row"><span class="md5-rank-no">' + (i + 1) + '</span><strong>' + row[0] + '</strong><span>' + row[1] + ' 🪙</span></div>'
    ).join('');
    return '<div class="md5-rule-card"><h4>Top hũ hôm nay</h4><p style="font-size:11px;color:#b89a6f">Bảng xếp hạng minh họa trong bản demo.</p></div>' + rows;
  }

  function buildRulesBody(data) {
    const betSec = Math.round((data.config.betMs || 15000) / 1000);
    const rollSec = Math.round((data.config.rollMs || 5000) / 1000);
    return '<div class="md5-rule-card"><h4>Cách chơi</h4><p>Mỗi kỳ lắc <b>3 xúc xắc</b>. Tổng <b>11 – 18</b> là <b>TÀI</b>, tổng <b>3 – 10</b> là <b>XỈU</b>. Đặt cược trước khi hết giờ nhận cược; kết quả công bố sau khi lắc.</p></div>' +
      '<div class="md5-rule-card"><h4>Trả thưởng</h4><p>TÀI hoặc XỈU thắng nhân <b>x2</b> tiền cược. Nếu 3 xúc xắc giống nhau (BÃO) thì cả TÀI và XỈU đều thua.</p></div>' +
      '<div class="md5-rule-card"><h4>Thời gian & mức cược</h4><p><b>' + betSec + ' giây</b> nhận cược · <b>' + rollSec + ' giây</b> lắc & công bố. Mức cược từ <b>' + fmt(data.config.minBet) + 'đ</b> đến <b>' + fmt(data.config.maxBet) + 'đ</b> mỗi lần.</p></div>' +
      '<div class="md5-rule-card"><h4>Minh bạch MD5</h4><p>Mỗi kỳ có <code>serverSeed</code> ngẫu nhiên (32 ký tự hex) được giữ bí mật trong lúc nhận cược. Hash kết quả: <code>md5(serverSeed:clientSeed:kỳ)</code> với <code>clientSeed = ' + escapeHtml(data.md5 ? data.md5.clientSeed : '') + '</code>. 3 xúc xắc lấy từ 3 byte đầu của hash: mỗi byte <code>% 6 + 1</code>. Trước khi lắc hệ thống công bố cam kết <code>md5(serverSeed)</code>; sau khi có kết quả, <code>serverSeed</code> được công bố để kiểm chứng.</p></div>' +
      '<div class="md5-rule-card"><h4>Lưu ý</h4><p>Đây là bản demo giải trí: tiền, kết quả và phần thưởng là dữ liệu mô phỏng, không sử dụng tiền thật.</p></div>';
  }

  function buildChatBody() {
    const log = MM.chat.map((m) =>
      '<div><b>' + escapeHtml(m.name) + ':</b> ' + (m.system ? '<span style="color:#fde68a">' + escapeHtml(m.text) + '</span>' : escapeHtml(m.text)) + '</div>'
    ).join('');
    return '<div class="md5-chat-log" id="chatLog">' + log + '</div>' +
      '<form class="md5-chat-form" id="chatForm"><input type="text" id="chatInput" maxlength="120" placeholder="Nhập tin nhắn... (demo)" autocomplete="off"><button type="submit">Gửi</button></form>';
  }

  function openInfoModal(kind) {
    const data = MM.data;
    if (!data) {
      toast('Đang tải dữ liệu, vui lòng thử lại.', 'info');
      return;
    }
    const title = $('infoModalTitle');
    const body = $('infoModalBody');
    if (!title || !body) return;
    if (kind === 'history') {
      title.textContent = 'LỊCH SỬ KẾT QUẢ & XÁC MINH MD5';
      body.innerHTML = buildHistoryBody(data);
    } else if (kind === 'rules') {
      title.textContent = 'LUẬT CHƠI & XÁC MINH MD5';
      body.innerHTML = buildRulesBody(data);
    } else if (kind === 'verify') {
      title.textContent = 'XÁC MINH MD5 MINH BẠCH';
      body.innerHTML = buildVerifyBody(data);
    } else if (kind === 'stats') {
      title.textContent = 'THỐNG KÊ CẦU TÀI XỈU';
      body.innerHTML = buildStatsBody(data);
    } else if (kind === 'betSlip') {
      title.textContent = 'ĐƠN CƯỢC CỦA TÔI';
      body.innerHTML = buildBetSlipBody(data);
    } else if (kind === 'activity') {
      title.textContent = 'HOẠT ĐỘNG GẦN ĐÂY';
      body.innerHTML = buildActivityBody(data);
    } else if (kind === 'rank') {
      title.textContent = 'TOP HŨ';
      body.innerHTML = buildRankBody();
    } else if (kind === 'chat') {
      title.textContent = 'PHÒNG CHAT';
      body.innerHTML = buildChatBody();
    } else {
      title.textContent = 'THÔNG TIN';
      body.innerHTML = '<div class="md5-activity-empty">Không có nội dung.</div>';
    }
    openLayer($('infoModal'));
    sfx.click();
  }

  /* ---------- Event wiring ---------- */
  document.addEventListener('click', (e) => {
    const closer = e.target.closest('[data-close-modal]');
    if (closer) {
      const layer = closer.closest('.md5-modal-layer');
      if (layer) closeLayer(layer);
      return;
    }
    const modalBtn = e.target.closest('[data-modal]');
    if (modalBtn) {
      e.preventDefault();
      openInfoModal(modalBtn.dataset.modal);
      return;
    }
    const betBtn = e.target.closest('.md5-bet-btn');
    if (betBtn) {
      openBetPanel(betBtn.dataset.side);
      return;
    }
    const chip = e.target.closest('#betAmounts .md5-pchip');
    if (chip) {
      const amount = Number(chip.dataset.amount);
      if (amount > 10000000) {
        showBetError('Mức cược tối đa 10.000.000đ mỗi lần.');
        return;
      }
      MM.betAmount = amount;
      showBetError('');
      updateBetPanelUI(true);
      sfx.click();
      return;
    }
    if (e.target.closest('#x2Btn')) {
      doubleBet();
      return;
    }
    if (e.target.closest('#confirmBetBtn')) {
      confirmBet();
      return;
    }
    if (e.target.closest('#betPanelCancel')) {
      closeBetPanel();
      sfx.click();
      return;
    }
    if (e.target.closest('[data-cancel-bet]')) {
      cancelMyBets();
      return;
    }
    if (e.target.closest('#copyBtn')) {
      copyText(currentRoundCopyText());
      return;
    }
    const histCopy = e.target.closest('[data-copy-history]');
    if (histCopy) {
      const idx = Number(histCopy.dataset.copyHistory);
      const r = MM.data && MM.data.history ? MM.data.history[idx] : null;
      if (r) copyText(verifyText(r));
      return;
    }
    if (e.target.closest('[data-copy-last]')) {
      const r = MM.data ? MM.data.lastRound : null;
      if (r) copyText(verifyText(r));
      else toast('Chưa có kỳ nào hoàn tất.', 'info');
      return;
    }
    const tableCard = e.target.closest('[data-table-idx]');
    if (tableCard) {
      MM.selectedTable = Number(tableCard.dataset.tableIdx) || 0;
      renderTables(MM.data ? MM.data.md5Tables : []);
      const t = MM.data && MM.data.md5Tables ? MM.data.md5Tables[MM.selectedTable] : null;
      if (t) toast('Đã chọn bàn ' + t.name, 'info');
      sfx.click();
      updateTickerAndPhase();
      return;
    }
    if (e.target.closest('#tablesToggle')) {
      toggleSidebar();
      return;
    }
    if (e.target.closest('#tableSideClose')) {
      closeSidebar();
      return;
    }
    if (e.target.closest('#sidebarBackdrop')) {
      closeSidebar();
      return;
    }
    if (e.target.closest('#soundToggle')) {
      MM.soundOn = !MM.soundOn;
      try { localStorage.setItem('lw_md5_sound', MM.soundOn ? '1' : '0'); } catch (_) { /* ignore */ }
      syncSoundUI();
      if (MM.soundOn) sfx.click();
      return;
    }
    if (e.target.closest('#resultTab')) {
      openInfoModal('history');
      return;
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'chatForm') {
      e.preventDefault();
      const input = $('chatInput');
      const text = input ? input.value.trim() : '';
      if (!text) return;
      MM.chat.push({ name: LW.user ? LW.user.username : 'Khách', text });
      if (MM.chat.length > 30) MM.chat.shift();
      input.value = '';
      const body = $('infoModalBody');
      if (body) {
        body.innerHTML = buildChatBody();
        const log = $('chatLog');
        if (log) log.scrollTop = log.scrollHeight;
        const newInput = $('chatInput');
        if (newInput) newInput.focus();
      }
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (MM.betPanelOpen || ($('infoModal') && !$('infoModal').hidden)) {
      e.preventDefault();
      closeAllModals();
    }
    if (isMobileLayout()) closeSidebar();
  });

  window.addEventListener('resize', () => {
    if (!isMobileLayout()) {
      const layout = document.querySelector('.md5-layout');
      if (layout) layout.classList.remove('sidebar-open');
      const backdrop = $('sidebarBackdrop');
      if (backdrop) backdrop.hidden = true;
    }
  });

  window.addEventListener('lw:user', (e) => {
    if (MM.applyingUser) return;
    if (e && e.detail && e.detail.user) {
      MM.lastUserJson = JSON.stringify(e.detail.user);
      loadState(false);
    } else {
      MM.lastUserJson = 'null';
      updateMyBetsUI();
    }
  });

  /* ---------- Splash loading ---------- */
  function initSplash() {
    const splash = $('splash');
    if (!splash) return;
    const bar = $('splashBar');
    const text = $('splashText');
    const sparks = $('splashSparks');
    if (sparks) {
      for (let i = 0; i < 28; i++) {
        const sp = document.createElement('span');
        sp.className = 'md5-spark';
        const size = 2 + Math.random() * 4;
        sp.style.left = (4 + Math.random() * 92) + '%';
        sp.style.top = (12 + Math.random() * 78) + '%';
        sp.style.width = size.toFixed(1) + 'px';
        sp.style.height = size.toFixed(1) + 'px';
        sp.style.setProperty('--dur', (4.5 + Math.random() * 5) + 's');
        sp.style.setProperty('--delay', (-Math.random() * 6) + 's');
        sp.style.setProperty('--dx', ((Math.random() * 80) - 40).toFixed(0) + 'px');
        sparks.appendChild(sp);
      }
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      splash.classList.add('hide');
      setTimeout(() => { splash.hidden = true; }, 640);
    };
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = reduced ? 420 : 1650;
    const start = performance.now();
    const step = (ts) => {
      if (done) return;
      const p = Math.min(1, (ts - start) / dur);
      const eased = 1 - Math.pow(1 - p, 2.1);
      const pct = Math.round(eased * 100);
      if (bar) bar.style.width = pct + '%';
      if (text) text.textContent = 'LuckyWin game đang tải... ' + pct + '%';
      if (p < 1) requestAnimationFrame(step);
      else setTimeout(finish, 180);
    };
    requestAnimationFrame(step);
    splash.addEventListener('click', finish);
  }

  initSplash();
  syncSoundUI();

  if (LW && LW.ready && typeof LW.ready.then === 'function') {
    LW.ready.then(() => {
      startPolling();
    }).catch(() => {
      startPolling();
    });
  } else {
    startPolling();
  }
})();
