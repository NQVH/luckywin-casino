/* ===== LuckyWin — Trung tâm tài khoản ===== */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad2 = (n) => String(n).padStart(2, '0');
  const money = (n) => LW.fmt(n) + 'đ';
  const esc = (s) => LW.escape(s == null ? '' : String(s));

  function fmtDateTime(ts) {
    const d = new Date(Number(ts) || 0);
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }
  function fmtDate(ts) {
    const d = new Date(Number(ts) || 0);
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  function fmtShortDate(ts) {
    const d = new Date(Number(ts) || 0);
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function compactNum(v) {
    const n = Number(v) || 0;
    if (Math.abs(n) >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (Math.abs(n) >= 1000) return Math.round(n / 1000) + 'K';
    return String(Math.round(n * 100) / 100);
  }
  function ymd(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function dateToTs(val, endOfDay) {
    if (!val) return null;
    const parts = String(val).split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
    const d = new Date(parts[0], parts[1] - 1, parts[2], endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
    return d.getTime();
  }
  function rangeDates(range) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (range === 'today') return [ymd(today), ymd(today)];
    if (range === 'yesterday') {
      const y = new Date(today);
      y.setDate(today.getDate() - 1);
      return [ymd(y), ymd(y)];
    }
    const days = range === '15d' ? 14 : range === '30d' ? 29 : range === '7d' ? 6 : 6;
    const from = new Date(today);
    from.setDate(today.getDate() - days);
    return [ymd(from), ymd(today)];
  }
  function boundsOf(fromVal, toVal) {
    return [dateToTs(fromVal, false), dateToTs(toVal, true)];
  }
  function inBounds(ts, from, to) {
    if (from != null && ts < from) return false;
    if (to != null && ts > to) return false;
    return true;
  }

  const EMPTY_DOC = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 8h14l8 8v24H14z"/><path d="M28 8v8h8"/><path d="M19 24h12M19 30h12M19 18h6"/></svg>';
  function emptyHtml(title, sub) {
    return `<div class="empty-art">${EMPTY_DOC}</div><strong>${esc(title)}</strong>${sub ? `<p>${esc(sub)}</p>` : ''}`;
  }

  const state = {
    data: null,
    currentUser: null,
    loadedUserId: null,
    loadingUserId: null,
    section: 'profile',
    withdrawTab: 'VND',
    wl: { tab: 'taixiu', range: '7d', from: '', to: '', page: 1, perPage: 10, expanded: null },
    tx: { method: 'all', range: '7d', from: '', to: '', page: 1, perPage: 10 },
    history: { tab: 'taixiu', betType: 'all', range: '7d', from: '', to: '', page: 1, perPage: 10 },
    draws: { tab: 'mienBac', drawType: 'all', range: 'today', from: '', to: '', page: 1, perPage: 10 },
    inbox: { tab: 'messages', page: 1, perPage: 10, read: {} },
  };

  const gate = $('#accountGate');
  const main = $('#accountMain');

  /* ---------- Section navigation ---------- */
  const SECTIONS = ['profile', 'vip', 'transfer', 'prize', 'funds', 'winloss', 'txdetail', 'history', 'inbox', 'support', 'draws'];
  function showSection(name, updateHash = true) {
    if (!SECTIONS.includes(name)) name = 'profile';
    state.section = name;
    $$('.side-link').forEach((b) => b.classList.toggle('active', b.dataset.section === name));
    $$('.acc-panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === name));
    if (updateHash) {
      try {
        history.replaceState(null, '', '#' + name);
      } catch (err) { /* ignore */ }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindStatic() {
    $$('.side-link').forEach((btn) => btn.addEventListener('click', () => showSection(btn.dataset.section)));
    $$('[data-nav]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (el.tagName === 'A') e.preventDefault();
        showSection(el.dataset.nav);
      });
    });
    $$('[data-withdraw-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.withdrawTab = btn.dataset.withdrawTab;
        $$('[data-withdraw-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderWithdrawSlots();
      });
    });
    ['winloss', 'txdetail', 'history', 'draws'].forEach(setupFilter);
    setupTabs();
    setupTransfer();
    setupInbox();
    setupModal();
  }

  function setupTabs() {
    $$('[data-wl-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wl.tab = btn.dataset.wlTab;
        state.wl.page = 1;
        state.wl.expanded = null;
        $$('[data-wl-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderWinLoss();
      });
    });
    $$('[data-history-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.history.tab = btn.dataset.historyTab;
        state.history.page = 1;
        $$('[data-history-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderHistory();
      });
    });
    $$('[data-draw-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.draws.tab = btn.dataset.drawTab;
        state.draws.page = 1;
        $$('[data-draw-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        const sel = $('.acc-filters[data-filter="draws"] [data-filter-select="drawType"]');
        if (sel) {
          sel.value = 'all';
          state.draws.drawType = 'all';
        }
        renderDraws();
      });
    });
  }

  /* ---------- Generic filter wiring ---------- */
  const FILTER_DEFAULTS = { winloss: '7d', txdetail: '7d', history: '7d', draws: 'today' };
  const FILTER_STATE = { winloss: 'wl', txdetail: 'tx', history: 'history', draws: 'draws' };
  const FILTER_RENDER = { winloss: () => renderWinLoss(), txdetail: () => renderTxDetail(), history: () => renderHistory(), draws: () => renderDraws() };

  function setupFilter(key) {
    const box = document.querySelector(`.acc-filters[data-filter="${key}"]`);
    if (!box) return;
    const st = state[FILTER_STATE[key]];
    const fromInput = box.querySelector('[data-filter-from]');
    const toInput = box.querySelector('[data-filter-to]');
    const rangeBtns = Array.from(box.querySelectorAll('.range-btn'));
    const selectEls = Array.from(box.querySelectorAll('[data-filter-select]'));
    const searchBtn = box.querySelector('[data-filter-action="search"]');
    const resetBtn = box.querySelector('[data-filter-action="reset"]');

    function setRange(range) {
      const [f, t] = rangeDates(range);
      st.range = range;
      st.from = f;
      st.to = t;
      if (fromInput) fromInput.value = f;
      if (toInput) toInput.value = t;
      rangeBtns.forEach((b) => b.classList.toggle('active', b.dataset.range === range));
    }
    function apply() {
      if (fromInput) st.from = fromInput.value;
      if (toInput) st.to = toInput.value;
      selectEls.forEach((sel) => { st[sel.dataset.filterSelect] = sel.value; });
      st.page = 1;
      if (key === 'winloss') st.expanded = null;
      FILTER_RENDER[key]();
    }
    rangeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setRange(btn.dataset.range);
        apply();
      });
    });
    selectEls.forEach((sel) => sel.addEventListener('change', apply));
    if (searchBtn) searchBtn.addEventListener('click', apply);
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        selectEls.forEach((sel) => { sel.value = 'all'; st[sel.dataset.filterSelect] = 'all'; });
        setRange(FILTER_DEFAULTS[key]);
        st.page = 1;
        if (key === 'winloss') st.expanded = null;
        FILTER_RENDER[key]();
      });
    }
    // initialize dates for default range
    selectEls.forEach((sel) => { st[sel.dataset.filterSelect] = sel.value; });
    setRange(FILTER_DEFAULTS[key]);
  }

  /* ---------- Pager helper ---------- */
  function renderPager(container, st, total, rerender) {
    if (!container) return;
    const pages = Math.max(1, Math.ceil(total / st.perPage));
    if (st.page > pages) st.page = pages;
    if (total <= 0) {
      container.innerHTML = '';
      return;
    }
    const nums = [];
    for (let i = 1; i <= pages; i++) {
      if (i === 1 || i === pages || Math.abs(i - st.page) <= 2) nums.push(i);
      else if (nums[nums.length - 1] !== '...') nums.push('...');
    }
    container.innerHTML = `
      <span>Tổng ${total} mục</span>
      <button class="pager-btn" type="button" data-pg="prev" ${st.page <= 1 ? 'disabled' : ''} aria-label="Trang trước">‹</button>
      ${nums.map((n) => n === '...'
        ? '<span class="pager-dots">…</span>'
        : `<button class="pager-btn ${n === st.page ? 'active' : ''}" type="button" data-pg="${n}">${n}</button>`).join('')}
      <button class="pager-btn" type="button" data-pg="next" ${st.page >= pages ? 'disabled' : ''} aria-label="Trang sau">›</button>
      <select class="pager-select" data-pg-size aria-label="Số mục mỗi trang">
        ${[10, 20, 50].map((s) => `<option value="${s}" ${s === st.perPage ? 'selected' : ''}>${s}/trang</option>`).join('')}
      </select>
      <span class="pager-jump">Nhảy tới <input type="number" min="1" max="${pages}" value="${st.page}" data-pg-input aria-label="Đến trang"> <button type="button" data-pg-go>Đi</button></span>`;
    container.querySelectorAll('[data-pg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.pg;
        if (v === 'prev') st.page = Math.max(1, st.page - 1);
        else if (v === 'next') st.page = Math.min(pages, st.page + 1);
        else st.page = Number(v) || 1;
        rerender();
      });
    });
    const sizeSel = container.querySelector('[data-pg-size]');
    if (sizeSel) sizeSel.addEventListener('change', () => {
      st.perPage = Number(sizeSel.value) || 10;
      st.page = 1;
      rerender();
    });
    const goBtn = container.querySelector('[data-pg-go]');
    const goInput = container.querySelector('[data-pg-input]');
    if (goBtn && goInput) goBtn.addEventListener('click', () => {
      st.page = Math.min(pages, Math.max(1, Number(goInput.value) || 1));
      rerender();
    });
  }

  /* ---------- Modal ---------- */
  let modalBound = false;
  function setupModal() {
    if (modalBound) return;
    modalBound = true;
    const modal = $('#accModal');
    const close = $('#accModalClose');
    if (!modal) return;
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#accModalClose')) modal.hidden = true;
    });
    if (close) close.addEventListener('click', () => { modal.hidden = true; });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && !modal.hidden) modal.hidden = true;
    });
  }
  function openModal(title, bodyHtml) {
    const modal = $('#accModal');
    if (!modal) return;
    $('#accModalTitle').textContent = title;
    $('#accModalBody').innerHTML = bodyHtml;
    modal.hidden = false;
  }
  function detailGrid(items) {
    return `<div class="modal-detail-grid">${items.map(([label, value]) => `<div class="modal-detail-item"><small>${esc(label)}</small><strong>${value}</strong></div>`).join('')}</div>`;
  }

  /* ---------- Data loading ---------- */
  function handleUser(user) {
    state.currentUser = user || null;
    if (!user) {
      state.data = null;
      state.loadedUserId = null;
      state.loadingUserId = null;
      if (gate) gate.hidden = false;
      if (main) main.hidden = true;
      return;
    }
    if (gate) gate.hidden = true;
    if (main) main.hidden = false;
    if (state.loadedUserId === user.id && state.data) {
      renderSidebar();
      return;
    }
    if (state.loadingUserId === user.id) return;
    loadOverview(user.id);
  }

  async function loadOverview(userId) {
    state.loadingUserId = userId;
    try {
      const data = await LW.api('/account/overview');
      if (!state.currentUser || (userId && state.currentUser.id !== userId)) return;
      state.data = data;
      state.loadedUserId = state.currentUser.id;
      loadReadMap();
      renderAll();
    } catch (err) {
      if (err && /đăng nhập/i.test(err.message || '')) {
        state.loadedUserId = null;
      }
      LW.toast(err.message || 'Không tải được thông tin tài khoản.', 'error');
    } finally {
      if (state.loadingUserId === userId) state.loadingUserId = null;
    }
  }

  /* ---------- Sidebar / profile ---------- */
  function joinedDays(createdAt) {
    if (!createdAt) return 1;
    return Math.max(1, Math.floor((Date.now() - createdAt) / 86400000) + 1);
  }
  function renderSidebar() {
    const d = state.data;
    if (!d) return;
    const joined = joinedDays(d.user.createdAt);
    const joinedEl = $('#joinedLabel');
    if (joinedEl) joinedEl.textContent = 'Gia nhập ngày thứ ' + joined;
    const sideVip = $('#sideVip');
    if (sideVip) sideVip.textContent = 'VIP' + d.vip.level;
    const pDate = $('#profileJoinedDate');
    if (pDate) pDate.textContent = d.user.createdAt ? fmtDate(d.user.createdAt) : '—';
    const pVip = $('#profileVip');
    if (pVip) pVip.textContent = 'VIP' + d.vip.level;
    const pPoints = $('#profilePoints');
    if (pPoints) pPoints.textContent = LW.fmt(d.vip.points) + ' điểm';
  }
  function renderWithdrawSlots() {
    const grid = $('#withdrawGrid');
    if (!grid) return;
    const slots = state.withdrawTab === 'USDT'
      ? ['USDT TRC20', 'USDT ERC20', 'USDT BEP20']
      : ['Ngân hàng', 'Ví điện tử', 'Thẻ cào'];
    grid.innerHTML = '<button class="withdraw-add" type="button" data-soon><span class="wa-plus">＋</span><span>Thêm vào</span></button>' +
      slots.map((name) => `<div class="withdraw-slot">${esc(name)}<br><small>Chưa liên kết</small></div>`).join('');
    const add = grid.querySelector('[data-soon]');
    if (add) add.addEventListener('click', (e) => e.preventDefault());
  }

  /* ---------- VIP ---------- */
  function renderVip() {
    const d = state.data;
    if (!d) return;
    const vip = d.vip;
    const setText = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    setText('#vipLevelBig', vip.level);
    setText('#vipPoints', LW.fmt(vip.points));
    const nextLabel = $('#vipNextLabel');
    if (nextLabel) nextLabel.innerHTML = vip.nextThreshold
      ? `Mốc kế tiếp: <strong>${LW.fmt(vip.nextThreshold)}</strong>`
      : 'Đã đạt cấp cao nhất';
    const bar = $('#vipBar');
    if (bar) bar.style.width = vip.progress + '%';
    const marks = $('#vipMarks');
    if (marks) {
      const base = Math.floor(vip.level / 4) * 4;
      const labels = [];
      for (let i = 0; i < 5; i++) labels.push('LV' + Math.min(15, base + i));
      marks.innerHTML = labels.map((l) => `<span>${l}</span>`).join('');
    }
    const tiers = $('#vipTiers');
    if (tiers) {
      const items = [{ level: 0, reached: true }, ...vip.tiers];
      tiers.innerHTML = items.map((t) => `<span class="vip-tier ${t.reached ? 'reached' : ''} ${t.level === vip.level ? 'current' : ''}" title="Mốc ${LW.fmt((vip.tiers[t.level - 1] || {}).points || 0)} điểm">VIP${t.level}</span>`).join('');
    }
    const unlocked = vip.level >= 1;
    const rewards = vip.rewards;
    const nextRewards = { deposit: 5000 * (vip.level + 1), weekly: 2500 * (vip.level + 1), monthly: 5000 * (vip.level + 1) };
    const cfg = [
      ['Deposit', rewards.deposit, nextRewards.deposit, 'Thưởng nạp'],
      ['Weekly', rewards.weekly, nextRewards.weekly, 'Thưởng hàng tuần'],
      ['Monthly', rewards.monthly, nextRewards.monthly, 'Thưởng hàng tháng'],
    ];
    cfg.forEach(([key, value, nextValue]) => {
      const valEl = $('#reward' + key);
      if (valEl) valEl.textContent = LW.fmt(value);
      const card = valEl ? valEl.closest('.reward-card') : null;
      if (card) {
        const chip = card.querySelector('.lock-chip');
        if (chip) {
          chip.textContent = unlocked ? '✓ Có thể nhận' : '🔒 Chưa đạt';
          chip.classList.toggle('unlocked', unlocked);
        }
        const note = card.querySelector('p');
        if (note) note.textContent = unlocked
          ? 'Bạn đã đủ điều kiện nhận thưởng theo cấp VIP hiện tại.'
          : `Lên cấp độ VIP${vip.level + 1} có thể nhận được ${LW.fmt(nextValue)}`;
      }
    });
    setText('#vipRewardTitle', `VIP${Math.max(1, vip.level)} Lợi ích cấp độ`);
    setText('#vipRewardMeta', `Điểm giữ hạng: ${LW.fmt(vip.points)}`);
    setText('#vipPending', LW.fmt(unlocked ? rewards.deposit : 0));
  }

  /* ---------- Transfer ---------- */
  function setupTransfer() {
    const form = $('#transferForm');
    if (!form) return;
    const source = $('#transferSource');
    const target = $('#transferTarget');
    const amount = $('#transferAmount');
    const errorEl = $('#transferError');
    const submit = $('#transferSubmit');

    function syncTarget() {
      if (!source || !target) return;
      target.value = source.value === 'main' ? 'wallet' : 'main';
    }
    if (source) source.addEventListener('change', syncTarget);
    $$('.quick-amounts button', form).forEach((btn) => {
      btn.addEventListener('click', () => {
        if (amount) amount.value = btn.dataset.amount || '';
        if (errorEl) errorEl.hidden = true;
      });
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.data) return;
      const direction = source && source.value === 'wallet' ? 'to_main' : 'to_wallet';
      const value = Number(amount ? amount.value : 0);
      const mainBal = state.data.user.balance;
      const walletBal = state.data.user.wallet || 0;
      if (errorEl) errorEl.hidden = true;
      if (!Number.isInteger(value) || value < 1000) {
        if (errorEl) { errorEl.textContent = 'Số tiền chuyển tối thiểu 1.000đ.'; errorEl.hidden = false; }
        return;
      }
      if (direction === 'to_wallet' && value > mainBal) {
        if (errorEl) { errorEl.textContent = 'Số dư chính không đủ để chuyển quỹ.'; errorEl.hidden = false; }
        return;
      }
      if (direction === 'to_main' && value > walletBal) {
        if (errorEl) { errorEl.textContent = 'Hũ tích lũy không đủ để rút về số dư chính.'; errorEl.hidden = false; }
        return;
      }
      if (submit) { submit.disabled = true; submit.textContent = 'Đang chuyển quỹ...'; }
      try {
        const res = await LW.api('/account/transfer', { method: 'POST', body: { direction, amount: value } });
        if (amount) amount.value = '';
        state.loadedUserId = null;
        LW.applyUser(res.user);
        LW.toast('Chuyển quỹ thành công ' + LW.fmt(value) + 'đ.', 'success');
      } catch (err) {
        if (errorEl) { errorEl.textContent = err.message || 'Chuyển quỹ thất bại.'; errorEl.hidden = false; }
      } finally {
        if (submit) { submit.disabled = false; submit.textContent = 'Xác nhận chuyển quỹ'; }
      }
    });
    syncTarget();
  }
  function renderTransfer() {
    const d = state.data;
    if (!d) return;
    const main = d.user.balance || 0;
    const wallet = d.user.wallet || 0;
    const setText = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    setText('#transferMain', money(main));
    setText('#transferWallet', money(wallet));
    const err = $('#transferError');
    if (err) err.hidden = true;
  }

  /* ---------- Prize fund (Hũ tích lũy) ---------- */
  function renderPrizeChart(chart) {
    const wrap = $('#prizeChart');
    if (!wrap) return;
    const data = Array.isArray(chart) ? chart : [];
    const W = 760, H = 240, left = 58, right = 18, top = 18, bottom = 40;
    const innerW = W - left - right;
    const innerH = H - top - bottom;
    const vals = data.map((d) => Number(d.payout) || 0);
    const maxVal = Math.max(...vals, 1);
    const niceMax = (() => {
      const pow = Math.pow(10, Math.floor(Math.log10(maxVal)));
      const steps = [1, 2, 2.5, 5, 10];
      for (const s of steps) {
        const cand = s * pow;
        if (cand >= maxVal) return cand;
      }
      return maxVal;
    })();
    const yOf = (v) => top + innerH - (v / niceMax) * innerH;
    const xOf = (i) => left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const points = data.map((d, i) => [xOf(i), yOf(Number(d.payout) || 0)]);
    const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const area = points.length
      ? `${line} L${points[points.length - 1][0].toFixed(1)} ${(top + innerH).toFixed(1)} L${points[0][0].toFixed(1)} ${(top + innerH).toFixed(1)} Z`
      : '';
    const grid = [0, 0.25, 0.5, 0.75, 1].map((p) => {
      const y = top + innerH - p * innerH;
      return `<line x1="${left}" y1="${y.toFixed(1)}" x2="${W - right}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,.16)" stroke-width="1" stroke-dasharray="${p === 0 ? '0' : '4 5'}"/>
        <text x="${left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#7f8ca5">${compactNum(niceMax * p)}</text>`;
    }).join('');
    const labels = data.map((d, i) => `<text x="${xOf(i).toFixed(1)}" y="${H - 14}" text-anchor="middle" font-size="10" fill="#8e9bb3">${esc(String(d.label || '').slice(0, 5))}</text>`).join('');
    const dots = points.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#0f172e" stroke="#60a5fa" stroke-width="2.5"/>${vals[i] > 0 ? `<text x="${x.toFixed(1)}" y="${(y - 9).toFixed(1)}" text-anchor="middle" font-size="9" fill="#bfdbfe">${compactNum(vals[i])}</text>` : ''}`).join('');
    wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ tổng thu nhập 7 ngày gần đây">
      <defs>
        <linearGradient id="accChartFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#60a5fa" stop-opacity="0.38"/>
          <stop offset="1" stop-color="#60a5fa" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${grid}
      ${area ? `<path d="${area}" fill="url(#accChartFill)"/>` : ''}
      ${line ? `<path d="${line}" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
      ${labels}
      ${dots}
    </svg>`;
  }
  function renderPrize() {
    const d = state.data;
    if (!d) return;
    const p = d.prize;
    const setText = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    setText('#prizeBalance', LW.fmt(p.balance));
    setText('#prizeIncome', LW.fmt(p.totalIncome));
    const todayEl = $('#prizeToday');
    if (todayEl) {
      const v = p.todayProfit || 0;
      todayEl.textContent = (v > 0 ? '+' : '') + LW.fmt(v);
      todayEl.style.color = v > 0 ? '#6ee7b7' : v < 0 ? '#fda4af' : '';
    }
    renderPrizeChart(p.chart);
    const box = $('#prizeTransfers');
    if (box) {
      if (!p.transfers || !p.transfers.length) {
        box.innerHTML = emptyHtml('Chưa có dữ liệu', 'Các lần chuyển vào/ra Hũ tích lũy sẽ hiển thị tại đây.');
      } else {
        box.innerHTML = p.transfers.map((t) => {
          const isIn = t.type === 'transfer_out';
          const amt = Math.abs(t.amount || 0);
          return `<div class="prize-transfer-item">
            <span class="pt-info"><strong>${esc(t.note || t.kind)}</strong><small>${esc(fmtDateTime(t.time))}</small></span>
            <span class="pt-amount ${isIn ? 'plus' : 'minus'}">${isIn ? '+' : '-'}${LW.fmt(amt)}đ</span>
          </div>`;
        }).join('');
      }
    }
  }

  /* ---------- Funds (Quỹ tiền) ---------- */
  const PROVIDERS = [
    ['SABA SPORTS', 'SABA', '#38bdf8', '#0369a1'],
    ['KY', 'KY', '#f59e0b', '#b45309'],
    ['PGSOFT', 'PG', '#8b5cf6', '#5b21b6'],
    ['PT', 'PT', '#fbbf24', '#b45309'],
    ['RICH88', 'R88', '#fb7185', '#be123c'],
    ['ASTAR', 'AS', '#34d399', '#047857'],
    ['JILI', 'JILI', '#60a5fa', '#1d4ed8'],
    ['KA', 'KA', '#f97316', '#c2410c'],
    ['NEXTSPIN', 'NS', '#a78bfa', '#6d28d9'],
    ['AMB', 'AMB', '#22d3ee', '#0e7490'],
    ['FunTa', 'FT', '#4ade80', '#15803d'],
    ['EVO CASINO', 'EVO', '#f43f5e', '#9f1239'],
    ['DB CASINO', 'DB', '#fb923c', '#c2410c'],
    ['WM CASINO', 'WM', '#38bdf8', '#1d4ed8'],
    ['WS168', 'WS', '#e879f9', '#a21caf'],
    ['AE CASINO', 'AE', '#f87171', '#b91c1c'],
  ];
  function renderFunds() {
    const d = state.data;
    if (!d) return;
    const mainBal = d.user.balance || 0;
    const walletBal = d.user.wallet || 0;
    const setText = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    setText('#fundsTotal', money(mainBal + walletBal));
    setText('#fundMain', LW.fmt(mainBal));
    setText('#fundDemo', LW.fmt(mainBal));
    const grid = $('#providerBalGrid');
    if (grid) {
      grid.innerHTML = PROVIDERS.map(([name, short, a, b]) => `
        <div class="provider-bal-card">
          <span class="pb-logo" style="--pb-a:${a};--pb-b:${b}">${esc(short)}</span>
          <span class="pb-info"><strong>${esc(name)}</strong><small>${LW.fmt(0)} đ</small></span>
        </div>`).join('');
    }
  }

  /* ---------- Win/Loss history ---------- */
  function displayRangeDays(fromVal, toVal) {
    const fromTs = dateToTs(fromVal, false);
    const toTs = dateToTs(toVal, true);
    if (fromTs == null || toTs == null) return [];
    const from = new Date(fromTs);
    from.setHours(0, 0, 0, 0);
    const to = new Date(toTs);
    to.setHours(0, 0, 0, 0);
    const result = [];
    let guard = 0;
    for (let d = new Date(from); d.getTime() <= to.getTime() && guard < 62; d.setDate(d.getDate() + 1), guard++) {
      result.push({
        dateKey: ymd(d),
        label: `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`,
        start: new Date(d).setHours(0, 0, 0, 0),
        end: new Date(d).setHours(23, 59, 59, 999),
      });
    }
    return result.reverse();
  }
  function renderWinLoss() {
    const d = state.data;
    if (!d) return;
    const st = state.wl;
    const wrap = $('#winlossTableWrap');
    const emptyEl = $('#winlossEmpty');
    const totalsEl = $('#winlossTotals');
    if (!wrap) return;
    const [fromTs, toTs] = boundsOf(st.from, st.to);
    const source = st.tab === 'taixiu' ? d.bets : [];
    const days = displayRangeDays(st.from, st.to);
    const grouped = new Map();
    days.forEach((day) => grouped.set(day.dateKey, []));
    source.forEach((bet) => {
      if (!inBounds(bet.time, fromTs, toTs)) return;
      const key = ymd(new Date(bet.time));
      if (grouped.has(key)) grouped.get(key).push(bet);
    });
    const rows = days.map((day) => {
      const list = grouped.get(day.dateKey) || [];
      const wager = list.reduce((s, b) => s + b.amount, 0);
      const payout = list.reduce((s, b) => s + b.payout, 0);
      return { ...day, list, wager, payout, net: payout - wager, count: list.length };
    });
    const totalWager = rows.reduce((s, r) => s + r.wager, 0);
    const totalPayout = rows.reduce((s, r) => s + r.payout, 0);
    const pages = Math.max(1, Math.ceil(rows.length / st.perPage));
    if (st.page > pages) st.page = pages;
    const pageRows = rows.slice((st.page - 1) * st.perPage, st.page * st.perPage);
    if (!rows.length) {
      wrap.innerHTML = '';
      wrap.hidden = true;
      if (emptyEl) { emptyEl.hidden = false; emptyEl.innerHTML = emptyHtml('Chưa có dữ liệu', 'Chọn khoảng thời gian để xem lịch sử thắng thua.'); }
    } else {
      wrap.hidden = false;
      if (emptyEl) emptyEl.hidden = true;
      wrap.innerHTML = `<table class="acc-table">
        <thead><tr><th>Thời gian</th><th class="num">Số lần cược</th><th class="num">Tiền cược</th><th class="num">Thắng thua</th><th>Thao tác</th></tr></thead>
        <tbody>${pageRows.map((r) => {
          const netCls = r.net > 0 ? 'amount-pos' : r.net < 0 ? 'amount-neg' : 'amount-dim';
          const netText = r.net > 0 ? '+' + LW.fmt(r.net) : r.net < 0 ? '-' + LW.fmt(Math.abs(r.net)) : '0';
          const expanded = st.expanded === r.dateKey;
          let detailRow = '';
          if (expanded) {
            const lines = r.list.length
              ? r.list.map((b) => `<div class="detail-line"><span>${esc(fmtDateTime(b.time))} · Phiên #${esc(b.roundNo)} · <strong>${esc(b.label)}</strong> · ${LW.fmt(b.amount)}đ</span><span class="${b.win ? 'amount-pos' : 'amount-neg'}">${b.win ? 'Thắng +' + LW.fmt(b.payout) : 'Thua -' + LW.fmt(b.amount)}đ</span></div>`).join('')
              : '<div class="detail-line">Không có dữ liệu cược trong ngày này.</div>';
            detailRow = `<tr class="detail-row"><td colspan="5"><div class="detail-list">${lines}</div></td></tr>`;
          }
          return `<tr>
            <td>${esc(r.label)}</td>
            <td class="num">${r.count}</td>
            <td class="num">${LW.fmt(r.wager)}đ</td>
            <td class="num ${netCls}">${netText}đ</td>
            <td><button class="table-link" type="button" data-wl-detail="${esc(r.dateKey)}">${expanded ? 'Thu gọn' : 'Chi tiết'}</button></td>
          </tr>${detailRow}`;
        }).join('')}</tbody></table>`;
      wrap.querySelectorAll('[data-wl-detail]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.wlDetail;
          st.expanded = st.expanded === key ? null : key;
          renderWinLoss();
        });
      });
    }
    if (totalsEl) {
      totalsEl.innerHTML = `<div class="acc-total-card"><small>Tổng tiền cược</small><strong>${LW.fmt(totalWager)}đ</strong></div>
        <div class="acc-total-card"><small>Tổng thắng</small><strong>${LW.fmt(totalPayout)}đ</strong></div>`;
    }
    renderPager($('#winlossPager'), st, rows.length, renderWinLoss);
  }

  /* ---------- Transaction details ---------- */
  function renderTxDetail() {
    const d = state.data;
    if (!d) return;
    const st = state.tx;
    const wrap = $('#txdetailTableWrap');
    const emptyEl = $('#txdetailEmpty');
    if (!wrap) return;
    const [fromTs, toTs] = boundsOf(st.from, st.to);
    const list = d.transactions.filter((t) => {
      if (st.method !== 'all' && t.method !== st.method) return false;
      return inBounds(t.time, fromTs, toTs);
    });
    const pages = Math.max(1, Math.ceil(list.length / st.perPage));
    if (st.page > pages) st.page = pages;
    const pageRows = list.slice((st.page - 1) * st.perPage, st.page * st.perPage);
    if (!list.length) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      if (emptyEl) { emptyEl.hidden = false; emptyEl.innerHTML = emptyHtml('Hiện không có chi tiết giao dịch', 'Các giao dịch phát sinh trong khoảng thời gian đã chọn sẽ hiển thị tại đây.'); }
    } else {
      wrap.hidden = false;
      if (emptyEl) emptyEl.hidden = true;
      wrap.innerHTML = `<table class="acc-table">
        <thead><tr><th>STT</th><th>Thời gian</th><th>Loại hình</th><th>Phương thức</th><th class="num">Số tiền</th><th>Trạng thái</th></tr></thead>
        <tbody>${pageRows.map((t, i) => {
          const amtCls = t.amount > 0 ? 'amount-pos' : t.amount < 0 ? 'amount-neg' : 'amount-dim';
          const amtText = (t.amount > 0 ? '+' : t.amount < 0 ? '-' : '') + LW.fmt(Math.abs(t.amount)) + 'đ';
          return `<tr>
            <td class="mono">${(st.page - 1) * st.perPage + i + 1}</td>
            <td class="mono">${esc(fmtDateTime(t.time))}</td>
            <td>${esc(t.kind)}</td>
            <td>${esc(t.method)}</td>
            <td class="num ${amtCls}">${amtText}</td>
            <td><span class="table-result win">Thành công</span></td>
          </tr>`;
        }).join('')}</tbody></table>`;
    }
    renderPager($('#txdetailPager'), st, list.length, renderTxDetail);
  }

  /* ---------- Bet history ---------- */
  function matchesBetType(bet, filter) {
    if (filter === 'all') return true;
    if (filter === 'sum') return String(bet.type).startsWith('sum_');
    return bet.type === filter;
  }
  function renderHistory() {
    const d = state.data;
    if (!d) return;
    const st = state.history;
    const wrap = $('#historyTableWrap');
    const emptyEl = $('#historyEmpty');
    const totalsEl = $('#historyTotals');
    if (!wrap) return;
    const [fromTs, toTs] = boundsOf(st.from, st.to);
    let source = st.tab === 'taixiu' ? d.bets : [];
    source = source.filter((b) => inBounds(b.time, fromTs, toTs) && matchesBetType(b, st.betType));
    const totalWager = source.reduce((s, b) => s + b.amount, 0);
    const totalPayout = source.reduce((s, b) => s + b.payout, 0);
    const pages = Math.max(1, Math.ceil(source.length / st.perPage));
    if (st.page > pages) st.page = pages;
    const pageRows = source.slice((st.page - 1) * st.perPage, st.page * st.perPage);
    if (!source.length) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      if (emptyEl) { emptyEl.hidden = false; emptyEl.innerHTML = emptyHtml('Chưa có dữ liệu', 'Chưa có lịch sử đặt cược trong khoảng thời gian đã chọn.'); }
    } else {
      wrap.hidden = false;
      if (emptyEl) emptyEl.hidden = true;
      wrap.innerHTML = `<table class="acc-table">
        <thead><tr><th>STT</th><th>Thời gian</th><th>Loại hình</th><th>Cửa cược</th><th class="num">Tiền cược</th><th>Kết quả</th><th class="num">Thắng/thua</th><th>Thao tác</th></tr></thead>
        <tbody>${pageRows.map((b, i) => {
          const netCls = b.net > 0 ? 'amount-pos' : b.net < 0 ? 'amount-neg' : 'amount-dim';
          const netText = (b.net > 0 ? '+' : b.net < 0 ? '-' : '') + LW.fmt(Math.abs(b.net)) + 'đ';
          return `<tr>
            <td class="mono">${(st.page - 1) * st.perPage + i + 1}</td>
            <td class="mono">${esc(fmtDateTime(b.time))}</td>
            <td>${esc(b.game)}</td>
            <td>${esc(b.label)}</td>
            <td class="num">${LW.fmt(b.amount)}đ</td>
            <td><span class="table-result ${b.win ? 'win' : 'lose'}">${b.win ? 'Thắng' : 'Thua'}</span></td>
            <td class="num ${netCls}">${netText}</td>
            <td><button class="table-link" type="button" data-bet-detail="${esc(b.id)}">Chi tiết</button></td>
          </tr>`;
        }).join('')}</tbody></table>`;
      wrap.querySelectorAll('[data-bet-detail]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bet = d.bets.find((b) => b.id === btn.dataset.betDetail);
          if (!bet) return;
          openModal('Chi tiết cược #' + bet.roundNo, detailGrid([
            ['Mã phiên', '#' + esc(bet.roundNo)],
            ['Thời gian', esc(fmtDateTime(bet.time))],
            ['Loại hình', esc(bet.game)],
            ['Cửa cược', esc(bet.label)],
            ['Tiền cược', LW.fmt(bet.amount) + 'đ'],
            ['Hệ số thưởng', bet.win ? 'x' + esc(bet.mult) : '—'],
            ['Kết quả', bet.win ? '<span class="table-result win">Thắng</span>' : '<span class="table-result lose">Thua</span>'],
            ['Tiền thắng', LW.fmt(bet.payout) + 'đ'],
            ['Lợi nhuận', `<span class="${bet.net > 0 ? 'amount-pos' : bet.net < 0 ? 'amount-neg' : 'amount-dim'}">${bet.net > 0 ? '+' : ''}${LW.fmt(bet.net)}đ</span>`],
          ]));
        });
      });
    }
    if (totalsEl) {
      totalsEl.innerHTML = `<div class="acc-total-card"><small>Tổng tiền cược</small><strong>${LW.fmt(totalWager)}đ</strong></div>
        <div class="acc-total-card"><small>Tổng thắng</small><strong>${LW.fmt(totalPayout)}đ</strong></div>`;
    }
    renderPager($('#historyPager'), st, source.length, renderHistory);
  }

  /* ---------- Draw results ---------- */
  function renderDraws() {
    const d = state.data;
    if (!d) return;
    const st = state.draws;
    const wrap = $('#drawsTableWrap');
    const emptyEl = $('#drawsEmpty');
    if (!wrap) return;
    const region = st.drawType && st.drawType !== 'all' ? st.drawType : st.tab;
    const all = (d.drawResults && d.drawResults[region]) || [];
    const [fromTs, toTs] = boundsOf(st.from, st.to);
    const list = all.filter((r) => inBounds(r.time, fromTs, toTs));
    const pages = Math.max(1, Math.ceil(list.length / st.perPage));
    if (st.page > pages) st.page = pages;
    const pageRows = list.slice((st.page - 1) * st.perPage, st.page * st.perPage);
    if (!list.length) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      if (emptyEl) { emptyEl.hidden = false; emptyEl.innerHTML = emptyHtml('Chưa có dữ liệu', 'Chưa có kết quả mở thưởng trong khoảng thời gian đã chọn.'); }
    } else {
      wrap.hidden = false;
      if (emptyEl) emptyEl.hidden = true;
      wrap.innerHTML = `<table class="acc-table">
        <thead><tr><th>Thời gian mở thưởng</th><th>Số kỳ</th><th>Kết quả</th><th>Thao tác</th></tr></thead>
        <tbody>${pageRows.map((r) => `<tr>
          <td class="mono">${esc(fmtDateTime(r.time))}</td>
          <td class="mono">${esc(r.period)}</td>
          <td><span class="draw-nums">${r.nums.map((n) => `<span class="draw-num">${esc(n)}</span>`).join('')}</span></td>
          <td><button class="table-link" type="button" data-draw-detail="${esc(r.id)}">Chi tiết</button></td>
        </tr>`).join('')}</tbody></table>`;
      wrap.querySelectorAll('[data-draw-detail]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const row = list.find((x) => x.id === btn.dataset.drawDetail);
          if (!row) return;
          openModal('Kết quả kỳ #' + row.period, `<div class="modal-detail-grid">
            <div class="modal-detail-item"><small>Thời gian mở thưởng</small><strong>${esc(fmtDateTime(row.time))}</strong></div>
            <div class="modal-detail-item"><small>Số kỳ</small><strong>${esc(row.period)}</strong></div>
            <div class="modal-detail-item" style="grid-column: 1 / -1"><small>Kết quả</small><strong><span class="draw-nums">${row.nums.map((n) => `<span class="draw-num">${esc(n)}</span>`).join('')}</span></strong></div>
          </div>`);
        });
      });
    }
    renderPager($('#drawsPager'), st, list.length, renderDraws);
  }

  /* ---------- Inbox ---------- */
  function readKey() {
    const uid = state.currentUser ? state.currentUser.id : 'guest';
    return 'lw_inbox_read_' + uid;
  }
  function loadReadMap() {
    try {
      const raw = window.localStorage.getItem(readKey());
      state.inbox.read = raw ? JSON.parse(raw) : {};
    } catch (err) {
      state.inbox.read = {};
    }
  }
  function saveReadMap() {
    try {
      window.localStorage.setItem(readKey(), JSON.stringify(state.inbox.read));
    } catch (err) { /* ignore */ }
  }
  function setupInbox() {
    $$('[data-inbox-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.inbox.tab = btn.dataset.inboxTab;
        state.inbox.page = 1;
        $$('[data-inbox-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderInbox();
      });
    });
  }
  function renderInbox() {
    const d = state.data;
    if (!d) return;
    const inbox = d.inbox || { messages: [], notifications: [] };
    const read = state.inbox.read || {};
    const all = (state.inbox.tab === 'notifications' ? inbox.notifications : inbox.messages) || [];
    const unreadNotif = (inbox.notifications || []).filter((n) => !read[n.id]).length;
    const notifBadge = $('#notifBadge');
    if (notifBadge) {
      notifBadge.hidden = unreadNotif <= 0;
      notifBadge.textContent = String(unreadNotif);
    }
    const sideBadge = $('#inboxBadge');
    if (sideBadge) {
      sideBadge.hidden = unreadNotif <= 0;
      sideBadge.textContent = String(unreadNotif);
    }
    const st = state.inbox;
    const pages = Math.max(1, Math.ceil(all.length / st.perPage));
    if (st.page > pages) st.page = pages;
    const pageRows = all.slice((st.page - 1) * st.perPage, st.page * st.perPage);
    const listEl = $('#inboxList');
    const emptyEl = $('#inboxEmpty');
    if (!pageRows.length) {
      listEl.innerHTML = '';
      if (emptyEl) { emptyEl.hidden = false; emptyEl.innerHTML = emptyHtml('Chưa có tin mới', st.tab === 'notifications' ? 'Thông báo mới sẽ hiển thị tại đây.' : 'Tin nhắn mới sẽ hiển thị tại đây.'); }
    } else {
      if (emptyEl) emptyEl.hidden = true;
      listEl.innerHTML = pageRows.map((m) => {
        const isRead = !!read[m.id];
        return `<button class="inbox-item ${isRead ? '' : 'unread'}" type="button" data-inbox-id="${esc(m.id)}">
          <span class="inbox-ico">${st.tab === 'notifications' ? '🔔' : '✉️'}</span>
          <span class="inbox-body">
            <span class="inbox-title-row"><strong>${esc(m.title)}</strong><time>${esc(fmtShortDate(m.time))}</time></span>
            <p>${esc(m.body)}</p>
          </span>
        </button>`;
      }).join('');
      listEl.querySelectorAll('[data-inbox-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.inbox.read[btn.dataset.inboxId] = true;
          saveReadMap();
          renderInbox();
        });
      });
    }
    renderPager($('#inboxPager'), st, all.length, renderInbox);
  }

  /* ---------- Render everything ---------- */
  function renderAll() {
    const d = state.data;
    if (!d) return;
    renderSidebar();
    renderWithdrawSlots();
    renderVip();
    renderTransfer();
    renderPrize();
    renderFunds();
    renderWinLoss();
    renderTxDetail();
    renderHistory();
    renderDraws();
    renderInbox();
    if (!state.section) showSection('profile', false);
  }

  /* ---------- Boot ---------- */
  function boot() {
    bindStatic();
    const hash = (location.hash || '').replace('#', '');
    if (SECTIONS.includes(hash)) showSection(hash, false);
    else showSection('profile', false);

    window.addEventListener('lw:user', (e) => {
      const user = e.detail && 'user' in e.detail ? e.detail.user : LW.user;
      handleUser(user);
    });
    if (window.LW && LW.ready) {
      LW.ready.then(() => handleUser(LW.user)).catch(() => handleUser(LW.user));
    } else {
      handleUser(null);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
