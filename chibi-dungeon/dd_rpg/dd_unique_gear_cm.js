/* ============================================================================
 * dd_unique_gear_cm.js — Celtic Mists (凯尔特迷雾) 20 Independent Gear Mechs
 * 10 Mythic (celtic_mists_eq_01..10) + 10 Legendary (celtic_mists_eq_11..20)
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

  const CM_GEAR_MECHS = Object.freeze({
    // ===== MYTHIC (10) =====
    celtic_mists_eq_01: {
      uniqueMechId: 'cm_m01',
      hook: 'on_attack_pre',
      name: '巴罗尔魔眼焚视',
      descZh: '后排凝视增伤 +26% 并灼烧目标，自身 +5 压力',
      nameEn: "Balor's Searing Gaze",
      descEn: "From backline: +26% DMG & Burn target; self +5 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((unit.rank || 1) < 3) return null;
        addDot(target, 'burn', 4, 2);
        safeStress(state, unit, 5, '魔眼反灼');
        logMech(state, '👁️ [巴罗尔魔眼焚视] 后排凝视增伤 +26% 并灼烧目标，自身 +5 压力！');
        return { triggered: true, dmgMul: 1.26 };
      }
    },

    celtic_mists_eq_02: {
      uniqueMechId: 'cm_m02',
      hook: 'on_kill',
      name: '莫瑞甘鸦群盛宴',
      descZh: '击杀暴击 +16% / 速 +3 且敌全体闪避 -10，自身 +4 压力',
      nameEn: "Morrigan's Raven Feast",
      descEn: "On kill: +16% CRIT, +3 SPD, all foes -10 DODGE; self +4 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        pushMod(unit, 'crit', 16, 2, '战鸦狂鸣', 'cm_m02:crit');
        pushMod(unit, 'spd', 3, 2, '黑鸦掠影', 'cm_m02:spd');
        (state.enemies || []).forEach((e) => {
          if (!e.dead && !e.isCorpse) pushMod(e, 'dodge', -10, 1, '鸦群惊扰', 'cm_m02:dodge');
        });
        safeStress(state, unit, 4, '战祸预兆');
        logMech(state, '🐦‍⬛ [莫瑞甘鸦群盛宴] 击杀暴击 +16% / 速 +3 且敌全体闪避 -10，自身 +4 压力！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_03: {
      uniqueMechId: 'cm_m03',
      hook: 'on_turn_start',
      name: '科尔努诺斯森佑',
      descZh: '起手为受伤队友各回 +4 生命，自身1回合攻击 -12%',
      nameEn: "Cernunnos' Grove Blessing",
      descEn: "Turn start: heal each injured ally +4 HP; self -12% DMG (1 turn)",
      run(state, ctx) {
        const { unit } = ctx;
        const hurtAllies = (state.heroes || []).filter((h) => !h.dead && (h.hp || 0) < (h.maxHp || 50));
        if (hurtAllies.length === 0) return null;
        hurtAllies.forEach((h) => safeHeal(state, h, 4));
        pushMod(unit, 'dmgPct', -12, 1, '自然静谧', 'cm_m03:dmg');
        logMech(state, '🦌 [科尔努诺斯森佑] 起手为受伤队友各回 +4 生命，自身1回合攻击 -12%！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_04: {
      uniqueMechId: 'cm_m04',
      hook: 'on_hurt',
      name: '克罗姆金蛇血契',
      descZh: '受击反挂流血并自身下击增伤 +18%，火把 -6',
      nameEn: "Crom Blood-Serpent Pact",
      descEn: "When hit: inflict Bleed & +18% next-hit DMG; Torch -6",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        addDot(attacker, 'bleed', 4, 2);
        pushMod(unit, 'dmgPct', 18, 1, '金蛇血怒', 'cm_m04:dmg');
        safeTorch(state, -6);
        logMech(state, '🐍 [克罗姆金蛇血契] 受击反挂流血并自身下击增伤 +18%，火把 -6！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_05: {
      uniqueMechId: 'cm_m05',
      hook: 'on_hit',
      name: '安温猎王追猎',
      descZh: '标记目标或对已标记目标追加 8 真伤，自身护甲 -8%',
      nameEn: "Arawn's Wild Hunt",
      descEn: "Mark target or deal +8 true DMG vs Marked; self -8% PROT",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if (!target.marked) {
          target.marked = true;
          pushMod(target, 'res_move', -30, 2, '冥猎锁定', 'cm_m05:resMove');
        } else {
          dealTrueDmg(target, 8);
        }
        pushMod(unit, 'prot', -8, 1, '狂猎奔袭', 'cm_m05:prot');
        logMech(state, '🏹 [安温猎王追猎] 标记目标或对已标记目标追加 8 真伤，自身护甲 -8%！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_06: {
      uniqueMechId: 'cm_m06',
      hook: 'on_attack_pre',
      name: '狂化魔枪棘刺突',
      descZh: '前排自损 4 生命 换取增伤 +28% 与穿甲 +25%',
      nameEn: "Gae Bulg Thorn Thrust",
      descEn: "From frontline: sacrifice 4 HP for +28% DMG & +25% Armor Pen",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((unit.rank || 1) > 2) return null;
        unit.hp = Math.max(1, (unit.hp || 1) - 4);
        pushMod(unit, 'armorPen', 25, 1, '盖博尔加穿刺', 'cm_m06:pen');
        logMech(state, '🔱 [狂化魔枪棘刺突] 前排自损 4 生命 换取增伤 +28% 与穿甲 +25%！');
        return { triggered: true, dmgMul: 1.28 };
      }
    },

    celtic_mists_eq_07: {
      uniqueMechId: 'cm_m07',
      hook: 'on_reaction',
      name: '死王暴君威压',
      descZh: '反应削弱目标攻击 -22%（2回合）并追加 9 真伤，自身 +5 压力',
      nameEn: "Bres' Tyrant Dread",
      descEn: "On Reaction: -22% target DMG (2 turns) & 9 true DMG; self +5 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        pushMod(target, 'dmgPct', -22, 2, '死王慑服', 'cm_m07:dmg');
        dealTrueDmg(target, 9);
        safeStress(state, unit, 5, '暴君冷血');
        logMech(state, '👑 [死王暴君威压] 反应削弱目标攻击 -22%（2回合）并追加 9 真伤，自身 +5 压力！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_08: {
      uniqueMechId: 'cm_m08',
      hook: 'on_hit',
      name: '凯西噬盾魔爪',
      descZh: '窃取目标至多12点护盾归己所有，自身+3压力',
      nameEn: "Cath Palug Shield-Eater",
      descEn: "Steal up to 12 Shield from target; self +3 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse || !(target.shield > 0)) return null;
        const stolen = Math.min(12, target.shield);
        target.shield = Math.max(0, target.shield - stolen);
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + stolen);
        safeStress(state, unit, 3, '魔猫贪噬');
        logMech(state, `🐱 [凯西噬盾魔爪] 窃取目标 ${stolen} 点护盾归己所有，自身 +3 压力！`);
        return { triggered: true };
      }
    },

    celtic_mists_eq_09: {
      uniqueMechId: 'cm_m09',
      hook: 'on_turn_start',
      name: '斯卡哈影枪教导',
      descZh: '指导前排队友暴击 +12% / 命中 +8，自身1回合闪避 -8',
      nameEn: "Scathach's Shadow Tutelage",
      descEn: "Turn start: frontline allies +12% CRIT & +8 ACC; self -8 DODGE (1 turn)",
      run(state, ctx) {
        const { unit } = ctx;
        const front = (state.heroes || []).find((h) => !h.dead && h !== unit && (h.rank || 1) <= 2);
        if (!front) return null;
        pushMod(front, 'crit', 12, 1, '影国枪术', 'cm_m09:crit');
        pushMod(front, 'acc', 8, 1, '影枪指点', 'cm_m09:acc');
        pushMod(unit, 'dodge', -8, 1, '示枪破绽', 'cm_m09:dodge');
        logMech(state, '⚔️ [斯卡哈影枪教导] 指导前排队友暴击 +12% / 命中 +8，自身1回合闪避 -8！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_10: {
      uniqueMechId: 'cm_m10',
      hook: 'on_hit',
      name: '沼泽海龙酸雾吞',
      descZh: '暴击喷吐剧毒（每回合5点·3回合）并蚀甲 -14%，火把 -5',
      nameEn: "Oilliphéist Acid-Mist Maw",
      descEn: "Crits inflict Blight (5/turn, 3 turns) & -14% PROT; Torch -5",
      run(state, ctx) {
        const { unit, target, isCrit } = ctx;
        if (!target || target.dead || target.isCorpse || !isCrit) return null;
        addDot(target, 'blight', 5, 3);
        pushMod(target, 'prot', -14, 2, '酸雾蚀甲', 'cm_m10:prot');
        safeTorch(state, -5);
        logMech(state, '🐊 [沼泽海龙酸雾吞] 暴击喷吐剧毒（每回合5点·3回合）并蚀甲 -14%，火把 -5！');
        return { triggered: true };
      }
    },

    // ===== LEGENDARY (10) =====
    celtic_mists_eq_11: {
      uniqueMechId: 'cm_l11',
      hook: 'on_hurt',
      name: '班西银梳哀嚎',
      descZh: '受击发出哀嚎令攻击者减速 -4（2回合），自身 +4 压力',
      nameEn: "Banshee Silver-Comb Wail",
      descEn: "When hit: wail slows attacker by -4 SPD (2 turns); self +4 Stress",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        pushMod(attacker, 'spd', -4, 2, '女妖哀嚎', 'cm_l11:spd');
        safeStress(state, unit, 4, '银梳悲鸣');
        logMech(state, '🪮 [班西银梳哀嚎] 受击发出哀嚎令攻击者减速 -4（2回合），自身 +4 压力！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_12: {
      uniqueMechId: 'cm_l12',
      hook: 'on_turn_start',
      name: '迷雾圣杯甘露',
      descZh: '血量 <70% 自饮甘露回血 +7，代价1回合速度 -2',
      nameEn: "Mist Chalice Nectar",
      descEn: "At <70% HP: turn start heal +7 HP; self -2 SPD (1 turn)",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.hp || 0) >= (unit.maxHp || 50) * 0.7) return null;
        safeHeal(state, unit, 7);
        pushMod(unit, 'spd', -2, 1, '圣杯沉醉', 'cm_l12:spd');
        logMech(state, '🏆 [迷雾圣杯甘露] 血量 <70% 自饮甘露回血 +7，代价1回合速度 -2！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_13: {
      uniqueMechId: 'cm_l13',
      hook: 'on_hurt',
      name: '翡翠荆棘反刺',
      descZh: '受击反刺攻击者 6 真伤并挂流血，自身闪避 -5',
      nameEn: "Emerald Briar Counter",
      descEn: "When hit: deal 6 true DMG & Bleed attacker; self -5 DODGE",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        dealTrueDmg(attacker, 6);
        addDot(attacker, 'bleed', 2, 2);
        pushMod(unit, 'dodge', -5, 1, '荆棘缠身', 'cm_l13:dodge');
        logMech(state, '🌿 [翡翠荆棘反刺] 受击反刺攻击者 6 真伤并挂流血，自身闪避 -5！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_14: {
      uniqueMechId: 'cm_l14',
      hook: 'on_turn_start',
      name: '巨石阵古铭稳阵',
      descZh: '奇数回合抗移位 +60% / 护甲 +10%，代价速度 -2',
      nameEn: "Stonehenge Rune Anchor",
      descEn: "Odd rounds: +60% Move Res & +10% PROT; self -2 SPD",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.round || 1) % 2 !== 1) return null;
        pushMod(unit, 'res_move', 60, 1, '巨石定锚', 'cm_l14:resMove');
        pushMod(unit, 'prot', 10, 1, '巨石石肤', 'cm_l14:prot');
        pushMod(unit, 'spd', -2, 1, '巨石迟重', 'cm_l14:spd');
        logMech(state, '🪨 [巨石阵古铭稳阵] 奇数回合抗移位 +60% / 护甲 +10%，代价速度 -2！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_15: {
      uniqueMechId: 'cm_l15',
      hook: 'on_kill',
      name: '妖精竖琴慰藉',
      descZh: '击杀奏响竖琴令全队减压 5，火把 -4',
      nameEn: "Fae Harp Solace",
      descEn: "On kill: relieve 5 Stress party-wide; Torch -4",
      run(state, ctx) {
        const { unit } = ctx;
        (state.heroes || []).forEach((h) => {
          if (!h.dead) safeStress(state, h, -5, '竖琴仙音');
        });
        safeTorch(state, -4);
        logMech(state, '🎵 [妖精竖琴慰藉] 击杀奏响竖琴令全队减压 5，火把 -4！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_16: {
      uniqueMechId: 'cm_l16',
      hook: 'on_reaction',
      name: '凯尔特结戒回响',
      descZh: '反应编织结戒获 +9 护盾，自身1回合命中 -5',
      nameEn: "Celtic Knot Ward",
      descEn: "On Reaction: gain +9 Shield; self -5 ACC (1 turn)",
      run(state, ctx) {
        const { unit } = ctx;
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 9);
        pushMod(unit, 'acc', -5, 1, '结戒分神', 'cm_l16:acc');
        logMech(state, '♾️ [凯尔特结戒回响] 反应编织结戒获 +9 护盾，自身1回合命中 -5！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_17: {
      uniqueMechId: 'cm_l17',
      hook: 'on_turn_start',
      name: '泥炭护符吸毒',
      descZh: '净除自身全部剧毒并闪避 +12，自身 +3 压力',
      nameEn: "Peat Bog Antidote Charm",
      descEn: "Turn start: cleanse all self Blight & +12 DODGE; self +3 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if (!Array.isArray(unit.dots) || !unit.dots.some((d) => d.type === 'blight')) return null;
        unit.dots = unit.dots.filter((d) => d.type !== 'blight');
        pushMod(unit, 'dodge', 12, 1, '泥炭净体', 'cm_l17:dodge');
        safeStress(state, unit, 3, '泥炭腥味');
        logMech(state, '🟤 [泥炭护符吸毒] 净除自身全部剧毒并闪避 +12，自身 +3 压力！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_18: {
      uniqueMechId: 'cm_l18',
      hook: 'on_hit',
      name: '幽灵火瓶鬼火引',
      descZh: '低光命中挂灼烧元素并回火把 +5，自身 +3 压力',
      nameEn: "Will-o-Wisp Bottle",
      descEn: "Low-Torch hits apply Burn & restore +5 Torch; self +3 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((state.torch == null ? 60 : state.torch) > 50) return null;
        if (!target.elements) target.elements = {};
        target.elements.burn = Math.max(target.elements.burn || 0, 2);
        safeTorch(state, 5);
        safeStress(state, unit, 3, '鬼火摇曳');
        logMech(state, '🧪 [幽灵火瓶鬼火引] 低光命中挂灼烧元素并回火把 +5，自身 +3 压力！');
        return { triggered: true };
      }
    },

    celtic_mists_eq_19: {
      uniqueMechId: 'cm_l19',
      hook: 'on_attack_pre',
      name: '荆棘长弓穿林箭',
      descZh: '狙击后排（3–4 号位）增伤 +21%，自身1回合闪避 -6',
      nameEn: "Briar Longbow Piercer",
      descEn: "Sniping backline (Rank 3-4): +21% DMG; self -6 DODGE (1 turn)",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((target.rank || 1) < 3) return null;
        pushMod(unit, 'dodge', -6, 1, '拉弓驻足', 'cm_l19:dodge');
        logMech(state, '🏹 [荆棘长弓穿林箭] 狙击后排（3–4 号位）增伤 +21%，自身1回合闪避 -6！');
        return { triggered: true, dmgMul: 1.21 };
      }
    },

    celtic_mists_eq_20: {
      uniqueMechId: 'cm_l20',
      hook: 'on_kill',
      name: '德鲁伊鹿颅献祭',
      descZh: '击杀全技能冷却 -1 并回血 +6，自身 +5 压力',
      nameEn: "Druid Stag-Skull Offering",
      descEn: "On kill: -1 all skill cooldowns & heal +6 HP; self +5 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if (unit.cooldowns && typeof unit.cooldowns === 'object') {
          Object.keys(unit.cooldowns).forEach((k) => {
            if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
          });
        }
        safeHeal(state, unit, 6);
        safeStress(state, unit, 5, '林神献祭');
        logMech(state, '🦴 [德鲁伊鹿颅献祭] 击杀全技能冷却 -1 并回血 +6，自身 +5 压力！');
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
    if (!unit._cmMechIcd) unit._cmMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      for (let i = 0; i < eqIds.length; i++) {
        const itemId = eqIds[i];
        const entry = CM_GEAR_MECHS[itemId];
        if (!entry || entry.hook !== hook) continue;
        const icdKey = `${entry.uniqueMechId}:${round}`;
        if (unit._cmMechIcd[icdKey]) continue;

        _activeGearItemId = itemId;
        _activeGearHook = entry.hook;
        let r;
        try { r = entry.run(state, ctx); } finally { _activeGearItemId = null; _activeGearHook = null; }
        if (r && r.triggered) {
          unit._cmMechIcd[icdKey] = true;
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
    REGION_ID: 'celtic_mists',
    CM_GEAR_MECHS,
    dispatchUniqueGearMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDUniqueGearCm = api;
})(typeof window !== 'undefined' ? window : globalThis);
