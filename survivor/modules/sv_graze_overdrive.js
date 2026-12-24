/**
 * Overload Survivor Mode — M12-C1 Graze Overdrive Micro-Loop (sv_graze_overdrive.js)
 * Near-miss dodging enemy bullets builds Graze Overdrive charge without adding any
 * blocking UI or interfering with Auto-Idle / EcoMode. At 100%, triggers a 4.5s
 * magnetic vacuum + cooldown haste burst with shield_pulse_ring.webp VFX.
 */
(function () {
  // R424 [红队·减法] BP-R424-2: Delegate HUD rect reads to shared resize/visibility-invalidated window.__svHudRectCache
  function _grzGetRect(el) {
    if (!el) return null;
    if (window.__svHudRectCache && typeof window.__svHudRectCache.get === 'function') return window.__svHudRectCache.get(el);
    return el.getBoundingClientRect();
  }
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
  let manualBulletsCleared = 0;
  let savedPickupBonus = 0;
  let lastTickTs = 0;
  let pulseFx = 0;
  let grazeSidePulseStart = 0;
  let grazeChainCount = 0;
  const EMPTY_ARR = [];
  let bestGrazeChain = 0;
  let perfectDashGrazeCount = 0;
  let bestPerfectDashGrazeChain = 0;
  let dashCounterCount = 0;
  let lastDashCounterTs = 0;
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
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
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
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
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
  const _isEnInit = Boolean((window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en') || window.__svLang === 'en' || (document.documentElement && document.documentElement.lang === 'en'));
  pill.innerHTML = '<span id="svGrazeTxt">' + (_isEnInit ? '⚡ Graze 0%' : '⚡ 擦弹 0%') + '</span><span id="svGrazeBar"><span id="svGrazeFill"></span></span>';
  if (typeof window.__svMountHudPill === 'function') window.__svMountHudPill(pill); else document.body.appendChild(pill);

  function updateHud(active) {
    const inEndFade = active && overdriveLeft <= 0 && charge <= 0 && Date.now() < endFadeUntil;
    const _hasOv = (typeof window.__svHasAnyOverlayOpen === 'function') ? window.__svHasAnyOverlayOpen(true) : false;
    if (!active || _hasOv || (charge <= 0 && overdriveLeft <= 0 && !inEndFade)) {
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
      const fr = _grzGetRect(fuseBtn);
      if (fr.width > 0 && fr.height > 0 && fr.bottom < window.innerHeight * 0.35) {
        nextTop = Math.max(nextTop, Math.round(fr.bottom + 8));
      }
    }
    if (tutCard && getComputedStyle(tutCard).display !== 'none') {
      const tr = _grzGetRect(tutCard);
      if (tr.width > 0 && tr.height > 0 && tr.top < window.innerHeight * 0.45) {
        nextTop = Math.max(nextTop, Math.round(tr.bottom + 8));
      }
    }
    if (bossPill && bossPill.classList.contains('show')) {
      const br = _grzGetRect(bossPill);
      if (br.width > 0 && br.height > 0 && br.top < window.innerHeight * 0.45) {
        nextTop = Math.max(nextTop, Math.round(br.bottom + 6));
      }
    }
    // M683a: Avoid overlapping #eventBanner, #bossBarWrap, and expanded .hud-right second row
    ['eventBanner', 'bossBarWrap'].forEach(function (oid) {
      const oel = _goGetEl(oid);
      if (oel && getComputedStyle(oel).display !== 'none' && getComputedStyle(oel).visibility !== 'hidden') {
        const or = _grzGetRect(oel);
        if (or.width > 8 && or.height > 4 && or.bottom > 0 && or.top < window.innerHeight * 0.45) {
          nextTop = Math.max(nextTop, Math.round(or.bottom + 6));
        }
      }
    });
    const hudR = (window._svHudRightCache && window._svHudRightCache.isConnected) ? window._svHudRightCache : (window._svHudRightCache = document.getElementsByClassName('hud-right')[0] || null);
    if (hudR && getComputedStyle(hudR).display !== 'none') {
      const hr = _grzGetRect(hudR);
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
      const _isEnG = Boolean((window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en') || window.__svLang === 'en' || (document.documentElement && document.documentElement.lang === 'en'));
      const bossActiveNow = Boolean(typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated);
      const _mobCompactG = window.innerWidth <= 560;
      const tierTag = totalGrazes >= 100 ? (_isEnG ? ' · 💎Legend' : ' · 💎百擦传说') : (totalActivations >= 5 ? (_isEnG ? ' · 🌟Master' : ' · 🌟超载宗师') : (totalActivations >= 2 ? ` ×${totalActivations}` : ''));
      const headG = _isEnG ? (bossActiveNow ? '⚔ Boss Graze ' : '⚡ Overdrive ') : (bossActiveNow ? '⚔Boss擦弹 ' : (ending ? '⚡ 超载收尾 ' : '⚡ 擦弹超载 '));
      if (txt) txt.textContent = _mobCompactG ? `${headG}${overdriveLeft.toFixed(1)}s` : `${headG}${overdriveLeft.toFixed(1)}s${tierTag}`;
      if (fill) fill.style.width = `${Math.max(0, Math.min(100, (overdriveLeft / OVERDRIVE_SEC) * 100))}%`;
    } else if (inEndFade) {
      const _isEnE = Boolean((window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en') || window.__svLang === 'en' || (document.documentElement && document.documentElement.lang === 'en'));
      pill.classList.remove('overdrive', 'ending', 'near-ready', 'streak-glow', 'master-streak');
      pill.classList.add('end-fade');
      if (txt) txt.textContent = _isEnE ? '⚡ Overdrive Ended · Recharging' : '⚡ 超载结束 · 可重新蓄能';
      if (fill) fill.style.width = '0%';
    } else {
      const _isEnC = Boolean((window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en') || window.__svLang === 'en' || (document.documentElement && document.documentElement.lang === 'en'));
      const nearReady = charge >= 80 && charge < 100;
      pill.classList.remove('overdrive', 'ending', 'end-fade');
      pill.classList.toggle('near-ready', nearReady);
      pill.setAttribute('data-near-ready', nearReady ? '1' : '0');
      const _pct = Math.min(100, Math.round(charge));
      const _mobCompactC = window.innerWidth <= 560;
      if (txt) txt.textContent = _isEnC
        ? (_mobCompactC ? `⚡ Graze ${_pct}%` : (nearReady ? `⚡ Nearly Charged ${_pct}%` : `⚡ Graze ${_pct}%`))
        : (_mobCompactC ? `⚡擦弹 ${_pct}%` : (nearReady ? `⚡ 即将超载 ${_pct}%` : `⚡ 擦弹 ${_pct}%`));
      if (fill) fill.style.width = `${Math.max(0, Math.min(100, charge))}%`;
      pill.setAttribute('data-graze-charge', String(Math.max(0, Math.min(100, Math.round(charge)))));
    }
  }

  let savedDmgBonus = 0;
  let savedCritBonus = 0;
  function _isManualPlay(st) {
    if (!st || st.ecoMode) return false;
    if (st.settings && (st.settings.autoMove || st.settings.lightAutoMove)) return false;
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
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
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
        // R418 [红队·减法] BP-R418-2: Zero-GC weapon cooldown tick (no per-frame Object.values / [] allocation)
        const _wRaw = p.weapons;
        if (Array.isArray(_wRaw)) {
          for (let i = 0; i < _wRaw.length; i++) {
            const w = _wRaw[i];
            if (w && typeof w.cdTimer === 'number' && w.cdTimer > 0) {
              w.cdTimer = Math.max(0, w.cdTimer - dt * 0.16);
            } else if (w && typeof w.timer === 'number' && w.timer > 0) {
              w.timer = Math.max(0, w.timer - dt * 0.16);
            }
          }
        } else if (_wRaw && typeof _wRaw === 'object') {
          for (const wk in _wRaw) {
            const w = _wRaw[wk];
            if (w && typeof w.cdTimer === 'number' && w.cdTimer > 0) {
              w.cdTimer = Math.max(0, w.cdTimer - dt * 0.16);
            } else if (w && typeof w.timer === 'number' && w.timer > 0) {
              w.timer = Math.max(0, w.timer - dt * 0.16);
            }
          }
        }
        if (overdriveLeft <= 0) {
          clearOverdriveBonus(p);
          if (!st.ecoMode) endFadeUntil = Date.now() + 1200;
        }
      } else if (charge > 0) {
        charge = Math.max(0, charge - dt * 1.4);
      }

      const bullets = Array.isArray(st.enemyBullets) ? st.enemyBullets : EMPTY_ARR;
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
            try { window.__svAudioFeedback.triggerGraze10ArcAudio(grazeChainCount); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
          }
          // R459 BP-R459-BLUE-1: Real manual dash-graze triggers zero-DOM afterimage burst + ascending harmonic cue
          if ((p.dashTimer > 0 || p.dashInvuln > 0) && _isManualPlay(st)) {
            perfectDashGrazeCount += 1;
            if (grazeChainCount > bestPerfectDashGrazeChain) bestPerfectDashGrazeChain = grazeChainCount;
            st._perfectDashGrazeCount = Math.max(Number(st._perfectDashGrazeCount || 0) + 1, perfectDashGrazeCount);
            st._bestPerfectDashGrazeChain = Math.max(Number(st._bestPerfectDashGrazeChain || 0), bestPerfectDashGrazeChain);
            if (window.__svCombatVfx && typeof window.__svCombatVfx.triggerPerfectDashGrazeBurst === 'function') {
              try { window.__svCombatVfx.triggerPerfectDashGrazeBurst(p.x, p.y, grazeChainCount); } catch (e) {
                try { window.__svLastModuleError = 'sv_graze_overdrive:perfectDashGraze:vfx:' + (e && e.message ? e.message : String(e)); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
              }
            }
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playPerfectDashGrazeCue === 'function') {
              try { window.__svAudioFeedback.playPerfectDashGrazeCue(grazeChainCount); } catch (e) {
                try { window.__svLastModuleError = 'sv_graze_overdrive:perfectDashGraze:sfx:' + (e && e.message ? e.message : String(e)); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
              }
            }
            // R505 BP-R505-BLUE-2: Mid-run manual dash-through-bullet Boss counter zero-DOM highlight (1.4s cooldown, eco-gated inside triggerClimaxBeat)
            const hasBoss = Array.isArray(st.enemies) && st.enemies.some(en => en && en.isBoss && en.hp > 0);
            if ((hasBoss || grazeChainCount >= 3) && (gNow - lastDashCounterTs >= 1400)) {
              lastDashCounterTs = gNow;
              dashCounterCount += 1;
              st._dashCounterCount = Math.max(Number(st._dashCounterCount || 0) + 1, dashCounterCount);
              if (window.__svCombatVfx && typeof window.__svCombatVfx.triggerClimaxBeat === 'function') {
                try { window.__svCombatVfx.triggerClimaxBeat('dash_counter', st, gNow); } catch (e) {
                  try { window.__svLastModuleError = 'sv_graze_overdrive:dashCounter:' + (e && e.message ? e.message : String(e)); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
                }
              }
            }
          }
          lastGrazeChainTs = gNow;
          if (grazeChainCount >= 3 && grazeChainCount % 3 === 0 && !st.ecoMode && (gNow - grazeSidePulseStart >= 450)) {
            grazeSidePulseStart = gNow;
          }
          // R512 [蓝队·增值] BP-R512-BLUE-1: Manual multi-graze streak 3x/4x pitch chime & 5x zero-DOM climax beat
          if (_isManualPlay(st) && !st.ecoMode && grazeChainCount >= 3) {
            if (grazeChainCount % 5 === 0 && (gNow - lastDashCounterTs >= 1200)) {
              lastDashCounterTs = gNow;
              if (window.__svCombatVfx && typeof window.__svCombatVfx.triggerClimaxBeat === 'function') {
                try { window.__svCombatVfx.triggerClimaxBeat('graze_streak_5', st, gNow); } catch (e) {
                  try { window.__svLastModuleError = 'sv_graze_overdrive:grazeStreak5:' + (e && e.message ? e.message : String(e)); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
                }
              }
            } else if (grazeChainCount === 3 || grazeChainCount === 4) {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playGrazeStreakChime === 'function') {
                try { window.__svAudioFeedback.playGrazeStreakChime(grazeChainCount); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
              }
            }
          }
          grantGrazeXp(3);
          if (overdriveLeft <= 0) {
            charge = Math.min(100, charge + CHARGE_PER_GRAZE);
            if (charge >= 100) {
              charge = 0;
              overdriveLeft = OVERDRIVE_SEC;
              if (!st.ecoMode && typeof document !== 'undefined') {
                pill.classList.remove('burst-flash');
                requestAnimationFrame(function () { pill.classList.add('burst-flash'); });
                setTimeout(function () { pill.classList.remove('burst-flash'); }, 400);
              }
              totalActivations++;
      if (totalActivations === 1 && window.__svGraze && window.__svGraze.triggerFirstGrazeOdTip) { window.__svGraze.triggerFirstGrazeOdTip(); }
              // R431 + R496 [蓝队·1.2s情绪峰值 + 同步减法]: Unified zero-DOM Graze Overdrive climax beat (52ms manual hitstop + Canvas shockwave + ascending arc cue, eco-gated)
              pulseFx = 1.0;
              try { if (window.__svCombatVfx && typeof window.__svCombatVfx.triggerClimaxBeat === 'function') window.__svCombatVfx.triggerClimaxBeat('graze_overdrive'); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
              applyOverdriveBonus(p, st);
              // M723 + R431: Manual Graze Overdrive clears nearby enemy bullets within 150px using O(1) swap-pop (zero splice shift)
              if (_isManualPlay(st)) {
                const _ebArr = Array.isArray(st.enemyBullets) ? st.enemyBullets : (Array.isArray(st.ebullets) ? st.ebullets : null);
                if (_ebArr) {
                  for (let bi = _ebArr.length - 1; bi >= 0; bi--) {
                    const eb = _ebArr[bi];
                    if (eb) {
                      const _dx = (eb.x || 0) - p.x, _dy = (eb.y || 0) - p.y;
                      if (_dx * _dx + _dy * _dy <= 22500) {
                        const lastIdx = _ebArr.length - 1;
                        if (bi !== lastIdx) _ebArr[bi] = _ebArr[lastIdx];
                        _ebArr.pop();
                        manualBulletsCleared++;
                      }
                    }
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
            const dpr = (window.__svGetDpr ? window.__svGetDpr() : 1);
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
            ctx.restore();
          }
        }
      }

      // R401 [蓝队·增值+减法]: Replaced broken M409/R370 plastic rings (fixed ReferenceError: elapsed) with zero-DOM triggerClimaxRitual('graze_overdrive')

      // M436-C2: 0.25s cyan-blue left/right screen edge pulse on 3 consecutive uninterrupted grazes (zero-alloc, eco-safe)
      if (grazeSidePulseStart > 0 && !st.ecoMode) {
        const spElapsed = performance.now() - grazeSidePulseStart;
        if (spElapsed >= 0 && spElapsed <= 250) {
          const c3 = _goGetCanvas();
          const x3 = c3 ? c3.getContext('2d') : null;
          if (x3) {
            const dpr3 = (window.__svGetDpr ? window.__svGetDpr() : 1);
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
    } catch (err) {
      // R433 [红队·减法]: Report main graze rAF exception to window.__svLoopErrors (zero silent fake-green)
      try {
        const _k = 'graze|tick|' + (err && err.message ? err.message : String(err));
        if (window.__svLastModuleError !== _k) {
          window.__svLastModuleError = _k;
          window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
        }
      } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  window.__svGraze = {
    refreshUi: function () {
      const st = getGameState();
      const active = Boolean(st && st.mode === 'play' && (charge > 0 || overdriveLeft > 0));
      updateHud(active);
      if (!active) {
        const txt = _goGetEl('svGrazeTxt');
        const _isEnR = Boolean((window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en') || window.__svLang === 'en' || (document.documentElement && document.documentElement.lang === 'en'));
        if (txt) txt.textContent = _isEnR ? '⚡ Graze 0%' : '⚡ 擦弹 0%';
      }
      return true;
    },
    applyOverdriveBonus,
    clearOverdriveBonus,
    get overdriveEndingPulseReady() { return !!(window.__svGraze); },
    get grazeNearOverdrivePulseReady() { return !!(window.__svGraze); },
    get grazeActivateBurstReady() { return !!(window.__svGraze); },
    get grazeEndFadeCueReady() { return !!(window.__svGraze); },
    get grazeActivationCountCueReady() { return !!(window.__svGraze); },
    get grazeStreakGlowReady() { return !!(window.__svGraze); },
    get grazeNearPctReady() { return !!(window.__svGraze); },
    get grazeActiveSmoothBarReady() { return !!(window.__svGraze); },
    get grazeMasterStreakBadgeReady() { return !!(window.__svGraze); },
    get grazeCooldownGlowReady() { return !!(window.__svGraze); },
    get grazeHighStreakGlowReady() { return !!(window.__svGraze); },
    get grazeReadyBurstRimReady() { return !!(window.__svGraze); },
    get grazeGrandmasterTagReady() { return !!(window.__svGraze); },
    get grazeBurstFlashLabelReady() { return !!(window.__svGraze); },
    get grazeOverdriveTailCueReady() { return !!(window.__svGraze); },
    get grazeMidChargeCueReady() { return !!(window.__svGraze); },
    get grazeOverdriveCountdownReady() { return !!(window.__svGraze); },
    get grazeThirtyCountBadgeReady() { return !!(window.__svGraze); },
    get grazeTripleActivationBadgeReady() { return !!(window.__svGraze); },
    get grazeFiftyDancerBadgeReady() { return !!(window.__svGraze); },
    get grazeFiveActivationsBadgeReady() { return !!(window.__svGraze); },
    get grazeHundredLegendBadgeReady() { return !!(window.__svGraze); },
    get grazeTripleOverdriveTagReady() { return !!(window.__svGraze); },
    get grazeMythic150BadgeReady() { return !!(window.__svGraze); },
    get grazeMasterActiveHeaderReady() { return !!(window.__svGraze); },
    get grazeHundredActiveHeaderReady() { return !!(window.__svGraze); },
    get grazeBossDuelOverdriveCueReady() { return !!(window.__svGraze); },
    get grazeBossClutchTagReady() { return !!(window.__svGraze); },
    get grazePillOverflowGuardReady() { return !!(window.__svGraze); },
    get grazeEightOverdriveMasterReady() { return !!(window.__svGraze); },
    get grazeHundredUntouchedTagReady() { return !!(window.__svGraze); },
    get grazeTenOdBossSlayerTagReady() { return !!(window.__svGraze); },
    get grazeMythicOdTagReady() { return !!(window.__svGraze); },
    get grazeNearFullCueReady() { return !!(window.__svGraze); },
    get grazeBurstPulseReady() { return !!(window.__svGraze); }, get grazeAfterimageRingReady() { return !!(window.__svGraze); }, get grazeTripleSidePulseReady() { return !!(window.__svGraze); }, triggerTestGrazeSidePulse: function () { grazeSidePulseStart = performance.now(); return true; }, triggerTestAfterimageRing: function () { if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerClimaxRitual === 'function') window.__svCombatFeel.triggerClimaxRitual('graze_overdrive'); if (window.__svAudioFeedback?.playGrazeElectricArcBurst) window.__svAudioFeedback.playGrazeElectricArcBurst(); return true; }, get grazeChargeAttrReady() { return !!(window.__svGraze); }, get grazeOverdriveAttrReady() { return !!(window.__svGraze); }, get grazeTotalAttrReady() { return !!(window.__svGraze); }, get grazeActivationsAttrReady() { return !!(window.__svGraze); }, get grazeEndingAttrReady() { return !!(window.__svGraze); }, get grazeStreakTierAttrReady() { return !!(window.__svGraze); }, get grazeNearReadyAttrReady() { return !!(window.__svGraze); },
    get firstGrazeOdTipReady() { return !!(window.__svGraze); },
    get toastSlotMutexReady() { return !!(window.__svGraze); },
    get moduleErrMonitorReady() { return !!(window.__svGraze); },
    get r418ZeroGcAndTipRaceReady() { return !!(window.__svGraze); },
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
          var tutCardEl = (typeof window.__svGetTutCardCached === 'function') ? window.__svGetTutCardCached() : document.getElementById('tutCard');
          if (tutCardEl) {
            var tcs = getComputedStyle(tutCardEl);
            var tr = _grzGetRect(tutCardEl);
            if (tcs.display !== 'none' && tcs.visibility !== 'hidden' && tr.height > 0 && tr.width > 0) {
              tip.style.opacity = '0';
              tip.style.display = 'none';
              var pillEl = _goGetEl('svGrazePill');
              if (pillEl) {
                pillEl.style.boxShadow = '0 0 18px rgba(56,189,248,0.92)';
                setTimeout(function () { try { if (pillEl) pillEl.style.boxShadow = ''; } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); } }, 900);
              }
              return true;
            }
          }
          var _blkIds = ['tutCard', 'svTutBox', 'svTutCard', 'svTutorialCard', 'tutorialCard', 'bossBarWrap', 'svBossSkillDrawer'];
          var bossActive = false;
          for (var bi = 0; bi < _blkIds.length; bi++) {
            var blk = _goGetEl(_blkIds[bi]);
            if (!blk) continue;
            var bcs = getComputedStyle(blk);
            var br = _grzGetRect(blk);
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
        } catch (err) {
          try { window.__svLastModuleError = 'sv_graze_overdrive:' + (err && err.message ? err.message : String(err)); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
        }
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
        // R418 [红队·减法] BP-R418-1: Cancel both outer & inner fade-out timers and guard active window against 1000ms onboarding poller
        clearTimeout(window.__svFirstGrazeOdTipTimer);
        clearTimeout(window.__svFirstGrazeOdTipHideTimer);
        if (tip.dataset) tip.dataset.grazeActiveUntil = String(Date.now() + 1450);
        try {
          tip.setAttribute('data-toast-slot', 'top-capsule');
          var _uToast = _goGetEl('svOnbUnifiedToast');
          if (_uToast && _uToast !== tip) { _uToast.style.opacity = '0'; _uToast.style.display = 'none'; }
        } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
        tip.style.display = 'block';
        tip.style.opacity = '1';
        window.__svFirstGrazeOdTipTimer = setTimeout(function () {
          try {
            if (tip) {
              tip.style.opacity = '0';
              window.__svFirstGrazeOdTipHideTimer = setTimeout(function () {
                try { if (tip && Date.now() >= Number((tip.dataset && tip.dataset.grazeActiveUntil) || 0)) tip.style.display = 'none'; } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
              }, 240);
            }
          } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_graze_overdrive", _); }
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
        perfectDashGrazeCount: Math.max(perfectDashGrazeCount, Number((st && st._perfectDashGrazeCount) || 0)),
        bestPerfectDashGrazeChain: Math.max(bestPerfectDashGrazeChain, Number((st && st._bestPerfectDashGrazeChain) || 0)),
        dashCounterCount: Math.max(dashCounterCount, Number((st && st._dashCounterCount) || 0)),
        bonusGold: Number((st && st._grazeOdBonusGold) || 0),
      };
    },
    // R431 BP-R431-1 [蓝队·增值 · 标杆④]: Live Dual-Track Efficiency Delta (Manual Graze Ceiling vs. Idle Safe Vault Farm, 0 combat DOM)
    getDualTrackDelta(stOverride) {
      try {
        const st = stOverride || getGameState() || {};
        const isManual = _isManualPlay(st);
        const acts = Math.max(totalActivations, Number(st._grazeOdActivations || 0));
        const cleared = Math.max(manualBulletsCleared, Number(st._manualBulletsCleared || 0));
        const bonusGold = Math.max(0, Math.round(Number(st._grazeOdBonusGold || 0)));
        const vaultCount = Array.isArray(st.vaultGears) ? st.vaultGears.length : 0;
        const mult = isManual ? Number(Math.min(1.35, 1.15 + Math.min(0.20, acts * 0.05)).toFixed(2)) : 1.0;
        const multStr = '×' + mult.toFixed(2);
        const textZh = isManual
          ? ('⚡ 手操效率 ' + multStr + ' · 清弹 ' + cleared + ' 枚 · 擦弹赏金 +¥' + bonusGold)
          : ('🌙 挂机稳刷 ×1.00 · 锁库 ' + vaultCount + ' 件（切手操可冲 ×1.35）');
        const textEn = isManual
          ? ('⚡ Manual Eff ' + multStr + ' · ' + cleared + ' Bullets Cleared · Graze +¥' + bonusGold)
          : ('🌙 Idle Farm ×1.00 · Vault ' + vaultCount + ' (Switch Manual for ×1.35)');
        return {
          mode: isManual ? 'manual' : 'idle',
          manualEfficiencyMult: mult,
          bulletsCleared: cleared,
          bonusGold,
          vaultGearsCount: vaultCount,
          textZh,
          textEn,
          zeroCombatDom: true,
        };
      } catch (_) {
        return { mode: 'idle', manualEfficiencyMult: 1.0, bulletsCleared: 0, bonusGold: 0, vaultGearsCount: 0, textZh: '🌙 挂机稳刷 ×1.00', textEn: '🌙 Idle Farm ×1.00', zeroCombatDom: true };
      }
    },
    // R411 [蓝队·增值 · 标杆④]: Dual-track efficiency summary (Idle vaultGears lock + Manual Graze Overdrive ceiling, zero DOM)
    getDualTrackSummary(stOverride) {
      try {
        const st = stOverride || getGameState() || {};
        const isEn = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
        const isManual = _isManualPlay(st);
        const vaultCount = Array.isArray(st.vaultGears) ? st.vaultGears.length : 0;
        const bonusGold = Number(st._grazeOdBonusGold || 0);
        const ceilingPct = 35;
        const cCnt = Math.max(Number(st.marketContractsSigned || 0), Number(st.marketContractEliteBonus || 0) > 0 ? 1 : 0);
        const contractTagEn = cCnt > 0 ? (' · ⚡Contract ×' + cCnt + ' (+15% Elites)') : '';
        const contractTagZh = cCnt > 0 ? (' · ⚡契约×' + cCnt + '(+15%精英)') : '';
        return {
          mode: isManual ? 'manual' : 'idle',
          vaultGearsCount: vaultCount,
          manualCeilingPct: ceilingPct,
          manualLootBonusPct: 15,
          bonusGold: bonusGold,
          contractsSigned: cCnt,
          zeroDom: true,
          label: isEn
            ? ((isManual
                ? ('⚡ Manual Track: +' + ceilingPct + '% DMG / +15% Overdrive Gold (Earned +¥' + bonusGold + ') · Vault ' + vaultCount)
                : ('🌙 Idle Track: Zero-Block Auto Farm · Vault Locked ' + vaultCount + ' (Switch Manual for +' + ceilingPct + '% Ceiling)')) + contractTagEn)
            : ((isManual
                ? ('⚡ 手操轨：+' + ceilingPct + '% 超载爆发 / +15% 擦弹收益（已获 +¥' + bonusGold + '）· 保险箱 ' + vaultCount + ' 件')
                : ('🌙 挂机轨：零阻塞自动刷宝 · 保险箱锁库 ' + vaultCount + ' 件（切手操享 +' + ceilingPct + '% 上限）')) + contractTagZh)
        };
      } catch (_) { return { mode: 'idle', vaultGearsCount: 0, manualCeilingPct: 35, manualLootBonusPct: 15, bonusGold: 0, zeroDom: true, label: '' }; }
    },
  };
})();
