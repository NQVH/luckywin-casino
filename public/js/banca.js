/* ===== LuckyWin — Bắn Cá Casino standalone (assets from casino-master) ===== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const BASE_H = 720;
  const CANNON_DOCK = 90;
  let W = 1280;
  let H = BASE_H;
  const START_COINS = 10000;
  const BETS = [
    { cost: 100, mult: 1, label: 'x1' },
    { cost: 300, mult: 3, label: 'x3' },
    { cost: 500, mult: 5, label: 'x5' },
    { cost: 1000, mult: 10, label: 'x10' }
  ];
  const ROOMS = [
    { id: 0, name: 'Rạn San Hô', sub: 'Cá nhỏ · Dễ săn', desc: 'Đàn cá nhỏ bơi nhanh, phù hợp khởi động và làm quen tay bắn.', min: 30, max: 122, spawn: 0.66, maxFish: 15, tier: 1.0 },
    { id: 1, name: 'Vịnh Đại Dương', sub: 'Cá vừa · Nhịp nhanh', desc: 'Nhiều cá vừa và cá màu, thưởng cao hơn, nhịp bơi dày hơn.', min: 30, max: 162, spawn: 0.58, maxFish: 16, tier: 1.05 },
    { id: 2, name: 'Rừng Cỏ Biển', sub: 'Cá vừa & cá lớn', desc: 'Cá lớn bắt đầu xuất hiện, cần bắn nhiều phát để hạ.', min: 60, max: 236, spawn: 0.58, maxFish: 15, tier: 1.1 },
    { id: 3, name: 'Hang Đá Xanh', sub: 'Cá lớn · Thưởng cao', desc: 'Hang đá sâu với đàn cá lớn, thưởng lớn và boss bắt đầu ghé.', min: 100, max: 332, spawn: 0.66, maxFish: 13, tier: 1.15 },
    { id: 4, name: 'Miệng Núi Lửa', sub: 'Boss & cá khổng lồ', desc: 'Vùng núi lửa nguy hiểm: cá khổng lồ, boss máu dày, thưởng cực lớn.', min: 150, max: 520, spawn: 0.78, maxFish: 11, tier: 1.22 },
    { id: 5, name: 'Thủy Cung Băng', sub: 'Boss · Cá vàng may mắn', desc: 'Thủy cung sâu thẳm có cá vàng may mắn 12.000 coin và đủ loại boss.', min: 100, max: 520, spawn: 0.7, maxFish: 13, tier: 1.3, bonus: true }
  ];

  const IMG_FILES = [
    'bg_0.png', 'bg_1.png', 'bg_2.png', 'bg_3.png', 'bg_4.png', 'bg_5.png',
    'fish_move1.png', 'fish_move2.png', 'fish_dead.png', 'bullet.png',
    'cannon_base.png', 'cannon_metal.png', 'gold_ring.png', 'pos_arrow.png',
    'sk_3.png', 'sk_4.png', 'sk_5.png', 'sk_6.png', 'sk_7.png',
    'btn_exit.png', 'btn_play.png', 'btn_help.png', 'btn_quit.png', 'coin_0.png'
  ];
  const SOUNDS = {
    bgm: ['MUSIC_BACK_04.mp3', 0.6, true],
    start: ['SMALL_BEGIN.mp3', 0.45],
    exit: ['CHANGE_SCENE.mp3', 0.4],
    coin: ['coin.mp3', 0.42],
    coinfly: ['coinfly.mp3', 0.3],
    combo: ['combo.mp3', 0.35],
    hit: ['SHELL_8.mp3', 0.3],
    boom: ['SmashFail.mp3', 0.38],
    boss: ['PROP_ARMOUR_PIERCING.mp3', 0.5],
    skill: ['special_shoot.mp3', 0.55],
    skillHit: ['SmashFail.mp3', 0.42],
    click: ['CoinLightMove.mp3', 0.28]
  };

  const canvas = $('bcaCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  if (!canvas || !ctx) return;

  const state = {
    ready: false,
    running: false,
    starting: false,
    startToken: 0,
    rafId: 0,
    lastTs: 0,
    elapsed: 0,
    activeRoom: ROOMS[0],
    betLevel: 0,
    coins: START_COINS,
    walletMode: false,
    pendingDelta: 0,
    syncTimer: 0,
    syncSending: false,
    caught: 0,
    totalWon: 0,
    combo: 0,
    comboTimer: 0,
    energy: 0,
    autoFire: false,
    firing: false,
    soundOn: true,
    aim: { x: W / 2, y: 200 },
    cannon: { x: W / 2, y: H - 96 - CANNON_DOCK, angle: -Math.PI / 2, recoil: 0, flash: 0 },
    lastShotAt: 0,
    spawnTimer: 0.2,
    kingTimer: 16,
    shake: 0,
    screenFlash: 0,
    hintTimer: 0,
    fishes: [],
    bullets: [],
    deadAnims: [],
    explosions: [],
    zaps: [],
    floats: [],
    particles: [],
    coinsFx: [],
    bubbles: []
  };

  let ATLAS = null;
  const IMGS = {};
  let FISH_TYPES = [];
  let bgmAudio = null;
  const audioPools = {};
  const audioIdx = {};

  try {
    state.soundOn = localStorage.getItem('lw_banca_sound') !== '0';
  } catch (_) { /* ignore */ }

  const LW = () => window.LW || null;
  const lwUser = () => (window.LW && window.LW.user) || null;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  function fmt(n) {
    return Math.round(Number(n) || 0).toLocaleString('vi-VN');
  }
  function currentBet() {
    return BETS[state.betLevel] || BETS[0];
  }
  function comboMult() {
    return 1 + Math.min(Math.max(state.combo - 1, 0), 10) * 0.1;
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  /* ---------- Sounds ---------- */
  function initSounds() {
    Object.keys(SOUNDS).forEach((key) => {
      const [file, vol, loop] = SOUNDS[key];
      if (key === 'bgm') {
        bgmAudio = new Audio('/assets/banca/snd/' + file);
        bgmAudio.loop = true;
        bgmAudio.preload = 'auto';
        bgmAudio.volume = state.soundOn ? vol : 0;
        return;
      }
      const pool = [];
      const count = (key === 'shoot') ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const a = new Audio('/assets/banca/snd/' + file);
        a.preload = 'auto';
        pool.push(a);
      }
      audioPools[key] = pool;
      audioIdx[key] = 0;
    });
    for (let i = 0; i < 6; i++) {
      const a = new Audio('/assets/banca/snd/small_' + i + '.mp3');
      a.preload = 'auto';
      (audioPools['shoot' + i] = [a]);
      audioIdx['shoot' + i] = 0;
    }
  }
  function playSfx(key, volScale, rate) {
    if (!state.soundOn) return;
    const def = SOUNDS[key];
    if (!def && !key.startsWith('shoot')) return;
    const baseVol = def ? def[1] : 0.52;
    const pool = audioPools[key];
    if (!pool || !pool.length) return;
    const i = audioIdx[key] = (audioIdx[key] + 1) % pool.length;
    const a = pool[i];
    try {
      a.pause();
      a.currentTime = 0;
      a.volume = clamp(baseVol * (volScale == null ? 1 : volScale), 0, 1);
      a.playbackRate = rate || 1;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) { /* ignore */ }
  }
  function playShoot() {
    const i = Math.floor(Math.random() * 6);
    playSfx('shoot' + i, 1, 0.92 + Math.random() * 0.2);
  }
  function startBgm() {
    if (!bgmAudio) return;
    bgmAudio.volume = state.soundOn ? SOUNDS.bgm[1] : 0;
    if (!state.soundOn) return;
    try {
      const p = bgmAudio.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) { /* ignore */ }
  }
  function stopBgm() {
    if (bgmAudio) {
      try { bgmAudio.pause(); } catch (_) { /* ignore */ }
    }
  }
  function resumeBgmOnGesture() {
    if (!state.running || !state.soundOn || !bgmAudio) return;
    if (bgmAudio.paused) startBgm();
  }
  document.addEventListener('pointerdown', resumeBgmOnGesture, { passive: true });
  document.addEventListener('touchstart', resumeBgmOnGesture, { passive: true });
  document.addEventListener('keydown', resumeBgmOnGesture);
  function syncSoundUI() {
    const btn = $('bcaSound');
    if (!btn) return;
    btn.textContent = state.soundOn ? '🔊' : '🔇';
    btn.setAttribute('aria-pressed', String(state.soundOn));
    if (bgmAudio) bgmAudio.volume = state.soundOn ? SOUNDS.bgm[1] : 0;
  }
  function toast(msg, kind) {
    if (window.LW && typeof window.LW.toast === 'function') window.LW.toast(msg, kind || 'info');
  }

  /* ---------- Wallet sync ---------- */
  function applyCoins(delta) {
    state.coins = Math.max(0, state.coins + delta);
    if (state.walletMode) {
      state.pendingDelta += delta;
      scheduleWalletSync();
    }
  }
  function scheduleWalletSync() {
    if (!state.walletMode || state.syncTimer) return;
    state.syncTimer = window.setTimeout(() => {
      state.syncTimer = 0;
      flushWalletSync(false);
    }, 850);
  }
  async function flushWalletSync(keepalive) {
    if (!state.walletMode || !lwUser()) return;
    if (state.syncSending) {
      if (keepalive) {
        for (let i = 0; i < 8 && state.syncSending; i++) {
          await new Promise((r) => setTimeout(r, 60));
        }
      } else {
        scheduleWalletSync();
        return;
      }
    }
    const delta = Math.round(state.pendingDelta);
    if (!delta) return;
    state.pendingDelta -= delta;
    state.syncSending = true;
    try {
      const res = await fetch('/api/fish/sync', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: !!keepalive,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'sync failed');
      if (data.balance != null && window.LW && window.LW.applyUser) {
        const cur = lwUser();
        if (cur) window.LW.applyUser(Object.assign({}, cur, { balance: data.balance }));
      }
      const applied = Number(data.applied != null ? data.applied : delta);
      if (applied !== delta) {
        state.coins = Math.max(0, state.coins + (applied - delta));
        updateHud();
        if (state.running && state.coins < BETS[0].cost) showRefill();
      }
    } catch (_) {
      state.pendingDelta += delta;
      if (!keepalive) scheduleWalletSync();
    } finally {
      state.syncSending = false;
      if (state.pendingDelta && !keepalive) scheduleWalletSync();
    }
  }

  /* ---------- Assets ---------- */
  function setLoadProgress(pct, text) {
    const bar = $('bcaLoadBar');
    const txt = $('bcaLoadText');
    if (bar) bar.style.width = clamp(pct, 0, 100) + '%';
    if (txt && text) txt.textContent = text;
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Không tải được ' + src));
      img.src = src;
    });
  }
  async function loadAssets() {
    setLoadProgress(4, 'Đang tải cấu hình hoạt ảnh...');
    const res = await fetch('/assets/banca/atlas.json');
    if (!res.ok) throw new Error('Không tải được atlas.json');
    ATLAS = await res.json();
    const files = IMG_FILES.slice();
    let done = 0;
    await Promise.all(files.map(async (file) => {
      try {
        const img = await loadImage('/assets/banca/img/' + file);
        IMGS[file] = img;
      } catch (_) { /* optional asset */ }
      done += 1;
      setLoadProgress(8 + (done / files.length) * 86, 'Đang tải kho hình ảnh... ' + Math.round((done / files.length) * 100) + '%');
    }));
  }

  function buildFishTypes() {
    FISH_TYPES = [];
    const sources = [
      ['fish1', 'fishMove_'],
      ['fish2', 'fishMove_']
    ];
    for (const [atlasKey, prefix] of sources) {
      const groups = (ATLAS[atlasKey] && ATLAS[atlasKey].groups) || {};
      for (const [group, data] of Object.entries(groups)) {
        if (!group.startsWith(prefix)) continue;
        const numMatch = group.match(/(\d+)$/);
        const num = numMatch ? Number(numMatch[1]) : 0;
        const size = Math.max(data.w, data.h);
        const reward = Math.max(100, Math.round((size * size / 22) / 50) * 50);
        const hp = Math.max(1, Math.round(size / 75));
        const speed = Math.max(42, 150 - size * 0.22);
        FISH_TYPES.push({
          id: group, atlas: atlasKey, group, num,
          w: data.w, h: data.h, size, reward, hp, speed,
          weight: Math.max(1, Math.round(1300 / (size + 65))),
          boss: size >= 255
        });
      }
    }
    const kingGroup = (ATLAS.fish1 && ATLAS.fish1.groups && ATLAS.fish1.groups['fish_king']) || null;
    if (kingGroup) {
      FISH_TYPES.push({
        id: 'fish_king', atlas: 'fish1', group: 'fish_king', num: 0,
        w: kingGroup.w, h: kingGroup.h, size: 140, reward: 12000, hp: 12, speed: 95,
        weight: 2, boss: true, special: 'king'
      });
    }
  }

  /* ---------- Atlas drawing ---------- */
  function drawFrame(atlasKey, group, frameIndex, x, y, scale, flip, rot, alpha) {
    const at = ATLAS[atlasKey];
    if (!at) return;
    const g = at.groups[group];
    const img = IMGS[at.texture.split('/').pop()];
    if (!g || !img) return;
    const frames = g.frames;
    if (!frames || !frames.length) return;
    const fr = frames[((Math.floor(frameIndex) % frames.length) + frames.length) % frames.length];
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    const sc = scale == null ? 1 : scale;
    if (fr.rot) {
      ctx.rotate(-Math.PI / 2);
      const dw = fr.h * sc;
      const dh = fr.w * sc;
      ctx.drawImage(img, fr.x, fr.y, fr.h, fr.w, -dw / 2, -dh / 2, dw, dh);
    } else {
      const dw = fr.w * sc;
      const dh = fr.h * sc;
      ctx.drawImage(img, fr.x, fr.y, fr.w, fr.h, -dw / 2, -dh / 2, dw, dh);
    }
    ctx.restore();
  }

  /* ---------- Lobby UI ---------- */
  function renderRooms() {
    const grid = $('bcaRoomGrid');
    if (!grid) return;
    grid.innerHTML = ROOMS.map((r) =>
      '<button type="button" class="bca-room-card" data-room="' + r.id + '">' +
        '<span class="bca-room-thumb">' +
          '<img src="/assets/banca/img/bg_' + r.id + '.png" alt="' + esc(r.name) + '" loading="lazy">' +
          '<span class="bca-room-badge">PHÒNG ' + (r.id + 1) + '</span>' +
        '</span>' +
        '<span class="bca-room-body">' +
          '<strong>' + esc(r.name) + '</strong>' +
          '<small>' + esc(r.desc) + '</small>' +
          '<span class="bca-room-foot"><span>Cược 100 – 1.000</span><em>Chơi ngay →</em></span>' +
        '</span>' +
      '</button>'
    ).join('');
  }
  function updateLobbyIdentity() {
    const user = lwUser();
    const note = $('bcaWalletNote');
    if (note) {
      note.textContent = user
        ? '🪙 Ví demo: ' + fmt(user.balance) + 'đ · Sẵn sàng săn cá!'
        : 'Khách: chơi thử 10.000 xu · Đăng nhập để dùng coin demo';
      note.classList.toggle('is-user', !!user);
    }
  }
  function updateIdentityUI() {
    const user = lwUser();
    const tag = state.walletMode ? 'Ví demo' : 'Chơi thử';
    if ($('bcaWalletTag')) $('bcaWalletTag').textContent = tag;
    if ($('bcaDockWallet')) $('bcaDockWallet').textContent = tag;
    if ($('bcaUsername')) $('bcaUsername').textContent = user ? user.username : 'Khách';
    if ($('bcaAvatar')) $('bcaAvatar').textContent = user ? user.username.slice(0, 1).toUpperCase() : 'K';
  }

  /* ---------- Game state ---------- */
  function updateHud() {
    if ($('bcaCoins')) $('bcaCoins').textContent = fmt(state.coins);
    if ($('bcaCaught')) $('bcaCaught').textContent = fmt(state.caught);
    if ($('bcaCombo')) $('bcaCombo').textContent = 'x' + (Math.round(comboMult() * 10) / 10);
    if ($('bcaComboWrap')) $('bcaComboWrap').classList.toggle('hot', state.combo >= 3);
    if ($('bcaDockBalance')) $('bcaDockBalance').textContent = fmt(state.coins);
    const pct = clamp(state.energy, 0, 100);
    if ($('bcaSkillPct')) $('bcaSkillPct').textContent = Math.floor(pct) + '%';
    if ($('bcaSkillFill')) $('bcaSkillFill').style.width = pct + '%';
    if ($('bcaSkillBtn')) $('bcaSkillBtn').classList.toggle('ready', pct >= 100);
  }
  function updateBetUI() {
    const btns = $('bcaBets');
    if (!btns) return;
    btns.querySelectorAll('.bca-bet-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.bet) === state.betLevel);
    });
  }
  function setBetLevel(index) {
    const i = clamp(Number(index) || 0, 0, BETS.length - 1);
    if (i === state.betLevel) return;
    state.betLevel = i;
    updateBetUI();
    playSfx('click', 0.8);
  }
  function toggleAutoFire() {
    if (!state.running) return;
    state.autoFire = !state.autoFire;
    const btn = $('bcaAuto');
    if (btn) {
      btn.classList.toggle('active', state.autoFire);
      btn.setAttribute('aria-pressed', String(state.autoFire));
    }
    playSfx('click', 0.8);
  }
  function toggleSound() {
    state.soundOn = !state.soundOn;
    try { localStorage.setItem('lw_banca_sound', state.soundOn ? '1' : '0'); } catch (_) { /* ignore */ }
    syncSoundUI();
    if (state.soundOn) {
      playSfx('click', 0.8);
      if (state.running) startBgm();
    }
  }
  function syncFullscreenUI() {
    const btn = $('bcaFullscreen');
    if (!btn) return;
    const on = !!document.fullscreenElement;
    const ico = btn.querySelector('.bca-fs-ico');
    if (ico) ico.textContent = on ? '🗗' : '⛶';
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.title = on ? 'Thoát toàn màn hình (F)' : 'Toàn màn hình (F)';
  }
  function toggleFullscreen() {
    const el = $('bcaGame') || document.documentElement;
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => toast('Trình duyệt không cho phép toàn màn hình', 'info'));
      } else {
        toast('Trình duyệt không hỗ trợ toàn màn hình', 'info');
      }
    } catch (_) { /* ignore */ }
    playSfx('click', 0.7);
  }
  document.addEventListener('fullscreenchange', () => {
    syncFullscreenUI();
    if (state.running) requestAnimationFrame(resizeCanvas);
  });
  function showRefill() {
    state.firing = false;
    state.autoFire = false;
    const autoBtn = $('bcaAuto');
    if (autoBtn) {
      autoBtn.classList.remove('active');
      autoBtn.setAttribute('aria-pressed', 'false');
    }
    const title = $('bcaRefillTitle');
    const text = $('bcaRefillText');
    const btn = $('bcaRefillBtn');
    const wallet = state.walletMode;
    if (title) title.textContent = wallet ? 'Hết số dư demo!' : 'Hết xu demo!';
    if (text) {
      text.textContent = wallet
        ? 'Số dư demo không đủ để bắn tiếp. Vui lòng nạp thêm coin demo hoặc liên hệ admin.'
        : 'Bạn đã dùng hết xu demo. Nhấn để nhận 10.000 xu chơi tiếp.';
    }
    if (btn) btn.textContent = wallet ? 'Về trang tài khoản' : 'Chơi lại · Nhận 10.000 xu';
    const panel = $('bcaRefill');
    if (panel) panel.hidden = false;
  }
  function hideRefill() {
    const panel = $('bcaRefill');
    if (panel) panel.hidden = true;
  }

  function resetRoundCoins(startCoins) {
    state.coins = Math.max(0, Math.round(Number(startCoins) || 0));
    state.caught = 0;
    state.totalWon = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.energy = 0;
    state.betLevel = 0;
    state.autoFire = false;
    state.firing = false;
    state.fishes = [];
    state.bullets = [];
    state.deadAnims = [];
    state.explosions = [];
    state.zaps = [];
    state.floats = [];
    state.particles = [];
    state.coinsFx = [];
    state.elapsed = 0;
    state.lastShotAt = 0;
    state.spawnTimer = 0.15;
    state.kingTimer = 15;
    state.shake = 0;
    state.screenFlash = 0;
    state.lastTs = 0;
    state.cannon.x = W / 2;
    state.cannon.y = H - 96 - CANNON_DOCK;
    state.cannon.angle = -Math.PI / 2;
    state.cannon.recoil = 0;
    state.cannon.flash = 0;
    state.aim = { x: W / 2, y: 180 };
    const autoBtn = $('bcaAuto');
    if (autoBtn) {
      autoBtn.classList.remove('active');
      autoBtn.setAttribute('aria-pressed', 'false');
    }
    hideRefill();
    updateBetUI();
    updateHud();
    initBubbles();
    const prefill = Math.min(6, roomMaxFish());
    for (let i = 0; i < prefill; i++) spawnFish(true);
  }

  async function enterRoom(room) {
    if (state.running || state.starting) return;
    state.starting = true;
    const token = ++state.startToken;
    const wallet = !!lwUser();
    state.walletMode = wallet;
    let startCoins = START_COINS;
    if (wallet) {
      await flushWalletSync(true);
      if (token !== state.startToken) { state.starting = false; return; }
      try {
        const fresh = await window.LW.refreshUser();
        if (fresh) startCoins = Math.max(0, Math.round(Number(fresh.balance) || 0));
      } catch (_) {
        startCoins = Math.max(0, Math.round(Number((lwUser() && lwUser().balance) || 0)));
      }
      if (token !== state.startToken) { state.starting = false; return; }
    }
    state.pendingDelta = 0;
    state.activeRoom = room;
    if ($('bcaRoomName')) $('bcaRoomName').textContent = room.name;
    if ($('bcaRoomSub')) $('bcaRoomSub').textContent = room.sub;
    updateIdentityUI();
    resetRoundCoins(wallet ? startCoins : START_COINS);
    $('bcaLobby').hidden = true;
    $('bcaGame').hidden = false;
    resizeCanvas();
    state.running = true;
    state.starting = false;
    state.lastTs = 0;
    cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(loop);
    startBgm();
    playSfx('start');
    clearTimeout(state.hintTimer);
    const hint = $('bcaHint');
    if (hint) {
      hint.classList.remove('fade');
      state.hintTimer = setTimeout(() => hint.classList.add('fade'), 4800);
    }
    if (state.coins < BETS[0].cost) showRefill();
  }

  async function exitRoom() {
    if (!state.running) return;
    state.startToken += 1;
    state.running = false;
    cancelAnimationFrame(state.rafId);
    state.firing = false;
    state.autoFire = false;
    stopBgm();
    playSfx('exit', 0.8);
    if (state.walletMode) {
      try { await flushWalletSync(true); } catch (_) { /* ignore */ }
    }
    if (document.fullscreenElement) {
      try { document.exitFullscreen().catch(() => {}); } catch (_) { /* ignore */ }
    }
    $('bcaGame').hidden = true;
    $('bcaLobby').hidden = false;
    if (window.LW && typeof window.LW.refreshUser === 'function' && lwUser()) {
      try { await window.LW.refreshUser(); } catch (_) { /* ignore */ }
    }
    updateLobbyIdentity();
  }

  /* ---------- Fish spawning ---------- */
  function pickFishDef() {
    const room = state.activeRoom;
    const pool = FISH_TYPES.filter((t) => !t.special && t.size >= room.min && t.size <= room.max);
    const hasBoss = state.fishes.some((f) => f.boss);
    const list = pool.filter((t) => !(t.boss && hasBoss));
    const arr = list.length ? list : pool;
    if (!arr.length) return FISH_TYPES[0];
    let total = 0;
    for (const t of arr) total += t.weight;
    let r = Math.random() * total;
    for (const t of arr) {
      r -= t.weight;
      if (r <= 0) return t;
    }
    return arr[arr.length - 1];
  }
  function spawnFish(prefill, forcedDef) {
    if (!ATLAS || !FISH_TYPES.length) return;
    const def = forcedDef || pickFishDef();
    if (!def) return;
    const room = state.activeRoom;
    const sc = def.boss ? rand(0.82, 1.02) : rand(0.86, 1.12);
    const halfW = def.w * sc / 2;
    const halfH = def.h * sc / 2;
    const dir = Math.random() < 0.5 ? 1 : -1;
    let x;
    if (prefill) {
      x = rand(halfW + 30, W - halfW - 30);
    } else {
      x = dir > 0 ? -halfW - 24 : W + halfW + 24;
    }
    const padTop = Math.min(95, def.h * 0.22) + 74;
    const padBottom = Math.min(120, def.h * 0.25) + 150;
    const minY = padTop;
    const maxY = Math.max(minY + 30, H - padBottom);
    const y = prefill ? rand(minY, maxY) : rand(minY + 10, maxY - 10);
    const f = {
      def,
      x,
      baseY: y,
      y,
      dir,
      scale: sc,
      speed: def.speed * rand(0.82, 1.18) * (room.id >= 3 ? 1.06 : 1),
      amp: def.boss ? rand(6, 16) : rand(14, 32),
      phase: Math.random() * Math.PI * 2,
      frameT: Math.random() * 6,
      animRate: rand(8.5, 12),
      hp: def.hp,
      maxHp: def.hp,
      reward: def.reward,
      boss: !!def.boss,
      hitFlash: 0,
      special: def.special || null
    };
    state.fishes.push(f);
  }
  function roomMaxFish() {
    return Math.max(5, Math.round(state.activeRoom.maxFish * clamp(W / 1280, 0.45, 1.35)));
  }
  function initBubbles() {
    state.bubbles = [];
    for (let i = 0; i < 18; i++) {
      state.bubbles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(2, 7),
        speed: rand(18, 50),
        wob: Math.random() * Math.PI * 2
      });
    }
  }

  /* ---------- Shooting & catching ---------- */
  function muzzlePos() {
    const c = state.cannon;
    const len = 62;
    return { x: c.x + Math.cos(c.angle) * len, y: c.y + Math.sin(c.angle) * len };
  }
  function fireBullet(now) {
    if (!state.running) return;
    if (state.coins < BETS[0].cost) {
      if (!state.bullets.length) showRefill();
      return;
    }
    if (now - state.lastShotAt < 140) return;
    if (state.coins < currentBet().cost) {
      let idx = BETS.length - 1;
      while (idx > 0 && BETS[idx].cost > state.coins) idx--;
      state.betLevel = idx;
      updateBetUI();
    }
    state.lastShotAt = now;
    const bet = currentBet();
    applyCoins(-bet.cost);
    const m = muzzlePos();
    const speed = 1050;
    state.bullets.push({
      x: m.x,
      y: m.y,
      vx: Math.cos(state.cannon.angle) * speed,
      vy: Math.sin(state.cannon.angle) * speed,
      angle: state.cannon.angle,
      level: state.betLevel,
      t: 0,
      life: 1.5
    });
    state.cannon.recoil = 1;
    state.cannon.flash = 1;
    playShoot();
    for (let i = 0; i < 5; i++) {
      const a = state.cannon.angle + rand(-0.55, 0.55);
      const sp = rand(80, 220);
      state.particles.push({
        x: m.x, y: m.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.22, max: 0.22, size: rand(2, 4), color: '#ffe9a8'
      });
    }
    updateHud();
  }
  function addExplosion(x, y, size) {
    state.explosions.push({
      x, y,
      t: 0,
      dur: 0.52,
      scale: clamp(0.5 + size / 420, 0.55, 1.35)
    });
  }
  function addDeadAnim(f) {
    const deadGroup = f.def.num ? ('fishDead_' + String(f.def.num).padStart(3, '0')) : null;
    const dead = deadGroup && ATLAS.dead && ATLAS.dead.groups && ATLAS.dead.groups[deadGroup];
    if (!dead) return;
    const frames = dead.frames.length;
    state.deadAnims.push({
      group: deadGroup,
      x: f.x,
      y: f.y,
      scale: f.scale,
      flip: f.dir > 0,
      t: 0,
      dur: Math.max(0.45, frames / 14 + 0.12)
    });
  }
  function spawnCoinBurst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI, 0);
      const sp = rand(80, 240);
      state.coinsFx.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        rot: rand(0, Math.PI * 2),
        vr: rand(-7, 7),
        life: rand(0.55, 0.95),
        max: 0.95,
        scale: rand(0.35, 0.65)
      });
    }
    for (let i = 0; i < count + 4; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(60, 220);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.3, 0.55), max: 0.6, size: rand(1.8, 4), color: '#ffe27a'
      });
    }
  }
  function catchFish(index, f) {
    state.fishes.splice(index, 1);
    state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
    state.comboTimer = 2.6;
    const base = Math.round(f.reward * currentBet().mult * state.activeRoom.tier);
    const bonus = Math.round(base * (comboMult() - 1));
    const gain = base + bonus;
    applyCoins(gain);
    if (!$('bcaRefill').hidden && state.coins >= BETS[0].cost) hideRefill();
    state.totalWon += gain;
    state.caught += 1;
    state.energy = clamp(state.energy + (f.boss ? 12 : 4.5), 0, 100);
    addDeadAnim(f);
    addExplosion(f.x, f.y, Math.max(f.def.w, f.def.h) * f.scale);
    spawnCoinBurst(f.x, f.y, f.boss ? 16 : 7);
    state.floats.push({
      x: clamp(f.x, 60, W - 60),
      y: f.y - 10,
      text: '+' + fmt(gain),
      color: '#ffe27a',
      life: 1.2,
      max: 1.2,
      big: f.boss || gain >= 1500
    });
    if (bonus > 0) {
      state.floats.push({
        x: clamp(f.x + 26, 70, W - 70),
        y: f.y - 38,
        text: 'COMBO +' + fmt(bonus),
        color: '#ffb347',
        life: 1.05,
        max: 1.05
      });
      if (state.combo === 3 || state.combo === 6 || state.combo === 10) playSfx('combo', 0.8);
    }
    state.shake = Math.min(1, state.shake + (f.boss ? 0.65 : 0.16));
    playSfx('coin', f.boss ? 0.95 : 0.75, rand(0.96, 1.08));
    if (f.boss) playSfx('boss', 0.7);
    updateHud();
  }
  function hitFish(f, index) {
    f.hp -= 1;
    f.hitFlash = 0.14;
    if (f.hp <= 0) {
      catchFish(index, f);
      return;
    }
    state.particles.push({
      x: f.x, y: f.y - 4,
      vx: rand(-80, 80), vy: rand(-120, -20),
      life: 0.28, max: 0.3, size: rand(2, 4), color: '#ffffff'
    });
    playSfx('hit', 0.75);
  }
  function activateSkill() {
    if (!state.running) return;
    if (state.energy < 100 || state.fishes.length === 0) {
      playSfx('hit', 0.5);
      return;
    }
    state.energy = 0;
    state.screenFlash = 0.85;
    state.shake = 1;
    playSfx('skill', 0.9);
    setTimeout(() => playSfx('skillHit', 0.6), 120);
    for (let i = state.fishes.length - 1; i >= 0; i--) {
      const f = state.fishes[i];
      if (!f) continue;
      const path = [];
      let px = f.x + rand(-60, 60);
      let py = -20;
      for (let k = 0; k < 4; k++) {
        const t = (k + 1) / 4;
        px = f.x + rand(-26, 26);
        py = -20 + (f.y + 20) * t;
        path.push({ x: px, y: py });
      }
      path.push({ x: f.x, y: f.y });
      state.zaps.push({ pts: path, life: 0.5, max: 0.5 });
      const dmg = f.boss ? 5 : 4;
      f.hp -= dmg;
      f.hitFlash = 0.25;
      if (f.hp <= 0) {
        catchFish(i, f);
      } else {
        addExplosion(f.x, f.y, 110);
      }
    }
    updateHud();
  }

  /* ---------- Update ---------- */
  function update(dt, now) {
    state.elapsed += dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0 && state.combo > 0) {
        state.combo = 0;
        updateHud();
      }
    }
    // spawn
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      if (state.fishes.length < roomMaxFish()) spawnFish(false);
      state.spawnTimer = state.activeRoom.spawn * rand(0.62, 1.25) * clamp(1280 / W, 0.75, 2.2);
    }
    state.kingTimer -= dt;
    if (state.activeRoom.bonus && state.kingTimer <= 0) {
      state.kingTimer = rand(20, 32);
      if (!state.fishes.some((f) => f.special === 'king')) {
        const king = FISH_TYPES.find((t) => t.special === 'king');
        if (king) {
          spawnFish(false, king);
          state.floats.push({ x: W / 2, y: 160, text: '✨ CÁ VÀNG MAY MẮN XUẤT HIỆN!', color: '#ffe27a', life: 1.6, max: 1.6, big: true });
          playSfx('combo', 0.8);
        }
      }
    }
    // fish movement
    for (let i = state.fishes.length - 1; i >= 0; i--) {
      const f = state.fishes[i];
      f.x += f.dir * f.speed * dt;
      f.y = f.baseY + Math.sin(state.elapsed * 1.35 + f.phase) * f.amp;
      f.frameT += dt * f.animRate;
      if (f.hitFlash > 0) f.hitFlash -= dt;
      const margin = Math.max(f.def.w, f.def.h) * f.scale + 40;
      if (f.x < -margin || f.x > W + margin) {
        state.fishes.splice(i, 1);
      }
    }
    // firing
    if ((state.firing || state.autoFire) && !$('bcaRefill').hidden) {
      // stop if refill overlay opened
      state.firing = false;
      state.autoFire = false;
    }
    if (state.firing || state.autoFire) {
      fireBullet(now);
    }
    // bullets
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.t += dt;
      if (b.t > b.life || b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
        state.bullets.splice(i, 1);
        continue;
      }
      let hit = false;
      for (let j = state.fishes.length - 1; j >= 0; j--) {
        const f = state.fishes[j];
        const hw = f.def.w * f.scale * 0.42;
        const hh = f.def.h * f.scale * 0.38;
        if (Math.abs(b.x - f.x) <= hw && Math.abs(b.y - f.y) <= hh) {
          state.bullets.splice(i, 1);
          hitFish(f, j);
          hit = true;
          break;
        }
      }
      if (hit) continue;
    }
    // cannon decay
    state.cannon.recoil = Math.max(0, state.cannon.recoil - dt * 7);
    state.cannon.flash = Math.max(0, state.cannon.flash - dt * 8);
    state.shake = Math.max(0, state.shake - dt * 2.4);
    state.screenFlash = Math.max(0, state.screenFlash - dt * 2.2);
    // dead anims / explosions / zaps
    for (let i = state.deadAnims.length - 1; i >= 0; i--) {
      const d = state.deadAnims[i];
      d.t += dt;
      if (d.t >= d.dur) state.deadAnims.splice(i, 1);
    }
    for (let i = state.explosions.length - 1; i >= 0; i--) {
      const e = state.explosions[i];
      e.t += dt;
      if (e.t >= e.dur) state.explosions.splice(i, 1);
    }
    for (let i = state.zaps.length - 1; i >= 0; i--) {
      const z = state.zaps[i];
      z.life -= dt;
      if (z.life <= 0) state.zaps.splice(i, 1);
    }
    // floats / particles / coins
    for (let i = state.floats.length - 1; i >= 0; i--) {
      const fl = state.floats[i];
      fl.life -= dt;
      if (fl.life <= 0) state.floats.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.coinsFx.length - 1; i >= 0; i--) {
      const c = state.coinsFx[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 280 * dt;
      c.rot += c.vr * dt;
      c.life -= dt;
      if (c.life <= 0) state.coinsFx.splice(i, 1);
    }
    // bubbles
    for (const b of state.bubbles) {
      b.y -= b.speed * dt;
      b.x += Math.sin(state.elapsed * 1.2 + b.wob) * 8 * dt;
      if (b.y < -10) {
        b.y = H + 10;
        b.x = Math.random() * W;
      }
    }
  }

  /* ---------- Render ---------- */
  function render() {
    const room = state.activeRoom;
    const bg = IMGS['bg_' + room.id + '.png'];
    ctx.save();
    if (state.shake > 0.01) {
      const s = state.shake * 5;
      ctx.translate(rand(-s, s), rand(-s, s));
    }
    ctx.clearRect(-20, -20, W + 40, H + 40);
    if (bg) {
      const bw = bg.naturalWidth || 1280;
      const bh = bg.naturalHeight || 720;
      const bs = Math.max(W / bw, H / bh);
      const dw = bw * bs;
      const dh = bh * bs;
      ctx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0b4a70'); g.addColorStop(1, '#031929');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // bubbles
    ctx.save();
    for (const b of state.bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(170, 230, 255, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
    // fish
    for (const f of state.fishes) {
      const idx = Math.floor(f.frameT);
      const drawX = f.x;
      const drawY = f.y;
      drawFrame(f.def.atlas, f.def.group, idx, drawX, drawY, f.scale, f.dir > 0, 0, 1);
      if (f.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(f.hitFlash * 4, 0, 0.7);
        drawFrame(f.def.atlas, f.def.group, idx, drawX, drawY, f.scale, f.dir > 0, 0, 1);
        ctx.restore();
      }
      if (f.boss) {
        const bw = clamp(f.def.w * f.scale * 0.5, 70, 160);
        const bx = drawX - bw / 2;
        const by = drawY - f.def.h * f.scale * 0.5 - 16;
        if (by > 20 && f.maxHp > 1) {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(bx - 2, by - 2, bw + 4, 10);
          const hpPct = clamp(f.hp / f.maxHp, 0, 1);
          const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
          hg.addColorStop(0, '#ff5a4a'); hg.addColorStop(1, '#ffd166');
          ctx.fillStyle = hg;
          ctx.fillRect(bx, by, bw * hpPct, 6);
          ctx.restore();
        }
      }
    }
    // dead animations
    for (const d of state.deadAnims) {
      const frames = (ATLAS.dead.groups[d.group] || {}).frames || [];
      const frame = Math.floor((d.t / d.dur) * frames.length);
      const alpha = d.t > d.dur - 0.18 ? Math.max(0, (d.dur - d.t) / 0.18) : 1;
      drawFrame('dead', d.group, frame, d.x, d.y, d.scale, d.flip, 0, alpha);
    }
    // explosions
    for (const e of state.explosions) {
      const p = clamp(e.t / e.dur, 0, 1);
      const frames = (ATLAS.bullet.groups.bomb || {}).frames || [];
      const frame = Math.min(frames.length - 1, Math.floor(p * frames.length));
      const alpha = p > 0.75 ? Math.max(0, (1 - p) / 0.25) : 1;
      drawFrame('bullet', 'bomb', frame, e.x, e.y, e.scale, false, 0, alpha);
    }
    // zaps (skill lightning)
    for (const z of state.zaps) {
      const a = clamp(z.life / z.max, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        ctx.moveTo(z.pts[0].x, z.pts[0].y);
        for (let i = 1; i < z.pts.length; i++) {
          ctx.lineTo(z.pts[i].x, z.pts[i].y);
        }
        ctx.strokeStyle = pass === 0 ? 'rgba(110, 226, 255, 0.35)' : '#eaffff';
        ctx.lineWidth = pass === 0 ? 14 : 3;
        ctx.shadowColor = '#59d8ff';
        ctx.shadowBlur = pass === 0 ? 26 : 12;
        ctx.stroke();
      }
      ctx.restore();
    }
    // coin fx
    const coinImg = IMGS['coin_0.png'];
    for (const c of state.coinsFx) {
      const a = clamp(c.life / c.max, 0, 1);
      if (coinImg) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        const cw = coinImg.width * c.scale;
        const ch = coinImg.height * c.scale;
        ctx.drawImage(coinImg, -cw / 2, -ch / 2, cw, ch);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffe27a';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    // particles
    for (const p of state.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // bullets
    const bulletFrames = (ATLAS.bullet.groups.bullet || {}).frames || [];
    for (const b of state.bullets) {
      const frame = Math.min(bulletFrames.length - 1, Math.floor((b.t * 30) % bulletFrames.length));
      ctx.save();
      const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 22);
      glow.addColorStop(0, 'rgba(255, 240, 180, 0.85)');
      glow.addColorStop(0.45, 'rgba(110, 226, 255, 0.45)');
      glow.addColorStop(1, 'rgba(60, 170, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawFrame('bullet', 'bullet', frame, b.x, b.y, 0.85 + b.level * 0.06, false, b.angle + Math.PI / 2, 1);
    }
    drawCannon();
    // floating texts
    for (const fl of state.floats) {
      const t = fl.life / fl.max;
      const p = 1 - t;
      const y = fl.y - p * 44;
      const alpha = t < 0.25 ? t / 0.25 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = (fl.big ? '900 25px' : '800 19px') + ' "Segoe UI", system-ui, sans-serif';
      ctx.lineWidth = fl.big ? 5 : 4;
      ctx.strokeStyle = 'rgba(30, 12, 2, 0.82)';
      ctx.strokeText(fl.text, fl.x, y);
      ctx.fillStyle = fl.color || '#ffe27a';
      ctx.fillText(fl.text, fl.x, y);
      ctx.restore();
    }
    // screen flash
    if (state.screenFlash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(state.screenFlash * 0.7, 0, 0.75);
      ctx.fillStyle = '#dff8ff';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    // aim reticle
    if (state.running) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(state.aim.x, state.aim.y, 12, 0, Math.PI * 2);
      ctx.moveTo(state.aim.x - 18, state.aim.y);
      ctx.lineTo(state.aim.x - 7, state.aim.y);
      ctx.moveTo(state.aim.x + 7, state.aim.y);
      ctx.lineTo(state.aim.x + 18, state.aim.y);
      ctx.moveTo(state.aim.x, state.aim.y - 18);
      ctx.lineTo(state.aim.x, state.aim.y - 7);
      ctx.moveTo(state.aim.x, state.aim.y + 7);
      ctx.lineTo(state.aim.x, state.aim.y + 18);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCannon() {
    const c = state.cannon;
    const baseImg = IMGS['cannon_base.png'];
    const metalImg = IMGS['cannon_metal.png'];
    const ringImg = IMGS['gold_ring.png'];
    const baseY = H - CANNON_DOCK;
    // side empty platforms
    const sidePositions = W >= 760 ? [150, W - 150] : [];
    for (const sx of sidePositions) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      if (baseImg) {
        const sw = 102, sh = 95;
        ctx.drawImage(baseImg, sx - sw / 2, baseY - 58 - sh / 2, sw, sh);
      }
      ctx.fillStyle = 'rgba(4, 20, 34, 0.8)';
      ctx.fillRect(sx - 46, baseY - 28, 92, 16);
      ctx.fillStyle = '#9fd7ef';
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chờ người chơi', sx, baseY - 17);
      ctx.restore();
    }
    // player base
    if (ringImg) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      const size = 150;
      ctx.drawImage(ringImg, c.x - size / 2, baseY - 66 - size / 2, size, size);
      ctx.restore();
    }
    if (baseImg) {
      const bw = 134, bh = 124;
      ctx.drawImage(baseImg, c.x - bw / 2, baseY - 62 - bh / 2, bw, bh);
    }
    if (metalImg) {
      const mw = 112, mh = 53;
      ctx.drawImage(metalImg, c.x - mw / 2, baseY - 64 - mh / 2, mw, mh);
    }
    // rotating barrel
    const recoil = c.recoil * 9;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle + Math.PI / 2);
    ctx.translate(0, recoil);
    // barrel shadow
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(0, -34, 24, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // barrel body
    const grad = ctx.createLinearGradient(-20, 0, 20, 0);
    grad.addColorStop(0, '#0b3f63');
    grad.addColorStop(0.28, '#4aa6d8');
    grad.addColorStop(0.5, '#e9f7ff');
    grad.addColorStop(0.7, '#2f78a6');
    grad.addColorStop(1, '#082d4b');
    ctx.beginPath();
    ctx.moveTo(-20, 14);
    ctx.lineTo(-15, -58);
    ctx.quadraticCurveTo(-13, -74, 0, -80);
    ctx.quadraticCurveTo(13, -74, 15, -58);
    ctx.lineTo(20, 14);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#e7b74f';
    ctx.stroke();
    // gold bands
    ctx.fillStyle = 'rgba(255, 214, 110, 0.9)';
    ctx.fillRect(-17, -56, 34, 5);
    ctx.fillRect(-19, -14, 38, 5);
    ctx.fillRect(-16, -72, 32, 4);
    // muzzle glow
    const mz = ctx.createRadialGradient(0, -78, 0, 0, -78, 28);
    mz.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    mz.addColorStop(0.4, 'rgba(110, 226, 255, 0.55)');
    mz.addColorStop(1, 'rgba(60, 170, 255, 0)');
    ctx.fillStyle = mz;
    ctx.beginPath();
    ctx.arc(0, -78, 28, 0, Math.PI * 2);
    ctx.fill();
    // muzzle flash
    if (c.flash > 0.05) {
      ctx.save();
      ctx.globalAlpha = c.flash;
      ctx.fillStyle = '#fff7d0';
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.lineTo(12, -74);
      ctx.lineTo(0, -82);
      ctx.lineTo(-12, -74);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function loop(ts) {
    if (!state.running) return;
    const now = ts || performance.now();
    if (!state.lastTs) state.lastTs = now;
    let dt = (now - state.lastTs) / 1000;
    state.lastTs = now;
    if (dt > 0.1) dt = 0.1;
    if (dt < 0) dt = 0;
    update(dt, now);
    render();
    state.rafId = requestAnimationFrame(loop);
  }

  /* ---------- Canvas sizing / input ---------- */
  function resizeCanvas() {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    W = Math.max(200, Math.round(BASE_H * vw / vh));
    H = BASE_H;
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.max(1, Math.round(vw * dpr));
    const ph = Math.max(1, Math.round(vh * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(pw / W, 0, 0, ph / H, 0, 0);
    ctx.imageSmoothingEnabled = true;
    if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = 'high';
    state.cannon.x = W / 2;
    state.cannon.y = H - 96 - CANNON_DOCK;
    if (state.aim.x > W) state.aim.x = W / 2;
    if (state.aim.y > H) state.aim.y = H / 2;
    for (const b of state.bubbles) {
      if (b.x > W) b.x = Math.random() * W;
    }
  }
  function pointerToLogical(e) {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * W;
    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * H;
    return { x: clamp(x, 0, W), y: clamp(y, 0, H) };
  }
  function setAimFromEvent(e) {
    const p = pointerToLogical(e);
    state.aim.x = p.x;
    state.aim.y = p.y;
    const c = state.cannon;
    let ang = Math.atan2(p.y - (c.y - 18), p.x - c.x);
    state.cannon.angle = clamp(ang, -Math.PI + 0.28, -0.28);
  }
  canvas.addEventListener('pointermove', (e) => {
    if (!state.running) return;
    setAimFromEvent(e);
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.running) return;
    e.preventDefault();
    setAimFromEvent(e);
    state.firing = true;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    }
    fireBullet(performance.now());
  });
  const endPointer = () => { state.firing = false; };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('resize', () => {
    if (state.running) resizeCanvas();
  });

  /* ---------- UI wiring ---------- */
  document.addEventListener('click', (e) => {
    const roomCard = e.target.closest('[data-room]');
    if (roomCard) {
      const idx = Number(roomCard.dataset.room);
      const room = ROOMS.find((r) => r.id === idx);
      if (room) {
        playSfx('click', 0.9);
        if (state.soundOn && bgmAudio && bgmAudio.paused) startBgm();
        enterRoom(room);
      }
      return;
    }
    if (e.target.closest('#bcaQuickPlay')) {
      playSfx('click', 0.9);
      if (state.soundOn && bgmAudio && bgmAudio.paused) startBgm();
      enterRoom(ROOMS[0]);
      return;
    }
    if (e.target.closest('#bcaExit')) { exitRoom(); return; }
    if (e.target.closest('#bcaAuto')) { toggleAutoFire(); return; }
    if (e.target.closest('#bcaSound')) { toggleSound(); return; }
    if (e.target.closest('#bcaFullscreen')) { toggleFullscreen(); return; }
    if (e.target.closest('#bcaSkillBtn')) { activateSkill(); return; }
    const betBtn = e.target.closest('.bca-bet-btn');
    if (betBtn) {
      setBetLevel(Number(betBtn.dataset.bet));
      return;
    }
    if (e.target.closest('#bcaRefillBtn')) {
      if (state.walletMode) {
        if (state.pendingDelta) flushWalletSync(true);
        window.location.href = '/account';
        return;
      }
      state.pendingDelta = 0;
      resetRoundCoins(START_COINS);
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!state.running) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      exitRoom();
    } else if (e.code === 'Space') {
      e.preventDefault();
      activateSkill();
    } else if (e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      toggleAutoFire();
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key >= '1' && e.key <= '4') {
      e.preventDefault();
      setBetLevel(Number(e.key) - 1);
    }
  });

  window.addEventListener('lw:user', () => {
    updateLobbyIdentity();
    if (state.running) updateIdentityUI();
  });
  window.addEventListener('pagehide', () => {
    if (state.walletMode && state.pendingDelta) flushWalletSync(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.walletMode && state.pendingDelta) flushWalletSync(true);
  });

  /* ---------- Boot ---------- */
  async function boot() {
    syncSoundUI();
    syncFullscreenUI();
    try {
      await loadAssets();
    } catch (err) {
      setLoadProgress(100, 'Lỗi tải tài nguyên: ' + (err && err.message ? err.message : 'không rõ'));
      return;
    }
    buildFishTypes();
    initSounds();
    renderRooms();
    updateLobbyIdentity();
    updateHud();
    resizeCanvas();
    setLoadProgress(100, 'Sẵn sàng!');
    await new Promise((r) => setTimeout(r, 180));
    if (window.LW && typeof window.LW.refreshUser === 'function') {
      try {
        const u = await window.LW.refreshUser();
        if (u) window.LW.applyUser(u);
      } catch (_) { /* guest */ }
    }
    updateLobbyIdentity();
    state.ready = true;
    const loading = $('bcaLoading');
    if (loading) loading.hidden = true;
    const lobby = $('bcaLobby');
    if (lobby) lobby.hidden = false;
  }

  if (window.LW && window.LW.ready && typeof window.LW.ready.then === 'function') {
    window.LW.ready.catch(() => {}).then(boot);
  } else {
    boot();
  }
})();
