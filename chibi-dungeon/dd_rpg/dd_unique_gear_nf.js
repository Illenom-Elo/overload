/* ============================================================================
 * dd_unique_gear_nf.js — Northern Frost (极北霜林) 20 Independent Gear Mechs
 * 10 Mythic (northern_frost_eq_01..10) + 10 Legendary (northern_frost_eq_11..20)
 * Anti-Homogenization Hard Gate: 20/20 unique IDs, 20/20 distinct triggers,
 * 20/20 distinct behavior overrides + costs, 0 shared logic branches.
 * Hook-in: 1 line before dispatchSetProcs early-exit guard in dd_combat_engine.js
 * ============================================================================ */
(function (global) {
  'use strict';

  function getEquippedItemIds(unit) {
    const out = [];
    if (!unit || !unit.equipment || typeof unit.equipment !== 'object') return out;
    const vals = Object.values(unit.equipment);
    for (let i = 0; i < vals.length; i++) {
      const v = vals[i];
      if (!v) continue;
      if (typeof v === 'string') out.push(v);
      else if (typeof v === 'object') {
        const id = v.templateId || v.baseId || v.id;
        if (typeof id === 'string') out.push(id);
      }
    }
    return out;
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

  function _isGearEn() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (typeof window !== 'undefined') {
        if (typeof window.DD_LANG === 'string') return /^en/i.test(window.DD_LANG);
        if (typeof window.__DD_LANG === 'string') return /^en/i.test(window.__DD_LANG);
        if (typeof window.__DD_LANG__ === 'string') return /^en/i.test(window.__DD_LANG__);
      }
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        var savedLang = localStorage.getItem('dd_lang') || localStorage.getItem('overload_dd_lang_v1');
        if (savedLang) return /^en/i.test(savedLang);
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) {}
    return false;
  }

  var _GEAR_HOOK_EN = {
    on_hit: 'On Hit', on_hurt: 'When Hit', on_turn_start: 'Turn Start',
    on_attack_pre: 'Pre-Attack', on_kill: 'On Kill', on_reaction: 'On Reaction',
    on_heal: 'On Heal', on_round_end: 'Round End', on_crit: 'On Crit',
    on_dodge: 'On Dodge', on_stress: 'On Stress', on_ally_hurt: 'Ally Hit'
  };
  var _activeGearItemId = null;
  var _activeGearHook = null;

  var _GEAR_REG_EN = {
    yomi_hyakki: 'Yomi', mediterranean_hades: 'Mediterranean', rlyeh_abyss: "R'lyeh",
    ancient_cradle: 'Ancient Cradle', mesoamerica_eclipse: 'Mesoamerica',
    northern_frost: 'Northern Frost', celtic_mists: 'Celtic Mists'
  };
  function _resolveGearEnName(itemId) {
    try {
      if (itemId && global && global.DDI18n && typeof global.DDI18n.equipName === 'function') {
        var loc = global.DDI18n.equipName(itemId);
        if (loc && !/[\u4e00-\u9fff]/.test(loc)) return loc;
      }
    } catch (_) {}
    var m = String(itemId || '').match(/^([a-z_]+)_eq_(\d+)$/);
    if (m) {
      var reg = _GEAR_REG_EN[m[1]] || m[1].replace(/_/g, ' ');
      var num = parseInt(m[2], 10);
      var tier = num <= 10 ? 'Mythic' : 'Legendary';
      return reg + ' ' + tier + ' Gear #' + m[2];
    }
    return String(itemId || 'Unique Gear').replace(/_/g, ' ');
  }

  function logMech(state, msg) {
    if (state && Array.isArray(state.log)) {
      var outMsg = msg;
      if (_isGearEn() && _activeGearItemId) {
        var gName = _resolveGearEnName(_activeGearItemId);
        var hLabel = _GEAR_HOOK_EN[_activeGearHook] || 'Passive';
        outMsg = '✨ [' + gName + '] ' + hLabel + ' unique gear effect triggered!';
      }
      state.log.push({ round: state.round || 1, msg: outMsg });
    }
  }

  const NF_GEAR_MECHS = Object.freeze({
    // ===== MYTHIC (10) =====
    northern_frost_eq_01: {
      uniqueMechId: 'nf_m01',
      hook: 'on_attack_pre',
      name: '芬里尔噬链狂袭',
      descZh: '血量 ≤60% 触发增伤 +28% 与穿甲 +30%，自身 +5 压力',
      nameEn: "Fenrir Chain-Frenzy",
      descEn: "At <=60% HP: +28% DMG & +30% Armor Pen; self +5 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((unit.hp || 0) > (unit.maxHp || 50) * 0.6) return null;
        pushMod(unit, 'armorPen', 30, 1, '魔狼裂枷', 'nf_m01:pen');
        safeStress(state, unit, 5, '魔狼嗜血');
        logMech(state, '🐺 [芬里尔噬链狂袭] 血量 <=60% 触发增伤 +28% 与穿甲 +30%，自身 +5 压力！');
        return { triggered: true, dmgMul: 1.28 };
      }
    },

    northern_frost_eq_02: {
      uniqueMechId: 'nf_m02',
      hook: 'on_hit',
      name: '耶梦加得环世毒',
      descZh: '剧毒蔓延至相邻敌人，自身1回合速度 -2',
      nameEn: "Jormungandr World-Venom",
      descEn: "Spreads Blight to adjacent enemies; self -2 SPD (1 turn)",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        addDot(target, 'blight', 4, 2);
        const adj = (state.enemies || []).find((e) => !e.dead && !e.isCorpse && Math.abs((e.rank || 1) - (target.rank || 1)) === 1);
        if (adj) addDot(adj, 'blight', 3, 2);
        pushMod(unit, 'spd', -2, 1, '巨蟒盘绕', 'nf_m02:spd');
        logMech(state, '🐍 [耶梦加得环世毒] 剧毒蔓延至相邻敌人，自身1回合速度 -2！');
        return { triggered: true };
      }
    },

    northern_frost_eq_03: {
      uniqueMechId: 'nf_m03',
      hook: 'on_kill',
      name: '海拉冥霜收魂',
      descZh: '击杀令存活敌全员陷入冻结（2回合），火把 -8',
      nameEn: "Hela's Frost Reaping",
      descEn: "On kill: Freeze all surviving foes (2 turns); Torch -8",
      run(state, ctx) {
        const { unit } = ctx;
        (state.enemies || []).forEach((e) => {
          if (!e.dead && !e.isCorpse) {
            if (!e.elements) e.elements = {};
            e.elements.freeze = Math.max(e.elements.freeze || 0, 2);
          }
        });
        safeTorch(state, -8);
        logMech(state, '❄️ [海拉冥霜收魂] 击杀令存活敌全员陷入冻结（2回合），火把 -8！');
        return { triggered: true };
      }
    },

    northern_frost_eq_04: {
      uniqueMechId: 'nf_m04',
      hook: 'on_hurt',
      name: '苏尔特尔烬甲爆',
      descZh: '受击反烧攻击者（每回合5点·2回合）并回火把 +6，自灼 3 生命',
      nameEn: "Surtur Cinder-Mail Burst",
      descEn: "When hit: Burn attacker (5/turn, 2 turns) & +6 Torch; self -3 HP",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        addDot(attacker, 'burn', 5, 2);
        safeTorch(state, 6);
        unit.hp = Math.max(1, (unit.hp || 1) - 3);
        logMech(state, '🔥 [苏尔特尔烬甲爆] 受击反烧攻击者（每回合5点·2回合）并回火把 +6，自灼 3 生命！');
        return { triggered: true };
      }
    },

    northern_frost_eq_05: {
      uniqueMechId: 'nf_m05',
      hook: 'on_reaction',
      name: '尼德霍格噬根腐',
      descZh: '反应啃蚀目标护甲 -18% 并追加 9 真伤，自身 +5 压力',
      nameEn: "Nidhogg Root-Rot",
      descEn: "On Reaction: strip target PROT -18% & deal 9 true DMG; self +5 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        pushMod(target, 'prot', -18, 2, '噬根腐甲', 'nf_m05:prot');
        dealTrueDmg(target, 9);
        safeStress(state, unit, 5, '绝望低语');
        logMech(state, '🐉 [尼德霍格噬根腐] 反应啃蚀目标护甲 -18% 并追加 9 真伤，自身 +5 压力！');
        return { triggered: true };
      }
    },

    northern_frost_eq_06: {
      uniqueMechId: 'nf_m06',
      hook: 'on_turn_start',
      name: '尤弥尔寒冰巨步',
      descZh: '1 号位起手获 +12 护盾与抗移位 +50%，代价闪避 -10',
      nameEn: "Ymir Glacial Stride",
      descEn: "Turn start in Rank 1: +12 Shield & +50% Move Res; self -10 DODGE",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) !== 1) return null;
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 12);
        pushMod(unit, 'res_move', 50, 1, '霜巨定身', 'nf_m06:resMove');
        pushMod(unit, 'dodge', -10, 1, '冰躯沉重', 'nf_m06:dodge');
        logMech(state, '🧊 [尤弥尔寒冰巨步] 1 号位起手获 +12 护盾与抗移位 +50%，代价闪避 -10！');
        return { triggered: true };
      }
    },

    northern_frost_eq_07: {
      uniqueMechId: 'nf_m07',
      hook: 'on_attack_pre',
      name: '奥丁独眼洞悉',
      descZh: '攻击标记目标增伤 +24% 且暴击 +18%，自身 +4 压力',
      nameEn: "Odin's One-Eye Insight",
      descEn: "Attacking Marked foes: +24% DMG & +18% CRIT; self +4 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse || !target.marked) return null;
        pushMod(unit, 'crit', 18, 1, '冈格尼尔必中', 'nf_m07:crit');
        safeStress(state, unit, 4, '献眼代价');
        logMech(state, '👁️ [奥丁独眼洞悉] 攻击标记目标增伤 +24% 且暴击 +18%，自身 +4 压力！');
        return { triggered: true, dmgMul: 1.24 };
      }
    },

    northern_frost_eq_08: {
      uniqueMechId: 'nf_m08',
      hook: 'on_hit',
      name: '堕落雷神链锤',
      descZh: '暴击感电并击退目标 1 格，自身1回合闪避 -8',
      nameEn: "Fallen Thor Chain-Hammer",
      descEn: "Crits inflict Shock & knockback 1 rank; self -8 DODGE (1 turn)",
      run(state, ctx) {
        const { unit, target, isCrit } = ctx;
        if (!target || target.dead || target.isCorpse || !isCrit) return null;
        if (!target.elements) target.elements = {};
        target.elements.shock = Math.max(target.elements.shock || 0, 2);
        safeMove(state, target, 1);
        pushMod(unit, 'dodge', -8, 1, '雷锤僵直', 'nf_m08:dodge');
        logMech(state, '⚡ [堕落雷神链锤] 暴击感电并击退目标 1 格，自身1回合闪避 -8！');
        return { triggered: true };
      }
    },

    northern_frost_eq_09: {
      uniqueMechId: 'nf_m09',
      hook: 'on_turn_start',
      name: '洛基诡计换影',
      descZh: '偶数回合起手换位并潜行 1回合，自身 +4 压力',
      nameEn: "Loki's Trickster Shift",
      descEn: "Even rounds: swap rank & gain Stealth (1 turn); self +4 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.round || 1) % 2 !== 0) return null;
        safeMove(state, unit, (unit.rank || 1) <= 2 ? 1 : -1);
        unit.stealth = Math.max(unit.stealth || 0, 1);
        safeStress(state, unit, 4, '诡计反噬');
        logMech(state, '🃏 [洛基诡计换影] 偶数回合起手换位并潜行 1回合，自身 +4 压力！');
        return { triggered: true };
      }
    },

    northern_frost_eq_10: {
      uniqueMechId: 'nf_m10',
      hook: 'on_kill',
      name: '法夫纳贪金龙息',
      descZh: '击杀掠金 +80G 且增伤 +15%（2回合），承压 +6',
      nameEn: "Fafnir's Greed Breath",
      descEn: "On kill: loot +80G & +15% DMG (2 turns); self +6 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        state.bonusGold = (state.bonusGold || 0) + 80;
        pushMod(unit, 'dmgPct', 15, 2, '龙金贪欲', 'nf_m10:dmg');
        safeStress(state, unit, 6, '龙咒贪念');
        logMech(state, '💰 [法夫纳贪金龙息] 击杀掠金 +80G 且增伤 +15%（2回合），承压 +6！');
        return { triggered: true };
      }
    },

    // ===== LEGENDARY (10) =====
    northern_frost_eq_11: {
      uniqueMechId: 'nf_l11',
      hook: 'on_hurt',
      name: '芭芭雅嘎铁臼碾',
      descZh: '受击震退攻击者 1 格并减速 -3，自身命中 -5',
      nameEn: "Baba Yaga's Iron Mortar",
      descEn: "When hit: knock attacker back 1 rank & -3 SPD; self -5 ACC",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        safeMove(state, attacker, 1);
        pushMod(attacker, 'spd', -3, 1, '铁臼震荡', 'nf_l11:spd');
        pushMod(unit, 'acc', -5, 1, '臼身颠簸', 'nf_l11:acc');
        logMech(state, '🪣 [芭芭雅嘎铁臼碾] 受击震退攻击者 1 格并减速 -3，自身命中 -5！');
        return { triggered: true };
      }
    },

    northern_frost_eq_12: {
      uniqueMechId: 'nf_l12',
      hook: 'on_turn_start',
      name: '黑神暗球吸光',
      descZh: '吞光 -10 换取1回合暴击 +12%',
      nameEn: "Chernobog Light-Eater Orb",
      descEn: "Turn start: drain -10 Torch for +12% CRIT (1 turn)",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) < 40) return null;
        safeTorch(state, -10);
        pushMod(unit, 'crit', 12, 1, '暗球凝神', 'nf_l12:crit');
        logMech(state, '⚫ [黑神暗球吸光] 吞光 -10 换取1回合暴击 +12%！');
        return { triggered: true };
      }
    },

    northern_frost_eq_13: {
      uniqueMechId: 'nf_l13',
      hook: 'on_attack_pre',
      name: '莫拉娜冬镰收割',
      descZh: '对冻结目标增伤 +22%，自身1回合护甲 -6%',
      nameEn: "Morana's Winter Scythe",
      descEn: "+22% DMG vs Frozen targets; self -6% PROT (1 turn)",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if (!target.elements || !(target.elements.freeze > 0)) return null;
        pushMod(unit, 'prot', -6, 1, '冬镰寒脆', 'nf_l13:prot');
        logMech(state, '❄️ [莫拉娜冬镰收割] 对冻结目标增伤 +22%，自身1回合护甲 -6%！');
        return { triggered: true, dmgMul: 1.22 };
      }
    },

    northern_frost_eq_14: {
      uniqueMechId: 'nf_l14',
      hook: 'on_reaction',
      name: '佩伦雷斧劈雷',
      descZh: '反应追加 7 点雷电真伤，自身1回合速度 -2',
      nameEn: "Perun's Thunder Cleave",
      descEn: "On Reaction: deal +7 bonus Lightning true DMG; self -2 SPD (1 turn)",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        dealTrueDmg(target, 7);
        pushMod(unit, 'spd', -2, 1, '雷斧后坐', 'nf_l14:spd');
        logMech(state, '🪓 [佩伦雷斧劈雷] 反应追加 7 点雷电真伤，自身1回合速度 -2！');
        return { triggered: true };
      }
    },

    northern_frost_eq_15: {
      uniqueMechId: 'nf_l15',
      hook: 'on_turn_start',
      name: '斯瓦罗格锻炉护',
      descZh: '前 2 回合淬甲 +12% 且火把 +5，代价闪避 -5',
      nameEn: "Svarog's Forge Guard",
      descEn: "First 2 rounds: +12% PROT & +5 Torch; self -5 DODGE",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.round || 1) > 2) return null;
        pushMod(unit, 'prot', 12, 1, '锻锤淬甲', 'nf_l15:prot');
        safeTorch(state, 5);
        pushMod(unit, 'dodge', -5, 1, '铁砧负重', 'nf_l15:dodge');
        logMech(state, '🔨 [斯瓦罗格锻炉护] 前 2 回合淬甲 +12% 且火把 +5，代价闪避 -5！');
        return { triggered: true };
      }
    },

    northern_frost_eq_16: {
      uniqueMechId: 'nf_l16',
      hook: 'on_hit',
      name: '冰霜渡鸦啄目',
      descZh: '命中后排降命 -12（2回合），火把 -3',
      nameEn: "Frost Raven Eye-Peck",
      descEn: "Hitting backline inflicts -12 ACC (2 turns); Torch -3",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse || (target.rank || 1) < 3) return null;
        pushMod(target, 'acc', -12, 2, '渡鸦盲目', 'nf_l16:acc');
        safeTorch(state, -3);
        logMech(state, '🐦‍⬛ [冰霜渡鸦啄目] 命中后排降命 -12（2回合），火把 -3！');
        return { triggered: true };
      }
    },

    northern_frost_eq_17: {
      uniqueMechId: 'nf_l17',
      hook: 'on_hurt',
      name: '极北狼皮御寒',
      descZh: '受击抖落 1 层持续伤并回血 +5，代价速度 -2',
      nameEn: "Arctic Wolfpelt Coat",
      descEn: "When hit: shed 1 DoT stack & heal +5 HP; self -2 SPD",
      run(state, ctx) {
        const { unit } = ctx;
        if (!Array.isArray(unit.dots) || unit.dots.length === 0) return null;
        unit.dots.shift();
        safeHeal(state, unit, 5);
        pushMod(unit, 'spd', -2, 1, '厚裘拖步', 'nf_l17:spd');
        logMech(state, '🐺 [极北狼皮御寒] 受击抖落 1 层持续伤并回血 +5，代价速度 -2！');
        return { triggered: true };
      }
    },

    northern_frost_eq_18: {
      uniqueMechId: 'nf_l18',
      hook: 'on_turn_start',
      name: '琥珀暖心护符',
      descZh: '压力 ≥30 抚慰减压 6，消耗火把 -3',
      nameEn: "Amber Hearth Talisman",
      descEn: "At >=30 Stress: relieve 6 Stress at turn start; Torch -3",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.stress || 0) < 30) return null;
        safeStress(state, unit, -6, '琥珀安抚');
        safeTorch(state, -3);
        logMech(state, '🟠 [琥珀暖心护符] 压力 >=30 抚慰减压 6，消耗火把 -3！');
        return { triggered: true };
      }
    },

    northern_frost_eq_19: {
      uniqueMechId: 'nf_l19',
      hook: 'on_kill',
      name: '冻土骨哨集结',
      descZh: '击杀吹哨令全队速 +2（1回合），自身 +3 压力',
      nameEn: "Tundra Bone-Whistle Rally",
      descEn: "On kill: grant party +2 SPD (1 turn); self +3 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        (state.heroes || []).forEach((h) => {
          if (!h.dead) pushMod(h, 'spd', 2, 1, '骨哨疾号', 'nf_l19:spd');
        });
        safeStress(state, unit, 3, '凄厉哨音');
        logMech(state, '🦴 [冻土骨哨集结] 击杀吹哨令全队速 +2（1回合），自身 +3 压力！');
        return { triggered: true };
      }
    },

    northern_frost_eq_20: {
      uniqueMechId: 'nf_l20',
      hook: 'on_turn_start',
      name: '永冬提灯破霜',
      descZh: '低光 ≤50 回火把 +10 且命中 +8，自身 +3 压力',
      nameEn: "Permafrost Lantern",
      descEn: "At Torch <=50: restore +10 Torch & +8 ACC; self +3 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) > 50) return null;
        safeTorch(state, 10);
        pushMod(unit, 'acc', 8, 1, '永冬照雪', 'nf_l20:acc');
        safeStress(state, unit, 3, '寒灯孤影');
        logMech(state, '🏮 [永冬提灯破霜] 低光 <=50 回火把 +10 且命中 +8，自身 +3 压力！');
        return { triggered: true };
      }
    }
  });

  function dispatchUniqueGearMech(state, hook, ctx) {
    if (!state || !ctx || !ctx.unit || ctx.unit.side !== 'hero' || ctx.unit.dead) {
      return { dmgMul: 1 };
    }
    const depth = state._mechDepth || 0;
    if (depth >= 2) return { dmgMul: 1 };

    const unit = ctx.unit;
    const eqIds = getEquippedItemIds(unit);
    if (eqIds.length === 0) return { dmgMul: 1 };

    const round = state.round || 1;
    if (!unit._nfMechIcd) unit._nfMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      for (let i = 0; i < eqIds.length; i++) {
        const itemId = eqIds[i];
        const entry = NF_GEAR_MECHS[itemId];
        if (!entry || entry.hook !== hook) continue;
        const icdKey = `${entry.uniqueMechId}:${round}`;
        if (unit._nfMechIcd[icdKey]) continue;

        _activeGearItemId = itemId;
        _activeGearHook = entry.hook;
        let r;
        try { r = entry.run(state, ctx); } finally { _activeGearItemId = null; _activeGearHook = null; }
        if (r && r.triggered) {
          unit._nfMechIcd[icdKey] = true;
          if (state.stats) {
            state.stats.mechTriggers = (state.stats.mechTriggers || 0) + 1;
          }
          if (typeof r.dmgMul === 'number' && r.dmgMul > 0) {
            out.dmgMul *= r.dmgMul;
          }
        }
      }
    } finally {
      state._mechDepth = depth;
    }
    return out;
  }

  const api = {
    REGION_ID: 'northern_frost',
    NF_GEAR_MECHS,
    dispatchUniqueGearMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDUniqueGearNf = api;
})(typeof window !== 'undefined' ? window : globalThis);
