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
  ['boss_warn_ring', 'crit_starburst', 'hit_spark', 'levelup_ring', 'levelup_ring_flipbook', 'enemy_bullet_orb', 'shield_pulse_ring'].forEach(function (k) {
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
      '#svClarityBtn{position:fixed;left:12px;top:84px;z-index:8790;min-width:44px;min-height:40px;max-width:calc(100vw - 24px);padding:0 11px;border-radius:999px;border:1px solid rgba(110,243,197,0.45);background:rgba(12,14,34,0.85);color:#cbd5e1;font:600 11.5px/1 system-ui,sans-serif;cursor:pointer;display:none;align-items:center;gap:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 12px rgba(0,0,0,0.4);backdrop-filter:blur(6px);}' + '@media(max-width:480px){#svClarityBtn{max-width:calc(100vw - 120px);}}' +
      '#svClarityBtn.in-combat{display:flex;}' +
      '@keyframes svClarityGlow{0%,100%{box-shadow:0 4px 12px rgba(0,0,0,0.4),0 0 0 0 rgba(110,243,197,0.35);}50%{box-shadow:0 4px 12px rgba(0,0,0,0.4),0 0 10px 2px rgba(110,243,197,0.45);}}' +
      '#svClarityBtn.active{border-color:#6ef3c5;background:rgba(16,52,64,0.92);color:#ecfeff;animation:svClarityGlow 2.4s ease-in-out infinite;}' +
      '#svClarityBtn.active.sv-eco{animation:none;}' + '#svClarityBtn.active.sv-dense-glow{border-color:#38bdf8;box-shadow:0 0 18px rgba(56,189,248,0.68),inset 0 0 8px rgba(125,211,252,0.28);}' + '#svClarityBtn.sv-suggest-pulse{animation:svClarityGlow 1.3s ease-in-out infinite;border-color:#38bdf8;color:#e0f2fe;}' + '#svClarityBtn.sv-suggest-150{border-color:#fb7185;box-shadow:0 0 12px rgba(251,113,133,0.55);color:#ffe4e6;}' + '#svClarityBtn.sv-boss-hint::after{content:"";position:absolute;top:-2px;right:-2px;width:8px;height:8px;border-radius:50%;background:#ff2a5f;box-shadow:0 0 8px rgba(255,42,95,0.9);pointer-events:none;}';
    // Unified 4-corner in-game HUD layout (PC / Mobile Portrait / Mobile Landscape)
    style.textContent += ''
      + '@media (min-width:901px) and (min-height:461px){'
      + '#svGrazePill{left:14px!important;top:80px!important;transform:none!important;font-size:10.5px!important;padding:3px 9px!important;}'
      + '#svClarityBtn{top:auto!important;bottom:74px!important;left:120px!important;min-height:34px!important;padding:0 10px!important;font-size:11px!important;}'
      + '#svBuildHudBtn{top:auto!important;bottom:74px!important;left:256px!important;min-height:34px!important;padding:0 10px!important;font-size:11px!important;}'
      + '#svBuildHudPanel{top:auto!important;bottom:114px!important;left:120px!important;max-height:52vh!important;overflow-y:auto!important;}'
      + '#pcDmgPanel{right:14px!important;top:52px!important;width:248px!important;background:rgba(8,13,28,0.74)!important;}'
      + '#pcDmgPanel .dmg-p-title,#pcDmgPanel .dmg-p-btn{white-space:nowrap!important;}'
      + '#toastBox{bottom:108px!important;right:14px!important;}'
      + '#enemyModPill{opacity:0.72!important;font-size:9.5px!important;padding:1px 8px!important;}'
      + '#hud .mobile-actions{margin-right:92px!important;}'
      + '#svFeedbackBtn{opacity:0.58;min-height:36px!important;min-width:36px!important;padding:0 10px!important;font-size:11px!important;}'
      + '#svFeedbackBtn:hover{opacity:1!important;}'
      + '}'
      + '@media (max-width:560px) and (min-height:500px){'
      + '#svGrazePill{left:8px!important;top:auto!important;bottom:max(216px,calc(env(safe-area-inset-bottom,0px) + 212px))!important;transform:none!important;font-size:9.5px!important;padding:2px 7px!important;}'
      + '#hud .mobile-actions{margin-bottom:38px!important;}'
      + '#svFeedbackBtn{right:6px!important;bottom:6px!important;min-width:36px!important;min-height:36px!important;padding:0 8px!important;font-size:10.5px!important;opacity:0.56;}'
      + '}'
      + '@media (max-height:460px){'
      + '#svGrazePill{left:10px!important;top:64px!important;transform:none!important;font-size:9.5px!important;padding:2px 7px!important;}'
      + '#svClarityBtn{top:auto!important;bottom:58px!important;left:108px!important;min-height:34px!important;padding:0 9px!important;font-size:10.5px!important;}'
      + '#svBuildHudBtn{top:auto!important;bottom:58px!important;left:228px!important;min-height:34px!important;padding:0 9px!important;font-size:10.5px!important;}'
      + '#svBuildHudPanel{top:auto!important;bottom:96px!important;left:108px!important;}'
      + '}';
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
      btn.setAttribute('data-eco-mode', Boolean(typeof state !== 'undefined' && state && state.ecoMode) ? '1' : '0');
      btn.classList.toggle('sv-dense-glow', Boolean(inCombat && active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 80 && !state.ecoMode));
      btn.classList.toggle('sv-suggest-pulse', Boolean(inCombat && !active && typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 100 && !state.ecoMode));
      btn.classList.toggle('sv-boss-hint', Boolean(inCombat && !active && typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated && !state.ecoMode));
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.setAttribute('data-clarity-active', active ? '1' : '0');
      const eBulLen = (typeof state !== 'undefined' && state && Array.isArray(state.enemyBullets)) ? state.enemyBullets.length : 0;
      const eHordeLen = (typeof state !== 'undefined' && state && Array.isArray(state.enemies)) ? state.enemies.length : 0;
      const densityTier = (eBulLen >= 150 || eHordeLen >= 500) ? 'extreme' : ((eBulLen >= 80 || eHordeLen >= 250) ? 'dense' : 'normal');
      btn.setAttribute('data-density-tier', densityTier);
      btn.dataset.clarity = active ? 'on' : 'off';
      btn.dataset.mode = active ? 'clarity' : 'vivid';
      const finePtr = Boolean(window.innerWidth >= 900 && window.innerHeight >= 520 && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
      const bossGuardTxt = (inCombat && active && typeof state !== 'undefined' && state && state.bossSpawned && !state.bossDefeated && !state.ecoMode) ? ' · 🛡Boss护航' : '';
      btn.setAttribute('data-boss-guard', bossGuardTxt ? '1' : '0');
      const _rdMaxHp0 = (typeof state !== 'undefined' && state && state.player) ? Number((state.player.stats && state.player.stats.maxHp) || state.player.maxHp || 0) : 0;
      const isLowHp = Boolean(inCombat && active && _rdMaxHp0 > 0 && (state.player.hp / _rdMaxHp0) <= 0.35 && !state.ecoMode);
      btn.setAttribute('data-lowhp-guard', isLowHp ? '1' : '0');
      const isCrisisBullet = Boolean(isLowHp && Array.isArray(state.enemyBullets) && state.enemyBullets.length >= 60);
      btn.setAttribute('data-crisis-bullet', isCrisisBullet ? '1' : '0');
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
        const portraitBossDocked = Boolean(window.innerWidth <= 560 && window.innerHeight > 460);
        if (portraitBossDocked) {
          btn.style.top = '';
        } else if (window.innerWidth <= 640) {
          let safeBottom = 76;
          const bwR = document.getElementById('bossBarWrap');
          if (bwR && getComputedStyle(bwR).display !== 'none') {
            const bwr = bwR.getBoundingClientRect();
            if (bwr.height > 0) safeBottom = Math.max(safeBottom, bwr.bottom);
          }
          const tutRoot = document.getElementById('tutRoot');
          const tutCard = document.getElementById('tutCard');
          if (tutRoot && tutRoot.classList.contains('show') && tutCard) {
            const tr = tutCard.getBoundingClientRect();
            if (tr.height > 0) safeBottom = Math.max(safeBottom, tr.bottom);
          }
          const hr = document.querySelector('.hud-right');
          if (hr) {
            const hrr = hr.getBoundingClientRect();
            if (hrr.height > 0) safeBottom = Math.max(safeBottom, hrr.bottom);
          }
          const em = document.getElementById('enemyModPill');
          if (em && getComputedStyle(em).display !== 'none') {
            const emr = em.getBoundingClientRect();
            if (emr.height > 0) safeBottom = Math.max(safeBottom, emr.bottom);
          }
          btn.style.top = (Math.ceil(safeBottom) + 8) + 'px';
        } else {
          btn.style.top = '84px';
          if (window.innerHeight > 460) {
            const tutRootD = document.getElementById('tutRoot');
            const tutCardD = document.getElementById('tutCard');
            const hcD = document.querySelector('.hud-center');
            if (tutRootD && tutRootD.classList.contains('show') && tutCardD && hcD) {
              const hcr = hcD.getBoundingClientRect();
              if (hcr.height > 0 && hcr.bottom > 66) {
                tutCardD.style.top = (Math.ceil(hcr.bottom) + 8) + 'px';
              }
            }
          }
        }
        const bBtnSync = document.getElementById('svBuildHudBtn');
        if (bBtnSync && bBtnSync.classList.contains('in-combat')) {
          if (portraitBossDocked) {
            bBtnSync.style.top = '';
          } else {
            const crNow = btn.getBoundingClientRect();
            if (crNow.height > 0) bBtnSync.style.top = Math.round(crNow.bottom + 8) + 'px';
          }
        }
        if (window.__svBossPacing && typeof window.__svBossPacing.updatePill === 'function') window.__svBossPacing.updatePill();
      }
    }

    const hudMoreBtn = document.getElementById('btnHudMore');
    if (hudMoreBtn && !hudMoreBtn.dataset.svClarityBound) {
      hudMoreBtn.dataset.svClarityBound = '1';
      function syncClarityAndBuild() {
        syncBtn();
        const bBtn = document.getElementById('svBuildHudBtn');
        if (bBtn) {
          if (window.innerWidth <= 560 && window.innerHeight > 460) {
            bBtn.style.top = '';
          } else {
            const cr = btn.getBoundingClientRect();
            if (cr.height > 0) bBtn.style.top = Math.round(cr.bottom + 8) + 'px';
          }
        }
      }
      hudMoreBtn.addEventListener('click', function () {
        requestAnimationFrame(function () {
          syncClarityAndBuild();
          requestAnimationFrame(syncClarityAndBuild);
        });
        setTimeout(syncClarityAndBuild, 80);
      });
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

    // M685 [红队·减法]: Folded 500ms clarity poller into unified readability loop (-1 setInterval)
    window.__svSyncClarityTick = function () {
      try {
        if (typeof state !== 'undefined' && state && state.mode === 'play' && state.settings) {
          if (autoClarity && !state.settings.tacticalClarity && Array.isArray(state.projectiles) && state.projectiles.length >= 60) {
            state.settings.tacticalClarity = true;
          }
        }
        syncBtn();
      } catch (_) {}
    };
    syncBtn();
  }

  function patchRenderForEnemyBulletContrast() {
    try {
      if (typeof render !== 'function' || render.__svClarityWrapped) return;
      const origRender = render;
      const wrapped = function () {
        if (typeof state !== 'undefined' && state && state.mode === 'play' && typeof state.flashAlpha === 'number' && state.flashAlpha > 0) {
          const denseE = Array.isArray(state.enemies) && state.enemies.length >= 300;
          const cap = (state.settings && state.settings.tacticalClarity) ? (denseE ? 0.08 : 0.12) : (denseE ? 0.11 : 0.15);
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
            // M403-C2: High-Contrast Boss Body Outer Outline Halo under dense bullets (auto-enhanced in clarity mode, zero-alloc)
            const ebCount = Array.isArray(state.enemyBullets) ? state.enemyBullets.length : 0;
            const clarityNow = Boolean(state.settings && state.settings.tacticalClarity);
            if ((hasAliveBoss && (ebCount >= 20 || clarityNow)) || bossOutlineTestUntil > performance.now()) {
              const nowMs = performance.now();
              const pulseR = 1 + Math.sin(nowMs * 0.011) * 0.05;
              const ringW = clarityNow ? 3.8 : 2.4;
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              let drewBossOutline = false;
              for (let i = 0, n = state.enemies.length; i < n; i++) {
                const e = state.enemies[i];
                if (!e || e.dead || !e.isBoss) continue;
                drewBossOutline = true;
                const br = (Math.max(36, e.r || 42) + 7) * pulseR;
                ctx.beginPath();
                ctx.arc(e.x, e.y, br + 1.8, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
                ctx.lineWidth = ringW + 2.4;
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(e.x, e.y, br, 0, Math.PI * 2);
                ctx.strokeStyle = clarityNow ? '#fde047' : '#fb7185';
                ctx.lineWidth = ringW;
                ctx.stroke();
              }
              if (!drewBossOutline && bossOutlineTestUntil > nowMs && state.player) {
                const tx = state.player.x + 120;
                const ty = state.player.y - 60;
                const br = 48 * pulseR;
                ctx.beginPath();
                ctx.arc(tx, ty, br + 1.8, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
                ctx.lineWidth = ringW + 2.4;
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(tx, ty, br, 0, Math.PI * 2);
                ctx.strokeStyle = clarityNow ? '#fde047' : '#fb7185';
                ctx.lineWidth = ringW;
                ctx.stroke();
              }
              ctx.restore();
            }
            // M418-C2: High-contrast white core + outer ring for elite/large enemy projectiles in clarity mode (zero-alloc, capped 48)
            if (clarityNow && Array.isArray(state.enemyBullets) && state.enemyBullets.length > 0) {
              const ebs = state.enemyBullets;
              let drawnEliteB = 0;
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              for (let i = 0; i < ebs.length && drawnEliteB < 48; i++) {
                const b = ebs[i];
                if (!b || b.dead) continue;
                const br = Number(b.r || b.radius || 5);
                if (!b.isElite && !b.fromBoss && br < 7) continue;
                drawnEliteB++;
                ctx.beginPath(); ctx.arc(b.x, b.y, br + 2.2, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)'; ctx.lineWidth = 1.6; ctx.stroke();
                ctx.beginPath(); ctx.arc(b.x, b.y, Math.max(2.0, br * 0.42), 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff'; ctx.fill();
              }
              ctx.restore();
            }
            // M422-C1: High-contrast dashed perimeter outline for ground persistent hazard AoE zones in clarity mode (zero-alloc, capped 24)
            const hzArr = (Array.isArray(state.hazards) && state.hazards.length) ? state.hazards : ((Array.isArray(state.enemyZones) && state.enemyZones.length) ? state.enemyZones : (Array.isArray(state.groundHazards) ? state.groundHazards : null));
            const hzTestOn = hazardOutlineTestUntil > performance.now();
            if ((clarityNow && hzArr && hzArr.length > 0) || hzTestOn) {
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              ctx.setLineDash(HAZARD_DASH_PATTERN);
              ctx.lineWidth = 2.0;
              ctx.strokeStyle = 'rgba(251, 146, 60, 0.92)';
              if (hzArr) {
                let drawnHz = 0;
                for (let hi = 0; hi < hzArr.length && drawnHz < 24; hi++) {
                  const hz = hzArr[hi];
                  if (!hz || hz.dead) continue;
                  const hr = Math.max(16, Number(hz.r || hz.radius || 38));
                  drawnHz++;
                  ctx.beginPath(); ctx.arc(hz.x, hz.y, hr, 0, Math.PI * 2); ctx.stroke();
                }
              } else if (hzTestOn && state.player) {
                ctx.beginPath(); ctx.arc(state.player.x + 80, state.player.y, 44, 0, Math.PI * 2); ctx.stroke();
              }
              ctx.setLineDash([]);
              ctx.restore();
            }
            // M427-C1: High-contrast red-white Boss telegraph center axis line in clarity mode (zero-alloc)
            const teleTestOn = bossTelegraphTestUntil > performance.now();
            if ((clarityNow && hasAliveBoss && state.player) || (teleTestOn && state.player)) {
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              ctx.setLineDash(TELEGRAPH_AXIS_DASH);
              let drewTele = false;
              if (Array.isArray(state.enemies)) {
                for (let ti = 0; ti < state.enemies.length; ti++) {
                  const be = state.enemies[ti];
                  if (!be || be.dead || !be.isBoss) continue;
                  const winding = Boolean(be.charging || be.casting || be.telegraph > 0 || (Number(be.attackTimer || 0) < 0.45 && Number(be.attackTimer || 0) > 0));
                  if (!winding && !teleTestOn) continue;
                  drewTele = true;
                  ctx.beginPath(); ctx.moveTo(be.x, be.y); ctx.lineTo(state.player.x, state.player.y);
                  ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)'; ctx.lineWidth = 3.2; ctx.stroke();
                  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'; ctx.lineWidth = 1.2; ctx.stroke();
                }
              }
              if (teleTestOn && !drewTele) {
                ctx.beginPath(); ctx.moveTo(state.player.x - 120, state.player.y - 60); ctx.lineTo(state.player.x + 60, state.player.y + 30);
                ctx.strokeStyle = 'rgba(244, 63, 94, 0.88)'; ctx.lineWidth = 3.2; ctx.stroke();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'; ctx.lineWidth = 1.2; ctx.stroke();
              }
              ctx.setLineDash([]);
              ctx.restore();
            }
            // M433-C1: Dash-ready 0.25s cyan-white foot ring flash in readability/clarity pass (zero alloc)
            if (state.player) {
              const nowDashMs = performance.now();
              const curDashCd = Number(state.player.dashTimer != null ? state.player.dashTimer : (state.player.dashCd || state.dashCd || 0));
              if (prevDashCd > 0.05 && curDashCd <= 0) dashReadyGlowUntil = nowDashMs + 260;
              prevDashCd = curDashCd;
              if (dashReadyGlowUntil > nowDashMs) {
                const frac = 1 - Math.min(1, (dashReadyGlowUntil - nowDashMs) / 260);
                const rad = 18 + frac * 12;
                ctx.save();
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.translate(vw * 0.5, vh * 0.5);
                ctx.scale(zoom, zoom);
                ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
                ctx.beginPath(); ctx.arc(state.player.x, state.player.y, rad, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(186, 230, 253, ' + (0.88 * (1 - frac * 0.65)).toFixed(2) + ')';
                ctx.lineWidth = 2.4; ctx.stroke();
                ctx.restore();
              }
            }
            // M439-C1: Clarity mode thin white dotted trail behind homing/elite missiles (zero-alloc, cap 24)
            const homingTestOn = homingTrailTestUntil > performance.now();
            if ((clarityNow || homingTestOn) && !state.ecoMode && Array.isArray(state.enemyBullets)) {
              let drawnTrails = 0;
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              ctx.setLineDash(HOMING_TRAIL_DASH);
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
              ctx.lineWidth = 1.4;
              for (let hi = 0; hi < state.enemyBullets.length && drawnTrails < 24; hi++) {
                const hb = state.enemyBullets[hi];
                if (!hb || (!hb.homing && !hb.isHoming && !hb.isElite && !hb.fromBoss && !homingTestOn)) continue;
                const hvx = Number(hb.vx || 0), hvy = Number(hb.vy || 0);
                const hspd = Math.hypot(hvx, hvy);
                if (hspd < 1) continue;
                const nx = hvx / hspd, ny = hvy / hspd;
                ctx.beginPath();
                ctx.moveTo(hb.x, hb.y);
                ctx.lineTo(hb.x - nx * 28, hb.y - ny * 28);
                ctx.stroke();
                drawnTrails++;
              }
              ctx.setLineDash([]);
              ctx.restore();
            }
            // M442-C2: Clarity mode 0.9s pulsing gold-white ring around uncollected rare chests/pickups (zero-alloc, cap 12)
            const nowChestMs = performance.now();
            const chestTestOn = chestRingTestUntil > nowChestMs;
            if ((clarityNow || chestTestOn) && !state.ecoMode && Array.isArray(state.pickups)) {
              let drawnChests = 0;
              const pulse09 = (nowChestMs % 900) / 900;
              const ringR = 16 + pulse09 * 12;
              const ringAlpha = (0.85 * (1 - pulse09 * 0.65)).toFixed(2);
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              for (let ci = 0; ci < state.pickups.length && drawnChests < 12; ci++) {
                const pk = state.pickups[ci];
                if (!pk) continue;
                const isRarePk = pk.type === 'chest' || pk.type === 'relic' || pk.type === 'gear' || pk.type === 'bossChest' || Boolean(pk.rarity || pk.isRare);
                if (!isRarePk) continue;
                ctx.beginPath(); ctx.arc(pk.x, pk.y, ringR, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(254, 240, 138, ' + ringAlpha + ')';
                ctx.lineWidth = 2.0; ctx.stroke();
                ctx.beginPath(); ctx.arc(pk.x, pk.y, ringR * 0.68, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 255, 255, ' + ringAlpha + ')';
                ctx.lineWidth = 1.2; ctx.stroke();
                drawnChests++;
              }
              ctx.restore();
            }
            // M406-C2: High-Contrast Player Center Hitbox White Core Dot under dense bullets / clarity mode (zero-alloc)
            if (state.player && (clarityNow || ebCount >= 24 || playerCoreTestUntil > performance.now())) {
              const px = state.player.x;
              const py = state.player.y;
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              ctx.beginPath(); ctx.arc(px, py, 5.4, 0, Math.PI * 2); ctx.fillStyle = 'rgba(2, 6, 23, 0.9)'; ctx.fill();
              ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fillStyle = clarityNow ? '#fde047' : '#38bdf8'; ctx.fill();
              ctx.beginPath(); ctx.arc(px, py, 2.0, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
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
          // M364-C1: High-contrast outline on lethal nearby enemy bullets (<=115px) + directional near-threat danger arc
          if (typeof state !== 'undefined' && state && state.mode === 'play' && !state.ecoMode && state.player && Array.isArray(state.enemyBullets) && state.enemyBullets.length > 0 && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const pxB = Number(state.player.x) || 0;
            const pyB = Number(state.player.y) || 0;
            const ebs = state.enemyBullets;
            const scanMax = Math.min(ebs.length, 80);
            let nearestDistSq = 115 * 115;
            let nearestAng = null;
            let nearHits = [];
            for (let bi = 0; bi < scanMax; bi++) {
              const b = ebs[bi];
              if (!b) continue;
              const dx = (Number(b.x) || 0) - pxB;
              const dy = (Number(b.y) || 0) - pyB;
              const d2 = dx * dx + dy * dy;
              if (d2 <= 115 * 115) {
                nearHits.push(b);
                if (d2 < nearestDistSq) {
                  nearestDistSq = d2;
                  nearestAng = Math.atan2(dy, dx);
                }
              }
            }
            if (nearHits.length > 0) {
              const zoomB = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
              const dprB = window.devicePixelRatio || 1;
              const vwB = canvas.width / dprB, vhB = canvas.height / dprB;
              ctx.save();
              ctx.setTransform(dprB, 0, 0, dprB, 0, 0);
              ctx.translate(vwB * 0.5, vhB * 0.5);
              ctx.scale(zoomB, zoomB);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              for (let hi = 0; hi < Math.min(nearHits.length, 16); hi++) {
                const nb = nearHits[hi];
                const br = Math.max(5, (Number(nb.r) || 6) + 3.5);
                ctx.beginPath();
                ctx.arc(nb.x, nb.y, br, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                ctx.lineWidth = 1.6;
                ctx.stroke();
              }
              if (nearestAng !== null) {
                ctx.beginPath();
                ctx.arc(pxB, pyB, 36, nearestAng - 0.52, nearestAng + 0.52);
                ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
                ctx.lineWidth = 3.2;
                ctx.lineCap = 'round';
                ctx.stroke();
              }
              ctx.restore();
            }
          }
          // M356-C1: Diegetic foot Graze-Overdrive progress ring around player (no HUD glance needed, auto-hidden in ecoMode)
          if (typeof state !== 'undefined' && state && state.mode === 'play' && !state.ecoMode && state.player && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas && window.__svGraze && typeof window.__svGraze.getStats === 'function') {
            const gs = window.__svGraze.getStats();
            const charge = Math.min(100, Math.max(0, Number(gs && gs.charge) || 0));
            const odLeft = Math.max(0, Number(gs && gs.overdriveLeft) || 0);
            if (charge >= 12 || odLeft > 0) {
              const zoomG = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
              const dprG = window.devicePixelRatio || 1;
              const vwG = canvas.width / dprG, vhG = canvas.height / dprG;
              const rad = 28;
              ctx.save();
              ctx.setTransform(dprG, 0, 0, dprG, 0, 0);
              ctx.translate(vwG * 0.5, vhG * 0.5);
              ctx.scale(zoomG, zoomG);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              // Subtle track ring
              ctx.beginPath();
              ctx.arc(state.player.x, state.player.y, rad, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
              ctx.lineWidth = 2.4;
              ctx.stroke();
              // Active progress / overdrive arc
              const pct = odLeft > 0 ? Math.min(1, odLeft / 6) : (charge / 100);
              ctx.beginPath();
              ctx.arc(state.player.x, state.player.y, rad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
              ctx.strokeStyle = odLeft > 0 ? 'rgba(250, 204, 21, 0.92)' : (charge >= 85 ? 'rgba(251, 191, 36, 0.88)' : 'rgba(56, 189, 248, 0.82)');
              ctx.lineWidth = odLeft > 0 ? 3.4 : 2.8;
              ctx.lineCap = 'round';
              ctx.stroke();
              ctx.restore();
            }
          }
          // M368-C2: Close-range (<=140px) high-risk elite/charger/exploder pulsing crimson threat ring
          if (typeof state !== 'undefined' && state && state.mode === 'play' && !state.ecoMode && state.player && Array.isArray(state.enemies) && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const pxE = Number(state.player.x) || 0;
            const pyE = Number(state.player.y) || 0;
            const zoomE = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
            const dprE = window.devicePixelRatio || 1;
            const vwE = canvas.width / dprE, vhE = canvas.height / dprE;
            const pulseE = 0.55 + 0.45 * Math.sin(performance.now() * 0.015);
            let drawnElites = 0;
            ctx.save();
            ctx.setTransform(dprE, 0, 0, dprE, 0, 0);
            ctx.translate(vwE * 0.5, vhE * 0.5);
            ctx.scale(zoomE, zoomE);
            ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
            ctx.strokeStyle = `rgba(244, 63, 94, ${(0.82 * pulseE).toFixed(3)})`;
            ctx.lineWidth = 2.4;
            ctx.setLineDash([5, 4]);
            for (let i = 0; i < state.enemies.length && drawnElites < 12; i++) {
              const e = state.enemies[i];
              if (!e || e.dead || e.hp <= 0) continue;
              const isHighRisk = Boolean(e.isElite || e.elite || e.isBoss || e.exploder || e.charger || e.type === 'charger' || e.type === 'exploder' || (Number(e.r) || 0) >= 18);
              if (!isHighRisk) continue;
              const dxE = (Number(e.x) || 0) - pxE;
              const dyE = (Number(e.y) || 0) - pyE;
              if (dxE * dxE + dyE * dyE <= 19600) {
                const radE = Math.max(16, (Number(e.r) || 14) + 6 + pulseE * 3);
                ctx.beginPath();
                ctx.arc(e.x, e.y, radE, 0, Math.PI * 2);
                ctx.stroke();
                drawnElites++;
              }
            }
            ctx.setLineDash([]);
            ctx.restore();
          }
          // M6-C2: Non-blocking level-up overdrive shockwave ring burst
          if (typeof state !== 'undefined' && state && state.mode === 'play' && state.player && typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
            const curLv = state.player.lv || 1;
            if (curLv > _lastLv) { _lastLv = curLv; _lvFlashUntil = performance.now() + 650; }
            else if (curLv < _lastLv) { _lastLv = curLv; }
            const nowMs = performance.now();
            const lvFlip = svVfxSprites.levelup_ring_flipbook;
            const hasLvFlip = Boolean(lvFlip && lvFlip.complete && lvFlip.naturalWidth > 0);
            const hasLvStatic = Boolean(svVfxSprites.levelup_ring && svVfxSprites.levelup_ring.complete && svVfxSprites.levelup_ring.naturalWidth > 0);
            if (nowMs < _lvFlashUntil && !state.ecoMode && (hasLvFlip || hasLvStatic)) {
              const t = Math.min(0.9999, Math.max(0, 1 - ((_lvFlashUntil - nowMs) / 650)));
              const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
              const dpr = window.devicePixelRatio || 1;
              const vw = canvas.width / dpr, vh = canvas.height / dpr;
              const clarityOn = Boolean(state.settings && state.settings.tacticalClarity);
              ctx.save();
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
              ctx.translate(vw * 0.5, vh * 0.5);
              ctx.scale(zoom, zoom);
              ctx.translate(-(state.cam ? state.cam.x : 0), -(state.cam ? state.cam.y : 0));
              if (hasLvFlip) {
                const fIdx = Math.min(7, (t * 8) | 0);
                const cw = (lvFlip.naturalWidth / 4) | 0;
                const ch = (lvFlip.naturalHeight / 2) | 0;
                const sz = 120 + t * 75;
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = Math.max(0, (t > 0.75 ? (1 - (t - 0.75) / 0.25) : 1)) * (clarityOn ? 0.24 : 0.36);
                ctx.drawImage(lvFlip, (fIdx % 4) * cw, ((fIdx / 4) | 0) * ch, cw, ch, state.player.x - sz * 0.5, state.player.y - sz * 0.5, sz, sz);
              } else {
                const sz = 80 + t * 110;
                ctx.globalAlpha = Math.max(0, 1 - t) * 0.36;
                ctx.drawImage(svVfxSprites.levelup_ring, state.player.x - sz * 0.5, state.player.y - sz * 0.5, sz, sz);
              }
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
      if (e.shiftKey && (e.key === 'c' || e.key === 'C')) {
        const tagS = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tagS === 'input' || tagS === 'textarea' || tagS === 'select') return;
        const stS = (typeof state !== 'undefined' && state) ? state : window.state;
        if (!stS || stS.mode !== 'play' || document.querySelector('.overlay.show')) return;
        cycleAllyVfxOpacity();
        e.preventDefault();
        return;
      }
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

  // M356-C1: Persistent Ally VFX Opacity control (1.0 -> 0.65 -> 0.35) to keep enemy bullets crisp in late game
  const ALLY_OPACITY_KEY = 'sv_ally_vfx_opacity_v1';
  const ALLY_OPACITY_STEPS = [1.0, 0.65, 0.35];
  let allyVfxOpacity = 1.0;
  try {
    const savedOp = parseFloat(localStorage.getItem(ALLY_OPACITY_KEY) || '1');
    if (Number.isFinite(savedOp) && savedOp >= 0.3 && savedOp <= 1.0) allyVfxOpacity = savedOp;
  } catch (_) {}

  function applyAllyVfxOpacity(val) {
    const clamped = Math.max(0.3, Math.min(1.0, Number(val) || 1.0));
    allyVfxOpacity = Math.round(clamped * 100) / 100;
    try { localStorage.setItem(ALLY_OPACITY_KEY, String(allyVfxOpacity)); } catch (_) {}
    try {
      const st = (typeof state !== 'undefined' && state) ? state : window.state;
      if (st) {
        st.settings = st.settings || {};
        st.settings.allyVfxOpacity = allyVfxOpacity;
      }
      document.documentElement.style.setProperty('--sv-ally-vfx-opacity', String(allyVfxOpacity));
      const btn = document.getElementById('svClarityBtn');
      if (btn) btn.setAttribute('data-ally-opacity', String(Math.round(allyVfxOpacity * 100)));
    } catch (_) {}
    return allyVfxOpacity;
  }

  function cycleAllyVfxOpacity() {
    const idx = ALLY_OPACITY_STEPS.findIndex(function (v) { return Math.abs(v - allyVfxOpacity) < 0.05; });
    const next = ALLY_OPACITY_STEPS[(idx + 1) % ALLY_OPACITY_STEPS.length];
    applyAllyVfxOpacity(next);
    try {
      if (typeof showToast === 'function') {
        showToast('👁 友方特效透明度：' + Math.round(next * 100) + '% (Shift+C)');
      }
    } catch (_) {}
    return next;
  }

  // RT185-C1: Inject mobile-tappable Ally VFX Opacity pill inside #pauseOverlay next to .ps-tac
  function syncPauseOpacityBtn() {
    try {
      const pov = document.getElementById('pauseOverlay');
      if (!pov || !pov.classList.contains('show')) return;
      const tacBtn = pov.querySelector('.ps-tac');
      if (!tacBtn || !tacBtn.parentElement) return;
      let opBtn = document.getElementById('svPauseAllyOpacityBtn');
      if (!opBtn) {
        opBtn = document.createElement('button');
        opBtn.type = 'button';
        opBtn.id = 'svPauseAllyOpacityBtn';
        opBtn.className = 'pill-opt';
        opBtn.addEventListener('click', function () {
          cycleAllyVfxOpacity();
          syncPauseOpacityBtn();
        });
        tacBtn.insertAdjacentElement('afterend', opBtn);
      }
      const pct = Math.round(allyVfxOpacity * 100);
      opBtn.textContent = '友方特效:' + pct + '%';
      opBtn.classList.toggle('active', pct < 100);
    } catch (_) {}
  }

  let _syncingPauseOp = false;
  // RT310-S3 (M660) [红队·减法]: Consolidated 2 pause MutationObservers into 1 guarded observer on #pauseOverlay
  function bindPauseOpacityObserver() {
    // M702 [红队·减法]: Route #pauseOverlay watch through shared window.__svObserveDom (-1 MO)
    const pov = document.getElementById('pauseOverlay');
    if (pov && typeof window.__svObserveDom === 'function') {
      window.__svObserveDom(pov, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true }, function () {
        if (_syncingPauseOp || !pov.classList.contains('show')) return;
        if (document.getElementById('svPauseAllyOpacityBtn')) return;
        _syncingPauseOp = true;
        try { syncPauseOpacityBtn(); } finally { _syncingPauseOp = false; }
      });
    }
    // RT186-C1: Long-press (420ms) on #svClarityBtn cycles Ally VFX Opacity in combat on mobile without extra HUD clutter
    const cbtn = document.getElementById('svClarityBtn');
    if (cbtn && !cbtn._svLongPressBound) {
      cbtn._svLongPressBound = true;
      let lpTimer = null;
      let lpFired = false;
      cbtn.addEventListener('pointerdown', function () {
        lpFired = false;
        clearTimeout(lpTimer);
        lpTimer = setTimeout(function () {
          lpFired = true;
          cycleAllyVfxOpacity();
        }, 420);
      }, { passive: true });
      const clearLp = function () { clearTimeout(lpTimer); };
      cbtn.addEventListener('pointerup', clearLp, { passive: true });
      cbtn.addEventListener('pointercancel', clearLp, { passive: true });
      cbtn.addEventListener('pointerleave', clearLp, { passive: true });
      cbtn.addEventListener('click', function (ev) {
        if (lpFired) {
          lpFired = false;
          ev.stopImmediatePropagation();
          ev.preventDefault();
        }
      }, true);
    }
  }

  function init() {
    injectStyle();
    injectToggle();
    patchRenderForEnemyBulletContrast();
    bindClarityHotkey();
    applyAllyVfxOpacity(allyVfxOpacity);
    bindPauseOpacityObserver();
    mountLowHpVignette();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // M397-C2: Low-HP (<30% HP) Non-Blocking Breathing Edge Vignette (attenuated in ecoMode)
  let lowHpVigEl = null;
  let lowHpTestUntil = 0;
  let bossOutlineTestUntil = 0;
  let hazardOutlineTestUntil = 0;
  const HAZARD_DASH_PATTERN = [6, 4];
  let bossTelegraphTestUntil = 0;
  const TELEGRAPH_AXIS_DASH = [10, 6];
  let dashReadyGlowUntil = 0;
  let homingTrailTestUntil = 0;
  let chestRingTestUntil = 0;
  const HOMING_TRAIL_DASH = [3, 4];
  let prevDashCd = 0;
  let playerCoreTestUntil = 0;
  function mountLowHpVignette() {
    if (lowHpVigEl || !document.body) return;
    const stEl = document.createElement('style');
    stEl.textContent = '#svLowHpVignette{position:fixed;inset:0;pointer-events:none;z-index:92;display:none;box-shadow:inset 0 0 64px 16px rgba(225,29,72,0.52);transition:opacity 0.25s ease;}@keyframes svLowHpBreath{0%,100%{opacity:0.42;}50%{opacity:0.88;}}#svLowHpVignette.active{display:block;animation:svLowHpBreath 1.15s ease-in-out infinite;}#svLowHpVignette.eco{box-shadow:inset 0 0 36px 8px rgba(225,29,72,0.28);animation:none;opacity:0.55;}body.sv-clarity-on #eventBanner,body.sv-clarity-on .event-banner{border-color:#fde047!important;box-shadow:0 0 12px rgba(250,204,21,0.55)!important;color:#fef9c3!important;}';
    document.head.appendChild(stEl);
    lowHpVigEl = document.createElement('div');
    lowHpVigEl.id = 'svLowHpVignette';
    lowHpVigEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(lowHpVigEl);
    // M674 [红队·减法]: lowHpVigEl watcher folded into unified readability loop (-1 setInterval)
  }

  window.SurvivorModules = window.SurvivorModules || {};

  // M449-C1: Angular de-clustering for offscreen indicators (merges same-label arrows within 14 deg into "精英 ×N")
  window.__svClusterOffscreen = function (list, W, H) {
    if (!Array.isArray(list) || list.length === 0) return list || [];
    const minSy = (W <= 560 && H > W) ? 118 : ((H <= 440 && W > H) ? 78 : 0);
    const THRESH = 0.244; // ~14 degrees
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const ang = Math.atan2(item.sy - H * 0.5, item.sx - W * 0.5);
      let merged = false;
      if (item.label === '精英' || item.label === '装备') {
        for (let j = 0; j < out.length; j++) {
          const g = out[j];
          if (g._baseLabel !== item.label) continue;
          let da = Math.abs(ang - g._ang);
          if (da > Math.PI) da = Math.PI * 2 - da;
          if (da <= THRESH) {
            g._cnt++;
            g.label = g._baseLabel + ' ×' + g._cnt;
            g.prio = Math.max(g.prio, item.prio);
            merged = true;
            break;
          }
        }
      }
      if (!merged) {
        const safeSy = (minSy > 0 && item.sy < minSy) ? minSy : item.sy;
        const safeSx = (H <= 440 && W > H && item.sx < 136 && safeSy > 56 && safeSy < 204) ? 136 : item.sx;
        out.push({ x: item.x, y: item.y, sx: safeSx, sy: safeSy, color: item.color, label: item.label, prio: item.prio, _baseLabel: item.label, _ang: ang, _cnt: 1 });
      }
    }
    return out;
  };

  window.SurvivorModules.readability = { offscreenEliteClusterReady: true, playerHitboxCoreGlowReady: true,
    syncPlayerHitboxCoreGlow: function (opts) {
      try {
        const o = opts && typeof opts === 'object' ? opts : {};
        const clarityOn = Boolean(o.clarityOn);
        const bullets = Math.max(0, Number(o.bulletCount || 0));
        const active = clarityOn || bullets >= 40 || Boolean(o.forcePreview);
        let core = document.getElementById('svPlayerHitboxCoreGlow');
        if (!core) {
          core = document.createElement('div');
          core.id = 'svPlayerHitboxCoreGlow';
          core.setAttribute('data-readonly', 'true');
          core.style.cssText = 'position:fixed;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid #ffffff;box-shadow:0 0 10px rgba(56,189,248,0.92),inset 0 0 4px #38bdf8;pointer-events:none;z-index:21;opacity:0;transition:opacity 0.14s ease;';
          document.body.appendChild(core);
        }
        core.dataset.clarityBoost = clarityOn ? '1' : '0';
        core.style.opacity = active ? (clarityOn ? '0.95' : '0.72') : '0';
        return { active: active, clarityBoost: clarityOn, pointerEvents: 'none' };
      } catch (_) { return { active: false, clarityBoost: false, pointerEvents: 'none' }; }
    }, pickupContrastBeaconReady: true, syncPickupBeaconHighlight: function (active, clarityOn) {
      try {
        const boost = Boolean(clarityOn || document.body.classList.contains('clarity-on'));
        let el = document.getElementById('svPickupContrastBeacon');
        if (!active) {
          if (el) el.style.opacity = '0';
          return { active: false, clarityBoost: boost, pointerEvents: 'none' };
        }
        if (!el) {
          el = document.createElement('div');
          el.id = 'svPickupContrastBeacon';
          el.setAttribute('data-readonly', 'true');
          el.style.cssText = 'position:fixed;right:14px;bottom:104px;pointer-events:none;z-index:24;padding:3px 9px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(52,211,153,0.82);color:#a7f3d0;font:700 11px/1.3 system-ui,sans-serif;white-space:nowrap;opacity:0;transition:opacity 0.16s ease;';
          document.body.appendChild(el);
        }
        el.style.borderColor = boost ? 'rgba(110,243,197,0.98)' : 'rgba(52,211,153,0.75)';
        el.style.boxShadow = boost ? '0 0 14px rgba(52,211,153,0.55)' : '0 0 8px rgba(52,211,153,0.28)';
        el.dataset.clarityBoost = boost ? '1' : '0';
        el.textContent = '🧲 场上有磁铁/补给';
        el.style.opacity = '1';
        return { active: true, clarityBoost: boost, pointerEvents: 'none' };
      } catch (_) { return { active: false, pointerEvents: 'none' }; }
    }, bossLaserEdgeWarnReady: true, triggerBossLaserEdgeWarning: function (side, clarityOn) {
      try {
        const edge = (side === 'left' || side === 'right' || side === 'bottom') ? side : 'top';
        const boost = Boolean(clarityOn || document.body.classList.contains('clarity-on'));
        let el = document.getElementById('svBossLaserEdgeWarn');
        if (!el) {
          el = document.createElement('div');
          el.id = 'svBossLaserEdgeWarn';
          el.setAttribute('data-readonly', 'true');
          el.style.cssText = 'position:fixed;pointer-events:none;z-index:24;opacity:0;transition:opacity 0.14s ease;';
          document.body.appendChild(el);
        }
        const thick = boost ? '6px' : '4px';
        const col = boost ? 'rgba(248,113,113,0.92)' : 'rgba(248,113,113,0.68)';
        el.style.left = edge === 'right' ? 'auto' : '0';
        el.style.right = edge === 'left' ? 'auto' : '0';
        el.style.top = edge === 'bottom' ? 'auto' : '0';
        el.style.bottom = edge === 'top' ? 'auto' : '0';
        el.style.width = (edge === 'left' || edge === 'right') ? thick : '100%';
        el.style.height = (edge === 'top' || edge === 'bottom') ? thick : '100%';
        el.style.background = col;
        el.style.boxShadow = '0 0 18px ' + col;
        el.dataset.edge = edge;
        el.dataset.clarityBoost = boost ? '1' : '0';
        el.style.opacity = '1';
        clearTimeout(window.__svBossLaserEdgeTimer);
        window.__svBossLaserEdgeTimer = setTimeout(function () {
          try { el.style.opacity = '0'; } catch (_) {}
        }, 900);
        return { triggered: true, edge: edge, durationMs: 900, clarityBoost: boost, pointerEvents: 'none' };
      } catch (_) { return { triggered: false }; }
    }, sniperLaserAimAxisReady: true, triggerSniperAimAxis: function (angleDeg) {
    try {
      const deg = Number.isFinite(Number(angleDeg)) ? Number(angleDeg) : 0;
      let axis = document.getElementById('svSniperAimAxis');
      if (!axis) {
        axis = document.createElement('div');
        axis.id = 'svSniperAimAxis';
        axis.style.cssText = 'position:fixed;left:50%;top:50%;width:min(76vw,520px);height:0;border-top:2px dashed rgba(248,113,113,0.62);pointer-events:none;z-index:8400;transform-origin:center center;opacity:0;transition:opacity 0.08s ease;';
        document.body.appendChild(axis);
      }
      axis.style.transform = 'translate(-50%,-50%) rotate(' + deg + 'deg)';
      axis.style.opacity = '0.62';
      axis.dataset.angle = String(deg);
      clearTimeout(window.__svSniperAimAxisTimer);
      window.__svSniperAimAxisTimer = setTimeout(function () {
        try { axis.style.opacity = '0'; } catch (_) {}
      }, 600);
      return true;
    } catch (_) { return false; }
  }, landscapeOffscreenTopGuardReady: true, portraitOffscreenTopGuardReady: true, landscapeLeftHudGuardReady: true, ready: true, gearBeamReady: true, bossHitboxCue: true, gearBeaconReady: true, portraitTopHudGuardReady: true, hotkeyCReady: true, clarityFlashTipReady: true, clarityBtnStateSyncReady: true, clarityActiveGlowReady: true, bossClarityHintDotReady: true, clarityHighDensityGlowReady: true, claritySuggestPulseReady: true, clarityBossActiveLabelReady: true, clarityLowHpGuardCueReady: true, clarityOverdriveSyncTagReady: true, clarityEcoCompactLabelReady: true, clarityActiveAriaStateReady: true, clarityHighHordeEyeCareReady: true, clarity150BulletSuggestReady: true, clarityDualDensityGuardReady: true, clarityLowHpBulletGuardReady: true, mobileCompactHotkeyCleanReady: true, clarityBossBulletSuggestReady: true, clarityExtremeHordeDenoiseReady: true, clarityBtnOverflowGuardReady: true, clarityHudSafeOffsetReady: true, clarityTutDualRafReady: true, clarityActiveAttrReady: true, clarityDensityTierAttrReady: true, clarityBuildSyncGuardReady: true, clarityEcoModeAttrReady: true, clarityBossGuardAttrReady: true, clarityLowHpAttrReady: true, clarityCrisisBulletAttrReady: true, diegeticGrazeRingReady: true, nearBulletDangerArcReady: true, eliteNearPulseRingReady: true, allyVfxOpacityReady: true, allyVfxCanvasWiredReady: true, pauseOpacityToggleReady: true, pauseOpacityPersistReady: true, clarityLongPressOpacityReady: true, lowHpEdgeVignetteReady: true, bossHighContrastOutlineReady: true, playerCoreWhiteDotReady: true, eliteBannerClaritySyncReady: true, eliteBulletWhiteCoreClarityReady: true, hazardDashedOutlineReady: true, bossTelegraphAxisReady: true, dashReadyFootGlowReady: true, homingMissileTrailReady: true, clarityChestPulseRingReady: true, triggerTestChestPulseRing: function () { chestRingTestUntil = performance.now() + 3000; }, triggerTestHomingTrail: function () { homingTrailTestUntil = performance.now() + 3000; }, triggerTestDashReadyGlow: function () { dashReadyGlowUntil = performance.now() + 2600; }, triggerTestBossTelegraphAxis: function () { bossTelegraphTestUntil = performance.now() + 3000; }, triggerTestHazardOutline: function () { hazardOutlineTestUntil = performance.now() + 3000; }, triggerTestPlayerCoreDot: function () { playerCoreTestUntil = performance.now() + 3000; }, triggerTestBossOutline: function () { bossOutlineTestUntil = performance.now() + 3000; }, triggerTestLowHpVignette: function () { lowHpTestUntil = Date.now() + 3000; if (lowHpVigEl) lowHpVigEl.classList.add('active'); }, syncPauseOpacityBtn: syncPauseOpacityBtn, setAllyVfxOpacity: applyAllyVfxOpacity, getAllyVfxOpacity: function () { return allyVfxOpacity; }, cycleAllyVfxOpacity: cycleAllyVfxOpacity, vfx: svVfxSprites };

  // M600: Extreme bullet density (>220 enemy projectiles) one-time 1.5s non-blocking clarity mode [C] hint pill (mutually exclusive with #tutCard & overlays)
  try {
    let m600ShownRunId = -1;
    let m600HideTimer = null;
    function isTutOrOverlayVisibleM600() {
      const tut = document.getElementById('tutCard');
      if (tut && getComputedStyle(tut).display !== 'none' && getComputedStyle(tut).visibility !== 'hidden') return true;
      return !!document.querySelector('.overlay.show, #levelOverlay.show, #pauseOverlay.show, #marketOverlay.show, #overOverlay.show');
    }
    function triggerDenseBulletClarityHint(forceCount) {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state || {};
        const runId = Number(st.runId || st.startTime || 1);
        const isForce = typeof forceCount === 'number';
        if (!isForce && m600ShownRunId === runId) return { shown: false, reason: 'already_shown' };
        if (isTutOrOverlayVisibleM600()) return { shown: false, suppressed: true, reason: 'tut_or_overlay' };
        const clarityBtn = document.getElementById('svClarityBtn');
        const clarityOn = (clarityBtn && (clarityBtn.getAttribute('aria-pressed') === 'true' || (clarityBtn.textContent || '').includes(':开')));
        if (!isForce && clarityOn) return { shown: false, reason: 'already_on' };
        const bullets = st.eBullets || st.enemyBullets || [];
        const cnt = isForce ? forceCount : (Array.isArray(bullets) ? bullets.length : 0);
        if (cnt <= 220) return { shown: false, reason: 'below_threshold', count: cnt };
        m600ShownRunId = runId;
        let pill = document.getElementById('svM600ClarityDensePill');
        if (!pill) {
          pill = document.createElement('div');
          pill.id = 'svM600ClarityDensePill';
          pill.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:8450;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.9);border:1px solid rgba(56,189,248,0.68);color:#bae6fd;font:700 12px/1.3 system-ui,sans-serif;pointer-events:none;white-space:nowrap;box-shadow:0 4px 16px rgba(2,6,23,0.45);transition:opacity 0.2s ease;';
          document.body.appendChild(pill);
        }
        pill.textContent = '👁 弹幕密集（' + cnt + '+）· 建议开启「弹幕清晰 [C]」降噪';
        pill.style.opacity = '1';
        pill.style.display = 'block';
        clearTimeout(m600HideTimer);
        m600HideTimer = setTimeout(function () {
          try { if (pill) { pill.style.opacity = '0'; setTimeout(function () { if (pill) pill.style.display = 'none'; }, 220); } } catch (_) {}
        }, 1500);
        return { shown: true, count: cnt };
      } catch (_) { return { shown: false }; }
    }
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.denseBulletClarityHintReady = true;
      window.SurvivorModules.readability.triggerDenseBulletClarityHint = triggerDenseBulletClarityHint;
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.denseBulletClarityHintReady = true;
    window.__svReadability.triggerDenseBulletClarityHint = triggerDenseBulletClarityHint;

  } catch (_) {}

  // M609: Boss charge/laser lock translucent escape safe-arc near player (zero hitbox occlusion, synced with clarity mode)
  try {
    let m609HideTimer = null;
    function triggerBossEscapeSafeArc(angleDeg) {
      try {
        const deg = Number.isFinite(Number(angleDeg)) ? Math.round(Number(angleDeg)) : 90;
        const clarityBtn = document.getElementById('svClarityBtn');
        const clarityOn = Boolean(clarityBtn && (clarityBtn.getAttribute('aria-pressed') === 'true' || (clarityBtn.textContent || '').includes(':开')));
        let arc = document.getElementById('svM609BossSafeArc');
        if (!arc) {
          arc = document.createElement('div');
          arc.id = 'svM609BossSafeArc';
          arc.style.cssText = 'position:fixed;left:50%;top:50%;width:92px;height:92px;border-radius:50%;border:3px solid transparent;border-top-color:rgba(110,243,197,0.82);pointer-events:none;z-index:8410;opacity:0;transition:opacity 0.12s ease;box-sizing:border-box;';
          document.body.appendChild(arc);
        }
        arc.style.borderTopColor = clarityOn ? 'rgba(56,189,248,0.95)' : 'rgba(110,243,197,0.82)';
        arc.style.transform = 'translate(-50%,-50%) rotate(' + deg + 'deg)';
        arc.style.opacity = '1';
        arc.dataset.angle = String(deg);
        clearTimeout(m609HideTimer);
        m609HideTimer = setTimeout(function () {
          try { if (arc) arc.style.opacity = '0'; } catch (_) {}
        }, 650);
        return { shown: true, angle: deg, clarityEnhanced: clarityOn };
      } catch (_) { return { shown: false }; }
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.bossEscapeSafeArcReady = true;
    window.__svReadability.triggerBossEscapeSafeArc = triggerBossEscapeSafeArc;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.bossEscapeSafeArcReady = true;
      window.SurvivorModules.readability.triggerBossEscapeSafeArc = triggerBossEscapeSafeArc;
    }
  } catch (_) {}

  // RT296-C (M620): Low-HP (<30%) soft amber edge vignette pulse (clarity-synced, mutex with #tutCard & overlays)
  try {
    function updateLowHpAmberPulse(hpRatioOverride) {
      try {
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const p = st && st.player;
        const ratio = Number.isFinite(Number(hpRatioOverride))
          ? Number(hpRatioOverride)
          : (p && p.maxHp > 0 ? (Number(p.hp) / Number(p.maxHp)) : 1);
        const tut = document.getElementById('tutCard');
        const tutVis = tut && getComputedStyle(tut).display !== 'none' && getComputedStyle(tut).visibility !== 'hidden';
        const hasOv = !!document.querySelector('.overlay.show, #levelOverlay.show, #pauseOverlay.show, #marketOverlay.show, #overOverlay.show');
        const active = ratio > 0 && ratio < 0.30 && !tutVis && !hasOv;
        let vig = document.getElementById('svRT296CLowHpAmber');
        if (!active) {
          if (vig) vig.style.opacity = '0';
          return { active: false, ratio: Number(ratio.toFixed(3)), suppressed: Boolean(tutVis || hasOv) };
        }
        const clarityBtn = document.getElementById('svClarityBtn');
        const clarityOn = Boolean(clarityBtn && (clarityBtn.getAttribute('aria-pressed') === 'true' || (clarityBtn.textContent || '').includes(':开')));
        if (!vig) {
          vig = document.createElement('div');
          vig.id = 'svRT296CLowHpAmber';
          vig.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8380;transition:opacity 0.25s ease;box-sizing:border-box;';
          document.body.appendChild(vig);
        }
        const alpha = clarityOn ? 0.16 : 0.28;
        vig.style.boxShadow = 'inset 0 0 38px rgba(245,158,11,' + alpha + ')';
        vig.style.opacity = '1';
        return { active: true, ratio: Number(ratio.toFixed(3)), clarityToned: clarityOn };
      } catch (_) { return { active: false }; }
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.lowHpAmberPulseReady = true;
    window.__svReadability.updateLowHpAmberPulse = updateLowHpAmberPulse;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.lowHpAmberPulseReady = true;
      window.SurvivorModules.readability.updateLowHpAmberPulse = updateLowHpAmberPulse;
    }
    // M665 [红队·减法]: Consolidated M600 dense-bullet & M620 low-HP watchers into 1 shared 450ms interval
    if (!window.__svRT296CLowHpWatchInit) {
      window.__svRT296CLowHpWatchInit = true;
      window.__svM600DenseWatchInit = true;
      let _rdTick = 0;
      // M701 [红队·减法]: Export readability/low-HP watcher into unified combat-feel clock (-1 setInterval)
      window.__svReadabilityTick = function () {
        try {
          const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
          if (typeof window.__svSyncClarityTick === 'function') window.__svSyncClarityTick();
          if (lowHpVigEl) {
            const ovOp = Boolean(document.querySelector('.overlay.show'));
            const testOn = lowHpTestUntil > Date.now();
            const _mHpV = (st && st.player) ? Number((st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 0) : 0;
            const isLowV = Boolean(st && st.mode === 'play' && _mHpV > 0 && (Number(st.player.hp) / _mHpV) < 0.30);
            lowHpVigEl.classList.toggle('active', Boolean((testOn || isLowV) && !ovOp));
            lowHpVigEl.classList.toggle('eco', Boolean((testOn || isLowV) && !ovOp && st && st.ecoMode));
          }
          if (!st || st.mode !== 'play' || st.paused) {
            const vig = document.getElementById('svRT296CLowHpAmber');
            if (vig) vig.style.opacity = '0';
            return;
          }
          updateLowHpAmberPulse();
          if ((++_rdTick & 1) === 0 && window.__svReadability && window.__svReadability.triggerDenseBulletClarityHint) {
            window.__svReadability.triggerDenseBulletClarityHint();
          }
        } catch (_) {}
      };
    }
  } catch (_) {}


  // M631: Clarity-mode toggle 1.1s lightweight top feedback pill (mutex with #tutCard & overlays)
  try {
    let m631HideTimer = null;
    function triggerClarityTogglePill(enabledOverride) {
      try {
        const tut = document.getElementById('tutCard');
        const tutVis = tut && getComputedStyle(tut).display !== 'none' && getComputedStyle(tut).visibility !== 'hidden';
        const hasOv = !!document.querySelector('.overlay.show, #levelOverlay.show, #pauseOverlay.show, #marketOverlay.show, #overOverlay.show');
        if (tutVis || hasOv) return { shown: false, suppressed: true };
        const btn = document.getElementById('svClarityBtn');
        const isOn = typeof enabledOverride === 'boolean'
          ? enabledOverride
          : Boolean(btn && (btn.getAttribute('aria-pressed') === 'true' || (btn.textContent || '').includes(':开')));
        let pill = document.getElementById('svM631ClarityTogglePill');
        if (!pill) {
          pill = document.createElement('div');
          pill.id = 'svM631ClarityTogglePill';
          pill.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:8458;padding:4px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.72);color:#e0f2fe;font:700 12px/1.3 system-ui,sans-serif;pointer-events:none;white-space:nowrap;box-shadow:0 4px 12px rgba(2,6,23,0.4);transition:opacity 0.18s ease;';
          document.body.appendChild(pill);
        }
        pill.textContent = isOn ? '👁 弹幕清晰模式已开启 · 高亮危险弹道' : '👁 弹幕清晰模式已恢复标准视觉';
        pill.style.display = 'block';
        pill.style.opacity = '1';
        clearTimeout(m631HideTimer);
        m631HideTimer = setTimeout(function () {
          try { if (pill) { pill.style.opacity = '0'; setTimeout(function () { if (pill) pill.style.display = 'none'; }, 180); } } catch (_) {}
        }, 1100);
        return { shown: true, enabled: isOn, durationMs: 1100 };
      } catch (_) { return { shown: false }; }
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.clarityTogglePillReady = true;
    window.__svReadability.triggerClarityTogglePill = triggerClarityTogglePill;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.clarityTogglePillReady = true;
      window.SurvivorModules.readability.triggerClarityTogglePill = triggerClarityTogglePill;
    }
    if (!window.__svM631ClarityClickBound && typeof document !== 'undefined') {
      window.__svM631ClarityClickBound = true;
      document.addEventListener('click', function (ev) {
        try {
          if (ev && ev.target && ev.target.closest && ev.target.closest('#svClarityBtn')) {
            setTimeout(function () { triggerClarityTogglePill(); }, 40);
          }
        } catch (_) {}
      }, true);
    }
  } catch (_) {}



  // RT304-B (M637): Clarity Mode Boss high-risk projectile outer-edge contrast style helper (zero horde reduction)
  try {
    function getBossDangerRingStyle(clarityOverride) {
      try {
        const btn = document.getElementById('svClarityBtn');
        const clarityOn = typeof clarityOverride === 'boolean'
          ? clarityOverride
          : Boolean(btn && (btn.getAttribute('aria-pressed') === 'true' || (btn.textContent || '').includes(':开')));
        return {
          clarityOn: clarityOn,
          ringStroke: clarityOn ? 'rgba(255,245,157,0.92)' : 'rgba(251,113,133,0.72)',
          outerHalo: clarityOn ? 'rgba(244,63,94,0.88)' : 'rgba(244,63,94,0.45)',
          lineWidth: clarityOn ? 2.6 : 1.6,
          hordeDensityUntouched: true,
          readOnly: true
        };
      } catch (_) { return { clarityOn: false, ringStroke: 'rgba(251,113,133,0.72)', lineWidth: 1.6, hordeDensityUntouched: true, readOnly: true }; }
    }
    window.__svReadability = window.__svReadability || (window.SurvivorModules && window.SurvivorModules.readability) || {};
    window.__svReadability.bossDangerRingContrastReady = true;
    window.__svReadability.getBossDangerRingStyle = getBossDangerRingStyle;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.bossDangerRingContrastReady = true;
      window.SurvivorModules.readability.getBossDangerRingStyle = getBossDangerRingStyle;
    }
  } catch (_) {}


  // M658 [蓝队·加法]: Zero-DOM Clarity Mode high-contrast enemy-bullet separation profile (zero horde reduction)
  try {
    function getBulletClarityProfile(clarityOverride) {
      const btn = document.getElementById('svClarityBtn');
      const clarityOn = typeof clarityOverride === 'boolean'
        ? clarityOverride
        : Boolean(btn && (btn.getAttribute('aria-pressed') === 'true' || (btn.textContent || '').includes(':开')));
      return {
        clarityOn: clarityOn,
        enemyOutlinePx: clarityOn ? 2.2 : 1.0,
        enemyCoreBoost: clarityOn ? 1.25 : 1.0,
        allyVfxAlphaCap: clarityOn ? 0.42 : 0.85,
        hordeDensityUntouched: true,
        zeroDom: true
      };
    }
    window.__svReadability = window.__svReadability || {};
    window.__svReadability.bulletClarityProfileReady = true;
    window.__svReadability.getBulletClarityProfile = getBulletClarityProfile;
    if (window.SurvivorModules && window.SurvivorModules.readability) {
      window.SurvivorModules.readability.bulletClarityProfileReady = true;
      window.SurvivorModules.readability.getBulletClarityProfile = getBulletClarityProfile;
    }
  } catch (_) {}
})();
