/* ===== LuckyWin static-site backend shim (for GitHub Pages full homepage) ===== */
(function () {
  'use strict';

  const ACCOUNTS_KEY = 'lw_site_accounts_v1';
  const SESSION_KEY = 'lw_site_session_v1';
  const START_BALANCE = 100000;

  function hashPass(str) {
    let h = 2166136261;
    const s = 'lw::' + String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }
  function safeGet(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (_) { return false; } }
  function safeRemove(k) { try { localStorage.removeItem(k); } catch (_) { /* ignore */ } }

  function seed() {
    let acc = null;
    try {
      const raw = safeGet(ACCOUNTS_KEY);
      if (raw) acc = JSON.parse(raw);
    } catch (_) { acc = null; }
    if (!acc || typeof acc !== 'object') acc = {};
    let changed = false;
    if (!acc.admin) {
      acc.admin = {
        id: 'local-admin',
        username: 'admin',
        password: hashPass('admin123'),
        balance: 9999999,
        wallet: 0,
        role: 'admin',
        createdAt: Date.now(),
        transactions: []
      };
      changed = true;
    }
    if (!acc.demo) {
      acc.demo = {
        id: 'local-demo',
        username: 'demo',
        password: hashPass('demo123'),
        balance: 10000000,
        wallet: 0,
        role: 'user',
        createdAt: Date.now(),
        transactions: []
      };
      changed = true;
    }
    for (let i = 1; i <= 5; i++) {
      const uname = 'admin' + i;
      if (!acc[uname]) {
        acc[uname] = {
          id: 'local-' + uname,
          username: uname,
          password: hashPass('123456'),
          balance: 9999999,
          wallet: 0,
          role: 'admin',
          createdAt: Date.now(),
          transactions: []
        };
        changed = true;
      }
    }
    if (changed) safeSet(ACCOUNTS_KEY, JSON.stringify(acc));
    return acc;
  }

  let accounts = seed();
  function saveAccounts() { safeSet(ACCOUNTS_KEY, JSON.stringify(accounts)); }

  function getSessionName() { return safeGet(SESSION_KEY); }
  function currentAccount() {
    const name = getSessionName();
    return name && accounts[name] ? accounts[name] : null;
  }
  function publicUser(acc) {
    if (!acc) return null;
    return {
      id: acc.id,
      username: acc.username,
      role: acc.role || 'user',
      balance: Math.max(0, Math.round(Number(acc.balance) || 0)),
      wallet: Math.max(0, Math.round(Number(acc.wallet) || 0)),
      createdAt: acc.createdAt || Date.now()
    };
  }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('vi-VN'); }
  function txMeta(type) {
    const map = {
      init: { kind: 'Khởi tạo', method: 'Hệ thống' },
      admin: { kind: 'Điều chỉnh', method: 'Quản trị' },
      fish_bet: { kind: 'Bắn cá', method: 'Ví LuckyWin' },
      fish_win: { kind: 'Thắng bắn cá', method: 'Ví LuckyWin' },
      xocdia_bet: { kind: 'Xóc đĩa', method: 'Ví LuckyWin' },
      xocdia_win: { kind: 'Thắng xóc đĩa', method: 'Ví LuckyWin' },
      transfer_out: { kind: 'Chuyển vào hũ', method: 'Hũ tích lũy' },
      transfer_in: { kind: 'Chuyển ra hũ', method: 'Ví LuckyWin' }
    };
    return map[type] || { kind: 'Khác', method: 'Hệ thống' };
  }
  function pushTx(acc, type, amount, note) {
    if (!Array.isArray(acc.transactions)) acc.transactions = [];
    acc.transactions.push({
      id: 'tx-' + Date.now() + '-' + Math.random().toString(16).slice(2),
      type: type,
      amount: Math.round(amount),
      balanceAfter: acc.balance,
      note: note || '',
      createdAt: Date.now()
    });
    if (acc.transactions.length > 300) acc.transactions = acc.transactions.slice(-300);
  }

  function jsonResponse(status, obj) {
    const text = JSON.stringify(obj);
    if (typeof Response === 'function') {
      return new Response(text, { status: status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
    }
    return { ok: status >= 200 && status < 300, status: status, json: async () => obj, text: async () => text };
  }
  function bodyOf(init) {
    if (!init || init.body == null) return {};
    if (typeof init.body === 'string') {
      try { return JSON.parse(init.body); } catch (_) { return {}; }
    }
    return {};
  }

  function handleAuthRegister(body) {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (username.length < 3 || username.length > 20) {
      return jsonResponse(400, { error: 'Tên đăng nhập cần từ 3 đến 20 ký tự.' });
    }
    if (password.length < 4) return jsonResponse(400, { error: 'Mật khẩu cần ít nhất 4 ký tự.' });
    if (accounts[username]) return jsonResponse(409, { error: 'Tên đăng nhập đã tồn tại.' });
    const acc = {
      id: 'local-' + username.toLowerCase().replace(/[^a-z0-9]/g, '') + '-' + Date.now().toString(36),
      username: username,
      password: hashPass(password),
      balance: START_BALANCE,
      wallet: 0,
      role: 'user',
      createdAt: Date.now(),
      transactions: []
    };
    accounts[username] = acc;
    pushTx(acc, 'init', START_BALANCE, 'Số dư khởi tạo tài khoản demo');
    saveAccounts();
    safeSet(SESSION_KEY, username);
    return jsonResponse(200, { user: publicUser(acc) });
  }

  function handleAuthLogin(body) {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const acc = accounts[username];
    if (!acc || acc.password !== hashPass(password)) {
      return jsonResponse(401, { error: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }
    safeSet(SESSION_KEY, username);
    return jsonResponse(200, { user: publicUser(acc) });
  }

  function handleWalletSync(body, game) {
    const acc = currentAccount();
    if (!acc) {
      return jsonResponse(401, {
        error: game === 'xocdia'
          ? 'Vui lòng đăng nhập để chơi xóc đĩa bằng số dư demo.'
          : 'Vui lòng đăng nhập để chơi bắn cá bằng số dư demo.'
      });
    }
    const raw = Number(body.delta);
    if (!Number.isFinite(raw)) return jsonResponse(400, { error: 'Dữ liệu đồng bộ không hợp lệ.' });
    const delta = Math.trunc(raw);
    if (Math.abs(delta) > 100000000) return jsonResponse(400, { error: 'Giá trị đồng bộ quá lớn.' });
    const cur = Math.max(0, Math.round(Number(acc.balance) || 0));
    let applied = delta;
    if (delta < 0) applied = -Math.min(-delta, cur);
    if (applied !== 0) {
      acc.balance = cur + applied;
      const isX = game === 'xocdia';
      const type = applied > 0 ? (isX ? 'xocdia_win' : 'fish_win') : (isX ? 'xocdia_bet' : 'fish_bet');
      const note = applied > 0 ? (isX ? 'Thắng xóc đĩa demo' : 'Thắng bắn cá demo') : (isX ? 'Xóc đĩa demo' : 'Bắn cá demo');
      const last = acc.transactions && acc.transactions[acc.transactions.length - 1];
      if (last && last.type === type && Date.now() - last.createdAt < 120000) {
        last.amount += applied;
        last.balanceAfter = acc.balance;
        last.createdAt = Date.now();
      } else {
        pushTx(acc, type, applied, note);
      }
      saveAccounts();
    }
    return jsonResponse(200, { balance: acc.balance, applied: applied });
  }

  function buildOverview(acc, now) {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now - i * 86400000);
      days.push({
        key: d.toISOString().slice(0, 10),
        label: String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'),
        start: d.getTime(),
        end: d.getTime() + 86400000,
        wager: 0,
        payout: 0,
        count: 0
      });
    }
    const txs = (acc.transactions || []).slice().reverse().map((t) => {
      const meta = txMeta(t.type);
      return {
        id: t.id,
        type: t.type,
        kind: meta.kind,
        method: meta.method,
        amount: t.amount,
        balanceAfter: t.balanceAfter,
        note: t.note || '',
        time: t.createdAt,
        status: 'success'
      };
    });
    const wallet = acc.wallet || 0;
    return {
      now: now,
      user: publicUser(acc),
      stats: { totalWagered: 0, totalPayout: 0, totalNet: 0, betCount: 0, wins: 0, losses: 0, roundsPlayed: 0 },
      bets: [],
      daily: days,
      transactions: txs,
      vip: {
        level: 0,
        points: 0,
        nextThreshold: 100,
        progress: 0,
        rewards: { deposit: 5000, weekly: 2500, monthly: 5000 },
        tiers: [{ level: 1, points: 100, reached: false }]
      },
      prize: {
        balance: wallet,
        totalIncome: 0,
        todayProfit: 0,
        chart: days.map((d) => ({ label: d.label, wager: 0, payout: 0, net: 0 })),
        transfers: txs.filter((t) => t.type === 'transfer_in' || t.type === 'transfer_out').slice(0, 10)
      },
      drawResults: [],
      inbox: { messages: [], notifications: [] }
    };
  }

  function handleAccountTransfer(body) {
    const acc = currentAccount();
    if (!acc) return jsonResponse(401, { error: 'Vui lòng đăng nhập để chuyển quỹ.' });
    const direction = body.direction === 'to_main' ? 'to_main' : body.direction === 'to_wallet' ? 'to_wallet' : null;
    const amount = Number(body.amount);
    if (!direction) return jsonResponse(400, { error: 'Chiều chuyển quỹ không hợp lệ.' });
    if (!Number.isSafeInteger(amount) || amount < 1000) return jsonResponse(400, { error: 'Số tiền chuyển tối thiểu 1.000đ.' });
    acc.wallet = acc.wallet || 0;
    if (direction === 'to_wallet') {
      if (amount > acc.balance) return jsonResponse(400, { error: 'Số dư chính không đủ để chuyển quỹ.' });
      acc.balance -= amount;
      acc.wallet += amount;
      pushTx(acc, 'transfer_out', -amount, 'Chuyển quỹ vào Hũ tích lũy');
    } else {
      if (amount > acc.wallet) return jsonResponse(400, { error: 'Hũ tích lũy không đủ để rút về số dư chính.' });
      acc.wallet -= amount;
      acc.balance += amount;
      pushTx(acc, 'transfer_in', amount, 'Chuyển quỹ từ Hũ tích lũy về số dư chính');
    }
    saveAccounts();
    return jsonResponse(200, { user: publicUser(acc), wallet: acc.wallet });
  }

  const realFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    const match = url.match(/\/api(\/[^?#]*)/);
    if (!match) {
      if (realFetch) return realFetch(input, init);
      return Promise.reject(new Error('fetch unavailable'));
    }
    const path = match[1];
    const body = bodyOf(init);

    if (method === 'POST' && path === '/auth/register') return Promise.resolve(handleAuthRegister(body));
    if (method === 'POST' && path === '/auth/login') return Promise.resolve(handleAuthLogin(body));
    if (method === 'POST' && path === '/auth/logout') {
      safeRemove(SESSION_KEY);
      return Promise.resolve(jsonResponse(200, { ok: true }));
    }
    if (method === 'GET' && path === '/me') {
      const acc = currentAccount();
      if (!acc) return Promise.resolve(jsonResponse(401, { error: 'Chưa đăng nhập.' }));
      return Promise.resolve(jsonResponse(200, { user: publicUser(acc) }));
    }
    if (method === 'POST' && path === '/fish/sync') return Promise.resolve(handleWalletSync(body, 'fish'));
    if (method === 'POST' && path === '/xocdia/sync') return Promise.resolve(handleWalletSync(body, 'xocdia'));
    if (method === 'GET' && path === '/account/overview') {
      const acc = currentAccount();
      if (!acc) return Promise.resolve(jsonResponse(401, { error: 'Vui lòng đăng nhập để xem thông tin tài khoản.' }));
      return Promise.resolve(jsonResponse(200, buildOverview(acc, Date.now())));
    }
    if (method === 'POST' && path === '/account/transfer') return Promise.resolve(handleAccountTransfer(body));
    if (method === 'GET' && path === '/admin/overview') {
      const acc = currentAccount();
      if (!acc) return Promise.resolve(jsonResponse(401, { error: 'Vui lòng đăng nhập bằng tài khoản admin.' }));
      if (acc.role !== 'admin') return Promise.resolve(jsonResponse(403, { error: 'Bạn không có quyền truy cập trang quản trị.' }));
      return Promise.resolve(jsonResponse(200, {
        users: Object.values(accounts).map(publicUser),
        stats: { totalUsers: Object.keys(accounts).length, totalBalance: Object.values(accounts).reduce((s, a) => s + Number(a.balance || 0), 0), rounds: 0, totalBets: 0 },
        rounds: [],
        transactions: []
      }));
    }
    return Promise.resolve(jsonResponse(404, { error: 'API này chỉ hoạt động ở bản chạy server Node.js.' }));
  };

  // Cross-tab account/session refresh
  window.addEventListener('storage', (e) => {
    if (e.key !== ACCOUNTS_KEY && e.key !== SESSION_KEY) return;
    accounts = seed();
    try {
      window.dispatchEvent(new CustomEvent('lw:user', { detail: { user: publicUser(currentAccount()) } }));
    } catch (_) { /* ignore */ }
  });
})();
