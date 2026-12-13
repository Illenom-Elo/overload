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
    #svBossPacingPill.execute { background: rgba(58, 12, 22, 0.94); border-color: #fbbf24; color: #fef08a; box-shadow: 0 4px 18px rgba(244, 63, 94, 0.42); }
    #svBossPacingPill.show { display: inline-flex; }
  `;
  document.head.appendChild(style);

  const pill = document.createElement('div');
  pill.id = 'svBossPacingPill';
  document.body.appendChild(pill);
  const victoryWave = document.createElement('div');
  victoryWave.id = 'svBossVictoryWave';
  document.body.appendChild(victoryWave);

  let prevBossDefeated = false;
  let victoryUntil = 0;
  let rageUntil = 0;
  let lastBossRef = null;
  let rageTriggeredForBoss = false;
  let executeUntil = 0;
  let executeTriggeredForBoss = false;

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
    const tutRect = tut && tut.offsetWidth > 0 ? tut.getBoundingClientRect() : null;
    const tutAtTop = Boolean(tutRect && tutRect.bottom > 40 && tutRect.top < window.innerHeight * 0.45);
    const baseTop = tutAtTop ? Math.round(tutRect.bottom + 8) : 52;
    pill.style.top = baseTop + 'px';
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
      }
      if (boss && !boss.dead && boss.maxHp > 0 && (boss.hp / boss.maxHp) <= 0.5 && !rageTriggeredForBoss) {
        rageTriggeredForBoss = true;
        rageUntil = Date.now() + 2200;
      }
      if (boss && !boss.dead && boss.maxHp > 0 && (boss.hp / boss.maxHp) <= 0.25 && !executeTriggeredForBoss) {
        executeTriggeredForBoss = true;
        executeUntil = Date.now() + 2200;
      }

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
        pill.classList.add('rage', 'rage-warn');
        const clarityOn = Boolean(st.settings && st.settings.tacticalClarity);
        pill.classList.toggle('rage-clarity', clarityOn);
        const dashReadyCue = (st.player && Number(st.player.dashCd || 0) <= 0) ? ' · 💨冲刺就绪' : '';
        pill.textContent = (clarityOn ? '⚠ 狂暴加速 · 护眼提亮已护航' : '⚠ 狂暴加速 · 弹幕提速（可点清晰提亮）') + dashReadyCue;
        positionBelowTutorial();
        pill.classList.add('show');
        return;
      }

      if (now < executeUntil) {
        pill.classList.remove('victory', 'loot-pulse', 'fade-out', 'rage', 'rage-clarity', 'prerage', 'preexecute', 'urgent', 'imminent', 'approaching');
        pill.classList.add('execute');
        const isExtremeExec = Boolean(boss && !boss.dead && boss.maxHp > 0 && (boss.hp / boss.maxHp) <= 0.20);
        pill.classList.toggle('lowhp-border', isExtremeExec);
        const execPct = (boss && !boss.dead && boss.maxHp > 0) ? Math.max(1, Math.round((boss.hp / boss.maxHp) * 100)) : 25;
        const clarityExecCue = (execPct <= 15 && document.body && document.body.classList.contains('sv-clarity-on')) ? ' · 👁清晰集火' : '';
        pill.textContent = (isExtremeExec ? `⚡极限斩杀 · BOSS (${execPct}%)！全力集火 · ⚡稳住走位` : `☠ BOSS 斩杀线 (${execPct}%)！全力集火`) + clarityExecCue;
        positionBelowTutorial();
        pill.classList.add('show');
        return;
      }

      pill.classList.remove('victory', 'loot-pulse', 'fade-out', 'rage', 'rage-clarity', 'prerage', 'preexecute', 'execute', 'approaching', 'lowhp-border');
      if (st.bossSpawned) {
        if (boss && !boss.dead && boss.maxHp > 0) {
          const hpRatio = boss.hp / boss.maxHp;
          if (hpRatio > 0.50 && hpRatio <= 0.62) {
            pill.classList.add('prerage');
            pill.classList.remove('urgent', 'imminent', 'approach-glow');
            pill.textContent = '⚡ BOSS 临近半血转阶段 · 留好冲刺';
            positionBelowTutorial();
            pill.classList.add('show');
            return;
          }
          if (hpRatio > 0.35 && hpRatio <= 0.50) {
            pill.classList.add('rage', 'rage-warn');
            pill.classList.remove('urgent', 'imminent', 'approach-glow');
            const halfPct = Math.max(1, Math.round(hpRatio * 100));
            const dualFusedClash = (Array.isArray(st.activeCombos) && st.activeCombos.length >= 2) ? ' · ⚡超武对轰' : '';
            pill.textContent = `🔥Boss狂暴半血 (${halfPct}%) · 注意弹幕提速 · 🔥半血强攻` + dualFusedClash;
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
          if (hpRatio <= 0.25) {
            pill.classList.add('execute', 'lowhp-border');
            pill.classList.remove('urgent', 'imminent', 'approach-glow');
            const exPct = Math.max(1, Math.round(hpRatio * 100));
            const odActive = Boolean(window.__svGraze && typeof window.__svGraze.getStats === 'function' && Number(window.__svGraze.getStats().overdriveLeft) > 0);
            const odExecTag = (hpRatio < 0.15 && odActive) ? ' · ⚡超载斩杀' : '';
            pill.textContent = (hpRatio <= 0.20
              ? `⚡极限斩杀 · BOSS (${exPct}%)！全力集火 · ⚡斩杀冲刺`
              : `⚡斩杀窗口 · BOSS (${exPct}%) · ⚡斩杀冲刺`) + odExecTag;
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
        pill.classList.toggle('imminent', imminent);
        const remainSec = goal > prog ? (goal - prog) : 0;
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
        pill.classList.add('approaching');
        pill.textContent = `⏳ BOSS 蓄势中 · ${pct}%`;
        positionBelowTutorial();
        pill.classList.add('show');
      } else {
        pill.classList.remove('urgent', 'imminent', 'approach-glow', 'approaching', 'show');
      }
    } catch (_) {}
  }

  setInterval(updatePill, 250);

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
    bossFiveSecArrivalCueReady: true,
    bossOverdriveExecuteCueReady: true,
    bossPillOverflowGuardReady: true,
    bossThreeSecImminentCueReady: true,
    bossExecuteClarityCueReady: true,
    bossRageDualFusedClashCueReady: true,
    bossLowHpDodgeCueReady: true,
    bossVictoryRelicPickupCueReady: true,
    bossRageDashReadyCueReady: true,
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
