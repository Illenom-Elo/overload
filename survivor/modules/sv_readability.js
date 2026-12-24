/* Overload 
 * Survivor Mode — M4 High-Density Barrage Readability & Visual Layering Module
 * - Provides 1-tap "弹幕清晰" HUD toggle controlling tacticalClarity (player projectile fade)
 * - Auto-activates high-contrast tactical fade when >= 60 player projectiles are on screen (without reducing enemy density!)
 * - Renders high-contrast white-core + neon-crimson warning halo over enemyBullets when clarity mode is active
 */
(function () {
  let _rdLastErrTs = 0;
  function _reportRdErr(err) {
    try {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (now - _rdLastErrTs < 250) return;
      _rdLastErrTs = now;
      if (typeof window !== 'undefined') window.__svLastModuleError = 'rd:' + String((err && err.message) || err || 'err');
    } catch (_e) { /* rate-limited reporter guard */ }
  }
  // R392 [红队·减法] BP-R391-2: Connected-node DOM cache eliminating 27 raw getElementById lookups
  const _rdElCache = Object.create(null);
  // R422 [红队·减法] BP-R422-2: Shared resize/visibility-invalidated HUD rect cache (eliminates per-tick forced synchronous layout)
  const _hudRectCache = (function () {
    if (window.__svHudRectCache && typeof window.__svHudRectCache.get === 'function') return window.__svHudRectCache;
    let epoch = 1;
    const map = new WeakMap();
    const stats = { hits: 0, misses: 0, invalidations: 0 };
    const TTL_MS = 600;
    const api = {
      get: function (el, forceFresh) {
        if (!el || typeof el.getBoundingClientRect !== 'function') return null;
        const now = performance.now();
        if (!forceFresh) {
          const rec = map.get(el);
          if (rec && rec.epoch === epoch && (now - rec.ts) < TTL_MS) {
            stats.hits++;
            return rec.rect;
          }
        }
        stats.misses++;
        const rect = el.getBoundingClientRect();
        map.set(el, { epoch: epoch, ts: now, rect: rect });
        return rect;
      },
      invalidate: function () {
        epoch++;
        stats.invalidations++;
      },
      getStats: function () {
        return { epoch: epoch, hits: stats.hits, misses: stats.misses, invalidations: stats.invalidations, ttlMs: TTL_MS };
      }
    };
    window.addEventListener('resize', api.invalidate, { passive: true });
    window.addEventListener('orientationchange', api.invalidate, { passive: true });
    window.__svHudRectCache = api;
    return api;
  })();
  // R406 [红队·减法]: Cached 96x96 offscreen feathered radial glow replacing flat plastic pickup/foot/elite rings
  const _rdGlowCache = Object.create(null);
  function _getRdGlowTex(kind) {
    if (_rdGlowCache[kind]) return _rdGlowCache[kind];
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = 96; c.height = 96;
    const g = c.getContext('2d');
    if (g) {
      const p = kind === 'mint' ? ['rgba(167,243,208,0.65)','rgba(110,243,197,0.28)'] : kind === 'crimson' ? ['rgba(253,164,175,0.65)','rgba(244,63,94,0.26)'] : kind === 'cyan' ? ['rgba(186,230,253,0.72)','rgba(56,189,248,0.30)'] : ['rgba(254,240,138,0.72)','rgba(251,191,36,0.28)'];
      const rg = g.createRadialGradient(48, 48, 4, 48, 48, 46);
      rg.addColorStop(0, p[0]); rg.addColorStop(0.52, p[1]); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 96, 96);
    }
    return (_rdGlowCache[kind] = c);
  }
  let _rdHudRightCache = null, _rdHudCenterCache = null;
  function _rdQs(sel) { return document.querySelector(sel); }
  function _rdGetHudRight() { if (_rdHudRightCache && _rdHudRightCache.isConnected) return _rdHudRightCache; _rdHudRightCache = _rdQs('.hud-right'); return _rdHudRightCache; }
  function _rdGetHudCenter() { if (_rdHudCenterCache && _rdHudCenterCache.isConnected) return _rdHudCenterCache; _rdHudCenterCache = _rdQs('.hud-center'); return _rdHudCenterCache; }
  function _rdHasOverlay() { return typeof window.__svHasAnyOverlayOpen === 'function' ? window.__svHasAnyOverlayOpen() : false; }
  function _rdGetEl(id) {
    const c = _rdElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _rdElCache[id] = el;
    return el;
  }
  function _getClarityBtn() { return _rdGetEl('svClarityBtn'); }
  // M719 [红队·减法]: Fold module dynamic <style> into shared #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = _rdGetEl('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent += '\n' + css;
  }
  if (typeof window === 'undefined' || window.__SV_READABILITY_INIT__) return;
  window.__SV_READABILITY_INIT__ = true;

  const PREF_KEY = 'sv_auto_clarity_v1';
  const svVfxSprites = {};
  ['boss_warn_ring', 'crit_starburst', 'hit_spark', 'levelup_ring', 'levelup_ring_flipbook', 'shield_pulse_ring'].forEach(function (k) {
    const img = new Image();
    img.src = '../assets/survivor_vfx/' + k + '.webp';
    svVfxSprites[k] = img;
  });
  let _lastLv = 1;
  let _lvFlashUntil = 0;

  let autoClarity = true;
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw === '0') autoClarity = false;
  } catch (_) { _reportRdErr(_); }

  let _readCssInjected = false;
  function injectStyle() {
    if (_readCssInjected) return;
    _readCssInjected = true;
    _svCss(
      '#svClarityBtn{position:fixed;left:12px;top:84px;z-index:8790;min-width:44px;min-height:44px;max-width:calc(100vw - 24px);padding:0 11px;border-radius:999px;border:1px solid rgba(110,243,197,0.45);background:rgba(12,14,34,0.85);color:#cbd5e1;font:600 11.5px/1 system-ui,sans-serif;cursor:pointer;display:none;align-items:center;gap:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 12px rgba(0,0,0,0.4);}' + '@media(max-width:480px){#svClarityBtn{max-width:calc(100vw - 120px);}}' +
      '#svClarityBtn.in-combat{display:flex;}' +
      '@keyframes svClarityGlow{0%,100%{box-shadow:0 4px 12px rgba(0,0,0,0.4),0 0 0 0 rgba(110,243,197,0.35);}50%{box-shadow:0 4px 12px rgba(0,0,0,0.4),0 0 10px 2px rgba(110,243,197,0.45);}}' +
      '#svClarityBtn.active{border-color:#6ef3c5;background:rgba(16,52,64,0.92);color:#ecfeff;animation:svClarityGlow 2.4s ease-in-out infinite;}' +
      '#svClarityBtn.active.sv-eco{animation:none;}' + '#svClarityBtn.active.sv-dense-glow{border-color:#38bdf8;box-shadow:0 0 18px rgba(56,189,248,0.68),inset 0 0 8px rgba(125,211,252,0.28);}' + '#svClarityBtn.sv-suggest-pulse{animation:svClarityGlow 1.3s ease-in-out infinite;border-color:#38bdf8;color:#e0f2fe;}' + '#svClarityBtn.sv-suggest-150{border-color:#fb7185;box-shadow:0 0 12px rgba(251,113,133,0.55);color:#ffe4e6;}' + '#svClarityBtn.sv-boss-hint::after{content:"";position:absolute;top:-2px;right:-2px;width:8px;height:8px;border-radius:50%;background:#ff2a5f;box-shadow:0 0 8px rgba(255,42,95,0.9);pointer-events:none;}'
      // Unified 4-corner in-game HUD layout (PC / Mobile Portrait / Mobile Landscape)
      + ''
      + '@media (min-width:901px) and (min-height:461px){'
      + '#svGrazePill{left:14px!important;top:80px!important;transform:none!important;font-size:10.5px!important;padding:3px 9px!important;}'
      + '#svClarityBtn{top:auto!important;bottom:74px!important;left:120px!important;min-height:34px!important;padding:0 10px!important;font-size:11px!important;}'
      + '#svBuildHudBtn{top:auto!important;bottom:74px!important;left:256px!important;min-height:34px!important;padding:0 10px!important;font-size:11px!important;}'
      + '#svBuildHudPanel{top:auto!important;bottom:114px!important;left:120px!important;max-height:52vh!important;overflow-y:auto!important;}'
      + '#pcDmgPanel{right:14px!important;top:52px!important;width:248px!important;background:rgba(8,13,28,0.74)!important;}'
      + '#pcDmgPanel .dmg-p-title,#pcDmgPanel .dmg-p-btn{white-space:nowrap!important;}'
      + '#toastBox{bottom:108px!important;right:14px!important;}'
      + '#enemyModPill{opacity:0.72!important;font-size:9.5px!important;padding:1px 8px!important;}'
      + '#hud .mobile-actions{margin-right:92px!important;}'
      + '}'
      + '@media (max-width:560px) and (min-height:500px){'
      + '#svGrazePill{left:8px!important;top:auto!important;bottom:max(326px,calc(env(safe-area-inset-bottom,0px) + 322px))!important;transform:none!important;font-size:9.5px!important;padding:2px 7px!important;}'
      + '#hud .mobile-actions{margin-bottom:38px!important;}'
      + '#toastBox{left:12px!important;right:12px!important;bottom:max(142px,calc(env(safe-area-inset-bottom,0px) + 140px))!important;max-width:calc(100vw - 24px)!important;}'
      + '}'
      + '@media (max-height:460px){'
      + '#svGrazePill{left:10px!important;top:64px!important;transform:none!important;font-size:9.5px!important;padding:2px 7px!important;}'
      + '#svClarityBtn{top:auto!important;bottom:58px!important;left:108px!important;min-width:44px!important;min-height:44px!important;padding:0 9px!important;font-size:10.5px!important;}'
      + '#svBuildHudBtn{top:auto!important;bottom:58px!important;left:228px!important;min-width:44px!important;min-height:44px!important;padding:0 9px!important;font-size:10.5px!important;}'
      + '#svBuildHudPanel{top:auto!important;bottom:106px!important;left:108px!important;}'
      + '}'
      + '@media (max-width:560px) and (min-height:500px),(max-height:460px){#hud #btnSpeed,#hud #btnEco{min-width:44px!important;min-height:44px!important;width:auto!important;max-width:none!important;flex-shrink:0!important;box-sizing:border-box!important;}}');
  }

  function _rdIsEn() {
    try {
      if (window.__svI18n && typeof window.__svI18n.getLang === 'function') return window.__svI18n.getLang() === 'en';
      if (typeof localStorage !== 'undefined' && localStorage.getItem('overload_lang') === 'en') return true;
    } catch (_) { _reportRdErr(_); }
    return false;
  }

  function injectToggle() {
    if (_getClarityBtn()) return;
    const btn = document.createElement('button');
    btn.id = 'svClarityBtn';
    btn.type = 'button';
    btn.title = _rdIsEn() ? 'Toggle Bullet Clarity mode (softens ally VFX & highlights enemy bullets)' : '切换高密度弹幕清晰模式（淡化友方特效并高亮敌方弹幕，不减少怪群数量）';
    if (typeof window.__svMountHudPill === 'function') window.__svMountHudPill(btn); else document.body.appendChild(btn);

    function syncBtn() {
      if (!window.__svSyncClarityBtn) window.__svSyncClarityBtn = syncBtn;
      const inCombat = typeof state !== 'undefined' && state && state.mode === 'play';
      const active = Boolean(typeof state !== 'undefined' && state && state.settings && state.settings.tacticalClarity);
      btn.classList.toggle('in-combat', inCombat);
      btn.classList.toggle('active', active);
      btn.classList.toggle('sv-eco', Boolean(typeof state !== 'undefined' && state && state.ecoMode));
      btn.setAttribute('data-eco-mode', Boolean(typeof state !== 'undefined' && state && state.ecoMode) ? '1' : '0');
      btn.classList.toggle('sv-dense-glow', Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 80 && !state.ecoMode));
      btn.classList.toggle('sv-suggest-pulse', Boolean(inCombat && !active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 100 && !state.ecoMode));
      btn.classList.toggle('sv-boss-hint', Boolean(inCombat && !active && typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated && !state.ecoMode));
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.setAttribute('data-clarity-active', active ? '1' : '0');
      const eBulLen = (typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets)) ? state.enemyBullets.length : 0;
      const eHordeLen = (typeof state !== 'undefined' && state && Array.isArray(state.enemies)) ? state.enemies.length : 0;
      const densityTier = (eBulLen >= 150 || eHordeLen >= 500) ? 'extreme' : ((eBulLen >= 80 || eHordeLen >= 250) ? 'dense' : 'normal');
      btn.setAttribute('data-density-tier', densityTier);
      // R458 BP-R458-RED-2 [红队·减法]: Hot-path DOM dirty-check avoiding redundant per-tick style/attr writes
      const _rdSetAttrIf = function (el, k, v) { if (el.getAttribute(k) !== v) el.setAttribute(k, v); };
      _rdSetAttrIf(btn, 'data-clarity', active ? 'on' : 'off');
      _rdSetAttrIf(btn, 'data-mode', active ? 'clarity' : 'vivid');
      const _enRd = _rdIsEn();
      const _rdNextTitle = _enRd ? 'Toggle Bullet Clarity mode (softens ally VFX & highlights enemy bullets)' : '切换高密度弹幕清晰模式（淡化友方特效并高亮敌方弹幕，不减少怪群数量）';
      if (btn.title !== _rdNextTitle) btn.title = _rdNextTitle;
      const finePtr = Boolean(window.innerWidth >= 900 && window.innerHeight >= 520 && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
      const _narrowMob = window.innerWidth <= 560;
      const bossGuardTxt = (!_narrowMob && inCombat && active && typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated && !state.ecoMode) ? (_enRd ? ' · 🛡Boss Guard' : ' · 🛡Boss护航') : '';
      _rdSetAttrIf(btn, 'data-boss-guard', bossGuardTxt ? '1' : '0');
      const _rdMaxHp0 = (typeof state !== 'undefined' && state && state.player) ? Number((state.player.stats && state.player.stats.maxHp) || state.player.maxHp || 0) : 0;
      const isLowHp = Boolean(inCombat && active && _rdMaxHp0 > 0 && (state.player.hp / _rdMaxHp0) <= 0.35 && !state.ecoMode);
      _rdSetAttrIf(btn, 'data-lowhp-guard', isLowHp ? '1' : '0');
      const isCrisisBullet = Boolean(isLowHp && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 60);
      _rdSetAttrIf(btn, 'data-crisis-bullet', isCrisisBullet ? '1' : '0');
      const lowHpGuardTxt = (!bossGuardTxt && isLowHp) ? (isCrisisBullet ? (_enRd ? ' · 🛡Crisis Guard' : ' · 🛡危局护眼') : (_enRd ? ' · 🛡Low-HP Guard' : ' · 🛡低血护眼')) : '';
      const grazeStats = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? window.__svGraze.getStats() : null;
      const odSyncTxt = (!bossGuardTxt && !lowHpGuardTxt && inCombat && active && grazeStats && grazeStats.overdriveLeft > 0 && typeof state !== 'undefined' && state && !state.ecoMode) ? (_enRd ? ' · ⚡Overdrive' : ' · ⚡超载清晰') : '';
      const dualDensityGuard = Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 80 && Array.isArray(state.enemies) && state.enemies.length >= 250 && !state.ecoMode);
      btn.classList.toggle('sv-dual-density-guard', dualDensityGuard);
      btn.dataset.dualguard = dualDensityGuard ? '1' : '0';
      const dualGuardTxt = (!bossGuardTxt && !lowHpGuardTxt && !odSyncTxt && dualDensityGuard) ? (_enRd ? ' · ✦Dense Guard' : ' · ✦双高护航') : '';
      const highHordeEyeCare = Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemies) && state.enemies.length >= 300 && !state.ecoMode);
      btn.classList.toggle('sv-eyecare-active', highHordeEyeCare);
      btn.dataset.eyecare = highHordeEyeCare ? '1' : '0';
      const eyeCareTxt = (!bossGuardTxt && !lowHpGuardTxt && !odSyncTxt && !dualGuardTxt && highHordeEyeCare) ? (_enRd ? ' · 🛡Eye Care' : ' · 🛡护眼中') : '';
      const suggest150 = Boolean(inCombat && !active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 150 && !state.ecoMode);
      btn.classList.toggle('sv-suggest-150', suggest150);
      const suggestBossBullets = Boolean(inCombat && !active && typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 50 && !state.ecoMode);
      btn.classList.toggle('sv-boss-bullet-suggest', suggestBossBullets);
      const suggest150Txt = suggest150 ? (_enRd ? ' · Recommend' : ' · 建议开启') : (suggestBossBullets ? (_enRd ? ' · Tip: Clarity' : ' · 建议开清晰') : '');
      const ecoCompact = Boolean(typeof state !== 'undefined' && state && state.ecoMode);
      const extremeHorde = Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemies) && state.enemies.length >= 500 && !ecoCompact);
      btn.classList.toggle('sv-extreme-denoise', extremeHorde);
      const _rdNextTxt = extremeHorde
        ? ((_enRd ? '👁 Clarity: ON · 🛡Max Denoise' : '👁 清晰:开 · 🛡极密降噪') + (finePtr ? ' [C]' : ''))
        : ((_enRd
          ? (active ? (ecoCompact ? '👁Clarity:ON' : '👁 Clarity: ON') : (ecoCompact ? '👁Clarity:OFF' : '👁 Clarity: OFF'))
          : (active ? (ecoCompact ? '👁清晰:开' : '👁 弹幕清晰:开') : (ecoCompact ? '👁清晰:关' : '👁 弹幕清晰:关'))) + bossGuardTxt + lowHpGuardTxt + odSyncTxt + dualGuardTxt + eyeCareTxt + suggest150Txt + (finePtr ? ' [C]' : ''));
      if (btn.textContent !== _rdNextTxt) btn.textContent = _rdNextTxt;
      if (inCombat) {
        const portraitBossDocked = Boolean(window.innerWidth <= 560 && window.innerHeight > 460);
        if (portraitBossDocked) {
          btn.style.top = '';
        } else if (window.innerWidth <= 640) {
          let safeBottom = 76;
          const bwR = _rdGetEl('bossBarWrap');
          if (bwR && bwR.style.display !== 'none' && bwR.offsetHeight > 0) {
            const bwr = _hudRectCache.get(bwR);
            if (bwr && bwr.height > 0) safeBottom = Math.max(safeBottom, bwr.bottom);
          }
          const tutRoot = _rdGetEl('tutRoot');
          const tutCard = _rdGetEl('tutCard');
          if (tutRoot && tutRoot.classList.contains('show') && tutCard) {
            const tr = _hudRectCache.get(tutCard);
            if (tr && tr.height > 0) safeBottom = Math.max(safeBottom, tr.bottom);
          }
          const hr = _rdGetHudRight();
          if (hr) {
            const hrr = _hudRectCache.get(hr);
            if (hrr && hrr.height > 0) safeBottom = Math.max(safeBottom, hrr.bottom);
          }
          const em = _rdGetEl('enemyModPill');
          if (em && em.style.display !== 'none' && em.offsetHeight > 0) {
            const emr = _hudRectCache.get(em);
            if (emr && emr.height > 0) safeBottom = Math.max(safeBottom, emr.bottom);
          }
          btn.style.top = (Math.ceil(safeBottom) + 8) + 'px';
        } else {
          btn.style.top = '84px';
          if (window.innerHeight > 460) {
            const tutRootD = _rdGetEl('tutRoot');
            const tutCardD = _rdGetEl('tutCard');
            const hcD = _rdGetHudCenter();
            if (tutRootD && tutRootD.classList.contains('show') && tutCardD && hcD) {
              const hcr = _hudRectCache.get(hcD);
              if (hcr && hcr.height > 0 && hcr.bottom > 66) {
                tutCardD.style.top = (Math.ceil(hcr.bottom) + 8) + 'px';
              }
            }
          }
        }
        const bBtnSync = _rdGetEl('svBuildHudBtn');
        if (bBtnSync && bBtnSync.classList.contains('in-combat')) {
          if (portraitBossDocked) {
            bBtnSync.style.top = '';
          } else {
            const crNow = _hudRectCache.get(btn);
            if (crNow && crNow.height > 0) bBtnSync.style.top = Math.round(crNow.bottom + 8) + 'px';
          }
        }
        if (window.__svBossPacing && typeof window.__svBossPacing.updatePill === 'function') window.__svBossPacing.updatePill();
      }
    }

    const hudMoreBtn = _rdGetEl('btnHudMore');
    if (hudMoreBtn && !hudMoreBtn.dataset.svClarityBound) {
      hudMoreBtn.dataset.svClarityBound = '1';
      function syncClarityAndBuild() {
        syncBtn();
        const bBtn = _rdGetEl('svBuildHudBtn');
        if (bBtn) {
          if (window.innerWidth <= 560 && window.innerHeight > 460) {
            bBtn.style.top = '';
          } else {
            const cr = (window.__svHudRectCache && window.__svHudRectCache.get(btn)) || { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
            if (cr.height > 0) bBtn.style.top = Math.round(cr.bottom + 8) + 'px';
          }
        }
      }
      hudMoreBtn.addEventListener('click', function () {
        _hudRectCache.invalidate();
        requestAnimationFrame(function () {
          syncClarityAndBuild();
          requestAnimationFrame(syncClarityAndBuild);
        });
        setTimeout(syncClarityAndBuild, 80);
      });
    }
    btn.addEventListener('click', function () {
      if (typeof state === 'undefined' || !state || !state.settings) return;
      state.settings.tacticalClarity = !state.settings.tacticalClarity;
      autoClarity = state.settings.tacticalClarity;
      try { localStorage.setItem(PREF_KEY, autoClarity ? '1' : '0'); } catch (_) { _reportRdErr(_); }
      if (typeof saveSettings === 'function') {
        try { saveSettings(state.settings); } catch (_) { _reportRdErr(_); }
      }
      try {
        let tip = _rdGetEl('svClarityTip');
        if (!tip) {
          tip = document.createElement('span');
          tip.id = 'svClarityTip';
          tip.style.cssText = 'position:fixed;z-index:43;padding:3px 8px;border-radius:999px;background:rgba(10,18,36,0.92);border:1px solid rgba(110,243,197,0.6);color:#6ef3c5;font:700 11px/1.2 system-ui,sans-serif;pointer-events:none;white-space:nowrap;transition:opacity 180ms ease;';
          document.body.appendChild(tip);
        }
        const br = (window.__svHudRectCache && window.__svHudRectCache.get(btn)) || { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
        tip.style.left = Math.round(br.right + 8) + 'px';
        tip.style.top = Math.round(br.top + 6) + 'px';
        tip.textContent = _rdIsEn() ? (state.settings.tacticalClarity ? '✓ Clarity ON' : 'Full VFX') : (state.settings.tacticalClarity ? '✓ 清晰已开' : '全亮模式');
        tip.style.opacity = '1';
        clearTimeout(tip._t);
        tip._t = setTimeout(function () { tip.style.opacity = '0'; }, 1500);
      } catch (_) { _reportRdErr(_); }
      if (typeof toast === 'function') {
        toast(_rdIsEn() ? (state.settings.tacticalClarity ? '👁 Bullet Clarity ON (soft ally VFX + vivid enemy bullets)' : 'Switched to Full VFX mode') : (state.settings.tacticalClarity ? '👁 已开启弹幕清晰模式（友方柔和 + 敌弹高对比）' : '已切换为全亮特效模式'), '#6ef3c5');
      }
      syncBtn();
    });

    // M685 [红队·减法]: Folded 500ms clarity poller into unified readability loop (-1 setInterval)
    window.__svSyncClarityTick = function () {
      try {
        if (typeof state !== 'undefined' && state && state.mode === 'play' && state.settings) {
          if (autoClarity && !state.settings.tacticalClarity && Array.isArray(state.projectiles) && state.projectiles.length >= 60) {
            state.settings.tacticalClarity = true;
          }
        }
        syncBtn();
      } catch (_) { _reportRdErr(_); }
    };
    syncBtn();
  }

  function patchRenderForEnemyBulletContrast() {
    try {
      if (typeof render !== 'function' || render.__svClarityWrapped) return;
      const origRender = render;
      const wrapped = function () {
        if (typeof state !== 'undefined' && state && state.mode === 'play' && typeof state.flashAlpha === 'number' && state.flashAlpha > 0) {
          const denseE = Array.isArray(state.enemies) && state.enemies.length >= 300;
          const cap = (state.settings && state.settings.tacticalClarity) ? (denseE ? 0.08 : 0.12) : (denseE ? 0.11 : 0.15);
          if (state.flashAlpha > cap) state.flashAlpha = cap;
        }
        const res = origRender.apply(this, arguments);
        try {
          const _svHasBossR352 = Boolean(typeof state !== 'undefined' && state && (state.boss || (state.activeBoss && !state.activeBoss.dead) || (Array.isArray(state.enemies) && state.enemies.some(e => e && e.isBoss && e.hp > 0))));
          const _svDenseBulletsR352 = Boolean(typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 20);
          if (
            typeof state !== 'undefined' && state &&
            state.mode === 'play' &&
            ((state.settings && state.settings.tacticalClarity) || _svHasBossR352 || _svDenseBulletsR352) &&
            Array.isArray(state.enemyBullets) && state.enemyBullets.length > 0 &&
            typeof ctx !== 'undefined' && ctx &&
            typeof canvas !== 'undefined' && canvas
          ) {
            const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const vw = canvas.width / dpr;
            const vh = canvas.height / dpr;
            const camX = state.cam ? state.cam.x : 0;
            const camY = state.cam ? state.cam.y : 0;
            const cullW = (vw / zoom) * 0.56 + 60;
            const cullH = (vh / zoom) * 0.56 + 60;

            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.translate(vw * 0.5, vh * 0.5);
            ctx.scale(zoom, zoom);
            ctx.translate(-camX, -camY);
            ctx.globalCompositeOperation = 'source-over';
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = '#ff2a5f';
            ctx.fillStyle = '#ffffff';

            // R359 BP-R359-2 [红队·减法]: Unified zero-alloc batched Canvas enemyBullets (pruned canDrawOrb + duplicate M418-C2 pass)
            const list = state.enemyBullets;
            const clarityRingOn = Boolean(state.settings && state.settings.tacticalClarity);
            const tau = Math.PI * 2;
            const vis = window.__svEbBatchBuf || (window.__svEbBatchBuf = []);
            const eVis = window.__svEbEliteBuf || (window.__svEbEliteBuf = []);
            let vLen = 0;
            let eLen = 0;
            for (let i = 0, n = list.length; i < n; i++) {
              const eb = list[i];
              if (!eb || eb.dead) continue;
              if (Math.abs(eb.x - camX) > cullW || Math.abs(eb.y - camY) > cullH) continue;
              const br = Math.max(4, eb.r || eb.radius || 6);
              vis[vLen++] = eb.x;
              vis[vLen++] = eb.y;
              vis[vLen++] = br;
              if (clarityRingOn && eLen < 144 && (eb.isElite || eb.fromBoss || br >= 7)) {
                eVis[eLen++] = eb.x;
                eVis[eLen++] = eb.y;
                eVis[eLen++] = br + 2.4;
              }
            }
            if (vLen > 0) {
              ctx.beginPath();
              for (let j = 0; j < vLen; j += 3) {
                const x = vis[j], y = vis[j + 1], or = vis[j + 2] + 1.8;
                ctx.moveTo(x + or, y);
                ctx.arc(x, y, or, 0, tau);
              }
              ctx.stroke();
              if (eLen > 0) {
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                for (let j = 0; j < eLen; j += 3) {
                  const x = eVis[j], y = eVis[j + 1], er = eVis[j + 2];
                  ctx.moveTo(x + er, y);
                  ctx.arc(x, y, er, 0, tau);
                }
                ctx.stroke();
              }
              ctx.beginPath();
              for (let j = 0; j < vLen; j += 3) {
                const x = vis[j], y = vis[j + 1], cr = Math.max(3.0, vis[j + 2] * 0.52);
                ctx.moveTo(x + cr, y);
                ctx.arc(x, y, cr, 0, tau);
              }
              ctx.fill();
            }
            ctx.restore();
          }
          // M32-C1: High-contrast vertical light beam for dropped gear pickups
          if (typeof state !== 'undefined' && state && state.mode === 'play' && Array.isArray(state.pickups) && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const vw = canvas.width / dpr, vh = canvas.height / dpr;
            const halfW = (vw / zoom) * 0.56 + 60, halfH = (vh / zoom) * 0.56 + 60;
            const camX = state.cam ? state.cam.x : 0, camY = state.cam ? state.cam.y : 0;
            const pulse = 0.72 + Math.sin(performance.now() * 0.007) * 0.22;
            let drewSetup = false;
            for (let i = 0, n = state.pickups.length; i < n; i++) {
              const pk = state.pickups[i];
              if (!pk || pk.kind !== 'gear') continue;
              if (Math.abs(pk.x - camX) > halfW || Math.abs(pk.y - camY) > halfH) continue;
              if (!drewSetup) {
                ctx.save();
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.translate(vw * 0.5, vh * 0.5);
                ctx.scale(zoom, zoom);
                ctx.translate(-camX, -camY);
                drewSetup = true;
              }
              const grad = ctx.createLinearGradient(pk.x, pk.y, pk.x, pk.y - 86);
              grad.addColorStop(0, `rgba(251, 191, 36, ${0.58 * pulse})`);
              grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
              ctx.fillStyle = grad;
              ctx.fillRect(pk.x - 7, pk.y - 86, 14, 86);
              const _pkTex = _getRdGlowTex('gold');
              if (_pkTex) { const _pr = 20 + pulse * 5; ctx.globalAlpha = 0.72 * pulse; ctx.drawImage(_pkTex, pk.x - _pr, pk.y - _pr, _pr * 2, _pr * 2); ctx.globalAlpha = 1; }
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.moveTo(pk.x, pk.y - 92);
              ctx.lineTo(pk.x + 5, pk.y - 85);
              ctx.lineTo(pk.x, pk.y - 78);
              ctx.lineTo(pk.x - 5, pk.y - 85);
              ctx.closePath();
              ctx.fill();
            }
            if (drewSetup) ctx.restore();
          }
          // M10-C1: High-contrast Boss danger aura ring (boss_warn_ring.webp)
          if (typeof state !== 'undefined' && state && state.mode === 'play' && Array.isArray(state.enemies) && svVfxSprites.boss_warn_ring && svVfxSprites.boss_warn_ring.complete && svVfxSprites.boss_warn_ring.naturalWidth > 0 && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const vw = canvas.width / dpr, vh = canvas.height / dpr;
            // R358 BP-R358-2/3 (M748 + M745): Merged single world-transform pass for Boss warn ring, Boss high-contrast outline, and Elite/Boss telegraph phase rings
            const nowMs = performance.now();
            const ebCount = Array.isArray(state.enemyBullets) ? state.enemyBullets.length : 0;
            const clarityNow = Boolean(state.settings && state.settings.tacticalClarity);
            let hasAliveBoss = false;
            let hasTelegraph = false;
            for (let i = 0, n = state.enemies.length; i < n; i++) {
              const e = state.enemies[i];
              if (!e || e.dead) continue;
              if (e.isBoss) hasAliveBoss = true;
              if (e.telegraph && (e.isBoss || e.isElite)) hasTelegraph = true;
            }
            // R360 BP-R360-2 [红队·减法]: Consolidated 8 consecutive world-space setTransform blocks into 1 shared pass
            let _worldOpen = false;
            const _ensureWorld = function () {
              if (_worldOpen) return;
              _worldOpen = true;
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
            };
            if (hasAliveBoss || hasTelegraph || bossOutlineTestUntil > nowMs) {
              const pulse = 1 + Math.sin(nowMs * 0.008) * 0.08;
              const pulseR = 1 + Math.sin(nowMs * 0.011) * 0.05;
              const ringW = clarityNow ? 3.8 : 2.4;
              _ensureWorld();
              let drewBossOutline = false;
              for (let i = 0, n = state.enemies.length; i < n; i++) {
                const e = state.enemies[i];
                if (!e || e.dead) continue;
                if (e.isBoss) {
                  const sz = Math.max(120, (e.r || 42) * 3.4) * pulse;
                  ctx.globalAlpha = 0.72;
                  ctx.drawImage(svVfxSprites.boss_warn_ring, e.x - sz * 0.5, e.y - sz * 0.5, sz, sz);
                  ctx.globalAlpha = 1;
                  if (ebCount >= 20 || clarityNow || bossOutlineTestUntil > nowMs) {
                    drewBossOutline = true;
                    const br = (Math.max(36, e.r || 42) + 7) * pulseR;
                    const bTex = _getRdGlowTex(clarityNow ? '253,224,71' : '251,113,133', 0.42);
                    if (bTex) ctx.drawImage(bTex, e.x - br * 1.18, e.y - br * 1.18, br * 2.36, br * 2.36);
                  }
                }
                if (e.telegraph && (e.isBoss || e.isElite)) {
                  const tg = e.telegraph;
                  const frac = tg.maxT > 0 ? Math.max(0, Math.min(1, 1 - (tg.t || 0) / tg.maxT)) : 0.5;
                  const drawRimCircle = function (cx, cy, rad) {
                    if (!(rad > 12)) return;
                    const rTex = _getRdGlowTex(frac > 0.72 ? '255,42,95' : '253,224,71', frac > 0.72 ? 0.48 : 0.36);
                    if (rTex) ctx.drawImage(rTex, cx - rad * 1.12, cy - rad * 1.12, rad * 2.24, rad * 2.24);
                  };
                  if (Array.isArray(tg.spots)) {
                    for (let si = 0; si < tg.spots.length; si++) {
                      const sp = tg.spots[si];
                      if (sp) drawRimCircle(sp.x, sp.y, sp.r || 42);
                    }
                  } else if (tg.r) {
                    drawRimCircle(tg.tx != null ? tg.tx : e.x, tg.ty != null ? tg.ty : e.y, tg.r);
                  }
                }
              }
              if (!drewBossOutline && bossOutlineTestUntil > nowMs && state.player) {
                const tx = state.player.x + 120;
                const ty = state.player.y - 60;
                const br = 48 * pulseR;
                const tTex = _getRdGlowTex(clarityNow ? '253,224,71' : '251,113,133', 0.42);
                if (tTex) ctx.drawImage(tTex, tx - br * 1.18, ty - br * 1.18, br * 2.36, br * 2.36);
              }
            }
            // M422-C1: High-contrast dashed perimeter outline for ground persistent hazard AoE zones in clarity mode (zero-alloc, capped 24)
            const hzArr = (Array.isArray(state.hazards) && state.hazards.length) ? state.hazards : ((Array.isArray(state.enemyZones) && state.enemyZones.length) ? state.enemyZones : (Array.isArray(state.groundHazards) ? state.groundHazards : null));
            const hzTestOn = hazardOutlineTestUntil > nowMs;
            if ((clarityNow && hzArr && hzArr.length > 0) || hzTestOn) {
              _ensureWorld();
              ctx.setLineDash(HAZARD_DASH_PATTERN);
              ctx.lineWidth = 2.0;
              ctx.strokeStyle = 'rgba(251, 146, 60, 0.92)';
              if (hzArr) {
                let drawnHz = 0;
                for (let hi = 0; hi < hzArr.length && drawnHz < 24; hi++) {
                  const hz = hzArr[hi];
                  if (!hz || hz.dead) continue;
                  const hr = Math.max(16, Number(hz.r || hz.radius || 38));
                  drawnHz++;
                  const hTex = _getRdGlowTex('251,146,60', 0.34); if (hTex) ctx.drawImage(hTex, hz.x - hr * 1.1, hz.y - hr * 1.1, hr * 2.2, hr * 2.2);
                }
              } else if (hzTestOn && state.player) {
                const hTexT = _getRdGlowTex('251,146,60', 0.34); if (hTexT) ctx.drawImage(hTexT, state.player.x + 80 - 48, state.player.y - 48, 96, 96);
              }
              ctx.setLineDash([]);
            }
            // M427-C1: High-contrast red-white Boss telegraph center axis line in clarity mode (zero-alloc)
            const teleTestOn = bossTelegraphTestUntil > nowMs;
            if ((clarityNow && hasAliveBoss && state.player) || (teleTestOn && state.player)) {
              _ensureWorld();
              ctx.setLineDash(TELEGRAPH_AXIS_DASH);
              let drewTele = false;
              if (Array.isArray(state.enemies)) {
                for (let ti = 0; ti < state.enemies.length; ti++) {
                  const be = state.enemies[ti];
                  if (!be || be.dead || !be.isBoss) continue;
                  const winding = Boolean(be.charging || be.casting || be.telegraph > 0 || (Number(be.attackTimer || 0) < 0.45 && Number(be.attackTimer || 0) > 0));
                  if (!winding && !teleTestOn) continue;
                  drewTele = true;
                  ctx.beginPath(); ctx.moveTo(be.x, be.y); ctx.lineTo(state.player.x, state.player.y);
                  ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)'; ctx.lineWidth = 3.2; ctx.stroke();
                  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'; ctx.lineWidth = 1.2; ctx.stroke();
                }
              }
              if (teleTestOn && !drewTele) {
                ctx.beginPath(); ctx.moveTo(state.player.x - 120, state.player.y - 60); ctx.lineTo(state.player.x + 60, state.player.y + 30);
                ctx.strokeStyle = 'rgba(244, 63, 94, 0.88)'; ctx.lineWidth = 3.2; ctx.stroke();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'; ctx.lineWidth = 1.2; ctx.stroke();
              }
              ctx.setLineDash([]);
            }
            // R402 [红队·减法]: Removed plastic M433-C1 dash-ready foot ring
            // M439-C1: Clarity mode thin white dotted trail behind homing/elite missiles (zero-alloc, cap 24)
            const homingTestOn = homingTrailTestUntil > nowMs;
            if ((clarityNow || homingTestOn) && !state.ecoMode && Array.isArray(state.enemyBullets)) {
              let drawnTrails = 0;
              _ensureWorld();
              ctx.setLineDash(HOMING_TRAIL_DASH);
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
              ctx.lineWidth = 1.4;
              for (let hi = 0; hi < state.enemyBullets.length && drawnTrails < 24; hi++) {
                const hb = state.enemyBullets[hi];
                if (!hb || (!hb.homing && !hb.isHoming && !hb.isElite && !hb.fromBoss && !homingTestOn)) continue;
                const hvx = Number(hb.vx || 0), hvy = Number(hb.vy || 0);
                const hspd2 = hvx * hvx + hvy * hvy;
                if (hspd2 < 1) continue;
                const invSpd = 1 / Math.sqrt(hspd2);
                const nx = hvx * invSpd, ny = hvy * invSpd;
                ctx.beginPath();
                ctx.moveTo(hb.x, hb.y);
                ctx.lineTo(hb.x - nx * 28, hb.y - ny * 28);
                ctx.stroke();
                drawnTrails++;
              }
              ctx.setLineDash([]);
            }
            // R402 [红队·减法]: Removed duplicate M442-C2 chest plastic rings (M32-C1 gear light beam already highlights rare drops)
            // M406-C2: High-Contrast Player Center Hitbox White Core Dot under dense bullets / clarity mode (zero-alloc)
            if (state.player && (clarityNow || ebCount >= 20 || hasAliveBoss || playerCoreTestUntil > nowMs)) {
              const px = state.player.x;
              const pyCenter = state.player.y;
              const py = pyCenter + (state.player.r || 15) * 2.85;
              _ensureWorld();
              // R412 [红队·减法]: Feathered offscreen halo behind razor-sharp hitbox core dot
              const _cGlow = _getRdGlowTex(clarityNow ? 'gold' : 'cyan');
              if (_cGlow) { ctx.save(); ctx.globalAlpha = 0.78; ctx.drawImage(_cGlow, px - 16, pyCenter - 16, 32, 32); ctx.restore(); }
              ctx.beginPath(); ctx.arc(px, pyCenter, 3.4, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
              if (_cGlow) {
                ctx.save();
                ctx.translate(px, py); ctx.scale(1, 0.44);
                ctx.globalAlpha = 0.72; ctx.drawImage(_cGlow, -13, -13, 26, 26);
                ctx.restore();
              }
            }
            if (hasAliveBoss && state.settings && state.settings.tacticalClarity && state.player) {
              const pPulse = 28 + Math.sin(nowMs * 0.01) * 3;
              _ensureWorld();
              ctx.save();
              ctx.translate(state.player.x, state.player.y + (state.player.r || 15) * 2.85); ctx.scale(1, 0.44);
              const _mtTex = _getRdGlowTex('mint');
              if (_mtTex) { const _mr = pPulse * 1.25; ctx.globalAlpha = 0.62; ctx.drawImage(_mtTex, -_mr, -_mr, _mr * 2, _mr * 2); ctx.globalAlpha = 1; }
              ctx.restore();
            }
            if (_worldOpen) ctx.restore();
          }
          // M50-C2: Portrait top-HUD soft separation band in clarity mode so off-screen indicators never clash with top buttons
          if (typeof state !== 'undefined' && state && state.mode === 'play' && state.settings && state.settings.tacticalClarity && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas && window.innerWidth < 520) {
            const dpr = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const vw = canvas.width / dpr;
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const g = ctx.createLinearGradient(0, 0, 0, 96);
            g.addColorStop(0, 'rgba(6, 10, 24, 0.52)');
            g.addColorStop(1, 'rgba(6, 10, 24, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, vw, 96);
            ctx.restore();
          }
          // R362 BP-R362-3 [红队·减法]: Hoisted shared camera/scale + single lazy world-space transform across near-bullet arc, graze foot ring, close-range elite ring & level-up ring (zero per-frame array alloc)
          if (typeof state !== 'undefined' && state && state.mode === 'play' && state.player && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const curLv = state.player.lv || 1;
            const nowPost = performance.now();
            if (curLv > _lastLv) { _lastLv = curLv; _lvFlashUntil = nowPost + 650; }
            else if (curLv < _lastLv) { _lastLv = curLv; }
            if (!state.ecoMode) {
              const pxP = Number(state.player.x) || 0;
              const pyP = Number(state.player.y) || 0;
              const prP = Number(state.player.r) || 15;
              const footY = pyP + prP * 2.85;
              let _postWorldOpen = false;
              const _ensurePostWorld = function () {
                if (_postWorldOpen) return;
                const zoomP = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
                const dprP = (window.__svGetDpr ? window.__svGetDpr() : 1);
                const vwP = canvas.width / dprP, vhP = canvas.height / dprP;
                ctx.save();
                ctx.setTransform(dprP, 0, 0, dprP, 0, 0);
                ctx.translate(vwP * 0.5, vhP * 0.5);
                ctx.scale(zoomP, zoomP);
                ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
                _postWorldOpen = true;
              };
              // M364-C1: Close-range enemy bullet (<115px) high-contrast white rim + player foot nearest-threat crimson arc
              const ebs = state.enemyBullets;
              if (Array.isArray(ebs) && ebs.length > 0) {
                const scanMax = Math.min(ebs.length, 80);
                let nearestDistSq = 13225, nearestAng = null;
                const nearHits = window.__svNearHitsBuf || (window.__svNearHitsBuf = []);
                nearHits.length = 0;
                for (let bi = 0; bi < scanMax; bi++) {
                  const b = ebs[bi];
                  if (!b) continue;
                  const dx = (Number(b.x) || 0) - pxP;
                  const dy = (Number(b.y) || 0) - pyP;
                  const d2 = dx * dx + dy * dy;
                  if (d2 <= 13225) {
                    if (nearHits.length < 16) nearHits.push(b);
                    if (d2 < nearestDistSq) { nearestDistSq = d2; nearestAng = Math.atan2(dy, dx); }
                  }
                }
                if (nearHits.length > 0) {
                  _ensurePostWorld();
                  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                  ctx.lineWidth = 1.6;
                  ctx.beginPath();
                  for (let hi = 0; hi < nearHits.length; hi++) {
                    const nb = nearHits[hi];
                    const br = Math.max(5, (Number(nb.r) || 6) + 3.5);
                    ctx.moveTo(nb.x + br, nb.y);
                    ctx.arc(nb.x, nb.y, br, 0, Math.PI * 2);
                  }
                  ctx.stroke();
                  if (nearestAng !== null) {
                    ctx.save();
                    ctx.translate(pxP, footY);
                    ctx.scale(1, 0.44);
                    ctx.beginPath();
                    ctx.arc(0, 0, 44, nearestAng - 0.52, nearestAng + 0.52);
                    ctx.strokeStyle = 'rgba(255, 42, 109, 0.86)';
                    ctx.lineWidth = 3.6;
                    ctx.lineCap = 'round';
                    ctx.stroke();
                    ctx.restore();
                  }
                }
              }
              // M356-C1: Diegetic foot Graze-Overdrive progress ring around player
              if (window.__svGraze && typeof window.__svGraze.getStats === 'function') {
                const gs = window.__svGraze.getStats();
                const charge = Math.min(100, Math.max(0, Number(gs && gs.charge) || 0));
                const odLeft = Math.max(0, Number(gs && gs.overdriveLeft) || 0);
                if (charge >= 12 || odLeft > 0) {
                  _ensurePostWorld();
                  const footRad = Math.max(28, prP * 2.45);
                  const pct = odLeft > 0 ? Math.min(1, odLeft / 6) : (charge / 100);
                  ctx.save();
                  ctx.translate(pxP, footY);
                  ctx.scale(1, 0.44);
                  const _fGlow = _getRdGlowTex(odLeft > 0 ? 'gold' : 'cyan');
                  if (_fGlow) { const _fr = footRad * 1.15; ctx.globalAlpha = 0.26; ctx.drawImage(_fGlow, -_fr, -_fr, _fr * 2, _fr * 2); ctx.globalAlpha = 1; }
                  ctx.beginPath();
                  ctx.arc(0, 0, footRad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
                  ctx.strokeStyle = odLeft > 0 ? 'rgba(250, 204, 21, 0.92)' : (charge >= 85 ? 'rgba(251, 191, 36, 0.88)' : 'rgba(56, 189, 248, 0.82)');
                  ctx.lineWidth = odLeft > 0 ? 3.4 : 2.8;
                  ctx.lineCap = 'round';
                  ctx.stroke();
                  ctx.restore();
                }
              }
              // M368-C2: Close-range (<=140px) high-risk elite/charger/exploder pulsing crimson threat ring (batched path)
              if (Array.isArray(state.enemies) && state.enemies.length > 0) {
                const pulseE = 0.55 + 0.45 * Math.sin(nowPost * 0.015);
                let drawnElites = 0;
                for (let i = 0; i < state.enemies.length && drawnElites < 12; i++) {
                  const e = state.enemies[i];
                  if (!e || e.dead || e.hp <= 0) continue;
                  if (!(e.isElite || e.elite || e.isBoss || e.exploder || e.charger || e.type === 'charger' || e.type === 'exploder' || (Number(e.r) || 0) >= 18)) continue;
                  const dxE = (Number(e.x) || 0) - pxP;
                  const dyE = (Number(e.y) || 0) - pyP;
                  if (dxE * dxE + dyE * dyE <= 19600) {
                    if (drawnElites === 0) {
                      _ensurePostWorld();
                      ctx.globalAlpha = 0.62 * pulseE;
                    }
                    const _elTex = _getRdGlowTex('crimson');
                    const radE = Math.max(20, (Number(e.r) || 14) + 10 + pulseE * 4);
                    if (_elTex) ctx.drawImage(_elTex, e.x - radE, e.y - radE, radE * 2, radE * 2);
                    drawnElites++;
                  }
                }
                if (drawnElites > 0) { ctx.globalAlpha = 1; }
              }
              // M6-C2: Non-blocking level-up overdrive shockwave ring burst
              if (nowPost < _lvFlashUntil) {
                const lvFlip = svVfxSprites.levelup_ring_flipbook;
                const hasLvFlip = Boolean(lvFlip && lvFlip.complete && lvFlip.naturalWidth > 0);
                const hasLvStatic = Boolean(svVfxSprites.levelup_ring && svVfxSprites.levelup_ring.complete && svVfxSprites.levelup_ring.naturalWidth > 0);
                if (hasLvFlip || hasLvStatic) {
                  _ensurePostWorld();
                  const t = Math.min(0.9999, Math.max(0, 1 - ((_lvFlashUntil - nowPost) / 650)));
                  const clarityOn = Boolean(state.settings && state.settings.tacticalClarity);
                  ctx.save();
                  if (hasLvFlip) {
                    const fIdx = Math.min(7, (t * 8) | 0);
                    const cw = (lvFlip.naturalWidth / 4) | 0;
                    const ch = (lvFlip.naturalHeight / 2) | 0;
                    const sz = 120 + t * 75;
                    ctx.globalCompositeOperation = 'source-over';
                    ctx.globalAlpha = Math.max(0, (t > 0.75 ? (1 - (t - 0.75) / 0.25) : 1)) * (clarityOn ? 0.24 : 0.36);
                    ctx.drawImage(lvFlip, (fIdx % 4) * cw, ((fIdx / 4) | 0) * ch, cw, ch, pxP - sz * 0.5, pyP - sz * 0.5, sz, sz);
                  } else {
                    const sz = 80 + t * 110;
                    ctx.globalAlpha = Math.max(0, 1 - t) * 0.36;
                    ctx.drawImage(svVfxSprites.levelup_ring, pxP - sz * 0.5, pyP - sz * 0.5, sz, sz);
                  }
                  ctx.restore();
                }
              }
              if (_postWorldOpen) ctx.restore();
            }
          }
        } catch (_) { _reportRdErr(_); }
        return res;
      };
      wrapped.__svClarityWrapped = true;
      window.render = wrapped;
    } catch (_) { _reportRdErr(_); }
  }

  function bindClarityHotkey() {
    if (window.__svClarityHotkeyBound) return;
    window.__svClarityHotkeyBound = true;
    window.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.shiftKey && (e.key === 'c' || e.key === 'C')) {
        const tagS = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tagS === 'input' || tagS === 'textarea' || tagS === 'select') return;
        const stS = (typeof state !== 'undefined' && state) ? state : window.state;
        if (!stS || stS.mode !== 'play' || _rdHasOverlay()) return;
        cycleAllyVfxOpacity();
        e.preventDefault();
        return;
      }
      if (e.key !== 'c' && e.key !== 'C') return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const st = (typeof state !== 'undefined' && state) ? state : window.state;
      if (!st || st.mode !== 'play' || _rdHasOverlay()) return;
      const btn = _getClarityBtn();
      if (btn) {
        btn.click();
        e.preventDefault();
      }
    });
  }

  // M356-C1: Persistent Ally VFX Opacity control (1.0 -> 0.65 -> 0.35) to keep enemy bullets crisp in late game
  const ALLY_OPACITY_KEY = 'sv_ally_vfx_opacity_v1';
  const ALLY_OPACITY_STEPS = [1.0, 0.65, 0.35];
  let allyVfxOpacity = 1.0;
  try {
    const savedOp = parseFloat(localStorage.getItem(ALLY_OPACITY_KEY) || '1');
    if (Number.isFinite(savedOp) && savedOp >= 0.3 && savedOp <= 1.0) allyVfxOpacity = savedOp;
  } catch (_) { _reportRdErr(_); }

  function applyAllyVfxOpacity(val) {
    const clamped = Math.max(0.3, Math.min(1.0, Number(val) || 1.0));
    allyVfxOpacity = Math.round(clamped * 100) / 100;
    try { localStorage.setItem(ALLY_OPACITY_KEY, String(allyVfxOpacity)); } catch (_) { _reportRdErr(_); }
    try {
      const st = (typeof state !== 'undefined' && state) ? state : window.state;
      if (st) {
        st.settings = st.settings || {};
        st.settings.allyVfxOpacity = allyVfxOpacity;
      }
      document.documentElement.style.setProperty('--sv-ally-vfx-opacity', String(allyVfxOpacity));
      const btn = _getClarityBtn();
      if (btn) btn.setAttribute('data-ally-opacity', String(Math.round(allyVfxOpacity * 100)));
    } catch (_) { _reportRdErr(_); }
    return allyVfxOpacity;
  }

  function cycleAllyVfxOpacity() {
    const idx = ALLY_OPACITY_STEPS.findIndex(function (v) { return Math.abs(v - allyVfxOpacity) < 0.05; });
    const next = ALLY_OPACITY_STEPS[(idx + 1) % ALLY_OPACITY_STEPS.length];
    applyAllyVfxOpacity(next);
    try {
      if (typeof showToast === 'function') {
        showToast('👁 友方特效透明度：' + Math.round(next * 100) + '% (Shift+C)');
      }
    } catch (_) { _reportRdErr(_); }
    return next;
  }

  // RT185-C1: Inject mobile-tappable Ally VFX Opacity pill inside #pauseOverlay next to .ps-tac
  function syncPauseOpacityBtn() {
    try {
      const pov = _rdGetEl('pauseOverlay');
      if (!pov || !pov.classList.contains('show')) return;
      const tacBtn = pov.querySelector('.ps-tac');
      if (!tacBtn || !tacBtn.parentElement) return;
      let opBtn = _rdGetEl('svPauseAllyOpacityBtn');
      if (!opBtn) {
        opBtn = document.createElement('button');
        opBtn.type = 'button';
        opBtn.id = 'svPauseAllyOpacityBtn';
        opBtn.className = 'pill-opt';
        opBtn.addEventListener('click', function () {
          cycleAllyVfxOpacity();
          syncPauseOpacityBtn();
        });
        tacBtn.insertAdjacentElement('afterend', opBtn);
      }
      const pct = Math.round(allyVfxOpacity * 100);
      opBtn.textContent = '友方特效:' + pct + '%';
      opBtn.classList.toggle('active', pct < 100);
    } catch (_) { _reportRdErr(_); }
  }

  let _syncingPauseOp = false;
  // RT310-S3 (M660) [红队·减法]: Consolidated 2 pause MutationObservers into 1 guarded observer on #pauseOverlay
  function bindPauseOpacityObserver() {
    // M702 [红队·减法]: Route #pauseOverlay watch through shared window.__svObserveDom (-1 MO)
    const pov = _rdGetEl('pauseOverlay');
    if (pov && typeof window.__svObserveDom === 'function') {
      window.__svObserveDom(pov, { attributes: true, attributeFilter: ['class'] }, function () {
        if (_syncingPauseOp || !pov.classList.contains('show')) return;
        if (_rdGetEl('svPauseAllyOpacityBtn')) return;
        _syncingPauseOp = true;
        try { syncPauseOpacityBtn(); } finally { _syncingPauseOp = false; }
      });
    }
    // RT186-C1: Long-press (420ms) on #svClarityBtn cycles Ally VFX Opacity in combat on mobile without extra HUD clutter
    const cbtn = _getClarityBtn();
    if (cbtn && !cbtn._svLongPressBound) {
      cbtn._svLongPressBound = true;
      let lpTimer = null;
      let lpFired = false;
      cbtn.addEventListener('pointerdown', function () {
        lpFired = false;
        clearTimeout(lpTimer);
        lpTimer = setTimeout(function () {
          lpFired = true;
          cycleAllyVfxOpacity();
        }, 420);
      }, { passive: true });
      const clearLp = function () { clearTimeout(lpTimer); };
      cbtn.addEventListener('pointerup', clearLp, { passive: true });
      cbtn.addEventListener('pointercancel', clearLp, { passive: true });
      cbtn.addEventListener('pointerleave', clearLp, { passive: true });
      cbtn.addEventListener('click', function (ev) {
        if (lpFired) {
          lpFired = false;
          ev.stopImmediatePropagation();
          ev.preventDefault();
        }
      }, true);
    }
  }

  function init() {
    injectStyle();
    injectToggle();
    patchRenderForEnemyBulletContrast();
    bindClarityHotkey();
    applyAllyVfxOpacity(allyVfxOpacity);
    bindPauseOpacityObserver();
    mountLowHpVignette();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // M397-C2: Low-HP (<30% HP) Non-Blocking Breathing Edge Vignette (attenuated in ecoMode)
  let lowHpVigEl = null;
  let lowHpTestUntil = 0;
  let bossOutlineTestUntil = 0;
  let hazardOutlineTestUntil = 0;
  const HAZARD_DASH_PATTERN = [6, 4];
  let bossTelegraphTestUntil = 0;
  const TELEGRAPH_AXIS_DASH = [10, 6];
  let dashReadyGlowUntil = 0;
  let homingTrailTestUntil = 0;
  let chestRingTestUntil = 0;
  const HOMING_TRAIL_DASH = [3, 4];
  let prevDashCd = 0;
  let playerCoreTestUntil = 0;
  function mountLowHpVignette() {
    if (lowHpVigEl || !document.body) return;
    _svCss('#svLowHpVignette{position:fixed;inset:0;pointer-events:none;z-index:92;display:none;box-shadow:inset 0 0 64px 16px rgba(225,29,72,0.52);transition:opacity 0.25s ease;}@keyframes svLowHpBreath{0%,100%{opacity:0.42;}50%{opacity:0.88;}}#svLowHpVignette.active{display:block;animation:svLowHpBreath 1.15s ease-in-out infinite;}#svLowHpVignette.eco{box-shadow:inset 0 0 36px 8px rgba(225,29,72,0.28);animation:none;opacity:0.55;}body.sv-clarity-on #eventBanner,body.sv-clarity-on .event-banner{border-color:#fde047!important;box-shadow:0 0 12px rgba(250,204,21,0.55)!important;color:#fef9c3!important;}');
    lowHpVigEl = document.createElement('div');
    lowHpVigEl.id = 'svLowHpVignette';
    lowHpVigEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(lowHpVigEl);
    // M674 [红队·减法]: lowHpVigEl watcher folded into unified readability loop (-1 setInterval)
  }

  window.SurvivorModules = window.SurvivorModules || {};

  // M449-C1: Angular de-clustering for offscreen indicators (merges same-label arrows within 14 deg into "精英 ×N")
  window.__svClusterOffscreen = function (list, W, H) {
    if (!Array.isArray(list) || list.length === 0) return list || [];
    let minSy = (W <= 560 && H > W) ? 124 : ((H <= 440 && W > H) ? 78 : 0);
    if (W <= 560 && H > W) {
      const _mgBar = _rdGetEl('svMicroGoalBar');
      if (_mgBar && _mgBar.style.display !== 'none' && _mgBar.offsetHeight > 4) {
        const _mgR = (window.__svHudRectCache && typeof window.__svHudRectCache.get === 'function') ? window.__svHudRectCache.get(_mgBar) : { bottom: (_mgBar.offsetTop || 108) + (_mgBar.offsetHeight || 24) };
        const _mgBot = (_mgR && _mgR.bottom > 100) ? _mgR.bottom : 134;
        minSy = Math.max(minSy, Math.ceil(_mgBot + 22));
      }
    }
    const THRESH = 0.244; // ~14 degrees
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const ang = Math.atan2(item.sy - H * 0.5, item.sx - W * 0.5);
      let merged = false;
      if (item.label === '精英' || item.label === '装备' || item.label === 'Elite' || item.label === 'Gear') {
        for (let j = 0; j < out.length; j++) {
          const g = out[j];
          if (g._baseLabel !== item.label) continue;
          let da = Math.abs(ang - g._ang);
          if (da > Math.PI) da = Math.PI * 2 - da;
          if (da <= THRESH) {
            g._cnt++;
            g.label = g._baseLabel + ' ×' + g._cnt;
            g.prio = Math.max(g.prio, item.prio);
            merged = true;
            break;
          }
        }
      }
      if (!merged) {
        let safeSy = (minSy > 0 && item.sy < minSy) ? minSy : item.sy;
        const safeSx = (H <= 440 && W > H && item.sx < 136 && safeSy > 56 && safeSy < 204) ? 136 : item.sx;
        // R428 BP-R428-1 [红队·减法]: Portrait left-rail exclusion zone around #svBuildHudBtn & #svClarityBtn (prevents clipped 'Gear'/'Elite' text peeking behind Build button)
        if (W <= 560 && H > W && safeSx < 136) {
          const dockTopGuard = H - 372;
          const dockBotGuard = H - 198;
          if (safeSy >= dockTopGuard && safeSy <= dockBotGuard) {
            safeSy = (safeSy < H - 284) ? Math.max(minSy + 12, dockTopGuard - 10) : Math.min(H - 170, dockBotGuard + 10);
          }
        }
        out.push({ x: item.x, y: item.y, sx: safeSx, sy: safeSy, color: item.color, label: item.label, prio: item.prio, _baseLabel: item.label, _ang: ang, _cnt: 1 });
      }
    }
    return out;
  };

  window.SurvivorModules.readability = { get offscreenEliteClusterReady() { return !!(window.__svReadability); }, get playerHitboxCoreGlowReady() { return !!(window.__svReadability); },
    syncPlayerHitboxCoreGlow: function (opts) {
      try {
        const o = opts && typeof opts === 'object' ? opts : {};
        const clarityOn = Boolean(o.clarityOn);
        const bullets = Math.max(0, Number(o.bulletCount || 0));
        const active = clarityOn || bullets >= 40 || Boolean(o.forcePreview);
        let core = _rdGetEl('svPlayerHitboxCoreGlow');
        if (!core) {
          core = document.createElement('div');
          core.id = 'svPlayerHitboxCoreGlow';
          core.setAttribute('data-readonly', 'true');
          core.style.cssText = 'position:fixed;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid #ffffff;box-shadow:0 0 10px rgba(56,189,248,0.92),inset 0 0 4px #38bdf8;pointer-events:none;z-index:21;opacity:0;transition:opacity 0.14s ease;';
          document.body.appendChild(core);
        }
        core.dataset.clarityBoost = clarityOn ? '1' : '0';
        core.style.opacity = active ? (clarityOn ? '0.95' : '0.72') : '0';
        return { active: active, clarityBoost: clarityOn, pointerEvents: 'none' };
      } catch (_) { return { active: false, clarityBoost: false, pointerEvents: 'none' }; }
    }, get pickupContrastBeaconReady() { return !!(window.__svReadability); }, syncPickupBeaconHighlight: function (active, clarityOn) {
      try {
        const boost = Boolean(clarityOn || document.body.classList.contains('clarity-on'));
        let el = _rdGetEl('svPickupContrastBeacon');
        if (!active) {
          if (el) el.style.opacity = '0';
          return { active: false, clarityBoost: boost, pointerEvents: 'none' };
        }
        if (!el) {
          el = document.createElement('div');
          el.id = 'svPickupContrastBeacon';
          el.setAttribute('data-readonly', 'true');
          el.style.cssText = 'position:fixed;right:14px;bottom:104px;pointer-events:none;z-index:24;padding:3px 9px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(52,211,153,0.82);color:#a7f3d0;font:700 11px/1.3 system-ui,sans-serif;white-space:nowrap;opacity:0;transition:opacity 0.16s ease;';
          document.body.appendChild(el);
        }
        el.style.borderColor = boost ? 'rgba(110,243,197,0.98)' : 'rgba(52,211,153,0.75)';
        el.style.boxShadow = boost ? '0 0 14px rgba(52,211,153,0.55)' : '0 0 8px rgba(52,211,153,0.28)';
        el.dataset.clarityBoost = boost ? '1' : '0';
        el.textContent = (window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') ? '🧲 Magnet / Supply Ready' : '🧲 场上有磁铁/补给';
        el.style.opacity = '1';
        return { active: true, clarityBoost: boost, pointerEvents: 'none' };
      } catch (_) { return { active: false, pointerEvents: 'none' }; }
    }, get bossLaserEdgeWarnReady() { return !!(window.__svReadability); }, triggerBossLaserEdgeWarning: function (side, clarityOn) {
      try {
        const edge = (side === 'left' || side === 'right' || side === 'bottom') ? side : 'top';
        const boost = Boolean(clarityOn || document.body.classList.contains('clarity-on'));
        let el = _rdGetEl('svBossLaserEdgeWarn');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svBossLaserEdgeWarn';
          el.setAttribute('data-readonly', 'true');
          el.style.cssText = 'position:fixed;pointer-events:none;z-index:24;opacity:0;transition:opacity 0.14s ease;';
          document.body.appendChild(el);
        }
        const thick = boost ? '6px' : '4px';
        const col = boost ? 'rgba(248,113,113,0.92)' : 'rgba(248,113,113,0.68)';
        el.style.left = edge === 'right' ? 'auto' : '0';
        el.style.right = edge === 'left' ? 'auto' : '0';
        el.style.top = edge === 'bottom' ? 'auto' : '0';
        el.style.bottom = edge === 'top' ? 'auto' : '0';
        el.style.width = (edge === 'left' || edge === 'right') ? thick : '100%';
        el.style.height = (edge === 'top' || edge === 'bottom') ? thick : '100%';
        el.style.background = col;
        el.style.boxShadow = '0 0 18px ' + col;
        el.dataset.edge = edge;
        el.dataset.clarityBoost = boost ? '1' : '0';
        el.style.opacity = '1';
        clearTimeout(window.__svBossLaserEdgeTimer);
        window.__svBossLaserEdgeTimer = setTimeout(function () {
          try { el.style.opacity = '0'; } catch (_) { _reportRdErr(_); }
        }, 900);
        return { triggered: true, edge: edge, durationMs: 900, clarityBoost: boost, pointerEvents: 'none' };
      } catch (_) { return { triggered: false }; }
    }, get sniperLaserAimAxisReady() { return !!(window.__svReadability); }, triggerSniperAimAxis: function (angleDeg) {
    try {
      const deg = Number.isFinite(Number(angleDeg)) ? Number(angleDeg) : 0;
      let axis = _rdGetEl('svSniperAimAxis');
      if (!axis) {
        axis = document.createElement('div');
        axis.id = 'svSniperAimAxis';
        axis.style.cssText = 'position:fixed;left:50%;top:50%;width:min(76vw,520px);height:0;border-top:2px dashed rgba(248,113,113,0.62);pointer-events:none;z-index:8400;transform-origin:center center;opacity:0;transition:opacity 0.08s ease;';
        document.body.appendChild(axis);
      }
      axis.style.transform = 'translate(-50%,-50%) rotate(' + deg + 'deg)';
      axis.style.opacity = '0.62';
      axis.dataset.angle = String(deg);
      clearTimeout(window.__svSniperAimAxisTimer);
      window.__svSniperAimAxisTimer = setTimeout(function () {
        try { axis.style.opacity = '0'; } catch (_) { _reportRdErr(_); }
      }, 600);
      return true;
    } catch (_) { return false; }
  }, get landscapeOffscreenTopGuardReady() { return !!(window.__svReadability); }, get portraitOffscreenTopGuardReady() { return !!(window.__svReadability); }, get landscapeLeftHudGuardReady() { return !!(window.__svReadability); }, ready: true, get gearBeamReady() { return !!(window.__svReadability); }, bossHitboxCue: true, get gearBeaconReady() { return !!(window.__svReadability); }, get portraitTopHudGuardReady() { return !!(window.__svReadability); }, get hotkeyCReady() { return !!(window.__svReadability); }, get clarityFlashTipReady() { return !!(window.__svReadability); }, get clarityBtnStateSyncReady() { return !!(window.__svReadability); }, get clarityActiveGlowReady() { return !!(window.__svReadability); }, get bossClarityHintDotReady() { return !!(window.__svReadability); }, get clarityHighDensityGlowReady() { return !!(window.__svReadability); }, get claritySuggestPulseReady() { return !!(window.__svReadability); }, get clarityBossActiveLabelReady() { return !!(window.__svReadability); }, get clarityLowHpGuardCueReady() { return !!(window.__svReadability); }, get clarityOverdriveSyncTagReady() { return !!(window.__svReadability); }, get clarityEcoCompactLabelReady() { return !!(window.__svReadability); }, get clarityActiveAriaStateReady() { return !!(window.__svReadability); }, get clarityHighHordeEyeCareReady() { return !!(window.__svReadability); }, get clarity150BulletSuggestReady() { return !!(window.__svReadability); }, get clarityDualDensityGuardReady() { return !!(window.__svReadability); }, get clarityLowHpBulletGuardReady() { return !!(window.__svReadability); }, get mobileCompactHotkeyCleanReady() { return !!(window.__svReadability); }, get clarityBossBulletSuggestReady() { return !!(window.__svReadability); }, get clarityExtremeHordeDenoiseReady() { return !!(window.__svReadability); }, get clarityBtnOverflowGuardReady() { return !!(window.__svReadability); }, get clarityHudSafeOffsetReady() { return !!(window.__svReadability); }, get clarityTutDualRafReady() { return !!(window.__svReadability); }, get clarityActiveAttrReady() { return !!(window.__svReadability); }, get clarityDensityTierAttrReady() { return !!(window.__svReadability); }, get clarityBuildSyncGuardReady() { return !!(window.__svReadability); }, get clarityEcoModeAttrReady() { return !!(window.__svReadability); }, get clarityBossGuardAttrReady() { return !!(window.__svReadability); }, get clarityLowHpAttrReady() { return !!(window.__svReadability); }, get clarityCrisisBulletAttrReady() { return !!(window.__svReadability); }, get diegeticGrazeRingReady() { return !!(window.__svReadability); }, get nearBulletDangerArcReady() { return !!(window.__svReadability); }, get eliteNearPulseRingReady() { return !!(window.__svReadability); }, get allyVfxOpacityReady() { return !!(window.__svReadability); }, get allyVfxCanvasWiredReady() { return !!(window.__svReadability); }, get pauseOpacityToggleReady() { return !!(window.__svReadability); }, get pauseOpacityPersistReady() { return !!(window.__svReadability); }, get clarityLongPressOpacityReady() { return !!(window.__svReadability); }, get lowHpEdgeVignetteReady() { return !!(window.__svReadability); }, get bossHighContrastOutlineReady() { return !!(window.__svReadability); }, get playerCoreWhiteDotReady() { return !!(window.__svReadability); }, get eliteBannerClaritySyncReady() { return !!(window.__svReadability); }, get eliteBulletWhiteCoreClarityReady() { return !!(window.__svReadability); }, get hazardDashedOutlineReady() { return !!(window.__svReadability); }, get bossTelegraphAxisReady() { return !!(window.__svReadability); }, get dashReadyFootGlowReady() { return !!(window.__svReadability); }, get homingMissileTrailReady() { return !!(window.__svReadability); }, get clarityChestPulseRingReady() { return !!(window.__svReadability); }, triggerTestChestPulseRing: function () { chestRingTestUntil = performance.now() + 3000; }, triggerTestHomingTrail: function () { homingTrailTestUntil = performance.now() + 3000; }, triggerTestDashReadyGlow: function () { dashReadyGlowUntil = performance.now() + 2600; }, triggerTestBossTelegraphAxis: function () { bossTelegraphTestUntil = performance.now() + 3000; }, triggerTestHazardOutline: function () { hazardOutlineTestUntil = performance.now() + 3000; }, triggerTestPlayerCoreDot: function () { playerCoreTestUntil = performance.now() + 3000; }, triggerTestBossOutline: function () { bossOutlineTestUntil = performance.now() + 3000; }, triggerTestLowHpVignette: function () { lowHpTestUntil = Date.now() + 3000; if (lowHpVigEl) lowHpVigEl.classList.add('active'); }, syncPauseOpacityBtn: syncPauseOpacityBtn, setAllyVfxOpacity: applyAllyVfxOpacity, getAllyVfxOpacity: function () { return allyVfxOpacity; }, cycleAllyVfxOpacity: cycleAllyVfxOpacity, vfx: svVfxSprites };

  // R495 [红队·减法]: Shared clarity-state check + unified top readability pill factory (dedups M600/M631, enforces 360px zero-overflow & banner router)
  function _isClarityOn() {
    const btn = _getClarityBtn();
    return Boolean(btn && (btn.getAttribute('aria-pressed') === 'true' || /:开|:ON/i.test(btn.textContent || '')));
  }
  const _rdTopPillTimers = Object.create(null);
  function _showTopRdPill(cfg) {
    let pill = _rdGetEl(cfg.id);
    if (!pill) {
      pill = document.createElement('div');
      pill.id = cfg.id;
      pill.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:' + cfg.z + ';max-width:min(92vw,336px);padding:4px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid ' + cfg.border + ';color:' + cfg.color + ';font:700 12px/1.3 system-ui,sans-serif;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 12px rgba(2,6,23,0.42);transition:opacity 0.2s ease;';
      if (window.__svMountHudBanner) window.__svMountHudBanner(pill); else document.body.appendChild(pill);
    }
    pill.textContent = cfg.text;
    pill.style.display = 'block';
    pill.style.opacity = '1';
    clearTimeout(_rdTopPillTimers[cfg.id]);
    _rdTopPillTimers[cfg.id] = setTimeout(function () {
      try { if (pill) { pill.style.opacity = '0'; setTimeout(function () { if (pill) pill.style.display = 'none'; }, 200); } } catch (_) { _reportRdErr(_); }
    }, cfg.ms || 1200);
    return pill;
  }

  // M600: Extreme bullet density (>220 enemy projectiles) one-time 1.5s non-blocking clarity mode [C] hint pill (mutually exclusive with #tutCard & overlays)
  try {
    let m600ShownRunId = -1;
    function isTutOrOverlayVisibleM600() {
      const tut = _rdGetEl('tutCard');
      if (tut && getComputedStyle(tut).display !== 'none' && getComputedStyle(tut).visibility !== 'hidden') return true;
      return _rdHasOverlay();
    }
    function triggerDenseBulletClarityHint(forceCount) {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const runId = Number(st.runId || st.startTime || 1);
        const isForce = typeof forceCount === 'number';
        if (!isForce && m600ShownRunId === runId) return { shown: false, reason: 'already_shown' };
        if (isTutOrOverlayVisibleM600()) return { shown: false, suppressed: true, reason: 'tut_or_overlay' };
        const clarityOn = _isClarityOn();
        if (!isForce && clarityOn) return { shown: false, reason: 'already_on' };
        const bullets = st.eBullets || st.enemyBullets || [];
        const cnt = isForce ? forceCount : (Array.isArray(bullets) ? bullets.length : 0);
        if (cnt <= 220) return { shown: false, reason: 'below_threshold', count: cnt };
        m600ShownRunId = runId;
        _showTopRdPill({ id: 'svM600ClarityDensePill', z: 8450, border: 'rgba(56,189,248,0.68)', color: '#bae6fd', ms: 1500, text: _rdIsEn() ? ('👁 Dense Bullets (' + cnt + '+) · Try Clarity [C]') : ('👁 弹幕密集（' + cnt + '+）· 建议开启「弹幕清晰 [C]」降噪') });
        return { shown: true, count: cnt };
      } catch (_) { return { shown: false }; }
    }
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.denseBulletClarityHintReady = true;
      window.SurvivorModules.readability.triggerDenseBulletClarityHint = triggerDenseBulletClarityHint;
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.denseBulletClarityHintReady = true;
    window.__svReadability.triggerDenseBulletClarityHint = triggerDenseBulletClarityHint;

  } catch (_) { _reportRdErr(_); }

  // M609: Boss charge/laser lock translucent escape safe-arc near player (zero hitbox occlusion, synced with clarity mode)
  try {
    let m609HideTimer = null;
    function triggerBossEscapeSafeArc(angleDeg) {
      try {
        const deg = Number.isFinite(Number(angleDeg)) ? Math.round(Number(angleDeg)) : 90;
        const clarityOn = _isClarityOn();
        let arc = _rdGetEl('svM609BossSafeArc');
        if (!arc) {
          arc = document.createElement('div');
          arc.id = 'svM609BossSafeArc';
          arc.style.cssText = 'position:fixed;left:50%;top:50%;width:92px;height:92px;border-radius:50%;border:3px solid transparent;border-top-color:rgba(110,243,197,0.82);pointer-events:none;z-index:8410;opacity:0;transition:opacity 0.12s ease;box-sizing:border-box;';
          document.body.appendChild(arc);
        }
        arc.style.borderTopColor = clarityOn ? 'rgba(56,189,248,0.95)' : 'rgba(110,243,197,0.82)';
        arc.style.transform = 'translate(-50%,-50%) rotate(' + deg + 'deg)';
        arc.style.opacity = '1';
        arc.dataset.angle = String(deg);
        clearTimeout(m609HideTimer);
        m609HideTimer = setTimeout(function () {
          try { if (arc) arc.style.opacity = '0'; } catch (_) { _reportRdErr(_); }
        }, 650);
        return { shown: true, angle: deg, clarityEnhanced: clarityOn };
      } catch (_) { return { shown: false }; }
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.bossEscapeSafeArcReady = true;
    window.__svReadability.triggerBossEscapeSafeArc = triggerBossEscapeSafeArc;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.bossEscapeSafeArcReady = true;
      window.SurvivorModules.readability.triggerBossEscapeSafeArc = triggerBossEscapeSafeArc;
    }
  } catch (_) { _reportRdErr(_); }

  // R402 [红队·减法]: Consolidated duplicate amber low-HP vignette (z-index 8380) into single #svLowHpVignette (z-index 92)
  try {
    function updateLowHpAmberPulse(hpRatioOverride) {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const p = st && st.player;
        const maxHpVal = p ? Number((p.stats && p.stats.maxHp) || p.maxHp || 0) : 0;
        const ratio = Number.isFinite(Number(hpRatioOverride))
          ? Number(hpRatioOverride)
          : (maxHpVal > 0 ? (Number(p.hp) / maxHpVal) : 1);
        const tut = _rdGetEl('tutCard');
        const tutVis = tut && getComputedStyle(tut).display !== 'none' && getComputedStyle(tut).visibility !== 'hidden';
        const hasOv = _rdHasOverlay();
        const active = ratio > 0 && ratio < 0.30 && !tutVis && !hasOv;
        if (!active) {
          if (lowHpVigEl && lowHpTestUntil <= Date.now()) lowHpVigEl.classList.remove('active');
          return { active: false, ratio: Number(ratio.toFixed(3)), suppressed: Boolean(tutVis || hasOv) };
        }
        const clarityBtn = _getClarityBtn();
        const clarityOn = Boolean(clarityBtn && (clarityBtn.getAttribute('aria-pressed') === 'true' || (clarityBtn.textContent || '').includes(':开')));
        if (!lowHpVigEl) mountLowHpVignette();
        if (lowHpVigEl) {
          lowHpVigEl.classList.add('active');
          lowHpVigEl.classList.toggle('eco', Boolean(st && st.ecoMode));
        }
        return { active: true, ratio: Number(ratio.toFixed(3)), clarityToned: clarityOn };
      } catch (_) { return { active: false }; }
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.lowHpAmberPulseReady = true;
    window.__svReadability.updateLowHpAmberPulse = updateLowHpAmberPulse;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.lowHpAmberPulseReady = true;
      window.SurvivorModules.readability.updateLowHpAmberPulse = updateLowHpAmberPulse;
    }
    // M665 [红队·减法]: Consolidated M600 dense-bullet & M620 low-HP watchers into 1 shared 450ms interval
    if (!window.__svRT296CLowHpWatchInit) {
      window.__svRT296CLowHpWatchInit = true;
      window.__svM600DenseWatchInit = true;
      let _rdTick = 0;
      // M701 [红队·减法]: Export readability/low-HP watcher into unified combat-feel clock (-1 setInterval)
      window.__svReadabilityTick = function () {
        try {
          const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
          if (typeof window.__svSyncClarityTick === 'function') window.__svSyncClarityTick();
          if (lowHpVigEl) {
            const ovOp = _rdHasOverlay();
            const testOn = lowHpTestUntil > Date.now();
            const _mHpV = (st && st.player) ? Number((st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 0) : 0;
            const isLowV = Boolean(st && st.mode === 'play' && _mHpV > 0 && (Number(st.player.hp) / _mHpV) < 0.30);
            lowHpVigEl.classList.toggle('active', Boolean((testOn || isLowV) && !ovOp));
            lowHpVigEl.classList.toggle('eco', Boolean((testOn || isLowV) && !ovOp && st && st.ecoMode));
          }
          if (!st || st.mode !== 'play' || st.paused) {
            if (lowHpVigEl && lowHpTestUntil <= Date.now()) lowHpVigEl.classList.remove('active');
            return;
          }
          updateLowHpAmberPulse();
          if ((++_rdTick & 1) === 0 && window.__svReadability && window.__svReadability.triggerDenseBulletClarityHint) {
            window.__svReadability.triggerDenseBulletClarityHint();
          }
        } catch (_) { _reportRdErr(_); }
      };
    }
  } catch (_) { _reportRdErr(_); }


  // M631: Clarity-mode toggle 1.1s lightweight top feedback pill (mutex with #tutCard & overlays)
  try {
    function triggerClarityTogglePill(enabledOverride) {
      try {
        const tut = _rdGetEl('tutCard');
        const tutVis = tut && getComputedStyle(tut).display !== 'none' && getComputedStyle(tut).visibility !== 'hidden';
        const hasOv = _rdHasOverlay();
        if (tutVis || hasOv) return { shown: false, suppressed: true };
        const isOn = typeof enabledOverride === 'boolean' ? enabledOverride : _isClarityOn();
        _showTopRdPill({ id: 'svM631ClarityTogglePill', z: 8458, border: 'rgba(56,189,248,0.72)', color: '#e0f2fe', ms: 1100, text: _rdIsEn() ? (isOn ? '👁 Clarity ON · High-contrast danger lanes' : '👁 Standard VFX restored') : (isOn ? '👁 弹幕清晰已开启 · 高亮危险弹道' : '👁 已恢复标准视觉') });
        return { shown: true, enabled: isOn, durationMs: 1100 };
      } catch (_) { return { shown: false }; }
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.clarityTogglePillReady = true;
    window.__svReadability.triggerClarityTogglePill = triggerClarityTogglePill;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.clarityTogglePillReady = true;
      window.SurvivorModules.readability.triggerClarityTogglePill = triggerClarityTogglePill;
    }
    if (!window.__svM631ClarityClickBound && typeof document !== 'undefined') {
      window.__svM631ClarityClickBound = true;
      document.addEventListener('click', function (ev) {
        try {
          if (ev && ev.target && ev.target.closest && ev.target.closest('#svClarityBtn')) {
            setTimeout(function () { triggerClarityTogglePill(); }, 40);
          }
        } catch (_) { _reportRdErr(_); }
      }, true);
    }
  } catch (_) { _reportRdErr(_); }



  // RT304-B (M637): Clarity Mode Boss high-risk projectile outer-edge contrast style helper (zero horde reduction)
  try {
    function getBossDangerRingStyle(clarityOverride) {
      try {
        const btn = _getClarityBtn();
        const clarityOn = typeof clarityOverride === 'boolean'
          ? clarityOverride
          : Boolean(btn && (btn.getAttribute('aria-pressed') === 'true' || (btn.textContent || '').includes(':开')));
        return {
          clarityOn: clarityOn,
          ringStroke: clarityOn ? 'rgba(255,245,157,0.92)' : 'rgba(251,113,133,0.72)',
          outerHalo: clarityOn ? 'rgba(244,63,94,0.88)' : 'rgba(244,63,94,0.45)',
          lineWidth: clarityOn ? 2.6 : 1.6,
          hordeDensityUntouched: true,
          readOnly: true
        };
      } catch (_) { return { clarityOn: false, ringStroke: 'rgba(251,113,133,0.72)', lineWidth: 1.6, hordeDensityUntouched: true, readOnly: true }; }
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.bossDangerRingContrastReady = true;
    window.__svReadability.getBossDangerRingStyle = getBossDangerRingStyle;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.bossDangerRingContrastReady = true;
      window.SurvivorModules.readability.getBossDangerRingStyle = getBossDangerRingStyle;
    }
  } catch (_) { _reportRdErr(_); }


  // M658 [蓝队·加法]: Zero-DOM Clarity Mode high-contrast enemy-bullet separation profile (zero horde reduction)
  try {
    function getBulletClarityProfile(clarityOverride) {
      const btn = _getClarityBtn();
      const clarityOn = typeof clarityOverride === 'boolean'
        ? clarityOverride
        : Boolean(btn && (btn.getAttribute('aria-pressed') === 'true' || (btn.textContent || '').includes(':开')));
      return {
        clarityOn: clarityOn,
        enemyOutlinePx: clarityOn ? 2.2 : 1.0,
        enemyCoreBoost: clarityOn ? 1.25 : 1.0,
        allyVfxAlphaCap: clarityOn ? 0.42 : 0.85,
        hordeDensityUntouched: true,
        zeroDom: true
      };
    }
    window.__svReadability = window.__svReadability || {};
    window.__svReadability.bulletClarityProfileReady = true;
    window.__svReadability.getBulletClarityProfile = getBulletClarityProfile;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.bulletClarityProfileReady = true;
      window.SurvivorModules.readability.getBulletClarityProfile = getBulletClarityProfile;
    }
  } catch (_) { _reportRdErr(_); }

  // R477 Pillar 5: Interactive Ally VFX Opacity Slider (#svAllyVfxSlider, 15%-100%, >=44px row, ZH/EN localized)
  (function initAllyVfxSliderR477() {
    const KEY = 'sv_ally_vfx_alpha_v1';
    try {
      const saved = parseFloat(localStorage.getItem(KEY) || '');
      if (Number.isFinite(saved) && saved >= 0.15 && saved <= 1.0) {
        if (typeof window.__svSetAllyVfxAlpha === 'function') window.__svSetAllyVfxAlpha(saved);
        else window.__svAllyVfxAlpha = saved;
      }
    } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('sv_readability', e); }
    function mountSlider() {
      const pausePanel = _rdQs('#pauseOverlay .panel');
      if (!pausePanel || document.getElementById('svAllyVfxSlider')) return;
      const isEn = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
      const curPct = Math.round((Number(window.__svAllyVfxAlpha != null ? window.__svAllyVfxAlpha : 0.72)) * 100);
      const row = document.createElement('div');
      row.id = 'svAllyVfxSliderRow';
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:6px 10px;margin:6px 0;border-radius:12px;background:rgba(26,16,51,0.72);border:2px solid #1A1033;color:#F5F3FF;font:700 12px/1.2 system-ui,sans-serif;box-sizing:border-box;max-width:100%;';
      row.innerHTML =
        '<label for="svAllyVfxSlider" id="svAllyVfxSliderLbl" style="white-space:nowrap;">' + (isEn ? 'Ally VFX Opacity' : '我方特效透明度') + '</label>' +
        '<input type="range" id="svAllyVfxSlider" min="15" max="100" step="5" value="' + curPct + '" style="flex:1 1 auto;min-height:32px;accent-color:#FFCA28;cursor:pointer;" />' +
        '<span id="svAllyVfxSliderVal" style="min-width:36px;text-align:right;font-variant-numeric:tabular-nums;color:#FFE066;">' + curPct + '%</span>';
      const anchor = document.getElementById('btnResume') || pausePanel.lastElementChild;
      if (anchor && anchor.parentNode === pausePanel) pausePanel.insertBefore(row, anchor);
      else pausePanel.appendChild(row);
      const inp = document.getElementById('svAllyVfxSlider');
      const valEl = document.getElementById('svAllyVfxSliderVal');
      if (inp) {
        inp.addEventListener('input', function () {
          const pct = Math.max(15, Math.min(100, Number(inp.value) || 72));
          const a = pct / 100;
          if (typeof window.__svSetAllyVfxAlpha === 'function') window.__svSetAllyVfxAlpha(a);
          else window.__svAllyVfxAlpha = a;
          if (valEl) valEl.textContent = pct + '%';
          try { localStorage.setItem(KEY, String(a)); } catch (e2) { if (typeof console !== 'undefined' && console.debug) console.debug('sv_readability', e2); }
        });
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountSlider, { once: true });
    else mountSlider();
  })();
})();
