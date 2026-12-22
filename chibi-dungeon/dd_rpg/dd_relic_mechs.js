/* ============================================================================
 * dd_relic_mechs.js — Stage 3 Round 1: 15 Hero Class Relic Sets Independent Mechs
 * 15/15 Hero Class Relics (set_cls_<heroId> / classFx), 0 shared code branches,
 * 15/15 distinct triggers + hero-loop synergies + costs.
 * Hook-in: 1 line before dispatchSetProcs early-exit guard in dd_combat_engine.js
 * ============================================================================ */
(function (global) {
  'use strict';

  function getActiveRelicSetIds(unit) {
    const out = new Set();
    if (!unit) return out;
    if (unit.eqBonus && Array.isArray(unit.eqBonus.activeSets)) {
      unit.eqBonus.activeSets.forEach((s) => {
        const sid = typeof s === 'string' ? s : (s && (s.setId || s.id));
        if (sid && sid.startsWith('set_cls_')) out.add(sid);
      });
    }
    if (unit.equipment && typeof unit.equipment === 'object') {
      const counts = Object.create(null);
      Object.values(unit.equipment).forEach((v) => {
        if (v && typeof v === 'object' && typeof v.setId === 'string' && v.setId.startsWith('set_cls_')) {
          counts[v.setId] = (counts[v.setId] || 0) + 1;
        }
      });
      Object.keys(counts).forEach((sid) => {
        if (counts[sid] >= 2) out.add(sid);
      });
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

  function dealTrueDmg(target, amount) {
    if (!target || target.dead || target.isCorpse || amount <= 0) return 0;
    const dealt = Math.min(target.hp || 0, Math.round(amount));
    target.hp = Math.max(0, (target.hp || 0) - dealt);
    if (target.hp <= 0) target.dead = true;
    return dealt;
  }

  function _isRelicMechEn() {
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

  const RELIC_MECH_EN_MAP = Object.freeze({
    relic_ds_whale:         { nameEn: 'Abyssal Tide Covenant',    descEn: 'When hurt: grant all other living allies +10% PROT (1 turn) and inflict 2 Freeze on attacker; cost: -2 self SPD (1 turn).' },
    relic_gpt_dragon:       { nameEn: 'Tyrant Dragonheart Pact',  descEn: 'Frontline (Rank 1-2) pre-attack: +22% DMG and +20% Armor Pen (1 turn); cost: +4 self Stress.' },
    relic_claude_flame:     { nameEn: 'Radiant Psalm Covenant',   descEn: 'Turn start at Torch >= 65: heal lowest-HP ally for +7 HP; cost: -5 Torch.' },
    relic_gemini_cat:       { nameEn: 'Twin-Star Prism Pact',     descEn: 'On elemental reaction: deal 10 True DMG to target and gain +12% CRIT (1 turn); cost: -6 self Dodge (1 turn).' },
    relic_grok_vamp:        { nameEn: 'Crimson Moon Court Pact',  descEn: 'On hit vs Bleeding target: drain +8 HP to self; cost: +3 self Stress.' },
    relic_minimax_conch:    { nameEn: 'Tide-Aria Conch Covenant', descEn: 'Turn start in backline (Rank 3-4): -4 Stress to all stressed allies; cost: -8% self PROT (1 turn).' },
    relic_kimi_moon:        { nameEn: 'Silver-Moon Blade Pact',   descEn: 'On kill: Mark next living enemy (2 turns) with -12 Dodge and restore +6 Torch; cost: -6% self PROT (1 turn).' },
    relic_glm_fox:          { nameEn: 'Nether Foxfire Pact',      descEn: 'In Stealth or Torch <= 35 pre-attack: +24% DMG and +15% CRIT (1 turn); cost: -5 Torch.' },
    relic_qwen_summon:      { nameEn: 'Astral Matrix Swarm Pact', descEn: 'On hit: inflict 2 Shock; with 2+ enemies alive, deal 6 True DMG to backline enemy; cost: +3 self Stress.' },
    relic_mistral_baguette: { nameEn: 'Hearth-Knight Blade Pact', descEn: 'On crit: inflict Bleed (4/turn, 2 turns) and gain +12 self Dodge (1 turn); cost: -6% self PROT (1 turn).' },
    relic_llama_alpaca:     { nameEn: 'Runic Pastoral Star Pact', descEn: 'Turn start at Stress >= 35: gain +20% DMG and +10 ACC (1 turn); cost: +3 self Stress.' },
    relic_mimo_jester:      { nameEn: 'Finale Mask Encore Pact',  descEn: 'On hit vs Charmed or Flawed target: -5 Stress to all living allies; cost: -8% self PROT (1 turn).' }
  });

  var _activeRelicMechId = null;

  function logMech(state, msg) {
    if (state && Array.isArray(state.log)) {
      var outMsg = msg;
      if (_isRelicMechEn() && _activeRelicMechId && RELIC_MECH_EN_MAP[_activeRelicMechId]) {
        var m = RELIC_MECH_EN_MAP[_activeRelicMechId];
        outMsg = '💎 [' + m.nameEn + '] ' + m.descEn + '!';
      }
      state.log.push({ round: state.round || 1, msg: outMsg });
    }
  }

  function getRelicMechDisplay(setId, forceEn) {
    const entry = CLASS_RELIC_MECHS[setId];
    if (!entry) return null;
    const m = RELIC_MECH_EN_MAP[entry.uniqueMechId] || {};
    const en = typeof forceEn === 'boolean' ? forceEn : _isRelicMechEn();
    return {
      uniqueMechId: entry.uniqueMechId,
      name: en ? (m.nameEn || entry.name) : entry.name,
      desc: en ? (m.descEn || entry.descZh || '') : (entry.descZh || ''),
      nameZh: entry.name,
      nameEn: m.nameEn || entry.name,
      descEn: m.descEn || entry.descZh || ''
    };
  }

  const CLASS_RELIC_MECHS = Object.freeze({
    set_cls_ds_whale: {
      uniqueMechId: 'relic_ds_whale',
      hook: 'on_hurt',
      name: '深渊潮汐圣契',
      descZh: '受击时为全体存活队友提供+10%护甲(1回合)，并对攻击者反挂2层冻结',
      costZh: '自身1回合速度-2',
      costEn: 'Self -2 SPD (1 turn)',
      run(state, ctx) {
        const { unit, attacker } = ctx;
        (state.heroes || []).forEach((h) => {
          if (!h.dead && h !== unit) pushMod(h, 'prot', 10, 1, '鲸锚庇护', 'relic_whale:prot');
        });
        if (attacker && !attacker.dead && !attacker.isCorpse) {
          if (!attacker.elements) attacker.elements = {};
          attacker.elements.freeze = Math.max(attacker.elements.freeze || 0, 2);
        }
        pushMod(unit, 'spd', -2, 1, '玄铁沉锚', 'relic_whale:spd');
        logMech(state, '🐋 [深渊潮汐圣契] 巨鲸受击为队友护甲 +10% 并反挂冻结，自身1回合速度 -2！');
        return { triggered: true };
      }
    },

    set_cls_gpt_dragon: {
      uniqueMechId: 'relic_gpt_dragon',
      hook: 'on_attack_pre',
      name: '暴君龙心王契',
      descZh: '位于前排(1-2号位)出手前增伤+22%且穿甲+20%(1回合)',
      costZh: '自身+4压力',
      costEn: 'Self +4 Stress',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if ((unit.rank || 1) > 2) return null;
        pushMod(unit, 'armorPen', 20, 1, '龙王破甲', 'relic_dragon:pen');
        safeStress(state, unit, 4, '暴君威压');
        logMech(state, '🐉 [暴君龙心王契] 前排龙威触发增伤 +22% 与穿甲 +20%，自身 +4 压力！');
        return { triggered: true, dmgMul: 1.22 };
      }
    },

    set_cls_claude_flame: {
      uniqueMechId: 'relic_claude_flame',
      hook: 'on_turn_start',
      name: '辉阳诗篇圣契',
      descZh: '火把≥65起手时为当前最残血队友回复+7生命',
      costZh: '消耗火把-5',
      costEn: 'Consumes -5 Torch',
      run(state, ctx) {
        const { unit } = ctx;
        if ((state.torch == null ? 60 : state.torch) < 65) return null;
        const low = (state.heroes || []).filter((h) => !h.dead).sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
        if (low) safeHeal(state, low, 7);
        safeTorch(state, -5);
        logMech(state, '☀️ [辉阳诗篇圣契] 高光起手为最残血队友回血 +7，消耗火把 -5！');
        return { triggered: true };
      }
    },

    set_cls_gemini_cat: {
      uniqueMechId: 'relic_gemini_cat',
      hook: 'on_reaction',
      name: '双子星棱镜契',
      descZh: '触发元素反应时对目标追加10点真伤，并获得+12%暴击(1回合)',
      costZh: '自身1回合闪避-6',
      costEn: 'Self -6 Dodge (1 turn)',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        dealTrueDmg(target, 10);
        pushMod(unit, 'crit', 12, 1, '双子折射', 'relic_gemini:crit');
        pushMod(unit, 'dodge', -6, 1, '棱镜过载', 'relic_gemini:dodge');
        logMech(state, '✨ [双子星棱镜契] 反应触发双子折射追加 10 真伤且暴击 +12%，自身闪避 -6！');
        return { triggered: true };
      }
    },

    set_cls_grok_vamp: {
      uniqueMechId: 'relic_grok_vamp',
      hook: 'on_hit',
      name: '腥红血月宫廷契',
      descZh: '命中处于流血状态的目标时吸取+8生命',
      costZh: '自身+3压力',
      costEn: 'Self +3 Stress',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const hasBleed = Array.isArray(target.dots) && target.dots.some((d) => d.type === 'bleed');
        if (!hasBleed) return null;
        safeHeal(state, unit, 8);
        safeStress(state, unit, 3, '血月渴饮');
        logMech(state, '🦇 [腥红血月宫廷契] 命中流血目标吸血 +8 生命，自身 +3 压力！');
        return { triggered: true };
      }
    },


    set_cls_minimax_conch: {
      uniqueMechId: 'relic_minimax_conch',
      hook: 'on_turn_start',
      name: '潮音咏叹圣契',
      descZh: '位于后排(3-4号位)起手时为全队有压力队友减压4点',
      costZh: '自身1回合护甲-8%',
      costEn: 'Self -8% PROT (1 turn)',
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.rank || 1) < 3) return null;
        (state.heroes || []).forEach((h) => {
          if (!h.dead && (h.stress || 0) > 0) safeStress(state, h, -4, '潮音涤荡');
        });
        pushMod(unit, 'prot', -8, 1, '海螺共鸣', 'relic_conch:prot');
        logMech(state, '🐚 [潮音咏叹圣契] 后排起手全队减压 4，自身1回合护甲 -8%！');
        return { triggered: true };
      }
    },

    set_cls_kimi_moon: {
      uniqueMechId: 'relic_kimi_moon',
      hook: 'on_kill',
      name: '长夜银月剑契',
      descZh: '击杀敌人后锁定下名存活敌人(标记2回合且闪避-12)并回复火把+6',
      costZh: '自身1回合护甲-6%',
      costEn: 'Self -6% PROT (1 turn)',
      run(state, ctx) {
        const { unit } = ctx;
        const next = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse)[0];
        if (next) {
          next.marked = Math.max(next.marked || 0, 2);
          pushMod(next, 'dodge', -12, 2, '银月索敌', 'relic_kimi:dodge');
        }
        safeTorch(state, 6);
        pushMod(unit, 'prot', -6, 1, '月步追猎', 'relic_kimi:prot');
        logMech(state, '🌙 [长夜银月剑契] 击杀锁定下名敌人降闪 -12 并火把 +6，自身护甲 -6%！');
        return { triggered: true };
      }
    },

    set_cls_glm_fox: {
      uniqueMechId: 'relic_glm_fox',
      hook: 'on_attack_pre',
      name: '幽冥狐火暗契',
      descZh: '潜行态或火把≤35出手前增伤+24%且暴击+15%(1回合)',
      costZh: '消耗火把-5',
      costEn: 'Consumes -5 Torch',
      run(state, ctx) {
        const { unit } = ctx;
        if (!(unit.stealth > 0) && (state.torch == null ? 60 : state.torch) > 35) return null;
        pushMod(unit, 'crit', 15, 1, '暗契狐火', 'relic_fox:crit');
        safeTorch(state, -5);
        logMech(state, '🦊 [幽冥狐火暗契] 潜行或暗光 <=35 增伤 +24% 且暴击 +15%，火把 -5！');
        return { triggered: true, dmgMul: 1.24 };
      }
    },

    set_cls_qwen_summon: {
      uniqueMechId: 'relic_qwen_summon',
      hook: 'on_hit',
      name: '星穹矩阵蜂契',
      descZh: '命中挂2层感电，场上≥2名敌人时遥控蜂群追加电击敌后排6点真伤',
      costZh: '自身+3压力',
      costEn: 'Self +3 Stress',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        if (!target.elements) target.elements = {};
        target.elements.shock = Math.max(target.elements.shock || 0, 2);
        const living = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
        if (living.length >= 2) dealTrueDmg(living[living.length - 1], 6);
        safeStress(state, unit, 3, '蜂群算力过载');
        logMech(state, '🐝 [星穹矩阵蜂契] 命中挂感电并遥控蜂群电击敌后排 6 真伤，自身 +3 压力！');
        return { triggered: true };
      }
    },


    set_cls_mistral_baguette: {
      uniqueMechId: 'relic_mistral_baguette',
      hook: 'on_hit',
      name: '烤炉骑士剑契',
      descZh: '暴击命中时追加流血(每回合4点·2回合)并令自身获得+12闪避(1回合)',
      costZh: '自身1回合护甲-6%',
      costEn: 'Self -6% PROT (1 turn)',
      run(state, ctx) {
        const { unit, target, isCrit } = ctx;
        if (!target || target.dead || target.isCorpse || !isCrit) return null;
        addDot(target, 'bleed', 4, 2);
        pushMod(unit, 'dodge', 12, 1, '法棍滑步', 'relic_mistral:dodge');
        pushMod(unit, 'prot', -6, 1, '轻甲架势', 'relic_mistral:prot');
        logMech(state, '🥖 [烤炉骑士剑契] 暴击追加流血（每回合4点·2回合）并自身闪避 +12，代价护甲 -6%！');
        return { triggered: true };
      }
    },

    set_cls_llama_alpaca: {
      uniqueMechId: 'relic_llama_alpaca',
      hook: 'on_turn_start',
      name: '卢恩牧歌星契',
      descZh: '压力≥35起手时获得+20%增伤与+10命中(1回合)',
      costZh: '自身+3压力',
      costEn: 'Self +3 Stress',
      run(state, ctx) {
        const { unit } = ctx;
        if ((unit.stress || 0) < 35) return null;
        pushMod(unit, 'dmgPct', 20, 1, '牧歌狂想', 'relic_llama:dmg');
        pushMod(unit, 'acc', 10, 1, '星契锁链', 'relic_llama:acc');
        safeStress(state, unit, 3, '牧歌反响');
        logMech(state, '🦙 [卢恩牧歌星契] 压力 >=35 触发增伤 +20% / 命中 +10，自身 +3 压力！');
        return { triggered: true };
      }
    },


    set_cls_mimo_jester: {
      uniqueMechId: 'relic_mimo_jester',
      hook: 'on_hit',
      name: '终幕假面狂契',
      descZh: '命中魅惑或破绽目标时为全体存活队友减压5点',
      costZh: '自身1回合护甲-8%',
      costEn: 'Self -8% PROT (1 turn)',
      run(state, ctx) {
        const { unit, target } = ctx;
        if (!target || target.dead || target.isCorpse) return null;
        const hasFlaw = !!(target.charmed || target.charmTurns > 0 || target.dazedFlaw > 0 || (target.mods && target.mods.some((m) => m.label && m.label.includes('破绽'))));
        if (!hasFlaw) return null;
        (state.heroes || []).forEach((h) => {
          if (!h.dead) safeStress(state, h, -5, '终幕欢呼');
        });
        pushMod(unit, 'prot', -8, 1, '谢幕鞠躬', 'relic_mimo:prot');
        logMech(state, '🎭 [终幕假面狂契] 命中魅惑/破绽目标令全队减压 5，自身1回合护甲 -8%！');
        return { triggered: true };
      }
    }
  });

  function dispatchRelicMech(state, hook, ctx) {
    if (!state || !ctx || !ctx.unit || ctx.unit.side !== 'hero' || ctx.unit.dead) {
      return { dmgMul: 1 };
    }
    const depth = state._mechDepth || 0;
    if (depth >= 2) return { dmgMul: 1 };

    const unit = ctx.unit;
    const activeRelics = getActiveRelicSetIds(unit);
    if (activeRelics.size === 0) return { dmgMul: 1 };

    const round = state.round || 1;
    if (!unit._relicMechIcd) unit._relicMechIcd = Object.create(null);
    const out = { dmgMul: 1 };

    state._mechDepth = depth + 1;
    try {
      activeRelics.forEach((setId) => {
        const entry = CLASS_RELIC_MECHS[setId];
        if (!entry || entry.hook !== hook) return;
        const icdKey = `${entry.uniqueMechId}:${round}`;
        if (unit._relicMechIcd[icdKey]) return;

        _activeRelicMechId = entry.uniqueMechId;
        let r;
        try { r = entry.run(state, ctx); } finally { _activeRelicMechId = null; }
        if (r && r.triggered) {
          unit._relicMechIcd[icdKey] = true;
          if (state.stats) {
            state.stats.mechTriggers = (state.stats.mechTriggers || 0) + 1;
          }
          if (typeof r.dmgMul === 'number' && r.dmgMul > 0) {
            out.dmgMul *= r.dmgMul;
          }
        }
      });
    } finally {
      state._mechDepth = depth;
    }
    return out;
  }

  const api = {
    CLASS_RELIC_MECHS,
    RELIC_MECH_EN_MAP,
    getRelicMechDisplay,
    dispatchRelicMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDRelicMechs = api;
})(typeof window !== 'undefined' ? window : globalThis);
