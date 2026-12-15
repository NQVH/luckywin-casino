/* ===== LuckyWin Demo portal ===== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');

  const authForm = $('authForm');
  const authUser = $('authUser');
  const authPass = $('authPass');
  const authPass2 = $('authPass2');
  const authError = $('authError');
  const authSubmit = $('authSubmit');
  const confirmField = $('confirmField');
  const authNote = $('authNote');
  const gameGateNote = $('gameGateNote');
  const toastStack = $('toastStack');

  let mode = 'login';

  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info');
    el.textContent = msg;
    toastStack.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('leaving');
      window.setTimeout(() => el.remove(), 260);
    }, 2500);
    while (toastStack.children.length > 4) toastStack.firstChild.remove();
  }

  function setMode(next) {
    mode = next === 'register' ? 'register' : 'login';
    document.querySelectorAll('.auth-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.tab === mode);
    });
    if (confirmField) confirmField.hidden = mode !== 'register';
    if (authSubmit) authSubmit.textContent = mode === 'register' ? 'Đăng ký & nhận 10.000.000đ' : 'Đăng nhập';
    if (authNote) {
      authNote.innerHTML = mode === 'register'
        ? 'Đã có tài khoản? Chuyển sang <b>Đăng nhập</b>.'
        : 'Chưa có tài khoản? Chuyển sang <b>Đăng ký</b> — nhận ngay 10.000.000đ coin demo.';
    }
    if (authPass) {
      authPass.setAttribute('autocomplete', mode === 'register' ? 'new-password' : 'current-password');
    }
    if (authError) authError.textContent = '';
  }

  function syncGate(user) {
    const logged = !!user;
    document.querySelectorAll('.play-btn').forEach((btn) => {
      btn.classList.toggle('locked', !logged);
      btn.textContent = logged
        ? (btn.dataset.play === 'banca' ? 'Chơi Bắn Cá →' : 'Chơi Xóc Đĩa →')
        : 'Đăng nhập để chơi';
    });
    document.querySelectorAll('.game-state').forEach((el) => {
      el.textContent = logged ? 'Sẵn sàng · dùng chung ' + fmt(user.balance) + 'đ' : 'Cần đăng nhập';
    });
    if (gameGateNote) {
      gameGateNote.textContent = logged ? '✓ Đã đăng nhập — chọn game để chơi' : 'Đăng nhập để vào game';
      gameGateNote.classList.toggle('ok', logged);
    }
  }

  function refreshFromSession() {
    const user = window.LWLocal ? window.LWLocal.getUser() : null;
    syncGate(user);
    return user;
  }

  function submitForm(e) {
    e.preventDefault();
    if (!window.LWLocal) return;
    const username = ($('authUser').value || '').trim();
    const password = authPass.value || '';
    let res;
    if (mode === 'register') {
      if (password !== (authPass2.value || '')) {
        if (authError) authError.textContent = 'Mật khẩu nhập lại không khớp.';
        return;
      }
      res = window.LWLocal.register(username, password);
    } else {
      res = window.LWLocal.login(username, password);
    }
    if (!res.ok) {
      if (authError) authError.textContent = res.error || 'Có lỗi xảy ra.';
      return;
    }
    if (authError) authError.textContent = '';
    authForm.reset();
    toast(mode === 'register' ? 'Đã tạo tài khoản & đăng nhập thành công!' : 'Đăng nhập thành công!', 'success');
    refreshFromSession();
  }

  function logout() {
    if (!window.LWLocal) return;
    window.LWLocal.logout();
    refreshFromSession();
    toast('Đã đăng xuất.', 'info');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function refill() {
    const user = window.LWLocal && window.LWLocal.getUser();
    if (!user) return;
    window.LWLocal.refill();
    refreshFromSession();
    toast('Đã nạp lại 10.000.000đ coin demo!', 'success');
  }

  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => setMode(tab.dataset.tab));
  });
  if (authForm) authForm.addEventListener('submit', submitForm);

  const quickDemo = $('btnQuickDemo');
  if (quickDemo) {
    quickDemo.addEventListener('click', () => {
      if (!window.LWLocal) return;
      const res = window.LWLocal.login('demo', 'demo123');
      if (res.ok) {
        toast('Đã đăng nhập bằng tài khoản demo!', 'success');
        refreshFromSession();
      }
    });
  }

  $('btnLogout').addEventListener('click', logout);
  $('btnLogout2').addEventListener('click', logout);
  $('btnRefill').addEventListener('click', refill);
  $('btnRefill2').addEventListener('click', refill);

  document.addEventListener('click', (e) => {
    const play = e.target.closest && e.target.closest('[data-play]');
    if (!play) return;
    const user = window.LWLocal && window.LWLocal.getUser();
    if (!user) {
      toast('Vui lòng đăng nhập để vào game.', 'error');
      setMode('login');
      const card = document.querySelector('.auth-card');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const input = $('authUser');
      if (input) window.setTimeout(() => input.focus(), 350);
      return;
    }
    const target = play.dataset.play === 'banca' ? 'banca/index.html' : 'xocdia/index.html';
    window.location.href = target;
  });

  window.addEventListener('lw:user', () => refreshFromSession());
  window.addEventListener('storage', () => refreshFromSession());

  /* ---------- Boot ---------- */
  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get('tab');
  setMode(tabParam === 'register' ? 'register' : 'login');
  refreshFromSession();
})();
