/* ============================================================================
 * dd_unique_gear_ac.js — Ancient Cradle (两河圣域·须弥魔狱) 20 Independent Gear Mechs
 * 10 Mythic (ancient_cradle_eq_01..10) + 10 Legendary (ancient_cradle_eq_11..20)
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

  const AC_GEAR_MECHS = Object.freeze({
    // ===== MYTHIC (10) =====
    ancient_cradle_eq_01: {
      uniqueMechId: 'ac_m01',
      hook: 'on_hit',
      name: '十首罗刹连斩',
      descZh: '暴击横斩另一名敌人造成9点真伤，穿戴者+5压力',
      run(state, ctx) {
        const { unit, target, isCrit } = ctx;
        if (!target || target.dead || target.isCorpse || !isCrit) return null;
        const splash = 9;
        const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse && e !== target);
        if (living.length > 0) dealTrueDmg(living[0], splash);
        safeStress(state, unit, 5, '十首魔性');
        logMech(state, `⚔️ [十首罗刹连斩] 暴击横斩另一名敌人造成 ${splash} 真伤，穿戴者 +5 压力！`);
        return { triggered: true };
      }
    },

    ancient_cradle_eq_02: {
      uniqueMechId: 'ac_m02',
      hook: 'on_attack_pre',
      name: '水牛魔皇狂冲',
      descZh: '前排重撞击退目标 1 格且增伤 +25%，代价1回合闪避 -12',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse || (unit.rank || 1) > 2) return null;
        safeMove(state, target, 1);
        pushMod(unit, 'dodge', -12, 1, '冲锋失衡', 'ac_m02:dodge');
        logMech(state, '🐂 [水牛魔皇狂冲] 前排重撞击退目标 1 格且增伤 +25%，代价1回合闪避 -12！');
        return { triggered: true, dmgMul: 1.25 };
      }
    },

    ancient_cradle_eq_03: {
      uniqueMechId: 'ac_m03',
      hook: 'on_reaction',
      name: '旱灾雷龙焦土',
      descZh: '反应灼烧敌全体并火把 +10，自身2回合受疗 -20%',
      run(state, ctx) {
        const { unit } = ctx;
        (state.enemies || []).forEach((e) => {
          if (!e.dead && !e.isCorpse) addDot(e, 'burn', 3, 2);
        });
        safeTorch(state, 10);
        pushMod(unit, 'healRecvPct', -20, 2, '旱魃干涸', 'ac_m03:heal');
        logMech(state, '🌩️ [旱灾雷龙焦土] 反应灼烧敌全体并火把 +10，自身2回合受疗 -20%！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_04: {
      uniqueMechId: 'ac_m04',
      hook: 'on_kill',
      name: '迦梨黑母血舞',
      descZh: '击杀增伤 +24% / 速 +3（2回合），代价护甲 -12%',
      run(state, ctx) {
        const { unit } = ctx;
        pushMod(unit, 'dmgPct', 24, 2, '黑母狂舞', 'ac_m04:dmg');
        pushMod(unit, 'spd', 3, 2, '血舞迅步', 'ac_m04:spd');
        pushMod(unit, 'prot', -12, 2, '忘我裸身', 'ac_m04:prot');
        logMech(state, '🩸 [迦梨黑母血舞] 击杀增伤 +24% / 速 +3（2回合），代价护甲 -12%！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_05: {
      uniqueMechId: 'ac_m05',
      hook: 'on_turn_start',
      name: '阎摩业报秤',
      descZh: '凭敌方亡魂自回血并减压 5，消耗火把 -6',
      run(state, ctx) {
        const { unit } = ctx;
        const deadCount = (state.enemies || []).filter((e) => e.dead || e.isCorpse).length;
        if (deadCount === 0) return null;
        safeHeal(state, unit, Math.min(12, deadCount * 5));
        safeStress(state, unit, -5, '阎摩业净');
        safeTorch(state, -6);
        logMech(state, '⚖️ [阎摩业报秤] 凭敌方亡魂自回血并减压 5，消耗火把 -6！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_06: {
      uniqueMechId: 'ac_m06',
      hook: 'on_turn_start',
      name: '罗睺蚀日疾步',
      descZh: '吞噬火把 -15 换取1回合速度 +5 与暴击 +12%',
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) < 55) return null;
        safeTorch(state, -15);
        pushMod(unit, 'spd', 5, 1, '蚀日掠影', 'ac_m06:spd');
        pushMod(unit, 'crit', 12, 1, '蚀日断首', 'ac_m06:crit');
        logMech(state, '🌒 [罗睺蚀日疾步] 吞噬火把 -15 换取1回合速度 +5 与暴击 +12%！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_07: {
      uniqueMechId: 'ac_m07',
      hook: 'on_hit',
      name: '计都彗尾毒蚀',
      descZh: '命中后排挂剧毒（每回合5点·3回合）与降命 -12，反噬自身 3 生命',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((target.rank || 1) < 3) return null;
        addDot(target, 'blight', 5, 3);
        pushMod(target, 'acc', -12, 2, '彗尾迷雾', 'ac_m07:acc');
        unit.hp = Math.max(1, (unit.hp || 1) - 3);
        logMech(state, '☄️ [计都彗尾毒蚀] 命中后排挂剧毒（每回合5点·3回合）与降命 -12，反噬自身 3 生命！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_08: {
      uniqueMechId: 'ac_m08',
      hook: 'on_hurt',
      name: '黄金阿修罗战意',
      descZh: '受击激发1回合反击且暴击 +15%（2回合），自身 +6 压力',
      run(state, ctx) {
        const { unit } = ctx;
        pushMod(unit, 'crit', 15, 2, '阿修罗战意', 'ac_m08:crit');
        unit.riposteTurns = Math.max(unit.riposteTurns || 0, 1);
        safeStress(state, unit, 6, '修罗怒火');
        logMech(state, '🔥 [黄金阿修罗战意] 受击激发1回合反击且暴击 +15%（2回合），自身 +6 压力！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_09: {
      uniqueMechId: 'ac_m09',
      hook: 'on_turn_start',
      name: '昆巴卡纳沉眠甲',
      descZh: '偶数回合获 +14 护盾并减压 6，代价速度 -5',
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.round || 1) % 2 !== 0) return null;
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 14);
        safeStress(state, unit, -6, '巨魔沉眠');
        pushMod(unit, 'spd', -5, 1, '酣睡迟缓', 'ac_m09:spd');
        logMech(state, '😴 [昆巴卡纳沉眠甲] 偶数回合获 +14 护盾并减压 6，代价速度 -5！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_10: {
      uniqueMechId: 'ac_m10',
      hook: 'on_attack_pre',
      name: '婆苏吉七首毒牙',
      descZh: '对中毒目标增伤 +28% 并融甲 -14%，自身 +3 压力',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const hasBlight = Array.isArray(target.dots) && target.dots.some((d) => d.type === 'blight');
        if (!hasBlight) return null;
        pushMod(target, 'prot', -14, 2, '蛇毒融甲', 'ac_m10:prot');
        safeStress(state, unit, 3, '七首毒瘴');
        logMech(state, '🐍 [婆苏吉七首毒牙] 对中毒目标增伤 +28% 并融甲 -14%，自身 +3 压力！');
        return { triggered: true, dmgMul: 1.28 };
      }
    },

    // ===== LEGENDARY (10) =====
    ancient_cradle_eq_11: {
      uniqueMechId: 'ac_l11',
      hook: 'on_hurt',
      name: '蚀日颚噬光盾',
      descZh: '受击吞光 -8 化作 +10 护盾',
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) < 30) return null;
        safeTorch(state, -8);
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 10);
        logMech(state, '🌑 [蚀日颚噬光盾] 受击吞光 -8 化作 +10 护盾！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_12: {
      uniqueMechId: 'ac_l12',
      hook: 'on_reaction',
      name: '七首玉毒雾弥散',
      descZh: '反应追加剧毒（每回合4点·2回合），自身1回合闪避 -5',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        addDot(target, 'blight', 4, 2);
        pushMod(unit, 'dodge', -5, 1, '玉雾滞身', 'ac_l12:dodge');
        logMech(state, '💚 [七首玉毒雾弥散] 反应追加剧毒（每回合4点·2回合），自身1回合闪避 -5！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_13: {
      uniqueMechId: 'ac_l13',
      hook: 'on_hurt',
      name: '巨钟震荡余波',
      descZh: '受击回震攻击者 5 真伤并降命 -10，自身速 -2',
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        pushMod(attacker, 'acc', -10, 2, '钟声耳鸣', 'ac_l13:acc');
        dealTrueDmg(attacker, 5);
        pushMod(unit, 'spd', -2, 1, '巨钟震手', 'ac_l13:spd');
        logMech(state, '🔔 [巨钟震荡余波] 受击回震攻击者 5 真伤并降命 -10，自身速 -2！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_14: {
      uniqueMechId: 'ac_l14',
      hook: 'on_hit',
      name: '金刚杵破邪雷',
      descZh: '挂感电并击碎至多 8 点护盾，自身 +3 压力',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if (!target.elements) target.elements = {};
        target.elements.shock = Math.max(target.elements.shock || 0, 2);
        if (target.shield > 0) target.shield = Math.max(0, target.shield - 8);
        safeStress(state, unit, 3, '雷杵反震');
        logMech(state, '⚡ [金刚杵破邪雷] 挂感电并击碎至多 8 点护盾，自身 +3 压力！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_15: {
      uniqueMechId: 'ac_l15',
      hook: 'on_turn_start',
      name: '青金石楔形密律',
      descZh: '首回合全队速度 +2（2回合），消耗火把 -5',
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.round || 1) !== 1) return null;
        (state.heroes || []).forEach((h) => {
          if (!h.dead) pushMod(h, 'spd', 2, 2, '苏美尔律令', 'ac_l15:spd');
        });
        safeTorch(state, -5);
        logMech(state, '🪨 [青金石楔形密律] 首回合全队速度 +2（2回合），消耗火把 -5！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_16: {
      uniqueMechId: 'ac_l16',
      hook: 'on_attack_pre',
      name: '黄金战轮回旋斩',
      descZh: '专克中排（2–3 号位）增伤 +20%，自身1回合护甲 -6%',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((target.rank || 1) !== 2 && (target.rank || 1) !== 3) return null;
        pushMod(unit, 'prot', -6, 1, '投轮空门', 'ac_l16:prot');
        logMech(state, '☸️ [黄金战轮回旋斩] 专克中排（2–3 号位）增伤 +20%，自身1回合护甲 -6%！');
        return { triggered: true, dmgMul: 1.20 };
      }
    },

    ancient_cradle_eq_17: {
      uniqueMechId: 'ac_l17',
      hook: 'on_turn_start',
      name: '拉玛苏门神庇佑',
      descZh: '为残血队友赋予 +15% 护甲（1回合），自身攻击 -10%',
      run(state, ctx) {
        const { unit } = ctx;
        const low = (state.heroes || []).find((h) => !h.dead && (h.hp || 0) <= (h.maxHp || 50) * 0.4);
        if (!low) return null;
        pushMod(low, 'prot', 15, 1, '翼牛守护', 'ac_l17:prot');
        pushMod(unit, 'dmgPct', -10, 1, '分神护佑', 'ac_l17:dmg');
        logMech(state, '🪽 [拉玛苏门神庇佑] 为残血队友赋予 +15% 护甲（1回合），自身攻击 -10%！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_18: {
      uniqueMechId: 'ac_l18',
      hook: 'on_kill',
      name: '那伽毒匕淬刃',
      descZh: '击杀回血 +5 且闪避 +14（2回合），自身 +4 压力',
      run(state, ctx) {
        const { unit } = ctx;
        pushMod(unit, 'dodge', 14, 2, '那伽蛇步', 'ac_l18:dodge');
        safeHeal(state, unit, 5);
        safeStress(state, unit, 4, '蛇血腥气');
        logMech(state, '🗡️ [那伽毒匕淬刃] 击杀回血 +5 且闪避 +14（2回合），自身 +4 压力！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_19: {
      uniqueMechId: 'ac_l19',
      hook: 'on_turn_start',
      name: '黑曜莲花静心',
      descZh: '高压 ≥40 自损 3 生命 换取减压 9',
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.stress || 0) < 40) return null;
        safeStress(state, unit, -9, '黑莲净念');
        unit.hp = Math.max(1, (unit.hp || 1) - 3);
        logMech(state, '🪷 [黑曜莲花静心] 高压 >=40 自损 3 生命 换取减压 9！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_20: {
      uniqueMechId: 'ac_l20',
      hook: 'on_hit',
      name: '业火青铜鼎熔铸',
      descZh: '命中灼烧目标追加 7 真伤并回火把 +5，自身 +3 压力',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const hasBurn = Array.isArray(target.dots) && target.dots.some((d) => d.type === 'burn');
        if (!hasBurn) return null;
        dealTrueDmg(target, 7);
        safeTorch(state, 5);
        safeStress(state, unit, 3, '业火灼心');
        logMech(state, '🔥 [业火青铜鼎熔铸] 命中灼烧目标追加 7 真伤并回火把 +5，自身 +3 压力！');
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
    if (!unit._acMechIcd) unit._acMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      for (let i = 0; i < eqIds.length; i++) {
        const itemId = eqIds[i];
        const entry = AC_GEAR_MECHS[itemId];
        if (!entry || entry.hook !== hook) continue;
        const icdKey = `${entry.uniqueMechId}:${round}`;
        if (unit._acMechIcd[icdKey]) continue;

        _activeGearItemId = itemId;
        _activeGearHook = entry.hook;
        let r;
        try { r = entry.run(state, ctx); } finally { _activeGearItemId = null; _activeGearHook = null; }
        if (r && r.triggered) {
          unit._acMechIcd[icdKey] = true;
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
    REGION_ID: 'ancient_cradle',
    AC_GEAR_MECHS,
    dispatchUniqueGearMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDUniqueGearAc = api;
})(typeof window !== 'undefined' ? window : globalThis);
