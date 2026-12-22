/* ============================================================================
 * dd_unique_gear_rlyeh.js — R'lyeh Abyss (拉莱耶深渊) 20 Independent Gear Mechs
 * 10 Mythic (rlyeh_abyss_eq_01..10) + 10 Legendary (rlyeh_abyss_eq_11..20)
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

  const RLYEH_GEAR_MECHS = Object.freeze({
    // ===== MYTHIC (10) =====
    rlyeh_abyss_eq_01: {
      uniqueMechId: 'rly_m01',
      hook: 'on_attack_pre',
      name: '达贡深海压溃',
      descZh: '暗光 ≤35 增伤 +30% 并压碎护甲 -15%，穿戴者 +5 压力',
      descEn: "<= 35 DMG boost +30% & PROT -15%, +5 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const torch = state.torch == null ? 60 : state.torch;
        if (torch > 35) return null;
        pushMod(target, 'prot', -15, 2, '深海压溃', 'rly_m01:prot');
        safeStress(state, unit, 5, '达贡深渊呼唤');
        logMech(state, '🐙 [达贡深海压溃] 暗光 <=35 增伤 +30% 并压碎护甲 -15%，穿戴者 +5 压力！');
        return { triggered: true, dmgMul: 1.30 };
      }
    },

    rlyeh_abyss_eq_02: {
      uniqueMechId: 'rly_m02',
      hook: 'on_hit',
      name: '海德深渊潮蚀',
      descZh: '对冻结/虚空目标附加剧毒（每回合5点·2回合）并自回 +6 生命，火把 -6',
      descEn: "/ Void target Blight （ Each turn 5·2 T ） & +6 HP, Torch -6",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if (!target.elements || !(target.elements.freeze > 0 || target.elements.curse > 0)) return null;
        addDot(target, 'blight', 5, 2);
        safeHeal(state, unit, 6);
        safeTorch(state, -6);
        logMech(state, '🌊 [海德深渊潮蚀] 对冻结/虚空目标附加剧毒（每回合5点·2回合）并自回 +6 生命，火把 -6！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_03: {
      uniqueMechId: 'rly_m03',
      hook: 'on_turn_start',
      name: '黄衣之王疯语',
      descZh: '高压 ≥55 烙印敌方易伤 +25%（2回合），自身额外 +4 压力',
      descEn: ">= 55 +25%（2 T ）, self bonus +4 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.stress || 0) < 55) return null;
        const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
        if (living.length === 0) return null;
        const victim = living[0];
        victim.marked = true;
        pushMod(victim, 'dmgTakenPct', 25, 2, '黄印易伤', 'rly_m03:vuln');
        safeStress(state, unit, 4, '黄衣凝视');
        logMech(state, '👑 [黄衣之王疯语] 高压 >=55 烙印敌方易伤 +25%（2回合），自身额外 +4 压力！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_04: {
      uniqueMechId: 'rly_m04',
      hook: 'on_hurt',
      name: '旧日沉睡梦魇',
      descZh: '受击拖慢攻击者速 -5 / 命 -12 并获 +8 护盾，火把 -7',
      descEn: "When hit -5 / -12 & +8 Shield, Torch -7",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        pushMod(attacker, 'spd', -5, 2, '沉睡梦魇', 'rly_m04:spd');
        pushMod(attacker, 'acc', -12, 2, '梦境迷失', 'rly_m04:acc');
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 8);
        safeTorch(state, -7);
        logMech(state, '💤 [旧日沉睡梦魇] 受击拖慢攻击者速 -5 / 命 -12 并获 +8 护盾，火把 -7！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_05: {
      uniqueMechId: 'rly_m05',
      hook: 'on_hit',
      name: '伏行混沌换位',
      descZh: '强行互换目标与敌方末尾站位并降闪 -14，自身 +4 压力',
      descEn: "target & & -14, self +4 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const foes = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse && e !== target);
        if (foes.length === 0) return null;
        const swap = foes[foes.length - 1];
        const tmp = target.rank;
        target.rank = swap.rank;
        swap.rank = tmp;
        pushMod(target, 'dodge', -14, 2, '混沌失衡', 'rly_m05:dodge');
        safeStress(state, unit, 4, '伏行畸变');
        logMech(state, '🌀 [伏行混沌换位] 强行互换目标与敌方末尾站位并降闪 -14，自身 +4 压力！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_06: {
      uniqueMechId: 'rly_m06',
      hook: 'on_kill',
      name: '黑山羊血祭孕育',
      descZh: '击杀献祭自身 5 生命，令全体存活队友回复 +7 生命',
      descEn: "On kill self 5 HP, restores +7 HP",
      run(state, ctx) {
        const { unit } = ctx;
        (state.heroes || []).forEach((h) => {
          if (!h.dead) safeHeal(state, h, 7);
        });
        unit.hp = Math.max(1, (unit.hp || 1) - 5);
        logMech(state, '🐐 [黑山羊血祭孕育] 击杀献祭自身 5 生命，令全体存活队友回复 +7 生命！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_07: {
      uniqueMechId: 'rly_m07',
      hook: 'on_reaction',
      name: '万物归一门扉',
      descZh: '反应撕开时空裂隙追加 12 真伤并自身全部冷却 -1，承压 +6',
      descEn: "Reaction 12 & self -1, +6",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        dealTrueDmg(target, 12);
        if (unit.cooldowns && typeof unit.cooldowns === 'object') {
          Object.keys(unit.cooldowns).forEach((k) => {
            if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
          });
        }
        safeStress(state, unit, 6, '时空门扉反噬');
        logMech(state, '🚪 [万物归一门扉] 反应撕开时空裂隙追加 12 真伤并自身全部冷却 -1，承压 +6！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_08: {
      uniqueMechId: 'rly_m08',
      hook: 'on_attack_pre',
      name: '盲目痴愚狂乱',
      descZh: '奇数回合增伤+32%、暴击+16%且火把-5；偶数回合伤害-12%并自身减压4',
      descEn: "T DMG boost +32%、 Crit +16% & Torch -5; T DMG -12% & self Stress relief 4",
      run(state, ctx) {
        const { unit } = ctx;
        const torch = state.torch == null ? 60 : state.torch;
        const bonus = (state.round || 1) % 2 === 1 ? 1.32 : 0.88;
        if (bonus > 1) {
          pushMod(unit, 'crit', 16, 1, '盲目狂喜', 'rly_m08:crit');
          if (torch > 20) safeTorch(state, -5);
          logMech(state, '👁️ [盲目痴愚狂乱] 奇数回合引动原初混沌：增伤 +32%、暴击 +16%，火把 -5！');
        } else {
          safeStress(state, unit, -4, '痴愚麻木');
          logMech(state, '👁️ [盲目痴愚狂乱] 偶数回合陷入痴愚：本次伤害 -12%，自身减压 4！');
        }
        return { triggered: true, dmgMul: bonus };
      }
    },

    rlyeh_abyss_eq_09: {
      uniqueMechId: 'rly_m09',
      hook: 'on_turn_start',
      name: '恩凯惰眠壁垒',
      descZh: '前排起手护甲 +20% 并减压 6，代价速度 -4',
      descEn: "PROT +20% & Stress relief 6, SPD -4",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) > 2) return null;
        pushMod(unit, 'prot', 20, 1, '恩凯黑泥甲', 'rly_m09:prot');
        safeStress(state, unit, -6, '深渊惰眠');
        pushMod(unit, 'spd', -4, 1, '惰眠迟缓', 'rly_m09:spd');
        logMech(state, '🪨 [恩凯惰眠壁垒] 前排起手护甲 +20% 并减压 6，代价速度 -4！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_10: {
      uniqueMechId: 'rlyeh_m10',
      hook: 'on_shield_shatter',
      name: '拉莱耶星渊甲壳',
      descZh: '护盾击碎时触发虚空坍缩：对攻击者造成 10 点真实伤害并自身减压 5，火炬 -8',
      nameEn: "R'lyeh Star-Abyss Carapace",
      descEn: "On Shield Shatter: deal 10 True DMG to attacker & relieve 5 Stress; Torch -8",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (attacker && !attacker.dead && !attacker.isCorpse) {
          attacker.hp = Math.max(1, (attacker.hp || 1) - 10);
        }
        safeStress(state, unit, -5);
        safeTorch(state, -8);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '虚空反噬' });
        logMech(state, '🐙 [拉莱耶星渊甲壳] 护盾碎裂反噬攻击者 10 点真伤并减压 5，火炬 -8！');
        return { triggered: true };
      }
    },

    // ===== LEGENDARY (10) =====
    rlyeh_abyss_eq_11: {
      uniqueMechId: 'rly_l11',
      hook: 'on_turn_start',
      name: '死灵残页禁咒',
      descZh: '起手为敌方前排挂虚空（2回合），穿戴者 +5 压力',
      descEn: "Void （2 T ）, +5 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
        if (living.length === 0) return null;
        const target = living[0];
        if (!target.elements) target.elements = {};
        target.elements.curse = Math.max(target.elements.curse || 0, 2);
        safeStress(state, unit, 5, '诵读死灵之书');
        logMech(state, '📖 [死灵残页禁咒] 起手为敌方前排挂虚空（2回合），穿戴者 +5 压力！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_12: {
      uniqueMechId: 'rly_l12',
      hook: 'on_hit',
      name: '黑曜触须缠绞',
      descZh: '将后排目标拉前 1 格并挂流血，自身1回合闪避 -5',
      descEn: "target 1 & Bleed, self 1 T DODGE -5",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((target.rank || 1) < 3) return null;
        safeMove(state, target, -1);
        addDot(target, 'bleed', 3, 2);
        pushMod(unit, 'dodge', -5, 1, '触须伸展', 'rly_l12:dodge');
        logMech(state, '🦑 [黑曜触须缠绞] 将后排目标拉前 1 格并挂流血，自身1回合闪避 -5！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_13: {
      uniqueMechId: 'rly_l13',
      hook: 'on_hurt',
      name: '非欧魔方折跃',
      descZh: '受击空间折跃换位并获1回合闪避 +16，自身 +3 压力',
      descEn: "When hit & 1 T DODGE +16, self +3 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        const oldRank = unit.rank || 1;
        safeMove(state, unit, oldRank <= 2 ? 1 : -1);
        pushMod(unit, 'dodge', 16, 1, '空间折跃', 'rly_l13:dodge');
        safeStress(state, unit, 3, '几何晕眩');
        logMech(state, '🧊 [非欧魔方折跃] 受击空间折跃换位并获1回合闪避 +16，自身 +3 压力！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_14: {
      uniqueMechId: 'rly_l14',
      hook: 'on_turn_start',
      name: '深海铜灯微芒',
      descZh: '极暗 ≤30 复燃火把 +10 且命中 +10，代价闪避 -6',
      descEn: "<= 30 Torch +10 & On hit +10, DODGE -6",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) > 30) return null;
        safeTorch(state, 10);
        pushMod(unit, 'acc', 10, 1, '铜灯照暗', 'rly_l14:acc');
        pushMod(unit, 'dodge', -6, 1, '提灯显形', 'rly_l14:dodge');
        logMech(state, '🏮 [深海铜灯微芒] 极暗 <=30 复燃火把 +10 且命中 +10，代价闪避 -6！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_15: {
      uniqueMechId: 'rlyeh_l15',
      hook: 'on_kill',
      name: '旧日支配者骨铃',
      descZh: '击杀敌人时立刻获得 +8 深渊护盾并叠加 2 回合再生（4 HP/T），火炬 -6',
      nameEn: "Great Old One Bone Bell",
      descEn: "On kill: gain +8 Abyssal Shield & 2-turn HoT (+4 HP/turn); Torch -6",
      run(state, ctx) {
        const { unit } = ctx;
        unit.tempShield = Math.min(48, (unit.tempShield || 0) + 8);
        if (!Array.isArray(unit.hots)) unit.hots = [];
        unit.hots.push({ amount: 4, dur: 2, label: '深渊骨愈' });
        safeTorch(state, -6);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '骨铃汲魂' });
        logMech(state, '🔔 [旧日支配者骨铃] 击杀汲魂获 +8 护盾与再生(4 HP/T)，火炬 -6！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_16: {
      uniqueMechId: 'rly_l16',
      hook: 'on_reaction',
      name: '星辰棱镜折射',
      descZh: '反应星光折射另一名敌人造成 8 真伤，火把 -4',
      descEn: "Reaction enemy deals 8, Torch -4",
      run(state, ctx) {
        const { unit, target } = ctx;
        const others = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse && e !== target);
        if (others.length === 0) return null;
        dealTrueDmg(others[0], 8);
        safeTorch(state, -4);
        logMech(state, '💎 [星辰棱镜折射] 反应星光折射另一名敌人造成 8 真伤，火把 -4！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_17: {
      uniqueMechId: 'rly_l17',
      hook: 'on_attack_pre',
      name: '疯狂眼球直视',
      descZh: '压力 ≥40 洞察弱点增伤 +22%，自身 +3 压力',
      descEn: "Stress >= 40 DMG boost +22%, self +3 Stress",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((unit.stress || 0) < 40) return null;
        safeStress(state, unit, 3, '直视深渊');
        logMech(state, '👁️‍🗨️ [疯狂眼球直视] 压力 >=40 洞察弱点增伤 +22%，自身 +3 压力！');
        return { triggered: true, dmgMul: 1.22 };
      }
    },

    rlyeh_abyss_eq_18: {
      uniqueMechId: 'rly_l18',
      hook: 'on_hurt',
      name: '深渊铁锚定海',
      descZh: '受击抗移位 +60% 且拖慢攻击者速 -3，自身速 -2',
      descEn: "When hit +60% & -3, self -2",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        pushMod(unit, 'res_move', 60, 2, '铁锚锚定', 'rly_l18:resMove');
        if (attacker && !attacker.dead && !attacker.isCorpse) {
          pushMod(attacker, 'spd', -3, 1, '铁锚拖曳', 'rly_l18:spd');
        }
        pushMod(unit, 'spd', -2, 1, '铁锚沉重', 'rly_l18:selfSpd');
        logMech(state, '⚓ [深渊铁锚定海] 受击抗移位 +60% 且拖慢攻击者速 -3，自身速 -2！');
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_19: {
      uniqueMechId: 'rlyeh_l19',
      hook: 'on_heal',
      name: '黄衣之王暗影印',
      descZh: '受疗时随机对 1 名敌人施加 2 回合衰变易伤(护甲-10%)，自身压力 +3',
      nameEn: "King in Yellow Shadow Seal",
      descEn: "When healed: curse 1 random enemy (-10% PROT, 2 turns); self +3 Stress",
      run(state, ctx) {
        const { unit, isHot } = ctx;
        if (isHot) return null;
        const enemies = (state.enemies || []).filter(e => e && !e.dead && !e.isCorpse);
        if (!enemies.length) return null;
        const pick = enemies[Math.floor((state.round || 1) % enemies.length)];
        pushMod(pick, 'prot', -10, 2, '黄衣衰变', 'rlyeh_l19:prot');
        safeStress(state, unit, 3);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '黄衣诅咒' });
        logMech(state, `👁️ [黄衣之王暗影印] 受疗反诅咒 ${pick.zh_name || '敌人'}(护甲-10%)，自身压力 +3！`);
        return { triggered: true };
      }
    },

    rlyeh_abyss_eq_20: {
      uniqueMechId: 'rly_l20',
      hook: 'on_kill',
      name: '古神香炉安魂雾',
      descZh: '击杀为最高压队友减压 10，代价火把 -5',
      descEn: "On kill Stress relief 10, Torch -5",
      run(state, ctx) {
        const { unit } = ctx;
        const stressed = (state.heroes || []).filter((h) => !h.dead).sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
        if (stressed) safeStress(state, stressed, -10, '香炉安魂');
        safeTorch(state, -5);
        logMech(state, '🪔 [古神香炉安魂雾] 击杀为最高压队友减压 10，代价火把 -5！');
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
    if (!unit._rlyehMechIcd) unit._rlyehMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      for (let i = 0; i < eqIds.length; i++) {
        const itemId = eqIds[i];
        const entry = RLYEH_GEAR_MECHS[itemId];
        if (!entry || entry.hook !== hook) continue;
        const icdKey = `${entry.uniqueMechId}:${round}`;
        if (unit._rlyehMechIcd[icdKey]) continue;

        _activeGearItemId = itemId;
        _activeGearHook = entry.hook;
        let r;
        try { r = entry.run(state, ctx); } finally { _activeGearItemId = null; _activeGearHook = null; }
        if (r && r.triggered) {
          unit._rlyehMechIcd[icdKey] = true;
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
    REGION_ID: 'rlyeh_abyss',
    RLYEH_GEAR_MECHS,
    dispatchUniqueGearMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDUniqueGearRlyeh = api;
})(typeof window !== 'undefined' ? window : globalThis);
