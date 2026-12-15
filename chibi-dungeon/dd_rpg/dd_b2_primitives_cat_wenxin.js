/* ============================================================================
 * dd_b2_primitives_cat_wenxin.js — M4_R80 B2/B3 Deep Battlefield Primitive Wiring
 * Connects true visible dual-stance swapping, tile zones, delayed bombs, and
 * unit links for two signature stance heroes:
 *   1) gemini_cat (昼阳 / 夜幕真双形态):
 *      - gem_2 (昼阳破晓刺) -> shifts to `day_solar` (pierces front+back, strips guard)
 *      - gem_3 (夜幕折星雷) -> shifts to `night_lunar` (grants 1T stealth + plants
 *        `astral_fold_bomb` 1T delayed bomb)
 *      - gem_5 (双子维度索) -> creates `enemy_echo_damage` link between 2 enemies
 *   2) wenxin_antique (完好釉面 / 碎瓷破釜真双形态):
 *      - wnx_1 (青花碎瓷爆裂) -> shifts to `shattered_porcelain` (armor-ignoring
 *        splash + deploys `porcelain_caltrops` tile zones on enemy front ranks)
 *      - wnx_5 (釉面重塑) -> shifts to `intact_glaze` (cleanses all DoTs +
 *        establishes `guard_share` link with lowest-HP ally)
 *      - wnx_4 (镇窑重击) -> plants `kiln_pressure_bomb` (2T stun bomb)
 * ============================================================================ */
(function (global) {
  'use strict';

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function resolveCatPrimitiveSkill(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'gemini_cat' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (sid === 'gem_2') {
      const st = prim.setUnitStance(state, actor, 'day_solar');
      if (primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        primaryTarget.guardedBy = null;
        primaryTarget.prot = Math.max(0, (primaryTarget.prot || 0) - 10);
      }
      return { wired: true, heroId: 'gemini_cat', mode: 'day_solar_pierce', stance: st.stance };
    }

    if (sid === 'gem_3') {
      const st = prim.setUnitStance(state, actor, 'night_lunar');
      actor.stealth = Math.max(actor.stealth || 0, 1);
      let bomb = null;
      if (primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'astral_fold_bomb',
          label: '维度折叠雷',
          icon: '🌌',
          turns: 1,
          baseDmg: 4,
          elem: 'shock',
          detonateOnPush: true,
        });
      }
      return { wired: true, heroId: 'gemini_cat', mode: 'night_lunar_stealth', stance: st.stance, bomb };
    }

    if (sid === 'gem_5') {
      const aliveEnemies = (state.enemies || []).filter((e) => e && !e.dead);
      if (aliveEnemies.length >= 2) {
        const a = primaryTarget || aliveEnemies[0];
        const b = aliveEnemies.find((e) => e.uid !== a.uid) || aliveEnemies[1];
        const link = prim.createUnitLink(state, a, b, {
          kind: 'enemy_echo_damage',
          label: '双子星索链',
          icon: '🔗',
          ratio: 0.40,
          dur: 2,
        });
        return { wired: true, heroId: 'gemini_cat', mode: 'twin_star_tether', link };
      }
    }

    return null;
  }

  function resolveWenxinPrimitiveSkill(state, actor, skill, targets) {
    if (!state || !actor || actor.id !== 'wenxin_antique' || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (sid === 'wnx_1') {
      const st = prim.setUnitStance(state, actor, 'shattered_porcelain');
      const z1 = prim.deployTileZone(state, 'enemy', 1, {
        kind: 'porcelain_caltrops',
        dur: 2,
        ownerUid: actor.uid,
        baseDmg: 3,
      });
      const z2 = prim.deployTileZone(state, 'enemy', 2, {
        kind: 'porcelain_caltrops',
        dur: 2,
        ownerUid: actor.uid,
        baseDmg: 3,
      });
      return { wired: true, heroId: 'wenxin_antique', mode: 'shattered_caltrops_burst', stance: st.stance, zones: [z1, z2] };
    }

    if (sid === 'wnx_5') {
      const st = prim.setUnitStance(state, actor, 'intact_glaze');
      actor.dots = [];
      actor.shield = (actor.shield || 0) + 12;
      const allies = (state.heroes || []).filter((h) => h && !h.dead && h.uid !== actor.uid)
        .sort((a, b) => ((a.hp || 0) / Math.max(1, a.maxHp || 1)) - ((b.hp || 0) / Math.max(1, b.maxHp || 1)));
      let link = null;
      if (allies[0]) {
        link = prim.createUnitLink(state, actor, allies[0], {
          kind: 'guard_share',
          label: '釉面护阵链',
          icon: '🏺',
          ratio: 0.45,
          dur: 2,
        });
      }
      return { wired: true, heroId: 'wenxin_antique', mode: 'intact_glaze_restore', stance: st.stance, link };
    }

    if (sid === 'wnx_4' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
      const bomb = prim.plantDelayedBomb(state, primaryTarget, {
        id: 'kiln_pressure_bomb',
        label: '镇窑闷烧雷',
        icon: '🏺',
        turns: 2,
        baseDmg: 5,
        elem: 'burn',
        detonateOnPush: true,
      });
      return { wired: true, heroId: 'wenxin_antique', mode: 'kiln_bomb_plant', bomb };
    }

    return null;
  }

  function getStanceHudBadge(state, unit) {
    if (!unit) return null;
    if (unit.id === 'gemini_cat') {
      const isNight = unit.stance === 'night_lunar';
      return {
        heroId: 'gemini_cat',
        key: 'catDualStance',
        label: isNight ? '🌙 夜幕态(潜行狙后)' : '☀️ 昼阳态(贯刺破防)',
        tone: isNight ? 'alert' : 'ready',
        isLegacyCounterBar: false,
      };
    }
    if (unit.id === 'wenxin_antique') {
      const isShattered = unit.stance === 'shattered_porcelain';
      return {
        heroId: 'wenxin_antique',
        key: 'wenxinGlazeStance',
        label: isShattered ? '💥 碎瓷破釜(穿甲溅射)' : '🏺 完好釉面(护阵净化)',
        tone: isShattered ? 'alert' : 'ready',
        isLegacyCounterBar: false,
      };
    }
    return null;
  }

  const api = {
    VERSION: 'm4_r80_b2_cat_wenxin',
    resolveCatPrimitiveSkill,
    resolveWenxinPrimitiveSkill,
    getStanceHudBadge,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB2PrimitivesCatWenxin = api;
})(typeof window !== 'undefined' ? window : globalThis);
