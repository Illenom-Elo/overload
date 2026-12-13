/* ============================================================================
 * dd_set_mechs.js — Stage 3 Round 2: 21 Region Equipment Sets (4p + 6p = 42 Mechs)
 * 21/21 Region Sets in DD_SETS, each with distinct 4-piece tactical trigger +
 * distinct 6-piece keystone rule override (42 unique IDs, 42 unique function bodies,
 * 0 shared branches, per-round ICD, _mechDepth <= 2 guard).
 * Hook-in: 1 line before dispatchSetProcs early-exit guard in dd_combat_engine.js
 * ============================================================================ */
(function (global) {
  'use strict';

  function getRegionSetCounts(unit) {
    const counts = Object.create(null);
    if (!unit) return counts;
    if (unit.equipment && typeof unit.equipment === 'object') {
      Object.values(unit.equipment).forEach((v) => {
        if (v && typeof v === 'object' && typeof v.setId === 'string' && !v.setId.startsWith('set_cls_')) {
          counts[v.setId] = (counts[v.setId] || 0) + 1;
        }
      });
    }
    if (unit.eqBonus && Array.isArray(unit.eqBonus.activeSets)) {
      unit.eqBonus.activeSets.forEach((s) => {
        if (s && typeof s === 'object') {
          const sid = s.setId || s.id;
          const cnt = s.count || s.pieces || 0;
          if (sid && !sid.startsWith('set_cls_')) {
            counts[sid] = Math.max(counts[sid] || 0, cnt);
          }
        }
      });
    }
    return counts;
  }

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

  function logMech(state, msg) {
    if (state && Array.isArray(state.log)) {
      state.log.push({ round: state.round || 1, msg });
    }
  }

  const REGION_SET_MECHS = Object.freeze({
    // ===== 1. Northern Frost (3 sets) =====
    set_nf_ragnarok: {
      p4: {
        uniqueMechId: 's4_nf_ragnarok',
        hook: 'on_hit',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || !target.elements || !(target.elements.freeze >= 2)) return null;
          if ((state.torch == null ? 60 : state.torch) > 45 || (unit.shield || 0) > 0 || (unit.hp || 0) > Math.round((unit.maxHp || 50) * 0.5)) return null;
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 6);
          logMech(state, '❄️ [诸神黄昏4件] 半血无盾命中深冻目标凝霜获 +6 护盾！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_nf_ragnarok',
        hook: 'on_attack_pre',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || !target.elements || !(target.elements.freeze >= 2)) return null;
          if ((state.torch == null ? 60 : state.torch) > 45 || (target.hp || 0) > Math.round((target.maxHp || 50) * 0.4)) return null;
          pushMod(unit, 'armorPen', 25, 1, '黄昏碎冰', 's6_rag:pen');
          safeTorch(state, -4);
          logMech(state, '❄️ [诸神黄昏6件] 暮光下处决残血深冻目标增伤 +25% 且穿甲 +25%，火把 -4！');
          return { triggered: true, dmgMul: 1.25 };
        }
      }
    },

    set_nf_blackwood: {
      p4: {
        uniqueMechId: 's4_nf_blackwood',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          addDot(target, 'blight', 3, 2);
          logMech(state, '🌲 [黑森巫木4件] 命中附带 2T 腐毒（3/T）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_nf_blackwood',
        hook: 'on_reaction',
        run(state, ctx) {
          const { unit } = ctx;
          (state.enemies || []).forEach((e) => {
            if (!e.dead && !e.isCorpse) pushMod(e, 'dodge', -12, 2, '黑森瘴气', 's6_bw:dodge');
          });
          safeStress(state, unit, 3, '巫木低语');
          logMech(state, '🌲 [黑森巫木6件] 反应弥散瘴气令敌全体降闪 -12（2T），自身 +3 压力！');
          return { triggered: true };
        }
      }
    },

    set_nf_rune: {
      p4: {
        uniqueMechId: 's4_nf_rune',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((state.round || 1) % 2 !== 1) return null;
          pushMod(unit, 'acc', 8, 1, '古符校准', 's4_rune:acc');
          logMech(state, '🪨 [霜林卢恩4件] 奇数回合刻符命中 +8！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_nf_rune',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit, attacker } = ctx;
          if (!attacker || attacker.dead) return null;
          dealTrueDmg(attacker, 7);
          pushMod(unit, 'spd', -2, 1, '符阵沉锚', 's6_rune:spd');
          logMech(state, '🪨 [霜林卢恩6件] 受击引爆护符反伤 7 真伤，自身 1T 速度 -2！');
          return { triggered: true };
        }
      }
    },

    // ===== 2. Celtic Mists (3 sets) =====
    set_cm_balor: {
      p4: {
        uniqueMechId: 's4_cm_balor',
        hook: 'on_hit',
        run(state, ctx) {
          const { target, isCrit } = ctx;
          if (!target || target.dead || !isCrit) return null;
          addDot(target, 'burn', 4, 2);
          logMech(state, '👁️ [巴罗尔魔眼4件] 暴击凝视附加灼烧（4/2T）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_cm_balor',
        hook: 'on_attack_pre',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || (target.rank || 1) < 3) return null;
          safeStress(state, unit, 4, '魔眼灼魂');
          logMech(state, '👁️ [巴罗尔魔眼6件] 狙击后排增伤 +26%，自身 +4 压力！');
          return { triggered: true, dmgMul: 1.26 };
        }
      }
    },

    set_cm_druid: {
      p4: {
        uniqueMechId: 's4_cm_druid',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((unit.hp || 0) >= (unit.maxHp || 50)) return null;
          safeHeal(state, unit, 5);
          logMech(state, '🌿 [德鲁伊古林4件] 回合初自然再生回血 +5！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_cm_druid',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          const hurt = (state.heroes || []).find((h) => !h.dead && Array.isArray(h.dots) && h.dots.length > 0);
          if (!hurt) return null;
          hurt.dots.shift();
          pushMod(unit, 'dmgPct', -10, 1, '森灵净疗', 's6_druid:dmg');
          logMech(state, '🌿 [德鲁伊古林6件] 净化队友 1 层持续伤，自身 1T 攻击 -10%！');
          return { triggered: true };
        }
      }
    },

    set_cm_unseelie: {
      p4: {
        uniqueMechId: 's4_cm_unseelie',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          pushMod(unit, 'dodge', 12, 2, '冬庭幻影', 's4_uns:dodge');
          logMech(state, '🧚 [冬庭妖精4件] 击杀化雾闪避 +12（2T）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_cm_unseelie',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit, attacker } = ctx;
          if (!attacker || attacker.dead) return null;
          pushMod(attacker, 'acc', -15, 2, '妖精戏弄', 's6_uns:acc');
          safeTorch(state, -5);
          logMech(state, '🧚 [冬庭妖精6件] 受击致盲攻击者（命中 -15，2T），火把 -5！');
          return { triggered: true };
        }
      }
    },

    // ===== 3. Mediterranean Hades (3 sets) =====
    set_mh_olympus: {
      p4: {
        uniqueMechId: 's4_mh_olympus',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          if (!target.elements) target.elements = {};
          target.elements.shock = Math.max(target.elements.shock || 0, 2);
          logMech(state, '⚡ [奥林匹斯雷霆4件] 命中附加 2T 感电！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_mh_olympus',
        hook: 'on_reaction',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead) return null;
          dealTrueDmg(target, 11);
          pushMod(unit, 'dodge', -6, 1, '雷霆余震', 's6_oly:dodge');
          logMech(state, '⚡ [奥林匹斯雷霆6件] 反应降雷追加 11 真伤，自身闪避 -6！');
          return { triggered: true };
        }
      }
    },

    set_mh_duat: {
      p4: {
        uniqueMechId: 's4_mh_duat',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((unit.stress || 0) < 30) return null;
          safeStress(state, unit, -5, '杜阿特冥秤');
          logMech(state, '⚖️ [杜阿特冥界4件] 高压起手安魂减压 5！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_mh_duat',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          (state.heroes || []).forEach((h) => {
            if (!h.dead) safeHeal(state, h, 6);
          });
          safeTorch(state, -5);
          logMech(state, '⚖️ [杜阿特冥界6件] 击杀渡魂令全队回血 +6，火把 -5！');
          return { triggered: true };
        }
      }
    },

    set_mh_styx: {
      p4: {
        uniqueMechId: 's4_mh_styx',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit } = ctx;
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 7);
          logMech(state, '🌊 [冥河渡舟4件] 受击冥水护体获 +7 护盾！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_mh_styx',
        hook: 'on_attack_pre',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || (target.hp || 0) > (target.maxHp || 50) * 0.45) return null;
          safeStress(state, unit, 3, '冥河索命');
          logMech(state, '🌊 [冥河渡舟6件] 目标残血 <=45% 增伤 +28%，自身 +3 压力！');
          return { triggered: true, dmgMul: 1.28 };
        }
      }
    },

    // ===== 4. Ancient Cradle (3 sets) =====
    set_ac_babylon: {
      p4: {
        uniqueMechId: 's4_ac_babylon',
        hook: 'on_turn_start',
        run(state, ctx) {
          if ((state.round || 1) !== 1) return null;
          safeTorch(state, 10);
          logMech(state, '🏛️ [巴比伦天梯4件] 首回合圣火增辉 +10！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ac_babylon',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((state.torch == null ? 60 : state.torch) < 70) return null;
          (state.heroes || []).forEach((h) => {
            if (!h.dead) pushMod(h, 'dmgPct', 12, 1, '巴比伦金辉', 's6_bab:dmg');
          });
          safeTorch(state, -8);
          logMech(state, '🏛️ [巴比伦天梯6件] 高光 >=70 赋予全队攻击 +12%，消耗火把 -8！');
          return { triggered: true };
        }
      }
    },

    set_ac_asura: {
      p4: {
        uniqueMechId: 's4_ac_asura',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit } = ctx;
          pushMod(unit, 'dmgPct', 16, 1, '阿修罗战血', 's4_asu:dmg');
          logMech(state, '🔥 [阿修罗修罗4件] 受击激怒下回合伤害 +16%！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ac_asura',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          if (unit.cooldowns && typeof unit.cooldowns === 'object') {
            Object.keys(unit.cooldowns).forEach((k) => {
              if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
            });
          }
          safeStress(state, unit, 5, '修罗杀意');
          logMech(state, '🔥 [阿修罗修罗6件] 击杀全技能 CD -1，自身 +5 压力！');
          return { triggered: true };
        }
      }
    },

    set_ac_naga: {
      p4: {
        uniqueMechId: 's4_ac_naga',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          pushMod(target, 'prot', -10, 2, '那伽毒蚀', 's4_naga:prot');
          logMech(state, '🐍 [那伽蛇神4件] 命中削弱目标护甲 -10%（2T）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ac_naga',
        hook: 'on_attack_pre',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || !Array.isArray(target.dots) || !target.dots.length) return null;
          pushMod(unit, 'dodge', -6, 1, '蛇影缠袭', 's6_naga:dodge');
          logMech(state, '🐍 [那伽蛇神6件] 对带持续伤目标增伤 +24%，自身闪避 -6！');
          return { triggered: true, dmgMul: 1.24 };
        }
      }
    },

    // ===== 5. Yomi Hyakki (3 sets) =====
    set_yh_orochi: {
      p4: {
        uniqueMechId: 's4_yh_orochi',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          addDot(target, 'bleed', 3, 2);
          logMech(state, '🐉 [八岐大蛇4件] 命中撕裂附加流血（3/2T）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_yh_orochi',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          safeHeal(state, unit, 10);
          pushMod(unit, 'dmgPct', 18, 2, '八首吞噬', 's6_oro:dmg');
          safeStress(state, unit, 5, '蛇怨反噬');
          logMech(state, '🐉 [八岐大蛇6件] 击杀吞魂回血 +10 且增伤 +18%（2T），自身 +5 压力！');
          return { triggered: true };
        }
      }
    },

    set_yh_kitsune: {
      p4: {
        uniqueMechId: 's4_yh_kitsune',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((state.torch == null ? 60 : state.torch) > 45) return null;
          pushMod(unit, 'crit', 10, 1, '妖狐魅影', 's4_kit:crit');
          logMech(state, '🦊 [玉藻妖狐4件] 暗光 <=45 暴击 +10%！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_yh_kitsune',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit } = ctx;
          unit.stealth = Math.max(unit.stealth || 0, 1);
          safeTorch(state, -6);
          logMech(state, '🦊 [玉藻妖狐6件] 受击幻化狐火潜行 1T，火把 -6！');
          return { triggered: true };
        }
      }
    },

    set_yh_raijin: {
      p4: {
        uniqueMechId: 's4_yh_raijin',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          pushMod(unit, 'spd', 2, 1, '雷神太鼓', 's4_rai:spd');
          logMech(state, '🥁 [雷神太鼓4件] 敲响雷鼓速度 +2！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_yh_raijin',
        hook: 'on_reaction',
        run(state, ctx) {
          const { unit } = ctx;
          (state.enemies || []).forEach((e) => {
            if (!e.dead && !e.isCorpse) dealTrueDmg(e, 6);
          });
          pushMod(unit, 'prot', -8, 1, '雷鼓震裂', 's6_rai:prot');
          logMech(state, '🥁 [雷神太鼓6件] 反应引发全场落雷 6 真伤，自身护甲 -8%！');
          return { triggered: true };
        }
      }
    },

    // ===== 6. Mesoamerica Eclipse (3 sets) =====
    set_me_bloodsun: {
      p4: {
        uniqueMechId: 's4_me_bloodsun',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((unit.hp || 0) <= 6) return null;
          unit.hp = Math.max(1, (unit.hp || 1) - 3);
          safeTorch(state, 8);
          logMech(state, '☀️ [血阳祭典4件] 献血 3 HP 燃亮火把 +8！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_me_bloodsun',
        hook: 'on_attack_pre',
        run(state, ctx) {
          const { unit } = ctx;
          if ((unit.hp || 0) > (unit.maxHp || 50) * 0.65) return null;
          safeStress(state, unit, 4, '血日狂热');
          logMech(state, '☀️ [血阳祭典6件] 血量 <=65% 触发血日增伤 +27%，自身 +4 压力！');
          return { triggered: true, dmgMul: 1.27 };
        }
      }
    },

    set_me_mirror: {
      p4: {
        uniqueMechId: 's4_me_mirror',
        hook: 'on_hurt',
        run(state, ctx) {
          const { attacker } = ctx;
          if (!attacker || attacker.dead) return null;
          pushMod(attacker, 'dmgPct', -14, 1, '黑曜镜映', 's4_mir:dmg');
          logMech(state, '🪞 [黑曜烟镜4件] 受击反照令攻击者下击降伤 -14%！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_me_mirror',
        hook: 'on_hit',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead) return null;
          safeMove(state, target, 1);
          pushMod(unit, 'acc', -5, 1, '镜界折射', 's6_mir:acc');
          logMech(state, '🪞 [黑曜烟镜6件] 命中折射击退目标 1 格，自身命中 -5！');
          return { triggered: true };
        }
      }
    },

    set_me_jade: {
      p4: {
        uniqueMechId: 's4_me_jade',
        hook: 'on_reaction',
        run(state, ctx) {
          const { unit } = ctx;
          safeHeal(state, unit, 6);
          logMech(state, '🟢 [翡翠葬玉4件] 反应玉气回春自回 +6 HP！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_me_jade',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((state.round || 1) % 2 !== 0) return null;
          (state.heroes || []).forEach((h) => {
            if (!h.dead) h.shield = Math.min(Math.round((h.maxHp || 50) * 0.6), (h.shield || 0) + 6);
          });
          pushMod(unit, 'spd', -2, 1, '玉甲镇身', 's6_jade:spd');
          logMech(state, '🟢 [翡翠葬玉6件] 偶数回合全队获 +6 护盾，自身 1T 速度 -2！');
          return { triggered: true };
        }
      }
    },

    // ===== 7. R'lyeh Abyss (3 sets) =====
    set_ra_cthulhu: {
      p4: {
        uniqueMechId: 's4_ra_cthulhu',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((state.torch == null ? 60 : state.torch) > 35) return null;
          pushMod(unit, 'dmgPct', 16, 1, '旧日梦呓', 's4_cth:dmg');
          logMech(state, '🐙 [克苏鲁深梦4件] 极暗 <=35 攻击 +16%！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ra_cthulhu',
        hook: 'on_attack_pre',
        run(state, ctx) {
          const { unit } = ctx;
          if ((state.torch == null ? 60 : state.torch) > 35) return null;
          safeStress(state, unit, 6, '不可名状');
          logMech(state, '🐙 [克苏鲁深梦6件] 极暗唤梦增伤 +30%，自身 +6 压力！');
          return { triggered: true, dmgMul: 1.30 };
        }
      }
    },

    set_ra_hastur: {
      p4: {
        uniqueMechId: 's4_ra_hastur',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          target.marked = Math.max(target.marked || 0, 2);
          logMech(state, '👑 [黄衣之王4件] 命中烙印黄印（2T 标记）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ra_hastur',
        hook: 'on_reaction',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead) return null;
          pushMod(target, 'spd', -4, 2, '卡尔克萨迟滞', 's6_has:spd');
          dealTrueDmg(target, 9);
          safeStress(state, unit, 5, '黄印回响');
          logMech(state, '👑 [黄衣之王6件] 反应迟滞目标速 -4 并追加 9 真伤，自身 +5 压力！');
          return { triggered: true };
        }
      }
    },

    set_ra_yog: {
      p4: {
        uniqueMechId: 's4_ra_yog',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          pushMod(unit, 'spd', 4, 1, '门扉跃迁', 's4_yog:spd');
          logMech(state, '🌀 [犹格门扉4件] 击杀时空折跃速度 +4！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ra_yog',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((state.round || 1) % 3 !== 0) return null;
          if (unit.cooldowns && typeof unit.cooldowns === 'object') {
            Object.keys(unit.cooldowns).forEach((k) => {
              if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
            });
          }
          safeStress(state, unit, 5, '时空裂隙');
          logMech(state, '🌀 [犹格门扉6件] 每 3 回合全技能 CD -1，自身 +5 压力！');
          return { triggered: true };
        }
      }
    }
  });

  function dispatchRegionSetMech(state, hook, ctx) {
    if (!state || !ctx || !ctx.unit || ctx.unit.side !== 'hero' || ctx.unit.dead) {
      return { dmgMul: 1 };
    }
    const depth = state._mechDepth || 0;
    if (depth >= 2) return { dmgMul: 1 };

    const unit = ctx.unit;
    const counts = getRegionSetCounts(unit);
    const setIds = Object.keys(counts);
    if (setIds.length === 0) return { dmgMul: 1 };

    const round = state.round || 1;
    if (!unit._setMechIcd) unit._setMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      for (let i = 0; i < setIds.length; i++) {
        const sid = setIds[i];
        const cnt = counts[sid] || 0;
        const spec = REGION_SET_MECHS[sid];
        if (!spec) continue;

        const tiers = [];
        if (cnt >= 4 && spec.p4) tiers.push(spec.p4);
        if (cnt >= 6 && spec.p6) tiers.push(spec.p6);

        for (let t = 0; t < tiers.length; t++) {
          const entry = tiers[t];
          if (entry.hook !== hook) continue;
          const icdKey = `${entry.uniqueMechId}:${round}`;
          if (unit._setMechIcd[icdKey]) continue;

          const r = entry.run(state, ctx);
          if (r && r.triggered) {
            unit._setMechIcd[icdKey] = true;
            if (state.stats) {
              state.stats.mechTriggers = (state.stats.mechTriggers || 0) + 1;
            }
            if (typeof r.dmgMul === 'number' && r.dmgMul > 0) {
              out.dmgMul *= r.dmgMul;
            }
          }
        }
      }
    } finally {
      state._mechDepth = depth;
    }
    return out;
  }

  const api = {
    REGION_SET_MECHS,
    dispatchRegionSetMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDSetMechs = api;
})(typeof window !== 'undefined' ? window : globalThis);
