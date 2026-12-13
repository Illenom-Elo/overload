/**
 * Overload Survivor Mode — M19-C1 + M22-C2 Notch Safe-Area, Landscape Dash Guard & Hit Vignette (sv_combat_feel.js)
 *  - Applies env(safe-area-inset-*) guards to .mobile-actions & edge HUD controls (never shifts #btnDash over sibling pills)
 *  - Adds tactile cyan ring on #btnDash and safe-area edge clearance on landscape screens
 *  - Triggers a crisp, non-blocking 220ms crimson edge vignette when player HP drops in combat
 *    (automatically suppressed in EcoMode to keep idle/low-flash comfortable)
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_COMBAT_FEEL_INIT__) return;
  window.__SV_COMBAT_FEEL_INIT__ = true;

  const style = document.createElement('style');
  style.textContent = `
    #svHitVignette {
      position: fixed;
      inset: 0;
      z-index: 39;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(circle at center, rgba(225, 29, 72, 0) 56%, rgba(225, 29, 72, 0.42) 100%);
      transition: opacity 160ms ease-out;
    }
    #svHitVignette.flash { opacity: 1; transition: opacity 40ms ease-in; }
    #svLvUpGlow {
      position: fixed;
      inset: 0;
      z-index: 38;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(circle at center, rgba(110, 243, 197, 0) 64%, rgba(110, 243, 197, 0.28) 100%);
      transition: opacity 180ms ease-out;
    }
    #svLvUpGlow.flash { opacity: 1; transition: opacity 40ms ease-in; }
    #svGrazeHalo {
      position: fixed;
      inset: 0;
      z-index: 38;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(circle at center, rgba(56, 189, 248, 0) 62%, rgba(56, 189, 248, 0.24) 90%, rgba(250, 204, 21, 0.34) 100%);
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
  `;
  document.head.appendChild(style);

  const vignette = document.createElement('div');
  vignette.id = 'svHitVignette';
  document.body.appendChild(vignette);
  const grazeHalo = document.createElement('div');
  grazeHalo.id = 'svGrazeHalo';
  document.body.appendChild(grazeHalo);
  const lowHpEdgeCue = document.createElement('div');
  lowHpEdgeCue.id = 'svLowHpDashCue';
  lowHpEdgeCue.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:37;opacity:0;transition:opacity 0.2s ease;box-shadow:inset 0 0 28px rgba(56,189,248,0.45);';
  document.body.appendChild(lowHpEdgeCue);
  const shieldBreakCue = document.createElement('div');
  shieldBreakCue.id = 'svShieldBreakCue';
  shieldBreakCue.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:37;opacity:0;transition:opacity 0.22s ease-out;box-shadow:inset 0 0 34px 4px rgba(125,211,252,0.55);';
  document.body.appendChild(shieldBreakCue);

  const lvUpGlow = document.createElement('div');
  lvUpGlow.id = 'svLvUpGlow';
  document.body.appendChild(lvUpGlow);
  let lastPlayerLv = null;
  let lvGlowTimer = null;
  let wasOverdriveOn = false;
  setInterval(function () {
    try {
      const st = getState();
      const g = window.__svGraze ? window.__svGraze.getStats() : null;
      const on = Boolean(st && st.mode === 'play' && !st.ecoMode && g && g.overdriveLeft > 0);
      if (on && !wasOverdriveOn) {
        grazeHalo.classList.remove('burst');
        void grazeHalo.offsetWidth;
        grazeHalo.classList.add('burst');
      }
      wasOverdriveOn = on;
      grazeHalo.classList.toggle('active', on);
    } catch (_) {}
  }, 160);

  let lastHp = null;
  let lastShield = null;
  let shieldBreakTimer = null;
  let wasDashOnCd = false;
  let flashTimer = null;
  let flashCount = 0;

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function triggerFlash() {
    flashCount++;
    vignette.classList.add('flash');
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      vignette.classList.remove('flash');
    }, 220);
  }

  setInterval(function () {
    try {
      const st = getState();
      if (!st || st.mode !== 'play' || st.paused || !st.player) {
        lastHp = null;
        lastShield = null;
        const db0 = document.getElementById('btnDash');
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
        if (lastShield !== null && lastShield > 0.5 && curShield <= 0.1 && !st.ecoMode) {
          shieldBreakCue.style.opacity = '1';
          if (shieldBreakTimer) clearTimeout(shieldBreakTimer);
          shieldBreakTimer = setTimeout(function () { shieldBreakCue.style.opacity = '0'; }, 240);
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
      const dashBtn = document.getElementById('btnDash');
      if (dashBtn) {
        const goal = Number(st.stageGoal) || 0;
        const prog = Number(st.stageProgress) || 0;
        const nearBoss = !st.bossSpawned && !st.bossDefeated && !st.ecoMode && goal > 0 && (prog / goal) >= 0.95;
        const ab = st.activeBoss;
        const bossExec = Boolean(st.bossSpawned && !st.bossDefeated && !st.ecoMode && ab && !ab.dead && ab.maxHp > 0 && (ab.hp / ab.maxHp) <= 0.25);
        dashBtn.classList.toggle('sv-dash-boss-alert', nearBoss && !bossExec);
        dashBtn.classList.toggle('sv-dash-exec-alert', bossExec);
      }
      const dashCd = Number(st.player.dashCd) || 0;
      if (dashBtn) {
        const isBossAlert = dashBtn.classList.contains('sv-dash-boss-alert') || dashBtn.classList.contains('sv-dash-exec-alert');
        const maxHp = Number(st.player.maxHp) || 0;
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
        const db = document.getElementById('btnDash');
        if (db) {
          db.classList.remove('sv-dash-ready');
          void db.offsetWidth;
          db.classList.add('sv-dash-ready');
        }
      }
    } catch (_) {}
  }, 120);

  window.__svCombatFeel = {
    ready: true,
    landscapeDashGuard: true, tutLandscapeGuard: true, grazeHaloReady: true, dashReadyPulse: true, overdriveBurstPulseReady: true, dashBossBreathReady: true, dashReadyShimmer: true, dashCooldownDimReady: true, dashExecuteAlertReady: true, lowHpDashReadyPulse: true, levelUpEdgeGlowReady: true, lowHpDashCooldownCueReady: true, shieldBreakEdgeCueReady: true,
    getFlashCount() { return flashCount; },
    triggerTestFlash: triggerFlash,
  };
})();
