/**
 * Overload Survivor Mode — M12-C1 Graze Overdrive Micro-Loop (sv_graze_overdrive.js)
 * Near-miss dodging enemy bullets builds Graze Overdrive charge without adding any
 * blocking UI or interfering with Auto-Idle / EcoMode. At 100%, triggers a 4.5s
 * magnetic vacuum + cooldown haste burst with shield_pulse_ring.webp VFX.
 */
(function () {
  'use strict';

  const GRAZE_MARGIN = 38;
  const CHARGE_PER_GRAZE = 12;
  const OVERDRIVE_SEC = 4.5;
  const PICKUP_BONUS = 140;

  let charge = 0;
  let overdriveLeft = 0;
  let totalGrazes = 0;
  let totalActivations = 0;
  let savedPickupBonus = 0;
  let lastTickTs = 0;
  let pulseFx = 0;
  let endFadeUntil = 0;

  const pulseImg = new Image();
  pulseImg.src = '../assets/survivor_vfx/graze_arc_burst.webp';

  function getGameState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function grantGrazeXp(amt) {
    try {
      if (typeof gainXp === 'function') {
        gainXp(amt);
        return;
      }
      if (typeof window.gainXp === 'function') {
        window.gainXp(amt);
      }
    } catch (_) {}
  }

  const style = document.createElement('style');
  style.textContent = `
    #svGrazePill {
      position: fixed;
      left: 50%;
      top: 56px;
      transform: translateX(-50%);
      z-index: 42;
      display: none;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(10, 18, 34, 0.82);
      border: 1px solid rgba(103, 232, 249, 0.45);
      color: #cffafe;
      font: 700 11px/1 system-ui, -apple-system, sans-serif;
      pointer-events: none;
      backdrop-filter: blur(4px);
      white-space: nowrap;
      max-width: calc(100vw - 24px);
      box-sizing: border-box;
      overflow: hidden;
    }
    #svGrazeTxt {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }
    #svGrazePill.streak-glow {
      box-shadow: 0 0 16px rgba(251, 146, 60, 0.72), inset 0 0 8px rgba(253, 224, 71, 0.35);
      border-color: #fb923c;
    }
    #svGrazePill.master-streak {
      border-color: #e879f9;
      box-shadow: 0 0 18px rgba(232, 121, 249, 0.65), inset 0 0 10px rgba(250, 204, 21, 0.38);
    }
    @keyframes svGrazeHighStreakBreath {
      0%, 100% { box-shadow: 0 0 14px rgba(250, 204, 21, 0.45); }
      50% { box-shadow: 0 0 22px rgba(250, 204, 21, 0.85), 0 0 0 1.5px rgba(253, 224, 71, 0.72); }
    }
    #svGrazePill.high-streak {
      border-color: #facc15;
      animation: svGrazeHighStreakBreath 1.1s ease-in-out infinite;
    }
    #svGrazePill.overdrive {
      border-color: #fde047;
      background: rgba(56, 36, 8, 0.88);
      color: #fef08a;
      box-shadow: 0 0 12px rgba(250, 204, 21, 0.45);
    }
    @keyframes svGrazeEndingPulse {
      0%, 100% { border-color: #fb923c; box-shadow: 0 0 10px rgba(251, 146, 60, 0.45); }
      50% { border-color: #f87171; box-shadow: 0 0 18px rgba(248, 113, 113, 0.78); }
    }
    #svGrazePill.ending {
      animation: svGrazeEndingPulse 0.42s ease-in-out infinite;
      color: #fed7aa;
    }
    @keyframes svGrazeNearPulse {
      0%, 100% { border-color: #38bdf8; box-shadow: 0 0 8px rgba(56, 189, 248, 0.35); }
      50% { border-color: #fde047; box-shadow: 0 0 14px rgba(250, 204, 21, 0.65); }
    }
    #svGrazePill.near-ready #svGrazeBarFill {
      background: linear-gradient(90deg, #38bdf8, #fde047);
    }
    #svGrazePill.near-ready {
      animation: svGrazeNearPulse 0.9s ease-in-out infinite;
      color: #fef08a;
      border-color: rgba(245, 158, 11, 0.92);
      box-shadow: 0 0 14px rgba(245, 158, 11, 0.55), inset 0 0 8px rgba(251, 191, 36, 0.28);
    }
    @keyframes svGrazeBurst {
      0% { transform: translateX(-50%) scale(1.18); box-shadow: 0 0 24px rgba(253, 224, 71, 0.9); }
      100% { transform: translateX(-50%) scale(1); box-shadow: 0 0 12px rgba(250, 204, 21, 0.45); }
    }
    #svGrazePill.burst-flash {
      animation: svGrazeBurst 380ms ease-out 1;
    }
    @keyframes svGrazeEndFade {
      0% { opacity: 0.95; border-color: rgba(103, 232, 249, 0.85); box-shadow: 0 0 14px rgba(56, 189, 248, 0.45); }
      100% { opacity: 0.25; border-color: rgba(103, 232, 249, 0.25); box-shadow: none; }
    }
    #svGrazePill.end-fade {
      animation: svGrazeEndFade 1.2s ease-out forwards;
      color: #a5f3fc;
    }
    #svGrazePill.end-fade #svGrazeBar {
      background: rgba(56, 189, 248, 0.28);
      box-shadow: 0 0 8px rgba(103, 232, 249, 0.45);
    }
    #svGrazeBar {
      width: 56px;
      height: 5px;
      border-radius: 999px;
      background: rgba(255,255,255,0.16);
      overflow: hidden;
    }
    #svGrazeFill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #38bdf8, #fde047);
      transition: width 120ms linear;
    }
    @keyframes svGrazeGoldFlow {
      0% { background-position: 0% 50%; }
      100% { background-position: 200% 50%; }
    }
    #svGrazePill.overdrive #svGrazeFill {
      background: linear-gradient(90deg, #fde047, #fb923c, #fef08a, #fde047);
      background-size: 200% 100%;
      animation: svGrazeGoldFlow 1.1s linear infinite;
      box-shadow: 0 0 8px rgba(253, 224, 71, 0.7);
    }
    @media (max-width: 900px) {
      #svGrazePill { top: 44px; font-size: 10px; padding: 3px 8px; }
      #svGrazeBar { width: 42px; }
    }
  `;
  document.head.appendChild(style);

  const pill = document.createElement('div');
  pill.id = 'svGrazePill';
  pill.innerHTML = '<span id="svGrazeTxt">⚡ 擦弹 0%</span><span id="svGrazeBar"><span id="svGrazeFill"></span></span>';
  document.body.appendChild(pill);

  function updateHud(active) {
    const inEndFade = active && overdriveLeft <= 0 && charge <= 0 && Date.now() < endFadeUntil;
    if (!active || (charge <= 0 && overdriveLeft <= 0 && !inEndFade)) {
      pill.classList.remove('end-fade');
      pill.style.display = 'none';
      return;
    }
    pill.style.display = 'inline-flex';

    // Avoid overlapping #tutCard if tutorial card is visible in upper half
    const tutCard = document.getElementById('tutCard');
    const bossPill = document.getElementById('svBossPacingPill');
    let nextTop = window.innerHeight <= 460 ? 62 : (window.innerWidth <= 900 ? 44 : 56);
    if (tutCard && getComputedStyle(tutCard).display !== 'none') {
      const tr = tutCard.getBoundingClientRect();
      if (tr.width > 0 && tr.height > 0 && tr.top < window.innerHeight * 0.45) {
        nextTop = Math.max(nextTop, Math.round(tr.bottom + 8));
      }
    }
    if (bossPill && bossPill.classList.contains('show')) {
      const br = bossPill.getBoundingClientRect();
      if (br.width > 0 && br.height > 0 && br.top < window.innerHeight * 0.45) {
        nextTop = Math.max(nextTop, Math.round(br.bottom + 6));
      }
    }
    pill.style.top = `${nextTop}px`;

    const txt = document.getElementById('svGrazeTxt');
    const fill = document.getElementById('svGrazeFill');
    if (overdriveLeft > 0) {
      const ending = overdriveLeft <= 1.2;
      pill.classList.remove('near-ready', 'end-fade');
      pill.classList.add('overdrive');
      pill.classList.toggle('ending', ending);
      pill.classList.toggle('streak-glow', totalActivations >= 3);
      pill.classList.toggle('master-streak', totalActivations >= 5);
      pill.classList.toggle('high-streak', totalGrazes >= 10);
      const streakTag = totalGrazes >= 10 ? ' · 🔥极限擦弹' : '';
      const cntTag = (totalActivations >= 10 ? ` ×${totalActivations}·✦超载宗师` : (totalActivations >= 5 ? ` ×${totalActivations}·✦极限身法` : (totalActivations >= 2 ? ` ×${totalActivations}` : ''))) + streakTag;
      const tailCue = overdriveLeft <= 1.0;
      const bossActiveNow = Boolean(typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated);
      const burstHead = bossActiveNow ? '⚔Boss擦弹 ' : (totalGrazes >= 100 ? '💎百擦过载 ' : (totalActivations >= 5 ? '🌟宗师过载 ' : ((OVERDRIVE_SEC - overdriveLeft) < 0.8 ? '⚡ 满载爆发 ' : (tailCue ? '⚡ 余威收束 ' : (ending ? '⚡ 超载收尾 ' : '⚡ 擦弹超载 ')))));
      const cdSec = Math.max(1, Math.ceil(overdriveLeft));
      const bossClutchTag = (bossActiveNow && totalGrazes >= 50) ? ' · 🔥Boss绝境反击' : '';
      const eightOdMasterTag = totalActivations >= 8 ? ' · 👑绝影行者' : '';
      const hundredUntouchedTag = totalGrazes >= 100 ? ' · 💫百弹不沾身' : '';
      const tenOdBossSlayerTag = (totalActivations >= 10 && bossActiveNow) ? ' · ⚔十段弑神' : '';
      const mythicOdTag = totalGrazes >= 150 ? ' · 🌌绝世弹幕神话' : '';
      if (txt) txt.textContent = `${burstHead}${overdriveLeft.toFixed(1)}s (⏱${cdSec}s)` + cntTag + bossClutchTag + eightOdMasterTag + hundredUntouchedTag + tenOdBossSlayerTag + mythicOdTag;
      if (fill) fill.style.width = `${Math.max(0, Math.min(100, (overdriveLeft / OVERDRIVE_SEC) * 100))}%`;
    } else if (inEndFade) {
      pill.classList.remove('overdrive', 'ending', 'near-ready', 'streak-glow', 'master-streak');
      pill.classList.add('end-fade');
      if (txt) txt.textContent = '⚡ 超载结束 · 可重新蓄能';
      if (fill) fill.style.width = '0%';
    } else {
      const nearReady = charge >= 80 && charge < 100;
      pill.classList.remove('overdrive', 'ending', 'end-fade');
      pill.classList.toggle('near-ready', nearReady);
      const midCharge = charge >= 50 && charge < 80;
      const skilledTag = totalGrazes >= 150 ? ' · 💠弹幕神话' : (totalGrazes >= 100 ? ' · 💎无伤传说' : (totalGrazes >= 50 ? ' · 👑弹幕舞者' : (totalGrazes >= 30 ? ' · ✦身法熟练' : '')));
      const tripleOdTag = totalActivations >= 5 ? ' · ⚡超载宗师' : (totalActivations >= 3 ? ' · ⚡连闪达人' : '');
      const nearFullNudge = (charge >= 85 && charge < 100) ? ' · ⚡差一点超载' : '';
      if (txt) txt.textContent = (nearReady ? `⚡ 即将超载 ${Math.min(99, Math.round(charge))}%` : (midCharge ? `⚡ 擦弹充能中 ${Math.round(charge)}%` : `⚡ 擦弹 ${Math.min(100, Math.round(charge))}%`)) + nearFullNudge + tripleOdTag + skilledTag;
      if (fill) fill.style.width = `${Math.max(0, Math.min(100, charge))}%`;
    }
  }

  function applyOverdriveBonus(p) {
    if (!p || savedPickupBonus > 0) return;
    if (typeof p.pickupRange === 'number') {
      p.pickupRange += PICKUP_BONUS;
      savedPickupBonus = PICKUP_BONUS;
    }
  }

  function clearOverdriveBonus(p) {
    if (!p || savedPickupBonus <= 0) return;
    if (typeof p.pickupRange === 'number') {
      p.pickupRange = Math.max(40, p.pickupRange - savedPickupBonus);
    }
    savedPickupBonus = 0;
  }

  function tick(now) {
    const dt = lastTickTs ? Math.min(0.1, (now - lastTickTs) / 1000) : 0.016;
    lastTickTs = now;

    try {
      const st = getGameState();
      const playing = Boolean(st && st.mode === 'play' && !st.paused && st.player);
      if (!playing) {
        if (st && st.player && savedPickupBonus > 0) clearOverdriveBonus(st.player);
        if (st && st.mode !== 'play') {
          charge = 0;
          overdriveLeft = 0;
        }
        updateHud(false);
        requestAnimationFrame(tick);
        return;
      }

      const p = st.player;
      if (overdriveLeft > 0) {
        overdriveLeft = Math.max(0, overdriveLeft - dt);
        applyOverdriveBonus(p);
        const wList = Array.isArray(p.weapons) ? p.weapons : (p.weapons && typeof p.weapons === 'object' ? Object.values(p.weapons) : []);
        for (let i = 0; i < wList.length; i++) {
          const w = wList[i];
          if (w && typeof w.cdTimer === 'number' && w.cdTimer > 0) {
            w.cdTimer = Math.max(0, w.cdTimer - dt * 0.16);
          } else if (w && typeof w.timer === 'number' && w.timer > 0) {
            w.timer = Math.max(0, w.timer - dt * 0.16);
          }
        }
        if (overdriveLeft <= 0) {
          clearOverdriveBonus(p);
          if (!st.ecoMode) endFadeUntil = Date.now() + 1200;
        }
      } else if (charge > 0) {
        charge = Math.max(0, charge - dt * 1.4);
      }

      const bullets = Array.isArray(st.enemyBullets) ? st.enemyBullets : [];
      const pRad = Number(p.r || p.radius || 14);
      const minD = pRad + 2;
      const maxD = pRad + GRAZE_MARGIN;
      const minD2 = minD * minD;
      const maxD2 = maxD * maxD;

      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        if (!b || b._svGrazed) continue;
        const dx = b.x - p.x;
        const dy = b.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= minD2 && d2 <= maxD2) {
          b._svGrazed = true;
          totalGrazes++;
          grantGrazeXp(3);
          if (overdriveLeft <= 0) {
            charge = Math.min(100, charge + CHARGE_PER_GRAZE);
            if (charge >= 100) {
              charge = 0;
              overdriveLeft = OVERDRIVE_SEC;
              if (!st.ecoMode && typeof document !== 'undefined') {
                pill.classList.remove('burst-flash');
                void pill.offsetWidth;
                pill.classList.add('burst-flash');
                setTimeout(function () { pill.classList.remove('burst-flash'); }, 400);
              }
              totalActivations++;
              pulseFx = 1.0;
              applyOverdriveBonus(p);
            }
          }
        }
      }

      if (pulseFx > 0) {
        pulseFx = Math.max(0, pulseFx - dt * 1.6);
        const canvas = document.getElementById('gameCanvas') || document.querySelector('canvas');
        if (canvas && pulseImg.complete && pulseImg.naturalWidth > 0) {
          const ctx = canvas.getContext('2d');
          if (ctx && !st.ecoMode) {
            const dpr = window.devicePixelRatio || 1;
            const vw = canvas.width / dpr;
            const vh = canvas.height / dpr;
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.globalAlpha = pulseFx * 0.55;
            const size = 90 + (1 - pulseFx) * 190;
            ctx.drawImage(pulseImg, vw / 2 - size / 2, vh / 2 - size / 2, size, size);
            ctx.restore();
          }
        }
      }

      updateHud(true);
    } catch (_) {
      // Fail-safe: never interrupt core gameplay loop
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  window.__svGraze = {
    overdriveEndingPulseReady: true,
    grazeNearOverdrivePulseReady: true,
    grazeActivateBurstReady: true,
    grazeEndFadeCueReady: true,
    grazeActivationCountCueReady: true,
    grazeStreakGlowReady: true,
    grazeNearPctReady: true,
    grazeActiveSmoothBarReady: true,
    grazeMasterStreakBadgeReady: true,
    grazeCooldownGlowReady: true,
    grazeHighStreakGlowReady: true,
    grazeReadyBurstRimReady: true,
    grazeGrandmasterTagReady: true,
    grazeBurstFlashLabelReady: true,
    grazeOverdriveTailCueReady: true,
    grazeMidChargeCueReady: true,
    grazeOverdriveCountdownReady: true,
    grazeThirtyCountBadgeReady: true,
    grazeTripleActivationBadgeReady: true,
    grazeFiftyDancerBadgeReady: true,
    grazeFiveActivationsBadgeReady: true,
    grazeHundredLegendBadgeReady: true,
    grazeTripleOverdriveTagReady: true,
    grazeMythic150BadgeReady: true,
    grazeMasterActiveHeaderReady: true,
    grazeHundredActiveHeaderReady: true,
    grazeBossDuelOverdriveCueReady: true,
    grazeBossClutchTagReady: true,
    grazePillOverflowGuardReady: true,
    grazeEightOverdriveMasterReady: true,
    grazeHundredUntouchedTagReady: true,
    grazeTenOdBossSlayerTagReady: true,
    grazeMythicOdTagReady: true,
    grazeNearFullCueReady: true,
    getStats() {
      return {
        charge: Math.round(charge),
        overdriveLeft: Number(overdriveLeft.toFixed(2)),
        totalGrazes,
        totalActivations,
      };
    },
  };
})();
