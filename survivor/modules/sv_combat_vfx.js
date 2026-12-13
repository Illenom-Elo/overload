/**
 * Overload Survivor Mode — M16-C1 Fusion & Boss Break VFX Closure (sv_combat_vfx.js)
 * Renders non-blocking transparent WebP shockwaves on the combat canvas when:
 *  - A new combo artifact activates (synergy_fusion_flare.webp)
 *  - A stage boss is broken/defeated (boss_break_shock.webp)
 * Zero interference with Auto-Idle/EcoMode, zero blocking UI.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_COMBAT_VFX_INIT__) return;
  window.__SV_COMBAT_VFX_INIT__ = true;

  const fusionImg = new Image();
  fusionImg.src = '../assets/survivor_vfx/synergy_fusion_flare.webp';
  const bossImg = new Image();
  bossImg.src = '../assets/survivor_vfx/boss_break_shock.webp';

  let lastComboCount = 0;
  let hadLiveBoss = false;
  let activeEffects = [];
  let triggeredCounts = { fusion: 0, bossBreak: 0 };
  let lastTs = 0;

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function spawnEffect(kind) {
    activeEffects.push({ kind, life: 1.0 });
    if (activeEffects.length > 6) activeEffects.shift();
    if (kind === 'fusion') triggeredCounts.fusion++;
    if (kind === 'bossBreak') triggeredCounts.bossBreak++;
  }

  function tick(now) {
    const dt = lastTs ? Math.min(0.1, (now - lastTs) / 1000) : 0.016;
    lastTs = now;

    try {
      const st = getState();
      if (st && st.mode === 'play' && !st.paused) {
        const comboLen = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
        if (comboLen > lastComboCount) {
          spawnEffect('fusion');
        }
        lastComboCount = comboLen;

        const hasBossNow = Boolean(
          st.bossSpawned &&
          Array.isArray(st.enemies) &&
          st.enemies.some((e) => e && e.isBoss && !e.dead && e.hp > 0)
        );
        if (hadLiveBoss && !hasBossNow && st.bossSpawned) {
          spawnEffect('bossBreak');
        }
        hadLiveBoss = hasBossNow;

        if (activeEffects.length > 0) {
          const canvas = document.getElementById('gameCanvas') || document.querySelector('canvas');
          const ctx = canvas ? canvas.getContext('2d') : null;
          const dpr = window.devicePixelRatio || 1;
          const vw = canvas ? (canvas.width / dpr) : 0;
          const vh = canvas ? (canvas.height / dpr) : 0;
          const next = [];
          for (let i = 0; i < activeEffects.length; i++) {
            const fx = activeEffects[i];
            fx.life = Math.max(0, fx.life - dt * 1.45);
            if (fx.life > 0) {
              next.push(fx);
              const img = fx.kind === 'fusion' ? fusionImg : bossImg;
              if (!st.ecoMode && ctx && vw > 0 && vh > 0 && img.complete && img.naturalWidth > 0) {
                ctx.save();
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.globalAlpha = fx.life * 0.62;
                const size = 110 + (1 - fx.life) * 230;
                ctx.drawImage(img, vw / 2 - size / 2, vh / 2 - size / 2, size, size);
                ctx.restore();
              }
            }
          }
          activeEffects = next;
        }
      } else if (st && st.mode !== 'play') {
        lastComboCount = 0;
        hadLiveBoss = false;
        activeEffects.length = 0;
      }
    } catch (_) {}

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  window.__svCombatVfx = {
    ready: true,
    triggerTest(kind) {
      spawnEffect(kind === 'bossBreak' ? 'bossBreak' : 'fusion');
      return { ...triggeredCounts };
    },
    getStats() {
      return { ...triggeredCounts, active: activeEffects.length };
    },
  };
})();
