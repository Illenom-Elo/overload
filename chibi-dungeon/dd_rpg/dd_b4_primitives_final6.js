/* ============================================================================
 * dd_b4_primitives_final6.js — M4_R82 Final 6 Heroes Battlefield Primitives
 * Completes 15/15 (100%) visible battlefield interaction primitive coverage:
 *   1) llama_alpaca: lla_1 binds `debuff_transfer_chain` (ally -> enemy DoT mirror);
 *      lla_5 plants `doom_backlash_fuse` (2T delayed bomb).
 *   2) mimo_jester: mim_1 binds `enemy_friendly_fire` link; mim_2 shifts to
 *      `encore_spotlight` stance; mim_4 deploys `charm_perfume_tile`; mim_5 plants
 *      `finale_firework_bomb` (1T).
 *   3) mistral_baguette: mis_4 deploys `duelist_parry_tile`; mis_3 plants
 *      `guillotine_verdict` (1T delayed bomb).
 *   4) glm_fox: glm_1 plants `foxfire_thesis_bomb` (2T); glm_3 binds
 *      `buff_siphon_link`; glm_4 deploys `fox_mist_tile`.
 *   5) qwen_summon: qwn_1 deploys `shock_hive_tile`; qwn_5 plants
 *      `swarm_countdown_core` (1T).
 *   6) kimi_moon: kim_2 plants `silver_bounty_timer` (2T); kim_3 deploys
 *      `crescent_killzone` (2T).
 * ============================================================================ */
