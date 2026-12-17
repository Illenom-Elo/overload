/* ============================================================================
 * dd_skill_evolution.js — Stage 5 Standalone Skill Evolution Matrix
 * HERO_EVO_MATRIX: 15 Heroes x 2 Non-Numerical Mechanic Evolution Branches = 30
 * Anti-Homogenization Hard Gate: ZERO pure numerical "+X% dmg" evolutions!
 * Every branch changes targeting, status propagation, positioning, torch/stress,
 * reaction triggers, or action economy (30 unique evoIds, 30 unique bodies,
 * per-round ICD, _mechDepth <= 2 guard).
 * Hook-in: 1 line in dispatchSetProcs / executeSkill in dd_combat_engine.js
 * ============================================================================ */
(function (global) {
  'use strict';

  function pushMod(unit, stat, val, dur, label, sourceKey) {
    if (!unit || unit.dead) return;
    if (global.DDCombat && typeof global.DDCombat.pushUniqueMod === 'function') {
      global.DDCombat.pushUniqueMod(unit, { stat, val, dur, label, sourceKey });
      return;
    }
    if (!Array.isArray(unit.mods)) unit.mods = [];
    unit.mods = unit.mods.filter((m) => !sourceKey || m.sourceKey !== sourceKey);
    unit.mods.push({ stat, val, dur, label, sourceKey });
  }

  function addDot(unit, type, dmg, dur) {
    if (!unit || unit.dead || unit.isCorpse) return;
    if (!Array.isArray(unit.dots)) unit.dots = [];
    unit.dots.push({ type, dmg, dur });
  }

  function safeHeal(state, unit, amount) {
    if (!unit || unit.dead || amount <= 0) return;
    if (global.DDCombat && typeof global.DDCombat.applyHeal === 'function') {
      global.DDCombat.applyHeal(state, unit, amount);
      return;
    }
    unit.hp = Math.min(unit.maxHp || 50, (unit.hp || 0) + amount);
  }

  function safeStress(state, unit, delta, reason) {
    if (!unit || unit.dead || !delta) return;
    if (global.DDCombat && typeof global.DDCombat.applyStress === 'function') {
      global.DDCombat.applyStress(state, unit, delta, reason);
      return;
    }
    unit.stress = Math.max(0, Math.min(200, (unit.stress || 0) + delta));
  }

  function safeTorch(state, delta) {
    if (!state || !delta) return;
    state.torch = Math.max(0, Math.min(100, (state.torch == null ? 60 : state.torch) + delta));
  }

  function safeMove(state, unit, deltaRank) {
    if (!unit || unit.dead || !deltaRank) return;
    if (global.DDCombat && typeof global.DDCombat.moveUnitInSide === 'function') {
      global.DDCombat.moveUnitInSide(state, unit, deltaRank);
      return;
    }
    unit.rank = Math.max(1, Math.min(4, (unit.rank || 1) + deltaRank));
  }

  function dealTrueDmg(target, amount) {
    if (!target || target.dead || target.isCorpse || amount <= 0) return 0;
    const dealt = Math.min(target.hp || 0, Math.round(amount));
    target.hp = Math.max(0, (target.hp || 0) - dealt);
    if (target.hp <= 0) target.dead = true;
    return dealt;
  }

  function _isEvoEn() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl && /^en/i.test(dl)) return true;
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        if (localStorage.getItem('dd_lang') === 'en') return true;
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) {}
    return false;
  }

  const EVO_EN_MAP = Object.freeze({
    evo_ds_whale_a:         { nameEn: 'Abyssal Echo Guard',       descEn: 'When hit, splashes 1 Freeze to adjacent foe & gains 1T Riposte' },
    evo_ds_whale_b:         { nameEn: 'Whale-Tide Bulwark',       descEn: 'Turn start absorbs 6 Stress from frontline ally into +12 Shield' },
    evo_gpt_dragon_a:       { nameEn: 'Dragonfire Shieldbreak',   descEn: 'Hits on Burning foes push back 1 rank & shatter up to 10 Shield' },
    evo_gpt_dragon_b:       { nameEn: 'Tyrant Battle Command',    descEn: 'On kill, restores +8 Torch & grants party +2 SPD next round' },
    evo_claude_flame_a:     { nameEn: 'Sacred Cleanse Chain',     descEn: 'At >=65 Torch turn start, cleanses 1 ally Bleed/Blight & heals +6 HP' },
    evo_claude_flame_b:     { nameEn: 'Radiant Blind Judgment',   descEn: 'High-torch hits strip Stealth & inflict 2T Blind (-14 ACC)' },
    evo_gemini_cat_a:       { nameEn: 'Twin-Star Phase Shift',    descEn: 'After elemental reaction, leaps 1 rank & gains 1T Stealth' },
    evo_gemini_cat_b:       { nameEn: 'Orbital Cooldown Sync',    descEn: 'After elemental reaction, reduces 1 ally cooldowns by -1' },
    evo_grok_vamp_a:        { nameEn: 'Blood-Mist Bat Evade',     descEn: 'When hit with Bleeding foe present, drains 6 HP & retreats 1 rank' },
    evo_grok_vamp_b:        { nameEn: 'Crimson Plague Spread',    descEn: 'Killing a Bleeding foe spreads 3 Bleed (2T) to all living enemies' },
    evo_sd_seed_a:          { nameEn: 'Residual Chain Burst',     descEn: 'Reaction overflow shreds target PROT -14% (2T) & applies Shock' },
    evo_sd_seed_b:          { nameEn: 'Sporebed Regeneration',    descEn: 'Turn start with >=2 enemy elements heals party +4 HP & -3 Stress' },
    evo_minimax_conch_a:    { nameEn: 'Riptide Rank Pull',        descEn: 'Hits on backline pull target forward 1 rank & apply Freeze (2T)' },
    evo_minimax_conch_b:    { nameEn: 'Conch Requiem Echo',       descEn: 'Turn start calms stressed ally (>=45) by -8 Stress & grants +8 Shield' },
    evo_kimi_moon_a:        { nameEn: 'Moonshadow Counterstep',   descEn: 'Breaking Stealth or hitting Marked foe restores +6 Torch & steps back 1' },
    evo_kimi_moon_b:        { nameEn: 'Twin-Mark Bounty Chain',   descEn: 'On kill, Marks 2 living enemies (2T) & loots +60G' },
    evo_glm_fox_a:          { nameEn: 'Nine-Tail Shadow Swap',    descEn: 'Hits from Stealth swap debuffs with target & steal +8 Shield' },
    evo_glm_fox_b:          { nameEn: 'Dusk-Fox Veil',            descEn: 'At <=40 Torch turn start, grants party +10 DODGE (1T) & self Stealth' },
    evo_qwen_summon_a:      { nameEn: 'Matrix Intercept Swarm',   descEn: 'When hit, micro-drones counter for 7 True DMG & apply Shock (2T)' },
    evo_qwen_summon_b:      { nameEn: 'Swarm Corpse Recycle',     descEn: 'Turn start dismantles a corpse into party +6 Shield & +5 Torch' },
    evo_wenxin_antique_a:   { nameEn: 'Shattered Kiln Thorn',     descEn: 'When hit while shielded, deals 5 True DMG & -8 DODGE to all foes' },
    evo_wenxin_antique_b:   { nameEn: 'Blue-Porcelain Anchor',    descEn: 'Even turns grant lowest-HP ally +10 Shield & +50% Move Resist' },
    evo_mistral_baguette_a: { nameEn: 'Waltz Rank Exchange',      descEn: 'Crits swap rank with adjacent ally & grant both +12 DODGE (1T)' },
    evo_mistral_baguette_b: { nameEn: 'Guillotine Cooldown Reset', descEn: 'Kills from Ranks 1–2 reset all own cooldowns & grant 1T Riposte' },
    evo_llama_alpaca_a:     { nameEn: 'Hex-Chain Drag',           descEn: 'Hits at >=35 Stress pull foe forward 1 rank & Anchor (2T)' },
    evo_llama_alpaca_b:     { nameEn: 'Torment Anthem',           descEn: 'When hit at >=40 Stress, reduces allies Stress -5 & restores +5 Torch' },
    evo_longcat_hunter_a:   { nameEn: 'Charge-Breaker Volley',    descEn: 'Hits on Size 2+ or Boss disrupt charge & inflict 4 Bleed (2T)' },
    evo_longcat_hunter_b:   { nameEn: 'Hunt-Camp Bastion',        descEn: 'Turn start vs Boss/Giant restores +6 Torch & party +30% Move Resist' },
    evo_mimo_jester_a:      { nameEn: 'Puppet Shuffle Encore',    descEn: 'Hits swap target with adjacent foe & inflict -15 DODGE (2T)' },
    evo_mimo_jester_b:      { nameEn: 'Grand Finale Encore',      descEn: 'On kill, leaps to Rank 4, heals party -8 Stress & +10% CRIT next turn' }
  });

  var _activeEvoId = null;

  function logMech(state, msg) {
    if (state && Array.isArray(state.log)) {
      var outMsg = msg;
      if (_isEvoEn() && _activeEvoId && EVO_EN_MAP[_activeEvoId]) {
        var m = EVO_EN_MAP[_activeEvoId];
        outMsg = '🌟 [' + m.nameEn + '] ' + m.descEn + '!';
      }
      state.log.push({ round: state.round || 1, msg: outMsg });
    }
  }

  function getEvoBranchDisplay(heroId, branchKey, forceEn) {
    const spec = HERO_EVO_MATRIX[heroId];
    const entry = spec && spec[branchKey === 'branchB' ? 'branchB' : 'branchA'];
    if (!entry) return null;
    const m = EVO_EN_MAP[entry.evoId] || {};
    const en = typeof forceEn === 'boolean' ? forceEn : _isEvoEn();
    return {
      evoId: entry.evoId,
      name: en ? (m.nameEn || entry.name) : entry.name,
      desc: en ? (m.descEn || entry.desc) : entry.desc,
      nameZh: entry.name,
      descZh: entry.desc,
      nameEn: m.nameEn || entry.name,
      descEn: m.descEn || entry.desc
    };
  }

  const HERO_EVO_MATRIX = Object.freeze({
    ds_whale: {
      branchA: {
        evoId: 'evo_ds_whale_a', name: '深渊回响护卫', hook: 'on_hurt',
        desc: '受击时将 1 层冻结溅射至攻击者相邻敌人，并赋予自身1回合反击',
        apply(state, ctx) {
          const { unit, attacker } = ctx;
          if (!attacker || attacker.dead) return null;
          unit.riposteTurns = Math.max(unit.riposteTurns || 0, 1);
          const adj = (state.enemies || []).find((e) => !e.dead && !e.isCorpse && Math.abs((e.rank || 1) - (attacker.rank || 1)) === 1);
          if (adj) { if (!adj.elements) adj.elements = {}; adj.elements.freeze = 2; }
          logMech(state, '🐋 [进化·深渊回响护卫] 冻结波及相邻敌人并激发1回合反击！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_ds_whale_b', name: '鲸渊吞压壁垒', hook: 'on_turn_start',
        desc: '起手吸收前排队友 6 点压力转为自身 +12 护盾',
        apply(state, ctx) {
          const { unit } = ctx;
          const ally = (state.heroes || []).find((h) => !h.dead && h !== unit && (h.stress || 0) >= 10);
          if (!ally) return null;
          safeStress(state, ally, -6, '鲸渊承压');
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 12);
          logMech(state, '🐋 [进化·鲸渊吞压壁垒] 吸走队友 6 压力化作 +12 护盾！');
          return { triggered: true };
        }
      }
    },

    gpt_dragon: {
      branchA: {
        evoId: 'evo_gpt_dragon_a', name: '龙炎焚甲破阵', hook: 'on_hit',
        desc: '命中灼烧目标时震退其 1 格并清碎其至多 10 点护盾',
        apply(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead || !Array.isArray(target.dots) || !target.dots.some((d) => d.type === 'burn')) return null;
          safeMove(state, target, 1);
          if (target.shield > 0) target.shield = Math.max(0, target.shield - 10);
          logMech(state, '🐉 [进化·龙炎焚甲破阵] 震退灼烧目标 1 格并碎盾！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_gpt_dragon_b', name: '暴君号令全军', hook: 'on_kill',
        desc: '击杀时点燃全队战意：全队恢复火把 +8 且下回合速度 +2',
        apply(state, ctx) {
          safeTorch(state, 8);
          (state.heroes || []).forEach((h) => { if (!h.dead) pushMod(h, 'spd', 2, 1, '龙王号令', 'evo_gpt_b:spd'); });
          logMech(state, '🐉 [进化·暴君号令全军] 击杀火把 +8 且全队速 +2！');
          return { triggered: true };
        }
      }
    },

    claude_flame: {
      branchA: {
        evoId: 'evo_claude_flame_a', name: '圣光净毒链疗', hook: 'on_turn_start',
        desc: '高光 >=65 起手自动净除 1 名队友的流血/剧毒并回血 +6',
        apply(state, ctx) {
          if ((state.torch == null ? 60 : state.torch) < 65) return null;
          const ally = (state.heroes || []).find((h) => !h.dead && Array.isArray(h.dots) && h.dots.length > 0);
          if (!ally) return null;
          ally.dots.shift();
          safeHeal(state, ally, 6);
          logMech(state, '☀️ [进化·圣光净毒链疗] 高光净化队友持续伤并回血 +6！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_claude_flame_b', name: '辉阳盲目审判', hook: 'on_hit',
        desc: '高光命中时驱散目标潜行并施加2回合致盲（命中 -14）',
        apply(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead || (state.torch == null ? 60 : state.torch) < 65) return null;
          target.stealth = 0;
          pushMod(target, 'acc', -14, 2, '辉阳致盲', 'evo_cla_b:acc');
          logMech(state, '☀️ [进化·辉阳盲目审判] 破除潜行并致盲目标（命 -14）！');
          return { triggered: true };
        }
      }
    },

    gemini_cat: {
      branchA: {
        evoId: 'evo_gemini_cat_a', name: '双星相位折跃', hook: 'on_reaction',
        desc: '触发元素反应后自动前/后跃 1 格并赋予自身1回合潜行',
        apply(state, ctx) {
          const { unit } = ctx;
          safeMove(state, unit, (unit.rank || 1) <= 2 ? 1 : -1);
          unit.stealth = Math.max(unit.stealth || 0, 1);
          logMech(state, '✨ [进化·双星相位折跃] 反应触发相位换位并潜行 1回合！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_gemini_cat_b', name: '星轨共鸣缩冷', hook: 'on_reaction',
        desc: '触发元素反应时使全队随机 1 名队友所有冷却 -1',
        apply(state, ctx) {
          const ally = (state.heroes || []).find((h) => !h.dead && h.cooldowns && Object.values(h.cooldowns).some((v) => v > 0));
          if (!ally) return null;
          Object.keys(ally.cooldowns).forEach((k) => { if (ally.cooldowns[k] > 0) ally.cooldowns[k] -= 1; });
          logMech(state, '✨ [进化·星轨共鸣缩冷] 反应为队友全技能冷却 -1！');
          return { triggered: true };
        }
      }
    },

    grok_vamp: {
      branchA: {
        evoId: 'evo_grok_vamp_a', name: '血雾化蝠规避', hook: 'on_hurt',
        desc: '受击时若场上有流血敌人，立即吸回 6 HP 并后撤 1 格',
        apply(state, ctx) {
          const { unit } = ctx;
          const hasB = (state.enemies || []).some((e) => !e.dead && Array.isArray(e.dots) && e.dots.some((d) => d.type === 'bleed'));
          if (!hasB) return null;
          safeHeal(state, unit, 6);
          safeMove(state, unit, 1);
          logMech(state, '🦇 [进化·血雾化蝠规避] 汲取流血回血 +6 并化蝠后撤 1 格！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_grok_vamp_b', name: '腥红瘟疫传染', hook: 'on_kill',
        desc: '击杀流血目标时将其流血传染给全体存活敌人（每回合3点·2回合）',
        apply(state, ctx) {
          (state.enemies || []).forEach((e) => { if (!e.dead && !e.isCorpse) addDot(e, 'bleed', 3, 2); });
          logMech(state, '🦇 [进化·腥红瘟疫传染] 击杀将流血扩散至敌方全员！');
          return { triggered: true };
        }
      }
    },

    sd_seed: {
      branchA: {
        evoId: 'evo_sd_seed_a', name: '元素残余链爆', hook: 'on_reaction',
        desc: '反应残余溢出时顺带削弱目标护甲 -14%（2回合）并附着感电',
        apply(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          pushMod(target, 'prot', -14, 2, '催化蚀甲', 'evo_sd_a:prot');
          if (!target.elements) target.elements = {};
          target.elements.shock = 2;
          logMech(state, '🌱 [进化·元素残余链爆] 反应追加蚀甲 -14% 与感电！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_sd_seed_b', name: '孢子温床回生', hook: 'on_turn_start',
        desc: '每回合初若敌方有 >=2 个不同元素附着，全队回血 +4 且减压 3',
        apply(state, ctx) {
          const elems = new Set();
          (state.enemies || []).forEach((e) => {
            if (!e.dead && e.elements) Object.keys(e.elements).forEach((k) => { if (e.elements[k] > 0) elems.add(k); });
          });
          if (elems.size < 2) return null;
          (state.heroes || []).forEach((h) => { if (!h.dead) { safeHeal(state, h, 4); safeStress(state, h, -3, '孢子温床'); } });
          logMech(state, '🌱 [进化·孢子温床回生] 双元素共鸣令全队回血 +4 / 减压 3！');
          return { triggered: true };
        }
      }
    },

    minimax_conch: {
      branchA: {
        evoId: 'evo_minimax_conch_a', name: '潮汐逆流拉阵', hook: 'on_hit',
        desc: '命中后排敌人时将其拉前 1 格并赋予冻结元素（2回合）',
        apply(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead || (target.rank || 1) < 3) return null;
          safeMove(state, target, -1);
          if (!target.elements) target.elements = {};
          target.elements.freeze = 2;
          logMech(state, '🐚 [进化·潮汐逆流拉阵] 浪潮拉前敌人 1 格并挂冻结！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_minimax_conch_b', name: '海螺安魂回声', hook: 'on_turn_start',
        desc: '若有队友压力 >=45，自动为其减压 8 并赋予1回合+8 护盾',
        apply(state, ctx) {
          const ally = (state.heroes || []).find((h) => !h.dead && (h.stress || 0) >= 45);
          if (!ally) return null;
          safeStress(state, ally, -8, '海螺回声');
          ally.shield = Math.min(Math.round((ally.maxHp || 50) * 0.6), (ally.shield || 0) + 8);
          logMech(state, '🐚 [进化·海螺安魂回声] 为高压队友减压 8 并套 +8 护盾！');
          return { triggered: true };
        }
      }
    },

    kimi_moon: {
      branchA: {
        evoId: 'evo_kimi_moon_a', name: '月影反潜追刃', hook: 'on_hit',
        desc: '破除目标潜行或命中标记目标时，立刻回火把 +6 且自身后撤 1 格',
        apply(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || (!target.marked && !(target.stealth > 0))) return null;
          target.stealth = 0;
          safeTorch(state, 6);
          safeMove(state, unit, 1);
          logMech(state, '🌙 [进化·月影反潜追刃] 破隐回光 +6 并轻步后撤 1 格！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_kimi_moon_b', name: '双标连环悬赏', hook: 'on_kill',
        desc: '击杀时同时标记 2 名存活敌人（2回合）并掠金 +60G',
        apply(state, ctx) {
          const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse).slice(0, 2);
          if (!living.length) return null;
          living.forEach((e) => { e.marked = Math.max(e.marked || 0, 2); });
          state.bonusGold = (state.bonusGold || 0) + 60;
          logMech(state, '🌙 [进化·双标连环悬赏] 击杀连标 2 敌并追加 +60G 悬赏！');
          return { triggered: true };
        }
      }
    },

    glm_fox: {
      branchA: {
        evoId: 'evo_glm_fox_a', name: '九尾暗影置换', hook: 'on_hit',
        desc: '潜行状态下命中目标后与目标互换减益并夺取 +8 护盾',
        apply(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || !(unit.stealth > 0)) return null;
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 8);
          pushMod(target, 'acc', -12, 2, '狐火障目', 'evo_fox_a:acc');
          logMech(state, '🦊 [进化·九尾暗影置换] 潜行奇袭夺取 +8 护盾并致盲目标！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_glm_fox_b', name: '熄灯狐雾遁形', hook: 'on_turn_start',
        desc: '火把 <=40 起手赋予全队1回合闪避 +10 且自身自动进潜行',
        apply(state, ctx) {
          const { unit } = ctx;
          if ((state.torch == null ? 60 : state.torch) > 40) return null;
          unit.stealth = Math.max(unit.stealth || 0, 1);
          (state.heroes || []).forEach((h) => { if (!h.dead) pushMod(h, 'dodge', 10, 1, '狐雾隐形', 'evo_fox_b:dodge'); });
          logMech(state, '🦊 [进化·熄灯狐雾遁形] 暗光起手进潜行并全队闪避 +10！');
          return { triggered: true };
        }
      }
    },

    qwen_summon: {
      branchA: {
        evoId: 'evo_qwen_summon_a', name: '矩阵分流拦截', hook: 'on_hurt',
        desc: '受击时召唤微蜂反击攻击者 7 真伤并挂感电（2回合）',
        apply(state, ctx) {
          const { attacker } = ctx;
          if (!attacker || attacker.dead) return null;
          dealTrueDmg(attacker, 7);
          if (!attacker.elements) attacker.elements = {};
          attacker.elements.shock = 2;
          logMech(state, '🐝 [进化·矩阵分流拦截] 护航蜂群反击 7 真伤并挂感电！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_qwen_summon_b', name: '蜂群清尸转化', hook: 'on_turn_start',
        desc: '场上存在尸体时拆解尸体转化为全队 +6 护盾并火把 +5',
        apply(state, ctx) {
          const corpse = (state.enemies || []).find((e) => e.isCorpse);
          if (!corpse) return null;
          corpse.isCorpse = false;
          corpse.dead = true;
          (state.heroes || []).forEach((h) => { if (!h.dead) h.shield = Math.min(Math.round((h.maxHp || 50) * 0.6), (h.shield || 0) + 6); });
          safeTorch(state, 5);
          logMech(state, '🐝 [进化·蜂群清尸转化] 拆解尸体化作全队 +6 护盾与火把 +5！');
          return { triggered: true };
        }
      }
    },

    wenxin_antique: {
      branchA: {
        evoId: 'evo_wenxin_antique_a', name: '碎瓷震荡反甲', hook: 'on_hurt',
        desc: '受击时若护盾存在，崩瓷对全体敌人造成 5 真伤并降闪 -8',
        apply(state, ctx) {
          const { unit } = ctx;
          if (!(unit.shield > 0)) return null;
          (state.enemies || []).forEach((e) => { if (!e.dead && !e.isCorpse) { dealTrueDmg(e, 5); pushMod(e, 'dodge', -8, 1, '碎瓷划伤', 'evo_wnx_a:dodge'); } });
          logMech(state, '🏺 [进化·碎瓷震荡反甲] 护盾崩瓷溅射敌全体 5 真伤！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_wenxin_antique_b', name: '青花古韵定心', hook: 'on_turn_start',
        desc: '偶数回合自动为最残血队友套 +10 护盾并赋予抗移位 +50%',
        apply(state, ctx) {
          if ((state.round || 1) % 2 !== 0) return null;
          const low = (state.heroes || []).filter((h) => !h.dead).sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
          if (!low) return null;
          low.shield = Math.min(Math.round((low.maxHp || 50) * 0.6), (low.shield || 0) + 10);
          pushMod(low, 'res_move', 50, 1, '青花镇位', 'evo_wnx_b:rm');
          logMech(state, '🏺 [进化·青花古韵定心] 偶数回合为残血队友套 +10 护盾并抗移位！');
          return { triggered: true };
        }
      }
    },

    mistral_baguette: {
      branchA: {
        evoId: 'evo_mistral_baguette_a', name: '华尔兹穿插换位', hook: 'on_hit',
        desc: '暴击时强制与身前/身后队友换位并双双获得1回合闪避 +12',
        apply(state, ctx) {
          const { unit, isCrit } = ctx;
          if (!isCrit) return null;
          safeMove(state, unit, (unit.rank || 1) <= 2 ? 1 : -1);
          pushMod(unit, 'dodge', 12, 1, '华尔兹滑步', 'evo_mis_a:dodge');
          logMech(state, '🥖 [进化·华尔兹穿插换位] 暴击换位并获1回合闪避 +12！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_mistral_baguette_b', name: '断头台连斩刷新', hook: 'on_kill',
        desc: '1–2 号位击杀敌人时刷新自身所有技能冷却 并恢复1回合反击',
        apply(state, ctx) {
          const { unit } = ctx;
          if ((unit.rank || 1) > 2) return null;
          if (unit.cooldowns) Object.keys(unit.cooldowns).forEach((k) => { unit.cooldowns[k] = 0; });
          unit.riposteTurns = Math.max(unit.riposteTurns || 0, 1);
          logMech(state, '🥖 [进化·断头台连斩刷新] 前排击杀全部冷却 清零并获1回合反击！');
          return { triggered: true };
        }
      }
    },

    llama_alpaca: {
      branchA: {
        evoId: 'evo_llama_alpaca_a', name: '咒缚连锁拖拽', hook: 'on_hit',
        desc: '高压 >=35 命中时将敌人向前拉 1 格并施加2回合禁位移锚定',
        apply(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || (unit.stress || 0) < 35) return null;
          safeMove(state, target, -1);
          pushMod(target, 'res_move', -40, 2, '咒链拖拽', 'evo_lla_a:rm');
          logMech(state, '🦙 [进化·咒缚连锁拖拽] 高压锁链拉前目标 1 格！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_llama_alpaca_b', name: '苦痛转化圣歌', hook: 'on_hurt',
        desc: '受击且自身压力 >=40 时为其余队友各减压 5 并火把 +5',
        apply(state, ctx) {
          const { unit } = ctx;
          if ((unit.stress || 0) < 40) return null;
          (state.heroes || []).forEach((h) => { if (!h.dead && h !== unit) safeStress(state, h, -5, '牧歌代受'); });
          safeTorch(state, 5);
          logMech(state, '🦙 [进化·苦痛转化圣歌] 高压受击代队友分担减压 5 并回光 +5！');
          return { triggered: true };
        }
      }
    },

    longcat_hunter: {
      branchA: {
        evoId: 'evo_longcat_hunter_a', name: '破蓄追魂连弩', hook: 'on_hit',
        desc: '命中体型 >=2 或 Boss 目标时顺带震落其蓄力并附着流血（每回合4点·2回合）',
        apply(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead || ((target.size || 1) < 2 && target.tier !== 'boss')) return null;
          if (target.bossTelegraph) target.bossTelegraph = null;
          addDot(target, 'bleed', 4, 2);
          logMech(state, '🏹 [进化·破蓄追魂连弩] 巨兽目标流血并瓦解蓄力！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_longcat_hunter_b', name: '猎场篝火铁壁', hook: 'on_turn_start',
        desc: '场上有 Boss 或巨兽时，回合初自动回火把 +6 且全队抗移位 +30%',
        apply(state, ctx) {
          const hasGiant = (state.enemies || []).some((e) => !e.dead && !e.isCorpse && ((e.size || 1) >= 2 || e.tier === 'boss'));
          if (!hasGiant) return null;
          safeTorch(state, 6);
          (state.heroes || []).forEach((h) => { if (!h.dead) pushMod(h, 'res_move', 30, 1, '猎场扎营', 'evo_lct_b:rm'); });
          logMech(state, '🏹 [进化·猎场篝火铁壁] 面对巨兽回光 +6 且全队抗移位 +30%！');
          return { triggered: true };
        }
      }
    },

    mimo_jester: {
      branchA: {
        evoId: 'evo_mimo_jester_a', name: '连锁乱阵傀儡戏', hook: 'on_hit',
        desc: '命中后强制互换目标与相邻敌人站位并施加2回合失神破绽（闪避 -15）',
        apply(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          safeMove(state, target, (target.rank || 1) <= 2 ? 1 : -1);
          pushMod(target, 'dodge', -15, 2, '失神破绽', 'evo_mim_a:dodge');
          logMech(state, '🎭 [进化·连锁乱阵傀儡戏] 强制错位并挂2回合失神破绽！');
          return { triggered: true };
        }
      },
      branchB: {
        evoId: 'evo_mimo_jester_b', name: '终幕安可狂欢', hook: 'on_kill',
        desc: '击杀目标后立刻跃回 4 号位、全队减压 8 且全队下回合暴击 +10%',
        apply(state, ctx) {
          const { unit } = ctx;
          unit.rank = 4;
          (state.heroes || []).forEach((h) => {
            if (!h.dead) {
              safeStress(state, h, -8, '终幕狂欢');
              pushMod(h, 'crit', 10, 1, '安可高潮', 'evo_mim_b:crit');
            }
          });
          logMech(state, '🎭 [进化·终幕安可狂欢] 击杀跃回 4 位，全队减压 8 / 暴击 +10%！');
          return { triggered: true };
        }
      }
    }
  });

  function dispatchHeroEvolution(state, hook, ctx) {
    if (!state || !ctx || !ctx.unit || ctx.unit.side !== 'hero' || ctx.unit.dead) {
      return { dmgMul: 1 };
    }
    const depth = state._mechDepth || 0;
    if (depth >= 2) return { dmgMul: 1 };

    const unit = ctx.unit;
    const spec = HERO_EVO_MATRIX[unit.id];
    if (!spec) return { dmgMul: 1 };

    const branchKey = unit.evoBranch === 'branchB' ? 'branchB' : (unit.evoBranch === 'branchA' ? 'branchA' : null);
    if (!branchKey || !spec[branchKey]) return { dmgMul: 1 };

    const entry = spec[branchKey];
    if (entry.hook !== hook) return { dmgMul: 1 };

    const round = state.round || 1;
    if (!unit._evoIcd) unit._evoIcd = Object.create(null);
    const icdKey = `${entry.evoId}:${round}`;
    if (unit._evoIcd[icdKey]) return { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      _activeEvoId = entry.evoId;
      let r;
      try { r = entry.apply(state, ctx); } finally { _activeEvoId = null; }
      if (r && r.triggered) {
        unit._evoIcd[icdKey] = true;
        if (state.stats) {
          state.stats.mechTriggers = (state.stats.mechTriggers || 0) + 1;
          state.stats.evoTriggers = (state.stats.evoTriggers || 0) + 1;
        }
      }
    } finally {
      state._mechDepth = depth;
    }
    return { dmgMul: 1 };
  }

  const api = {
    HERO_EVO_MATRIX,
    EVO_EN_MAP,
    getEvoBranchDisplay,
    dispatchHeroEvolution
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDHeroEvoMatrix = api;
})(typeof window !== 'undefined' ? window : globalThis);
