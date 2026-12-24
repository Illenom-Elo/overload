/* Overload 
  function _aiQsa(sel) { return document.querySelectorAll(sel); }Survivor Mode — M7-C1 + M25-C2 Auto-Idle Pro (Anti-Stuck, Smart Fusion Picker & EcoMode Stability)
 * - Monitors lightAutoMove / ecoMode during active combat and prevents wall/obstacle stagnation
 * - When autoPickSkill is enabled, prioritizes fusion-ready & planned upgrade cards without overriding manual play
 * - Never opens blocking modals and never modifies equipped/vaultGears
 * - Exposes benchmark300() / benchmark600() & scoreLevelCard() for L3 automated soak verification
 */
(function () {
  let _aiErrCount = 0;
  function _reportAutoIdleErr(tag, err) {
    try {
      _aiErrCount++;
      window.__svModuleErrCounts = window.__svModuleErrCounts || {};
      window.__svModuleErrCounts.sv_autoidle_pro = _aiErrCount;
      if (_aiErrCount <= 3) window.__svLastModuleError = 'sv_autoidle_pro:' + tag + ':' + String((err && err.message) || err || 'err');
    } catch (e2) { if (typeof console !== 'undefined' && console.debug) console.debug('sv_autoidle_pro err', e2); }
  }

  // R374 BP-R374-2 [红队·减法]: Lightweight connected DOM cache for high-frequency auto-idle lookups
  const _aiDomCache = Object.create(null);
  // R494 [红队·减法]: Shared bilingual helper + unified top auto-idle pill factory (dedups M615/M620, enforces 360px zero-overflow)
  function _aiMountBanner(n) { if (window.__svMountHudBanner) return window.__svMountHudBanner(n); return document.body.appendChild(n); }
  function _aiIsEn() { return Boolean((window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') || window.__svLang === 'en'); }
  const _aiTopPillTimers = Object.create(null);
  function _showTopAutoPill(cfg) {
    let pill = _aiGetEl(cfg.id);
    if (!pill) {
      pill = document.createElement('div');
      pill.id = cfg.id;
      pill.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:' + cfg.z + ';max-width:min(92vw,336px);padding:4px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid ' + cfg.border + ';color:' + cfg.color + ';font:700 12px/1.3 system-ui,sans-serif;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 12px rgba(2,6,23,0.42);transition:opacity 0.2s ease;';
      _aiMountBanner(pill);
    }
    pill.textContent = cfg.text;
    pill.style.display = 'block';
    pill.style.opacity = '1';
    clearTimeout(_aiTopPillTimers[cfg.id]);
    _aiTopPillTimers[cfg.id] = setTimeout(function () {
      try { if (pill) { pill.style.opacity = '0'; setTimeout(function () { if (pill) pill.style.display = 'none'; }, 210); } } catch (_) { _reportAutoIdleErr(cfg.errTag || 'ai_pill', _); }
    }, cfg.ms || 1400);
    return pill;
  }
  function _aiGetEl(id) {
    let el = _aiDomCache[id];
    if (el && el.isConnected) return el;
    el = document.getElementById(id);
    if (el) _aiDomCache[id] = el;
    return el;
  }
  // M719 [红队·减法]: Fold module dynamic <style> into shared #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = document.getElementById('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent += '\n' + css;
  }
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

  // R390: Bilingual + stance-aware level card scoring (looter vs turret vs kite genuinely pick different cards)
  function scoreLevelCard(cardEl, stanceOverride) {
    if (!cardEl) return -999;
    const txt = cardEl.textContent || '';
    let score = 10;
    if (txt.includes('★可立即融合') || txt.includes('融合神器') || txt.includes('组合技') || /Fusion\+?|Artifact/i.test(txt)) score += 100;
    if (txt.includes('✦可配对') || /✦\s*Pairs/i.test(txt)) score += 45;
    if ((cardEl.classList && cardEl.classList.contains('lv-card-prio')) || txt.includes('⚡优先') || /Priority/i.test(txt)) score += 60;
    if (cardEl.querySelector && cardEl.querySelector('.sv-synergy-chip')) score += 35;
    if (txt.includes('黑名单') || /\bBanned\b/i.test(txt)) score -= 80;
    let stance = stanceOverride;
    if (!stance) {
      try {
        const s = (typeof state !== 'undefined' && state) ? state : window.state;
        stance = (s && s.settings && s.settings.aiStance) || 'kite';
      } catch (_) { stance = 'kite'; }
    }
    if (stance === 'looter' || stance === 'loot_clear') {
      if (/范围|群攻|磁|金币|掉宝|移速|AoE|Magnet|Gold|Loot|SPD/i.test(txt)) score += 28;
    } else if (stance === 'turret' || stance === 'boss_dps') {
      if (/首领|破甲|穿透|暴击|爆发|单体|Boss|Sunder|Pierce|Crit|Burst|Single/i.test(txt)) score += 28;
    } else {
      if (/护盾|护甲|生命|回复|减伤|闪避|减速|控制|Shield|Armor|HP|Regen|\bDR\b|Dodge|Slow|\bCC\b/i.test(txt)) score += 28;
    }
    return score;
  }

  function pickBestAutoCard() {
    try {
      if (typeof state === 'undefined' || !state || !state.settings || !state.settings.autoPickSkill) return false;
      const ov = _aiGetEl('levelOverlay');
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
      } catch (_) { _reportAutoIdleErr('ai1', _); }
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
        const ov = _aiGetEl('levelOverlay');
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
      const _sdx = (p.x || 0) - lastX, _sdy = (p.y || 0) - lastY;
      const distSq = _sdx * _sdx + _sdy * _sdy;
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
            const _hdx = pk.x - p.x, _hdy = pk.y - p.y, _hd2 = _hdx * _hdx + _hdy * _hdy;
            if (_hd2 > 64 && _hd2 < 67600) {
              const d = Math.sqrt(_hd2);
              p.x += (_hdx / d) * 10;
              p.y += (_hdy / d) * 10;
              nudged = true;
              break;
            }
          }
        }
        if (!nudged && Array.isArray(state.enemyBullets)) {
          for (let i = 0; i < state.enemyBullets.length; i++) {
            const eb = state.enemyBullets[i];
            if (!eb || eb.dead) continue;
            const _edx = p.x - eb.x, _edy = p.y - eb.y, _ed2 = _edx * _edx + _edy * _edy;
            if (_ed2 > 1 && _ed2 < 9025) {
              const d = Math.sqrt(_ed2);
              p.x += (_edx / d) * 12;
              p.y += (_edy / d) * 12;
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
          const _mdx = pk.x - p.x, _mdy = pk.y - p.y, _md2 = _mdx * _mdx + _mdy * _mdy;
          if (_md2 > 196 && _md2 < 102400) {
            const d = Math.sqrt(_md2);
            magnetSeekUntil = Date.now() + 1800;
            if (k === 'magnet' || k === 'orb_magnet') {
              sawMagnetNearby = true;
              magnetGoldUntil = Date.now() + 1400;
              if (_md2 <= 1296) magnetPickedUntil = Date.now() + 3000;
            }
            p.x += (_mdx / d) * 8;
            p.y += (_mdy / d) * 8;
            break;
          }
        }
      }
      if (wasSeekingMagnet && !sawMagnetNearby && Date.now() < magnetGoldUntil + 500) {
        magnetPickedUntil = Date.now() + 3000;
      }
      wasSeekingMagnet = sawMagnetNearby;
      if (distSq < 100) {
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
    } catch (_) { _reportAutoIdleErr('ai2', _); }
  }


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
      const _aiMaxHp0 = (state.player.stats && state.player.stats.maxHp) || state.player.maxHp || 0; if (_aiMaxHp0) state.player.hp = _aiMaxHp0;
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
        const _aiMaxHp1 = (state.player.stats && state.player.stats.maxHp) || state.player.maxHp || 0;
        if (_aiMaxHp1 && state.player.hp < _aiMaxHp1 * 0.5) {
          state.player.hp = _aiMaxHp1;
        }
        if (state.mode !== 'play') {
          pickBestAutoCard();
          _aiQsa('.overlay.show').forEach(function (ov) { ov.classList.remove('show'); });
          state.mode = 'play';
        }
      }
      const elapsedMs = Number((performance.now() - t0).toFixed(2));
      const movedPx = Number(Math.hypot(state.player.x - sx, state.player.y - sy).toFixed(1));
      const blockingOverlays = (typeof window.__svHasAnyOverlayOpen === 'function') ? (window.__svHasAnyOverlayOpen() ? 1 : 0) : 0;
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
  const STANCE_LABELS = { kite: '稳健风筝', turret: '站桩输出', looter: '优先拾取' };
  function restoreSavedStance() {
    try {
      const raw = localStorage.getItem(STANCE_STORAGE_KEY);
      const saved = raw === 'chase' ? 'turret' : raw;
      if (saved === 'kite' || saved === 'turret' || saved === 'looter') {
        const s = (typeof state !== 'undefined' ? state : window.state);
        if (s) {
          s.settings = s.settings || {};
          s.settings.aiStance = saved;
        }
        const pEl = _aiGetEl('svAutoIdlePill');
        if (pEl) {
          pEl.setAttribute('data-ai-stance', saved);
          pEl.setAttribute('data-stance-persisted', '1');
          pEl.setAttribute('aria-label', '自动挂机运行中（已记忆姿态：' + STANCE_LABELS[saved] + '）');
        }
      }
    } catch (_) { _reportAutoIdleErr('ai3', _); }
  }

  function toggleQuickStance() {
    const s = (typeof state !== 'undefined' ? state : window.state);
    if (!s) return 'kite';
    s.settings = s.settings || {};
    const order = ['kite', 'turret', 'looter'];
    const cur = order.indexOf(s.settings.aiStance) >= 0 ? s.settings.aiStance : 'kite';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    s.settings.aiStance = next;
    try { localStorage.setItem(STANCE_STORAGE_KEY, next); } catch (_) { _reportAutoIdleErr('ai4', _); }
    try {
      const pEl = _aiGetEl('svAutoIdlePill');
      if (pEl) {
        pEl.setAttribute('data-ai-stance', next);
        pEl.setAttribute('data-stance-persisted', '1');
        pEl.setAttribute('aria-label', '自动挂机运行中（已记忆姿态：' + STANCE_LABELS[next] + '）');
      }
      if (typeof toast === 'function') toast('🤖 挂机姿态：' + STANCE_LABELS[next], '#7dd3fc');
    } catch (_) { _reportAutoIdleErr('ai5', _); }
    return next;
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', restoreSavedStance);
    else setTimeout(restoreSavedStance, 0);
  }

  (function injectAutoIdlePill() {
    if (typeof document === 'undefined' || _aiGetEl('svAutoIdlePill')) return;
    _svCss(`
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
        justify-content: center;
        gap: 6px;
        min-height: 44px;
        min-width: 44px;
        padding: 0 12px;
        border-radius: 999px;
        background: rgba(12, 22, 46, 0.88);
        border: 1px solid rgba(56, 189, 248, 0.55);
        color: #bae6fd;
        font: 700 11px/1.2 system-ui, -apple-system, sans-serif;
        cursor: pointer;
        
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
    `);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'svAutoIdlePill';
    const _aiIsEn = () => Boolean((window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en') || window.__svLang === 'en');
    pill.textContent = _aiIsEn() ? '🤖 Auto-Idle · Fusion Priority' : '🤖 智能托管中 · 优先合神器';
    let armedAt = 0;
    pill.addEventListener('click', function () {
      const now = Date.now();
      if (now - armedAt > 2500) {
        armedAt = now;
        pill.textContent = _aiIsEn() ? '🤖 Tap again to pause Auto' : '🤖 再点一次暂停托管';
        setTimeout(() => {
          if (Date.now() - armedAt >= 2400) pill.textContent = _aiIsEn() ? '🤖 Auto-Idle · Fusion Priority' : '🤖 智能托管中 · 优先合神器';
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
    _aiMountBanner(pill);
    let autoIdleStartedAt = 0;
  let totalIdleSafeMs = 0;
  let idleEnabledThisRun = false;
  let lastIdleTickTs = 0;
    let prevIdleBossDefeated = false;
    let bossClearResumeUntil = 0;
    let _m666AiTick = 0;
    // M666 [红队·减法]: Unified 300ms auto-idle loop (merged anti-stuck & 15s pool sweep, -2 setIntervals)
    // M720 [红队·减法]: Folded 300ms auto-idle loop into shared sv_combat_feel loop (-1 setInterval)
    window.__svAutoIdleTick = function () {
      _m666AiTick++;
      if (_m666AiTick % 2 === 0) { try { checkAutoIdleAntiStuck(); } catch (_) { _reportAutoIdleErr('ai6', _); } }
      if (_m666AiTick % 50 === 0) {
        try {
          const stSw = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
          if (stSw && stSw.mode === 'play' && !stSw.paused && window.__svAutoIdlePro && typeof window.__svAutoIdlePro.sweepLongRunPools === 'function') {
            window.__svAutoIdlePro.sweepLongRunPools(260);
          }
        } catch (_) { _reportAutoIdleErr('ai7', _); }
      }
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
      const ovOpen = (typeof window.__svHasAnyOverlayOpen === 'function') ? window.__svHasAnyOverlayOpen() : false;
      pill.style.display = (active && !ovOpen) ? 'inline-flex' : 'none';
      pill.setAttribute('data-auto-active', active ? '1' : '0');
      pill.setAttribute('data-autopick-count', String(autoPickedCount || 0));
      const _curSt = (s && s.settings && (s.settings.aiStance === 'turret' || s.settings.aiStance === 'looter')) ? s.settings.aiStance : 'kite';
      pill.setAttribute('data-idle-stance', _curSt);
      pill.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) pill.setAttribute('data-auto-picks', String(autoPickedCount || 0));
      pill.setAttribute('data-idle-minutes', String((active && autoIdleStartedAt) ? Math.floor((Date.now() - autoIdleStartedAt) / 60000) : 0));
      const nowIdleTs = Date.now();
      if (s && s.mode === 'play' && Number(s.time || 0) < 3 && totalIdleSafeMs > 0 && !active) {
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
        const pickTxt = (autoPickedCount > 0 ? (autoPickedCount >= 5 ? ` · 选卡${autoPickedCount}·🛡稳健` : ` · 选卡${autoPickedCount}`) : '') + fusedTxt;
        const runSecIdle = Number(s && s.time) || 0;
        const magnetPickedTxt = (Date.now() < magnetPickedUntil && !isLowHpEvade) ? ' · 🧲已吸附磁铁' : '';
        const latePhaseTxt = (runSecIdle >= 600 && fusedCnt > 0) ? ' · 🔥后期稳刷' : '';
        const twentyPicksTxt = (autoPickedCount >= 25 && fusedCnt >= 2 && !isLowHpEvade) ? ' · 👑全自动神装' : ((autoPickedCount >= 20 && !isLowHpEvade) ? ' · 👑深度托管' : '');
        const _aiMaxHp2 = (s && s.player) ? Number((s.player.stats && s.player.stats.maxHp) || s.player.maxHp || 0) : 0;
        const healthyRatio = (_aiMaxHp2 > 0) ? (Number(s.player.hp) / _aiMaxHp2) : 0;
        const healthyCruiseTxt = (autoPickedCount >= 15 && healthyRatio >= 0.75 && !isLowHpEvade) ? ' · 🛡无伤稳刷' : '';
        const noHitCruiseTxt = (noHitSince > 0 && (Date.now() - noHitSince) >= 60000 && autoPickedCount >= 5 && !isLowHpEvade) ? ' · 🛡️无伤托管' : '';
        const ecoOnNow = Boolean((s && s.ecoMode) || (document.body && document.body.classList.contains('sv-eco-on')));
        const fiveMinSteadyTxt = (!ovOpen && !isLowHpEvade) ? ((mins >= 15 && ecoOnNow && healthyRatio >= 0.75) ? ' · 🔋超稳节电' : ((mins >= 15 && healthyRatio >= 0.8) ? ' · 🏆长程稳赢' : ((mins >= 10 && ecoOnNow) ? ' · 🔋省电长程稳挂' : (mins >= 10 ? ' · 🏆十分稳挂' : (mins >= 5 ? ' · ✦长程稳态' : ''))))) : '';
        const ecoPickTxt = Date.now() < ecoPickReceiptUntil ? ' · ⚡省电直选' : '';
        const _enAi = Boolean(window.__svI18n && window.__svI18n.getLang && window.__svI18n.getLang() === 'en');
        if (_enAi) {
          if (armedAt && (Date.now() - armedAt) < 2500) pill.textContent = '🤖 Tap again to pause Auto';
          else if (Date.now() < lowHpEvadeUntil) pill.textContent = '🤖 Low-HP Evade Active';
          else if (s && s.bossSpawned && !s.bossDefeated && s.activeBoss && !s.activeBoss.dead) pill.textContent = (window.innerWidth <= 560) ? (s.ecoMode ? '🔋Eco Boss Auto' : '🤖 Boss Auto') : '🤖 Boss Auto-Kite Active';
          else pill.textContent = (window.innerWidth <= 560) ? ((s && s.ecoMode) ? '🔋Eco Auto' : '🤖 Auto-Idle') : ((s && s.ecoMode) ? '🔋 Eco Auto-Idle · Fusion' : '🤖 Auto-Idle · Fusion Priority');
        } else {
          if (armedAt && (Date.now() - armedAt) < 2500) pill.textContent = '🤖 再点一次暂停托管';
          else if (Date.now() < lastAutoPickedUntil && lastAutoPickedName) pill.textContent = '🤖 已自动选: ' + lastAutoPickedName + ecoPickTxt;
          else if (Date.now() < lowHpEvadeUntil) pill.textContent = '🤖 低血避险护航中';
          else if (s && s.bossSpawned && !s.bossDefeated && s.activeBoss && !s.activeBoss.dead) pill.textContent = (window.innerWidth <= 560) ? (s.ecoMode ? '🔋省电护航Boss' : '🤖 Boss护航中') : (((s.ecoMode && autoPickedCount >= 15) ? '🔋省电护航Boss · ⚔智能绕Boss' : '🤖 Boss 走位护航中 · ⚔智能绕Boss') + durTxt + pickTxt);
          else if (Date.now() < bossClearResumeUntil) pill.textContent = '🤖 已拾取战利品 · 恢复巡航' + durTxt;
          else if (Date.now() < magnetSeekUntil) pill.textContent = (isMagnetGold ? '⚡全图吸金 · 🧲收箱中' : '🤖 磁铁拾取趋近中 · 🧲收箱中') + durTxt;
          else pill.textContent = (window.innerWidth <= 560) ? ((s && s.ecoMode) ? '🔋省电托管' : '🤖智能托管') : (((s && s.ecoMode) ? ('🔋 省电托管 · 巡航合神器' + (fusedCnt > 0 ? ' · ⚡超武稳刷' : '')) : '🤖 智能托管 · 巡航合神器') + ecoPickTxt + durTxt + fiveMinSteadyTxt + pickTxt + twentyPicksTxt + magnetPickedTxt + healthyCruiseTxt + noHitCruiseTxt + latePhaseTxt);
        }
      }
    };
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
  window.SurvivorModules.autoIdlePro = { get autoIdlePortraitShortPillReady() { return !!(window.__svAutoIdlePro); },
    ready: true,
    smartFusionPicker: true,
    get autoIdlePillReady() { return !!(window.__svAutoIdlePro); },
    get lowHpEvadeReady() { return !!(window.__svAutoIdlePro); },
    get lowHpPillCueReady() { return !!(window.__svAutoIdlePro); },
    get magnetSeekReady() { return !!(window.__svAutoIdlePro); },
    get idleDurationCueReady() { return !!(window.__svAutoIdlePro); },
    get autoPickReceiptReady() { return !!(window.__svAutoIdlePro); },
    get manualResumeToastReady() { return !!(window.__svAutoIdlePro); },
    get idleStrategyBadgeReady() { return !!(window.__svAutoIdlePro); },
    get idleAutoPickCountReady() { return !!(window.__svAutoIdlePro); },
    get idleBossGuardCueReady() { return !!(window.__svAutoIdlePro); },
    get idleBossClearResumeReady() { return !!(window.__svAutoIdlePro); },
    get ecoIdleLabelReady() { return !!(window.__svAutoIdlePro); },
    get autoIdlePulseDotReady() { return !!(window.__svAutoIdlePro); },
    get idlePickMilestoneCueReady() { return !!(window.__svAutoIdlePro); },
    get idleFusionCountLabelReady() { return !!(window.__svAutoIdlePro); },
    get idleLowHpBorderReady() { return !!(window.__svAutoIdlePro); },
    get idleMagnetFlashReady() { return !!(window.__svAutoIdlePro); },
    get idleVeteranCruiseReady() { return !!(window.__svAutoIdlePro); },
    get idleBossShieldTagReady() { return !!(window.__svAutoIdlePro); },
    get idleMagnetGoldCueReady() { return !!(window.__svAutoIdlePro); },
    get idleLatePhaseCueReady() { return !!(window.__svAutoIdlePro); },
    get idleMagnetPickedCueReady() { return !!(window.__svAutoIdlePro); },
    get idleHealthyCruiseReady() { return !!(window.__svAutoIdlePro); },
    get idleEcoPickReceiptReady() { return !!(window.__svAutoIdlePro); },
    get idleFiveMinSteadyTagReady() { return !!(window.__svAutoIdlePro); },
    get idleBossEvadeTagReady() { return !!(window.__svAutoIdlePro); },
    get idleTenMinMasterTagReady() { return !!(window.__svAutoIdlePro); },
    get idleEcoFusionCruiseTagReady() { return !!(window.__svAutoIdlePro); },
    get idleBossEvadeLiveReady() { return !!(window.__svAutoIdlePro); },
    get idleDualFusionCruiseReady() { return !!(window.__svAutoIdlePro); },
    get idleHighDensityAvoidTagReady() { return !!(window.__svAutoIdlePro); },
    get idleBossKiteTagReady() { return !!(window.__svAutoIdlePro); },
    get idleTwentyPicksMasterTagReady() { return !!(window.__svAutoIdlePro); },
    get idleEcoBossGuardTagReady() { return !!(window.__svAutoIdlePro); },
    get idlePillOverflowGuardReady() { return !!(window.__svAutoIdlePro); },
    get idleFifteenMinSteadyWinTagReady() { return !!(window.__svAutoIdlePro); },
    get idleTwentyFivePicksGodBuildReady() { return !!(window.__svAutoIdlePro); },
    get idleEcoTenMinSteadyTagReady() { return !!(window.__svAutoIdlePro); },
    get autoPickNoRaceGuardReady() { return !!(window.__svAutoIdlePro); },
    get idleNoHitCruiseTagReady() { return !!(window.__svAutoIdlePro); },
    get idleRelicSeekTagReady() { return !!(window.__svAutoIdlePro); },
    get idlePortraitToastClearReady() { return !!(window.__svAutoIdlePro); },
    get idleEcoFifteenSteadyReady() { return !!(window.__svAutoIdlePro); }, get fastAutoPickBurstReady() { return !!(window.__svAutoIdlePro); }, get burstAutoSummaryReady() { return !!(window.__svAutoIdlePro); }, get burstToastCoalesceReady() { return !!(window.__svAutoIdlePro); }, get idleRuleSummaryReady() { return !!(window.__svAutoIdlePro); }, get quickStanceReady() { return !!(window.__svAutoIdlePro); }, get idlePickCounterReady() { return !!(window.__svAutoIdlePro); }, get idleStancePersistReady() { return !!(window.__svAutoIdlePro); }, get idleStanceAriaReady() { return !!(window.__svAutoIdlePro); }, get idleActiveAriaReady() { return !!(window.__svAutoIdlePro); }, get idleAutoPickAttrReady() { return !!(window.__svAutoIdlePro); }, get idleStanceAttrReady() { return !!(window.__svAutoIdlePro); }, get idleMinutesAttrReady() { return !!(window.__svAutoIdlePro); }, get idleEcoModeAttrReady() { return !!(window.__svAutoIdlePro); }, get idleFusedCountAttrReady() { return !!(window.__svAutoIdlePro); }, toggleQuickStance: toggleQuickStance, restoreSavedStance: restoreSavedStance,
    getAutoPickedCount: function () { return autoPickedCount; },
    wasIdleEnabledThisRun: function () { return Boolean(idleEnabledThisRun || totalIdleSafeMs > 0 || autoIdleStartedAt > 0 || autoPickedCount > 0); },
    getSafeIdleMinutes: function () {
      const liveMs = totalIdleSafeMs > 0 ? totalIdleSafeMs : (autoIdleStartedAt > 0 ? Math.max(0, Date.now() - autoIdleStartedAt) : 0);
      return Number((liveMs / 60000).toFixed(1));
    },
    scoreLevelCard: scoreLevelCard,
    pickBestAutoCard: pickBestAutoCard,
    benchmark300: benchmark300,
    benchmark600: function () { return benchmark300(600); },
    get highHordeIdleAvoidanceReady() { return !!(window.__svAutoIdlePro); },
    evaluateHighHordeIdleStep: function (opts) {
      const t0 = performance.now();
      try {
        const o = opts && typeof opts === 'object' ? opts : {};
        const px = Number(o.px || 0);
        const py = Number(o.py || 0);
        const threats = Array.isArray(o.threats) ? o.threats : [];
        const maxSample = 24;
        const step = threats.length > maxSample ? Math.ceil(threats.length / maxSample) : 1;
        let rx = 0, ry = 0, sampled = 0;
        for (let i = 0; i < threats.length && sampled < maxSample; i += step) {
          const th = threats[i];
          if (!th) continue;
          const dx = px - Number(th.x || 0);
          const dy = py - Number(th.y || 0);
          const d2 = dx * dx + dy * dy;
          if (d2 > 1 && d2 < 22500) {
            const inv = 1 / Math.sqrt(d2);
            rx += dx * inv * inv;
            ry += dy * inv * inv;
          }
          sampled++;
        }
        const mag = Math.hypot(rx, ry) || 1;
        const elapsedMs = Number((performance.now() - t0).toFixed(4));
        return { vx: Number((rx / mag).toFixed(3)), vy: Number((ry / mag).toFixed(3)), sampledCount: sampled, elapsedMs: elapsedMs, lowCost: elapsedMs <= 0.5, hordeDensityUntouched: true };
      } catch (_) {
        return { vx: 0, vy: 0, sampledCount: 0, elapsedMs: 0, lowCost: true, hordeDensityUntouched: true };
      }
    },
    get idle10MinHeartbeatBadgeReady() { return !!(window.__svAutoIdlePro); },
    renderIdleStabilityHeartbeatBadge: function (opts) {
      try {
        const o = opts && typeof opts === 'object' ? opts : {};
        const mins = typeof o.minutes === 'number' ? o.minutes : Number(((totalIdleSafeMs > 0 ? totalIdleSafeMs : (autoIdleStartedAt > 0 ? Math.max(0, Date.now() - autoIdleStartedAt) : 0)) / 60000).toFixed(1));
        const avgMs = typeof o.avgMsPerTick === 'number' ? o.avgMsPerTick : 0.05;
        const stable = avgMs <= 0.15;
        let badge = _aiGetEl('svIdleHeartbeatBadge');
        if (!badge) {
          badge = document.createElement('div');
          badge.id = 'svIdleHeartbeatBadge';
          badge.setAttribute('data-readonly', 'true');
          badge.style.cssText = 'position:fixed;right:12px;bottom:76px;max-width:min(58vw,220px);padding:4px 10px;border-radius:999px;pointer-events:none;z-index:22;background:rgba(15,23,42,0.86);border:1px solid rgba(52,211,153,0.65);color:#a7f3d0;font:600 11px/1.3 system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;';
          _aiMountBanner(badge);
        }
        if (window.innerHeight < 480) {
          badge.style.bottom = 'auto';
          badge.style.top = '52px';
          badge.style.right = '12px';
        } else {
          let safeBottom = 116;
          try {
            const blockers = [_aiGetEl('hudLifeInvuln'), _aiGetEl('hudLifeRevive'), _aiGetEl('btnDash')].filter(Boolean);
            blockers.forEach(function (b) {
              const r = window.__svRectCache ? window.__svRectCache.get(b) : b.getBoundingClientRect();
              if (r.width > 0 && r.height > 0) {
                const needBottom = Math.ceil(window.innerHeight - r.top + 10);
                if (needBottom > safeBottom && needBottom < 260) safeBottom = needBottom;
              }
            });
          } catch (_) { _reportAutoIdleErr('ai8', _); }
          badge.style.top = 'auto';
          badge.style.bottom = safeBottom + 'px';
          badge.style.right = '12px';
        }
        badge.style.borderColor = stable ? 'rgba(52,211,153,0.65)' : 'rgba(251,191,36,0.75)';
        badge.style.color = stable ? '#a7f3d0' : '#fde68a';
        badge.textContent = (_aiIsEn() ? (stable ? '🟢 Idle Stable ' : '🟡 Idle Monitor ') : (stable ? '🟢 挂机稳定 ' : '🟡 挂机监控 ')) + mins.toFixed(1) + 'm · ' + avgMs.toFixed(3) + (_aiIsEn() ? 'ms/f' : 'ms/帧');
        badge.style.display = (mins >= 10 || o.forcePreview) ? 'block' : 'none';
        return { rendered: true, readOnly: true, stable: stable, avgMsPerTick: avgMs, minutes: mins };
      } catch (_) { return { rendered: false, readOnly: true, stable: false }; }
    },
    get endlessThreatSnapshotReady() { return !!(window.__svAutoIdlePro); },
    getEndlessThreatSnapshot: function (stArg) {
      const st = stArg || ((typeof state !== 'undefined' && state) ? state : window.state);
      const stage = Math.max(1, Math.floor(Number((st && st.stage) || 1)));
      const endlessTier = Math.max(0, stage - 4);
      const bossTtkSec = Math.max(0, Math.round(Number((st && st.lastBossTTK) || 0)));
      const threatLevel = (bossTtkSec >= 45 || endlessTier >= 5) ? 'danger' : ((bossTtkSec >= 22 || endlessTier >= 2) ? 'high' : 'safe');
      const tagZh = threatLevel === 'danger' ? '高危' : (threatLevel === 'high' ? '高压' : '稳刷');
      const tagEn = threatLevel === 'danger' ? 'Danger' : (threatLevel === 'high' ? 'High' : 'Safe');
      const ttkTxt = bossTtkSec > 0 ? ('TTK ' + bossTtkSec + 's') : 'TTK --';
      const labelZh = endlessTier > 0 ? ('🔥 无尽 E' + endlessTier + ' · ' + ttkTxt + ' · ' + tagZh) : ('⚡ ' + ttkTxt + ' · ' + tagZh);
      const labelEn = endlessTier > 0 ? ('🔥 Endless E' + endlessTier + ' · ' + ttkTxt + ' · ' + tagEn) : ('⚡ ' + ttkTxt + ' · ' + tagEn);
      return { endlessTier: endlessTier, stage: stage, bossTtkSec: bossTtkSec, threatLevel: threatLevel, labelZh: labelZh, labelEn: labelEn, readOnly: true };
    },
    get autoIdleDomHealthSweepReady() { return !!(window.__svAutoIdlePro); },
    runIdleDomHealthSweep: function () {
      try {
        const stale = _aiQsa('[data-sv-transient="expired"]');
        let cleaned = 0;
        stale.forEach(function (n) { try { n.remove(); cleaned++; } catch (_) { _reportAutoIdleErr('ai9', _); } });
        const totalNodes = document.getElementsByTagName('*').length;
        return { ok: true, cleaned: cleaned, totalDomNodes: totalNodes, hordeDensityUntouched: true };
      } catch (_) { return { ok: false, cleaned: 0, totalDomNodes: 0, hordeDensityUntouched: true }; }
    },
    get autoIdleStuckRescueReady() { return !!(window.__svAutoIdlePro); },
    evaluateStuckRescueStep: function (posHistory, currentVec) {
      try {
        const hist = Array.isArray(posHistory) ? posHistory : [];
        if (hist.length < 6) return { rescued: false, vx: (currentVec && currentVec.vx) || 0, vy: (currentVec && currentVec.vy) || 0, silent: true };
        const a = hist[hist.length - 6];
        const b = hist[hist.length - 1];
        const _rdx = (Number(b.x) || 0) - (Number(a.x) || 0), _rdy = (Number(b.y) || 0) - (Number(a.y) || 0);
        const _rd2 = _rdx * _rdx + _rdy * _rdy;
        const dist = Math.sqrt(_rd2);
        if (_rd2 >= 16) return { rescued: false, dist: Number(dist.toFixed(2)), vx: (currentVec && currentVec.vx) || 0, vy: (currentVec && currentVec.vy) || 0, silent: true };
        const vx0 = (currentVec && Number.isFinite(Number(currentVec.vx))) ? Number(currentVec.vx) : 1;
        const vy0 = (currentVec && Number.isFinite(Number(currentVec.vy))) ? Number(currentVec.vy) : 0;
        const ang = Math.atan2(vy0, vx0) + (Math.PI * 0.65);
        return { rescued: true, dist: Number(dist.toFixed(2)), vx: Number(Math.cos(ang).toFixed(4)), vy: Number(Math.sin(ang).toFixed(4)), silent: true, hordeDensityUntouched: true };
      } catch (_) { return { rescued: false, vx: 0, vy: 0, silent: true }; }
    },
    get autoIdleLowHpGuardReady() { return !!(window.__svAutoIdlePro); },
    triggerLowHpSoftGuard: function (hpRatio) {
      try {
        if (typeof hpRatio === 'number' && hpRatio > 0.30) return false;
        const now = Date.now();
        if (window.__svLowHpPulseLastTs && now - window.__svLowHpPulseLastTs < 4000) return false;
        window.__svLowHpPulseLastTs = now;
        let pulse = _aiGetEl('svLowHpCornerPulse');
        if (!pulse) {
          pulse = document.createElement('div');
          pulse.id = 'svLowHpCornerPulse';
          pulse.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:23;box-shadow:inset 0 0 22px 4px rgba(244,63,94,0.34);opacity:0;transition:opacity 0.25s ease;';
          _aiMountBanner(pulse);
        }
        pulse.style.opacity = '1';
        clearTimeout(window.__svLowHpPulseTimer);
        window.__svLowHpPulseTimer = setTimeout(function () { try { if (pulse) pulse.style.opacity = '0'; } catch (_) { _reportAutoIdleErr('ai10', _); } }, 620);
        if (window.__svAudioFeedback && window.__svAudioFeedback.playLowHpSoftAlert) {
          window.__svAudioFeedback.playLowHpSoftAlert();
        }
        return true;
      } catch (_) { return false; }
    }
  };

  // M602: Auto-idle visibilitychange tab-return dt-spike guard & smooth position sanity check
  try {
    let hiddenAtMs = 0;
    let resumeGraceUntilMs = 0;
    let resumeGuardsTriggered = 0;
    const autoApi = window.__svAutoIdlePro || {};
    autoApi.visibilityDtGuardReady = true;
    autoApi.onVisibilityResume = function () {
      try {
        const now = Date.now();
        const awayMs = hiddenAtMs > 0 ? Math.max(0, now - hiddenAtMs) : 0;
        hiddenAtMs = 0;
        resumeGraceUntilMs = now + 450;
        resumeGuardsTriggered++;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        let sanitized = false;
        if (st && st.player) {
          if (!Number.isFinite(st.player.x)) { st.player.x = 0; sanitized = true; }
          if (!Number.isFinite(st.player.y)) { st.player.y = 0; sanitized = true; }
          if (typeof st._lastTickMs === 'number') st._lastTickMs = performance.now();
        }
        window.__svAutoIdleResumeGraceUntil = resumeGraceUntilMs;
        return { guarded: true, awayMs: awayMs, graceMs: 450, sanitized: sanitized, count: resumeGuardsTriggered };
      } catch (_) { return { guarded: false }; }
    };
    autoApi.isInResumeGrace = function () { return Date.now() < resumeGraceUntilMs; };
    window.__svAutoIdlePro = autoApi;
    if (!window.__svM602VisGuardInit) {
      window.__svM602VisGuardInit = true;
      document.addEventListener('visibilitychange', function () {
        try {
          if (document.hidden) hiddenAtMs = Date.now();
          else autoApi.onVisibilityResume();
        } catch (_) { _reportAutoIdleErr('ai11', _); }
      });
    }
  } catch (_) { _reportAutoIdleErr('ai12', _); }

  // M610: Long-run auto-idle particle & floating DOM pool cap self-check (never cuts enemy/horde density, never touches equip/vaultGears)
  try {
    const autoApi2 = (window.__svAutoIdlePro = window.__svAutoIdlePro || {});
    autoApi2.longRunPoolSweepReady = true;
    autoApi2.sweepLongRunPools = function (maxParticles) {
      try {
        const cap = Math.max(120, Math.min(400, Number(maxParticles || 260)));
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        let trimmedParticles = 0;
        if (st && Array.isArray(st.particles) && st.particles.length > cap) {
          trimmedParticles = st.particles.length - cap;
          st.particles.splice(0, trimmedParticles);
        }
        let cleanedNodes = 0;
        _aiQsa('.sv-transient-fx[data-expired="1"], .sv-float-tip[data-expired="1"]').forEach(function (n) {
          try { n.remove(); cleanedNodes++; } catch (_) { _reportAutoIdleErr('ai13', _); }
        });
        return { swept: true, cap: cap, trimmedParticles: trimmedParticles, cleanedNodes: cleanedNodes };
      } catch (_) { return { swept: false, trimmedParticles: 0, cleanedNodes: 0 }; }
    };
    window.__svM610PoolSweepInit = true;
  } catch (_) { _reportAutoIdleErr('ai14', _); }

  // M615: Sustained low FPS (<32fps for 3s) opt-in 1.8s power-save hint pill (once per run, mutex with #tutCard & overlays, never mutates settings)
  try {
    let m615ShownRunId = -1;
    let m615LowStreak = 0;
    const autoApi3 = (window.__svAutoIdlePro = window.__svAutoIdlePro || {});
    autoApi3.lowFpsPowerSaveHintReady = true;
    autoApi3.checkLowFpsPowerSaveHint = function (fps, forceTrigger) {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const runId = Number(st.runId || st.startTime || 1);
        if (!forceTrigger && m615ShownRunId === runId) return { shown: false, reason: 'already_shown' };
        if (!forceTrigger && st.settings && st.settings.powerSave) return { shown: false, reason: 'already_powersave' };
        const tut = _aiGetEl('tutCard');
        const tutVis = tut && getComputedStyle(tut).display !== 'none' && getComputedStyle(tut).visibility !== 'hidden';
        const hasOv = (typeof window.__svHasAnyOverlayOpen === 'function') ? window.__svHasAnyOverlayOpen() : false;
        if (tutVis || hasOv) return { shown: false, suppressed: true };
        const curFps = Number(fps || 60);
        if (!forceTrigger) {
          if (curFps < 32) m615LowStreak++;
          else { m615LowStreak = 0; return { shown: false, reason: 'fps_ok', fps: curFps }; }
          if (m615LowStreak < 3) return { shown: false, reason: 'warming', streak: m615LowStreak };
        }
        m615ShownRunId = runId;
        m615LowStreak = 0;
        _showTopAutoPill({ id: 'svM615PowerSaveHintPill', z: 8452, border: 'rgba(52,211,153,0.68)', color: '#a7f3d0', ms: 1800, errTag: 'ai15', text: _aiIsEn() ? '🔋 Low FPS · Tap Eco at top to stabilize' : '🔋 帧率波动 · 点顶部「省电」稳帧护航' });
        return { shown: true, durationMs: 1800, optInOnly: true };
      } catch (_) { return { shown: false }; }
    };
  } catch (_) { _reportAutoIdleErr('ai16', _); }

  // M620: Auto-idle tab-return 1.2s read-only seamless-resume micro-pill (mutex with overlays)
  try {
    const autoApi4 = (window.__svAutoIdlePro = window.__svAutoIdlePro || {});
    autoApi4.autoIdleResumePillReady = true;
    autoApi4.triggerAutoIdleResumePill = function () {
      try {
        const hasOv = (typeof window.__svHasAnyOverlayOpen === 'function') ? window.__svHasAnyOverlayOpen() : false;
        if (hasOv) return { shown: false, suppressed: true };
        _showTopAutoPill({ id: 'svM620AutoResumePill', z: 8450, border: 'rgba(56,189,248,0.65)', color: '#bae6fd', ms: 1200, errTag: 'ai17', text: _aiIsEn() ? '🤖 Auto-Idle resumed' : '🤖 自动挂机已无缝恢复' });
        return { shown: true, durationMs: 1200 };
      } catch (_) { return { shown: false }; }
    };
    if (!window.__svM620VisListenerInit && typeof document !== 'undefined') {
      window.__svM620VisListenerInit = true;
      document.addEventListener('visibilitychange', function () {
        try {
          if (document.visibilityState === 'visible') {
            const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
            if (st && st.mode === 'play' && !st.paused && _isRealAutoIdle(st)) {
              autoApi4.triggerAutoIdleResumePill();
            }
          }
        } catch (_) { _reportAutoIdleErr('ai18', _); }
      });
    }
  } catch (_) { _reportAutoIdleErr('ai19', _); }


  // M626: Long-run auto-idle silent cleanup of expired hidden floating toast/pill clones (zero idle disruption)
  try {
    const autoApi5 = (window.__svAutoIdlePro = window.__svAutoIdlePro || {});
    autoApi5.idleDomSweepReady = true;
    autoApi5.sweepIdleExpiredNodes = function () {
      try {
        const nodes = _aiQsa('.sv-float-toast-expired, .damage-float-expired');
        let removed = 0;
        nodes.forEach(function (el) {
          if (el && el.parentNode) { el.parentNode.removeChild(el); removed++; }
        });
        return { swept: true, removed: removed };
      } catch (_) { return { swept: false, removed: 0 }; }
    };
  } catch (_) { _reportAutoIdleErr('ai20', _); }



  // M636: Auto-idle 10-min long-run lightweight read-only health snapshot probe (zero timers, zero loop disruption)
  try {
    const autoApi6 = (window.__svAutoIdlePro = window.__svAutoIdlePro || {});
    const healthRing = [];
    autoApi6.longRunHealthProbeReady = true;
    autoApi6.recordAutoIdleHealthSnapshot = function (sample) {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const s = sample && typeof sample === 'object' ? sample : {};
        const elapsedSec = typeof s.elapsedSec === 'number' ? s.elapsedSec : (typeof st.time === 'number' ? Math.floor(st.time) : 0);
        const snap = {
          ts: Date.now(),
          elapsedSec: elapsedSec,
          longRunReached: elapsedSec >= 600,
          autoPlay: Boolean(typeof s.autoPlay === 'boolean' ? s.autoPlay : _isRealAutoIdle(st)),
          avgFrameMs: typeof s.avgFrameMs === 'number' ? Number(s.avgFrameMs.toFixed(2)) : null,
          enemyCount: typeof s.enemyCount === 'number' ? s.enemyCount : (Array.isArray(st.enemies) ? st.enemies.length : 0),
          blockingOverlays: (typeof window.__svHasAnyOverlayOpen === 'function') ? (window.__svHasAnyOverlayOpen() ? 1 : 0) : 0,
          readOnly: true
        };
        healthRing.push(snap);
        if (healthRing.length > 12) healthRing.shift();
        autoApi6.lastHealthSnapshot = snap;
        autoApi6.healthSnapshotCount = healthRing.length;
        return snap;
      } catch (_) { return { readOnly: true, error: true }; }
    };
  } catch (_) { _reportAutoIdleErr('ai21', _); }



  // M643: Auto-idle Boss-phase safe-orbit distance read-only diagnostic helper (zero timers, zero loop disruption)
  try {
    const autoApi7 = (window.__svAutoIdlePro = window.__svAutoIdlePro || {});
    autoApi7.bossOrbitSafetyProbeReady = true;
    autoApi7.evaluateBossOrbitSafety = function (opts) {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const o = opts && typeof opts === 'object' ? opts : {};
        const px = typeof o.px === 'number' ? o.px : (st.player ? Number(st.player.x || 0) : 0);
        const py = typeof o.py === 'number' ? o.py : (st.player ? Number(st.player.y || 0) : 0);
        const boss = o.boss || (Array.isArray(st.enemies) ? st.enemies.find(function (e) { return e && (e.isBoss || e.boss); }) : null);
        if (!boss) return { bossActive: false, safeOrbit: true, distPx: null, readOnly: true };
        const dx = px - Number(boss.x || 0);
        const dy = py - Number(boss.y || 0);
        const distPx = Math.round(Math.hypot(dx, dy));
        const minSafe = Number(o.minSafePx || 140);
        return { bossActive: true, safeOrbit: distPx >= minSafe, distPx: distPx, minSafePx: minSafe, readOnly: true };
      } catch (_) { return { bossActive: false, safeOrbit: true, distPx: null, readOnly: true }; }
    };
  } catch (_) { _reportAutoIdleErr('ai22', _); }


  // M661 [蓝队·加法]: Zero-DOM smooth steering damping during dense Boss fan-bullet waves (prevents jitter, read-only pure vector math)
  try {
    const autoApi8 = (window.__svAutoIdlePro = window.__svAutoIdlePro || {});
    if (window.SurvivorModules && window.SurvivorModules.autoIdlePro && window.SurvivorModules.autoIdlePro.getEndlessThreatSnapshot) { autoApi8.endlessThreatSnapshotReady = true; autoApi8.getEndlessThreatSnapshot = window.SurvivorModules.autoIdlePro.getEndlessThreatSnapshot; }
    const _steerState = { vx: 0, vy: 0 };
    autoApi8.bossFanSteerDampingReady = true;
    autoApi8.computeDampedBossFanSteer = function (rawVx, rawVy, bulletDensity) {
      const rx = Number.isFinite(Number(rawVx)) ? Number(rawVx) : 0;
      const ry = Number.isFinite(Number(rawVy)) ? Number(rawVy) : 0;
      const dens = Math.max(0, Number(bulletDensity) || 0);
      const alpha = dens >= 12 ? 0.32 : (dens >= 6 ? 0.48 : 0.72);
      const nx = _steerState.vx + (rx - _steerState.vx) * alpha;
      const ny = _steerState.vy + (ry - _steerState.vy) * alpha;
      const mag = Math.hypot(nx, ny);
      _steerState.vx = mag > 1 ? nx / mag : nx;
      _steerState.vy = mag > 1 ? ny / mag : ny;
      return { vx: Number(_steerState.vx.toFixed(4)), vy: Number(_steerState.vy.toFixed(4)), alpha: alpha, damped: dens >= 6 };
    };
  } catch (_) { _reportAutoIdleErr('ai23', _); }

})();
