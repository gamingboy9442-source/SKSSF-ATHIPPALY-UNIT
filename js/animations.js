/**
 * SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി
 * Animation Engine: Opening Curtain, Hero Stagger, Click Ripples,
 * Scroll Reveals, KPI Count-Up & Confetti Celebration
 */
(function (global) {
  'use strict';

  function prefersReducedMotion() {
    return Boolean(
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  let revealObserver = null;
  let activeConfettiRaf = null;
  const activePetalLoops = typeof WeakMap === 'function' ? new WeakMap() : null;

  /* --------------------------------------------------------------------------
     1. Branded Opening Reveal Curtain (Landing Page Open / Refresh)
     -------------------------------------------------------------------------- */
  function shouldShowOpeningCurtain() {
    if (prefersReducedMotion()) return false;
    const path = (global.location && global.location.pathname) || '';
    const isHome = path === '/' || path.endsWith('/index.html') || path === '';
    if (!isHome) return false;

    try {
      const navEntries = global.performance && global.performance.getEntriesByType
        ? global.performance.getEntriesByType('navigation')
        : null;
      const navType = navEntries && navEntries[0] ? navEntries[0].type : '';
      if (navType === 'reload') return true;

      if (document.referrer) {
        const refUrl = new URL(document.referrer);
        if (refUrl.host === global.location.host) {
          return false;
        }
      }
    } catch (e) { /* show on initial open fallback */ }
    return true;
  }

  function showOpeningCurtain() {
    if (!shouldShowOpeningCurtain() || document.getElementById('skOpeningCurtain')) return;

    const curtain = document.createElement('div');
    curtain.id = 'skOpeningCurtain';
    curtain.className = 'sk-opening-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML =
      '<div class="sk-opening-ribbon"></div>' +
      '<div class="sk-opening-card">' +
        '<div class="sk-opening-bismillah" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>' +
        '<div class="sk-opening-emblem">' +
          '<img src="assets/skssf-flag.png" onerror="this.onerror=null;this.src=\'assets/skssf-flag.svg\';" alt="">' +
        '</div>' +
        '<div class="sk-opening-org">SKSSF ATHIPPALY UNIT</div>' +
        '<div class="sk-opening-sub">One Year Kuri</div>' +
        '<div class="sk-opening-loader"><span></span></div>' +
      '</div>';

    document.body.appendChild(curtain);

    let dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      curtain.classList.add('is-leaving');
      setTimeout(function () {
        document.body.classList.add('sk-hero-ready');
        animateHeroTextSequence();
      }, 140);
      setTimeout(function () {
        if (curtain.parentNode) curtain.parentNode.removeChild(curtain);
      }, 540);
    }

    curtain.addEventListener('click', dismiss);
    setTimeout(dismiss, 1380);
    return true;
  }

  /* --------------------------------------------------------------------------
     2. Tactile Click Ripples & Interactive Control Feedback
     -------------------------------------------------------------------------- */
  const RIPPLE_SELECTOR = [
    '.btn',
    '.admin-tab-btn',
    '.quick-action-btn',
    '.lang-btn',
    '.theme-toggle-btn',
    '.month-pill',
    '.nav-link',
    '.mobile-menu-btn',
    '.modal-close'
  ].join(',');

  function spawnRipple(el, clientX, clientY) {
    if (!el || prefersReducedMotion() || el.disabled) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const existing = el.querySelectorAll('.sk-ripple');
    if (existing.length > 2) existing[0].remove();

    const size = Math.max(rect.width, rect.height) * 2.1;
    const hasCoords = typeof clientX === 'number' && typeof clientY === 'number' && (clientX !== 0 || clientY !== 0);
    const x = hasCoords ? (clientX - rect.left) : rect.width / 2;
    const y = hasCoords ? (clientY - rect.top) : rect.height / 2;

    const ripple = document.createElement('span');
    ripple.className = 'sk-ripple';
    ripple.style.width = size + 'px';
    ripple.style.height = size + 'px';
    ripple.style.left = (x - size / 2) + 'px';
    ripple.style.top = (y - size / 2) + 'px';

    el.appendChild(ripple);
    const cleanup = function () {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    };
    ripple.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, 650);
  }

  function initClickEffects() {
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target && e.target.closest ? e.target.closest(RIPPLE_SELECTOR) : null;
      if (target) spawnRipple(target, e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener('click', function (e) {
      const themeBtn = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
      if (themeBtn && !prefersReducedMotion()) {
        const icon = themeBtn.querySelector('.theme-icon');
        if (icon) {
          icon.classList.remove('is-spinning');
          void icon.offsetWidth;
          icon.classList.add('is-spinning');
        }
      }

      const menuBtn = e.target && e.target.closest ? e.target.closest('#mobileMenuBtn') : null;
      if (menuBtn) {
        const drawer = document.getElementById('mobileDrawer');
        if (drawer && drawer.classList.contains('open')) {
          drawer.querySelectorAll('.nav-link').forEach(function (link, idx) {
            link.style.setProperty('--drawer-i', String(idx));
          });
        }
      }
    }, { passive: true });
  }

  /* --------------------------------------------------------------------------
     3. Hero Entrance, Script-Safe Word Reveals & Scroll Observer
     -------------------------------------------------------------------------- */
  function animateWords(el, options) {
    if (!el || prefersReducedMotion()) return;
    if (el.querySelector(':not(.sk-word):not(.sk-word-inner)')) return;
    const opts = options || {};
    const rawText = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!rawText || rawText === '-') return;

    const force = Boolean(opts.force);
    if (!force && el.dataset.skWordsText === rawText && el.querySelector('.sk-word-inner')) {
      return;
    }

    el.dataset.skWordsText = rawText;
    const words = rawText.split(' ');
    const baseDelay = Number(opts.baseDelay || 0);
    const stepDelay = Number(opts.stepDelay || 85);

    el.innerHTML = '';
    words.forEach(function (word, idx) {
      if (idx > 0) {
        el.appendChild(document.createTextNode(' '));
      }
      const wrap = document.createElement('span');
      wrap.className = 'sk-word';
      const inner = document.createElement('span');
      inner.className = 'sk-word-inner';
      inner.textContent = word;
      inner.style.animationDelay = (baseDelay + idx * stepDelay) + 'ms';
      wrap.appendChild(inner);
      el.appendChild(wrap);
    });
  }

  function animateHeroTextSequence(forceReplay) {
    if (prefersReducedMotion()) return;
    const heroTitle = document.querySelector('.hero-title');
    if (heroTitle) {
      animateWords(heroTitle, { baseDelay: 180, stepDelay: 95, force: forceReplay });
    }
    const heroSub = document.querySelector('.hero-subtitle');
    if (heroSub) {
      animateWords(heroSub, { baseDelay: 380, stepDelay: 42, force: forceReplay });
    }
    const loginH1 = document.querySelector('.admin-login-banner h1');
    if (loginH1) {
      animateWords(loginH1, { baseDelay: 120, stepDelay: 90, force: forceReplay });
    }
  }

  function initHeroEntrance(hasCurtain) {
    if (prefersReducedMotion() || hasCurtain) return;
    document.body.classList.add('sk-hero-ready');
    animateHeroTextSequence();
  }

  function ensureRevealObserver() {
    if (revealObserver || typeof global.IntersectionObserver !== 'function') return revealObserver;
    revealObserver = new IntersectionObserver(function (entries) {
      let batchIdx = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const target = entry.target;
        const delay = Math.min(batchIdx * 110, 440);
        batchIdx++;
        target.style.transitionDelay = delay + 'ms';
        target.classList.add('is-visible');
        if (target.classList.contains('section-title')) {
          animateWords(target, { baseDelay: delay + 70, stepDelay: 75 });
        }
        revealObserver.unobserve(target);
        setTimeout(function () {
          target.style.transitionDelay = '';
        }, 950 + delay);
      });
    }, {
      threshold: 0.05,
      rootMargin: '0px 0px -18px 0px'
    });
    return revealObserver;
  }

  function refreshScrollReveals(rootEl) {
    const scope = rootEl || document;
    const targets = scope.querySelectorAll(
      '.section, .section-title, .section-subtitle, .card-title, .kpi-card, .winner-spotlight, .latest-winner-card, .admin-login-card, .contact-item, .eligibility-banner'
    );

    if (prefersReducedMotion() || typeof global.IntersectionObserver !== 'function') {
      targets.forEach(function (el) {
        el.classList.add('sk-reveal', 'is-visible');
      });
      return;
    }

    const obs = ensureRevealObserver();
    targets.forEach(function (el) {
      if (el.classList.contains('is-visible')) {
        if (el.classList.contains('section-title')) {
          animateWords(el, { baseDelay: 40, stepDelay: 65 });
        }
        return;
      }
      if (el.closest('.hidden')) return;
      el.classList.add('sk-reveal');
      obs.observe(el);
    });
  }

  function initTextAnimations() {
    global.addEventListener('skssf:langchange', function () {
      if (prefersReducedMotion()) return;
      animateHeroTextSequence(true);
      const targets = document.querySelectorAll(
        '.brand-title, .hero-org-name, .section-subtitle, .card-title, .kpi-label'
      );
      targets.forEach(function (el, idx) {
        if (el.closest('.hidden')) return;
        el.classList.remove('sk-text-swap');
        void el.offsetWidth;
        el.style.animationDelay = Math.min(idx * 24, 220) + 'ms';
        el.classList.add('sk-text-swap');
      });
      document.querySelectorAll('.section-title.is-visible').forEach(function (el) {
        if (!el.closest('.hidden')) {
          animateWords(el, { baseDelay: 50, stepDelay: 70, force: true });
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     4. Smooth Panel Switch & List Stagger Helpers
     -------------------------------------------------------------------------- */
  function revealPanel(panelEl) {
    if (!panelEl) return;
    if (!prefersReducedMotion()) {
      panelEl.classList.remove('sk-panel-enter');
      void panelEl.offsetWidth;
      panelEl.classList.add('sk-panel-enter');
    }
    refreshScrollReveals(panelEl);
  }

  function staggerChildren(containerEl, selector) {
    if (!containerEl || prefersReducedMotion()) return;
    const items = containerEl.querySelectorAll(selector || ':scope > *');
    items.forEach(function (item, idx) {
      if (idx > 14) return;
      item.classList.add('sk-stagger-in');
      item.style.animationDelay = (idx * 28) + 'ms';
    });
  }

  /* --------------------------------------------------------------------------
     5. Smooth Number Count-Up (Skips Duplicate Polling Values)
     -------------------------------------------------------------------------- */
  function animateCounter(el, targetValue, options) {
    if (!el) return;
    const opts = options || {};
    const numeric = Number(targetValue);
    if (!Number.isFinite(numeric)) {
      el.textContent = String(targetValue);
      return;
    }

    const sig = String(numeric) + '|' + String(opts.suffix || '') + '|' + String(opts.prefix || '');
    if (el.dataset.skCounterSig === sig) return;

    const startVal = el.dataset.skLastVal !== undefined ? Number(el.dataset.skLastVal) : 0;
    const safeStart = Number.isFinite(startVal) ? startVal : 0;
    el.dataset.skCounterSig = sig;
    el.dataset.skLastVal = String(numeric);

    const format = typeof opts.formatter === 'function'
      ? opts.formatter
      : function (v) {
          const rounded = Math.round(v);
          const formatted = opts.locale ? rounded.toLocaleString(opts.locale) : String(rounded);
          return (opts.prefix || '') + formatted + (opts.suffix || '');
        };

    if (prefersReducedMotion() || safeStart === numeric) {
      el.textContent = format(numeric);
      return;
    }

    const duration = Number(opts.duration) || 820;
    const startTime = global.performance && global.performance.now ? global.performance.now() : Date.now();

    function frame(now) {
      const currentNow = now || Date.now();
      const elapsed = Math.max(0, currentNow - startTime);
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const currentVal = safeStart + (numeric - safeStart) * eased;
      el.textContent = format(t >= 1 ? numeric : currentVal);
      if (t < 1) {
        global.requestAnimationFrame(frame);
      }
    }

    el.classList.remove('sk-kpi-pop');
    void el.offsetWidth;
    el.classList.add('sk-kpi-pop');
    global.requestAnimationFrame(frame);
  }

  /* --------------------------------------------------------------------------
     6. Lucky Draw Pool Roulette Pulse & Canvas Confetti Burst
     -------------------------------------------------------------------------- */
  function pulsePoolChips(poolContainerEl) {
    if (!poolContainerEl || prefersReducedMotion()) {
      return { stop: function () {} };
    }
    const chips = Array.from(poolContainerEl.children || []);
    if (chips.length === 0) return { stop: function () {} };

    let lastIdx = -1;
    const timer = setInterval(function () {
      if (lastIdx >= 0 && chips[lastIdx]) {
        chips[lastIdx].classList.remove('pool-chip-flash');
      }
      const nextIdx = Math.floor(Math.random() * chips.length);
      if (chips[nextIdx]) {
        chips[nextIdx].classList.add('pool-chip-flash');
      }
      lastIdx = nextIdx;
    }, 85);

    return {
      stop: function (winnerMemberId) {
        clearInterval(timer);
        chips.forEach(function (chip) {
          chip.classList.remove('pool-chip-flash');
          if (winnerMemberId && chip.textContent && chip.textContent.indexOf(winnerMemberId) !== -1) {
            chip.classList.add('pool-chip-winner');
          }
        });
      }
    };
  }

  function launchConfetti(originEl) {
    if (prefersReducedMotion()) return;
    const existingCanvas = document.getElementById('skConfettiCanvas');
    if (existingCanvas && existingCanvas.parentNode) {
      existingCanvas.parentNode.removeChild(existingCanvas);
    }
    if (activeConfettiRaf) {
      global.cancelAnimationFrame(activeConfettiRaf);
      activeConfettiRaf = null;
    }

    const canvas = document.createElement('canvas');
    canvas.id = 'skConfettiCanvas';
    canvas.className = 'sk-confetti-canvas';
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const vw = global.innerWidth || 1200;
    const vh = global.innerHeight || 800;
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }
    ctx.scale(dpr, dpr);

    let originX = vw * 0.5;
    let originY = vh * 0.42;
    if (originEl && originEl.getBoundingClientRect) {
      const r = originEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        originX = r.left + r.width / 2;
        originY = Math.max(80, Math.min(vh - 100, r.top + r.height * 0.42));
      }
    }

    const colors = ['#0754B8', '#3B82F6', '#07853F', '#10B981', '#F59E0B', '#FBBF24', '#FFFFFF'];
    const particles = [];
    const total = vw < 640 ? 64 : 100;

    for (let i = 0; i < total; i++) {
      const angle = (-Math.PI / 2) + (Math.random() - 0.5) * (Math.PI * 1.15);
      const speed = 5 + Math.random() * 11;
      particles.push({
        x: originX + (Math.random() - 0.5) * 80,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 8,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        alpha: 1,
        shape: i % 5 === 0 ? 'circle' : 'rect'
      });
    }

    const startTime = Date.now();
    const maxDuration = 2800;

    function render() {
      const elapsed = Date.now() - startTime;
      ctx.clearRect(0, 0, vw, vh);

      let alive = 0;
      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.vx *= 0.992;
        p.rot += p.vRot;
        if (elapsed > 1700) {
          p.alpha = Math.max(0, 1 - (elapsed - 1700) / 1100);
        }
        if (p.alpha <= 0.02 || p.y > vh + 40) return;
        alive++;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      });

      if (alive > 0 && elapsed < maxDuration) {
        activeConfettiRaf = global.requestAnimationFrame(render);
      } else {
        activeConfettiRaf = null;
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    }

    activeConfettiRaf = global.requestAnimationFrame(render);
  }

  /* --------------------------------------------------------------------------
     7. Falling Flower Petals (Lucky Draw Arena & Winner Spotlight Cards)
     -------------------------------------------------------------------------- */
  function stopFallingPetals(containerEl) {
    if (!containerEl) return;
    if (activePetalLoops && activePetalLoops.has(containerEl)) {
      const state = activePetalLoops.get(containerEl);
      if (state && state.raf) global.cancelAnimationFrame(state.raf);
      if (state && state.resizeHandler) global.removeEventListener('resize', state.resizeHandler);
      activePetalLoops.delete(containerEl);
    }
    const existing = containerEl.querySelector(':scope > .sk-petals-canvas');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    containerEl.classList.remove('has-falling-petals');
  }

  function startFallingPetals(containerEl, options) {
    if (!containerEl || prefersReducedMotion()) return;
    const opts = options || {};
    const mode = opts.mode === 'celebration' ? 'celebration' : 'ambient';

    const existingState = activePetalLoops && activePetalLoops.get(containerEl);
    const existingCanvas = containerEl.querySelector(':scope > .sk-petals-canvas');
    if (existingState && existingCanvas && existingState.mode === mode && !opts.restart) {
      return;
    }

    stopFallingPetals(containerEl);
    containerEl.classList.add('has-falling-petals');

    const canvas = document.createElement('canvas');
    canvas.className = 'sk-petals-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    containerEl.insertBefore(canvas, containerEl.firstChild);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = Math.max(240, containerEl.clientWidth || 420);
    let height = Math.max(140, containerEl.clientHeight || 220);

    function resizeCanvas() {
      width = Math.max(240, containerEl.clientWidth || 420);
      height = Math.max(140, containerEl.clientHeight || 220);
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();

    const palette = [
      { fill: '#FB7185', tip: '#F43F5E' },
      { fill: '#FDA4AF', tip: '#FB7185' },
      { fill: '#FBBF24', tip: '#F59E0B' },
      { fill: '#FDE68A', tip: '#F59E0B' },
      { fill: '#34D399', tip: '#07853F' },
      { fill: '#93C5FD', tip: '#0754B8' }
    ];

    const count = mode === 'celebration' ? 28 : 16;
    const petals = [];

    function createPetal(initialSpread) {
      const color = palette[Math.floor(Math.random() * palette.length)];
      return {
        x: Math.random() * width,
        y: initialSpread ? Math.random() * height : -14 - Math.random() * 40,
        size: (mode === 'celebration' ? 7.5 : 6.2) + Math.random() * 6.5,
        vy: (mode === 'celebration' ? 0.72 : 0.45) + Math.random() * 0.85,
        vx: (Math.random() - 0.5) * 0.45,
        swayAmp: 0.4 + Math.random() * 0.9,
        swayFreq: 0.014 + Math.random() * 0.018,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.032,
        tiltPhase: Math.random() * Math.PI * 2,
        vTilt: 0.03 + Math.random() * 0.04,
        alpha: 0.58 + Math.random() * 0.32,
        fill: color.fill,
        tip: color.tip
      };
    }

    for (let i = 0; i < count; i++) {
      petals.push(createPetal(true));
    }

    const loopState = {
      mode: mode,
      raf: null,
      resizeHandler: resizeCanvas
    };
    if (activePetalLoops) activePetalLoops.set(containerEl, loopState);
    global.addEventListener('resize', resizeCanvas);

    function drawPetal(p) {
      const flutter = 0.42 + 0.58 * Math.abs(Math.cos(p.tiltPhase));
      const s = p.size;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flutter);

      const grad = ctx.createLinearGradient(0, -s, 0, s);
      grad.addColorStop(0, p.fill);
      grad.addColorStop(1, p.tip);
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.85, -s * 0.35, s * 0.72, s * 0.65, 0, s * 0.85);
      ctx.bezierCurveTo(-s * 0.72, s * 0.65, -s * 0.85, -s * 0.35, 0, -s);
      ctx.fill();
      ctx.restore();
    }

    function tick() {
      if (!canvas.isConnected) {
        stopFallingPetals(containerEl);
        return;
      }
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.phase += p.swayFreq;
        p.tiltPhase += p.vTilt;
        p.x += p.vx + Math.sin(p.phase) * p.swayAmp;
        p.y += p.vy;
        p.rot += p.vRot;

        if (p.y > height + 18 || p.x < -24 || p.x > width + 24) {
          petals[i] = createPetal(false);
        } else {
          drawPetal(p);
        }
      }
      loopState.raf = global.requestAnimationFrame(tick);
    }

    loopState.raf = global.requestAnimationFrame(tick);
  }

  /* --------------------------------------------------------------------------
     Auto-Bootstrap on DOM Ready
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    const hasCurtain = Boolean(showOpeningCurtain());
    initHeroEntrance(hasCurtain);
    initClickEffects();
    initTextAnimations();
    refreshScrollReveals();
  });

  global.SKAnim = {
    prefersReducedMotion: prefersReducedMotion,
    refreshScrollReveals: refreshScrollReveals,
    revealPanel: revealPanel,
    staggerChildren: staggerChildren,
    animateWords: animateWords,
    animateCounter: animateCounter,
    pulsePoolChips: pulsePoolChips,
    launchConfetti: launchConfetti,
    startFallingPetals: startFallingPetals,
    stopFallingPetals: stopFallingPetals,
    spawnRipple: spawnRipple
  };
})(window);
