/* ===== LuckyWin - admin dashboard client ===== */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const gate = $('#adminGate');
  const main = $('#adminMain');

  let overview = null;

  function fmtTime(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  function showGate(title, text, allowLogin) {
    main.hidden = true;
    gate.hidden = false;
    $('#gateTitle').textContent = title;
    $('#gateText').textContent = text;
    const actions = $('#gateActions');
    const creds = gate.querySelector('.demo-creds');
    if (allowLogin) {
      actions.innerHTML = `
        <button class="btn btn-primary" type="button" data-open-auth="login">Đăng nhập admin</button>
        <a class="btn btn-ghost" href="/">Về trang chủ</a>`;
      creds.hidden = false;
    } else {
      actions.innerHTML = `
        <button class="btn btn-primary" type="button" data-logout>Đăng xuất &amp; đổi tài khoản</button>
        <a class="btn btn-ghost" href="/">Về trang chủ</a>`;
      creds.hidden = true;
    }
  }

  function showDashboard() {
    gate.hidden = true;
    main.hidden = false;
  }

  function categoryOf(r) {
    if (r.isTriple) return 'bao';
    return r.total >= 11 ? 'tai' : 'xiu';
  }
  function outcomeLabel(cat) {
    return cat === 'bao' ? 'BÃO' : cat === 'tai' ? 'TÀI' : 'XỈU';
  }

  const TX_TYPE_LABEL = {
    init: 'Khởi tạo',
    bonus: 'Thưởng',
    bet: 'Đặt cược',
    win: 'Trả thưởng',
    refund: 'Hoàn tiền',
    admin: 'Quản trị',
  };

  function renderStats(stats) {
    const profit = stats.totalWagered - stats.totalPayout;
    const cards = [
      {
        label: '👥 Người dùng',
        value: stats.userCount,
        sub: 'Tài khoản trong hệ thống',
        cls: 'blue',
      },
      {
        label: '🎲 Phiên đã trả',
        value: stats.roundCount,
        sub: 'Tổng số phiên đã quyết toán',
        cls: '',
      },
      {
        label: '💵 Tổng tiền cược',
        value: LW.fmt(stats.totalWagered) + 'đ',
        sub: 'Cộng tất cả cửa đã đặt',
        cls: 'gold',
      },
      {
        label: '🏆 Tổng trả thưởng',
        value: LW.fmt(stats.totalPayout) + 'đ',
        sub: 'Cộng tất cả tiền thắng',
        cls: '',
      },
      {
        label: '📈 Chênh lệch (cược − trả)',
        value: (profit >= 0 ? '+' : '') + LW.fmt(profit) + 'đ',
        sub: 'Chỉ mang tính thống kê demo',
        cls: profit >= 0 ? 'green' : 'red',
      },
    ];
    $('#statGrid').innerHTML = cards
      .map(
        (c) => `<div class="stat-card ${c.cls}">
          <div class="sc-label">${c.label}</div>
          <div class="sc-value">${c.value}</div>
          <div class="sc-sub">${c.sub}</div>
        </div>`
      )
      .join('');
  }

  function renderUsers(users) {
    const body = $('#usersBody');
    if (!users.length) {
      body.innerHTML = '<tr><td colspan="4" class="table-empty">Chưa có người dùng</td></tr>';
      return;
    }
    body.innerHTML = users
      .map((u) => {
        const isAdmin = u.role === 'admin';
        return `<tr>
          <td>
            <div class="user-cell">
              <span class="admin-avatar">${LW.escape(u.username.slice(0, 1))}</span>
              <span>${LW.escape(u.username)}</span>
              <span class="role-badge ${isAdmin ? 'role-admin' : 'role-user'}">${isAdmin ? 'ADMIN' : 'USER'}</span>
            </div>
          </td>
          <td class="balance-now">${LW.fmt(u.balance)}đ</td>
          <td class="admin-muted">${fmtTime(u.createdAt)}</td>
          <td>
            <div class="balance-actions">
              <input class="admin-amount" type="number" min="0" step="1000" placeholder="Nhập số tiền" data-amount-for="${LW.escape(u.id)}" aria-label="Số tiền điều chỉnh cho ${LW.escape(u.username)}">
              <button class="btn btn-primary btn-xs" type="button" data-balance-mode="add" data-user-id="${LW.escape(u.id)}">＋ Cộng</button>
              <button class="btn btn-ghost btn-xs" type="button" data-balance-mode="set" data-user-id="${LW.escape(u.id)}">Đặt</button>
              ${isAdmin ? `<button class="btn btn-gold btn-xs" type="button" data-balance-quick="${LW.escape(u.id)}">Về 9.999.999</button>` : ''}
            </div>
          </td>
        </tr>`;
      })
      .join('');
  }

  function renderRounds(rounds) {
    const body = $('#roundsBody');
    if (!rounds.length) {
      body.innerHTML = '<tr><td colspan="8" class="table-empty">Chưa có phiên nào được quyết toán</td></tr>';
      return;
    }
    body.innerHTML = rounds
      .map((r) => {
        const cat = categoryOf(r);
        return `<tr>
          <td><strong>#${r.roundNo}</strong></td>
          <td class="admin-muted">${fmtTime(r.settledAt)}</td>
          <td>${r.dice.join(' · ')}</td>
          <td><strong>${r.total}</strong></td>
          <td><span class="tag tag-${cat}">${outcomeLabel(cat)}</span></td>
          <td>${r.betCount}</td>
          <td>${LW.fmt(r.wagered)}đ</td>
          <td>${LW.fmt(r.payout)}đ</td>
        </tr>`;
      })
      .join('');
  }

  function renderTransactions(txs) {
    const body = $('#txBody');
    if (!txs.length) {
      body.innerHTML = '<tr><td colspan="6" class="table-empty">Chưa có giao dịch</td></tr>';
      return;
    }
    body.innerHTML = txs
      .map((t) => {
        const sign = t.amount > 0 ? '+' : '';
        const amountCls = t.amount > 0 ? 'pos' : t.amount < 0 ? 'neg' : '';
        const label = TX_TYPE_LABEL[t.type] || t.type;
        return `<tr>
          <td class="admin-muted">${fmtTime(t.createdAt)}</td>
          <td>${LW.escape(t.username)}</td>
          <td><span class="tx-type ${LW.escape(t.type)}">${LW.escape(label)}</span></td>
          <td class="tx-amount ${amountCls}">${sign}${LW.fmt(t.amount)}đ</td>
          <td>${LW.fmt(t.balanceAfter)}đ</td>
          <td>${LW.escape(t.note || '')}</td>
        </tr>`;
      })
      .join('');
  }

  function renderOverview(data) {
    overview = data;
    $('#overviewTime').textContent = fmtTime(data.now);
    renderStats(data.stats);
    renderUsers(data.users);
    renderRounds(data.rounds);
    renderTransactions(data.transactions);
  }

  async function loadOverview() {
    try {
      const data = await LW.api('/admin/overview');
      showDashboard();
      renderOverview(data);
      if (LW.user) {
        const self = data.users.find((u) => u.id === LW.user.id);
        if (self && self.balance !== LW.user.balance) {
          LW.applyUser({ ...LW.user, balance: self.balance });
        }
      }
    } catch (err) {
      if (!LW.user) {
        showGate(
          'Trang quản trị',
          'Đăng nhập bằng tài khoản admin để quản lý người chơi, điều chỉnh số dư và theo dõi lịch sử phiên cược.',
          true
        );
      } else {
        showGate(
          'Không có quyền truy cập',
          `Tài khoản “${LW.user.username}” không phải là admin. Hãy đăng xuất và đăng nhập bằng tài khoản admin để tiếp tục.`,
          false
        );
      }
    }
  }

  async function adjustBalance(userId, mode, amount) {
    if (!Number.isInteger(amount) || amount < 0) {
      LW.toast('Vui lòng nhập số tiền hợp lệ (số nguyên không âm).', 'error');
      return;
    }
    try {
      const res = await LW.api(`/admin/users/${encodeURIComponent(userId)}/balance`, {
        method: 'POST',
        body: { mode, amount },
      });
      LW.toast(
        `${mode === 'set' ? 'Đã đặt' : 'Đã cộng'} số dư cho ${res.user.username}: ${LW.fmt(res.user.balance)}đ`,
        'success'
      );
      if (LW.user && res.user.id === LW.user.id) {
        LW.applyUser({ ...LW.user, balance: res.user.balance });
      }
      await loadOverview();
    } catch (err) {
      LW.toast(err.message, 'error');
    }
  }

  gate.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-logout]');
    if (btn) LW.logout();
  });

  $('#usersBody').addEventListener('click', (e) => {
    const quick = e.target.closest('[data-balance-quick]');
    if (quick) {
      adjustBalance(quick.dataset.balanceQuick, 'set', 9999999);
      return;
    }
    const modeBtn = e.target.closest('[data-balance-mode]');
    if (!modeBtn) return;
    const userId = modeBtn.dataset.userId;
    const input = document.querySelector(`.admin-amount[data-amount-for="${CSS.escape(userId)}"]`);
    const raw = input ? input.value.trim() : '';
    const amount = Number(raw);
    if (raw === '' || !Number.isFinite(amount) || amount < 0 || Math.floor(amount) !== amount) {
      LW.toast('Nhập số tiền là số nguyên không âm trước khi điều chỉnh.', 'error');
      if (input) input.focus();
      return;
    }
    adjustBalance(userId, modeBtn.dataset.balanceMode, amount);
  });

  $('#usersBody').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.classList.contains('admin-amount')) {
      const userId = e.target.dataset.amountFor;
      const addBtn = document.querySelector(`[data-balance-mode="add"][data-user-id="${CSS.escape(userId)}"]`);
      if (addBtn) addBtn.click();
    }
  });

  $('#refreshAdmin').addEventListener('click', () => {
    loadOverview().then(() => LW.toast('Đã làm mới dữ liệu.', 'info'));
  });

  window.addEventListener('lw:auth', () => {
    loadOverview();
  });

  LW.ready.then(() => {
    if (!LW.user) {
      showGate(
        'Trang quản trị',
        'Đăng nhập bằng tài khoản admin để quản lý người chơi, điều chỉnh số dư và theo dõi lịch sử phiên cược.',
        true
      );
      return;
    }
    if (LW.user.role !== 'admin') {
      showGate(
        'Không có quyền truy cập',
        `Tài khoản “${LW.user.username}” không phải là admin. Hãy đăng xuất và đăng nhập bằng tài khoản admin để tiếp tục.`,
        false
      );
      return;
    }
    loadOverview();
  });
})();
