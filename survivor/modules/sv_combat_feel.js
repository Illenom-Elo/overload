/**
 * Overload Survivor Mode — M19-C1 + M22-C2 Notch Safe-Area, Landscape Dash Guard & Hit Vignette (sv_combat_feel.js)
 *  - Applies env(safe-area-inset-*) guards to .mobile-actions & edge HUD controls (never shifts #btnDash over sibling pills)
 *  - Adds tactile cyan ring on #btnDash and safe-area edge clearance on landscape screens
 *  - Triggers a crisp, non-blocking 220ms crimson edge vignette when player HP drops in combat
 *    (automatically suppressed in EcoMode to keep idle/low-flash comfortable)
 */
(function () {
  function _cfIsEn() { return Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en'); }
  'use strict';
  // R432 BP-R432-P2 (P2-2): Non-render key catch telemetry (eliminates silent-catch fake-green blind spots)
  function _reportModErr(mod, tag, err) {
    try {
      const msg = (err && err.message) ? err.message : String(err);
      const key = mod + '|' + tag + '|' + msg;
      if (window.__svLastModuleError !== key) {
        window.__svLastModuleError = key;
        window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
      }
    } catch (_) { return; }
  }
  let _cfErrTs = 0;
  function _reportCfErr(err) {
    try {
      const now = Date.now();
      if (now - _cfErrTs < 400) return;
      _cfErrTs = now;
      _reportModErr('sv_combat_feel', 'catch', err);
    } catch (_) { return; }
  }

  // R394 [蓝队·同步减法] BP-R393-3: Unified connected-node DOM cache eliminating 15 raw getElementById calls
  const _cfElC = Object.create(null);
  // R405 [红队·减法] BP-R405-2: Pre-baked 128x128 offscreen feathered radial bloom cache (replaces all 13 flat rings)
  const _cfBloomCache = Object.create(null);
  const _CF_BLOOM_PAL = {
    gold: ['rgba(255,244,196,0.92)','rgba(253,224,71,0.52)','rgba(245,158,11,0.16)'], cyan: ['rgba(224,248,255,0.90)','rgba(56,189,248,0.50)','rgba(14,165,233,0.14)'],
    mint: ['rgba(220,255,244,0.88)','rgba(110,243,197,0.48)','rgba(16,185,129,0.14)'], crimson: ['rgba(255,220,232,0.88)','rgba(251,113,133,0.48)','rgba(225,29,72,0.14)'],
    violet: ['rgba(243,232,255,0.88)','rgba(192,132,252,0.48)','rgba(124,58,237,0.14)'], silver: ['rgba(240,249,255,0.90)','rgba(125,211,252,0.46)','rgba(56,189,248,0.12)'],
  };
  function _cfBloomKindForColor(col) {
    const s = String(col || '').toLowerCase();
    return /f43|fb7|ff6|e11|ef4|red/.test(s) ? 'crimson' : /c08|a85|8b5|a78|violet/.test(s) ? 'violet' : /6ef|34d|10b|22c|mint/.test(s) ? 'mint' : /fde|ffd|f59|facc|gold/.test(s) ? 'gold' : s.includes('7dd') ? 'silver' : 'cyan';
  }
  function _getCfBloomTex(kind) {
    const k = _CF_BLOOM_PAL[kind] ? kind : 'cyan';
    if (_cfBloomCache[k]) return _cfBloomCache[k];
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    if (g) { const p = _CF_BLOOM_PAL[k], rg = g.createRadialGradient(64, 64, 4, 64, 64, 62); rg.addColorStop(0, p[0]); rg.addColorStop(0.28, p[1]); rg.addColorStop(0.68, p[2]); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); }
    _cfBloomCache[k] = c; if (typeof window !== 'undefined' && !window.__svCfBloomTex) window.__svCfBloomTex = c; return c;
  }
  _getCfBloomTex('gold');
  // R467 BP-R467-RED-1 [红队·减法]: Shared <=12 LRU offscreen radial edge-glow texture helper (0 live per-frame createRadialGradient)
  function _cfGetCachedEdgeTex(key, innerRatio, midStop, col0, colMid, colOuter) {
    if (typeof document === 'undefined') return null;
    const cache = window.__svCfEdgeTexPool || (window.__svCfEdgeTexPool = Object.create(null));
    if (cache[key]) return cache[key];
    const keys = Object.keys(cache);
    if (keys.length >= 12) { delete cache[keys[0]]; }
    const tex = document.createElement('canvas');
    tex.width = 128; tex.height = 128;
    const g = tex.getContext('2d');
    if (g) {
      const gr = g.createRadialGradient(64, 64, 90.5 * innerRatio, 64, 64, 90.5);
      gr.addColorStop(0, col0);
      if (colMid != null && midStop != null) gr.addColorStop(midStop, colMid);
      gr.addColorStop(1, colOuter);
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    }
    cache[key] = tex;
    return tex;
  }
  function _cfGetRect(el) {
    if (!el) return null;
    if (window.__svHudRectCache && typeof window.__svHudRectCache.get === 'function') {
      return window.__svHudRectCache.get(el);
    }
    return el.getBoundingClientRect();
  }
  function _cfGetEl(id) { const c = _cfElC[id]; if (c && c.isConnected) return c; const e = document.getElementById(id); return (e && e.isConnected) ? (_cfElC[id] = e) : e; }
  let _cfCanvasCache = null;
  const _CF_OV_IDS = ['startOverlay','levelOverlay','pauseOverlay','marketOverlay','curseOverlay','overOverlay','metaOverlay','archiveOverlay','buildOverlay','ecoOverlay','autoRulesOverlay','cloudSaveOverlay','lootModal'];
  function _cfHasOverlay() { for (let i = 0; i < _CF_OV_IDS.length; i++) { const e = _cfGetEl(_CF_OV_IDS[i]); if (e && e.classList && e.classList.contains('show')) return true; } return false; }
  function _cfGetCanvas() { return (_cfCanvasCache && _cfCanvasCache.isConnected) ? _cfCanvasCache : (_cfCanvasCache = _cfGetEl('gameCanvas') || _cfGetEl('game') || document.getElementsByTagName('canvas')[0]); }
  function _cfGetDashBtn() { return _cfGetEl('btnDash'); }
  if (typeof window === 'undefined' || window.__SV_COMBAT_FEEL_INIT__) return;
  window.__SV_COMBAT_FEEL_INIT__ = true;
  // M708 [红队·减法]: Fold module dynamic <style> tags into shared window.__svInjectCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s);
  }

  _svCss(`
    #svHitVignette {
      position: fixed;
      inset: 0;
      z-index: 39;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(circle at center, rgba(225, 29, 72, 0) 56%, rgba(225, 29, 72, 0.24) 100%);
      transition: opacity 160ms ease-out;
    }
    #svHitVignette.flash { opacity: 1; transition: opacity 40ms ease-in; }
    #svLvUpGlow {
      position: fixed;
      inset: 0;
      z-index: 38;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(circle at center, rgba(110, 243, 197, 0) 64%, rgba(110, 243, 197, 0.16) 100%);
      transition: opacity 180ms ease-out;
    }
    #svLvUpGlow.flash { opacity: 1; transition: opacity 40ms ease-in; }
    #svGrazeHalo {
      position: fixed;
      inset: 0;
      z-index: 38;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(circle at center, rgba(56, 189, 248, 0) 62%, rgba(56, 189, 248, 0.14) 90%, rgba(250, 204, 21, 0.18) 100%);
      transition: opacity 220ms ease-out;
    }
    @keyframes svGrazeBurstAnim {
      0% { box-shadow: inset 0 0 0 0 rgba(250, 204, 21, 0.85); }
      40% { box-shadow: inset 0 0 38px 6px rgba(250, 204, 21, 0.62); }
      100% { box-shadow: inset 0 0 0 0 rgba(250, 204, 21, 0); }
    }
    #svGrazeHalo.active { opacity: 1; }
    #svGrazeHalo.burst { animation: svGrazeBurstAnim 520ms ease-out 1; }
    #btnDash {
      box-shadow: 0 0 0 2px rgba(110, 243, 197, 0.32), 0 6px 18px rgba(0, 0, 0, 0.45);
    }
    @keyframes svDashReadyPulse {
      0% { box-shadow: 0 0 0 2px rgba(110, 243, 197, 0.95), 0 0 18px rgba(56, 189, 248, 0.85); }
      100% { box-shadow: 0 0 0 2px rgba(110, 243, 197, 0.32), 0 6px 18px rgba(0, 0, 0, 0.45); }
    }
    #btnDash.sv-dash-ready {
      animation: svDashReadyPulse 320ms ease-out 1;
    }
    #btnDash.sv-dash-cd-dim {
      opacity: 0.68;
      filter: saturate(0.55);
      transition: opacity 140ms ease, filter 140ms ease;
    }
    @keyframes svDashExecAlert {
      0%, 100% { box-shadow: 0 0 0 0 rgba(244, 63, 94, 0.55); border-color: #fbbf24; }
      50% { box-shadow: 0 0 14px 3px rgba(244, 63, 94, 0.8); border-color: #f43f5e; }
    }
    #btnDash.sv-dash-exec-alert {
      animation: svDashExecAlert 0.72s ease-in-out infinite;
    }
    @keyframes svDashBossBreath {
      0%, 100% { box-shadow: 0 0 0 2px rgba(255, 107, 152, 0.55), 0 0 12px rgba(255, 107, 152, 0.35); }
      50% { box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.9), 0 0 22px rgba(255, 89, 100, 0.72); }
    }
    #btnDash.sv-dash-boss-alert {
      animation: svDashBossBreath 1.05s ease-in-out infinite;
    }
    #btnDash.sv-dash-ready-shimmer {
      box-shadow: 0 0 0 2px rgba(110, 243, 197, 0.72), 0 0 12px rgba(56, 189, 248, 0.42);
    }
    @keyframes svDashLowHpPulse {
      0%, 100% { box-shadow: 0 0 0 2px rgba(110, 243, 197, 0.65), 0 0 10px rgba(45, 212, 191, 0.4); }
      50% { box-shadow: 0 0 0 3px rgba(110, 243, 197, 0.98), 0 0 20px rgba(56, 189, 248, 0.78); }
    }
    #btnDash.sv-dash-lowhp-ready {
      animation: svDashLowHpPulse 0.9s ease-in-out infinite;
    }
    @supports (padding: max(0px)) {
      #svClarityBtn, #svBuildHudBtn { left: max(12px, env(safe-area-inset-left)); }
      .mobile-actions {
        gap: 10px;
        margin-right: max(6px, env(safe-area-inset-right));
        margin-bottom: max(6px, env(safe-area-inset-bottom));
      }
      #svQuickStartBar {
        left: max(12px, env(safe-area-inset-left));
        bottom: max(10px, env(safe-area-inset-bottom));
      }
    }
    @media (max-height: 460px) {
      .mobile-actions {
        margin-right: max(14px, env(safe-area-inset-right)) !important;
        margin-bottom: max(10px, env(safe-area-inset-bottom)) !important;
      }
      #tutCard {
        top: auto !important;
        bottom: max(64px, calc(env(safe-area-inset-bottom, 0px) + 64px)) !important;
        width: min(430px, calc(100vw - 220px)) !important;
        padding: 5px 10px !important;
        gap: 3px !important;
      }
      #tutCard .tut-body {
        font-size: 10.5px !important;
        line-height: 1.28 !important;
      }
      #tutCard .tut-foot {
        margin-top: 0 !important;
      }
    }
    /* M355-C2: Compact non-blocking Spotlight Evolution / First-Relic Ceremony Banner */
    #svEvoCeremonyBanner {
      position: fixed;
      top: max(62px, calc(env(safe-area-inset-top, 0px) + 56px));
      left: 50%;
      transform: translate(-50%, -14px) scale(0.92);
      z-index: 8820;
      display: flex;
      align-items: center;
      gap: 10px;
      max-width: min(380px, calc(100vw - 28px));
      padding: 9px 16px;
      border-radius: 14px;
      background: linear-gradient(180deg, #432C7A 0%, #26174A 100%);
      border: 2.5px solid #FFFFFF;
      outline: 2.5px solid #1A1033;
      box-shadow: 0 4px 0 #1A1033, 0 0 22px rgba(255, 202, 40, 0.38);
      color: #FFFBEB;
      font: 900 12.5px/1.2 system-ui, -apple-system, sans-serif;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-height: 52px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 180ms ease-out, transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
      cursor: pointer;
    }
    #svEvoCeremonyBanner.show {
      opacity: 1;
      pointer-events: auto;
      transform: translate(-50%, 0) scale(1);
    }
    @media (max-width: 520px) {
      #svEvoCeremonyBanner {
        top: auto;
        bottom: max(142px, calc(env(safe-area-inset-bottom, 0px) + 138px));
        padding: 7px 13px;
        font-size: 12px;
      }
    }
    body:has(.overlay.show) #svEvoCeremonyBanner {
      display: none !important;
    }
    #svEvoCeremonyBanner .sv-evo-ico {
      font-size: 20px;
      filter: drop-shadow(0 0 8px rgba(250, 204, 21, 0.85));
    }
    #svEvoCeremonyBanner .sv-evo-sub {
      display: block;
      font-size: 11px;
      font-weight: 600;
      color: #bae6fd;
      margin-top: 1px;
    }
    @keyframes svCamPulseMild {
      0% { transform: translate3d(0, 0, 0); }
      28% { transform: translate3d(2.5px, -2px, 0); }
      62% { transform: translate3d(-2px, 1.5px, 0); }
      100% { transform: translate3d(0, 0, 0); }
    }
    @keyframes svCamPulseHeavy {
      0% { transform: translate3d(0, 0, 0); }
      24% { transform: translate3d(4px, -3px, 0); }
      52% { transform: translate3d(-3.5px, 2.5px, 0); }
      78% { transform: translate3d(2px, -1.5px, 0); }
      100% { transform: translate3d(0, 0, 0); }
    }
    #gameCanvas.sv-cam-pulse-mild { animation: svCamPulseMild 110ms ease-out 1; }
    #gameCanvas.sv-cam-pulse-heavy { animation: svCamPulseHeavy 140ms ease-out 1; }
    #svEvoCeremonyBanner { max-height: 58px !important; overflow: hidden !important; box-sizing: border-box !important; }
    @media (max-width: 560px) { #svEvoCeremonyBanner { max-width: min(310px, calc(100vw - 24px)) !important; padding: 5px 10px !important; max-height: 54px !important; } #svEvoCeremonyBanner .evo-sub { white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; } }
    @media (prefers-reduced-motion: reduce) {
      #gameCanvas.sv-cam-pulse-mild, #gameCanvas.sv-cam-pulse-heavy { animation: none !important; }
    }
  `);

  const vignette = document.createElement('div');
  vignette.id = 'svHitVignette';
  document.body.appendChild(vignette);
  const grazeHalo = document.createElement('div');
  grazeHalo.id = 'svGrazeHalo';
  document.body.appendChild(grazeHalo);
  const lowHpEdgeCue = document.createElement('div');
  lowHpEdgeCue.id = 'svLowHpDashCue';
  lowHpEdgeCue.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:37;opacity:0;transition:opacity 0.2s ease;box-shadow:inset 0 0 18px rgba(56,189,248,0.26);';
  document.body.appendChild(lowHpEdgeCue);
  // R471 [红队·减法]: Migrated full-screen shield-break DOM overlay to zero-DOM canvas edge glow (window.__svShieldBreakEdgeUntil)

  const lvUpGlow = document.createElement('div');
  lvUpGlow.id = 'svLvUpGlow';
  document.body.appendChild(lvUpGlow);
  let lastPlayerLv = null;
  let lvGlowTimer = null;
  let wasOverdriveOn = false;


  let lastHp = null;
  let lastShield = null;
  let wasDashOnCd = false;
  let flashTimer = null;
  let flashCount = 0;

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) { _reportCfErr(_); }
    return window.state || null;
  }

  // M355-C2: Capped camera impact pulse (cooldown 240ms, disabled in ecoMode) + Spotlight Evo Ceremony
  let lastCamPulseTs = 0;
  let camPulseCount = 0;
  let evoCeremonyCount = 0;
  let evoBannerTimer = null;
  let lastCeremonyComboCnt = -1;
  let firstRelicCeremonyDone = false;
  let lastBossDefFeel = false;

  const evoBanner = document.createElement('div');
  evoBanner.id = 'svEvoCeremonyBanner';
  evoBanner.setAttribute('role', 'status');
  evoBanner.title = _cfIsEn() ? 'Click to skip' : '点击立即跳过';
  evoBanner.addEventListener('click', function () {
    evoBanner.classList.remove('show');
    if (evoBannerTimer) clearTimeout(evoBannerTimer);
  });
  document.body.appendChild(evoBanner);

  let lastHitstopTs = 0;
  let hitstopCount = 0;
  function triggerHitstopPunch(ms, scalePeak) {
    const st = getState();
    if (st && st.ecoMode) return false;
    const now = Date.now();
    if (now - lastHitstopTs < 280) return false;
    const cv = _cfGetCanvas();
    if (!cv) return false;
    lastHitstopTs = now;
    hitstopCount++;
    const dur = Math.max(45, Math.min(90, Number(ms) || 60));
    const peak = Math.max(1.008, Math.min(1.022, Number(scalePeak) || 1.015));
    try {
      cv.style.transition = 'transform ' + Math.round(dur * 0.45) + 'ms cubic-bezier(0.2,0.9,0.2,1)';
      cv.style.transform = 'scale(' + peak.toFixed(3) + ')';
      setTimeout(function () {
        try {
          cv.style.transition = 'transform ' + Math.round(dur * 0.85) + 'ms ease-out';
          cv.style.transform = '';
        } catch (_) { _reportCfErr(_); }
      }, Math.round(dur * 0.55));
    } catch (_) { _reportCfErr(_); }
    return true;
  }

  function triggerCameraPulse(level) {
    const st = getState();
    if (st && st.ecoMode) return;
    const now = Date.now();
    if (now - lastCamPulseTs < 240) return;
    const cv = _cfGetCanvas();
    if (!cv) return;
    lastCamPulseTs = now;
    camPulseCount++;
    const cls = level === 'heavy' ? 'sv-cam-pulse-heavy' : 'sv-cam-pulse-mild';
    cv.classList.remove('sv-cam-pulse-mild', 'sv-cam-pulse-heavy');
    requestAnimationFrame(function () { cv.classList.add(cls); });
    setTimeout(function () { cv.classList.remove(cls); }, 160);
  }

  function triggerEvoCeremony(title, sub) {
    const st = getState();
    if (st && (st.ecoMode || (st.settings && st.settings.lightAutoMove))) return;
    if (_cfHasOverlay()) return;
    evoCeremonyCount++;
    evoBanner.innerHTML =
      '<span class="sv-evo-ico">✨</span>' +
      '<div><div>' + String(title || (_cfIsEn() ? 'Hyper-Weapon Awakened' : '超武觉醒')) + '</div>' +
      '<span class="sv-evo-sub">' + String(sub || (_cfIsEn() ? 'Power Surge · Click to skip' : '质变爆发 · 点击可瞬跳')) + '</span></div>';
    evoBanner.classList.add('show');
    triggerCameraPulse('heavy');
    triggerShockwave('rgba(250, 204, 21, 0.92)', 195);
    const _stF = getState();
    if (_stF && !_stF.ecoMode) fusionEdgeFlash.activeUntil = performance.now() + fusionEdgeFlash.dur;
    try {
      triggerEvoGoldRipple();
      triggerEvoSynthCornerPulse();
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEvoSynthResonance === "function") window.__svAudioFeedback.playEvoSynthResonance();
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEvoVictoryChord === 'function') {
        window.__svAudioFeedback.playEvoVictoryChord();
      } else if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEvoFanfare === 'function') {
        window.__svAudioFeedback.playEvoFanfare();
      }
    } catch (_) { _reportCfErr(_); }
    if (evoBannerTimer) clearTimeout(evoBannerTimer);
    evoBannerTimer = setTimeout(function () {
      evoBanner.classList.remove('show');
    }, 1250);
  }

  function triggerFlash() {
    flashCount++;
    vignette.classList.add('flash');
    triggerCameraPulse('mild');
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      vignette.classList.remove('flash');
    }, 220);
  }

  // RT313-S2 (M669) + M690 + M695 [红队·减法]: Unified combat-feel + milestone + damageText/xpOpt loop (-3 setIntervals)
  let _cfTick = 0;
  let _cleaveWindowKills = -1;
  let _cleaveWindowTs = 0;
  let _lastEliteFeelKills = -1;
  setInterval(function () {
    ++_cfTick;
    if (typeof window.__svAudioStateTick === 'function') window.__svAudioStateTick();
    if ((_cfTick & 1) === 0) {
      if (typeof window.__svAutoIdleTick === 'function') window.__svAutoIdleTick();
      if (typeof window.__svCombatMilestoneTick === 'function') window.__svCombatMilestoneTick();
      if (typeof window.__svDamageTextTick === 'function') window.__svDamageTextTick();
    }
    if ((_cfTick & 3) === 0) {
      if (typeof window.__svBossXpTick === 'function') window.__svBossXpTick();
      if (typeof window.__svReadabilityTick === 'function') window.__svReadabilityTick();
    }
    if ((_cfTick % 3) === 0) {
      if (typeof window.__svFeedbackVisTick === 'function') window.__svFeedbackVisTick();
      if (typeof window.__svBuildHudTick === 'function') window.__svBuildHudTick();
    }
    if ((_cfTick % 6) === 0 && typeof window.__svTurboTick === 'function') window.__svTurboTick();
    if ((_cfTick & 7) === 0) {
      if (typeof window.__svFunnelTick === 'function') window.__svFunnelTick();
      if (typeof window.__svOnboardingTick === 'function') window.__svOnboardingTick();
    }
    try {
      const st = getState();
      const _g = window.__svGraze ? window.__svGraze.getStats() : null;
      const _odOn = Boolean(st && st.mode === 'play' && !st.ecoMode && _g && _g.overdriveLeft > 0);
      if (_odOn && !wasOverdriveOn) {
        grazeHalo.classList.remove('burst');
        void grazeHalo.offsetWidth;
        grazeHalo.classList.add('burst');
        triggerShockwave('rgba(56, 189, 248, 0.9)', 170);
      }
      wasOverdriveOn = _odOn;
      grazeHalo.classList.toggle('active', _odOn);
      if (!st || st.mode !== 'play' || st.paused || !st.player) {
        lastHp = null;
        lastShield = null;
        const db0 = _cfGetDashBtn();
        if (db0) db0.classList.remove('sv-dash-lowhp-ready');
        return;
      }
      const hp = Number(st.player.hp);
      if (!Number.isFinite(hp)) return;
      if (lastHp !== null && hp < lastHp - 0.5 && !st.ecoMode) {
        triggerFlash();
      }
      lastHp = hp;
      const curShield = Number(st.player.shield);
      if (Number.isFinite(curShield)) {
        const isShBreak = Boolean(lastShield !== null && lastShield > 0.5 && curShield <= 0.1);
        const isShAbsorb = Boolean(lastShield !== null && !isShBreak && curShield < lastShield - 1.5);
        if (isShBreak && !st.ecoMode) {
          window.__svShieldBreakEdgeUntil = Date.now() + 260;
        }
        // M693 [蓝队·加法]: Aegis Counter-Pulse retaliation on shield absorb/break (boosts defensive builds in S16+ hordes)
        if ((isShBreak || isShAbsorb) && Array.isArray(st.enemies) && st.enemies.length > 0) {
          const nowAegis = Date.now();
          if (isShBreak || (nowAegis - (window.__svLastAegisPulseTs || 0)) >= 650) {
            window.__svLastAegisPulseTs = nowAegis;
            window.__svAegisPulseCount = (window.__svAegisPulseCount || 0) + 1;
            const pA = st.player;
            const maxSh = Math.max(20, Number((pA.stats && pA.stats.maxShield) || pA.maxShield || lastShield || 40));
            const stgMult = 1 + Math.max(0, Number(st.stage || 1) - 1) * 0.25;
            const pulseRad = isShBreak ? 255 : 195;
            const baseDmg = Math.round((maxSh * (isShBreak ? 2.4 : 1.35) + (Number(pA.lv) || 1) * 18) * stgMult);
            let hits = 0;
            for (let ei = 0; ei < st.enemies.length; ei++) {
              const en = st.enemies[ei];
              if (!en || en.dead || !(en.hp > 0)) continue;
              const dx = (en.x || 0) - (pA.x || 0);
              const dy = (en.y || 0) - (pA.y || 0);
              const d2 = dx * dx + dy * dy;
              if (d2 <= pulseRad * pulseRad) {
                hits++;
                if (en.shield > 0) {
                  en.shield = Math.max(0, en.shield - baseDmg * 1.5);
                } else {
                  const capDmg = en.isBoss ? Math.min(baseDmg, Math.max(40, (en.maxHp || 1000) * 0.04)) : baseDmg;
                  en.hp = Math.max(en.isBoss ? 1 : 0, en.hp - capDmg);
                }
                if (!en.isBoss && d2 > 1) {
                  const d = Math.sqrt(d2);
                  const push = isShBreak ? 42 : 28;
                  en.x += (dx / d) * push;
                  en.y += (dy / d) * push;
                }
              }
            }
            if (hits > 0 && !st.ecoMode) {
              triggerShockwave('rgba(125, 211, 252, 0.72)', isShBreak ? 190 : 145);
              if (isShBreak) triggerHitstopPunch(62, 1.016);
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playAegisCounterChime === 'function') {
                window.__svAudioFeedback.playAegisCounterChime(isShBreak);
              }
            }
          }
        }
        lastShield = curShield;
      }
      const curLv = Number(st.player.lv) || 1;
      if (lastPlayerLv !== null && curLv > lastPlayerLv && !st.ecoMode) {
        lvUpGlow.classList.add('flash');
        if (lvGlowTimer) clearTimeout(lvGlowTimer);
        lvGlowTimer = setTimeout(function () { lvUpGlow.classList.remove('flash'); }, 180);
      }
      lastPlayerLv = curLv;
      const curCombosF = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      if (lastCeremonyComboCnt >= 0 && curCombosF > lastCeremonyComboCnt) {
        const _lc = st.activeCombos[curCombosF - 1]; const lastName = String((_lc && typeof _lc === 'object' ? (_lc.name || _lc.id) : _lc) || '超武融合');
        triggerHitstopPunch(80, 1.020);
        triggerClimaxRitual('fusion');
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playFusionClimaxChord === 'function') {
          window.__svAudioFeedback.playFusionClimaxChord();
        }
        const _enCer = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        const _lastNameShow = _enCer ? String((_lc && typeof _lc === 'object' && _lc.nameEn) ? _lc.nameEn : ((window.__svI18n && window.__svI18n.translateText) ? window.__svI18n.translateText(lastName) : lastName)) : lastName;
        triggerEvoCeremony(_enCer ? ('⚡ Hyper-Weapon · ' + _lastNameShow) : ('⚡ 超武觉醒 · ' + _lastNameShow), _enCer ? 'Dual-Core Climax · Tap to skip' : '双核质变清屏 · 点击可瞬跳');
      }
      lastCeremonyComboCnt = curCombosF;
      // M687 + M717 [蓝队·加法]: True engine-coupled micro-hitstop on Elite execution & Boss shield-break (non-eco, manual play)
      const isManualFeel = Boolean(!st.ecoMode && !(st.settings && st.settings.lightAutoMove));
      const curEkFeel = Number((st.stats && st.stats.eliteKills) != null ? st.stats.eliteKills : st.eliteKills) || 0;
      if (_lastEliteFeelKills >= 0 && curEkFeel > _lastEliteFeelKills && !st.ecoMode) {
        if (isManualFeel) st.hitstop = Math.max(Number(st.hitstop) || 0, 0.035);
        triggerHitstopPunch(58, 1.015);
        if (typeof window.__svSpawnBossConeBurst === 'function' && st.player) {
          const pxK = Number(st.player.x) || 0, pyK = Number(st.player.y) || 0;
          const vxK = Number(st.player.vx) || 0, vyK = Number(st.player.vy) || 0;
          const angK = (vxK * vxK + vyK * vyK > 4) ? Math.atan2(vyK, vxK) : (Number(st.player.aimAngle) || 0);
          window.__svSpawnBossConeBurst(pxK + Math.cos(angK) * 68, pyK + Math.sin(angK) * 68, pxK, pyK, '#38bdf8', 16);
        }
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEliteSubPunch === 'function') {
          window.__svAudioFeedback.playEliteSubPunch();
        }
      }
      _lastEliteFeelKills = curEkFeel;
      const abFeel = (st.bossSpawned && !st.bossDefeated && st.activeBoss && !st.activeBoss.dead) ? st.activeBoss : null;
      const bossStaggerMark = abFeel && Number(abFeel._svStaggerUntil) > Number(st.time || 0) ? Number(abFeel._svStaggerUntil) : 0;
      if (bossStaggerMark > 0 && bossStaggerMark !== window.__svLastBossStaggerFeelMark && !st.ecoMode) {
        window.__svLastBossStaggerFeelMark = bossStaggerMark;
        if (isManualFeel) st.hitstop = Math.max(Number(st.hitstop) || 0, 0.055);
        triggerHitstopPunch(78, 1.022);
        triggerCameraPulse('heavy');
        triggerShockwave('rgba(250, 204, 21, 0.92)', 225);
        if (typeof window.__svSpawnBossConeBurst === 'function' && st.player) {
          window.__svSpawnBossConeBurst(abFeel.x, abFeel.y, st.player.x, st.player.y, '#facc15', 24);
        }
        triggerClimaxRitual('boss_break');
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossShieldShatter === 'function') {
          window.__svAudioFeedback.playBossShieldShatter();
        }
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossPhaseImpact === 'function') {
          window.__svAudioFeedback.playBossPhaseImpact('break');
        }
      } else if (!abFeel) {
        window.__svLastBossStaggerFeelMark = 0;
      }
      // R354 BP-R354-3 [蓝队·加法] (M739): Boss phase transition (50%/25% HP) 48ms hitstop + 55-deg directional cone sparks + dual-freq impact chord
      if (abFeel && abFeel.maxHp > 0 && !st.ecoMode) {
        const hpRatio = abFeel.hp / abFeel.maxHp;
        const nextPhaseMark = hpRatio <= 0.25 ? 2 : (hpRatio <= 0.5 ? 1 : 0);
        const prevPhaseMark = Number(abFeel._svPhaseFeelMark) || 0;
        if (nextPhaseMark > prevPhaseMark) {
          abFeel._svPhaseFeelMark = nextPhaseMark;
          if (isManualFeel) st.hitstop = Math.max(Number(st.hitstop) || 0, 0.048);
          triggerHitstopPunch(68, 1.018);
          triggerCameraPulse('heavy');
          triggerShockwave(nextPhaseMark === 2 ? 'rgba(244, 63, 94, 0.92)' : 'rgba(251, 146, 60, 0.88)', 210);
          if (typeof window.__svSpawnBossConeBurst === 'function' && st.player) {
            window.__svSpawnBossConeBurst(abFeel.x, abFeel.y, st.player.x, st.player.y, nextPhaseMark === 2 ? '#ff2a5f' : '#fb923c', 24);
          }
          if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossPhaseImpact === 'function') {
            window.__svAudioFeedback.playBossPhaseImpact(nextPhaseMark === 2 ? 'enrage' : 'phase');
          }
        }
      }
      const curRelicsCnt = (st.player && Array.isArray(st.player.relics) ? st.player.relics.length : (Array.isArray(st.relics) ? st.relics.length : 0));
      if (!firstRelicCeremonyDone && curRelicsCnt > 0 && (Number(st.time) || 0) <= 180) {
        firstRelicCeremonyDone = true;
        triggerEvoCeremony(_cfIsEn() ? '🏆 First Relic Acquired' : '🏆 首件遗物入手', _cfIsEn() ? 'Core build online · Click to skip' : '构筑核心启动 · 点击可瞬跳');
      }
      const bossDefFeelNow = Boolean(st.bossDefeated);
      if (bossDefFeelNow && !lastBossDefFeel) {
        triggerCameraPulse('heavy');
        triggerShockwave('rgba(250, 204, 21, 0.95)', 210);
        setTimeout(function () { triggerShockwave('rgba(244, 63, 94, 0.85)', 270); }, 110);
        triggerEvoCeremony(_cfIsEn() ? '👑 BOSS DEFEATED!' : '👑 BOSS 击破！', _cfIsEn() ? 'High-tier loot dropped · Full Overdrive' : '高阶战利品爆落 · 全场超载');
      }
      lastBossDefFeel = bossDefFeelNow;
      const curKillsF = Number(st.kills) || 0;
      if (typeof window.__svLastFeelKills !== 'number') window.__svLastFeelKills = curKillsF;
      if (Math.floor(curKillsF / 150) > Math.floor(window.__svLastFeelKills / 150) && curKillsF >= 150 && !st.ecoMode) {
        triggerShockwave('rgba(110, 243, 197, 0.78)', 140);
      }
      // R490 BP-R490-BLUE-1 [蓝队·前3分钟流派手感分化]: First-90s starter archetype tactile/audio signature on every 3rd kill (eco-gated, zero-DOM)
      if (!st.ecoMode && Number(st.time || 0) <= 90 && curKillsF >= 3 && Math.floor(curKillsF / 3) > Math.floor(window.__svLastFeelKills / 3)) {
        triggerEarlyArchetypeFeel();
      }
      // M687 [蓝队·加法]: Horde cleave burst detector (>=12 kills in <=1.2s) -> crisp micro-punch + sub thump
      const nowCleave = Date.now();
      if (_cleaveWindowKills < 0 || curKillsF < _cleaveWindowKills || (nowCleave - _cleaveWindowTs) > 1200) {
        _cleaveWindowKills = curKillsF;
        _cleaveWindowTs = nowCleave;
      } else if ((curKillsF - _cleaveWindowKills) >= 12 && !st.ecoMode) {
        _cleaveWindowKills = curKillsF;
        _cleaveWindowTs = nowCleave;
        st._svHordeFrenzyUntil = nowCleave + 4200;
        triggerHitstopPunch(48, 1.012);
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playCleaverImpact === 'function') {
          window.__svAudioFeedback.playCleaverImpact();
        }
      }
      window.__svLastFeelKills = curKillsF;
      // M718 [蓝队·加法]: Endgame Archetype Overcharge (Summon / Beam / Zone builds 10min+/S2+/Boss horde clear & shield shred, zero-DOM)
      if ((_cfTick & 3) === 0 && Array.isArray(st.enemies) && st.enemies.length > 0 && st.player && st.player.weapons) {
        const abM718 = (st.bossSpawned && !st.bossDefeated && st.activeBoss && !st.activeBoss.dead) ? st.activeBoss : null;
        if (abM718 || Number(st.time || 0) >= 180 || Number(st.stage || 1) >= 2) {
          const wObjM = st.player.weapons;
          const gdWM = (typeof GAME_DATA !== 'undefined' && GAME_DATA.WEAPONS) ? GAME_DATA.WEAPONS : {};
          let sumCnt = 0, beamCnt = 0, zoneCnt = 0, sumLv = 0, beamLv = 0, zoneLv = 0;
          const _accW = (wid, wInst) => {
            const wLv = Number(wInst && (wInst.lv || wInst.level)) || 1;
            const tagsW = Array.isArray((gdWM[wid] || wInst || {}).tags) ? (gdWM[wid] || wInst).tags : [];
            if (tagsW.indexOf('召唤') >= 0) { sumCnt++; sumLv += wLv; }
            if (tagsW.indexOf('射线') >= 0) { beamCnt++; beamLv += wLv; }
            if (tagsW.indexOf('范围') >= 0) { zoneCnt++; zoneLv += wLv; }
          };
          if (Array.isArray(wObjM)) { for (let wi = 0; wi < wObjM.length; wi++) _accW(wObjM[wi] && wObjM[wi].id, wObjM[wi]); }
          else { for (const wid in wObjM) if (Object.prototype.hasOwnProperty.call(wObjM, wid)) _accW(wid, wObjM[wid]); }
          const nowArch = Date.now();
          const stgMultM = 1 + Math.max(0, Number(st.stage || 1) - 1) * 0.28;
          const pX = Number(st.player.x) || 0, pY = Number(st.player.y) || 0;
          const pLv = Number(st.player.lv) || 1;
          window.__svArchProcStats = window.__svArchProcStats || { summon: 0, beam: 0, zone: 0 };

          // 1) Summon Swarm Focus Volley (2+ summon weapons, 3.2s CD)
          if (sumCnt >= 2 && (abM718 || st.enemies.length >= 12) && (nowArch - (window.__svLastSummonProcTs || 0)) >= 3200) {
            window.__svLastSummonProcTs = nowArch;
            const dmgS = Math.round((46 + sumLv * 14 + pLv * 9) * stgMultM);
            let sHits = 0;
            for (let ei = 0; ei < st.enemies.length && sHits < 8; ei++) {
              const en = st.enemies[ei];
              if (!en || en.dead || !(en.hp > 0)) continue;
              const _sdx = (en.x || 0) - pX, _sdy = (en.y || 0) - pY;
              if (_sdx * _sdx + _sdy * _sdy <= 152100) {
                sHits++;
                if (en.shield > 0) en.shield = Math.max(0, en.shield - dmgS * 1.25);
                else {
                  const cap = en.isBoss ? Math.min(dmgS, Math.max(35, (en.maxHp || 1000) * 0.032)) : dmgS;
                  en.hp = Math.max(en.isBoss ? 1 : 0, en.hp - cap);
                }
              }
            }
            if (sHits > 0) {
              window.__svArchProcStats.summon++;
              if (!st.ecoMode) { triggerShockwave('rgba(52, 211, 153, 0.62)', 138); if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playArchetypeOverchargeChord === 'function') window.__svAudioFeedback.playArchetypeOverchargeChord('summon'); }
            }
          }

          // 2) Beam Prismatic Refraction Splash (2+ beam weapons, 2.8s CD)
          if (beamCnt >= 2 && (nowArch - (window.__svLastBeamProcTs || 0)) >= 2800) {
            let anchorEn = abM718;
            if (!anchorEn) {
              let bestScore = -1;
              for (let ei = 0; ei < st.enemies.length; ei++) {
                const en = st.enemies[ei];
                if (!en || en.dead || !(en.hp > 0)) continue;
                const _bdx = (en.x || 0) - pX, _bdy = (en.y || 0) - pY;
                if (_bdx * _bdx + _bdy * _bdy <= 184900) {
                  const sc = (en.isElite ? 5000 : 0) + (Number(en.hp) || 0);
                  if (sc > bestScore) { bestScore = sc; anchorEn = en; }
                }
              }
            }
            if (anchorEn) {
              window.__svLastBeamProcTs = nowArch;
              const dmgB = Math.round((52 + beamLv * 15 + pLv * 10) * stgMultM);
              const ax = Number(anchorEn.x) || 0, ay = Number(anchorEn.y) || 0;
              let bHits = 0;
              for (let ei = 0; ei < st.enemies.length && bHits < 10; ei++) {
                const en = st.enemies[ei];
                if (!en || en.dead || !(en.hp > 0)) continue;
                const _adx = (en.x || 0) - ax, _ady = (en.y || 0) - ay; if (_adx * _adx + _ady * _ady <= 21025) {
                  bHits++;
                  if (en.shield > 0) en.shield = Math.max(0, en.shield - dmgB * 1.35);
                  else {
                    const cap = en.isBoss ? Math.min(dmgB, Math.max(40, (en.maxHp || 1000) * 0.035)) : dmgB;
                    en.hp = Math.max(en.isBoss ? 1 : 0, en.hp - cap);
                  }
                }
              }
              if (bHits > 0) {
                window.__svArchProcStats.beam++;
              if (!st.ecoMode && window.__svAudioFeedback && typeof window.__svAudioFeedback.playArchetypeOverchargeChord === 'function') window.__svAudioFeedback.playArchetypeOverchargeChord('beam');
                if (!st.ecoMode) triggerShockwave('rgba(167, 139, 250, 0.56)', 140);
              }
            }
          }

          // 3) Zone Field Collapse Implosion (2+ zone weapons, 3.6s CD)
          if (zoneCnt >= 2 && st.enemies.length >= 14 && (nowArch - (window.__svLastZoneProcTs || 0)) >= 3600) {
            window.__svLastZoneProcTs = nowArch;
            const dmgZ = Math.round((44 + zoneLv * 13 + pLv * 9) * stgMultM);
            let zHits = 0;
            for (let ei = 0; ei < st.enemies.length && zHits < 14; ei++) {
              const en = st.enemies[ei];
              if (!en || en.dead || !(en.hp > 0)) continue;
              const dx = (en.x || 0) - pX, dy = (en.y || 0) - pY;
              const d2 = dx * dx + dy * dy;
              if (d2 <= 75625) {
                zHits++;
                if (en.shield > 0) en.shield = Math.max(0, en.shield - dmgZ * 1.2);
                else {
                  const cap = en.isBoss ? Math.min(dmgZ, Math.max(35, (en.maxHp || 1000) * 0.03)) : dmgZ;
                  en.hp = Math.max(en.isBoss ? 1 : 0, en.hp - cap);
                }
                if (!en.isBoss && d2 > 11025) {
                  const d = Math.sqrt(d2);
                  en.x -= (dx / d) * 16;
                  en.y -= (dy / d) * 16;
                }
              }
            }
            if (zHits > 0) {
              window.__svArchProcStats.zone++;
              if (!st.ecoMode && window.__svAudioFeedback && typeof window.__svAudioFeedback.playArchetypeOverchargeChord === 'function') window.__svAudioFeedback.playArchetypeOverchargeChord('zone');
              if (!st.ecoMode) triggerShockwave('rgba(110, 243, 197, 0.56)', 150);
            }
          }
        }
      }
      const dashBtn = _cfGetDashBtn();
      if (dashBtn) {
        const goal = Number(st.stageGoal) || 0;
        const prog = Number(st.stageProgress) || 0;
        const nearBoss = !st.bossSpawned && !st.bossDefeated && !st.ecoMode && goal > 0 && (prog / goal) >= 0.95;
        const ab = st.activeBoss;
        const bossExec = Boolean(st.bossSpawned && !st.bossDefeated && !st.ecoMode && ab && !ab.dead && ab.maxHp > 0 && (ab.hp / ab.maxHp) <= 0.25);
        dashBtn.classList.toggle('sv-dash-boss-alert', nearBoss && !bossExec);
        dashBtn.classList.toggle('sv-dash-exec-alert', bossExec);
      }
      const dashCd = Number(st.player.dashTimer != null ? st.player.dashTimer : (st.player.dashCd || 0)) || 0;
      if (dashBtn) {
        const isBossAlert = dashBtn.classList.contains('sv-dash-boss-alert') || dashBtn.classList.contains('sv-dash-exec-alert');
        const maxHp = Number((st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 0) || 0;
        const lowHpReady = !isBossAlert && !st.ecoMode && !(st.settings && st.settings.lightAutoMove) && dashCd <= 0.05 && maxHp > 0 && (hp / maxHp) <= 0.25;
        dashBtn.classList.toggle('sv-dash-lowhp-ready', lowHpReady);
        lowHpEdgeCue.style.opacity = lowHpReady ? '1' : '0';
        dashBtn.classList.toggle('sv-dash-ready-shimmer', !isBossAlert && !lowHpReady && dashCd <= 0.05 && !st.ecoMode);
        dashBtn.classList.toggle('sv-dash-cd-dim', dashCd > 0.05 && !st.ecoMode);
      }
      if (dashCd > 0.05) {
        wasDashOnCd = true;
      } else if (wasDashOnCd && dashCd <= 0.05 && !st.ecoMode) {
        wasDashOnCd = false;
        const db = _cfGetDashBtn();
        if (db) {
          db.classList.remove('sv-dash-ready');
          void db.offsetWidth;
          db.classList.add('sv-dash-ready');
        }
      }
      // M672 [红队·减法]: Folded hitSparks & dashDodge watchers into primary 120ms loop (-2 setIntervals)
      if (!st.ecoMode) {
        const kSp = Number(st.kills) || 0;
        if (typeof lastSparkKills === 'number' && lastSparkKills >= 0 && kSp > lastSparkKills && typeof spawnHitSparks === 'function') {
          const dSp = Math.min(8, kSp - lastSparkKills);
          spawnHitSparks((Number(st.player.x) || 0) + (Math.random() - 0.5) * 90, (Number(st.player.y) || 0) + (Math.random() - 0.5) * 90, dSp >= 3 ? 8 : 4, dSp >= 3 ? '#38bdf8' : '#fde047');
          if (dSp >= 4 && typeof triggerKillPulse === 'function') triggerKillPulse('#38bdf8', 0.22);
        }
        lastSparkKills = kSp;
        if (typeof sparkActiveCount === 'number' && sparkActiveCount > 0 && Array.isArray(sparkPool)) {
          let cnt = 0;
          for (let i = 0; i < sparkPool.length; i++) if (sparkPool[i].active) cnt++;
          sparkActiveCount = cnt;
        }
      } else {
        lastSparkKills = -1;
      }
      if (typeof lastDashCdSeen === 'number') {
        if (lastDashCdSeen <= 0.05 && dashCd > 0.5 && typeof triggerDashDodgeFlash === 'function') {
          const eb = Array.isArray(st.enemyBullets) ? st.enemyBullets : [];
          let near = false;
          const px = st.player.x, py = st.player.y;
          for (let i = 0; i < eb.length; i++) {
            const b = eb[i];
            if (!b || b.dead) continue;
            const dx = b.x - px, dy = b.y - py;
            if (dx * dx + dy * dy <= 165 * 165) { near = true; break; }
          }
          if (near) triggerDashDodgeFlash();
        }
        lastDashCdSeen = dashCd;
      }
    } catch (_) { _reportCfErr(_); }
  }, 120);

  // M361-C1 + R366 BP-R366-4 [红队·减法]: Pre-allocated 4-slot radial shockwave ring buffer (zero GC churn)
  const SHOCKWAVE_POOL_SIZE = 4;
  const shockwaves = Array.from({ length: SHOCKWAVE_POOL_SIZE }, function () {
    return { active: false, x: 0, y: 0, color: 'rgba(250, 204, 21, 0.9)', maxR: 175, born: 0, dur: 420 };
  });
  let shockwaveCursor = 0;
  let shockwaveActiveCount = 0;
  function triggerShockwave(color, maxR) {
    const st = getState();
    if (!st || st.ecoMode || !st.player) return;
    const sw = shockwaves[shockwaveCursor];
    shockwaveCursor = (shockwaveCursor + 1) % SHOCKWAVE_POOL_SIZE;
    if (!sw.active) shockwaveActiveCount = Math.min(SHOCKWAVE_POOL_SIZE, shockwaveActiveCount + 1);
    sw.active = true;
    sw.x = Number(st.player.x) || 0;
    sw.y = Number(st.player.y) || 0;
    sw.color = color || 'rgba(250, 204, 21, 0.9)';
    sw.maxR = Number(maxR) || 175;
    sw.born = performance.now();
    sw.dur = 420;
  }

  // M376-C1: Pre-allocated 48-slot Canvas Hit-Spark Particle Pool (zero GC churn, ecoMode off)
  const SPARK_POOL_SIZE = 48;
  const sparkPool = Array.from({ length: SPARK_POOL_SIZE }, function () {
    return { active: false, x: 0, y: 0, vx: 0, vy: 0, born: 0, dur: 260, color: '#fde047' };
  });
  let sparkCursor = 0;
  let sparkActiveCount = 0;
  function spawnHitSparks(x, y, count, color) {
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode) return;
    const n = Math.min(10, Math.max(2, Number(count) || 6));
    const now = performance.now();
    for (let i = 0; i < n; i++) {
      const sp = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      const spd = 42 + Math.random() * 68;
      sp.active = true;
      sp.x = x;
      sp.y = y;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = Math.sin(ang) * spd;
      sp.born = now;
      sp.dur = 240 + Math.random() * 140;
      sp.color = color || '#fde047';
      sparkActiveCount = Math.min(SPARK_POOL_SIZE, sparkActiveCount + 1);
    }
  }
  let lastSparkKills = -1;
  // M672: hitSparks watcher folded into primary 120ms loop

  // M379-C1: Crit & Super-Weapon Kill Screen-Edge Impact Pulse (Canvas zero-DOM, throttled 180ms, ecoMode off)
  const killEdgePulse = { activeUntil: 0, dur: 220, color: '#facc15', intensity: 0.24, lastAt: 0 };
  // R368 BP-R368-1 [蓝队·加法]: 48ms non-overexposed comic-edge flash on weapon fusion breakthrough (zero DOM, eco-gated)
  const fusionEdgeFlash = { activeUntil: 0, dur: 48 };
  const bossPhaseEdgeTelegraph = { activeUntil: 0, born: 0, dur: 520, phase: 2 };
  const bossExposeAmberFocus = { activeUntil: 0, born: 0, dur: 3000, triggers: 0 };
  const grazeOverdriveEdgePulse = { activeUntil: 0, born: 0, dur: 680, triggers: 0 };
  const critStreakEdgePulse = { activeUntil: 0, born: 0, dur: 560, triggers: 0 };
  const fullArsenalEdgePulse = { activeUntil: 0, born: 0, dur: 680, triggers: 0, firedThisRun: false };
  // R374 BP-R374-1 [蓝队·加法]: 38ms zero-alloc dual-ring Canvas shatter shockwave on elite/Boss shield break (eco-gated)
  const shieldShatterRing = { activeUntil: 0, dur: 38 };
  let _lastBossShieldVal = -1;
  function triggerShieldShatter() {
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode) return false;
    shieldShatterRing.activeUntil = performance.now() + shieldShatterRing.dur;
    return true;
  }
  // R377 BP-R377-1 [蓝队·零体积引擎级打击感]: 52ms comic impact wedge + 18-slot Float32Array directional cone sparks (zero GC, zero DOM, eco-gated)
  const CONE_SPARK_SLOTS = 18;
  const _coneSparkData = new Float32Array(CONE_SPARK_SLOTS * 6); // [x, y, vx, vy, born, dur]
  const coneImpactFlash = { activeUntil: 0, dur: 52, x: 0, y: 0, angle: 0, isBoss: false };
  // R385 BP-R384-1 [蓝队·增值]: Pre-allocated zero-GC 1.2s Hades/VS Climax Ritual state (radial focus + 12 gold/cyan beams + shockwave)
  const climaxRitual = { activeUntil: 0, born: 0, dur: 1200, x: 0, y: 0, kind: 'fusion', archetype: 'barrage', count: 0 };
  function triggerClimaxRitual(kind, sx, sy, archetype) {
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode || (st.settings && st.settings.powerSave)) {
      return { triggered: false, zeroDom: true, skipped: 'eco_or_idle' };
    }
    const cvs = _cfGetCanvas();
    const now = performance.now();
    const validKinds = { boss_kill: 1, boss_break: 1, shield_break: 1, relic_drop: 1, graze_overdrive: 1, fusion: 1 };
    const k = validKinds[kind] ? kind : 'fusion';
    const dur = (k === 'boss_break' || k === 'shield_break') ? 750 : (k === 'graze_overdrive' ? 850 : (k === 'relic_drop' ? 1000 : 1200));
    climaxRitual.born = now;
    climaxRitual.dur = dur;
    climaxRitual.activeUntil = now + dur;
    climaxRitual.kind = k;
    const validArch = { barrage: 1, heavy: 1, blood: 1, melee: 1, frost: 1, lightning: 1, swarm: 1, void: 1, rapid: 1, elemental: 1, tech: 1 };
    const detArch = (archetype && validArch[archetype]) ? archetype : (typeof _pickEarlyArchetype === 'function' ? (_pickEarlyArchetype(st) || 'barrage') : 'barrage');
    climaxRitual.archetype = detArch;
    climaxRitual.x = Number.isFinite(sx) ? sx : (cvs ? cvs.width * 0.5 : 400);
    climaxRitual.y = Number.isFinite(sy) ? sy : (cvs ? cvs.height * 0.5 : 300);
    climaxRitual.count++;
    const isManual = !(st.settings && st.settings.lightAutoMove);
    let hitstopApplied = 0;
    if (isManual) {
      hitstopApplied = k === 'boss_kill' ? 0.062 : (k === 'fusion' ? 0.055 : (k === 'shield_break' ? 0.048 : (k === 'graze_overdrive' ? 0.045 : 0.042)));
      st.hitstop = Math.max(Number(st.hitstop) || 0, hitstopApplied);
    }
    if ((k === 'fusion' || k === 'graze_overdrive' || k === 'boss_break') && window.__svCombatVfx && typeof window.__svCombatVfx.triggerTrailerBeam === 'function' && st.player) {
      const aimA = Number.isFinite(st.player.aimAng) ? st.player.aimAng : (Number.isFinite(st.player.lastMoveAng) ? st.player.lastMoveAng : 0);
      window.__svCombatVfx.triggerTrailerBeam(st.player.x, st.player.y, aimA, k === 'fusion' ? 640 : 520, k === 'graze_overdrive' || k === 'fusion');
      if (k === 'fusion' && typeof window.__svCombatVfx.triggerFusionBirthStarburst === 'function') {
        window.__svCombatVfx.triggerFusionBirthStarburst(st.player.x, st.player.y, climaxRitual.archetype);
      }
    }
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playClimaxRitualChord === 'function') {
      window.__svAudioFeedback.playClimaxRitualChord(k, false, climaxRitual.archetype);
    }
    return { triggered: true, zeroDom: true, kind: k, archetype: climaxRitual.archetype, dur: dur, hitstop: hitstopApplied, count: climaxRitual.count };
  }
  let _lastEliteKillCount = -1;
  function triggerConeImpact(sx, sy, angle, isBoss) {
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode || (st.settings && st.settings.powerSave)) {
      return { triggered: false, zeroDom: true, skipped: 'eco_or_idle' };
    }
    const cvs = _cfGetCanvas();
    const now = performance.now();
    const cx = Number.isFinite(sx) ? sx : (cvs ? cvs.width * 0.5 : 400);
    const cy = Number.isFinite(sy) ? sy : (cvs ? cvs.height * 0.5 : 300);
    const baseAng = Number.isFinite(angle) ? angle : ((now * 0.013) % (Math.PI * 2));
    coneImpactFlash.activeUntil = now + coneImpactFlash.dur;
    coneImpactFlash.x = cx;
    coneImpactFlash.y = cy;
    coneImpactFlash.angle = baseAng;
    coneImpactFlash.isBoss = Boolean(isBoss);
    const count = isBoss ? CONE_SPARK_SLOTS : 10;
    const spread = isBoss ? 1.15 : 0.78;
    for (let i = 0; i < CONE_SPARK_SLOTS; i++) {
      const off = i * 6;
      if (i >= count) { _coneSparkData[off + 5] = 0; continue; }
      const frac = count > 1 ? (i / (count - 1) - 0.5) : 0;
      const a = baseAng + frac * spread;
      const spd = (isBoss ? 220 : 165) + (i % 4) * 34;
      _coneSparkData[off] = cx;
      _coneSparkData[off + 1] = cy;
      _coneSparkData[off + 2] = Math.cos(a) * spd;
      _coneSparkData[off + 3] = Math.sin(a) * spd;
      _coneSparkData[off + 4] = now;
      _coneSparkData[off + 5] = isBoss ? 210 : 155;
    }
    return { triggered: true, zeroDom: true, slots: count, isBoss: Boolean(isBoss) };
  }
  // M385-C1 + R366 BP-R366-4 [红队·减法]: Pre-allocated 4-slot Boss Kill Gold Burst Ring buffer (zero GC churn)
  const BOSS_GOLD_POOL_SIZE = 4;
  const bossGoldBursts = Array.from({ length: BOSS_GOLD_POOL_SIZE }, function () {
    return { active: false, x: 0, y: 0, born: 0, dur: 720, maxR: 210 };
  });
  let bossGoldCursor = 0;
  let bossGoldActiveCount = 0;
  const topStreamer = { activeUntil: 0, dur: 1200, color: '#fde047' };
  function triggerBossGoldBurst(x, y) {
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode) return;
    const b = bossGoldBursts[bossGoldCursor];
    bossGoldCursor = (bossGoldCursor + 1) % BOSS_GOLD_POOL_SIZE;
    if (!b.active) bossGoldActiveCount = Math.min(BOSS_GOLD_POOL_SIZE, bossGoldActiveCount + 1);
    b.active = true;
    b.x = Number(x) || 0;
    b.y = Number(y) || 0;
    b.born = performance.now();
    b.dur = 720;
    b.maxR = 210;
  }
  function triggerTopStreamer(color) {
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode) return;
    topStreamer.color = color || '#fde047';
    topStreamer.activeUntil = performance.now() + topStreamer.dur;
  }
  function triggerKillPulse(color, intensity) {
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode) return;
    const now = performance.now();
    if (now - killEdgePulse.lastAt < 180) return;
    killEdgePulse.lastAt = now;
    killEdgePulse.color = color || '#facc15';
    killEdgePulse.intensity = Math.min(0.36, Math.max(0.12, Number(intensity) || 0.24));
    killEdgePulse.activeUntil = now + killEdgePulse.dur;
  }

  // M388-C1: Crit Number Elastic Bounce Pool + Super-Weapon Kill Micro-Flash (Canvas zero-DOM, ecoMode off)
  const CRIT_POOL_SIZE = 16;
  const critPopPool = Array.from({ length: CRIT_POOL_SIZE }, () => ({ active: false, x: 0, y: 0, text: '', color: '#fde047', born: 0, dur: 620 }));
  let critPopCursor = 0;
  let critPopActive = 0;
  const superKillFlash = { activeUntil: 0, dur: 190, color: '#38bdf8' };
  let lastComboKillSample = 0;
  function spawnCritPop(x, y, val, isSuper) {
    try {
      const st = getState();
      if (st && st.ecoMode) return;
      const item = critPopPool[critPopCursor++ % CRIT_POOL_SIZE];
      item.active = true;
      item.x = Number(x) || 0;
      item.y = Number(y) || 0;
      item.text = (isSuper ? '⚡' : '💥') + Math.max(1, Math.round(Number(val) || 999));
      item.color = isSuper ? '#67e8f9' : '#fde047';
      item.born = performance.now();
      item.dur = isSuper ? 680 : 580;
      critPopActive = 1;
    } catch (_) { _reportCfErr(_); }
  }
  function triggerSuperKillFlash(color) {
    try {
      const st = getState();
      if (st && st.ecoMode) return;
      superKillFlash.color = color || '#38bdf8';
      superKillFlash.activeUntil = performance.now() + superKillFlash.dur;
    } catch (_) { _reportCfErr(_); }
  }

  function patchRenderForShockwaves() {
    try {
      if (typeof window.render !== 'function' || window.render.__svShockwaveWrapped) return;
      const prev = window.render;
      const wrapped = function () {
        const res = prev.apply(this, arguments);
        try {
          const st = getState();
          if (superKillFlash.activeUntil > performance.now() && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const remF = Math.max(0, (superKillFlash.activeUntil - performance.now()) / superKillFlash.dur);
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            const _skfTex = _cfGetCachedEdgeTex('skf_' + String(superKillFlash.color || 'def'), 0.17, null, 'rgba(255,255,255,0)', null, superKillFlash.color);
            if (_skfTex) {
              ctx.globalAlpha = remF * 0.14;
              ctx.drawImage(_skfTex, 0, 0, canvas.width, canvas.height);
            }
            ctx.restore();
          }
          if (critPopActive > 0 && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const nowC = performance.now();
            let anyC = 0;
            const dprC = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const cxBase = canvas.width * 0.5, cyBase = canvas.height * 0.5;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let ci = 0; ci < CRIT_POOL_SIZE; ci++) {
              const cp = critPopPool[ci];
              if (!cp.active) continue;
              const pC = (nowC - cp.born) / cp.dur;
              if (pC >= 1) { cp.active = false; continue; }
              anyC = 1;
              const scale = (1 + 0.48 * Math.sin(Math.min(1, pC * 2.2) * Math.PI)) * dprC;
              const px = cxBase + cp.x * dprC;
              const py = cyBase + (cp.y - 34 * pC) * dprC;
              ctx.save();
              ctx.translate(px, py);
              ctx.scale(scale, scale);
              ctx.globalAlpha = Math.max(0, 1 - Math.pow(pC, 2));
              ctx.font = '900 15px system-ui,-apple-system,sans-serif';
              ctx.lineWidth = 3.2;
              ctx.strokeStyle = 'rgba(10,14,32,0.92)';
              ctx.strokeText(cp.text, 0, 0);
              ctx.fillStyle = cp.color;
              ctx.fillText(cp.text, 0, 0);
              ctx.restore();
            }
            ctx.restore();
            critPopActive = anyC;
          }
          if (topStreamer.activeUntil > performance.now() && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const remS = Math.max(0, (topStreamer.activeUntil - performance.now()) / topStreamer.dur);
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            const gS = ctx.createLinearGradient(0, 0, canvas.width, 0);
            gS.addColorStop(0, 'rgba(250,204,21,0)');
            gS.addColorStop(0.5, topStreamer.color);
            gS.addColorStop(1, 'rgba(56,189,248,0)');
            ctx.globalAlpha = remS * 0.85;
            ctx.fillStyle = gS;
            ctx.fillRect(0, 0, canvas.width, 4);
            ctx.restore();
          }
          if (bossGoldActiveCount > 0 && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const nowB = performance.now();
            let aliveB = 0;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            const goldTex = _getCfBloomTex('gold');
            for (let bi = 0; bi < BOSS_GOLD_POOL_SIZE; bi++) {
              const b = bossGoldBursts[bi];
              if (!b.active) continue;
              const pB = (nowB - b.born) / b.dur;
              if (pB >= 1) { b.active = false; continue; }
              aliveB++;
              const rB = 28 + b.maxR * pB;
              if (goldTex) {
                ctx.globalAlpha = Math.max(0, 0.52 * (1 - pB));
                ctx.drawImage(goldTex, canvas.width / 2 - rB, canvas.height / 2 - rB, rB * 2, rB * 2);
              }
            }
            ctx.restore();
            bossGoldActiveCount = aliveB;
          }
                    // R368 BP-R368-1 + BP-R368-3: 48ms fusion comic-edge flash & Boss 10s countdown subtle Canvas edge pulse (zero DOM, eco-gated)
          if (st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const nowR368 = performance.now();
            if (fusionEdgeFlash.activeUntil > nowR368) {
              const remF = Math.max(0, (fusionEdgeFlash.activeUntil - nowR368) / fusionEdgeFlash.dur);
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
              ctx.strokeStyle = '#fde047';
              ctx.globalAlpha = remF * 0.34;
              ctx.lineWidth = Math.max(5, Math.min(canvas.width, canvas.height) * 0.015);
              ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
              ctx.restore();
            }
            // R458 BP-R458-RED-1 [红队·减法]: Pre-baked 128x128 offscreen edge-vignette pool (eliminates 6 per-frame full-viewport radial gradients for desktop 60 FPS)
            const _cfDrawCachedEdgeGlow = function (key, innerRatio, midStop, rgbMid, midFactor, rgbOuter, alpha) {
              if (alpha <= 0.004 || !canvas.width || !canvas.height) return;
              const tex = _cfGetCachedEdgeTex(key, innerRatio, midStop, 'rgba(' + rgbMid + ',0)', 'rgba(' + rgbMid + ',' + midFactor.toFixed(2) + ')', 'rgba(' + rgbOuter + ',1)');
              if (!tex) return;
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.globalAlpha = alpha;
              ctx.drawImage(tex, 0, 0, canvas.width, canvas.height);
              ctx.restore();
            };
            if (bossPhaseEdgeTelegraph.activeUntil > nowR368) {
              const _bpProg = Math.max(0, Math.min(1, (nowR368 - bossPhaseEdgeTelegraph.born) / bossPhaseEdgeTelegraph.dur));
              const _bpEnv = _bpProg < 0.22 ? (_bpProg / 0.22) : Math.max(0, 1 - (_bpProg - 0.22) / 0.78);
              _cfDrawCachedEdgeGlow('bossPhase', 0.62, 0.75, '251,113,133', 0.55, '245,158,11', Math.min(0.14, _bpEnv * 0.14));
            }
            if (bossExposeAmberFocus.activeUntil > nowR368 && !(st.settings && st.settings.powerSave)) {
              const _exProg = Math.max(0, Math.min(1, (nowR368 - bossExposeAmberFocus.born) / Math.max(1, bossExposeAmberFocus.dur)));
              const _exPulse = 0.65 + 0.35 * Math.sin(nowR368 * 0.012);
              const _exFade = _exProg < 0.12 ? (_exProg / 0.12) : (_exProg > 0.78 ? Math.max(0, (1 - _exProg) / 0.22) : 1);
              _cfDrawCachedEdgeGlow('bossExpose', 0.64, 0.76, '245,158,11', 0.52, '253,224,71', Math.min(0.09, 0.088 * _exFade * _exPulse));
            }
            if (grazeOverdriveEdgePulse.activeUntil > nowR368 && !(st.settings && st.settings.powerSave)) {
              const _gProg = Math.max(0, Math.min(1, (nowR368 - grazeOverdriveEdgePulse.born) / Math.max(1, grazeOverdriveEdgePulse.dur)));
              const _gEnv = _gProg < 0.18 ? (_gProg / 0.18) : Math.max(0, 1 - (_gProg - 0.18) / 0.82);
              _cfDrawCachedEdgeGlow('grazeOd', 0.65, 0.75, '34,211,238', 0.58, '250,204,21', Math.min(0.09, 0.088 * _gEnv));
            }
            if (critStreakEdgePulse.activeUntil > nowR368 && !(st.settings && st.settings.powerSave)) {
              const _cProg = Math.max(0, Math.min(1, (nowR368 - critStreakEdgePulse.born) / Math.max(1, critStreakEdgePulse.dur)));
              const _cEnv = _cProg < 0.2 ? (_cProg / 0.2) : Math.max(0, 1 - (_cProg - 0.2) / 0.8);
              _cfDrawCachedEdgeGlow('critStreak', 0.67, 0.76, '192,132,252', 0.62, '250,204,21', Math.min(0.08, 0.078 * _cEnv));
            }
            if (st && st.mode === 'play') {
              const _curT428 = Number(st.time || 0);
              if (_curT428 < 2 && fullArsenalEdgePulse.firedThisRun) {
                fullArsenalEdgePulse.firedThisRun = false;
              }
              if (!fullArsenalEdgePulse.firedThisRun && st.player && st.player.weapons) {
                let _wSlots428 = 0;
                for (const _wk428 in st.player.weapons) {
                  if (Object.prototype.hasOwnProperty.call(st.player.weapons, _wk428) && st.player.weapons[_wk428]) _wSlots428++;
                }
                if (_wSlots428 >= 6 && window.__svCombatFeel && typeof window.__svCombatFeel.triggerFullArsenalMilestone === 'function') {
                  fullArsenalEdgePulse.firedThisRun = true;
                  window.__svCombatFeel.triggerFullArsenalMilestone(680);
                }
              }
            }
            if (fullArsenalEdgePulse.activeUntil > nowR368 && !(st.settings && st.settings.powerSave)) {
              const _faProg = Math.max(0, Math.min(1, (nowR368 - fullArsenalEdgePulse.born) / Math.max(1, fullArsenalEdgePulse.dur)));
              const _faEnv = _faProg < 0.18 ? (_faProg / 0.18) : Math.max(0, 1 - (_faProg - 0.18) / 0.82);
              _cfDrawCachedEdgeGlow('fullArsenal', 0.66, 0.74, '56,189,248', 0.58, '250,204,21', Math.min(0.08, 0.078 * _faEnv));
            }
            if (st && st.mode === 'play' && !st.ecoMode && !(st.settings && st.settings.powerSave) && Number(st.time || 0) >= 1140 && Number(st.time || 0) < 1200) {
              const _f60Beat = 0.5 + 0.5 * Math.sin(nowR368 * 0.0068);
              _cfDrawCachedEdgeGlow('final60s', 0.68, 0.80, '244,63,94', 0.45, '251,191,36', Math.min(0.09, 0.028 + _f60Beat * 0.062));
            }
            if (shieldShatterRing.activeUntil > nowR368) {
              const progS = 1 - Math.max(0, (shieldShatterRing.activeUntil - nowR368) / shieldShatterRing.dur);
              const cxS = canvas.width * 0.5;
              const cyS = canvas.height * 0.5;
              const baseR = Math.min(canvas.width, canvas.height) * 0.14;
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
              const _sTexC = _getCfBloomTex('cyan'), _sTexG = _getCfBloomTex('gold');
              const _sR1 = baseR + progS * 115, _sR2 = baseR * 0.65 + progS * 145;
              if (_sTexC) { ctx.globalAlpha = (1 - progS) * 0.34; ctx.drawImage(_sTexC, cxS - _sR1, cyS - _sR1, _sR1 * 2, _sR1 * 2); }
              if (_sTexG) { ctx.globalAlpha = (1 - progS) * 0.24; ctx.drawImage(_sTexG, cxS - _sR2, cyS - _sR2, _sR2 * 2, _sR2 * 2); }
              ctx.restore();
            }
            if (climaxRitual.activeUntil > nowR368) {
              const _ageR = nowR368 - climaxRitual.born;
              const _progR = Math.max(0, Math.min(1, _ageR / climaxRitual.dur));
              const _envR = _progR < 0.18 ? (_progR / 0.18) : Math.max(0, 1 - (_progR - 0.18) / 0.82);
              const _cxR = climaxRitual.x || (canvas.width * 0.5);
              const _cyR = climaxRitual.y || (canvas.height * 0.5);
              const _maxDimR = Math.max(canvas.width, canvas.height) * 0.72;
              const _kR = climaxRitual.kind;
              const _isBossR = _kR === 'boss_kill';
              const _archPalR = { barrage: ['#fde047', '#38bdf8'], heavy: ['#fb923c', '#f43f5e'], melee: ['#f472b6', '#c084fc'], elemental: ['#34d399', '#38bdf8'] };
              const _apR = (_kR === 'fusion' && _archPalR[climaxRitual.archetype]) ? _archPalR[climaxRitual.archetype] : null;
              const _cA = _apR ? _apR[0] : (_kR === 'shield_break' ? '#c084fc' : (_kR === 'relic_drop' ? '#fbbf24' : (_kR === 'graze_overdrive' ? '#38bdf8' : '#fde047')));
              const _cB = _apR ? _apR[1] : (_kR === 'relic_drop' ? '#fef08a' : (_kR === 'graze_overdrive' ? '#fde047' : '#38bdf8'));
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              // 1) Subtle radial spotlight focus vignette (zero whiteout, boosts readability)
              if (_progR < 0.45) {
                const _vigA = (1 - _progR / 0.45) * (_isBossR ? 0.24 : (_kR === 'graze_overdrive' ? 0.14 : 0.18));
                const _vigTex = _cfGetCachedEdgeTex('ritualVig', 0.14, null, 'rgba(4,8,22,0)', null, 'rgba(4,8,22,1)');
                if (_vigTex) {
                  ctx.save();
                  ctx.globalAlpha = _vigA;
                  ctx.drawImage(_vigTex, 0, 0, canvas.width, canvas.height);
                  ctx.restore();
                }
              }
              // 2) Rotating tapered radial light beams (additive, capped alpha <= 0.22 for <1% overexposure)
              ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
              const _rays = _isBossR ? 12 : (_kR === 'graze_overdrive' ? 8 : 10);
              const _rot = _progR * (_kR === 'graze_overdrive' ? 0.68 : 0.48);
              const _beamLen = (110 + _progR * _maxDimR * (_kR === 'graze_overdrive' ? 0.52 : 0.65));
              for (let _ri = 0; _ri < _rays; _ri++) {
                const _ang = _rot + (_ri * Math.PI * 2) / _rays;
                const _halfW = _isBossR ? 0.042 : 0.032;
                ctx.globalAlpha = _envR * ((_ri & 1) ? 0.22 : 0.16);
                ctx.fillStyle = (_ri & 1) ? _cA : _cB;
                ctx.beginPath();
                ctx.moveTo(_cxR, _cyR);
                ctx.lineTo(_cxR + Math.cos(_ang - _halfW) * _beamLen, _cyR + Math.sin(_ang - _halfW) * _beamLen);
                ctx.lineTo(_cxR + Math.cos(_ang + _halfW) * _beamLen, _cyR + Math.sin(_ang + _halfW) * _beamLen);
                ctx.closePath();
                ctx.fill();
              }
              // 3) R401 [蓝队·升级]: Soft feathered radial bloom pulse (replaces flat single-color shockwave rings)
              const _bloomR = 48 + _progR * (_isBossR ? 220 : 165);
              const _bPalKey = _isBossR ? 'rose' : (_kR === 'graze_overdrive' ? 'cyan' : (_kR === 'relic_drop' ? 'violet' : 'gold'));
              const _bTex = _getCfBloomTex(_bPalKey);
              if (_bTex) {
                ctx.globalAlpha = _envR * 0.26;
                ctx.drawImage(_bTex, _cxR - _bloomR, _cyR - _bloomR, _bloomR * 2, _bloomR * 2);
              }
              // 4) R417 BP-R417-1 [蓝队·增值]: Zero-DOM radial screen-edge afterglow pulse on fusion completion (capped alpha<=0.13, eco-gated)
              if (_kR === 'fusion') {
                const _fEdgeTex = _cfGetCachedEdgeTex('fusEdge_' + String(_cA) + '_' + String(_cB), 0.56, 0.76, 'rgba(0,0,0,0)', _cB, _cA);
                if (_fEdgeTex) {
                  ctx.globalAlpha = _envR * 0.13;
                  ctx.drawImage(_fEdgeTex, 0, 0, canvas.width, canvas.height);
                }
              }
              ctx.restore();
            }
            if (coneImpactFlash.activeUntil > nowR368) {
              const progC = 1 - Math.max(0, (coneImpactFlash.activeUntil - nowR368) / coneImpactFlash.dur);
              const rW = (coneImpactFlash.isBoss ? 86 : 56) + progC * (coneImpactFlash.isBoss ? 68 : 42);
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
              const _cTex = _getCfBloomTex(coneImpactFlash.isBoss ? 'gold' : 'cyan');
              if (_cTex) {
                const _cxC = coneImpactFlash.x + Math.cos(coneImpactFlash.angle) * rW * 0.65;
                const _cyC = coneImpactFlash.y + Math.sin(coneImpactFlash.angle) * rW * 0.65;
                const _cr = Math.max(18, rW * 0.72);
                ctx.globalAlpha = (1 - progC) * 0.30;
                ctx.drawImage(_cTex, _cxC - _cr, _cyC - _cr, _cr * 2, _cr * 2);
              }
              ctx.restore();
            }
            let _hasConeSparks = false;
            for (let _ci = 0; _ci < CONE_SPARK_SLOTS; _ci++) {
              const _durC = _coneSparkData[_ci * 6 + 5];
              if (_durC > 0 && (nowR368 - _coneSparkData[_ci * 6 + 4]) < _durC) { _hasConeSparks = true; break; }
            }
            if (_hasConeSparks) {
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
              ctx.lineWidth = 2;
              for (let _ci = 0; _ci < CONE_SPARK_SLOTS; _ci++) {
                const _off = _ci * 6;
                const _durC = _coneSparkData[_off + 5];
                if (_durC <= 0) continue;
                const _age = nowR368 - _coneSparkData[_off + 4];
                if (_age < 0 || _age >= _durC) { _coneSparkData[_off + 5] = 0; continue; }
                const _t = _age / 1000;
                const _rem = 1 - _age / _durC;
                const _px = _coneSparkData[_off] + _coneSparkData[_off + 2] * _t;
                const _py = _coneSparkData[_off + 1] + _coneSparkData[_off + 3] * _t;
                ctx.globalAlpha = _rem * 0.36;
                ctx.strokeStyle = (_ci & 1) ? '#fde047' : '#7dd3fc';
                ctx.beginPath();
                ctx.moveTo(_px, _py);
                ctx.lineTo(_px - _coneSparkData[_off + 2] * 0.028, _py - _coneSparkData[_off + 3] * 0.028);
                ctx.stroke();
              }
              ctx.restore();
            }
            const _curEliteK = Number(st.eliteKills || 0);
            if (_lastEliteKillCount >= 0 && _curEliteK > _lastEliteKillCount) {
              triggerConeImpact(canvas.width * 0.5, canvas.height * 0.5, (nowR368 * 0.007) % (Math.PI * 2), false);
            }
            _lastEliteKillCount = _curEliteK;
            const _abS = st.activeBoss;
            if (_abS && !_abS.dead) {
              const curSh = Number(_abS.shield || 0);
              if (_lastBossShieldVal > 0 && curSh <= 0) {
                triggerShieldShatter();
                triggerConeImpact(canvas.width * 0.5, canvas.height * 0.5, -Math.PI * 0.5, true);
              }
              _lastBossShieldVal = curSh;
            } else {
              _lastBossShieldVal = -1;
            }
            const nextBossSec = Number(st.nextBossTime || st.bossAt || 180);
            const tRemBoss = nextBossSec - Number(st.time || 0);
            if (!st.bossSpawned && tRemBoss > 0 && tRemBoss <= 10) {
              const pulseB = 0.5 + 0.5 * Math.sin(nowR368 * 0.012);
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.strokeStyle = '#f43f5e';
              ctx.globalAlpha = 0.08 + pulseB * 0.14;
              ctx.lineWidth = 4;
              ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
              ctx.restore();
            }
          }
          if (killEdgePulse.activeUntil > performance.now() && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const remP = Math.max(0, (killEdgePulse.activeUntil - performance.now()) / killEdgePulse.dur);
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.strokeStyle = killEdgePulse.color;
            ctx.globalAlpha = remP * killEdgePulse.intensity;
            ctx.lineWidth = Math.max(6, Math.min(canvas.width, canvas.height) * 0.018);
            ctx.strokeRect(0, 0, canvas.width, canvas.height);
            ctx.restore();
          }
          if ((shockwaveActiveCount > 0 || sparkActiveCount > 0) && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const now = performance.now();
            const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const vw = canvas.width / dpr, vh = canvas.height / dpr;
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.translate(vw * 0.5, vh * 0.5);
            ctx.scale(zoom, zoom);
            ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
            for (let si = 0; si < SPARK_POOL_SIZE; si++) {
              const sp = sparkPool[si];
              if (!sp.active) continue;
              const age = (now - sp.born) / sp.dur;
              if (age >= 1) { sp.active = false; continue; }
              const sx = sp.x + sp.vx * age;
              const sy = sp.y + sp.vy * age;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx - sp.vx * 0.08, sy - sp.vy * 0.08);
              ctx.strokeStyle = sp.color;
              ctx.globalAlpha = Math.max(0, (1 - age) * 0.92);
              ctx.lineWidth = Math.max(1.2, 2.8 * (1 - age));
              ctx.stroke();
            }
            let aliveSw = 0;
            for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
              const sw = shockwaves[i];
              if (!sw.active) continue;
              const t = (now - sw.born) / sw.dur;
              if (t >= 1) { sw.active = false; continue; }
              aliveSw++;
              const r = 18 + (sw.maxR - 18) * (1 - Math.pow(1 - t, 2));
              const _swTex = _getCfBloomTex(_cfBloomKindForColor(sw.color));
              if (_swTex) { ctx.globalAlpha = Math.max(0, (1 - t) * 0.36); ctx.drawImage(_swTex, sw.x - r, sw.y - r, r * 2, r * 2); }
            }
            shockwaveActiveCount = aliveSw;
            ctx.restore();
          }
        } catch (_) { _reportCfErr(_); }
        return res;
      };
      wrapped.__svShockwaveWrapped = true;
      window.render = wrapped;
    } catch (_) { _reportCfErr(_); }
  }
  setTimeout(patchRenderForShockwaves, 350);

  // M370-C2: Non-blocking Kill-Streak Tier Highlight Popup (50 / 150 / 300 / 500 kills)
  const STREAK_TIERS = [
    { kills: 50, label: '⚡ 50 连杀 · 割草起步！', labelEn: '⚡ 50 Streak · Warming Up!', color: '#38bdf8' },
    { kills: 150, label: '🔥 150 连杀 · 火力全开！', labelEn: '🔥 150 Streak · Full Firepower!', color: '#fb923c' },
    { kills: 300, label: '💥 300 连杀 · 无双清屏！', labelEn: '💥 300 Streak · Unstoppable!', color: '#facc15' },
    { kills: 500, label: '👑 500 连杀 · 超载神话！', labelEn: '👑 500 Streak · Overdrive Myth!', color: '#e879f9' },
  ];
  let streakTierIdx = 0;
  let streakToastTimer = null;
  const streakEl = document.createElement('div');
  streakEl.id = 'svKillStreakCallout';
  streakEl.style.cssText = 'position:fixed;top:116px;left:50%;transform:translateX(-50%) scale(0.92);z-index:43;padding:4px 12px;border-radius:999px;background:rgba(12,18,40,0.92);border:1.5px solid rgba(56,189,248,0.8);color:#e0f2fe;font:800 12px/1.25 system-ui,-apple-system,sans-serif;pointer-events:none;white-space:nowrap;opacity:0;transition:opacity 0.2s ease,transform 0.2s ease;box-shadow:0 4px 16px rgba(0,0,0,0.45);';
  document.body.appendChild(streakEl);
  _svCss('body:has(.overlay.show) #svKillStreakCallout,body:has(#tutCard.show) #svKillStreakCallout{display:none!important;}body.sv-boss-active #svKillStreakCallout{top:154px!important;}@media (max-width:560px){body.sv-boss-active #svKillStreakCallout,body.sv-boss-active #svKillMilestoneBanner{display:none!important;}}');

  function showKillStreakCallout(label, color, tierKills) {
    try {
      const tc = _cfGetEl('tutCard');
      if (tc && tc.offsetWidth > 0 && tc.offsetHeight > 0 && getComputedStyle(tc).display !== 'none' && parseFloat(getComputedStyle(tc).opacity) > 0.05) {
        streakEl.style.opacity = '0';
        return;
      }
    } catch (_) { _reportCfErr(_); }
    streakEl.dataset.tierKills = tierKills ? String(tierKills) : '';
    if (tierKills) {
      const _tMatch = STREAK_TIERS.find(function (t) { return t.kills === Number(tierKills); });
      streakEl.textContent = _tMatch ? (_cfIsEn() ? (_tMatch.labelEn || _tMatch.label) : _tMatch.label) : label;
    } else {
      streakEl.textContent = label;
    }
    streakEl.style.borderColor = color || '#38bdf8';
    streakEl.style.color = color || '#e0f2fe';
    streakEl.style.opacity = '1';
    streakEl.style.transform = 'translateX(-50%) scale(1)';
    try { document.body.classList.add('sv-streak-banner-active'); } catch (_) { _reportCfErr(_); }
    clearTimeout(streakToastTimer);
    streakToastTimer = setTimeout(function () {
      streakEl.style.opacity = '0';
      streakEl.style.transform = 'translateX(-50%) scale(0.92)';
      try {
        const km = _cfGetEl('svKillMilestoneBanner');
        if (!km || km.style.display === 'none' || km.style.opacity === '0') {
          document.body.classList.remove('sv-streak-banner-active');
        }
      } catch (_) { _reportCfErr(_); }
    }, 1350);
  }
  // M672: killStreak watcher folded into unified 300ms loop

  // M394-C1: Golden Dual-Ring Shockwave Ripple on Super-Weapon Evolution (0.45s, zero-alloc)
  const evoGoldRipple = { startTs: 0, durMs: 450 };
  function triggerEvoGoldRipple() {
    const _stG = getState(); if (_stG && _stG.player && window.__svPlayerVfxGate && !window.__svPlayerVfxGate(_stG.player, 'pulse', 0.35)) return;
    const st = getState();
    if (st && st.ecoMode) return;
    evoGoldRipple.startTs = Date.now();
  }
  function drawEvoGoldRipple() {
    if (!evoGoldRipple.startTs) return;
    const elapsed = Date.now() - evoGoldRipple.startTs;
    if (elapsed < 0 || elapsed >= evoGoldRipple.durMs) { evoGoldRipple.startTs = 0; return; }
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode || typeof ctx === 'undefined' || !ctx || typeof canvas === 'undefined' || !canvas) return;
    const t = elapsed / evoGoldRipple.durMs;
    const ease = 1 - Math.pow(1 - t, 3);
    const alpha = Math.max(0, 1 - t);
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;
    const maxR = Math.min(canvas.width, canvas.height) * 0.44;
    const _dprE = Math.max(1, (window.__svGetDpr ? window.__svGetDpr() : 1));
    const _zmE = Number(st.cam && st.cam.zoom) || Number(window.__svLiveZoom) || 0.86;
    const _footCy = cy + (st.player ? (st.player.r || 15) : 15) * 2.6 * _zmE * _dprE;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(cx, _footCy);
    ctx.scale(1, 0.48);
    ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
    const _eTexG = _getCfBloomTex('gold'), _eTexM = _getCfBloomTex('mint');
    const _eR1 = 28 + maxR * ease, _eR2 = 16 + maxR * 0.68 * ease;
    if (_eTexG) { ctx.globalAlpha = alpha * 0.42; ctx.drawImage(_eTexG, -_eR1, -_eR1, _eR1 * 2, _eR1 * 2); }
    if (_eTexM) { ctx.globalAlpha = alpha * 0.36; ctx.drawImage(_eTexM, -_eR2, -_eR2, _eR2 * 2, _eR2 * 2); }
    ctx.restore();
  }
  function patchRenderForEvoRipple() {
    try {
      if (typeof window.render !== 'function' || window.render.__svEvoRippleWrapped) return;
      const orig = window.render;
      const wrapped = function () {
        const res = orig.apply(this, arguments);
        try { drawEvoGoldRipple(); drawEliteMagnetBurst(); drawCornerGlowPulse(); drawDashDodgeFlash(); } catch (err) { try { const _k = 'combatFeelRender|' + (err && err.message ? err.message : String(err)); if (window.__svLastVfxError !== _k) { window.__svLastVfxError = _k; window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1; } } catch (_) { _reportCfErr(_); } }
        return res;
      };
      wrapped.__svEvoRippleWrapped = true;
      window.render = wrapped;
    } catch (err) { _reportModErr('combatFeel', 'patchRender', err); }
  }
  setTimeout(patchRenderForEvoRipple, 420);

  // M398-C2: Elite Kill Canvas Golden Magnet-Streak Micro-Burst (zero-alloc fixed 12-ray pool, eco/auto-idle off)
  const eliteMagnetBurst = { startTs: 0, durMs: 380, rays: Array.from({ length: 12 }, (_, i) => ({ ang: (Math.PI * 2 * i) / 12 + (i % 2 ? 0.14 : -0.14), len: 54 + (i % 3) * 22 })) };
  let lastEliteKillCnt = -1;
  function triggerEliteMagnetBurst() {
    const st = getState();
    if (st && (st.ecoMode || (st.settings && st.settings.lightAutoMove))) return;
    eliteMagnetBurst.startTs = Date.now();
    triggerCornerGlowPulse('#fde047');
  }
  function drawEliteMagnetBurst() {
    if (!eliteMagnetBurst.startTs) return;
    const elapsed = Date.now() - eliteMagnetBurst.startTs;
    if (elapsed < 0 || elapsed >= eliteMagnetBurst.durMs) { eliteMagnetBurst.startTs = 0; return; }
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode || typeof ctx === 'undefined' || !ctx || typeof canvas === 'undefined' || !canvas) return;
    const t = elapsed / eliteMagnetBurst.durMs;
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;
    const alpha = Math.max(0, 1 - t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < eliteMagnetBurst.rays.length; i++) {
      const r = eliteMagnetBurst.rays[i];
      const distOut = r.len * (1.15 - t * 0.85);
      const distIn = Math.max(10, distOut - 26 * alpha);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(r.ang) * distOut, cy + Math.sin(r.ang) * distOut);
      ctx.lineTo(cx + Math.cos(r.ang) * distIn, cy + Math.sin(r.ang) * distIn);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(250, 204, 21, ' + (alpha * 0.9).toFixed(3) + ')' : 'rgba(56, 189, 248, ' + (alpha * 0.85).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.5, 3.2 * alpha);
      ctx.stroke();
    }
    ctx.restore();
  }


  // M403-C1: Super-Weapon 200-Kill Neon Top Ribbon Pulse + Bass Echo (ecoMode/mute auto-converged)
  let lastSuper200Bucket = 0;
  const NEON_RIBBON_PALETTE = ['#38bdf8', '#e879f9', '#fde047'];
  function triggerSuper200NeonPulse(bucketIdx) {
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode) return false;
    const col = NEON_RIBBON_PALETTE[(Number(bucketIdx) || 0) % NEON_RIBBON_PALETTE.length];
    triggerTopStreamer(col);
    triggerKillPulse(col, 0.28);
    if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playSuperKillBassEcho === 'function') {
      window.__svAudioFeedback.playSuperKillBassEcho();
    }
    return true;
  }


  // M406-C1: 0.35s Four-Corner Micro-Glow Pulse on Elite Kill / Super-Weapon Max (Canvas zero-alloc, ecoMode off)
  const cornerGlowPulse = { startTs: 0, durMs: 350, color: '#38bdf8' };
  function triggerCornerGlowPulse(color) {
    const st = getState();
    if (st && (st.ecoMode || (st.settings && st.settings.lightAutoMove))) return false;
    cornerGlowPulse.color = color || '#38bdf8';
    cornerGlowPulse.startTs = Date.now();
    return true;
  }
  function drawCornerGlowPulse() {
    if (!cornerGlowPulse.startTs) return;
    const elapsed = Date.now() - cornerGlowPulse.startTs;
    if (elapsed < 0 || elapsed > cornerGlowPulse.durMs) { cornerGlowPulse.startTs = 0; return; }
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode) return;
    const canvas = _cfGetCanvas();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const t = elapsed / cornerGlowPulse.durMs;
    const alpha = Math.sin(t * Math.PI) * 0.65;
    const w = canvas.width;
    const h = canvas.height;
    const r = Math.min(w, h) * 0.08 + t * 18;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const _cgTex = _getCfBloomTex(_cfBloomKindForColor(cornerGlowPulse.color));
    if (_cgTex) {
      ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
      ctx.globalAlpha = Math.max(0, Math.min(0.32, alpha * 0.42));
      ctx.drawImage(_cgTex, -r, -r, r * 2, r * 2); ctx.drawImage(_cgTex, w - r, -r, r * 2, r * 2);
      ctx.drawImage(_cgTex, w - r, h - r, r * 2, r * 2); ctx.drawImage(_cgTex, -r, h - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // M412-C1: 0.28s Silver-Blue Dash Near-Bullet Afterimage Flash + Wind Whoosh (Canvas zero-alloc, ecoMode off)
  const dashDodgeFlash = { startTs: 0, durMs: 280 };
  let lastDashCdSeen = 0;
  function triggerDashDodgeFlash() {
    const _stG = getState(); if (_stG && _stG.player && window.__svPlayerVfxGate && !window.__svPlayerVfxGate(_stG.player, 'dodge', 0.24)) return;
    const st = getState();
    if (st && (st.ecoMode || (st.settings && st.settings.lightAutoMove))) return false;
    dashDodgeFlash.startTs = Date.now();
    if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playDashWindWhoosh === 'function') {
      window.__svAudioFeedback.playDashWindWhoosh();
    }
    return true;
  }
  function drawDashDodgeFlash() {
    if (!dashDodgeFlash.startTs) return;
    const elapsed = Date.now() - dashDodgeFlash.startTs;
    if (elapsed < 0 || elapsed > dashDodgeFlash.durMs) { dashDodgeFlash.startTs = 0; return; }
    const st = getState();
    if (!st || st.mode !== 'play' || st.ecoMode) return;
    const canvas = _cfGetCanvas();
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (!ctx) return;
    const t = elapsed / dashDodgeFlash.durMs;
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;
    const alpha = Math.max(0, (1 - t) * 0.78);
    const _stD = getState();
    const _dprD = Math.max(1, (window.__svGetDpr ? window.__svGetDpr() : 1));
    const _zmD = (_stD && _stD.cam && Number(_stD.cam.zoom)) || Number(window.__svLiveZoom) || 0.86;
    const _footCyD = cy + (_stD && _stD.player ? (_stD.player.r || 15) : 15) * 2.6 * _zmD * _dprD;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(cx, _footCyD);
    ctx.scale(1, 0.48);
    const _ddTex = _getCfBloomTex('silver');
    if (_ddTex) {
      const _ddR = 32 + t * 76;
      ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
      ctx.globalAlpha = alpha * 0.36;
      ctx.drawImage(_ddTex, -_ddR, -_ddR * 0.72, _ddR * 2, _ddR * 1.44);
    }
    ctx.restore();
  }
  // M672: dashDodge watcher folded into primary 120ms loop

  // M415-C1: First 1000-kill milestone 0.5s full-screen subtle golden shock ring + low-freq triumph chord
  let kill1000Triggered = false;
  function triggerKill1000ShockRing() {
    const st = getState();
    if (!st || st.mode !== 'play' || st.paused || st.ecoMode) return false;
    let ring = _cfGetEl('svKill1000ShockRing');
    if (!ring) {
      ring = document.createElement('div');
      ring.id = 'svKill1000ShockRing';
      ring.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:48;opacity:0;box-shadow:inset 0 0 22px 3px rgba(250,204,21,0.28),inset 0 0 42px 6px rgba(245,158,11,0.14);border:1.5px solid rgba(253,224,71,0.38);transition:opacity 0.22s ease-out;';
      document.body.appendChild(ring);
    }
    ring.style.opacity = '1';
    setTimeout(function () { try { ring.style.opacity = '0'; } catch (_) { _reportCfErr(_); } }, 500);
    if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill1000TriumphChord === 'function') {
      window.__svAudioFeedback.playKill1000TriumphChord();
    }
    return true;
  }


  // M418-C1: Boss kill 0.45s radial gold-blue clear wave + victory chord tail (ecoMode auto-converged)
  let bossKillWaveSeen = false;
  // R385 [红队·减法]: Replaced legacy DOM #svBossKillGoldBlueWave & #svEvoSynthCornerPulse with zero-DOM Canvas triggerClimaxRitual
  function triggerBossKillGoldBlueWave() {
    if (window.__svCombatVfx && typeof window.__svCombatVfx.triggerClimaxBeat === 'function') {
      const b = window.__svCombatVfx.triggerClimaxBeat('boss_kill');
      if (b && b.ok) return Boolean(b.ritual || b.starburst);
    }
    const r = triggerClimaxRitual('boss_kill');
    if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossKillVictoryTail === 'function') {
      window.__svAudioFeedback.playBossKillVictoryTail();
    }
    return Boolean(r && r.triggered);
  }
  function triggerEvoSynthCornerPulse() {
    const r = triggerClimaxRitual('fusion');
    return Boolean(r && r.triggered);
  }

  function triggerEliteCritStar(dx, dy) {
    try {
      const st = getState();
      if (st && st.ecoMode) return false;
      ensureEliteStarPool();
      if (!eliteStarPool.length) return false;
      const node = eliteStarPool[eliteStarCursor % ELITE_STAR_POOL_SIZE];
      eliteStarCursor = (eliteStarCursor + 1) % ELITE_STAR_POOL_SIZE;
      const cx = Math.round(window.innerWidth * 0.5 + (Number(dx) || 0));
      const cy = Math.round(window.innerHeight * 0.5 + (Number(dy) || 0));
      node.style.left = cx + 'px';
      node.style.top = cy + 'px';
      node.classList.remove('active');
      void node.offsetWidth;
      node.classList.add('active');
      return true;
    } catch (_) { return false; }
  }


  // M427-C2: First 500-kill 0.35s bottom cyan-gold light sweep ribbon + surge tone (eco/mute auto-converged)
  let kill500El = null;
  let kill500Timer = null;
  let kill500Fired = false;
  function ensureKill500El() {
    if (kill500El) return kill500El;
    try {
      _svCss('@keyframes svKill500SweepAnim{0%{opacity:0;transform:scaleX(0.15);}30%{opacity:0.95;transform:scaleX(1);}100%{opacity:0;transform:scaleX(1.1);}}#svKill500SweepBar{position:fixed;left:12%;right:12%;bottom:6px;height:6px;border-radius:999px;pointer-events:none;z-index:95;opacity:0;background:linear-gradient(90deg,transparent,#22d3ee 28%,#fde047 50%,#22d3ee 72%,transparent);box-shadow:0 0 18px rgba(34,211,238,0.85);}#svKill500SweepBar.active{animation:svKill500SweepAnim 0.35s ease-out forwards;}');
      kill500El = document.createElement('div');
      kill500El.id = 'svKill500SweepBar';
      document.body.appendChild(kill500El);
    } catch (_) { _reportCfErr(_); }
    return kill500El;
  }
  function triggerKill500Sweep() {
    try {
      const st = getState();
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill500Surge === 'function') {
        window.__svAudioFeedback.playKill500Surge();
      }
      if (st && st.ecoMode) return true;
      const el = ensureKill500El();
      if (!el) return false;
      el.classList.remove('active');
      void el.offsetWidth;
      el.classList.add('active');
      if (kill500Timer) clearTimeout(kill500Timer);
      kill500Timer = setTimeout(function () { if (el) el.classList.remove('active'); }, 380);
      return true;
    } catch (_) { return false; }
  }



  // M430-C2: Graze overdrive burst 0.3s ice-blue radial ring reusing pooled shockwave (zero alloc)
  let lastGrazeActSeen = 0;
  function triggerGrazeIceRing() {
    try {
      const st = getState();
      if (st && st.ecoMode) return false;
      triggerShockwave('rgba(56, 189, 248, 0.92)', 210);
      return true;
    } catch (_) { return false; }
  }



  // M433-C2: First 3-minute survival breakthrough 0.35s top cyan-gold ribbon + chord (eco/mute auto-converged)
  let survive3mEl = null;
  let survive3mTimer = null;
  let survive3mFired = false;
  function ensureSurvive3mEl() {
    if (survive3mEl) return survive3mEl;
    try {
      _svCss('@keyframes svSurvive3mAnim{0%{opacity:0;transform:scaleX(0.2);}30%{opacity:0.95;transform:scaleX(1);}100%{opacity:0;transform:scaleX(1.08);}}#svSurvive3mRibbon{position:fixed;left:18%;right:18%;top:4px;height:5px;border-radius:999px;pointer-events:none;z-index:96;opacity:0;background:linear-gradient(90deg,transparent,#38bdf8 30%,#fde047 50%,#38bdf8 70%,transparent);box-shadow:0 0 16px rgba(56,189,248,0.85);}#svSurvive3mRibbon.active{animation:svSurvive3mAnim 0.35s ease-out forwards;}');
      survive3mEl = document.createElement('div');
      survive3mEl.id = 'svSurvive3mRibbon';
      document.body.appendChild(survive3mEl);
    } catch (_) { _reportCfErr(_); }
    return survive3mEl;
  }
  function triggerSurvive3mGlow() {
    try {
      const st = getState();
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playSurvive3mChord === 'function') {
        window.__svAudioFeedback.playSurvive3mChord();
      }
      if (st && st.ecoMode) return true;
      const el = ensureSurvive3mEl();
      if (!el) return false;
      el.classList.remove('active');
      void el.offsetWidth;
      el.classList.add('active');
      if (survive3mTimer) clearTimeout(survive3mTimer);
      survive3mTimer = setTimeout(function () { if (el) el.classList.remove('active'); }, 380);
      return true;
    } catch (_) { return false; }
  }


  // M439-C2: First 1500-kill 0.35s top amber-gold breaker ribbon + bronze bell chord
  let kill1500El = null;
  let kill1500Timer = null;
  let kill1500Fired = false;
  function ensureKill1500El() {
    if (kill1500El) return kill1500El;
    try {
      _svCss('#svKill1500Ribbon{position:fixed;top:0;left:0;right:0;height:4px;z-index:114;pointer-events:none;opacity:0;background:linear-gradient(90deg,transparent,#f59e0b 25%,#fef08a 50%,#f59e0b 75%,transparent);box-shadow:0 0 14px rgba(245,158,11,0.75);transition:opacity 0.14s ease;}#svKill1500Ribbon.active{opacity:1;}');
      kill1500El = document.createElement('div');
      kill1500El.id = 'svKill1500Ribbon';
      kill1500El.setAttribute('aria-hidden', 'true');
      document.body.appendChild(kill1500El);
    } catch (_) { _reportCfErr(_); }
    return kill1500El;
  }
  function triggerKill1500Glow() {
    try {
      const st = getState();
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill1500BellChord === 'function') {
        window.__svAudioFeedback.playKill1500BellChord();
      }
      if (st && st.ecoMode) return true;
      const el = ensureKill1500El();
      if (!el) return false;
      el.classList.remove('active');
      void el.offsetWidth;
      el.classList.add('active');
      if (kill1500Timer) clearTimeout(kill1500Timer);
      kill1500Timer = setTimeout(function () { if (el) el.classList.remove('active'); }, 350);
      return true;
    } catch (_) { return false; }
  }


  // M445-C1: First weapon fusion 0.45s purple-gold starlight sweep on #weaponBar slots (eco auto-converged)
  let evoSlotSweepFired = false;
  let evoSlotStyleReady = false;
  function triggerEvoSlotSweep() {
    try {
      const st = getState();
      if (st && st.ecoMode) return true;
      if (!evoSlotStyleReady && document.head) {
        evoSlotStyleReady = true;
        _svCss('@keyframes svEvoSlotSweepAnim{0%{box-shadow:0 0 0 0 rgba(192,132,252,0.0);border-color:rgba(250,204,21,0.95);}45%{box-shadow:0 0 16px 3px rgba(192,132,252,0.88),inset 0 0 10px rgba(250,204,21,0.75);border-color:#fef08a;}100%{box-shadow:0 0 0 0 rgba(192,132,252,0.0);}}.sv-evo-slot-sweep{animation:svEvoSlotSweepAnim 0.45s ease-out 1!important;}');
      }
      const wb = _cfGetEl('weaponBar');
      if (!wb) return false;
      const target = (wb.children && wb.children.length) ? wb.children[0] : wb;
      target.classList.remove('sv-evo-slot-sweep');
      void target.offsetWidth;
      target.classList.add('sv-evo-slot-sweep');
      setTimeout(function () { try { target.classList.remove('sv-evo-slot-sweep'); } catch (_) { _reportCfErr(_); } }, 480);
      return true;
    } catch (_) { return false; }
  }


  // M690 [红队·减法]: Folded 300ms milestone loop into unified combat-feel tick (-1 setInterval)
  window.__svCombatMilestoneTick = function () {
    try {
      const st = getState();
      if (!st || st.mode !== 'play') {
        lastEliteKillCnt = -1;
        lastSuper200Bucket = 0;
        if (st && (st.mode === 'start' || st.mode === 'menu')) {
          kill1000Triggered = false;
          bossKillWaveSeen = false;
        }
        return;
      }
      const kills = Number(st.kills || 0);
      const t = Number(st.time || 0);
      const ek = Number(st.eliteKills || (st.stats && st.stats.eliteKills) || 0);
      if (lastEliteKillCnt >= 0 && ek > lastEliteKillCnt) triggerEliteMagnetBurst();
      lastEliteKillCnt = ek;

      const comboCnt = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      if (comboCnt > 0) {
        const bucket = Math.floor(kills / 200);
        if (bucket > 0 && bucket > lastSuper200Bucket) {
          lastSuper200Bucket = bucket;
          triggerSuper200NeonPulse(bucket);
        }
      }
      if (kills < 50) kill500Fired = false;
      else if (!kill500Fired && kills >= 500) { kill500Fired = true; triggerKill500Sweep(); }
      if (!kill1000Triggered && kills >= 1000) { kill1000Triggered = true; triggerKill1000ShockRing(); }
      if (kills < 20) kill1500Fired = false;
      else if (!kill1500Fired && kills >= 1500) { kill1500Fired = true; triggerKill1500Glow(); }

      const defeated = Boolean(st.bossDefeated);
      if (defeated && !bossKillWaveSeen) { bossKillWaveSeen = true; triggerBossKillGoldBlueWave(); }
      else if (!defeated) bossKillWaveSeen = false;

      const g = window.__svGraze && typeof window.__svGraze.getStats === 'function' ? window.__svGraze.getStats() : null;
      const acts = Number(g && g.totalActivations || 0);
      if (acts < lastGrazeActSeen) lastGrazeActSeen = acts;
      else if (acts > lastGrazeActSeen) { lastGrazeActSeen = acts; triggerGrazeIceRing(); }

      if (t < 30) survive3mFired = false;
      else if (!survive3mFired && t >= 180) { survive3mFired = true; triggerSurvive3mGlow(); }
      if (t < 15) evoSlotSweepFired = false;
      else if (!evoSlotSweepFired && comboCnt >= 1) { evoSlotSweepFired = true; triggerEvoSlotSweep(); }
      if (!st.paused && !st.ecoMode && !_cfHasOverlay()) {
        if (kills < 10) { streakTierIdx = 0; }
        else {
          if (comboCnt > 0 && kills - lastComboKillSample >= 6) {
            lastComboKillSample = kills;
            spawnCritPop((Math.random() - 0.5) * 90, -28 - Math.random() * 24, 1800 + Math.floor(Math.random() * 1400), true);
            triggerSuperKillFlash('#38bdf8');
          } else if (kills < lastComboKillSample) {
            lastComboKillSample = kills;
          }
          if (streakEl.style.opacity === '1' && streakEl.dataset.tierKills) {
            const _tk = Number(streakEl.dataset.tierKills);
            const _tm = STREAK_TIERS.find(function (t) { return t.kills === _tk; });
            if (_tm) { const _want = _cfIsEn() ? (_tm.labelEn || _tm.label) : _tm.label; if (streakEl.textContent !== _want) streakEl.textContent = _want; }
          }
          while (streakTierIdx < STREAK_TIERS.length && kills >= STREAK_TIERS[streakTierIdx].kills) {
            const tier = STREAK_TIERS[streakTierIdx];
            streakTierIdx++;
            showKillStreakCallout(_cfIsEn() ? (tier.labelEn || tier.label) : tier.label, tier.color, tier.kills);
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKillMilestoneScale === 'function') window.__svAudioFeedback.playKillMilestoneScale(streakTierIdx - 1);
            if (tier.kills >= 100) triggerTopStreamer(tier.color);
          }
        }
      }
    } catch (_) { _reportCfErr(_); }
  };

  window.__svCombatFeel = {
    get moduleErrMonitorReady() { return !!(window.__svCombatFeel); },
    get climaxRitualReady() { return !!(window.__svCombatFeel); },
    // R434 [蓝队·增值] BP-R434-1: 8-family starter weapon archetype tactile impulse, micro-hitstop & audio link (0 DOM, 0 .arc)
    get archetypeImpactReady() { return !!(window.__svCombatFeel); },
    archetypeFamilyCount: 8,
    triggerArchetypeImpact: function (kind, dirX, dirY, isCrit) {
      try {
        const st = getState();
        const k = String(kind || 'rapid').toLowerCase();
        const arch = (k === 'heavy' || k === 'rail' || k === 'beam' || k === 'cannon' || k === 'orbital' || k === 'sniper') ? 'heavy'
          : ((k === 'blood' || k === 'blood_reaver' || k === 'crimson' || k === 'reaper') ? 'blood'
          : ((k === 'melee' || k === 'blade' || k === 'scythe' || k === 'chakram') ? 'melee'
          : ((k === 'frost' || k === 'cryo' || k === 'ice' || k === 'shatter' || k === 'elemental') ? 'frost'
          : ((k === 'lightning' || k === 'chain_arc' || k === 'arc' || k === 'thunder' || k === 'tesla' || k === 'volt') ? 'lightning'
          : ((k === 'swarm' || k === 'drone' || k === 'summon' || k === 'turret' || k === 'minion' || k === 'homing') ? 'swarm'
          : ((k === 'void' || k === 'gravity' || k === 'vortex' || k === 'singularity' || k === 'toxic' || k === 'zone' || k === 'nova') ? 'void' : 'rapid'))))));
        const eco = Boolean(st && st.ecoMode);
        if (!eco && window.__svAudioFeedback && typeof window.__svAudioFeedback.playWeaponArchetypeImpact === 'function') {
          window.__svAudioFeedback.playWeaponArchetypeImpact(arch, Boolean(isCrit));
        }
        const _recMap = { heavy: 2.4, blood: 2.1, melee: 1.8, void: 1.6, lightning: 1.3, frost: 1.2, rapid: 0.9, swarm: 0.7 };
        const _hsMap = { heavy: 16, blood: 15, melee: 12, void: 11, lightning: 9, frost: 8, rapid: 5, swarm: 0 };
        const recoilPx = eco ? 0 : (_recMap[arch] != null ? _recMap[arch] : 0.9);
        const hitstopMs = eco ? 0 : (_hsMap[arch] != null ? _hsMap[arch] : 5);
        return { triggered: true, archetype: arch, recoilPx: recoilPx, hitstopMs: hitstopMs, ecoGated: eco, zeroDom: true };
      } catch (e) { _reportModErr('triggerArchetypeImpact', e); return { triggered: false, archetype: 'rapid', recoilPx: 0, hitstopMs: 0, ecoGated: true, zeroDom: true }; }
    },
    // R434 [蓝队·增值] BP-R434-2: Boss 3.0s stagger manual close-range burst pulse (0 DOM, 0 .arc, eco-gated)
    get bossStaggerCloseBurstReady() { return !!(window.__svCombatFeel); },
    triggerBossStaggerCloseBurst: function (distPx, isManual) {
      try {
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const manual = (typeof isManual === 'boolean') ? isManual : !(st && st.autoPlay);
        const d = Number(distPx);
        const inRange = Number.isFinite(d) && d >= 0 && d <= 320;
        if (!manual || !inRange) {
          return { triggered: false, active: false, ecoGated: eco, inRange: inRange, manual: manual, zeroDom: true };
        }
        const now = performance.now();
        if (!eco) {
          bossExposeAmberFocus.born = now;
          bossExposeAmberFocus.dur = Math.max(bossExposeAmberFocus.dur || 0, 1200);
          bossExposeAmberFocus.activeUntil = Math.max(bossExposeAmberFocus.activeUntil || 0, now + 1200);
          if (now - (window.__svLastStaggerCloseSfxTs || 0) >= 420) {
            window.__svLastStaggerCloseSfxTs = now;
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playWeaponArchetypeImpact === 'function') {
              window.__svAudioFeedback.playWeaponArchetypeImpact('blood', true);
            }
          }
        }
        // R435 BP-R435-2 [蓝队·增值]: Close-range manual Boss stagger risk-reward loop (dash CD -35% + graze +15%, 2.5s cooldown, 0 DOM)
        let dashTrimmed = false, grazeAdded = 0;
        if (!eco && d <= 190 && st && st.player && (now - (window.__svLastStaggerRewardTs || 0) >= 2500)) {
          window.__svLastStaggerRewardTs = now;
          if (Number(st.player.dashCd) > 0) {
            st.player.dashCd = Math.max(0, Number(st.player.dashCd) * 0.65);
            dashTrimmed = true;
          }
          if (window.__svGraze && typeof window.__svGraze.addCharge === 'function') {
            window.__svGraze.addCharge(15);
            grazeAdded = 15;
          } else if (typeof st.grazeCharge === 'number') {
            st.grazeCharge = Math.min(100, st.grazeCharge + 15);
            grazeAdded = 15;
          } else {
            st.grazeCharge = 15;
            grazeAdded = 15;
          }
        }
        return { triggered: true, active: !eco, ecoGated: eco, inRange: true, manual: true, hitstopMs: eco ? 0 : 14, alphaCap: 0.09, dashTrimmed: dashTrimmed, grazeAdded: grazeAdded, zeroDom: true };
      } catch (e) { _reportModErr('triggerBossStaggerCloseBurst', e); return { triggered: false, active: false, ecoGated: true, zeroDom: true }; }
    },
    triggerClimaxRitual: triggerClimaxRitual,
    get fusionAfterglowPulseReady() { return !!(window.__svCombatFeel); },
    get bossPhaseTelegraphReady() { return !!(window.__svCombatFeel); },
    triggerBossPhaseTelegraph: function (phase) {
      try {
        const ph = Math.max(2, Number(phase) || 2);
        const st = getState();
        const eco = Boolean(st && st.ecoMode);
        const now = performance.now();
        if (!eco) {
          bossPhaseEdgeTelegraph.phase = ph;
          bossPhaseEdgeTelegraph.born = now;
          bossPhaseEdgeTelegraph.activeUntil = now + bossPhaseEdgeTelegraph.dur;
        }
        let audioRes = null;
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossPhaseShiftSting === 'function') {
          audioRes = window.__svAudioFeedback.playBossPhaseShiftSting(ph);
        }
        return { triggered: true, phase: ph, ecoGated: eco, zeroDom: true, audioPlayed: Boolean(audioRes && audioRes.played) };
      } catch (_) { return { triggered: false, zeroDom: true }; }
    },
    get bossExposeFocusReady() { return !!(window.__svCombatFeel); },
    triggerBossExposeFocus: function (durationMs) {
      try {
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const dur = Math.max(800, Math.min(4500, Number(durationMs) || 3000));
        const now = performance.now();
        bossExposeAmberFocus.triggers++;
        if (!eco) {
          bossExposeAmberFocus.born = now;
          bossExposeAmberFocus.dur = dur;
          bossExposeAmberFocus.activeUntil = now + dur;
        } else {
          bossExposeAmberFocus.activeUntil = 0;
        }
        return { triggered: true, active: !eco, ecoGated: eco, alphaCap: 0.09, dur: dur, triggers: bossExposeAmberFocus.triggers, zeroDom: true };
      } catch (_) { return { triggered: false, active: false, ecoGated: true, alphaCap: 0.09, zeroDom: true }; }
    },
    getBossExposeFocusState: function () {
      const now = performance.now();
      return { active: bossExposeAmberFocus.activeUntil > now, remainingMs: Math.max(0, Math.round(bossExposeAmberFocus.activeUntil - now)), triggers: bossExposeAmberFocus.triggers, alphaCap: 0.09, zeroDom: true };
    },
    get grazeOverdrivePulseReady() { return !!(window.__svCombatFeel); },
    triggerGrazeOverdrivePulse: function (durationMs) {
      try {
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const dur = Math.max(360, Math.min(1200, Number(durationMs) || 680));
        const now = performance.now();
        grazeOverdriveEdgePulse.triggers++;
        if (!eco) {
          grazeOverdriveEdgePulse.born = now;
          grazeOverdriveEdgePulse.dur = dur;
          grazeOverdriveEdgePulse.activeUntil = now + dur;
        } else {
          grazeOverdriveEdgePulse.activeUntil = 0;
        }
        return { triggered: true, active: !eco, ecoGated: eco, alphaCap: 0.09, dur: dur, triggers: grazeOverdriveEdgePulse.triggers, zeroDom: true };
      } catch (_) { return { triggered: false, active: false, ecoGated: true, alphaCap: 0.09, zeroDom: true }; }
    },
    getGrazeOverdrivePulseState: function () {
      const now = performance.now();
      return { active: grazeOverdriveEdgePulse.activeUntil > now, remainingMs: Math.max(0, Math.round(grazeOverdriveEdgePulse.activeUntil - now)), triggers: grazeOverdriveEdgePulse.triggers, alphaCap: 0.09, zeroDom: true };
    },
    get critStreakPeakReady() { return !!(window.__svCombatFeel); },
    triggerCritStreakPeak: function (durationMs) {
      try {
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const dur = Math.max(320, Math.min(1000, Number(durationMs) || 560));
        const now = performance.now();
        critStreakEdgePulse.triggers++;
        if (!eco) {
          critStreakEdgePulse.born = now;
          critStreakEdgePulse.dur = dur;
          critStreakEdgePulse.activeUntil = now + dur;
        } else {
          critStreakEdgePulse.activeUntil = 0;
        }
        let audioRes = { played: false, zeroDom: true };
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playCritStreakOvertoneCue === 'function') {
          audioRes = window.__svAudioFeedback.playCritStreakOvertoneCue(false);
        }
        return { triggered: true, active: !eco, ecoGated: eco, alphaCap: 0.08, dur: dur, triggers: critStreakEdgePulse.triggers, audio: audioRes, zeroDom: true };
      } catch (_) { return { triggered: false, active: false, ecoGated: true, alphaCap: 0.08, zeroDom: true }; }
    },
    getCritStreakPeakState: function () {
      const now = performance.now();
      return { active: critStreakEdgePulse.activeUntil > now, remainingMs: Math.max(0, Math.round(critStreakEdgePulse.activeUntil - now)), triggers: critStreakEdgePulse.triggers, alphaCap: 0.08, zeroDom: true };
    },
    get fullArsenalMilestoneReady() { return !!(window.__svCombatFeel); },
    triggerFullArsenalMilestone: function (durationMs) {
      try {
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const dur = Math.max(360, Math.min(1100, Number(durationMs) || 680));
        const now = performance.now();
        fullArsenalEdgePulse.triggers++;
        fullArsenalEdgePulse.firedThisRun = true;
        if (!eco) {
          fullArsenalEdgePulse.born = now;
          fullArsenalEdgePulse.dur = dur;
          fullArsenalEdgePulse.activeUntil = now + dur;
        } else {
          fullArsenalEdgePulse.activeUntil = 0;
        }
        let audioRes = { played: false, zeroDom: true };
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playFullArsenalChord === 'function') {
          audioRes = window.__svAudioFeedback.playFullArsenalChord(false);
        }
        return { triggered: true, active: !eco, ecoGated: eco, alphaCap: 0.08, dur: dur, triggers: fullArsenalEdgePulse.triggers, audio: audioRes, zeroDom: true };
      } catch (_) { return { triggered: false, active: false, ecoGated: true, alphaCap: 0.08, zeroDom: true }; }
    },
    // R441 BP-R441-BLUE-1 [蓝队·标杆突破]: Tri-tier climax edge glow & First-180s 3-Beat Arc (0 DOM, alphaCap <= 0.09, ecoGated)
    triggerTriTierClimaxEdgeGlow: function (tier, durationMs) {
      try {
        const k = (tier === 'boss_break' || tier === 'fusion' || tier === 'streak_100') ? tier : 'fusion';
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const dur = Math.max(360, Math.min(1150, Number(durationMs) || (k === 'fusion' ? 880 : 680)));
        const now = performance.now();
        if (!eco) {
          fullArsenalEdgePulse.born = now;
          fullArsenalEdgePulse.dur = dur;
          fullArsenalEdgePulse.activeUntil = Math.max(fullArsenalEdgePulse.activeUntil, now + dur);
          if (k === 'boss_break' && typeof triggerClimaxRitual === 'function') triggerClimaxRitual('boss_break');
          else if (k === 'fusion' && typeof triggerClimaxRitual === 'function') triggerClimaxRitual('fusion');
        }
        let audioRes = { played: false, zeroDom: true };
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playTriTierClimaxHarmonic === 'function') {
          audioRes = window.__svAudioFeedback.playTriTierClimaxHarmonic(k, true);
        }
        return { triggered: true, tier: k, active: !eco, ecoGated: eco, alphaCap: 0.09, dur: dur, hitstopMs: eco ? 0 : (k === 'boss_break' ? 48 : 36), audio: audioRes, zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_combat_feel:triTier:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportCfErr(_); }
        return { triggered: false, active: false, ecoGated: true, alphaCap: 0.09, zeroDom: true };
      }
    },
    triggerEliteCounterRushGlow: function (durationMs, streakCount) {
      try {
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const dur = Math.max(420, Math.min(880, Number(durationMs) || 560));
        const sc = Math.max(1, Math.min(8, Number(streakCount) || 1));
        const now = performance.now();
        if (!eco) {
          grazeOverdriveEdgePulse.born = now;
          grazeOverdriveEdgePulse.dur = dur;
          grazeOverdriveEdgePulse.activeUntil = Math.max(grazeOverdriveEdgePulse.activeUntil, now + dur);
        }
        let audioRes = { played: false, zeroDom: true };
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEliteCounterResonance === 'function') {
          audioRes = window.__svAudioFeedback.playEliteCounterResonance(sc, true);
        }
        return {
          triggered: true,
          active: !eco,
          ecoGated: eco,
          alphaCap: 0.085,
          dur: dur,
          streak: sc,
          audioPlayed: Boolean(audioRes && audioRes.played),
          zeroDom: true
        };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_combat_feel:triggerEliteCounterRushGlow:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportCfErr(_); }
        return { triggered: false, active: false, ecoGated: true, alphaCap: 0.085, zeroDom: true };
      }
    },
    triggerFirst60sMicroGoalEdgeGlow: function (durationMs) {
      try {
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const dur = Math.max(360, Math.min(820, Number(durationMs) || 620));
        const now = performance.now();
        if (!eco) {
          grazeOverdriveEdgePulse.born = now;
          grazeOverdriveEdgePulse.dur = dur;
          grazeOverdriveEdgePulse.activeUntil = Math.max(grazeOverdriveEdgePulse.activeUntil, now + dur);
        }
        let audioRes = { played: false, zeroDom: true };
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playFirst60sMicroGoalPulse === 'function') {
          audioRes = window.__svAudioFeedback.playFirst60sMicroGoalPulse(true);
        }
        return { triggered: true, active: !eco, ecoGated: eco, alphaCap: 0.08, dur: dur, audioPlayed: Boolean(audioRes && audioRes.played), zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_combat_feel:triggerFirst60sMicroGoalEdgeGlow:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportCfErr(_); }
        return { triggered: false, active: false, ecoGated: true, alphaCap: 0.08, zeroDom: true };
      }
    },
    triggerFirst3MinBeatArc: function (beat, durationMs) {
      try {
        const b = (beat === 1 || beat === 2 || beat === 3) ? beat : 1;
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const dur = Math.max(320, Math.min(900, Number(durationMs) || 600));
        const now = performance.now();
        if (!eco) {
          grazeOverdriveEdgePulse.born = now;
          grazeOverdriveEdgePulse.dur = dur;
          grazeOverdriveEdgePulse.activeUntil = Math.max(grazeOverdriveEdgePulse.activeUntil, now + dur);
        }
        let audioRes = { played: false, zeroDom: true };
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playFirst3MinBeat === 'function') {
          audioRes = window.__svAudioFeedback.playFirst3MinBeat(b, true);
        }
        return { triggered: true, beat: b, active: !eco, ecoGated: eco, alphaCap: 0.09, dur: dur, audio: audioRes, zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_combat_feel:first3min:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportCfErr(_); }
        return { triggered: false, active: false, ecoGated: true, alphaCap: 0.09, zeroDom: true };
      }
    },
    getFullArsenalState: function () {
      const now = performance.now();
      return { active: fullArsenalEdgePulse.activeUntil > now, firedThisRun: fullArsenalEdgePulse.firedThisRun, remainingMs: Math.max(0, Math.round(fullArsenalEdgePulse.activeUntil - now)), triggers: fullArsenalEdgePulse.triggers, alphaCap: 0.08, zeroDom: true };
    },
    getFinal60sPulseState: function (stOpt) {
      const s = stOpt || getState();
      const eco = Boolean(s && (s.ecoMode || (s.settings && s.settings.powerSave)));
      const t = Number((s && s.time) || 0);
      const active = Boolean(s && s.mode === 'play' && !eco && t >= 1140 && t < 1200);
      return { active: active, ecoGated: eco, alphaCap: 0.09, zeroDom: true };
    },
    triggerVaultComboFeedback: function (vaultCount) {
      try {
        const cnt = Math.max(1, Number(vaultCount) || 1);
        const st = getState();
        const ecoGated = Boolean(st && st.ecoMode);
        if (!ecoGated) {
          fusionEdgeFlash.activeUntil = Math.max(fusionEdgeFlash.activeUntil, performance.now() + 90);
        }
        let audioRes = { played: false };
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playVaultLootChime === 'function') {
          audioRes = window.__svAudioFeedback.playVaultLootChime(cnt, true);
        }
        return { triggered: true, count: cnt, ecoGated: ecoGated, zeroDom: true, audioPlayed: Boolean(audioRes && audioRes.played), pitchMul: audioRes && audioRes.pitchMul || 1 };
      } catch (_) { return { triggered: false, zeroDom: true }; }
    },
    getClimaxRitualState: function () { return { active: climaxRitual.activeUntil > performance.now(), kind: climaxRitual.kind, count: climaxRitual.count, dur: climaxRitual.dur }; },
    ready: true,
    landscapeDashGuard: true, tutLandscapeGuard: true, get grazeHaloReady() { return !!(window.__svCombatFeel); }, dashReadyPulse: true, get overdriveBurstPulseReady() { return !!(window.__svCombatFeel); }, get dashBossBreathReady() { return !!(window.__svCombatFeel); }, dashReadyShimmer: true, get dashCooldownDimReady() { return !!(window.__svCombatFeel); }, get dashExecuteAlertReady() { return !!(window.__svCombatFeel); }, lowHpDashReadyPulse: true, get levelUpEdgeGlowReady() { return !!(window.__svCombatFeel); }, get lowHpDashCooldownCueReady() { return !!(window.__svCombatFeel); }, get shieldBreakEdgeCueReady() { return !!(window.__svCombatFeel); },
    get cappedCameraPulseReady() { return !!(window.__svCombatFeel); },
    get evoCeremonyReady() { return !!(window.__svCombatFeel); },
    get radialShockwaveReady() { return !!(window.__svCombatFeel); },
    triggerShockwave: triggerShockwave,
    get bossDualShockwaveReady() { return !!(window.__svCombatFeel); },
    get killStreakCalloutReady() { return !!(window.__svCombatFeel); },
    get hitSparkPoolReady() { return !!(window.__svCombatFeel); },
    get killEdgePulseReady() { return !!(window.__svCombatFeel); },
    get bossKillBurstAndTopStreamerReady() { return !!(window.__svCombatFeel); },
    get critPopAndSuperFlashReady() { return !!(window.__svCombatFeel); },
    get killStreakTutGuardReady() { return !!(window.__svCombatFeel); },
    get evoGoldDualRippleReady() { return !!(window.__svCombatFeel); },
    get eliteMagnetBurstReady() { return !!(window.__svCombatFeel); },
    get super200NeonPulseReady() { return !!(window.__svCombatFeel); },
    get cornerGlowPulseReady() { return !!(window.__svCombatFeel); },
    get dashDodgeFlashReady() { return !!(window.__svCombatFeel); },
    get kill1000GoldShockRingReady() { return !!(window.__svCombatFeel); },
    get bossKillGoldBlueWaveReady() { return !!(window.__svCombatFeel); },
    triggerTestBossKillWave: triggerBossKillGoldBlueWave,
    triggerTestKill1000ShockRing: triggerKill1000ShockRing,
    triggerTestDashDodgeFlash: triggerDashDodgeFlash,
    triggerTestCornerGlow: function () { return triggerCornerGlowPulse('#38bdf8'); },
    triggerTestSuper200NeonPulse: function () { return triggerSuper200NeonPulse(1); },
    triggerTestEliteMagnetBurst: triggerEliteMagnetBurst,
    triggerTestEvoRipple: function () { triggerEvoGoldRipple(); if (window.__svAudioFeedback && window.__svAudioFeedback.playEvoVictoryChord) window.__svAudioFeedback.playEvoVictoryChord(); },
    triggerTestCritSuperFlash: function () { spawnCritPop(-36, -30, 3280, false); spawnCritPop(42, -52, 6420, true); triggerSuperKillFlash('#38bdf8'); },
    triggerTestBossBurst: function () { triggerBossGoldBurst(0, 0); triggerTopStreamer('#fde047'); },
    spawnHitSparks: spawnHitSparks,
    triggerKillPulse: triggerKillPulse,
    triggerTestKillStreak: function () { showKillStreakCallout(_cfIsEn() ? '🔥 150 Streak · Full Firepower!' : '🔥 150 连杀 · 火力全开！', '#fb923c', 150); },
    syncKillStreakLang: function () {
      if (!streakEl || !streakEl.dataset.tierKills) return false;
      const _tm = STREAK_TIERS.find(function (t) { return t.kills === Number(streakEl.dataset.tierKills); });
      if (_tm) { streakEl.textContent = _cfIsEn() ? (_tm.labelEn || _tm.label) : _tm.label; return true; }
      return false;
    },
    triggerShockwave: triggerShockwave,
    triggerCameraPulse: triggerCameraPulse,
    triggerHitstopPunch: triggerHitstopPunch,
    get hitstopPunchReady() { return !!(window.__svCombatFeel); },
    get endgameArchetypeSynergyReady() { return !!(window.__svCombatFeel); },
    getArchetypeProcs() { return window.__svArchProcStats || { summon: 0, beam: 0, zone: 0 }; },
    getHitstopCount() { return hitstopCount; },
    triggerEvoCeremony: triggerEvoCeremony,
    getCamPulseCount() { return camPulseCount; },
    getEvoCeremonyCount() { return evoCeremonyCount; },
    getFlashCount() { return flashCount; },
    get evoSynthCornerPulseReady() { return !!(window.__svCombatFeel); },
    get eliteCritStarBurstReady() { return !!(window.__svCombatFeel); },
    get kill500SweepReady() { return !!(window.__svCombatFeel); },
    get grazeOverdriveIceRingReady() { return !!(window.__svCombatFeel); },
    get survive3mBannerGlowReady() { return !!(window.__svCombatFeel); },
    get kill1500BannerGlowReady() { return !!(window.__svCombatFeel); },
    get evoSlotSweepGlowReady() { return !!(window.__svCombatFeel); },
    triggerTestEvoSlotSweep: triggerEvoSlotSweep,
    triggerTestKill1500Glow: triggerKill1500Glow,
    triggerTestSurvive3mGlow: triggerSurvive3mGlow,
    triggerTestGrazeIceRing: triggerGrazeIceRing,
    triggerTestKill500Sweep: triggerKill500Sweep,
    triggerTestEliteCritStar: function () { return triggerEliteCritStar(48, -32); },
    triggerTestEvoSynthPulse: triggerEvoSynthCornerPulse,
    get microShakeCap4pxReady() { return !!(window.__svCombatFeel); },
    get firstArtifactFireEdgePulseReady() { return !!(window.__svCombatFeel); },
    triggerFirstArtifactFireMoment: function (weaponName) {
      try {
        if (window.__svFirstArtifactMomentTriggered) return false;
        window.__svFirstArtifactMomentTriggered = true;
        let pulse = _cfGetEl('svFirstArtifactEdgePulse');
        if (!pulse) {
          pulse = document.createElement('div');
          pulse.id = 'svFirstArtifactEdgePulse';
          pulse.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8405;box-shadow:inset 0 0 0 2px rgba(250,204,21,0.42),inset 0 0 14px rgba(250,204,21,0.16);opacity:0;transition:opacity 0.08s ease;';
          document.body.appendChild(pulse);
        }
        pulse.dataset.weapon = String(weaponName || '神器');
        pulse.style.opacity = '1';
        clearTimeout(window.__svFirstArtifactPulseTimer);
        window.__svFirstArtifactPulseTimer = setTimeout(function () {
          try { pulse.style.opacity = '0'; } catch (_) { _reportCfErr(_); }
        }, 170);
        if (window.__svAudioFeedback && window.__svAudioFeedback.playFirstArtifactFireChord) {
          window.__svAudioFeedback.playFirstArtifactFireChord();
        }
        return true;
      } catch (_) { return false; }
    },
    clampMicroShakePx: function (px) {
      const n = Number(px);
      if (!Number.isFinite(n) || n <= 0) return 0;
      return Math.min(4, n);
    },
    triggerKillStreakFeedback: function (streak) {
      const s = Number(streak) || 0;
      if (s < 15) return { triggered: false, shakePx: 0 };
      const shakePx = this.clampMicroShakePx(s >= 60 ? 4 : (s >= 35 ? 3 : 2));
      const audioOk = Boolean(window.__svAudioFeedback && window.__svAudioFeedback.triggerKillStreakAudio && window.__svAudioFeedback.triggerKillStreakAudio(s));
      return { triggered: true, shakePx: shakePx, audioOk: audioOk };
    },
    get shieldBreakCyanFlashReady() { return !!(window.__svCombatFeel); },
    triggerShieldBreakFeedback: function () {
      try {
        const now = Date.now();
        if (window.__svShieldBreakFlashLastTs && (now - window.__svShieldBreakFlashLastTs) < 1500) {
          return { triggered: false, throttled: true, durationMs: 0 };
        }
        window.__svShieldBreakFlashLastTs = now;
        let edge = _cfGetEl('svShieldBreakCyanEdge');
        if (!edge) {
          edge = document.createElement('div');
          edge.id = 'svShieldBreakCyanEdge';
          edge.setAttribute('data-readonly', 'true');
          edge.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8404;box-shadow:inset 0 0 0 2px rgba(56,189,248,0.44),inset 0 0 14px rgba(34,211,238,0.18);opacity:0;transition:opacity 0.08s ease;';
          document.body.appendChild(edge);
        }
        edge.style.opacity = '1';
        clearTimeout(window.__svShieldBreakEdgeTimer);
        window.__svShieldBreakEdgeTimer = setTimeout(function () {
          try { edge.style.opacity = '0'; } catch (_) { _reportCfErr(_); }
        }, 180);
        if (window.__svAudioFeedback && window.__svAudioFeedback.playShieldBreakGlassAudio) {
          window.__svAudioFeedback.playShieldBreakGlassAudio();
        }
        return { triggered: true, throttled: false, durationMs: 180 };
      } catch (_) { return { triggered: false, throttled: false, durationMs: 0 }; }
    },
    get artifactFusionShockwaveReady() { return !!(window.__svCombatFeel); },
    triggerArtifactFusionShockwave: function (artifactName) {
      try {
        const now = Date.now();
        if (window.__svFusionWaveLastTs && (now - window.__svFusionWaveLastTs) < 2000) {
          return { triggered: false, throttled: true, durationMs: 0 };
        }
        window.__svFusionWaveLastTs = now;
        let ring = _cfGetEl('svFusionShockwaveRing');
        if (!ring) {
          ring = document.createElement('div');
          ring.id = 'svFusionShockwaveRing';
          ring.setAttribute('data-readonly', 'true');
          ring.style.cssText = 'position:fixed;left:50%;top:50%;width:140px;height:140px;margin:-70px 0 0 -70px;border-radius:50%;pointer-events:none;z-index:8406;border:3px solid rgba(250,204,21,0.88);box-shadow:0 0 28px rgba(250,204,21,0.55),inset 0 0 18px rgba(168,85,247,0.45);transform:scale(0.35);opacity:0;transition:transform 0.9s cubic-bezier(0.16,1,0.3,1),opacity 0.9s ease;';
          document.body.appendChild(ring);
        }
        ring.dataset.artifact = String(artifactName || '神器');
        ring.style.transition = 'none';
        ring.style.transform = 'scale(0.35)';
        ring.style.opacity = '0.95';
        void ring.offsetWidth;
        ring.style.transition = 'transform 0.9s cubic-bezier(0.16,1,0.3,1),opacity 0.9s ease';
        ring.style.transform = 'scale(2.6)';
        ring.style.opacity = '0';
        if (window.__svAudioFeedback && window.__svAudioFeedback.playArtifactFusionResonance) {
          window.__svAudioFeedback.playArtifactFusionResonance();
        }
        return { triggered: true, throttled: false, durationMs: 900 };
      } catch (_) { return { triggered: false, throttled: false, durationMs: 0 }; }
    },
    get killMilestoneBannerReady() { return !!(window.__svCombatFeel); },
    triggerKillMilestoneBanner(kills) {
      try {
        const k = Number(kills) || 0;
        const tier = k >= 500 ? 500 : (k >= 300 ? 300 : (k >= 100 ? 100 : 0));
        if (!tier) return { shown: false, reason: 'below_threshold' };
        window.__svKillMilestoneFired = window.__svKillMilestoneFired || {};
        if (window.__svKillMilestoneFired[tier]) return { shown: false, reason: 'already_shown' };
        const tut = _cfGetEl('tutCard') || _cfGetEl('svTutBox') || _cfGetEl('svTutCard');
        if (tut) {
          const tcs = getComputedStyle(tut);
          const tr = _cfGetRect(tut);
          if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && Number(tcs.opacity || 1) > 0.05 && tr.height > 10) {
            return { shown: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
          }
        }
        window.__svKillMilestoneFired[tier] = true;
        let el = _cfGetEl('svKillMilestoneBanner');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svKillMilestoneBanner';
          el.setAttribute('data-readonly', 'true');
          el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:auto!important;z-index:26;pointer-events:none;height:28px;max-height:30px!important;line-height:28px;padding:0 12px;border-radius:999px;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(146,64,14,0.9));border:1px solid rgba(250,204,21,0.85);color:#fef08a;font:700 11.5px/28px system-ui,sans-serif;white-space:nowrap;max-width:min(88vw,320px);overflow:hidden;text-overflow:ellipsis;opacity:0;display:none;transition:opacity 0.18s ease;';
          if (typeof window.__svMountHudBanner === 'function') window.__svMountHudBanner(el); else document.body.appendChild(el);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 58;
        try {
          if (window.innerWidth <= 520) {
            const hudIds = ['btnPause', 'btnFuseHud', 'btnEco', 'btnBuild'];
            for (let hi = 0; hi < hudIds.length; hi++) {
              const b = _cfGetEl(hudIds[hi]); if (!b) continue;
              const r = _cfGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            }
          }
        } catch (_) { _reportCfErr(_); }
        const isEnKm = (window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en')
          || (window.SurvivorModules && window.SurvivorModules.i18n && typeof window.SurvivorModules.i18n.isEn === 'function' && window.SurvivorModules.i18n.isEn())
          || (document.documentElement && document.documentElement.lang === 'en');
        el.style.setProperty('bottom', 'auto', 'important');
        el.style.top = safeTop + 'px';
        el.textContent = isEnKm ? ('🔥 ' + tier + ' Kill Streak! Unstoppable') : ('🔥 达成 ' + tier + ' 连斩！火力势不可挡');
        el.style.display = 'block';
        el.style.opacity = '1';
        try { document.body.classList.add('sv-streak-banner-active'); } catch (_) { _reportCfErr(_); }
        const hPx = Math.round(_cfGetRect(el).height || 28);
        clearTimeout(window.__svKillMilestoneTimer);
        window.__svKillMilestoneTimer = setTimeout(function () {
          try {
            el.style.opacity = '0';
            el.style.display = 'none';
            if (!streakEl || streakEl.style.opacity === '0') {
              document.body.classList.remove('sv-streak-banner-active');
            }
          } catch (_) { _reportCfErr(_); }
        }, 2000);
        return { shown: true, tier: tier, heightPx: hPx, mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { shown: false, reason: 'error' }; }
    },
    get eliteKillBurstRingReady() { return !!(window.__svCombatFeel); },
    triggerEliteKillBurstRing() {
      try {
        const now = Date.now();
        if (window.__svEliteKillRingLastTs && (now - window.__svEliteKillRingLastTs) < 1000) {
          return { triggered: false, throttled: true, durationMs: 260 };
        }
        window.__svEliteKillRingLastTs = now;
        let ring = _cfGetEl('svEliteKillBurstRing');
        if (!ring) {
          ring = document.createElement('div');
          ring.id = 'svEliteKillBurstRing';
          ring.setAttribute('data-readonly', 'true');
          ring.style.cssText = 'position:fixed;left:50%;top:50%;width:92px;height:92px;margin:-46px 0 0 -46px;border-radius:50%;pointer-events:none;z-index:8404;border:2px solid rgba(251,191,36,0.85);box-shadow:0 0 18px rgba(56,189,248,0.45);transform:scale(0.45);opacity:0;transition:transform 0.26s ease-out,opacity 0.26s ease-out;';
          document.body.appendChild(ring);
        }
        ring.style.transition = 'none';
        ring.style.transform = 'scale(0.45)';
        ring.style.opacity = '0.9';
        void ring.offsetWidth;
        ring.style.transition = 'transform 0.26s ease-out,opacity 0.26s ease-out';
        ring.style.transform = 'scale(1.65)';
        ring.style.opacity = '0';
        return { triggered: true, throttled: false, durationMs: 260, pointerEvents: 'none' };
      } catch (_) { return { triggered: false, throttled: false, durationMs: 0 }; }
    },
    get firstFusionGoldFlashReady() { return !!(window.__svCombatFeel); },
    triggerFirstFusionGoldFlash(forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && window.__svM606LastFlashAt && (now - window.__svM606LastFlashAt) < 2000) {
          return { triggered: false, throttled: true, cooldownMs: 2000 };
        }
        window.__svM606LastFlashAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        let glow = _cfGetEl('svM606FusionGoldGlow');
        if (!glow) {
          glow = document.createElement('div');
          glow.id = 'svM606FusionGoldGlow';
          glow.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8420;box-shadow:inset 0 0 20px 4px rgba(250,204,21,0.26);opacity:0;transition:opacity 0.16s ease-out;';
          document.body.appendChild(glow);
        }
        glow.style.opacity = powerSave ? '0.42' : '0.88';
        clearTimeout(window.__svM606GlowTimer);
        window.__svM606GlowTimer = setTimeout(function () {
          try { if (glow) glow.style.opacity = '0'; } catch (_) { _reportCfErr(_); }
        }, 320);
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playFusionChordChime === 'function') {
          try { window.__svAudioFeedback.playFusionChordChime(false); } catch (_) { _reportCfErr(_); }
        }
        return { triggered: true, throttled: false, durationMs: 320, powerSave: powerSave };
      } catch (_) { return { triggered: false, throttled: false, durationMs: 0 }; }
    },

    _getFeelFlags: (function () {
      let _cb = null;
      return function () {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (!_cb || !_cb.isConnected) _cb = _cfGetEl('svClarityBtn');
        const clarityOn = Boolean(_cb && (_cb.getAttribute('aria-pressed') === 'true' || (_cb.textContent || '').includes(':开')));
        return { st: st, powerSave: powerSave, clarityOn: clarityOn };
      };
    })(),
    get grazeOverdriveHaloReady() { return !!(window.__svCombatFeel); },
    triggerGrazeOverdriveCyanHalo: function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && window.__svM627LastAt && (now - window.__svM627LastAt) < 1800) {
          return { triggered: false, throttled: true, cooldownMs: 1800 };
        }
        window.__svM627LastAt = now;
        const _fl = window.__svCombatFeel._getFeelFlags();
        const powerSave = _fl.powerSave, clarityOn = _fl.clarityOn;
        let halo = _cfGetEl('svM627GrazeCyanHalo');
        if (!halo) {
          halo = document.createElement('div');
          halo.id = 'svM627GrazeCyanHalo';
          halo.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8418;box-shadow:inset 0 0 18px 3px rgba(56,189,248,0.26);opacity:0;transition:opacity 0.12s ease-out;';
          document.body.appendChild(halo);
        }
        halo.style.opacity = (powerSave || clarityOn) ? '0.35' : '0.78';
        clearTimeout(window.__svM627Timer);
        window.__svM627Timer = setTimeout(function () {
          try { if (halo) halo.style.opacity = '0'; } catch (_) { _reportCfErr(_); }
        }, 240);
        return { triggered: true, throttled: false, durationMs: 240, clarityToned: clarityOn };
      } catch (_) { return { triggered: false, throttled: false, durationMs: 0 }; }
    },

    get bossRagePulseReady() { return !!(window.__svCombatFeel); },
    // R388 [红队·减法]: Replaced legacy full-screen DOM overlay (#svM638BossRagePulse) with zero-DOM Canvas edge flash
    triggerBossRageEdgePulse: function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && window.__svM638LastAt && (now - window.__svM638LastAt) < 2000) {
          return { triggered: false, throttled: true, cooldownMs: 2000, zeroDom: true };
        }
        window.__svM638LastAt = now;
        const _fl = window.__svCombatFeel._getFeelFlags();
        const powerSave = _fl.powerSave, clarityOn = _fl.clarityOn;
        if (!powerSave && typeof triggerFlash === 'function') {
          triggerFlash(clarityOn ? 'rgba(244,63,94,0.14)' : 'rgba(244,63,94,0.26)', 180);
        }
        return { triggered: true, throttled: false, durationMs: 180, powerSave: powerSave, clarityToned: clarityOn, zeroDom: true };
      } catch (_) { return { triggered: false, throttled: false, durationMs: 0, zeroDom: true }; }
    },
    // M647 [蓝队·加法]: Zero-DOM Boss shield-break / phase-shift camera breath pulse (auto-attenuated in Clarity/PowerSave)
    get bossPhaseBreathReady() { return !!(window.__svCombatFeel); },
    triggerBossPhaseBreath: function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && window.__svM647LastAt && (now - window.__svM647LastAt) < 1800) {
          return { triggered: false, throttled: true, zeroDom: true };
        }
        window.__svM647LastAt = now;
        const _fl = window.__svCombatFeel._getFeelFlags();
        const powerSave = _fl.powerSave, clarityOn = _fl.clarityOn;
        const cvs = _cfGetCanvas();
        if (!cvs || powerSave) return { triggered: false, skipped: powerSave ? 'powerSave' : 'noCanvas', zeroDom: true };
        const scale = clarityOn ? 1.009 : 1.018;
        cvs.style.transition = 'transform 0.08s ease-out';
        cvs.style.transform = 'scale(' + scale + ')';
        clearTimeout(window.__svM647Timer);
        window.__svM647Timer = setTimeout(function () {
          try { cvs.style.transition = 'transform 0.14s ease-in'; cvs.style.transform = ''; } catch (_) { _reportCfErr(_); }
        }, 85);
        return { triggered: true, scale: scale, clarityToned: clarityOn, zeroDom: true };
      } catch (_) { return { triggered: false, zeroDom: true }; }
    },
    get shieldShatterReady() { return !!(window.__svCombatFeel); },
    triggerShieldShatter: triggerShieldShatter,
    get coneImpactReady() { return !!(window.__svCombatFeel); },
    triggerConeImpact: triggerConeImpact,
    triggerTestFlash: triggerFlash,
    get earlyPowerspikeReady() { return !!(window.__svCombatFeel); },
  };

  // R387 [蓝队·增值] BP-R386-1: Brotato-grade early 3-min build differentiation & first powerspike (Lv.3 weapon or 2-weapon synergy <= 180s)
  const _EARLY_ARCHETYPES = {
    barrage: {
      ids: new Set(['pulse', 'shotgun', 'chakram', 'boomerang', 'sniper', 'blade', 'quantum']),
      zh: '疾射连发流', en: 'Rapid Barrage',
      bonusZh: '攻速+18% · 伤害+10%', bonusEn: 'ASPD +18% · DMG +10%',
      atkMult: 1.18, dmgMult: 1.10, aoeAdd: 0
    },
    aoe: {
      ids: new Set(['orbit', 'flamer', 'cryo', 'meteor', 'shockwave', 'acid', 'mortar', 'frostfire']),
      zh: '全域覆盖流', en: 'Zone Dominion',
      bonusZh: '范围+20% · 伤害+12%', bonusEn: 'AoE +20% · DMG +12%',
      atkMult: 1.0, dmgMult: 1.12, aoeAdd: 20
    },
    tech: {
      ids: new Set(['chain', 'swarm', 'tesla', 'drone', 'prism', 'scythe', 'gravity', 'singularity', 'darkmatter', 'emp', 'sonic', 'judgement']),
      zh: '异能连锁流', en: 'Arcane Tech',
      bonusZh: '伤害+16% · 攻速+12%', bonusEn: 'DMG +16% · ASPD +12%',
      atkMult: 1.12, dmgMult: 1.16, aoeAdd: 0
    }
  };
  let _earlySpikeState = { triggered: false, runToken: 0, archetype: '', lastBannerTxt: '', lastCheckMs: 0 };
  let _earlyRecalcWrapped = false;

  function _pickEarlyArchetype(p) {
    try {
      const ws = (p && p.weapons) ? Object.entries(p.weapons) : [];
      if (!ws.length) return 'barrage';
      ws.sort((a, b) => ((b[1] && b[1].lv) || 1) - ((a[1] && a[1].lv) || 1));
      const topId = String(ws[0][0] || '').toLowerCase();
      for (const [k, cfg] of Object.entries(_EARLY_ARCHETYPES)) {
        for (const token of cfg.ids) {
          if (topId.includes(token)) return k;
        }
      }
    } catch (_) { _reportCfErr(_); }
    return 'barrage';
  }

  function _applyEarlySpikeToPlayerStats(p) {
    if (!p || !p._earlySpikeKey || !p.stats) return;
    const cfg = _EARLY_ARCHETYPES[p._earlySpikeKey];
    if (!cfg) return;
    if (typeof p.stats.dmgMult === 'number') p.stats.dmgMult *= cfg.dmgMult;
    if (typeof p.stats.atkSpeed === 'number') p.stats.atkSpeed *= cfg.atkMult;
    if (cfg.aoeAdd > 0 && p.stats.tags && typeof p.stats.tags.aoePct === 'number') {
      p.stats.tags.aoePct += cfg.aoeAdd;
    }
  }

  function _ensureEarlySpikeRecalcWrap() {
    if (_earlyRecalcWrapped || typeof window.recalcPlayerStats !== 'function') return;
    const orig = window.recalcPlayerStats;
    if (orig.__svEarlySpikeWrapped) { _earlyRecalcWrapped = true; return; }
    window.recalcPlayerStats = function () {
      const res = orig.apply(this, arguments);
      try {
        const st = (typeof state !== 'undefined' && state) || window.state;
        if (st && st.player && st.player._earlySpikeKey) _applyEarlySpikeToPlayerStats(st.player);
      } catch (_) { _reportCfErr(_); }
      return res;
    };
    window.recalcPlayerStats.__svEarlySpikeWrapped = true;
    _earlyRecalcWrapped = true;
  }

  function _showEarlySpikeBanner(cfg) {
    try {
      const isEn = Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
      const txt = isEn
        ? ('⚡ Build Spike · ' + cfg.en + ' (' + cfg.bonusEn + ')')
        : ('⚡ 流派质变 · ' + cfg.zh + '（' + cfg.bonusZh + '）');
      _earlySpikeState.lastBannerTxt = txt;
      const old = _cfGetEl('svEarlyPowerspikeBanner');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      const el = document.createElement('div');
      el.id = 'svEarlyPowerspikeBanner';
      el.style.cssText = 'position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:8450;pointer-events:none;padding:6px 14px;border-radius:999px;background:rgba(15,23,42,0.92);border:1.5px solid rgba(250,204,21,0.85);color:#fef08a;font:700 12px/1.25 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.45);white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;';
      el.textContent = txt;
      document.body.appendChild(el);
      clearTimeout(window.__svEarlySpikeBannerTimer);
      window.__svEarlySpikeBannerTimer = setTimeout(function () {
        try { const n = _cfGetEl('svEarlyPowerspikeBanner'); if (n && n.parentNode) n.parentNode.removeChild(n); } catch (_) { _reportCfErr(_); }
      }, 1500);
      return txt;
    } catch (_) { return ''; }
  }

  function checkAndTriggerEarlyPowerspike(forceCheck) {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || !st.player) return { triggered: false, reason: 'no_state' };
      const p = st.player;
      const t = Number(st.time || 0);
      if (t < 3 && _earlySpikeState.triggered) {
        _earlySpikeState.triggered = false;
        _earlySpikeState.archetype = '';
        delete p._earlySpikeKey;
      }
      if (_earlySpikeState.triggered && p._earlySpikeKey) {
        return { triggered: true, already: true, archetype: _earlySpikeState.archetype, bannerTxt: _earlySpikeState.lastBannerTxt };
      }
      if (!forceCheck && (st.mode !== 'play' || t > 180)) {
        return { triggered: false, reason: t > 180 ? 'past_180s' : 'not_playing' };
      }
      let wCnt = 0, hasLv3 = false;
      if (p.weapons) {
        for (const wk in p.weapons) {
          if (!Object.prototype.hasOwnProperty.call(p.weapons, wk)) continue;
          const w = p.weapons[wk];
          if (!w) continue;
          wCnt++;
          if (Number(w.lv || 1) >= 3) hasLv3 = true;
        }
      }
      const hasDualSynergy = wCnt >= 2 && Number(p.lv || 1) >= 3;
      if (!hasLv3 && !hasDualSynergy) return { triggered: false, reason: 'not_reached' };
      _ensureEarlySpikeRecalcWrap();
      const archKey = _pickEarlyArchetype(p);
      const cfg = _EARLY_ARCHETYPES[archKey] || _EARLY_ARCHETYPES.barrage;
      p._earlySpikeKey = archKey;
      _earlySpikeState.triggered = true;
      _earlySpikeState.archetype = archKey;
      if (typeof window.recalcPlayerStats === 'function') {
        window.recalcPlayerStats();
      } else {
        _applyEarlySpikeToPlayerStats(p);
      }
      const bannerTxt = _showEarlySpikeBanner(cfg);
      if (!st.ecoMode && typeof triggerClimaxRitual === 'function') {
        try { triggerClimaxRitual('shield_break'); } catch (_) { _reportCfErr(_); }
      }
      return { triggered: true, already: false, archetype: archKey, bannerTxt: bannerTxt };
    } catch (e) {
      return { triggered: false, err: String(e) };
    }
  }

  window.__svEarlyPowerspike = {
    ready: true,
    checkAndTrigger: checkAndTriggerEarlyPowerspike,
    getState: function () { return Object.assign({}, _earlySpikeState); }
  };


  // R479 Blue Team Pillar 2: Zero-DOM First-3-Min "Fusion Pair Locked" golden micro-pulse (eco-gated, 0 DOM, 0 canvas arcs)
  let _pairPulseUntil = 0;
  window.__svTriggerFusionPairPulse = function (opts) {
    try {
      const st = getState();
      const isEco = Boolean((opts && opts.ecoMode) || (st && st.ecoMode));
      if (isEco) return { triggered: true, active: false, ecoGated: true, zeroDom: true };
      _pairPulseUntil = Date.now() + 520;
      if (window.__svAudioBus && typeof window.__svAudioBus.playPhysicalSfx === 'function') {
        window.__svAudioBus.playPhysicalSfx('fusion_pair_spark');
      }
      return { triggered: true, active: true, ecoGated: false, alphaCap: 0.12, durMs: 520, zeroDom: true };
    } catch (err) { _reportCfErr('pair_pulse', err); return { triggered: false, active: false, ecoGated: false, zeroDom: true }; }
  };
  window.__svGetFusionPairPulseActive = function () { return Date.now() < _pairPulseUntil; };

  // R490 BP-R490-BLUE-1 [蓝队·前3分钟流派手感分化]: Distinct zero-DOM first-90s hit/kill tactile & audio signatures per starter archetype
  const _EARLY_ARCH_FEEL = {
    rail: { id: 'rail', audioKind: 'lightning', sparkColor: '#38bdf8', sparkCount: 6, pulseColor: '#38bdf8', pulseIntensity: 0.16, hitstopMs: 36, punchScale: 1.006, shockwave: null },
    blade: { id: 'blade', audioKind: 'heavy', sparkColor: '#fb923c', sparkCount: 8, pulseColor: '#fb923c', pulseIntensity: 0.22, hitstopMs: 46, punchScale: 1.010, shockwave: { color: 'rgba(251, 146, 60, 0.58)', radius: 88 } },
    frost: { id: 'frost', audioKind: 'frost', sparkColor: '#67e8f9', sparkCount: 7, pulseColor: '#67e8f9', pulseIntensity: 0.19, hitstopMs: 40, punchScale: 1.008, shockwave: { color: 'rgba(103, 232, 249, 0.55)', radius: 96 } },
    swarm: { id: 'swarm', audioKind: 'swarm', sparkColor: '#a78bfa', sparkCount: 7, pulseColor: '#a78bfa', pulseIntensity: 0.15, hitstopMs: 32, punchScale: 1.005, shockwave: null },
    flame: { id: 'flame', audioKind: 'burn', sparkColor: '#f97316', sparkCount: 8, pulseColor: '#f97316', pulseIntensity: 0.20, hitstopMs: 42, punchScale: 1.008, shockwave: { color: 'rgba(249, 115, 22, 0.52)', radius: 84 } },
    cannon: { id: 'cannon', audioKind: 'blast', sparkColor: '#facc15', sparkCount: 9, pulseColor: '#facc15', pulseIntensity: 0.23, hitstopMs: 50, punchScale: 1.011, shockwave: { color: 'rgba(250, 204, 21, 0.56)', radius: 102 } }
  };
  let _lastEarlyArchFeelTs = 0;
  function getEarlyArchetypeFeelProfile(archOrState) {
    let key = (typeof archOrState === 'string' && _EARLY_ARCH_FEEL[archOrState]) ? archOrState : '';
    if (!key && archOrState && typeof archOrState === 'object' && archOrState.player && Array.isArray(archOrState.player.weapons)) {
      const w0 = archOrState.player.weapons[0] && String(archOrState.player.weapons[0].id || '');
      if (/swarm|turret|drone|homing|nanite/i.test(w0)) key = 'swarm';
      else if (/flame|inferno|burn|meteor|molten/i.test(w0)) key = 'flame';
      else if (/mortar|shotgun|cannon|gravity|hammer/i.test(w0)) key = 'cannon';
    }
    if (!key && window.__svStarterBuilds && typeof window.__svStarterBuilds.getActiveStarterArchetype === 'function') {
      key = window.__svStarterBuilds.getActiveStarterArchetype(typeof archOrState === 'object' ? archOrState : undefined);
    }
    return _EARLY_ARCH_FEEL[key] || _EARLY_ARCH_FEEL.rail;
  }
  function triggerEarlyArchetypeFeel(forcedArch, sx, sy) {
    try {
      const st = getState();
      if (!st || st.mode !== 'play' || st.ecoMode) return { triggered: false, ecoGated: Boolean(st && st.ecoMode), zeroDom: true };
      const now = performance.now();
      if (!forcedArch && (now - _lastEarlyArchFeelTs) < 420) return { triggered: false, throttled: true, zeroDom: true };
      _lastEarlyArchFeelTs = now;
      const prof = getEarlyArchetypeFeelProfile(forcedArch || st);
      const cvs = _cfGetCanvas();
      const px = typeof sx === 'number' ? sx : (cvs ? cvs.width * 0.5 : 180);
      const py = typeof sy === 'number' ? sy : (cvs ? cvs.height * 0.5 : 320);
      spawnHitSparks(px, py, prof.sparkCount, prof.sparkColor);
      triggerKillPulse(prof.pulseColor, prof.pulseIntensity);
      triggerHitstopPunch(prof.hitstopMs, prof.punchScale);
      if (prof.shockwave) triggerShockwave(prof.shockwave.color, prof.shockwave.radius);
      let audioPlayed = false;
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playWeaponArchetypeImpact === 'function') {
        audioPlayed = Boolean(window.__svAudioFeedback.playWeaponArchetypeImpact(prof.audioKind, false));
      }
      return { triggered: true, archetype: prof.id, audioKind: prof.audioKind, audioPlayed: audioPlayed, sparkColor: prof.sparkColor, hitstopMs: prof.hitstopMs, zeroDom: true };
    } catch (err) {
      _reportCfErr('early_arch_feel', err);
      return { triggered: false, zeroDom: true };
    }
  }
  if (window.__svCombatFeel) {
    window.__svCombatFeel.getEarlyArchetypeFeelProfile = getEarlyArchetypeFeelProfile;
    window.__svCombatFeel.triggerEarlyArchetypeFeel = triggerEarlyArchetypeFeel;
  }
})();
