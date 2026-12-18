/**
 * Overload Survivor Mode — Nano Banana 3 Native-Alpha Flipbook VFX Engine (sv_combat_vfx.js)
 * Renders zero-alloc pooled 4x2 (8-frame) native-RGBA WebP flipbook bursts directly at the
 * tail of window.render() AND upgrades 16+ state.zones skill/boss/slash/shield sprites
 * via window.__svDrawZoneFb() without touching shared assets directories.
 * Respects tacticalClarity (auto-softens additive bloom to preserve enemy bullet contrast)
 * and ecoMode (falls back to lightweight static sprite under extreme horde load).
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_COMBAT_VFX_INIT__) return;
  window.__SV_COMBAT_VFX_INIT__ = true;

  const COLS = 4;
  const ROWS = 2;
  const FRAMES = 8;
  const POOL_CAP = 20;

  function loadImg(path) {
    const img = new Image();
    img.src = path;
    return img;
  }

  const FLIPBOOKS = {
    fusion: {
      sheet: loadImg('../assets/survivor_vfx/synergy_fusion_flipbook.webp'),
      fallback: loadImg('../assets/survivor_vfx/synergy_fusion_flare.webp'),
      duration: 0.62,
      baseSize: 150,
      growSize: 70,
      alpha: 0.42,
      additive: false,
    },
    bossBreak: {
      sheet: loadImg('../assets/survivor_vfx/boss_break_flipbook.webp'),
      fallback: loadImg('../assets/survivor_vfx/boss_break_shock.webp'),
      duration: 0.68,
      baseSize: 175,
      growSize: 85,
      alpha: 0.44,
      additive: false,
    },
    grazeArc: {
      sheet: loadImg('../assets/survivor_vfx/graze_arc_flipbook.webp'),
      fallback: loadImg('../assets/survivor_vfx/graze_arc_burst.webp'),
      duration: 0.46,
      baseSize: 115,
      growSize: 55,
      alpha: 0.36,
      additive: false,
    },
    levelUp: {
      sheet: loadImg('../assets/survivor_vfx/levelup_ring_flipbook.webp'),
      fallback: loadImg('../assets/survivor_vfx/levelup_ring.webp'),
      duration: 0.56,
      baseSize: 135,
      growSize: 65,
      alpha: 0.38,
      additive: false,
    },
    shieldPulse: {
      sheet: loadImg('../assets/survivor_vfx/shield_pulse_flipbook.webp'),
      fallback: loadImg('../assets/survivor_vfx/shield_pulse_ring.webp'),
      duration: 0.46,
      baseSize: 115,
      growSize: 55,
      alpha: 0.38,
      additive: false,
    },
    bossPhase: {
      sheet: loadImg('../assets/survivor_vfx/zone_boss_vortex_fb.webp'),
      fallback: loadImg('../assets/survivor_vfx/boss_break_shock.webp'),
      duration: 0.64,
      baseSize: 170,
      growSize: 80,
      alpha: 0.42,
      additive: false,
    },
    critHit: {
      sheet: loadImg('../assets/survivor_vfx/crit_hit_flipbook.webp'),
      fallback: loadImg('../assets/survivor_vfx/crit_starburst.webp'),
      duration: 0.38,
      baseSize: 92,
      growSize: 48,
      alpha: 0.40,
      additive: false,
    },
  };

  // Shared preloaded 4x2 zone flipbooks mapped cleanly to matching skill semantics
  const ZONE_SHEETS = {
    blackhole: loadImg('../assets/survivor_vfx/zone_blackhole_fb.webp'),
    orbital: loadImg('../assets/survivor_vfx/zone_orbital_strike_fb.webp'),
    blizzard: loadImg('../assets/survivor_vfx/zone_blizzard_fb.webp'),
    thunder: loadImg('../assets/survivor_vfx/zone_thunder_fb.webp'),
    plasma: loadImg('../assets/survivor_vfx/zone_plasma_nova_fb.webp'),
    thermal: loadImg('../assets/survivor_vfx/zone_thermal_blast_fb.webp'),
    emp: loadImg('../assets/survivor_vfx/zone_emp_push_fb.webp'),
    toxic: loadImg('../assets/survivor_vfx/zone_toxic_cloud_fb.webp'),
    blood: loadImg('../assets/survivor_vfx/zone_blood_bloom_fb.webp'),
    slash: loadImg('../assets/survivor_vfx/zone_slash_fb.webp'),
    scythe: loadImg('../assets/survivor_vfx/zone_scythe_slash_fb.webp'),
    bossImpact: loadImg('../assets/survivor_vfx/zone_boss_impact_fb.webp'),
    bossVortex: loadImg('../assets/survivor_vfx/zone_boss_vortex_fb.webp'),
    shieldPulse: loadImg('../assets/survivor_vfx/shield_pulse_flipbook.webp'),
    hitSpark: loadImg('../assets/survivor_vfx/hit_spark_flipbook.webp'),
    critHit: FLIPBOOKS.critHit.sheet,
  };

  const ZONE_KEY_MAP = {
    vfx_p_blackhole: ZONE_SHEETS.blackhole,
    vfx_p_orbital_strike: ZONE_SHEETS.orbital,
    vfx_p_blizzard_ring: ZONE_SHEETS.blizzard,
    vfx_p_frost_shard: ZONE_SHEETS.blizzard,
    vfx_p_thunder_burst: ZONE_SHEETS.thunder,
    vfx_p_plasma_nova: ZONE_SHEETS.plasma,
    vfx_rx_thermal_blast: ZONE_SHEETS.thermal,
    vfx_p_fire: ZONE_SHEETS.thermal,
    vfx_rx_emp_push: ZONE_SHEETS.emp,
    vfx_rx_purify_wave: ZONE_SHEETS.emp,
    vfx_rx_toxic_cloud: ZONE_SHEETS.toxic,
    vfx_p_poison: ZONE_SHEETS.toxic,
    vfx_p_nanite_cloud: ZONE_SHEETS.toxic,
    vfx_p_blood_bloom: ZONE_SHEETS.blood,
    vfx_p_slash: ZONE_SHEETS.slash,
    vfx_p_sword_wave: ZONE_SHEETS.slash,
    vfx_p_hammer_wave: ZONE_SHEETS.slash,
    vfx_p_scythe_slash: ZONE_SHEETS.scythe,
    vfx_p_blood_slash: ZONE_SHEETS.scythe,
    vfx_boss_impact: ZONE_SHEETS.bossImpact,
    vfx_e_shockwave_slam: ZONE_SHEETS.bossImpact,
    vfx_boss_vortex: ZONE_SHEETS.bossVortex,
    vfx_mage_meteor_flare: ZONE_SHEETS.bossVortex,
    vfx_vampire_blood_eclipse: ZONE_SHEETS.bossVortex,
    vfx_p_shield_shatter: ZONE_SHEETS.shieldPulse,
    vfx_e_shield_wave: ZONE_SHEETS.shieldPulse,
    vfx_p_crit_cross: ZONE_SHEETS.critHit,
    vfx_p_hit_spark: ZONE_SHEETS.hitSpark,
  };

  // Pre-allocated zero-GC ring buffer pool
  const pool = new Array(POOL_CAP);
  for (let i = 0; i < POOL_CAP; i++) {
    pool[i] = {
      active: false,
      kind: 'fusion',
      age: 0,
      duration: 0.68,
      scale: 1.0,
      rot: 0,
      worldMode: false,
      wx: 0,
      wy: 0,
      ox: 0,
      oy: 0,
    };
  }
  let poolCursor = 0;
  let activeCount = 0;

  let lastComboCount = 0;
  let hadLiveBoss = false;
  let lastEliteKills = 0;
  let lastCritBurstMs = 0;
  let lastPlayerShield = 0;
  let bossPhaseFired = false;
  let lastGearPicked = 0;
  let firstLootBurstCount = 0;
  let lastKillMilestone = 0;
  const KILL_MILESTONES = [100, 300, 500];
  let lastGrazeTier = 0;
  let fusionFlashUntil = 0;
  let shieldFullFlashUntil = 0;
  let wasShieldFull = false;
  let bossLootRipple = { until: 0, wx: 0, wy: 0 };
  let lastBossPos = { x: 0, y: 0, valid: false };
  let eliteBreakRingUntil = 0;
  let magnetRippleUntil = 0;
  let lastReviveInvuln = 0;
  let lastReviveSlots = -1;
  let revivePulseUntil = 0;
  let lastBossShieldRef = null;
  let lastBossShieldVal = 0;
  let bossShieldBreakRing = { wx: 0, wy: 0, until: 0 };
  let lastDashActive = 0;
  let lastDodgeReact = 0;
  let dashFlowRing = { wx: 0, wy: 0, until: 0 };
  let reviveSavesThisRun = 0;
  let lastStreakTier = 0;
  let streakShimmerUntil = 0;
  let lastLvMilestone = 0;
  let lvBreakthroughUntil = 0;
  let lastBoss75Ref = null;
  let boss75Triggered = false;
  let boss75BreakRing = { wx: 0, wy: 0, until: 0 };
  let lastEssenceCount = 0;
  let essencePickupUntil = 0;
  let lastBoss30Ref = null;
  let boss30Triggered = false;
  let bossEnrageEdgeUntil = 0;
  let lastRelicCount = 0;
  let relicAcquireUntil = 0;
  let lastStageNum = 1;
  let stageAdvanceUntil = 0;
  let shieldWasBelowMax = false;
  let shieldFullUntil = 0;
  let hpWasCritical490 = false;
  let hpRecoveryUntil490 = 0;
  let lastPlayerShield493 = 0;
  let shieldBreakUntil493 = 0;
  let lastBoss50Ref496 = null;
  let boss50Triggered496 = false;
  let boss50Ring496 = { wx: 0, wy: 0, until: 0 };
  let lastDashTimer496 = 0;
  let dashReadyUntil496 = 0;
  let lastLv499 = 1;
  let regularLvPulseUntil499 = 0;
  let lastAliveElites502 = 0;
  let eliteSpawnEdgeUntil502 = 0;
  let lastKillMilestone505 = 0;
  let killMilestoneUntil505 = 0;
  let kill1000Triggered508 = false;
  let kill1000Until508 = 0;
  let lastLootCount508 = -1;
  let mythicLootUntil508 = 0;
  let kill2000Triggered511 = false;
  let kill2000Until511 = 0;
  let kill3000Triggered514 = false;
  let kill3000Until514 = 0;
  let reviveSaveFirst514 = false;
  let reviveSaveHaloUntil514 = 0;
  let kill5000Triggered517 = false;
  let kill5000Until517 = 0;
  let weaponMaxTriggered517 = false;
  let weaponMaxRingUntil517 = 0;
  let critHp15Armed511 = true;
  let critHp15Until511 = 0;
  let lastMagnetTimer = 0;
  let lastMagnetsPicked = 0;
  let triggeredCounts = { fusion: 0, bossBreak: 0, grazeArc: 0, levelUp: 0, critHit: 0, shieldPulse: 0, bossPhase: 0 };
  let lastRenderTs = 0;

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function spawnFlipbook(kind, opts) {
    const cfg = FLIPBOOKS[kind] || FLIPBOOKS.fusion;
    const resolvedKind = FLIPBOOKS[kind] ? kind : 'fusion';
    const slot = pool[poolCursor];
    poolCursor = (poolCursor + 1) % POOL_CAP;
    slot.active = true;
    slot.kind = resolvedKind;
    slot.age = 0;
    slot.duration = (opts && opts.duration > 0) ? opts.duration : cfg.duration;
    slot.scale = (opts && opts.scale > 0) ? opts.scale : 1.0;
    slot.rot = (opts && typeof opts.rot === 'number') ? opts.rot : (resolvedKind === 'critHit' ? (Math.random() * 0.8 - 0.4) : 0);
    slot.worldMode = Boolean(opts && typeof opts.wx === 'number' && typeof opts.wy === 'number');
    slot.wx = slot.worldMode ? opts.wx : 0;
    slot.wy = slot.worldMode ? opts.wy : 0;
    slot.ox = (opts && typeof opts.ox === 'number') ? opts.ox : 0;
    slot.oy = (opts && typeof opts.oy === 'number') ? opts.oy : 0;
    if (triggeredCounts[resolvedKind] !== undefined) triggeredCounts[resolvedKind]++;
  }

  function drawFlipbookFrame(ctx, img, frameIdx, cx, cy, size, alpha, additive, rot) {
    const cw = (img.naturalWidth / COLS) | 0;
    const ch = (img.naturalHeight / ROWS) | 0;
    if (cw <= 0 || ch <= 0) return;
    const col = frameIdx % COLS;
    const row = (frameIdx / COLS) | 0;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = additive ? (alpha * 0.72) : alpha;
    if (rot) {
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.drawImage(img, col * cw, row * ch, cw, ch, -size * 0.5, -size * 0.5, size, size);
    } else {
      ctx.drawImage(img, col * cw, row * ch, cw, ch, cx - size * 0.5, cy - size * 0.5, size, size);
    }
    ctx.restore();
  }

  // Inline zone flipbook renderer called from survivor/index.html state.zones loop
  window.__svDrawZoneFb = function (ctx, key, fallbackSpr, prog, dx, dy, dw, dh) {
    const sheet = ZONE_KEY_MAP[key];
    const st = getState();
    const clarityOn = Boolean(st && st.settings && st.settings.tacticalClarity);
    const ecoOn = Boolean(st && st.ecoMode);
    const _allyOpFb = Number.isFinite(st && st.settings && st.settings.allyVfxOpacity) ? st.settings.allyVfxOpacity : (window.innerWidth <= 780 ? 0.50 : 0.68);
    const _fbCap = clarityOn ? 0.28 : 0.38;
    if (!ecoOn && sheet && sheet.complete && sheet.naturalWidth > 0) {
      const p = Math.min(0.9999, Math.max(0, prog || 0));
      const fIdx = Math.min(FRAMES - 1, (p * FRAMES) | 0);
      const cw = (sheet.naturalWidth / COLS) | 0;
      const ch = (sheet.naturalHeight / ROWS) | 0;
      if (cw > 0 && ch > 0) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = Math.min(ctx.globalAlpha, _fbCap) * _allyOpFb;
        ctx.drawImage(sheet, (fIdx % COLS) * cw, ((fIdx / COLS) | 0) * ch, cw, ch, dx, dy, dw, dh);
        return;
      }
    }
    if (fallbackSpr) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(ctx.globalAlpha, _fbCap) * _allyOpFb;
      ctx.drawImage(fallbackSpr, dx, dy, dw, dh);
    }
  };

  function stepAndRenderVfx() {
    const now = performance.now();
    const dt = lastRenderTs ? Math.min(0.1, (now - lastRenderTs) / 1000) : 0.016;
    lastRenderTs = now;

    try {
      const st = getState();
      if (!st) return;
      if (st.mode !== 'play') {
        lastComboCount = 0;
        hadLiveBoss = false;
        lastEliteKills = 0;
        lastPlayerShield = 0;
        bossPhaseFired = false;
        lastGearPicked = 0;
        firstLootBurstCount = 0;
        lastKillMilestone = 0;
        lastGrazeTier = 0;
        fusionFlashUntil = 0;
        shieldFullFlashUntil = 0;
        wasShieldFull = false;
        bossLootRipple.until = 0;
        lastBossPos.valid = false;
        eliteBreakRingUntil = 0;
        magnetRippleUntil = 0;
        lastMagnetTimer = 0;
        lastMagnetsPicked = 0;
        for (let i = 0; i < POOL_CAP; i++) pool[i].active = false;
        activeCount = 0;
        return;
      }

      if (!st.paused) {
        const comboLen = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
        if (comboLen > lastComboCount) {
          spawnFlipbook('fusion');
          if (!st.ecoMode) {
            fusionFlashUntil = now + 350;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playFusionTriadChime === 'function') {
                window.__svAudioFeedback.playFusionTriadChime();
              }
            } catch (_) {}
          }
        }
        lastComboCount = comboLen;

        const activeBossObj = (st.bossSpawned && Array.isArray(st.enemies))
          ? st.enemies.find((e) => e && e.isBoss && !e.dead && e.hp > 0)
          : null;
        const hasBossNow = Boolean(activeBossObj);
        if (activeBossObj && Number.isFinite(activeBossObj.x) && Number.isFinite(activeBossObj.y)) {
          lastBossPos.x = activeBossObj.x;
          lastBossPos.y = activeBossObj.y;
          lastBossPos.valid = true;
        }
        if (hadLiveBoss && !hasBossNow && st.bossSpawned) {
          if (lastBossPos.valid) {
            spawnFlipbook('bossBreak', { wx: lastBossPos.x, wy: lastBossPos.y });
          } else {
            spawnFlipbook('bossBreak');
          }
          if (!st.ecoMode && (lastBossPos.valid || st.player)) {
            bossLootRipple.until = now + 3500;
            bossLootRipple.wx = lastBossPos.valid ? lastBossPos.x : st.player.x;
            bossLootRipple.wy = lastBossPos.valid ? lastBossPos.y : st.player.y;
          }
          lastBossPos.valid = false;
        }
        hadLiveBoss = hasBossNow;

        const curEliteKills = (st.stats && typeof st.stats.eliteKills === 'number') ? st.stats.eliteKills : 0;
        if (curEliteKills > lastEliteKills && !st.ecoMode && (now - lastCritBurstMs) >= 260) {
          lastCritBurstMs = now;
          eliteBreakRingUntil = now + 280;
          spawnFlipbook('critHit', {
            ox: (Math.random() - 0.5) * 140,
            oy: (Math.random() - 0.5) * 90,
            scale: 1.05,
          });
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEliteArmorBreak === 'function') {
              window.__svAudioFeedback.playEliteArmorBreak();
            }
          } catch (_) {}
        }
        lastEliteKills = curEliteKills;

        // M449-C2: Player shield-break 8-frame hexagonal burst
        const curShield = (st.player && typeof st.player.shield === 'number') ? st.player.shield : 0;
        if (lastPlayerShield > 0 && curShield <= 0 && !st.ecoMode) {
          spawnFlipbook('shieldPulse');
        }
        lastPlayerShield = curShield;
        const maxSh = (st.player) ? Number((st.player.stats && st.player.stats.maxShield) || st.player.maxShield || 0) : 0;
        const isShFull = maxSh > 0 && curShield >= maxSh * 0.99;
        if (isShFull && !wasShieldFull && !st.ecoMode && (st.time || 0) > 5) {
          shieldFullFlashUntil = now + 320;
        }
        wasShieldFull = isShFull;

        // M450-C1: Boss 50% phase-shift arcane vortex burst
        if (hasBossNow && !bossPhaseFired) {
          const liveBoss = st.enemies.find((e) => e && e.isBoss && !e.dead && e.hp > 0 && e.maxHp > 0);
          if (liveBoss && (liveBoss.hp / liveBoss.maxHp) <= 0.5) {
            bossPhaseFired = true;
            if (!st.ecoMode) spawnFlipbook('bossPhase', { wx: liveBoss.x, wy: liveBoss.y });
          }
        } else if (!hasBossNow) {
          bossPhaseFired = false;
        }

        // M450-C2: Early-run first gear/relic pickup celebratory mini flipbook flash
        const curGearPicked = (st.stats && typeof st.stats.gearPicked === 'number') ? st.stats.gearPicked : 0;
        if (curGearPicked > lastGearPicked && (st.time || 0) <= 180 && firstLootBurstCount < 3 && !st.ecoMode) {
          firstLootBurstCount++;
        }
        lastGearPicked = curGearPicked;

        // M464-C1: Magnet pickup / full-map pull gravity ripple + rising sweep audio
        const curMagT = Number(st.magnetTimer || (st.player && st.player.magnetTimer) || 0);
        const curMagCnt = Number(st.stats && st.stats.magnetsPicked || 0);
        if ((curMagT > lastMagnetTimer + 0.5 || curMagCnt > lastMagnetsPicked) && !st.ecoMode) {
          magnetRippleUntil = now + 400;
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playMagnetPullSweep === 'function') {
              window.__svAudioFeedback.playMagnetPullSweep();
            }
          } catch (_) {}
        }
        lastMagnetTimer = curMagT;
        lastMagnetsPicked = curMagCnt;

        // M467-C1: Revive / death-save shield 0.45s holy purification pulse ring + chord
        const curRevInv = Number((st.player && st.player._reviveInvuln) || 0);
        const curRevSlots = (st.player && st.player.lifeSlots && typeof st.player.lifeSlots.revive === 'number') ? st.player.lifeSlots.revive : -1;
        if (((curRevInv > 0.5 && lastReviveInvuln <= 0.05) || (lastReviveSlots > 0 && curRevSlots >= 0 && curRevSlots < lastReviveSlots)) && !st.ecoMode) {
          revivePulseUntil = now + 450;
          reviveSavesThisRun++;
          if (!reviveSaveFirst514) {
            reviveSaveFirst514 = true;
            reviveSaveHaloUntil514 = now + 360;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playReviveSaveChord === 'function') {
                window.__svAudioFeedback.playReviveSaveChord();
              }
            } catch (_) {}
          }
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playRevivePurifyChord === 'function') {
              window.__svAudioFeedback.playRevivePurifyChord();
            }
          } catch (_) {}
        }
        lastReviveInvuln = curRevInv;
        lastReviveSlots = curRevSlots;

        // M467-C2: Boss shield break 0.35s world-space shatter ring + low-freq thump
        const actBoss = st.activeBoss || (Array.isArray(st.enemies) ? st.enemies.find((e) => e && e.isBoss && !e.dead && e.hp > 0) : null);
        if (actBoss) {
          const curBShd = Number(actBoss.shield || 0);
          if (lastBossShieldRef === actBoss && lastBossShieldVal > 0 && curBShd <= 0 && !st.ecoMode) {
            bossShieldBreakRing = { wx: Number(actBoss.x || 0), wy: Number(actBoss.y || 0), until: now + 350 };
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossShieldBreakThump === 'function') {
                window.__svAudioFeedback.playBossShieldBreakThump();
              }
            } catch (_) {}
          }
          lastBossShieldRef = actBoss;
          lastBossShieldVal = curBShd;
        } else {
          lastBossShieldRef = null;
          lastBossShieldVal = 0;
        }

        // M470-C1: Dash / perfect dodge 0.32s afterimage flow ring + wind chime
        if ((st.time || 0) < 4) { reviveSavesThisRun = 0; reviveSaveFirst514 = false; }
        const curDashAct = Number((st.player && st.player.dashActive) || 0);
        const curDodgeReact = Number((st.player && st.player.dodgeReactBuff) || 0);
        if (((curDashAct > 0.02 && lastDashActive <= 0.01) || (curDodgeReact > lastDodgeReact + 0.1)) && !st.ecoMode && st.player) {
          dashFlowRing = { wx: Number(st.player.x || 0), wy: Number(st.player.y || 0), until: now + 320 };
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playDashWindChime === 'function') {
              window.__svAudioFeedback.playDashWindChime();
            }
          } catch (_) {}
        }
        lastDashActive = curDashAct;
        lastDodgeReact = curDodgeReact;

        // M473-C1: No-hit kill streak 50 / 150 neon shimmer ripple + metallic chime
        const curStreak = Number(st.noHitStreak || 0);
        if (curStreak < 25 || (st.time || 0) < 4) lastStreakTier = 0;
        const nextStreakTier = curStreak >= 150 ? 150 : (curStreak >= 50 ? 50 : 0);
        if (nextStreakTier > lastStreakTier && !st.ecoMode) {
          lastStreakTier = nextStreakTier;
          streakShimmerUntil = now + 300;
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playStreakMetalChime === 'function') {
              window.__svAudioFeedback.playStreakMetalChime(nextStreakTier);
            }
          } catch (_) {}
        }

        // M476-C1: Level 10 / 20 breakthrough 0.38s emerald-gold ring + dual-tone chord
        const curLv = Number((st.player && st.player.lv) || 1);
        if (curLv <= 2 || (st.time || 0) < 4) lastLvMilestone = 0;
        const lvTier = curLv >= 20 ? 20 : (curLv >= 10 ? 10 : 0);
        if (lvTier > lastLvMilestone && !st.ecoMode) {
          lastLvMilestone = lvTier;
          lvBreakthroughUntil = now + 380;
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playLvBreakthroughChord === 'function') {
              window.__svAudioFeedback.playLvBreakthroughChord(lvTier);
            }
          } catch (_) {}
        }

        // M476-C2: Boss HP < 75% first phase break 0.30s armor-shatter shock ring at Boss world coords
        const b75 = st.activeBoss || (Array.isArray(st.enemies) ? st.enemies.find((e) => e && e.isBoss && !e.dead && e.hp > 0) : null);
        if (b75) {
          if (b75 !== lastBoss75Ref) {
            lastBoss75Ref = b75;
            boss75Triggered = false;
          }
          const bMaxHp = Number(b75.maxHp || 0);
          if (!boss75Triggered && bMaxHp > 0 && (Number(b75.hp || 0) / bMaxHp) <= 0.75 && !st.ecoMode) {
            boss75Triggered = true;
            boss75BreakRing = { wx: Number(b75.x || 0), wy: Number(b75.y || 0), until: now + 300 };
          }
        } else {
          lastBoss75Ref = null;
          boss75Triggered = false;
        }

        // M479-C1: Essence pickup 0.34s violet-gold shimmer pulse ring + crystalline chime
        const curEss = Number((st.player && st.player.essenceCount) || 0);
        if ((st.time || 0) < 4 || curEss < lastEssenceCount) lastEssenceCount = curEss;
        if (curEss > lastEssenceCount && !st.ecoMode) {
          lastEssenceCount = curEss;
          essencePickupUntil = now + 340;
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEssencePickupChime === 'function') {
              window.__svAudioFeedback.playEssencePickupChime(curEss);
            }
          } catch (_) {}
        }

        // M479-C2: Boss HP <= 30% enrage 0.45s thin crimson edge pulse + low-freq alert
        if (b75) {
          if (b75 !== lastBoss30Ref) {
            lastBoss30Ref = b75;
            boss30Triggered = false;
          }
          const b30Max = Number(b75.maxHp || 0);
          if (!boss30Triggered && b30Max > 0 && (Number(b75.hp || 0) / b30Max) <= 0.30 && !st.ecoMode) {
            boss30Triggered = true;
            bossEnrageEdgeUntil = now + 450;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossEnrageAlert === 'function') {
                window.__svAudioFeedback.playBossEnrageAlert();
              }
            } catch (_) {}
          }
        } else {
          lastBoss30Ref = null;
          boss30Triggered = false;
        }

        // M482-C1: Relic acquired 0.36s golden star-ring pulse + chime (bound to live player.relics)
        const rObj = (st.player && st.player.relics && typeof st.player.relics === 'object') ? st.player.relics : null;
        const curRelicCnt = rObj ? Object.keys(rObj).filter((k) => Boolean(rObj[k])).length : 0;
        if ((st.time || 0) < 4 || curRelicCnt < lastRelicCount) lastRelicCount = curRelicCnt;
        if (curRelicCnt > lastRelicCount && !st.ecoMode) {
          lastRelicCount = curRelicCnt;
          relicAcquireUntil = now + 360;
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playRelicAcquireChime === 'function') {
              window.__svAudioFeedback.playRelicAcquireChime();
            }
          } catch (_) {}
        }

        // M484-C2: Stage advance (>=2) 0.40s neon horizontal shimmer sweep + transition chime
        const curStg = Math.max(1, Number(st.stage || 1));
        if ((st.time || 0) < 4 || curStg < lastStageNum) lastStageNum = curStg;
        if (curStg > lastStageNum && curStg >= 2 && !st.ecoMode) {
          lastStageNum = curStg;
          stageAdvanceUntil = now + 400;
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playStageAdvanceChord === 'function') {
              window.__svAudioFeedback.playStageAdvanceChord(curStg);
            }
          } catch (_) {}
        }

        // M487-C1: Player shield recharged to full (shield >= maxShield after drop) 0.30s ice-blue ring + chime
        const curSh487 = Number((st.player && st.player.shield) || 0);
        const maxSh487 = Number((st.player && st.player.stats && st.player.stats.maxShield) || 0);
        if ((st.time || 0) < 4 || maxSh487 <= 0) {
          shieldWasBelowMax = false;
        } else if (curSh487 < maxSh487 * 0.92) {
          shieldWasBelowMax = true;
        } else if (shieldWasBelowMax && curSh487 >= maxSh487 * 0.99 && !st.ecoMode) {
          shieldWasBelowMax = false;
          shieldFullUntil = now + 300;
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playShieldFullChime === 'function') {
              window.__svAudioFeedback.playShieldFullChime();
            }
          } catch (_) {}
        }
        // M493-C1: Player shield shatter (shield >0 -> 0) 0.28s ice-crimson crack ring + cue
        if ((st.time || 0) < 4) {
          lastPlayerShield493 = curSh487;
        } else {
          if (lastPlayerShield493 > 0.5 && curSh487 <= 0.01 && !st.ecoMode) {
            shieldBreakUntil493 = now + 280;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playShieldBreakCue === 'function') {
                window.__svAudioFeedback.playShieldBreakCue();
              }
            } catch (_) {}
          }
          lastPlayerShield493 = curSh487;
        }

        // M496-C1: Boss <=50% HP half-phase transition 0.36s violet-gold shock ring + chord
        const b50 = st.activeBoss;
        if (b50 && !b50.dead && Number(b50.maxHp || 0) > 0) {
          if (lastBoss50Ref496 !== b50) {
            lastBoss50Ref496 = b50;
            boss50Triggered496 = false;
          }
          const b50Ratio = Number(b50.hp || 0) / Number(b50.maxHp || 1);
          if (!boss50Triggered496 && b50Ratio > 0 && b50Ratio <= 0.50 && !st.ecoMode) {
            boss50Triggered496 = true;
            boss50Ring496 = { wx: Number(b50.x || 0), wy: Number(b50.y || 0), until: now + 360 };
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossHalfHpChord === 'function') {
                window.__svAudioFeedback.playBossHalfHpChord();
              }
            } catch (_) {}
          }
        } else {
          lastBoss50Ref496 = null;
          boss50Triggered496 = false;
        }

        // M496-C2: Player dash cooldown ready (dashTimer >0.12 -> <=0.01) 0.24s cyan micro-shimmer
        const curDashT496 = Number((st.player && st.player.dashTimer) || 0);
        if ((st.time || 0) < 4) {
          lastDashTimer496 = curDashT496;
        } else {
          if (lastDashTimer496 > 0.12 && curDashT496 <= 0.01 && !st.ecoMode) {
            dashReadyUntil496 = now + 240;
          }
          lastDashTimer496 = curDashT496;
        }

        // M499-C1: Regular level-up (curLv > lastLv499) 0.30s minimal golden pulse ring + chime
        const curLv499 = Number((st.player && st.player.lv) || 1);
        if ((st.time || 0) < 4 || curLv499 < lastLv499) {
          lastLv499 = curLv499;
        } else if (curLv499 > lastLv499) {
          lastLv499 = curLv499;
          if (!st.ecoMode) {
            regularLvPulseUntil499 = now + 300;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playRegularLvChime === 'function') {
                window.__svAudioFeedback.playRegularLvChime();
              }
            } catch (_) {}
          }
        }

        // M502-C2: Stage >= 3 elite spawn count increase -> 0.28s violet edge pulse + crisp ping
        const aliveElites502 = Array.isArray(st.enemies)
          ? st.enemies.filter((e) => e && !e.dead && e.isElite && !e.isBoss).length
          : 0;
        if ((st.time || 0) < 4) {
          lastAliveElites502 = aliveElites502;
        } else {
          if (Number(st.stage || 1) >= 3 && aliveElites502 > lastAliveElites502 && !st.ecoMode) {
            eliteSpawnEdgeUntil502 = now + 280;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEliteSpawnPing === 'function') {
                window.__svAudioFeedback.playEliteSpawnPing();
              }
            } catch (_) {}
          }
          lastAliveElites502 = aliveElites502;
        }

        // M505-C1: 250 / 500 kill milestone 0.34s gold-amber harvest ring + chord
        const curKills505 = Number(st.kills || 0);
        if ((st.time || 0) < 4) {
          lastKillMilestone505 = 0;
        } else {
          const nextTier505 = curKills505 >= 500 ? 500 : (curKills505 >= 250 ? 250 : 0);
          if (nextTier505 > lastKillMilestone505) {
            lastKillMilestone505 = nextTier505;
            if (!st.ecoMode) {
              killMilestoneUntil505 = now + 340;
              try {
                if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKillMilestoneChord === 'function') {
                  window.__svAudioFeedback.playKillMilestoneChord();
                }
              } catch (_) {}
            }
          }
        }

        // M508-C1: 1000-kill climax milestone 0.38s violet-gold dual burst ring + tri-tone chord
        if ((st.time || 0) < 4) {
          kill1000Triggered508 = false;
        } else if (!kill1000Triggered508 && Number(st.kills || 0) >= 1000) {
          kill1000Triggered508 = true;
          if (!st.ecoMode) {
            kill1000Until508 = now + 380;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill1000Chord === 'function') {
                window.__svAudioFeedback.playKill1000Chord();
              }
            } catch (_) {}
          }
        }

        // M508-C2: Read-only mythic gear loot pickup 0.34s amber starburst + chime (never mutates vaultGears)
        const curLootCnt508 = (st.meta && Array.isArray(st.meta.vaultGears) ? st.meta.vaultGears.length : 0) + (Array.isArray(st.lootQueue) ? st.lootQueue.length : 0);
        if ((st.time || 0) < 4 || lastLootCount508 < 0) {
          lastLootCount508 = curLootCnt508;
        } else if (curLootCnt508 > lastLootCount508) {
          lastLootCount508 = curLootCnt508;
          if (!st.ecoMode) {
            mythicLootUntil508 = now + 340;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playMythicLootChime === 'function') {
                window.__svAudioFeedback.playMythicLootChime();
              }
            } catch (_) {}
          }
        } else {
          lastLootCount508 = curLootCnt508;
        }

        // M511-C1: 2000-kill apex harvest 0.40s neon gold-violet burst ring + fanfare
        if ((st.time || 0) < 4) {
          kill2000Triggered511 = false;
        } else if (!kill2000Triggered511 && Number(st.kills || 0) >= 2000) {
          kill2000Triggered511 = true;
          if (!st.ecoMode) {
            kill2000Until511 = now + 400;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill2000Chord === 'function') {
                window.__svAudioFeedback.playKill2000Chord();
              }
            } catch (_) {}
          }
        }

        // M514-C1: 3000-kill peerless harvest 0.42s neon iridescent dual burst ring + triumph chord
        if ((st.time || 0) < 4) {
          kill3000Triggered514 = false;
        } else if (!kill3000Triggered514 && Number(st.kills || 0) >= 3000) {
          kill3000Triggered514 = true;
          if (!st.ecoMode) {
            kill3000Until514 = now + 420;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill3000Chord === 'function') {
                window.__svAudioFeedback.playKill3000Chord();
              }
            } catch (_) {}
          }
        }

        // M517-C1: 5000-kill starlight apex 0.44s dual burst ring + finale chord
        if ((st.time || 0) < 4) {
          kill5000Triggered517 = false;
          weaponMaxTriggered517 = false;
        } else {
          if (!kill5000Triggered517 && Number(st.kills || 0) >= 5000) {
            kill5000Triggered517 = true;
            if (!st.ecoMode) {
              kill5000Until517 = now + 440;
              try {
                if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKill5000Chord === 'function') {
                  window.__svAudioFeedback.playKill5000Chord();
                }
              } catch (_) {}
            }
          }
          // M517-C2: First max-level weapon (Lv>=5) 0.34s cyan-gold readiness pulse ring + chime
          if (!weaponMaxTriggered517 && st.player && Array.isArray(st.player.weapons)) {
            const hasMaxW = st.player.weapons.some((w) => w && Number(w.lv || 0) >= 5);
            if (hasMaxW) {
              weaponMaxTriggered517 = true;
              if (!st.ecoMode) {
                weaponMaxRingUntil517 = now + 340;
                try {
                  if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playWeaponMaxReadyChime === 'function') {
                    window.__svAudioFeedback.playWeaponMaxReadyChime();
                  }
                } catch (_) {}
              }
            }
          }
        }

        // M511-C2: Player HP drops into <=15% execute-danger zone -> 0.26s crimson-ice edge frame pulse + ping
        const mHp511 = Number((st.player && st.player.stats && st.player.stats.maxHp) || 0);
        const cHp511 = Number((st.player && st.player.hp) || 0);
        if ((st.time || 0) < 4 || mHp511 <= 0) {
          critHp15Armed511 = true;
        } else {
          const r511 = cHp511 / mHp511;
          if (r511 > 0.28) {
            critHp15Armed511 = true;
          } else if (critHp15Armed511 && r511 > 0 && r511 <= 0.15) {
            critHp15Armed511 = false;
            if (!st.ecoMode) {
              critHp15Until511 = now + 260;
              try {
                if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playCriticalHpPing === 'function') {
                  window.__svAudioFeedback.playCriticalHpPing();
                }
              } catch (_) {}
            }
          }
        }

        // M490-C1: Player HP recovers from <=30% back to >=55% -> 0.34s emerald recovery ripple + gentle chime
        const curHp490 = Number((st.player && st.player.hp) || 0);
        const maxHp490 = Number((st.player && st.player.stats && st.player.stats.maxHp) || 0);
        if ((st.time || 0) < 4 || maxHp490 <= 0) {
          hpWasCritical490 = false;
        } else {
          const hpRatio490 = curHp490 / maxHp490;
          if (hpRatio490 > 0 && hpRatio490 <= 0.30) {
            hpWasCritical490 = true;
          } else if (hpWasCritical490 && hpRatio490 >= 0.55 && !st.ecoMode) {
            hpWasCritical490 = false;
            hpRecoveryUntil490 = now + 340;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playHpRecoveryChime === 'function') {
                window.__svAudioFeedback.playHpRecoveryChime();
              }
            } catch (_) {}
          }
        }

        // M452-C1: 100/300/500 kill milestone crisp crit starburst + low-mid resonance audio
        const curKills = Number(st.kills) || 0;
        if (curKills < 50) lastKillMilestone = 0;
        for (let mi = 0; mi < KILL_MILESTONES.length; mi++) {
          const ms = KILL_MILESTONES[mi];
          if (curKills >= ms && lastKillMilestone < ms) {
            lastKillMilestone = ms;
            if (!st.ecoMode) {
              try {
                if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playKillMilestoneResonance === 'function') {
                  window.__svAudioFeedback.playKillMilestoneResonance(ms);
                }
              } catch (_) {}
            }
            break;
          }
        }

        // M455-C1: Graze >= 10 chain crisp arc afterimage + high-frequency spark
        try {
          const gs = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? window.__svGraze.getStats() : null;
          const bestCh = Number(gs && gs.bestGrazeChain) || 0;
          const gTier = Math.floor(bestCh / 10);
          if (bestCh < 10) lastGrazeTier = 0;
          if (gTier > lastGrazeTier && gTier >= 1) {
            lastGrazeTier = gTier;
            if (!st.ecoMode) {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playGrazeChain10Spark === 'function') {
                window.__svAudioFeedback.playGrazeChain10Spark();
              }
            }
          }
        } catch (_) {}
      }

      const canvas = document.getElementById('gameCanvas') || document.querySelector('canvas');
      const ctx = canvas ? canvas.getContext('2d') : null;
      const dpr = window.devicePixelRatio || 1;
      const vw = canvas ? (canvas.width / dpr) : 0;
      const vh = canvas ? (canvas.height / dpr) : 0;
      const clarityOn = Boolean(st.settings && st.settings.tacticalClarity);
      let clarityMul = 1.0;
      if (clarityOn) {
        try {
          const mod = window.SurvivorModules && window.SurvivorModules.readability;
          clarityMul = (mod && typeof mod.getAllyVfxOpacity === 'function')
            ? Math.max(0.32, Math.min(0.68, mod.getAllyVfxOpacity()))
            : 0.52;
        } catch (_) {
          clarityMul = 0.52;
        }
      }

      let live = 0;
      for (let i = 0; i < POOL_CAP; i++) {
        const fx = pool[i];
        if (!fx.active) continue;
        if (!st.paused) fx.age += dt;
        if (fx.age >= fx.duration) {
          fx.active = false;
          continue;
        }
        live++;
        if (st.ecoMode || !ctx || vw <= 0 || vh <= 0) continue;

        const cfg = FLIPBOOKS[fx.kind] || FLIPBOOKS.fusion;
        const p = Math.min(0.9999, fx.age / fx.duration);
        const frameIdx = Math.min(FRAMES - 1, (p * FRAMES) | 0);
        const fadeOut = p > 0.72 ? (1 - (p - 0.72) / 0.28) : 1.0;
        const alpha = Math.max(0, Math.min(1, cfg.alpha * fadeOut * clarityMul));
        const size = (cfg.baseSize + p * cfg.growSize) * fx.scale;
        const useAdditive = cfg.additive && !clarityOn;

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        let cx = vw * 0.5 + fx.ox;
        let cy = vh * 0.5 + fx.oy;
        let drawSize = size;
        if (fx.worldMode && st.cam) {
          const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
          cx = vw * 0.5 + (fx.wx - st.cam.x) * zoom;
          cy = vh * 0.5 + (fx.wy - st.cam.y) * zoom;
          drawSize = size * zoom;
        }
        if (cfg.sheet.complete && cfg.sheet.naturalWidth > 0) {
          drawFlipbookFrame(ctx, cfg.sheet, frameIdx, cx, cy, drawSize, alpha, useAdditive, fx.rot);
        } else if (cfg.fallback && cfg.fallback.complete && cfg.fallback.naturalWidth > 0) {
          ctx.globalAlpha = alpha * 0.72;
          ctx.drawImage(cfg.fallback, cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);
        }
        ctx.restore();
      }
      activeCount = live;

      // M452-C2: Boss <= 25% HP execute threshold pulsing perimeter ring (ecoMode disabled, clarity-safe)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.bossSpawned && Array.isArray(st.enemies)) {
        const execBoss = st.enemies.find((e) => e && e.isBoss && !e.dead && e.hp > 0 && e.maxHp > 0 && (e.hp / e.maxHp) <= 0.25);
        if (execBoss) {
          const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
          const bx = vw * 0.5 + (execBoss.x - st.cam.x) * zoom;
          const by = vh * 0.5 + (execBoss.y - st.cam.y) * zoom;
          const pulse = 0.5 + 0.5 * Math.sin(now * 0.011);
          const rad = Math.max(44, ((execBoss.r || 38) + 14 + pulse * 6) * zoom);
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = (clarityOn ? 0.28 : 0.44) * (0.72 + 0.28 * pulse);
          ctx.strokeStyle = pulse > 0.5 ? '#fbbf24' : '#f43f5e';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([10, 6]);
          ctx.lineDashOffset = -(now * 0.045);
          ctx.beginPath();
          ctx.arc(bx, by, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        // M455-C2: Boss charge/beam telegraph <= 0.8s perpendicular safe-flank escape chevron near player
        const chargeBoss = st.enemies.find((e) => e && e.isBoss && !e.dead && e.hp > 0 && (e.charging || e.beamCharging || (typeof e.telegraphTimer === 'number' && e.telegraphTimer > 0 && e.telegraphTimer <= 0.8) || (typeof e.chargeT === 'number' && e.chargeT > 0 && e.chargeT <= 0.8)));
        if (chargeBoss && st.player) {
          const zoom2 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
          const px = vw * 0.5 + (st.player.x - st.cam.x) * zoom2;
          const py = vh * 0.5 + (st.player.y - st.cam.y) * zoom2;
          const angToBoss = Math.atan2(chargeBoss.y - st.player.y, chargeBoss.x - st.player.x);
          const optA = angToBoss + Math.PI * 0.5;
          const optB = angToBoss - Math.PI * 0.5;
          // Pick flank closer to screen center for safe mobile clearance
          const ax = px + Math.cos(optA) * 44, ay = py + Math.sin(optA) * 44;
          const bx2 = px + Math.cos(optB) * 44, by2 = py + Math.sin(optB) * 44;
          const dA = Math.hypot(ax - vw * 0.5, ay - vh * 0.5);
          const dB = Math.hypot(bx2 - vw * 0.5, by2 - vh * 0.5);
          const escAng = dA <= dB ? optA : optB;
          const ex = px + Math.cos(escAng) * 44;
          const ey = py + Math.sin(escAng) * 44;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.translate(ex, ey);
          ctx.rotate(escAng);
          ctx.globalAlpha = clarityOn ? 0.62 : 0.88;
          ctx.strokeStyle = '#38bdf8';
          ctx.fillStyle = '#e0f2fe';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-6, -7);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-6, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      const modalOpen = Boolean(document.querySelector('.overlay.show'));
      if (modalOpen) return;

      // M458-C1: 0.35s golden edge flash on super-weapon fusion (tacticalClarity softened, ecoMode skipped)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && now < fusionFlashUntil) {
        const rem = Math.max(0, (fusionFlashUntil - now) / 350);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const grad = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.34, vw * 0.5, vh * 0.5, Math.hypot(vw, vh) * 0.56);
        grad.addColorStop(0, 'rgba(250,204,21,0)');
        grad.addColorStop(1, 'rgba(250,204,21,' + ((clarityOn ? 0.08 : 0.14) * rem).toFixed(3) + ')');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, vw, vh);
        ctx.restore();
      }

      // M458-C2: Low HP (<=25%) corner crimson pulse + shield-full recovery emerald micro-flash
      const _vfxMaxHp = (st.player) ? Number((st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 0) : 0;
        if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.player && _vfxMaxHp > 0) {
        const hpRatio = st.player.hp / _vfxMaxHp;
        if (hpRatio > 0 && hpRatio <= 0.25) {
          const hpPulse = 0.55 + 0.45 * Math.sin(now * 0.0085);
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const rGrad = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.36, vw * 0.5, vh * 0.5, Math.hypot(vw, vh) * 0.55);
          rGrad.addColorStop(0, 'rgba(244,63,94,0)');
          rGrad.addColorStop(1, 'rgba(244,63,94,' + ((clarityOn ? 0.09 : 0.15) * hpPulse).toFixed(3) + ')');
          ctx.fillStyle = rGrad;
          ctx.fillRect(0, 0, vw, vh);
          ctx.restore();
        } else if (now < shieldFullFlashUntil) {
          const sRem = Math.max(0, (shieldFullFlashUntil - now) / 320);
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const gGrad = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.38, vw * 0.5, vh * 0.5, Math.hypot(vw, vh) * 0.55);
          gGrad.addColorStop(0, 'rgba(52,211,153,0)');
          gGrad.addColorStop(1, 'rgba(52,211,153,' + ((clarityOn ? 0.06 : 0.11) * sRem).toFixed(3) + ')');
          ctx.fillStyle = gGrad;
          ctx.fillRect(0, 0, vw, vh);
          ctx.restore();
        }
      }

      // M476-C1: 0.38s emerald-gold breakthrough ring on Lv 10 / 20 milestone
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < lvBreakthroughUntil) {
        const zoomL = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const lx = vw * 0.5 + (st.player.x - st.cam.x) * zoomL;
        const ly = vh * 0.5 + (st.player.y - st.cam.y) * zoomL;
        const lp = 1 - Math.max(0, (lvBreakthroughUntil - now) / 380);
        const lRad = (26 + lp * 135) * zoomL;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.24 : 0.42) * (1 - lp);
        ctx.strokeStyle = lp < 0.5 ? '#34d399' : '#facc15';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(lx, ly, lRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M476-C2: 0.30s Boss HP < 75% first phase break armor-shatter shock ring
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && now < boss75BreakRing.until) {
        const zoom75 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const x75 = vw * 0.5 + (boss75BreakRing.wx - st.cam.x) * zoom75;
        const y75 = vh * 0.5 + (boss75BreakRing.wy - st.cam.y) * zoom75;
        const p75 = 1 - Math.max(0, (boss75BreakRing.until - now) / 300);
        const r75 = (40 + p75 * 115) * zoom75;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.34 : 0.66) * (1 - p75);
        ctx.strokeStyle = p75 < 0.5 ? '#fb923c' : '#fde047';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(x75, y75, r75, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M479-C1: 0.34s violet-gold essence pickup pulse ring around player
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < essencePickupUntil) {
        const zoomE = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const ex = vw * 0.5 + (st.player.x - st.cam.x) * zoomE;
        const ey = vh * 0.5 + (st.player.y - st.cam.y) * zoomE;
        const ep = 1 - Math.max(0, (essencePickupUntil - now) / 340);
        const eRad = (22 + ep * 118) * zoomE;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.22 : 0.40) * (1 - ep);
        ctx.strokeStyle = ep < 0.5 ? '#c77dff' : '#fde047';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(ex, ey, eRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M479-C2: 0.45s ultra-thin 2px crimson outer edge pulse on Boss HP <= 30% enrage
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && now < bossEnrageEdgeUntil) {
        const bp = 1 - Math.max(0, (bossEnrageEdgeUntil - now) / 450);
        const pulse = Math.sin(bp * Math.PI);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.28 : 0.58) * pulse;
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, Math.max(4, vw - 4), Math.max(4, vh - 4));
        ctx.restore();
      }

      // M482-C1: 0.36s golden star-ring pulse on new relic acquisition
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < relicAcquireUntil) {
        const zoomR = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const rx = vw * 0.5 + (st.player.x - st.cam.x) * zoomR;
        const ry = vh * 0.5 + (st.player.y - st.cam.y) * zoomR;
        const rp = 1 - Math.max(0, (relicAcquireUntil - now) / 360);
        const rRad = (24 + rp * 124) * zoomR;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.22 : 0.40) * (1 - rp);
        ctx.strokeStyle = rp < 0.5 ? '#fbbf24' : '#fef08a';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(rx, ry, rRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M482-C2: Snipe telegraph (kind==='snipe', t<=0.75s) projected lock-on micro crosshair (cap 4/frame)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && Array.isArray(st.enemies)) {
        const zoomSn = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        let snDrawn = 0;
        for (let si = 0; si < st.enemies.length && snDrawn < 4; si++) {
          const se = st.enemies[si];
          const tg = se && !se.dead && se.telegraph;
          if (!tg || tg.kind !== 'snipe' || !(tg.t > 0 && tg.t <= 0.75)) continue;
          const ang = Number(tg.ang || 0);
          const dxP = (st.player.x - se.x);
          const dyP = (st.player.y - se.y);
          const proj = Math.max(40, Math.min(Number(tg.len || 760), dxP * Math.cos(ang) + dyP * Math.sin(ang)));
          const tx = se.x + Math.cos(ang) * proj;
          const ty = se.y + Math.sin(ang) * proj;
          const sx = vw * 0.5 + (tx - st.cam.x) * zoomSn;
          const sy = vh * 0.5 + (ty - st.cam.y) * zoomSn;
          if (sx < -40 || sx > vw + 40 || sy < -40 || sy > vh + 40) continue;
          const frac = Math.max(0.15, Math.min(1, tg.t / (tg.maxT || 0.75)));
          const cRad = (10 + frac * 18) * zoomSn;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = clarityOn ? 0.55 : 0.82;
          ctx.strokeStyle = frac < 0.35 ? '#fb7185' : '#facc15';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(sx, sy, cRad, 0, Math.PI * 2);
          ctx.moveTo(sx - cRad - 4, sy); ctx.lineTo(sx - cRad + 4, sy);
          ctx.moveTo(sx + cRad - 4, sy); ctx.lineTo(sx + cRad + 4, sy);
          ctx.moveTo(sx, sy - cRad - 4); ctx.lineTo(sx, sy - cRad + 4);
          ctx.moveTo(sx, sy + cRad - 4); ctx.lineTo(sx, sy + cRad + 4);
          ctx.stroke();
          ctx.restore();
          snDrawn++;
        }
      }

      // M484-C1: Elite/Boss dash telegraph (kind==='dash', t<=0.65s) landing zone ring (cap 4/frame)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && Array.isArray(st.enemies)) {
        const zoomD = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        let dDrawn = 0;
        for (let di = 0; di < st.enemies.length && dDrawn < 4; di++) {
          const de = st.enemies[di];
          const dtg = de && !de.dead && de.telegraph;
          if (!dtg || dtg.kind !== 'dash' || !(dtg.t > 0 && dtg.t <= 0.65)) continue;
          const lx = Number(dtg.tx);
          const ly = Number(dtg.ty);
          if (!Number.isFinite(lx) || !Number.isFinite(ly)) continue;
          const sx = vw * 0.5 + (lx - st.cam.x) * zoomD;
          const sy = vh * 0.5 + (ly - st.cam.y) * zoomD;
          if (sx < -60 || sx > vw + 60 || sy < -60 || sy > vh + 60) continue;
          const fracD = Math.max(0.15, Math.min(1, dtg.t / (dtg.maxT || 0.65)));
          const radD = (18 + fracD * 28) * zoomD;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = clarityOn ? 0.45 : 0.72;
          ctx.strokeStyle = fracD < 0.35 ? '#fb7185' : '#fb923c';
          ctx.lineWidth = 2.0;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(sx, sy, radD, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          dDrawn++;
        }
      }

      // M484-C2: 0.40s subtle top/bottom neon shimmer bar on stage advance (>=2)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && now < stageAdvanceUntil) {
        const sp = 1 - Math.max(0, (stageAdvanceUntil - now) / 400);
        const sweepX = vw * sp;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.25 : 0.52) * Math.sin(sp * Math.PI);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(Math.max(0, sweepX - 110), 0, 110, 3);
        ctx.fillRect(Math.max(0, vw - sweepX), Math.max(0, vh - 3), 110, 3);
        ctx.restore();
      }

      // M487-C1: 0.30s ice-blue shimmer ring on player shield full recharge
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < shieldFullUntil) {
        const zoomSh = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const shx = vw * 0.5 + (st.player.x - st.cam.x) * zoomSh;
        const shy = vh * 0.5 + (st.player.y - st.cam.y) * zoomSh;
        const shp = 1 - Math.max(0, (shieldFullUntil - now) / 300);
        const shRad = (20 + shp * 72) * zoomSh;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.32 : 0.62) * (1 - shp);
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(shx, shy, shRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M487-C2: Imminent explode telegraph (kind==='explode', t<=0.25s) center red cross flash (cap 4/frame)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && Array.isArray(st.enemies)) {
        const zoomEx = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        let exDrawn = 0;
        for (let ei = 0; ei < st.enemies.length && exDrawn < 4; ei++) {
          const ee = st.enemies[ei];
          const etg = ee && !ee.dead && ee.telegraph;
          if (!etg || etg.kind !== 'explode' || !(etg.t > 0 && etg.t <= 0.25)) continue;
          const sx = vw * 0.5 + (ee.x - st.cam.x) * zoomEx;
          const sy = vh * 0.5 + (ee.y - st.cam.y) * zoomEx;
          if (sx < -40 || sx > vw + 40 || sy < -40 || sy > vh + 40) continue;
          const arm = (10 + (1 - etg.t / 0.25) * 8) * zoomEx;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = clarityOn ? 0.65 : 0.90;
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy); ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm); ctx.lineTo(sx, sy + arm);
          ctx.stroke();
          ctx.restore();
          exDrawn++;
        }
      }

      // M490-C1: 0.34s emerald recovery ripple when player escapes critical HP (<=30% -> >=55%)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < hpRecoveryUntil490) {
        const zoomHr = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const hrx = vw * 0.5 + (st.player.x - st.cam.x) * zoomHr;
        const hry = vh * 0.5 + (st.player.y - st.cam.y) * zoomHr;
        const hrp = 1 - Math.max(0, (hpRecoveryUntil490 - now) / 340);
        const hrRad = (22 + hrp * 86) * zoomHr;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.34 : 0.64) * (1 - hrp);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(hrx, hry, hrRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M505-C1: 0.34s gold-amber harvest ring on 250/500 kill milestone
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < killMilestoneUntil505) {
        const zoomKm505 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const kmx505 = vw * 0.5 + (st.player.x - st.cam.x) * zoomKm505;
        const kmy505 = vh * 0.5 + (st.player.y - st.cam.y) * zoomKm505;
        const kmp505 = 1 - Math.max(0, (killMilestoneUntil505 - now) / 340);
        const kmRad505 = (24 + kmp505 * 96) * zoomKm505;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.32 : 0.60) * (1 - kmp505);
        ctx.strokeStyle = kmp505 < 0.5 ? '#fbbf24' : '#fb923c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(kmx505, kmy505, kmRad505, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M508-C1: 0.38s violet-gold dual burst ring on 1000-kill climax
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < kill1000Until508) {
        const z508 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const px508 = vw * 0.5 + (st.player.x - st.cam.x) * z508;
        const py508 = vh * 0.5 + (st.player.y - st.cam.y) * z508;
        const p508 = 1 - Math.max(0, (kill1000Until508 - now) / 380);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.34 : 0.64) * (1 - p508);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(px508, py508, (26 + p508 * 124) * z508, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px508, py508, (18 + p508 * 86) * z508, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M508-C2: 0.34s amber starburst ring on mythic gear pickup
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < mythicLootUntil508) {
        const zl508 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const lx508 = vw * 0.5 + (st.player.x - st.cam.x) * zl508;
        const ly508 = vh * 0.5 + (st.player.y - st.cam.y) * zl508;
        const lp508 = 1 - Math.max(0, (mythicLootUntil508 - now) / 340);
        const lRad508 = (20 + lp508 * 76) * zl508;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.32 : 0.62) * (1 - lp508);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(lx508, ly508, lRad508, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const ang = (Math.PI * 0.5) * k + lp508 * 0.45;
          ctx.beginPath();
          ctx.moveTo(lx508 + Math.cos(ang) * (lRad508 * 0.72), ly508 + Math.sin(ang) * (lRad508 * 0.72));
          ctx.lineTo(lx508 + Math.cos(ang) * (lRad508 * 1.15), ly508 + Math.sin(ang) * (lRad508 * 1.15));
          ctx.stroke();
        }
        ctx.restore();
      }

      // M511-C1: 0.40s neon gold-violet burst ring on 2000-kill apex
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < kill2000Until511) {
        const z511 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const px511 = vw * 0.5 + (st.player.x - st.cam.x) * z511;
        const py511 = vh * 0.5 + (st.player.y - st.cam.y) * z511;
        const p511 = 1 - Math.max(0, (kill2000Until511 - now) / 400);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.34 : 0.66) * (1 - p511);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(px511, py511, (28 + p511 * 140) * z511, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(px511, py511, (20 + p511 * 98) * z511, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M514-C1: 0.42s neon iridescent dual burst ring on 3000-kill peerless milestone
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < kill3000Until514) {
        const px514 = (Number(st.player.x || 0) - Number(st.cam.x || 0)) * _zm + vw * 0.5;
        const py514 = (Number(st.player.y || 0) - Number(st.cam.y || 0)) * _zm + vh * 0.5;
        const p514 = 1 - Math.max(0, (kill3000Until514 - now) / 420);
        const a514 = Math.max(0, (1 - p514) * 0.68);
        ctx.save();
        ctx.strokeStyle = 'rgba(244,114,182,' + a514.toFixed(3) + ')';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(px514, py514, (34 + p514 * 78) * _zm, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(56,189,248,' + (a514 * 0.85).toFixed(3) + ')';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px514, py514, (22 + p514 * 56) * _zm, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // M514-C2: 0.36s holy-gold outer rekindle halo on first revive/death-save (zero center clutter)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < reviveSaveHaloUntil514) {
        const pxR = (Number(st.player.x || 0) - Number(st.cam.x || 0)) * _zm + vw * 0.5;
        const pyR = (Number(st.player.y || 0) - Number(st.cam.y || 0)) * _zm + vh * 0.5;
        const pR = 1 - Math.max(0, (reviveSaveHaloUntil514 - now) / 360);
        const aR = Math.max(0, (1 - pR) * 0.62);
        ctx.save();
        ctx.strokeStyle = 'rgba(253,224,71,' + aR.toFixed(3) + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(pxR, pyR, (38 + pR * 52) * _zm, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // M517-C1: 0.44s starlight dual burst ring on 5000-kill milestone
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < kill5000Until517) {
        const px517 = (Number(st.player.x || 0) - Number(st.cam.x || 0)) * _zm + vw * 0.5;
        const py517 = (Number(st.player.y || 0) - Number(st.cam.y || 0)) * _zm + vh * 0.5;
        const p517 = 1 - Math.max(0, (kill5000Until517 - now) / 440);
        const a517 = Math.max(0, (1 - p517) * 0.70);
        ctx.save();
        ctx.strokeStyle = 'rgba(250,204,21,' + a517.toFixed(3) + ')';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(px517, py517, (36 + p517 * 84) * _zm, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(192,132,252,' + (a517 * 0.85).toFixed(3) + ')';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(px517, py517, (24 + p517 * 60) * _zm, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // M517-C2: 0.34s cyan-gold outer readiness pulse ring on first max-level weapon (zero center clutter)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < weaponMaxRingUntil517) {
        const pxW = (Number(st.player.x || 0) - Number(st.cam.x || 0)) * _zm + vw * 0.5;
        const pyW = (Number(st.player.y || 0) - Number(st.cam.y || 0)) * _zm + vh * 0.5;
        const pW = 1 - Math.max(0, (weaponMaxRingUntil517 - now) / 340);
        const aW = Math.max(0, (1 - pW) * 0.62);
        ctx.save();
        ctx.strokeStyle = 'rgba(45,212,191,' + aW.toFixed(3) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pxW, pyW, (34 + pW * 48) * _zm, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // M511-C2: 0.26s crimson-ice emergency thin outer frame pulse at <=15% HP (zero center clutter)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && now < critHp15Until511) {
        const cp511 = 1 - Math.max(0, (critHp15Until511 - now) / 260);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.28 : 0.52) * (1 - cp511);
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 4;
        ctx.strokeRect(3, 3, vw - 6, vh - 6);
        ctx.restore();
      }

      // M505-C2: Ultra-subtle safe outer halo when player HP>=99% and Shield>=99% (zero bullet clutter)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && st.player.stats) {
        const mHp505 = Number(st.player.stats.maxHp || 0);
        const mSh505 = Number(st.player.stats.maxShield || 0);
        if (mHp505 > 0 && mSh505 > 0 && Number(st.player.hp || 0) >= mHp505 * 0.99 && Number(st.player.shield || 0) >= mSh505 * 0.99) {
          const zoomFd505 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
          const fdx505 = vw * 0.5 + (st.player.x - st.cam.x) * zoomFd505;
          const fdy505 = vh * 0.5 + (st.player.y - st.cam.y) * zoomFd505;
          const fdRad505 = 24 * zoomFd505;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = clarityOn ? 0.14 : 0.22;
          ctx.strokeStyle = '#5eead4';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(fdx505, fdy505, fdRad505, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // M502-C1: Player invuln ending (0 < invuln <= 0.18s) minimal pale-cyan warning ring
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player) {
        const inv502 = Number(st.player.invuln || 0);
        if (inv502 > 0.005 && inv502 <= 0.18) {
          const zoomInv502 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
          const ix502 = vw * 0.5 + (st.player.x - st.cam.x) * zoomInv502;
          const iy502 = vh * 0.5 + (st.player.y - st.cam.y) * zoomInv502;
          const ip502 = inv502 / 0.18;
          const iRad502 = (16 + ip502 * 14) * zoomInv502;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = (clarityOn ? 0.34 : 0.62) * (0.45 + 0.55 * ip502);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(ix502, iy502, iRad502, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // M502-C2: 0.28s thin violet edge pulse on stage >= 3 elite spawn
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && now < eliteSpawnEdgeUntil502) {
        const ep502 = 1 - Math.max(0, (eliteSpawnEdgeUntil502 - now) / 280);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.22 : 0.42) * (1 - ep502);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 4.0;
        ctx.strokeRect(2, 2, vw - 4, vh - 4);
        ctx.restore();
      }

      // M499-C1: 0.30s minimal golden pulse ring on regular level-up
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < regularLvPulseUntil499) {
        const zoomLv499 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const lx499 = vw * 0.5 + (st.player.x - st.cam.x) * zoomLv499;
        const ly499 = vh * 0.5 + (st.player.y - st.cam.y) * zoomLv499;
        const lp499 = 1 - Math.max(0, (regularLvPulseUntil499 - now) / 300);
        const lRad499 = (20 + lp499 * 64) * zoomLv499;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.28 : 0.56) * (1 - lp499);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(lx499, ly499, lRad499, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M499-C2: Elite/Boss <=15% HP execute-threshold thin crimson-gold outer breathing outline (cap 4/frame)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && Array.isArray(st.enemies)) {
        const zoomEx499 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        let ex499Drawn = 0;
        const breath499 = 0.5 + 0.5 * Math.sin(now * 0.015);
        for (let ei = 0; ei < st.enemies.length && ex499Drawn < 4; ei++) {
          const en = st.enemies[ei];
          if (!en || en.dead || (!en.isElite && !en.isBoss)) continue;
          const mhp = Number(en.maxHp || 0);
          const hp = Number(en.hp || 0);
          if (!(mhp > 0 && hp > 0 && (hp / mhp) <= 0.15)) continue;
          const sx = vw * 0.5 + (en.x - st.cam.x) * zoomEx499;
          const sy = vh * 0.5 + (en.y - st.cam.y) * zoomEx499;
          if (sx < -80 || sx > vw + 80 || sy < -80 || sy > vh + 80) continue;
          ex499Drawn++;
          const rad = (Number(en.r || 24) + 7 + breath499 * 3) * zoomEx499;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = (clarityOn ? 0.36 : 0.64) * (0.65 + 0.35 * breath499);
          ctx.strokeStyle = breath499 > 0.5 ? '#fb7185' : '#facc15';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // M496-C1: 0.36s violet-gold shock ring on Boss <=50% HP half-phase transition
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && now < boss50Ring496.until) {
        const zoomB50 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const b50x = vw * 0.5 + (boss50Ring496.wx - st.cam.x) * zoomB50;
        const b50y = vh * 0.5 + (boss50Ring496.wy - st.cam.y) * zoomB50;
        const b50p = 1 - Math.max(0, (boss50Ring496.until - now) / 360);
        const b50Rad = (42 + b50p * 128) * zoomB50;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.34 : 0.66) * (1 - b50p);
        ctx.strokeStyle = b50p < 0.5 ? '#c084fc' : '#facc15';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(b50x, b50y, b50Rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M496-C2: 0.24s minimal cyan foot ring when player dash cooldown becomes ready
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < dashReadyUntil496) {
        const zoomDr = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const drx = vw * 0.5 + (st.player.x - st.cam.x) * zoomDr;
        const dry = vh * 0.5 + (st.player.y - st.cam.y) * zoomDr;
        const drp = 1 - Math.max(0, (dashReadyUntil496 - now) / 240);
        const drRad = (18 + drp * 42) * zoomDr;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.30 : 0.58) * (1 - drp);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(drx, dry, drRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M493-C1: 0.28s ice-crimson shatter ring on player shield break
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < shieldBreakUntil493) {
        const zoomSb = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const sbx = vw * 0.5 + (st.player.x - st.cam.x) * zoomSb;
        const sby = vh * 0.5 + (st.player.y - st.cam.y) * zoomSb;
        const sbp = 1 - Math.max(0, (shieldBreakUntil493 - now) / 280);
        const sbRad = (24 + sbp * 68) * zoomSb;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.36 : 0.68) * (1 - sbp);
        ctx.strokeStyle = sbp < 0.45 ? '#38bdf8' : '#fb7185';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(sbx, sby, sbRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M493-C2: boss_pull_nova final 0.35s 4-quadrant inward pull chevron ticks (cap 4/frame)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && Array.isArray(st.enemies)) {
        const zoomPv = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        let pvDrawn = 0;
        for (let pi = 0; pi < st.enemies.length && pvDrawn < 4; pi++) {
          const pe = st.enemies[pi];
          const ptg = pe && !pe.dead && pe.telegraph;
          if (!ptg || ptg.kind !== 'boss_pull_nova' || !(ptg.t > 0 && ptg.t <= 0.35) || !(ptg.r > 0)) continue;
          const pvx = vw * 0.5 + (pe.x - st.cam.x) * zoomPv;
          const pvy = vh * 0.5 + (pe.y - st.cam.y) * zoomPv;
          if (pvx < -160 || pvx > vw + 160 || pvy < -160 || pvy > vh + 160) continue;
          pvDrawn++;
          const distR = Math.max(18, ptg.r * (0.35 + (ptg.t / 0.35) * 0.55) * zoomPv);
          const tickLen = 8 * zoomPv;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = clarityOn ? 0.62 : 0.86;
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.0;
          for (let qi = 0; qi < 4; qi++) {
            const ang = (Math.PI * 0.25) + qi * (Math.PI * 0.5);
            const tipX = pvx + Math.cos(ang) * (distR - tickLen);
            const tipY = pvy + Math.sin(ang) * (distR - tickLen);
            const a1 = ang + 0.55;
            const a2 = ang - 0.55;
            ctx.beginPath();
            ctx.moveTo(tipX + Math.cos(a1) * tickLen, tipY + Math.sin(a1) * tickLen);
            ctx.lineTo(tipX, tipY);
            ctx.lineTo(tipX + Math.cos(a2) * tickLen, tipY + Math.sin(a2) * tickLen);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // M490-C2: Active Boss shield outer thin ice-blue dashed outline (zero center occlusion)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam) {
        const bSh = st.activeBoss;
        if (bSh && !bSh.dead && Number(bSh.shield || 0) > 0) {
          const zoomBs = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
          const bsx = vw * 0.5 + (Number(bSh.x || 0) - st.cam.x) * zoomBs;
          const bsy = vh * 0.5 + (Number(bSh.y || 0) - st.cam.y) * zoomBs;
          if (bsx >= -120 && bsx <= vw + 120 && bsy >= -120 && bsy <= vh + 120) {
            const bsRad = (Number(bSh.r || 42) + 12) * zoomBs;
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.globalAlpha = clarityOn ? 0.38 : 0.66;
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.0;
            ctx.setLineDash([7, 5]);
            ctx.lineDashOffset = -(now * 0.03) % 12;
            ctx.beginPath();
            ctx.arc(bsx, bsy, bsRad, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // M473-C1: 0.30s neon emerald-cyan shimmer ripple on 50 / 150 no-hit kill streak
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < streakShimmerUntil) {
        const zoomS = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const sx = vw * 0.5 + (st.player.x - st.cam.x) * zoomS;
        const sy = vh * 0.5 + (st.player.y - st.cam.y) * zoomS;
        const sp = 1 - Math.max(0, (streakShimmerUntil - now) / 300);
        const sRad = (24 + sp * 96) * zoomS;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.34 : 0.64) * (1 - sp);
        ctx.strokeStyle = sp < 0.5 ? '#34d399' : '#22d3ee';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(sx, sy, sRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M473-C2: Boss / enemy area explode & nova <= 0.65s high-contrast shrinking countdown ring
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && Array.isArray(st.enemies)) {
        const zoomN = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        let drawnNova = 0;
        for (let ni = 0; ni < st.enemies.length && drawnNova < 3; ni++) {
          const en = st.enemies[ni];
          if (!en || en.dead || !en.telegraph) continue;
          const tg = en.telegraph;
          if ((tg.kind !== 'boss_pull_nova' && tg.kind !== 'explode') || !(tg.t > 0 && tg.t <= 0.65) || !(tg.r > 0)) continue;
          drawnNova++;
          const nx = vw * 0.5 + (en.x - st.cam.x) * zoomN;
          const ny = vh * 0.5 + (en.y - st.cam.y) * zoomN;
          const outerR = tg.r * zoomN;
          const innerR = Math.max(8, outerR * (tg.t / 0.65));
          const urgentN = tg.t <= 0.25;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = urgentN ? (clarityOn ? 0.84 : 0.92) : (clarityOn ? 0.62 : 0.72);
          ctx.strokeStyle = urgentN ? '#fef08a' : '#fb7185';
          ctx.lineWidth = 2.0;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(nx, ny, outerR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(nx, ny, innerR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // M470-C1: 0.32s dash / perfect dodge afterimage flow ring
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && now < dashFlowRing.until) {
        const zoomD = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const dx = vw * 0.5 + (dashFlowRing.wx - st.cam.x) * zoomD;
        const dy = vh * 0.5 + (dashFlowRing.wy - st.cam.y) * zoomD;
        const dp = 1 - Math.max(0, (dashFlowRing.until - now) / 320);
        const dRad = (18 + dp * 68) * zoomD;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.34 : 0.66) * (1 - dp);
        ctx.strokeStyle = dp < 0.5 ? '#38bdf8' : '#a78bfa';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(dx, dy, dRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M470-C2: Elite charge / snipe windup <= 0.75s high-contrast dashed aim warning line
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && Array.isArray(st.enemies)) {
        const zoomE = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        let drawnWarn = 0;
        for (let ei = 0; ei < st.enemies.length && drawnWarn < 4; ei++) {
          const en = st.enemies[ei];
          if (!en || en.dead || en.isBoss || !en.isElite || !en.telegraph) continue;
          const tg = en.telegraph;
          if (!(tg.t > 0 && tg.t <= 0.75)) continue;
          let txW = null, tyW = null;
          if (tg.kind === 'dash' && Number.isFinite(tg.tx) && Number.isFinite(tg.ty)) {
            txW = tg.tx; tyW = tg.ty;
          } else if ((tg.kind === 'snipe' || tg.kind === 'laser') && Number.isFinite(tg.ang)) {
            const len = Number(tg.len) || 680;
            txW = en.x + Math.cos(tg.ang) * len;
            tyW = en.y + Math.sin(tg.ang) * len;
          }
          if (txW === null) continue;
          drawnWarn++;
          const sx1 = vw * 0.5 + (en.x - st.cam.x) * zoomE;
          const sy1 = vh * 0.5 + (en.y - st.cam.y) * zoomE;
          const sx2 = vw * 0.5 + (txW - st.cam.x) * zoomE;
          const sy2 = vh * 0.5 + (tyW - st.cam.y) * zoomE;
          const urgent = tg.t <= 0.3;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = urgent ? (clarityOn ? 0.88 : 0.94) : (clarityOn ? 0.68 : 0.76);
          ctx.strokeStyle = urgent ? '#fef08a' : '#fb7185';
          ctx.lineWidth = urgent ? 2.4 : 1.8;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = urgent ? '#fef08a' : '#fb7185';
          ctx.beginPath();
          ctx.arc(sx2, sy2, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // M467-C1: 0.45s holy purification pulse ring on revive / death-save shield trigger
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < revivePulseUntil) {
        const zoomR = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const rx = vw * 0.5 + (st.player.x - st.cam.x) * zoomR;
        const ry = vh * 0.5 + (st.player.y - st.cam.y) * zoomR;
        const rp = 1 - Math.max(0, (revivePulseUntil - now) / 450);
        const rRad = (28 + rp * 185) * zoomR;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.36 : 0.72) * (1 - rp);
        ctx.strokeStyle = rp < 0.45 ? '#ffffff' : '#fef08a';
        ctx.lineWidth = 3.2 - rp * 1.4;
        ctx.beginPath();
        ctx.arc(rx, ry, rRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M467-C2: 0.35s Boss shield break world-space shatter ring
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && now < bossShieldBreakRing.until) {
        const zoomB = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const bx = vw * 0.5 + (bossShieldBreakRing.wx - st.cam.x) * zoomB;
        const by = vh * 0.5 + (bossShieldBreakRing.wy - st.cam.y) * zoomB;
        const bp = 1 - Math.max(0, (bossShieldBreakRing.until - now) / 350);
        const bRad = (44 + bp * 140) * zoomB;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.34 : 0.68) * (1 - bp);
        ctx.strokeStyle = bp < 0.5 ? '#38bdf8' : '#fbbf24';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(bx, by, bRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M464-C1: 0.4s inward blue-violet gravity ripple on magnet pull
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < magnetRippleUntil) {
        const zoomM = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const mx = vw * 0.5 + (st.player.x - st.cam.x) * zoomM;
        const my = vh * 0.5 + (st.player.y - st.cam.y) * zoomM;
        const mp = 1 - Math.max(0, (magnetRippleUntil - now) / 400);
        const mr = Math.max(16, (165 * (1 - mp)) * zoomM);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.22 : 0.38) * (1 - mp * 0.65);
        ctx.strokeStyle = mp < 0.5 ? '#818cf8' : '#38bdf8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M464-C2: High-difficulty (N4-N6) or dense bullet (>=18) crisp 3px player safe hitbox core dot
      if (ctx && vw > 0 && vh > 0 && st.cam && st.player) {
        const diffStr = String(st.selectedDiffId || st.diffId || st.diff || '');
        const eBullets = Array.isArray(st.enemyBullets) ? st.enemyBullets.length : (Array.isArray(st.eBullets) ? st.eBullets.length : 0);
        if (/^N[4-6]/i.test(diffStr) || eBullets >= 18) {
          const zoomC = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
          const cxDot = vw * 0.5 + (st.player.x - st.cam.x) * zoomC;
          const cyDot = vh * 0.5 + (st.player.y - st.cam.y) * zoomC;
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = clarityOn ? 0.82 : 0.92;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cxDot, cyDot, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // M461-C2: 0.28s elite armor-break expanding cyan-gold shockwave ring
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && now < eliteBreakRingUntil) {
        const ep = 1 - Math.max(0, (eliteBreakRingUntil - now) / 280);
        const er = 34 + ep * 88;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.22 : 0.38) * (1 - ep);
        ctx.strokeStyle = ep < 0.5 ? '#38bdf8' : '#fde047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(vw * 0.5, vh * 0.5, er, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // M459-C1: 3.5s world-space golden loot-sweep ripple after Boss defeat
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && now < bossLootRipple.until) {
        const zoom3 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const rx = vw * 0.5 + (bossLootRipple.wx - st.cam.x) * zoom3;
        const ry = vh * 0.5 + (bossLootRipple.wy - st.cam.y) * zoom3;
        const phase = ((3500 - (bossLootRipple.until - now)) % 1100) / 1100;
        const rPx = (48 + phase * 190) * zoom3;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = (clarityOn ? 0.36 : 0.58) * (1 - phase);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(rx, ry, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } catch (_) {}
  }

  function hookRenderLoop() {
    try {
      if (typeof window.render === 'function' && !window.render.__svCombatVfxWrapped) {
        const origRender = window.render;
        const wrapped = function () {
          const res = origRender.apply(this, arguments);
          stepAndRenderVfx();
          return res;
        };
        wrapped.__svCombatVfxWrapped = true;
        window.render = wrapped;
        return true;
      }
    } catch (_) {}
    return false;
  }

  if (!hookRenderLoop()) {
    const hookTimer = setInterval(function () {
      if (hookRenderLoop()) clearInterval(hookTimer);
    }, 60);
    setTimeout(function () { clearInterval(hookTimer); }, 6000);
  }

  window.__svCombatVfx = {
    ready: true,
    flipbookEngineReady: true,
    postRenderHooked: true,
    zoneFlipbooksReady: true,
    shieldBreakFlipbookReady: true,
    bossPhaseFlipbookReady: true,
    firstLootMiniBurstReady: true,
    killMilestoneVfxReady: true,
    boss25ExecuteRingReady: true,
    grazeChain10VfxReady: true,
    bossChargeEscapeArrowReady: true,
    fusionEdgeFlashReady: true,
    lowHpShieldEdgeCueReady: true,
    bossLootSweepRippleReady: true,
    eliteKillBreakRingReady: true,
    magnetGravityRippleReady: true,
    highDensityCoreDotReady: true,
    revivePurifyRingReady: true,
    bossShieldBreakRingReady: true,
    dashFlowRingReady: true,
    eliteAimDashWarnReady: true,
    streakShimmerRippleReady: true,
    bossNovaCountdownRingReady: true,
    lvBreakthroughRingReady: true,
    boss75BreakRingReady: true,
    essencePickupPulseRingReady: true,
    bossEnrageEdgePulseReady: true,
    relicAcquireStarRingReady: true,
    snipeLockCrosshairReady: true,
    dashLandingRingReady: true,
    stageAdvanceSweepReady: true,
    shieldFullPulseRingReady: true,
    explodeImminentFlashReady: true,
    hpRecoveryPulseReady: true,
    bossShieldOutlineReady: true,
    shieldFullLiveFieldFixedReady: true,
    shieldBreakCueReady: true,
    bossPullVectorCueReady: true,
    boss50PhaseRingReady: true,
    dashReadyShimmerReady: true,
    regularLvPulseReady: true,
    lowHpExecuteOutlineReady: true,
    invulnEndCueReady: true,
    eliteSpawnEdgePulseReady: true,
    killMilestoneRingReady: true,
    fullDefenseHaloReady: true,
    kill1000BurstRingReady: true,
    mythicLootStarReady: true,
    kill2000BurstRingReady: true,
    criticalHp15PulseReady: true,
    kill3000BurstRingReady: true,
    reviveSaveHaloReady: true,
    kill5000BurstRingReady: true,
    weaponMaxReadyRingReady: true,
    getReviveSaves() { return reviveSavesThisRun; },
    flipbookAtlases: 18,
    zoneMappedKeys: Object.keys(ZONE_KEY_MAP).length,
    poolCapacity: POOL_CAP,
    spawnFlipbook: spawnFlipbook,
    triggerTest(kind) {
      const k = FLIPBOOKS[kind] ? kind : (kind === 'bossBreak' ? 'bossBreak' : 'fusion');
      spawnFlipbook(k);
      return { ...triggeredCounts };
    },
    triggerShowcase() {
      spawnFlipbook('fusion', { ox: -220, oy: -40, scale: 0.95 });
      spawnFlipbook('bossBreak', { ox: 0, oy: 10, scale: 1.05 });
      spawnFlipbook('grazeArc', { ox: 220, oy: -40, scale: 0.95 });
      spawnFlipbook('levelUp', { ox: -130, oy: 135, scale: 0.9 });
      spawnFlipbook('critHit', { ox: 130, oy: 135, scale: 1.1 });
      return { ...triggeredCounts };
    },
    getFlipbookStatus() {
      const out = {};
      Object.keys(FLIPBOOKS).forEach((k) => {
        const s = FLIPBOOKS[k].sheet;
        out[k] = {
          loaded: Boolean(s.complete && s.naturalWidth > 0),
          width: s.naturalWidth || 0,
          height: s.naturalHeight || 0,
        };
      });
      Object.keys(ZONE_SHEETS).forEach((k) => {
        const s = ZONE_SHEETS[k];
        out['zone_' + k] = {
          loaded: Boolean(s.complete && s.naturalWidth > 0),
          width: s.naturalWidth || 0,
          height: s.naturalHeight || 0,
        };
      });
      return out;
    },
    // M530: Lightweight Boss kill impact flash + high-contrast golden-cyan loot beam (skipped in ecoMode)
    triggerBossKillBeam(xRatio) {
      try {
        const st = typeof getState === 'function' ? getState() : null;
        if (st && st.ecoMode) return false;
        let beam = document.getElementById('svBossLootBeam');
        if (!beam) {
          beam = document.createElement('div');
          beam.id = 'svBossLootBeam';
          beam.style.cssText = 'position:fixed;top:0;bottom:0;width:54px;margin-left:-27px;pointer-events:none;z-index:26;background:linear-gradient(180deg,rgba(56,189,248,0) 0%,rgba(251,191,36,0.52) 48%,rgba(110,243,197,0.72) 82%,rgba(255,255,255,0) 100%);filter:blur(1px);opacity:0;transition:opacity 0.22s ease;';
          document.body.appendChild(beam);
        }
        const pct = Math.max(18, Math.min(82, Math.round((Number(xRatio) || 0.5) * 100)));
        beam.style.left = pct + '%';
        beam.style.opacity = '0.92';
        clearTimeout(window.__svBossLootBeamTimer);
        window.__svBossLootBeamTimer = setTimeout(function () {
          try { if (beam) beam.style.opacity = '0'; } catch (_) {}
        }, 950);
        return true;
      } catch (_) { return false; }
    },
    bossKillLootBeamReady: true,
    getStats() {
      return { ...triggeredCounts, active: activeCount };
    },
  };
})();
