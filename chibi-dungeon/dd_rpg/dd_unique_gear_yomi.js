/* ============================================================================
 * dd_unique_gear_yomi.js — Yomi Hyakki (黄泉百鬼) 20 Independent Unique Gear Mechs
 * 10 Mythic (yomi_hyakki_eq_01..10) + 10 Legendary (yomi_hyakki_eq_11..20)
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

  // 20/20 Completely Independent Mechanism Handlers
  const YOMI_GEAR_MECHS = Object.freeze({
    // ===== MYTHIC (10) =====
    yomi_hyakki_eq_01: {
      uniqueMechId: 'yomi_m01',
      hook: 'on_hit',
      name: '八首噬血斩',
      descZh: '命中流血目标溅射邻敌40%伤害(至少2点)并挂流血(每回合3点·2回合)；目标无流血则反噬+4压力',
      descEn: "On hit Bleed target 40% DMG (2) & Bleed ( Each turn 3·2 T ); target Bleed +4 Stress",
      run(state, ctx) {
        const { unit, target, dmg } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const hasBleed = Array.isArray(target.dots) && target.dots.some((d) => d.type === 'bleed' && (d.dur || d.turns || 0) > 0);
        if (hasBleed) {
          const adj = (state.enemies || []).find((e) => !e.dead && !e.isCorpse && e.rank === (target.rank || 1) + 1);
          if (adj) {
            const splash = Math.max(2, Math.round((dmg || 6) * 0.4));
            dealTrueDmg(adj, splash);
            addDot(adj, 'bleed', 3, 2);
            logMech(state, `🐍 [八首噬血斩] 流血溅射邻敌，造成 ${splash} 伤害并挂流血！`);
          }
          return { triggered: true };
        }
        safeStress(state, unit, 4, '八岐嗜血饥渴');
        logMech(state, '🐍 [八首噬血斩] 目标无流血，妖刃反噬穿戴者 +4 压力！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_02: {
      uniqueMechId: 'yomi_m02',
      hook: 'on_attack_pre',
      name: '天丛云雷切',
      descZh: '身处 1/2 前排且拥有护盾或 HoT 时增伤 +24%，自身压力 +3',
      nameEn: "Ame-no-Murakumo Thunderblade",
      descEn: "In Rank 1-2 with Shield or HoT: +24% DMG; self +3 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) > 2) return null;
        const hasSupport = (unit.tempShield || 0) > 0 || (Array.isArray(unit.hots) && unit.hots.length > 0);
        if (!hasSupport) return null;
        safeStress(state, unit, 3);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '雷切共鸣' });
        logMech(state, '⚡ [天丛云雷切] 前排圣佑共鸣增伤 +24%，自身压力 +3！');
        return { triggered: true, dmgMul: 1.24 };
      }
    },

    yomi_hyakki_eq_03: {
      uniqueMechId: 'yomi_m03',
      hook: 'on_hurt',
      name: '九尾妖惑镜',
      descZh: '高血反惑攻击者挂虚空与闪避 -12，消耗火把 -5',
      descEn: "Void & DODGE -12, spends Torch -5",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || attacker.isCorpse) return null;
        if ((unit.hp || 0) <= (unit.maxHp || 50) * 0.5) return null;
        if (!attacker.elements) attacker.elements = {};
        attacker.elements.curse = Math.max(attacker.elements.curse || 0, 2);
        pushMod(attacker, 'dodge', -12, 2, '九尾妖惑', 'yomi_m03:dodge');
        safeTorch(state, -5);
        logMech(state, '🦊 [九尾妖惑镜] 高血反惑攻击者挂虚空与闪避 -12，消耗火把 -5！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_04: {
      uniqueMechId: 'yomi_m04',
      hook: 'on_hurt',
      name: '崇德怨念反噬',
      descZh: '受重创反弹 8 真伤并护甲 +18%，自身承压 +6',
      descEn: "8 & PROT +18%, self +6",
      run(state, ctx) {
        const { unit, attacker, dmg } = ctx;
        if ((dmg || 0) < Math.max(4, Math.round((unit.maxHp || 50) * 0.15))) return null;
        unit._yomiGrudge = true;
        pushMod(unit, 'prot', 18, 1, '怨灵护体', 'yomi_m04:prot');
        if (attacker && !attacker.dead && !attacker.isCorpse) {
          dealTrueDmg(attacker, 8);
        }
        safeStress(state, unit, 6, '崇德怨念反噬');
        logMech(state, '👹 [崇德怨念反噬] 受重创反弹 8 真伤并护甲 +18%，自身承压 +6！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_05: {
      uniqueMechId: 'yomi_m05',
      hook: 'on_turn_start',
      name: '黄泉污秽转生',
      descZh: '转化 1 层持续伤为 +10 护盾与 +3 速度，代价1回合受疗 -15%',
      descEn: "1 +10 Shield & +3 SPD, 1 T -15%",
      run(state, ctx) {
        const { unit } = ctx;
        if (!Array.isArray(unit.dots) || unit.dots.length === 0) return null;
        unit.dots.shift();
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 10);
        pushMod(unit, 'spd', 3, 1, '污秽疾行', 'yomi_m05:spd');
        pushMod(unit, 'healRecvPct', -15, 1, '污秽受疗衰减', 'yomi_m05:heal');
        logMech(state, '🪦 [黄泉污秽转生] 转化 1 层持续伤为 +10 护盾与 +3 速度，代价1回合受疗 -15%！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_06: {
      uniqueMechId: 'yomi_m06',
      hook: 'on_kill',
      name: '雷暴追步',
      descZh: '击杀前移 1 格、闪避 +18 并全技能冷却 -1，代价1回合护甲 -10%',
      descEn: "On kill 1 、 DODGE +18 & -1, 1 T PROT -10%",
      run(state, ctx) {
        const { unit } = ctx;
        safeMove(state, unit, -1);
        pushMod(unit, 'dodge', 18, 2, '雷暴闪身', 'yomi_m06:dodge');
        if (unit.cooldowns && typeof unit.cooldowns === 'object') {
          Object.keys(unit.cooldowns).forEach((k) => {
            if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
          });
        }
        pushMod(unit, 'prot', -10, 1, '雷暴突进破绽', 'yomi_m06:prot');
        logMech(state, '⚡ [雷暴追步] 击杀前移 1 格、闪避 +18 并全技能冷却 -1，代价1回合护甲 -10%！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_07: {
      uniqueMechId: 'yomi_m07',
      hook: 'on_reaction',
      name: '黑日蚀链',
      descZh: '反应引动黑日：火把 -10、追加 10 真伤与易伤，全队 +3 压力',
      descEn: "Reaction: Torch -10、 10 &, party-wide +3 Stress",
      run(state, ctx) {
        const { target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        safeTorch(state, -10);
        dealTrueDmg(target, 10);
        pushMod(target, 'dmgTakenPct', 20, 1, '黑日易伤', 'yomi_m07:vuln');
        (state.heroes || []).forEach((h) => {
          if (!h.dead) safeStress(state, h, 3, '黑日蚀天');
        });
        logMech(state, '🌑 [黑日蚀链] 反应引动黑日：火把 -10、追加 10 真伤与易伤，全队 +3 压力！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_08: {
      uniqueMechId: 'yomi_m08',
      hook: 'on_hit',
      name: '天鼓连锁雷',
      descZh: '暴击感电并连锁后排 7 点雷电真伤，自身1回合速度 -2',
      descEn: "Crit Shock & 7, self 1 T SPD -2",
      run(state, ctx) {
        const { unit, target, isCrit } = ctx;
        if (!isCrit) return null;
        if (target && !target.dead && !target.isCorpse) {
          if (!target.elements) target.elements = {};
          target.elements.shock = Math.max(target.elements.shock || 0, 2);
        }
        const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
        living.sort((a, b) => (b.rank || 1) - (a.rank || 1));
        if (living.length > 0) {
          dealTrueDmg(living[0], 7);
        }
        pushMod(unit, 'spd', -2, 1, '天鼓余震', 'yomi_m08:spd');
        logMech(state, '🥁 [天鼓连锁雷] 暴击感电并连锁后排 7 点雷电真伤，自身1回合速度 -2！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_09: {
      uniqueMechId: 'yomi_m09',
      hook: 'on_turn_start',
      name: '大天狗羽扇',
      descZh: '身处 3/4 后排位时回合初亮灯 +4 并使自身获得 2 回合反击姿态，但护甲 -6%',
      nameEn: "Daitengu Feather Fan",
      descEn: "In Rank 3-4: +4 Torch & gain 2-turn Riposte at turn start; self -6% PROT (1 turn)",
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) < 3) return null;
        safeTorch(state, 4);
        unit.riposte = Math.max(unit.riposte || 0, 2);
        pushMod(unit, 'prot', -6, 1, '羽扇轻身', 'yomi_m09:prot');
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '天狗反击' });
        logMech(state, '🪭 [大天狗羽扇] 后排亮灯 +4 并展开 2 回合反击，护甲 -6%！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_10: {
      uniqueMechId: 'yomi_m10',
      hook: 'on_attack_pre',
      name: '三剑断甲',
      descZh: '命中前排重甲削半护盾且增伤+24%；命中轻甲目标则伤害-10%',
      descEn: "On hit Shield & DMG boost +24%; On hit target DMG -10%",
      run(state, ctx) {
        const { target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const hasArmor = (target.prot || 0) >= 15 || (target.shield || 0) > 0;
        if (hasArmor && (target.rank || 1) <= 2) {
          if (target.shield > 0) target.shield = Math.floor(target.shield * 0.5);
          logMech(state, '⚔️ [三剑断甲] 劈裂前排重甲，削半护盾且本次增伤 +24%！');
          return { triggered: true, dmgMul: 1.24 };
        }
        if (!hasArmor) {
          logMech(state, '⚔️ [三剑断甲] 重剑斩空轻甲目标，本次伤害 -10%！');
          return { triggered: true, dmgMul: 0.90 };
        }
        return null;
      }
    },

    // ===== LEGENDARY (10) =====
    yomi_hyakki_eq_11: {
      uniqueMechId: 'yomi_l11',
      hook: 'on_kill',
      name: '饿者噬骸',
      descZh: '吞噬残骸回复 +10 生命与 +6 护盾，承压 +5',
      descEn: "restores +10 HP & +6 Shield, +5",
      run(state, ctx) {
        const { unit } = ctx;
        const corpseIdx = (state.enemies || []).findIndex((e) => e.isCorpse && !e.dead);
        if (corpseIdx >= 0) {
          state.enemies[corpseIdx].dead = true;
        }
        safeHeal(state, unit, 10);
        unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 6);
        safeStress(state, unit, 5, '饿者噬骸');
        logMech(state, '💀 [饿者噬骸] 吞噬残骸回复 +10 生命与 +6 护盾，承压 +5！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_12: {
      uniqueMechId: 'yomi_l12',
      hook: 'on_shield_shatter',
      name: '九尾狐火面具',
      descZh: '护盾击碎时化为狐火幻影：下回合闪避 +18 并对攻击者施加 2 回合灼烧，自身火炬 -4',
      nameEn: "Kitsune Foxfire Mask",
      descEn: "On Shield Shatter: gain +18 DODGE (1 turn) & Burn attacker (3/T); Torch -4",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        pushMod(unit, 'dodge', 18, 1, '狐火幻身', 'yomi_l12:dodge');
        if (attacker && !attacker.dead) addDot(attacker, 'burn', 3, 2);
        safeTorch(state, -4);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '狐火幻身' });
        logMech(state, '🦊 [九尾狐火面具] 护盾碎裂触发闪避 +18 并灼烧攻击者，火炬 -4！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_13: {
      uniqueMechId: 'yomi_l13',
      hook: 'on_heal',
      name: '黄泉勾玉挂坠',
      descZh: '受疗时立刻获得暴击 +12%（2回合）并减压 2，自身1回合护甲 -6%',
      nameEn: "Yomi Magatama Pendant",
      descEn: "When healed: gain +12% CRIT (2 turns) & relieve 2 Stress; self -6% PROT (1 turn)",
      run(state, ctx) {
        const { unit, isHot } = ctx;
        if (isHot) return null;
        pushMod(unit, 'crit', 12, 2, '勾玉锐意', 'yomi_l13:crit');
        safeStress(state, unit, -2);
        pushMod(unit, 'prot', -6, 1, '勾玉轻甲', 'yomi_l13:prot');
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '勾玉暴击' });
        logMech(state, '🔮 [黄泉勾玉挂坠] 受疗赐予 2 回合暴击 +12% 与减压 2，护甲 -6%！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_14: {
      uniqueMechId: 'yomi_l14',
      hook: 'on_hurt',
      name: '鸟居结界',
      descZh: '明光受击净化1层持续伤并回复火把+6；暗光受击则反噬自身+4压力',
      descEn: "When hit Cleanse 1 & restores Torch +6; When hit self +4 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) >= 50) {
          if (Array.isArray(unit.dots) && unit.dots.length > 0) unit.dots.shift();
          safeTorch(state, 6);
          logMech(state, '⛩️ [鸟居结界] 明光受击净化 1 层持续伤并回复火把 +6！');
          return { triggered: true };
        }
        safeStress(state, unit, 4, '暗夜鸟居亵渎');
        logMech(state, '⛩️ [鸟居结界] 暗光受击触发结界反噬，自身 +4 压力！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_15: {
      uniqueMechId: 'yomi_l15',
      hook: 'on_attack_pre',
      name: '怨勾玉疾袭',
      descZh: '速度压制 ≥3，增伤 +18% 且暴击 +10%，代价自损 3 生命',
      descEn: "SPD >= 3, DMG boost +18% & Crit +10%, 3 HP",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((unit.spd || 0) - (target.spd || 0) < 3) return null;
        pushMod(unit, 'crit', 10, 1, '勾玉疾影', 'yomi_l15:crit');
        unit.hp = Math.max(1, (unit.hp || 1) - 3);
        logMech(state, '💨 [怨勾玉疾袭] 速度压制 >=3，增伤 +18% 且暴击 +10%，代价自损 3 生命！');
        return { triggered: true, dmgMul: 1.18 };
      }
    },

    yomi_hyakki_eq_16: {
      uniqueMechId: 'yomi_l16',
      hook: 'on_hurt',
      name: '黑甲武士反斩',
      descZh: '前排近身受击进入1回合反击且增伤 +8%，代价速度 -2',
      descEn: "When hit 1 T Riposte & DMG boost +8%, SPD -2",
      run(state, ctx) {
        const { unit, attacker } = ctx;
        if (!attacker || attacker.dead || (attacker.rank || 1) > 2) return null;
        unit.riposteTurns = Math.max(unit.riposteTurns || 0, 1);
        pushMod(unit, 'dmgPct', 8, 1, '武士架势', 'yomi_l16:dmg');
        pushMod(unit, 'spd', -2, 1, '重甲沉步', 'yomi_l16:spd');
        logMech(state, '🛡️ [黑甲武士反斩] 前排近身受击进入1回合反击且增伤 +8%，代价速度 -2！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_17: {
      uniqueMechId: 'yomi_l17',
      hook: 'on_shield_shatter',
      name: '雷神太鼓护腕',
      descZh: '护盾击碎时敲响天鼓：全队下回合速度 +2，自身压力 +4',
      nameEn: "Raijin Taiko Bracers",
      descEn: "On Shield Shatter: all allies gain +2 SPD (1 turn); self +4 Stress",
      run(state, ctx) {
        const { unit } = ctx;
        (state.heroes || []).forEach(h => {
          if (h && !h.dead) pushMod(h, 'spd', 2, 1, '天鼓疾行', 'yomi_l17:spd');
        });
        safeStress(state, unit, 4);
        if (global && global.DDEvents) global.DDEvents.emit('combat:trinket_proc', { u: unit, label: '天鼓疾行' });
        logMech(state, '🥁 [雷神太鼓护腕] 护盾碎裂擂响天鼓，全队速度 +2，自身压力 +4！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_18: {
      uniqueMechId: 'yomi_l18',
      hook: 'on_reaction',
      name: '封魔咒印',
      descZh: '反应封魔令目标降攻 -18%（2回合）并自减压 5，消耗火把 -4',
      descEn: "Reaction target -18%（2 T ） & Stress relief 5, spends Torch -4",
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        pushMod(target, 'dmgPct', -18, 2, '封魔抑攻', 'yomi_l18:dmg');
        safeStress(state, unit, -5, '封魔安神');
        safeTorch(state, -4);
        logMech(state, '📜 [封魔咒印] 反应封魔令目标降攻 -18%（2回合）并自减压 5，消耗火把 -4！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_19: {
      uniqueMechId: 'yomi_l19',
      hook: 'on_turn_start',
      name: '青火鬼灯',
      descZh: '暗光引燃青火：自身增伤 +14% 并灼烧敌人，火把 -3',
      descEn: ": self DMG boost +14% & Burn enemy, Torch -3",
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) > 40) return null;
        pushMod(unit, 'dmgPct', 14, 1, '青火幽燃', 'yomi_l19:dmg');
        const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
        if (living.length > 0) {
          addDot(living[0], 'burn', 3, 2);
        }
        safeTorch(state, -3);
        logMech(state, '🏮 [青火鬼灯] 暗光引燃青火：自身增伤 +14% 并灼烧敌人，火把 -3！');
        return { triggered: true };
      }
    },

    yomi_hyakki_eq_20: {
      uniqueMechId: 'yomi_l20',
      hook: 'on_turn_start',
      name: '神乐祓禊',
      descZh: '为最高压队友减压 8 并赋予抗压 +10%，自身承压 +3',
      descEn: "Stress relief 8 & +10%, self +3",
      run(state, ctx) {
        const { unit } = ctx;
        const stressed = (state.heroes || []).filter((h) => !h.dead && (h.stress || 0) >= 50);
        if (stressed.length === 0) return null;
        stressed.sort((a, b) => (b.stress || 0) - (a.stress || 0));
        const top = stressed[0];
        safeStress(state, top, -8, '神乐金铃祓禊');
        pushMod(top, 'stressResist', 10, 1, '神乐清音', 'yomi_l20:sres');
        safeStress(state, unit, 3, '神乐承响');
        logMech(state, '🔔 [神乐祓禊] 为最高压队友减压 8 并赋予抗压 +10%，自身承压 +3！');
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
    if (!unit._yomiMechIcd) unit._yomiMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      for (let i = 0; i < eqIds.length; i++) {
        const itemId = eqIds[i];
        const entry = YOMI_GEAR_MECHS[itemId];
        if (!entry || entry.hook !== hook) continue;
        const icdKey = `${entry.uniqueMechId}:${round}`;
        if (unit._yomiMechIcd[icdKey]) continue;

        _activeGearItemId = itemId;
        _activeGearHook = entry.hook;
        let r;
        try { r = entry.run(state, ctx); } finally { _activeGearItemId = null; _activeGearHook = null; }
        if (r && r.triggered) {
          unit._yomiMechIcd[icdKey] = true;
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
    REGION_ID: 'yomi_hyakki',
    YOMI_GEAR_MECHS,
    dispatchUniqueGearMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDUniqueGearYomi = api;
})(typeof window !== 'undefined' ? window : globalThis);
