/* Overload Survivor Mode — M4 High-Density Barrage Readability & Visual Layering Module
 * - Provides 1-tap "弹幕清晰" HUD toggle controlling tacticalClarity (player projectile fade)
 * - Auto-activates high-contrast tactical fade when >= 60 player projectiles are on screen (without reducing enemy density!)
 * - Renders high-contrast white-core + neon-crimson warning halo over enemyBullets when clarity mode is active
 */
(function () {
  if (typeof window === 'undefined' || window.__SV_READABILITY_INIT__) return;
  window.__SV_READABILITY_INIT__ = true;

  const PREF_KEY = 'sv_auto_clarity_v1';
  const svVfxSprites = {};
  ['boss_warn_ring', 'crit_starburst', 'hit_spark', 'levelup_ring', 'enemy_bullet_orb', 'shield_pulse_ring'].forEach(function (k) {
    const img = new Image();
    img.src = '../assets/survivor_vfx/' + k + '.webp';
    svVfxSprites[k] = img;
  });
  let _lastLv = 1;
  let _lvFlashUntil = 0;

  let autoClarity = true;
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw === '0') autoClarity = false;
  } catch (_) {}

  function injectStyle() {
    if (document.getElementById('svReadabilityStyle')) return;
    const style = document.createElement('style');
    style.id = 'svReadabilityStyle';
    style.textContent =
      '#svClarityBtn{position:fixed;left:12px;top:84px;z-index:8790;min-width:44px;min-height:38px;max-width:calc(100vw - 24px);padding:0 11px;border-radius:999px;border:1px solid rgba(110,243,197,0.45);background:rgba(12,14,34,0.85);color:#cbd5e1;font:600 11.5px/1 system-ui,sans-serif;cursor:pointer;display:none;align-items:center;gap:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 12px rgba(0,0,0,0.4);backdrop-filter:blur(6px);}' + '@media(max-width:480px){#svClarityBtn{max-width:calc(100vw - 120px);}}' +
      '#svClarityBtn.in-combat{display:flex;}' +
      '@keyframes svClarityGlow{0%,100%{box-shadow:0 4px 12px rgba(0,0,0,0.4),0 0 0 0 rgba(110,243,197,0.35);}50%{box-shadow:0 4px 12px rgba(0,0,0,0.4),0 0 10px 2px rgba(110,243,197,0.45);}}' +
      '#svClarityBtn.active{border-color:#6ef3c5;background:rgba(16,52,64,0.92);color:#ecfeff;animation:svClarityGlow 2.4s ease-in-out infinite;}' +
      '#svClarityBtn.active.sv-eco{animation:none;}' + '#svClarityBtn.active.sv-dense-glow{border-color:#38bdf8;box-shadow:0 0 18px rgba(56,189,248,0.68),inset 0 0 8px rgba(125,211,252,0.28);}' + '#svClarityBtn.sv-suggest-pulse{animation:svClarityGlow 1.3s ease-in-out infinite;border-color:#38bdf8;color:#e0f2fe;}' + '#svClarityBtn.sv-suggest-150{border-color:#fb7185;box-shadow:0 0 12px rgba(251,113,133,0.55);color:#ffe4e6;}' + '#svClarityBtn.sv-boss-hint::after{content:"";position:absolute;top:-2px;right:-2px;width:8px;height:8px;border-radius:50%;background:#ff2a5f;box-shadow:0 0 8px rgba(255,42,95,0.9);pointer-events:none;}';
    document.head.appendChild(style);
  }

  function injectToggle() {
    if (document.getElementById('svClarityBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'svClarityBtn';
    btn.type = 'button';
    btn.title = '切换高密度弹幕清晰模式（淡化友方特效并高亮敌方弹幕，不减少怪群数量）';
    document.body.appendChild(btn);

    function syncBtn() {
      const inCombat = typeof state !== 'undefined' && state && state.mode === 'play';
      const active = Boolean(typeof state !== 'undefined' && state && state.settings && state.settings.tacticalClarity);
      btn.classList.toggle('in-combat', inCombat);
      btn.classList.toggle('active', active);
      btn.classList.toggle('sv-eco', Boolean(typeof state !== 'undefined' && state && state.ecoMode));
      btn.classList.toggle('sv-dense-glow', Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 80 && !state.ecoMode));
      btn.classList.toggle('sv-suggest-pulse', Boolean(inCombat && !active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 100 && !state.ecoMode));
      btn.classList.toggle('sv-boss-hint', Boolean(inCombat && !active && typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated && !state.ecoMode));
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.dataset.clarity = active ? 'on' : 'off';
      btn.dataset.mode = active ? 'clarity' : 'vivid';
      const finePtr = Boolean(window.innerWidth >= 900 && window.innerHeight >= 520 && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
      const bossGuardTxt = (inCombat && active && typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated && !state.ecoMode) ? ' · 🛡Boss护航' : '';
      const isLowHp = Boolean(inCombat && active && typeof state !== 'undefined' && state && state.player && state.player.maxHp > 0 && (state.player.hp / state.player.maxHp) <= 0.35 && !state.ecoMode);
      const isCrisisBullet = Boolean(isLowHp && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 60);
      const lowHpGuardTxt = (!bossGuardTxt && isLowHp) ? (isCrisisBullet ? ' · 🛡危局护眼' : ' · 🛡低血护眼') : '';
      const grazeStats = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? window.__svGraze.getStats() : null;
      const odSyncTxt = (!bossGuardTxt && !lowHpGuardTxt && inCombat && active && grazeStats && grazeStats.overdriveLeft > 0 && typeof state !== 'undefined' && state && !state.ecoMode) ? ' · ⚡超载清晰' : '';
      const dualDensityGuard = Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 80 && Array.isArray(state.enemies) && state.enemies.length >= 250 && !state.ecoMode);
      btn.classList.toggle('sv-dual-density-guard', dualDensityGuard);
      btn.dataset.dualguard = dualDensityGuard ? '1' : '0';
      const dualGuardTxt = (!bossGuardTxt && !lowHpGuardTxt && !odSyncTxt && dualDensityGuard) ? ' · ✦双高护航' : '';
      const highHordeEyeCare = Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemies) && state.enemies.length >= 300 && !state.ecoMode);
      btn.classList.toggle('sv-eyecare-active', highHordeEyeCare);
      btn.dataset.eyecare = highHordeEyeCare ? '1' : '0';
      const eyeCareTxt = (!bossGuardTxt && !lowHpGuardTxt && !odSyncTxt && !dualGuardTxt && highHordeEyeCare) ? ' · 🛡护眼中' : '';
      const suggest150 = Boolean(inCombat && !active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 150 && !state.ecoMode);
      btn.classList.toggle('sv-suggest-150', suggest150);
      const suggestBossBullets = Boolean(inCombat && !active && typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 50 && !state.ecoMode);
      btn.classList.toggle('sv-boss-bullet-suggest', suggestBossBullets);
      const suggest150Txt = suggest150 ? ' · 建议开启' : (suggestBossBullets ? ' · 建议开清晰' : '');
      const ecoCompact = Boolean(typeof state !== 'undefined' && state && state.ecoMode);
      const extremeHorde = Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemies) && state.enemies.length >= 500 && !ecoCompact);
      btn.classList.toggle('sv-extreme-denoise', extremeHorde);
      if (extremeHorde) {
        btn.textContent = '👁 清晰:开 · 🛡极密降噪' + (finePtr ? ' [C]' : '');
      } else {
        const baseLbl = active ? (ecoCompact ? '👁清晰:开' : '👁 弹幕清晰:开') : (ecoCompact ? '👁清晰:关' : '👁 弹幕清晰:关');
        btn.textContent = baseLbl + bossGuardTxt + lowHpGuardTxt + odSyncTxt + dualGuardTxt + eyeCareTxt + suggest150Txt + (finePtr ? ' [C]' : '');
      }
      if (inCombat) {
        const tutRoot = document.getElementById('tutRoot');
        const tutCard = document.getElementById('tutCard');
        if (window.innerWidth <= 640 && tutRoot && tutRoot.classList.contains('show') && tutCard) {
          const r = tutCard.getBoundingClientRect();
          btn.style.top = (r.height > 0 ? Math.ceil(r.bottom) + 8 : 220) + 'px';
        } else {
          btn.style.top = '84px';
        }
      }
    }

    btn.addEventListener('click', function () {
      if (typeof state === 'undefined' || !state || !state.settings) return;
      state.settings.tacticalClarity = !state.settings.tacticalClarity;
      autoClarity = state.settings.tacticalClarity;
      try { localStorage.setItem(PREF_KEY, autoClarity ? '1' : '0'); } catch (_) {}
      if (typeof saveSettings === 'function') {
        try { saveSettings(state.settings); } catch (_) {}
      }
      try {
        let tip = document.getElementById('svClarityTip');
        if (!tip) {
          tip = document.createElement('span');
          tip.id = 'svClarityTip';
          tip.style.cssText = 'position:fixed;z-index:43;padding:3px 8px;border-radius:999px;background:rgba(10,18,36,0.92);border:1px solid rgba(110,243,197,0.6);color:#6ef3c5;font:700 11px/1.2 system-ui,sans-serif;pointer-events:none;white-space:nowrap;transition:opacity 180ms ease;';
          document.body.appendChild(tip);
        }
        const br = btn.getBoundingClientRect();
        tip.style.left = Math.round(br.right + 8) + 'px';
        tip.style.top = Math.round(br.top + 6) + 'px';
        tip.textContent = state.settings.tacticalClarity ? '✓ 清晰已开' : '全亮模式';
        tip.style.opacity = '1';
        clearTimeout(tip._t);
        tip._t = setTimeout(function () { tip.style.opacity = '0'; }, 1500);
      } catch (_) {}
      if (typeof toast === 'function') {
        toast(state.settings.tacticalClarity ? '👁 已开启弹幕清晰模式（友方柔和 + 敌弹高对比）' : '已切换为全亮特效模式', '#6ef3c5');
      }
      syncBtn();
    });

    // Lightweight 500ms poller for combat visibility & auto-clarity under extreme density
    setInterval(function () {
      try {
        if (typeof state !== 'undefined' && state && state.mode === 'play' && state.settings) {
          if (autoClarity && !state.settings.tacticalClarity && Array.isArray(state.projectiles) && state.projectiles.length >= 60) {
            state.settings.tacticalClarity = true;
          }
        }
        syncBtn();
      } catch (_) {}
    }, 500);
    syncBtn();
  }

  function patchRenderForEnemyBulletContrast() {
    try {
      if (typeof render !== 'function' || render.__svClarityWrapped) return;
      const origRender = render;
      const wrapped = function () {
        if (typeof state !== 'undefined' && state && state.mode === 'play' && state.settings && state.settings.tacticalClarity && Array.isArray(state.enemies) && state.enemies.length >= 300 && typeof state.flashAlpha === 'number') {
          const cap = state.enemies.length >= 500 ? 0.15 : 0.25;
          if (state.flashAlpha > cap) state.flashAlpha = cap;
        }
        const res = origRender.apply(this, arguments);
        try {
          if (
            typeof state !== 'undefined' && state &&
            state.mode === 'play' &&
            state.settings && state.settings.tacticalClarity &&
            Array.isArray(state.enemyBullets) && state.enemyBullets.length > 0 &&
            typeof ctx !== 'undefined' && ctx &&
            typeof canvas !== 'undefined' && canvas
          ) {
            const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr = window.devicePixelRatio || 1;
            const vw = canvas.width / dpr;
            const vh = canvas.height / dpr;
            const cullW = (vw / zoom) * 0.56 + 60;
            const cullH = (vh / zoom) * 0.56 + 60;

            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.translate(vw * 0.5, vh * 0.5);
            ctx.scale(zoom, zoom);
            ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
            ctx.globalCompositeOperation = 'source-over';
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = '#ff2a5f';
            ctx.fillStyle = '#ffffff';

            const list = state.enemyBullets;
            for (let i = 0, n = list.length; i < n; i++) {
              const eb = list[i];
              if (!eb || eb.dead) continue;
              if (Math.abs(eb.x - state.cam.x) > cullW || Math.abs(eb.y - state.cam.y) > cullH) continue;
              const r = Math.max(4, eb.r || 6);
              const orb = svVfxSprites.enemy_bullet_orb;
              if (orb && orb.complete && orb.naturalWidth > 0) {
                const d = (r + 5) * 2;
                ctx.drawImage(orb, eb.x - d * 0.5, eb.y - d * 0.5, d, d);
              } else {
                ctx.beginPath(); ctx.arc(eb.x, eb.y, r + 2, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath(); ctx.arc(eb.x, eb.y, Math.max(2, r * 0.42), 0, Math.PI * 2); ctx.fill();
              }
            }
            ctx.restore();
          }
          // M32-C1: High-contrast vertical light beam for dropped gear pickups
          if (typeof state !== 'undefined' && state && state.mode === 'play' && Array.isArray(state.pickups) && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr = window.devicePixelRatio || 1;
            const vw = canvas.width / dpr, vh = canvas.height / dpr;
            const halfW = (vw / zoom) * 0.56 + 60, halfH = (vh / zoom) * 0.56 + 60;
            const camX = state.cam ? state.cam.x : 0, camY = state.cam ? state.cam.y : 0;
            const pulse = 0.72 + Math.sin(performance.now() * 0.007) * 0.22;
            let drewSetup = false;
            for (let i = 0, n = state.pickups.length; i < n; i++) {
              const pk = state.pickups[i];
              if (!pk || pk.kind !== 'gear') continue;
              if (Math.abs(pk.x - camX) > halfW || Math.abs(pk.y - camY) > halfH) continue;
              if (!drewSetup) {
                ctx.save();
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.translate(vw * 0.5, vh * 0.5);
                ctx.scale(zoom, zoom);
                ctx.translate(-camX, -camY);
                drewSetup = true;
              }
              const grad = ctx.createLinearGradient(pk.x, pk.y, pk.x, pk.y - 86);
              grad.addColorStop(0, `rgba(251, 191, 36, ${0.58 * pulse})`);
              grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
              ctx.fillStyle = grad;
              ctx.fillRect(pk.x - 7, pk.y - 86, 14, 86);
              ctx.strokeStyle = `rgba(253, 224, 71, ${0.85 * pulse})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(pk.x, pk.y, 14 + pulse * 4, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.moveTo(pk.x, pk.y - 92);
              ctx.lineTo(pk.x + 5, pk.y - 85);
              ctx.lineTo(pk.x, pk.y - 78);
              ctx.lineTo(pk.x - 5, pk.y - 85);
              ctx.closePath();
              ctx.fill();
            }
            if (drewSetup) ctx.restore();
          }
          // M10-C1: High-contrast Boss danger aura ring (boss_warn_ring.webp)
          if (typeof state !== 'undefined' && state && state.mode === 'play' && Array.isArray(state.enemies) && svVfxSprites.boss_warn_ring && svVfxSprites.boss_warn_ring.complete && svVfxSprites.boss_warn_ring.naturalWidth > 0 && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dpr = window.devicePixelRatio || 1;
            const vw = canvas.width / dpr, vh = canvas.height / dpr;
            let hasAliveBoss = false;
            for (let i = 0; i < state.enemies.length; i++) {
              const e = state.enemies[i];
              if (!e || e.dead || !e.isBoss) continue;
              hasAliveBoss = true;
              const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.08;
              const sz = Math.max(120, (e.r || 42) * 3.4) * pulse;
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              ctx.globalAlpha = 0.72;
              ctx.drawImage(svVfxSprites.boss_warn_ring, e.x - sz * 0.5, e.y - sz * 0.5, sz, sz);
              ctx.restore();
            }
            if (hasAliveBoss && state.settings && state.settings.tacticalClarity && state.player) {
              const pPulse = 15 + Math.sin(performance.now() * 0.01) * 2;
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              ctx.strokeStyle = 'rgba(110, 243, 197, 0.52)';
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.arc(state.player.x, state.player.y, pPulse, 0, Math.PI * 2); ctx.stroke();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath(); ctx.arc(state.player.x, state.player.y, 3.2, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }
          }
          // M50-C2: Portrait top-HUD soft separation band in clarity mode so off-screen indicators never clash with top buttons
          if (typeof state !== 'undefined' && state && state.mode === 'play' && state.settings && state.settings.tacticalClarity && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas && window.innerWidth < 520) {
            const dpr = window.devicePixelRatio || 1;
            const vw = canvas.width / dpr;
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const g = ctx.createLinearGradient(0, 0, 0, 96);
            g.addColorStop(0, 'rgba(6, 10, 24, 0.52)');
            g.addColorStop(1, 'rgba(6, 10, 24, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, vw, 96);
            ctx.restore();
          }
          // M6-C2: Non-blocking level-up overdrive shockwave ring burst
          if (typeof state !== 'undefined' && state && state.mode === 'play' && state.player && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const curLv = state.player.lv || 1;
            if (curLv > _lastLv) { _lastLv = curLv; _lvFlashUntil = performance.now() + 650; }
            else if (curLv < _lastLv) { _lastLv = curLv; }
            const nowMs = performance.now();
            if (nowMs < _lvFlashUntil && svVfxSprites.levelup_ring && svVfxSprites.levelup_ring.complete && svVfxSprites.levelup_ring.naturalWidth > 0) {
              const t = 1 - ((_lvFlashUntil - nowMs) / 650);
              const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
              const dpr = window.devicePixelRatio || 1;
              const vw = canvas.width / dpr, vh = canvas.height / dpr;
              const sz = 90 + t * 240;
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              ctx.globalAlpha = Math.max(0, 1 - t) * 0.85;
              ctx.drawImage(svVfxSprites.levelup_ring, state.player.x - sz * 0.5, state.player.y - sz * 0.5, sz, sz);
              ctx.restore();
            }
          }
        } catch (_) {}
        return res;
      };
      wrapped.__svClarityWrapped = true;
      window.render = wrapped;
    } catch (_) {}
  }

  function bindClarityHotkey() {
    if (window.__svClarityHotkeyBound) return;
    window.__svClarityHotkeyBound = true;
    window.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== 'c' && e.key !== 'C') return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const st = (typeof state !== 'undefined' && state) ? state : window.state;
      if (!st || st.mode !== 'play' || document.querySelector('.overlay.show')) return;
      const btn = document.getElementById('svClarityBtn');
      if (btn) {
        btn.click();
        e.preventDefault();
      }
    });
  }

  function init() {
    injectStyle();
    injectToggle();
    patchRenderForEnemyBulletContrast();
    bindClarityHotkey();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.readability = { ready: true, gearBeamReady: true, bossHitboxCue: true, gearBeaconReady: true, portraitTopHudGuardReady: true, hotkeyCReady: true, clarityFlashTipReady: true, clarityBtnStateSyncReady: true, clarityActiveGlowReady: true, bossClarityHintDotReady: true, clarityHighDensityGlowReady: true, claritySuggestPulseReady: true, clarityBossActiveLabelReady: true, clarityLowHpGuardCueReady: true, clarityOverdriveSyncTagReady: true, clarityEcoCompactLabelReady: true, clarityActiveAriaStateReady: true, clarityHighHordeEyeCareReady: true, clarity150BulletSuggestReady: true, clarityDualDensityGuardReady: true, clarityLowHpBulletGuardReady: true, mobileCompactHotkeyCleanReady: true, clarityBossBulletSuggestReady: true, clarityExtremeHordeDenoiseReady: true, clarityBtnOverflowGuardReady: true, vfx: svVfxSprites };
})();
