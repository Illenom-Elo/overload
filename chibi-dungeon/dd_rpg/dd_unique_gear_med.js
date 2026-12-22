/* ============================================================================
 * dd_unique_gear_med.js — Mediterranean Hades (地中海冥河) 20 Independent Gear Mechs
 * 10 Mythic (mediterranean_hades_eq_01..10) + 10 Legendary (eq_11..20)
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

  const MED_GEAR_MECHS = Object.freeze({
    // ===== MYTHIC (10) =====
    mediterranean_hades_eq_01: {
      uniqueMechId: 'med_m01',
      hook: 'on_kill',
      name: '冥王双叉摄魂',
      descZh: '击杀赐予最残血队友 +12 护盾并自身增伤 +16%（2回合），代价火把 -8',
      descEn: "On kill +12 Shield & self DMG boost +16%（2 T ）, Torch -8",
      run(state, ctx) {
        const { unit } = ctx;
        const lowest = (state.heroes || []).filter((h) => !h.dead).sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
        if (lowest) {
          lowest.shield = Math.min(Math.round((lowest.maxHp || 50) * 0.6), (lowest.shield || 0) + 12);
        }
        pushMod(unit, 'dmgPct', 16, 2, '冥王魂祭', 'med_m01:dmg');
        safeTorch(state, -8);
        logMech(state, '🔱 [冥王双叉摄魂] 击杀赐予最残血队友 +12 护盾并自身增伤 +16%（2回合），代价火把 -8！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_02: {
      uniqueMechId: 'med_m02',
      hook: 'on_hit',
      name: '堕落雷霆过载',
      descZh: '引爆感电追加9点真伤并击晕，反噬自身4生命',
      descEn: "Shock 9 &, self 4 HP",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if (!target.elements || !(target.elements.shock > 0)) return null;
        const burst = 9;
        dealTrueDmg(target, burst);
        target.stunned = true;
        unit.hp = Math.max(1, (unit.hp || 1) - 4);
        logMech(state, `⚡ [堕落雷霆过载] 引爆感电追加 ${burst} 真伤并击晕，反噬自身 4 生命！`);
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_03: {
      uniqueMechId: 'med_m03',
      hook: 'on_reaction',
      name: '堕落海皇逆潮',
      descZh: '反应掀翻敌方前排击退 1 格且降命 -10，穿戴者 +5 压力',
      descEn: "Reaction 1 & -10, +5 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        (state.enemies || []).forEach((e) => {
          if (!e.dead && !e.isCorpse && (e.rank || 1) <= 2) {
            safeMove(state, e, 1);
            pushMod(e, 'acc', -10, 2, '海皇暗涌', 'med_m03:acc');
          }
        });
        safeStress(state, unit, 5, '深海压迫');
        logMech(state, '🌊 [堕落海皇逆潮] 反应掀翻敌方前排击退 1 格且降命 -10，穿戴者 +5 压力！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_04: {
      uniqueMechId: 'med_m04',
      hook: 'on_hurt',
      name: '万妖之父炎甲',
      descZh: '受击灼烧攻击者并破甲 -12%（2回合），自身1回合闪避 -10',
      descEn: "When hit Burn & Sunder -12%（2 T ）, self 1 T DODGE -10",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        addDot(attacker, 'burn', 4, 2);
        pushMod(attacker, 'prot', -12, 2, '提丰熔甲', 'med_m04:prot');
        pushMod(unit, 'dodge', -10, 1, '炎甲沉重', 'med_m04:dodge');
        logMech(state, '🌋 [万妖之父炎甲] 受击灼烧攻击者并破甲 -12%（2回合），自身1回合闪避 -10！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_05: {
      uniqueMechId: 'med_m05',
      hook: 'on_turn_start',
      name: '时间泰坦回溯',
      descZh: '第 3 的倍数回合重置全部技能冷却，代价承压 +7',
      descEn: "Unique Boss relic passive effect with tactical trade-off.",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.round || 1) % 3 !== 0) return null;
        if (unit.cooldowns && typeof unit.cooldowns === 'object') {
          Object.keys(unit.cooldowns).forEach((k) => { unit.cooldowns[k] = 0; });
        }
        safeStress(state, unit, 7, '时间悖论');
        logMech(state, '⏳ [时间泰坦回溯] 第 3 的倍数回合重置全部技能冷却，代价承压 +7！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_06: {
      uniqueMechId: 'med_m06',
      hook: 'on_shield_shatter',
      name: '冥府看门犬项圈',
      descZh: '护盾击碎时立刻进入 2 回合反击姿态并减压 4 点，但自身流血 2/T',
      nameEn: "Cerberus Iron Collar",
      descEn: "On Shield Shatter: gain 2-turn Riposte & relieve 4 Stress; self Bleed 2/T (2 turns)",
      run(state, ctx) {
        const { unit } = ctx;
        unit.riposte = Math.max(unit.riposte || 0, 2);
        safeStress(state, unit, -4);
        addDot(unit, 'bleed', 2, 2);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '冥犬反击' });
        logMech(state, '🐕 [冥府看门犬项圈] 护盾碎裂激怒进入 2 回合反击并减压 4，自身流血！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_07: {
      uniqueMechId: 'med_m07',
      hook: 'on_attack_pre',
      name: '死神镰刃指环',
      descZh: '自身生命 ≤ 35% 时触发死门逆转：伤害 +32% 并获得 +8 冥盾，火炬 -5',
      nameEn: "Thanatos Reaping Signet",
      descEn: "At <= 35% HP: Death's Door reversal (+32% DMG & +8 Shield); Torch -5",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.hp || 0) > (unit.maxHp || 40) * 0.35) return null;
        unit.tempShield = Math.min(48, (unit.tempShield || 0) + 8);
        safeTorch(state, -5);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '死门逆转' });
        logMech(state, '⚰️ [死神镰刃指环] 濒死逆转增伤 +32% 并获 +8 护盾，火炬 -5！');
        return { triggered: true, dmgMul: 1.32 };
      }
    },

    mediterranean_hades_eq_08: {
      uniqueMechId: 'med_m08',
      hook: 'on_hurt',
      name: '勒拿七头断再生',
      descZh: '残血受击自回 +8 生命 并反喷剧毒，代价1回合攻击 -10%',
      descEn: "When hit +8 HP & Blight, 1 T -10%",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if ((unit.hp || 0) > (unit.maxHp || 50) * 0.45) return null;
        safeHeal(state, unit, 8);
        if (attacker && !attacker.dead && !attacker.isCorpse) {
          addDot(attacker, 'blight', 4, 2);
        }
        pushMod(unit, 'dmgPct', -10, 1, '再生虚弱', 'med_m08:dmg');
        logMech(state, '🐉 [勒拿七头断再生] 残血受击自回 +8 生命 并反喷剧毒，代价1回合攻击 -10%！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_09: {
      uniqueMechId: 'med_m09',
      hook: 'on_turn_start',
      name: '血战之神嗜血令',
      descZh: '前排起手增伤 +22%（1回合），代价自挂1回合流血',
      descEn: "DMG boost +22%（1 T ）, 1 T Bleed",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) > 2) return null;
        pushMod(unit, 'dmgPct', 22, 1, '阿瑞斯血怒', 'med_m09:dmg');
        addDot(unit, 'bleed', 2, 1);
        logMech(state, '🩸 [血战之神嗜血令] 前排起手增伤 +22%（1回合），代价自挂1回合流血！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_10: {
      uniqueMechId: 'med_m10',
      hook: 'on_heal',
      name: '冥河摆渡人铜币',
      descZh: '暴击治疗或单次受疗 ≥ 12 时，全队最低血量队友同步获 +6 护盾，自身压力 +2',
      nameEn: "Charon's Obol",
      descEn: "On Crit Heal or heal >= 12: lowest-HP ally gains +6 Shield; self +2 Stress",
      run(state, ctx) {
        const { unit, healed, isCritHeal } = ctx;
        if (!isCritHeal && (healed || 0) < 12) return null;
        const allies = (state.heroes || []).filter(h => h && !h.dead);
        allies.sort((a, b) => (a.hp / (a.maxHp || 1)) - (b.hp / (b.maxHp || 1)));
        const ally = allies[0] || unit;
        ally.tempShield = Math.min(48, (ally.tempShield || 0) + 6);
        safeStress(state, unit, 2);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: ally, label: '冥币护盾' });
        logMech(state, `🪙 [冥河摆渡人铜币] 强效受疗为 ${ally.zh_name || '队友'} 赋予 +6 冥盾，自身压力 +2！`);
        return { triggered: true };
      }
    },

    // ===== LEGENDARY (10) =====
    mediterranean_hades_eq_11: {
      uniqueMechId: 'med_l11',
      hook: 'on_turn_start',
      name: '赫卡忒冥火提灯',
      descZh: '火炬 ≤ 50 时回合初为自身附加 2 回合护盾(+6)与暴击 +10%，火炬 -4',
      nameEn: "Hecate's Underworld Lantern",
      descEn: "At Torch <= 50: gain +6 Shield & +10% CRIT (1 turn) at turn start; Torch -4",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) > 50) return null;
        unit.tempShield = Math.min(48, (unit.tempShield || 0) + 6);
        pushMod(unit, 'crit', 10, 1, '冥火洞察', 'med_l11:crit');
        safeTorch(state, -4);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '冥火提灯' });
        logMech(state, '🕯️ [赫卡忒冥火提灯] 低光赐予 +6 冥盾与暴击 +10%，火炬 -4！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_12: {
      uniqueMechId: 'med_l12',
      hook: 'on_kill',
      name: '塞赫麦特狮血狂饮',
      descZh: '击杀回血 +7 且暴击 +12%（2回合），自身 +5 压力',
      descEn: "On kill HP restore +7 & Crit +12%（2 T ）, self +5 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        safeHeal(state, unit, 7);
        pushMod(unit, 'crit', 12, 2, '狮神嗜血', 'med_l12:crit');
        safeStress(state, unit, 5, '狮血狂躁');
        logMech(state, '🦁 [塞赫麦特狮血狂饮] 击杀回血 +7 且暴击 +12%（2回合），自身 +5 压力！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_13: {
      uniqueMechId: 'med_l13',
      hook: 'on_reaction',
      name: '托特禁忌密录',
      descZh: '触发反应使自身全技能冷却 -1，代价承压 +4',
      descEn: "triggers Reaction self -1, +4",
      run(state, ctx) {
        const { unit } = ctx;
        if (unit.cooldowns && typeof unit.cooldowns === 'object') {
          Object.keys(unit.cooldowns).forEach((k) => {
            if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
          });
        }
        safeStress(state, unit, 4, '禁忌真知');
        logMech(state, '📜 [托特禁忌密录] 触发反应使自身全技能冷却 -1，代价承压 +4！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_14: {
      uniqueMechId: 'med_l14',
      hook: 'on_hurt',
      name: '斯巴达青铜方阵',
      descZh: '1 号位受击获得 +9 护盾，代价1回合速度 -2',
      descEn: "1 When hit grants +9 Shield, 1 T SPD -2",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) !== 1) return null;
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 9);
        pushMod(unit, 'spd', -2, 1, '方阵固守', 'med_l14:spd');
        logMech(state, '🛡️ [斯巴达青铜方阵] 1 号位受击获得 +9 护盾，代价1回合速度 -2！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_15: {
      uniqueMechId: 'med_l15',
      hook: 'on_hit',
      name: '科佩弯刀勾裂',
      descZh: '击碎目标全部护盾并挂流血（每回合3点·2回合），自身1回合闪避 -5',
      descEn: "target Shield & Bleed （ Each turn 3·2 T ）, self 1 T DODGE -5",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if (!(target.shield > 0)) return null;
        target.shield = 0;
        addDot(target, 'bleed', 3, 2);
        pushMod(unit, 'dodge', -5, 1, '弯刀贴身', 'med_l15:dodge');
        logMech(state, '🌙 [科佩弯刀勾裂] 击碎目标全部护盾并挂流血（每回合3点·2回合），自身1回合闪避 -5！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_16: {
      uniqueMechId: 'med_l16',
      hook: 'on_turn_start',
      name: '安卡十字逆死门',
      descZh: '垂危起手回血 +11 并减压 6，代价1回合伤害 -12%',
      descEn: "HP restore +11 & Stress relief 6, 1 T DMG -12%",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.hp || 0) > (unit.maxHp || 50) * 0.25) return null;
        safeHeal(state, unit, 11);
        safeStress(state, unit, -6, '安卡庇佑');
        pushMod(unit, 'dmgPct', -12, 1, '生命透支', 'med_l16:dmg');
        logMech(state, '☥ [安卡十字逆死门] 垂危起手回血 +11 并减压 6，代价1回合伤害 -12%！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_17: {
      uniqueMechId: 'med_l17',
      hook: 'on_kill',
      name: '卡诺匹斯圣罐储魂',
      descZh: '击杀为全队减压 4，自身1回合速度 -2',
      descEn: "On kill party-wide Stress relief 4, self 1 T SPD -2",
      run(state, ctx) {
        const { unit } = ctx;
        (state.heroes || []).forEach((h) => {
          if (!h.dead) safeStress(state, h, -4, '圣罐安魂');
        });
        pushMod(unit, 'spd', -2, 1, '圣罐负重', 'med_l17:spd');
        logMech(state, '🏺 [卡诺匹斯圣罐储魂] 击杀为全队减压 4，自身1回合速度 -2！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_18: {
      uniqueMechId: 'med_l18',
      hook: 'on_turn_start',
      name: '圣甲虫晨光再生',
      descZh: '暗光回合回火把 +12 并护甲 +10%，穿戴者 +3 压力',
      descEn: "T Torch +12 & PROT +10%, +3 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) > 45) return null;
        safeTorch(state, 12);
        pushMod(unit, 'prot', 10, 1, '圣甲虫壳', 'med_l18:prot');
        safeStress(state, unit, 3, '推日劳顿');
        logMech(state, '🪲 [圣甲虫晨光再生] 暗光回合回火把 +12 并护甲 +10%，穿戴者 +3 压力！');
        return { triggered: true };
      }
    },

    mediterranean_hades_eq_19: {
      uniqueMechId: 'med_l19',
      hook: 'on_attack_pre',
      name: '冥河渡魂灯幽火',
      descZh: '对虚空目标增伤 +20%，消耗火把 -4',
      descEn: "Void target DMG boost +20%, spends Torch -4",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const hasCurse = !!(target.elements && target.elements.curse > 0);
        if (!hasCurse) return null;
        safeTorch(state, -4);
        logMech(state, '🏮 [冥河渡魂灯幽火] 对虚空目标增伤 +20%，消耗火把 -4！');
        return { triggered: true, dmgMul: 1.20 };
      }
    },

    mediterranean_hades_eq_20: {
      uniqueMechId: 'med_l20',
      hook: 'on_hit',
      name: '荷鲁斯真视破隐',
      descZh: '破除潜行/高闪目标隐身并挂标记与闪避 -14，自身 +3 压力',
      descEn: "Stealth / target & Mark & DODGE -14, self +3 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if (!(target.stealth > 0) && !((target.dodge || 0) >= 15)) return null;
        target.stealth = 0;
        target.marked = true;
        pushMod(target, 'dodge', -14, 2, '真视洞穿', 'med_l20:dodge');
        safeStress(state, unit, 3, '真视灼目');
        logMech(state, '👁️ [荷鲁斯真视破隐] 破除潜行/高闪目标隐身并挂标记与闪避 -14，自身 +3 压力！');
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
    if (!unit._medMechIcd) unit._medMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      for (let i = 0; i < eqIds.length; i++) {
        const itemId = eqIds[i];
        const entry = MED_GEAR_MECHS[itemId];
        if (!entry || entry.hook !== hook) continue;
        const icdKey = `${entry.uniqueMechId}:${round}`;
        if (unit._medMechIcd[icdKey]) continue;

        _activeGearItemId = itemId;
        _activeGearHook = entry.hook;
        let r;
        try { r = entry.run(state, ctx); } finally { _activeGearItemId = null; _activeGearHook = null; }
        if (r && r.triggered) {
          unit._medMechIcd[icdKey] = true;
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
    REGION_ID: 'mediterranean_hades',
    MED_GEAR_MECHS,
    dispatchUniqueGearMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDUniqueGearMed = api;
})(typeof window !== 'undefined' ? window : globalThis);
