/* ============================================================================
 * dd_unique_gear_me.js — Mesoamerica Eclipse (日蚀神庙) 20 Independent Gear Mechs
 * 10 Mythic (mesoamerica_eclipse_eq_01..10) + 10 Legendary (eq_11..20)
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
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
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
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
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

  const ME_GEAR_MECHS = Object.freeze({
    // ===== MYTHIC (10) =====
    mesoamerica_eclipse_eq_01: {
      uniqueMechId: 'me_m01',
      hook: 'on_attack_pre',
      name: '堕落羽蛇风雷斩',
      descZh: '晨昏光段（40–65）增伤 +27% 且提速 +4，火把 -6',
      descEn: "（40–65） DMG boost +27% & +4, Torch -6",
      run(state, ctx) {
        const { unit } = ctx;
        const torch = state.torch == null ? 60 : state.torch;
        if (torch < 40 || torch > 65) return null;
        pushMod(unit, 'spd', 4, 1, '羽蛇晨昏风', 'me_m01:spd');
        safeTorch(state, -6);
        logMech(state, '🐍 [堕落羽蛇风雷斩] 晨昏光段（40–65）增伤 +27% 且提速 +4，火把 -6！');
        return { triggered: true, dmgMul: 1.27 };
      }
    },

    mesoamerica_eclipse_eq_02: {
      uniqueMechId: 'me_m02',
      hook: 'on_hurt',
      name: '烟雾镜幻影反蚀',
      descZh: '受击遁入1回合潜行并令攻击者失明（命 -16），火把 -8',
      descEn: "When hit 1 T Stealth & （ -16）, Torch -8",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        unit.stealth = Math.max(unit.stealth || 0, 1);
        pushMod(attacker, 'acc', -16, 2, '烟雾镜迷障', 'me_m02:acc');
        safeTorch(state, -8);
        logMech(state, '🪞 [烟雾镜幻影反蚀] 受击遁入1回合潜行并令攻击者失明（命 -16），火把 -8！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_03: {
      uniqueMechId: 'me_m03',
      hook: 'on_kill',
      name: '米克特兰骸骨税',
      descZh: '击杀全技能冷却 -1 且全队获 +6 护盾，自身 +5 压力',
      descEn: "On kill -1 & party-wide +6 Shield, self +5 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if (unit.cooldowns && typeof unit.cooldowns === 'object') {
          Object.keys(unit.cooldowns).forEach((k) => {
            if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
          });
        }
        (state.heroes || []).forEach((h) => {
          if (!h.dead) h.shield = Math.min(Math.round((h.maxHp || 50) * 0.6), (h.shield || 0) + 6);
        });
        safeStress(state, unit, 5, '冥界骨税');
        logMech(state, '💀 [米克特兰骸骨税] 击杀全技能冷却 -1 且全队获 +6 护盾，自身 +5 压力！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_04: {
      uniqueMechId: 'me_m04',
      hook: 'on_turn_start',
      name: '血阳战神献心燃',
      descZh: '献祭 5 生命 换取火把 +15 与1回合增伤 +24%',
      descEn: "5 HP Torch +15 & 1 T DMG boost +24%",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.hp || 0) <= 8) return null;
        unit.hp = Math.max(1, (unit.hp || 1) - 5);
        safeTorch(state, 15);
        pushMod(unit, 'dmgPct', 24, 1, '血阳献祭', 'me_m04:dmg');
        logMech(state, '☀️ [血阳战神献心燃] 献祭 5 生命 换取火把 +15 与1回合增伤 +24%！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_05: {
      uniqueMechId: 'me_m05',
      hook: 'on_hurt',
      name: '蛇裙大地毒棘',
      descZh: '受击反挂剧毒与流血（2回合），自身1回合速度 -3',
      descEn: "When hit Blight & Bleed （2 T ）, self 1 T SPD -3",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        addDot(attacker, 'blight', 4, 2);
        addDot(attacker, 'bleed', 3, 2);
        pushMod(unit, 'spd', -3, 1, '蛇裙盘地', 'me_m05:spd');
        logMech(state, '🐍 [蛇裙大地毒棘] 受击反挂剧毒与流血（2回合），自身1回合速度 -3！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_06: {
      uniqueMechId: 'me_m06',
      hook: 'on_hit',
      name: '西巴尔巴暗影步',
      descZh: '暗光命中后换位并获1回合闪避 +16，自身 +3 压力',
      descEn: "On hit & 1 T DODGE +16, self +3 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((state.torch == null ? 60 : state.torch) > 40) return null;
        safeMove(state, unit, (unit.rank || 1) <= 2 ? 1 : -1);
        pushMod(unit, 'dodge', 16, 1, '西巴尔巴幻步', 'me_m06:dodge');
        safeStress(state, unit, 3, '幽冥错步');
        logMech(state, '👣 [西巴尔巴暗影步] 暗光命中后换位并获1回合闪避 +16，自身 +3 压力！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_07: {
      uniqueMechId: 'me_m07',
      hook: 'on_reaction',
      name: '玛雅飓风卷阵',
      descZh: '反应吹退敌方全员并降闪 -10（2回合），自身1回合命中 -6',
      descEn: "Reaction & -10（2 T ）, self 1 T On hit -6",
      run(state, ctx) {
        const { unit } = ctx;
        const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
        living.forEach((e) => {
          safeMove(state, e, 1);
          pushMod(e, 'dodge', -10, 2, '飓风失衡', 'me_m07:dodge');
        });
        pushMod(unit, 'acc', -6, 1, '风暴乱目', 'me_m07:acc');
        logMech(state, '🌪️ [玛雅飓风卷阵] 反应吹退敌方全员并降闪 -10（2回合），自身1回合命中 -6！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_08: {
      uniqueMechId: 'me_m08',
      hook: 'on_turn_start',
      name: '腐朽铃冠冥唱',
      descZh: '残血起手摇铃令敌全体降攻 -16%（1回合），自身 +5 压力',
      descEn: "-16%（1 T ）, self +5 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.hp || 0) > (unit.maxHp || 50) * 0.45) return null;
        (state.enemies || []).forEach((e) => {
          if (!e.dead && !e.isCorpse) pushMod(e, 'dmgPct', -16, 1, '腐朽铃音', 'me_m08:dmg');
        });
        safeStress(state, unit, 5, '丧铃共鸣');
        logMech(state, '🔔 [腐朽铃冠冥唱] 残血起手摇铃令敌全体降攻 -16%（1回合），自身 +5 压力！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_09: {
      uniqueMechId: 'me_m09',
      hook: 'on_reaction',
      name: '雷暴玉面暴雨疗',
      descZh: '反应唤雨回复全队 +6 生命，代价火把 -5',
      descEn: "Reaction restores party-wide +6 HP, Torch -5",
      run(state, ctx) {
        const { unit } = ctx;
        (state.heroes || []).forEach((h) => {
          if (!h.dead) safeHeal(state, h, 6);
        });
        safeTorch(state, -5);
        logMech(state, '🌧️ [雷暴玉面暴雨疗] 反应唤雨回复全队 +6 生命，代价火把 -5！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_10: {
      uniqueMechId: 'me_m10',
      hook: 'on_hit',
      name: '剥皮之主蜕生刃',
      descZh: '命中流血目标破甲 -12% 并自回 +8 生命，自身 +4 压力',
      descEn: "On hit Bleed target Sunder -12% & +8 HP, self +4 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const hasBleed = Array.isArray(target.dots) && target.dots.some((d) => d.type === 'bleed');
        if (!hasBleed) return null;
        safeHeal(state, unit, 8);
        pushMod(target, 'prot', -12, 2, '剥皮失护', 'me_m10:prot');
        safeStress(state, unit, 4, '剥皮仪轨');
        logMech(state, '🩸 [剥皮之主蜕生刃] 命中流血目标破甲 -12% 并自回 +8 生命，自身 +4 压力！');
        return { triggered: true };
      }
    },

    // ===== LEGENDARY (10) =====
    mesoamerica_eclipse_eq_11: {
      uniqueMechId: 'me_l11',
      hook: 'on_hit',
      name: '黑曜锯剑裂伤',
      descZh: '暴击造成重流血（每回合5点·3回合），自身1回合护甲 -6%',
      descEn: "Crit deals Bleed （ Each turn 5·3 T ）, self 1 T PROT -6%",
      run(state, ctx) {
        const { unit, target, isCrit } = ctx;
        if (!target || target.dead || target.isCorpse || !isCrit) return null;
        addDot(target, 'bleed', 5, 3);
        pushMod(unit, 'prot', -6, 1, '黑曜崩刃', 'me_l11:prot');
        logMech(state, '🗡️ [黑曜锯剑裂伤] 暴击造成重流血（每回合5点·3回合），自身1回合护甲 -6%！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_12: {
      uniqueMechId: 'me_l12',
      hook: 'on_attack_pre',
      name: '黑曜日蚀祭刃',
      descZh: '目标血量 ≤ 50% 时处决增伤 +25% 并回复 4 HP，自身压力 +3',
      nameEn: "Obsidian Eclipse Ritual Blade",
      descEn: "Vs targets <= 50% HP: +25% Execute DMG & heal 4 HP; self +3 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || (target.hp || 0) > (target.maxHp || 40) * 0.5) return null;
        unit.hp = Math.min(unit.maxHp || 40, (unit.hp || 0) + 4);
        safeStress(state, unit, 3);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '日蚀处决' });
        logMech(state, '🌑 [黑曜日蚀祭刃] 斩杀增伤 +25% 并吸血回 4 HP，自身压力 +3！');
        return { triggered: true, dmgMul: 1.25 };
      }
    },

    mesoamerica_eclipse_eq_13: {
      uniqueMechId: 'me_l13',
      hook: 'on_heal',
      name: '羽蛇神翡翠面具',
      descZh: '受疗时亮灯 +6 并赋予自身 +5 翡翠护盾，自身下回合命中 -4',
      nameEn: "Quetzalcoatl Jade Mask",
      descEn: "When healed: +6 Torch & gain +5 Jade Shield; self -4 ACC (1 turn)",
      run(state, ctx) {
        const { unit, isHot } = ctx;
        if (isHot) return null;
        safeTorch(state, 6);
        unit.tempShield = Math.min(48, (unit.tempShield || 0) + 5);
        pushMod(unit, 'acc', -4, 1, '翡翠眩光', 'me_l13:acc');
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '翡翠圣盾' });
        logMech(state, '🐍 [羽蛇神翡翠面具] 受疗亮灯 +6 并获 +5 护盾，命中 -4！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_14: {
      uniqueMechId: 'me_l14',
      hook: 'on_hurt',
      name: '翡翠葬面镇魂',
      descZh: '高压受击自减压 7，代价1回合速度 -2',
      descEn: "When hit Stress relief 7, 1 T SPD -2",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.stress || 0) < 35) return null;
        safeStress(state, unit, -7, '葬玉镇魂');
        pushMod(unit, 'spd', -2, 1, '玉面凝滞', 'me_l14:spd');
        logMech(state, '🟢 [翡翠葬面镇魂] 高压受击自减压 7，代价1回合速度 -2！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_15: {
      uniqueMechId: 'me_l15',
      hook: 'on_kill',
      name: '挖心黑曜祭匕',
      descZh: '击杀献心回血 +9 并回火把 +8，自身 +6 压力',
      descEn: "On kill HP restore +9 & Torch +8, self +6 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        safeHeal(state, unit, 9);
        safeTorch(state, 8);
        safeStress(state, unit, 6, '活祭震慑');
        logMech(state, '🫀 [挖心黑曜祭匕] 击杀献心回血 +9 并回火把 +8，自身 +6 压力！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_16: {
      uniqueMechId: 'me_l16',
      hook: 'on_turn_start',
      name: '血蝠暗翼斗篷',
      descZh: '火炬 ≤ 40 时回合初获得 2 回合再生（4 HP/T）与闪避 +10，压力 +3',
      nameEn: "Camazotz Blood-Wing Cloak",
      descEn: "At Torch <= 40: gain 2-turn HoT (+4 HP/turn) & +10 DODGE; self +3 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) > 40) return null;
        if (!Array.isArray(unit.hots)) unit.hots = [];
        unit.hots.push({ amount: 4, dur: 2, label: '血蝠暗愈' });
        pushMod(unit, 'dodge', 10, 1, '暗翼闪避', 'me_l16:dodge');
        safeStress(state, unit, 3);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '暗翼再生' });
        logMech(state, '🦇 [血蝠暗翼斗篷] 低光触发再生(4 HP/T)与闪避 +10，压力 +3！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_17: {
      uniqueMechId: 'me_l17',
      hook: 'on_hurt',
      name: '雄鹰金羽振翼',
      descZh: '前排受击后撤 1 格并获 +8 护盾，代价1回合命中 -5',
      descEn: "When hit 1 & +8 Shield, 1 T On hit -5",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) > 2) return null;
        safeMove(state, unit, 1);
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 8);
        pushMod(unit, 'acc', -5, 1, '振翼后撤', 'me_l17:acc');
        logMech(state, '🦅 [雄鹰金羽振翼] 前排受击后撤 1 格并获 +8 护盾，代价1回合命中 -5！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_18: {
      uniqueMechId: 'me_l18',
      hook: 'on_turn_start',
      name: '冥界骨笛招魂曲',
      descZh: '后排吹笛削弱敌首速 -3 / 抗移位 -35%，自身 +3 压力',
      descEn: "-3 / -35%, self +3 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) < 3) return null;
        const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
        if (living.length === 0) return null;
        pushMod(living[0], 'res_move', -35, 2, '骨笛失神', 'me_l18:resMove');
        pushMod(living[0], 'spd', -3, 2, '骨笛催眠', 'me_l18:spd');
        safeStress(state, unit, 3, '冥笛余音');
        logMech(state, '🪈 [冥界骨笛招魂曲] 后排吹笛削弱敌首速 -3 / 抗移位 -35%，自身 +3 压力！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_19: {
      uniqueMechId: 'me_l19',
      hook: 'on_hit',
      name: '绿松石火蛇噬炎',
      descZh: '明光命中附加灼烧（每回合4点·2回合），消耗火把 -5',
      descEn: "On hit Burn （ Each turn 4·2 T ）, spends Torch -5",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((state.torch == null ? 60 : state.torch) < 60) return null;
        addDot(target, 'burn', 4, 2);
        safeTorch(state, -5);
        logMech(state, '🔥 [绿松石火蛇噬炎] 明光命中附加灼烧（每回合4点·2回合），消耗火把 -5！');
        return { triggered: true };
      }
    },

    mesoamerica_eclipse_eq_20: {
      uniqueMechId: 'me_l20',
      hook: 'on_shield_shatter',
      name: '烟镜日蚀神徽',
      descZh: '护盾击碎时反转暗影：全敌减命中 -8（2回合）并自身回复 6 HP，火炬 -6',
      nameEn: "Tezcatlipoca Smoking Mirror",
      descEn: "On Shield Shatter: all enemies -8 ACC (2 turns) & heal self 6 HP; Torch -6",
      run(state, ctx) {
        const { unit } = ctx;
        (state.enemies || []).forEach(e => {
          if (e && !e.dead && !e.isCorpse) pushMod(e, 'acc', -8, 2, '烟镜迷障', 'me_l20:acc');
        });
        unit.hp = Math.min(unit.maxHp || 40, (unit.hp || 0) + 6);
        safeTorch(state, -6);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '烟镜反转' });
        logMech(state, '🌘 [烟镜日蚀神徽] 护盾碎裂致盲全体敌人(命中-8)并自愈 6 HP，火炬 -6！');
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
    if (!unit._meMechIcd) unit._meMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      for (let i = 0; i < eqIds.length; i++) {
        const itemId = eqIds[i];
        const entry = ME_GEAR_MECHS[itemId];
        if (!entry || entry.hook !== hook) continue;
        const icdKey = `${entry.uniqueMechId}:${round}`;
        if (unit._meMechIcd[icdKey]) continue;

        _activeGearItemId = itemId;
        _activeGearHook = entry.hook;
        let r;
        try { r = entry.run(state, ctx); } finally { _activeGearItemId = null; _activeGearHook = null; }
        if (r && r.triggered) {
          unit._meMechIcd[icdKey] = true;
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
    REGION_ID: 'mesoamerica_eclipse',
    ME_GEAR_MECHS,
    dispatchUniqueGearMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDUniqueGearMe = api;
})(typeof window !== 'undefined' ? window : globalThis);