(function (global) {
  'use strict';

  function _isB4En() {
    try {
      if (global && global.__DD_LANG__ === 'en') return true;
      if (global && global.G && global.G.lang === 'en') return true;
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      if (typeof localStorage !== 'undefined' && (localStorage.getItem('overload_dd_lang_v1') === 'en' || localStorage.getItem('dd_lang') === 'en')) return true;
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function bp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function resolveFinal6Skill(state, actor, skill, targets) {
    if (!state || !actor || !skill) return null;
    const prim = bp();
    if (!prim) return null;
    const hid = actor.id || '';
    const sid = skill.id || '';
    const primaryTarget = Array.isArray(targets) && targets[0] ? targets[0] : null;

    if (hid === 'llama_alpaca') {
      if (sid === 'lla_1' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const link = prim.createUnitLink(state, actor, primaryTarget, {
          kind: 'debuff_transfer_chain',
          label: _isB4En() ? 'Fate Transfer Link' : '宿命转嫁链',
          icon: '🦙',
          ratio: 0.5,
          dur: 2,
        });
        return { wired: true, heroId: hid, mode: 'debuff_transfer_chain', link };
      }
      if (sid === 'lla_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'doom_backlash_fuse',
          label: _isB4En() ? 'Doom Backlash Fuse' : '厄运延时咒',
          icon: '[雷]',
          turns: 2,
          baseDmg: 4,
          elem: 'blight',
        });
        return { wired: true, heroId: hid, mode: 'doom_backlash_fuse', bomb };
      }
    }

    if (hid === 'mimo_jester') {
      if (sid === 'mim_1') {
        const enemies = (state.enemies || []).filter((e) => e && !e.dead);
        if (enemies.length >= 2) {
          const a = primaryTarget || enemies[0];
          const b = enemies.find((e) => e.uid !== a.uid) || enemies[1];
          const link = prim.createUnitLink(state, a, b, {
            kind: 'enemy_friendly_fire',
            label: _isB4En() ? 'Charm Puppet Link' : '魅惑牵丝链',
            icon: '🐰',
            ratio: 0.5,
            dur: 2,
          });
          return { wired: true, heroId: hid, mode: 'charm_puppet_link', link };
        }
      }
      if (sid === 'mim_2') {
        const st = prim.setUnitStance(state, actor, 'encore_spotlight');
        return { wired: true, heroId: hid, mode: 'encore_spotlight_stance', stance: st.stance };
      }
      if (sid === 'mim_4') {
        const rank = (primaryTarget && primaryTarget.rank) || 2;
        const zone = prim.deployTileZone(state, 'enemy', rank, {
          kind: 'charm_perfume_tile',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 3,
        });
        return { wired: true, heroId: hid, mode: 'charm_perfume_tile', zone };
      }
      if (sid === 'mim_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'finale_firework_bomb',
          label: _isB4En() ? 'Finale Firework Bomb' : '谢幕礼花雷',
          icon: '🎆',
          turns: 1,
          baseDmg: 5,
          elem: 'burn',
        });
        return { wired: true, heroId: hid, mode: 'finale_firework_bomb', bomb };
      }
    }

    if (hid === 'mistral_baguette') {
      if (sid === 'mis_4') {
        const zone = prim.deployTileZone(state, 'hero', actor.rank || 1, {
          kind: 'duelist_parry_tile',
          label: _isB4En() ? 'Parry Stance Tile' : '剑域格',
          icon: '🤺',
          color: '#facc15',
          desc: _isB4En() ? 'Triggers Riposte & Mark on contact' : '敌方触碰必遭反击并被标记',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 7,
        });
        return { wired: true, heroId: hid, mode: 'duelist_parry_tile', zone };
      }
      if (sid === 'mis_3' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'guillotine_verdict',
          label: _isB4En() ? 'Guillotine Verdict' : '凌空断首预告',
          icon: '🪓',
          turns: 1,
          baseDmg: 10,
          elem: 'bleed',
        });
        return { wired: true, heroId: hid, mode: 'guillotine_verdict', bomb };
      }
    }

    if (hid === 'glm_fox') {
      if (sid === 'glm_1' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'foxfire_thesis_bomb',
          label: _isB4En() ? 'Foxfire Thesis Hex' : '狐火延时咒',
          icon: '🦊',
          turns: 2,
          baseDmg: 4,
          elem: 'burn',
        });
        return { wired: true, heroId: hid, mode: 'foxfire_thesis_bomb', bomb };
      }
      if (sid === 'glm_3' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const link = prim.createUnitLink(state, actor, primaryTarget, {
          kind: 'buff_siphon_link',
          label: _isB4En() ? 'Nine-Tail Siphon Link' : '九尾窃魂链',
          icon: '⛓️',
          ratio: 0.4,
          dur: 2,
        });
        return { wired: true, heroId: hid, mode: 'buff_siphon_link', link };
      }
      if (sid === 'glm_4') {
        const zone = prim.deployTileZone(state, 'hero', actor.rank || 3, {
          kind: 'fox_mist_tile',
          label: _isB4En() ? 'Fox Mist Tile' : '迷雾格',
          icon: '🌫️',
          color: '#a855f7',
          desc: _isB4En() ? 'Freezes attackers on miss' : '敌方落空反手冻结',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 3,
        });
        return { wired: true, heroId: hid, mode: 'fox_mist_tile', zone };
      }
    }

    if (hid === 'qwen_summon') {
      if (sid === 'qwn_1') {
        const rank = (primaryTarget && primaryTarget.rank) || 1;
        const zone = prim.deployTileZone(state, 'enemy', rank, {
          kind: 'shock_hive_tile',
          label: _isB4En() ? 'Shock Hive Tile' : '感电蜂巢',
          icon: '🐝',
          color: '#38bdf8',
          desc: _isB4En() ? 'Auto-applies Shock when enemies act' : '敌方行动自动感电',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 3,
        });
        return { wired: true, heroId: hid, mode: 'shock_hive_tile', zone };
      }
      if (sid === 'qwn_5' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'swarm_countdown_core',
          label: _isB4En() ? 'Swarm Countdown Core' : '蜂群延时核',
          icon: '[雷]',
          turns: 1,
          baseDmg: 5,
          elem: 'shock',
        });
        return { wired: true, heroId: hid, mode: 'swarm_countdown_core', bomb };
      }
    }

    if (hid === 'kimi_moon') {
      if (typeof actor.stress === 'number') actor.stress = Math.min(200, actor.stress + 3);
      if (sid === 'kim_2' && primaryTarget && primaryTarget.side === 'enemy' && !primaryTarget.dead) {
        const bomb = prim.plantDelayedBomb(state, primaryTarget, {
          id: 'silver_bounty_timer',
          label: _isB4En() ? 'Silver Bounty Mark' : '悬赏处决印',
          icon: '🎯',
          turns: 2,
          baseDmg: 4,
          elem: 'bleed',
        });
        return { wired: true, heroId: hid, mode: 'silver_bounty_timer', bomb };
      }
      if (sid === 'kim_3') {
        const rank = (primaryTarget && primaryTarget.rank) || 3;
        const zone = prim.deployTileZone(state, 'enemy', rank, {
          kind: 'crescent_killzone',
          dur: 2,
          ownerUid: actor.uid,
          baseDmg: 3,
        });
        return { wired: true, heroId: hid, mode: 'crescent_killzone', zone };
      }
    }

    return null;
  }

  const api = {
    VERSION: 'm4_r82_b4_primitives_final6',
    COVERED_HERO_IDS: ['llama_alpaca', 'mimo_jester', 'mistral_baguette', 'glm_fox', 'qwen_summon', 'kimi_moon'],
    resolveFinal6Skill,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDB4PrimitivesFinal6 = api;
})(typeof window !== 'undefined' ? window : globalThis);
