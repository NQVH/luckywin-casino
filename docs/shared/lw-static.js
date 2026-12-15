/* ===== LuckyWin static demo backend (localStorage) ===== */
(function () {
  'use strict';

  const ACCOUNTS_KEY = 'lw_demo_accounts_v1';
  const SESSION_KEY = 'lw_demo_session_v1';
  const START_BALANCE = 10000000;

  function hashPass(str) {
    let h = 2166136261;
    const s = 'lw::' + String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); return true; } catch (_) { return false; }
  }
  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch (_) { /* ignore */ }
  }

  function seedAccounts() {
    let accounts = null;
    try {
      const raw = safeGet(ACCOUNTS_KEY);
      if (raw) accounts = JSON.parse(raw);
    } catch (_) { accounts = null; }
    if (!accounts || typeof accounts !== 'object') accounts = {};
    let changed = false;
    if (!accounts.admin) {
      accounts.admin = {
        password: hashPass('admin123'),
        balance: 9999999,
        role: 'admin',
        createdAt: Date.now()
      };
      changed = true;
    }
    if (!accounts.demo) {
      accounts.demo = {
        password: hashPass('demo123'),
        balance: START_BALANCE,
        role: 'user',
        createdAt: Date.now()
      };
      changed = true;
    }
    if (changed) safeSet(ACCOUNTS_KEY, JSON.stringify(accounts));
    return accounts;
  }

  let accounts = seedAccounts();

  function saveAccounts() {
    safeSet(ACCOUNTS_KEY, JSON.stringify(accounts));
  }

  function fmt(n) {
    return Math.round(Number(n) || 0).toLocaleString('vi-VN');
  }

  function getUser() {
    const name = safeGet(SESSION_KEY);
    if (!name) return null;
    const acc = accounts[name];
    if (!acc) return null;
    return {
      username: name,
      balance: Math.max(0, Math.round(Number(acc.balance) || 0)),
      role: acc.role || 'user'
    };
  }

  function applyDom(user) {
    const loggedIn = !!user;
    document.querySelectorAll('[data-auth="guest"]').forEach((el) => { el.hidden = loggedIn; });
    document.querySelectorAll('[data-auth="user"]').forEach((el) => { el.hidden = !loggedIn; });
    document.querySelectorAll('[data-balance]').forEach((el) => {
      el.textContent = loggedIn ? fmt(user.balance) : '0';
    });
    document.querySelectorAll('[data-username]').forEach((el) => {
      el.textContent = loggedIn ? user.username : 'Khách';
    });
    document.querySelectorAll('[data-avatar]').forEach((el) => {
      el.textContent = loggedIn ? user.username.slice(0, 1).toUpperCase() : 'K';
    });
    document.querySelectorAll('[data-admin-only]').forEach((el) => {
      el.hidden = !loggedIn || user.role !== 'admin';
    });
  }

  let lwUserCache = getUser();

  function notify() {
    lwUserCache = getUser();
    applyDom(lwUserCache);
    try {
      window.dispatchEvent(new CustomEvent('lw:user', { detail: { user: lwUserCache } }));
    } catch (_) { /* ignore */ }
    return lwUserCache;
  }

  const LWLocal = {
    START_BALANCE: START_BALANCE,
    fmt: fmt,
    getUser: getUser,
    isLoggedIn: () => !!getUser(),
    login(username, password) {
      username = String(username || '').trim().toLowerCase();
      password = String(password || '');
      if (!username || !password) return { ok: false, error: 'Vui lòng nhập tài khoản và mật khẩu.' };
      const acc = accounts[username];
      if (!acc || acc.password !== hashPass(password)) {
        return { ok: false, error: 'Sai tài khoản hoặc mật khẩu.' };
      }
      safeSet(SESSION_KEY, username);
      const user = notify();
      return { ok: true, user: user };
    },
    register(username, password) {
      username = String(username || '').trim().toLowerCase();
      password = String(password || '');
      if (!/^[a-z0-9_]{3,16}$/.test(username)) {
        return { ok: false, error: 'Tài khoản gồm 3–16 ký tự chữ thường, số hoặc dấu gạch dưới.' };
      }
      if (password.length < 4) return { ok: false, error: 'Mật khẩu cần ít nhất 4 ký tự.' };
      if (accounts[username]) return { ok: false, error: 'Tài khoản này đã tồn tại.' };
      accounts[username] = {
        password: hashPass(password),
        balance: START_BALANCE,
        role: 'user',
        createdAt: Date.now()
      };
      saveAccounts();
      safeSet(SESSION_KEY, username);
      const user = notify();
      return { ok: true, user: user };
    },
    logout() {
      safeRemove(SESSION_KEY);
      notify();
      return true;
    },
    setBalance(value) {
      const name = safeGet(SESSION_KEY);
      const acc = name && accounts[name];
      if (!acc) return false;
      const next = Math.max(0, Math.round(Number(value) || 0));
      if (next !== Math.round(Number(acc.balance) || 0)) {
        acc.balance = next;
        saveAccounts();
      }
      notify();
      return true;
    },
    adjustBalance(delta) {
      const name = safeGet(SESSION_KEY);
      const acc = name && accounts[name];
      if (!acc) return { ok: false, error: 'Vui lòng đăng nhập để dùng coin demo.' };
      delta = Math.round(Number(delta) || 0);
      const cur = Math.max(0, Math.round(Number(acc.balance) || 0));
      let applied = delta;
      if (delta < 0) applied = -Math.min(cur, -delta);
      const next = cur + applied;
      if (next !== cur) {
        acc.balance = next;
        saveAccounts();
      }
      const user = notify();
      return { ok: true, balance: user.balance, applied: applied };
    },
    refill() {
      const name = safeGet(SESSION_KEY);
      const acc = name && accounts[name];
      if (!acc) return false;
      acc.balance = START_BALANCE;
      saveAccounts();
      notify();
      return true;
    }
  };

  window.LWLocal = LWLocal;

  /* ---------- Minimal window.LW shim for game pages ---------- */
  let toastStack = null;
  function toast(message, type) {
    if (!toastStack) {
      toastStack = document.createElement('div');
      toastStack.className = 'toast-stack';
      document.body.appendChild(toastStack);
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (type === 'success' ? 'success' : type === 'error' ? 'error' : 'info');
    el.textContent = message;
    toastStack.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('leaving');
      window.setTimeout(() => el.remove(), 260);
    }, 2600);
    while (toastStack.children.length > 4) toastStack.firstChild.remove();
  }

  const LW = window.LW = {};
  Object.defineProperty(LW, 'user', {
    get() { return lwUserCache; },
    set(v) { lwUserCache = v || null; }
  });
  LW.fmt = fmt;
  LW.toast = toast;
  LW.ready = Promise.resolve();
  LW.refreshUser = async function () {
    lwUserCache = getUser();
    applyDom(lwUserCache);
    return lwUserCache;
  };
  LW.applyUser = function (user) {
    if (user && user.username && accounts[user.username]) {
      const acc = accounts[user.username];
      const next = Math.max(0, Math.round(Number(user.balance) || 0));
      if (next !== Math.round(Number(acc.balance) || 0)) {
        acc.balance = next;
        saveAccounts();
      }
    }
    lwUserCache = getUser() || user || null;
    applyDom(lwUserCache);
    try {
      window.dispatchEvent(new CustomEvent('lw:user', { detail: { user: lwUserCache } }));
    } catch (_) { /* ignore */ }
    return lwUserCache;
  };
  LW.logout = function () {
    LWLocal.logout();
    window.location.href = '../index.html';
  };

  /* ---------- Intercept Bắn Cá wallet sync request ---------- */
  function jsonResponse(status, obj) {
    const text = JSON.stringify(obj);
    if (typeof Response === 'function') {
      return new Response(text, { status: status, headers: { 'Content-Type': 'application/json' } });
    }
    return { ok: status < 400, status: status, json: async () => obj, text: async () => text };
  }
  const realFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf('/api/fish/sync') !== -1) {
      let body = {};
      try { body = JSON.parse((init && init.body) || '{}'); } catch (_) { body = {}; }
      const delta = Number(body.delta);
      if (!Number.isFinite(delta)) return Promise.resolve(jsonResponse(400, { error: 'Dữ liệu không hợp lệ' }));
      const res = LWLocal.adjustBalance(delta);
      if (!res.ok) return Promise.resolve(jsonResponse(401, { error: res.error }));
      return Promise.resolve(jsonResponse(200, { balance: res.balance, applied: res.applied }));
    }
    if (realFetch) return realFetch(input, init);
    return Promise.reject(new Error('fetch unavailable'));
  };

  /* ---------- Auth buttons & cross-tab sync ---------- */
  document.addEventListener('click', (e) => {
    const open = e.target.closest && e.target.closest('[data-open-auth]');
    if (open) {
      e.preventDefault();
      const tab = open.getAttribute('data-open-auth') === 'register' ? 'register' : 'login';
      const base = /\/banca\//.test(location.pathname) || /\/xocdia\//.test(location.pathname) ? '../index.html' : 'index.html';
      window.location.href = base + '?tab=' + tab;
      return;
    }
    const logout = e.target.closest && e.target.closest('[data-logout]');
    if (logout) {
      e.preventDefault();
      LWLocal.logout();
      const base = /\/banca\//.test(location.pathname) || /\/xocdia\//.test(location.pathname) ? '../index.html' : 'index.html';
      window.location.href = base;
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key !== ACCOUNTS_KEY && e.key !== SESSION_KEY) return;
    accounts = seedAccounts();
    notify();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => notify());
  } else {
    notify();
  }
})();
