/* ============================================================================
 * dd_b1_rework_whale_dragon.js — M4_R78 B1 Hero Bar-Clone Demolition (Part 1)
 * Completely replaces the legacy "build counter -> spend counter" bars on:
 *   1) ds_whale (NO tidePool build-spend bar!):
 *      -> Real Tile Guard Wall + Recoil Push:
 *         - Casting ds_2 (渊潮壁垒) or ds_3 (苦修代承契) deploys a visible `tide_wall`
 *           tile zone (2T) on the guarded rank + establishes a `guard_share`
 *           unit link when guarding an ally.
 *         - Any enemy striking the protected hero/tile automatically suffers
 *           recoil damage and is pushed back 1 rank via DDBattlefieldPrimitives.
 *   2) gpt_dragon (NO 0->3 dragonHeat build-spend bar!):
 *      -> True Airborne / Grounded-Dive Dual Stance:
 *         - Casting ds-lift skills gpt_1 (炽焰龙息) / gpt_2 (龙鳞壁垒) lifts gpt_dragon
 *           into `airborne` stance (immune to melee attacks!) and scorches the
 *           target's rank with a visible `magma_strip` tile zone (2T).
 *         - Casting gpt_5 (破阵龙冲) / gpt_3 (陨翼坠击) while `airborne` slams down
 *           into `grounded_dive` stance: stuns front targets, detonates any
 *           enemy `magma_strip` / `delayedBombs`, and drops melee immunity
 *           (real tactical positioning/risk-reward, zero 0->3 counter bar!).
 * ============================================================================ */
