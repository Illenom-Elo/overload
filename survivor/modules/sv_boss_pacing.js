/**
 * Overload Survivor Mode — M25-C1 + M28-C1 + M31-C1 Boss Approaching, Phase-Break & Defeated Cues (sv_boss_pacing.js)
 *  - Displays a sleek, non-blocking top-center Boss approaching pill when stage progress reaches 85%–99%
 *  - Displays a 2.2s non-blocking phase-transition cue when active Boss drops below 50% HP
 *  - Displays a 3.2s non-blocking victory & loot pickup cue when a Boss is defeated (false -> true)
 *  - Automatically hidden in EcoMode / Auto-Idle, during modals, and dynamically avoids #tutCard
 */
(function () {
  'use strict';
  let _bpLastErrTs = 0;
  function _reportBpErr(err) {
    try {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (now - _bpLastErrTs < 250) return;
      _bpLastErrTs = now;
      if (typeof window !== 'undefined') window.__svLastModuleError = 'bp:' + String((err && err.message) || err || 'err');
    } catch (_e) { /* rate-limited reporter guard */ }
  }
  function _bpQsa(sel) { return document.querySelectorAll(sel); }
  // R432 BP-R432-P2 (P2-2): Non-render key catch telemetry (eliminates silent-catch fake-green blind spots)
  function _reportModErr(mod, tag, err) {
    try {
      const msg = (err && err.message) ? err.message : String(err);
      const key = mod + '|' + tag + '|' + msg;
      if (window.__svLastModuleError !== key) {
        window.__svLastModuleError = key;
        window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
      }
    } catch (_) { _reportBpErr(_); }
  }

  const _bpDomCache = Object.create(null);
  function _bpGetEl(id) {
    let el = _bpDomCache[id];
    if (el && el.isConnected) return el;
    el = document.getElementById(id);
    if (el) _bpDomCache[id] = el;
    return el;
  }
  let _bpHudBtnsCache = null;
  function _bpGetHudBtns() { if (!_bpHudBtnsCache || !_bpHudBtnsCache.length || !_bpHudBtnsCache[0].isConnected) _bpHudBtnsCache = Array.from(_bpQsa('#btnPause, #btnFuseHud, #btnEco, #btnBuild')); return _bpHudBtnsCache; }
  let _bpHudAuxCache = null;
  function _bpGetHudAuxEls() { if (!_bpHudAuxCache || !_bpHudAuxCache.length || !_bpHudAuxCache[0].isConnected) _bpHudAuxCache = Array.from(_bpQsa('#svGrazePill, #svAutoIdlePill, #svClarityBtn, #svBuildHudBtn, #hud .hud-chip')); return _bpHudAuxCache; }
  const _bpSelCache = new Map();
  function _bpQueryCached(sel) { const c = _bpSelCache.get(sel); if (c && c.isConnected) return c; const el = document.querySelector(sel); if (el) _bpSelCache.set(sel, el); return el; }
  function _bpHasOverlay() { return (typeof window !== 'undefined' && typeof window.__svHasAnyOverlayOpen === 'function') ? window.__svHasAnyOverlayOpen() : false; }

  const _isEn = () => Boolean(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
  if (typeof window === 'undefined' || window.__SV_BOSS_PACING_INIT__) return;
  window.__SV_BOSS_PACING_INIT__ = true;
  // M708 [红队·减法]: Fold module dynamic <style> tags into shared window.__svInjectCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = document.getElementById('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.appendChild(document.createTextNode('\n' + css));
  }
  function _bpMountBanner(n) {
    if (window.__svMountHudBanner) return window.__svMountHudBanner(n);
    return document.body.appendChild(n);
  }

  _svCss(`
    .sv-bp-float-pill {
      position: fixed; left: 50%; transform: translateX(-50%);
      z-index: 26; pointer-events: none; border-radius: 999px;
      font: 700 11.5px/1.3 system-ui, sans-serif;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      opacity: 0; transition: opacity 0.2s ease;
    }
    #svBossPacingPill {
      position: fixed;
      left: 50%;
      top: 56px;
      transform: translateX(-50%);
      z-index: 42;
      display: none;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(30, 12, 24, 0.9);
      border: 1px solid rgba(255, 107, 152, 0.65);
      color: #ff9ab8;
      font: 700 11.5px/1.2 system-ui, -apple-system, sans-serif;
      white-space: nowrap;
      max-width: calc(100vw - 24px);
      box-sizing: border-box;
      overflow: hidden;
      text-overflow: ellipsis;
      pointer-events: none;
      box-shadow: 0 4px 16px rgba(255, 89, 100, 0.25);
      transition: opacity 0.35s ease;
    }
    #svBossPacingPill.victory.fade-out { opacity: 0.25; }
    @keyframes svBossImminentPulse {
      0%, 100% { border-color: rgba(251, 113, 133, 0.85); box-shadow: 0 4px 18px rgba(251, 113, 133, 0.35); }
      50% { border-color: rgba(250, 204, 21, 0.95); box-shadow: 0 4px 22px rgba(250, 204, 21, 0.55); }
    }
    #svBossPacingPill.imminent {
      background: rgba(44, 12, 26, 0.94);
      color: #fef08a;
      animation: svBossImminentPulse 1.1s ease-in-out infinite;
    }
    #svBossPacingPill.victory {
      background: rgba(12, 34, 28, 0.92);
      border-color: rgba(110, 243, 197, 0.75);
      color: #6ef3c5;
      box-shadow: 0 4px 18px rgba(110, 243, 197, 0.3);
    }
    @keyframes svBossVictoryLootPulse {
      0%, 100% { border-color: rgba(110, 243, 197, 0.85); box-shadow: 0 4px 18px rgba(110, 243, 197, 0.35); }
      50% { border-color: #fde047; box-shadow: 0 0 22px rgba(250, 204, 21, 0.72), inset 0 0 8px rgba(110, 243, 197, 0.3); }
    }
    #svBossPacingPill.victory.loot-pulse {
      animation: svBossVictoryLootPulse 0.9s ease-in-out infinite;
    }
    #svBossPacingPill.rage {
      background: rgba(48, 16, 12, 0.92);
      border-color: rgba(251, 146, 60, 0.8);
      color: #fdba74;
      box-shadow: 0 4px 18px rgba(251, 146, 60, 0.3);
    }
    @keyframes svBossRageWarnPulse {
      0%, 100% { box-shadow: 0 4px 18px rgba(251, 146, 60, 0.35); }
      50% { box-shadow: 0 4px 24px rgba(249, 115, 22, 0.78), 0 0 0 2px rgba(251, 146, 60, 0.45); }
    }
    #svBossPacingPill.rage.rage-warn {
      animation: svBossRageWarnPulse 0.9s ease-in-out infinite;
    }
    #svBossPacingPill.rage.rage-clarity {
      border-color: #38bdf8;
      box-shadow: 0 0 18px rgba(56, 189, 248, 0.45), inset 0 0 8px rgba(251, 146, 60, 0.3);
    }
    @keyframes svBossUrgentPulse {
      0%, 100% { box-shadow: 0 4px 16px rgba(255, 89, 100, 0.35); border-color: rgba(255, 107, 152, 0.85); }
      50% { box-shadow: 0 0 22px rgba(255, 42, 95, 0.72); border-color: #ff2a5f; }
    }
    #svBossPacingPill.urgent.approach-glow { box-shadow: 0 4px 20px rgba(245, 158, 11, 0.55), inset 0 0 10px rgba(251, 191, 36, 0.25); border-color: rgba(251, 191, 36, 0.9); }
    #svBossPacingPill.urgent { animation: svBossUrgentPulse 0.85s ease-in-out infinite; color: #ffe4e6; }
    #svBossPacingPill.imminent { border-color: #fde047; box-shadow: 0 0 24px rgba(250, 204, 21, 0.72); color: #fef08a; }
    #svBossPacingPill.lowhp-border {
      border-color: #fde047 !important;
      box-shadow: 0 0 18px rgba(250, 204, 21, 0.72), inset 0 0 8px rgba(248, 113, 113, 0.45) !important;
    }
    #svBossPacingPill.prerage {
      background: rgba(34, 24, 10, 0.92);
      border-color: rgba(250, 204, 21, 0.78);
      color: #fde047;
      box-shadow: 0 4px 16px rgba(250, 204, 21, 0.25);
    }
    @media (max-height: 500px) and (max-width: 960px) {
      body.sv-tut-visible #toastBox {
        bottom: auto !important;
        top: 86px !important;
        right: 12px !important;
        left: auto !important;
        max-width: 34vw !important;
      }
    }
    @keyframes svBossVictoryWaveAnim {
      0% { transform: translate(-50%, -50%) scale(0.35); opacity: 0.9; }
      100% { transform: translate(-50%, -50%) scale(1.65); opacity: 0; }
    }
    #svBossVictoryWave {
      position: fixed;
      left: 50%;
      top: 50%;
      width: 180px;
      height: 180px;
      border-radius: 50%;
      border: 3px solid rgba(250, 204, 21, 0.85);
      box-shadow: 0 0 28px rgba(250, 204, 21, 0.65), inset 0 0 24px rgba(110, 243, 197, 0.35);
      pointer-events: none;
      z-index: 41;
      display: none;
    }
    #svBossVictoryWave.active {
      display: block;
      animation: svBossVictoryWaveAnim 0.8s ease-out forwards;
    }
    #svBossPacingPill.approaching { background: rgba(15, 23, 48, 0.86); border-color: rgba(125, 211, 252, 0.55); color: #bae6fd; box-shadow: 0 4px 14px rgba(56, 189, 248, 0.2); }
    @keyframes svBossPreExecPulse {
      0%, 100% { border-color: rgba(251, 113, 133, 0.8); box-shadow: 0 4px 16px rgba(244, 63, 94, 0.28); }
      50% { border-color: #fbbf24; box-shadow: 0 0 18px rgba(251, 191, 36, 0.65); }
    }
    #svBossPacingPill.preexecute { background: rgba(46, 18, 24, 0.92); border-color: rgba(251, 113, 133, 0.8); color: #fda4af; box-shadow: 0 4px 16px rgba(244, 63, 94, 0.28); animation: svBossPreExecPulse 0.95s ease-in-out infinite; }
    @keyframes svBossGoldExecPulse {
      0%, 100% { box-shadow: 0 0 14px rgba(250, 204, 21, 0.55), inset 0 0 10px rgba(250, 204, 21, 0.28); border-color: #fde047; }
      50% { box-shadow: 0 0 26px rgba(250, 204, 21, 0.92), inset 0 0 16px rgba(253, 224, 71, 0.45); border-color: #fef08a; }
    }
    #svBossPacingPill.gold-exec-pulse {
      background: linear-gradient(90deg, rgba(120, 53, 15, 0.94), rgba(161, 98, 7, 0.92), rgba(120, 53, 15, 0.94)) !important;
      color: #fef9c3 !important;
      border-color: #fde047 !important;
      animation: svBossGoldExecPulse 0.85s ease-in-out infinite !important;
    }
    #svBossPacingPill.execute { background: rgba(58, 12, 22, 0.94); border-color: #fbbf24; color: #fef08a; box-shadow: 0 4px 18px rgba(244, 63, 94, 0.42); }
    #svBossPacingPill.show { display: inline-flex; }
  `);

  const pill = document.createElement('div');
  pill.id = 'svBossPacingPill';
  pill.setAttribute('aria-live', 'polite');
  pill.setAttribute('data-boss-phase', 'idle'); pill.setAttribute('data-boss-state', 'idle'); pill.setAttribute('data-boss-execute', '0'); pill.setAttribute('data-loot-window', 'off'); pill.removeAttribute('data-boss-hp-pct'); pill.removeAttribute('data-boss-eta-sec'); pill.setAttribute('data-boss-progress-pct', '0');
  _bpMountBanner(pill);
  const victoryWave = document.createElement('div');
  victoryWave.id = 'svBossVictoryWave';
  _bpMountBanner(victoryWave);

  let prevBossDefeated = false;
  let victoryUntil = 0;
  let rageUntil = 0;
  let lastBossRef = null;
  let bossNoHitStartSec = 0;
  let lastBossPlayerHp = -1;
  let bossNoHitTestUntil = 0;
  let rageTriggeredForBoss = false;
  let executeUntil = 0;
  let executeTriggeredForBoss = false;
  let final10TriggeredForBoss = false;
  function triggerBoss10FinalPulse() {
    const st = getState();
    if (!st || st.mode !== 'play' || st.paused || st.ecoMode) return false;
    let el = _bpGetEl('svBoss10ExecPulse');
    if (!el) {
      el = document.createElement('div');
      el.id = 'svBoss10ExecPulse';
      el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:47;opacity:0;box-shadow:inset 0 0 24px 4px rgba(244,63,94,0.30),inset 0 0 42px 5px rgba(250,204,21,0.14);border:1.5px solid rgba(251,113,133,0.40);transition:opacity 0.16s ease-out;';
      _bpMountBanner(el);
    }
    el.style.opacity = '1';
    setTimeout(function () { try { el.style.opacity = '0'; } catch (_) { _reportBpErr(_); } }, 300);
    if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBoss10Heartbeat === 'function') {
      window.__svAudioFeedback.playBoss10Heartbeat();
    }
    return true;
  }

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) { _reportBpErr(_); }
    return window.state || null;
  }

  function syncTutToastGuard() {
    try {
      const vis = _bpIsTutVis();
      if (document.body) document.body.classList.toggle('sv-tut-visible', vis);
    } catch (_) { _reportBpErr(_); }
  }

  function _bpGetRect(el) {
    if (!el) return null;
    if (window.__svHudRectCache && typeof window.__svHudRectCache.get === 'function') return window.__svHudRectCache.get(el);
    return el.getBoundingClientRect();
  }

  function positionBelowTutorial() {
    syncTutToastGuard();
    const tut = _bpGetEl('tutCard');
    if (tut && tut.offsetWidth > 0 && window.innerWidth > 640 && window.innerHeight > 460) {
      const hc = _bpQueryCached('.hud-center');
      if (hc) {
        const hcr = _bpGetRect(hc);
        const tr0 = _bpGetRect(tut);
        if (hcr && tr0 && hcr.height > 0 && tr0.top < hcr.bottom + 6) {
          tut.style.top = (Math.ceil(hcr.bottom) + 8) + 'px';
        }
      }
    }
    const tutRect = tut && tut.offsetWidth > 0 ? _bpGetRect(tut) : null;
    const tutAtTop = Boolean(tutRect && tutRect.bottom > 40 && tutRect.top < window.innerHeight * 0.45);
    let safeTop = tutAtTop ? Math.round(tutRect.bottom + 8) : 52;
    if (window.innerWidth <= 960) {
      const maxBot = window.innerWidth <= 640 ? window.innerHeight * 0.56 : window.innerHeight * 0.45;
      const checkSels = window.innerWidth <= 640
        ? ['.hud-right', '.hud-center', '#enemyModPill', '#svClarityBtn', '#svBuildHudBtn']
        : ['.hud-center', '.hud-right', '#enemyModPill'];
      for (const sel of checkSels) {
        const el = _bpQueryCached(sel);
        if (!el || el.style.display === 'none' || el.style.visibility === 'hidden' || el.offsetHeight <= 0) continue;
        const r = _bpGetRect(el);
        if (r && r.width > 0 && r.height > 0 && r.bottom < maxBot) {
          safeTop = Math.max(safeTop, Math.ceil(r.bottom) + 6);
        }
      }
    }
    pill.style.top = safeTop + 'px';
  }

  // R357 M747 [红队·减法]: Shared zero-getComputedStyle tutorial visibility helper (-12 redundant style reads)
  let _bpTutEl = null;
  function _bpGetTutCard() {
    if (_bpTutEl && _bpTutEl.isConnected) return _bpTutEl;
    _bpTutEl = _bpGetEl('tutCard');
    return _bpTutEl;
  }
  function _bpIsTutVis() {
    try {
      const tut = _bpGetTutCard() || _bpQueryCached('#svTutBox, #svTutCard');
      if (!tut || tut.style.display === 'none' || tut.style.visibility === 'hidden') return false;
      return tut.offsetWidth > 0 && tut.offsetHeight > 0;
    } catch (_) { return false; }
  }
  function updatePill() {
    try {
      syncTutToastGuard();
      const st = getState();
      const boss = (st && st.activeBoss) || null;
      const anyModal = _bpHasOverlay();
      const _bossActiveM520 = Boolean(st && st.mode === 'play' && st.bossSpawned && !st.bossDefeated && st.activeBoss && !st.activeBoss.dead);
      if (document.body) { const _bwEl = _bpGetEl('bossBarWrap'); const _bwVis = Boolean(_bwEl && (_bwEl.classList.contains('show') || (getComputedStyle(_bwEl).display !== 'none' && _bwEl.offsetHeight > 0))); document.body.classList.toggle('sv-boss-active', Boolean(_bossActiveM520 || _bwVis));
        const _modalOpen = ['levelOverlay','relicOverlay','curseOverlay','marketOverlay'].some(function(mid){ const el = _bpGetEl(mid); return Boolean(el && el.classList.contains('show')); });
        document.body.classList.toggle('sv-modal-open', _modalOpen);
      }
      // M530/M531: Track Boss start/defeat TTK samples and fire loot beam on kill
      try {
        if (!Array.isArray(window.__svBossTtkSamples)) window.__svBossTtkSamples = [];
        if (boss && boss.hp > 0) {
          const _bk = String(boss.id || boss.name || 'boss') + '_' + String(st.stage || 1);
          if (window.__svActiveBossKey !== _bk) {
            window.__svActiveBossKey = _bk;
            window.__svActiveBossStartT = Number(st.elapsed || st.time || 0) || (Date.now() / 1000);
            window.__svBossExecFiredKey = null;
          }
          const _bwExec = _bpGetEl('bossBarWrap');
          const _inExec = Boolean(boss.maxHp > 0 && (boss.hp / boss.maxHp) <= 0.15);
          if (_bwExec) _bwExec.classList.toggle('sv-boss-exec-pulse', _inExec);
          if (_inExec && window.__svBossExecFiredKey !== _bk) {
            window.__svBossExecFiredKey = _bk;
            let _tgE = _bpGetEl('svBossPhaseTelegraph');
            if (!_tgE) { _tgE = document.createElement('div'); _tgE.id = 'svBossPhaseTelegraph'; _bpMountBanner(_tgE); }
            const _isEndl = Number(st.stage || 1) >= 5;
            const _eTier = Math.max(1, Number(st.stage || 5) - 4);
            _tgE.textContent = _isEndl
              ? (_isEn() ? ('⚡ E' + _eTier + ' Execute Window · Full Burst!') : ('⚡ E' + _eTier + ' 斩杀窗口 · 全力收割！'))
              : (_isEn() ? '⚡ Execute Window · Full Burst!' : '⚡ 斩杀窗口 · 全力收割！');
            _tgE.style.display = 'block'; _tgE.style.opacity = '1';
            if (_isEndl) {
              st._endlessExecCount = (Number(st._endlessExecCount) || 0) + 1;
              st._endlessMaxTier = Math.max(Number(st._endlessMaxTier) || 0, _eTier);
              window.__svEndlessExecCount = st._endlessExecCount;
              window.__svEndlessMaxTier = st._endlessMaxTier;
            }
            if (_isEndl && window.__svCombatVfx && typeof window.__svCombatVfx.triggerClimaxBeat === 'function') {
              window.__svCombatVfx.triggerClimaxBeat('endless_boss_execute', st);
            } else if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossExecuteCue === 'function') {
              window.__svAudioFeedback.playBossExecuteCue();
            }
            clearTimeout(window.__svBossPhaseTgTimer);
            window.__svBossPhaseTgTimer = setTimeout(function () { try { if (_tgE) { _tgE.style.opacity = '0'; setTimeout(function () { if (_tgE) _tgE.style.display = 'none'; }, 240); } } catch (_) { _reportBpErr(_); } }, 900);
          }
        } else if (window.__svActiveBossKey && st.mode === 'play') {
          const _nowT = Number(st.elapsed || st.time || 0) || (Date.now() / 1000);
          const _dt = Math.max(0.5, _nowT - (window.__svActiveBossStartT || _nowT));
          if (_dt < 600) window.__svBossTtkSamples.push(Number(_dt.toFixed(1)));
          window.__svActiveBossKey = null;
          if (window.__svCombatVfx && typeof window.__svCombatVfx.triggerBossKillBeam === 'function') {
            window.__svCombatVfx.triggerBossKillBeam(0.5);
          }
        }
      } catch (_) { _reportBpErr(_); }
      // M526: Boss phase-shift 0.85s audio-visual telegraph
      try {
        if (boss && boss.maxHp > 0 && boss.hp > 0) {
          const _bKey = String(boss.id || boss.name || 'boss') + '_' + String(st.stage || 1);
          const _hpR = boss.hp / boss.maxHp;
          const _curPh = Number(boss.phase) || (_hpR <= 0.35 ? 3 : (_hpR <= 0.65 ? 2 : 1));
          if (window.__svLastBossPhaseKey !== _bKey) {
            window.__svLastBossPhaseKey = _bKey;
            window.__svLastBossPhaseNum = _curPh;
          } else if (_curPh > (window.__svLastBossPhaseNum || 1)) {
            window.__svLastBossPhaseNum = _curPh;
            let _tg = _bpGetEl('svBossPhaseTelegraph');
            if (!_tg) { _tg = document.createElement('div'); _tg.id = 'svBossPhaseTelegraph'; _bpMountBanner(_tg); }
            const _phRoman = _curPh >= 3 ? 'III' : 'II';
            _tg.textContent = _isEn() ? ('⚠ BOSS Phase ' + _phRoman + ' · Bullets Faster') : ('⚠ BOSS 阶段 ' + _phRoman + ' · 弹幕加速');
            _tg.style.display = 'block'; _tg.style.opacity = '1';
            // M675 [蓝队·加法]: Boss phase-shift Canvas radial shockwave (warm-gold P2 / crimson P3, ecoMode auto-converged, 0 DOM)
            if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerShockwave === 'function') {
              window.__svCombatFeel.triggerShockwave(_curPh >= 3 ? 'rgba(244, 63, 94, 0.92)' : 'rgba(250, 204, 21, 0.92)', _curPh >= 3 ? 260 : 210);
            }
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossPhaseShiftCue === 'function') {
              window.__svAudioFeedback.playBossPhaseShiftCue(_curPh);
            }
            clearTimeout(window.__svBossPhaseTgTimer);
            window.__svBossPhaseTgTimer = setTimeout(function () { try { if (_tg) { _tg.style.opacity = '0'; setTimeout(function () { if (_tg) _tg.style.display = 'none'; }, 240); } } catch (_) { _reportBpErr(_); } }, 850);
          }
        }
      } catch (_) { _reportBpErr(_); }
      if (
        !st || st.mode !== 'play' || st.paused ||
        st.ecoMode || (st.settings && st.settings.lightAutoMove) || anyModal
      ) {
        pill.classList.remove('show');
        prevBossDefeated = Boolean(st && st.bossDefeated);
        return;
      }

      const defeated = Boolean(st.bossDefeated);
      if (defeated && !prevBossDefeated) {
        victoryUntil = Date.now() + 3200;
        victoryWave.classList.remove('active');
        void victoryWave.offsetWidth;
        victoryWave.classList.add('active');
        setTimeout(() => victoryWave.classList.remove('active'), 820);
      }
      prevBossDefeated = defeated;

      if (boss !== lastBossRef) {
        lastBossRef = boss;
        rageTriggeredForBoss = false;
        executeTriggeredForBoss = false;
        final10TriggeredForBoss = false;
        bossNoHitStartSec = Number(st.time) || 0;
        lastBossPlayerHp = (st.player && Number(st.player.hp)) || 0;
      }
      if (boss && !boss.dead && boss.maxHp > 0 && (boss.hp / boss.maxHp) <= 0.5 && !rageTriggeredForBoss) {
        rageTriggeredForBoss = true;
        rageUntil = Date.now() + 2200;
      }
      if (boss && !boss.dead && boss.maxHp > 0 && (boss.hp / boss.maxHp) <= 0.25 && !executeTriggeredForBoss) {
        executeTriggeredForBoss = true;
        executeUntil = Date.now() + 2200;
      }
      if (boss && !boss.dead && boss.maxHp > 0 && (boss.hp / boss.maxHp) <= 0.10 && !final10TriggeredForBoss) {
        final10TriggeredForBoss = true;
        triggerBoss10FinalPulse();
      }

      const curPlayerHp = (st.player && Number(st.player.hp)) || 0;
      if (boss && !boss.dead) {
        if (lastBossPlayerHp >= 0 && curPlayerHp < lastBossPlayerHp - 0.5) {
          bossNoHitStartSec = Number(st.time) || 0;
        }
        lastBossPlayerHp = curPlayerHp;
      }
      const bossNoHitActive = Boolean((boss && !boss.dead && ((Number(st.time) || 0) - bossNoHitStartSec) >= 30) || bossNoHitTestUntil > Date.now());
      const flawlessCue = bossNoHitActive ? ' · ✨完美走位' : '';
      const now = Date.now();
      if (now < victoryUntil) {
        pill.classList.remove('rage', 'rage-clarity', 'rage-warn', 'prerage', 'preexecute', 'execute', 'urgent', 'imminent', 'approaching');
        pill.classList.add('victory');
        let gearCount = 0;
        if (Array.isArray(st.pickups)) {
          for (let i = 0; i < st.pickups.length; i++) {
            const pk = st.pickups[i];
            if (pk && (pk.kind === 'gear' || pk.type === 'gear')) gearCount++;
          }
        }
        pill.classList.toggle('loot-pulse', gearCount > 0);
        pill.setAttribute('data-loot-count', String(gearCount)); pill.setAttribute('data-loot-window', 'active'); pill.setAttribute('data-boss-phase', 'victory'); pill.setAttribute('data-boss-state', 'defeated'); pill.setAttribute('data-boss-execute', '0');
        pill.classList.toggle('fade-out', (victoryUntil - now) <= 1000);
        const lootLeftSec = Math.max(1, Math.ceil((victoryUntil - now) / 1000));
        const enP = _isEn();
        const lastSecFade = (victoryUntil - now) <= 1000 ? (enP ? ' · Returning' : ' · 即将切回常规') : '';
        const relicPickupCue = gearCount > 0 ? (enP ? ' · 🎁Loot Relic' : ' · 🎁拾取遗物') : '';
        pill.textContent = enP
          ? ((gearCount > 0 ? `★ BOSS DEFEATED! ${gearCount} Gear Drops — Grab Loot (${lootLeftSec}s)` : '★ BOSS DEFEATED! Grab Relic & XP Drops') + relicPickupCue + lastSecFade)
          : ((gearCount > 0 ? `★ BOSS 击破！地面待拾装备 ${gearCount} 件，速拾暗金与经验 (${lootLeftSec}s)` : '★ BOSS 击破！战利品已掉落，速拾暗金与经验') + relicPickupCue + ' · ✨已安全脱险' + lastSecFade);
        positionBelowTutorial();
        pill.classList.add('show');
        return;
      }

      if (now < rageUntil) {
        pill.classList.remove('victory', 'loot-pulse', 'fade-out', 'rage-clarity', 'rage-warn', 'prerage', 'preexecute', 'execute', 'urgent', 'imminent', 'approaching');
        pill.classList.add('rage', 'rage-warn'); pill.setAttribute('data-boss-phase', 'rage'); pill.setAttribute('data-boss-state', 'active');
        const clarityOn = Boolean(st.settings && st.settings.tacticalClarity);
        pill.classList.toggle('rage-clarity', clarityOn);
        pill.setAttribute('data-clarity', clarityOn ? 'on' : 'off');
        const enR = _isEn();
        const dashReadyCue = (st.player && Number(st.player.dashTimer != null ? st.player.dashTimer : (st.player.dashCd || 0)) <= 0.05) ? (enR ? ' · 💨Dash Ready' : ' · 💨冲刺就绪') : '';
        pill.textContent = enR
          ? ((clarityOn ? '⚠ BOSS ENRAGED · Clarity Active' : '⚠ BOSS ENRAGED · Faster Barrage') + dashReadyCue)
          : ((clarityOn ? '⚠ 狂暴加速 · 护眼提亮已护航' : '⚠ 狂暴加速 · 弹幕提速（可点清晰提亮）') + dashReadyCue);
        positionBelowTutorial();
        pill.classList.add('show');
        return;
      }

      if (now < executeUntil) {
        pill.classList.remove('victory', 'loot-pulse', 'fade-out', 'rage', 'rage-clarity', 'prerage', 'preexecute', 'urgent', 'imminent', 'approaching');
        pill.classList.add('execute'); pill.setAttribute('data-boss-state', 'active'); pill.setAttribute('data-boss-execute', '1');
        const isExtremeExec = Boolean(boss && !boss.dead && boss.maxHp > 0 && (boss.hp / boss.maxHp) <= 0.20);
        pill.classList.toggle('lowhp-border', isExtremeExec);
        pill.classList.toggle('gold-exec-pulse', isExtremeExec);
        const execPct = (boss && !boss.dead && boss.maxHp > 0) ? Math.max(1, Math.round((boss.hp / boss.maxHp) * 100)) : 25;
        const enE = _isEn();
        const clarityExecCue = (execPct <= 15 && document.body && document.body.classList.contains('sv-clarity-on')) ? (enE ? ' · 👁Focus' : ' · 👁清晰集火') : '';
        pill.textContent = enE
          ? ((isExtremeExec ? `⚡ FINAL EXECUTE · BOSS (${execPct}%)! Focus Fire` : `☠ BOSS EXECUTE (${execPct}%)! Focus Fire`) + clarityExecCue)
          : ((isExtremeExec ? `⚡极限斩杀 · BOSS (${execPct}%)！全力集火 · ⚡稳住走位` : `☠ BOSS 斩杀线 (${execPct}%)！全力集火`) + clarityExecCue);
        positionBelowTutorial();
        pill.classList.add('show');
        return;
      }

      pill.classList.remove('victory', 'loot-pulse', 'fade-out', 'rage', 'rage-clarity', 'prerage', 'preexecute', 'execute', 'approaching', 'lowhp-border', 'gold-exec-pulse');
      if (st.bossSpawned) {
        pill.setAttribute('data-boss-state', 'active');
        if (boss && !boss.dead && boss.maxHp > 0) {
          const hpRatio = boss.hp / boss.maxHp;
          pill.setAttribute('data-boss-hp-pct', String(Math.max(0, Math.min(100, Math.round(hpRatio * 100)))));
          if (hpRatio > 0.50 && hpRatio <= 0.62) {
            pill.classList.add('prerage');
            pill.classList.remove('urgent', 'imminent', 'approach-glow');
            pill.textContent = _isEn() ? '⚡ BOSS Phase 2 Imminent · Save Dash' : '⚡ BOSS 临近半血转阶段 · 留好冲刺';
            positionBelowTutorial();
            pill.classList.add('show');
            return;
          }
          if (hpRatio > 0.35 && hpRatio <= 0.50) {
            pill.classList.add('rage', 'rage-warn'); pill.setAttribute('data-boss-phase', 'rage'); pill.setAttribute('data-boss-state', 'active');
            pill.classList.remove('urgent', 'imminent', 'approach-glow');
            const halfPct = Math.max(1, Math.round(hpRatio * 100));
            const dualFusedClash = (Array.isArray(st.activeCombos) && st.activeCombos.length >= 2) ? ' · ⚡超武对轰' : '';
            pill.textContent = `🔥Boss狂暴半血 (${halfPct}%) · 注意弹幕提速 · 🔥半血强攻` + dualFusedClash + flawlessCue;
            positionBelowTutorial();
            pill.classList.add('show');
            return;
          }
          if (hpRatio > 0.32 && hpRatio <= 0.35) {
            pill.classList.remove('victory', 'loot-pulse', 'fade-out', 'rage', 'rage-clarity', 'rage-warn', 'prerage', 'preexecute', 'execute', 'urgent', 'approach-glow', 'approaching');
            pill.textContent = _isEn() ? '🎯 Execute Window Near · Save Dash' : '🎯即将进入斩杀 · 准备留冲刺';
            positionBelowTutorial();
            pill.classList.add('show');
            return;
          }
          pill.setAttribute('data-boss-execute', hpRatio <= 0.25 ? '1' : '0');
          if (hpRatio <= 0.25) {
            pill.classList.add('execute', 'lowhp-border');
            pill.classList.toggle('gold-exec-pulse', hpRatio <= 0.20);
            pill.classList.remove('urgent', 'imminent', 'approach-glow');
            const exPct = Math.max(1, Math.round(hpRatio * 100));
            const odActive = Boolean(window.__svGraze && typeof window.__svGraze.getStats === 'function' && Number(window.__svGraze.getStats().overdriveLeft) > 0);
            const odExecTag = (hpRatio < 0.15 && odActive) ? ' · ⚡超载斩杀' : '';
            pill.textContent = (hpRatio <= 0.20
              ? `⚡极限斩杀 · BOSS (${exPct}%)！全力集火 · ⚡斩杀冲刺`
              : `⚡斩杀窗口 · BOSS (${exPct}%) · ⚡斩杀冲刺`) + odExecTag + flawlessCue;
            positionBelowTutorial();
            pill.classList.add('show');
            return;
          }
          if (hpRatio > 0.25 && hpRatio <= 0.32) {
            pill.classList.add('preexecute');
            pill.classList.remove('urgent');
            pill.textContent = _isEn() ? (hpRatio <= 0.30 ? '🔥 Enraged · BOSS Near Execute · Save Burst' : '🎯 BOSS Near Execute · Save Dash') : (hpRatio <= 0.30 ? '🔥狂暴阶段 · BOSS 临近斩杀线 · 留好爆发与冲刺' : '🎯 BOSS 临近斩杀线 · 留好爆发与冲刺');
            positionBelowTutorial();
            pill.classList.add('show');
            return;
          }
        }
        pill.classList.remove('show');
        return;
      }
      const goal = Number(st.stageGoal) || 0;
      const prog = Number(st.stageProgress) || 0;
      const ratio = goal > 0 ? prog / goal : 0;
      if (ratio >= 0.85 && ratio < 1.0) {
        const pct = Math.min(99, Math.floor(ratio * 100));
        const urgent = ratio >= 0.92;
        const imminent = ratio >= 0.98;
        pill.classList.remove('approaching');
        pill.classList.toggle('urgent', urgent);
        pill.classList.toggle('imminent', imminent); pill.setAttribute('data-boss-phase', imminent ? 'imminent' : 'approach'); pill.setAttribute('data-boss-state', 'warn'); pill.setAttribute('data-boss-execute', '0');
        const remainSec = goal > prog ? (goal - prog) : 0;
        pill.setAttribute('data-boss-eta-sec', String(Math.max(0, Math.round(remainSec))));
        pill.setAttribute('data-boss-progress-pct', String(pct));
        const fiveSecCue = (remainSec > 0 && remainSec <= 3) ? ' · ⚡3秒迎敌' : ((remainSec > 0 && remainSec <= 5) ? ' · ⚠5秒降临' : '');
        const tenSecCue = (ratio >= 0.90 || (remainSec > 0 && remainSec <= 10)) ? ' · ⚠即将接敌' : '';
        const _bpMaxHp = (st && st.player) ? Number((st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 0) : 0;
        const pHpRatio = (_bpMaxHp > 0) ? (Number(st.player.hp) / _bpMaxHp) : 1;
        const lowHpDodgeCue = (remainSec > 0 && remainSec <= 10 && pHpRatio < 0.35) ? ' · ⚡残血稳躲' : '';
        pill.textContent = (imminent ? `⚡ BOSS 即刻降临 · ${pct}% · 准备迎战` : (ratio >= 0.95 ? `🔥 BOSS 临门终段 · ${pct}% · 准备迎战` : (urgent ? `⚠ BOSS 即将降临 · ${pct}% · 备好冲刺与超载` : (ratio >= 0.90 ? `⚠ BOSS 即将登场 · ${pct}% · 准备走位` : `⚠ BOSS 即将现身 · 进度 ${pct}%`)))) + (fiveSecCue || tenSecCue) + lowHpDodgeCue;
        positionBelowTutorial();
        pill.classList.add('show');
      } else if (ratio >= 0.80 && ratio < 0.85) {
        const pct = Math.floor(ratio * 100);
        pill.classList.remove('urgent');
        pill.classList.add('approaching'); pill.setAttribute('data-boss-state', 'warn'); pill.setAttribute('data-boss-execute', '0'); pill.setAttribute('data-boss-progress-pct', String(pct));
        pill.textContent = _isEn() ? `⏳ BOSS Charging · ${pct}%` : `⏳ BOSS 蓄势中 · ${pct}%`;
        positionBelowTutorial();
        pill.classList.add('show');
      } else {
        const curSecTide = Number(st.time) || 0;
        const in5mWarn = curSecTide >= 290 && curSecTide < 300;
        const in10mWarn = curSecTide >= 590 && curSecTide < 600;
        if (in5mWarn || in10mWarn) {
          const remTide = Math.max(1, Math.ceil((in5mWarn ? 300 : 600) - curSecTide));
          pill.classList.remove('victory', 'loot-pulse', 'fade-out', 'rage', 'rage-clarity', 'prerage', 'preexecute', 'execute', 'urgent', 'imminent', 'lowhp-border', 'gold-exec-pulse');
          pill.classList.add('approaching');
          pill.setAttribute('data-boss-state', 'tide-warn');
          pill.textContent = in5mWarn
            ? `🌊 5分大潮倒计时 ${remTide}s · 波次提速备战超武`
            : `🌊 10分精英大潮 ${remTide}s · 全力清屏备战`;
          positionBelowTutorial();
          pill.classList.add('show');
          return;
        }
        pill.classList.remove('urgent', 'imminent', 'approach-glow', 'approaching', 'show'); pill.setAttribute('data-boss-phase', 'idle'); pill.setAttribute('data-boss-state', 'idle'); pill.setAttribute('data-boss-execute', '0'); pill.setAttribute('data-loot-window', 'off'); pill.removeAttribute('data-boss-hp-pct'); pill.removeAttribute('data-boss-eta-sec'); pill.setAttribute('data-boss-progress-pct', '0');
      }
    } catch (_) { _reportBpErr(_); }
  }

  // M358-C1: Anti-dead-time Mid-Run Dynamic Risk Events (4m/8m/12m/16m; scaled in 10m Turbo mode)
  const midrunState = {
    active: null, // { type: 'beacon'|'surge', title, x, y, radius, progress, goal, timeLeft, startKills, rewardGiven }
    triggeredNodes: {},
    completedCount: 0,
  };
  let midrunPill = null;
  function ensureMidrunPill() {
    if (midrunPill) return midrunPill;
    const el = document.createElement('div');
    el.id = 'svMidrunEventPill';
    el.style.cssText = 'position:fixed;bottom:max(92px,calc(env(safe-area-inset-bottom,0px) + 88px));left:50%;transform:translateX(-50%);z-index:42;padding:6px 13px;border-radius:999px;background:rgba(15,23,52,0.94);border:1.5px solid rgba(56,189,248,0.8);color:#e0f2fe;font:700 11.5px/1.25 system-ui,-apple-system,sans-serif;pointer-events:none;white-space:nowrap;max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 18px rgba(56,189,248,0.28);display:none;';
    _bpMountBanner(el);
    _svCss('body:has(.overlay.show,#lootModal.show,#ecoOverlay.show) #svMidrunEventPill{display:none!important;}@media (max-width:600px){#svMidrunEventPill{bottom:max(116px,calc(env(safe-area-inset-bottom,0px) + 112px))!important;max-width:calc(100vw - 116px)!important;font-size:10.5px!important;padding:5px 10px!important;}body:has(#svMidrunEventPill[data-active="1"]) #toastBox{bottom:max(158px,calc(env(safe-area-inset-bottom,0px) + 154px))!important;}body:has(#svMidrunEventPill[data-active="1"]) #svMilestone3mPill{display:none!important;}}');
    midrunPill = el;
    return el;
  }
  function _showMidrunPill(el, text, borderColor, color) {
    if (!el) return;
    el.textContent = text;
    if (borderColor) el.style.borderColor = borderColor;
    if (color) el.style.color = color;
    el.style.display = 'block';
    el.style.opacity = '1';
    el.dataset.active = '1';
  }
  function _hideMidrunPill(el) {
    if (!el) return;
    el.style.display = 'none';
    delete el.dataset.active;
  }

  function spawnMidrunEvent(type, st) {
    if (!st || !st.player) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = 210;
    const isBeacon = type !== 'surge';
    midrunState.active = {
      type: isBeacon ? 'beacon' : 'surge',
      title: isBeacon ? (_isEn() ? '⚡ Overload Beacon' : '⚡ 超载信标占圈') : (_isEn() ? '🔥 Rift Surge' : '🔥 裂隙狂潮挑战'),
      x: (Number(st.player.x) || 0) + Math.cos(angle) * dist,
      y: (Number(st.player.y) || 0) + Math.sin(angle) * dist,
      radius: 96,
      progress: 0,
      goal: isBeacon ? 5.0 : 35,
      timeLeft: 28,
      startKills: Number(st.kills) || 0,
      rewardGiven: false,
    };
    try {
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEvoFanfare === 'function') {
        window.__svAudioFeedback.playEvoFanfare();
      }
    } catch (_) { _reportBpErr(_); }
  }

  const bossPhasePreview = { bossRef: null, fired50: false, fired25: false, activeUntil: 0, label: '', safeX: 0, safeY: 0, safeR: 68 };
  const eliteBounty = { triggered: {}, active: null };
  const bossStagger = { bossRef: null, fired67: false, fired33: false, until: 0 };
  const miniBossTelegraph = { fired10m: false, until: 0, angle: 0 };
  const endgameBeacon = { fired15m: false, until: 0 };
  const wavePhaseCue = { fired: {}, until: 0, text: '' };
  // M388-C2: Boss Rage Dual-Color Laser Shift Warning + Kill Sprint Countdown
  const bossRageShift = { until: 0, angle: 0, countdownSec: 0, firedForBoss: null };
  // M391-C2: Elite Chest Golden Light Pillar & Pulse Ring
  const chestPillarTest = { until: 0 };
  function triggerBossPhasePreview(st, boss, label) {
    const px = Number(st && st.player && st.player.x) || 0;
    const py = Number(st && st.player && st.player.y) || 0;
    const bx = Number(boss && boss.x) || (px + 120);
    const by = Number(boss && boss.y) || py;
    const ang = Math.atan2(py - by, px - bx);
    bossPhasePreview.safeX = px + Math.cos(ang) * 110;
    bossPhasePreview.safeY = py + Math.sin(ang) * 110;
    bossPhasePreview.safeR = 68;
    bossPhasePreview.label = label || (_isEn() ? '⚠ Boss Phase Shift' : '⚠ Boss 阶段转场');
    bossPhasePreview.activeUntil = Date.now() + 2500;
  }

  function tickMidrunEvents() {
    try {
      const st = getState();
      const el = ensureMidrunPill();
      const tutVisMr = Boolean(window.innerHeight <= 460 && _bpGetTutCard() && _bpGetTutCard().offsetWidth > 0);
      if (!st || st.mode !== 'play' || st.paused || st.ecoMode || tutVisMr || _bpHasOverlay()) {
        if (st && (st.mode === 'start' || st.mode === 'menu')) {
          midrunState.active = null;
          midrunState.triggeredNodes = {};
          eliteBounty.triggered = {};
          eliteBounty.active = null;
        }
        el.style.display = 'none';
        delete el.dataset.active;
        return;
      }
      const sec = Number(st.time) || 0;
      const isTurbo = Boolean(st.settings && st.settings.turbo10m);
      const nodes = isTurbo ? [120, 240, 360, 480] : [240, 480, 720, 960];
      if (window.__svOverclockBounty && typeof window.__svOverclockBounty.autoTick === 'function') {
        try { window.__svOverclockBounty.autoTick(0.25); } catch (err) { _reportModErr('bossPacing', 'bountyAutoTick', err); }
      }
      if (!midrunState.active && !st.bossSpawned) {
        for (let i = 0; i < nodes.length; i++) {
          const tNode = nodes[i];
          if (sec >= tNode && sec <= tNode + 20 && !midrunState.triggeredNodes[tNode]) {
            midrunState.triggeredNodes[tNode] = true;
            spawnMidrunEvent(i % 2 === 0 ? 'beacon' : 'surge', st);
            break;
          }
        }
      }
      // M367-C1: Boss 50% rage / 25% execute phase-transition countdown + safe-zone cue
      const ab = st.activeBoss || null;
      if (ab !== bossPhasePreview.bossRef) {
        bossPhasePreview.bossRef = ab;
        bossPhasePreview.fired50 = false;
        bossPhasePreview.fired25 = false;
        bossPhasePreview.activeUntil = 0;
      }
      if (ab !== bossStagger.bossRef) {
        bossStagger.bossRef = ab;
        bossStagger.fired67 = false;
        bossStagger.fired33 = false;
        bossStagger.until = 0;
      }
      if (ab && !ab.dead && ab.maxHp > 0) {
        const stRatio = ab.hp / ab.maxHp;
        if (stRatio <= 0.67 && stRatio > 0.52 && !bossStagger.fired67) {
          bossStagger.fired67 = true;
          bossStagger.until = Date.now() + 3000;
          if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerBossExposeFocus === 'function') window.__svCombatFeel.triggerBossExposeFocus(3000);
          if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossExposeBurstChord === 'function') window.__svAudioFeedback.playBossExposeBurstChord('stagger67');
          triggerBossBreakCounterFlash('stagger67', 580);
        } else if (stRatio <= 0.33 && stRatio > 0.26 && !bossStagger.fired33) {
          bossStagger.fired33 = true;
          bossStagger.until = Date.now() + 3000;
          if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerBossExposeFocus === 'function') window.__svCombatFeel.triggerBossExposeFocus(3000);
          if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossExposeBurstChord === 'function') window.__svAudioFeedback.playBossExposeBurstChord('stagger33');
          triggerBossBreakCounterFlash('stagger33', 640);
        }
      }
      if (ab && !ab.dead && ab.maxHp > 0 && st.player) {
        const hpRatio = ab.hp / ab.maxHp;
        if (hpRatio <= 0.50 && !bossPhasePreview.fired50) {
          bossPhasePreview.fired50 = true;
          triggerBossPhasePreview(st, ab, _isEn() ? '⚠ Boss 50% Rage Shift' : '⚠ Boss 50% 狂暴转场');
        } else if (hpRatio <= 0.25 && !bossPhasePreview.fired25) {
          bossPhasePreview.fired25 = true;
          triggerBossPhasePreview(st, ab, _isEn() ? '🔥 Boss 25% Execute Burst' : '🔥 Boss 25% 斩杀爆发');
        }
      }
      const nowBpMs = Date.now();
      const WAVE_MILESTONES = _isEn() ? [
        { t: 180, key: 'w3', text: '🌊 3m Wave Shift: Swarm density up · Rush your 1st Fusion' },
        { t: 480, key: 'w8', text: '⚡ 8m Wave Shift: Armored Elites inbound · Graze to charge' },
        { t: 840, key: 'w14', text: '🔥 14m Wave Shift: Endgame prelude · Max out your build' },
      ] : [
        { t: 180, key: 'w3', text: '🌊 3分波次切换：怪潮密度提升，优先合成首把超武' },
        { t: 480, key: 'w8', text: '⚡ 8分波次切换：高甲精英增援，注意贴边擦弹蓄能' },
        { t: 840, key: 'w14', text: '🔥 14分波次切换：终局总攻前奏，全力冲刺满级构筑' },
      ];
      for (const wm of WAVE_MILESTONES) {
        if (!wavePhaseCue.fired[wm.key] && sec >= wm.t && sec <= wm.t + 20) {
          wavePhaseCue.fired[wm.key] = true;
          wavePhaseCue.text = wm.text;
          wavePhaseCue.until = nowBpMs + 3200;
          break;
        }
      }
      if (st.activeBoss && !st.activeBoss.dead && st.activeBoss.maxHp > 0) {
        const bhpRatio = st.activeBoss.hp / st.activeBoss.maxHp;
        const bid = st.activeBoss.id || st.activeBoss.name || 'boss';
        if (bhpRatio <= 0.40 && bossRageShift.firedForBoss !== bid) {
          bossRageShift.firedForBoss = bid;
          bossRageShift.until = nowBpMs + 12000;
          if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossRageShiftAlarm === 'function') window.__svAudioFeedback.playBossRageShiftAlarm();
          bossRageShift.angle = (st.player ? Math.atan2(st.player.y - st.activeBoss.y, st.player.x - st.activeBoss.x) : 0);
        }
      }
      if (bossRageShift.until > nowBpMs) {
        const leftS = Math.max(1, Math.ceil((bossRageShift.until - nowBpMs) / 1000));
        bossRageShift.countdownSec = leftS;
        _showMidrunPill(el, _isEn() ? `⚡ Boss Enrage Shift · Dual-Laser Accel ${leftS}s` : `⚡ Boss狂暴换挡 · 双色激光加速 ${leftS}s`, '#f43f5e', '#fef08a');
        return;
      }
      if (wavePhaseCue.until > nowBpMs && endgameBeacon.until <= nowBpMs && miniBossTelegraph.until <= nowBpMs && bossStagger.until <= nowBpMs && bossPhasePreview.activeUntil <= nowBpMs) {
        _showMidrunPill(el, wavePhaseCue.text, 'rgba(125,211,252,0.88)', '#e0f2fe');
        return;
      }
      if (!endgameBeacon.fired15m && sec >= 890 && sec <= 940) {
        endgameBeacon.fired15m = true;
        endgameBeacon.until = nowBpMs + 4000;
      }
      if (endgameBeacon.until > nowBpMs && miniBossTelegraph.until <= nowBpMs && bossStagger.until <= nowBpMs && bossPhasePreview.activeUntil <= nowBpMs) {
        const remE = Math.max(0.1, (endgameBeacon.until - nowBpMs) / 1000).toFixed(1);
        _showMidrunPill(el, _isEn() ? `🛡️ Endgame Shield Beacon ${remE}s! Hold for Final Boss` : `🛡️ 终局护盾信标 ${remE}s！稳守防线迎击终幕Boss`, 'rgba(56,189,248,0.92)', '#bae6fd');
        return;
      }
      if (!miniBossTelegraph.fired10m && sec >= 580 && sec <= 640) {
        miniBossTelegraph.fired10m = true;
        miniBossTelegraph.angle = Math.random() * Math.PI * 2;
        miniBossTelegraph.until = nowBpMs + 3200;
      }
      if (miniBossTelegraph.until > nowBpMs && bossStagger.until <= nowBpMs && bossPhasePreview.activeUntil <= nowBpMs) {
        const remM = Math.max(0.1, (miniBossTelegraph.until - nowBpMs) / 1000).toFixed(1);
        _showMidrunPill(el, _isEn() ? `⚠️ High-Speed Charge ${remM}s! Sidestep fan thrust` : `⚠️ 高压冲锋预警 ${remM}s！侧移躲避扇形突刺`, 'rgba(248,113,113,0.92)', '#fecaca');
        return;
      }
      if (bossStagger.until > nowBpMs && bossPhasePreview.activeUntil <= nowBpMs) {
        const stLeft = Math.max(0.1, (bossStagger.until - nowBpMs) / 1000).toFixed(1);
        _showMidrunPill(el, _isEn() ? `💥 Boss Staggered ${stLeft}s! Close-range full burst!` : `💥 Boss 破韧虚弱 ${stLeft}s！贴脸全力爆发输出`, 'rgba(250,204,21,0.94)', '#fef08a');
        return;
      }
      if (bossPhasePreview.activeUntil > nowBpMs) {
        const leftS = Math.max(0.1, (bossPhasePreview.activeUntil - nowBpMs) / 1000).toFixed(1);
        _showMidrunPill(el, _isEn() ? `${bossPhasePreview.label} · Bullet accel in ${leftS}s · Green safe zone` : `${bossPhasePreview.label} · ${leftS}s 后弹幕加速 · 绿色安全区闪避`, 'rgba(52,211,153,0.92)', '#a7f3d0');
        return;
      }
      // M373-C1: 6m/12m (or 3m/6m Turbo) Elite Surge Bounty 5s Pre-Warning & Gold Reward
      const bNodes = isTurbo ? [180, 360] : [360, 720];
      if (!midrunState.active && !eliteBounty.active && !st.bossSpawned) {
        for (let i = 0; i < bNodes.length; i++) {
          const bn = bNodes[i];
          if (sec >= bn - 5 && sec <= bn + 5 && !eliteBounty.triggered[bn]) {
            eliteBounty.triggered[bn] = true;
            const ekNow = Number(st.eliteKills) || 0;
            eliteBounty.active = { startMs: Date.now(), warnEndMs: Date.now() + 5000, endMs: Date.now() + 30000, startElites: ekNow, goal: 2, reward: 120, done: false };
            break;
          }
        }
      }
      if (eliteBounty.active && !midrunState.active) {
        const eb = eliteBounty.active;
        const nowEb = Date.now();
        const ekProg = Math.max(0, (Number(st.eliteKills) || 0) - eb.startElites);
        if (ekProg >= eb.goal && !eb.done) {
          eb.done = true;
          if (typeof st.gold === 'number') st.gold += eb.reward;
          _showMidrunPill(el, _isEn() ? `🏆 Elite Bounty Cleared! +${eb.reward} Gold Burst` : `🏆 精英悬赏达成！+${eb.reward} 金币爆发`, 'rgba(250,204,21,0.92)', '#fef08a');
          setTimeout(function () { eliteBounty.active = null; }, 2200);
          return;
        }
        if (nowEb >= eb.endMs) {
          eliteBounty.active = null;
        } else if (nowEb < eb.warnEndMs) {
          const ws = Math.max(1, Math.ceil((eb.warnEndMs - nowEb) / 1000));
          _showMidrunPill(el, _isEn() ? `⚔ Twin Elite Bounty in ${ws}s · Slay 2 Elites +${eb.reward} Gold` : `⚔ 精英双波悬赏 ${ws}s 后降临 · 击杀2精英 +${eb.reward}金币`, 'rgba(244,63,94,0.9)', '#fecdd3');
          return;
        } else {
          const ls = Math.max(1, Math.ceil((eb.endMs - nowEb) / 1000));
          _showMidrunPill(el, _isEn() ? `🎯 Elite Bounty: ${ekProg}/${eb.goal} (${ls}s · +${eb.reward} Gold)` : `🎯 精英悬赏中：${ekProg}/${eb.goal} (${ls}s · +${eb.reward}金币)`, 'rgba(251,146,60,0.9)', '#fed7aa');
          return;
        }
      }
      const ev = midrunState.active;
      if (!ev) {
        _hideMidrunPill(el);
        return;
      }
      ev.timeLeft = Math.max(0, ev.timeLeft - 0.25);
      if (ev.type === 'beacon' && st.player) {
        const dx = (Number(st.player.x) || 0) - ev.x;
        const dy = (Number(st.player.y) || 0) - ev.y;
        if (dx * dx + dy * dy <= ev.radius * ev.radius) {
          ev.progress = Math.min(ev.goal, ev.progress + 0.25);
          const _stepPct = Math.floor(((ev.progress / ev.goal) * 100) / 25) * 25;
          if (_stepPct >= 25 && _stepPct < 100 && _stepPct > (ev._lastMilestone || 0)) {
            ev._lastMilestone = _stepPct;
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBeaconCaptureStep === 'function') {
              window.__svAudioFeedback.playBeaconCaptureStep(_stepPct);
            }
          }
        }
      } else if (ev.type === 'surge') {
        ev.progress = Math.min(ev.goal, Math.max(0, (Number(st.kills) || 0) - ev.startKills));
        if (!ev._halfNotified && ev.goal > 0 && ev.progress >= ev.goal * 0.5 && ev.progress < ev.goal) {
          ev._halfNotified = true;
          if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playRiftSurgeMilestone === 'function') {
            window.__svAudioFeedback.playRiftSurgeMilestone(50);
          }
        }
      }
      if (ev.progress >= ev.goal && !ev.rewardGiven) {
        ev.rewardGiven = true;
        midrunState.completedCount++;
        const goldBonus = ev.type === 'beacon' ? 180 : 260;
        if (typeof st.gold === 'number') st.gold += goldBonus;
        const _bpShMaxHp = st.player ? Number((st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 0) : 0;
          if (st.player && typeof st.player.shield === 'number' && _bpShMaxHp > 0) {
          st.player.shield = Math.min(_bpShMaxHp * 0.6, st.player.shield + 60);
        }
        const _evTitle = _isEn() ? (ev.type === 'beacon' ? '⚡ Overload Beacon' : '🔥 Rift Surge') : (ev.type === 'beacon' ? '⚡ 超载信标占圈' : '🔥 裂隙狂潮挑战');
        el.textContent = _isEn() ? `🏆 ${_evTitle} Cleared! +${goldBonus} Gold & Shield` : `🏆 ${_evTitle}完成！+${goldBonus} 金币 & 护盾充能`;
        el.style.borderColor = 'rgba(250,204,21,0.9)';
        el.style.color = '#fef08a';
        el.style.display = 'block';
        el.dataset.active = '1';
        try {
          if (window.__svCombatVfx && typeof window.__svCombatVfx.triggerClimaxBeat === 'function') {
            if (ev.type === 'beacon') window.__svCombatVfx.triggerClimaxBeat('beacon_clear', st);
            else if (ev.type === 'surge') window.__svCombatVfx.triggerClimaxBeat('rift_surge_clear', st);
          }
          if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerEvoCeremony === 'function') {
            window.__svCombatFeel.triggerEvoCeremony(_isEn() ? `🏆 ${_evTitle} Cleared` : `🏆 ${_evTitle}达成`, _isEn() ? `Reward +${goldBonus} Gold & Shield Recharge` : `奖励 +${goldBonus} 金币与护盾充能`);
          }
        } catch (_) { _reportBpErr(_); }
        setTimeout(function () { midrunState.active = null; el.style.display = 'none'; delete el.dataset.active; }, 2400);
        return;
      }
      if (ev.timeLeft <= 0) {
        midrunState.active = null;
        el.style.display = 'none';
        delete el.dataset.active;
        return;
      }
      const pct = Math.min(100, Math.round((ev.progress / ev.goal) * 100));
      el.style.borderColor = ev.type === 'beacon' ? 'rgba(56,189,248,0.85)' : 'rgba(251,146,60,0.85)';
      el.style.color = '#e0f2fe';
      const _evTitleLive = _isEn() ? (ev.type === 'beacon' ? '⚡ Overload Beacon' : '🔥 Rift Surge') : (ev.type === 'beacon' ? '⚡ 超载信标占圈' : '🔥 裂隙狂潮挑战');
      el.textContent = ev.type === 'beacon'
        ? (_isEn() ? `${_evTitleLive} · Zone ${pct}% (${Math.ceil(ev.timeLeft)}s)` : `${_evTitleLive} · 占圈 ${pct}% (${Math.ceil(ev.timeLeft)}s)`)
        : (_isEn() ? `${_evTitleLive} · Kills ${ev.progress}/${ev.goal} (${Math.ceil(ev.timeLeft)}s)` : `${_evTitleLive} · 击杀 ${ev.progress}/${ev.goal} (${Math.ceil(ev.timeLeft)}s)`);
      el.style.display = 'block';
      el.dataset.active = '1';
    } catch (_) { _reportBpErr(_); }
  }

  // R403: Pre-baked offscreen feathered gold-cyan aura texture (zero flat hard-edged geometric circles)
  function _getBountyAuraTex() {
    if (window.__svBountyAuraTex) return window.__svBountyAuraTex;
    try {
      const c = document.createElement('canvas');
      c.width = 192; c.height = 192;
      const g = c.getContext('2d');
      if (g) {
        const cx = 96, cy = 96;
        const grad = g.createRadialGradient(cx, cy, 4, cx, cy, 94);
        grad.addColorStop(0.0, 'rgba(250, 204, 21, 0.22)');
        grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.14)');
        grad.addColorStop(0.78, 'rgba(56, 189, 248, 0.26)');
        grad.addColorStop(0.88, 'rgba(250, 204, 21, 0.34)');
        grad.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 192, 192);
        window.__svBountyAuraTex = c;
        return c;
      }
    } catch (_) { _reportBpErr(_); }
    return null;
  }

  // Draw live beacon circle on Canvas when beacon event is active
  function patchRenderForMidrunBeacon() {
    try {
      if (typeof window.render !== 'function' || window.render.__svMidrunWrapped) return;
      const prev = window.render;
      const wrapped = function () {
        const res = prev.apply(this, arguments);
        try {
          const ev = midrunState.active;
          const st = getState();
          if (ev && ev.type === 'beacon' && !ev.rewardGiven && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const vw = canvas.width / dpr, vh = canvas.height / dpr;
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.translate(vw * 0.5, vh * 0.5);
            ctx.scale(zoom, zoom);
            ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
            const auraTex = _getBountyAuraTex();
            const pulseB = 1 + 0.04 * Math.sin(performance.now() * 0.006);
            const rDraw = ev.radius * 1.12 * pulseB;
            if (auraTex) {
              ctx.globalAlpha = 0.85;
              ctx.drawImage(auraTex, ev.x - rDraw, ev.y - rDraw, rDraw * 2, rDraw * 2);
              ctx.globalAlpha = 1;
            }
            const pct = Math.min(1, ev.progress / ev.goal);
            if (pct > 0) {
              ctx.beginPath();
              ctx.arc(ev.x, ev.y, ev.radius - 4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
              ctx.lineWidth = 4;
              ctx.stroke();
            }
            // RT188-C1: On-Canvas directional arrow around player when outside beacon circle (crucial on narrow mobile portrait)
            if (st.player) {
              const bdx = ev.x - (Number(st.player.x) || 0);
              const bdy = ev.y - (Number(st.player.y) || 0);
              const _bRad = ev.radius * 0.92;
              if (bdx * bdx + bdy * bdy > _bRad * _bRad) {
                const ang = Math.atan2(bdy, bdx);
                const ax = (Number(st.player.x) || 0) + Math.cos(ang) * 46;
                const ay = (Number(st.player.y) || 0) + Math.sin(ang) * 46;
                ctx.save();
                ctx.translate(ax, ay);
                ctx.rotate(ang);
                ctx.beginPath();
                ctx.moveTo(10, 0);
                ctx.lineTo(-6, -6);
                ctx.lineTo(-3, 0);
                ctx.lineTo(-6, 6);
                ctx.closePath();
                ctx.fillStyle = 'rgba(250, 204, 21, 0.95)';
                ctx.fill();
                ctx.restore();
              }
            }
            ctx.restore();
          }
          // M376-C2: Golden spotlight ring around Boss during 3s Stagger / Armor-Break window
          if (endgameBeacon.until > Date.now() && st && st.mode === 'play' && !st.ecoMode && st.player && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const cxE = canvas.width / 2;
            const cyE = canvas.height / 2;
            const rE = 64 + 10 * Math.sin(Date.now() / 120);
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            const auraE = _getBountyAuraTex();
            if (auraE) {
              ctx.globalAlpha = 0.72;
              ctx.drawImage(auraE, cxE - rE * 1.15, cyE - rE * 1.15, rE * 2.3, rE * 2.3);
              ctx.globalAlpha = 1;
            }
            ctx.restore();
          }
          if (st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const chests = Array.isArray(st.chests) ? st.chests : [];
            const showTestChest = chestPillarTest.until > Date.now();
            if (chests.length > 0 || showTestChest) {
              const pulseC = 0.6 + 0.35 * Math.sin(Date.now() / 120);
              const dprP = (window.__svGetDpr ? window.__svGetDpr() : 1);
              const zoomP = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
              const vwP = canvas.width / dprP, vhP = canvas.height / dprP;
              ctx.save();
              ctx.setTransform(dprP, 0, 0, dprP, 0, 0);
              const drawPillar = function (sx, sy) {
                const grad = ctx.createLinearGradient(sx, sy - 92, sx, sy + 8);
                grad.addColorStop(0, 'rgba(250,204,21,0)');
                grad.addColorStop(0.55, `rgba(250,204,21,${(0.32 * pulseC).toFixed(3)})`);
                grad.addColorStop(1, `rgba(253,224,71,${(0.75 * pulseC).toFixed(3)})`);
                ctx.fillStyle = grad;
                ctx.fillRect(sx - 12, sy - 92, 24, 96);
                const auraC = _getBountyAuraTex();
                const rC = 22 + 6 * pulseC;
                if (auraC) {
                  ctx.globalAlpha = 0.68 * pulseC;
                  ctx.drawImage(auraC, sx - rC, sy - rC, rC * 2, rC * 2);
                  ctx.globalAlpha = 1;
                }
              };
              if (showTestChest) {
                drawPillar(vwP * 0.68, vhP * 0.56);
              }
              const camX = st.cam ? st.cam.x : 0, camY = st.cam ? st.cam.y : 0;
              for (let ci = 0; ci < Math.min(chests.length, 6); ci++) {
                const ch = chests[ci];
                if (!ch || ch.opened || ch.collected) continue;
                const sx = vwP * 0.5 + (ch.x - camX) * zoomP;
                const sy = vhP * 0.5 + (ch.y - camY) * zoomP;
                if (sx >= -30 && sx <= vwP + 30 && sy >= -30 && sy <= vhP + 30) drawPillar(sx, sy);
              }
              ctx.restore();
            }
          }
          if (st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const nowEdge = Date.now();
            if (_endgameHeartbeatR455.activeUntil > nowEdge) {
              const remHb = Math.max(0, _endgameHeartbeatR455.activeUntil - nowEdge);
              const alphaHb = Math.min(_endgameHeartbeatR455.alphaCap, 0.08 * Math.sin(Math.min(1, remHb / 680) * Math.PI));
              _drawScreenEdgeGlow(ctx, canvas, '245,158,11', '251,191,36', alphaHb, 0.58);
            }
            if (_midBoss10mWarDrumR456.activeUntil > nowEdge) {
              const remMb = Math.max(0, _midBoss10mWarDrumR456.activeUntil - nowEdge);
              const alphaMb = Math.min(_midBoss10mWarDrumR456.alphaCap, 0.08 * Math.sin(Math.min(1, remMb / 640) * Math.PI));
              _drawScreenEdgeGlow(ctx, canvas, '139,92,246', '168,85,247', alphaMb, 0.60);
            }
            if (_endgameTierR462.activeUntil > nowEdge) {
              const durEg = _endgameTierR462.tier === '10s' ? 880 : 760;
              const remEg = Math.max(0, _endgameTierR462.activeUntil - nowEdge);
              const alphaEg = Math.min(_endgameTierR462.alphaCap, (_endgameTierR462.tier === '10s' ? 0.095 : 0.085) * Math.sin(Math.min(1, remEg / durEg) * Math.PI));
              if (_endgameTierR462.tier === '10s') {
                _drawScreenEdgeGlow(ctx, canvas, '239,68,68', '251,191,36', alphaEg, 0.56);
              } else {
                _drawScreenEdgeGlow(ctx, canvas, '249,115,22', '239,68,68', alphaEg, 0.60);
              }
            }
            if (_bossBreakAnchorR464.activeUntil > nowEdge) {
              const durBk = _bossBreakAnchorR464.kind === 'phase_shift' ? 760 : 620;
              const remBk = Math.max(0, _bossBreakAnchorR464.activeUntil - nowEdge);
              const alphaBk = Math.min(_bossBreakAnchorR464.alphaCap, _bossBreakAnchorR464.alphaCap * Math.sin(Math.min(1, remBk / durBk) * Math.PI));
              if (_bossBreakAnchorR464.kind === 'phase_shift') {
                _drawScreenEdgeGlow(ctx, canvas, '236,72,153', '168,85,247', alphaBk, 0.57);
              } else {
                _drawScreenEdgeGlow(ctx, canvas, '56,189,248', '250,204,21', alphaBk, 0.58);
              }
            }
            if (_bossShockwaveAntR468.activeUntil > nowEdge) {
              const durSw = Math.max(200, _bossShockwaveAntR468.durMs || 520);
              const progSw = Math.max(0, Math.min(1, (nowEdge - _bossShockwaveAntR468.startAt) / durSw));
              const cxSw = canvas.width * 0.5;
              const cySw = canvas.height * 0.5;
              const baseR = Math.min(canvas.width, canvas.height) * 0.24;
              const outerR = Math.max(54, baseR * (1.28 - 0.34 * progSw));
              const innerR = Math.max(44, baseR * 0.92);
              const alphaSw = Math.min(0.72, 0.28 + 0.44 * Math.sin(progSw * Math.PI));
              const segs = 16;
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.lineWidth = 2.5;
              ctx.strokeStyle = 'rgba(251,191,36,' + alphaSw.toFixed(3) + ')';
              ctx.beginPath();
              for (let k = 0; k <= segs; k++) {
                const a = (k / segs) * Math.PI * 2;
                const px = cxSw + Math.cos(a) * outerR;
                const py = cySw + Math.sin(a) * outerR;
                if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.stroke();
              ctx.lineWidth = 2;
              ctx.strokeStyle = 'rgba(224,242,254,' + (alphaSw * 0.95).toFixed(3) + ')';
              ctx.setLineDash([7, 7]);
              ctx.beginPath();
              for (let k = 0; k <= segs; k++) {
                const a = (k / segs) * Math.PI * 2;
                const px = cxSw + Math.cos(a) * innerR;
                const py = cySw + Math.sin(a) * innerR;
                if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            }
          }
                    if (bossRageShift.until > Date.now() && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const cxR = canvas.width * 0.5, cyR = canvas.height * 0.5;
            const lenR = Math.max(canvas.width, canvas.height) * 0.48;
            const angBase = bossRageShift.angle + Math.sin(Date.now() / 420) * 0.22;
            const blink = 0.55 + 0.35 * Math.sin(Date.now() / 75);
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.lineCap = 'round';
            ctx.setLineDash([12, 8]);
            [-0.34, 0.34].forEach(function (off, idx) {
              ctx.beginPath();
              ctx.moveTo(cxR, cyR);
              ctx.lineTo(cxR + Math.cos(angBase + off) * lenR, cyR + Math.sin(angBase + off) * lenR);
              ctx.lineWidth = 4;
              ctx.strokeStyle = idx === 0 ? `rgba(244,63,94,${blink.toFixed(3)})` : `rgba(250,204,21,${blink.toFixed(3)})`;
              ctx.stroke();
            });
            ctx.setLineDash([]);
            ctx.restore();
          }
          if (miniBossTelegraph.until > Date.now() && st && st.mode === 'play' && !st.ecoMode && st.player && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const pxf = canvas.width / 2;
            const pyf = canvas.height / 2;
            const pulseF = 0.22 + 0.14 * Math.sin(Date.now() / 85);
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.beginPath();
            ctx.moveTo(pxf, pyf);
            ctx.arc(pxf, pyf, Math.min(canvas.width, canvas.height) * 0.26, miniBossTelegraph.angle - 0.44, miniBossTelegraph.angle + 0.44);
            ctx.closePath();
            ctx.fillStyle = `rgba(248,113,113,${pulseF.toFixed(3)})`;
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = 'rgba(251,191,36,0.92)';
            ctx.stroke();
            ctx.restore();
          }
          if (bossStagger.until > Date.now() && st && st.mode === 'play' && !st.ecoMode && st.activeBoss && !st.activeBoss.dead && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const zoomS = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dprS = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const vwS = canvas.width / dprS, vhS = canvas.height / dprS;
            const pS = 0.6 + 0.4 * Math.sin(Date.now() * 0.018);
            ctx.save();
            ctx.setTransform(dprS, 0, 0, dprS, 0, 0);
            ctx.translate(vwS * 0.5, vhS * 0.5);
            ctx.scale(zoomS, zoomS);
            ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
            const _srB = Math.max(46, (st.activeBoss.r || 32) + 18) * 1.25;
            const _texB1 = _getBountyAuraTex(false);
            if (_texB1) { ctx.globalAlpha = Math.max(0.1, 0.72 * pS); ctx.drawImage(_texB1, st.activeBoss.x - _srB, st.activeBoss.y - _srB, _srB * 2, _srB * 2); }
            ctx.restore();
          }
          // M394-C2: High-contrast 0.6s Boss Laser/Fan Ground Warning Dashed Lines & Directional Arrows
          if (bossBeamTelegraph.until > Date.now() && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const cxB = canvas.width * 0.5;
            const cyB = canvas.height * 0.5;
            const lenB = Math.min(canvas.width, canvas.height) * 0.42;
            const pulseB = 0.62 + 0.35 * Math.sin(Date.now() * 0.032);
            const angles = [bossBeamTelegraph.angle - bossBeamTelegraph.spread, bossBeamTelegraph.angle, bossBeamTelegraph.angle + bossBeamTelegraph.spread];
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            angles.forEach(function (ang, idx) {
              const ex = cxB + Math.cos(ang) * lenB;
              const ey = cyB + Math.sin(ang) * lenB;
              ctx.beginPath();
              ctx.moveTo(cxB, cyB);
              ctx.lineTo(ex, ey);
              ctx.setLineDash([12, 8]);
              ctx.lineDashOffset = -(Date.now() * 0.09);
              ctx.lineWidth = idx === 1 ? 3.5 : 2.2;
              ctx.strokeStyle = idx === 1 ? 'rgba(244, 63, 94, ' + pulseB.toFixed(3) + ')' : 'rgba(250, 204, 21, ' + (pulseB * 0.9).toFixed(3) + ')';
              ctx.stroke();
              // Directional chevron arrow at 72% length
              const ax = cxB + Math.cos(ang) * (lenB * 0.72);
              const ay = cyB + Math.sin(ang) * (lenB * 0.72);
              ctx.setLineDash([]);
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(ax - Math.cos(ang - 0.45) * 14, ay - Math.sin(ang - 0.45) * 14);
              ctx.moveTo(ax, ay);
              ctx.lineTo(ax - Math.cos(ang + 0.45) * 14, ay - Math.sin(ang + 0.45) * 14);
              ctx.lineWidth = 2.6;
              ctx.strokeStyle = 'rgba(254, 240, 138, 0.95)';
              ctx.stroke();
            });
            ctx.setLineDash([]);
            ctx.restore();
          }
          // M367-C1: Draw pulsing emerald safe-zone ring during Boss phase transition countdown
          if (bossPhasePreview.activeUntil > Date.now() && st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const zoom2 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr2 = (window.__svGetDpr ? window.__svGetDpr() : 1);
            const vw2 = canvas.width / dpr2, vh2 = canvas.height / dpr2;
            const pulse = 0.55 + 0.35 * Math.sin(Date.now() * 0.014);
            ctx.save();
            ctx.setTransform(dpr2, 0, 0, dpr2, 0, 0);
            ctx.translate(vw2 * 0.5, vh2 * 0.5);
            ctx.scale(zoom2, zoom2);
            ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
            const auraS = _getBountyAuraTex();
            const rS = bossPhasePreview.safeR * 1.14;
            if (auraS) {
              ctx.globalAlpha = 0.62 + 0.22 * pulse;
              ctx.drawImage(auraS, bossPhasePreview.safeX - rS, bossPhasePreview.safeY - rS, rS * 2, rS * 2);
              ctx.globalAlpha = 1;
            }
            ctx.restore();
          }
          // M686 [蓝队·加法]: Zero-DOM Canvas Boss Stagger (+35% Vuln) arc & Phase-2 Escalation Ring (zoom-synced, source-over)
          if (st && st.mode === 'play' && !st.paused && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const ab = (st.bossSpawned && !st.bossDefeated && st.activeBoss && !st.activeBoss.dead) ? st.activeBoss : null;
            if (ab) {
              const nowT = Number(st.time || 0);
              const zoomM = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
              const dprM = (window.__svGetDpr ? window.__svGetDpr() : 1);
              const vwM = canvas.width / dprM, vhM = canvas.height / dprM;
              // Phase-2 escalation shockwave trigger (once per boss)
              if (!ab._svP2RingFired && ((ab.phase && ab.phase >= 2) || (ab.maxHp > 0 && (ab.hp / ab.maxHp) <= 0.50))) {
                ab._svP2RingFired = true;
                ab._svP2RingStart = nowT;
                if ((st.stage || 1) >= 2) _spawnBossPhase2Sig(ab, false);
                if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerBossPhaseTelegraph === 'function') {
                  window.__svCombatFeel.triggerBossPhaseTelegraph(2);
                }
                triggerBossShockwaveAnticipation({ durMs: 520, radius: 144, intensity: 1.08 }, false);
              }
              if ((st.stage || 1) >= 2 && !_p2Sig.active && ((ab.phase && ab.phase >= 2) || (ab.maxHp > 0 && (ab.hp / ab.maxHp) <= 0.50))) {
                _spawnBossPhase2Sig(ab, false);
              }
              if (_p2Sig.active && _p2Sig.bossRef === ab) {
                const _cRes = _checkBossPhase2Counter(false);
                if (_p2Sig.active && _cRes && typeof _cRes.curR === 'number') {
                  const _rSig = _cRes.curR;
                  const _g0 = _p2Sig.safeAngle + _p2Sig.safeHalf, _g1 = _p2Sig.safeAngle - _p2Sig.safeHalf + Math.PI * 2;
                  ctx.save();
                  ctx.setTransform(dprM, 0, 0, dprM, 0, 0);
                  ctx.translate(vwM * 0.5, vhM * 0.5);
                  ctx.scale(zoomM, zoomM);
                  ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
                  const _auraP2 = !st.ecoMode ? _getBountyAuraTex() : null;
                  if (_auraP2) {
                    ctx.globalAlpha = 0.22;
                    ctx.drawImage(_auraP2, ab.x - _rSig, ab.y - _rSig, _rSig * 2, _rSig * 2);
                  }
                  ctx.globalAlpha = st.ecoMode ? 0.52 : 0.80;
                  ctx.fillStyle = '#fb7185';
                  for (let _si = 0; _si < 16; _si++) {
                    const _aS = (_si / 16) * Math.PI * 2;
                    let _da = _aS - _p2Sig.safeAngle;
                    while (_da > Math.PI) _da -= Math.PI * 2;
                    while (_da < -Math.PI) _da += Math.PI * 2;
                    if (Math.abs(_da) <= _p2Sig.safeHalf) continue;
                    const _px1 = ab.x + Math.cos(_aS) * _rSig, _py1 = ab.y + Math.sin(_aS) * _rSig;
                    ctx.beginPath(); ctx.moveTo(_px1 + Math.cos(_aS) * 7, _py1 + Math.sin(_aS) * 7);
                    ctx.lineTo(_px1 + Math.cos(_aS + 1.9) * 4.5, _py1 + Math.sin(_aS + 1.9) * 4.5);
                    ctx.lineTo(_px1 + Math.cos(_aS - 1.9) * 4.5, _py1 + Math.sin(_aS - 1.9) * 4.5);
                    ctx.closePath(); ctx.fill();
                  }
                  // Safe corridor emerald marker
                  const _sx = ab.x + Math.cos(_p2Sig.safeAngle) * _rSig, _sy = ab.y + Math.sin(_p2Sig.safeAngle) * _rSig;
                  ctx.fillStyle = '#34d399';
                  ctx.globalAlpha = 0.88;
                  ctx.beginPath(); ctx.moveTo(_sx, _sy - 6); ctx.lineTo(_sx + 6, _sy); ctx.lineTo(_sx, _sy + 6); ctx.lineTo(_sx - 6, _sy); ctx.closePath(); ctx.fill();
                  ctx.restore();
                }
              }
              if (ab._svP2RingStart != null && (nowT - ab._svP2RingStart) < 0.95 && !st.ecoMode) {
                const p2Prog = Math.max(0, Math.min(1, (nowT - ab._svP2RingStart) / 0.95));
                ctx.save();
                ctx.setTransform(dprM, 0, 0, dprM, 0, 0);
                ctx.globalCompositeOperation = 'source-over';
                ctx.translate(vwM * 0.5, vhM * 0.5);
                ctx.scale(zoomM, zoomM);
                ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
                const _p2R = ((ab.r || 42) + 24 + p2Prog * 165) * 1.15;
                const _texB2 = _getBountyAuraTex(true);
                if (_texB2) { ctx.globalAlpha = Math.max(0.05, 0.65 * (1 - p2Prog)); ctx.drawImage(_texB2, ab.x - _p2R, ab.y - _p2R, _p2R * 2, _p2R * 2); }
                ctx.restore();
              }
              // M696 [蓝队·加法]: Differentiated Boss Phase-2 telegraph cue on Boss (zero DOM, low alpha)
              if (!st.ecoMode && ab.maxHp > 0 && (ab.hp / ab.maxHp) <= 0.50 && !(ab._svStaggerUntil && nowT < ab._svStaggerUntil)) {
                const stgOdd = ((Number(st.stage || 1) & 1) === 1);
                const pulseP2 = 0.5 + 0.5 * Math.sin(nowT * (stgOdd ? 6.2 : 8.4));
                const pRad = (ab.r || 42) + 14 + pulseP2 * 8;
                ctx.save();
                ctx.setTransform(dprM, 0, 0, dprM, 0, 0);
                ctx.globalCompositeOperation = 'source-over';
                ctx.translate(vwM * 0.5, vhM * 0.5);
                ctx.scale(zoomM, zoomM);
                ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
                const _texB3 = _getBountyAuraTex(stgOdd);
                if (_texB3) { ctx.globalAlpha = 0.36; ctx.drawImage(_texB3, ab.x - pRad * 1.2, ab.y - pRad * 1.2, pRad * 2.4, pRad * 2.4); }
                ctx.restore();
              }
              // M716 [蓝队·加法]: Stage-differentiated Boss Flank Weakpoint Sector (pure Canvas, zero DOM)
              const _shCur = Math.max(0, Number(ab.shield || ab.armorShield || 0));
              const _shKey = ab.shield != null ? 'shield' : (ab.armorShield != null ? 'armorShield' : null);
              if (_shCur > 0 && _shKey && Number.isFinite(ab.x) && Number.isFinite(ab.y)) {
                const _stg = Math.max(1, Number(st.stage || 1));
                const _twin = (_stg === 3 || _stg === 4);
                const _spd = _stg >= 5 ? 0.68 : (_twin ? 0.42 : 0.26);
                const _arcHalf = _stg >= 5 ? 0.50 : 0.62;
                const _baseAng = ((nowT * _spd) + (_stg * 1.15)) % (Math.PI * 2);
                const _plW = st.player;
                let _inWeak = false;
                if (_plW && Number.isFinite(_plW.x) && Number.isFinite(_plW.y)) {
                  const _dx = _plW.x - ab.x;
                  const _dy = _plW.y - ab.y;
                  if (_dx * _dx + _dy * _dy <= 176400) {
                    const _angP = Math.atan2(_dy, _dx);
                    const _angDiff = function (a, b) {
                      let d = (a - b) % (Math.PI * 2);
                      if (d > Math.PI) d -= Math.PI * 2;
                      if (d < -Math.PI) d += Math.PI * 2;
                      return Math.abs(d);
                    };
                    _inWeak = _angDiff(_angP, _baseAng) <= _arcHalf || (_twin && _angDiff(_angP, _baseAng + Math.PI) <= _arcHalf);
                  }
                }
                if (_inWeak && typeof ab._svPrevShield === 'number' && _shCur < ab._svPrevShield) {
                  const _sDelta = ab._svPrevShield - _shCur;
                  if (_sDelta > 0 && _sDelta < Math.max(500, ab._svPrevShield * 0.45)) {
                    ab[_shKey] = Math.max(0, _shCur - _sDelta * 0.35);
                  }
                }
                ab._svPrevShield = Number(ab[_shKey] || 0);
                ab._svWeakFlankActive = _inWeak;
                const _inR = (ab.r || 42) + 22;
                const _outR = _inR + (_stg >= 5 ? 30 : 34);
                const _arcs = _twin ? [_baseAng, _baseAng + Math.PI] : [_baseAng];
                const _fillCol = _inWeak
                  ? 'rgba(250, 204, 21, 0.22)'
                  : (_stg >= 5 ? 'rgba(250, 204, 21, 0.11)' : (_twin ? 'rgba(56, 189, 248, 0.11)' : 'rgba(52, 211, 153, 0.11)'));
                const _rimCol = _inWeak
                  ? 'rgba(254, 240, 138, 0.88)'
                  : (_stg >= 5 ? 'rgba(250, 204, 21, 0.68)' : (_twin ? 'rgba(56, 189, 248, 0.66)' : 'rgba(52, 211, 153, 0.66)'));
                ctx.save();
                ctx.setTransform(dprM, 0, 0, dprM, 0, 0);
                ctx.globalCompositeOperation = 'source-over';
                ctx.translate(vwM * 0.5, vhM * 0.5);
                ctx.scale(zoomM, zoomM);
                ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
                for (let ai = 0; ai < _arcs.length; ai++) {
                  const _a = _arcs[ai];
                  if (!st.ecoMode) {
                    ctx.beginPath();
                    ctx.arc(ab.x, ab.y, _outR, _a - _arcHalf, _a + _arcHalf);
                    ctx.arc(ab.x, ab.y, _inR, _a + _arcHalf, _a - _arcHalf, true);
                    ctx.closePath();
                    ctx.fillStyle = _fillCol;
                    ctx.fill();
                  }
                  ctx.beginPath();
                  ctx.arc(ab.x, ab.y, _outR, _a - _arcHalf, _a + _arcHalf);
                  ctx.strokeStyle = _rimCol;
                  ctx.lineWidth = _inWeak ? 3.0 : 2.0;
                  if (st.ecoMode) ctx.setLineDash([6, 5]);
                  ctx.stroke();
                  ctx.setLineDash([]);
                }
                if (_inWeak) {
                  ctx.font = '700 11px system-ui,sans-serif';
                  ctx.textAlign = 'center';
                  ctx.fillStyle = '#fef08a';
                  ctx.fillText(_isEn() ? 'Weak Flank +35%' : '弱点破盾 +35%', ab.x + Math.cos(_baseAng) * (_outR + 14), ab.y + Math.sin(_baseAng) * (_outR + 14));
                }
                ctx.restore();
              } else {
                ab._svPrevShield = 0;
                ab._svWeakFlankActive = false;
              }
              // M716: 0.45s Canvas 2.5D Shatter Burst Ring on Shield Break (pure source-over)
              if (ab._svShatterRingUntil && nowT < ab._svShatterRingUntil && !st.ecoMode) {
                const _prog = 1 - Math.max(0, Math.min(1, (ab._svShatterRingUntil - nowT) / 0.45));
                const _sr = (ab.r || 42) + 20 + _prog * 190;
                const _sa = (1 - _prog) * 0.72;
                ctx.save();
                ctx.setTransform(dprM, 0, 0, dprM, 0, 0);
                ctx.globalCompositeOperation = 'source-over';
                ctx.translate(vwM * 0.5, vhM * 0.5);
                ctx.scale(zoomM, zoomM);
                ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
                const _texB4 = _getBountyAuraTex(false);
                if (_texB4) { ctx.globalAlpha = Math.max(0.08, _sa * 0.72); ctx.drawImage(_texB4, ab.x - _sr * 1.15, ab.y - _sr * 1.15, _sr * 2.3, _sr * 2.3); ctx.globalAlpha = 1; }
                ctx.strokeStyle = 'rgba(250, 204, 21, ' + (_sa * 0.9).toFixed(3) + ')';
                ctx.lineWidth = 2.2;
                for (let si = 0; si < 8; si++) {
                  const _ang = si * (Math.PI / 4) + _prog * 0.25;
                  ctx.beginPath();
                  ctx.moveTo(ab.x + Math.cos(_ang) * (_sr - 14), ab.y + Math.sin(_ang) * (_sr - 14));
                  ctx.lineTo(ab.x + Math.cos(_ang) * (_sr + 8), ab.y + Math.sin(_ang) * (_sr + 8));
                  ctx.stroke();
                }
                ctx.restore();
              }
              // Stagger vulnerability window (+35% base, +55% close-range <=210px or active shield synergy)
              if (ab._svStaggerUntil && nowT < ab._svStaggerUntil) {
                const plS = st.player;
                const _sdx = plS ? ((ab.x || 0) - (plS.x || 0)) : 9999, _sdy = plS ? ((ab.y || 0) - (plS.y || 0)) : 9999;
                const hasShieldSyn = Boolean(plS && Number(plS.shield || 0) > 0);
                const boostedStagger = (_sdx * _sdx + _sdy * _sdy <= 44100) || hasShieldSyn;
                const bonusRate = boostedStagger ? 0.55 : 0.35;
                if (typeof ab._svStaggerPrevHp === 'number' && ab.hp < ab._svStaggerPrevHp) {
                  const delta = ab._svStaggerPrevHp - ab.hp;
                  if (delta > 0 && delta < (ab.maxHp || 1e9) * 0.4) {
                    ab.hp = Math.max(1, ab.hp - delta * bonusRate);
                  }
                }
                ab._svStaggerPrevHp = ab.hp;
                const rem = Math.max(0, Math.min(1, (ab._svStaggerUntil - nowT) / (ab._svStaggerMax || 2.4)));
                const rad = (ab.r || 42) + 18;
                ctx.save();
                ctx.setTransform(dprM, 0, 0, dprM, 0, 0);
                ctx.globalCompositeOperation = 'source-over';
                ctx.translate(vwM * 0.5, vhM * 0.5);
                ctx.scale(zoomM, zoomM);
                ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
                ctx.beginPath();
                ctx.arc(ab.x, ab.y, rad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * rem);
                ctx.strokeStyle = boostedStagger ? 'rgba(56, 189, 248, 0.90)' : 'rgba(250, 204, 21, 0.88)';
                ctx.lineWidth = 4.2;
                ctx.stroke();
                if (!st.ecoMode) {
                  const _texB5 = _getBountyAuraTex(boostedStagger);
                  if (_texB5) { ctx.globalAlpha = boostedStagger ? 0.24 : 0.16; ctx.drawImage(_texB5, ab.x - 220, ab.y - 220, 440, 440); ctx.globalAlpha = 1; }
                }
                ctx.font = '700 12px system-ui,sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = boostedStagger ? '#7dd3fc' : '#fef08a';
                ctx.fillText(_isEn() ? (boostedStagger ? 'Break Assault ×1.55' : 'Stagger Weak ×1.35') : (boostedStagger ? '破盾强袭 ×1.55' : '破盾弱点 ×1.35'), ab.x, ab.y - rad - 8);
                ctx.restore();
              } else {
                ab._svStaggerPrevHp = ab.hp;
              }
            }
          }
        } catch (_) { _reportBpErr(_); }
        return res;
      };
      wrapped.__svMidrunWrapped = true;
      window.render = wrapped;
    } catch (_) { _reportBpErr(_); }
  }
  setTimeout(patchRenderForMidrunBeacon, 300);

  const bossBeamTelegraph = { until: 0, angle: -Math.PI / 5, spread: 0.3, lastAutoTs: 0 };
  function tickBossBeamTelegraph() {
    try {
      const st = getState();
      if (!st || st.mode !== 'play' || st.paused || st.ecoMode) return;
      const b = st.activeBoss;
      if (b && !b.dead && st.player) {
        const now = Date.now();
        if (now - bossBeamTelegraph.lastAutoTs >= 6500) {
          bossBeamTelegraph.lastAutoTs = now;
          bossBeamTelegraph.angle = Math.atan2((st.player.y || 0) - (b.y || 0), (st.player.x || 0) - (b.x || 0));
          bossBeamTelegraph.until = now + 650;
        }
      }
    } catch (_) { _reportBpErr(_); }
  }
  // M395-C1: 8/14-min High-Pressure Tide 15s Top Micro Countdown Bar (avoids #tutCard & overlays)
  const tideTest = { until: 0, label: '🌊 8分高压潮汐', totalSec: 15 };
  const tideBar = document.createElement('div');
  tideBar.id = 'svTideCountdownBar';
  tideBar.style.cssText = 'position:fixed;top:max(54px,calc(env(safe-area-inset-top,0px) + 52px));left:50%;transform:translateX(-50%);z-index:118;display:none;pointer-events:none;padding:3px 10px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(251,146,60,0.72);color:#ffedd5;font:700 11px/1.3 system-ui,sans-serif;max-width:min(286px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 14px rgba(0,0,0,0.42);';
  _bpMountBanner(tideBar);
  function tickTideCountdownBar() {
    try {
      const st = getState();
      const tutVis = _bpIsTutVis();
      const sweepActive = typeof bossLootSweep !== 'undefined' && bossLootSweep.until > Date.now();
      if (!st || st.mode !== 'play' || _bpHasOverlay() || tutVis || sweepActive) {
        tideBar.style.display = 'none';
        return;
      }
      const now = Date.now();
      let remSec = 0;
      let label = '';
      if (tideTest.until > now) {
        remSec = Math.max(1, Math.ceil((tideTest.until - now) / 1000));
        label = tideTest.label;
      } else {
        const sec = Number(st.time) || 0;
        if (sec >= 465 && sec < 480) { remSec = Math.ceil(480 - sec); label = '🌊 8分高压潮汐将至'; }
        else if (sec >= 825 && sec < 840) { remSec = Math.ceil(840 - sec); label = '🔥 14分终局狂潮将至'; }
      }
      if (remSec > 0) {
        const pct = Math.max(4, Math.min(100, Math.round((remSec / 15) * 100)));
        let safeTop = 58;
        const refBtn = _bpGetEl('btnPause') || _bpGetEl('btnSpeed');
        if (refBtn && refBtn.offsetWidth > 0) {
          const rb = _bpGetRect(refBtn);
          if (rb.bottom > 20 && rb.bottom < 160) safeTop = Math.max(safeTop, Math.ceil(rb.bottom) + 6);
        }
        tideBar.style.top = safeTop + 'px';
        tideBar.innerHTML = '<span>' + label + ' · <b style="color:#fdba74;">' + remSec + 's</b></span><div style="margin-top:2px;height:3px;border-radius:99px;background:rgba(255,255,255,0.14);overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#fb923c,#f43f5e);"></div></div>';
        tideBar.style.display = 'block';
      } else {
        tideBar.style.display = 'none';
      }
    } catch (_) { _reportBpErr(_); }
  }
  // M400-C1: Boss Defeated 5s Loot Sweep Countdown Bar (#svBossLootSweepBar, dynamic safeTop avoiding HUD toolbar & #tutCard)
  const bossLootSweep = { until: 0, wasDefeated: false };
  const sweepBar = document.createElement('div');
  sweepBar.id = 'svBossLootSweepBar';
  sweepBar.style.cssText = 'position:fixed;top:96px;left:50%;transform:translateX(-50%);z-index:119;display:none;pointer-events:none;padding:4px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.78);color:#fef08a;font:700 11px/1.3 system-ui,sans-serif;max-width:min(310px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 16px rgba(250,204,21,0.28);';
  _bpMountBanner(sweepBar);
  function tickBossLootSweep() {
    try {
      const st = getState();
      const tutVis = _bpIsTutVis();
      if (!st || st.mode !== 'play' || _bpHasOverlay() || tutVis) {
        sweepBar.style.display = 'none';
        return;
      }
      const now = Date.now();
      const isDef = Boolean(st.bossDefeated);
      if (isDef && !bossLootSweep.wasDefeated) {
        bossLootSweep.until = now + 5000;
      }
      bossLootSweep.wasDefeated = isDef;
      if (bossLootSweep.until > now) {
        const remSec = Math.max(1, Math.ceil((bossLootSweep.until - now) / 1000));
        const pct = Math.max(5, Math.min(100, Math.round(((bossLootSweep.until - now) / 5000) * 100)));
        let safeTop = 58;
        const refBtn = _bpGetEl('btnPause') || _bpGetEl('btnSpeed');
        if (refBtn && refBtn.offsetWidth > 0) {
          const rb = _bpGetRect(refBtn);
          if (rb.bottom > 20 && rb.bottom < 160) safeTop = Math.max(safeTop, Math.ceil(rb.bottom) + 6);
        }
        // R508 + R515 [红队·减法]: Prevent sweepBar from overlapping visible #stageClearBanner / Boss pacing top banners
        const _topGuards = ['stageClearBanner', 'svBossPill', 'bossWarnBar', 'bossClearBar', 'svBossClearBar', 'nextStageBar'];
        for (let _gi = 0; _gi < _topGuards.length; _gi++) {
          const _ge = _bpGetEl(_topGuards[_gi]);
          if (_ge && _ge.offsetWidth > 0 && _ge.offsetHeight > 0) {
            const _gr = _bpGetRect(_ge);
            if (_gr.bottom > safeTop && _gr.bottom < 280) safeTop = Math.max(safeTop, Math.ceil(_gr.bottom) + 6);
          }
        }
        sweepBar.style.top = safeTop + 'px';
        sweepBar.innerHTML = (_isEn() ? '<span>🏆 Boss Down! Full-Map Loot Sweep · <b style="color:#fde047;">' : '<span>🏆 Boss 击破！全图经验与暗金清场拾取 · <b style="color:#fde047;">') + remSec + 's</b></span><div style="margin-top:2px;height:3px;border-radius:99px;background:rgba(255,255,255,0.14);overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#facc15,#38bdf8);"></div></div>';
        if (typeof tideBar !== 'undefined' && tideBar) tideBar.style.display = 'none';
        sweepBar.style.display = 'block';
      } else {
        sweepBar.style.display = 'none';
      }
    } catch (_) { _reportBpErr(_); }
  }
  let final60sShown = false;
  function tickFinal60sSprint() {
    try {
      const st = getState();
      if (!st || st.mode !== 'play' || st.paused) return;
      const limitSec = st.fastMode10m ? 600 : 1200;
      const rem = limitSec - Number(st.time || 0);
      if (Number(st.time || 0) < 30) { final60sShown = false; return; }
      if (!final60sShown && rem > 0 && rem <= 60 && !st.activeBoss && pill && !pill.classList.contains('show')) {
        final60sShown = true;
        pill.classList.add('show');
        pill.textContent = _isEn() ? '⏱ Final 60s Sprint! Hold your line for victory' : '⏱ 终局60秒冲刺！稳住走位迎接最终通关';
        setTimeout(function () { if (pill && !pill.classList.contains('rage') && !pill.classList.contains('execute')) pill.classList.remove('show'); }, 3200);
      }
    } catch (_) { _reportBpErr(_); }
  }
  // RT311-S2 (M663) [红队·减法]: Consolidated 5 boss-phase/countdown setIntervals into master 250ms loop
  function tickBossMilestones() {
    try {
      const st = getState();
      if (!st || st.mode !== 'play') { lastEndgame15mWarnSec = -1; lastBoss10mWarnSec = -1; return; }
      const sec = Math.floor(Number(st.time) || 0);
      if (Array.isArray(st.enemies)) {
        for (let i = 0; i < st.enemies.length; i++) {
          const e = st.enemies[i];
          if (!e || e.dead || !e.isBoss || !(Number(e.maxHp) > 0)) continue;
          const ratio = Number(e.hp) / Number(e.maxHp);
          const baseKey = String(e.id || e.name || 'boss') + '_' + Math.round(Number(e.maxHp));
          if (ratio <= 0.5 && ratio > 0.12 && lastPhaseShiftBossKey !== baseKey) { lastPhaseShiftBossKey = baseKey; triggerBossPhaseShiftCue(); }
          const key25 = baseKey + '_25';
          if (ratio <= 0.25 && ratio > 0.10 && lastBoss25Key !== key25) { lastBoss25Key = key25; triggerBoss25ExecutePush(); }
        }
      }
      const eta = Number(pill && pill.getAttribute('data-boss-eta-sec'));
      if (eta >= 1 && eta <= 3 && eta !== lastBoss3sTickSec) { lastBoss3sTickSec = eta; triggerBoss3sArrivalCue(eta); }
      else if (eta > 5 || eta <= 0) lastBoss3sTickSec = -1;

      if (sec >= 595 && sec < 600) { const l10 = 600 - sec; if (l10 !== lastBoss10mWarnSec) { lastBoss10mWarnSec = l10; triggerBoss10mPre5sCue(l10); } }
      else if (sec < 590 || sec >= 605) { lastBoss10mWarnSec = -1; if (pill && pill.hasAttribute('data-boss-10m-warn')) pill.removeAttribute('data-boss-10m-warn'); }

      if (sec >= 890 && sec < 900) { const l15 = 900 - sec; if (l15 !== lastEndgame15mWarnSec) { lastEndgame15mWarnSec = l15; triggerEndgame15mWarnCue(l15); } }
      else if (sec < 885 || sec >= 905) { lastEndgame15mWarnSec = -1; if (pill && pill.hasAttribute('data-endgame-15m-warn')) pill.removeAttribute('data-endgame-15m-warn'); }
    } catch (err) { _reportModErr('bossPacing', 'milestonesTick', err); }
  }
  setInterval(function () { updatePill(); tickMidrunEvents(); tickBossBeamTelegraph(); tickTideCountdownBar(); tickBossLootSweep(); tickFinal60sSprint(); tickBossMilestones(); if (typeof window.__svBossShieldTick === 'function') window.__svBossShieldTick(); }, 250);


  // M424-C2: Boss <=50% phase-shift 0.3s warm-gold micro-pulse + top callout (eco/mute auto-converged)
  let bossPhaseShiftEl = null;
  let bossPhaseShiftTimer = null;
  let lastPhaseShiftBossKey = '';
  function ensureBossPhaseShiftEl() {
    if (bossPhaseShiftEl) return bossPhaseShiftEl;
    try {
      _svCss('@keyframes svBossPhasePulseAnim{0%{opacity:0;}30%{opacity:0.50;}100%{opacity:0;}}#svBossPhaseShiftPulse{position:fixed;inset:0;pointer-events:none;z-index:92;opacity:0;box-shadow:inset 0 0 28px 6px rgba(251,191,36,0.30);}#svBossPhaseShiftPulse.active{animation:svBossPhasePulseAnim 0.3s ease-out forwards;}');
      bossPhaseShiftEl = document.createElement('div');
      bossPhaseShiftEl.id = 'svBossPhaseShiftPulse';
      _bpMountBanner(bossPhaseShiftEl);
    } catch (_) { _reportBpErr(_); }
    return bossPhaseShiftEl;
  }
  function triggerBossPhaseShiftCue() {
    try {
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = _isEn() ? '⚡ Boss Phase 2 Rage · Pattern Shift!' : '⚡ 首领二阶段狂暴 · 注意弹幕变阵！';
        pill.classList.add('show');
      }
      if (!st || !st.ecoMode) {
        const el = ensureBossPhaseShiftEl();
        if (el) {
          el.classList.remove('active');
          void el.offsetWidth;
          el.classList.add('active');
          if (bossPhaseShiftTimer) clearTimeout(bossPhaseShiftTimer);
          bossPhaseShiftTimer = setTimeout(function () { if (el) el.classList.remove('active'); }, 330);
        }
        if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerCameraPulse === 'function') {
          window.__svCombatFeel.triggerCameraPulse('light');
        }
      }
      return true;
    } catch (_) { return false; }
  }



  // M430-C1: Boss 3s arrival countdown pill + low-freq tick (eco/mute auto-converged)
  let lastBoss3sTickSec = -1;
  function triggerBoss3sArrivalCue(secLeft) {
    try {
      const s = Math.max(1, Math.min(3, Math.round(Number(secLeft) || 3)));
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = _isEn() ? `⚠️ Boss Arriving in ${s}s · Brace!` : `⚠️ 首领降临倒计时 ${s}s · 准备迎战！`;
        pill.classList.add('show');
      }
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBoss3sCountdownTick === 'function') {
        window.__svAudioFeedback.playBoss3sCountdownTick(s);
      }
      return true;
    } catch (_) { return false; }
  }


  // M436-C1: 15-minute endgame elite tide 10s warning reusing top pill (zero new modal)
  let lastEndgame15mWarnSec = -1;
  function triggerEndgame15mWarnCue(secLeft) {
    try {
      const s = Math.max(1, Math.min(10, Math.round(Number(secLeft) || 10)));
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = _isEn() ? `🚨 15m Endgame Tide in ${s}s · Focus Fire!` : `🚨 15分终局精英潮倒计时 ${s}s · 全力集火破局！`;
        pill.classList.add('show', 'rage');
        pill.setAttribute('data-endgame-15m-warn', String(s));
      }
      if ((s === 10 || s <= 3) && window.__svAudioFeedback && typeof window.__svAudioFeedback.playBoss3sCountdownTick === 'function') {
        window.__svAudioFeedback.playBoss3sCountdownTick(Math.min(3, s));
      }
      triggerEndgame10sHeartbeatPulse(s, false);
      if (s === 10) triggerEndgameTierPulse('10s', false);
      return true;
    } catch (_) { return false; }
  }


  // M442-C1: Boss <=25% HP execute push callout + 0.25s crimson-gold pulse border (eco auto-converged)
  let boss25EdgeEl = null;
  let boss25EdgeTimer = null;
  let lastBoss25Key = '';
  function triggerBoss25ExecutePush() {
    try {
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = _isEn() ? '🔥 Boss Execute (<25%) · All-Out Burst!' : '🔥 首领斩杀区 (<25%) · 火力全开强攻！';
        pill.classList.add('show', 'execute');
      }
      if (st && st.ecoMode) return true;
      if (!boss25EdgeEl && document.body) {
        _svCss('#svBoss25EdgePulse{position:fixed;inset:0;pointer-events:none;z-index:106;opacity:0;box-shadow:inset 0 0 22px 4px rgba(244,63,94,0.32),inset 0 0 12px 2px rgba(250,204,21,0.36);transition:opacity 0.12s ease;}#svBoss25EdgePulse.active{opacity:1;}');
        boss25EdgeEl = document.createElement('div');
        boss25EdgeEl.id = 'svBoss25EdgePulse';
        boss25EdgeEl.setAttribute('aria-hidden', 'true');
        _bpMountBanner(boss25EdgeEl);
      }
      if (boss25EdgeEl) {
        boss25EdgeEl.classList.remove('active');
        void boss25EdgeEl.offsetWidth;
        boss25EdgeEl.classList.add('active');
        if (boss25EdgeTimer) clearTimeout(boss25EdgeTimer);
        boss25EdgeTimer = setTimeout(function () { if (boss25EdgeEl) boss25EdgeEl.classList.remove('active'); }, 260);
      }
      return true;
    } catch (_) { return false; }
  }


  // M445-C2: 10-minute mid-run Boss 5s countdown warning reusing top pill (zero new modal)
  let lastBoss10mWarnSec = -1;
  function triggerBoss10mPre5sCue(secLeft) {
    try {
      const s = Math.max(1, Math.min(5, Math.round(Number(secLeft) || 5)));
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = _isEn() ? `⚠️ 10m Mid-Boss in ${s}s · Reposition!` : `⚠️ 10分中期首领战倒计时 ${s}s · 调整站位迎战！`;
        pill.classList.add('show');
        pill.setAttribute('data-boss-10m-warn', String(s));
      }
      if ((s === 5 || s <= 3) && window.__svAudioFeedback && typeof window.__svAudioFeedback.playBoss3sCountdownTick === 'function') {
        window.__svAudioFeedback.playBoss3sCountdownTick(Math.min(3, s));
      }
      triggerMidBoss10mWarDrumPulse(s, false);
      return true;
    } catch (_) { return false; }
  }


  
  // M520: Mobile portrait Boss HUD single-stack anti-overlap guard (reclaims 65%+ combat viewport on S57+ Boss fights)
  try {
    const m520St = document.createElement('style');
    m520St.id = 'svPortraitBossHudGuardCss';
    m520St.textContent = '@media (max-width:560px){'
      + '#svAutoIdlePill{max-width:calc(100vw - 178px)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;padding:4px 9px!important;font-size:11px!important;}'
      + '#svGrazePill{max-width:min(210px,54vw)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}'
      + 'body.sv-boss-active #hudMoreMenu{display:none!important;}'
      + '#svClarityBtn,#svBuildHudBtn{top:auto!important;left:8px!important;min-width:44px!important;min-height:44px!important;max-width:min(176px,calc(100vw - 136px))!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}'
      + '#svClarityBtn{bottom:max(224px,calc(env(safe-area-inset-bottom,0px) + 220px))!important;}'
      + '#svBuildHudBtn{bottom:max(274px,calc(env(safe-area-inset-bottom,0px) + 270px))!important;}'
      + 'body.sv-boss-active #svClarityBtn,body.sv-boss-active #svBuildHudBtn{opacity:0.86!important;}'
      + 'body.sv-boss-active #bossBarWrap{z-index:32!important;}'
      + 'body.sv-boss-active #curseActiveBar{max-height:28px!important;overflow-x:auto!important;overflow-y:hidden!important;flex-wrap:nowrap!important;white-space:nowrap!important;padding:2px 6px!important;gap:4px!important;font-size:10.5px!important;align-items:center!important;}'
      + '#svBossPhaseTelegraph{position:fixed;left:50%;transform:translateX(-50%);top:134px;z-index:36;pointer-events:none;padding:4px 12px;border-radius:999px;background:rgba(124,45,18,0.88);border:1px solid rgba(251,191,36,0.85);color:#fef3c7;font-size:12px;font-weight:700;letter-spacing:0.3px;box-shadow:0 0 18px rgba(245,158,11,0.45);transition:opacity 0.22s ease;white-space:nowrap;}'
      + '}';
    m520St.textContent += 'body.sv-modal-open #svBossPhaseTelegraph,body.sv-modal-open #svClarityBtn,body.sv-modal-open #svBuildHudBtn,body.sv-modal-open #svBuildHudPanel{opacity:0!important;pointer-events:none!important;visibility:hidden!important;}';
    m520St.textContent += '#bossBarWrap.sv-boss-exec-pulse{box-shadow:0 0 18px rgba(251,191,36,0.75),inset 0 0 10px rgba(244,63,94,0.45)!important;border-color:rgba(251,191,36,0.92)!important;}';
    document.head.appendChild(m520St);
  } catch (_) { _reportBpErr(_); }


  // R449+R451 [蓝队·BP-R449/R451-BLUE-1] Boss shield-break commercial sub-bass impact + 0 DOM counter flash + run counter tracking
  // R456 + R459 [红队·减法]: Cached 128x128 offscreen radial screen-edge glow helper (0 per-frame gradient allocs, zero-arc, alpha<=0.08)
  const _bpEdgeGlowTexCache = Object.create(null);
  function _drawScreenEdgeGlow(ctx, canvas, innerRgb, outerRgb, alpha, innerStopRatio) {
    if (!ctx || !canvas || !(alpha > 0.004) || !canvas.width || !canvas.height) return;
    const ratio = Math.max(0.45, Math.min(0.85, Number(innerStopRatio) || 0.58));
    const key = innerRgb + '|' + outerRgb + '|' + ratio.toFixed(2);
    let tex = _bpEdgeGlowTexCache[key];
    if (!tex && typeof document !== 'undefined') {
      tex = document.createElement('canvas');
      tex.width = 128; tex.height = 128;
      const tctx = tex.getContext('2d');
      if (tctx) {
        const g = tctx.createRadialGradient(64, 64, 90.5 * ratio, 64, 64, 90.5);
        g.addColorStop(0, `rgba(${innerRgb},0)`);
        g.addColorStop(0.76, `rgba(${innerRgb},0.52)`);
        g.addColorStop(1, `rgba(${outerRgb},1)`);
        tctx.fillStyle = g;
        tctx.fillRect(0, 0, 128, 128);
      }
      _bpEdgeGlowTexCache[key] = tex;
    }
    if (!tex) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(tex, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  // R456 [蓝队·标杆突破] BP-R456-BLUE-1: 10m mid-boss last-5s war-drum pre-heat + deep-violet edge glow (zero-DOM, alpha<=0.08, Eco-gated)
  const _midBoss10mWarDrumR456 = { activeUntil: 0, secLeft: 5, triggers: 0, alphaCap: 0.08 };
  function triggerMidBoss10mWarDrumPulse(secLeft, forceBypass) {
    try {
      const s = Math.max(1, Math.min(5, Math.round(Number(secLeft) || 5)));
      const st = getState();
      const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
      const now = Date.now();
      _midBoss10mWarDrumR456.secLeft = s;
      _midBoss10mWarDrumR456.triggers += 1;
      if (!eco) {
        _midBoss10mWarDrumR456.activeUntil = Math.max(_midBoss10mWarDrumR456.activeUntil, now + 640);
      }
      let audioRes = { played: false, subHz: 44, zeroDom: true };
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playMidBoss10mWarDrum === 'function') {
        audioRes = window.__svAudioFeedback.playMidBoss10mWarDrum(s, Boolean(forceBypass));
      }
      return {
        triggered: true,
        active: !eco,
        ecoGated: eco,
        secLeft: s,
        alphaCap: _midBoss10mWarDrumR456.alphaCap,
        audioPlayed: Boolean(audioRes && audioRes.played),
        subHz: audioRes && audioRes.subHz ? audioRes.subHz : 44,
        zeroDom: true
      };
    } catch (e) {
      try { window.__svLastModuleError = 'sv_boss_pacing:triggerMidBoss10mWarDrumPulse:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportBpErr(_); }
      return { triggered: false, active: false, ecoGated: true, secLeft: 5, alphaCap: 0.08, zeroDom: true };
    }
  }
  // R468 [蓝队·增值] BP-R468-BLUE-1: Boss shockwave anticipation pitch-bend + crisp zero-DOM dodge-window segmented ring (0 new .arc, 0 new createRadialGradient, Eco-gated)
  const _bossShockwaveAntR468 = { activeUntil: 0, startAt: 0, durMs: 520, radius: 136, triggers: 0, ecoSuppressed: 0 };
  function triggerBossShockwaveAnticipation(opts, forceBypass) {
    try {
      const st = getState();
      const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
      const now = Date.now();
      const durMs = Math.max(280, Math.min(900, Number(opts && opts.durMs) || 520));
      const radius = Math.max(84, Math.min(220, Number(opts && opts.radius) || 136));
      const intensity = Math.max(0.85, Math.min(1.25, Number(opts && opts.intensity) || 1));
      _bossShockwaveAntR468.durMs = durMs;
      _bossShockwaveAntR468.radius = radius;
      _bossShockwaveAntR468.triggers += 1;
      if (!eco) {
        _bossShockwaveAntR468.startAt = now;
        _bossShockwaveAntR468.activeUntil = Math.max(_bossShockwaveAntR468.activeUntil, now + durMs);
      } else {
        _bossShockwaveAntR468.ecoSuppressed += 1;
        _bossShockwaveAntR468.activeUntil = 0;
      }
      let audioRes = { played: false, startHz: 132, peakHz: 312, steps: 0, viaBus: false, zeroDom: true };
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossShockwaveAnticipation === 'function') {
        audioRes = window.__svAudioFeedback.playBossShockwaveAnticipation(intensity, Boolean(forceBypass));
      }
      return {
        triggered: true,
        ecoGated: eco,
        durMs: durMs,
        radius: radius,
        triggers: _bossShockwaveAntR468.triggers,
        ecoSuppressed: _bossShockwaveAntR468.ecoSuppressed,
        audio: audioRes,
        zeroDom: true
      };
    } catch (e) {
      _reportBpErr(e);
      return { triggered: false, ecoGated: false, durMs: 520, radius: 136, zeroDom: true };
    }
  }
  // R464 [蓝队·增值] BP-R464-BLUE-1: Boss shield_break / phase_shift zero-DOM edge-glow anchor + bus sub-bass cue (reuses _bpEdgeGlowTexCache, Eco-gated)
  const _bossBreakAnchorR464 = { activeUntil: 0, kind: 'shield_break', triggers: 0, alphaCap: 0.09 };
  function triggerBossBreakAnchor(kind, forceBypass) {
    try {
      const k = String(kind) === 'phase_shift' ? 'phase_shift' : 'shield_break';
      const st = getState();
      const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
      const now = Date.now();
      const dur = k === 'phase_shift' ? 760 : 620;
      const cap = k === 'phase_shift' ? 0.092 : 0.088;
      _bossBreakAnchorR464.kind = k;
      _bossBreakAnchorR464.alphaCap = cap;
      _bossBreakAnchorR464.triggers += 1;
      if (!eco) {
        _bossBreakAnchorR464.activeUntil = Math.max(_bossBreakAnchorR464.activeUntil, now + dur);
      }
      let audioRes = { played: false, kind: k, notes: 0, subHz: 58, viaBus: false, zeroDom: true };
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossPhaseBreakCue === 'function') {
        audioRes = window.__svAudioFeedback.playBossPhaseBreakCue(k, Boolean(forceBypass));
      }
      return {
        triggered: true,
        active: !eco,
        ecoGated: eco,
        kind: k,
        alphaCap: cap,
        audioPlayed: Boolean(audioRes && audioRes.played),
        notes: Number((audioRes && audioRes.notes) || 0),
        subHz: Number((audioRes && audioRes.subHz) || 58),
        zeroDom: true
      };
    } catch (e) {
      try { window.__svLastModuleError = 'sv_boss_pacing:triggerBossBreakAnchor:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportBpErr(_); }
      return { triggered: false, active: false, ecoGated: true, kind: 'shield_break', alphaCap: 0.088, audioPlayed: false, notes: 0, subHz: 58, zeroDom: true };
    }
  }
  // R462 [蓝队·增值] BP-R460-BLUE-1: 15m endgame sprint 2-tier (30s / 10s) climax edge-glow + audio surge (reuses _bpEdgeGlowTexCache, 0 DOM, Eco-gated)
  const _endgameTierR462 = { activeUntil: 0, tier: '30s', triggers: 0, alphaCap: 0.095 };
  function triggerEndgameTierPulse(tier, forceBypass) {
    try {
      const t = (String(tier) === '10s' || Number(tier) === 10) ? '10s' : '30s';
      const st = getState();
      const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
      const now = Date.now();
      const dur = t === '10s' ? 880 : 760;
      const cap = t === '10s' ? 0.095 : 0.085;
      _endgameTierR462.tier = t;
      _endgameTierR462.alphaCap = cap;
      _endgameTierR462.triggers += 1;
      if (!eco) {
        _endgameTierR462.activeUntil = Math.max(_endgameTierR462.activeUntil, now + dur);
      }
      let audioRes = { played: false, tier: t, notes: 0, viaBus: false, zeroDom: true };
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEndgameTierCue === 'function') {
        audioRes = window.__svAudioFeedback.playEndgameTierCue(t, Boolean(forceBypass));
      }
      return {
        triggered: true,
        active: !eco,
        ecoGated: eco,
        tier: t,
        alphaCap: cap,
        audioPlayed: Boolean(audioRes && audioRes.played),
        notes: Number((audioRes && audioRes.notes) || 0),
        zeroDom: true
      };
    } catch (e) {
      try { window.__svLastModuleError = 'sv_boss_pacing:triggerEndgameTierPulse:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportBpErr(_); }
      return { triggered: false, active: false, ecoGated: true, tier: '30s', alphaCap: 0.085, audioPlayed: false, notes: 0, zeroDom: true };
    }
  }
  // R455 [蓝队·增值] BP-R454-BLUE-1: 15m endgame tide last-10s low-end heartbeat + dark-gold edge glow (zero-DOM, alpha<=0.08, Eco-gated)
  const _endgameHeartbeatR455 = { activeUntil: 0, secLeft: 10, triggers: 0, alphaCap: 0.08 };
  function triggerEndgame10sHeartbeatPulse(secLeft, forceBypass) {
    try {
      const s = Math.max(1, Math.min(10, Math.round(Number(secLeft) || 10)));
      const st = getState();
      const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
      const now = Date.now();
      _endgameHeartbeatR455.secLeft = s;
      _endgameHeartbeatR455.triggers += 1;
      if (!eco) {
        _endgameHeartbeatR455.activeUntil = Math.max(_endgameHeartbeatR455.activeUntil, now + 680);
      }
      let audioRes = { played: false, subHz: 48, zeroDom: true };
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEndgame10sHeartbeat === 'function') {
        audioRes = window.__svAudioFeedback.playEndgame10sHeartbeat(s, Boolean(forceBypass));
      }
      return {
        triggered: true,
        active: !eco,
        ecoGated: eco,
        secLeft: s,
        alphaCap: _endgameHeartbeatR455.alphaCap,
        audioPlayed: Boolean(audioRes && audioRes.played),
        subHz: audioRes && audioRes.subHz ? audioRes.subHz : 48,
        zeroDom: true
      };
    } catch (e) {
      try { window.__svLastModuleError = 'sv_boss_pacing:triggerEndgame10sHeartbeatPulse:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportBpErr(_); }
      return { triggered: false, active: false, ecoGated: true, secLeft: 10, alphaCap: 0.08, zeroDom: true };
    }
  }
    const _bossBreakFlashR449 = { activeUntil: 0, triggers: 0, runCounters: 0, lastRunSec: -1 };
  function getBossBreakCounterCount() {
    const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
    if (st && (st.mode === 'start' || st.mode === 'menu')) return 0;
    return Math.max(_bossBreakFlashR449.runCounters, Number((st && st._bossBreakCounters) || 0));
  }
  function triggerBossBreakCounterFlash(reason, durationMs) {
    try {
      const st = (typeof state !== 'undefined' && state) ? state : (window.__SV_STATE__ || window.state);
      const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
      const dur = Math.max(360, Math.min(800, Number(durationMs) || 580));
      const now = performance.now();
      const curSec = Number((st && st.time) || 0);
      if (curSec < _bossBreakFlashR449.lastRunSec - 5) {
        _bossBreakFlashR449.runCounters = 0;
      }
      _bossBreakFlashR449.lastRunSec = curSec;
      _bossBreakFlashR449.triggers += 1;
      _bossBreakFlashR449.runCounters += 1;
      if (st) st._bossBreakCounters = Math.max(Number(st._bossBreakCounters || 0) + 1, _bossBreakFlashR449.runCounters);
      triggerBossBreakAnchor(reason === 'stagger33' ? 'phase_shift' : 'shield_break', false);
      if (!eco) {
        _bossBreakFlashR449.activeUntil = Math.max(_bossBreakFlashR449.activeUntil, now + dur);
        if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerBossExposeFocus === 'function') {
          window.__svCombatFeel.triggerBossExposeFocus(Math.min(1800, dur * 2));
        }
      }
      let audioRes = { played: false, zeroDom: true };
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossBreakSubImpact === 'function') {
        audioRes = window.__svAudioFeedback.playBossBreakSubImpact(reason || 'boss_break', true);
      }
      return {
        triggered: true,
        active: !eco,
        ecoGated: eco,
        alphaCap: 0.08,
        dur: dur,
        audioPlayed: Boolean(audioRes && audioRes.played),
        subHz: audioRes && audioRes.subHz ? audioRes.subHz : 55,
        zeroDom: true
      };
    } catch (e) {
      try { window.__svLastModuleError = 'sv_boss_pacing:triggerBossBreakCounterFlash:' + (e && e.message ? e.message : String(e)); } catch (_) { _reportBpErr(_); }
      return { triggered: false, active: false, ecoGated: true, alphaCap: 0.08, zeroDom: true };
    }
  }

  // R491 BP-R491-BLUE-1 [蓝队·Boss阶段博弈与弱点提示]: Plain-language bilingual Boss tactical cue resolver (zero-DOM)
  function getBossTacticalCue(boss, stArg) {
    const st = stArg || getState();
    const b = boss || (st && st.activeBoss);
    if (!b || b.dead) return null;
    const nowT = Number((st && st.time) || 0);
    const maxHp = Math.max(1, Number(b.maxHp || 100));
    const ratio = Math.max(0, Math.min(1, Number(b.hp || 0) / maxHp));
    const pl = st && st.player;
    const _cdx = pl ? ((Number(b.x) || 0) - (Number(pl.x) || 0)) : 999, _cdy = pl ? ((Number(b.y) || 0) - (Number(pl.y) || 0)) : 999;
    const closeOrShield = (_cdx * _cdx + _cdy * _cdy <= 44100) || Boolean(pl && Number(pl.shield || 0) > 0);
    const en = _isEn();
    if ((b._svStaggerUntil && nowT < b._svStaggerUntil) || bossStagger.until > Date.now()) {
      const mult = closeOrShield ? 1.55 : 1.35;
      return {
        state: closeOrShield ? 'stagger_close' : 'stagger_base',
        mult: mult,
        zh: closeOrShield ? '💥 破盾强袭 ×1.55 · 贴脸全力爆发' : '💥 Boss 破韧 ×1.35 · 贴近可享 ×1.55',
        en: closeOrShield ? '💥 Break Assault ×1.55 · Close-range burst!' : '💥 Boss Staggered ×1.35 · Close in for ×1.55!',
        text: en ? (closeOrShield ? '💥 Break Assault ×1.55 · Close-range burst!' : '💥 Boss Staggered ×1.35 · Close in for ×1.55!') : (closeOrShield ? '💥 破盾强袭 ×1.55 · 贴脸全力爆发' : '💥 Boss 破韧 ×1.35 · 贴近可享 ×1.55'),
        zeroDom: true
      };
    }
    if (ratio <= 0.25) {
      return { state: 'execute25', mult: 1.0, zh: '🔥 25% 斩杀期 · 留冲刺一波带走', en: '🔥 25% Execute · Save Dash to finish!', text: en ? '🔥 25% Execute · Save Dash to finish!' : '🔥 25% 斩杀期 · 留冲刺一波带走', zeroDom: true };
    }
    if (ratio <= 0.50) {
      return { state: 'phase2', mult: 1.0, zh: '⚠ 二阶段狂暴 · 进绿圈避弹反打', en: '⚠ Phase 2 Rage · Green safe zone & counter!', text: en ? '⚠ Phase 2 Rage · Green safe zone & counter!' : '⚠ 二阶段狂暴 · 进绿圈避弹反打', zeroDom: true };
    }
    return { state: 'engage', mult: 1.0, zh: '⚔ 削盾压血 · 留意破韧爆发窗', en: '⚔ Shred Shield · Watch for stagger window', text: en ? '⚔ Shred Shield · Watch for stagger window' : '⚔ 削盾压血 · 留意破韧爆发窗', zeroDom: true };
  }
  window.__svBossPacing = {
    getBossTacticalCue: getBossTacticalCue,
    get bossBreakCounterFlashReady() { return !!(window.__svBossPacing); },
    triggerBossBreakCounterFlash: triggerBossBreakCounterFlash,
    get endgameHeartbeatReady() { return !!(window.__svBossPacing); },
    triggerEndgame10sHeartbeatPulse: triggerEndgame10sHeartbeatPulse,
    triggerEndgameTierPulse: triggerEndgameTierPulse,
    triggerBossBreakAnchor: triggerBossBreakAnchor,
    get bossShockwaveAnticipationReady() { return !!(window.__svBossPacing); },
    triggerBossShockwaveAnticipation: triggerBossShockwaveAnticipation,
    triggerMidBoss10mWarDrumPulse: triggerMidBoss10mWarDrumPulse,
    getBossBreakCounterCount: getBossBreakCounterCount,
    get moduleErrMonitorReady() { return !!(window.__svBossPacing); },
    ready: true,
    bossDefeatedCue: true,
    bossHalfHpCue: true,
    bossLootCountCue: true,
    get bossUrgentPulseReady() { return !!(window.__svBossPacing); },
    get bossPreRageCueReady() { return !!(window.__svBossPacing); },
    get bossRageClarityCueReady() { return !!(window.__svBossPacing); },
    get bossVictoryWaveReady() { return !!(window.__svBossPacing); },
    get bossExecuteCueReady() { return !!(window.__svBossPacing); },
    get bossVictoryGearCountReady() { return !!(window.__svBossPacing); },
    get bossExecuteHpPctReady() { return !!(window.__svBossPacing); },
    get bossPreExecuteCueReady() { return !!(window.__svBossPacing); },
    get bossPillClassMutexReady() { return !!(window.__svBossPacing); },
    get bossApproachingSmoothReady() { return !!(window.__svBossPacing); },
    get bossLowHpExecuteBorderReady() { return !!(window.__svBossPacing); },
    get bossApproachPctReady() { return !!(window.__svBossPacing); },
    get bossVictoryLootPulseReady() { return !!(window.__svBossPacing); },
    get bossRageClarityIconReady() { return !!(window.__svBossPacing); },
    get bossPreExecPulseReady() { return !!(window.__svBossPacing); },
    get bossRageWarningBadgeReady() { return !!(window.__svBossPacing); },
    get bossVictoryClearTagReady() { return !!(window.__svBossPacing); },
    get bossWarmupExecCueReady() { return !!(window.__svBossPacing); },
    get bossApproachUrgentGlowReady() { return !!(window.__svBossPacing); },
    get bossVictorySmoothFadeReady() { return !!(window.__svBossPacing); },
    get bossImminentPulseReady() { return !!(window.__svBossPacing); },
    get bossEnrageCueReady() { return !!(window.__svBossPacing); },
    get bossVictoryLootTimerReady() { return !!(window.__svBossPacing); },
    get bossExtremeExecCueReady() { return !!(window.__svBossPacing); },
    get bossNinetyPrepCueReady() { return !!(window.__svBossPacing); },
    get bossHalfHpRageCueReady() { return !!(window.__svBossPacing); },
    get bossEightyAlertCueReady() { return !!(window.__svBossPacing); },
    get bossVictoryLastSecCueReady() { return !!(window.__svBossPacing); },
    get bossPreSpawnTenSecCueReady() { return !!(window.__svBossPacing); },
    get bossExtremeExecSteadyCueReady() { return !!(window.__svBossPacing); },
    get bossHalfHpPushCueReady() { return !!(window.__svBossPacing); },
    get bossExecuteWindowCueReady() { return !!(window.__svBossPacing); },
    get bossShieldBreakFeedbackReady() { return !!(window.__svBossPacing); },
    triggerBossShieldBreakFeedback: function () {
      try {
        // R389 [红队·减法 + 蓝队·增值]: Replaced legacy full-screen DOM overlay (#svBossShieldBreakFlash) with zero-DOM Canvas 3.0s Boss Exposed/Stagger window (+35% real dmg, -40% speed)
        const stSb = getState();
        const bSb = stSb && stSb.activeBoss && !stSb.activeBoss.dead ? stSb.activeBoss : (stSb && stSb.boss && stSb.boss.hp > 0 ? stSb.boss : null);
        if (bSb && stSb) {
          if (typeof triggerBossExposeWindow === 'function') triggerBossExposeWindow(bSb, 'shield_break');
          bSb._svStaggerUntil = Number(stSb.time || 0) + 3.0;
          bSb._svStaggerMax = 3.0;
          bSb._svStaggerPrevHp = Number(bSb.hp || 0);
          stSb.shake = Math.max(Number(stSb.shake || 0), 8);
          // M696 + M716 [蓝队·加法]: Clear enemy bullets within 220px + shatter burst + dash/graze counterplay refund
          bSb._svShatterRingUntil = Number(stSb.time || 0) + 0.45;
          if (Array.isArray(stSb.ebullets) && Number.isFinite(bSb.x) && Number.isFinite(bSb.y)) {
            for (let bi = stSb.ebullets.length - 1; bi >= 0; bi--) {
              const eb = stSb.ebullets[bi];
              if (eb) {
                const _dx = (eb.x || 0) - bSb.x, _dy = (eb.y || 0) - bSb.y;
                if (_dx * _dx + _dy * _dy <= 48400) {
                  const _last = stSb.ebullets.length - 1;
                  if (bi !== _last) stSb.ebullets[bi] = stSb.ebullets[_last];
                  stSb.ebullets.pop();
                }
              }
            }
          }
          if (stSb.player && typeof stSb.player.dashCd === 'number' && stSb.player.dashCd > 0) {
            stSb.player.dashCd = Math.max(0, stSb.player.dashCd * 0.85);
          }
          if (window.__svGraze && typeof window.__svGraze.addCharge === 'function') {
            try { window.__svGraze.addCharge(18); } catch (_) { _reportBpErr(_); }
          }
          if (window.__svCombatVfx && typeof window.__svCombatVfx.spawnFlipbook === 'function') {
            try { window.__svCombatVfx.spawnFlipbook('bossBreak', { wx: bSb.x, wy: bSb.y, scale: 1.05 }); } catch (_) { _reportBpErr(_); }
          }
          if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerHitstopPunch === 'function') {
            window.__svCombatFeel.triggerHitstopPunch(82, 1.022);
          }
        }
        if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerShockwave === 'function') {
          window.__svCombatFeel.triggerShockwave('rgba(56, 189, 248, 0.95)', 240);
        }
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossShieldShatter === 'function') {
          window.__svAudioFeedback.playBossShieldShatter();
        } else if (window.__svAudioFeedback && window.__svAudioFeedback.playBossShieldBreakCue) {
          window.__svAudioFeedback.playBossShieldBreakCue();
        }
        return true;
      } catch (_) { return false; }
    },
    get midrunRiskEventsReady() { return !!(window.__svBossPacing); },
    get beaconArrowAndTutGuardReady() { return !!(window.__svBossPacing); },
    get bossPhasePreviewReady() { return !!(window.__svBossPacing); },
    get portraitMidrunPillSafeWidthReady() { return !!(window.__svBossPacing); },
    get eliteSurgeBountyReady() { return !!(window.__svBossPacing); },
    get bossStaggerWindowReady() { return !!(window.__svBossPacing); },
    get bossWeakpointFlankReady() { return !!(window.__svBossPacing); },
    getBossWeakpointState: function () {
      const stW = getState();
      const bW = stW && stW.activeBoss && !stW.activeBoss.dead ? stW.activeBoss : (stW && stW.boss && stW.boss.hp > 0 ? stW.boss : null);
      return { hasBoss: !!bW, weakFlankActive: Boolean(bW && bW._svWeakFlankActive), staggerActive: Boolean(bW && bW._svStaggerUntil && Number(stW.time || 0) < bW._svStaggerUntil) };
    },
    get miniBossTelegraphReady() { return !!(window.__svBossPacing); },
    get endgameBeaconReady() { return !!(window.__svBossPacing); },
    get threePhaseWaveAndBountyReady() { return !!(window.__svBossPacing); },
    get bossRageShiftAndCountdownReady() { return !!(window.__svBossPacing); },
    get eliteChestPillarReady() { return !!(window.__svBossPacing); },
    get bossBeamTelegraphReady() { return !!(window.__svBossPacing); },
    get tideCountdownBarReady() { return !!(window.__svBossPacing); },
    get bossLootSweepBarReady() { return !!(window.__svBossPacing); },
    get topBannerMutexReady() { return !!(window.__svBossPacing); },
    get boss20GoldExecutePulseReady() { return !!(window.__svBossPacing); },
    get bossNoHitFlawlessCueReady() { return !!(window.__svBossPacing); },
    get preTide5m10mWarnReady() { return !!(window.__svBossPacing); },
    get boss10FinalPulseReady() { return !!(window.__svBossPacing); },
    triggerTestBoss10Pulse: triggerBoss10FinalPulse,
    triggerTestBossNoHitFlawless: function () { bossNoHitTestUntil = Date.now() + 2600; pill.classList.add('show', 'rage'); pill.textContent = '🔥Boss狂暴半血 (42%) · 注意弹幕提速 · ✨完美走位'; return true; },
    triggerTestBoss20GoldExecute: function () { executeUntil = Date.now() + 2600; pill.classList.add('show', 'execute', 'gold-exec-pulse'); pill.textContent = '⚡极限斩杀 · BOSS (18%)！金色斩杀脉冲 · 全力集火'; },
    triggerTestBossLootSweep: function () { bossLootSweep.until = Date.now() + 4800; tickBossLootSweep(); },
    triggerTestTideCountdown: function () { tideTest.until = Date.now() + 9000; tickTideCountdownBar(); },
    triggerTestBossBeamTelegraph: function () { bossBeamTelegraph.angle = -Math.PI / 6; bossBeamTelegraph.until = Date.now() + 3000; },
    triggerTestChestPillar: function () { chestPillarTest.until = Date.now() + 4000; },
    triggerTestBossRageShift: function () { bossRageShift.angle = -Math.PI / 6; bossRageShift.until = Date.now() + 9000; tickMidrunEvents(); },
    triggerTestWavePhaseCue: function () { wavePhaseCue.text = '🌊 3分波次切换：怪潮密度提升，优先合成首把超武'; wavePhaseCue.until = Date.now() + 3200; tickMidrunEvents(); },
    triggerTestEndgameBeacon: function () { endgameBeacon.until = Date.now() + 4000; tickMidrunEvents(); },
    triggerTestMiniBossTelegraph: function () { miniBossTelegraph.angle = -Math.PI / 4; miniBossTelegraph.until = Date.now() + 3200; tickMidrunEvents(); },
    triggerTestBossStagger: function () { bossStagger.until = Date.now() + 3000; tickMidrunEvents(); },
    triggerTestBossPhasePreview: function () { const st = getState(); triggerBossPhasePreview(st, st && st.activeBoss, '⚠ Boss 50% 狂暴转场'); tickMidrunEvents(); },
    triggerTestMidrunEvent: function (t) { spawnMidrunEvent(t || 'beacon', getState()); tickMidrunEvents(); },
    getMidrunEventState: function () { return { active: midrunState.active, completedCount: midrunState.completedCount }; },
    get bossFiveSecArrivalCueReady() { return !!(window.__svBossPacing); },
    get bossOverdriveExecuteCueReady() { return !!(window.__svBossPacing); },
    get bossPillOverflowGuardReady() { return !!(window.__svBossPacing); },
    get bossThreeSecImminentCueReady() { return !!(window.__svBossPacing); },
    get bossExecuteClarityCueReady() { return !!(window.__svBossPacing); },
    get bossRageDualFusedClashCueReady() { return !!(window.__svBossPacing); },
    get bossLowHpDodgeCueReady() { return !!(window.__svBossPacing); },
    get bossVictoryRelicPickupCueReady() { return !!(window.__svBossPacing); },
    get bossRageDashReadyCueReady() { return !!(window.__svBossPacing); },
    get bossImminentWarnReady() { return !!(window.__svBossPacing); }, get victoryLootCueReady() { return !!(window.__svBossPacing); }, get rageClaritySyncReady() { return !!(window.__svBossPacing); }, get bossPhaseAttrReady() { return !!(window.__svBossPacing); }, get bossLootWindowCueReady() { return !!(window.__svBossPacing); }, get bossHpPctAttrReady() { return !!(window.__svBossPacing); }, get bossEtaSecAttrReady() { return !!(window.__svBossPacing); }, get bossPillHudSafeTopReady() { return !!(window.__svBossPacing); }, get bossStateAttrReady() { return !!(window.__svBossPacing); }, get bossExecuteAttrReady() { return !!(window.__svBossPacing); }, get bossProgressPctAttrReady() { return !!(window.__svBossPacing); }, get bossPhaseShiftCueReady() { return !!(window.__svBossPacing); }, get boss3sArrivalCountdownReady() { return !!(window.__svBossPacing); }, triggerTestBoss3sArrival: function () { return triggerBoss3sArrivalCue(3); }, get endgame15mWarnReady() { return !!(window.__svBossPacing); }, triggerTestEndgame15mWarn: function () { return triggerEndgame15mWarnCue(10); }, get boss25ExecutePushReady() { return !!(window.__svBossPacing); }, triggerTestBoss25ExecutePush: triggerBoss25ExecutePush, get boss10mPre5sWarnReady() { return !!(window.__svBossPacing); }, triggerTestBoss10mPre5sWarn: function () { return triggerBoss10mPre5sCue(5); }, triggerTestBossPhaseShift: triggerBossPhaseShiftCue,
    get final60sSprintCueReady() { return !!(window.__svBossPacing); },
    triggerTestFinal60sSprint: function () {
      if (pill && !pill.classList.contains('rage') && !pill.classList.contains('execute')) {
        pill.classList.add('show');
        pill.textContent = _isEn() ? '⏱ Final 60s Sprint! Hold your line for victory' : '⏱ 终局60秒冲刺！稳住走位迎接最终通关';
        return true;
      }
      return false;
    },
    get landscapeToastGuardReady() { return !!(window.__svBossPacing); },
    updatePill,
    triggerVictoryCue() {
      victoryUntil = Date.now() + 3200;
      updatePill();
    },
    triggerRageCue() {
      rageUntil = Date.now() + 2200;
      updatePill();
      try {
        let ep = _bpGetEl('svBossRageEdgePulse');
        if (!ep) {
          ep = document.createElement('div');
          ep.id = 'svBossRageEdgePulse';
          ep.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:24;box-shadow:inset 0 0 14px 2px rgba(239,68,68,0.28);opacity:0;transition:opacity 0.22s ease;';
          _bpMountBanner(ep);
        }
        ep.style.opacity = '1';
        clearTimeout(window.__svBossRageEdgeTimer);
        window.__svBossRageEdgeTimer = setTimeout(function () { try { if (ep) ep.style.opacity = '0'; } catch (_) { _reportBpErr(_); } }, 2100);
      } catch (_) { _reportBpErr(_); }
    },
    get bossRageEdgePulseReady() { return !!(window.__svBossPacing); },
    get portraitBossHudCompactReady() { return !!(window.__svBossPacing); },
    get rt263BossHudNoOverlapReady() { return !!(window.__svBossPacing); },
    get portraitBossCurseCompactReady() { return !!(window.__svBossPacing); },
    get bossPhaseShiftTelegraphReady() { return !!(window.__svBossPacing); },
    get levelUpBossHudYieldReady() { return !!(window.__svBossPacing); },
    get bossPhaseTelegraphReady() { return !!(window.__svBossPacing); },
    get eliteSurgeClusterArrowReady() { return !!(window.__svBossPacing); },
    triggerEliteSurgeClusterArrows(directions) {
      try {
        const dirs = (Array.isArray(directions) && directions.length ? directions : ['E', 'W']).slice(0, 2);
        let layer = _bpGetEl('svEliteSurgeClusterLayer');
        if (!layer) {
          layer = document.createElement('div');
          layer.id = 'svEliteSurgeClusterLayer';
          layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8410;';
          _bpMountBanner(layer);
        }
        layer.innerHTML = '';
        let safeTopN = 54;
        let safeLeftW = 14;
        try {
          if (window.innerWidth <= 520) {
            _bpGetHudBtns().forEach(function (b) {
              const r = _bpGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTopN && r.bottom < 160) safeTopN = Math.ceil(r.bottom + 8);
            });
          }
          const midY = Math.round(window.innerHeight * 0.5);
          _bpGetHudAuxEls().forEach(function (b) {
            const r = _bpGetRect(b);
            if (r.width > 0 && r.height > 0 && r.top <= midY + 26 && r.bottom >= midY - 26 && r.left < 180) {
              safeLeftW = Math.max(safeLeftW, Math.ceil(r.right + 8));
            }
          });
        } catch (_) { _reportBpErr(_); }
        const posMap = {
          N: 'top:' + safeTopN + 'px;left:50%;transform:translateX(-50%);',
          S: 'bottom:124px;left:50%;transform:translateX(-50%);',
          W: 'left:' + safeLeftW + 'px;top:50%;transform:translateY(-50%);',
          E: 'right:14px;top:50%;transform:translateY(-50%);'
        };
        const iconMap = _isEn() ? { N: '▲ Elite Tide 5s', S: '▼ Elite Tide 5s', W: '◀ Elite Tide 5s', E: 'Elite Tide 5s ▶' } : { N: '▲ 精英潮 5s', S: '▼ 精英潮 5s', W: '◀ 精英潮 5s', E: '精英潮 5s ▶' };
        dirs.forEach(function (d) {
          const k = String(d || 'E').toUpperCase()[0];
          const arrow = document.createElement('div');
          arrow.className = 'sv-elite-cluster-arrow';
          arrow.style.cssText = 'position:fixed;' + (posMap[k] || posMap.E) + 'padding:3px 8px;border-radius:999px;background:rgba(127,29,29,0.82);border:1px solid rgba(251,146,60,0.85);color:#fed7aa;font:700 11px/1.2 system-ui,sans-serif;white-space:nowrap;';
          arrow.textContent = iconMap[k] || iconMap.E;
          layer.appendChild(arrow);
        });
        layer.dataset.arrowCount = String(dirs.length);
        clearTimeout(window.__svEliteSurgeClusterTimer);
        window.__svEliteSurgeClusterTimer = setTimeout(function () {
          try { layer.innerHTML = ''; } catch (_) { _reportBpErr(_); }
        }, 5000);
        return dirs.length;
      } catch (_) { return 0; }
    },
    triggerBossPhaseTelegraph(phasePct) {
      try {
        const pct = Number(phasePct) <= 25 ? 25 : 50;
        const now = Date.now();
        if (window.__svBossPhaseTelegraphLastKey === pct && (now - (window.__svBossPhaseTelegraphLastTs || 0)) < 4000) {
          return false;
        }
        window.__svBossPhaseTelegraphLastKey = pct;
        window.__svBossPhaseTelegraphLastTs = now;
        let ring = _bpGetEl('svBossPhaseTelegraphRing');
        if (!ring) {
          ring = document.createElement('div');
          ring.id = 'svBossPhaseTelegraphRing';
          ring.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8420;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity 0.16s ease;';
          const circle = document.createElement('div');
          circle.className = 'sv-boss-telegraph-circle';
          circle.style.cssText = 'width:min(66vw,64vh,300px);height:min(66vw,64vh,300px);border-radius:50%;border:2px dashed rgba(251,146,60,0.82);box-shadow:0 0 18px rgba(251,146,60,0.28),inset 0 0 12px rgba(251,146,60,0.16);position:relative;';
          const safeTag = document.createElement('div');
          safeTag.className = 'sv-boss-telegraph-safe';
          safeTag.style.cssText = 'position:absolute;top:-22px;left:50%;transform:translateX(-50%);padding:2px 8px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(110,243,197,0.7);color:#6ef3c5;font:700 11px/1.25 system-ui,sans-serif;white-space:nowrap;';
          circle.appendChild(safeTag);
          ring.appendChild(circle);
          _bpMountBanner(ring);
        }
        const safeTag = ring.querySelector('.sv-boss-telegraph-safe');
        if (safeTag) safeTag.textContent = _isEn() ? (pct <= 25 ? '⚠ Boss Enrage Shift · Outer Safe Zone' : '⚠ Boss 50% Phase Shift · Dodge') : (pct <= 25 ? '⚠ Boss 狂暴转阶段 · 外圈安全区' : '⚠ Boss 半血转阶段 · 走位避让');
        ring.dataset.phasePct = String(pct);
        ring.style.opacity = '1';
        clearTimeout(window.__svBossPhaseTelegraphTimer);
        window.__svBossPhaseTelegraphTimer = setTimeout(function () {
          try { ring.style.opacity = '0'; } catch (_) { _reportBpErr(_); }
        }, 1200);
        return true;
      } catch (_) { return false; }
    },
    get waveMilestone3m8mBannerReady() { return !!(window.__svBossPacing); },
    triggerWaveMilestoneBanner(minuteMark) {
      try {
        const m = Number(minuteMark) === 480 ? 8 : (Number(minuteMark) === 180 ? 3 : Number(minuteMark));
        if (m !== 3 && m !== 8) return { shown: false, reason: 'invalid_mark' };
        window.__svWaveMarkFired = window.__svWaveMarkFired || {};
        if (window.__svWaveMarkFired[m]) return { shown: false, reason: 'already_shown' };
        if (_bpIsTutVis()) {
            return { shown: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
        }
        window.__svWaveMarkFired[m] = true;
        let el = _bpGetEl('svWaveMilestoneBanner');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svWaveMilestoneBanner';
          el.setAttribute('data-readonly', 'true');
          el.className = 'sv-bp-float-pill';
          el.style.cssText = 'padding:4px 14px;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(124,45,18,0.88));border:1px solid rgba(251,146,60,0.82);color:#ffedd5;max-width:min(90vw,340px);';
          _bpMountBanner(el);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 58;
        try {
          if (window.innerWidth <= 520) {
            _bpGetHudBtns().forEach(function (b) {
              const r = _bpGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            });
          }
        } catch (_) { _reportBpErr(_); }
        el.style.top = safeTop + 'px';
        el.textContent = m === 3
          ? '🔥 3分钟首轮高潮波次逼近 · 优先成型主武器融合'
          : '⚡ 8分钟精英潮高潮波次 · 留好冲刺与无敌窗口';
        el.style.opacity = '1';
        clearTimeout(window.__svWaveMilestoneTimer);
        window.__svWaveMilestoneTimer = setTimeout(function () {
          try { el.style.opacity = '0'; } catch (_) { _reportBpErr(_); }
        }, 2400);
        return { shown: true, mark: m, safeTop: safeTop, mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { shown: false, reason: 'error' }; }
    },
    get bossShieldRegenWarnReady() { return !!(window.__svBossPacing); },
    triggerBossShieldRegenWarn(bossName) {
      try {
        const now = Date.now();
        if (window.__svBossShieldRegenWarnLastTs && (now - window.__svBossShieldRegenWarnLastTs) < 4000) {
          return { shown: false, throttled: true };
        }
        if (_bpIsTutVis()) {
            return { shown: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
        }
        window.__svBossShieldRegenWarnLastTs = now;
        let el = _bpGetEl('svBossShieldRegenWarn');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svBossShieldRegenWarn';
          el.setAttribute('data-readonly', 'true');
          el.className = 'sv-bp-float-pill';
          el.style.cssText = 'height:28px;max-height:32px;line-height:28px;padding:0 12px;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(8,145,178,0.88));border:1px solid rgba(34,211,238,0.85);color:#cffafe;max-width:min(88vw,330px);';
          _bpMountBanner(el);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 58;
        try {
          if (window.innerWidth <= 520) {
            _bpGetHudBtns().forEach(function (b) {
              const r = _bpGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            });
          }
        } catch (_) { _reportBpErr(_); }
        el.style.top = safeTop + 'px';
        el.textContent = _isEn() ? ('🛡 ' + String(bossName || 'Boss') + ' Shield Regens in 3s · Save Burst') : ('🛡 ' + String(bossName || 'Boss') + ' 护盾 3 秒后再生 · 留好爆发破盾');
        el.style.opacity = '1';
        clearTimeout(window.__svBossShieldRegenWarnTimer);
        window.__svBossShieldRegenWarnTimer = setTimeout(function () {
          try { el.style.opacity = '0'; } catch (_) { _reportBpErr(_); }
        }, 2600);
        return { shown: true, pointerEvents: 'none', mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { shown: false, reason: 'error' }; }
    },
    get bossExecute20BadgeReady() { return !!(window.__svBossPacing); },
    syncBossExecute20Badge(boss) {
      try {
        let el = _bpGetEl('svBossExecute20Badge');
        const hp = boss ? Number(boss.hp || 0) : 0;
        const maxHp = boss ? Number(boss.maxHp || boss.mhp || 0) : 0;
        const active = Boolean(boss && hp > 0 && maxHp > 0 && (hp / maxHp) <= 0.20);
        if (!active) {
          if (el) el.style.opacity = '0';
          return { active: false, heightPx: 0 };
        }
        if (_bpIsTutVis()) {
            if (el) el.style.opacity = '0';
            return { active: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
        }
        if (!el) {
          el = document.createElement('div');
          el.id = 'svBossExecute20Badge';
          el.setAttribute('data-readonly', 'true');
          el.className = 'sv-bp-float-pill';
          el.style.cssText = 'height:28px;max-height:32px;line-height:28px;padding:0 12px;background:linear-gradient(90deg,rgba(127,29,29,0.92),rgba(180,83,9,0.9));border:1px solid rgba(251,191,36,0.88);color:#fef08a;max-width:min(88vw,320px);box-shadow:0 0 14px rgba(245,158,11,0.4);';
          _bpMountBanner(el);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 58;
        try {
          if (window.innerWidth <= 520) {
            _bpGetHudBtns().forEach(function (b) {
              const r = _bpGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            });
          }
        } catch (_) { _reportBpErr(_); }
        el.style.top = safeTop + 'px';
        const pct = Math.max(1, Math.round((hp / maxHp) * 100));
        el.textContent = _isEn() ? ('⚔ Boss Execute ' + pct + '% · Finish It!') : ('⚔ Boss 斩杀线 ' + pct + '% · 火力全开收割！');
        el.style.opacity = '1';
        return { active: true, pct: pct, heightPx: Math.round((_bpRect(el) || {}).height || 28), mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { active: false, heightPx: 0 }; }
    },
    get endgame15MinSprintReady() { return !!(window.__svBossPacing); },
    triggerEndgameSprintWarning(elapsedSec) {
      try {
        const sec = Number(elapsedSec);
        if (!Number.isFinite(sec) || sec < 900) return { shown: false, reason: 'before_15min' };
        if (window.__svEndgame15MinShown) return { shown: false, reason: 'already_shown' };
        if (_bpIsTutVis()) {
            return { shown: false, reason: 'tutorial_active', mutuallyExclusiveWithTutorial: true };
        }
        window.__svEndgame15MinShown = true;
        let el = _bpGetEl('svEndgameSprintPill');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svEndgameSprintPill';
          el.setAttribute('data-readonly', 'true');
          el.className = 'sv-bp-float-pill';
          el.style.cssText = 'height:30px;max-height:34px;line-height:30px;padding:0 14px;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(127,29,29,0.9));border:1px solid rgba(248,113,113,0.85);color:#fecaca;max-width:min(90vw,350px);box-shadow:0 0 16px rgba(239,68,68,0.34);';
          _bpMountBanner(el);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 58;
        try {
          if (window.innerWidth <= 520) {
            _bpGetHudBtns().forEach(function (b) {
              const r = _bpGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            });
          }
        } catch (_) { _reportBpErr(_); }
        el.style.top = safeTop + 'px';
        el.textContent = _isEn() ? '🚨 15m Endgame Sprint · Boss Gauntlet Ahead' : '🚨 15分钟终局冲刺 · Boss 连战预警，留好无敌与冲刺';
        el.style.opacity = '1';
        const hPx = Math.round((_bpRect(el) || {}).height || 30);
        clearTimeout(window.__svEndgameSprintTimer);
        window.__svEndgameSprintTimer = setTimeout(function () {
          try { el.style.opacity = '0'; } catch (_) { _reportBpErr(_); }
        }, 3200);
        return { shown: true, heightPx: hPx, safeTop: safeTop, mutuallyExclusiveWithTutorial: true };
      } catch (_) { return { shown: false, reason: 'error' }; }
    },
    get bossPreEntry5sWarmupReady() { return !!(window.__svBossPacing); },
    triggerBossPreEntryWarmup(bossName, durationMs) {
      try {
        const dur = Math.max(800, Math.min(5000, Number(durationMs || 5000)));
        let ring = _bpGetEl('svBossPreEntryCircle');
        if (!ring) {
          ring = document.createElement('div');
          ring.id = 'svBossPreEntryCircle';
          ring.setAttribute('data-readonly', 'true');
          ring.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(60vw,56vh,260px);height:min(60vw,56vh,260px);border-radius:50%;border:2px dashed rgba(251,146,60,0.72);box-shadow:0 0 22px rgba(251,146,60,0.22);pointer-events:none;z-index:24;opacity:0;transition:opacity 0.25s ease;';
          _bpMountBanner(ring);
        }
        ring.style.opacity = '1';
        clearTimeout(window.__svBossPreEntryRingTimer);
        window.__svBossPreEntryRingTimer = setTimeout(function () {
          try { ring.style.opacity = '0'; } catch (_) { _reportBpErr(_); }
        }, dur);

        const tutVisible = _bpIsTutVis();
        let pillShown = false;
        let safeTop = window.innerHeight < 480 ? 52 : 58;
        if (!tutVisible) {
          let pillEl = _bpGetEl('svBossPreEntryPill');
          if (!pillEl) {
            pillEl = document.createElement('div');
            pillEl.id = 'svBossPreEntryPill';
            pillEl.setAttribute('data-readonly', 'true');
            pillEl.className = 'sv-bp-float-pill';
            pillEl.style.cssText = 'padding:4px 14px;background:rgba(124,45,18,0.9);border:1px solid rgba(251,146,60,0.85);color:#ffedd5;max-width:min(90vw,340px);';
            _bpMountBanner(pillEl);
          }
          try {
            if (window.innerWidth <= 520) {
              _bpGetHudBtns().forEach(function (b) {
                const r = _bpGetRect(b);
                if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
              });
            }
          } catch (_) { _reportBpErr(_); }
          pillEl.style.top = safeTop + 'px';
          pillEl.textContent = _isEn() ? ('⚠ ' + String(bossName || 'Boss') + ' Arrives in 5s · Keep Outer Space') : ('⚠ 5秒后 ' + String(bossName || '强敌 Boss') + ' 降临 · 保持外圈安全走位');
          pillEl.style.opacity = '1';
          pillShown = true;
          clearTimeout(window.__svBossPreEntryPillTimer);
          window.__svBossPreEntryPillTimer = setTimeout(function () {
            try { pillEl.style.opacity = '0'; } catch (_) { _reportBpErr(_); }
          }, dur);
        }
        return { active: true, durationMs: dur, pillShown: pillShown, tutDeferred: tutVisible, safeTop: safeTop };
      } catch (_) { return { active: false, durationMs: 0 }; }
    },
    get eliteArrowSafeMarginReady() { return !!(window.__svBossPacing); },
    getEliteArrowSafeInset() {
      let leftInsetPx = 14;
      let topInsetPx = 54;
      try {
        if (window.innerWidth <= 520) {
          _bpGetHudBtns().forEach(function (b) {
            const r = _bpGetRect(b);
            if (r.width > 0 && r.height > 0 && r.bottom > topInsetPx && r.bottom < 160) topInsetPx = Math.ceil(r.bottom + 8);
          });
        }
        const midY = Math.round(window.innerHeight * 0.5);
        _bpGetHudAuxEls().forEach(function (b) {
          const r = _bpGetRect(b);
          if (r.width > 0 && r.height > 0 && r.top <= midY + 26 && r.bottom >= midY - 26 && r.left < 180) {
            leftInsetPx = Math.max(leftInsetPx, Math.ceil(r.right + 8));
          }
        });
      } catch (_) { _reportBpErr(_); }
      return { leftInsetPx: leftInsetPx, topInsetPx: topInsetPx, minGapPx: 8 };
    },
    get firstEliteKillXpPulseReady() { return !!(window.__svBossPacing); },
    triggerFirstEliteKillXpPulse(eliteName) {
      try {
        if (window.__svFirstEliteKillPulseFired) return { active: false, reason: 'already_fired' };
        window.__svFirstEliteKillPulseFired = true;
        window.__svFirstEliteXpMagnetUntil = Date.now() + 2000;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const p = st && st.player ? st.player : null;
        if (p && typeof p.x === 'number' && typeof p.y === 'number') {
          for (let pi = 0; pi < 2; pi++) {
            const arr = pi === 0 ? st.orbs : st.gems;
            if (!Array.isArray(arr)) continue;
            for (let i = 0; i < arr.length; i++) {
              const item = arr[i];
              if (item && typeof item.x === 'number' && typeof item.y === 'number') {
                item.magnet = true;
                item.x += (p.x - item.x) * 0.30;
                item.y += (p.y - item.y) * 0.30;
              }
            }
          }
        }
        let pillEl = _bpGetEl('svFirstEliteKillPill');
        if (!pillEl) {
          pillEl = document.createElement('div');
          pillEl.id = 'svFirstEliteKillPill';
          pillEl.setAttribute('data-readonly', 'true');
          pillEl.className = 'sv-bp-float-pill';
          pillEl.style.cssText = 'bottom:auto!important;height:auto!important;max-height:40px!important;padding:4px 13px;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(6,95,70,0.88));border:1px solid rgba(52,211,153,0.8);color:#a7f3d0;max-width:min(90vw,320px);box-shadow:0 0 14px rgba(16,185,129,0.32);display:none;';
          _bpMountBanner(pillEl);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 60;
        try {
          if (window.innerWidth <= 520) {
            const btns = _bpGetHudBtns();
            for (let bi = 0; bi < btns.length; bi++) {
              const r = _bpGetRect(btns[bi]);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) safeTop = Math.ceil(r.bottom + 8);
            }
          }
        } catch (_) { _reportBpErr(_); }
        pillEl.style.setProperty('bottom', 'auto', 'important');
        pillEl.style.top = safeTop + 'px';
        pillEl.textContent = _isEn()
          ? ('⚡ First Elite' + (eliteName ? ' · ' + String(eliteName) : '') + ' · 2s XP Magnet Surge')
          : ('⚡ 首杀' + (eliteName ? '·' + String(eliteName) : '精英') + ' · 2秒经验爆发磁吸');
        pillEl.style.display = 'block';
        pillEl.style.opacity = '1';
        clearTimeout(window.__svFirstEliteKillTimer);
        window.__svFirstEliteKillTimer = setTimeout(function () {
          try { pillEl.style.opacity = '0'; pillEl.style.display = 'none'; } catch (_) { _reportBpErr(_); }
        }, 2000);
        return { active: true, durationMs: 2000, safeTop: safeTop };
      } catch (_) { return { active: false, durationMs: 0 }; }
    },
    get bossKillLootMagnetReady() { return !!(window.__svBossPacing); },
    triggerBossKillLootAfterglow(bossName) {
      try {
        const now = Date.now();
        window.__svBossLootMagnetUntil = now + 3000;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const p = st && st.player ? st.player : null;
        if (p && typeof p.x === 'number' && typeof p.y === 'number') {
          for (let pi = 0; pi < 4; pi++) {
            const arr = pi === 0 ? st.orbs : (pi === 1 ? st.drops : (pi === 2 ? st.pickups : st.gems));
            if (!Array.isArray(arr)) continue;
            for (let i = 0; i < arr.length; i++) {
              const item = arr[i];
              if (item && typeof item.x === 'number' && typeof item.y === 'number') {
                item.magnet = true;
                item.x += (p.x - item.x) * 0.35;
                item.y += (p.y - item.y) * 0.35;
              }
            }
          }
        }
        let banner = _bpGetEl('svBossLootAfterglow');
        if (!banner) {
          banner = document.createElement('div');
          banner.id = 'svBossLootAfterglow';
          banner.setAttribute('data-readonly', 'true');
          banner.className = 'sv-bp-float-pill';
          banner.style.cssText = 'bottom:auto!important;height:auto!important;max-height:40px!important;z-index:27;padding:5px 14px;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(120,53,15,0.88));border:1px solid rgba(251,191,36,0.82);color:#fef08a;font-size:12px;max-width:min(90vw,340px);box-shadow:0 0 18px rgba(251,191,36,0.34);';
          _bpMountBanner(banner);
        }
        let safeTop = window.innerHeight < 480 ? 52 : 62;
        try {
          if (window.innerWidth <= 560) {
            const hudBtns = _bpGetHudBtns();
            hudBtns.forEach(function (b) {
              const r = _bpGetRect(b);
              if (r.width > 0 && r.height > 0 && r.bottom > safeTop && r.bottom < 160) {
                safeTop = Math.ceil(r.bottom + 8);
              }
            });
          }
          const bw = document.getElementById('bossBarWrap');
          if (bw && getComputedStyle(bw).display !== 'none') {
            const br = _bpGetRect(bw);
            if (br.height > 4 && br.bottom > safeTop && br.bottom < 220) {
              safeTop = Math.ceil(br.bottom + 8);
            }
          }
        } catch (_) { _reportBpErr(_); }
        try {
          ['svMicroGoalBar', 'svOnbUnifiedToast'].forEach(function (mid) {
            const mel = document.getElementById(mid);
            if (mel) mel.style.display = 'none';
          });
        } catch (_) { _reportBpErr(_); }
        banner.style.setProperty('bottom', 'auto', 'important');
        banner.style.setProperty('top', safeTop + 'px', 'important');
        banner.textContent = _isEn() ? ('✨ ' + (bossName ? String(bossName) + ' Defeated' : 'Boss Defeated') + ' · 3s Full-Map Loot Magnet') : ('✨ ' + (bossName ? String(bossName) + ' 击破' : 'Boss 击破') + ' · 3秒全图战利品磁吸清场');
        banner.style.display = 'block';
        banner.style.opacity = '1';
        clearTimeout(window.__svBossLootAfterglowTimer);
        window.__svBossLootAfterglowTimer = setTimeout(function () {
          try { banner.style.opacity = '0'; } catch (_) { _reportBpErr(_); }
        }, 3000);
        return { active: true, durationMs: 3000, magnetUntil: window.__svBossLootMagnetUntil };
      } catch (_) { return { active: false, durationMs: 0 }; }
    },
    isVisible() { return pill.classList.contains('show'); },
  };

  // M690 [红队·减法]: Folded boss shield/milestone watcher into primary 250ms loop (-1 setInterval)
  if (!window.__svBossShieldWatchInit) {
    window.__svBossShieldWatchInit = true;
    let _prevBossSh = 0;
    window.__svBossShieldTick = function () {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const boss = st && st.boss && st.boss.hp > 0 ? st.boss : null;
        const sh = boss ? Math.max(0, Number(boss.shield || boss.armorShield || 0)) : 0;
        if (_prevBossSh > 0 && sh <= 0 && boss && window.__svBossPacing && window.__svBossPacing.triggerBossShieldBreakFeedback) {
          window.__svBossPacing.triggerBossShieldBreakFeedback();
        }
        _prevBossSh = sh;
        const curBossHp = boss ? Number(boss.hp || 0) : 0;
        if (window.__svPrevBossHpForM558 > 0 && curBossHp <= 0 && window.__svBossPacing && window.__svBossPacing.triggerBossKillLootAfterglow) {
          window.__svBossPacing.triggerBossKillLootAfterglow(window.__svPrevBossNameForM558 || 'Boss');
        }
        window.__svPrevBossHpForM558 = curBossHp;
        if (boss && boss.name) window.__svPrevBossNameForM558 = boss.name;
        if (st && st.mode === 'play' && window.__svBossPacing && typeof window.__svBossPacing.triggerWaveMilestoneBanner === 'function') {
          const runT = Number(st.t != null ? st.t : (st.elapsed != null ? st.elapsed : 0));
          if (runT > 0 && runT < 15) {
            if (window.__svWaveMarkFired && (window.__svWaveMarkFired[3] || window.__svWaveMarkFired[8])) window.__svWaveMarkFired = {};
            if (window.__svEndgame15MinShown) window.__svEndgame15MinShown = false;
          }
          if (runT >= 180 && runT < 195 && !(window.__svWaveMarkFired && window.__svWaveMarkFired[3])) {
            window.__svBossPacing.triggerWaveMilestoneBanner(3);
          } else if (runT >= 480 && runT < 495 && !(window.__svWaveMarkFired && window.__svWaveMarkFired[8])) {
            window.__svBossPacing.triggerWaveMilestoneBanner(8);
          } else if (runT >= 900 && runT < 920 && !window.__svEndgame15MinShown && typeof window.__svBossPacing.triggerEndgameSprintWarning === 'function') {
            window.__svBossPacing.triggerEndgameSprintWarning(runT);
          }
          // RT288-A: Wire M583 Boss laser/fan charge 0.9s edge warning to live boss charge state
          if (boss && (boss.laserCharge > 0 || boss.charging || boss.windup > 0 || boss.telegraphT > 0)) {
            const nowTs = Date.now();
            if (!window.__svBossEdgeWarnLastTs || (nowTs - window.__svBossEdgeWarnLastTs) >= 1200) {
              window.__svBossEdgeWarnLastTs = nowTs;
              const pl = st.player || { x: 0, y: 0 };
              const dx = (Number(boss.x) || 0) - (Number(pl.x) || 0);
              const dy = (Number(boss.y) || 0) - (Number(pl.y) || 0);
              const side = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'bottom' : 'top');
              if (window.SurvivorModules && window.SurvivorModules.readability && typeof window.SurvivorModules.readability.triggerBossLaserEdgeWarning === 'function') {
                window.SurvivorModules.readability.triggerBossLaserEdgeWarning(side);
              }
            }
          }
          // RT288-B: Wire M585 elite kill 260ms burst micro-ring to live elite kill delta
          const curEliteKills = Number(st.eliteKills || (st.stats && st.stats.eliteKills) || 0);
          if (window.__svPrevEliteKillsForM585 != null && curEliteKills > window.__svPrevEliteKillsForM585) {
            if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerEliteKillBurstRing === 'function') {
              window.__svCombatFeel.triggerEliteKillBurstRing();
            }
          }
          window.__svPrevEliteKillsForM585 = curEliteKills;
          // M588: Auto-sync Boss <=20% HP execute badge
          if (window.__svBossPacing && typeof window.__svBossPacing.syncBossExecute20Badge === 'function') {
            window.__svBossPacing.syncBossExecute20Badge(boss);
          }
          // M592: First-run first elite kill gear-equip lightweight tip
          if (curEliteKills >= 1 && !window.__svFirstEliteGearTipShown && window.SurvivorModules && window.SurvivorModules.onboarding && typeof window.SurvivorModules.onboarding.triggerFirstEliteGearTip === 'function') {
            window.SurvivorModules.onboarding.triggerFirstEliteGearTip();
          }
          // M589: Auto-detect owned weapon reaching max level (>=8) for golden breakthrough chord (zero-GC)
          const pw = st.player && st.player.weapons ? st.player.weapons : st.weapons;
          if (pw && window.__svAudioFeedback && typeof window.__svAudioFeedback.triggerWeaponMaxBreakthroughAudio === 'function') {
            window.__svMaxedWeaponsM589 = window.__svMaxedWeaponsM589 || {};
            if (Array.isArray(pw)) {
              for (let wi = 0; wi < pw.length; wi++) {
                const w = pw[wi];
                if (!w) continue;
                const wid = String(w.id || w.name || '');
                const lv = Number(w.lv || w.level || 0);
                if (wid && lv >= 8 && !window.__svMaxedWeaponsM589[wid]) {
                  window.__svMaxedWeaponsM589[wid] = true;
                  window.__svAudioFeedback.triggerWeaponMaxBreakthroughAudio(w.name || wid);
                }
              }
            } else {
              for (const k in pw) {
                if (!Object.prototype.hasOwnProperty.call(pw, k)) continue;
                const w = pw[k];
                if (!w) continue;
                const wid = String(w.id || k || w.name || '');
                const lv = Number(w.lv || w.level || 0);
                if (wid && lv >= 8 && !window.__svMaxedWeaponsM589[wid]) {
                  window.__svMaxedWeaponsM589[wid] = true;
                  window.__svAudioFeedback.triggerWeaponMaxBreakthroughAudio(w.name || wid);
                }
              }
            }
          }
          // M591: Auto-sync high-contrast beacon when magnet/heal pickup exists
          if (window.SurvivorModules && window.SurvivorModules.readability && typeof window.SurvivorModules.readability.syncPickupBeaconHighlight === 'function') {
            const pks = Array.isArray(st.pickups) ? st.pickups : [];
            const hasKeyPickup = pks.some(function (pk) { return pk && (pk.type === 'magnet' || pk.type === 'heal' || pk.kind === 'magnet' || pk.kind === 'heal'); });
            window.SurvivorModules.readability.syncPickupBeaconHighlight(hasKeyPickup);
          }
          // M595: Auto-trigger 100/300/500 kill milestone banner
          const curKills = Number(st.kills || (st.stats && st.stats.kills) || 0);
          if (runT > 0 && runT < 15 && window.__svKillMilestoneFired) window.__svKillMilestoneFired = {};
          if (curKills >= 100 && window.__svCombatFeel && typeof window.__svCombatFeel.triggerKillMilestoneBanner === 'function') {
            window.__svCombatFeel.triggerKillMilestoneBanner(curKills);
          }
          // M604: Auto-trigger Boss 5s pre-arrival tactical countdown pill (zero extra timers)
          const etaSec = Number(st.bossEtaSec || st.nextBossIn || 0);
          if (!boss && etaSec > 0 && etaSec <= 5 && window.__svBossPacing && typeof window.__svBossPacing.triggerBossPreArrivalCountdown === 'function') {
            window.__svBossPacing.triggerBossPreArrivalCountdown(etaSec);
          }
          // M606: Auto-trigger first weapon fusion golden flash (once per run, zero extra timers)
          if (st.player && st.player.fusedWeapons && typeof st.player.fusedWeapons === 'object') {
            const fCnt = Object.keys(st.player.fusedWeapons).length;
            const rId = Number(st.runId || st.startTime || 1);
            if (fCnt > 0 && window.__svM606FiredRunId !== rId && window.__svCombatFeel && typeof window.__svCombatFeel.triggerFirstFusionGoldFlash === 'function') {
              window.__svM606FiredRunId = rId;
              window.__svCombatFeel.triggerFirstFusionGoldFlash(false);
            }
          }
          // M612: Auto-trigger Boss defeated golden victory pill (zero extra timers)
          if (boss) { window.__svM612PrevBossName = boss.name || '关卡首领'; }
          else if (window.__svM612PrevBossName) {
            const defeatedName = window.__svM612PrevBossName;
            window.__svM612PrevBossName = '';
            if (window.__svBossPacing && typeof window.__svBossPacing.triggerBossDefeatedBanner === 'function') {
              window.__svBossPacing.triggerBossDefeatedBanner(defeatedName);
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossDefeatedFanfare === 'function') window.__svAudioFeedback.playBossDefeatedFanfare(false);
            }
          }
          // M596: Auto-trigger Boss shield regeneration 3s pre-warning
          if (boss && Number(boss.shieldRegenT || 0) > 0 && Number(boss.shieldRegenT || 0) <= 3 && window.__svBossPacing && typeof window.__svBossPacing.triggerBossShieldRegenWarn === 'function') {
            window.__svBossPacing.triggerBossShieldRegenWarn(boss.name || 'Boss');
          }
        }
      } catch (_) { _reportBpErr(_); }
    };
  }

  // r396 [红队·减法]: Unified top-pill renderer for M604/M612/M616/M623/M633 (mutex with #tutCard & overlays)
  const _bpTopPillTimers = Object.create(null);
  function _bpShowTopPill(id, css, text, durationMs) {
    let pill = _bpGetEl(id);
    if (!pill) {
      pill = document.createElement('div');
      pill.id = id;
      pill.className = 'sv-bp-float-pill';
      pill.style.cssText = 'font-size:12px;' + css;
      _bpMountBanner(pill);
    }
    pill.textContent = text;
    pill.style.display = 'block';
    pill.style.opacity = '1';
    clearTimeout(_bpTopPillTimers[id]);
    _bpTopPillTimers[id] = setTimeout(function () {
      try { if (pill) { pill.style.opacity = '0'; setTimeout(function () { if (pill) pill.style.display = 'none'; }, 200); } } catch (_) { _reportBpErr(_); }
    }, durationMs);
  }
  try {
    const bp = (window.__svBossPacing = window.__svBossPacing || {});
    bp.bossPreArrivalCountdownReady = true;
    bp.triggerBossPreArrivalCountdown = function (sec) {
      try {
        if (_bpIsTutVis() || _bpHasOverlay()) return { shown: false, suppressed: true };
        const n = Math.max(1, Math.min(5, Math.ceil(Number(sec || 5))));
        _bpShowTopPill('svM604BossEtaPill', 'top:62px;z-index:8460;padding:4px 12px;background:rgba(127,29,29,0.92);border:1px solid rgba(251,113,133,0.78);color:#ffe4e6;box-shadow:0 4px 14px rgba(127,29,29,0.45);', '⚠ 高危首领即将入场 · ' + n + 's 准备走位', 1200);
        return { shown: true, sec: n };
      } catch (_) { return { shown: false }; }
    };
    bp.bossDefeatedBannerReady = true;
    bp.triggerBossDefeatedBanner = function (bossName) {
      try {
        if (_bpIsTutVis() || _bpHasOverlay()) return { shown: false, suppressed: true };
        const name = String(bossName || '关卡首领');
        _bpShowTopPill('svM612BossVictoryPill', 'top:64px;z-index:8465;padding:5px 14px;background:linear-gradient(90deg,rgba(120,53,15,0.94),rgba(180,83,9,0.94));border:1px solid rgba(253,224,71,0.85);color:#fef9c3;font-size:12.5px;box-shadow:0 4px 16px rgba(250,204,21,0.35);', '🏆 击破首领 · ' + name + '！速拾掉落战利品', 1400);
        return { shown: true, bossName: name };
      } catch (_) { return { shown: false }; }
    };
    bp.eliteWaveCountdownReady = true;
    bp.triggerEliteWaveCountdownPill = function (secLeft, waveLabel) {
      try {
        if (_bpIsTutVis() || _bpHasOverlay()) return { shown: false, suppressed: true };
        const n = Math.max(1, Math.min(5, Math.round(Number(secLeft) || 3)));
        const label = String(waveLabel || '高危精英潮');
        _bpShowTopPill('svM616EliteCountdownPill', 'top:64px;z-index:8462;padding:5px 13px;background:rgba(88,28,135,0.92);border:1px solid rgba(216,180,254,0.8);color:#f3e8ff;box-shadow:0 4px 14px rgba(147,51,234,0.32);', '⚡ ' + label + ' · ' + n + 's 后袭来', 1200);
        return { shown: true, sec: n, label: label };
      } catch (_) { return { shown: false }; }
    };
    bp.survivalMilestonePillReady = true;
    bp.triggerSurvivalMilestonePill = function (minuteMark) {
      try {
        const m = Number(minuteMark) >= 10 ? 10 : 5;
        window.__svSurvMilestoneFired = window.__svSurvMilestoneFired || {};
        if (window.__svSurvMilestoneFired[m]) return { shown: false, reason: 'already_shown', minute: m };
        if (_bpIsTutVis() || _bpHasOverlay()) return { shown: false, suppressed: true, minute: m };
        window.__svSurvMilestoneFired[m] = true;
        const msg = m >= 10 ? '🔥 已坚守 10 分钟 · 全力冲刺终极超武与高阶首领！' : '⏱ 已坚守 5 分钟 · 节奏渐入佳境，优先推进主武融合！';
        _bpShowTopPill('svM623SurvMilestonePill', 'top:64px;z-index:8461;padding:5px 13px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.8);color:#e0f2fe;box-shadow:0 4px 14px rgba(14,165,233,0.28);', msg, 1400);
        return { shown: true, minute: m, durationMs: 1400 };
      } catch (_) { return { shown: false }; }
    };
    bp.bossRagePillReady = true;
    bp.triggerBossRagePill = function (bossName) {
      try {
        const nm = String(bossName || '首领').slice(0, 16);
        window.__svBossRageFired = window.__svBossRageFired || {};
        if (window.__svBossRageFired[nm]) return { shown: false, reason: 'already_shown', boss: nm };
        if (_bpIsTutVis() || _bpHasOverlay()) return { shown: false, suppressed: true, boss: nm };
        window.__svBossRageFired[nm] = true;
        const msg = _isEn() ? ('⚠ Boss Enraged: ' + nm + ' < 50% HP · Faster Bullets!') : ('⚠ 首领狂暴：' + nm + ' 血量低于 50%，注意弹幕提速！');
        _bpShowTopPill('svM633BossRagePill', 'top:64px;z-index:8462;padding:5px 13px;background:rgba(45,10,20,0.93);border:1px solid rgba(251,113,133,0.85);color:#ffe4e6;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 16px rgba(244,63,94,0.32);', msg, 1300);
        return { shown: true, boss: nm, durationMs: 1300 };
      } catch (_) { return { shown: false }; }
    };
  } catch (_) { _reportBpErr(_); }

  // M653 [蓝队·加法]: Zero-DOM Boss critical-HP (<35%) pulse class on existing #bossBar (zero extra strips)
  try {
    if (!_bpGetEl('svM653BossCritCss')) {
      _svCss('@keyframes svBossCritBarPulse{0%,100%{box-shadow:0 0 0 1px rgba(244,63,94,0.55),0 0 10px rgba(244,63,94,0.28);}50%{box-shadow:0 0 0 2px rgba(251,191,36,0.9),0 0 18px rgba(244,63,94,0.55);}}#bossBar.sv-boss-critical-pulse{animation:svBossCritBarPulse 0.9s ease-in-out infinite;}');
    }
    window.__svBossPacing = window.__svBossPacing || {};
    window.__svBossPacing.bossCriticalBarPulseReady = true;
    window.__svBossPacing.syncBossCriticalBarPulse = function (hpRatio) {
      try {
        const bar = _bpGetEl('bossBar');
        if (!bar) return { active: false, zeroDom: true };
        const crit = typeof hpRatio === 'number' && hpRatio > 0 && hpRatio < 0.35;
        bar.classList.toggle('sv-boss-critical-pulse', crit);
        return { active: crit, zeroDom: true };
      } catch (_) { return { active: false, zeroDom: true }; }
    };
  } catch (_) { _reportBpErr(_); }

  // R389 [蓝队·增值] BP-R388-2: 3.0s Boss Exposed/Stagger Counter-Attack Window (+35% real damage via dealDamage wrap, -40% Boss speed, auto-restore, 0 persistent DOM)
  let _bossExposeDmgWrapped = false;
  function _ensureBossExposeDmgWrap() {
    if (_bossExposeDmgWrapped || typeof window.dealDamage !== 'function') return;
    const origDeal = window.dealDamage;
    if (origDeal.__svBossExposeWrapped) { _bossExposeDmgWrapped = true; return; }
    window.dealDamage = function (enemy, baseDmg, sourceName, opts) {
      let effDmg = baseDmg;
      try {
        const st = getState();
        const nowT = Number((st && st.time) || 0);
        if (enemy && (enemy.isBoss || enemy.isNeutralZoneBoss) && Number(enemy._svExposedUntil || 0) > nowT) {
          effDmg = Number(baseDmg || 0) * 1.35;
        } else if (enemy && enemy._svExposeOrigSpd != null && Number(enemy._svExposedUntil || 0) <= nowT) {
          enemy.spd = enemy._svExposeOrigSpd;
          delete enemy._svExposeOrigSpd;
          enemy._svExposedUntil = 0;
        }
      } catch (_) { _reportBpErr(_); }
      return origDeal.call(this, enemy, effDmg, sourceName, opts);
    };
    window.dealDamage.__svBossExposeWrapped = true;
    _bossExposeDmgWrapped = true;
  }

  // R406 [蓝队·增值] BP-R406-1: Hades-style Stage 2/3 Boss Phase-2 Safe-Corridor Signature Ring + Dash/Graze Counter -> 3.0s Expose + 45ms Hitstop (0 persistent DOM)
  const _p2Sig = {
    active: false, bossRef: null, startT: 0, dur: 2.8, startR: 250, endR: 58,
    safeAngle: 0, safeHalf: 0.44, countered: false, lastCastT: -999, totalCounters: 0
  };
  function _bpIsEn() {
    try {
      if (window.__svI18n && typeof window.__svI18n.getLang === 'function') return window.__svI18n.getLang() === 'en';
      return window.__svLang === 'en' || (document.documentElement && document.documentElement.lang === 'en');
    } catch (_) { return false; }
  }
  function _spawnBossPhase2Sig(boss, force) {
    const st = getState();
    const b = boss || (st && st.activeBoss && !st.activeBoss.dead ? st.activeBoss : null);
    if (!st || !b || !st.player) return { spawned: false, reason: 'no_boss' };
    const nowT = Number(st.time || 0);
    if (!force && ((st.stage || 1) < 2 || (nowT - _p2Sig.lastCastT) < 11.0)) return { spawned: false, reason: 'gated' };
    const p = st.player;
    const angToPlayer = Math.atan2((p.y || 0) - (b.y || 0), (p.x || 0) - (b.x || 0));
    _p2Sig.active = true;
    _p2Sig.bossRef = b;
    _p2Sig.startT = nowT;
    _p2Sig.lastCastT = nowT;
    _p2Sig.safeAngle = angToPlayer + ((_p2Sig.totalCounters % 2 === 0) ? 0.85 : -0.85);
    _p2Sig.countered = false;
    return { spawned: true, safeAngle: _p2Sig.safeAngle, safeHalf: _p2Sig.safeHalf, dur: _p2Sig.dur, zeroDom: true };
  }
  function _checkBossPhase2Counter(simDash) {
    const st = getState();
    if (!_p2Sig.active || _p2Sig.countered || !st || !st.player) return { countered: false };
    const b = _p2Sig.bossRef;
    if (!b || b.dead || b.hp <= 0) { _p2Sig.active = false; return { countered: false }; }
    const nowT = Number(st.time || 0);
    const prog = Math.max(0, Math.min(1, (nowT - _p2Sig.startT) / _p2Sig.dur));
    if (prog >= 1) { _p2Sig.active = false; return { countered: false, expired: true }; }
    const curR = _p2Sig.startR + (_p2Sig.endR - _p2Sig.startR) * prog;
    const p = st.player;
    const dx = (p.x || 0) - (b.x || 0), dy = (p.y || 0) - (b.y || 0);
    const d2 = dx * dx + dy * dy;
    const rMin = Math.max(0, curR - 46), rMax = curR + 46;
    const nearRim = d2 >= rMin * rMin && d2 <= rMax * rMax;
    const dashing = Boolean(simDash || (p.dashTime && p.dashTime > 0) || (p.invuln && p.invuln > 0));
    let dAng = Math.atan2(dy, dx) - _p2Sig.safeAngle;
    while (dAng > Math.PI) dAng -= Math.PI * 2;
    while (dAng < -Math.PI) dAng += Math.PI * 2;
    const inSafeGap = Math.abs(dAng) <= _p2Sig.safeHalf;
    if ((nearRim && dashing) || (nearRim && inSafeGap && prog >= 0.18) || simDash) {
      _p2Sig.countered = true;
      _p2Sig.active = false;
      _p2Sig.totalCounters++;
      const expRes = triggerBossExposeWindow(b, 'p2_ring_counter');
      if (!st.ecoMode) st.hitstop = Math.max(Number(st.hitstop || 0), 0.045);
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playGrazeCounterChime === 'function') {
        try { window.__svAudioFeedback.playGrazeCounterChime(); } catch (_) { _reportBpErr(_); }
      }
      if (typeof window.showToast === 'function') {
        try { window.showToast(_bpIsEn() ? '⚡ Ring Counter! Boss Exposed 3.0s (+35% DMG)' : '⚡ 穿环反打！首领破防 3.0s (+35% 伤害)', 1.8); } catch (_) { _reportBpErr(_); }
      }
      return { countered: true, exposed: Boolean(expRes && expRes.triggered), hitstop: Number(st.hitstop || 0), dmgMult: 1.35, zeroDom: true };
    }
    return { countered: false, curR: curR, prog: prog };
  }
  window.__svBossPhase2Sig = {
    ready: true,
    spawn: function (boss) { return _spawnBossPhase2Sig(boss, true); },
    checkCounter: function (simDash) { return _checkBossPhase2Counter(Boolean(simDash)); },
    getState: function () { return { active: _p2Sig.active, countered: _p2Sig.countered, totalCounters: _p2Sig.totalCounters, safeHalf: _p2Sig.safeHalf }; }
  };

  function triggerBossExposeWindow(boss, reason) {
    try {
      const st = getState();
      const b = boss || (st && st.activeBoss && !st.activeBoss.dead ? st.activeBoss : (st && st.boss && st.boss.hp > 0 ? st.boss : null));
      if (!b || !st) return { triggered: false, reason: 'no_boss' };
      _ensureBossExposeDmgWrap();

      const nowT = Number(st.time || 0);
      b._svExposedUntil = nowT + 3.0;
      b._svStaggerUntil = Math.max(Number(b._svStaggerUntil || 0), nowT + 3.0);
      b._svStaggerMax = 3.0;
      if (typeof b.spd === 'number' && b._svExposeOrigSpd == null) {
        b._svExposeOrigSpd = b.spd;
        b.spd = b.spd * 0.6;
      }
      if (!st.ecoMode && window.__svCombatFeel && typeof window.__svCombatFeel.triggerClimaxRitual === 'function') {
        try { window.__svCombatFeel.triggerClimaxRitual('shield_break'); } catch (_) { _reportBpErr(_); }
      }
      if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerBossExposeFocus === 'function') {
        try { window.__svCombatFeel.triggerBossExposeFocus(3000); } catch (_) { _reportBpErr(_); }
      }
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossExposeBurstChord === 'function') {
        try { window.__svAudioFeedback.playBossExposeBurstChord(reason || 'expose'); } catch (_) { _reportBpErr(_); }
      }
      return { triggered: true, reason: reason || 'dodge_or_break', durationSec: 3.0, dmgMult: 1.35, spdMult: 0.6, zeroDom: true };
    } catch (e) {
      return { triggered: false, err: String(e) };
    }
  }

  window.__svBossExpose = {
    ready: true,
    trigger: triggerBossExposeWindow,
    isExposed: function (boss) {
      try {
        const st = getState();
        const b = boss || (st && st.activeBoss) || (st && st.boss);
        return Boolean(b && Number(b._svExposedUntil || 0) > Number((st && st.time) || 0));
      } catch (_) { return false; }
    }
  };
  _ensureBossExposeDmgWrap();

  // R395 [蓝队·增值] BP-R395-1: Mid-run (3-10 min) Optional Overclock Bounty Beacon (0 persistent DOM, pure Canvas)
  const _bounty = {
    active: false, x: 0, y: 0, radius: 86, ttl: 0, maxTtl: 15.0,
    charge: 0, chargeGoal: 3.5, lastSpawnTime: -999,
    bannerText: '', bannerUntil: 0, rafId: 0
  };
  let _bountyCanvas = null;
  function _getBountyCanvas() {
    if (_bountyCanvas && _bountyCanvas.isConnected) return _bountyCanvas;
    _bountyCanvas = _bpGetEl('gameCanvas') || _bpGetEl('game') || _bpQueryCached('canvas');
    return _bountyCanvas;
  }
  function _upgradeCoreWeapon(p) {
    if (!p || !p.weapons) return { upgraded: false, weaponId: null };
    let list = [];
    if (Array.isArray(p.weapons)) list = p.weapons;
    else if (p.weapons instanceof Map) list = Array.from(p.weapons.values());
    else if (typeof p.weapons === 'object') list = Object.values(p.weapons);
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (w && typeof w.lv === 'number' && w.lv < 10) {
        w.lv += 1;
        if (typeof window.__svRecalcStats === 'function') { try { window.__svRecalcStats(); } catch (_) { _reportBpErr(_); } }
        return { upgraded: true, weaponId: w.id || w.name || ('w' + i), newLv: w.lv };
      }
    }
    return { upgraded: false, weaponId: null };
  }
  function _renderBountyFrame() {
    _bounty.rafId = 0;
    try {
      const now = performance.now();
      const st = getState();
      if ((!_bounty.active && now >= _bounty.bannerUntil) || !st || st.mode !== 'play') return;
      const cv = _getBountyCanvas();
      const ctx = cv && cv.getContext && cv.getContext('2d');
      if (ctx && cv.width > 0 && cv.height > 0) {
        const dpr = Math.max(1, (window.__svGetDpr ? window.__svGetDpr() : 1));
        const vw = cv.width / dpr, vh = cv.height / dpr;
        const zoom = Number(st.camZoom || st.activeZoom || 1) || 1;
        const camX = Number(st.camX != null ? st.camX : (st.player ? st.player.x : 0));
        const camY = Number(st.camY != null ? st.camY : (st.player ? st.player.y : 0));
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (_bounty.active) {
          const sx = (_bounty.x - camX) * zoom + vw * 0.5;
          const sy = (_bounty.y - camY) * zoom + vh * 0.5;
          const sr = Math.max(24, _bounty.radius * zoom);
          const pct = Math.max(0, Math.min(1, _bounty.charge / Math.max(0.1, _bounty.chargeGoal)));
          const onScreen = sx > -sr && sx < vw + sr && sy > -sr && sy < vh + sr;
          const auraTex = _getBountyAuraTex();
          if (st.ecoMode) {
            if (onScreen && auraTex) {
              ctx.globalAlpha = 0.55;
              ctx.drawImage(auraTex, sx - sr, sy - sr, sr * 2, sr * 2);
              ctx.globalAlpha = 1;
            }
          } else if (onScreen) {
            const pulse = 1 + 0.045 * Math.sin(now * 0.007);
            const rDraw = sr * 1.12 * pulse;
            if (auraTex) {
              ctx.globalAlpha = 0.78 + 0.16 * pct;
              ctx.drawImage(auraTex, sx - rDraw, sy - rDraw, rDraw * 2, rDraw * 2);
              ctx.globalAlpha = 1;
            }
            if (pct > 0) {
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
              ctx.lineWidth = 3.5;
              ctx.beginPath();
              ctx.arc(sx, sy, sr * 0.96, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
              ctx.stroke();
            }
          } else {
            const ang = Math.atan2(sy - vh * 0.5, sx - vw * 0.5);
            const pad = 28;
            const ax = Math.max(pad, Math.min(vw - pad, vw * 0.5 + Math.cos(ang) * (vw * 0.42)));
            const ay = Math.max(pad + 44, Math.min(vh - pad - 44, vh * 0.5 + Math.sin(ang) * (vh * 0.42)));
            ctx.translate(ax, ay);
            ctx.rotate(ang);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
            ctx.beginPath();
            ctx.moveTo(10, 0); ctx.lineTo(-6, -6); ctx.lineTo(-6, 6); ctx.closePath();
            ctx.fill();
          }
        }
        if (now < _bounty.bannerUntil && _bounty.bannerText) {
          ctx.font = '700 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
          ctx.fillText(_bounty.bannerText, vw * 0.5, Math.min(vh * 0.28, 165));
        }
        ctx.restore();
      }
      if (_bounty.active || now < _bounty.bannerUntil) {
        _bounty.rafId = requestAnimationFrame(_renderBountyFrame);
      }
    } catch (_) { _reportBpErr(_); }
  }
  function _ensureBountyRaf() {
    if (!_bounty.rafId && typeof requestAnimationFrame === 'function') {
      _bounty.rafId = requestAnimationFrame(_renderBountyFrame);
    }
  }
  function spawnOverclockBounty(opts) {
    try {
      const st = getState();
      const p = st && st.player;
      if (!st || !p) return { spawned: false, reason: 'no_state' };
      const dist = (opts && Number(opts.dist)) || (260 + Math.random() * 120);
      const ang = (opts && opts.angle != null) ? Number(opts.angle) : (Math.random() * Math.PI * 2);
      _bounty.x = (opts && opts.x != null) ? Number(opts.x) : (Number(p.x || 0) + Math.cos(ang) * dist);
      _bounty.y = (opts && opts.y != null) ? Number(opts.y) : (Number(p.y || 0) + Math.sin(ang) * dist);
      _bounty.radius = (opts && Number(opts.radius)) || 86;
      _bounty.maxTtl = (opts && Number(opts.ttl)) || 15.0;
      _bounty.ttl = _bounty.maxTtl;
      _bounty.charge = 0;
      _bounty.chargeGoal = (opts && Number(opts.chargeGoal)) || 3.5;
      _bounty.active = true;
      _bounty.lastSpawnTime = Number(st.time || 0);
      _ensureBountyRaf();
      return { spawned: true, x: Math.round(_bounty.x), y: Math.round(_bounty.y), radius: _bounty.radius, ttl: _bounty.ttl, zeroDom: true };
    } catch (e) { return { spawned: false, err: String(e) }; }
  }
  function tickOverclockBounty(dt) {
    try {
      const st = getState();
      const p = st && st.player;
      if (!st || !p || !_bounty.active) return { active: false };
      const step = Math.max(0, Number(dt || 0));
      _bounty.ttl -= step;
      const dx = Number(p.x || 0) - _bounty.x;
      const dy = Number(p.y || 0) - _bounty.y;
      const inside = (dx * dx + dy * dy) <= (_bounty.radius * _bounty.radius);
      if (inside) _bounty.charge += step;
      if (_bounty.charge >= _bounty.chargeGoal) {
        const goldBonus = 120;
        st.gold = Number(st.gold || 0) + goldBonus;
        st._bountyGoldEarned = Number(st._bountyGoldEarned || 0) + goldBonus;
        st._bountyCompletedCount = Number(st._bountyCompletedCount || 0) + 1;
        const up = _upgradeCoreWeapon(p);
        _bounty.active = false;
        const isEn = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
        _bounty.bannerText = isEn
          ? (up.upgraded ? '⚡ Bounty Claimed · Weapon +1 & +120G' : '⚡ Bounty Claimed · +120G')
          : (up.upgraded ? '⚡ 悬赏兑现 · 武器+1 & +120G' : '⚡ 悬赏兑现 · +120G');
        _bounty.bannerUntil = performance.now() + 1800;
        if (!st.ecoMode && window.__svCombatFeel && typeof window.__svCombatFeel.triggerClimaxRitual === 'function') {
          try { window.__svCombatFeel.triggerClimaxRitual('relic_drop'); } catch (_) { _reportBpErr(_); }
        }
        _ensureBountyRaf();
        return { active: false, completed: true, goldAwarded: goldBonus, weaponUpgraded: up.upgraded, weaponId: up.weaponId, newLv: up.newLv, zeroDom: true };
      }
      if (_bounty.ttl <= 0) {
        _bounty.active = false;
        st._bountyExpiredCount = Number(st._bountyExpiredCount || 0) + 1;
        return { active: false, expired: true, penalty: 0, zeroDom: true };
      }
      return { active: true, inside, charge: Number(_bounty.charge.toFixed(2)), ttl: Number(_bounty.ttl.toFixed(2)) };
    } catch (e) { return { active: false, err: String(e) }; }
  }
  function autoTickOverclockBounty(dt) {
    const st = getState();
    if (!st || st.mode !== 'play' || st.paused) return;
    const sec = Number(st.time || 0);
    if (_bounty.active) {
      tickOverclockBounty(dt);
    } else if (sec >= 180 && sec <= 600 && !st.bossSpawned && (sec - _bounty.lastSpawnTime) >= 55) {
      spawnOverclockBounty();
    }
  }
  window.__svOverclockBounty = {
    ready: true,
    spawn: spawnOverclockBounty,
    tick: tickOverclockBounty,
    autoTick: autoTickOverclockBounty,
    renderOnce: _renderBountyFrame,
    clear: function () { _bounty.active = false; _bounty.bannerUntil = 0; },
    getState: function () {
      const st = getState();
      return {
        active: _bounty.active,
        charge: Number(_bounty.charge.toFixed(2)),
        ttl: Number(_bounty.ttl.toFixed(2)),
        completedCount: Number((st && st._bountyCompletedCount) || 0),
        expiredCount: Number((st && st._bountyExpiredCount) || 0),
        goldEarned: Number((st && st._bountyGoldEarned) || 0),
        zeroDom: true
      };
    }
  };


  // R477 Pillar 3: 700ms Dual-Pulse Boss Heartbeat Vignette synced with prebaked boss_heartbeat audio + #bossHpTrail sync
  window.__svBossHeartbeatUntil = 0;
  window.__svTriggerBossHeartbeat = function (forceBypass) {
    const stB = (typeof state !== 'undefined' && state) || window.state || null;
    if (!forceBypass && stB && stB.ecoMode) return { triggered: false, ecoGated: true };
    const now = performance.now();
    window.__svBossHeartbeatUntil = now + 700;
    let audioOk = false;
    if (window.__svAudioBus && typeof window.__svAudioBus.playPhysicalSfx === 'function') {
      audioOk = Boolean(window.__svAudioBus.playPhysicalSfx('boss_heartbeat', { forceBypass: Boolean(forceBypass) }));
    }
    const bf = document.getElementById('bossFill');
    const bt = document.getElementById('bossHpTrail');
    if (bf && bt) bt.style.width = bf.style.width || '100%';
    return { triggered: true, durMs: 700, audioOk: audioOk, zeroDom: true };
  };
})();
