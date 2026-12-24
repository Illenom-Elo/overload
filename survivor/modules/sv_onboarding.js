/* Overload Survivor Mode — M2 Onboarding & 1-Click Quick-Start Enhancer
 * - Adds a sticky above-the-fold Quick-Start bar on mobile/compact viewports so players enter combat in <=1 click
 * - Converts OnboardingGuide into a compact, non-blocking HUD pill with fast auto-advance (never blocks auto-idle)
 */
(function () {
  var _onbErrCount = 0;
  function _reportOnbErr(tag, e) {
    _onbErrCount++;
    try {
      var msg = 'sv_onboarding:' + tag + ':' + (e && e.message ? e.message : String(e || 'err'));
      if (_onbErrCount <= 6) {
        if (!window.__svModuleErrCounts) window.__svModuleErrCounts = {};
        window.__svModuleErrCounts.sv_onboarding = _onbErrCount;
        window.__svLastModuleError = msg;
      }
    } catch (_ignored) {
      return;
    }
  }
  const _onbQsCache = Object.create(null);
  function _onbQs(sel, bypassCache) {
    if (!bypassCache) {
      const c = _onbQsCache[sel];
      if (c && c.isConnected) return c;
    }
    const el = document.querySelector(sel);
    if (!bypassCache && el) _onbQsCache[sel] = el;
    return el;
  }
  function _onbQsa(sel) { return document.querySelectorAll(sel); }
  // R460 BP-R460-RED-1 [红队·减法]: WeakMap-cached scoped DOM selector helper
  const _onbSubCache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function _onbQ(root, sel) {
    if (!root || typeof root.querySelector !== 'function') return null;
    if (_onbSubCache) {
      let map = _onbSubCache.get(root);
      const c = map && map[sel];
      if (c && c.isConnected && root.contains(c) && (!c.matches || c.matches(sel))) return c;
      const hit = root.querySelector(sel);
      if (hit) {
        if (!map) { map = Object.create(null); _onbSubCache.set(root, map); }
        map[sel] = hit;
      }
      return hit;
    }
    return root.querySelector(sel);
  }

  // R435 BP-R435-4 [红队·同步减法]: Connected-node DOM query cache for tutorial card & overlay checks
  let _cachedTutCardEl = null;
  function _getTutCardCached() {
    if (_cachedTutCardEl && _cachedTutCardEl.isConnected) return _cachedTutCardEl;
    _cachedTutCardEl = _onbQs('#tutCard, #svTutBox, #svTutCard, #svTutorialCard, #tutorialCard, .sv-tut-card, .tutorial-card');
    return _cachedTutCardEl;
  }
  // R436 [红队·减法] BP-R436-1: Zero-querySelector connected-node overlay checker shared across combat modules
  const _SV_KNOWN_OV_IDS = ['archiveOverlay', 'autoRulesOverlay', 'buildModal', 'buildOverlay', 'challengeOverlay', 'cloudSaveOverlay', 'curseOverlay', 'ecoOverlay', 'levelOverlay', 'lootModal', 'marketOverlay', 'metaOverlay', 'overOverlay', 'pauseOverlay', 'relicOverlay', 'startOverlay', 'svAutoRulesOverlay', 'svConfirmModal', 'svEcoOverlay', 'svFeedbackOverlay', 'svRestartConfirmModal'];
  const _svOvElCache = Object.create(null);
  function _hasShownOverlay(includeBuildModal) {
    for (let i = 0; i < _SV_KNOWN_OV_IDS.length; i++) {
      const id = _SV_KNOWN_OV_IDS[i];
      if (!includeBuildModal && id === 'buildModal') continue;
      let el = _svOvElCache[id];
      if (!el || !el.isConnected) {
        el = document.getElementById(id);
        if (el && el.isConnected) _svOvElCache[id] = el;
      }
      if (el && el.classList && el.classList.contains('show')) return true;
    }
    return false;
  }
  if (typeof window !== 'undefined') {
    window.__svHasAnyOverlayOpen = _hasShownOverlay;
    window.__svGetTutCardCached = _getTutCardCached;
  }
  // R424 [红队·减法] BP-R424-2: Delegate HUD rect reads to shared resize/visibility-invalidated window.__svHudRectCache
  function _onbGetRect(el) {
    if (!el) return null;
    if (window.__svHudRectCache && typeof window.__svHudRectCache.get === 'function') return window.__svHudRectCache.get(el);
    return el.getBoundingClientRect();
  }
  let _onbHudBtnsCache = null;
  function _onbGetHudBtns() { if (!_onbHudBtnsCache || !_onbHudBtnsCache.length || !_onbHudBtnsCache[0].isConnected) _onbHudBtnsCache = Array.from(_onbQsa('#btnPause, #btnFuseHud, #btnEco, #btnBuild')); return _onbHudBtnsCache; }

  if (typeof window === 'undefined' || window.__SV_ONBOARDING_INIT__) return;
  window.__SV_ONBOARDING_INIT__ = true;

  // R365 Red Team (ADV-R364-P2-02): Connected-node DOM cache for hot-path onboarding lookups
  const _obElCache = Object.create(null);
  function _obMountBanner(n) { if (window.__svMountHudBanner) return window.__svMountHudBanner(n); return document.body.appendChild(n); }
  function _obGetEl(id) {
    const c = _obElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _obElCache[id] = el;
    return el;
  }

  // M694 + M715 (P0 Fix): Single shared MutationObserver with per-watcher opts/subtree/type isolation & re-entrancy guard
  const _obWatchers = [];
  const _obElOpts = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  let _obSharedMO = null;
  function _obObserve(el, opts, cb) {
    if (!el || typeof cb !== 'function' || typeof MutationObserver === 'undefined') return;
    const o = opts || { attributes: true };
    const w = { el: el, cb: cb, opts: o, running: false };
    _obWatchers.push(w);
    if (!_obSharedMO) {
      _obSharedMO = new MutationObserver(function (muts) {
        const fired = new Set();
        for (let i = 0; i < muts.length; i++) {
          const m = muts[i];
          const t = m.target;
          for (let j = 0; j < _obWatchers.length; j++) {
            const ww = _obWatchers[j];
            if (fired.has(ww) || ww.running) continue;
            const wo = ww.opts;
            if (m.type === 'attributes') {
              if (!wo.attributes) continue;
              if (Array.isArray(wo.attributeFilter) && wo.attributeFilter.indexOf(m.attributeName) === -1) continue;
            } else if (m.type === 'childList') {
              if (!wo.childList) continue;
            } else if (m.type === 'characterData') {
              if (!wo.characterData) continue;
            }
            const targetMatch = wo.subtree
              ? (t === ww.el || (ww.el && typeof ww.el.contains === 'function' && ww.el.contains(t)))
              : (t === ww.el);
            if (!targetMatch) continue;
            fired.add(ww);
            ww.running = true;
            try { ww.cb(); } catch (_) { _reportOnbErr('c1', _); } finally { ww.running = false; }
          }
        }
      });
    }
    let merged = Object.assign({}, o);
    if (_obElOpts) {
      const prev = _obElOpts.get(el);
      if (prev) {
        merged = {
          attributes: Boolean(prev.attributes || o.attributes),
          childList: Boolean(prev.childList || o.childList),
          subtree: Boolean(prev.subtree || o.subtree),
          characterData: Boolean(prev.characterData || o.characterData)
        };
        if (merged.attributes && Array.isArray(prev.attributeFilter) && Array.isArray(o.attributeFilter)) {
          merged.attributeFilter = Array.from(new Set(prev.attributeFilter.concat(o.attributeFilter)));
        }
      }
      _obElOpts.set(el, merged);
    }
    _obSharedMO.observe(el, merged);
  }
  window.__svObserveDom = _obObserve;
  // M707 [红队·减法]: Shared single <style id="svSharedModuleCss"> injector for module CSS consolidation
  let _svSharedCssEl = null;
  window.__svInjectCss = function (cssText) {
    if (!cssText || typeof document === 'undefined') return;
    if (!_svSharedCssEl) {
      _svSharedCssEl = _obGetEl('svSharedModuleCss');
      if (!_svSharedCssEl) {
        _svSharedCssEl = document.createElement('style');
        _svSharedCssEl.id = 'svSharedModuleCss';
        (document.head || document.documentElement).appendChild(_svSharedCssEl);
      }
    }
    _svSharedCssEl.appendChild(document.createTextNode('\n' + cssText));
  };

  let _onbCssInjected = false;
  function injectStyles() {
    if (_onbCssInjected) return;
    _onbCssInjected = true;
    window.__svInjectCss(
      '#svQuickStartBar{display:none;position:fixed;left:12px;right:78px;bottom:10px;z-index:8850;gap:8px;align-items:center;padding:8px 10px;border-radius:14px;background:rgba(12,16,38,0.94);border:1px solid rgba(110,243,197,0.5);box-shadow:0 8px 28px rgba(0,0,0,0.6);}' +
      '#svQuickStartBar.visible{display:flex;}' +
      '#svQuickStartBtn{flex:1;min-width:0;min-height:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:none;border-radius:10px;background:linear-gradient(90deg,#38bdf8,#6ef3c5);color:#061224;font:800 14px/1.1 system-ui,-apple-system,sans-serif;cursor:pointer;padding:0 14px;box-shadow:0 4px 14px rgba(56,189,248,0.35);}' +
      '#svQuickStartBtn:active{transform:scale(0.97);}' +
      '#svQuickScrollBtn{min-height:44px;padding:0 12px;border-radius:10px;border:1px solid rgba(125,211,252,0.4);background:#172042;color:#bae6fd;font:600 12px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;}' +
      '@media (max-width: 899px), (max-height: 759px){#startOverlay{padding-bottom:84px!important;}#startOverlay .lobby-panel{margin-bottom:12px;}}' +
      '@media (max-height: 460px){#svQuickStartBar{padding:4px 8px;bottom:10px;}#startOverlay{padding-bottom:76px!important;}#tutCard{bottom:max(64px,calc(env(safe-area-inset-bottom,0px) + 64px))!important;padding:6px 10px!important;}#tutCard .tut-body{font-size:11px!important;line-height:1.32!important;}}' +
      'body.ui-compact #startDiffGrid .diff-desc-txt{-webkit-line-clamp:3;line-clamp:3;}' +
      '@media (min-width: 900px) and (min-height: 760px){#svQuickStartBar{display:none!important;}}' +
      '#tutRoot{pointer-events:none!important;}' +
      '#tutCard{pointer-events:auto;max-width:min(360px,calc(100vw - 24px))!important;padding:10px 12px!important;border-radius:12px!important;opacity:0.94;}' +
      '#tutCard .tut-body{font-size:12px!important;line-height:1.45!important;}' +
      '#svDiffCollapseBtn{margin-left:8px;padding:3px 10px;border-radius:999px;border:1px solid rgba(125,211,252,0.4);background:#172042;color:#bae6fd;font:600 11px/1.3 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;}@media (pointer:coarse),(max-width:900px){#svDiffCollapseBtn{min-height:44px;min-width:44px;padding:6px 12px;font-size:12px;}}' +
      '@media (max-width:480px){html body #startOverlay #svDiffCollapseBtn{display:none!important;}#startOverlay .panel{padding:10px 10px 78px!important;gap:4px!important;}#startHeroBanner{padding:8px 10px!important;margin-bottom:4px!important;gap:6px!important;}#startHeroBanner .start-hero-sub{font-size:11px!important;}#startDiffGrid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:5px!important;margin:2px 0!important;}#startDiffGrid .card,#startDiffGrid .diff-card{padding:5px 6px!important;min-height:0!important;}#startDiffGrid .card>div:first-child,#startDiffGrid .diff-card>div:first-child{flex-direction:column!important;align-items:flex-start!important;gap:2px!important;}#startDiffGrid .card b,#startDiffGrid .card strong,#startDiffGrid .diff-card b{white-space:nowrap!important;font-size:12px!important;}#startDiffGrid .card .tag,#startDiffGrid .diff-card .tag,#startDiffGrid .badge{font-size:9.5px!important;padding:1px 4px!important;}#startDiffGrid #btnShowMoreDiffs{grid-column:1/-1!important;margin:2px 0 0!important;}.sv-starter-wrap{gap:4px!important;margin:2px 0 4px!important;}.sv-starter-wrap .sv-starter-pill{padding:4px 7px!important;font-size:10.5px!important;}.sv-starter-wrap [id*="Career"],.sv-starter-wrap [class*="career"]{max-width:100%!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;font-size:10px!important;}}' +
      '#startDiffGrid.sv-diff-compact .diff-desc-txt,#startDiffGrid.sv-diff-compact .diff-desc,#startDiffGrid.sv-diff-compact p,#startDiffGrid.sv-diff-compact small{display:none!important;}' +
      '#startDiffGrid.sv-diff-compact .card,#startDiffGrid.sv-diff-compact .diff-card{padding-top:6px!important;padding-bottom:6px!important;}' + '@keyframes svRerollCuePulse{0%,100%{box-shadow:0 0 0 0 rgba(250,204,21,0.1);}50%{box-shadow:0 0 0 3px rgba(250,204,21,0.75),0 0 14px rgba(250,204,21,0.5);}}' + '.sv-reroll-cue{animation:svRerollCuePulse 0.85s ease-in-out 1;}' + '.sv-starter-match{position:relative;}' + '@keyframes svDiffActiveGlow{0%,100%{box-shadow:0 0 0 1px rgba(110,243,197,0.45),0 0 10px rgba(110,243,197,0.2);}50%{box-shadow:0 0 0 1.5px rgba(110,243,197,0.85),0 0 16px rgba(110,243,197,0.42);}}' + '#startDiffGrid .diff-card.active,#startDiffGrid .card.active{animation:svDiffActiveGlow 2.4s ease-in-out infinite;}' + '.sv-preset-corner-tag{position:absolute;top:4px;right:6px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.65);color:#6ee7b7;font-size:10px;line-height:1.2;pointer-events:none;z-index:2;}.sv-preset-full-crown{display:inline-flex;align-items:center;margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:9.5px;font-weight:800;line-height:1.3;white-space:nowrap;}.sv-reroll-hit-chip{display:inline-flex;align-items:center;margin-left:6px;padding:2px 7px;border-radius:999px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.7);color:#6ee7b7;font:700 10.5px/1.2 system-ui,sans-serif;white-space:nowrap;pointer-events:none;}.sv-preset-applied-toast{display:inline-flex;align-items:center;margin-left:6px;padding:2px 8px;border-radius:999px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.72);color:#6ee7b7;font:700 10.5px/1.2 system-ui,sans-serif;white-space:nowrap;pointer-events:none;}@keyframes svStartReadyPulse{0%,100%{box-shadow:0 4px 14px rgba(56,189,248,0.38);}50%{box-shadow:0 0 0 3px rgba(110,243,197,0.45),0 0 20px rgba(56,189,248,0.65);}}.sv-start-ready-pulse{animation:svStartReadyPulse 2s ease-in-out infinite;}' +
      '@media (max-width: 560px){[id^="svFirst"],#svOnbUnifiedToast{top:max(108px,calc(env(safe-area-inset-top,0px) + 108px))!important;bottom:auto!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;max-width:calc(100vw - 24px)!important;width:max-content!important;white-space:normal!important;text-align:center!important;height:auto!important;max-height:48px!important;line-height:1.3!important;padding:5px 12px!important;font-size:11px!important;box-sizing:border-box!important;}}' +
      '@media (max-height: 460px) and (min-width: 541px){[id^="svFirst"],#svOnbUnifiedToast{top:auto!important;bottom:max(54px,calc(env(safe-area-inset-bottom,0px) + 50px))!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;max-width:min(440px,calc(100vw - 260px))!important;height:auto!important;line-height:1.3!important;padding:4px 12px!important;font-size:11px!important;}}');
  }

  function injectQuickStartBar() {
    if (_obGetEl('svQuickStartBar')) return;
    const bar = document.createElement('div');
    bar.id = 'svQuickStartBar';
    bar.innerHTML =
      '<button type="button" id="svQuickStartBtn">⚡ 立即开爽 (N1)</button>' +
      '<button type="button" id="svQuickScrollBtn">选武器</button>';
    document.body.appendChild(bar);

    const startBtn = _onbQ(bar, '#svQuickStartBtn');
    const scrollBtn = _onbQ(bar, '#svQuickScrollBtn');

    startBtn.addEventListener('click', function () {
      const nativeBtn = _obGetEl('btnStartGame');
      if (nativeBtn) {
        nativeBtn.click();
      } else if (typeof startGame === 'function') {
        startGame(false);
      }
      syncBarVisibility();
    });

    scrollBtn.addEventListener('click', function () {
      const target = _obGetEl('svStarterStrip') || _obGetEl('startWeaponGrid');
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    let nativeBtnInView = false;
    function syncBarVisibility() {
      const overlay = _obGetEl('startOverlay');
      const isStartVisible = Boolean(overlay && overlay.classList.contains('show'));
      if (isStartVisible) {
        const nativeBtn = _obGetEl('btnStartGame');
        if (nativeBtn) {
          const r = _onbGetRect(nativeBtn);
          nativeBtnInView = r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight - 2;
        }
      } else {
        nativeBtnInView = false;
      }
      bar.classList.toggle('visible', isStartVisible && !nativeBtnInView);
    }

    const overlay = _obGetEl('startOverlay');
    if (overlay) {
      _obObserve(overlay, { attributes: true, attributeFilter: ['class'] }, syncBarVisibility);
    }
    const nativeBtn = _obGetEl('btnStartGame');
    if (nativeBtn && typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(function (entries) {
        for (let i = 0; i < entries.length; i++) {
          nativeBtnInView = entries[i].isIntersecting && entries[i].intersectionRatio >= 0.99 && entries[i].boundingClientRect.bottom <= window.innerHeight - 2;
        }
        const ov = _obGetEl('startOverlay');
        const vis = Boolean(ov && ov.classList.contains('show'));
        bar.classList.toggle('visible', vis && !nativeBtnInView);
      }, { threshold: [0, 0.85, 1] }).observe(nativeBtn);
    }
    window.addEventListener('resize', syncBarVisibility);
    window.addEventListener('scroll', syncBarVisibility, { passive: true });
    if (overlay) overlay.addEventListener('scroll', syncBarVisibility, { passive: true });
    const panelEl = overlay ? _onbQ(overlay, '.panel') : null;
    if (panelEl && typeof ResizeObserver !== 'undefined') {
      try { new ResizeObserver(syncBarVisibility).observe(panelEl); } catch (_) { _reportOnbErr('c2', _); }
    }
    setTimeout(syncBarVisibility, 120);
    setTimeout(syncBarVisibility, 450);
    setTimeout(syncBarVisibility, 1100);
    syncBarVisibility();
  }

  function enhanceOnboardingGuide() {
    try {
      if (typeof OnboardingGuide === 'undefined' || !OnboardingGuide) return;
      // Shorten verbose tutorial copy to crisp 1-line human-readable hints
      if (Array.isArray(OnboardingGuide.steps) && OnboardingGuide.steps.length >= 5) {
        OnboardingGuide.steps[0].body = (window.innerWidth <= 900 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) ? '拖动左下摇杆走位，武器<b>自动开火</b>，点右下冲刺躲弹幕。' : '用 <b>WASD / 方向键</b> 走位，武器<b>自动开火</b>，<b>空格</b> 冲刺躲弹幕。';
        OnboardingGuide.steps[1].body = '升级三选一优先拿带 <b>⚡优先 / ★可融合</b> 标记，双武器满级合神器。';
        OnboardingGuide.steps[2].body = '点顶部 <b>配装</b> 穿戴掉落装备，凑 2/4/6 件触发套装质变。';
        OnboardingGuide.steps[3].body = 'Boss 登场注意地面 <b>红色预警圈</b>，及时冲刺躲避。';
        OnboardingGuide.steps[4].body = '右上可切 <b>1x–4x 倍速</b>，暂停页支持全自动托管挂机。';
      }
      // Patch tick so auto-idle/ecoMode never gets bothered and steps auto-dismiss briskly
      const origTick = OnboardingGuide.tick;
      if (typeof origTick === 'function' && !OnboardingGuide.__svPatched) {
        OnboardingGuide.__svPatched = true;
        if (!window.__svMoveFadeBound) {
          window.__svMoveFadeBound = true;
          const onFirstMove = function (ev) {
            try {
              if (ev && ev.type === 'keydown') {
                const k = String(ev.key || '').toLowerCase();
                if (!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) return;
              }
              window.__svMoveInputSeen = true;
              if (OnboardingGuide.active && OnboardingGuide.step === 0) {
                setTimeout(function () {
                  try {
                    if (OnboardingGuide.active && OnboardingGuide.step === 0) {
                      if (OnboardingGuide.steps && OnboardingGuide.steps.length > 1) OnboardingGuide.next();
                      else OnboardingGuide.hide();
                    }
                  } catch (_) { _reportOnbErr('c3', _); }
                }, 450);
              }
            } catch (_) { _reportOnbErr('c4', _); }
          };
          window.addEventListener('keydown', onFirstMove, { passive: true });
          const joy = _obGetEl('gameCanvas');
          if (joy) joy.addEventListener('pointerdown', onFirstMove, { passive: true });
        }
        OnboardingGuide.tick = function () {
          try {
            if (typeof state !== 'undefined' && state && state.settings && (state.settings.lightAutoMove || state.ecoMode)) {
              this.hide();
              return;
            }
            if (this.active && typeof state !== 'undefined' && state && (state.time || 0) <= 180 && Array.isArray(state.activeCombos) && state.activeCombos.length > 0) {
              const tc = _obGetEl('tutCard');
              if (tc && !_onbQ(tc, '.sv-tut-synergy-launch')) {
                const tag = document.createElement('span');
                tag.className = 'sv-tut-synergy-launch';
                tag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.55);color:#bae6fd;font-size:10px;font-weight:700;';
                tag.textContent = '🚀流派启航';
                const hdr = _onbQ(tc, '.tut-head, h4, b') || tc;
                hdr.appendChild(tag);
              }
            }
            const _obMaxHp = (typeof state !== 'undefined' && state && state.player) ? Number((state.player.stats && state.player.stats.maxHp) || state.player.maxHp || 0) : 0;
            const _obLv = (typeof state !== 'undefined' && state) ? Number((state.player && state.player.lv) || state.lv || 1) : 1;
            if (this.active && typeof state !== 'undefined' && state && (state.time || 0) <= 60 && _obLv >= 2 && state.player && _obMaxHp > 0 && (Number(state.player.hp) / _obMaxHp) >= 0.7) {
              const tc2 = _obGetEl('tutCard');
              if (tc2 && !_onbQ(tc2, '.sv-tut-early-momentum')) {
                const mTag = document.createElement('span');
                mTag.className = 'sv-tut-early-momentum';
                mTag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.58);color:#6ee7b7;font-size:10px;font-weight:700;';
                mTag.textContent = '✨开局顺风';
                const hdr2 = _onbQ(tc2, '.tut-head, h4, b') || tc2;
                hdr2.appendChild(mTag);
              }
            }
            const elapsed = (typeof state !== 'undefined' && state ? (state.time || 0) : 0) - (this.stepSince || 0);
            const fastLimit = [8, 12, 12, 10, 8][this.step] || 10;
            if (this.active && elapsed > fastLimit) {
              if (this.step + 1 >= this.steps.length) this.finish(false);
              else this.next();
              return;
            }
          } catch (_) { _reportOnbErr('c5', _); }
          return origTick.apply(this, arguments);
        };
      }
    } catch (_) { _reportOnbErr('c6', _); }
  }


  function injectDiffCollapse() {
    try {
      const grid = _obGetEl('startDiffGrid');
      if (!grid || _obGetEl('svDiffCollapseBtn')) return;
      const header = grid.previousElementSibling;
      if (!header) return;
      if (window.innerWidth <= 480) {
        grid.classList.add('sv-diff-compact');
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'svDiffCollapseBtn';
      // RT311-S3 (M664) [红队·减法]: Default compact diff cards on mobile portrait (<=430px) to prevent bottom mode chip clipping above quick-start bar
      let compact = false;
      try {
        const savedCompact = localStorage.getItem('sv_diff_compact_v1');
        compact = savedCompact === null ? (window.innerWidth <= 430 && window.innerHeight > window.innerWidth) : (savedCompact === '1');
      } catch (_) { _reportOnbErr('c7', _); }
      function getSelectedDiffLabel() {
        try {
          const sel = _onbQ(grid, '.selected, .active, [aria-pressed="true"], [data-selected="1"]');
          if (sel) {
            const raw = (sel.dataset && (sel.dataset.diff || sel.dataset.id)) || (sel.innerText || '').trim();
            const tok = raw.split(/[\s\n·]+/).filter(Boolean)[0] || '';
            const txt = (sel.innerText || '');
            const multM = txt.match(/(基准|梯度)\s*[0-9.]+x/);
            if (tok) return multM ? (tok.slice(0, 6) + '·' + multM[0].replace(/\s+/g, '')) : tok.slice(0, 8);
          }
          const st = (typeof state !== 'undefined' && state) ? state : window.state;
          if (st && (st.selectedDiffId || st.diffId)) return String(st.selectedDiffId || st.diffId).toUpperCase().slice(0, 8);
        } catch (_) { _reportOnbErr('c8', _); }
        return '';
      }
      function applyState() {
        grid.classList.toggle('sv-diff-compact', compact);
        const selLabel = getSelectedDiffLabel();
        const activeLabel = compact ? selLabel : '';
        const tierCount = grid.children && grid.children.length ? grid.children.length : 6;
        const isHighRisk = Boolean(selLabel && !/^N1\b/i.test(selLabel));
        btn.style.borderColor = isHighRisk ? 'rgba(251, 146, 60, 0.72)' : '';
        btn.style.color = isHighRisk ? '#fdba74' : '';
        btn.textContent = compact
          ? (activeLabel ? '展开难度详情 (' + (isHighRisk ? '⚠高难 ' : '已选 ') + activeLabel + ' · ' + tierCount + '档) ▾' : '展开难度详情 (' + tierCount + '档) ▾')
          : (isHighRisk ? '收起难度详情 (⚠' + selLabel + ') ▴' : '收起难度详情 (✓新手推荐) ▴');
        const shortLabel = selLabel ? selLabel.split('·')[0] : '';
        const isHighDiff = /^N[4-6]/i.test(shortLabel);
        let hdTip = _obGetEl('svOnbUnifiedToast');
        if (isHighDiff && !hdTip && btn.parentNode) {
          hdTip = document.createElement('span');
          hdTip.id = 'svOnbUnifiedToast'; // M725 [红队·减法]: consolidated svHighDiffRewardTip
          hdTip.style.cssText = 'margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(251,146,60,0.18);border:1px solid rgba(251,146,60,0.65);color:#fdba74;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;';
          hdTip.textContent = '⚠高难收益提升';
          btn.insertAdjacentElement('afterend', hdTip);
        } else if (hdTip) {
          hdTip.style.display = isHighDiff ? 'inline-block' : 'none';
        }
        const qsBtn = _obGetEl('svQuickStartBtn');
        if (qsBtn) {
          const hasStartWeapon = Boolean(_onbQs('#startWeaponGrid .selected, #startWeaponGrid .active', true));
          const hasRecMatch = Boolean(_onbQs('#startWeaponGrid .sv-starter-match.selected, #startWeaponGrid .sv-starter-match.active, #svStarterStrip .sv-starter-pill.matched', true));
          let isVeteranSave = false;
          try {
            const rawM = localStorage.getItem('overload_survivor_meta_v1');
            const parsedM = rawM ? JSON.parse(rawM) : (typeof meta !== 'undefined' ? meta : window.meta);
            isVeteranSave = Boolean(parsedM && Array.isArray(parsedM.vaultGears) && parsedM.vaultGears.length >= 1);
          } catch (_) { _reportOnbErr('c9', _); }
          const isMidDiff = /^N[2-3]/i.test(shortLabel);
          const isN1Short = /^N1\b/i.test(shortLabel);
          let vetLockedCnt = 0;
          try { const rmv = JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}'); if (Array.isArray(rmv.vaultGears)) vetLockedCnt = rmv.vaultGears.filter((g) => g && g.locked).length; } catch (_) { _reportOnbErr('c10', _); }
          const extraTag = isHighDiff ? ((isVeteranSave && hasRecMatch) ? '·🔥高难流派直冲' : (hasStartWeapon ? '·高难·高收益' : '·高难就绪')) : ((isVeteranSave && isMidDiff) ? '·⚔老兵进阶' : ((isVeteranSave && vetLockedCnt >= 2 && isN1Short) ? '·🛡神装就绪' : ((!isVeteranSave && isMidDiff && hasRecMatch) ? '·⚔进阶流派开荒' : ((!isVeteranSave && isN1Short && hasRecMatch) ? '·★黄金开局' : (hasRecMatch ? '·推荐开局' : '')))));
          qsBtn.textContent = (window.innerWidth <= 480) ? (shortLabel ? ('⚡ 立即开爽 (' + shortLabel + ')') : '⚡ 立即开爽') : (shortLabel ? ('⚡ 立即开爽 (' + shortLabel + extraTag + ') · 启动超载') : '⚡ 立即开爽 · 启动超载');
        }
        try {
          const sbBar = _onbQs('#svStarterPresetBar, .sv-starter-bar');
          if (sbBar && shortLabel) {
            let sdPill = _onbQ(sbBar, '#svStarterDiffSyncPill');
            if (!sdPill) {
              sdPill = document.createElement('span');
              sdPill.id = 'svStarterDiffSyncPill';
              sdPill.style.cssText = 'display:inline-block;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.15);border:1px solid rgba(56,189,248,0.45);color:#bae6fd;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;flex-shrink:0;';
              sbBar.insertBefore(sdPill, sbBar.firstChild);
            }
            sdPill.textContent = shortLabel + (isHighDiff ? '·高难' : '·推荐');
          }
        } catch (_) { _reportOnbErr('c11', _); }
      }
      btn.addEventListener('click', function () {
        compact = !compact;
        try { localStorage.setItem('sv_diff_compact_v1', compact ? '1' : '0'); } catch (_) { _reportOnbErr('c12', _); }
        applyState();
      });
      grid.addEventListener('click', function () {
        setTimeout(applyState, 20);
        ['btnStartGame', 'svQuickStartBtn'].forEach(function (id) {
          const b = _obGetEl(id);
          if (b) b.classList.add('sv-start-ready-pulse');
        });
      });
      if (!grid.__svDiffLabelObs) {
        grid.__svDiffLabelObs = true;
        _obObserve(grid, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true }, function () {
          applyState();
          if (typeof grid.__svN1Apply === 'function') grid.__svN1Apply();
        });
      }
      header.appendChild(btn);
      applyState();
    } catch (_) { _reportOnbErr('c13', _); }
  }

  function injectN1Badge() {
    try {
      const grid = _obGetEl('startDiffGrid');
      if (!grid) return;
      function apply() {
        const firstCard = grid.firstElementChild;
        if (!firstCard || _onbQ(firstCard, '.sv-n1-rec')) return;
        const badge = document.createElement('span');
        badge.className = 'sv-n1-rec';
        badge.textContent = '新手首选';
        badge.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(110,243,197,0.16);border:1px solid rgba(110,243,197,0.5);color:#6ef3c5;font:700 10.5px/1.3 system-ui,sans-serif;vertical-align:middle;';
        const titleEl = _onbQ(firstCard, 'strong, b, .diff-name, .card-title, span') || firstCard.firstElementChild || firstCard;
        if (titleEl) titleEl.appendChild(badge);
      }
      apply();
      grid.__svN1Apply = apply;
    } catch (_) { _reportOnbErr('c14', _); }
  }

  function init() {
    injectStyles();
    injectQuickStartBar();
    injectDiffCollapse();
    injectN1Badge();
    enhanceOnboardingGuide();
    // R453 [红队·减法]: Unified single delegated start-screen click listener (merged 2 document click listeners + EN/ZH localized)
    document.addEventListener('click', function (e) {
      try {
        const tgt = e && e.target && e.target.closest ? e.target : null;
        if (!tgt) return;
        const isEn = _isEnOnb();
        const pill = tgt.closest('#svStarterStrip button');
        if (pill) {
          const stripEl = _obGetEl('svStarterStrip');
          if (stripEl) {
            const oldToast = _onbQ(stripEl, '.sv-preset-applied-toast');
            if (oldToast) oldToast.remove();
            const pToast = document.createElement('span');
            pToast.className = 'sv-preset-applied-toast';
            const selDiff = _onbQs('#startDiffGrid .card.selected', true);
            const didSel = selDiff ? String(selDiff.getAttribute('data-did') || '').toLowerCase() : 'n1';
            const isN1Sel = !selDiff || didSel === 'n1';
            const isHighDiffSel = /^n[4-6]$/.test(didSel);
            pToast.textContent = isEn
              ? (isN1Sel ? '✓ Build Ready · Beginner Pick' : (isHighDiffSel ? '✓ Build Ready · 🔥 High-Diff Core' : '✓ Build Applied'))
              : (isN1Sel ? '✓ 已应用流派 · ✓新手稳推' : (isHighDiffSel ? '✓ 已应用流派 · 🔥高难速通核' : '✓ 已应用流派'));
            stripEl.appendChild(pToast);
            setTimeout(function () { try { pToast.remove(); } catch (_) { _reportOnbErr('c15', _); } }, 2000);
          }
          ['btnStartGame', 'svQuickStartBtn'].forEach(function (id) {
            const b = _obGetEl(id);
            if (b) b.classList.add('sv-start-ready-pulse');
          });
          setTimeout(function () {
            const grid = _obGetEl('startWeaponGrid');
            if (!grid) return;
            grid.querySelectorAll('.sv-starter-match').forEach(function (card) {
              if (!_onbQ(card, '.sv-preset-corner-tag')) {
                const tag = document.createElement('span');
                tag.className = 'sv-preset-corner-tag';
                tag.textContent = isEn ? '🎯Core' : '🎯流派起点';
                card.appendChild(tag);
              }
            });
            _onbQsa('#svStarterStrip .sv-preset-full-crown').forEach(function (el) { el.remove(); });
            const matchedLen = grid.querySelectorAll('.sv-starter-match').length;
            const reqLen = Number(pill.getAttribute('data-req-len')) || 2;
            if (matchedLen >= reqLen && !_onbQ(pill, '.sv-preset-full-crown')) {
              const crown = document.createElement('span');
              crown.className = 'sv-preset-full-crown';
              crown.textContent = isEn ? '★God Roll' : '★天胡开局';
              pill.appendChild(crown);
            }
            const hits = grid.querySelectorAll('.sv-starter-match, .sv-starter-pick').length;
            if (hits > 0) {
              const qsb = _obGetEl('svQuickStartBtn');
              const readyMark = isEn ? '✓Ready' : '✓流派就绪';
              if (qsb && !qsb.textContent.includes(readyMark)) {
                const prevTxt = qsb.textContent;
                qsb.textContent = isEn ? '⚡ ✓Ready · Start Overload' : '⚡ ✓流派就绪 · 启动超载';
                setTimeout(function () { try { if (qsb.textContent.includes(readyMark)) qsb.textContent = prevTxt; } catch (_) { _reportOnbErr('c16', _); } }, 1800);
              }
              return;
            }
            const rerollBtn = _onbQs('#btnRerollStart, #btnRefreshStartWeapons') ||
              Array.from(_onbQsa('#startOverlay button')).find((b) => (b.textContent || '').includes('换一批武器'));
            if (rerollBtn) {
              rerollBtn.classList.remove('sv-reroll-cue');
              void rerollBtn.offsetWidth;
              rerollBtn.classList.add('sv-reroll-cue');
              setTimeout(function () { rerollBtn.classList.remove('sv-reroll-cue'); }, 900);
            }
          }, 40);
          return;
        }
        const btn = tgt.closest('#btnRerollStart, #btnRefreshStartWeapons, #startOverlay button');
        if (!btn || !((btn.id === 'btnRerollStart' || btn.id === 'btnRefreshStartWeapons') || (btn.textContent || '').includes('换一批武器'))) return;
        setTimeout(function () {
          const grid = _obGetEl('startWeaponGrid');
          if (!grid) return;
          const hits = grid.querySelectorAll('.sv-starter-match, .sv-starter-pick').length;
          if (hits > 0 && btn.parentNode) {
            const old = _onbQ(btn.parentNode, '.sv-reroll-hit-chip');
            if (old) old.remove();
            const chip = document.createElement('span');
            chip.className = 'sv-reroll-hit-chip';
            chip.textContent = isEn
              ? (hits >= 2 ? '⚡ Dual Core · Meta Match' : '✨ Meta Match')
              : (hits >= 2 ? '⚡双核齐聚 · 命中热门流派' : '✨命中热门流派');
            btn.insertAdjacentElement('afterend', chip);
            setTimeout(function () { try { chip.remove(); } catch (_) { _reportOnbErr('c17', _); } }, 1600);
          }
        }, 60);
      } catch (_) { _reportOnbErr('c18', _); }
    }, { passive: true });
  }

  // M359-C2: First-90s Dynamic 3-Step Micro-Goal Pill (Lv.2 -> First Relic -> First Graze, auto-fades, zero HUD overlap)
  // R415 SUB-R415-1 [红队·减法]: Unified single-timer anti-oval show helper for #svOnbUnifiedToast
  function _showUnifiedTopToast(tip, text, topPx, durationMs, fadeOut) {
    if (!tip) return 0;
    try {
      tip.setAttribute('data-toast-slot', 'top-capsule');
      const _gEl = _obGetEl('svFirstGrazeOdTip');
      if (_gEl && _gEl !== tip) { _gEl.style.opacity = '0'; _gEl.style.display = 'none'; }
    } catch (_) { _reportOnbErr('c19', _); }
    clearTimeout(window.__svOnbUnifiedTimer);
    clearTimeout(window.__svFirstGrazeTipTimer);
    clearTimeout(window.__svFirst90sFusionTimer);
    const _isCompactMob = (typeof window !== 'undefined' && window.innerWidth <= 560);
    const _safeTopPx = _isCompactMob ? Math.max(108, Math.round(Number(topPx) || 108)) : Math.max(40, Math.round(Number(topPx) || 56));
    try {
      const _mgBar = _obGetEl('svMicroGoalBar');
      if (_mgBar && _isCompactMob) {
        _mgBar.dataset.mutedByUnifiedToast = '1';
        _mgBar.style.setProperty('display', 'none', 'important');
      }
    } catch (_) { _reportOnbErr('c19m', _); }
    tip.style.setProperty('bottom', 'auto', 'important');
    tip.style.setProperty('top', _safeTopPx + 'px', 'important');
    tip.style.setProperty('height', 'auto', 'important');
    tip.style.setProperty('max-height', '44px', 'important');
    tip.style.visibility = 'visible';
    tip.style.opacity = '1';
    if (tip.dataset) tip.dataset.unifiedActiveUntil = String(Date.now() + Math.max(800, Number(durationMs) || 1800));
    tip.style.setProperty('display', 'block', 'important');
    tip.textContent = String(text || '');
    const h = Math.round(_onbGetRect(tip).height || 34);
    window.__svOnbUnifiedTimer = setTimeout(function () {
      try {
        const _restoreMg = function () {
          try {
            const _mg = _obGetEl('svMicroGoalBar');
            if (_mg && _mg.dataset && _mg.dataset.mutedByUnifiedToast === '1') {
              delete _mg.dataset.mutedByUnifiedToast;
              if (!microGoalState.done) _mg.style.removeProperty('display');
            }
          } catch (_) { _reportOnbErr('c20m', _); }
        };
        if (fadeOut) {
          tip.style.opacity = '0';
          window.__svOnbUnifiedTimer = setTimeout(function () { try { tip.style.display = 'none'; _restoreMg(); } catch (_) { _reportOnbErr('c20', _); } }, 220);
        } else {
          tip.style.display = 'none';
          _restoreMg();
        }
      } catch (_) { _reportOnbErr('c21', _); }
    }, Math.max(800, Number(durationMs) || 1800));
    return h;
  }
  const microGoalState = { step: 1, done: false, lv2Celebrated: false };
  function triggerMicroGoalLv2Flash(barEl) {
    try {
      if (barEl) {
        barEl.style.borderColor = 'rgba(250,204,21,0.92)';
        barEl.style.boxShadow = '0 0 16px rgba(250,204,21,0.62)';
        barEl.style.color = '#fef08a';
        setTimeout(function () {
          try {
            barEl.style.borderColor = 'rgba(110,243,197,0.55)';
            barEl.style.boxShadow = 'none';
            barEl.style.color = '#a7f3d0';
          } catch (_) { _reportOnbErr('c22', _); }
        }, 650);
      }
      ['svFirstChestEvoTip', 'svFirstGrazeTip', 'svFirstEvoRouteTip'].forEach(function (id) {
        const el = _obGetEl(id);
        if (el) el.style.display = 'none';
      });
      let tip = _obGetEl('svOnbUnifiedToast');
      if (!tip) {
        tip = document.createElement('div');
        tip.id = 'svOnbUnifiedToast'; // M725 [红队·减法]: consolidated svLv2GoalCongratsTip
        tip.style.cssText = 'position:fixed;top:' + (window.innerWidth <= 560 ? '108px' : '64px') + ';bottom:auto;height:auto;max-height:40px;left:50%;transform:translateX(-50%);z-index:42;padding:4px 12px;border-radius:999px;background:rgba(24,20,6,0.92);border:1px solid rgba(250,204,21,0.82);color:#fef08a;font:700 11px/1.25 system-ui,-apple-system,sans-serif;pointer-events:none;white-space:nowrap;max-width:calc(100vw - 120px);overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 14px rgba(250,204,21,0.28);display:none;';
        _obMountBanner(tip);
      }
      let lv2Top = window.innerWidth <= 560 ? 108 : 64;
      try {
        if (window.innerWidth <= 560) {
          ['btnPause', 'btnSpeed', 'btnEco', 'bossBarWrap'].forEach(function (tid) {
            const tel = _obGetEl(tid);
            if (tel && getComputedStyle(tel).display !== 'none') {
              const tr = _onbGetRect(tel);
              if (tr.height > 4 && tr.bottom > lv2Top && tr.bottom < 200) lv2Top = Math.ceil(tr.bottom + 8);
            }
          });
        }
        const mgEl = _obGetEl('svMicroGoalBar');
        if (mgEl) mgEl.style.display = 'none';
      } catch (_) { _reportOnbErr('c23', _); }
      const _lv2Txt = (window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') ? '✨ First Goal Clear! Harvest XP for Your 1st Fusion' : '✨ 首目标达成！收割经验直冲首把超武';
      _showUnifiedTopToast(tip, _lv2Txt, lv2Top, 2500, false);
      return true;
    } catch (_) { return false; }
  }
  function startMicroGoalTracker() {
    if (_obGetEl('svMicroGoalBar')) return;
    const bar = document.createElement('div');
    bar.id = 'svMicroGoalBar';
    bar.style.cssText = 'position:fixed;bottom:max(62px,calc(env(safe-area-inset-bottom,0px) + 58px));left:50%;transform:translateX(-50%);z-index:41;height:auto;max-height:38px;padding:4px 12px;border-radius:999px;background:rgba(12,18,40,0.88);border:1px solid rgba(110,243,197,0.55);color:#a7f3d0;font:700 11px/1.25 system-ui,-apple-system,sans-serif;pointer-events:none;white-space:nowrap;max-width:min(92vw,330px);overflow:hidden;text-overflow:ellipsis;box-sizing:border-box;display:none;transition:opacity 0.25s ease;';
    _obMountBanner(bar);
    window.__svInjectCss('body:has(.overlay.show) #svMicroGoalBar,body:has(#tutCard.show) #svMicroGoalBar,body.sv-boss-active #svMicroGoalBar,body.sv-streak-banner-active #svMicroGoalBar{display:none!important;}#svOnbUnifiedToast,#svMicroGoalBar,#svBottomOnbToast,#svFirstGrazeOdTip,[id^="svFirst"]{height:auto!important;max-height:44px!important;box-sizing:border-box!important;}#svMicroGoalBar{height:auto!important;max-height:40px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}@media(max-width:560px){#svMicroGoalBar{top:max(108px,calc(env(safe-area-inset-top,0px) + 104px))!important;bottom:auto!important;height:auto!important;max-height:40px!important;max-width:min(92vw,330px)!important;}}');

    // M691 [红队·减法]: Folded microGoalBar 350ms poller into unified onboarding loop (-1 setInterval)
    window.__svMicroGoalTick = function () {
      try {
        const st = (typeof state !== 'undefined' && state) ? state : window.state;
        const tutVisible = Boolean(_obGetEl('tutCard') && _obGetEl('tutCard').offsetWidth > 0);
        const _bbw = _obGetEl('bossBarWrap') || _obGetEl('bossBar');
        const bossBarVis = Boolean(_bbw && getComputedStyle(_bbw).display !== 'none' && _onbGetRect(_bbw).height > 8);
        if (!st || st.mode !== 'play' || st.paused || st.ecoMode || (st.settings && st.settings.lightAutoMove) || _hasShownOverlay() || tutVisible || bossBarVis || microGoalState.done) {
          if (st && (st.mode === 'start' || st.mode === 'menu')) { microGoalState.step = 1; microGoalState.done = false; microGoalState.lv2Celebrated = false; }
          bar.style.display = 'none';
          return;
        }
        const sec = Number(st.time) || 0;
        if (sec > 95) {
          microGoalState.done = true;
          bar.style.display = 'none';
          return;
        }
        const lv = Number(st.player && st.player.lv) || Number(st.lv) || 1;
        const relics = (st.player && Array.isArray(st.player.relics) ? st.player.relics.length : (Array.isArray(st.relics) ? st.relics.length : 0));
        const grazes = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? (Number(window.__svGraze.getStats().totalGrazes) || 0) : 0;
        const _enMg = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        if (lv < 2) {
          microGoalState.step = 1;
          bar.textContent = _enMg ? '🎯 Goal 1/3: Collect XP to reach Lv.2' : '🎯 微目标 1/3：吸收经验升至 Lv.2';
        } else {
          if (!microGoalState.lv2Celebrated && microGoalState.step === 1) {
            microGoalState.lv2Celebrated = true;
            triggerMicroGoalLv2Flash(bar);
            if (sec <= 60 && window.__svCombatFeel && typeof window.__svCombatFeel.triggerFirst60sMicroGoalEdgeGlow === 'function') {
              window.__svCombatFeel.triggerFirst60sMicroGoalEdgeGlow(620);
            }
          }
          if (relics < 1 && sec < 45) {
          microGoalState.step = 2;
          bar.textContent = _enMg ? '🎯 Goal 2/3: Defeat Elite for 1st Relic' : '🎯 微目标 2/3：击杀精英拾取首件遗物';
        } else if (grazes < 1) {
          microGoalState.step = 3;
          bar.textContent = (sec < 180) ? (_enMg ? '🎯 Goal 3/3: Dash waves & level up toward Fusion' : '🎯 微目标 3/3：冲刺走位并升级凑齐首组融合') : (_enMg ? '🎯 Goal 3/3: Graze 1 bullet for Overdrive' : '🎯 微目标 3/3：贴边擦弹 1 次充能超载');
        } else {
          microGoalState.step = 4;
          microGoalState.done = true;
          bar.textContent = _enMg ? '✨ Starter Trio Done! Full Overdrive!' : '✨ 新手三连达成！全速超载！';
          if (window.innerWidth <= 560) {
            bar.style.removeProperty('bottom');
            bar.style.setProperty('height', 'auto', 'important');
            bar.style.setProperty('max-height', '40px', 'important');
          }
          bar.style.display = 'block';
          setTimeout(function () { bar.style.display = 'none'; }, 1800);
          return;
          }
        }
        const mrPill = _obGetEl('svMidrunEventPill');
        if (mrPill && getComputedStyle(mrPill).display !== 'none') {
          bar.style.display = 'none';
          return;
        }
        let nextBottomPx = window.innerWidth <= 560 ? 114 : 62;
        let toastCleared = '0';
        const tb = _obGetEl('toastBox');
        if (tb && getComputedStyle(tb).display !== 'none') {
          const tr = _onbGetRect(tb);
          if (tr.width > 0 && tr.height > 6 && tr.top > window.innerHeight * 0.55) {
            const centerX = window.innerWidth * 0.5;
            if (tr.left < centerX + 110 && tr.right > centerX - 110) {
              nextBottomPx = Math.max(nextBottomPx, Math.round(window.innerHeight - tr.top + 8));
              toastCleared = '1';
            }
          }
        }
        if (window.innerWidth <= 560) {
          // R400 P0: Strictly remove inline bottom on <=560px and lock height:auto/max-height:40px so top+bottom can never stretch bar into a giant circle
          bar.style.removeProperty('bottom');
          bar.style.setProperty('height', 'auto', 'important');
          bar.style.setProperty('max-height', '40px', 'important');
        } else {
          bar.style.removeProperty('top');
          bar.style.setProperty('height', 'auto', 'important');
          bar.style.setProperty('max-height', '40px', 'important');
          bar.style.bottom = nextBottomPx > 62 ? (nextBottomPx + 'px') : 'max(62px,calc(env(safe-area-inset-bottom,0px) + 58px))';
        }
        bar.setAttribute('data-toast-cleared', toastCleared);
        bar.style.display = 'block';
      } catch (_) { _reportOnbErr('c24', _); }
    };
  }
  setTimeout(startMicroGoalTracker, 250);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // R432 BP-R432-P2 (P2-3) [红队·减法]: Removed eager duplicate #svFirstGrazeOdTip node at boot; converged all onboarding tips onto single #svOnbUnifiedToast / #svBottomOnbToast mutex
  const _getGrazeOdTip = function () { return _obGetEl('svFirstGrazeOdTip'); };

  let _bottomOnbTimer = null;
  const _bottomShown = {};
  let _prevLifeSlotsSum = 0;
  let _prevFullHpShield = 0;

  function clearMutexBottomTips() {
    try {
      const b = _obGetEl('svBottomOnbToast');
      if (b) b.style.display = 'none';
      const _gTip = _getGrazeOdTip(); if (_gTip && Date.now() >= Number((_gTip.dataset && _gTip.dataset.grazeActiveUntil) || 0)) _gTip.style.display = 'none';
      const _uTip = _obGetEl('svOnbUnifiedToast'); if (_uTip && Date.now() >= Number((_uTip.dataset && _uTip.dataset.unifiedActiveUntil) || 0)) _uTip.style.display = 'none';
      const mk = _obGetEl('svFirstMarketTip');
      if (mk) mk.style.display = 'none';
    } catch (_) { _reportOnbErr('c25', _); }
    return true;
  }

  function _isEnOnb() {
    return Boolean((window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en') || window.__svLang === 'en' || (document.documentElement && document.documentElement.lang === 'en'));
  }
  const _OB_BOTTOM_EN = {
    evoRoute: '✨ Weapon hit Lv.3! Max it with its paired passive to unlock Fusion',
    graze: '⚡ Graze enemy bullets to charge Overdrive for burst DMG & Fire Rate!',
    chestEvo: '🎁 Elite chest looted! Tap [Build] to track Fusion progress',
    magnet: '🧲 Magnet Surge! Sweeping all XP to rush your first Fusion!',
    eliteKill: '⚔️ First Elite slain! Grab the chest to accelerate your Fusion!',
    fusionCel: '⚡ First Relic Fusion forged! Push hard toward the Stage Boss!',
    lv5: '🎯 Lv.5 Spike: Complete a Fusion pair for your first big power jump!',
    gearDrop: '🛡 First Gear dropped! Safely stored in your Vault!',
    fusionPair: '✨ Fusion pair assembled! Level both weapons to forge a Relic!',
    autoIdle: '🤖 Auto-Idle active: Swipe or press direction keys anytime to take over',
    fullHp: '🛡 Survival tip: Save Life Cores & stack Shield for Boss bursts',
    grazeOd: '⚡ Graze Overdrive! Burst ASPD & Move Speed with bonus graze yield',
    fullSlot: '🔥 Weapon slots full (6/6)! Focus levels on core Fusion pairs',
    essence: '💎 Essence Core looted! All stats amplified—hunt Elite drops',
    setBonus: '✨ 2-Piece Set Bonus active! Collect matching gear for bigger spikes',
    relic: '🏛 First Relic active! Pair matching weapons & sets',
    autoIdle50: '🤖 Auto-Idle hit 50 kills! Take manual control anytime for ×1.35 ceiling',
    stage2: '🚀 Stage 2! Higher-tier Elites & Set drops—rush your Relic Fusion',
    bossDef: '🏆 Boss defeated! Sweep drops and prepare for the Market',
    surv3m: '🔥 3-Minute milestone! Core weapons coming online for the Boss fight',
    surv5m: '⚡ 5-Minute climax! Finish your Relic Fusion & 2-piece Set bonus',
  };
  function _showBottomTip(key, text, border, color, durationMs, useGrazeSlot) {
    if (_isEnOnb() && _OB_BOTTOM_EN[key]) text = _OB_BOTTOM_EN[key];
    const tut = _obGetEl('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (_hasShownOverlay()) return false;
    _bottomShown[key] = true;
    clearMutexBottomTips();
    let el = _obGetEl('svBottomOnbToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'svBottomOnbToast';
      el.setAttribute('data-readonly', 'true');
      el.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);font:700 11px/1.35 system-ui,sans-serif;max-width:min(345px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
      _obMountBanner(el);
    }
    // R398 P1-4: Mutually exclusive bottom toast slot & anti-overlap offset against #toastBox/#hudLifeInvuln/#svAutoIdlePill
    const _uniTip = _obGetEl('svOnbUnifiedToast');
    if (_uniTip && _uniTip !== el) { if (Date.now() < Number((_uniTip.dataset && _uniTip.dataset.unifiedActiveUntil) || 0)) return false; _uniTip.style.display = 'none'; }
    // R464 BP-R464-RED-1 [红队·减法]: Strict single-slot bottom toast mutex — yield when #svFirstGrazeOdTip is actively visible so two bottom pills never stack
    const _grzTip = _getGrazeOdTip();
    if (_grzTip && _grzTip !== el && getComputedStyle(_grzTip).display !== 'none') {
      if (Date.now() < Number((_grzTip.dataset && _grzTip.dataset.grazeActiveUntil) || 0)) return false;
      _grzTip.style.display = 'none';
    }
    // RED-R409-1: Portrait single-slot bottom warning mutex — yield when #toastBox already displays an active toast
    if (window.innerWidth <= 640) {
      const tbM = _obGetEl('toastBox');
      if (tbM && _onbQ(tbM, '.toast')) {
        el.style.display = 'none';
        return false;
      }
    }
    let safeBot = 98;
    ['svMicroGoalBar', 'svAutoIdlePill', 'toastBox', 'hudLifeInvuln', 'svZoneAlertBar', 'svRiftChallengeBar', 'svRiftSurgeBar', 'svBossTideBar'].forEach(function (bid) {
      const elB = _obGetEl(bid);
      if (elB && getComputedStyle(elB).display !== 'none') {
        const r = _onbGetRect(elB);
        if (r.height > 4 && r.width > 4 && r.top > window.innerHeight * 0.42) {
          safeBot = Math.max(safeBot, Math.ceil(window.innerHeight - r.top) + 10);
        }
      }
    });
    safeBot = Math.min(safeBot, Math.max(120, Math.floor(window.innerHeight * 0.44)));
    el.style.setProperty('top', 'auto', 'important');
    el.style.setProperty('bottom', safeBot + 'px', 'important');
    el.style.setProperty('height', 'auto', 'important');
    if (window.innerWidth <= 640) {
      let leftSafe = 144;
      const clBtn = _obGetEl('svClarityBtn');
      if (clBtn && getComputedStyle(clBtn).display !== 'none') {
        const cr = _onbGetRect(clBtn);
        if (cr.width > 0) leftSafe = Math.max(leftSafe, Math.ceil(cr.right) + 8);
      }
      el.style.left = leftSafe + 'px';
      el.style.right = '10px';
      el.style.transform = 'none';
      el.style.maxWidth = 'calc(100vw - ' + (leftSafe + 10) + 'px)';
    } else {
      el.style.left = '50%';
      el.style.right = 'auto';
      el.style.transform = 'translateX(-50%)';
      el.style.maxWidth = 'min(345px, calc(100vw - 24px))';
    }
    el.style.border = '1px solid ' + border;
    el.style.color = color;
    el.textContent = text;
    el.style.display = 'block';
    if (_bottomOnbTimer) clearTimeout(_bottomOnbTimer);
    _bottomOnbTimer = setTimeout(function () { el.style.display = 'none'; }, durationMs || 2200);
    return true;
  }

  function showFirstEvoRouteTip(weaponLabel) { return _showBottomTip('evoRoute', '✨ ' + (weaponLabel || '主武') + ' 已达 Lv.3！升满配合对应被动即可觉醒超武', 'rgba(250,204,21,0.68)', '#fef08a', 4000); }
  function showFirstGrazeTip() { return _showBottomTip('graze', '⚡ 贴近敌弹擦边可充能超载，满能触发爆发增伤与攻速！', 'rgba(56,189,248,0.72)', '#bae6fd', 3500); }
  function showFirstChestEvoTip() { return _showBottomTip('chestEvo', '🎁 已拾取精英宝箱！点左上角 [构筑] 查看超武融合进度', 'rgba(250,204,21,0.75)', '#fef08a', 3000); }
  function showFirstMagnetHookTip() { return _showBottomTip('magnet', '🧲 磁铁触发！全场经验瞬间聚拢，连升冲刺超武融合！', 'rgba(56,189,248,0.78)', '#bae6fd', 2200); }
  function showFirstEliteKillHookTip() { return _showBottomTip('eliteKill', '⚔️ 首杀精英达成！快拾取掉落宝箱加速超武融合！', 'rgba(251,191,36,0.82)', '#fef08a', 2200); }
  function showFirstFusionCelebrateTip() { return _showBottomTip('fusionCel', '⚡ 首把超武融合达成！火力质变，继续冲刺首领战！', 'rgba(192,132,252,0.85)', '#f3e8ff', 2500); }
  function showFirstLv5GuideTip() { return _showBottomTip('lv5', '🎯 Lv.5 节奏节点：优先集齐融合配对，火力将迎首次质变！', 'rgba(56,189,248,0.82)', '#e0f2fe', 2200); }
  function showFirstGearDropTip() { return _showBottomTip('gearDrop', '🛡 首件装备入袋！战利品已安全存入暗金仓库！', 'rgba(52,211,153,0.82)', '#d1fae5', 2200); }
  function showFirstFusionPairTip(pairName) { return _showBottomTip('fusionPair', '✨ 已集齐融合配对' + (pairName ? ('【' + pairName + '】') : '') + '！优先升满即可进化超武', 'rgba(250,204,21,0.85)', '#fef9c3', 2600); }
  function showFirstEliteEncounterTip() { return _showBottomTip('eliteEnc', ((window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') ? '⚠ Elite Spotted! Kite & defeat for high-tier Gear/Relics' : '⚠ 精英怪现身！保持拉扯走位，击破必掉高阶宝箱与暗金装备'), 'rgba(251,146,60,0.85)', '#ffedd5', 2400); }
  function showFirstAutoIdleTip() { return _showBottomTip('autoIdle', '🤖 自动挂机已开启：随时滑动屏幕或按方向键即可无缝接管走位', 'rgba(56,189,248,0.85)', '#e0f2fe', 2200); }
  function showFirstFullHpPickupTip() { return _showBottomTip('fullHp', '🛡 保命与护盾留存：保命核心可存槽防暴毙，满血叠盾可稳接首领爆发', 'rgba(52,211,153,0.85)', '#d1fae5', 2200); }
  function showFirstGrazeOdTip() { return _showBottomTip('grazeOd', '⚡ 擦弹过载触发！攻速移速全面爆发，贴边擦弹收益翻倍', 'rgba(34,211,238,0.88)', '#cffafe', 2200, true); }
  function showFirstFullSlotTip() { return _showBottomTip('fullSlot', '🔥 武器槽位已满(6/6)！优先拉满核心武器等级，冲击融合超武', 'rgba(250,204,21,0.88)', '#fef9c3', 2200); }
  function showFirstEssenceTip() { return _showBottomTip('essence', '💎 拾取异能晶核！所有增益同步增幅，优先抢夺精英掉落', 'rgba(199,125,255,0.58)', '#e9d5ff', 2200); }
  function showFirstSetBonusTip() { return _showBottomTip('setBonus', '✨ 激活 2 件套装羁绊！继续收集同套装触发强力质变效果', 'rgba(56,189,248,0.58)', '#bae6fd', 2200); }
  function showFirstRelicTip() { return _showBottomTip('relic', '🏛 激活首个圣物！优先配对同流派武器与套装', 'rgba(251,191,36,0.58)', '#fef08a', 2200); }
  function showFirstAutoIdle50KillTip() { return _showBottomTip('autoIdle50', '🤖 自动挂机已稳健斩获 50 杀！随时可手动接管走位或调整选牌偏好', 'rgba(52,211,153,0.58)', '#a7f3d0', 2200); }
  function showFirstStage2Tip() { return _showBottomTip('stage2', '🚀 挺进第 2 关！精英与套装掉落升级，优先冲击超武融合与圣物联动', 'rgba(56,189,248,0.62)', '#bae6fd', 2200); }
  function showFirstBossEncounterTip() {
    const _enB = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
    return _showBottomTip('bossEnc', _enB ? '⚠️ Boss Incoming! Watch telegraphs & save Dash for burst' : '⚠️ 首领降临！留意脚下预警圈与护盾描边，留好冲刺反打爆发', 'rgba(251,113,133,0.68)', '#fecdd3', 2200);
  }
  function showFirstBossDefeatedTip() { return _showBottomTip('bossDef', '🏆 首领击破！快扫清暗金与晶核掉落，准备黑市强化冲刺下关', 'rgba(250,204,21,0.68)', '#fef08a', 2200); }
  function showFirstSurvive3mTip() { return _showBottomTip('surv3m', '🔥 达成 3 分钟存活！主武器即将成型，准备迎战首领冲击超武融合', 'rgba(52,211,153,0.68)', '#a7f3d0', 2200); }
  function showFirstSurvive5mTip() { return _showBottomTip('surv5m', '⚡ 5 分钟中局高潮！补齐核心超武与 2 件套词缀，准备迎战高阶首领', 'rgba(192,132,252,0.68)', '#e9d5ff', 2200); }

  let firstMarketTipShown = false;
  let firstMarketTipTimer = null;
  function showFirstMarketTip() {
    const _tut = _obGetEl('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (firstMarketTipShown) return false;
    firstMarketTipShown = true;
    clearMutexBottomTips();
    let mkTip = _obGetEl('svFirstMarketTip');
    if (!mkTip) {
      mkTip = document.createElement('div');
      mkTip.id = 'svFirstMarketTip';
      mkTip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:max(12px,env(safe-area-inset-bottom,0px));top:auto;z-index:260;padding:4px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
      _obMountBanner(mkTip);
    }
    mkTip.textContent = '🛒 欢迎来到黑市！优先选购补齐套装词缀与核心属性的暗金装备';
    mkTip.style.display = 'block';
    if (firstMarketTipTimer) clearTimeout(firstMarketTipTimer);
    firstMarketTipTimer = setTimeout(function () { mkTip.style.display = 'none'; }, 2200);
    return true;
  }
  try {
    const _mkOv = _obGetEl('marketOverlay');
    if (_mkOv) {
      _obObserve(_mkOv, { attributes: true, attributeFilter: ['class'] }, function () {
        if (_mkOv.classList.contains('show') && !firstMarketTipShown) showFirstMarketTip();
      });
    }
  } catch (_) { _reportOnbErr('c26', _); }

  // M701 [红队·减法]: Export onboarding/milestone loop into unified combat-feel clock (-1 setInterval)
  window.__svOnboardingTick = function () {
    try {
      if (typeof window.__svMicroGoalTick === 'function') window.__svMicroGoalTick();
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      const p = st.player;
      if (t < 4) {
        for (const k in _bottomShown) _bottomShown[k] = false;
        if (typeof _endgameShown === 'object' && _endgameShown) { for (const ek in _endgameShown) _endgameShown[ek] = false; }
        if (p) {
          const ls0 = p.lifeSlots || {};
          _prevLifeSlotsSum = (Number(ls0.revive) || 0) + (Number(ls0.invuln) || 0);
          _prevFullHpShield = Number(p.shield || 0);
        }
        return;
      }
      if (!_bottomShown.bossDef && st.bossDefeated === true) { showFirstBossDefeatedTip(); return; }
      if (!_bottomShown.bossEnc && st.activeBoss && !st.activeBoss.dead) { showFirstBossEncounterTip(); return; }
      if (!_bottomShown.fusionCel && t >= 30 && Array.isArray(st.activeCombos) && st.activeCombos.length >= 1) { showFirstFusionCelebrateTip(); return; }
      if (!_bottomShown.stage2 && Number(st.stage || 1) >= 2) { showFirstStage2Tip(); return; }
      if (!_bottomShown.surv5m && t >= 300) { showFirstSurvive5mTip(); return; }
      if (typeof _endgameMilestones !== 'undefined' && Array.isArray(_endgameMilestones)) { for (let ei = 0; ei < _endgameMilestones.length; ei++) { const em = _endgameMilestones[ei]; if (!_endgameShown[em.key] && em.test(st)) { _showEndgameMilestone(em); break; } } }
      if (!_bottomShown.surv3m && t >= 180) { showFirstSurvive3mTip(); return; }
      if (!_bottomShown.grazeOd && t <= 180) {
        const gs = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? window.__svGraze.getStats() : null;
        if (gs && (Number(gs.totalActivations) >= 1 || Number(gs.overdriveLeft) > 0)) { showFirstGrazeOdTip(); return; }
      }
      if (!_bottomShown.graze && t >= 115 && t <= 150) {
        const gStats = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? window.__svGraze.getStats() : null;
        if (gStats && Number(gStats.totalGrazes) === 0) { showFirstGrazeTip(); return; }
      }
      if (!_bottomShown.chestEvo && Number(st.chestsOpened || (st.stats && st.stats.chestsOpened) || 0) >= 1) { showFirstChestEvoTip(); return; }
      if (!_bottomShown.magnet && (Number(st.magnetTime || 0) > 0 || Number((st.stats && st.stats.magnetsCollected) || st.magnetsCollected || 0) >= 1)) { showFirstMagnetHookTip(); return; }
      if (!_bottomShown.eliteKill && Number(st.kills || 0) >= 5 && Number(st.eliteKills || (st.stats && st.stats.eliteKills) || 0) >= 1) { showFirstEliteKillHookTip(); return; }
      if (!_bottomShown.eliteEnc && t >= 8 && t <= 120 && !st.activeBoss && Array.isArray(st.enemies) && st.enemies.some((e) => e && e.isElite && !e.isBoss && !e.dead && e.hp > 0)) { showFirstEliteEncounterTip(); return; }
      if (!_bottomShown.gearDrop && t >= 10 && ((Array.isArray(st.lootedGears) ? st.lootedGears.length : 0) || (Array.isArray(st.runGears) ? st.runGears.length : 0) || Number(st.gearDropsPicked || 0)) >= 1) { showFirstGearDropTip(); return; }
      if (!_bottomShown.autoIdle && t <= 150 && Boolean((st.settings && st.settings.lightAutoMove) || st.ecoMode || st.autoPlay || st.autoIdle || (st.settings && st.settings.autoPlay))) { showFirstAutoIdleTip(); return; }
      if (!_bottomShown.autoIdle50 && t <= 180 && Boolean((st.settings && st.settings.lightAutoMove) || st.ecoMode) && Number(st.kills || 0) >= 50) { showFirstAutoIdle50KillTip(); return; }
      if (p) {
        if (!_bottomShown.lv5 && Number(p.lv || 1) >= 5) { showFirstLv5GuideTip(); return; }
        if (!_bottomShown.evoRoute && t <= 240 && p.weapons) {
          for (const k of Object.keys(p.weapons)) {
            const w = p.weapons[k];
            const lv = typeof w === 'number' ? w : (w && Number(w.lv)) || 0;
            if (lv >= 3) { showFirstEvoRouteTip((w && w.name) || '主武'); return; }
          }
        }
        if (!_bottomShown.fusionPair && t >= 8 && t <= 90 && !(Array.isArray(st.activeCombos) && st.activeCombos.length > 0)) {
          const wObj = p.weapons || {};
          const owned = new Set(Array.isArray(wObj) ? wObj.map(x => x && x.id).filter(Boolean) : Object.keys(wObj));
          if (owned.size >= 2) {
            const combosList = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.COMBOS)) ? GAME_DATA.COMBOS : [];
            for (let i = 0; i < combosList.length; i++) {
              const cb = combosList[i];
              const reqs = Array.isArray(cb && cb.req) ? cb.req : (Array.isArray(cb && cb.weapons) ? cb.weapons : [cb && cb.w1, cb && cb.w2].filter(Boolean));
              if (reqs.length >= 2 && reqs.every((r) => owned.has(r))) { showFirstFusionPairTip(cb.name || ''); return; }
            }
          }
        }
        if (!_bottomShown.fullSlot && t <= 180) {
          const wMap = p.weapons || {};
          const actCnt = Array.isArray(wMap) ? wMap.filter((w) => w && !w.mergedInto).length : Object.values(wMap).filter((w) => w && !w.mergedInto).length;
          if (actCnt >= 6) { showFirstFullSlotTip(); return; }
        }
        if (!_bottomShown.essence && t <= 180 && Number(p.essenceCount || 0) >= 1) { showFirstEssenceTip(); return; }
        if (!_bottomShown.setBonus && t <= 180 && p.stats && p.stats.setCounts && Object.values(p.stats.setCounts).some((v) => Number(v || 0) >= 2)) { showFirstSetBonusTip(); return; }
        if (!_bottomShown.relic && t <= 180 && p.relics && typeof p.relics === 'object' && Object.keys(p.relics).some((k) => Boolean(p.relics[k]))) { showFirstRelicTip(); return; }
        const ls = p.lifeSlots || {};
        const curLs = (Number(ls.revive) || 0) + (Number(ls.invuln) || 0);
        const curShd = Number(p.shield || 0);
        const maxHp = Number((p.stats && p.stats.maxHp) || p.maxHp || 100);
        if (!_bottomShown.fullHp && t <= 180 && (curLs > _prevLifeSlotsSum || (p.hp >= maxHp * 0.98 && curShd > _prevFullHpShield + 20))) {
          showFirstFullHpPickupTip();
        }
        _prevLifeSlotsSum = curLs;
        _prevFullHpShield = curShd;
      }
    } catch (err) {
      try {
        const _k = 'onboarding|tick|' + (err && err.message ? err.message : String(err));
        if (window.__svLastModuleError !== _k) {
          window.__svLastModuleError = _k;
          window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
        }
      } catch (_) { _reportOnbErr('c27', _); }
    }
  };

  // M646 [红队·减法]: Consolidated 4 endgame milestone toasts & timers (M509/M512/M515/M518) into 1 table-driven timer + unified slot
  const _endgameMilestones = [
    { key: 'stage3', test: (st) => Number(st.stage || 1) >= 3, text: '🔥 踏入第 3 阶段 · 优先补齐套装与防御词条抗高压！', textEn: '🔥 Stage 3 · Stack set bonuses & defense for high pressure!', border: 'rgba(251,146,60,0.62)', color: '#fed7aa' },
    { key: 'surv10m', test: (st) => Number(st.time || 0) >= 600, text: '🏁 存活满 10 分钟 · 步入终局冲刺，拉满超武与防御冲破关底！', textEn: '🏁 10m Survived · Endgame push — max fusions & defense!', border: 'rgba(250,204,21,0.65)', color: '#fef08a' },
    { key: 'stage4', test: (st) => Number(st.stage || 1) >= 4, text: '🔥 进入第4阶段：终局高压弹幕来袭，留好冲刺躲Boss红圈！', textEn: '🔥 Stage 4 · Endgame bullet hell — save Dash for Boss rings!', border: 'rgba(244,114,182,0.68)', color: '#fbcfe8' },
    { key: 'surv15m', test: (st) => Number(st.time || 0) >= 900, text: '⏱ 存活满 15 分钟！最后 5 分钟决战冲刺，稳住走位拿下通关！', textEn: '⏱ 15m Survived! Final 5m sprint — hold your line to clear!', border: 'rgba(56,189,248,0.68)', color: '#bae6fd' },
  ];
  const _endgameShown = {};
  function showFirstStage3Tip() { return _showEndgameMilestone(_endgameMilestones[0]); }
  function showFirstSurvive10mTip() { return _showEndgameMilestone(_endgameMilestones[1]); }
  function showFirstStage4Tip() { return _showEndgameMilestone(_endgameMilestones[2]); }
  function showFirstSurvive15mTip() { return _showEndgameMilestone(_endgameMilestones[3]); }
  function _showEndgameMilestone(m) {
    try {
      if (_hasShownOverlay()) return false;
      clearMutexBottomTips();
      if (window.__svOnboarding && window.__svOnboarding.hideOtherOnbToasts) window.__svOnboarding.hideOtherOnbToasts('svOnbUnifiedToast');
      let tip = _obGetEl('svOnbUnifiedToast');
      if (!tip) {
        tip = document.createElement('div');
        tip.id = 'svOnbUnifiedToast';
        tip.setAttribute('data-readonly', 'true');
        tip.className = 'sv-ob-float-pill'; tip.style.cssText = 'top:' + (window.innerWidth <= 560 ? '108px' : '64px') + ';z-index:8459;padding:5px 12px;font:700 12px/1.3 system-ui,sans-serif;max-width:92vw;box-shadow:0 4px 14px rgba(2,6,23,0.45);transition:opacity 0.2s ease;';
        _obMountBanner(tip);
      }
      tip.style.background = 'rgba(15,23,42,0.92)';
      tip.style.border = '1px solid ' + m.border;
      tip.style.color = m.color;
      const isEn = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
      _showUnifiedTopToast(tip, isEn ? (m.textEn || m.text) : m.text, (window.innerWidth <= 560 ? 108 : 64), 2200, true);
      _endgameShown[m.key] = true;
      return true;
    } catch (_) { return false; }
  }
  // M677 [红队·减法]: endgame milestones watcher folded into primary onboarding loop (-1 setInterval)

  // M516-C1 + M707 [红队·减法]: Fold PC #tutCard style into shared window.__svInjectCss (-1 <style>)
  try {
    window.__svInjectCss('.sv-ob-float-pill{position:fixed;left:50%;transform:translateX(-50%);bottom:auto;height:auto;max-height:42px;border-radius:999px;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box;}');
    window.__svInjectCss('@media (min-width:768px){#tutCard{width:min(508px,calc(100vw - 24px))!important;}#tutCard .tut-head{flex-wrap:nowrap!important;}#tutTitle{white-space:nowrap!important;}}');
  } catch (_) { _reportOnbErr('c28', _); }

  // M689 [红队·减法]: Removed duplicate 44px touchSt stylesheet (already enforced by sv_gear_ux.js st44)

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.onboarding = { ready: true, get diffCollapseReady() { return !!(window.__svOnboarding); }, get diffCollapseTouchReady() { return !!(window.__svOnboarding); }, get n1BadgeReady() { return !!(window.__svOnboarding); }, get diffCollapseActiveLabelReady() { return !!(window.__svOnboarding); }, get quickStartDiffLabelReady() { return !!(window.__svOnboarding); }, get diffTierOverviewReady() { return !!(window.__svOnboarding); }, get starterZeroHitRerollCueReady() { return !!(window.__svOnboarding); }, get moveHintFadeReady() { return !!(window.__svOnboarding); }, get diffCompactSummaryReady() { return !!(window.__svOnboarding); }, get quickStartSingleLineGuardReady() { return !!(window.__svOnboarding); }, get diffHighRiskBadgeReady() { return !!(window.__svOnboarding); }, get presetStarterCornerTagReady() { return !!(window.__svOnboarding); }, get diffActiveGlowReady() { return !!(window.__svOnboarding); }, get quickStartHighDiffCueReady() { return !!(window.__svOnboarding); }, get starterFullMatchCrownReady() { return !!(window.__svOnboarding); }, get rerollHitPresetToastReady() { return !!(window.__svOnboarding); }, get starterPresetAppliedToastReady() { return !!(window.__svOnboarding); }, get starterHighDiffRewardTipReady() { return !!(window.__svOnboarding); }, get starterReadyPulseReady() { return !!(window.__svOnboarding); }, get quickStartPresetReadyCueReady() { return !!(window.__svOnboarding); }, get starterDiffSyncPillReady() { return !!(window.__svOnboarding); }, get starterN1SafeCueReady() { return !!(window.__svOnboarding); }, get rerollDoubleHitTagReady() { return !!(window.__svOnboarding); }, get portraitQuickStartClearanceReady() { return !!(window.__svOnboarding); }, get quickStartHighDiffRewardTagReady() { return !!(window.__svOnboarding); }, get quickStartRecommendedMatchReady() { return !!(window.__svOnboarding); }, get diffDescTwoLineUnclampReady() { return !!(window.__svOnboarding); }, get landscapeDiffFullReadReady() { return !!(window.__svOnboarding); }, get starterN1SteadyPushTipReady() { return !!(window.__svOnboarding); }, get landscapeTutWeaponBarClearReady() { return !!(window.__svOnboarding); }, get starterHighDiffCoreTagReady() { return !!(window.__svOnboarding); }, get veteranMidDiffStartCueReady() { return !!(window.__svOnboarding); }, get starterN1GoldenStartCueReady() { return !!(window.__svOnboarding); }, get veteranHighDiffPresetStartCueReady() { return !!(window.__svOnboarding); }, get starterMidDiffPresetStartCueReady() { return !!(window.__svOnboarding); }, get quickStartBtnOverflowGuardReady() { return !!(window.__svOnboarding); }, get veteranVaultReadyStartCueReady() { return !!(window.__svOnboarding); }, get onboardingSynergyLaunchTagReady() { return !!(window.__svOnboarding); }, get onboardingEarlyMomentumReady() { return !!(window.__svOnboarding); }, get earlyMicroGoalBarReady() { return !!(window.__svOnboarding); }, get firstEvoRouteTipReady() { return !!(window.__svOnboarding); }, get firstGrazeTipReady() { return !!(window.__svOnboarding); }, get bottomTipMutexClearReady() { return !!(window.__svOnboarding); }, get startMobileTouchTargetReady() { return !!(window.__svOnboarding); }, get firstChestEvoTipReady() { return !!(window.__svOnboarding); }, get microGoalLv2GoldFlashReady() { return !!(window.__svOnboarding); }, get firstMagnetHookTipReady() { return !!(window.__svOnboarding); }, get firstEliteKillHookTipReady() { return !!(window.__svOnboarding); }, get firstFusionCelebrateTipReady() { return !!(window.__svOnboarding); }, get firstLv5GuideTipReady() { return !!(window.__svOnboarding); }, get firstGearDropTipReady() { return !!(window.__svOnboarding); }, get firstFusionPairTipReady() { return !!(window.__svOnboarding); }, get firstEliteEncounterTipReady() { return !!(window.__svOnboarding); }, get firstAutoIdleTipReady() { return !!(window.__svOnboarding); }, get firstAutoIdleLiveFlagBoundReady() { return !!(window.__svOnboarding); }, get firstFullHpPickupTipReady() { return !!(window.__svOnboarding); }, get firstGrazeOdTipReady() { return !!(window.__svOnboarding); }, get firstFullSlotTipReady() { return !!(window.__svOnboarding); }, triggerTestFullSlotTip: showFirstFullSlotTip, get firstEssenceTipReady() { return !!(window.__svOnboarding); }, triggerTestEssenceTip: showFirstEssenceTip, get firstSetBonusTipReady() { return !!(window.__svOnboarding); }, triggerTestSetBonusTip: showFirstSetBonusTip, get firstRelicTipReady() { return !!(window.__svOnboarding); }, triggerTestRelicTip: showFirstRelicTip, get mutexBottomTipsDefinedReady() { return !!(window.__svOnboarding); }, clearMutexBottomTips: clearMutexBottomTips, get firstAutoIdle50KillTipReady() { return !!(window.__svOnboarding); }, triggerTestAutoIdle50KillTip: showFirstAutoIdle50KillTip, get firstStage2TipReady() { return !!(window.__svOnboarding); }, triggerTestStage2Tip: showFirstStage2Tip, get firstBossEncounterTipReady() { return !!(window.__svOnboarding); }, triggerTestBossEncounterTip: showFirstBossEncounterTip, get firstBossDefeatedTipReady() { return !!(window.__svOnboarding); }, triggerTestBossDefeatedTip: showFirstBossDefeatedTip, get firstMarketTipReady() { return !!(window.__svOnboarding); }, triggerTestMarketTip: showFirstMarketTip, get firstSurvive3mTipReady() { return !!(window.__svOnboarding); }, triggerTestSurvive3mTip: showFirstSurvive3mTip, get firstSurvive5mTipReady() { return !!(window.__svOnboarding); }, triggerTestSurvive5mTip: showFirstSurvive5mTip, get firstStage3TipReady() { return !!(window.__svOnboarding); }, triggerTestStage3Tip: showFirstStage3Tip, get firstSurvive10mTipReady() { return !!(window.__svOnboarding); }, triggerTestSurvive10mTip: showFirstSurvive10mTip, get firstStage4TipReady() { return !!(window.__svOnboarding); }, triggerTestStage4Tip: showFirstStage4Tip, get firstSurvive15mTipReady() { return !!(window.__svOnboarding); }, triggerTestSurvive15mTip: showFirstSurvive15mTip, get tutTitleSingleLineReady() { return !!(window.__svOnboarding); }, triggerTestGrazeOdTip: showFirstGrazeOdTip, triggerTestFullHpPickupTip: showFirstFullHpPickupTip, triggerTestAutoIdleTip: showFirstAutoIdleTip, triggerTestEliteEncounterTip: showFirstEliteEncounterTip, triggerTestFusionPairTip: showFirstFusionPairTip, triggerTestGearDropTip: showFirstGearDropTip, triggerTestLv5GuideTip: showFirstLv5GuideTip, triggerTestFusionCelebrateTip: showFirstFusionCelebrateTip, triggerTestEliteKillHookTip: showFirstEliteKillHookTip, triggerTestMagnetHookTip: showFirstMagnetHookTip, triggerTestLv2GoalFlash: function () { return triggerMicroGoalLv2Flash(_obGetEl('svMicroGoalBar')); }, triggerTestChestEvoTip: showFirstChestEvoTip, triggerTestGrazeTip: showFirstGrazeTip, triggerTestEvoRouteTip: function () { return showFirstEvoRouteTip('特斯拉雷塔'); }, get firstGearPickupEquipHookReady() { return !!(window.__svOnboarding); }, get firstGearTipTutAvoidReady() { return !!(window.__svOnboarding); },
    get firstFusionBadgeReady() { return !!(window.__svOnboarding); },
    triggerFirstFusionBadge: function (fusionName) {
      try {
        if (window.__svFirstFusionBadgeShown) return false;
        window.__svFirstFusionBadgeShown = true;
        var el = _obGetEl('svFirstFusionBadge');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svFirstFusionBadge';
          el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:128px;bottom:auto!important;height:auto!important;max-height:42px!important;line-height:1.25!important;z-index:35;pointer-events:none;padding:5px 13px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(251,191,36,0.85);color:#fde68a;font-size:12px;font-weight:800;box-shadow:0 0 16px rgba(251,191,36,0.38);transition:opacity 0.22s ease;white-space:nowrap;';
          _obMountBanner(el);
        }
        var safeTop = 128;
        try {
          var tut = _getTutCardCached();
          if (tut) {
            var tcs = getComputedStyle(tut);
            var tr = _onbGetRect(tut);
            if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && tr.height > 0 && tr.bottom > 100) {
              safeTop = Math.min(window.innerHeight - 130, Math.ceil(tr.bottom + 10));
            }
          }
        } catch (_) { _reportOnbErr('c29', _); }
        el.style.setProperty('bottom', 'auto', 'important');
        el.style.setProperty('height', 'auto', 'important');
        el.style.setProperty('bottom', 'auto', 'important');
        el.style.setProperty('top', safeTop + 'px', 'important');
        el.style.setProperty('height', 'auto', 'important');
        el.textContent = '★ 首次超武进化 · ' + (fusionName || '神器觉醒！');
        el.style.display = 'block';
        el.style.opacity = '1';
        if (window.__svAudioFeedback && window.__svAudioFeedback.playFirstFusionChord) {
          window.__svAudioFeedback.playFirstFusionChord();
        }
        clearTimeout(window.__svFirstFusionBadgeTimer);
        window.__svFirstFusionBadgeTimer = setTimeout(function () {
          try { if (el) { el.style.opacity = '0'; setTimeout(function () { if (el) el.style.display = 'none'; }, 240); } } catch (_) { _reportOnbErr('c30', _); }
        }, 1750);
        return true;
      } catch (_) { return false; }
    },
    triggerFirstGearPickupHook: function () {
      try {
        if (window.__svFirstGearHookFired) return false;
        window.__svFirstGearHookFired = true;
        let tip = _obGetEl('svFirstGearEquipTip');
        if (!tip) {
          tip = document.createElement('div');
          tip.id = 'svFirstGearEquipTip';
          tip.style.cssText = 'position:fixed;right:12px;top:98px;z-index:34;pointer-events:none;padding:5px 11px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(110,243,197,0.75);color:#a7f3d0;font-size:11.5px;font-weight:700;box-shadow:0 0 14px rgba(16,185,129,0.35);transition:opacity 0.25s ease;white-space:nowrap;';
          _obMountBanner(tip);
        }
        var safeTop = 98;
        try {
          var tut = _getTutCardCached();
          if (tut) {
            var tcs = getComputedStyle(tut);
            var tr = _onbGetRect(tut);
            if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && tr.height > 0 && tr.bottom > 80) {
              safeTop = Math.min(window.innerHeight - 120, Math.ceil(tr.bottom + 10));
            }
          }
        } catch (_) { _reportOnbErr('c31', _); }
        tip.style.bottom = 'auto'; tip.style.height = 'auto'; tip.style.top = safeTop + 'px';
        tip.textContent = '✨ 装备已入手 · 点【配装】即刻穿戴';
        tip.style.display = 'block'; tip.style.opacity = '1';
        clearTimeout(window.__svFirstGearHookTimer);
        window.__svFirstGearHookTimer = setTimeout(function () { try { if (tip) { tip.style.opacity = '0'; setTimeout(function () { if (tip) tip.style.display = 'none'; }, 260); } } catch (_) { _reportOnbErr('c32', _); } }, 1600);
        return true;
      } catch (_) { return false; }
    },
    triggerMicroGoalLv2Flash: triggerMicroGoalLv2Flash,
    get firstGrazeOverdriveTipReady() { return !!(window.__svOnboarding); },
    triggerFirstGrazeOverdriveTip: function () {
      try {
        if (window.__svFirstGrazeTipShown) return { shown: false, reason: 'already_shown' };
        const tut = _getTutCardCached();
        if (tut) {
          const tcs = getComputedStyle(tut);
          const tr = _onbGetRect(tut);
          if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && Number(tcs.opacity || 1) > 0.05 && tr.height > 10) {
            return { shown: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
          }
        }
        window.__svFirstGrazeTipShown = true;
        let tip = _obGetEl('svOnbUnifiedToast');
        if (!tip) {
          tip = document.createElement('div');
          tip.id = 'svOnbUnifiedToast'; // M725 [红队·减法]: consolidated svFirstGrazeOverdriveTip
          tip.setAttribute('data-readonly', 'true');
          tip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);height:34px;max-height:40px;line-height:34px;padding:0 14px;border-radius:999px;pointer-events:none;z-index:33;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(14,116,144,0.9));border:1px solid rgba(56,189,248,0.82);color:#e0f2fe;font:700 12px/34px system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:min(92vw,360px);box-shadow:0 4px 16px rgba(15,23,42,0.45);opacity:0;transition:opacity 0.2s ease;';
          _obMountBanner(tip);
        }
        let safeTop = 56;
        try {
          if (window.innerWidth <= 520) {
            _onbQsa('#btnPause, #btnFuseHud, #btnEco, #btnBuild, #svClarityBtn, #svBuildBtn').forEach(function (b) {
              const r = _onbGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            });
          }
        } catch (_) { _reportOnbErr('c33', _); }
        const _isEnFg = _isEnOnb();
        const _fgTxt = _isEnFg ? '⚡ Graze Overdrive! Skim bullets to charge & boost DMG' : '⚡ 擦弹超载激活！贴近弹幕自动充能并触发增伤';
        const rectH = _showUnifiedTopToast(tip, _fgTxt, safeTop, 1800, true);
        return { shown: true, heightPx: rectH, durationMs: 1800, safeTop: safeTop, mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { shown: false, reason: 'error' }; }
    },
    get first90sFusionBannerReady() { return !!(window.__svOnboarding); },
    triggerFirst90sFusionBanner: function (weaponName, elapsedSec) {
      try {
        const st = window.__SV_STATE__ || window.state;
        const sec = (typeof elapsedSec === 'number') ? elapsedSec : Number(st && (st.time || st.elapsed || 0) || 0);
        if (sec > 90) return { shown: false, reason: 'after_90s' };
        if (window.__svFirst90sFusionShown) return { shown: false, reason: 'already_shown' };
        const tut = _getTutCardCached();
        if (tut) {
          const tcs = getComputedStyle(tut);
          const tr = _onbGetRect(tut);
          if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && Number(tcs.opacity || 1) > 0.05 && tr.height > 10) {
            return { shown: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
          }
        }
        window.__svFirst90sFusionShown = true;
        let el = _obGetEl('svOnbUnifiedToast');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svOnbUnifiedToast'; // M725 [红队·减法]: consolidated svFirst90sFusionBanner
          el.setAttribute('data-readonly', 'true');
          el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:56px;height:34px;max-height:40px;line-height:34px;padding:0 14px;border-radius:999px;pointer-events:none;z-index:33;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(88,28,135,0.9));border:1px solid rgba(250,204,21,0.82);color:#fef08a;font:700 12px/34px system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:min(92vw,380px);box-shadow:0 4px 16px rgba(15,23,42,0.45);opacity:0;transition:opacity 0.22s ease;';
          _obMountBanner(el);
        }
        let safeTop = 56;
        try {
          if (window.innerWidth <= 520) {
            const hudBtns = _onbGetHudBtns();
            hudBtns.forEach(function (b) {
              const r = _onbGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) {
                safeTop = Math.ceil(r.bottom + 8);
              }
            });
          }
        } catch (_) { _reportOnbErr('c34', _); }
        const _isEn90 = _isEnOnb();
        const _wDisp90 = (_isEn90 && window.__svI18n && typeof window.__svI18n.translateText === 'function') ? window.__svI18n.translateText(String(weaponName || 'Main Weapon')) : String(weaponName || (_isEn90 ? 'Main Weapon' : '主武器'));
        const _fusTxt = _isEn90 ? ('⚡ ' + _wDisp90 + ' Maxed · Tap [★ Fusion] to Evolve!') : ('⚡ ' + _wDisp90 + ' 已满级 · 立即点【★融合神器】解锁质变');
        const rectH = _showUnifiedTopToast(el, _fusTxt, safeTop, 2800, true);
        return { shown: true, heightPx: rectH, mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { shown: false, reason: 'error' }; }
    },
    get firstEliteGearTipReady() { return !!(window.__svOnboarding); },
    triggerFirstEliteGearTip: function () {
      try {
        if (window.__svFirstEliteGearTipShown) return { shown: false, reason: 'already_shown' };
        const tut = _getTutCardCached();
        if (tut) {
          const tcs = getComputedStyle(tut);
          const tr = _onbGetRect(tut);
          if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && Number(tcs.opacity || 1) > 0.05 && tr.height > 10) {
            return { shown: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
          }
        }
        window.__svFirstEliteGearTipShown = true;
        let el = _obGetEl('svOnbUnifiedToast');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svOnbUnifiedToast';
          el.setAttribute('data-readonly', 'true');
          el.className = 'sv-ob-float-pill'; el.style.cssText = 'top:58px;line-height:1.35;padding:5px 14px;z-index:33;font:700 11.5px/1.35 system-ui,sans-serif;max-width:min(90vw,340px);opacity:0;transition:opacity 0.18s ease;';
          _obMountBanner(el);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 58;
        try {
          if (window.innerWidth <= 520) {
            _onbGetHudBtns().forEach(function (b) {
              const r = _onbGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            });
          }
        } catch (_) { _reportOnbErr('c35', _); }
        el.style.background = 'linear-gradient(90deg,rgba(15,23,42,0.92),rgba(6,95,70,0.9))';
        el.style.border = '1px solid rgba(52,211,153,0.85)';
        el.style.color = '#d1fae5';
        const isEn = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
        const txt = isEn ? '🎁 First Elite Down! Tap [Gear] above to equip loot' : '🎁 首个精英击破！点顶部【配装】穿戴掉落装备';
        const hPx = _showUnifiedTopToast(el, txt, safeTop, 1800, true);
        return { shown: true, durationMs: 1800, heightPx: hPx, mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { shown: false, reason: 'error' }; }
    },
    get firstDashDodgePillReady() { return !!(window.__svOnboarding); },
    triggerFirstDashInvulnDodgePill: function () {
      try {
        if (window.__svFirstDashDodgeShown) return { shown: false, reason: 'already_shown' };
        const tut = _getTutCardCached();
        if (tut) {
          const tcs = getComputedStyle(tut);
          const tr = _onbGetRect(tut);
          if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && Number(tcs.opacity || 1) > 0.05 && tr.height > 10) {
            return { shown: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
          }
        }
        window.__svFirstDashDodgeShown = true;
        let el = _obGetEl('svOnbUnifiedToast');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svOnbUnifiedToast';
          el.setAttribute('data-readonly', 'true');
          el.className = 'sv-ob-float-pill'; el.style.cssText = 'top:58px;line-height:1.35;padding:5px 14px;z-index:33;font:700 11.5px/1.35 system-ui,sans-serif;max-width:min(90vw,340px);box-shadow:0 4px 14px rgba(14,165,233,0.32);opacity:0;transition:opacity 0.18s ease;';
          _obMountBanner(el);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 58;
        try {
          if (window.innerWidth <= 520) {
            _onbGetHudBtns().forEach(function (b) {
              const r = _onbGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            });
          }
        } catch (_) { _reportOnbErr('c36', _); }
        el.style.background = 'linear-gradient(90deg,rgba(15,23,42,0.92),rgba(14,116,144,0.9))';
        el.style.border = '1px solid rgba(56,189,248,0.85)';
        el.style.color = '#e0f2fe';
        const isEn = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
        const txt = isEn ? '✨ Perfect Invuln Dodge! Dash cleanly through dense bullets' : '✨ 完美无敌闪避！冲刺可安全穿越高密弹幕';
        const hPx = _showUnifiedTopToast(el, txt, safeTop, 1600, true);
        return { shown: true, durationMs: 1600, heightPx: hPx, mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { shown: false, reason: 'error' }; }
    },
    getMicroGoalState: function () { return { ...microGoalState }; } };
  try {
    if (!window.__svFirstDashDodgeHookInit) {
      window.__svFirstDashDodgeHookInit = true;
      const checkFirstDashDodge = function () {
        setTimeout(function () {
          try {
            const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
            if (!st || st.mode !== 'play') return;
            if (Number(st.t || 0) < 5 && window.__svFirstDashDodgeShown) window.__svFirstDashDodgeShown = false;
            const pl = st.player || {};
            const invulnActive = Number(pl.invuln || pl.invulnT || pl.dashT || pl.dashTime || 0) > 0;
            if (invulnActive && !window.__svFirstDashDodgeShown && window.SurvivorModules && window.SurvivorModules.onboarding && window.SurvivorModules.onboarding.triggerFirstDashInvulnDodgePill) {
              window.SurvivorModules.onboarding.triggerFirstDashInvulnDodgePill();
            }
          } catch (_) { _reportOnbErr('c37', _); }
        }, 45);
      };
      const dashBtn = _obGetEl('btnDash');
      if (dashBtn) dashBtn.addEventListener('click', checkFirstDashDodge);
      window.addEventListener('keydown', function (ev) {
        if (ev && (ev.code === 'Space' || ev.key === ' ')) checkFirstDashDodge();
      });
    }
  } catch (_) { _reportOnbErr('c38', _); }

  // RT306-S1: Unified single-slot mobile-safe onboarding toast dispatcher (replaces 4 duplicate M607/M618/M629/M641 pill blocks)
  try {
    const shownRuns = {};
    let unifiedTimer = null;
    function hideOtherOnbToasts(keepId) {
      try {
        _onbQsa('[id^="svFirst"], #svOnbUnifiedToast').forEach(function (node) {
          if (node && node.id !== keepId && node.style && node.style.display !== 'none') {
            node.style.opacity = '0';
            node.style.display = 'none';
          }
        });
      } catch (_) { _reportOnbErr('c39', _); }
    }
    function showUnifiedOnbToast(key, text, bg, border, color, durationMs, forceTrigger) {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const runId = Number(st.runId || st.startTime || 1);
        if (!forceTrigger && shownRuns[key] === runId) return { shown: false, reason: 'already_shown' };
        const tut = _obGetEl('tutCard');
        const tutVis = tut && _onbGetRect(tut).height > 0 && getComputedStyle(tut).display !== 'none' && getComputedStyle(tut).visibility !== 'hidden';
      const hasOv = _hasShownOverlay();
        if (tutVis || hasOv) return { shown: false, suppressed: true };
        shownRuns[key] = runId;
        hideOtherOnbToasts('svOnbUnifiedToast');
        let pill = _obGetEl('svOnbUnifiedToast');
        if (!pill) {
          pill = document.createElement('div');
          pill.id = 'svOnbUnifiedToast';
          pill.setAttribute('data-readonly', 'true');
          pill.className = 'sv-ob-float-pill'; pill.style.cssText = 'top:' + (window.innerWidth <= 560 ? '108px' : '64px') + ';z-index:8459;padding:5px 12px;font:700 12px/1.3 system-ui,sans-serif;max-width:92vw;box-shadow:0 4px 14px rgba(2,6,23,0.45);transition:opacity 0.2s ease;';
          _obMountBanner(pill);
        }
        const _isMob560 = (typeof window !== 'undefined' && window.innerWidth <= 560);
        const _safeTopU = _isMob560 ? 108 : 64;
        try {
          const _mgU = _obGetEl('svMicroGoalBar');
          if (_mgU && _isMob560) {
            _mgU.dataset.mutedByUnifiedToast = '1';
            _mgU.style.setProperty('display', 'none', 'important');
          }
        } catch (_) { _reportOnbErr('c39m', _); }
        pill.style.setProperty('bottom', 'auto', 'important');
        pill.style.setProperty('top', _safeTopU + 'px', 'important');
        pill.style.setProperty('height', 'auto', 'important');
        pill.style.background = bg;
        pill.style.border = '1px solid ' + border;
        pill.style.color = color;
        pill.textContent = text;
        pill.style.display = 'block';
        pill.style.opacity = '1';
        clearTimeout(unifiedTimer);
        unifiedTimer = setTimeout(function () {
          try {
            if (pill) {
              pill.style.opacity = '0';
              setTimeout(function () {
                if (pill) pill.style.display = 'none';
                const _mgR = _obGetEl('svMicroGoalBar');
                if (_mgR && _mgR.dataset && _mgR.dataset.mutedByUnifiedToast === '1') {
                  delete _mgR.dataset.mutedByUnifiedToast;
                  if (!microGoalState.done) _mgR.style.removeProperty('display');
                }
              }, 200);
            }
          } catch (_) { _reportOnbErr('c40', _); }
        }, durationMs);
        return { shown: true, durationMs: durationMs, unifiedSlot: true };
      } catch (_) { return { shown: false }; }
    }
    window.__svOnboarding = window.__svOnboarding || {};
    window.__svOnboarding.unifiedToastSlotReady = true;
    window.__svOnboarding.toastContainerConverged = true;
    window.__svOnboarding.moduleErrMonitorReady = true;
    window.__svOnboarding.hideOtherOnbToasts = hideOtherOnbToasts;
    window.__svOnboarding.firstDropEquipTipReady = true;
    window.__svOnboarding.triggerFirstDropEquipTip = function (f) {
      return showUnifiedOnbToast('m607', _isEnOnb() ? '✨ First loot acquired · Tap Gear at top to activate Set bonuses' : '✨ 已获取首批战利品 · 稍后点顶部「配装」激活套装羁绊', 'rgba(15,23,42,0.92)', 'rgba(110,243,197,0.68)', '#d1fae5', 1800, f);
    };
    window.__svOnboarding.firstEliteHarvestPillReady = true;
    window.__svOnboarding.triggerFirstEliteHarvestPill = function (f) {
      return showUnifiedOnbToast('m618', _isEnOnb() ? '💎 First Elite harvest · Grab drops to power up faster!' : '💎 首破精英丰收 · 拾取掉落加速武器成型！', 'rgba(30,27,75,0.92)', 'rgba(251,191,36,0.75)', '#fef08a', 1500, f);
    };
    window.__svOnboarding.firstGrazeOverdrivePillReady = true;
    window.__svOnboarding.triggerFirstGrazeOverdrivePill = function (f) {
      return showUnifiedOnbToast('m629', _isEnOnb() ? '⚡ Graze Overdrive ready · Skim bullets to charge & clear waves!' : '⚡ 擦弹过载已激活 · 贴近弹幕擦身可快速充能清场！', 'rgba(12,74,110,0.92)', 'rgba(56,189,248,0.8)', '#e0f2fe', 1500, f);
    };
    window.__svOnboarding.firstBossDodgeHintReady = true;
    window.__svOnboarding.triggerFirstBossDodgeHint = function (f) {
      return showUnifiedOnbToast('m641', _isEnOnb() ? '⚠ Boss incoming · Watch red telegraphs & save Dash i-frames!' : '⚠ 首领降临 · 留意红线预警，留好冲刺无敌帧横向走位！', 'rgba(45,10,20,0.92)', 'rgba(251,191,36,0.8)', '#fef3c7', 1500, f);
    };
  } catch (_) { _reportOnbErr('c41', _); }
})();