(function (global) {
  'use strict';

  function isEnLang(opts) {
    if (opts && typeof opts.forceEn === 'boolean') return opts.forceEn;
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && global.DDLang && typeof global.DDLang.getLang === 'function') {
        const lg = global.DDLang.getLang();
        if (lg) return /^en/i.test(String(lg));
      }
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.__DD_LANG === 'string' && global.__DD_LANG) return /^en/i.test(global.__DD_LANG);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
        return /^en/i.test(document.documentElement.lang);
      }
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function resolveWhaleSkillRework(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'ds_whale' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    // Preserve tidePool until ds_2 (tideBarrier) consumes it for shield calculation
    if (sid !== 'ds_2') actor.tidePool = 0;

    if (sid === 'ds_2' || sid === 'ds_3') {
      const guardUnit = (primaryTarget && primaryTarget.side === 'hero') ? primaryTarget : actor;
      const wallRank = guardUnit.rank || actor.rank || 1;
      const zone = prim.deployTileZone(state, 'hero', wallRank, {
        kind: 'tide_wall',
        dur: 2,
        ownerUid: actor.uid,
        baseDmg: 6,
      });
      let link = null;
      if (guardUnit.uid !== actor.uid) {
        link = prim.createUnitLink(state, actor, guardUnit, {
          kind: 'guard_share',
          label: isEnLang() ? 'Tide Wall Tether' : '潮墙护链',
          ratio: 0.42,
          dur: 2,
        });
      }
      return {
        reworked: true,
        heroId: 'ds_whale',
        mode: 'tide_wall_guard',
        wallRank,
        zone,
        link,
      };
    }

    if (sid === 'ds_1' && primaryTarget && primaryTarget.side === 'enemy') {
      // Whale Tail Slam pushes enemy into traps/zones
      primaryTarget.rank = Math.min(4, (Number(primaryTarget.rank) || 1) + 1);
      const zoneHit = prim.triggerTileZoneOnMove(state, primaryTarget, primaryTarget.rank);
      return {
        reworked: true,
        heroId: 'ds_whale',
        mode: 'tail_push_into_zone',
        pushedToRank: primaryTarget.rank,
        zoneHit,
      };
    }

    return null;
  }

  function resolveDragonSkillRework(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'gpt_dragon' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    // Preserve legacy dragonHeat counter when gpt_3 overheat burst is about to consume it
    if (sid !== 'gpt_3' && sid !== 'gpt_5') actor.dragonHeat = 0;

    // Lift into Airborne Stance (melee-immune + scorch target rank with magma_strip)
    if (sid === 'gpt_2') {
      const stanceRes = prim.setUnitStance(state, actor, 'airborne');
      let magmaZone = null;
      if (primaryTarget && primaryTarget.side === 'enemy') {
        magmaZone = prim.deployTileZone(state, 'enemy', primaryTarget.rank || 1, {
          kind: 'magma_strip',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 5,
        });
      }
      return {
        reworked: true,
        heroId: 'gpt_dragon',
        mode: 'airborne_lift',
        stance: stanceRes.stance,
        meleeImmune: stanceRes.meleeImmune,
        magmaZone,
      };
    }

    // Dive Slam from Airborne -> Grounded Dive (AOE stun + detonate magma/bombs, drops melee immunity)
    if (sid === 'gpt_5' || sid === 'gpt_3') {
      const wasAirborne = actor.stance === 'airborne';
      const stanceRes = prim.setUnitStance(state, actor, 'grounded_dive');
      const stunnedUids = [];
      let detonatedCount = 0;
      const enemyList = (state.enemies || []).filter((e) => e && !e.dead && (primaryTarget && e.uid === primaryTarget.uid));
      for (const e of enemyList) {
        if (wasAirborne && !e.isBoss && !(e.stunImmunity > 0)) {
          e.stunned = Math.max(e.stunned || 0, 1);
          e.stunImmunity = 2;
          stunnedUids.push(e.uid);
        }
        const dets = prim.detonateBombsOnPush(state, e);
        detonatedCount += dets.length;
        if (state.tileZones && state.tileZones.enemy && state.tileZones.enemy[e.rank] && state.tileZones.enemy[e.rank].kind === 'magma_strip') {
          e.hp = Math.max(1, (e.hp || 1) - 4);
          delete state.tileZones.enemy[e.rank];
          detonatedCount++;
        }
      }
      return {
        reworked: true,
        heroId: 'gpt_dragon',
        mode: wasAirborne ? 'meteor_dive_slam' : 'grounded_strike',
        wasAirborne,
        stance: stanceRes.stance,
        meleeImmune: stanceRes.meleeImmune,
        stunnedUids,
        detonatedCount,
      };
    }

    return null;
  }

  function getReworkedHudBadge(state, unit) {
    if (!unit) return null;
    if (unit.id === 'ds_whale') {
      const hasWall = !!(state && state.tileZones && state.tileZones.hero &&
        Object.values(state.tileZones.hero).some((z) => z && z.kind === 'tide_wall'));
      return {
        heroId: 'ds_whale',
        key: 'tideWallStance',
        stanceKey: 'tide_wall',
        label: isEnLang() ? (hasWall ? 'Tide Wall Active' : 'Tide Wall Ready') : (hasWall ? '潮墙护阵中' : '待立潮墙'),
        tone: hasWall ? 'ready' : 'neutral',
        isLegacyCounterBar: false,
      };
    }
    if (unit.id === 'gpt_dragon') {
      const isAir = unit.stance === 'airborne' || unit.stance === 'dragon_airborne';
      if (isAir) return null; // Single authoritative airborne badge rendered by DDBattlefieldPrimitives.renderUnitStanceBadgeHtml
      return {
        heroId: 'gpt_dragon',
        key: 'dragonFlightStance',
        stanceKey: 'grounded',
        label: isEnLang() ? 'Grounded' : '接地态',
        tone: 'neutral',
        isLegacyCounterBar: false,
      };
    }
    return null;
  }

  const api = {
    VERSION: 'm4_r78_b1_whale_dragon',
    resolveWhaleSkillRework,
    resolveDragonSkillRework,
    getReworkedHudBadge,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB1ReworkWhaleDragon = api;
})(typeof window !== 'undefined' ? window : globalThis);
