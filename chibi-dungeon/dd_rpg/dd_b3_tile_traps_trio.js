/* ============================================================================
 * dd_b3_tile_traps_trio.js — M4_R81 Tile-Trap & Zone Control Trio Wiring
 * Deeply connects visible battlefield tile zones, delayed bombs, and links for:
 *      overwatch cover link with backline ally.
 *   2) minimax_conch: mmx_2 deploys `resonance_stage` (2T) on ally rank;
 *      mmx_3 toggles `forte_allegro` stance; mmx_5 plants `crescendo_chord` (1T).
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

  function resolveLongcatSkill() { return null; }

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
        label: isEnLang() ? 'Delayed Chord' : '延迟和弦',
        icon: '🔔',
        turns: 1,
        baseDmg: 4,
        elem: 'freeze',
      });
      return { wired: true, heroId: 'minimax_conch', mode: 'crescendo_bomb_plant', bomb };
    }

    return null;
  }

  function resolveSeedSkill() { return null; }

  function resolveTrioSkill(state, actor, skill, targets) {
    if (!actor) return null;
    
    if (actor.id === 'minimax_conch') return resolveConchSkill(state, actor, skill, targets);
    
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
