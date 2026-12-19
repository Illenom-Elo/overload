/**
 * Overload Survivor Mode — M12-C1 Graze Overdrive Micro-Loop (sv_graze_overdrive.js)
 * Near-miss dodging enemy bullets builds Graze Overdrive charge without adding any
 * blocking UI or interfering with Auto-Idle / EcoMode. At 100%, triggers a 4.5s
 * magnetic vacuum + cooldown haste burst with shield_pulse_ring.webp VFX.
 */
(function () {
  'use strict';
  // R369 BP-R369-4 [红队·减法]: Connected-node DOM cache for graze overdrive hot-path lookups
  const _goElCache = Object.create(null);
  function _goGetEl(id) {
    const c = _goElCache[id];
    if (c && c.isConnected) return c;
    const el = document.getElementById(id);
    if (el && el.isConnected) _goElCache[id] = el;
    return el;
  }
  let _goCanvasC = null;
  function _goGetCanvas() { return (_goCanvasC && _goCanvasC.isConnected) ? _goCanvasC : (_goCanvasC = _goGetEl('gameCanvas') || document.querySelector('canvas')); }
  // M719 [红队·减法]: Fold module dynamic <style> into shared #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = _goGetEl('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent += '\n' + css;
  }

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
  let afterimageRingStart = 0;
  let grazeSidePulseStart = 0;
  let grazeChainCount = 0;
  let bestGrazeChain = 0;
  let lastGrazeChainTs = 0;
  let lastGrazeHp = -1;
  let endFadeUntil = 0;

  const pulseImg = new Image();
  pulseImg.src = '../assets/survivor_vfx/graze_arc_burst.webp';
  const pulseFlipImg = new Image();
  pulseFlipImg.src = '../assets/survivor_vfx/graze_arc_flipbook.webp';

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

  _svCss(`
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
      0% { transform: translateX(-50%) scale(1.2); box-shadow: 0 0 28px rgba(253, 224, 71, 0.95), 0 0 12px rgba(56, 189, 248, 0.85); }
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
    body:has(.overlay.show) #svGrazePill,
    body:has(#buildModal.show) #svGrazePill {
      display: none !important;
    }
    @media (max-width: 900px) {
      #svGrazePill { top: 64px; font-size: 10px; padding: 3px 8px; }
      #svGrazeBar { width: 42px; }
    }
    @media (max-width: 600px) {
      #svGrazePill { top: 96px; }
    }
  `);

  const pill = document.createElement('div');
  pill.id = 'svGrazePill';
  pill.innerHTML = '<span id="svGrazeTxt">⚡ 擦弹 0%</span><span id="svGrazeBar"><span id="svGrazeFill"></span></span>';
  document.body.appendChild(pill);

  function updateHud(active) {
    const inEndFade = active && overdriveLeft <= 0 && charge <= 0 && Date.now() < endFadeUntil;
    if (!active || document.querySelector('.overlay.show, #buildModal.show') || (charge <= 0 && overdriveLeft <= 0 && !inEndFade)) {
      pill.classList.remove('end-fade');
      pill.style.display = 'none';
      return;
    }
    pill.style.display = 'inline-flex';

    // Avoid overlapping top HUD row on mobile portrait & #tutCard / #svBossPacingPill
    const tutCard = _goGetEl('tutCard');
    const bossPill = _goGetEl('svBossPacingPill');
    const fuseBtn = _goGetEl('btnFuseHud');
    let nextTop = window.innerHeight <= 460 ? 66 : (window.innerWidth <= 600 ? 96 : (window.innerWidth <= 900 ? 64 : 56));
    if (window.innerWidth <= 600 && fuseBtn && getComputedStyle(fuseBtn).display !== 'none') {
      const fr = fuseBtn.getBoundingClientRect();
      if (fr.width > 0 && fr.height > 0 && fr.bottom < window.innerHeight * 0.35) {
        nextTop = Math.max(nextTop, Math.round(fr.bottom + 8));
      }
    }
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
    // M683a: Avoid overlapping #eventBanner, #bossBarWrap, and expanded .hud-right second row
    ['eventBanner', 'bossBarWrap'].forEach(function (oid) {
      const oel = _goGetEl(oid);
      if (oel && getComputedStyle(oel).display !== 'none' && getComputedStyle(oel).visibility !== 'hidden') {
        const or = oel.getBoundingClientRect();
        if (or.width > 8 && or.height > 4 && or.bottom > 0 && or.top < window.innerHeight * 0.45) {
          nextTop = Math.max(nextTop, Math.round(or.bottom + 6));
        }
      }
    });
    const hudR = document.querySelector('.hud-right');
    if (hudR && getComputedStyle(hudR).display !== 'none') {
      const hr = hudR.getBoundingClientRect();
      if (hr.height > 54 && hr.bottom > 0 && hr.bottom < window.innerHeight * 0.45) {
        nextTop = Math.max(nextTop, Math.round(hr.bottom + 6));
      }
    }
    pill.style.top = `${nextTop}px`;

    const txt = _goGetEl('svGrazeTxt');
    const fill = _goGetEl('svGrazeFill');
    pill.setAttribute('data-overdrive-active', overdriveLeft > 0 ? '1' : '0');
    pill.setAttribute('data-graze-total', String(totalGrazes || 0));
    pill.setAttribute('data-graze-activations', String(totalActivations || 0));
    pill.setAttribute('data-graze-ending', (overdriveLeft > 0 && overdriveLeft <= 1.2) ? '1' : '0');
    pill.setAttribute('data-streak-tier', String(totalActivations >= 10 ? 3 : (totalActivations >= 5 ? 2 : (totalActivations >= 3 ? 1 : 0))));
    if (overdriveLeft > 0) {
      const ending = overdriveLeft <= 1.2;
      pill.classList.remove('near-ready', 'end-fade');
      pill.classList.add('overdrive');
      pill.classList.toggle('ending', ending);
      pill.setAttribute('data-near-ready', '0');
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
      const _mobCompactG = window.innerWidth <= 560;
      if (txt) txt.textContent = _mobCompactG ? `${bossActiveNow ? '⚔Boss擦弹 ' : '⚡擦弹超载 '}${overdriveLeft.toFixed(1)}s` : (`${burstHead}${overdriveLeft.toFixed(1)}s (⏱${cdSec}s)` + cntTag + bossClutchTag + eightOdMasterTag + hundredUntouchedTag + tenOdBossSlayerTag + mythicOdTag);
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
      pill.setAttribute('data-near-ready', nearReady ? '1' : '0');
      const midCharge = charge >= 50 && charge < 80;
      const skilledTag = totalGrazes >= 150 ? ' · 💠弹幕神话' : (totalGrazes >= 100 ? ' · 💎无伤传说' : (totalGrazes >= 50 ? ' · 👑弹幕舞者' : (totalGrazes >= 30 ? ' · ✦身法熟练' : '')));
      const tripleOdTag = totalActivations >= 5 ? ' · ⚡超载宗师' : (totalActivations >= 3 ? ' · ⚡连闪达人' : '');
      const nearFullNudge = (charge >= 85 && charge < 100) ? ' · ⚡差一点超载' : '';
      const _mobCompactC = window.innerWidth <= 560;
      if (txt) txt.textContent = _mobCompactC ? `⚡擦弹 ${Math.min(100, Math.round(charge))}%` : ((nearReady ? `⚡ 即将超载 ${Math.min(99, Math.round(charge))}%` : (midCharge ? `⚡ 擦弹充能中 ${Math.round(charge)}%` : `⚡ 擦弹 ${Math.min(100, Math.round(charge))}%`)) + nearFullNudge + tripleOdTag + skilledTag);
      if (fill) fill.style.width = `${Math.max(0, Math.min(100, charge))}%`;
      pill.setAttribute('data-graze-charge', String(Math.max(0, Math.min(100, Math.round(charge)))));
    }
  }

  let savedDmgBonus = 0;
  let savedCritBonus = 0;
  function _isManualPlay(st) {
    if (!st || st.ecoMode) return false;
    if (st.settings && st.settings.autoMove) return false;
    return true;
  }
  function _syncPlayerStats(p) {
    try {
      if (typeof window.__svRecalcStats === 'function') {
        window.__svRecalcStats();
        return;
      }
      if (typeof window.recalcPlayerStats === 'function') {
        window.recalcPlayerStats();
      }
    } catch (_) {}
  }
  function applyOverdriveBonus(p, st) {
    if (!p || savedPickupBonus > 0 || savedDmgBonus > 0 || savedCritBonus > 0) return;
    p._grazeOdPickupAdd = PICKUP_BONUS;
    savedPickupBonus = PICKUP_BONUS;
    if (typeof p._pickupRange === 'number') p._pickupRange += PICKUP_BONUS;
    // M723 + R374 P0-3: Manual-play Graze Overdrive burst (+35% dmgMult & +15 critRate on real p.stats, immune to recalcPlayerStats)
    if (_isManualPlay(st || getGameState())) {
      p._grazeOdDmgAdd = 0.35;
      p._grazeOdCritAdd = 15;
      p._grazeOdLootBonus = 0.15;
      savedDmgBonus = 0.35;
      savedCritBonus = 15;
    }
    _syncPlayerStats(p);
  }

  function clearOverdriveBonus(p) {
    if (!p || (savedPickupBonus <= 0 && savedDmgBonus <= 0 && savedCritBonus <= 0)) return;
    p._grazeOdPickupAdd = 0;
    p._grazeOdDmgAdd = 0;
    p._grazeOdCritAdd = 0;
    p._grazeOdLootBonus = 0;
    savedPickupBonus = 0;
    savedDmgBonus = 0;
    savedCritBonus = 0;
    _syncPlayerStats(p);
  }

  function tick(now) {
    const dt = lastTickTs ? Math.min(0.1, (now - lastTickTs) / 1000) : 0.016;
    lastTickTs = now;

    try {
      const st = getGameState();
      const playing = Boolean(st && st.mode === 'play' && !st.paused && st.player);
      if (!playing) {
        if (st && st.player && (savedPickupBonus > 0 || savedDmgBonus > 0 || savedCritBonus > 0)) clearOverdriveBonus(st.player);
        if (st && st.mode !== 'play') {
          charge = 0;
          overdriveLeft = 0;
          if (st) st._grazeOdPrevGold = null;
        }
        updateHud(false);
        requestAnimationFrame(tick);
        return;
      }

      const p = st.player;
      const curHp = Number(p.hp || 0);
      if (lastGrazeHp > 0 && curHp < lastGrazeHp - 0.5) grazeChainCount = 0;
      lastGrazeHp = curHp;
      if (overdriveLeft > 0) {
        if (_isManualPlay(st) && st.player && Number(st.player._grazeOdLootBonus || 0) > 0) { const _curG = Number(st.gold || 0); if (typeof st._grazeOdPrevGold === 'number' && _curG > st._grazeOdPrevGold) { const _bg = Math.max(1, Math.round((_curG - st._grazeOdPrevGold) * 0.15)); st.gold = _curG + _bg; st._grazeOdBonusGold = Number(st._grazeOdBonusGold || 0) + _bg; st._grazeOdPrevGold = st.gold; } else { st._grazeOdPrevGold = _curG; } }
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
          const gNow = performance.now();
          grazeChainCount = (gNow - lastGrazeChainTs <= 2800) ? (grazeChainCount + 1) : 1;
          if (grazeChainCount > bestGrazeChain) bestGrazeChain = grazeChainCount;
          if (grazeChainCount >= 10 && grazeChainCount % 10 === 0 && window.__svAudioFeedback && typeof window.__svAudioFeedback.triggerGraze10ArcAudio === 'function') {
            try { window.__svAudioFeedback.triggerGraze10ArcAudio(grazeChainCount); } catch (_) {}
          }
          lastGrazeChainTs = gNow;
          if (grazeChainCount >= 3 && grazeChainCount % 3 === 0 && !st.ecoMode && (gNow - grazeSidePulseStart >= 450)) {
            grazeSidePulseStart = gNow;
          }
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
      if (totalActivations === 1 && window.__svGraze && window.__svGraze.triggerFirstGrazeOdTip) { window.__svGraze.triggerFirstGrazeOdTip(); }
              try { if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playGrazeOverdriveArc === 'function') window.__svAudioFeedback.playGrazeOverdriveArc(); } catch (_) {}
              pulseFx = 1.0;
              try { if (window.__svCombatVfx && typeof window.__svCombatVfx.spawnFlipbook === 'function') window.__svCombatVfx.spawnFlipbook('grazeArc'); } catch (_) {}
              afterimageRingStart = performance.now();
              try { if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playGrazeElectricArcBurst === 'function') window.__svAudioFeedback.playGrazeElectricArcBurst(); } catch (_) {}
              try { if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playGrazeCounterChime === 'function') window.__svAudioFeedback.playGrazeCounterChime(); } catch (_) {}
              applyOverdriveBonus(p, st);
              // M723: Manual Graze Overdrive activation clears nearby enemy bullets within 150px
              if (_isManualPlay(st)) {
                const _ebArr = Array.isArray(st.enemyBullets) ? st.enemyBullets : (Array.isArray(st.ebullets) ? st.ebullets : null);
                if (_ebArr) {
                  for (let bi = _ebArr.length - 1; bi >= 0; bi--) {
                    const eb = _ebArr[bi];
                    if (eb && Math.hypot((eb.x || 0) - p.x, (eb.y || 0) - p.y) <= 150) _ebArr.splice(bi, 1);
                  }
                }
              }
            }
          }
        }
      }

      if (pulseFx > 0) {
        pulseFx = Math.max(0, pulseFx - dt * 1.65);
        const canvas = _goGetCanvas();
        const hasFlip = Boolean(pulseFlipImg.complete && pulseFlipImg.naturalWidth > 0);
        const hasStatic = Boolean(pulseImg.complete && pulseImg.naturalWidth > 0);
        if (canvas && (hasFlip || hasStatic)) {
          const ctx = canvas.getContext('2d');
          if (ctx && !st.ecoMode) {
            const dpr = window.devicePixelRatio || 1;
            const vw = canvas.width / dpr;
            const vh = canvas.height / dpr;
            const clarityOn = Boolean(st.settings && st.settings.tacticalClarity);
            const prog = Math.min(0.9999, Math.max(0, 1 - pulseFx));
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (hasFlip) {
              const fIdx = Math.min(7, (prog * 8) | 0);
              const cw = (pulseFlipImg.naturalWidth / 4) | 0;
              const ch = (pulseFlipImg.naturalHeight / 2) | 0;
              const size = 115 + prog * 65;
              ctx.globalCompositeOperation = 'source-over';
              ctx.globalAlpha = Math.min(0.36, pulseFx * (clarityOn ? 0.24 : 0.36));
              ctx.drawImage(pulseFlipImg, (fIdx % 4) * cw, ((fIdx / 4) | 0) * ch, cw, ch, vw / 2 - size / 2, vh / 2 - size / 2, size, size);
            } else {
              ctx.globalAlpha = pulseFx * 0.30;
              const size = 75 + prog * 95;
              ctx.drawImage(pulseImg, vw / 2 - size / 2, vh / 2 - size / 2, size, size);
            }
            // R360 BP-R360-3 [蓝队·加法]: Zero-alloc additive blue-white Graze Counter twin arc burst (capped alpha <= 0.42)
            ctx.globalCompositeOperation = 'lighter';
            const arcR = 36 + prog * 88;
            const arcA = Math.min(0.42, pulseFx * (clarityOn ? 0.30 : 0.42));
            const rot = prog * 1.45;
            ctx.lineCap = 'round';
            ctx.strokeStyle = 'rgba(125, 211, 252, ' + arcA.toFixed(2) + ')';
            ctx.lineWidth = 3.2 * (1 - prog * 0.45);
            ctx.beginPath();
            ctx.arc(vw * 0.5, vh * 0.5, arcR, rot, rot + 1.05);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(vw * 0.5, vh * 0.5, arcR, rot + Math.PI, rot + Math.PI + 1.05);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 255, 255, ' + (arcA * 0.85).toFixed(2) + ')';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(vw * 0.5, vh * 0.5, arcR + 3, rot + 0.12, rot + 0.88);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // M409-C1: 0.3s Cyan-Blue Afterimage Ring Pulse on Graze Overdrive Activation (Canvas zero-alloc, ecoMode off)
      if (afterimageRingStart > 0 && !st.ecoMode) {
        const ringElapsed = performance.now() - afterimageRingStart;
        if (ringElapsed >= 0 && ringElapsed <= 300) {
          const canvas2 = _goGetCanvas();
          const ctx2 = canvas2 ? canvas2.getContext('2d') : null;
          if (ctx2) {
            const t = ringElapsed / 300;
            const dpr2 = window.devicePixelRatio || 1;
            const vw2 = canvas2.width / dpr2;
            const vh2 = canvas2.height / dpr2;
            const rOuter = 26 + t * 92;
            const rInner = 16 + t * 62;
            ctx2.save();
            ctx2.setTransform(dpr2, 0, 0, dpr2, 0, 0);
            // R370 BP-R370-3 [蓝队·加法]: 45ms zero-alloc cyan-gold dual-ring lighter pulse on Overdrive trigger (capped alpha)
            if (elapsed <= 45) {
              ctx2.globalCompositeOperation = 'lighter';
              ctx2.globalAlpha = 0.32 * (1 - elapsed / 45);
              ctx2.beginPath(); ctx2.arc(vw2 * 0.5, vh2 * 0.5, rOuter + 14, 0, Math.PI * 2);
              ctx2.strokeStyle = '#fde047'; ctx2.lineWidth = 3.2; ctx2.stroke();
            }
            ctx2.globalCompositeOperation = 'source-over';
            ctx2.globalAlpha = Math.max(0, (1 - t) * 0.78);
            ctx2.beginPath(); ctx2.arc(vw2 * 0.5, vh2 * 0.5, rOuter, 0, Math.PI * 2);
            ctx2.strokeStyle = '#38bdf8'; ctx2.lineWidth = Math.max(1.5, 4.2 * (1 - t)); ctx2.stroke();
            ctx2.beginPath(); ctx2.arc(vw2 * 0.5, vh2 * 0.5, rInner, 0, Math.PI * 2);
            ctx2.strokeStyle = '#fde047'; ctx2.lineWidth = Math.max(1.0, 2.4 * (1 - t)); ctx2.stroke();
            ctx2.restore();
          }
        } else {
          afterimageRingStart = 0;
        }
      }

      // M436-C2: 0.25s cyan-blue left/right screen edge pulse on 3 consecutive uninterrupted grazes (zero-alloc, eco-safe)
      if (grazeSidePulseStart > 0 && !st.ecoMode) {
        const spElapsed = performance.now() - grazeSidePulseStart;
        if (spElapsed >= 0 && spElapsed <= 250) {
          const c3 = _goGetCanvas();
          const x3 = c3 ? c3.getContext('2d') : null;
          if (x3) {
            const dpr3 = window.devicePixelRatio || 1;
            const vw3 = c3.width / dpr3;
            const vh3 = c3.height / dpr3;
            const fade = Math.sin((1 - spElapsed / 250) * Math.PI * 0.5);
            const wOuter = Math.max(14, Math.min(34, vw3 * 0.032));
            const wInner = wOuter * 0.45;
            x3.save();
            x3.setTransform(dpr3, 0, 0, dpr3, 0, 0);
            x3.fillStyle = '#38bdf8';
            x3.globalAlpha = fade * 0.20;
            x3.fillRect(0, 0, wOuter, vh3);
            x3.fillRect(vw3 - wOuter, 0, wOuter, vh3);
            x3.fillStyle = '#a5f3fc';
            x3.globalAlpha = fade * 0.34;
            x3.fillRect(0, 0, wInner, vh3);
            x3.fillRect(vw3 - wInner, 0, wInner, vh3);
            x3.restore();
          }
        } else {
          grazeSidePulseStart = 0;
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
    applyOverdriveBonus,
    clearOverdriveBonus,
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
    grazeBurstPulseReady: true, grazeAfterimageRingReady: true, grazeTripleSidePulseReady: true, triggerTestGrazeSidePulse: function () { grazeSidePulseStart = performance.now(); return true; }, triggerTestAfterimageRing: function () { afterimageRingStart = performance.now(); if (window.__svAudioFeedback?.playGrazeElectricArcBurst) window.__svAudioFeedback.playGrazeElectricArcBurst(); return true; }, grazeChargeAttrReady: true, grazeOverdriveAttrReady: true, grazeTotalAttrReady: true, grazeActivationsAttrReady: true, grazeEndingAttrReady: true, grazeStreakTierAttrReady: true, grazeNearReadyAttrReady: true,
    firstGrazeOdTipReady: true,
    triggerFirstGrazeOdTip: function () {
      try {
        if (window.__svFirstGrazeOdTipShown) return false;
        window.__svFirstGrazeOdTipShown = true;
        var tip = _goGetEl('svFirstGrazeOdTip');
        if (!tip) {
          tip = document.createElement('div');
          tip.id = 'svFirstGrazeOdTip';
          tip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:132px;bottom:auto!important;height:auto!important;max-height:42px!important;line-height:1.25!important;z-index:34;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.9);border:1px solid rgba(250,204,21,0.8);color:#fde047;font-size:11.5px;font-weight:700;box-shadow:0 0 14px rgba(250,204,21,0.35);transition:opacity 0.22s ease;white-space:nowrap;';
          document.body.appendChild(tip);
        }
        var safeTop = 132;
        try {
          // R379 ADV-R377-P1-01: Yield cleanly when onboarding #tutCard is visible (0px overlap across PC/360x800/844x390)
          var tutCardEl = document.querySelector('#tutCard, #svTutCard, #svTutorialCard, #tutorialCard');
          if (tutCardEl) {
            var tcs = getComputedStyle(tutCardEl);
            var tr = tutCardEl.getBoundingClientRect();
            if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && tr.height > 0 && tr.width > 0) {
              tip.style.opacity = '0';
              tip.style.display = 'none';
              var pillEl = _goGetEl('svGrazePill');
              if (pillEl) {
                pillEl.style.boxShadow = '0 0 18px rgba(56,189,248,0.92)';
                setTimeout(function () { try { if (pillEl) pillEl.style.boxShadow = ''; } catch (_) {} }, 900);
              }
              return true;
            }
          }
          var blockers = ['#tutCard, #svTutBox, #svTutCard, #svTutorialCard, #tutorialCard, .sv-tut-card, .tutorial-card', '#bossBarWrap', '#svBossSkillDrawer, .boss-skill-drawer'];
          var bossActive = false;
          for (var bi = 0; bi < blockers.length; bi++) {
            var blk = document.querySelector(blockers[bi]);
            if (!blk) continue;
            var bcs = getComputedStyle(blk);
            var br = blk.getBoundingClientRect();
            if (bcs.display !== 'none' && bcs.visibility !== 'hidden') {
              if (blk.id === 'bossBarWrap') bossActive = true;
              if (br.height > 0 && br.bottom > 0) {
                safeTop = Math.max(safeTop, Math.min(window.innerHeight - 130, Math.ceil(br.bottom + 14)));
              }
            }
          }
          var stRef = (typeof state !== 'undefined' && state) ? state : window.state;
          var isCompactLandscape = window.innerHeight <= 440;
          if (!isCompactLandscape && (bossActive || (stRef && (stRef.boss || stRef.activeBoss)))) {
            safeTop = Math.max(safeTop, Math.min(window.innerHeight - 130, 192));
          }
        } catch (_) {}
        tip.style.setProperty('height', 'auto', 'important');
        if (window.innerHeight <= 440) {
          // R354 BP-R354-2 [红队·减法]: Landscape 844x390 anchors graze tip near bottom edge so center 100x100 player box & top Boss bar stay 100% clear
          tip.style.setProperty('top', 'auto', 'important');
          tip.style.setProperty('bottom', '16px', 'important');
        } else {
          tip.style.setProperty('bottom', 'auto', 'important');
          tip.style.setProperty('top', safeTop + 'px', 'important');
        }
        var _isEnGraze = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        tip.textContent = _isEnGraze ? '⚡ Graze Overdrive · DMG +35% & Loot +15%!' : '⚡ 擦弹超载激活 · 伤害+35% · 收益+15%！';
        tip.style.display = 'block';
        tip.style.opacity = '1';
        clearTimeout(window.__svFirstGrazeOdTipTimer);
        window.__svFirstGrazeOdTipTimer = setTimeout(function () {
          try { if (tip) { tip.style.opacity = '0'; setTimeout(function () { if (tip) tip.style.display = 'none'; }, 240); } } catch (_) {}
        }, 1450);
        return true;
      } catch (_) { return false; }
    },
    // R391 [蓝队·增值] BP-R390-1: Manual-play Graze Overdrive +15% real loot/gold risk-reward yield
    recordManualOverdriveYield(baseGold) {
      try {
        const st = getGameState();
        const p = st && st.player;
        const amt = Math.max(0, Number(baseGold || 0));
        if (!st || !p || amt <= 0) return { awarded: 0, active: false };
        const active = Boolean(Number(p._grazeOdLootBonus || 0) > 0 && _isManualPlay(st));
        if (!active) return { awarded: 0, active: false };
        const bonus = Math.max(1, Math.round(amt * Number(p._grazeOdLootBonus || 0.15)));
        st.gold = Number(st.gold || 0) + bonus;
        st._grazeOdBonusGold = Number(st._grazeOdBonusGold || 0) + bonus;
        return { awarded: bonus, active: true, totalBonusGold: st._grazeOdBonusGold };
      } catch (_) { return { awarded: 0, active: false }; }
    },
    getLootRiskRewardStats() {
      try {
        const st = getGameState();
        const p = st && st.player;
        const active = Boolean(st && p && Number(p._grazeOdLootBonus || 0) > 0 && _isManualPlay(st));
        return {
          active,
          lootBonusPct: active ? Math.round(Number(p._grazeOdLootBonus || 0.15) * 100) : 0,
          bonusGold: Number((st && st._grazeOdBonusGold) || 0),
        };
      } catch (_) { return { active: false, lootBonusPct: 0, bonusGold: 0 }; }
    },
    getStats() {
      const st = getGameState();
      return {
        charge: Math.round(charge),
        overdriveLeft: Number(overdriveLeft.toFixed(2)),
        totalGrazes,
        totalActivations,
        bestGrazeChain,
        bonusGold: Number((st && st._grazeOdBonusGold) || 0),
      };
    },
  };
})();
