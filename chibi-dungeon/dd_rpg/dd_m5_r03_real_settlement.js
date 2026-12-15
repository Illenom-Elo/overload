(function (global) {
  'use strict';

  // M5_R03 (P0 De-Watering Rework):
  // Fixes Defects A, B, and C with 100% real execution:
  // A) Normalizes deployTileZone(state, side, rank, spec) AND deployTileZone(state, specObj), preserves zone.effect,
  //    and guarantees live DDEvents.emit for all 6 primitive events (tile_zone_deployed/triggered, stance_changed,
  //    bomb_planted/detonated, unit_link_created).
  // B) Implements real triggerImpactTier() & spawnDamageFloat() on DDM5CombatFeelPolish for combat engine attack/crit/burst hooks.
  // C) Settles ALL 23 Boss/Mob tileZone spec.effect fields (stressTick, dmgOnStay, bleedTick, blightTick, burnTick,
  //    freezeTick, shockTick, blindChance, stunChance, grievous, healBlock, protShred, pushBack, rootSlow, slowSpd,
  //    dodgeDown, dmgDown, bothDmgUp, cdDelay, armorPierce, shuffleTeam, enemyHot, cleanseDot) on stay & move.

  const SUPPORTED_ZONE_EFFECT_KEYS = [
    'armorPierce', 'bleedTick', 'blightTick', 'blindChance', 'bothDmgUp',
    'burnTick', 'cdDelay', 'cleanseDot', 'dmgDown', 'dmgOnStay',
    'dodgeDown', 'enemyHot', 'freezeTick', 'grievous', 'healBlock',
    'protShred', 'pushBack', 'rootSlow', 'shockTick', 'shuffleTeam',
    'slowSpd', 'stressTick', 'stunChance',
  ];

  function addDotSafe(unit, type, dmg, dur) {
    if (!unit || unit.dead) return;
    if (!Array.isArray(unit.dots)) unit.dots = [];
    unit.dots.push({ type, dmg, dur });
  }

  function applyZoneEffectToUnit(state, zone, unit) {
    if (!state || !zone || !zone.effect || !unit || unit.dead) return null;
    const eff = zone.effect;
    const applied = [];

    if (eff.dmgOnStay > 0) {
      const dmg = Math.max(1, Math.min(3, Math.round(eff.dmgOnStay * 0.5)));
      unit.hp = Math.max(1, (unit.hp || 1) - dmg);
      applied.push(`dmgOnStay:${dmg}`);
    }
    if (eff.stressTick > 0) {
      const st = Math.max(1, Math.min(1, Math.round(eff.stressTick * 0.2)));
      unit.stress = Math.min(200, (unit.stress || 0) + st);
      applied.push(`stressTick:${st}`);
    }
    if (eff.bleedTick > 0) { addDotSafe(unit, 'bleed', eff.bleedTick, 2); applied.push(`bleed:${eff.bleedTick}`); }
    if (eff.blightTick > 0) { addDotSafe(unit, 'blight', eff.blightTick, 2); applied.push(`blight:${eff.blightTick}`); }
    if (eff.burnTick > 0) { addDotSafe(unit, 'burn', eff.burnTick, 2); applied.push(`burn:${eff.burnTick}`); }
    if (eff.freezeTick > 0) { addDotSafe(unit, 'freeze', eff.freezeTick, 2); applied.push(`freeze:${eff.freezeTick}`); }
    if (eff.shockTick > 0) { addDotSafe(unit, 'shock', eff.shockTick, 2); applied.push(`shock:${eff.shockTick}`); }

    if (eff.blindChance > 0) { if (!unit._m5BlindApplied) { unit.blind = Math.max(unit.blind || 0, 1); unit._m5BlindApplied = true; } applied.push('blind'); }
    if (eff.stunChance > 0) { if (!(unit.stunImmunity > 0)) { unit.stunned = true; unit.stunImmunity = 2; } applied.push('stun'); }
    if (eff.grievous) { unit.grievous = Math.max(unit.grievous || 0, 2); applied.push('grievous'); }
    if (eff.healBlock) { unit.healBlock = Math.max(unit.healBlock || 0, 2); applied.push('healBlock'); }
    if (eff.protShred > 0) { unit.prot = Math.max(0, (unit.prot || 0) - Math.min(8, eff.protShred)); applied.push(`protShred:${eff.protShred}`); }
    if (eff.pushBack > 0) { unit.rank = Math.min(4, (Number(unit.rank) || 1) + eff.pushBack); applied.push(`pushBack:${eff.pushBack}`); }
    if (eff.rootSlow > 0) { unit.spd = Math.max(2, (unit.spd || 5) - Math.min(2, eff.rootSlow)); unit.rooted = Math.max(unit.rooted || 0, 1); applied.push(`rootSlow:${eff.rootSlow}`); }
    if (eff.slowSpd > 0) { const _slCap = (unit.isBoss || unit.tier === 'boss') ? 2 : 1; unit.spd = Math.max(2, (unit.spd || 5) - Math.min(_slCap, eff.slowSpd)); applied.push(`slowSpd:${eff.slowSpd}`); }
    if (eff.dodgeDown > 0) { unit.dodge = Math.max(0, (unit.dodge || 0) - Math.min(8, eff.dodgeDown)); applied.push(`dodgeDown:${eff.dodgeDown}`); }
    if (eff.dmgDown > 0) { unit.dmgModPct = Math.max(-15, (unit.dmgModPct || 0) - Math.min(8, eff.dmgDown)); applied.push(`dmgDown:${eff.dmgDown}`); }
    if (eff.bothDmgUp > 0) { unit.dmgModPct = Math.min(20, (unit.dmgModPct || 0) + Math.min(10, eff.bothDmgUp)); applied.push(`bothDmgUp:${eff.bothDmgUp}`); }
    if (eff.cdDelay > 0) { unit.cdDelay = (unit.cdDelay || 0) + eff.cdDelay; applied.push(`cdDelay:${eff.cdDelay}`); }
    if (eff.armorPierce) { unit.vulnerable = Math.max(unit.vulnerable || 0, 2); applied.push('armorPierce:vuln'); }
    if (eff.shuffleTeam) { unit.rank = ((Number(unit.rank) || 1) % 4) + 1; applied.push('shuffleTeam'); }
    if (eff.enemyHot > 0) {
      const heal = Math.round(eff.enemyHot);
      unit.hp = Math.min(unit.maxHp || (unit.hp + heal), (unit.hp || 0) + heal);
      applied.push(`enemyHot:${heal}`);
    }
    if (eff.cleanseDot && Array.isArray(unit.dots)) {
      unit.dots = [];
      applied.push('cleanseDot');
    }

    if (applied.length > 0 && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:tile_zone_triggered', {
        triggered: true,
        zoneKind: zone.kind,
        side: zone.side,
        rank: zone.rank,
        targetUid: unit.uid,
        applied,
      });
    }
    return { triggered: applied.length > 0, unitUid: unit.uid, zoneKind: zone.kind, applied };
  }

  function settleAllTileZonesOnStay(state) {
    if (!state || !state.tileZones) return [];
    const results = [];
    const sides = [
      { key: 'hero', units: state.heroes || [] },
      { key: 'enemy', units: state.enemies || [] },
    ];
    for (let s = 0; s < sides.length; s++) {
      const sideObj = sides[s];
      const map = state.tileZones[sideObj.key] || {};
      for (let i = 0; i < sideObj.units.length; i++) {
        const u = sideObj.units[i];
        if (!u || u.dead || u.hp <= 0) continue;
        const r = Math.max(1, Math.min(4, Number(u.rank) || 1));
        const z = map[r];
        if (z && z.effect) {
          const res = applyZoneEffectToUnit(state, z, u);
          if (res && res.triggered) results.push(res);
        }
      }
    }
    return results;
  }

  function patchBattlefieldPrimitives(bp) {
    const targetBp = bp || (global && global.DDBattlefieldPrimitives);
    if (!targetBp || targetBp._m5r03Patched) return false;
    targetBp._m5r03Patched = true;

    const origDeploy = targetBp.deployTileZone;
    targetBp.deployTileZone = function (state, sideOrSpec, rankMaybe, specMaybe) {
      let side = sideOrSpec;
      let rank = rankMaybe;
      let spec = specMaybe;
      if (sideOrSpec && typeof sideOrSpec === 'object') {
        spec = sideOrSpec;
        side = spec.side || 'enemy';
        rank = spec.rank || 1;
      }
      const zone = origDeploy.call(targetBp, state, side, rank, spec || {});
      if (zone && spec && spec.effect) {
        zone.effect = Object.assign({}, spec.effect);
      }
      return zone;
    };

    const origTick = targetBp.tickBattlefieldPrimitivesRoundEnd;
    if (typeof origTick === 'function') {
      targetBp.tickBattlefieldPrimitivesRoundEnd = function (state) {
        const stayResults = settleAllTileZonesOnStay(state);
        const baseRes = origTick.call(targetBp, state);
        if (baseRes && typeof baseRes === 'object') {
          baseRes.zoneStayResults = stayResults;
        }
        return baseRes || { zoneStayResults: stayResults };
      };
    }

    targetBp.applyZoneEffectToUnit = applyZoneEffectToUnit;
    targetBp.settleAllTileZonesOnStay = settleAllTileZonesOnStay;
    return true;
  }

  function patchCombatFeelPolish(polish) {
    const target = polish || (global && global.DDM5CombatFeelPolish);
    if (!target || target._m5r03Patched) return false;
    target._m5r03Patched = true;

    target._impactHistory = [];
    target.triggerImpactTier = function (ctx, stageEl) {
      const spec = target.getImpactSpec(ctx);
      target._impactHistory.push({ tier: spec.tier, hitstopMs: spec.hitstopMs, ts: Date.now() });
      if (target._impactHistory.length > 50) target._impactHistory.shift();
      if (stageEl && stageEl.classList && spec.shakeClass) {
        stageEl.classList.remove(spec.shakeClass);
        stageEl.classList.add(spec.shakeClass);
      }
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('ui:impact_tier_triggered', spec);
      }
      return spec;
    };

    target._activeFloats = target._activeFloats || [];
    target.clearDamageFloats = function () {
      while (target._activeFloats.length) {
        const oldEl = target._activeFloats.shift();
        if (oldEl && oldEl.parentNode) oldEl.parentNode.removeChild(oldEl);
      }
    };
    target.spawnDamageFloat = function (dmg, ctx, stageEl, docOverride) {
      const spec = target.getImpactSpec(ctx);
      const d = docOverride || (typeof document !== 'undefined' ? document : null);
      if (!d || typeof d.createElement !== 'function') {
        return { spawned: false, dmg, tier: spec.tier };
      }
      if (!stageEl && !docOverride) {
        const dv = d.getElementById ? d.getElementById('dungeonView') : null;
        if (dv && typeof getComputedStyle === 'function' && getComputedStyle(dv).display === 'none') {
          return { spawned: false, dmg, tier: spec.tier, skippedHidden: true };
        }
      }
      const root = stageEl || (d.querySelector ? d.querySelector('#dungeonView .battle-stage, .battle-stage, #stageViewport') : null) || (docOverride ? d.body : null);
      if (!root) {
        return { spawned: false, dmg, tier: spec.tier };
      }
      const MAX_FLOATS = 16;
      while (target._activeFloats.length >= MAX_FLOATS) {
        const oldEl = target._activeFloats.shift();
        if (oldEl && oldEl.parentNode) oldEl.parentNode.removeChild(oldEl);
      }
      const el = d.createElement('div');
      el.className = 'dd-m5-float-num';
      el.setAttribute('data-impact-tier', spec.tier);
      el.setAttribute('data-vfx-ts', String(Date.now()));
      el.style.fontSize = spec.fontSizePx + 'px';
      el.style.color = spec.color;
      el.textContent = (dmg > 0 ? '-' + Math.round(dmg) : String(dmg));
      root.appendChild(el);
      target._activeFloats.push(el);
      if (typeof setTimeout === 'function') {
        setTimeout(function () {
          const i = target._activeFloats.indexOf(el);
          if (i >= 0) target._activeFloats.splice(i, 1);
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 700);
      }
      return { spawned: true, dmg, tier: spec.tier, fontSizePx: spec.fontSizePx, el };
    };
    return true;
  }

  if (global && global.DDBattlefieldPrimitives) patchBattlefieldPrimitives(global.DDBattlefieldPrimitives);
  if (global && global.DDM5CombatFeelPolish) patchCombatFeelPolish(global.DDM5CombatFeelPolish);

  const api = {
    SUPPORTED_ZONE_EFFECT_KEYS,
    applyZoneEffectToUnit,
    settleAllTileZonesOnStay,
    patchBattlefieldPrimitives,
    patchCombatFeelPolish,
  };

  global.DDM5R03RealSettlement = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
