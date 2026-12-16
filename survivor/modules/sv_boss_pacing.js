/**
 * Overload Survivor Mode — M25-C1 + M28-C1 + M31-C1 Boss Approaching, Phase-Break & Defeated Cues (sv_boss_pacing.js)
 *  - Displays a sleek, non-blocking top-center Boss approaching pill when stage progress reaches 85%–99%
 *  - Displays a 2.2s non-blocking phase-transition cue when active Boss drops below 50% HP
 *  - Displays a 3.2s non-blocking victory & loot pickup cue when a Boss is defeated (false -> true)
 *  - Automatically hidden in EcoMode / Auto-Idle, during modals, and dynamically avoids #tutCard
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_BOSS_PACING_INIT__) return;
  window.__SV_BOSS_PACING_INIT__ = true;

  const style = document.createElement('style');
  style.textContent = `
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
  `;
  document.head.appendChild(style);

  const pill = document.createElement('div');
  pill.id = 'svBossPacingPill';
  pill.setAttribute('aria-live', 'polite');
  pill.setAttribute('data-boss-phase', 'idle'); pill.setAttribute('data-boss-state', 'idle'); pill.setAttribute('data-boss-execute', '0'); pill.setAttribute('data-loot-window', 'off'); pill.removeAttribute('data-boss-hp-pct'); pill.removeAttribute('data-boss-eta-sec'); pill.setAttribute('data-boss-progress-pct', '0');
  document.body.appendChild(pill);
  const victoryWave = document.createElement('div');
  victoryWave.id = 'svBossVictoryWave';
  document.body.appendChild(victoryWave);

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
    let el = document.getElementById('svBoss10ExecPulse');
    if (!el) {
      el = document.createElement('div');
      el.id = 'svBoss10ExecPulse';
      el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:47;opacity:0;box-shadow:inset 0 0 42px 8px rgba(244,63,94,0.52),inset 0 0 76px 10px rgba(250,204,21,0.22);border:2px solid rgba(251,113,133,0.68);transition:opacity 0.16s ease-out;';
      document.body.appendChild(el);
    }
    el.style.opacity = '1';
    setTimeout(function () { try { el.style.opacity = '0'; } catch (_) {} }, 300);
    if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBoss10Heartbeat === 'function') {
      window.__svAudioFeedback.playBoss10Heartbeat();
    }
    return true;
  }

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function syncTutToastGuard() {
    try {
      const tut = document.getElementById('tutCard');
      const vis = Boolean(tut && tut.offsetWidth > 0 && tut.offsetHeight > 0 && getComputedStyle(tut).display !== 'none');
      if (document.body) document.body.classList.toggle('sv-tut-visible', vis);
    } catch (_) {}
  }

  function positionBelowTutorial() {
    syncTutToastGuard();
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && window.innerWidth > 640 && window.innerHeight > 460) {
      const hc = document.querySelector('.hud-center');
      if (hc) {
        const hcr = hc.getBoundingClientRect();
        const tr0 = tut.getBoundingClientRect();
        if (hcr.height > 0 && tr0.top < hcr.bottom + 6) {
          tut.style.top = (Math.ceil(hcr.bottom) + 8) + 'px';
        }
      }
    }
    const tutRect = tut && tut.offsetWidth > 0 ? tut.getBoundingClientRect() : null;
    const tutAtTop = Boolean(tutRect && tutRect.bottom > 40 && tutRect.top < window.innerHeight * 0.45);
    let safeTop = tutAtTop ? Math.round(tutRect.bottom + 8) : 52;
    if (window.innerWidth <= 960) {
      const maxBot = window.innerWidth <= 640 ? window.innerHeight * 0.56 : window.innerHeight * 0.45;
      const checkSels = window.innerWidth <= 640
        ? ['.hud-right', '.hud-center', '#enemyModPill', '#svClarityBtn', '#svBuildHudBtn']
        : ['.hud-center', '.hud-right', '#enemyModPill'];
      for (const sel of checkSels) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.bottom < maxBot) {
          safeTop = Math.max(safeTop, Math.ceil(r.bottom) + 6);
        }
      }
    }
    pill.style.top = safeTop + 'px';
  }

  function updatePill() {
    try {
      syncTutToastGuard();
      const st = getState();
      const anyModal = document.querySelector('.overlay.show');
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

      const boss = st.activeBoss || null;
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
        const lastSecFade = (victoryUntil - now) <= 1000 ? ' · 即将切回常规' : '';
        const relicPickupCue = gearCount > 0 ? ' · 🎁拾取遗物' : '';
        pill.textContent = (gearCount > 0 ? `★ BOSS 击破！地面待拾装备 ${gearCount} 件，速拾暗金与经验 (${lootLeftSec}s)` : '★ BOSS 击破！战利品已掉落，速拾暗金与经验') + relicPickupCue + ' · ✨已安全脱险' + lastSecFade;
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
        const dashReadyCue = (st.player && Number(st.player.dashCd || 0) <= 0) ? ' · 💨冲刺就绪' : '';
        pill.textContent = (clarityOn ? '⚠ 狂暴加速 · 护眼提亮已护航' : '⚠ 狂暴加速 · 弹幕提速（可点清晰提亮）') + dashReadyCue;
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
        const clarityExecCue = (execPct <= 15 && document.body && document.body.classList.contains('sv-clarity-on')) ? ' · 👁清晰集火' : '';
        pill.textContent = (isExtremeExec ? `⚡极限斩杀 · BOSS (${execPct}%)！全力集火 · ⚡稳住走位` : `☠ BOSS 斩杀线 (${execPct}%)！全力集火`) + clarityExecCue;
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
            pill.textContent = '⚡ BOSS 临近半血转阶段 · 留好冲刺';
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
            pill.textContent = '🎯即将进入斩杀 · 准备留冲刺';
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
            pill.textContent = hpRatio <= 0.30 ? '🔥狂暴阶段 · BOSS 临近斩杀线 · 留好爆发与冲刺' : '🎯 BOSS 临近斩杀线 · 留好爆发与冲刺';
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
        const pHpRatio = (st && st.player && Number(st.player.maxHp) > 0) ? (Number(st.player.hp) / Number(st.player.maxHp)) : 1;
        const lowHpDodgeCue = (remainSec > 0 && remainSec <= 10 && pHpRatio < 0.35) ? ' · ⚡残血稳躲' : '';
        pill.textContent = (imminent ? `⚡ BOSS 即刻降临 · ${pct}% · 准备迎战` : (ratio >= 0.95 ? `🔥 BOSS 临门终段 · ${pct}% · 准备迎战` : (urgent ? `⚠ BOSS 即将降临 · ${pct}% · 备好冲刺与超载` : (ratio >= 0.90 ? `⚠ BOSS 即将登场 · ${pct}% · 准备走位` : `⚠ BOSS 即将现身 · 进度 ${pct}%`)))) + (fiveSecCue || tenSecCue) + lowHpDodgeCue;
        positionBelowTutorial();
        pill.classList.add('show');
      } else if (ratio >= 0.80 && ratio < 0.85) {
        const pct = Math.floor(ratio * 100);
        pill.classList.remove('urgent');
        pill.classList.add('approaching'); pill.setAttribute('data-boss-state', 'warn'); pill.setAttribute('data-boss-execute', '0'); pill.setAttribute('data-boss-progress-pct', String(pct));
        pill.textContent = `⏳ BOSS 蓄势中 · ${pct}%`;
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
    } catch (_) {}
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
    document.body.appendChild(el);
    const stTag = document.createElement('style');
    stTag.textContent = 'body:has(.overlay.show) #svMidrunEventPill{display:none!important;}@media (max-width:600px){#svMidrunEventPill{bottom:max(118px,calc(env(safe-area-inset-bottom,0px) + 114px))!important;max-width:calc(100vw - 116px)!important;font-size:10.5px!important;padding:5px 10px!important;}}';
    document.head.appendChild(stTag);
    midrunPill = el;
    return el;
  }

  function spawnMidrunEvent(type, st) {
    if (!st || !st.player) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = 210;
    const isBeacon = type !== 'surge';
    midrunState.active = {
      type: isBeacon ? 'beacon' : 'surge',
      title: isBeacon ? '⚡ 超载信标占圈' : '🔥 裂隙狂潮挑战',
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
    } catch (_) {}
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
    bossPhasePreview.label = label || '⚠ Boss 阶段转场';
    bossPhasePreview.activeUntil = Date.now() + 2500;
  }

  function tickMidrunEvents() {
    try {
      const st = getState();
      const el = ensureMidrunPill();
      const tutVisMr = Boolean(window.innerHeight <= 460 && document.getElementById('tutCard') && document.getElementById('tutCard').offsetWidth > 0);
      if (!st || st.mode !== 'play' || st.paused || st.ecoMode || tutVisMr || document.querySelector('.overlay.show')) {
        if (st && st.mode === 'menu') {
          midrunState.active = null;
          midrunState.triggeredNodes = {};
          eliteBounty.triggered = {};
          eliteBounty.active = null;
        }
        el.style.display = 'none';
        return;
      }
      const sec = Number(st.time) || 0;
      const isTurbo = Boolean(st.settings && st.settings.turbo10m);
      const nodes = isTurbo ? [120, 240, 360, 480] : [240, 480, 720, 960];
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
        } else if (stRatio <= 0.33 && stRatio > 0.26 && !bossStagger.fired33) {
          bossStagger.fired33 = true;
          bossStagger.until = Date.now() + 3000;
        }
      }
      if (ab && !ab.dead && ab.maxHp > 0 && st.player) {
        const hpRatio = ab.hp / ab.maxHp;
        if (hpRatio <= 0.50 && !bossPhasePreview.fired50) {
          bossPhasePreview.fired50 = true;
          triggerBossPhasePreview(st, ab, '⚠ Boss 50% 狂暴转场');
        } else if (hpRatio <= 0.25 && !bossPhasePreview.fired25) {
          bossPhasePreview.fired25 = true;
          triggerBossPhasePreview(st, ab, '🔥 Boss 25% 斩杀爆发');
        }
      }
      const nowBpMs = Date.now();
      const WAVE_MILESTONES = [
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
        el.textContent = `⚡ Boss狂暴换挡 · 双色激光加速 ${leftS}s`;
        el.style.borderColor = '#f43f5e';
        el.style.color = '#fef08a';
        el.style.opacity = '1';
        return;
      }
      if (wavePhaseCue.until > nowBpMs && endgameBeacon.until <= nowBpMs && miniBossTelegraph.until <= nowBpMs && bossStagger.until <= nowBpMs && bossPhasePreview.activeUntil <= nowBpMs) {
        el.textContent = wavePhaseCue.text;
        el.style.borderColor = 'rgba(125,211,252,0.88)';
        el.style.color = '#e0f2fe';
        el.style.display = 'block';
        return;
      }
      if (!endgameBeacon.fired15m && sec >= 890 && sec <= 940) {
        endgameBeacon.fired15m = true;
        endgameBeacon.until = nowBpMs + 4000;
      }
      if (endgameBeacon.until > nowBpMs && miniBossTelegraph.until <= nowBpMs && bossStagger.until <= nowBpMs && bossPhasePreview.activeUntil <= nowBpMs) {
        const remE = Math.max(0.1, (endgameBeacon.until - nowBpMs) / 1000).toFixed(1);
        el.textContent = `🛡️ 终局护盾信标 ${remE}s！稳守防线迎击终幕Boss`;
        el.style.borderColor = 'rgba(56,189,248,0.92)';
        el.style.color = '#bae6fd';
        el.style.display = 'block';
        return;
      }
      if (!miniBossTelegraph.fired10m && sec >= 580 && sec <= 640) {
        miniBossTelegraph.fired10m = true;
        miniBossTelegraph.angle = Math.random() * Math.PI * 2;
        miniBossTelegraph.until = nowBpMs + 3200;
      }
      if (miniBossTelegraph.until > nowBpMs && bossStagger.until <= nowBpMs && bossPhasePreview.activeUntil <= nowBpMs) {
        const remM = Math.max(0.1, (miniBossTelegraph.until - nowBpMs) / 1000).toFixed(1);
        el.textContent = `⚠️ 高压冲锋预警 ${remM}s！侧移躲避扇形突刺`;
        el.style.borderColor = 'rgba(248,113,113,0.92)';
        el.style.color = '#fecaca';
        el.style.display = 'block';
        return;
      }
      if (bossStagger.until > nowBpMs && bossPhasePreview.activeUntil <= nowBpMs) {
        const stLeft = Math.max(0.1, (bossStagger.until - nowBpMs) / 1000).toFixed(1);
        el.style.borderColor = 'rgba(250,204,21,0.94)';
        el.style.color = '#fef08a';
        el.textContent = `💥 Boss 破韧虚弱 ${stLeft}s！贴脸全力爆发输出`;
        el.style.display = 'block';
        return;
      }
      if (bossPhasePreview.activeUntil > nowBpMs) {
        const leftS = Math.max(0.1, (bossPhasePreview.activeUntil - nowBpMs) / 1000).toFixed(1);
        el.style.borderColor = 'rgba(52,211,153,0.92)';
        el.style.color = '#a7f3d0';
        el.textContent = `${bossPhasePreview.label} · ${leftS}s 后弹幕加速 · 绿色安全区闪避`;
        el.style.display = 'block';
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
          el.style.borderColor = 'rgba(250,204,21,0.92)';
          el.style.color = '#fef08a';
          el.textContent = `🏆 精英悬赏达成！+${eb.reward} 金币爆发`;
          el.style.display = 'block';
          setTimeout(function () { eliteBounty.active = null; }, 2200);
          return;
        }
        if (nowEb >= eb.endMs) {
          eliteBounty.active = null;
        } else if (nowEb < eb.warnEndMs) {
          const ws = Math.max(1, Math.ceil((eb.warnEndMs - nowEb) / 1000));
          el.style.borderColor = 'rgba(244,63,94,0.9)';
          el.style.color = '#fecdd3';
          el.textContent = `⚔ 精英双波悬赏 ${ws}s 后降临 · 击杀2精英 +${eb.reward}金币`;
          el.style.display = 'block';
          return;
        } else {
          const ls = Math.max(1, Math.ceil((eb.endMs - nowEb) / 1000));
          el.style.borderColor = 'rgba(251,146,60,0.9)';
          el.style.color = '#fed7aa';
          el.textContent = `🎯 精英悬赏中：${ekProg}/${eb.goal} (${ls}s · +${eb.reward}金币)`;
          el.style.display = 'block';
          return;
        }
      }
      const ev = midrunState.active;
      if (!ev) {
        el.style.display = 'none';
        return;
      }
      ev.timeLeft = Math.max(0, ev.timeLeft - 0.25);
      if (ev.type === 'beacon' && st.player) {
        const dx = (Number(st.player.x) || 0) - ev.x;
        const dy = (Number(st.player.y) || 0) - ev.y;
        if (dx * dx + dy * dy <= ev.radius * ev.radius) {
          ev.progress = Math.min(ev.goal, ev.progress + 0.25);
        }
      } else if (ev.type === 'surge') {
        ev.progress = Math.min(ev.goal, Math.max(0, (Number(st.kills) || 0) - ev.startKills));
      }
      if (ev.progress >= ev.goal && !ev.rewardGiven) {
        ev.rewardGiven = true;
        midrunState.completedCount++;
        const goldBonus = ev.type === 'beacon' ? 180 : 260;
        if (typeof st.gold === 'number') st.gold += goldBonus;
        if (st.player && typeof st.player.shield === 'number' && typeof st.player.maxHp === 'number') {
          st.player.shield = Math.min(st.player.maxHp * 0.6, st.player.shield + 60);
        }
        el.textContent = `🏆 ${ev.title}完成！+${goldBonus} 金币 & 护盾充能`;
        el.style.borderColor = 'rgba(250,204,21,0.9)';
        el.style.color = '#fef08a';
        el.style.display = 'block';
        try {
          if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerEvoCeremony === 'function') {
            window.__svCombatFeel.triggerEvoCeremony(`🏆 ${ev.title}达成`, `奖励 +${goldBonus} 金币与护盾充能`);
          }
        } catch (_) {}
        setTimeout(function () { midrunState.active = null; el.style.display = 'none'; }, 2400);
        return;
      }
      if (ev.timeLeft <= 0) {
        midrunState.active = null;
        el.style.display = 'none';
        return;
      }
      const pct = Math.min(100, Math.round((ev.progress / ev.goal) * 100));
      el.style.borderColor = ev.type === 'beacon' ? 'rgba(56,189,248,0.85)' : 'rgba(251,146,60,0.85)';
      el.style.color = '#e0f2fe';
      el.textContent = ev.type === 'beacon'
        ? `${ev.title} · 占圈 ${pct}% (${Math.ceil(ev.timeLeft)}s)`
        : `${ev.title} · 击杀 ${ev.progress}/${ev.goal} (${Math.ceil(ev.timeLeft)}s)`;
      el.style.display = 'block';
    } catch (_) {}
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
            const dpr = window.devicePixelRatio || 1;
            const vw = canvas.width / dpr, vh = canvas.height / dpr;
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.translate(vw * 0.5, vh * 0.5);
            ctx.scale(zoom, zoom);
            ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
            ctx.beginPath();
            ctx.arc(ev.x, ev.y, ev.radius, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.11)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([8, 6]);
            ctx.stroke();
            ctx.setLineDash([]);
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
              const bdist = Math.hypot(bdx, bdy);
              if (bdist > ev.radius * 0.92) {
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
            ctx.beginPath();
            ctx.arc(cxE, cyE, rE, 0, Math.PI * 2);
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(56,189,248,0.88)';
            ctx.setLineDash([8, 6]);
            ctx.stroke();
            ctx.restore();
          }
          if (st && st.mode === 'play' && !st.ecoMode && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const chests = Array.isArray(st.chests) ? st.chests : [];
            const showTestChest = chestPillarTest.until > Date.now();
            if (chests.length > 0 || showTestChest) {
              const pulseC = 0.6 + 0.35 * Math.sin(Date.now() / 120);
              const dprP = window.devicePixelRatio || 1;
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
                ctx.beginPath();
                ctx.arc(sx, sy, 16 + 6 * pulseC, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(253,224,71,${(0.9 * pulseC).toFixed(3)})`;
                ctx.lineWidth = 2.4;
                ctx.stroke();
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
            const dprS = window.devicePixelRatio || 1;
            const vwS = canvas.width / dprS, vhS = canvas.height / dprS;
            const pS = 0.6 + 0.4 * Math.sin(Date.now() * 0.018);
            ctx.save();
            ctx.setTransform(dprS, 0, 0, dprS, 0, 0);
            ctx.translate(vwS * 0.5, vhS * 0.5);
            ctx.scale(zoomS, zoomS);
            ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
            ctx.beginPath();
            ctx.arc(st.activeBoss.x, st.activeBoss.y, Math.max(46, (st.activeBoss.r || 32) + 18), 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(250, 204, 21, ${(0.92 * pS).toFixed(3)})`;
            ctx.lineWidth = 3.5;
            ctx.stroke();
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
            const dpr2 = window.devicePixelRatio || 1;
            const vw2 = canvas.width / dpr2, vh2 = canvas.height / dpr2;
            const pulse = 0.55 + 0.35 * Math.sin(Date.now() * 0.014);
            ctx.save();
            ctx.setTransform(dpr2, 0, 0, dpr2, 0, 0);
            ctx.translate(vw2 * 0.5, vh2 * 0.5);
            ctx.scale(zoom2, zoom2);
            ctx.translate(-(st.cam ? st.cam.x : 0), -(st.cam ? st.cam.y : 0));
            ctx.beginPath();
            ctx.arc(bossPhasePreview.safeX, bossPhasePreview.safeY, bossPhasePreview.safeR, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(16, 185, 129, ${(0.12 * pulse).toFixed(3)})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(52, 211, 153, ${(0.9 * pulse).toFixed(3)})`;
            ctx.lineWidth = 3;
            ctx.setLineDash([7, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        } catch (_) {}
        return res;
      };
      wrapped.__svMidrunWrapped = true;
      window.render = wrapped;
    } catch (_) {}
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
    } catch (_) {}
  }
  // M395-C1: 8/14-min High-Pressure Tide 15s Top Micro Countdown Bar (avoids #tutCard & overlays)
  const tideTest = { until: 0, label: '🌊 8分高压潮汐', totalSec: 15 };
  const tideBar = document.createElement('div');
  tideBar.id = 'svTideCountdownBar';
  tideBar.style.cssText = 'position:fixed;top:max(54px,calc(env(safe-area-inset-top,0px) + 52px));left:50%;transform:translateX(-50%);z-index:118;display:none;pointer-events:none;padding:3px 10px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(251,146,60,0.72);color:#ffedd5;font:700 11px/1.3 system-ui,sans-serif;max-width:min(286px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 14px rgba(0,0,0,0.42);';
  document.body.appendChild(tideBar);
  function tickTideCountdownBar() {
    try {
      const st = getState();
      const tut = document.getElementById('tutCard');
      const tutVis = Boolean(tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none');
      const sweepActive = typeof bossLootSweep !== 'undefined' && bossLootSweep.until > Date.now();
      if (!st || st.mode !== 'play' || document.querySelector('.overlay.show') || tutVis || sweepActive) {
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
        const refBtn = document.getElementById('btnPause') || document.getElementById('btnSpeed');
        if (refBtn && refBtn.offsetWidth > 0) {
          const rb = refBtn.getBoundingClientRect();
          if (rb.bottom > 20 && rb.bottom < 160) safeTop = Math.max(safeTop, Math.ceil(rb.bottom) + 6);
        }
        tideBar.style.top = safeTop + 'px';
        tideBar.innerHTML = '<span>' + label + ' · <b style="color:#fdba74;">' + remSec + 's</b></span><div style="margin-top:2px;height:3px;border-radius:99px;background:rgba(255,255,255,0.14);overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#fb923c,#f43f5e);"></div></div>';
        tideBar.style.display = 'block';
      } else {
        tideBar.style.display = 'none';
      }
    } catch (_) {}
  }
  // M400-C1: Boss Defeated 5s Loot Sweep Countdown Bar (#svBossLootSweepBar, dynamic safeTop avoiding HUD toolbar & #tutCard)
  const bossLootSweep = { until: 0, wasDefeated: false };
  const sweepBar = document.createElement('div');
  sweepBar.id = 'svBossLootSweepBar';
  sweepBar.style.cssText = 'position:fixed;top:96px;left:50%;transform:translateX(-50%);z-index:119;display:none;pointer-events:none;padding:4px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.78);color:#fef08a;font:700 11px/1.3 system-ui,sans-serif;max-width:min(310px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 16px rgba(250,204,21,0.28);';
  document.body.appendChild(sweepBar);
  function tickBossLootSweep() {
    try {
      const st = getState();
      const tut = document.getElementById('tutCard');
      const tutVis = Boolean(tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none');
      if (!st || st.mode !== 'play' || document.querySelector('.overlay.show') || tutVis) {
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
        const refBtn = document.getElementById('btnPause') || document.getElementById('btnSpeed');
        if (refBtn && refBtn.offsetWidth > 0) {
          const rb = refBtn.getBoundingClientRect();
          if (rb.bottom > 20 && rb.bottom < 160) safeTop = Math.max(safeTop, Math.ceil(rb.bottom) + 6);
        }
        sweepBar.style.top = safeTop + 'px';
        sweepBar.innerHTML = '<span>🏆 Boss 击破！全图经验与暗金清场拾取 · <b style="color:#fde047;">' + remSec + 's</b></span><div style="margin-top:2px;height:3px;border-radius:99px;background:rgba(255,255,255,0.14);overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#facc15,#38bdf8);"></div></div>';
        if (typeof tideBar !== 'undefined' && tideBar) tideBar.style.display = 'none';
        sweepBar.style.display = 'block';
      } else {
        sweepBar.style.display = 'none';
      }
    } catch (_) {}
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
        pill.textContent = '⏱ 终局60秒冲刺！稳住走位迎接最终通关';
        setTimeout(function () { if (pill && !pill.classList.contains('rage') && !pill.classList.contains('execute')) pill.classList.remove('show'); }, 3200);
      }
    } catch (_) {}
  }
  setInterval(function () { updatePill(); tickMidrunEvents(); tickBossBeamTelegraph(); tickTideCountdownBar(); tickBossLootSweep(); tickFinal60sSprint(); }, 250);


  // M424-C2: Boss <=50% phase-shift 0.3s warm-gold micro-pulse + top callout (eco/mute auto-converged)
  let bossPhaseShiftEl = null;
  let bossPhaseShiftTimer = null;
  let lastPhaseShiftBossKey = '';
  let phaseShiftCueUntil = 0;
  function ensureBossPhaseShiftEl() {
    if (bossPhaseShiftEl) return bossPhaseShiftEl;
    try {
      const stEl = document.createElement('style');
      stEl.id = 'svBossPhaseShiftStyle';
      stEl.textContent = '@keyframes svBossPhasePulseAnim{0%{opacity:0;}30%{opacity:0.85;}100%{opacity:0;}}#svBossPhaseShiftPulse{position:fixed;inset:0;pointer-events:none;z-index:92;opacity:0;box-shadow:inset 0 0 54px 12px rgba(251,191,36,0.48);}#svBossPhaseShiftPulse.active{animation:svBossPhasePulseAnim 0.3s ease-out forwards;}';
      document.head.appendChild(stEl);
      bossPhaseShiftEl = document.createElement('div');
      bossPhaseShiftEl.id = 'svBossPhaseShiftPulse';
      document.body.appendChild(bossPhaseShiftEl);
    } catch (_) {}
    return bossPhaseShiftEl;
  }
  function triggerBossPhaseShiftCue() {
    try {
      const st = getState();
      phaseShiftCueUntil = Date.now() + 2200;
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = '⚡ 首领二阶段狂暴 · 注意弹幕变阵！';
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
  setInterval(function () {
    try {
      const st = getState();
      if (!st || st.mode !== 'play' || !Array.isArray(st.enemies)) return;
      for (let i = 0; i < st.enemies.length; i++) {
        const e = st.enemies[i];
        if (!e || e.dead || !e.isBoss || !(Number(e.maxHp) > 0)) continue;
        const ratio = Number(e.hp) / Number(e.maxHp);
        const key = String(e.id || e.name || 'boss') + '_' + Math.round(Number(e.maxHp));
        if (ratio <= 0.5 && ratio > 0.12 && lastPhaseShiftBossKey !== key) {
          lastPhaseShiftBossKey = key;
          triggerBossPhaseShiftCue();
        }
      }
    } catch (_) {}
  }, 500);


  // M430-C1: Boss 3s arrival countdown pill + low-freq tick (eco/mute auto-converged)
  let lastBoss3sTickSec = -1;
  function triggerBoss3sArrivalCue(secLeft) {
    try {
      const s = Math.max(1, Math.min(3, Math.round(Number(secLeft) || 3)));
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = `⚠️ 首领降临倒计时 ${s}s · 准备迎战！`;
        pill.classList.add('show');
      }
      if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBoss3sCountdownTick === 'function') {
        window.__svAudioFeedback.playBoss3sCountdownTick(s);
      }
      return true;
    } catch (_) { return false; }
  }
  setInterval(function () {
    try {
      const st = getState();
      if (!st || st.mode !== 'play') return;
      const eta = Number(pill && pill.getAttribute('data-boss-eta-sec'));
      if (eta >= 1 && eta <= 3 && eta !== lastBoss3sTickSec) {
        lastBoss3sTickSec = eta;
        triggerBoss3sArrivalCue(eta);
      } else if (eta > 5 || eta <= 0) {
        lastBoss3sTickSec = -1;
      }
    } catch (_) {}
  }, 350);

  // M436-C1: 15-minute endgame elite tide 10s warning reusing top pill (zero new modal)
  let lastEndgame15mWarnSec = -1;
  function triggerEndgame15mWarnCue(secLeft) {
    try {
      const s = Math.max(1, Math.min(10, Math.round(Number(secLeft) || 10)));
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = `🚨 15分终局精英潮倒计时 ${s}s · 全力集火破局！`;
        pill.classList.add('show', 'rage');
        pill.setAttribute('data-endgame-15m-warn', String(s));
      }
      if ((s === 10 || s <= 3) && window.__svAudioFeedback && typeof window.__svAudioFeedback.playBoss3sCountdownTick === 'function') {
        window.__svAudioFeedback.playBoss3sCountdownTick(Math.min(3, s));
      }
      return true;
    } catch (_) { return false; }
  }
  setInterval(function () {
    try {
      const st = getState();
      if (!st || st.mode !== 'play') { lastEndgame15mWarnSec = -1; return; }
      const sec = Math.floor(Number(st.time) || 0);
      if (sec >= 890 && sec < 900) {
        const left = 900 - sec;
        if (left !== lastEndgame15mWarnSec) {
          lastEndgame15mWarnSec = left;
          triggerEndgame15mWarnCue(left);
        }
      } else if (sec < 885 || sec >= 905) {
        lastEndgame15mWarnSec = -1;
        if (pill && pill.hasAttribute('data-endgame-15m-warn')) pill.removeAttribute('data-endgame-15m-warn');
      }
    } catch (_) {}
  }, 400);

  // M442-C1: Boss <=25% HP execute push callout + 0.25s crimson-gold pulse border (eco auto-converged)
  let boss25EdgeEl = null;
  let boss25EdgeTimer = null;
  let lastBoss25Key = '';
  function triggerBoss25ExecutePush() {
    try {
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = '🔥 首领斩杀区 (<25%) · 火力全开强攻！';
        pill.classList.add('show', 'execute');
      }
      if (st && st.ecoMode) return true;
      if (!boss25EdgeEl && document.body) {
        const stEl = document.createElement('style');
        stEl.textContent = '#svBoss25EdgePulse{position:fixed;inset:0;pointer-events:none;z-index:106;opacity:0;box-shadow:inset 0 0 42px 8px rgba(244,63,94,0.55),inset 0 0 18px 3px rgba(250,204,21,0.65);transition:opacity 0.12s ease;}#svBoss25EdgePulse.active{opacity:1;}';
        document.head.appendChild(stEl);
        boss25EdgeEl = document.createElement('div');
        boss25EdgeEl.id = 'svBoss25EdgePulse';
        boss25EdgeEl.setAttribute('aria-hidden', 'true');
        document.body.appendChild(boss25EdgeEl);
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
  setInterval(function () {
    try {
      const st = getState();
      if (!st || st.mode !== 'play' || !Array.isArray(st.enemies)) return;
      for (let i = 0; i < st.enemies.length; i++) {
        const e = st.enemies[i];
        if (!e || e.dead || !e.isBoss || !(Number(e.maxHp) > 0)) continue;
        const ratio = Number(e.hp) / Number(e.maxHp);
        const key = String(e.id || e.name || 'boss') + '_25_' + Math.round(Number(e.maxHp));
        if (ratio <= 0.25 && ratio > 0.10 && lastBoss25Key !== key) {
          lastBoss25Key = key;
          triggerBoss25ExecutePush();
        }
      }
    } catch (_) {}
  }, 500);

  // M445-C2: 10-minute mid-run Boss 5s countdown warning reusing top pill (zero new modal)
  let lastBoss10mWarnSec = -1;
  function triggerBoss10mPre5sCue(secLeft) {
    try {
      const s = Math.max(1, Math.min(5, Math.round(Number(secLeft) || 5)));
      const st = getState();
      if (pill && (!st || st.mode === 'play')) {
        pill.textContent = `⚠️ 10分中期首领战倒计时 ${s}s · 调整站位迎战！`;
        pill.classList.add('show');
        pill.setAttribute('data-boss-10m-warn', String(s));
      }
      if ((s === 5 || s <= 3) && window.__svAudioFeedback && typeof window.__svAudioFeedback.playBoss3sCountdownTick === 'function') {
        window.__svAudioFeedback.playBoss3sCountdownTick(Math.min(3, s));
      }
      return true;
    } catch (_) { return false; }
  }
  setInterval(function () {
    try {
      const st = getState();
      if (!st || st.mode !== 'play') { lastBoss10mWarnSec = -1; return; }
      const sec = Math.floor(Number(st.time) || 0);
      if (sec >= 595 && sec < 600) {
        const left = 600 - sec;
        if (left !== lastBoss10mWarnSec) {
          lastBoss10mWarnSec = left;
          triggerBoss10mPre5sCue(left);
        }
      } else if (sec < 590 || sec >= 605) {
        lastBoss10mWarnSec = -1;
        if (pill && pill.hasAttribute('data-boss-10m-warn')) pill.removeAttribute('data-boss-10m-warn');
      }
    } catch (_) {}
  }, 400);

  window.__svBossPacing = {
    ready: true,
    bossDefeatedCue: true,
    bossHalfHpCue: true,
    bossLootCountCue: true,
    bossUrgentPulseReady: true,
    bossPreRageCueReady: true,
    bossRageClarityCueReady: true,
    bossVictoryWaveReady: true,
    bossExecuteCueReady: true,
    bossVictoryGearCountReady: true,
    bossExecuteHpPctReady: true,
    bossPreExecuteCueReady: true,
    bossPillClassMutexReady: true,
    bossApproachingSmoothReady: true,
    bossLowHpExecuteBorderReady: true,
    bossApproachPctReady: true,
    bossVictoryLootPulseReady: true,
    bossRageClarityIconReady: true,
    bossPreExecPulseReady: true,
    bossRageWarningBadgeReady: true,
    bossVictoryClearTagReady: true,
    bossWarmupExecCueReady: true,
    bossApproachUrgentGlowReady: true,
    bossVictorySmoothFadeReady: true,
    bossImminentPulseReady: true,
    bossEnrageCueReady: true,
    bossVictoryLootTimerReady: true,
    bossExtremeExecCueReady: true,
    bossNinetyPrepCueReady: true,
    bossHalfHpRageCueReady: true,
    bossEightyAlertCueReady: true,
    bossVictoryLastSecCueReady: true,
    bossPreSpawnTenSecCueReady: true,
    bossExtremeExecSteadyCueReady: true,
    bossHalfHpPushCueReady: true,
    bossExecuteWindowCueReady: true,
    midrunRiskEventsReady: true,
    beaconArrowAndTutGuardReady: true,
    bossPhasePreviewReady: true,
    portraitMidrunPillSafeWidthReady: true,
    eliteSurgeBountyReady: true,
    bossStaggerWindowReady: true,
    miniBossTelegraphReady: true,
    endgameBeaconReady: true,
    threePhaseWaveAndBountyReady: true,
    bossRageShiftAndCountdownReady: true,
    eliteChestPillarReady: true,
    bossBeamTelegraphReady: true,
    tideCountdownBarReady: true,
    bossLootSweepBarReady: true,
    topBannerMutexReady: true,
    boss20GoldExecutePulseReady: true,
    bossNoHitFlawlessCueReady: true,
    preTide5m10mWarnReady: true,
    boss10FinalPulseReady: true,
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
    bossFiveSecArrivalCueReady: true,
    bossOverdriveExecuteCueReady: true,
    bossPillOverflowGuardReady: true,
    bossThreeSecImminentCueReady: true,
    bossExecuteClarityCueReady: true,
    bossRageDualFusedClashCueReady: true,
    bossLowHpDodgeCueReady: true,
    bossVictoryRelicPickupCueReady: true,
    bossRageDashReadyCueReady: true,
    bossImminentWarnReady: true, victoryLootCueReady: true, rageClaritySyncReady: true, bossPhaseAttrReady: true, bossLootWindowCueReady: true, bossHpPctAttrReady: true, bossEtaSecAttrReady: true, bossPillHudSafeTopReady: true, bossStateAttrReady: true, bossExecuteAttrReady: true, bossProgressPctAttrReady: true, bossPhaseShiftCueReady: true, boss3sArrivalCountdownReady: true, triggerTestBoss3sArrival: function () { return triggerBoss3sArrivalCue(3); }, endgame15mWarnReady: true, triggerTestEndgame15mWarn: function () { return triggerEndgame15mWarnCue(10); }, boss25ExecutePushReady: true, triggerTestBoss25ExecutePush: triggerBoss25ExecutePush, boss10mPre5sWarnReady: true, triggerTestBoss10mPre5sWarn: function () { return triggerBoss10mPre5sCue(5); }, triggerTestBossPhaseShift: triggerBossPhaseShiftCue,
    final60sSprintCueReady: true,
    triggerTestFinal60sSprint: function () {
      if (pill && !pill.classList.contains('rage') && !pill.classList.contains('execute')) {
        pill.classList.add('show');
        pill.textContent = '⏱ 终局60秒冲刺！稳住走位迎接最终通关';
        return true;
      }
      return false;
    },
    landscapeToastGuardReady: true,
    updatePill,
    triggerVictoryCue() {
      victoryUntil = Date.now() + 3200;
      updatePill();
    },
    triggerRageCue() {
      rageUntil = Date.now() + 2200;
      updatePill();
    },
    isVisible() { return pill.classList.contains('show'); },
  };
})();
