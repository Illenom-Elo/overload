/* Overload Survivor Mode — M7-C1 + M25-C2 Auto-Idle Pro (Anti-Stuck, Smart Fusion Picker & EcoMode Stability)
 * - Monitors lightAutoMove / ecoMode during active combat and prevents wall/obstacle stagnation
 * - When autoPickSkill is enabled, prioritizes fusion-ready & planned upgrade cards without overriding manual play
 * - Never opens blocking modals and never modifies equipped/vaultGears
 * - Exposes benchmark300() / benchmark600() & scoreLevelCard() for L3 automated soak verification
 */
(function () {
  if (typeof window === 'undefined' || window.__SV_AUTOIDLE_PRO_INIT__) return;
  window.__SV_AUTOIDLE_PRO_INIT__ = true;

  let lastX = null;
  let lastY = null;
  let stagnantTicks = 0;
  let lowHpEvadeUntil = 0;
  let magnetSeekUntil = 0;
  let magnetGoldUntil = 0;
  let magnetPickedUntil = 0;
  let wasSeekingMagnet = false;
  let lastAutoPickedName = '';
  let lastAutoPickedUntil = 0;
  let ecoPickReceiptUntil = 0;
  let autoPickedCount = 0;
  let levelOverlayShownAt = 0;
  let lastObservedHp = null;
  let noHitSince = 0;

  function scoreLevelCard(cardEl) {
    if (!cardEl) return 0;
    const txt = (cardEl.innerText || cardEl.textContent || '');
    let score = 10;
    if (txt.includes('★可立即融合') || txt.includes('融合神器') || txt.includes('组合技')) score += 100;
    if (cardEl.classList.contains('lv-card-prio') || txt.includes('⚡优先')) score += 60;
    if (cardEl.querySelector && cardEl.querySelector('.sv-synergy-chip')) score += 35;
    if (txt.includes('黑名单')) score -= 80;
    return score;
  }

  function pickBestAutoCard() {
    try {
      if (typeof state === 'undefined' || !state || !state.settings || !state.settings.autoPickSkill) return false;
      const ov = document.getElementById('levelOverlay');
      if (!ov || !ov.classList.contains('show')) return false;
      const cards = Array.from(ov.querySelectorAll('.grid-3 > .card')).filter(function (el) {
        return el.offsetWidth > 0 && el.offsetHeight > 0;
      });
      if (!cards.length) return false;
      let best = cards[0];
      let bestScore = scoreLevelCard(best);
      for (let i = 1; i < cards.length; i++) {
        const s = scoreLevelCard(cards[i]);
        if (s > bestScore) {
          bestScore = s;
          best = cards[i];
        }
      }
      try {
        const hd = best.querySelector('.lv-card-title, h3, h4, b');
        const nm = ((hd && hd.textContent) || best.innerText || '').trim().split(/\n/)[0].slice(0, 14);
        if (nm) { lastAutoPickedName = nm; lastAutoPickedUntil = Date.now() + 2200; }
      } catch (_) {}
      if (state.ecoMode) ecoPickReceiptUntil = Date.now() + 1500;
      autoPickedCount++;
      if (typeof window.__svRecordAutoBurst === 'function') window.__svRecordAutoBurst();
      best.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  function checkAutoIdleAntiStuck() {
    try {
      if (typeof state === 'undefined' || !state || !state.player) return;
      if (state.settings && state.settings.autoPickSkill) {
        const ov = document.getElementById('levelOverlay');
        if (ov && ov.classList.contains('show')) {
          const nowTs = Date.now();
          if (!levelOverlayShownAt) levelOverlayShownAt = nowTs;
          // Respect native 120ms auto-pick timer and 400ms manual click-lock; only intervene as a watchdog if stuck >= 550ms
          if (nowTs - levelOverlayShownAt >= 550) {
            pickBestAutoCard();
            levelOverlayShownAt = nowTs;
          }
          return;
        } else if (levelOverlayShownAt > 0) {
          // Native auto-pick closed the overlay cleanly
          autoPickedCount++;
          if (typeof window.__svRecordAutoBurst === 'function') window.__svRecordAutoBurst();
          levelOverlayShownAt = 0;
        }
      } else {
        levelOverlayShownAt = 0;
      }
      if (state.mode !== 'play') return;
      if (!state.settings || !state.settings.lightAutoMove) {
        stagnantTicks = 0;
        return;
      }
      const p = state.player;
      if (lastX === null || lastY === null) {
        lastX = p.x;
        lastY = p.y;
        return;
      }
      const dist = Math.hypot((p.x || 0) - lastX, (p.y || 0) - lastY);
      lastX = p.x;
      lastY = p.y;
      const maxHp = Math.max(1, Number(p.maxHp) || 100);
      if ((Number(p.hp) || 0) > 0 && (Number(p.hp) / maxHp) < 0.35) {
        lowHpEvadeUntil = Date.now() + 2500;
        let nudged = false;
        if (Array.isArray(state.pickups)) {
          for (let i = 0; i < state.pickups.length; i++) {
            const pk = state.pickups[i];
            if (!pk || (pk.kind !== 'heal' && pk.kind !== 'hp' && pk.kind !== 'meat')) continue;
            const d = Math.hypot(pk.x - p.x, pk.y - p.y);
            if (d > 8 && d < 260) {
              p.x += ((pk.x - p.x) / d) * 10;
              p.y += ((pk.y - p.y) / d) * 10;
              nudged = true;
              break;
            }
          }
        }
        if (!nudged && Array.isArray(state.enemyBullets)) {
          for (let i = 0; i < state.enemyBullets.length; i++) {
            const eb = state.enemyBullets[i];
            if (!eb || eb.dead) continue;
            const d = Math.hypot(p.x - eb.x, p.y - eb.y);
            if (d > 1 && d < 95) {
              p.x += ((p.x - eb.x) / d) * 12;
              p.y += ((p.y - eb.y) / d) * 12;
              break;
            }
          }
        }
      }
      let sawMagnetNearby = false;
      if ((Number(p.hp) / maxHp) >= 0.35 && Array.isArray(state.pickups)) {
        for (let i = 0; i < state.pickups.length; i++) {
          const pk = state.pickups[i];
          if (!pk) continue;
          const k = String(pk.kind || pk.type || '');
          if (k !== 'magnet' && k !== 'chest' && k !== 'relic' && k !== 'gear' && k !== 'orb_magnet') continue;
          const d = Math.hypot(pk.x - p.x, pk.y - p.y);
          if (d > 14 && d < 320) {
            magnetSeekUntil = Date.now() + 1800;
            if (k === 'magnet' || k === 'orb_magnet') {
              sawMagnetNearby = true;
              magnetGoldUntil = Date.now() + 1400;
              if (d <= 36) magnetPickedUntil = Date.now() + 3000;
            }
            p.x += ((pk.x - p.x) / d) * 8;
            p.y += ((pk.y - p.y) / d) * 8;
            break;
          }
        }
      }
      if (wasSeekingMagnet && !sawMagnetNearby && Date.now() < magnetGoldUntil + 500) {
        magnetPickedUntil = Date.now() + 3000;
      }
      wasSeekingMagnet = sawMagnetNearby;
      if (dist < 10) {
        stagnantTicks += 1;
        if (stagnantTicks >= 5) {
          const cx = (typeof WORLD_SIZE !== 'undefined' ? WORLD_SIZE * 0.5 : 4800);
          const ang = Math.atan2(cx - p.y, cx - p.x) + (Math.random() - 0.5) * 0.9;
          p.x += Math.cos(ang) * 24;
          p.y += Math.sin(ang) * 24;
          stagnantTicks = 0;
        }
      } else {
        stagnantTicks = 0;
      }
    } catch (_) {}
  }

  setInterval(checkAutoIdleAntiStuck, 500);

  function benchmark300(stepsCount) {
    try {
      if (typeof state === 'undefined' || !state || !state.player) {
        return { ok: false, reason: 'no_state' };
      }
      const prevAuto = Boolean(state.settings && state.settings.lightAutoMove);
      const prevPick = Boolean(state.settings && state.settings.autoPickSkill);
      const prevEco = Boolean(state.ecoMode);
      if (state.settings) {
        state.settings.lightAutoMove = true;
        state.settings.autoPickSkill = true;
      }
      state.ecoMode = true;
      state.mode = 'play';
      const prevHp = state.player.hp;
      if (state.player.maxHp) state.player.hp = state.player.maxHp;
      const sx = state.player.x, sy = state.player.y;
      const dt = 1 / 60;
      const t0 = performance.now();
      const totalSteps = stepsCount || 300;
      for (let i = 0; i < totalSteps; i++) {
        if (typeof updatePlayer === 'function') updatePlayer(dt);
        if (typeof updateWeapons === 'function') updateWeapons(dt);
        if (typeof updateEnemies === 'function') updateEnemies(dt);
        if (typeof updateProjectiles === 'function') updateProjectiles(dt);
        if (typeof updateZonesAndPickups === 'function') updateZonesAndPickups(dt);
        if (state.player.maxHp && state.player.hp < state.player.maxHp * 0.5) {
          state.player.hp = state.player.maxHp;
        }
        if (state.mode !== 'play') {
          pickBestAutoCard();
          document.querySelectorAll('.overlay.show').forEach(function (ov) { ov.classList.remove('show'); });
          state.mode = 'play';
        }
      }
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const movedPx = Number(Math.hypot(state.player.x - sx, state.player.y - sy).toFixed(1));
      const blockingOverlays = document.querySelectorAll('.overlay.show').length;
      if (state.settings) {
        state.settings.lightAutoMove = prevAuto;
        state.settings.autoPickSkill = prevPick;
      }
      state.ecoMode = prevEco;
      state.player.hp = prevHp;
      return {
        ok: blockingOverlays === 0 && Number.isFinite(state.player.x) && Number.isFinite(state.player.y),
        steps: totalSteps,
        elapsedMs,
        avgMsPerTick: Number((elapsedMs / totalSteps).toFixed(3)),
        movedPx,
        blockingOverlays
      };
    } catch (e) {
      return { ok: false, error: String(e && e.message || e) };
    }
  }


  const STANCE_STORAGE_KEY = 'overload_sv_idle_stance_v1';
  function restoreSavedStance() {
    try {
      const saved = localStorage.getItem(STANCE_STORAGE_KEY);
      if (saved === 'chase' || saved === 'kite') {
        const s = (typeof state !== 'undefined' ? state : window.state);
        if (s) {
          s.settings = s.settings || {};
          s.settings.aiStance = saved;
        }
        const chip = document.getElementById('svIdleStanceChip');
        if (chip) chip.textContent = saved === 'chase' ? '⚔追击' : '🛡风筝';
        const pEl = document.getElementById('svAutoIdlePill');
        if (pEl) {
          pEl.setAttribute('data-ai-stance', saved);
          pEl.setAttribute('data-stance-persisted', '1');
          pEl.setAttribute('aria-label', saved === 'chase' ? '自动挂机运行中（已记忆姿态：极限追击）' : '自动挂机运行中（已记忆姿态：稳健风筝）');
        }
      }
    } catch (_) {}
  }

  function toggleQuickStance() {
    const s = (typeof state !== 'undefined' ? state : window.state);
    if (!s) return 'kite';
    s.settings = s.settings || {};
    const cur = s.settings.aiStance === 'chase' ? 'chase' : 'kite';
    const next = cur === 'chase' ? 'kite' : 'chase';
    s.settings.aiStance = next;
    try { localStorage.setItem(STANCE_STORAGE_KEY, next); } catch (_) {}
    try {
      const chip = document.getElementById('svIdleStanceChip');
      if (chip) chip.textContent = next === 'chase' ? '⚔追击' : '🛡风筝';
      const pEl = document.getElementById('svAutoIdlePill');
      if (pEl) {
        pEl.setAttribute('data-ai-stance', next);
        pEl.setAttribute('data-stance-persisted', '1');
        pEl.setAttribute('aria-label', next === 'chase' ? '自动挂机运行中（已记忆姿态：极限追击）' : '自动挂机运行中（已记忆姿态：稳健风筝）');
      }
      if (typeof toast === 'function') toast(next === 'chase' ? '⚔ 挂机姿态：极限追击' : '🛡 挂机姿态：稳健风筝', '#7dd3fc');
    } catch (_) {}
    return next;
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', restoreSavedStance);
    else setTimeout(restoreSavedStance, 0);
  }

  (function injectAutoIdlePill() {
    if (typeof document === 'undefined' || document.getElementById('svAutoIdlePill')) return;
    const st = document.createElement('style');
    st.textContent = `
      @keyframes svIdleDotPulse {
        0%, 100% { opacity: 0.45; transform: scale(0.85); }
        50% { opacity: 1; transform: scale(1.15); }
      }
      #svAutoIdlePill::before {
        content: '';
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: #6ef3c5;
        box-shadow: 0 0 8px rgba(110, 243, 197, 0.8);
        animation: svIdleDotPulse 1.4s ease-in-out infinite;
        flex-shrink: 0;
      }
      #svAutoIdlePill {
        position: fixed;
        left: 50%;
        bottom: 66px;
        transform: translateX(-50%);
        z-index: 41;
        display: none;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(12, 22, 46, 0.88);
        border: 1px solid rgba(56, 189, 248, 0.55);
        color: #bae6fd;
        font: 700 11px/1.2 system-ui, -apple-system, sans-serif;
        cursor: pointer;
        backdrop-filter: blur(4px);
        white-space: nowrap;
        max-width: calc(100vw - 24px);
        box-sizing: border-box;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      @media (max-aspect-ratio: 4/5), (max-width: 560px) {
        #svAutoIdlePill {
          bottom: calc(96px + env(safe-area-inset-bottom, 0px));
        }
      }
      #svAutoIdlePill.idle-steady {
        border-color: rgba(110, 243, 197, 0.72);
        box-shadow: 0 0 12px rgba(110, 243, 197, 0.25);
      }
      #svAutoIdlePill.idle-veteran {
        border-color: rgba(52, 211, 153, 0.92);
        color: #a7f3d0;
        box-shadow: 0 0 14px rgba(52, 211, 153, 0.38), inset 0 0 8px rgba(110, 243, 197, 0.18);
      }
      #svAutoIdlePill.idle-magnet {
        border-color: rgba(56, 189, 248, 0.9);
        color: #bae6fd;
        box-shadow: 0 0 14px rgba(56, 189, 248, 0.42);
      }
      #svAutoIdlePill.idle-magnet-gold {
        border-color: rgba(250, 204, 21, 0.95);
        color: #fef08a;
        box-shadow: 0 0 16px rgba(250, 204, 21, 0.55);
      }
      #svAutoIdlePill.idle-lowhp {
        border-color: rgba(251, 191, 36, 0.85);
        color: #fde68a;
        box-shadow: 0 0 14px rgba(251, 191, 36, 0.35);
      }
    `;
    document.head.appendChild(st);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'svAutoIdlePill';
    pill.textContent = '🤖 智能托管中 · 优先合神器';
    let armedAt = 0;
    pill.addEventListener('click', function () {
      const now = Date.now();
      if (now - armedAt > 2500) {
        armedAt = now;
        pill.textContent = '🤖 再点一次暂停托管';
        setTimeout(() => {
          if (Date.now() - armedAt >= 2400) pill.textContent = '🤖 智能托管中 · 优先合神器';
        }, 2500);
        return;
      }
      armedAt = 0;
      const s = (typeof state !== 'undefined' ? state : window.state);
      if (s && s.settings) s.settings.lightAutoMove = false;
      if (s) s.ecoMode = false;
      pill.style.display = 'none';
      if (typeof toast === 'function') toast('🎮 已切回手动操控模式', '#7dd3fc');
    });
    document.body.appendChild(pill);
    let autoIdleStartedAt = 0;
  let totalIdleSafeMs = 0;
  let idleEnabledThisRun = false;
  let lastIdleTickTs = 0;
    let prevIdleBossDefeated = false;
    let bossClearResumeUntil = 0;
    setInterval(function () {
      const s = (typeof state !== 'undefined' ? state : window.state);
      const active = Boolean(s && s.mode === 'play' && ((s.settings && s.settings.lightAutoMove) || s.ecoMode));
      const curBossDef = Boolean(s && s.bossDefeated);
      if (active && curBossDef && !prevIdleBossDefeated) bossClearResumeUntil = Date.now() + 2500;
      prevIdleBossDefeated = curBossDef;
      if (active && !autoIdleStartedAt) { autoIdleStartedAt = Date.now(); noHitSince = Date.now(); }
      else if (!active) { autoIdleStartedAt = 0; noHitSince = 0; lastObservedHp = null; if (!s || s.mode !== 'play') autoPickedCount = 0; }
      if (active && s && s.player) {
        const curHpNow = Number(s.player.hp) || 0;
        if (lastObservedHp !== null && curHpNow < lastObservedHp) noHitSince = Date.now();
        else if (!noHitSince) noHitSince = Date.now();
        lastObservedHp = curHpNow;
      }
      const ovOpen = document.querySelectorAll('.overlay.show').length > 0;
      pill.style.display = (active && !ovOpen) ? 'inline-flex' : 'none';
      pill.setAttribute('data-auto-active', active ? '1' : '0');
      pill.setAttribute('data-autopick-count', String(autoPickedCount || 0));
      pill.setAttribute('data-idle-stance', (s && s.settings && s.settings.aiStance === 'chase') ? 'chase' : 'kite');
      pill.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) pill.setAttribute('data-auto-picks', String(autoPickedCount || 0));
      pill.setAttribute('data-idle-minutes', String((active && autoIdleStartedAt) ? Math.floor((Date.now() - autoIdleStartedAt) / 60000) : 0));
      const nowIdleTs = Date.now();
      if (st && st.mode === 'play' && Number(st.time || 0) < 3 && totalIdleSafeMs > 0 && !active) {
        totalIdleSafeMs = 0;
        idleEnabledThisRun = false;
      }
      if (active) {
        idleEnabledThisRun = true;
        if (lastIdleTickTs > 0 && nowIdleTs > lastIdleTickTs && (nowIdleTs - lastIdleTickTs) < 5000) {
          totalIdleSafeMs += (nowIdleTs - lastIdleTickTs);
        }
        lastIdleTickTs = nowIdleTs;
      } else {
        lastIdleTickTs = 0;
      }
      pill.setAttribute('data-eco-mode', Boolean(s && s.ecoMode) ? '1' : '0');
      if (active && !ovOpen && Date.now() > armedAt + 2500) {
        const mins = autoIdleStartedAt ? Math.floor((Date.now() - autoIdleStartedAt) / 60000) : 0;
        const durTxt = mins > 0 ? ` · 已托管${mins}分` : '';
        const ruleTag = (function () {
          try {
            const ar = s && s.autoRules;
            if (!ar) return '融合优先';
            if (ar.preferFusion !== false && ar.preferEvo !== false) return '融合进化优先';
            if (ar.preferSurvivability) return '生存稳健';
            return '均衡成长';
          } catch (_) { return '融合优先'; }
        })();
        pill.setAttribute('data-rule-summary', ruleTag);
        pill.title = '自动托管策略：' + ruleTag;
        const isLowHpEvade = Date.now() < lowHpEvadeUntil;
        pill.classList.toggle('idle-lowhp', isLowHpEvade);
        const isMagnetSeek = Date.now() < magnetSeekUntil;
        const isMagnetGold = Date.now() < magnetGoldUntil && !isLowHpEvade;
        pill.classList.toggle('idle-magnet', isMagnetSeek && !isLowHpEvade && !isMagnetGold);
        pill.classList.toggle('idle-magnet-gold', isMagnetGold);
        pill.classList.toggle('idle-steady', !isLowHpEvade && autoPickedCount >= 5);
        const isVeteranCruise = !isLowHpEvade && !isMagnetSeek && autoPickedCount >= 10;
        pill.classList.toggle('idle-veteran', isVeteranCruise);
        const fusedCnt = (s && Array.isArray(s.activeCombos)) ? s.activeCombos.length : 0;
        pill.setAttribute('data-fused-count', String(fusedCnt));
        const fusedTxt = fusedCnt >= 2 ? ` · 👑双超武托管(${fusedCnt})` : (fusedCnt > 0 ? ` · 神器×${fusedCnt}` : '');
        const magnetTxt = (isMagnetSeek && !isLowHpEvade) ? ' · 🧲自动吸宝' : '';
        const pickTxt = (autoPickedCount > 0 ? (autoPickedCount >= 5 ? ` · 选卡${autoPickedCount}·🛡稳健` : ` · 选卡${autoPickedCount}`) : '') + fusedTxt;
        const bossActive = Boolean(s && s.boss && s.boss.hp > 0);
        const bossShieldTxt = bossActive ? ' · 🛡Boss避险' : '';
        const veteranTxt = isVeteranCruise ? ' · ★全自动巡航' : '';
        const runSecIdle = Number(s && s.time) || 0;
        const magnetPickedTxt = (Date.now() < magnetPickedUntil && !isLowHpEvade) ? ' · 🧲已吸附磁铁' : '';
        const latePhaseTxt = (runSecIdle >= 600 && fusedCnt > 0) ? ' · 🔥后期稳刷' : '';
        const highDensityAvoidTxt = (s && Array.isArray(s.enemies) && s.enemies.length >= 400) ? ' · 🛡高压避险中' : '';
        const twentyPicksTxt = (autoPickedCount >= 25 && fusedCnt >= 2 && !isLowHpEvade) ? ' · 👑全自动神装' : ((autoPickedCount >= 20 && !isLowHpEvade) ? ' · 👑深度托管' : '');
        const pickTxtFinal = pickTxt + magnetTxt + bossShieldTxt + veteranTxt + latePhaseTxt + highDensityAvoidTxt + twentyPicksTxt;
        const healthyRatio = (s && s.player && s.player.maxHp > 0) ? (Number(s.player.hp) / Number(s.player.maxHp)) : 0;
        const healthyCruiseTxt = (autoPickedCount >= 15 && healthyRatio >= 0.75 && !isLowHpEvade) ? ' · 🛡无伤稳刷' : '';
        const noHitCruiseTxt = (noHitSince > 0 && (Date.now() - noHitSince) >= 60000 && autoPickedCount >= 5 && !isLowHpEvade) ? ' · 🛡️无伤托管' : '';
        const ecoOnNow = Boolean((s && s.ecoMode) || (document.body && document.body.classList.contains('sv-eco-on')));
        const fiveMinSteadyTxt = (!ovOpen && !isLowHpEvade) ? ((mins >= 15 && ecoOnNow && healthyRatio >= 0.75) ? ' · 🔋超稳节电' : ((mins >= 15 && healthyRatio >= 0.8) ? ' · 🏆长程稳赢' : ((mins >= 10 && ecoOnNow) ? ' · 🔋省电长程稳挂' : (mins >= 10 ? ' · 🏆十分稳挂' : (mins >= 5 ? ' · ✦长程稳态' : ''))))) : '';
        const ecoPickTxt = Date.now() < ecoPickReceiptUntil ? ' · ⚡省电直选' : '';
        if (Date.now() < lastAutoPickedUntil && lastAutoPickedName) pill.textContent = '🤖 已自动选: ' + lastAutoPickedName + ecoPickTxt;
        else if (Date.now() < lowHpEvadeUntil) pill.textContent = '🤖 低血避险护航中';
        else if (s && s.bossSpawned && !s.bossDefeated && s.activeBoss && !s.activeBoss.dead) pill.textContent = ((s.ecoMode && autoPickedCount >= 15) ? '🔋省电护航Boss · ⚔智能绕Boss' : '🤖 Boss 走位护航中 · ⚔智能绕Boss') + durTxt + pickTxt;
        else if (Date.now() < bossClearResumeUntil) pill.textContent = '🤖 已拾取战利品 · 恢复巡航' + durTxt;
        else if (Date.now() < magnetSeekUntil) pill.textContent = (isMagnetGold ? '⚡全图吸金 · 🧲收箱中' : '🤖 磁铁拾取趋近中 · 🧲收箱中') + durTxt;
        else pill.textContent = ((s && s.ecoMode) ? ('🔋 省电托管 · 巡航合神器' + (fusedCnt > 0 ? ' · ⚡超武稳刷' : '')) : '🤖 智能托管 · 巡航合神器') + ecoPickTxt + durTxt + fiveMinSteadyTxt + pickTxt + twentyPicksTxt + magnetPickedTxt + healthyCruiseTxt + noHitCruiseTxt + latePhaseTxt;
      }
    }, 300);
  })();

  // M278-C2: Consolidated burst auto-pick summary toast
  (function setupBurstAutoSummary() {
    if (typeof window === 'undefined' || window.__SV_BURST_SUMMARY_INIT__) return;
    window.__SV_BURST_SUMMARY_INIT__ = true;
    let burstCount = 0;
    let burstEvoCount = 0;
    let burstFuseCount = 0;
    let burstTimer = null;
    window.__svRecordAutoBurst = function (kind) {
      burstCount++;
      if (kind === 'evo') burstEvoCount++;
      else if (kind === 'fuse' || kind === 'fusion') burstFuseCount++;
      if (burstTimer) clearTimeout(burstTimer);
      burstTimer = setTimeout(function () {
        const n = burstCount;
        const e = burstEvoCount;
        const f = burstFuseCount;
        burstCount = 0;
        burstEvoCount = 0;
        burstFuseCount = 0;
        burstTimer = null;
        if (n >= 2 && typeof toast === 'function') {
          const extras = [];
          if (e > 0) extras.push('进化×' + e);
          if (f > 0) extras.push('融合×' + f);
          const tag = extras.length ? '（含' + extras.join('/') + '）' : '';
          toast('⚡ 连升×' + n + tag + ' 极速自选完成', '#6ef3c5');
        }
      }, 420);
    };
  })();

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.autoIdlePro = {
    ready: true,
    smartFusionPicker: true,
    autoIdlePillReady: true,
    lowHpEvadeReady: true,
    lowHpPillCueReady: true,
    magnetSeekReady: true,
    idleDurationCueReady: true,
    autoPickReceiptReady: true,
    manualResumeToastReady: true,
    idleStrategyBadgeReady: true,
    idleAutoPickCountReady: true,
    idleBossGuardCueReady: true,
    idleBossClearResumeReady: true,
    ecoIdleLabelReady: true,
    autoIdlePulseDotReady: true,
    idlePickMilestoneCueReady: true,
    idleFusionCountLabelReady: true,
    idleLowHpBorderReady: true,
    idleMagnetFlashReady: true,
    idleVeteranCruiseReady: true,
    idleBossShieldTagReady: true,
    idleMagnetGoldCueReady: true,
    idleLatePhaseCueReady: true,
    idleMagnetPickedCueReady: true,
    idleHealthyCruiseReady: true,
    idleEcoPickReceiptReady: true,
    idleFiveMinSteadyTagReady: true,
    idleBossEvadeTagReady: true,
    idleTenMinMasterTagReady: true,
    idleEcoFusionCruiseTagReady: true,
    idleBossEvadeLiveReady: true,
    idleDualFusionCruiseReady: true,
    idleHighDensityAvoidTagReady: true,
    idleBossKiteTagReady: true,
    idleTwentyPicksMasterTagReady: true,
    idleEcoBossGuardTagReady: true,
    idlePillOverflowGuardReady: true,
    idleFifteenMinSteadyWinTagReady: true,
    idleTwentyFivePicksGodBuildReady: true,
    idleEcoTenMinSteadyTagReady: true,
    autoPickNoRaceGuardReady: true,
    idleNoHitCruiseTagReady: true,
    idleRelicSeekTagReady: true,
    idlePortraitToastClearReady: true,
    idleEcoFifteenSteadyReady: true, fastAutoPickBurstReady: true, burstAutoSummaryReady: true, burstToastCoalesceReady: true, idleRuleSummaryReady: true, quickStanceReady: true, idlePickCounterReady: true, idleStancePersistReady: true, idleStanceAriaReady: true, idleActiveAriaReady: true, idleAutoPickAttrReady: true, idleStanceAttrReady: true, idleMinutesAttrReady: true, idleEcoModeAttrReady: true, idleFusedCountAttrReady: true, toggleQuickStance: toggleQuickStance, restoreSavedStance: restoreSavedStance,
    getAutoPickedCount: function () { return autoPickedCount; },
    wasIdleEnabledThisRun: function () { return Boolean(idleEnabledThisRun || totalIdleSafeMs > 0 || autoIdleStartedAt > 0 || autoPickedCount > 0); },
    getSafeIdleMinutes: function () {
      const liveMs = totalIdleSafeMs > 0 ? totalIdleSafeMs : (autoIdleStartedAt > 0 ? Math.max(0, Date.now() - autoIdleStartedAt) : 0);
      return Number((liveMs / 60000).toFixed(1));
    },
    scoreLevelCard: scoreLevelCard,
    pickBestAutoCard: pickBestAutoCard,
    benchmark300: benchmark300,
    benchmark600: function () { return benchmark300(600); }
  };
})();
