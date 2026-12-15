/* ===== LuckyWin - shared client helpers ===== */
(function () {
  'use strict';

  const LW = (window.LW = {
    user: null,
    ready: null,
  });

  LW.fmt = function (n) {
    return Math.round(Number(n) || 0).toLocaleString('vi-VN');
  };

  LW.escape = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));
  };

  LW.labelOf = function (type) {
    if (type === 'tai') return 'TÀI';
    if (type === 'xiu') return 'XỈU';
    if (type === 'bao') return 'BÃO';
    if (type === 'sum_3') return 'Tổng 3';
    if (type === 'sum_18') return 'Tổng 18';
    if (String(type).startsWith('sum_')) return 'Tổng ' + String(type).slice(4);
    return String(type);
  };

  LW.api = async function (path, options) {
    options = options || {};
    const init = {
      method: options.method || 'GET',
      headers: {},
      credentials: 'same-origin',
    };
    if (options.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
    let res;
    try {
      res = await fetch('/api' + path, init);
    } catch (err) {
      throw new Error('Không kết nối được máy chủ. Vui lòng thử lại.');
    }
    let data = {};
    try {
      data = await res.json();
    } catch (err) {
      data = {};
    }
    if (!res.ok) {
      throw new Error(data.error || 'Có lỗi xảy ra, vui lòng thử lại.');
    }
    return data;
  };

  function emit(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail || {} }));
  }
  LW.emit = emit;

  LW.applyUser = function (user) {
    LW.user = user || null;
    const loggedIn = !!LW.user;
    document.querySelectorAll('[data-auth="guest"]').forEach((el) => {
      el.hidden = loggedIn;
    });
    document.querySelectorAll('[data-auth="user"]').forEach((el) => {
      el.hidden = !loggedIn;
    });
    document.querySelectorAll('[data-balance]').forEach((el) => {
      el.textContent = loggedIn ? LW.fmt(LW.user.balance) : '0';
    });
    if (loggedIn) {
      document.querySelectorAll('[data-username]').forEach((el) => {
        el.textContent = LW.user.username;
      });
      document.querySelectorAll('[data-avatar]').forEach((el) => {
        el.textContent = LW.user.username.slice(0, 1);
      });
      document.querySelectorAll('[data-admin-only]').forEach((el) => {
        el.hidden = LW.user.role !== 'admin';
      });
    } else {
      document.querySelectorAll('[data-admin-only]').forEach((el) => {
        el.hidden = true;
      });
    }
    emit('lw:user', { user: LW.user });
  };

  LW.refreshUser = async function () {
    const data = await LW.api('/me');
    LW.applyUser(data.user);
    return data.user;
  };

  // ---------- Toast ----------
  let toastStack = null;
  LW.toast = function (message, type) {
    if (!toastStack) {
      toastStack = document.createElement('div');
      toastStack.className = 'toast-stack';
      document.body.appendChild(toastStack);
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = message;
    toastStack.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('leaving');
      window.setTimeout(() => el.remove(), 260);
    }, 2600);
    while (toastStack.children.length > 4) toastStack.firstChild.remove();
  };

  // ---------- Modal (auth + deposit) ----------
  let modalEl = null;
  let modalMode = 'login';

  function buildModal() {
    if (modalEl) return modalEl;
    const brandMark = `
      <svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id="modalGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#6d28d9"/>
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#modalGrad)"/>
        <circle cx="16" cy="16" r="3.4" fill="#fff"/>
        <circle cx="32" cy="16" r="3.4" fill="#fde68a"/>
        <circle cx="24" cy="24" r="3.4" fill="#fff"/>
        <circle cx="16" cy="32" r="3.4" fill="#fde68a"/>
        <circle cx="32" cy="32" r="3.4" fill="#fff"/>
      </svg>`;

    modalEl = document.createElement('div');
    modalEl.className = 'modal-backdrop';
    modalEl.id = 'lwModal';
    modalEl.hidden = true;
    modalEl.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="lwModalTitle">
        <button class="modal-close" type="button" data-modal-close aria-label="Đóng">×</button>
        <div class="modal-brand">
          ${brandMark}
          <span class="brand-text">Lucky<em>Win</em></span>
        </div>
        <div id="authView">
          <div class="auth-tabs" role="tablist">
            <button type="button" data-auth-tab="login" class="active">Đăng nhập</button>
            <button type="button" data-auth-tab="register">Đăng ký</button>
          </div>
          <form id="authForm" novalidate>
            <label class="field">
              <span>Tên đăng nhập</span>
              <input name="username" autocomplete="username" placeholder="Nhập tên đăng nhập" maxlength="20" required>
            </label>
            <label class="field">
              <span>Mật khẩu</span>
              <input name="password" type="password" autocomplete="current-password" placeholder="Nhập mật khẩu" maxlength="72" required>
            </label>
            <label class="field" data-register-only hidden>
              <span>Nhập lại mật khẩu</span>
              <input name="confirm" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu" maxlength="72">
            </label>
            <p class="form-error" id="authError" hidden></p>
            <button class="btn btn-primary btn-block" type="submit" id="authSubmit">Đăng nhập</button>
          </form>
          <div class="demo-creds" data-login-only>
            Tài khoản admin có sẵn: <code>admin</code> / <code>admin123</code><br>
            Số dư khởi tạo: <strong>9.999.999đ</strong> — dùng để chơi thử một mình.
          </div>
          <p class="modal-hint" data-login-only>Chưa có tài khoản? Chọn <b>Đăng ký</b> để tạo tài khoản mới.</p>
          <p class="modal-hint" data-register-only hidden>Tài khoản mới nhận ngay <b>100.000đ</b> tiền demo.</p>
        </div>
        <div id="depositView" hidden>
          <h3 class="modal-title" id="lwModalTitle">Nạp tiền</h3>
          <div class="deposit-box">
            <div class="deposit-label">Số dư hiện tại</div>
            <div class="deposit-amount" data-modal-balance>0đ</div>
          </div>
          <p class="deposit-note">
            Đây là bản demo chơi một mình — toàn bộ tiền trong game là <strong>tiền ảo</strong>, không có giao dịch thật.
            Tài khoản admin đã được cấp sẵn <strong>9.999.999đ</strong>; bạn có thể điều chỉnh số dư bất cứ lúc nào trong trang quản trị.
          </p>
          <div data-auth="user" hidden>
            <a class="btn btn-primary btn-block" href="/admin" data-admin-only hidden>Mở trang quản trị</a>
          </div>
          <div data-auth="guest">
            <button class="btn btn-primary btn-block" type="button" data-open-auth="login">Đăng nhập bằng admin</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl || e.target.closest('[data-modal-close]')) closeModal();
    });
    modalEl.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setAuthTab(btn.dataset.authTab));
    });
    const form = modalEl.querySelector('#authForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = modalEl.querySelector('#authError');
      const submitBtn = modalEl.querySelector('#authSubmit');
      errorEl.hidden = true;
      const fd = new FormData(form);
      const username = String(fd.get('username') || '').trim();
      const password = String(fd.get('password') || '');
      const confirm = String(fd.get('confirm') || '');
      if (!username || !password) {
        errorEl.textContent = 'Vui lòng nhập tên đăng nhập và mật khẩu.';
        errorEl.hidden = false;
        return;
      }
      if (modalMode === 'register' && password !== confirm) {
        errorEl.textContent = 'Mật khẩu nhập lại không khớp.';
        errorEl.hidden = false;
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = modalMode === 'register' ? 'Đang tạo tài khoản...' : 'Đang đăng nhập...';
      try {
        const path = modalMode === 'register' ? '/auth/register' : '/auth/login';
        const data = await LW.api(path, { method: 'POST', body: { username, password } });
        LW.applyUser(data.user);
        closeModal();
        LW.toast('Xin chào ' + data.user.username + '!', 'success');
        emit('lw:auth', { user: data.user });
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = modalMode === 'register' ? 'Tạo tài khoản' : 'Đăng nhập';
      }
    });
    return modalEl;
  }

  function setAuthTab(tab) {
    modalMode = tab === 'register' ? 'register' : 'login';
    if (!modalEl) return;
    modalEl.querySelectorAll('[data-auth-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.authTab === modalMode);
    });
    const isRegister = modalMode === 'register';
    modalEl.querySelectorAll('[data-register-only]').forEach((el) => {
      el.hidden = !isRegister;
    });
    modalEl.querySelectorAll('[data-login-only]').forEach((el) => {
      el.hidden = isRegister;
    });
    const pw = modalEl.querySelector('input[name="password"]');
    const confirm = modalEl.querySelector('input[name="confirm"]');
    if (pw) pw.autocomplete = isRegister ? 'new-password' : 'current-password';
    if (confirm) confirm.required = isRegister;
    const submit = modalEl.querySelector('#authSubmit');
    if (submit) submit.textContent = isRegister ? 'Tạo tài khoản' : 'Đăng nhập';
    const err = modalEl.querySelector('#authError');
    if (err) err.hidden = true;
    const title = modalEl.querySelector('#lwModalTitle');
    if (title) title.textContent = isRegister ? 'Tạo tài khoản' : 'Đăng nhập';
  }

  function openModal() {
    const el = buildModal();
    el.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  LW.openAuthModal = function (tab) {
    openModal();
    const el = buildModal();
    el.querySelector('#authView').hidden = false;
    el.querySelector('#depositView').hidden = true;
    setAuthTab(tab || 'login');
    window.setTimeout(() => {
      const input = el.querySelector('#authForm input[name="username"]');
      if (input) input.focus();
    }, 40);
  };

  LW.openDepositModal = function () {
    openModal();
    const el = buildModal();
    el.querySelector('#authView').hidden = true;
    el.querySelector('#depositView').hidden = false;
    const balanceEl = el.querySelector('[data-modal-balance]');
    if (balanceEl) {
      balanceEl.textContent = LW.user ? LW.fmt(LW.user.balance) + 'đ' : 'Chưa đăng nhập';
    }
    el.querySelectorAll('[data-auth]').forEach((node) => {
      const wantsUser = node.dataset.auth === 'user';
      node.hidden = wantsUser ? !LW.user : !!LW.user;
    });
    el.querySelectorAll('[data-admin-only]').forEach((node) => {
      node.hidden = !LW.user || LW.user.role !== 'admin';
    });
  };

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    document.body.style.overflow = '';
  }
  LW.closeModal = closeModal;

  LW.logout = async function () {
    try {
      await LW.api('/auth/logout', { method: 'POST' });
    } catch (err) {
      // ignore network errors, still clear local session UI
    }
    LW.applyUser(null);
    LW.toast('Đã đăng xuất.', 'info');
    emit('lw:auth', { user: null });
  };

  // ---------- Global delegated events ----------
  document.addEventListener('click', (e) => {
    const authTrigger = e.target.closest('[data-open-auth]');
    if (authTrigger) {
      e.preventDefault();
      LW.openAuthModal(authTrigger.dataset.openAuth);
      return;
    }
    if (e.target.closest('[data-open-deposit]')) {
      e.preventDefault();
      LW.openDepositModal();
      return;
    }
    if (e.target.closest('[data-logout]')) {
      e.preventDefault();
      LW.logout();
      return;
    }
    const toggle = e.target.closest('.user-menu-toggle');
    if (toggle) {
      const box = toggle.closest('.user-box');
      if (box) {
        const wasOpen = box.classList.contains('open');
        document.querySelectorAll('.user-box.open').forEach((b) => b.classList.remove('open'));
        if (!wasOpen) box.classList.add('open');
      }
      return;
    }
    if (!e.target.closest('.user-box')) {
      document.querySelectorAll('.user-box.open').forEach((b) => b.classList.remove('open'));
    }
    const soon = e.target.closest('[data-soon]');
    if (soon) {
      e.preventDefault();
      LW.toast('Danh mục này đang được hoàn thiện trong bản demo.', 'info');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  LW.ready = new Promise((resolve) => {
    const start = () => {
      LW.refreshUser()
        .catch(() => LW.applyUser(null))
        .then((user) => resolve(user));
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  });
})();
