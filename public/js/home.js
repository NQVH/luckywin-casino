/* ===== LuckyWin - homepage interactions ===== */
(function () {
  'use strict';

  // ---------- Hero banner slider ----------
  const hero = document.getElementById('heroCarousel');
  if (hero) {
    const viewport = hero.querySelector('.hero-viewport');
    const track = document.getElementById('heroTrack');
    const slides = Array.from(hero.querySelectorAll('.hero-slide'));
    const dotsWrap = hero.querySelector('.hero-dots');
    const prevBtn = hero.querySelector('.hero-arrow.prev');
    const nextBtn = hero.querySelector('.hero-arrow.next');
    const AUTOPLAY_MS = 6000;
    let current = 0;
    let timer = null;

    slides.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', 'Chuyển tới banner ' + (idx + 1));
      dot.addEventListener('click', () => {
        show(idx);
        restart();
      });
      dotsWrap.appendChild(dot);
    });
    const dots = Array.from(dotsWrap.children);

    function show(idx) {
      current = (idx + slides.length) % slides.length;
      track.style.transform = 'translate3d(-' + current * 100 + '%, 0, 0)';
      slides.forEach((s, i) => {
        s.classList.toggle('active', i === current);
        s.setAttribute('aria-hidden', String(i !== current));
      });
      dots.forEach((d, i) => {
        d.classList.toggle('active', i === current);
        d.setAttribute('aria-selected', String(i === current));
      });
    }

    function stop() {
      window.clearInterval(timer);
      timer = null;
    }

    function restart() {
      stop();
      timer = window.setInterval(() => show(current + 1), AUTOPLAY_MS);
    }

    function step(delta) {
      show(current + delta);
      restart();
    }

    prevBtn.addEventListener('click', () => step(-1));
    nextBtn.addEventListener('click', () => step(1));
    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', restart);

    let dragStartX = null;
    let dragDelta = 0;
    viewport.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hero-arrow, .hero-dots')) return;
      dragStartX = e.clientX;
      dragDelta = 0;
      stop();
    });
    viewport.addEventListener('pointermove', (e) => {
      if (dragStartX === null) return;
      dragDelta = e.clientX - dragStartX;
      if (Math.abs(dragDelta) > 8) {
        track.style.transition = 'none';
        track.style.transform = 'translate3d(calc(-' + current * 100 + '% + ' + dragDelta + 'px), 0, 0)';
      }
    });
    function endDrag() {
      if (dragStartX === null) return;
      dragStartX = null;
      track.style.transition = '';
      if (Math.abs(dragDelta) > 60) {
        if (dragDelta < 0) show(current + 1);
        else show(current - 1);
      } else {
        show(current);
      }
      dragDelta = 0;
      restart();
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('pointerleave', endDrag);

    hero.tabIndex = 0;
    hero.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });

    show(0);
    restart();
  }

  // ---------- Featured game filter ----------
  const filterBar = document.getElementById('gameFilter');
  if (filterBar) {
    const tiles = Array.from(document.querySelectorAll('#tileGrid .game-tile'));
    filterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      const filter = btn.dataset.filter;
      filterBar.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      tiles.forEach((tile) => {
        const show = filter === 'all' || tile.dataset.cat === filter;
        tile.classList.toggle('is-hidden', !show);
        tile.classList.remove('is-show');
        if (show) {
          void tile.offsetWidth;
          tile.classList.add('is-show');
        }
      });
    });
  }

  // ---------- Draw countdowns ----------
  const drawCards = Array.from(document.querySelectorAll('.draw-card'));
  function pad(n) {
    return String(n).padStart(2, '0');
  }
  function nextDrawTarget(card, now) {
    const interval = Number(card.dataset.drawInterval);
    if (interval > 0) {
      const dayStart = new Date(now);
      dayStart.setHours(0, 0, 0, 0);
      const elapsedSec = Math.floor((now.getTime() - dayStart.getTime()) / 1000);
      const remaining = interval - (elapsedSec % interval);
      return now.getTime() + remaining * 1000;
    }
    const hour = Number(card.dataset.drawHour);
    const minute = Number(card.dataset.drawMinute);
    const target = new Date(now);
    target.setHours(hour, minute, 0, 0);
    if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
    return target.getTime();
  }
  function updateDrawTimers() {
    const now = new Date();
    drawCards.forEach((card) => {
      const el = card.querySelector('.draw-timer');
      if (!el) return;
      let remain = Math.max(0, Math.floor((nextDrawTarget(card, now) - now.getTime()) / 1000));
      const h = Math.floor(remain / 3600);
      const m = Math.floor((remain % 3600) / 60);
      const s = remain % 60;
      el.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
    });
  }
  if (drawCards.length) {
    updateDrawTimers();
    window.setInterval(updateDrawTimers, 1000);
  }

  // ---------- Decorative QR codes ----------
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function drawFakeQr(container, seedText) {
    const size = 21;
    let seed = 0;
    for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rand = mulberry32(seed || 1);
    const isFinder = (x, y) => {
      const inBox = (ox, oy) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
      return inBox(0, 0) || inBox(size - 7, 0) || inBox(0, size - 7);
    };
    const finderCell = (x, y) => {
      const local = (ox, oy) => {
        const lx = x - ox;
        const ly = y - oy;
        if (lx < 0 || lx > 6 || ly < 0 || ly > 6) return null;
        const border = lx === 0 || lx === 6 || ly === 0 || ly === 6;
        const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
        return border || core;
      };
      if (x < 7 && y < 7) return local(0, 0);
      if (x >= size - 7 && y < 7) return local(size - 7, 0);
      if (x < 7 && y >= size - 7) return local(0, size - 7);
      return null;
    };
    let rects = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (isFinder(x, y)) {
          if (finderCell(x, y)) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
        } else if (rand() > 0.52) {
          rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
        }
      }
    }
    container.innerHTML = `<svg viewBox="-1 -1 ${size + 2} ${size + 2}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${size + 2}" height="${size + 2}" fill="#fff"/><g fill="#0f172a">${rects}</g></svg>`;
  }
  document.querySelectorAll('.qr-box').forEach((box) => drawFakeQr(box, box.dataset.qr || 'luckywin'));

  // ---------- Back to top ----------
  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ---------- Floating rail collapse ----------
  const rail = document.querySelector('.floating-rail');
  const railFold = document.getElementById('railFold');
  if (rail && railFold) {
    railFold.addEventListener('click', () => {
      const collapsed = rail.classList.toggle('is-collapsed');
      railFold.setAttribute('aria-label', collapsed ? 'Mở rộng thanh tiện ích' : 'Thu gọn thanh tiện ích');
    });
  }

  // ---------- Mega dropdown menus ----------
  const mainNav = document.querySelector('.main-nav');
  if (mainNav) {
    const triggers = Array.from(mainNav.querySelectorAll('.nav-link[data-menu]'));
    const panels = new Map();
    mainNav.querySelectorAll('.nav-mega[data-panel]').forEach((panel) => panels.set(panel.dataset.panel, panel));
    const desktop = window.matchMedia('(min-width: 1024px)');
    let activeKey = null;
    let closeTimer = null;

    function triggerOf(key) {
      return triggers.find((t) => t.dataset.menu === key) || null;
    }

    function openMenu(key, trigger) {
      window.clearTimeout(closeTimer);
      if (activeKey === key) return;
      closeMenu();
      const panel = panels.get(key);
      if (!panel) return;
      activeKey = key;
      panel.classList.add('open');
      if (trigger) {
        trigger.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    }

    function closeMenu() {
      window.clearTimeout(closeTimer);
      if (!activeKey) return;
      const panel = panels.get(activeKey);
      if (panel) panel.classList.remove('open');
      const trigger = triggerOf(activeKey);
      if (trigger) {
        trigger.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }
      activeKey = null;
    }

    function scheduleClose() {
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(closeMenu, 140);
    }

    triggers.forEach((trigger) => {
      const key = trigger.dataset.menu;
      trigger.addEventListener('mouseenter', () => {
        if (desktop.matches) openMenu(key, trigger);
      });
      trigger.addEventListener('click', (e) => {
        if (!desktop.matches) return;
        if (activeKey === key) {
          closeMenu();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        openMenu(key, trigger);
      });
      trigger.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown' || !desktop.matches) return;
        e.preventDefault();
        openMenu(key, trigger);
        const panel = panels.get(key);
        const first = panel && Array.from(panel.querySelectorAll('a, button')).find((el) => !el.closest('.mega-head'));
        if (first) {
          window.requestAnimationFrame(() => first.focus());
        }
      });
    });

    panels.forEach((panel) => {
      panel.addEventListener('mouseenter', () => {
        if (desktop.matches) window.clearTimeout(closeTimer);
      });
      panel.addEventListener('click', (e) => {
        if (desktop.matches && e.target.closest('a, button')) scheduleClose();
      });
    });

    mainNav.addEventListener('mouseleave', () => {
      if (desktop.matches) scheduleClose();
    });
    mainNav.addEventListener('focusout', (e) => {
      if (desktop.matches && !mainNav.contains(e.relatedTarget)) closeMenu();
    });

    document.addEventListener('click', (e) => {
      if (!mainNav.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !activeKey) return;
      const trigger = triggerOf(activeKey);
      closeMenu();
      if (trigger) trigger.focus();
    });
    window.addEventListener('scroll', () => {
      if (activeKey) closeMenu();
    }, { passive: true });

    const onBreakpointChange = () => {
      if (!desktop.matches) closeMenu();
    };
    if (desktop.addEventListener) desktop.addEventListener('change', onBreakpointChange);
    else if (desktop.addListener) desktop.addListener(onBreakpointChange);
  }
})();
