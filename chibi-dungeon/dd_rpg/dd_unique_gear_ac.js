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

  const AC_GEAR_MECHS = Object.freeze({
    // ===== MYTHIC (10) =====
    ancient_cradle_eq_01: {
      uniqueMechId: 'ac_m01',
      hook: 'on_hit',
      name: '十首罗刹连斩',
      descZh: '暴击横斩另一名敌人造成9点真伤，穿戴者+5压力',
      descEn: "Crit enemy deals 9, +5 Stress",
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
      descEn: "target 1 & DMG boost +25%, 1 T DODGE -12",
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
      descEn: "Reaction Burn & Torch +10, self 2 T -20%",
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
      descEn: "On kill DMG boost +24% / +3（2 T ）, PROT -12%",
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
      descEn: "HP restore & Stress relief 5, spends Torch -6",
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
      hook: 'on_heal',
      name: '圣殿黄金圣杯',
      descZh: '受疗溢出转为 120% 圣光护盾（上限16）并亮灯 +4，自身1回合闪避 -5',
      nameEn: "Ziggurat Golden Chalice",
      descEn: "120% of Overheal converts to Sacred Shield (cap 16) & +4 Torch; self -5 DODGE (1 turn)",
      run(state, ctx) {
        const { unit, overheal } = ctx;
        if (!overheal || overheal <= 0) return null;
        const sh = Math.min(16, Math.max(3, Math.round(overheal * 1.2)));
        unit.tempShield = Math.min(48, (unit.tempShield || 0) + sh);
        safeTorch(state, 4);
        pushMod(unit, 'dodge', -5, 1, '圣杯庄严', 'ac_m06:dodge');
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '圣光护盾' });
        logMech(state, `🏆 [圣殿黄金圣杯] 溢出治疗化为 +${sh} 圣光护盾并亮灯 +4，闪避 -5！`);
        return { triggered: true };
      }
    },

    ancient_cradle_eq_07: {
      uniqueMechId: 'ac_m07',
      hook: 'on_shield_shatter',
      name: '太阳法老权杖',
      descZh: '护盾击碎时耀斑致盲攻击者（命中 -14，2回合）并亮灯 +8，自身压力 +3',
      nameEn: "Solar Pharaoh's Scepter",
      descEn: "On Shield Shatter: blind attacker (-14 ACC, 2 turns) & +8 Torch; self +3 Stress",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead) return null;
        pushMod(attacker, 'acc', -14, 2, '日轮耀斑', 'ac_m07:acc');
        safeTorch(state, 8);
        safeStress(state, unit, 3);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '耀斑致盲' });
        logMech(state, '☀️ [太阳法老权杖] 护盾碎裂触发耀斑致盲攻击者(命中-14)并亮灯 +8，自身压力 +3！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_08: {
      uniqueMechId: 'ac_m08',
      hook: 'on_hurt',
      name: '黄金阿修罗战意',
      descZh: '受击激发1回合反击且暴击 +15%（2回合），自身 +6 压力',
      descEn: "When hit 1 T Riposte & Crit +15%（2 T ）, self +6 Stress",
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
      descEn: "T +14 Shield & Stress relief 6, SPD -5",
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
      descEn: "Blight target DMG boost +28% & -14%, self +3 Stress",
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
      descEn: "When hit -8 +10 Shield",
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
      descEn: "Reaction Blight （ Each turn 4·2 T ）, self 1 T DODGE -5",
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
      name: '圣碑青铜护肩',
      descZh: '受击时立刻亮灯 +5 并获得 2 回合再生（3 HP/T），自身1回合速度 -1',
      nameEn: "Stele Bronze Pauldrons",
      descEn: "When hit: +5 Torch & gain 2-turn HoT (+3 HP/turn); self -1 SPD (1 turn)",
      run(state, ctx) {
        const { unit } = ctx;
        safeTorch(state, 5);
        if (!Array.isArray(unit.hots)) unit.hots = [];
        unit.hots.push({ amount: 3, dur: 2, label: '圣碑微愈' });
        pushMod(unit, 'spd', -1, 1, '青铜沉重', 'ac_l13:spd');
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '圣碑再生' });
        logMech(state, '🏛️ [圣碑青铜护肩] 受击亮灯 +5 并获 2 回合再生(3 HP/T)，速度 -1！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_14: {
      uniqueMechId: 'ac_l14',
      hook: 'on_hit',
      name: '金刚杵破邪雷',
      descZh: '挂感电并击碎至多 8 点护盾，自身 +3 压力',
      descEn: "Shock & 8 Shield, self +3 Stress",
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
      hook: 'on_heal',
      name: '巴比伦星盘',
      descZh: '受疗时全队火炬 +6 且自身下回合极速/速度 +2，但下回合伤害 -6%',
      nameEn: "Babylonian Astrolabe",
      descEn: "When healed: +6 Torch & +2 SPD (1 turn); self -6% DMG (1 turn)",
      run(state, ctx) {
        const { unit, isHot } = ctx;
        if (isHot) return null;
        safeTorch(state, 6);
        pushMod(unit, 'spd', 2, 1, '星盘校准', 'ac_l15:spd');
        pushMod(unit, 'dmgPct', -6, 1, '星象克制', 'ac_l15:dmg');
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '星盘亮灯' });
        logMech(state, '🌟 [巴比伦星盘] 受疗亮灯 +6 并提速 +2，下回合伤害 -6%！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_16: {
      uniqueMechId: 'ac_l16',
      hook: 'on_attack_pre',
      name: '阿修罗业火战轮',
      descZh: '自身拥有护盾时攻击增伤 +22% 并消耗 4 点护盾化为必中破甲冲击',
      nameEn: "Asura's Karmic Chakram",
      descEn: "While shielded: consume 4 Shield for +22% DMG & +10 ACC (1 turn)",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.tempShield || 0) < 4) return null;
        unit.tempShield = Math.max(0, (unit.tempShield || 0) - 4);
        pushMod(unit, 'acc', 10, 1, '业火锁定', 'ac_l16:acc');
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '燃盾重击' });
        logMech(state, '🔥 [阿修罗业火战轮] 消耗 4 护盾爆发 +22% 伤害与命中 +10！');
        return { triggered: true, dmgMul: 1.22 };
      }
    },

    ancient_cradle_eq_17: {
      uniqueMechId: 'ac_l17',
      hook: 'on_turn_start',
      name: '黄金圣甲虫徽章',
      descZh: '火炬 ≥ 75 时回合初自动赋予 2 回合再生（4 HP/T）并减压 2，火炬 -5',
      nameEn: "Golden Scarab Signet",
      descEn: "At Torch >= 75: gain 2-turn HoT (+4 HP/turn) & relieve 2 Stress; Torch -5",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) < 75) return null;
        if (!Array.isArray(unit.hots)) unit.hots = [];
        unit.hots.push({ amount: 4, dur: 2, label: '圣甲再生' });
        safeStress(state, unit, -2);
        safeTorch(state, -5);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '圣甲再生' });
        logMech(state, '🪲 [黄金圣甲虫徽章] 满光赐予 2 回合再生(4 HP/T)与减压 2，火炬 -5！');
        return { triggered: true };
      }
    },

    ancient_cradle_eq_18: {
      uniqueMechId: 'ac_l18',
      hook: 'on_kill',
      name: '那伽毒匕淬刃',
      descZh: '击杀回血 +5 且闪避 +14（2回合），自身 +4 压力',
      descEn: "On kill HP restore +5 & DODGE +14（2 T ）, self +4 Stress",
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
      descEn: ">= 40 3 HP Stress relief 9",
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
      descEn: "On hit Burn target 7 & Torch +5, self +3 Stress",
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
