/* ============================================================================
 * dd_b3_tile_traps_trio.js — M4_R81 Tile-Trap & Zone Control Trio Wiring
 * Deeply connects visible battlefield tile zones, delayed bombs, and links for:
 *   1) longcat_hunter: lct_3 plants `iron_bear_trap` (3T); lct_5 pushes target
 *      back 2 ranks & snaps any tile zone in path; lct_2 builds `guard_share`
 *      overwatch cover link with backline ally.
 *   2) minimax_conch: mmx_2 deploys `resonance_stage` (2T) on ally rank;
 *      mmx_3 toggles `forte_allegro` stance; mmx_5 plants `crescendo_chord` (1T).
 *   3) sd_seed: sd_1 deploys `superconduct_tile` (2T) on enemy rank; sd_3
 *      plants `plague_canister` (2T); sd_5 binds 2 enemies with `reaction_conductor`.
 * ============================================================================ */
(function (global) {
  'use strict';

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function resolveLongcatSkill(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'longcat_hunter' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (sid === 'lct_3') {
      const rank = (primaryTarget && primaryTarget.rank) || 2;
      const zone = prim.deployTileZone(state, 'enemy', rank, {
        kind: 'iron_bear_trap',
        dur: 3,
        ownerUid: actor.uid,
        baseDmg: 4,
      });
      return { wired: true, heroId: 'longcat_hunter', mode: 'bear_trap_plant', zone };
    }

    if (sid === 'lct_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
      const targetRank = Math.min(4, (Number(primaryTarget.rank) || 1) + 2);
      primaryTarget.rank = targetRank;
      const zoneHit = prim.triggerTileZoneOnMove(state, primaryTarget, targetRank);
      const bombDets = prim.detonateBombsOnPush(state, primaryTarget);
      return { wired: true, heroId: 'longcat_hunter', mode: 'knife_push_snap', pushedToRank: targetRank, zoneHit, bombDets };
    }

    if (sid === 'lct_2') {
      const backAlly = (state.heroes || []).filter((h) => h && !h.dead && h.uid !== actor.uid)
        .sort((a, b) => (b.rank || 1) - (a.rank || 1))[0];
      if (backAlly) {
        const link = prim.createUnitLink(state, actor, backAlly, {
          kind: 'guard_share',
          label: '固守掩护链',
          icon: '🛡️',
          ratio: 0.45,
          dur: 2,
        });
        return { wired: true, heroId: 'longcat_hunter', mode: 'overwatch_cover', link };
      }
    }

    return null;
  }

  function resolveConchSkill(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'minimax_conch' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (sid === 'mmx_2') {
      const allyRank = (primaryTarget && primaryTarget.side === 'hero' && primaryTarget.rank) || actor.rank || 3;
      const zone = prim.deployTileZone(state, 'hero', allyRank, {
        kind: 'resonance_stage',
        dur: 2,
        ownerUid: actor.uid,
        baseDmg: 3,
      });
      const _rsRelief = (typeof state.torch === 'number' && state.torch >= 50) ? 4 : 3;
      for (const _h of (state.heroes || [])) { if (_h && !_h.dead && typeof _h.stress === 'number') _h.stress = Math.max(0, _h.stress - _rsRelief); }
      return { wired: true, heroId: 'minimax_conch', mode: 'resonance_stage_deploy', zone };
    }

    if (sid === 'mmx_3') {
      const st = prim.setUnitStance(state, actor, 'forte_allegro');
      return { wired: true, heroId: 'minimax_conch', mode: 'forte_stance_toggle', stance: st.stance };
    }

    if (sid === 'mmx_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
      const bomb = prim.plantDelayedBomb(state, primaryTarget, {
        id: 'crescendo_chord',
        label: '延迟和弦',
        icon: '🔔',
        turns: 1,
        baseDmg: 4,
        elem: 'freeze',
      });
      return { wired: true, heroId: 'minimax_conch', mode: 'crescendo_bomb_plant', bomb };
    }

    return null;
  }

  function resolveSeedSkill(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'sd_seed' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (sid === 'sd_1') {
      const rank = (primaryTarget && primaryTarget.rank) || 1;
      const zone = prim.deployTileZone(state, 'enemy', rank, {
        kind: 'superconduct_tile',
        dur: 2,
        ownerUid: actor.uid,
        baseDmg: 3,
      });
      return { wired: true, heroId: 'sd_seed', mode: 'superconduct_tile_deploy', zone };
    }

    if (sid === 'sd_3' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
      const bomb = prim.plantDelayedBomb(state, primaryTarget, {
        id: 'plague_canister',
        label: '瘟疫延时罐',
        icon: '🧪',
        turns: 2,
        baseDmg: 4,
        elem: 'blight',
        detonateOnPush: true,
      });
      return { wired: true, heroId: 'sd_seed', mode: 'plague_canister_plant', bomb };
    }

    if (sid === 'sd_5') {
      const aliveEnemies = (state.enemies || []).filter((e) => e && !e.dead);
      if (aliveEnemies.length >= 2) {
        const a = primaryTarget || aliveEnemies[0];
        const b = aliveEnemies.find((e) => e.uid !== a.uid) || aliveEnemies[1];
        const link = prim.createUnitLink(state, a, b, {
          kind: 'reaction_conductor',
          label: '过载导电链',
          icon: '🔋',
          ratio: 0.40,
          dur: 2,
        });
        return { wired: true, heroId: 'sd_seed', mode: 'reaction_conductor_link', link };
      }
    }

    return null;
  }

  function resolveTrioSkill(state, actor, skill, targets) {
    if (!actor) return null;
    if (actor.id === 'longcat_hunter') return resolveLongcatSkill(state, actor, skill, targets);
    if (actor.id === 'minimax_conch') return resolveConchSkill(state, actor, skill, targets);
    if (actor.id === 'sd_seed') return resolveSeedSkill(state, actor, skill, targets);
    return null;
  }

  const api = {
    VERSION: 'm4_r81_b3_tile_traps_trio',
    resolveLongcatSkill,
    resolveConchSkill,
    resolveSeedSkill,
    resolveTrioSkill,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB3TileTrapsTrio = api;
})(typeof window !== 'undefined' ? window : globalThis);
