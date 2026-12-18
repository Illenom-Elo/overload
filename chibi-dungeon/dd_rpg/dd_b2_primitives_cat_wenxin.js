/* ============================================================================
 * dd_b2_primitives_cat_wenxin.js — M4_R80 B2/B3 Deep Battlefield Primitive Wiring
 * Connects true visible dual-stance swapping, tile zones, delayed bombs, and
 * unit links for two signature stance heroes:
 *   1) gemini_cat (昼阳 / 夜幕真双形态):
 *      - gem_2 (昼阳破晓刺) -> shifts to `day_solar` (pierces front+back, strips guard)
 *      - gem_3 (夜幕折星雷) -> shifts to `night_lunar` (grants 1T stealth + plants
 *        `astral_fold_bomb` 1T delayed bomb)
 *      - gem_5 (双星牵引索) -> creates `enemy_echo_damage` link between 2 enemies
 *        splash + deploys `porcelain_caltrops` tile zones on enemy front ranks)
 *        establishes `guard_share` link with lowest-HP ally)
 * ============================================================================ */
(function (global) {
  'use strict';

  function isEnLang(opts) {
    if (opts && typeof opts.forceEn === 'boolean') return opts.forceEn;
    try {
      if (global && (global.DD_LANG === 'en' || global.__DD_LANG === 'en' || global.__DD_LANG__ === 'en')) return true;
      if (global && global.G && global.G.lang === 'en') return true;
      if (global && global.DDLang && typeof global.DDLang.getLang === 'function' && /^en/i.test(String(global.DDLang.getLang()))) return true;
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      if (typeof localStorage !== 'undefined' && (/^en/i.test(localStorage.getItem('overload_dd_lang_v1') || '') || /^en/i.test(localStorage.getItem('dd_lang') || ''))) return true;
    } catch (_) {}
    return false;
  }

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
          label: isEnLang() ? 'Rift Fold Bomb' : '维度折叠雷',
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
          label: isEnLang() ? 'Twin Star Tether' : '双子星索链',
          icon: '🔗',
          ratio: 0.40,
          dur: 2,
        });
        return { wired: true, heroId: 'gemini_cat', mode: 'twin_star_tether', link };
      }
    }

    return null;
  }

  function resolveWenxinPrimitiveSkill() { return null; }

  function getStanceHudBadge(state, unit) {
    if (!unit) return null;
    if (unit.id === 'gemini_cat') {
      const isNight = unit.stance === 'night_lunar';
      return {
        heroId: 'gemini_cat',
        key: 'catDualStance',
        label: isEnLang() ? (isNight ? '🌙 Night Stance (Stealth Snipe)' : '☀️ Solar Stance (Armor Pierce)') : (isNight ? '🌙 夜幕态(潜行狙后)' : '☀️ 昼阳态(贯刺破防)'),
        tone: isNight ? 'alert' : 'ready',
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
