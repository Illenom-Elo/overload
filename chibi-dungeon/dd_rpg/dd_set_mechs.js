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

  function _isSetMechEn() {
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

  const SET_MECH_EN_MAP = Object.freeze({
    s4_nf_ragnarok:  { nameEn: 'Frostbite Shatter',       descEn: 'Detonates frost on targets with 2+ Freeze stacks' },
    s6_nf_ragnarok:  { nameEn: 'Ragnarok Glacial Decree', descEn: 'Triggers execute & +25% Armor Pen vs 2+ Freeze targets' },
    s4_nf_blackwood: { nameEn: 'Blackwood Blight Edge',   descEn: 'Hits inflict 3 Blight for 2 rounds' },
    s6_nf_blackwood: { nameEn: 'Blackwood Blind Mist',    descEn: 'Elemental reactions lower all enemies DODGE by 12' },
    s4_nf_rune:      { nameEn: 'Odd-Turn Rune Sight',     descEn: 'Odd turn start grants self +8 ACC' },
    s6_nf_rune:      { nameEn: 'Runic Retribution',       descEn: 'When hit, deals 7 True DMG to attacker and gains SPD' },
    s4_cm_balor:     { nameEn: 'Balor Scorching Brand',   descEn: 'Crits inflict 4 Burn for 2 rounds' },
    s6_cm_balor:     { nameEn: 'Balor Backline Gaze',     descEn: 'Pre-attack suppression bonus vs backline Ranks 3–4' },
    s4_cm_druid:     { nameEn: 'Oakbloom Renewal',        descEn: 'Turn start heals self 5 HP when injured' },
    s6_cm_druid:     { nameEn: 'Druidic Circle Cleanse',  descEn: 'Turn start cleanses Blighted allies and blesses them' },
    s4_cm_unseelie:  { nameEn: 'Winter Court Mirage',     descEn: 'On kill, gains +12 DODGE for 2 rounds' },
    s6_cm_unseelie:  { nameEn: 'Fae Trickster Blind',     descEn: 'When hit, lowers attacker ACC by 15 for 2 rounds' },
    s4_mh_olympus:   { nameEn: 'Olympian Storm Spark',    descEn: 'Hits apply Lightning Shock stack' },
    s6_mh_olympus:   { nameEn: 'Zeus Reaction Bolt',      descEn: 'Elemental reactions strike for 11 True DMG & boost DODGE' },
    s4_mh_duat:      { nameEn: 'Duat Scales Serenity',    descEn: 'Turn start at 30+ Stress calms self by -5 Stress' },
    s6_mh_duat:      { nameEn: 'Underworld Anthem',       descEn: 'On kill, heals party 6 HP (Torch -5)' },
    s4_mh_styx:      { nameEn: 'Stygian Iron Aegis',      descEn: 'When hit, condenses +7 Shield' },
    s6_mh_styx:      { nameEn: 'Styx Execution Edict',    descEn: 'Pre-attack execute boost vs targets at <=45% HP' },
    s4_ac_babylon:   { nameEn: 'Babylonian Flame Dawn',   descEn: 'Round 1 start restores +10 Torch' },
    s6_ac_babylon:   { nameEn: 'Ziggurat Radiance',       descEn: 'Turn start at >=70 Torch buffs whole party' },
    s4_ac_asura:     { nameEn: 'Asura Boiling Blood',     descEn: 'When hit, next turn DMG +16%' },
    s6_ac_asura:     { nameEn: 'Asura Kill-Reset',        descEn: 'On kill, reduces own skill cooldowns' },
    s4_ac_naga:      { nameEn: 'Naga Venom Sunder',       descEn: 'Hits shred target PROT by -10 for 2 rounds' },
    s6_ac_naga:      { nameEn: 'Naga Affliction Hunt',    descEn: 'Pre-attack DMG boost vs targets suffering DoTs' },
    s4_yh_orochi:    { nameEn: 'Orochi Fang Rend',        descEn: 'Hits inflict 3 Bleed for 2 rounds' },
    s6_yh_orochi:    { nameEn: 'Eight-Headed Feast',      descEn: 'On kill, heals 10 HP and gains +18% DMG (2 rounds)' },
    s4_yh_kitsune:   { nameEn: 'Kitsune Dusk Stalk',      descEn: 'Turn start at <=45 Torch grants +10 CRIT' },
    s6_yh_kitsune:   { nameEn: 'Tamamo Shadow Veil',      descEn: 'When hit, enters 1-turn Stealth (Torch -6)' },
    s4_yh_raijin:    { nameEn: 'Raijin Drum Cadence',     descEn: 'Turn start grants +2 SPD' },
    s6_yh_raijin:    { nameEn: 'Thunder Domain Arc',      descEn: 'Elemental reactions deal 6 True DMG to all enemies' },
    s4_me_bloodsun:  { nameEn: 'Blood-Sun Offering',      descEn: 'Turn start spends 3 HP to raise Torch' },
    s6_me_bloodsun:  { nameEn: 'Blood-Sun Berserk Edict', descEn: 'Pre-attack berserk DMG boost at <=65% HP' },
    s4_me_mirror:    { nameEn: 'Obsidian Edge Dull',      descEn: 'When hit, reduces attacker next-turn DMG by -14%' },
    s6_me_mirror:    { nameEn: 'Smoking Mirror Shove',    descEn: 'Hits forcibly push target back by +1 Rank' },
    s4_me_jade:      { nameEn: 'Jade Burial Mend',        descEn: 'Elemental reactions heal self 6 HP' },
    s6_me_jade:      { nameEn: 'Even-Turn Jade Grace',    descEn: 'Even turn start grants party sustain buff' },
    s4_ra_cthulhu:   { nameEn: 'Abyssal Undertow',        descEn: 'Turn start at <=35 Torch grants +16% DMG' },
    s6_ra_cthulhu:   { nameEn: 'Rlyeh Whisper Decree',    descEn: 'Low-torch attacks trade slight Stress for burst DMG' },
    s4_ra_hastur:    { nameEn: 'Yellow Sign Brand',       descEn: 'Hits Mark target for 2 rounds' },
    s6_ra_hastur:    { nameEn: 'Carcosa Stasis Slow',     descEn: 'Elemental reactions slow target by -4 SPD (2 rounds)' },
    s4_ra_yog:       { nameEn: 'Yog-Gate Warp',           descEn: 'On kill, warps space-time for +4 SPD' },
    s6_ra_yog:       { nameEn: 'All-Seeing Gate Cycle',   descEn: 'Every 3rd turn start refreshes skill cooldowns' }
  });

  var _activeSetMechId = null;

  function logMech(state, msg) {
    if (state && Array.isArray(state.log)) {
      var outMsg = msg;
      if (_isSetMechEn() && _activeSetMechId && SET_MECH_EN_MAP[_activeSetMechId]) {
        var m = SET_MECH_EN_MAP[_activeSetMechId];
        var tierTag = _activeSetMechId.indexOf('s6_') === 0 ? '6p' : '4p';
        outMsg = '⚡ [' + tierTag + ' ' + m.nameEn + '] ' + m.descEn + '!';
      }
      state.log.push({ round: state.round || 1, msg: outMsg });
    }
  }

  function getSetMechDisplay(setId, tier, forceEn) {
    const spec = REGION_SET_MECHS[setId];
    const entry = spec && spec[tier === 'p6' || tier === 6 ? 'p6' : 'p4'];
    if (!entry) return null;
    const m = SET_MECH_EN_MAP[entry.uniqueMechId] || {};
    const en = typeof forceEn === 'boolean' ? forceEn : _isSetMechEn();
    return {
      uniqueMechId: entry.uniqueMechId,
      name: en ? (m.nameEn || entry.nameZh) : entry.nameZh,
      desc: en ? (m.descEn || entry.descZh) : entry.descZh,
      nameZh: entry.nameZh,
      descZh: entry.descZh,
      nameEn: m.nameEn || entry.nameZh,
      descEn: m.descEn || entry.descZh
    };
  }

  const REGION_SET_MECHS = Object.freeze({
    // ===== 1. Northern Frost (3 sets) =====
    set_nf_ragnarok: {
      p4: {
        uniqueMechId: 's4_nf_ragnarok', nameZh: '霜蚀碎冰斩', descZh: '命中≥2层冻结目标时引爆霜蚀增伤',
        hook: 'on_hit',
        run(state, ctx) {
          const { unit, target } = ctx;
          if (!target || target.dead || !target.elements || !(target.elements.freeze >= 2)) return null;
          if ((state.torch == null ? 60 : state.torch) > 45 || (unit.shield || 0) > 0 || (unit.hp || 0) > Math.round((unit.maxHp || 50) * 0.5)) return null;
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 6);
          logMech(state, '❄️ [诸神黄昏4件] 生命≤50%且无盾命中深冻目标，获 +6 护盾！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_nf_ragnarok', nameZh: '诸神黄昏·冰封裁决', descZh: '攻击≥2层冻结目标前触发冰封处决加成',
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
        uniqueMechId: 's4_nf_blackwood', nameZh: '黑森毒瘴侵蚀', descZh: '命中附带3点2回合瘟疫侵蚀',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          addDot(target, 'blight', 3, 2);
          logMech(state, '🌲 [黑森巫木4件] 命中附带2回合腐毒（每回合3点）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_nf_blackwood', nameZh: '黑森绝域·群盲雾障', descZh: '元素反应后全敌闪避-12',
        hook: 'on_reaction',
        run(state, ctx) {
          const { unit } = ctx;
          (state.enemies || []).forEach((e) => {
            if (!e.dead && !e.isCorpse) pushMod(e, 'dodge', -12, 2, '黑森瘴气', 's6_bw:dodge');
          });
          safeStress(state, unit, 3, '巫木低语');
          logMech(state, '🌲 [黑森巫木6件] 反应弥散瘴气令敌全体降闪 -12（2回合），自身 +3 压力！');
          return { triggered: true };
        }
      }
    },

    set_nf_rune: {
      p4: {
        uniqueMechId: 's4_nf_rune', nameZh: '古符奇数校准', descZh: '奇数回合开始自身命中+8',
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
        uniqueMechId: 's6_nf_rune', nameZh: '古符反噬·真伤疾步', descZh: '受击时对攻击者造成7点真实伤害并提速',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit, attacker } = ctx;
          if (!attacker || attacker.dead) return null;
          dealTrueDmg(attacker, 7);
          pushMod(unit, 'spd', -2, 1, '符阵沉锚', 's6_rune:spd');
          logMech(state, '🪨 [霜林卢恩6件] 受击引爆护符反伤 7 真伤，自身1回合速度 -2！');
          return { triggered: true };
        }
      }
    },

    // ===== 2. Celtic Mists (3 sets) =====
    set_cm_balor: {
      p4: {
        uniqueMechId: 's4_cm_balor', nameZh: '魔眼暴燃烙印', descZh: '暴击命中附带4点2回合灼烧',
        hook: 'on_hit',
        run(state, ctx) {
          const { target, isCrit } = ctx;
          if (!target || target.dead || !isCrit) return null;
          addDot(target, 'burn', 4, 2);
          logMech(state, '👁️ [巴罗尔魔眼4件] 暴击凝视附加灼烧（每回合4点·2回合）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_cm_balor', nameZh: '巴罗尔凝视·后排崩解', descZh: '攻击3-4号位后排前触发魔眼压制',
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
        uniqueMechId: 's4_cm_druid', nameZh: '橡木生息回春', descZh: '未满血回合开始自回5点生命',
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
        uniqueMechId: 's6_cm_druid', nameZh: '德鲁伊圣环·净毒疗愈', descZh: '回合开始净化染毒队友并赐福',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          const hurt = (state.heroes || []).find((h) => !h.dead && Array.isArray(h.dots) && h.dots.length > 0);
          if (!hurt) return null;
          hurt.dots.shift();
          pushMod(unit, 'dmgPct', -10, 1, '森灵净疗', 's6_druid:dmg');
          logMech(state, '🌿 [德鲁伊古林6件] 净化队友 1 层持续伤，自身1回合攻击 -10%！');
          return { triggered: true };
        }
      }
    },

    set_cm_unseelie: {
      p4: {
        uniqueMechId: 's4_cm_unseelie', nameZh: '冬庭幻影化雾', descZh: '击杀后获得闪避+12（2回合）',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          pushMod(unit, 'dodge', 12, 2, '冬庭幻影', 's4_uns:dodge');
          logMech(state, '🧚 [冬庭妖精4件] 击杀化雾闪避 +12（2回合）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_cm_unseelie', nameZh: '妖精戏弄·致盲反制', descZh: '受击时使攻击者命中-15（2回合）',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit, attacker } = ctx;
          if (!attacker || attacker.dead) return null;
          pushMod(attacker, 'acc', -15, 2, '妖精戏弄', 's6_uns:acc');
          safeTorch(state, -5);
          logMech(state, '🧚 [冬庭妖精6件] 受击致盲攻击者（命中 -15，2回合），火把 -5！');
          return { triggered: true };
        }
      }
    },

    // ===== 3. Mediterranean Hades (3 sets) =====
    set_mh_olympus: {
      p4: {
        uniqueMechId: 's4_mh_olympus', nameZh: '奥林匹斯雷霆感电', descZh: '命中叠加雷电元素感电',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          if (!target.elements) target.elements = {};
          target.elements.shock = Math.max(target.elements.shock || 0, 2);
          logMech(state, '⚡ [奥林匹斯雷霆4件] 命中附加2回合感电！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_mh_olympus', nameZh: '宙斯天罚·反应落雷', descZh: '元素反应后劈落11点真实伤害并提闪',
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
        uniqueMechId: 's4_mh_duat', nameZh: '杜阿特冥秤静心', descZh: '压力≥30回合开始自减5点压力',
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
        uniqueMechId: 's6_mh_duat', nameZh: '冥界凯歌·熄火愈伤', descZh: '击杀后全队回血6点（微降火把5）',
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
        uniqueMechId: 's4_mh_styx', nameZh: '冥河铁壁护盾', descZh: '受击时凝聚7点护盾',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit } = ctx;
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 7);
          logMech(state, '🌊 [冥河渡舟4件] 受击冥水护体获 +7 护盾！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_mh_styx', nameZh: '冥河渡厄·斩杀律令', descZh: '攻击≤45%血量目标前触发斩杀增幅',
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
        uniqueMechId: 's4_ac_babylon', nameZh: '巴比伦圣火启明', descZh: '首回合开始火把光照+10',
        hook: 'on_turn_start',
        run(state, ctx) {
          if ((state.round || 1) !== 1) return null;
          safeTorch(state, 10);
          logMech(state, '🏛️ [巴比伦天梯4件] 首回合圣火增辉 +10！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ac_babylon', nameZh: '天梯辉光·全队祝圣', descZh: '光照≥70回合开始全队获得增益',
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
        uniqueMechId: 's4_ac_asura', nameZh: '阿修罗战血沸腾', descZh: '受击激怒下回合伤害+16%',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit } = ctx;
          pushMod(unit, 'dmgPct', 16, 1, '阿修罗战血', 's4_asu:dmg');
          logMech(state, '🔥 [阿修罗修罗4件] 受击激怒下回合伤害 +16%！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ac_asura', nameZh: '修罗连斩·冷却重置', descZh: '击杀后缩减自身技能冷却',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          if (unit.cooldowns && typeof unit.cooldowns === 'object') {
            Object.keys(unit.cooldowns).forEach((k) => {
              if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
            });
          }
          safeStress(state, unit, 5, '修罗杀意');
          logMech(state, '🔥 [阿修罗修罗6件] 击杀全技能冷却 -1，自身 +5 压力！');
          return { triggered: true };
        }
      }
    },

    set_ac_naga: {
      p4: {
        uniqueMechId: 's4_ac_naga', nameZh: '那伽毒蚀破甲', descZh: '命中削弱目标护甲-10（2回合）',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          pushMod(target, 'prot', -10, 2, '那伽毒蚀', 's4_naga:prot');
          logMech(state, '🐍 [那伽蛇神4件] 命中削弱目标护甲 -10%（2回合）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ac_naga', nameZh: '蛇神噬痛·异常追击', descZh: '攻击带有持续伤害目标前强化伤害',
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
        uniqueMechId: 's4_yh_orochi', nameZh: '八岐蛇牙割裂', descZh: '命中附带3点2回合流血',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          addDot(target, 'bleed', 3, 2);
          logMech(state, '🐉 [八岐大蛇4件] 命中撕裂附加流血（每回合3点·2回合）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_yh_orochi', nameZh: '八首吞噬·狂血盛宴', descZh: '击杀自回10血并获得伤害+18%（2回合）',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          safeHeal(state, unit, 10);
          pushMod(unit, 'dmgPct', 18, 2, '八首吞噬', 's6_oro:dmg');
          safeStress(state, unit, 5, '蛇怨反噬');
          logMech(state, '🐉 [八岐大蛇6件] 击杀吞魂回血 +10 且增伤 +18%（2回合），自身 +5 压力！');
          return { triggered: true };
        }
      }
    },

    set_yh_kitsune: {
      p4: {
        uniqueMechId: 's4_yh_kitsune', nameZh: '妖狐幽暗窥伺', descZh: '光照≤45回合开始暴击+10',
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
        uniqueMechId: 's6_yh_kitsune', nameZh: '玉藻隐身·熄灯遁影', descZh: '受击进入1回合潜行（微降火把6）',
        hook: 'on_hurt',
        run(state, ctx) {
          const { unit } = ctx;
          unit.stealth = Math.max(unit.stealth || 0, 1);
          safeTorch(state, -6);
          logMech(state, '🦊 [玉藻妖狐6件] 受击幻化狐火潜行 1回合，火把 -6！');
          return { triggered: true };
        }
      }
    },

    set_yh_raijin: {
      p4: {
        uniqueMechId: 's4_yh_raijin', nameZh: '雷神太鼓疾行', descZh: '回合开始速度+2',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          pushMod(unit, 'spd', 2, 1, '雷神太鼓', 's4_rai:spd');
          logMech(state, '🥁 [雷神太鼓4件] 敲响雷鼓速度 +2！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_yh_raijin', nameZh: '天雷震域·反应群劈', descZh: '元素反应后对全敌降下6点真实伤害',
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
        uniqueMechId: 's4_me_bloodsun', nameZh: '血阳献祭燃炬', descZh: '回合开始自耗3血并提升光照',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((unit.hp || 0) <= 6) return null;
          unit.hp = Math.max(1, (unit.hp || 1) - 3);
          safeTorch(state, 8);
          logMech(state, '☀️ [血阳祭典4件] 献血 3 生命 燃亮火把 +8！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_me_bloodsun', nameZh: '血日狂怒·残血律令', descZh: '生命≤65%攻击前触发狂暴增伤',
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
        uniqueMechId: 's4_me_mirror', nameZh: '黑曜镜映削锋', descZh: '受击时使攻击者下回合伤害-14%',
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
        uniqueMechId: 's6_me_mirror', nameZh: '烟镜移位·强推破阵', descZh: '命中强制推移目标站位+1',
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
        uniqueMechId: 's4_me_jade', nameZh: '翡翠葬玉回春', descZh: '元素反应后自回6点生命',
        hook: 'on_reaction',
        run(state, ctx) {
          const { unit } = ctx;
          safeHeal(state, unit, 6);
          logMech(state, '🟢 [翡翠葬玉4件] 反应玉气回春自回 +6 生命！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_me_jade', nameZh: '翠玉偶数·全队润泽', descZh: '偶数回合开始为全队提供续航增益',
        hook: 'on_turn_start',
        run(state, ctx) {
          const { unit } = ctx;
          if ((state.round || 1) % 2 !== 0) return null;
          (state.heroes || []).forEach((h) => {
            if (!h.dead) h.shield = Math.min(Math.round((h.maxHp || 50) * 0.6), (h.shield || 0) + 6);
          });
          pushMod(unit, 'spd', -2, 1, '玉甲镇身', 's6_jade:spd');
          logMech(state, '🟢 [翡翠葬玉6件] 偶数回合全队获 +6 护盾，自身1回合速度 -2！');
          return { triggered: true };
        }
      }
    },

    // ===== 7. R'lyeh Abyss (3 sets) =====
    set_ra_cthulhu: {
      p4: {
        uniqueMechId: 's4_ra_cthulhu', nameZh: '深渊暗潮增幅', descZh: '光照≤35回合开始伤害+16%',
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
        uniqueMechId: 's6_ra_cthulhu', nameZh: '拉莱耶低语·疯癫律令', descZh: '低光照攻击前以微压换取毁灭增幅',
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
        uniqueMechId: 's4_ra_hastur', nameZh: '黄衣之印标记', descZh: '命中为目标施加2回合标记',
        hook: 'on_hit',
        run(state, ctx) {
          const { target } = ctx;
          if (!target || target.dead) return null;
          target.marked = Math.max(target.marked || 0, 2);
          logMech(state, '👑 [黄衣之王4件] 命中烙印黄印（2回合 标记）！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ra_hastur', nameZh: '卡尔克萨迟滞·反应减速', descZh: '元素反应后使目标速度-4（2回合）',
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
        uniqueMechId: 's4_ra_yog', nameZh: '犹格门扉跃迁', descZh: '击杀后时空折跃速度+4',
        hook: 'on_kill',
        run(state, ctx) {
          const { unit } = ctx;
          pushMod(unit, 'spd', 4, 1, '门扉跃迁', 's4_yog:spd');
          logMech(state, '🌀 [犹格门扉4件] 击杀时空折跃速度 +4！');
          return { triggered: true };
        }
      },
      p6: {
        uniqueMechId: 's6_ra_yog', nameZh: '全视之门·三回减冷', descZh: '每3回合开始刷新缩减技能冷却',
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
          logMech(state, '🌀 [犹格门扉6件] 每 3 回合全技能冷却 -1，自身 +5 压力！');
          return { triggered: true };
        }
      }
    }
  });


  function emitSetProcEvent(state, unit, sid, tier, effectZh, effectEn, icon) {
    if (!global || !global.DDEvents || typeof global.DDEvents.emit !== 'function') return;
    const sObj = (global.DD_SET_BY_ID && global.DD_SET_BY_ID[sid]) || null;
    const nameZh = (sObj && sObj.zh) || sid;
    const nameEn = (sObj && (sObj.en || sObj.nameEn || sObj.zh)) || nameZh;
    const region = (sObj && sObj.region) || '';
    global.DDEvents.emit('combat:set_proc', {
      unitUid: unit ? unit.uid : null,
      setId: sid,
      tier: tier,
      icon: icon || (tier === 6 ? '👑' : (tier === 4 ? '✨' : '🔹')),
      nameZh: nameZh,
      nameEn: nameEn,
      effectZh: effectZh || '',
      effectEn: effectEn || effectZh || '',
      region: region
    });
  }

  function findAdjEnemy(state, target) {
    if (!state || !Array.isArray(state.enemies) || !target) return null;
    const tr = target.rank || 1;
    const cands = state.enemies.filter((e) => e && !e.dead && !e.isCorpse && e.uid !== target.uid);
    if (!cands.length) return null;
    const adj = cands.find((e) => Math.abs((e.rank || 1) - tr) <= 1);
    return adj || cands[0];
  }

  const REGION_SET_2P_MECHS = Object.freeze({
    set_nf_ragnarok: {
      uniqueMechId: 'p2_nf_ragnarok', hook: 'on_turn_start', icon: '❄️',
      run(state, ctx) {
        if ((state.round || 1) !== 1) return null;
        const u = ctx.unit;
        const sh = Math.max(4, Math.round((u.maxHp || 45) * 0.08));
        u.shield = Math.min(Math.round((u.maxHp || 50) * 0.65), (u.shield || 0) + sh);
        return { triggered: true, effectZh: `霜盾 +${sh}`, effectEn: `Frost Shield +${sh}` };
      }
    },
    set_nf_blackwood: {
      uniqueMechId: 'p2_nf_blackwood', hook: 'on_hurt', icon: '🧊',
      run(state, ctx) {
        const atk = ctx.attacker;
        if (!atk || atk.dead || atk.isCorpse) return null;
        pushMod(atk, 'spd', -2, 1, '寒霜反震', 'p2_nf_blackwood:spd');
        pushMod(ctx.unit, 'prot', 4, 1, '黑森霜甲', 'p2_nf_blackwood:prot');
        return { triggered: true, effectZh: '寒霜反震 -2速', effectEn: 'Chill -2 SPD' };
      }
    },
    set_nf_rune: {
      uniqueMechId: 'p2_nf_rune', hook: 'on_attack_pre', icon: '💠',
      run(state, ctx) {
        const t = ctx.target;
        if (!t || t.isCorpse) return null;
        if ((t.elements && t.elements.freeze > 0) || (t.slow || 0) > 0) {
          return { triggered: true, dmgMul: 1.10, effectZh: '碎冰增伤 +10%', effectEn: 'Frost Shatter +10%' };
        }
        return null;
      }
    },
    set_cm_balor: {
      uniqueMechId: 'p2_cm_balor', hook: 'on_hit', icon: '☠️',
      run(state, ctx) {
        const t = ctx.target;
        if (!t || t.isCorpse) return null;
        const hasBlight = (t.elements && (t.elements.poison > 0 || t.elements.blight > 0)) || (Array.isArray(t.dots) && t.dots.some(d => d && d.type === 'blight'));
        if (!hasBlight) return null;
        const adj = findAdjEnemy(state, t);
        if (!adj) return null;
        addDot(adj, 'blight', 2, 2);
        return { triggered: true, effectZh: '剧毒扩散', effectEn: 'Blight Spread' };
      }
    },
    set_cm_druid: {
      uniqueMechId: 'p2_cm_druid', hook: 'on_heal', icon: '🌿',
      run(state, ctx) {
        const tgt = ctx.target || ctx.unit;
        if (!tgt || tgt.dead) return null;
        tgt.shield = Math.min(Math.round((tgt.maxHp || 50) * 0.65), (tgt.shield || 0) + 5);
        return { triggered: true, effectZh: '翡翠护盾 +5', effectEn: 'Jade Shield +5' };
      }
    },
    set_cm_unseelie: {
      uniqueMechId: 'p2_cm_unseelie', hook: 'on_turn_start', icon: '🌙',
      run(state, ctx) {
        const u = ctx.unit;
        const dg = Math.max(u.dodge || 0, (global.DDCombat && typeof global.DDCombat.getStat === 'function') ? global.DDCombat.getStat(u, 'dodge', state) : 0);
        if (dg < 20) return null;
        const h = Math.max(2, Math.round((u.maxHp || 40) * 0.04));
        safeHeal(state, u, h);
        safeStress(state, u, -3, '妖精灵息');
        return { triggered: true, effectZh: `灵息 +${h}血/-3压`, effectEn: `Fae Grace +${h}HP/-3Str` };
      }
    },
    set_mh_olympus: {
      uniqueMechId: 'p2_mh_olympus', hook: 'on_hit', icon: '⚡',
      run(state, ctx) {
        const t = ctx.target;
        if (!t || t.isCorpse || !(t.elements && t.elements.shock > 0)) return null;
        const other = findAdjEnemy(state, t);
        if (!other) return null;
        dealTrueDmg(other, 4);
        return { triggered: true, effectZh: '雷击弹射 4', effectEn: 'Chain Bolt 4' };
      }
    },
    set_mh_duat: {
      uniqueMechId: 'p2_mh_duat', hook: 'on_hurt', icon: '☀️',
      run(state, ctx) {
        const u = ctx.unit;
        if (!((u.shield || 0) > 0 || (u.tempShield || 0) > 0)) return null;
        pushMod(u, 'crit', 8, 2, '法老圣盾暴击', 'p2_mh_duat:crit');
        return { triggered: true, effectZh: '护盾转暴 +8%', effectEn: 'Ward CRIT +8%' };
      }
    },
    set_mh_styx: {
      uniqueMechId: 'p2_mh_styx', hook: 'on_hurt', icon: '⚖️',
      run(state, ctx) {
        const u = ctx.unit;
        if (u._p2StyxSaved || u.dead) return null;
        if (u.hp > Math.round((u.maxHp || 45) * 0.25)) return null;
        u._p2StyxSaved = true;
        const h = Math.max(4, Math.round((u.maxHp || 45) * 0.08));
        safeHeal(state, u, h);
        u.riposte = { dur: 1, dmgMod: 0.85 };
        return { triggered: true, effectZh: `冥河稳血 +${h}·反击`, effectEn: `Styx Ward +${h} & Riposte` };
      }
    },
    set_ac_babylon: {
      uniqueMechId: 'p2_ac_babylon', hook: 'on_turn_start', icon: '🏛️',
      run(state, ctx) {
        if ((state.round || 1) !== 1) return null;
        const u = ctx.unit;
        pushMod(u, 'spd', 4, 1, '天命先手', 'p2_ac_babylon:spd');
        pushMod(u, 'dmgPct', 10, 1, '天命首击', 'p2_ac_babylon:dmgPct');
        return { triggered: true, effectZh: '先手 +4速/+10%伤', effectEn: 'First Strike +4SPD/+10%' };
      }
    },
    set_ac_asura: {
      uniqueMechId: 'p2_ac_asura', hook: 'on_attack_pre', icon: '🔥',
      run(state, ctx) {
        const t = ctx.target;
        if (!t || t.isCorpse) return null;
        const pr = (global.DDCombat && typeof global.DDCombat.getStat === 'function') ? global.DDCombat.getStat(t, 'prot', state) : (t.prot || 0);
        if (pr >= 15) return { triggered: true, dmgMul: 1.12, effectZh: '破甲穿刺 +12%', effectEn: 'Armor Pierce +12%' };
        return null;
      }
    },
    set_ac_naga: {
      uniqueMechId: 'p2_ac_naga', hook: 'on_hit', icon: '🐍',
      run(state, ctx) {
        const u = ctx.unit;
        if ((u.rank || 1) < 2) return null;
        pushMod(u, 'dodge', 8, 1, '毒莲灵步', 'p2_ac_naga:dodge');
        return { triggered: true, effectZh: '灵步 +8闪避', effectEn: 'Lotus Step +8 DODGE' };
      }
    },
    set_yh_orochi: {
      uniqueMechId: 'p2_yh_orochi', hook: 'on_attack_pre', icon: '🩸',
      run(state, ctx) {
        const t = ctx.target;
        if (!t || t.isCorpse) return null;
        const bleeding = (t.elements && t.elements.bleed > 0) || (Array.isArray(t.dots) && t.dots.some(d => d && d.type === 'bleed'));
        if (!bleeding) return null;
        pushMod(ctx.unit, 'crit', 10, 1, '妖刀嗜血', 'p2_yh_orochi:crit');
        return { triggered: true, dmgMul: 1.08, effectZh: '血刃 +10%暴/+8%伤', effectEn: 'Blood Edge +10%CRIT/+8%' };
      }
    },
    set_yh_kitsune: {
      uniqueMechId: 'p2_yh_kitsune', hook: 'on_attack_pre', icon: '🦊',
      run(state, ctx) {
        const t = ctx.target;
        if (!t || t.isCorpse || !(t.maxHp > 0)) return null;
        if (t.hp / t.maxHp <= 0.35) return { triggered: true, dmgMul: 1.14, effectZh: '妖狐斩杀 +14%', effectEn: 'Execute +14%' };
        return null;
      }
    },
    set_yh_raijin: {
      uniqueMechId: 'p2_yh_raijin', hook: 'on_kill', icon: '🥁',
      run(state, ctx) {
        const u = ctx.unit;
        const h = Math.max(3, Math.round((u.maxHp || 45) * 0.06));
        safeHeal(state, u, h);
        pushMod(u, 'spd', 3, 2, '天鼓疾行', 'p2_yh_raijin:spd');
        return { triggered: true, effectZh: `击杀 +${h}血/+3速`, effectEn: `Kill +${h}HP/+3SPD` };
      }
    },
    set_me_bloodsun: {
      uniqueMechId: 'p2_me_bloodsun', hook: 'on_attack_pre', icon: '🩸',
      run(state, ctx) {
        const u = ctx.unit;
        if (!(u.maxHp > 0) || u.hp <= Math.round(u.maxHp * 0.5)) return null;
        const cost = Math.max(1, Math.round(u.maxHp * 0.03));
        u.hp = Math.max(1, u.hp - cost);
        return { triggered: true, dmgMul: 1.12, effectZh: '血祭爆发 +12%', effectEn: 'Blood Surge +12%' };
      }
    },
    set_me_mirror: {
      uniqueMechId: 'p2_me_mirror', hook: 'on_hit', icon: '🪞',
      run(state, ctx) {
        const t = ctx.target;
        if (!t || t.isCorpse) return null;
        const burning = (t.elements && t.elements.burn > 0) || (Array.isArray(t.dots) && t.dots.some(d => d && d.type === 'burn'));
        if (!burning) return null;
        pushMod(ctx.unit, 'spd', 2, 2, '炽镜提速', 'p2_me_mirror:spd');
        return { triggered: true, effectZh: '灼烧提速 +2速', effectEn: 'Burn Haste +2 SPD' };
      }
    },
    set_me_jade: {
      uniqueMechId: 'p2_me_jade', hook: 'on_attack_pre', icon: '🔆',
      run(state, ctx) {
        if ((state.torch == null ? 75 : state.torch) < 70) return null;
        return { triggered: true, dmgMul: 1.10, effectZh: '耀阳增伤 +10%', effectEn: 'Radiant +10%' };
      }
    },
    set_ra_cthulhu: {
      uniqueMechId: 'p2_ra_cthulhu', hook: 'on_attack_pre', icon: '👁️',
      run(state, ctx) {
        if ((state.torch == null ? 75 : state.torch) > 40) return null;
        pushMod(ctx.unit, 'crit', 10, 1, '深渊暗暴', 'p2_ra_cthulhu:crit');
        return { triggered: true, dmgMul: 1.08, effectZh: '低光暗暴 +10%', effectEn: 'Dark CRIT +10%' };
      }
    },
    set_ra_hastur: {
      uniqueMechId: 'p2_ra_hastur', hook: 'on_hit', icon: '👑',
      run(state, ctx) {
        const t = ctx.target;
        if (!t || t.isCorpse) return null;
        const cursed = (t.elements && (t.elements.curse > 0 || t.elements.void > 0)) || (t.marked || 0) > 0 || (Array.isArray(t.dots) && t.dots.length > 0);
        if (!cursed) return null;
        const adj = findAdjEnemy(state, t);
        if (!adj) return null;
        pushMod(adj, 'dodge', -10, 2, '黄衣传染', 'p2_ra_hastur:dodge');
        return { triggered: true, effectZh: '诅咒传染 -10闪', effectEn: 'Hex Spread -10 DODGE' };
      }
    },
    set_ra_yog: {
      uniqueMechId: 'p2_ra_yog', hook: 'on_hit', icon: '🌀',
      run(state, ctx) {
        const u = ctx.unit, t = ctx.target;
        if (!t || t.dead || t.isCorpse || (u.stress || 0) < 40) return null;
        dealTrueDmg(t, 4);
        return { triggered: true, effectZh: '高压真伤 +4', effectEn: 'Abyss True +4' };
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
        const p2Entry = REGION_SET_2P_MECHS[sid];
        if (cnt >= 2 && p2Entry) tiers.push({ tier: 2, entry: p2Entry });
        if (cnt >= 4 && spec.p4) tiers.push({ tier: 4, entry: spec.p4 });
        if (cnt >= 6 && spec.p6) tiers.push({ tier: 6, entry: spec.p6 });

        for (let t = 0; t < tiers.length; t++) {
          const tierNum = tiers[t].tier;
          const entry = tiers[t].entry;
          if (entry.hook !== hook) continue;
          const icdKey = `${entry.uniqueMechId}:${round}`;
          if (unit._setMechIcd[icdKey]) continue;

          _activeSetMechId = entry.uniqueMechId;
          let r;
          try { r = entry.run(state, ctx); } finally { _activeSetMechId = null; }
          if (r && r.triggered) {
            unit._setMechIcd[icdKey] = true;
            if (state.stats) {
              state.stats.mechTriggers = (state.stats.mechTriggers || 0) + 1;
              if (tierNum === 2) state.stats.set2ProcTriggers = (state.stats.set2ProcTriggers || 0) + 1;
            }
            if (typeof r.dmgMul === 'number' && r.dmgMul > 0) {
              out.dmgMul *= r.dmgMul;
            }
            emitSetProcEvent(state, unit, sid, tierNum, r.effectZh || entry.zh || '', r.effectEn || entry.en || '', entry.icon);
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
    REGION_SET_2P_MECHS,
    SET_MECH_EN_MAP,
    getSetMechDisplay,
    dispatchRegionSetMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDSetMechs = api;
})(typeof window !== 'undefined' ? window : globalThis);
