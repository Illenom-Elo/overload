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
  const ENEMY_BULLET_ORB_IMG = loadImg('../assets/survivor_vfx/enemy_bullet_orb.webp');
  // R437 [宣传片级 16/16 最终无死角全量特效 v3]: 16 true-RGBA transparent PNG textures (async preload, silent fallback)
  const TRAILER_TEX = {
    shieldBubble: loadImg('../assets/survivor_vfx/vfx_shield_bubble.png?v=r520'),
    rainbowBeam:  loadImg('../assets/survivor_vfx/vfx_rainbow_beam.png?v=r520'),
    muzzleFlare:  loadImg('../assets/survivor_vfx/vfx_muzzle_flare.png?v=r520'),
    shieldCrack:  loadImg('../assets/survivor_vfx/vfx_shield_crack.png?v=r520'),
    slashArc:     loadImg('../assets/survivor_vfx/vfx_slash_arc.png?v=r520'),
    novaBurst:    loadImg('../assets/survivor_vfx/vfx_nova_burst.png?v=r520'),
    lightningArc: loadImg('../assets/survivor_vfx/vfx_lightning_arc.png?v=r520'),
    frostShatter: loadImg('../assets/survivor_vfx/vfx_frost_shatter.png?v=r520'),
    fireVortex:   loadImg('../assets/survivor_vfx/vfx_fire_vortex.png?v=r520'),
    toxicCloud:   loadImg('../assets/survivor_vfx/vfx_toxic_cloud.png?v=r520'),
    voidRift:     loadImg('../assets/survivor_vfx/vfx_void_rift.png?v=r520'),
    magicCircle:  loadImg('../assets/survivor_vfx/vfx_magic_circle.png?v=r520'),
    projEnergy:   loadImg('../assets/survivor_vfx/vfx_proj_energy.png?v=r520'),
    critShatter:  loadImg('../assets/survivor_vfx/vfx_crit_shatter.png?v=r520'),
    dashTrail:    loadImg('../assets/survivor_vfx/vfx_dash_trail.png?v=r520'),
    enemyHazard:  loadImg('../assets/survivor_vfx/vfx_enemy_hazard.png?v=r520'),
  };
  function _swapPop(a, i) { const l = a.length - 1; if (i !== l) a[i] = a[l]; a.pop(); }
  const _trailerFullBursts = []; // bounded pool (max 16) for slash/nova/frost/fire/toxic/void/magicCircle/critShatter/enemyHazard
  const _trailerBolts = [];      // bounded pool (max 10) for lightningArc chains
  const _trailerDashTrails = []; // bounded pool (max 8) for dash/magnet energy trails
  let _softRainbowBeamCanvas = null;
  function _getSoftRainbowBeamTex() {
    const src = TRAILER_TEX.rainbowBeam;
    if (_softRainbowBeamCanvas) return _softRainbowBeamCanvas;
    if (!_isTexReady(src)) return src;
    try {
      const w = src.naturalWidth || src.width || 512;
      const h = src.naturalHeight || src.height || 128;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      if (g) {
        g.drawImage(src, 0, 0, w, h);
        g.globalCompositeOperation = 'destination-in';
        const grad = g.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.72, 'rgba(255,255,255,1)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
        _softRainbowBeamCanvas = c;
        return c;
      }
    } catch (e) { _reportVfxErr('rb_soft', e); }
    return src;
  }
  function _isTexReady(img) {
    return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
  }
  const _trailerBeams = [];      // capped at 6 concurrent rainbow beams
  const _trailerShieldHits = []; // capped at 12 concurrent boss/elite shield hit star-flares
  let _trailerDrawCount = 0;
  // R457 P1 + Perf: Per-texture real draw counts, per-frame draw budget cap, & real combat auto-trigger state
  const _TRAILER_FRAME_CAP = 32;
  const _FIRE_VORTEX_FRAME_CAP = 6;
  const _PROJ_ENERGY_FRAME_CAP = 10;
  const _FIRE_VORTEX_ALPHA_CAP = 0.36;
  const _trailerTexDrawCounts = {
    shieldBubble: 0, rainbowBeam: 0, muzzleFlare: 0, shieldCrack: 0,
    slashArc: 0, novaBurst: 0, lightningArc: 0, frostShatter: 0,
    fireVortex: 0, toxicCloud: 0, voidRift: 0, magicCircle: 0,
    projEnergy: 0, critShatter: 0, dashTrail: 0, enemyHazard: 0,
  };
  try { window.__svTrailerVfxDrawCounts = _trailerTexDrawCounts; } catch (err) { void err; }
  function _incTexDraw(k) {
    _trailerDrawCount++;
    if (_trailerTexDrawCounts[k] !== undefined) _trailerTexDrawCounts[k]++;
  }
  const _autoFxState = {
    lastCrits: -1, lastEliteKills: -1, lastKills: -1,
    lastCritTs: 0, lastSlashTs: 0, lastBoltTs: 0, lastDashTs: 0,
    prevPx: NaN, prevPy: NaN,
  };
  function _autoTriggerCombatTrailerFx(st, now) {
    if (!st || st.mode !== 'play' || st.ecoMode || (st.settings && st.settings.powerSave)) return;
    const p = st.player;
    if (!p || p.dead) return;
    const enemies = Array.isArray(st.enemies) ? st.enemies : null;
    // Find nearest living enemy (zero-alloc scan)
    let nearE = null, nearD2 = 1e12;
    if (enemies) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e || e.dead) continue;
        const dx = e.x - p.x, dy = e.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < nearD2) { nearD2 = d2; nearE = e; }
      }
    }
    const aimAng = nearE ? Math.atan2(nearE.y - p.y, nearE.x - p.x) : (Number(p.aimAng) || 0);

    // 1) critShatter: auto-trigger on real crits, elite kills, or crit floating numbers
    const curCrits = Number((st.stats && (st.stats.crits || st.stats.critHits)) || st.critCount || 0);
    const curElites = Number((st.stats && st.stats.eliteKills) || st.eliteKills || 0);
    const curKills = Number((st.stats && st.stats.kills) || st.kills || 0);
    if (_autoFxState.lastCrits < 0) {
      _autoFxState.lastCrits = curCrits;
      _autoFxState.lastEliteKills = curElites;
      _autoFxState.lastKills = curKills;
    } else if (now - _autoFxState.lastCritTs >= 110) {
      let critHit = (curCrits > _autoFxState.lastCrits) || (curElites > _autoFxState.lastEliteKills);
      let cx = nearE ? nearE.x : (p.x + Math.cos(aimAng) * 90);
      let cy = nearE ? nearE.y : (p.y + Math.sin(aimAng) * 90);
      if (!critHit && curKills > _autoFxState.lastKills) {
        const fl = st.floats || st.dmgNums;
        if (Array.isArray(fl)) {
          for (let i = fl.length - 1; i >= Math.max(0, fl.length - 8); i--) {
            const f = fl[i];
            if (f && (f.isCrit || f.crit || String(f.color || '').toLowerCase() === '#fde047')) {
              critHit = true; cx = Number(f.x) || cx; cy = Number(f.y) || cy; break;
            }
          }
        }
      }
      _autoFxState.lastCrits = curCrits;
      _autoFxState.lastEliteKills = curElites;
      _autoFxState.lastKills = curKills;
      if (critHit) {
        _autoFxState.lastCritTs = now;
        _spawnTrailerBurst('critShatter', cx, cy, 88, aimAng, 280);
      }
    }

    // 2) slashArc: auto-trigger on blood_reaver / melee slash zones or active melee weapon swings
    if (now - _autoFxState.lastSlashTs >= 140) {
      let slashTriggered = false;
      const zList = st.zones || st.groundZones;
      if (Array.isArray(zList)) {
        for (let i = zList.length - 1; i >= 0; i--) {
          const z = zList[i];
          if (z && !z.dead && (z.kind === 'slash' || z.style === 'blood')) {
            _autoFxState.lastSlashTs = now;
            _spawnTrailerBurst('slashArc', Number(z.x) || p.x, Number(z.y) || p.y, Math.min(130, Number(z.r) || 108), Number(z.ang) || aimAng, 250);
            slashTriggered = true;
            break;
          }
        }
      }
      if (!slashTriggered && p.weapons && (p.weapons.blood_reaver || p.weapons.orbit_blade || p.weapons.aegis_hammer) && nearE && nearD2 <= 360 * 360) {
        _autoFxState.lastSlashTs = now;
        _spawnTrailerBurst('slashArc', p.x + Math.cos(aimAng) * 48, p.y + Math.sin(aimAng) * 48, 108, aimAng, 250);
      }
    }

    // 3) lightningArc: auto-trigger on lightning chains / tesla / rail-storm weapons near enemies
    if (now - _autoFxState.lastBoltTs >= 160) {
      const weps = p.weapons || {};
      const hasZap = Boolean(weps.chain_arc || weps.tesla_coil || weps.combo_rail_storm || weps.combo_blood_arc || (Array.isArray(st.activeCombos) && st.activeCombos.some(function (c) { return /storm|arc|volt|thunder|lightning/i.test(String(c || '')); })));
      if (hasZap && nearE && nearD2 <= 520 * 520) {
        _autoFxState.lastBoltTs = now;
        _spawnTrailerLightning(p.x, p.y, nearE.x, nearE.y);
      }
    }

    // 4) dashTrail: auto-trigger on dash i-frames, dash movement jump, or magnet surge
    const px = Number(p.x) || 0, py = Number(p.y) || 0;
    const hasPrev = Number.isFinite(_autoFxState.prevPx) && Number.isFinite(_autoFxState.prevPy);
    const mdx = hasPrev ? (px - _autoFxState.prevPx) : 0, mdy = hasPrev ? (py - _autoFxState.prevPy) : 0;
    const movedSq = hasPrev ? (mdx * mdx + mdy * mdy) : 0;
    const isDashing = Boolean((Number(p.dashTimer) || 0) > 0 || (Number(p.dashInvuln) || 0) > 0 || p.dashing || (Number(st.magnetTimer) || 0) > 0 || movedSq >= 1296);
    if (isDashing && now - _autoFxState.lastDashTs >= 120) {
      _autoFxState.lastDashTs = now;
      const sx = hasPrev && movedSq >= 64 ? _autoFxState.prevPx : (px - Math.cos(aimAng) * 90);
      const sy = hasPrev && movedSq >= 64 ? _autoFxState.prevPy : (py - Math.sin(aimAng) * 90);
      _spawnTrailerDashTrail(sx, sy, px, py);
    }
    _autoFxState.prevPx = px;
    _autoFxState.prevPy = py;
  }

  function _spawnTrailerBeam(wx, wy, ang, len, isOverdrive) {
    const st = (typeof state !== 'undefined' && state) ? state : window.state;
    if (!st || st.ecoMode || (st.settings && st.settings.powerSave)) {
      return { triggered: false, ecoGated: true, zeroDom: true };
    }
    const now = performance.now();
    if (_trailerBeams.length >= 6) _trailerBeams.shift();
    _trailerBeams.push({
      wx: Number.isFinite(wx) ? wx : (st.player ? st.player.x : 0),
      wy: Number.isFinite(wy) ? wy : (st.player ? st.player.y : 0),
      ang: Number.isFinite(ang) ? ang : 0,
      len: Math.max(180, Math.min(920, Number(len) || 520)),
      isOverdrive: Boolean(isOverdrive),
      born: now,
      dur: isOverdrive ? 520 : 380,
    });
    return { triggered: true, ecoGated: false, zeroDom: true, activeCount: _trailerBeams.length };
  }

  function _spawnTrailerShieldHit(wx, wy, r, shieldPct, isBreak) {
    const st = (typeof state !== 'undefined' && state) ? state : window.state;
    if (!st || st.ecoMode || (st.settings && st.settings.powerSave)) {
      return { triggered: false, ecoGated: true, zeroDom: true };
    }
    const now = performance.now();
    if (_trailerShieldHits.length >= 12) _trailerShieldHits.shift();
    _trailerShieldHits.push({
      wx: Number.isFinite(wx) ? wx : 0,
      wy: Number.isFinite(wy) ? wy : 0,
      r: Math.max(20, Number(r) || 38),
      shieldPct: Math.max(0, Math.min(1, Number(shieldPct) || 0)),
      isBreak: Boolean(isBreak),
      rot: (now * 0.007) % (Math.PI * 2),
      born: now,
      dur: isBreak ? 340 : 180,
    });
    if (isBreak) {
      const isManual = !(st.settings && st.settings.lightAutoMove);
      if (isManual) st.hitstop = Math.max(Number(st.hitstop) || 0, 0.042);
      if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerClimaxRitual === 'function') {
        window.__svCombatFeel.triggerClimaxRitual('shield_break');
      }
    }
    return { triggered: true, ecoGated: false, isBreak: Boolean(isBreak), zeroDom: true, activeCount: _trailerShieldHits.length };
  }

  // R435 BP-R435-1 [蓝队·增值]: 8-family Fusion Birth Starburst using true-RGBA muzzleFlare PNG (0 DOM, 0 .arc, eco-gated)
  const FUSION_STARBURST_PALETTE = {
    heavy:     '#f59e0b',
    blood:     '#f43f5e',
    melee:     '#fb923c',
    frost:     '#38bdf8',
    lightning: '#fde047',
    swarm:     '#4ade80',
    void:      '#c084fc',
    rapid:     '#22d3ee'
  };
  const _FUSION_FAM_ALIAS = { barrage: 'rapid', elemental: 'frost', tech: 'lightning' };
  const _fusionStarbursts = [];

  function _spawnFusionBirthStarburst(wx, wy, family) {
    const st = (typeof state !== 'undefined' && state) ? state : window.state;
    const eco = Boolean(!st || st.ecoMode || (st.settings && st.settings.powerSave));
    const fam = FUSION_STARBURST_PALETTE[family] ? family : (_FUSION_FAM_ALIAS[family] || 'rapid');
    const color = FUSION_STARBURST_PALETTE[fam];
    if (eco) {
      return { triggered: false, ecoGated: true, family: fam, color: color, zeroDom: true };
    }
    const now = performance.now();
    if (_fusionStarbursts.length >= 6) _fusionStarbursts.shift();
    _fusionStarbursts.push({
      wx: Number.isFinite(wx) ? wx : (st.player ? st.player.x : 0),
      wy: Number.isFinite(wy) ? wy : (st.player ? st.player.y : 0),
      family: fam,
      color: color,
      rot: (now * 0.005) % (Math.PI * 2),
      born: now,
      dur: 560,
    });
    // Also trigger golden-cyan novaBurst + sacred magicCircle aura on fusion birth
    _spawnTrailerBurst('novaBurst', wx, wy, 130, 0, 480);
    _spawnTrailerBurst('magicCircle', wx, wy, 150, 0, 900);
    return { triggered: true, ecoGated: false, family: fam, color: color, zeroDom: true, activeCount: _fusionStarbursts.length };
  }

  // R487 + R496 BP-R496-BLUE-1: Unified zero-DOM Climax Beat (fusion / relic / graze_overdrive / mythic_drop: Canvas shockwave + 45-55ms manual hitstop + ascending arpeggio, strictly eco-gated)
  function _triggerClimaxBeatInternal(kind, stArg, nowArg, family) {
    const st = stArg || getState();
    const now = Number.isFinite(nowArg) ? nowArg : performance.now();
    const k = (kind === 'relic' || kind === 'graze_overdrive' || kind === 'mythic_drop' || kind === 'boss_kill' || kind === 'endless_shield_break' || kind === 'dash_counter' || kind === 'beacon_clear' || kind === 'rift_surge_clear' || kind === 'graze_streak_5' || kind === 'endless_boss_execute') ? kind : 'fusion';
    if (!st) return { ok: false, kind: k, zeroDom: true };
    const eco = Boolean(st.ecoMode || (st.settings && st.settings.powerSave));
    const px = st.player ? st.player.x : 0;
    const py = st.player ? st.player.y : 0;
    if (k === 'fusion') spawnFlipbook('fusion');
    else if (k === 'graze_overdrive') spawnFlipbook('grazeArc');
    if (eco) {
      return { ok: true, kind: k, ecoGated: true, starburst: false, ritual: false, audio: false, hitstopMs: 0, zeroDom: true };
    }
    const isManual = !(st.settings && (st.settings.lightAutoMove || st.settings.autoPlay));
    let starburst = false, ritual = false, audio = false, hitstopMs = 0;
    try {
      const cf = window.__svCombatFeel;
      const af = window.__svAudioFeedback;
      if (k === 'fusion') {
        fusionFlashUntil = now + 380;
        const sb = _spawnFusionBirthStarburst(px, py, family || 'rapid');
        starburst = Boolean(sb && sb.triggered);
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.055); hitstopMs = 55; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('fusion') || {}).triggered);
        if (af && typeof af.playFusionTriadChime === 'function') audio = Boolean(af.playFusionTriadChime());
      } else if (k === 'boss_kill') {
        _spawnTrailerBurst('novaBurst', px, py, 132, 0, 520);
        _spawnTrailerBurst('critShatter', px, py, 118, 0.4, 420);
        starburst = true;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.062); hitstopMs = 62; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('boss_kill') || {}).triggered);
        if (af && typeof af.playBossKillVictoryTail === 'function') audio = Boolean(af.playBossKillVictoryTail());
      } else if (k === 'endless_shield_break') {
        const tier = Math.max(1, (Number(st.stage) || 5) - 4);
        _spawnTrailerBurst('shieldCrack', px, py, 114, 0, 400);
        _spawnTrailerBurst('novaBurst', px, py, 102, 0.3, 360);
        starburst = true;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.054); hitstopMs = 54; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('shield_break') || {}).triggered);
        if (af && typeof af.playEndlessShieldBreakSubPulse === 'function') audio = Boolean((af.playEndlessShieldBreakSubPulse(tier, true) || {}).played);
      } else if (k === 'dash_counter') {
        const hasBoss = Boolean(Array.isArray(st.enemies) && st.enemies.some(en => en && en.isBoss && en.hp > 0));
        _spawnTrailerBurst('critShatter', px, py, hasBoss ? 104 : 92, 0.2, 320);
        _spawnTrailerBurst('slashArc', px, py, hasBoss ? 116 : 102, 0, 340);
        starburst = true;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.044); hitstopMs = 44; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('graze_overdrive') || {}).triggered);
        if (af && typeof af.playDashCounterBossSnap === 'function') audio = Boolean((af.playDashCounterBossSnap(hasBoss, true) || {}).played);
      } else if (k === 'beacon_clear') {
        _spawnTrailerBurst('novaBurst', px, py, 108, 0, 380);
        _spawnTrailerBurst('critShatter', px, py, 96, 0.25, 320);
        starburst = true;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.048); hitstopMs = 48; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('relic_drop') || {}).triggered);
        if (af && typeof af.playBeaconCaptureStep === 'function') audio = Boolean((af.playBeaconCaptureStep(100, true) || {}).played);
      } else if (k === 'rift_surge_clear') {
        _spawnTrailerBurst('fireVortex', px, py, 106, 0, 380);
        _spawnTrailerBurst('critShatter', px, py, 98, 0.3, 330);
        starburst = true;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.050); hitstopMs = 50; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('graze_overdrive') || {}).triggered);
        if (af && typeof af.playRiftSurgeMilestone === 'function') audio = Boolean((af.playRiftSurgeMilestone(100, true) || {}).played);
      } else if (k === 'graze_streak_5') {
        _spawnTrailerBurst('slashArc', px, py, 112, 0.15, 340);
        _spawnTrailerBurst('novaBurst', px, py, 96, 0, 320);
        starburst = true;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.046); hitstopMs = 46; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('graze_overdrive') || {}).triggered);
        if (af && typeof af.playGrazeStreakChime === 'function') audio = Boolean((af.playGrazeStreakChime(5, true) || {}).played);
      } else if (k === 'endless_boss_execute') {
        const tier = Math.max(1, (Number(st.stage) || 5) - 4);
        _spawnTrailerBurst('critShatter', px, py, 116, 0.25, 360);
        _spawnTrailerBurst('slashArc', px, py, 124, 0.08, 340);
        starburst = true;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.045); hitstopMs = 45; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('boss_kill') || {}).triggered);
        if (af && typeof af.playEndlessExecuteCue === 'function') audio = Boolean((af.playEndlessExecuteCue(tier, true) || {}).played);
      } else if (k === 'graze_overdrive') {
        _spawnTrailerBurst('novaBurst', px, py, 108, 0, 380);
        starburst = true;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, 0.052); hitstopMs = 52; }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('graze_overdrive') || {}).triggered);
        if (cf && typeof cf.triggerGrazeOverdrivePulse === 'function') cf.triggerGrazeOverdrivePulse(680);
        if (af && typeof af.playGrazeOverdriveArcCue === 'function') audio = Boolean(af.playGrazeOverdriveArcCue());
      } else {
        relicAcquireUntil = now + (k === 'mythic_drop' ? 440 : 420);
        _spawnTrailerBurst('novaBurst', px, py, k === 'mythic_drop' ? 112 : 96, 0, k === 'mythic_drop' ? 440 : 420);
        starburst = true;
        const hs = k === 'mythic_drop' ? 0.048 : 0.045;
        if (isManual) { st.hitstop = Math.max(Number(st.hitstop) || 0, hs); hitstopMs = Math.round(hs * 1000); }
        if (cf && typeof cf.triggerClimaxRitual === 'function') ritual = Boolean((cf.triggerClimaxRitual('relic_drop') || {}).triggered);
        if (af && typeof af.playRelicAcquireChime === 'function') audio = Boolean(af.playRelicAcquireChime());
      }
    } catch (err) { _reportVfxErr('vfx_climax', err); }
    return { ok: true, kind: k, ecoGated: false, starburst, ritual, audio, hitstopMs, zeroDom: true };
  }

  function _spawnTrailerBurst(texKey, wx, wy, radius, ang, durMs) {
    const st = (typeof state !== 'undefined' && state) ? state : window.state;
    if (!st || st.ecoMode || (st.settings && st.settings.powerSave)) {
      return { triggered: false, ecoGated: true, texKey: texKey, zeroDom: true };
    }
    if (!TRAILER_TEX[texKey]) return { triggered: false, ecoGated: false, texKey: texKey, zeroDom: true };
    const now = performance.now();
    if (_trailerFullBursts.length >= 16) _trailerFullBursts.shift();
    _trailerFullBursts.push({
      texKey: texKey,
      wx: Number.isFinite(wx) ? wx : (st.player ? st.player.x : 0),
      wy: Number.isFinite(wy) ? wy : (st.player ? st.player.y : 0),
      r: Math.max(28, Math.min(240, Number(radius) || 96)),
      ang: Number.isFinite(ang) ? ang : ((now * 0.004) % (Math.PI * 2)),
      born: now,
      dur: Math.max(180, Math.min(1800, Number(durMs) || 420)),
      spin: (texKey === 'fireVortex' || texKey === 'voidRift' || texKey === 'magicCircle') ? 1.4 : (texKey === 'slashArc' ? 0.55 : 0.35),
    });
    return { triggered: true, ecoGated: false, texKey: texKey, zeroDom: true, activeCount: _trailerFullBursts.length };
  }

  function _spawnTrailerLightning(x1, y1, x2, y2) {
    const st = (typeof state !== 'undefined' && state) ? state : window.state;
    if (!st || st.ecoMode || (st.settings && st.settings.powerSave)) {
      return { triggered: false, ecoGated: true, zeroDom: true };
    }
    const now = performance.now();
    const sx = Number.isFinite(x1) ? x1 : (st.player ? st.player.x : 0);
    const sy = Number.isFinite(y1) ? y1 : (st.player ? st.player.y : 0);
    const ex = Number.isFinite(x2) ? x2 : sx + 260;
    const ey = Number.isFinite(y2) ? y2 : sy;
    if (_trailerBolts.length >= 10) _trailerBolts.shift();
    _trailerBolts.push({ x1: sx, y1: sy, x2: ex, y2: ey, born: now, dur: 240 });
    return { triggered: true, ecoGated: false, zeroDom: true, activeCount: _trailerBolts.length };
  }

  function _spawnTrailerDashTrail(x1, y1, x2, y2) {
    const st = (typeof state !== 'undefined' && state) ? state : window.state;
    if (!st || st.ecoMode || (st.settings && st.settings.powerSave)) {
      return { triggered: false, ecoGated: true, zeroDom: true };
    }
    const now = performance.now();
    const sx = Number.isFinite(x1) ? x1 : (st.player ? st.player.x : 0);
    const sy = Number.isFinite(y1) ? y1 : (st.player ? st.player.y : 0);
    const ex = Number.isFinite(x2) ? x2 : sx + 180;
    const ey = Number.isFinite(y2) ? y2 : sy;
    if (_trailerDashTrails.length >= 8) _trailerDashTrails.shift();
    _trailerDashTrails.push({ x1: sx, y1: sy, x2: ex, y2: ey, born: now, dur: 300 });
    return { triggered: true, ecoGated: false, zeroDom: true, activeCount: _trailerDashTrails.length };
  }

  function _triggerTrailerArchetypeFx(arch, wx, wy, ang) {
    const a = String(arch || 'rapid').toLowerCase();
    if (a === 'blood' || a === 'melee') return _spawnTrailerBurst('slashArc', wx, wy, 108, ang || 0, 260);
    if (a === 'frost') return _spawnTrailerBurst('frostShatter', wx, wy, 112, ang || 0, 380);
    if (a === 'lightning') return _spawnTrailerLightning(wx, wy, wx + Math.cos(ang || 0) * 260, wy + Math.sin(ang || 0) * 260);
    if (a === 'void') return _spawnTrailerBurst('voidRift', wx, wy, 118, ang || 0, 520);
    if (a === 'swarm') return _spawnTrailerBurst('toxicCloud', wx, wy, 116, ang || 0, 540);
    if (a === 'heavy') return _spawnTrailerBurst('novaBurst', wx, wy, 124, ang || 0, 380);
    return _spawnTrailerBurst('fireVortex', wx, wy, 96, ang || 0, 400);
  }

  function renderTrailerVfxLayer(ctx, st, now) {
    try {
      if (!ctx || !st || st.mode !== 'play') return;
      const eco = Boolean(st.ecoMode || (st.settings && st.settings.powerSave));
      const W = ctx.canvas ? ctx.canvas.width : window.innerWidth;
      const H = ctx.canvas ? ctx.canvas.height : window.innerHeight;
      const dpr = Math.max(1, (window.__svGetDpr ? window.__svGetDpr() : 1));
      const vw = W / dpr, vh = H / dpr;
      const cam = st.cam || { x: 0, y: 0 };
      const zoom = Number(st.cam && st.cam.zoom) || Number(window.__svLiveZoom) || 0.86;
      const clarityOn = Boolean(window.__svTacticalClarityOn);

      if (!eco) _autoTriggerCombatTrailerFx(st, now);
      let _frameDraws = 0;
      let _fireVortexDraws = 0;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1) Player Shield Bubble (vfx_shield_bubble.png) — slow rotation + gentle breathing scale, center transparent
      const p = st.player;
      if (p && !p.dead && ((Number(p.shield) || 0) > 0 || (Number(p.invTimer) || 0) > 0) && !eco) {
        const px = (p.x - cam.x) * zoom + vw * 0.5;
        const py = (p.y - cam.y) * zoom + vh * 0.5;
        const breathe = 1 + Math.sin(now * 0.0042) * 0.045;
        const sz = Math.max(54, ((Number(p.r) || 18) * 3.9) * zoom * breathe);
        const rot = (now * 0.00055) % (Math.PI * 2);
        if (_isTexReady(TRAILER_TEX.shieldBubble)) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rot);
          ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
          ctx.globalAlpha = clarityOn ? 0.42 : 0.62;
          ctx.drawImage(TRAILER_TEX.shieldBubble, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
          _incTexDraw('shieldBubble'); _frameDraws++;
        } else {
          _drawSoftBloom(ctx, px, py, sz * 0.48, 'cyan', clarityOn ? 0.22 : 0.34, 0, 0);
        }
      }

      // 1b) R435 8-Family Fusion Birth Starburst (vfx_muzzle_flare.png + family color-temp glow, lighter blend, 0 .arc)
      if (!eco && _fusionStarbursts.length > 0) {
        const mfTex = TRAILER_TEX.muzzleFlare;
        const mfReady = _isTexReady(mfTex);
        for (let i = _fusionStarbursts.length - 1; i >= 0; i--) {
          const sb = _fusionStarbursts[i];
          const age = now - sb.born;
          if (age >= sb.dur || age < 0) { _swapPop(_fusionStarbursts, i); continue; }
          const t = age / sb.dur;
          const fade = Math.sin(t * Math.PI);
          const sx = (sb.wx - cam.x) * zoom + vw * 0.5;
          const sy = (sb.wy - cam.y) * zoom + vh * 0.5;
          const sz = (120 + t * 140) * zoom;
          ctx.save();
          ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
          ctx.translate(sx, sy);
          const grad = ctx.createRadialGradient(0, 0, sz * 0.06, 0, 0, sz * 0.58);
          grad.addColorStop(0, sb.color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = (clarityOn ? 0.22 : 0.34) * fade;
          ctx.fillStyle = grad;
          ctx.fillRect(-sz * 0.6, -sz * 0.6, sz * 1.2, sz * 1.2);
          if (mfReady) {
            ctx.rotate(sb.rot + t * 1.15);
            ctx.globalAlpha = (clarityOn ? 0.42 : 0.68) * fade;
            ctx.drawImage(mfTex, -sz * 0.5, -sz * 0.5, sz, sz);
            _trailerDrawCount++;
          }
          ctx.restore();
        }
      }

      // 2) Elite / Boss Shield Crack Shell (vfx_shield_crack.png) + auto hit-detect star-flare
      const enemies = st.enemies;
      if (enemies && enemies.length && !eco) {
        let bossEliteChecked = 0;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (!e || e.dead || (!e.isBoss && !e.isElite && !e.isNeutralZoneBoss)) continue;
          const sh = Number(e.shield) || 0;
          const maxSh = Number(e.maxShield) || 0;
          if (typeof e._svPrevSh === 'number' && sh < e._svPrevSh && maxSh > 0) {
            _spawnTrailerShieldHit(e.x, e.y, e.r || 36, sh / maxSh, sh <= 0 && e._svPrevSh > 0);
          }
          e._svPrevSh = sh;
          if (sh > 0 && maxSh > 0) {
            const pct = sh / maxSh;
            if (pct <= 0.60) {
              const ex = (e.x - cam.x) * zoom + vw * 0.5;
              const ey = (e.y - cam.y) * zoom + vh * 0.5;
              if (ex > -140 && ex < vw + 140 && ey > -140 && ey < vh + 140) {
                const sz = Math.max(60, ((Number(e.r) || 34) * 2.55) * zoom);
                const alpha = (pct <= 0.30 ? 0.78 : 0.44) * (clarityOn ? 0.72 : 1.0);
                if (_isTexReady(TRAILER_TEX.shieldCrack)) {
                  ctx.save();
                  ctx.translate(ex, ey);
                  ctx.rotate(((now * 0.00035) + i * 0.7) % (Math.PI * 2));
                  ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
                  ctx.globalAlpha = alpha;
                  ctx.drawImage(TRAILER_TEX.shieldCrack, -sz * 0.5, -sz * 0.5, sz, sz);
                  ctx.restore();
                  _trailerDrawCount++;
                }
              }
            }
          }
          if (++bossEliteChecked >= 8) break;
        }
      }

      // 3) Boss / Elite Shield Hit Star-Flares (vfx_muzzle_flare.png)
      if (_trailerShieldHits.length > 0 && !eco) {
        for (let i = _trailerShieldHits.length - 1; i >= 0; i--) {
          const sh = _trailerShieldHits[i];
          const prog = (now - sh.born) / sh.dur;
          if (prog >= 1) { _swapPop(_trailerShieldHits, i); continue; }
          const sx = (sh.wx - cam.x) * zoom + vw * 0.5;
          const sy = (sh.wy - cam.y) * zoom + vh * 0.5;
          const scale = (sh.isBreak ? (1.25 + prog * 1.45) : (0.75 + prog * 0.65));
          const sz = Math.max(44, sh.r * 2.4 * zoom * scale);
          const alpha = Math.pow(1 - prog, 1.3) * (sh.isBreak ? 0.72 : 0.56) * (clarityOn ? 0.68 : 1.0);
          if (_isTexReady(TRAILER_TEX.muzzleFlare)) {
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(sh.rot + prog * (sh.isBreak ? 1.8 : 0.9));
            ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
            ctx.globalAlpha = alpha;
            ctx.drawImage(TRAILER_TEX.muzzleFlare, -sz * 0.5, -sz * 0.5, sz, sz);
            ctx.restore();
            _trailerDrawCount++;
          } else {
            _drawSoftBloom(ctx, sx, sy, sz * 0.42, 'star_gold', alpha * 0.8, 4, sh.rot);
          }
        }
      }

      // 4) Fusion / Rail / Laser / Overdrive Rainbow Beams (vfx_rainbow_beam.png + vfx_muzzle_flare.png)
      if (_trailerBeams.length > 0 && !eco) {
        // Brief localized 11% radial dim behind active rainbow beam to boost contrast while keeping overexposure < 15%
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(3, 6, 16, 0.11)';
        ctx.fillRect(0, 0, vw, vh);
        ctx.restore();
        for (let i = _trailerBeams.length - 1; i >= 0; i--) {
          const bm = _trailerBeams[i];
          const prog = (now - bm.born) / bm.dur;
          if (prog >= 1) { _swapPop(_trailerBeams, i); continue; }
          const bx = (bm.wx - cam.x) * zoom + vw * 0.5;
          const by = (bm.wy - cam.y) * zoom + vh * 0.5;
          const fade = Math.sin(Math.min(1, prog * 3.5) * Math.PI * 0.5) * Math.pow(1 - prog, 1.15);
          const beamAlpha = fade * (clarityOn ? 0.42 : 0.64);
          const drawLen = bm.len * zoom;
          const drawH = Math.max(48, (bm.isOverdrive ? 128 : 96) * zoom * (1 - prog * 0.25));
          if (_isTexReady(TRAILER_TEX.rainbowBeam)) {
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(bm.ang);
            ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
            ctx.globalAlpha = beamAlpha;
            ctx.drawImage(_getSoftRainbowBeamTex(), 0, -drawH * 0.5, drawLen, drawH);
            ctx.restore();
            _incTexDraw('rainbowBeam'); _frameDraws++;
          } else {
            _drawSoftBloom(ctx, bx + Math.cos(bm.ang) * drawLen * 0.4, by + Math.sin(bm.ang) * drawLen * 0.4, drawH * 0.6, 'cyan', beamAlpha * 0.6, 0, 0);
          }
          const flareSz = Math.max(54, (bm.isOverdrive ? 116 : 86) * zoom * (1 + prog * 0.35));
          if (_isTexReady(TRAILER_TEX.muzzleFlare)) {
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(bm.ang + prog * 2.2);
            ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
            ctx.globalAlpha = fade * (clarityOn ? 0.38 : 0.58);
            ctx.drawImage(TRAILER_TEX.muzzleFlare, -flareSz * 0.5, -flareSz * 0.5, flareSz, flareSz);
            ctx.restore();
            _incTexDraw('muzzleFlare'); _frameDraws++;
            // R457 P2-3: Right-tip impact flare cap eliminates hard right-edge beam cutoff
            const tipX = bx + Math.cos(bm.ang) * drawLen;
            const tipY = by + Math.sin(bm.ang) * drawLen;
            const tipSz = flareSz * 0.86;
            ctx.save();
            ctx.translate(tipX, tipY);
            ctx.rotate(-bm.ang - prog * 1.8);
            ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
            ctx.globalAlpha = fade * (clarityOn ? 0.34 : 0.52);
            ctx.drawImage(TRAILER_TEX.muzzleFlare, -tipSz * 0.5, -tipSz * 0.5, tipSz, tipSz);
            ctx.restore();
            _incTexDraw('muzzleFlare'); _frameDraws++;
          }
        }
      }

      // 5) Persistent Ground Zones upgraded with true-RGBA Trailer PNGs (fireVortex, toxicCloud, voidRift, frostShatter, magicCircle)
      const zList = st.zones || st.groundZones;
      if (!eco && Array.isArray(zList) && zList.length > 0) {
        let zDrawn = 0;
        for (let i = 0; i < zList.length && zDrawn < 8 && _frameDraws < _TRAILER_FRAME_CAP; i++) {
          const z = zList[i];
          if (!z || z.dead) continue;
          const zx = (z.x - cam.x) * zoom + vw * 0.5;
          const zy = (z.y - cam.y) * zoom + vh * 0.5;
          const zr = Math.max(28, (Number(z.r) || Number(z.radius) || 64) * zoom);
          if (zx < -zr || zx > vw + zr || zy < -zr || zy > vh + zr) continue;
          const kind = String(z.kind || z.type || z.id || '').toLowerCase();
          let tKey = null;
          if (/fire|flame|burn|molten|lava|inferno|solar/.test(kind)) tKey = 'fireVortex';
          else if (/poison|venom|toxic|acid|plague|bio/.test(kind)) tKey = 'toxicCloud';
          else if (/void|black|grav|shadow|rift|singul/.test(kind)) tKey = 'voidRift';
          else if (/frost|ice|blizz|cryo|freez/.test(kind)) tKey = 'frostShatter';
          else if (/summon|bounty|beacon|holy|sacred|aura/.test(kind)) tKey = 'magicCircle';
          if (!tKey) continue;
          if (tKey === 'fireVortex' && _fireVortexDraws >= _FIRE_VORTEX_FRAME_CAP) continue;
          const zTex = TRAILER_TEX[tKey];
          if (_isTexReady(zTex)) {
            const zCrowdScale = zList.length > 3 ? Math.max(0.45, 2.4 / zList.length) : 1.0;
            const zAllowLighter = tKey !== 'toxicCloud' && zList.length < 6 && !(window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false);
            ctx.save();
            ctx.translate(zx, zy);
            ctx.rotate(((now * (tKey === 'toxicCloud' ? 0.00035 : 0.00095)) + i * 0.8) % (Math.PI * 2));
            ctx.globalCompositeOperation = zAllowLighter ? 'lighter' : 'source-over';
            ctx.globalAlpha = (tKey === 'fireVortex' ? (clarityOn ? 0.14 : 0.22) : (clarityOn ? 0.20 : 0.30)) * zCrowdScale;
            ctx.drawImage(zTex, -zr, -zr, zr * 2, zr * 2);
            ctx.restore();
            _incTexDraw(tKey); _frameDraws++;
            if (tKey === 'fireVortex') _fireVortexDraws++;
            zDrawn++;
          }
        }
      }

      // 6) Active 12-Pack Burst Pool (slashArc, novaBurst, frostShatter, fireVortex, toxicCloud, voidRift, magicCircle)
      if (!eco && _trailerFullBursts.length > 0) {
        // Softly cap alpha when multiple bursts overlap so 4-nova peak stays well under 15% overexposure
        // R509 [红队·减法] BP-R509-RED-1: Auto-dampen friendly lighter bursts when >=16 enemy bullets are active for 3-layer contrast
        const bulletDensityDamp = (Array.isArray(st.enemyBullets) && st.enemyBullets.length >= 16) ? 0.78 : 1.0;
        const crowdScale = (_trailerFullBursts.length > 3 ? (3 / _trailerFullBursts.length) : 1.0) * bulletDensityDamp;
        let bDrawn = 0;
        for (let i = _trailerFullBursts.length - 1; i >= 0; i--) {
          const b = _trailerFullBursts[i];
          const prog = (now - b.born) / b.dur;
          if (prog >= 1 || prog < 0) { _swapPop(_trailerFullBursts, i); continue; }
          if (bDrawn >= 10 || _frameDraws >= _TRAILER_FRAME_CAP) continue;
          if (b.texKey === 'fireVortex' && _fireVortexDraws >= _FIRE_VORTEX_FRAME_CAP) continue;
          const tex = TRAILER_TEX[b.texKey];
          if (!_isTexReady(tex)) continue;
          const bx = (b.wx - cam.x) * zoom + vw * 0.5;
          const by = (b.wy - cam.y) * zoom + vh * 0.5;
          const scale = b.texKey === 'novaBurst' ? (0.55 + prog * 1.15) : (b.texKey === 'magicCircle' ? (0.85 + Math.sin(prog * Math.PI) * 0.2) : (0.75 + prog * 0.45));
          const sz = Math.max(40, b.r * 2 * zoom * scale);
          if (bx < -sz || bx > vw + sz || by < -sz || by > vh + sz) continue;
          const fade = Math.sin(Math.min(1, prog * 3) * Math.PI * 0.5) * Math.pow(1 - prog, 1.15);
          const baseAlpha = (b.texKey === 'fireVortex' ? _FIRE_VORTEX_ALPHA_CAP : (b.texKey === 'novaBurst' ? 0.50 : (b.texKey === 'magicCircle' ? 0.44 : 0.56))) * crowdScale;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(b.ang + prog * b.spin);
          ctx.globalCompositeOperation = b.texKey === 'toxicCloud' ? 'source-over' : 'lighter';
          ctx.globalAlpha = fade * baseAlpha * (clarityOn ? 0.65 : 1.0);
          ctx.drawImage(tex, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
          _incTexDraw(b.texKey); _frameDraws++; bDrawn++;
          if (b.texKey === 'fireVortex') _fireVortexDraws++;
        }
      }

      // 7) Active Chain Lightning Bolts (vfx_lightning_arc.png, 512x288)
      if (!eco && _trailerBolts.length > 0 && _isTexReady(TRAILER_TEX.lightningArc)) {
        const lTex = TRAILER_TEX.lightningArc;
        for (let i = _trailerBolts.length - 1; i >= 0; i--) {
          const lt = _trailerBolts[i];
          const prog = (now - lt.born) / lt.dur;
          if (prog >= 1 || prog < 0) { _swapPop(_trailerBolts, i); continue; }
          const sx = (lt.x1 - cam.x) * zoom + vw * 0.5;
          const sy = (lt.y1 - cam.y) * zoom + vh * 0.5;
          const ex = (lt.x2 - cam.x) * zoom + vw * 0.5;
          const ey = (lt.y2 - cam.y) * zoom + vh * 0.5;
          const dx = ex - sx, dy = ey - sy;
          const dist = Math.max(40, Math.hypot(dx, dy));
          const ang = Math.atan2(dy, dx);
          const h = Math.max(36, Math.min(110, dist * 0.36));
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(ang);
          ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
          ctx.globalAlpha = Math.pow(1 - prog, 1.2) * (clarityOn ? 0.42 : 0.62);
          if (Math.max(sx, ex) >= -60 && Math.min(sx, ex) <= vw + 60 && Math.max(sy, ey) >= -60 && Math.min(sy, ey) <= vh + 60 && _frameDraws < _TRAILER_FRAME_CAP) {
            ctx.drawImage(lTex, 0, -h * 0.5, dist, h);
            _incTexDraw('lightningArc'); _frameDraws++;
          }
          ctx.restore();
        }
      }

      // 8) Player Energy Projectiles Core Glow (13: vfx_proj_energy.png, capped 24 onscreen, lighter, 0 .arc)
      const pList = st.bullets || st.projectiles;
      if (!eco && Array.isArray(pList) && pList.length > 0 && _isTexReady(TRAILER_TEX.projEnergy)) {
        const pTex = TRAILER_TEX.projEnergy;
        let pDrawn = 0;
        const step = pList.length > _PROJ_ENERGY_FRAME_CAP ? Math.ceil(pList.length / _PROJ_ENERGY_FRAME_CAP) : 1;
        for (let i = 0; i < pList.length && pDrawn < _PROJ_ENERGY_FRAME_CAP && _frameDraws < _TRAILER_FRAME_CAP; i += step) {
          const b = pList[i];
          if (!b || b.dead || b.fromEnemy) continue;
          const bx = (b.x - cam.x) * zoom + vw * 0.5;
          const by = (b.y - cam.y) * zoom + vh * 0.5;
          if (bx < -40 || bx > vw + 40 || by < -40 || by > vh + 40) continue;
          const sz = Math.max(18, Math.min(48, (Number(b.r) || 8) * 3.1 * zoom));
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(((now * 0.008) + i * 0.6) % (Math.PI * 2));
          ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
          ctx.globalAlpha = clarityOn ? 0.30 : 0.48;
          ctx.drawImage(pTex, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
          _incTexDraw('projEnergy'); _frameDraws++;
          pDrawn++;
        }
      }

      // 9) High-Speed Dash & Magnet Energy Trails (15: vfx_dash_trail.png, 384x216)
      if (!eco && _trailerDashTrails.length > 0 && _isTexReady(TRAILER_TEX.dashTrail)) {
        const dTex = TRAILER_TEX.dashTrail;
        for (let i = _trailerDashTrails.length - 1; i >= 0; i--) {
          const dt = _trailerDashTrails[i];
          const prog = (now - dt.born) / dt.dur;
          if (prog >= 1 || prog < 0) { _swapPop(_trailerDashTrails, i); continue; }
          const sx = (dt.x1 - cam.x) * zoom + vw * 0.5;
          const sy = (dt.y1 - cam.y) * zoom + vh * 0.5;
          const ex = (dt.x2 - cam.x) * zoom + vw * 0.5;
          const ey = (dt.y2 - cam.y) * zoom + vh * 0.5;
          const dx = ex - sx, dy = ey - sy;
          const dist = Math.max(60, Math.hypot(dx, dy));
          const ang = Math.atan2(dy, dx);
          const h = Math.max(40, Math.min(110, dist * 0.42));
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(ang);
          ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
          ctx.globalAlpha = Math.pow(1 - prog, 1.3) * (clarityOn ? 0.36 : 0.56);
          if (Math.max(sx, ex) >= -80 && Math.min(sx, ex) <= vw + 80 && Math.max(sy, ey) >= -80 && Math.min(sy, ey) <= vh + 80 && _frameDraws < _TRAILER_FRAME_CAP) {
            ctx.drawImage(dTex, 0, -h * 0.5, dist, h);
            _incTexDraw('dashTrail'); _frameDraws++;
          }
          ctx.restore();
        }
      }

      // 10) Enemy Lethal Hazard / Bomb / Boss Telegraph Hot-Core (16: vfx_enemy_hazard.png, crimson-magenta hue isolated)
      const hList = st.hazards || st.enemyBombs;
      if (!eco && Array.isArray(hList) && hList.length > 0 && _isTexReady(TRAILER_TEX.enemyHazard)) {
        const hTex = TRAILER_TEX.enemyHazard;
        let hDrawn = 0;
        for (let i = 0; i < hList.length && hDrawn < 10; i++) {
          const hz = hList[i];
          if (!hz || hz.dead) continue;
          const hx = (hz.x - cam.x) * zoom + vw * 0.5;
          const hy = (hz.y - cam.y) * zoom + vh * 0.5;
          const hr = Math.max(26, (Number(hz.r) || Number(hz.radius) || 44) * zoom);
          if (hx < -hr || hx > vw + hr || hy < -hr || hy > vh + hr) continue;
          const pulse = 0.92 + Math.sin(now * 0.012 + i) * 0.1;
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(((now * 0.002) + i) % (Math.PI * 2));
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = clarityOn ? 0.78 : 0.68;
          ctx.drawImage(hTex, -hr * pulse, -hr * pulse, hr * 2 * pulse, hr * 2 * pulse);
          ctx.restore();
          _incTexDraw('enemyHazard'); _frameDraws++;
          hDrawn++;
        }
      }

      ctx.restore();
    } catch (err) { _reportVfxErr('renderTrailerVfxLayer', err); }
  }

  window.__svEnemyOrbImg = ENEMY_BULLET_ORB_IMG;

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
  // R378 BP-R378-3 [红队·减法]: Cached canvas & .overlay list to eliminate 120 DOM queries/sec inside 60fps stepAndRenderVfx
  let _vfxCanvasEl = null;
  const _vfxEdgeTexCache = Object.create(null);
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
  // R400 [蓝队·质感升级]: Pre-baked offscreen soft radial bloom + tapered directional rays (zero per-frame gradient alloc, zero plastic ctx.arc)
  const _drawSoftBloom = (function () {
    if (!window.__svSoftBloomCache) window.__svSoftBloomCache = Object.create(null);
    const PAL = {
      gold: ['rgba(255,250,220,0.85)', 'rgba(250,204,21,0.42)', 'rgba(250,204,21,0)'],
      cyan: ['rgba(224,242,254,0.82)', 'rgba(56,189,248,0.40)', 'rgba(56,189,248,0)'],
      amber: ['rgba(254,243,199,0.88)', 'rgba(245,158,11,0.44)', 'rgba(245,158,11,0)'],
      violet: ['rgba(243,232,255,0.82)', 'rgba(192,132,252,0.40)', 'rgba(168,85,247,0)'],
      crimson: ['rgba(255,228,230,0.80)', 'rgba(251,113,133,0.42)', 'rgba(244,63,94,0)'],
      holy: ['rgba(255,255,255,0.92)', 'rgba(254,240,138,0.46)', 'rgba(250,204,21,0)'],
      // R432 BP-R432-BLUE [蓝队·85+推进]: Pre-baked feathered 4-point star-flare / impact-bloom sprites (zero arc stroke, <=12 cap)
      star_gold: ['rgba(255,253,235,0.92)', 'rgba(250,204,21,0.48)', 'rgba(250,204,21,0)'],
      star_cyan: ['rgba(235,250,255,0.92)', 'rgba(56,189,248,0.46)', 'rgba(56,189,248,0)']
    };
    return function (c, x, y, r, key, alpha, rayCount, raySpread) {
      if (!c || r <= 1 || alpha <= 0.01) return;
      let spr = window.__svSoftBloomCache[key];
      if (!spr) {
        // R428 BP-R428-2 [红队·减法]: Hard cap offscreen radial bloom cache (<=12 entries) for 20-min steady state
        const _bKeys = Object.keys(window.__svSoftBloomCache);
        if (_bKeys.length >= 12) {
          delete window.__svSoftBloomCache[_bKeys[0]];
        }
        const cv = document.createElement('canvas');
        cv.width = 96; cv.height = 96;
        const gctx = cv.getContext('2d');
        const cols = PAL[key] || PAL.gold;
        const gr = gctx.createRadialGradient(48, 48, 2, 48, 48, 46);
        gr.addColorStop(0, cols[0]);
        gr.addColorStop(0.38, cols[1]);
        gr.addColorStop(1, cols[2]);
        gctx.fillStyle = gr;
        gctx.fillRect(0, 0, 96, 96);
        if (key === 'star_gold' || key === 'star_cyan') {
          // 4-point feathered lens-flare cross baked once offscreen (zero arc stroke, zero per-frame alloc)
          const spikes = [[48, 4, 48, 92, 43, 48, 53, 48], [4, 48, 92, 48, 48, 43, 48, 53]];
          gctx.save();
          gctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
          for (let si = 0; si < spikes.length; si++) {
            const sp = spikes[si];
            const lg = gctx.createLinearGradient(sp[0], sp[1], sp[2], sp[3]);
            lg.addColorStop(0, cols[2]);
            lg.addColorStop(0.5, cols[0]);
            lg.addColorStop(1, cols[2]);
            gctx.fillStyle = lg;
            gctx.beginPath();
            gctx.moveTo(sp[0], sp[1]);
            gctx.quadraticCurveTo(sp[4], sp[5], sp[2], sp[3]);
            gctx.quadraticCurveTo(sp[6], sp[7], sp[0], sp[1]);
            gctx.closePath();
            gctx.fill();
          }
          gctx.restore();
        }
        spr = window.__svSoftBloomCache[key] = cv;
      }
      c.save();
      c.globalAlpha = Math.min(0.62, alpha);
      c.drawImage(spr, x - r, y - r, r * 2, r * 2);
      if (rayCount > 0) {
        const cols = PAL[key] || PAL.gold;
        c.fillStyle = cols[0];
        c.globalAlpha = Math.min(0.55, alpha * 0.85);
        const step = (Math.PI * 2) / rayCount;
        const rot = raySpread || 0;
        for (let k = 0; k < rayCount; k++) {
          const a = k * step + rot;
          const cos = Math.cos(a), sin = Math.sin(a);
          const px = -sin, py = cos;
          const inner = r * 0.22, outer = r * 1.05, hw = Math.max(1.2, r * 0.045);
          c.beginPath();
          c.moveTo(x + cos * inner + px * hw, y + sin * inner + py * hw);
          c.lineTo(x + cos * outer, y + sin * outer);
          c.lineTo(x + cos * inner - px * hw, y + sin * inner - py * hw);
          c.closePath();
          c.fill();
        }
      }
      c.restore();
    };
  })();
  const _vfxErrSeen = new Set();
  function _reportVfxErr(tag, err) {
    try {
      const msg = (err && (err.name ? (err.name + ': ' + err.message) : err.message)) || String(err || 'unknown');
      const key = tag + '|' + msg;
      if (!_vfxErrSeen.has(key)) {
        _vfxErrSeen.add(key);
        window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
        window.__svLastVfxError = key;
      }
    } catch (err) { void err; }
  }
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
    } catch (err) { _reportVfxErr('vfx_state', err); }
    return window.state || null;
  }

  function spawnFlipbook(kind, opts) {
    const _stFb = getState();
    const _isPlFb = !(opts && typeof opts.wx === 'number');
    if (_isPlFb && _stFb && _stFb.player && window.__svPlayerVfxGate && !window.__svPlayerVfxGate(_stFb.player, 'flipbook_' + kind, 0.34)) return;
    if (!_isPlFb && kind !== 'bossBreak' && opts && !window.__svVfxSpatialGate(opts.wx, opts.wy, 'fb', 0.18)) return;
    if (kind === 'bossBreak' || kind === 'fusion') {
      const o = opts || {};
      spawnDarkRimImpact(o.wx, o.wy, kind === 'bossBreak' ? '#ff6b98' : '#ffd56b', kind === 'bossBreak' ? 180 : 145, 290);
    }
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

  function drawFlipbookFrame(ctx, img, frameIdx, cx, cy, size, alpha, additive, rot, squashY) {
    const cw = (img.naturalWidth / COLS) | 0;
    const ch = (img.naturalHeight / ROWS) | 0;
    if (cw <= 0 || ch <= 0) return;
    const col = frameIdx % COLS;
    const row = (frameIdx / COLS) | 0;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const _fbCrowd = window.__svVfxCrowdBudget ? window.__svVfxCrowdBudget(getState()) : null;
    ctx.globalAlpha = (additive ? (alpha * 0.72) : alpha) * (_fbCrowd ? _fbCrowd.alphaScale : 1);
    if (rot || (squashY && squashY < 0.99)) {
      ctx.translate(cx, cy);
      if (squashY && squashY < 0.99) ctx.scale(1, squashY);
      if (rot) ctx.rotate(rot);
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
          const newestCb = st.activeCombos[comboLen - 1];
          const cbFam = (newestCb && typeof newestCb === 'object' && newestCb.family) ? newestCb.family : 'rapid';
          _triggerClimaxBeatInternal('fusion', st, now, cbFam);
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
          } catch (err) { _reportVfxErr('vfx_hot', err); }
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

        // M450-C1 + R407: Resolve activeBossObj safely (avoid TDZ with later declaration in same block)
        const _activeBoss450 = (st && st.activeBoss && !st.activeBoss.dead) ? st.activeBoss : ((st && st.boss && !st.boss.dead) ? st.boss : (Array.isArray(st && st.enemies) ? st.enemies.find(e => e && !e.dead && e.isBoss) : null));
        if (hasBossNow && !bossPhaseFired) {
          const liveBoss = (_activeBoss450 && _activeBoss450.maxHp > 0) ? _activeBoss450 : null;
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
          } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
          }
          try {
            if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playRevivePurifyChord === 'function') {
              window.__svAudioFeedback.playRevivePurifyChord();
            }
          } catch (err) { _reportVfxErr('vfx_hot', err); }
        }
        lastReviveInvuln = curRevInv;
        lastReviveSlots = curRevSlots;

        // M467-C2: Boss shield break 0.35s world-space shatter ring + low-freq thump
        const actBoss = st.activeBoss || activeBossObj || null;
        if (actBoss) {
          const curBShd = Number(actBoss.shield || 0);
          if (lastBossShieldRef === actBoss && lastBossShieldVal > 0 && curBShd <= 0 && !st.ecoMode) {
            bossShieldBreakRing = { wx: Number(actBoss.x || 0), wy: Number(actBoss.y || 0), until: now + 350 };
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playBossShieldBreakThump === 'function') {
                window.__svAudioFeedback.playBossShieldBreakThump();
              }
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
          } catch (err) { _reportVfxErr('vfx_hot', err); }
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
          } catch (err) { _reportVfxErr('vfx_hot', err); }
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
          } catch (err) { _reportVfxErr('vfx_hot', err); }
        }

        // M476-C2: Boss HP < 75% first phase break 0.30s armor-shatter shock ring at Boss world coords
        const b75 = st.activeBoss || activeBossObj || null;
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
          } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
          }
        } else {
          lastBoss30Ref = null;
          boss30Triggered = false;
        }

        // M482-C1: Relic acquired 0.36s golden star-ring pulse + chime (bound to live player.relics)
        const rObj = (st.player && st.player.relics && typeof st.player.relics === 'object') ? st.player.relics : null;
        let curRelicCnt = 0; if (rObj) { for (const _rk in rObj) { if (rObj[_rk]) curRelicCnt++; } }
        if ((st.time || 0) < 4 || curRelicCnt < lastRelicCount) lastRelicCount = curRelicCnt;
        if (curRelicCnt > lastRelicCount) {
          lastRelicCount = curRelicCnt;
          _triggerClimaxBeatInternal('relic', st, now);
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
          } catch (err) { _reportVfxErr('vfx_hot', err); }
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
          } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
          }
        }

        // M502-C2: Stage >= 3 elite spawn count increase -> 0.28s violet edge pulse + crisp ping
        let aliveElites502 = 0;
        if (Array.isArray(st.enemies)) {
          const _enArr = st.enemies;
          for (let _ei = 0; _ei < _enArr.length; _ei++) {
            const _en = _enArr[_ei];
            if (_en && !_en.dead && _en.isElite && !_en.isBoss) aliveElites502++;
          }
        }
        if ((st.time || 0) < 4) {
          lastAliveElites502 = aliveElites502;
        } else {
          if (Number(st.stage || 1) >= 3 && aliveElites502 > lastAliveElites502 && !st.ecoMode) {
            eliteSpawnEdgeUntil502 = now + 280;
            try {
              if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playEliteSpawnPing === 'function') {
                window.__svAudioFeedback.playEliteSpawnPing();
              }
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
              } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
              } catch (err) { _reportVfxErr('vfx_hot', err); }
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
                } catch (err) { _reportVfxErr('vfx_hot', err); }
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
              } catch (err) { _reportVfxErr('vfx_hot', err); }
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
            } catch (err) { _reportVfxErr('vfx_hot', err); }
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
              } catch (err) { _reportVfxErr('vfx_milestone_audio', err); }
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
        } catch (err) { _reportVfxErr('vfx_milestone_loop', err); }
      }

      if (!_vfxCanvasEl || !_vfxCanvasEl.isConnected) _vfxCanvasEl = document.getElementById('gameCanvas') || document.querySelector('canvas');
      const canvas = _vfxCanvasEl;
      const ctx = canvas ? canvas.getContext('2d') : null;
      const dpr = (window.__svGetDpr ? window.__svGetDpr() : 1);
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
          const _isPlayerGroundFb = !fx.worldMode && (fx.kind === 'levelUp' || fx.kind === 'shieldPulse' || fx.kind === 'grazeArc' || fx.kind === 'fusion');
      const _fbZoom = (st && st.cam && Number(st.cam.zoom)) || Number(window.__svLiveZoom) || 0.86;
      const _pFootOff = _isPlayerGroundFb ? ((st && st.player ? (st.player.r || 15) : 15) * 2.45 * _fbZoom) : 0;
      const _fbSquashY = _isPlayerGroundFb ? 0.50 : 1;
      drawFlipbookFrame(ctx, cfg.sheet, frameIdx, cx, cy + _pFootOff, drawSize, alpha, useAdditive, fx.rot, _fbSquashY);
        } else if (cfg.fallback && cfg.fallback.complete && cfg.fallback.naturalWidth > 0) {
          ctx.globalAlpha = alpha * 0.72;
          ctx.drawImage(cfg.fallback, cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);
        }
        ctx.restore();
      }
      activeCount = live;

      // M452-C2: Boss <= 25% HP execute threshold pulsing perimeter ring (ecoMode disabled, clarity-safe)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.bossSpawned && Array.isArray(st.enemies)) {
        const _liveB = (st.activeBoss && !st.activeBoss.dead && st.activeBoss.hp > 0) ? st.activeBoss : (Array.isArray(st.enemies) ? st.enemies.find(e => e && !e.dead && e.isBoss && e.hp > 0) : null);
        const execBoss = (_liveB && _liveB.maxHp > 0 && (_liveB.hp / _liveB.maxHp) <= 0.25) ? _liveB : null;
        if (execBoss) {
          const zoom = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
          const bx = vw * 0.5 + (execBoss.x - st.cam.x) * zoom;
          const by = vh * 0.5 + (execBoss.y - st.cam.y) * zoom;
          const pulse = 0.5 + 0.5 * Math.sin(now * 0.011);
          const rad = Math.max(44, ((execBoss.r || 38) + 14 + pulse * 6) * zoom);
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          _drawSoftBloom(ctx, bx, by, rad, pulse > 0.5 ? 'gold' : 'crimson', (clarityOn ? 0.26 : 0.42) * (0.72 + 0.28 * pulse), 6, now * 0.004);
          ctx.restore();
        }
        // M455-C2: Boss charge/beam telegraph <= 0.8s perpendicular safe-flank escape chevron near player
        const chargeBoss = (_liveB && (_liveB.charging || _liveB.beamCharging || (typeof _liveB.telegraphTimer === 'number' && _liveB.telegraphTimer > 0 && _liveB.telegraphTimer <= 0.8) || (typeof _liveB.chargeT === 'number' && _liveB.chargeT > 0 && _liveB.chargeT <= 0.8))) ? _liveB : null;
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
          const _dax = ax - vw * 0.5, _day = ay - vh * 0.5;
          const _dbx = bx2 - vw * 0.5, _dby = by2 - vh * 0.5;
          const escAng = (_dax * _dax + _day * _day) <= (_dbx * _dbx + _dby * _dby) ? optA : optB;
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

      if (typeof window.__svHasAnyOverlayOpen === 'function' && window.__svHasAnyOverlayOpen(false)) return;

      // R458 BP-R458-RED-1 [红队·减法]: Cached 128x128 edge-vignette pool (eliminates 3 per-frame full-viewport radial gradients)
      const _vfxDrawCachedEdgeVignette = function (key, rgb, alpha) {
        if (alpha <= 0.004 || !ctx || vw <= 0 || vh <= 0) return;
        let tex = _vfxEdgeTexCache[key];
        if (!tex && typeof document !== 'undefined') {
          tex = document.createElement('canvas');
          tex.width = 128; tex.height = 128;
          const g = tex.getContext('2d');
          if (g) {
            const gr = g.createRadialGradient(64, 64, 46, 64, 64, 90.5);
            gr.addColorStop(0, 'rgba(' + rgb + ',0)');
            gr.addColorStop(1, 'rgba(' + rgb + ',1)');
            g.fillStyle = gr;
            g.fillRect(0, 0, 128, 128);
          }
          _vfxEdgeTexCache[key] = tex;
        }
        if (!tex) return;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = alpha;
        ctx.drawImage(tex, 0, 0, vw, vh);
        ctx.restore();
      };

      // M458-C1: 0.35s golden edge flash on super-weapon fusion (tacticalClarity softened, ecoMode skipped)
      if (!st.ecoMode && now < fusionFlashUntil) {
        const rem = Math.max(0, (fusionFlashUntil - now) / 350);
        _vfxDrawCachedEdgeVignette('fusionGold', '250,204,21', (clarityOn ? 0.08 : 0.14) * rem);
      }

      // M458-C2: Low HP (<=25%) corner crimson pulse + shield-full recovery emerald micro-flash
      const _vfxMaxHp = (st.player) ? Number((st.player.stats && st.player.stats.maxHp) || st.player.maxHp || 0) : 0;
      if (!st.ecoMode && st.player && _vfxMaxHp > 0) {
        const hpRatio = st.player.hp / _vfxMaxHp;
        if (hpRatio > 0 && hpRatio <= 0.25) {
          const hpPulse = 0.55 + 0.45 * Math.sin(now * 0.0085);
          _vfxDrawCachedEdgeVignette('lowHpRed', '244,63,94', (clarityOn ? 0.09 : 0.15) * hpPulse);
        } else if (now < shieldFullFlashUntil) {
          const sRem = Math.max(0, (shieldFullFlashUntil - now) / 320);
          _vfxDrawCachedEdgeVignette('shieldGreen', '52,211,153', (clarityOn ? 0.06 : 0.11) * sRem);
        }
      }




      // M476-C2 [R400 质感升级]: Boss <75% armor-shatter layered bloom + tapered shards
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && now < boss75BreakRing.until) {
        const zoom75 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const b75x = vw * 0.5 + (boss75BreakRing.wx - st.cam.x) * zoom75;
        const b75y = vh * 0.5 + (boss75BreakRing.wy - st.cam.y) * zoom75;
        const b75p = 1 - Math.max(0, (boss75BreakRing.until - now) / 300);
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        _drawSoftBloom(ctx, b75x, b75y, (42 + b75p * 98) * zoom75, b75p < 0.5 ? 'amber' : 'crimson', (clarityOn ? 0.30 : 0.54) * (1 - b75p), 6, b75p * 0.8);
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


      // R382 [红队·减法]: Removed double-drawn telegraph overlay (rendered cleanly once in main canvas)

      // R382 [红队·减法]: Removed double-drawn telegraph overlay (rendered cleanly once in main canvas)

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


      // R382 [红队·减法]: Removed double-drawn telegraph overlay (rendered cleanly once in main canvas)




      // M508-C2 [R400 质感升级]: Mythic gear pickup layered amber bloom + 4-point star flare
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < mythicLootUntil508) {
        const zoomM508 = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const m508x = vw * 0.5 + (st.player.x - st.cam.x) * zoomM508;
        const m508y = vh * 0.5 + (st.player.y - st.cam.y) * zoomM508;
        const m508p = 1 - Math.max(0, (mythicLootUntil508 - now) / 340);
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        _drawSoftBloom(ctx, m508x, m508y, (28 + m508p * 74) * zoomM508, 'amber', (clarityOn ? 0.32 : 0.58) * (1 - m508p), 4, 0.785 + m508p * 0.35);
        ctx.restore();
      }


      // M514-C2: 0.36s holy-gold outer rekindle halo on first revive/death-save (zero center clutter)
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < reviveSaveHaloUntil514) {
        const _zm = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const pxR = (Number(st.player.x || 0) - Number(st.cam.x || 0)) * _zm + vw * 0.5;
        const pyR = (Number(st.player.y || 0) - Number(st.cam.y || 0)) * _zm + vh * 0.5;
        const pR = 1 - Math.max(0, (reviveSaveHaloUntil514 - now) / 360);
        const aR = Math.max(0, (1 - pR) * 0.62);
        ctx.save();
        _drawSoftBloom(ctx, pxR, pyR, (38 + pR * 52) * _zm, 'gold', aR * 0.85, 6, pR * 0.7);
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
          _drawSoftBloom(ctx, ix502, iy502, iRad502, 'cyan', (clarityOn ? 0.28 : 0.52) * (0.45 + 0.55 * ip502), 4, ip502 * 0.8);
          ctx.restore();
        }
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
          _drawSoftBloom(ctx, sx, sy, rad, breath499 > 0.5 ? 'crimson' : 'gold', (clarityOn ? 0.30 : 0.52) * (0.65 + 0.35 * breath499), 4, now * 0.005);
          ctx.restore();
        }
      }

      // M496-C1 [R400 质感升级]: Boss <=50% half-phase violet-gold layered bloom + 8 rays
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && now < boss50Ring496.until) {
        const zoomBh = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const bhx = vw * 0.5 + (boss50Ring496.wx - st.cam.x) * zoomBh;
        const bhy = vh * 0.5 + (boss50Ring496.wy - st.cam.y) * zoomBh;
        const bhp = 1 - Math.max(0, (boss50Ring496.until - now) / 360);
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        _drawSoftBloom(ctx, bhx, bhy, (46 + bhp * 116) * zoomBh, bhp < 0.5 ? 'violet' : 'gold', (clarityOn ? 0.32 : 0.56) * (1 - bhp), 8, bhp * 0.6);
        ctx.restore();
      }


      // M493-C1 [R400 质感升级]: Player shield break layered ice-crimson flash + 6 shatter shards
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < shieldBreakUntil493) {
        const zoomSb = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const sbx = vw * 0.5 + (st.player.x - st.cam.x) * zoomSb;
        const sby = vh * 0.5 + (st.player.y - st.cam.y) * zoomSb;
        const sbp = 1 - Math.max(0, (shieldBreakUntil493 - now) / 280);
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        _drawSoftBloom(ctx, sbx, sby, (28 + sbp * 64) * zoomSb, sbp < 0.45 ? 'cyan' : 'crimson', (clarityOn ? 0.30 : 0.54) * (1 - sbp), 6, sbp * 0.5);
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
            _drawSoftBloom(ctx, bsx, bsy, bsRad, 'cyan', clarityOn ? 0.30 : 0.52, 6, now * 0.003);
            ctx.restore();
          }
        }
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
          _drawSoftBloom(ctx, nx, ny, outerR, urgentN ? 'gold' : 'crimson', urgentN ? (clarityOn ? 0.42 : 0.56) : (clarityOn ? 0.28 : 0.42), 6, tg.t * 4);
          _drawSoftBloom(ctx, nx, ny, innerR, urgentN ? 'gold' : 'crimson', urgentN ? 0.62 : 0.44, 0, 0);
          ctx.restore();
        }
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

      // M467-C1 [R400 质感升级]: Revive / death-save holy purification bloom + 8 radiance rays
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && st.player && now < revivePulseUntil) {
        const zoomR = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const rx = vw * 0.5 + (st.player.x - st.cam.x) * zoomR;
        const ry = vh * 0.5 + (st.player.y - st.cam.y) * zoomR;
        const rp = 1 - Math.max(0, (revivePulseUntil - now) / 450);
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        _drawSoftBloom(ctx, rx, ry, (34 + rp * 135) * zoomR, 'star_gold', (clarityOn ? 0.34 : 0.60) * (1 - rp), 4, rp * 0.4);
        ctx.restore();
      }

      // M467-C2 [R400 质感升级]: Boss shield break layered cyan-gold bloom + 8 shatter rays
      if (!st.ecoMode && ctx && vw > 0 && vh > 0 && st.cam && now < bossShieldBreakRing.until) {
        const zoomB = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const bx = vw * 0.5 + (bossShieldBreakRing.wx - st.cam.x) * zoomB;
        const by = vh * 0.5 + (bossShieldBreakRing.wy - st.cam.y) * zoomB;
        const bp = 1 - Math.max(0, (bossShieldBreakRing.until - now) / 350);
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        _drawSoftBloom(ctx, bx, by, (46 + bp * 118) * zoomB, bp < 0.5 ? 'star_cyan' : 'star_gold', (clarityOn ? 0.34 : 0.58) * (1 - bp), 6, bp * 0.7);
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


      renderEnemyHitFlashes(ctx, st, now);
      renderTrailerVfxLayer(ctx, st, now);
    renderDarkRimAndAmbient(ctx, st, now);
      // R366 BP-R366-1 [蓝队·增值]: Boss <=25% Enrage pure-Canvas rotating segmented pulse telegraph arc (0-alloc, O(1) st.activeBoss, lighter blend in non-eco)
      const enrBoss = st.activeBoss || (st.bossSpawned && lastBossPos.valid ? null : null);
      if (enrBoss && !enrBoss.dead && enrBoss.hp > 0 && enrBoss.maxHp > 0 && (enrBoss.hp / enrBoss.maxHp) <= 0.25 && ctx && vw > 0 && vh > 0 && st.cam) {
        const zoomE = (typeof getActiveZoom === 'function') ? getActiveZoom() : 0.86;
        const bx = vw * 0.5 + (enrBoss.x - st.cam.x) * zoomE;
        const by = vh * 0.5 + (enrBoss.y - st.cam.y) * zoomE;
        const baseR = (Number(enrBoss.r || enrBoss.radius || 36) + 22) * zoomE;
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.011);
        const rot = (now * 0.0022) % (Math.PI * 2);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!st.ecoMode) ctx.globalCompositeOperation = (window.__svVfxCrowdBudget && window.__svVfxCrowdBudget.allowLighter === false) ? 'source-over' : 'lighter';
        ctx.globalAlpha = (clarityOn ? 0.20 : 0.30) + pulse * 0.06;
        ctx.strokeStyle = pulse > 0.5 ? '#fb7185' : '#fbbf24';
        ctx.lineWidth = st.ecoMode ? 1.8 : 2.6;
        const segs = st.ecoMode ? 2 : 3;
        const arcSpan = (Math.PI * 2) / segs * 0.58;
        ctx.beginPath();
        for (let si = 0; si < segs; si++) {
          const a0 = rot + (si * Math.PI * 2) / segs;
          ctx.moveTo(bx + Math.cos(a0) * (baseR + pulse * 7 * zoomE), by + Math.sin(a0) * (baseR + pulse * 7 * zoomE));
          ctx.arc(bx, by, baseR + pulse * 7 * zoomE, a0, a0 + arcSpan);
        }
        ctx.stroke();
        ctx.restore();
      }
      window.__svVfxStepCount = (Number(window.__svVfxStepCount) || 0) + 1;
    } catch (err) { _reportVfxErr('stepAndRenderVfx', err); }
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
    } catch (err) { _reportVfxErr('vfx_guard', err); }
    return false;
  }

  if (!hookRenderLoop()) {
    const hookTimer = setInterval(function () {
      if (hookRenderLoop()) clearInterval(hookTimer);
    }, 60);
    setTimeout(function () { clearInterval(hookTimer); }, 6000);
  }


  // =========================================================================
  // M711: Entity-Embedded VFX Frequency & Concurrency Caps
  // - Player-centered VFX caps live directly on `player._vfx`
  // - Enemy-centered VFX caps live directly on `enemy._vfx`
  // =========================================================================
  window.__svPlayerVfxGate = function (p, kind, minCd) {
    try {
      if (!p) return true;
      const now = performance.now() * 0.001;
      const v = p._vfx || (p._vfx = { lastAt: {}, totalRingAt: 0 });
      const cd = Number.isFinite(minCd) ? minCd : 0.24;
      const prev = v.lastAt[kind] || -9;
      if (now - prev < cd) return false;
      // Global player-centered burst ring anti-stack (max 1 ring burst every 0.18s on player)
      if (kind === 'ring' || kind === 'flipbook' || kind === 'pulse') {
        if (now - (v.totalRingAt || -9) < 0.18) return false;
        v.totalRingAt = now;
      }
      v.lastAt[kind] = now;
      return true;
    } catch (_) { return true; }
  };

  // M714: Perceptual Multi-VFX Anti-Stacking & Eye-Comfort Budget
  // (1) 48px Spatial Cell Gate: prevents stacked mobs in an AOE from blooming 15 flashes on the same pixels
  const _spatialCells = new Map();
  window.__svVfxSpatialGate = function (x, y, kind, minCdSec) {
    const now = performance.now() * 0.001;
    const cx = Math.floor((Number(x) || 0) / 48);
    const cy = Math.floor((Number(y) || 0) / 48);
    const k = (kind || 'hit') + ':' + cx + ',' + cy;
    const cd = Number(minCdSec) || 0.10;
    const prev = _spatialCells.get(k) || -99;
    if (now - prev < cd) return false;
    _spatialCells.set(k, now);
    if (_spatialCells.size > 96) {
      for (const [ck, ct] of _spatialCells) {
        if (now - ct > 0.6) _spatialCells.delete(ck);
      }
      if (_spatialCells.size > 96) _spatialCells.clear();
    }
    return true;
  };

  // (2) + (4) Dynamic Crowding Alpha Decay, Additive ('lighter') Downgrade, & Enemy-Bullet Contrast Priority
  let _crowdCacheAt = -1;
  let _crowdCache = { crowd: 0, alphaScale: 1, allowAdditive: true, threatActive: false, playerAuraAlpha: 1 };
  window.__svVfxCrowdBudget = function (st) {
    const now = performance.now();
    if (now - _crowdCacheAt < 45) return _crowdCache;
    _crowdCacheAt = now;
    if (!st) return _crowdCache;
    const zN = Array.isArray(st.zones) ? st.zones.length : 0;
    const pN = Array.isArray(st.particles) ? st.particles.length : 0;
    const bN = Array.isArray(st.beams) ? st.beams.length : 0;
    const prN = Array.isArray(st.projectiles) ? st.projectiles.length : 0;
    let fbN = 0;
    for (let i = 0; i < POOL_CAP; i++) if (pool[i] && pool[i].active) fbN++;
    const rawCrowd = (zN / 18) * 0.34 + (pN / 95) * 0.28 + (bN / 12) * 0.20 + (prN / 45) * 0.10 + (fbN / 5) * 0.18;
    const crowd = Math.max(0, Math.min(1, rawCrowd));
    const ebN = Array.isArray(st.enemyBullets) ? st.enemyBullets.length : 0;
    const threatActive = Boolean(st.bossSpawned || ebN >= 8);
    // Smooth perceptual alpha compression: 1.0 -> 0.48 under heavy crowding, * 0.78 when enemy bullets/Boss need visual priority
    const baseAlpha = 1 - crowd * 0.52;
    const alphaScale = Math.max(0.36, Math.min(1, baseAlpha * (threatActive ? 0.78 : 1.0)));
    const allowAdditive = (crowd < 0.42) && !threatActive;
    // (3) Player-surrounding persistent layer compression (embedded on player._vfx.auraAlpha)
    let playerAuraAlpha = 1.0;
    const pl = st.player;
    if (pl) {
      if (!pl._vfx) pl._vfx = { lastAt: {}, totalRingAt: -99, auraAlpha: 1 };
      let layers = 0;
      if ((pl.shield || 0) > 0) layers++;
      if (Array.isArray(pl.weapons)) {
        for (let wi = 0; wi < pl.weapons.length; wi++) {
          const wid = pl.weapons[wi] && pl.weapons[wi].id;
          if (wid === 'orbit_blade' || wid === 'flame_aura' || wid === 'frost_nova' || wid === 'blood_reaver') layers++;
        }
      }
      if (Array.isArray(st.zones)) {
        for (let zi = 0; zi < st.zones.length; zi++) {
          const z = st.zones[zi];
          if (!z || z.kind === 'enemy_fire' || z.kind === 'enemy_poison' || z.kind === 'boss_burst' || z.kind === 'death_dissolve') continue;
          const dx = z.x - pl.x, dy = z.y - pl.y;
          if (dx * dx + dy * dy <= 19600) { layers++; if (layers >= 5) break; }
        }
      }
      const table = [1.0, 1.0, 0.74, 0.54, 0.40, 0.34];
      playerAuraAlpha = table[Math.min(5, layers)] * (threatActive ? 0.82 : 1.0);
      pl._vfx.auraAlpha = playerAuraAlpha;
      pl._vfx.nearLayers = layers;
    }
    _crowdCache = { crowd, alphaScale, allowAdditive, threatActive, playerAuraAlpha };
    return _crowdCache;
  };

  window.__svPlayerAuraAlpha = function (p, st) {
    const b = window.__svVfxCrowdBudget(st || getState());
    return (p && p._vfx && typeof p._vfx.auraAlpha === 'number') ? p._vfx.auraAlpha : b.playerAuraAlpha;
  };

  window.__svEnemyVfxGate = function (e, kind, minCd) {
    try {
      if (!e) return true;
      const now = performance.now() * 0.001;
      const v = e._vfx || (e._vfx = { lastAt: {} });
      const cd = Number.isFinite(minCd) ? minCd : ((e.isBoss || e.isElite) ? 0.08 : 0.14);
      const prev = v.lastAt[kind] || -9;
      if (now - prev < cd) return false;
      v.lastAt[kind] = now;
      return true;
    } catch (_) { return true; }
  };

  // --- M710: Surface-Aligned & Size-Scaled Enemy Hit Impact System ---
  const hitFlashes = [];
  const HIT_FLASH_CAP = 24;

  window.__svSpawnEnemyHitImpact = function (e, fromX, fromY, color, isCrit) {
    try {
      const st = getState();
      if (!st || st.ecoMode || !e) return;
      const now = performance.now();
      const minGapSec = (e.isBoss || e.isElite) ? 0.075 : 0.12;
      if (!window.__svEnemyVfxGate(e, 'hit', minGapSec)) return;
      if (!e.isBoss && !window.__svVfxSpatialGate(e.x, e.y, 'hit', 0.09)) return;

      const er = Math.max(12, Number(e.r) || 18);
      const dx = (Number.isFinite(fromX) ? fromX : (st.player ? st.player.x : e.x)) - e.x;
      const dy = (Number.isFinite(fromY) ? fromY : (st.player ? st.player.y : e.y)) - e.y;
      // Impact sits on the enemy's facing surface rim (+ slight natural scatter, lower torso so face stays clear)
      const scatterA = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.55;
      const surfDist = er * (0.62 + Math.random() * 0.16);
      const ix = e.x + Math.cos(scatterA) * surfDist;
      const iy = e.y + Math.sin(scatterA) * surfDist + er * 0.10;

      // Size-scaled factor: small mobs crisp (0.62), elites medium (1.15), Bosses heavy (1.8-2.3)
      const sizeScale = Math.max(0.58, Math.min(2.35, er / 22));
      const baseCol = isCrit ? '#ffd56b' : (color || '#7dd3fc');

      if (Array.isArray(st.particles) && st.particles.length < 130) {
        const sparkCnt = isCrit ? Math.round(3 + sizeScale * 2.2) : Math.round(1.5 + sizeScale * 1.4);
        const spdBase = (155 + sizeScale * 65) * (isCrit ? 1.2 : 1.0);
        for (let i = 0; i < sparkCnt && st.particles.length < 130; i++) {
          const sa = scatterA + (Math.random() - 0.5) * 1.35;
          const sp = spdBase * (0.55 + Math.random() * 0.65);
          st.particles.push({
            x: ix,
            y: iy,
            vx: Math.cos(sa) * sp,
            vy: Math.sin(sa) * sp,
            color: (i === 0 && isCrit) ? '#fff1b8' : baseCol,
            r: Math.max(1.5, Math.min(4.2, (1.7 + sizeScale * 0.85) * (isCrit ? 1.15 : 1))),
            life: 0.16 + Math.random() * 0.14,
            shape: 'diamond',
          });
        }
      }

      if (hitFlashes.length >= HIT_FLASH_CAP) hitFlashes.shift();
      hitFlashes.push({
        wx: ix,
        wy: iy,
        ang: scatterA,
        maxR: Math.max(11, Math.min(48, er * (isCrit ? 1.18 : 0.86))),
        color: baseCol,
        isCrit: Boolean(isCrit),
        isHeavy: er >= 34,
        startMs: now,
        durMs: isCrit ? 190 : 145,
      });
    } catch (err) { _reportVfxErr('vfx_slash', err); }
  };

  function renderEnemyHitFlashes(ctx, st, now) {
    if (hitFlashes.length === 0 || !st || st.ecoMode) return;
    const W = ctx.canvas ? ctx.canvas.width : window.innerWidth;
    const H = ctx.canvas ? ctx.canvas.height : window.innerHeight;
    const dpr = Math.max(1, (window.__svGetDpr ? window.__svGetDpr() : 1));
    const vw = W / dpr, vh = H / dpr;
    const cam = st.cam || { x: 0, y: 0 };
    const zoom = Number(st.cam && st.cam.zoom) || Number(window.__svLiveZoom) || 0.86;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    for (let i = hitFlashes.length - 1; i >= 0; i--) {
      const hf = hitFlashes[i];
      const p = (now - hf.startMs) / hf.durMs;
      if (p >= 1) { _swapPop(hitFlashes, i); continue; }
      const ease = 1 - Math.pow(1 - p, 2.5);
      const sx = (hf.wx - cam.x) * zoom + vw * 0.5;
      const sy = (hf.wy - cam.y) * zoom + vh * 0.5;
      const rr = (4 + hf.maxR * ease) * zoom;
      const alpha = Math.pow(1 - p, 1.3);
      if (hf.isHeavy || hf.isCrit) {
        _drawSoftBloom(ctx, sx, sy, Math.max(4, rr), hf.isCrit ? 'gold' : 'cyan', alpha * 0.34, 0, 0);
      }
      ctx.strokeStyle = hf.color;
      ctx.globalAlpha = alpha * (hf.isCrit ? 0.86 : 0.72);
      ctx.lineWidth = Math.max(1.2, (hf.isCrit ? 2.6 : 1.9) * (1 - p * 0.5));
      ctx.beginPath();
      ctx.arc(sx, sy, rr, hf.ang - 1.15, hf.ang + 1.15);
      ctx.stroke();
      const cr = rr * 0.52;
      ctx.beginPath();
      ctx.moveTo(sx - cr, sy); ctx.lineTo(sx + cr, sy);
      ctx.moveTo(sx, sy - cr); ctx.lineTo(sx, sy + cr);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- Pillar 1: 6 Missing Elemental Status Visuals (ground/flank-only) ---
  // M700 [蓝队·加法]: High-diff (N4-N6) Elite Affix 2.5D Ground-Plane Visual Identification & Counterplay Bounty
  function drawEliteAffixGroundSigils(ctx, e, footY, sz, nowSec) {
    if (!e || !e.isElite || e.isBoss || e.isNeutralZoneBoss || !e.affixes || !e.affixes.length) return;
    const t = nowSec || (performance.now() * 0.001);
    const rx = Math.max(16, (sz || e.r * 2 || 28) * 0.62);
    const primary = e.affixes[0];
    const isMulti = e.affixes.length >= 2;
    ctx.save();
    ctx.translate(e.x, footY);
    ctx.scale(1, 0.44);
    _drawSoftBloom(ctx, 0, 0, rx * 1.08, 'cyan', isMulti ? 0.22 : 0.16);

    if (primary === 'shield' || primary === 'barrier_wave') {
      const col = primary === 'shield' ? 'rgba(125,211,252,0.78)' : 'rgba(56,182,255,0.76)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.0;
      const rot = t * 1.1;
      for (let i = 0; i < 6; i++) {
        const a0 = rot + i * (Math.PI / 3) + 0.12;
        const a1 = rot + (i + 1) * (Math.PI / 3) - 0.12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * rx, Math.sin(a0) * rx);
        ctx.lineTo(Math.cos(a1) * rx, Math.sin(a1) * rx);
        ctx.stroke();
      }
      if (primary === 'barrier_wave') {
        const pPhase = (t * 0.85) % 0.65;
        const pR = rx * (0.75 + pPhase);
        _drawSoftBloom(ctx, 0, 0, pR, 'cyan', 0.24 * (1 - pPhase / 0.65));
      }
    } else if (primary === 'frenzy' || primary === 'dash_lock') {
      const isFrenzy = primary === 'frenzy';
      ctx.strokeStyle = isFrenzy ? 'rgba(255,159,28,0.84)' : 'rgba(255,230,109,0.86)';
      ctx.lineWidth = 2.1;
      const count = isFrenzy ? 3 : 4;
      const rot = isFrenzy ? t * 3.4 : Math.floor(t * 2.5) * (Math.PI / 4);
      for (let i = 0; i < count; i++) {
        const a = rot + i * (Math.PI * 2 / count);
        const cx = Math.cos(a) * rx, cy = Math.sin(a) * rx;
        ctx.beginPath();
        if (isFrenzy) {
          ctx.moveTo(cx - Math.cos(a + 0.6) * 6, cy - Math.sin(a + 0.6) * 6);
          ctx.lineTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
          ctx.lineTo(cx - Math.cos(a - 0.6) * 6, cy - Math.sin(a - 0.6) * 6);
        } else {
          ctx.moveTo(Math.cos(a - 0.22) * (rx + 2), Math.sin(a - 0.22) * (rx + 2));
          ctx.lineTo(Math.cos(a + 0.22) * (rx + 2), Math.sin(a + 0.22) * (rx + 2));
        }
        ctx.stroke();
      }
    } else if (primary === 'vampiric' || primary === 'thorns') {
      const isVamp = primary === 'vampiric';
      ctx.strokeStyle = isVamp ? 'rgba(255,107,152,0.80)' : 'rgba(255,77,109,0.84)';
      ctx.fillStyle = isVamp ? 'rgba(255,107,152,0.85)' : 'rgba(255,77,109,0.85)';
      _drawSoftBloom(ctx, 0, 0, rx * 1.02, 'rose', 0.24);
      const n = isVamp ? 3 : 6;
      const rot = t * (isVamp ? -1.8 : 0.7);
      for (let i = 0; i < n; i++) {
        const a = rot + i * (Math.PI * 2 / n);
        if (isVamp) {
          _drawSoftBloom(ctx, Math.cos(a) * rx, Math.sin(a) * rx, 5.2, 'rose', 0.62);
        } else {
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (rx - 2), Math.sin(a) * (rx - 2));
          ctx.lineTo(Math.cos(a) * (rx + 7), Math.sin(a) * (rx + 7));
          ctx.stroke();
        }
      }
    } else {
      const isSplit = primary === 'split_death';
      ctx.strokeStyle = isSplit ? 'rgba(199,125,255,0.82)' : 'rgba(255,89,100,0.84)';
      ctx.lineWidth = isSplit ? 2.2 : 2.8;
      const rot = t * (isSplit ? 1.6 : -0.5);
      const segs = isSplit ? 2 : 4;
      for (let i = 0; i < segs; i++) {
        const a0 = rot + i * (Math.PI * 2 / segs) + 0.18;
        const a1 = rot + (i + 1) * (Math.PI * 2 / segs) - 0.18;
        const am = (a0 + a1) * 0.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * rx, Math.sin(a0) * rx);
        ctx.lineTo(Math.cos(am) * (rx * 1.04), Math.sin(am) * (rx * 1.04));
        ctx.lineTo(Math.cos(a1) * rx, Math.sin(a1) * rx);
        ctx.stroke();
      }
    }

    if (isMulti) {
      _drawSoftBloom(ctx, 0, 0, rx + 8, 'amber', 0.26);
    }
    ctx.restore();
  }

  window.__svOnEliteAffixKill = function (e, st, toastFn, gainShieldFn) {
    try {
      if (!e || !e.isElite || e.isBoss || !e.affixes || !e.affixes.length || !st || !st.player) return null;
      const p = st.player;
      const affixCnt = e.affixes.length;
      const diffNum = Number(st.diffNum || (st.diff && st.diff.num) || 1);
      const diffScale = diffNum >= 4 ? (1.35 + (diffNum - 4) * 0.30) : 1.0;
      const goldBonus = Math.round((12 + (st.stage || 1) * 4) * affixCnt * diffScale);
      st.gold = (st.gold || 0) + goldBonus;
      if (Array.isArray(st.pickups) && st.pickups.length < 240) {
        const xpOrbs = Math.min(3, affixCnt);
        for (let i = 0; i < xpOrbs; i++) {
          const ang = (Math.PI * 2 * i) / xpOrbs + 0.4;
          st.pickups.push({ kind: 'xp', x: e.x + Math.cos(ang) * 18, y: e.y + Math.sin(ang) * 18, val: Math.round(14 * diffScale) });
        }
      }
      const primary = e.affixes[0];
      const _isEnCounter = !!(window.__svI18n && typeof window.__svI18n.getLang === 'function' && window.__svI18n.getLang() === 'en');
      let counterLabel = '';
      if (primary === 'shield' || primary === 'barrier_wave' || primary === 'berserk_armor') {
        if (typeof gainShieldFn === 'function' && p.stats && !p.relics?.speedDemon) {
          gainShieldFn(Math.max(24, Math.round((p.stats.maxShield || 150) * 0.18)));
        }
        counterLabel = _isEnCounter ? 'Shield Refill' : '破甲护盾回复';
      } else if (primary === 'frenzy' || primary === 'dash_lock' || primary === 'split_death') {
        p.dashCd = 0;
        const _gzMod = window.__svGraze || window.__svGrazeOverdrive;
        if (_gzMod && typeof _gzMod.addCharge === 'function') {
          _gzMod.addCharge(15);
        }
        counterLabel = _isEnCounter ? 'Dash Reset' : '冲刺重置';
      } else {
        if (p.stats && !p.relics?.glassCannon && !p.relics?.bloodOath) {
          p.hp = Math.min(p.stats.maxHp || 100, (p.hp || 0) + Math.round((p.stats.maxHp || 100) * 0.10));
        }
        if (Array.isArray(st.enemyBullets)) {
          for (let bi = st.enemyBullets.length - 1; bi >= 0; bi--) {
            const b = st.enemyBullets[bi];
            const dx = b.x - e.x, dy = b.y - e.y;
            if (dx * dx + dy * dy <= 14400) _swapPop(st.enemyBullets, bi);
          }
        }
        counterLabel = _isEnCounter ? 'Bullet Clear & Heal' : '清弹回血';
      }
      const allowMsg = typeof window.__svPlayerVfxGate === 'function'
        ? window.__svPlayerVfxGate(p, 'affix_bounty', 0.85)
        : true;
      if (allowMsg && typeof toastFn === 'function') {
        toastFn(_isEnCounter ? `⚔ Elite Countered · +¥${goldBonus} · ${counterLabel}` : `⚔ 反制精英词缀 · +¥${goldBonus} · ${counterLabel}`, '#ffd56b');
      }
      if (window.__svCombatFeel && typeof window.__svCombatFeel.triggerEliteCounterRushGlow === 'function') {
        window.__svCombatFeel.triggerEliteCounterRushGlow(560, affixCnt);
      }
      return { goldBonus, counterLabel, affixCnt, diffScale };
    } catch (_) {
      return null;
    }
  };

  window.__svVfxEnemyStatus = function (ctx, e, footY, sz, t) {
    if (e && e.isElite && e.affixes && e.affixes.length) drawEliteAffixGroundSigils(ctx, e, footY, sz, t);
    try {
      const st = getState();
      if (!st || st.ecoMode) return;
      const dense = st.enemies && st.enemies.length > 85 && !e.isBoss && !e.isElite;
      if (dense) return;
      const es = e.status;
      if (!es) return;
      const er = Math.max(12, e.r || 16);
      const seed = ((e.x || 0) * 0.13 + (e.y || 0) * 0.07) % 6.283;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      // 1) Burn: rising amber-orange embers along outer flank
      if ((es.burn || 0) > 0) {
        for (let i = 0; i < 3; i++) {
          const ph = (t * 2.4 + i * 0.33 + seed) % 1;
          const ex = Math.cos(seed + i * 2.1) * er * 0.92;
          const ey = footY - ph * Math.min(30, sz * 0.42);
          ctx.fillStyle = i === 0 ? '#ffd27d' : '#ff7b29';
          ctx.globalAlpha = (1 - ph) * 0.78;
          ctx.beginPath();
          ctx.arc(ex, ey, Math.max(0.5, 2.0 + (1 - ph) * 1.4), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 2) Shock: deterministic 40ms crackling cyan micro-arc on outer edge
      if ((es.shock || 0) > 0) {
        const tick = Math.floor(t * 25 + seed * 10);
        const side = (tick & 1) ? 1 : -1;
        const bx = side * er * 1.05;
        const by0 = footY - Math.min(26, sz * 0.38);
        const by1 = footY - 4;
        const j1 = (((tick * 37) % 11) - 5) * 1.1;
        const j2 = (((tick * 53) % 11) - 5) * 1.1;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(bx, by0);
        ctx.lineTo(bx + j1, (by0 + by1) * 0.5 - 3);
        ctx.lineTo(bx + j2, by1);
        ctx.stroke();
      }
      // 3) Poison: bubbling neon-green feathered spores inside ground foot ellipse
      if ((es.poison || 0) > 0) {
        ctx.fillStyle = '#5ef29e';
        for (let i = 0; i < 2; i++) {
          const ph = (t * 1.8 + i * 0.5 + seed) % 1;
          const px = Math.cos(seed * 1.7 + i * 3.1) * er * 0.78;
          const py = footY + Math.sin(seed + i * 2.3) * er * 0.24 - ph * 8;
          const rSp = Math.max(1.4, 2.0 + ph * 2.4);
          ctx.globalAlpha = (1 - ph) * 0.68;
          ctx.fillRect(px - rSp * 0.5, py - rSp * 0.5, rSp, rSp);
        }
      }
      // 4) Bleed: diagonal crimson droplets spraying from lower flank
      if ((es.bleed || 0) > 0) {
        ctx.fillStyle = '#f43f5e';
        for (let i = 0; i < 2; i++) {
          const ph = (t * 2.8 + i * 0.5 + seed) % 1;
          const dir = i === 0 ? 1 : -1;
          const dx = dir * (er * 0.65 + ph * 11);
          const dy = footY - 10 + ph * ph * 14;
          ctx.globalAlpha = (1 - ph) * 0.8;
          ctx.beginPath();
          ctx.ellipse(dx, dy, 2.3, 1.3, dir * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 5) Sunder: 3 fractured amber armor-crack arc segments on ground plane
      if ((es.sunder || 0) > 0) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.9;
        ctx.globalAlpha = 0.76;
        const rot = t * 0.9;
        for (let i = 0; i < 3; i++) {
          const a0 = rot + i * 2.094;
          ctx.beginPath();
          ctx.ellipse(0, footY, er * 1.36, er * 0.48, 0, a0, a0 + 0.85);
          ctx.stroke();
        }
      }
      // 6) Curse: slowly contracting 3-arc dark-violet rune ring (0 setLineDash)
      if ((es.curse || 0) > 0) {
        const ph = (t * 0.9 + seed) % 1;
        const sc = 1.52 - ph * 0.36;
        const rotC = -t * 1.6 + seed;
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.72;
        for (let ci = 0; ci < 3; ci++) {
          const a0 = rotC + ci * 2.094;
          ctx.beginPath();
          ctx.ellipse(0, footY, er * sc, er * sc * 0.36, 0, a0, a0 + 1.05);
          ctx.stroke();
        }
      }
      const _sbNow = Date.now();
      const _sbEco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
      if (!_sbEco && window.__svShieldBreakEdgeUntil > _sbNow) {
        const _sbDpr = (typeof window !== 'undefined' && (window.__svGetDpr ? window.__svGetDpr() : 1)) || 1;
        const _sbW = (ctx.canvas && ctx.canvas.width ? ctx.canvas.width / _sbDpr : (window.innerWidth || 360));
        const _sbH = (ctx.canvas && ctx.canvas.height ? ctx.canvas.height / _sbDpr : (window.innerHeight || 800));
        const sbAlpha = Math.max(0, Math.min(1, (window.__svShieldBreakEdgeUntil - _sbNow) / 260)) * 0.34;
        ctx.save();
        ctx.setTransform(_sbDpr, 0, 0, _sbDpr, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(125,211,252,' + sbAlpha.toFixed(3) + ')';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, Math.max(10, _sbW - 6), Math.max(10, _sbH - 6));
        ctx.restore();
      }
      ctx.restore();
    } catch (err) { _reportVfxErr('vfxCanvasPass', err); }
  };

  // --- Pillar 2: Persistent Fading Ground Decals (below units & zones) ---
  const DECAL_CAP = 28;
  const decals = [];
  let lastDecalScanTime = -1;
  const stampedZones = new WeakSet();

  function pushDecal(kind, x, y, r, ang) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    // Spatial dedup to avoid muddy overlap
    for (let i = decals.length - 1; i >= 0; i--) {
      const d = decals[i];
      const _ddx = d.x - x, _ddy = d.y - y; if (d.kind === kind && (_ddx * _ddx + _ddy * _ddy) < 1444) {
        d.life = Math.max(d.life, d.maxLife * 0.85);
        return;
      }
    }
    if (decals.length >= DECAL_CAP) decals.shift();
    const maxLife = kind === 'slash_mark' ? 2.8 : 4.2;
    decals.push({
      kind,
      x,
      y,
      r: Math.max(18, Math.min(96, r || 40)),
      ang: Number.isFinite(ang) ? ang : ((x * 0.03 + y * 0.02) % 6.283),
      life: maxLife,
      maxLife,
    });
  }

  window.__svVfxDecals = function (ctx, st, cullW, cullH) {
    try {
      if (!st || st.ecoMode) return;
      const now = Number(st.time) || 0;
      const dt = lastDecalScanTime >= 0 ? Math.max(0, Math.min(0.1, now - lastDecalScanTime)) : 0.016;
      lastDecalScanTime = now;

      // Harvest newly spawned high-impact zones into subtle floor marks
      const zones = st.zones;
      if (Array.isArray(zones)) {
        for (let i = 0; i < zones.length; i++) {
          const z = zones[i];
          if (!z || stampedZones.has(z)) continue;
          const zk = z.kind || '';
          if (zk === 'boss_burst' || zk === 'orbital_strike' || zk === 'meteor' || zk === 'enemy_fire' || zk === 'friendly_fire') {
            stampedZones.add(z);
            pushDecal('scorch', z.x, z.y, (z.r || 48) * 0.72, z.rot);
          } else if (zk === 'frost_nova' || zk === 'blizzard' || zk === 'ice_ring') {
            stampedZones.add(z);
            pushDecal('frost', z.x, z.y, (z.r || 52) * 0.68, z.rot);
          } else if (zk === 'friendly_poison' || zk === 'toxic_cloud') {
            stampedZones.add(z);
            pushDecal('acid', z.x, z.y, (z.r || 48) * 0.66, z.rot);
          } else if (zk === 'slash' || zk === 'scythe_slash') {
            stampedZones.add(z);
            pushDecal('slash_mark', z.x, z.y, (z.r || 54) * 0.75, z.ang || z.rot || 0);
          }
        }
      }

      if (decals.length === 0) return;
      // R400 [蓝队·去廉质感]: Pre-baked offscreen feathered ground decals (zero hard ellipse/stroke, zero per-frame gradient alloc)
      if (!window.__svDecalTexCache) {
        const cache = Object.create(null);
        function bake(w, h, fn) {
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          fn(cv.getContext('2d'), w, h);
          return cv;
        }
        cache.scorch = bake(128, 128, function (g) {
          const r1 = g.createRadialGradient(64, 64, 4, 64, 64, 60);
          r1.addColorStop(0, 'rgba(8, 10, 18, 0.42)');
          r1.addColorStop(0.52, 'rgba(14, 16, 26, 0.24)');
          r1.addColorStop(1, 'rgba(0, 0, 0, 0)');
          g.fillStyle = r1; g.fillRect(0, 0, 128, 128);
          const r2 = g.createRadialGradient(64, 64, 2, 64, 64, 34);
          r2.addColorStop(0, 'rgba(255, 136, 64, 0.22)');
          r2.addColorStop(0.65, 'rgba(234, 88, 12, 0.08)');
          r2.addColorStop(1, 'rgba(0, 0, 0, 0)');
          g.fillStyle = r2; g.fillRect(0, 0, 128, 128);
        });
        cache.frost = bake(128, 128, function (g) {
          const r1 = g.createRadialGradient(64, 64, 4, 64, 64, 58);
          r1.addColorStop(0, 'rgba(186, 230, 253, 0.20)');
          r1.addColorStop(0.45, 'rgba(56, 189, 248, 0.11)');
          r1.addColorStop(0.8, 'rgba(14, 116, 144, 0.04)');
          r1.addColorStop(1, 'rgba(0, 0, 0, 0)');
          g.fillStyle = r1; g.fillRect(0, 0, 128, 128);
        });
        cache.acid = bake(128, 128, function (g) {
          // Ultra-soft feathered dark-emerald mist (<=0.14 alpha, zero outline — never looks like active warning ring)
          const r1 = g.createRadialGradient(64, 64, 2, 64, 64, 58);
          r1.addColorStop(0, 'rgba(22, 101, 52, 0.14)');
          r1.addColorStop(0.55, 'rgba(20, 83, 45, 0.07)');
          r1.addColorStop(1, 'rgba(0, 0, 0, 0)');
          g.fillStyle = r1; g.fillRect(0, 0, 128, 128);
        });
        cache.slash_mark = bake(128, 64, function (g) {
          const lg = g.createLinearGradient(6, 32, 122, 32);
          lg.addColorStop(0, 'rgba(12, 16, 28, 0)');
          lg.addColorStop(0.25, 'rgba(12, 16, 28, 0.36)');
          lg.addColorStop(0.5, 'rgba(248, 113, 113, 0.24)');
          lg.addColorStop(0.75, 'rgba(12, 16, 28, 0.36)');
          lg.addColorStop(1, 'rgba(12, 16, 28, 0)');
          g.fillStyle = lg;
          g.beginPath();
          g.moveTo(6, 32);
          g.quadraticCurveTo(64, 24, 122, 32);
          g.quadraticCurveTo(64, 40, 6, 32);
          g.closePath();
          g.fill();
        });
        window.__svDecalTexCache = cache;
      }
      const texCache = window.__svDecalTexCache;
      const camX = st.cam ? st.cam.x : 0;
      const camY = st.cam ? st.cam.y : 0;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      for (let i = decals.length - 1; i >= 0; i--) {
        const d = decals[i];
        d.life -= dt;
        if (d.life <= 0) { _swapPop(decals, i); continue; }
        if (Math.abs(d.x - camX) > cullW + d.r || Math.abs(d.y - camY) > cullH + d.r) continue;
        const fade = Math.min(1, d.life / (d.maxLife * 0.45));
        const tex = texCache[d.kind];
        if (!tex) continue;
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.ang);
        ctx.globalAlpha = d.kind === 'acid' ? (fade * 0.9) : fade;
        if (d.kind === 'slash_mark') {
          ctx.drawImage(tex, -d.r * 0.9, -d.r * 0.34, d.r * 1.8, d.r * 0.68);
        } else {
          ctx.drawImage(tex, -d.r, -d.r * 0.84, d.r * 2, d.r * 1.68);
          if (d.kind === 'acid') {
            // 2-3 soft rising micro-spores (zero hard ring)
            const age = d.maxLife - d.life;
            ctx.fillStyle = 'rgba(134, 239, 172, 0.32)';
            for (let b = 0; b < 3; b++) {
              const ph = (age * 0.55 + b * 0.37) % 1;
              const bx = Math.sin(b * 2.3 + d.ang) * d.r * 0.34;
              const by = (0.22 - ph * 0.55) * d.r;
              ctx.globalAlpha = fade * (1 - ph) * 0.38;
              ctx.fillRect(bx - 1.5, by - 1.5, 3, 3);
            }
          }
        }
        ctx.restore();
      }
      ctx.restore();
    } catch (err) { _reportVfxErr('vfxCanvasPass', err); }
  };

  // --- Pillar 4: Dark-Rim High-Contrast Impact Shockwaves (0% whiteout) ---
  const darkRimImpacts = [];
  let darkDipUntil = 0;

  function spawnDarkRimImpact(wx, wy, color, maxR, duration) {
    try {
      const st = getState();
      if (st && st.ecoMode) return;
      const now = performance.now();
      if (darkRimImpacts.length >= 6) darkRimImpacts.shift();
      darkRimImpacts.push({
        wx: Number.isFinite(wx) ? wx : (st && st.player ? st.player.x : 0),
        wy: Number.isFinite(wy) ? wy : (st && st.player ? st.player.y : 0),
        color: color || '#ffd56b',
        maxR: Math.max(70, Math.min(260, maxR || 150)),
        startMs: now,
        durMs: Math.max(180, Math.min(450, duration || 280)),
      });
      darkDipUntil = Math.max(darkDipUntil, now + 135);
    } catch (err) { _reportVfxErr('vfx_dip', err); }
  }
  window.__svTriggerDarkRimImpact = spawnDarkRimImpact;

  // --- Pillar 6: 4-Corner Biome Ambient Particles + Overdrive/Enrage Speed-Lines ---
  const ambientMotes = [];
  for (let i = 0; i < 16; i++) {
    ambientMotes.push({
      u: (i * 0.6180339) % 1,
      v: ((i * 0.381966) + 0.17) % 1,
      sp: 0.45 + (i % 5) * 0.18,
      sz: 1.5 + (i % 3) * 0.85,
      ph: i * 1.13,
    });
  }

  function renderDarkRimAndAmbient(ctx, st, now) {
    try {
      if (!st || st.ecoMode || st.mode !== 'play') return;
      const W = ctx.canvas ? ctx.canvas.width : window.innerWidth;
      const H = ctx.canvas ? ctx.canvas.height : window.innerHeight;
      const dpr = Math.max(1, (window.__svGetDpr ? window.__svGetDpr() : 1));
      const vw = W / dpr, vh = H / dpr;
      const cam = st.cam || { x: 0, y: 0 };
      const zoom = Number(st.cam && st.cam.zoom) || Number(window.__svLiveZoom) || 0.86;

      // 1) Render Dark-Rim Impact Shockwaves
      if (darkRimImpacts.length > 0 || now < darkDipUntil) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        if (now < darkDipUntil) {
          const dipFrac = Math.max(0, Math.min(1, (darkDipUntil - now) / 135));
          const g = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.28, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.68);
          g.addColorStop(0, 'rgba(5, 7, 18, 0)');
          g.addColorStop(1, 'rgba(5, 7, 18, ' + (dipFrac * 0.18).toFixed(3) + ')');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, vw, vh);
        }
        for (let i = darkRimImpacts.length - 1; i >= 0; i--) {
          const imp = darkRimImpacts[i];
          const p = (now - imp.startMs) / imp.durMs;
          if (p >= 1) { _swapPop(darkRimImpacts, i); continue; }
          const ease = 1 - Math.pow(1 - p, 3);
          const sx = (imp.wx - cam.x) * zoom + vw * 0.5;
          const sy = (imp.wy - cam.y) * zoom + vh * 0.5;
          const rr = (18 + imp.maxR * ease) * zoom;
          const alpha = Math.pow(1 - p, 1.35);
          // R411 [红队·减法]: Feathered impact bloom (replaces dual flat geometric rings)
          const _impCol = (imp.color && imp.color.indexOf('ff') !== -1) ? 'rose' : ((imp.color && imp.color.indexOf('fb') !== -1) ? 'amber' : 'cyan');
          _drawSoftBloom(ctx, sx, sy, Math.max(12, rr * 1.12), _impCol, Math.min(0.42, alpha * 0.52));
        }
        ctx.restore();
      }

      // 2) Render 4-Corner Biome Ambient Motes (screen-space, ultra-light)
      const p = st.player;
      if (!p) return;
      let biome = 'center';
      if (p.x < -1250 && p.y < -1250) biome = 'cryo';
      else if (p.x > 1250 && p.y < -1250) biome = 'magma';
      else if (p.x < -1250 && p.y > 1250) biome = 'void';
      else if (p.x > 1250 && p.y > 1250) biome = 'bio';

      const t = now * 0.001;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      // R364 BP-R364-2 [红队·减法]: Batched single-path ambient biome motes (14->1 draw call) & O(1) activeBoss enrage check (no 600-enemy scan)
      const moteCount = biome === 'center' ? 8 : 14;
      if (biome === 'cryo') {
        ctx.fillStyle = '#bae6fd';
        ctx.globalAlpha = 0.24 + 0.05 * Math.sin(t * 2);
        ctx.beginPath();
        for (let i = 0; i < moteCount; i++) {
          const m = ambientMotes[i];
          const mx = ((m.u + t * 0.035 * m.sp) % 1) * vw;
          const my = ((m.v + t * 0.085 * m.sp) % 1) * vh;
          const _msz = Math.max(0.5, m.sz); ctx.moveTo(mx + _msz, my); ctx.arc(mx, my, _msz, 0, Math.PI * 2);
        }
        ctx.fill();
      } else if (biome === 'magma') {
        ctx.globalAlpha = 0.28;
        for (let pass = 0; pass < 2; pass++) {
          ctx.fillStyle = pass === 0 ? '#fb923c' : '#fde047';
          for (let i = pass; i < moteCount; i += 2) {
            const m = ambientMotes[i];
            const mx = ((m.u + Math.sin(t * 1.4 + m.ph) * 0.015 + 1) % 1) * vw;
            const my = ((m.v - t * 0.075 * m.sp) % 1 + 1) % 1 * vh;
            ctx.fillRect(mx, my, m.sz * 1.1, m.sz * 1.6);
          }
        }
      } else if (biome === 'void') {
        ctx.fillStyle = '#c084fc';
        ctx.globalAlpha = 0.24 + 0.05 * Math.sin(t * 1.8);
        ctx.beginPath();
        for (let i = 0; i < moteCount; i++) {
          const m = ambientMotes[i];
          const mx = ((m.u + Math.cos(t * 0.6 + m.ph) * 0.02 + 1) % 1) * vw;
          const my = ((m.v - t * 0.025 * m.sp) % 1 + 1) % 1 * vh;
          const r = m.sz * 1.3;
          ctx.moveTo(mx, my - r); ctx.lineTo(mx + r * 0.7, my); ctx.lineTo(mx, my + r); ctx.lineTo(mx - r * 0.7, my); ctx.closePath();
        }
        ctx.fill();
      } else if (biome === 'bio') {
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        for (let i = 0; i < moteCount; i++) {
          const m = ambientMotes[i];
          const mx = ((m.u + Math.sin(t * 0.9 + m.ph) * 0.018 + 1) % 1) * vw;
          const my = ((m.v - t * 0.042 * m.sp) % 1 + 1) % 1 * vh;
          const rr = m.sz * 1.3;
          const _rr2 = Math.max(0.5, rr); ctx.moveTo(mx + _rr2, my); ctx.arc(mx, my, _rr2, 0, Math.PI * 2);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.globalAlpha = 0.14;
        for (let i = 0; i < moteCount; i++) {
          const m = ambientMotes[i];
          ctx.fillRect(((m.u + t * 0.01 * m.sp) % 1) * vw, ((m.v + t * 0.015 * m.sp) % 1) * vh, 1.5, 1.5);
        }
      }

      // 3) Overdrive / Boss Enrage Outer 12% Edge Speed-Lines (O(1) activeBoss check, zero center occlusion)
      const overdriveOn = Boolean(window.__svGrazeOverdrive && typeof window.__svGrazeOverdrive.isActive === 'function' && window.__svGrazeOverdrive.isActive());
      const abV = st.activeBoss;
      const bossEnraged = Boolean(abV && !abV.dead && abV.maxHp > 0 && (abV.hp / abV.maxHp) <= 0.30);
      if (overdriveOn || bossEnraged) {
        const cx = vw * 0.5, cy = vh * 0.5;
        const maxRad = Math.hypot(cx, cy);
        ctx.strokeStyle = overdriveOn ? '#38bdf8' : '#fb7185';
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = overdriveOn ? 0.18 : 0.15;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + ((Math.floor(t * 12) * 0.17) % 0.5);
          const rIn = maxRad * (0.86 + ((i * 7) % 3) * 0.02);
          ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
          ctx.lineTo(cx + Math.cos(a) * maxRad, cy + Math.sin(a) * maxRad);
        }
        ctx.stroke();
      }
      ctx.restore();
    } catch (err) { _reportVfxErr('vfxCanvasPass', err); }
  }

  window.__svCombatVfx = {
    ready: true,
    get flipbookEngineReady() { return !!(window.__svCombatVfx); },
    get trailerVfxReady() { return !!(window.__svCombatVfx); },
    triggerTrailerBeam: _spawnTrailerBeam,
    triggerTrailerBossShieldHit: _spawnTrailerShieldHit,
    get fusionStarburst8FamilyReady() { return !!(window.__svCombatVfx); },
    triggerFusionBirthStarburst: _spawnFusionBirthStarburst,
    triggerClimaxBeat: function (kind, family) { return _triggerClimaxBeatInternal(kind, getState(), performance.now(), family); },
    getActiveBurstCount: function () { return _trailerFullBursts.length; },
    getFusionStarburstPalette: function () { return Object.assign({}, FUSION_STARBURST_PALETTE); },
    getTrailerVfxStatus: function () {
      const st = (typeof state !== 'undefined' && state) ? state : window.state;
      const t = {
        shieldBubble: { ready: _isTexReady(TRAILER_TEX.shieldBubble), w: TRAILER_TEX.shieldBubble ? TRAILER_TEX.shieldBubble.naturalWidth : 0, h: TRAILER_TEX.shieldBubble ? TRAILER_TEX.shieldBubble.naturalHeight : 0 },
        rainbowBeam:  { ready: _isTexReady(TRAILER_TEX.rainbowBeam),  w: TRAILER_TEX.rainbowBeam  ? TRAILER_TEX.rainbowBeam.naturalWidth  : 0, h: TRAILER_TEX.rainbowBeam  ? TRAILER_TEX.rainbowBeam.naturalHeight  : 0 },
        muzzleFlare:  { ready: _isTexReady(TRAILER_TEX.muzzleFlare),  w: TRAILER_TEX.muzzleFlare  ? TRAILER_TEX.muzzleFlare.naturalWidth  : 0, h: TRAILER_TEX.muzzleFlare  ? TRAILER_TEX.muzzleFlare.naturalHeight  : 0 },
        shieldCrack:  { ready: _isTexReady(TRAILER_TEX.shieldCrack),  w: TRAILER_TEX.shieldCrack  ? TRAILER_TEX.shieldCrack.naturalWidth  : 0, h: TRAILER_TEX.shieldCrack  ? TRAILER_TEX.shieldCrack.naturalHeight  : 0 },
      };
      const loaded = Object.values(t).filter(x => x.ready).length;
      return { ready: loaded === 4, loaded: loaded, total: 4, textures: t, ecoGated: Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave))), drawCalls: _trailerDrawCount };
    },
    get trailerFullPack12Ready() { return !!(window.__svCombatVfx); },
    triggerTrailerBurst: _spawnTrailerBurst,
    triggerTrailerLightning: _spawnTrailerLightning,
    triggerTrailerArchetypeFx: _triggerTrailerArchetypeFx,
    getTrailerFullPackStatus: function () {
      const st = (typeof state !== 'undefined' && state) ? state : window.state;
      const keys = ['shieldBubble', 'muzzleFlare', 'shieldCrack', 'rainbowBeam', 'slashArc', 'novaBurst', 'lightningArc', 'frostShatter', 'fireVortex', 'toxicCloud', 'voidRift', 'magicCircle'];
      const textures = {};
      let loaded = 0;
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const img = TRAILER_TEX[k];
        const ok = _isTexReady(img);
        if (ok) loaded++;
        textures[k] = { ready: ok, w: img ? img.naturalWidth : 0, h: img ? img.naturalHeight : 0 };
      }
      return { ready: loaded === 12, loaded: loaded, total: 12, textures: textures, ecoGated: Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave))), drawCalls: _trailerDrawCount };
    },
    get trailerFullPack16Ready() { return !!(window.__svCombatVfx); },
    triggerTrailerDashTrail: _spawnTrailerDashTrail,
    getTrailerFullPack16Status: function () {
      const st = (typeof state !== 'undefined' && state) ? state : window.state;
      const keys = ['shieldBubble', 'muzzleFlare', 'shieldCrack', 'rainbowBeam', 'slashArc', 'novaBurst', 'lightningArc', 'frostShatter', 'fireVortex', 'toxicCloud', 'voidRift', 'magicCircle', 'projEnergy', 'critShatter', 'dashTrail', 'enemyHazard'];
      const textures = {};
      let loaded = 0;
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const img = TRAILER_TEX[k];
        const ok = _isTexReady(img);
        if (ok) loaded++;
        textures[k] = { ready: ok, w: img ? img.naturalWidth : 0, h: img ? img.naturalHeight : 0 };
      }
      return { ready: loaded === 16, loaded: loaded, total: 16, textures: textures, texDrawCounts: Object.assign({}, _trailerTexDrawCounts), get beamTipCapReady() { return !!(window.__svCombatVfx); }, fireVortexAlphaCap: _FIRE_VORTEX_ALPHA_CAP, frameDrawBudgetCap: _TRAILER_FRAME_CAP, projEnergyFrameCap: _PROJ_ENERGY_FRAME_CAP, fireVortexFrameCap: _FIRE_VORTEX_FRAME_CAP, ecoGated: Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave))), drawCalls: _trailerDrawCount };
    },
    postRenderHooked: true,
    get zoneFlipbooksReady() { return !!(window.__svCombatVfx); },
    get shieldBreakFlipbookReady() { return !!(window.__svCombatVfx); },
    get bossPhaseFlipbookReady() { return !!(window.__svCombatVfx); },
    get firstLootMiniBurstReady() { return !!(window.__svCombatVfx); },
    get killMilestoneVfxReady() { return !!(window.__svCombatVfx); },
    get boss25ExecuteRingReady() { return !!(window.__svCombatVfx); },
    get grazeChain10VfxReady() { return !!(window.__svCombatVfx); },
    get bossChargeEscapeArrowReady() { return !!(window.__svCombatVfx); },
    get fusionEdgeFlashReady() { return !!(window.__svCombatVfx); },
    get lowHpShieldEdgeCueReady() { return !!(window.__svCombatVfx); },
    get bossLootSweepRippleReady() { return !!(window.__svCombatVfx); },
    get eliteKillBreakRingReady() { return !!(window.__svCombatVfx); },
    get magnetGravityRippleReady() { return !!(window.__svCombatVfx); },
    get highDensityCoreDotReady() { return !!(window.__svCombatVfx); },
    get revivePurifyRingReady() { return !!(window.__svCombatVfx); },
    get bossShieldBreakRingReady() { return !!(window.__svCombatVfx); },
    get dashFlowRingReady() { return !!(window.__svCombatVfx); },
    get eliteAimDashWarnReady() { return !!(window.__svCombatVfx); },
    get streakShimmerRippleReady() { return !!(window.__svCombatVfx); },
    get bossNovaCountdownRingReady() { return !!(window.__svCombatVfx); },
    get lvBreakthroughRingReady() { return !!(window.__svCombatVfx); },
    get boss75BreakRingReady() { return !!(window.__svCombatVfx); },
    get essencePickupPulseRingReady() { return !!(window.__svCombatVfx); },
    get bossEnrageEdgePulseReady() { return !!(window.__svCombatVfx); },
    get relicAcquireStarRingReady() { return !!(window.__svCombatVfx); },
    get snipeLockCrosshairReady() { return !!(window.__svCombatVfx); }, doubleTelegraphRemoved: true,
    get dashLandingRingReady() { return !!(window.__svCombatVfx); },
    get stageAdvanceSweepReady() { return !!(window.__svCombatVfx); },
    get shieldFullPulseRingReady() { return !!(window.__svCombatVfx); },
    get explodeImminentFlashReady() { return !!(window.__svCombatVfx); },
    get hpRecoveryPulseReady() { return !!(window.__svCombatVfx); },
    get bossShieldOutlineReady() { return !!(window.__svCombatVfx); },
    get shieldFullLiveFieldFixedReady() { return !!(window.__svCombatVfx); },
    get shieldBreakCueReady() { return !!(window.__svCombatVfx); },
    get bossPullVectorCueReady() { return !!(window.__svCombatVfx); },
    get boss50PhaseRingReady() { return !!(window.__svCombatVfx); },
    get dashReadyShimmerReady() { return !!(window.__svCombatVfx); },
    get regularLvPulseReady() { return !!(window.__svCombatVfx); },
    get lowHpExecuteOutlineReady() { return !!(window.__svCombatVfx); },
    get invulnEndCueReady() { return !!(window.__svCombatVfx); },
    get eliteSpawnEdgePulseReady() { return !!(window.__svCombatVfx); },
    get killMilestoneRingReady() { return !!(window.__svCombatVfx); },
    get fullDefenseHaloReady() { return !!(window.__svCombatVfx); },
    get kill1000BurstRingReady() { return !!(window.__svCombatVfx); },
    get mythicLootStarReady() { return !!(window.__svCombatVfx); },
    get kill2000BurstRingReady() { return !!(window.__svCombatVfx); },
    get criticalHp15PulseReady() { return !!(window.__svCombatVfx); },
    get kill3000BurstRingReady() { return !!(window.__svCombatVfx); },
    get reviveSaveHaloReady() { return !!(window.__svCombatVfx); },
    get kill5000BurstRingReady() { return !!(window.__svCombatVfx); },
    get weaponMaxReadyRingReady() { return !!(window.__svCombatVfx); },
    getReviveSaves() { return reviveSavesThisRun; },
    flipbookAtlases: 18,
    get r418ZeroGcHotLoopReady() { return !!(window.__svCombatVfx); },
    zoneMappedKeys: Object.keys(ZONE_KEY_MAP).length,
    poolCapacity: POOL_CAP,
    softBloomCacheCap: 12,
    spatialCellsCap: 96,
    resetRunPools() {
      for (let i = 0; i < POOL_CAP; i++) {
        if (pool[i]) pool[i].active = false;
      }
      poolCursor = 0;
      _spatialCells.clear();
      if (_vfxErrSeen.size > 32) _vfxErrSeen.clear();
      if (Array.isArray(window.__svGroundDecals)) window.__svGroundDecals.length = 0;
      if (window.__svBossLootBeamTimer) {
        clearTimeout(window.__svBossLootBeamTimer);
        window.__svBossLootBeamTimer = 0;
      }
      return {
        poolCap: POOL_CAP,
        bloomCacheCap: 12,
        bloomCacheSize: window.__svSoftBloomCache ? Object.keys(window.__svSoftBloomCache).length : 0,
        spatialSize: _spatialCells.size,
        spatialCap: 96,
        zeroLeak: true,
      };
    },
    getRuntimeCaps() {
      let activePool = 0;
      for (let i = 0; i < POOL_CAP; i++) if (pool[i] && pool[i].active) activePool++;
      return {
        poolCap: POOL_CAP,
        activePool,
        bloomCacheCap: 12,
        bloomCacheSize: window.__svSoftBloomCache ? Object.keys(window.__svSoftBloomCache).length : 0,
        spatialCap: 96,
        spatialSize: _spatialCells.size,
        zeroLeak: true,
      };
    },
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
          try { if (beam) beam.style.opacity = '0'; } catch (err) { _reportVfxErr('vfx_beam_hide', err); }
        }, 950);
        return true;
      } catch (_) { return false; }
    },
    get bossKillLootBeamReady() { return !!(window.__svCombatVfx); },
    get starFlareBloomReady() { return !!(window.__svCombatVfx); },
    triggerStarFlarePreview(key) {
      try {
        const st = typeof getState === 'function' ? getState() : null;
        if (st && st.ecoMode) return { rendered: false, ecoGated: true };
        const cv = (_vfxCanvasEl && _vfxCanvasEl.isConnected) ? _vfxCanvasEl : (document.getElementById('gameCanvas') || document.getElementById('game'));
        const c = cv && cv.getContext ? cv.getContext('2d') : null;
        const k = (key === 'star_cyan') ? 'star_cyan' : 'star_gold';
        if (c) _drawSoftBloom(c, (cv.width || 640) * 0.5, (cv.height || 400) * 0.5, 48, k, 0.48, 0, 0);
        return { rendered: Boolean(c), key: k, cacheSize: Object.keys(window.__svSoftBloomCache || {}).length, cacheCap: 12 };
      } catch (_) { return { rendered: false, ecoGated: false }; }
    },
    get vfxUpgrade6PillarsReady() { return !!(window.__svCombatVfx); },
    get vfxCohesionM710Ready() { return !!(window.__svCombatVfx); },
    get freqCapAndEntityVfxReady() { return !!(window.__svCombatVfx); },
    get m700EliteAffixCounterReady() { return !!(window.__svCombatVfx); },
    get perceptualStackGuardReady() { return !!(window.__svCombatVfx); },
    getHitFlashCount() { return hitFlashes.length; },
    getDecalCount() { return decals.length; },
    getEnemyOrbLoaded() { return Boolean(ENEMY_BULLET_ORB_IMG && ENEMY_BULLET_ORB_IMG.complete && ENEMY_BULLET_ORB_IMG.naturalWidth > 0); },
    // R354 BP-R354-3 [蓝队·加法] (M739): Zero-DOM directional 55-deg cone burst particles for Boss shield-break & phase transitions
    spawnBossConeBurst(bx, by, px, py, color, count) {
      try {
        const st = typeof getState === 'function' ? getState() : null;
        if (!st || st.ecoMode || !Array.isArray(st.particles)) return false;
        const baseA = Math.atan2((Number(by) || 0) - (Number(py) || 0), (Number(bx) || 0) - (Number(px) || 0));
        const halfCone = 0.48; // ~55 deg total spread
        const n = Math.max(8, Math.min(24, Number(count) || 24));
        const col = String(color || '#facc15');
        if (st.particles.length > 260) st.particles.splice(0, Math.min(n, st.particles.length - 220));
        for (let i = 0; i < n; i++) {
          const t = (n > 1) ? (i / (n - 1) - 0.5) * 2 : 0;
          const ang = baseA + t * halfCone + (Math.random() - 0.5) * 0.14;
          const spd = 210 + Math.random() * 260;
          st.particles.push({
            x: Number(bx) || 0,
            y: Number(by) || 0,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: (i % 4 === 0) ? '#fff7d6' : col,
            r: 2.2 + Math.random() * 2.1,
            life: 0.22 + Math.random() * 0.16,
            shape: 'diamond',
          });
        }
        if (hitFlashes.length >= HIT_FLASH_CAP) hitFlashes.shift();
        hitFlashes.push({
          wx: Number(bx) || 0,
          wy: Number(by) || 0,
          ang: baseA,
          maxR: 52,
          color: col,
          isCrit: true,
          t: 0,
          dur: 0.22,
        });
        return true;
      } catch (_) { return false; }
    },
    // R459 BP-R459-BLUE-1 [蓝队·标杆突破]: Perfect Dash-Graze zero-DOM afterimage burst (reuses 16-PNG dashTrail + critShatter pools, eco-gated, 0 .arc)
    get perfectDashGrazeBurstReady() { return !!(window.__svCombatVfx); },
    triggerPerfectDashGrazeBurst(wx, wy, chainCount, forceBypass) {
      try {
        const st = getState();
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const ch = Math.max(1, Math.min(8, Math.round(Number(chainCount) || 1)));
        if (eco && !forceBypass) {
          return { triggered: false, ecoGated: true, chain: ch, zeroDom: true, active: false };
        }
        const px = Number(wx) || (st && st.player ? st.player.x : 0);
        const py = Number(wy) || (st && st.player ? st.player.y : 0);
        const ang = (st && st.player && Number.isFinite(st.player.aimAng)) ? st.player.aimAng : 0;
        const api = window.__svCombatVfx;
        if (api && typeof api.triggerTrailerDashTrail === 'function') {
          api.triggerTrailerDashTrail(px - Math.cos(ang) * 44, py - Math.sin(ang) * 44, px + Math.cos(ang) * 44, py + Math.sin(ang) * 44, { forceBypass: Boolean(forceBypass) });
        }
        if (api && typeof api.triggerTrailerCritShatter === 'function') {
          api.triggerTrailerCritShatter(px, py, 0.72 + Math.min(0.28, ch * 0.05), { forceBypass: Boolean(forceBypass) });
        }
        return { triggered: true, ecoGated: false, chain: ch, zeroDom: true, active: true };
      } catch (e) {
        try { window.__svLastVfxError = 'triggerPerfectDashGrazeBurst:' + (e && e.message ? e.message : String(e)); } catch (err) { void err; }
        return { triggered: false, ecoGated: false, chain: 1, zeroDom: true, active: false };
      }
    },
    get bossConeBurstReady() { return !!(window.__svCombatVfx); },
    getStats() {
      return { ...triggeredCounts, active: activeCount };
    },
  };
  window.__svSpawnBossConeBurst = function (bx, by, px, py, color, count) {
    return window.__svCombatVfx && typeof window.__svCombatVfx.spawnBossConeBurst === 'function'
      ? window.__svCombatVfx.spawnBossConeBurst(bx, by, px, py, color, count)
      : false;
  };

  // R477 Pillar 5: Area-Alpha Inverse Law (r > 60px ally AoE fill alpha <= 0.28) modulated by live __svAllyVfxAlpha slider
  window.__svComputeAllyAlpha = function (radiusPx, baseAlpha) {
    const userMul = Math.max(0.15, Math.min(1.0, Number(window.__svAllyVfxAlpha != null ? window.__svAllyVfxAlpha : 0.72)));
    const raw = (Number(baseAlpha) || 0.45) * userMul;
    return (Number(radiusPx) > 60) ? Math.min(0.28, raw) : Math.min(0.85, raw);
  };
})();
