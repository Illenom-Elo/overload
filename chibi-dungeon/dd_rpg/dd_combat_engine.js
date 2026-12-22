// Darkest Dungeon-Style 4v4 Turn-Based Combat Engine for Overload Standalone DD Mode
// Includes: 48 Overload Elemental Reactions, 15 Hero Mod Mechanics, 6-Slot Equipment & Sets,
// 7 Regional Mechanics, 500 Monsters (Size 1-4 + Corpses + Boss Phase 2), Stress/Death's Door/Torchlight.
(function (global) {
  'use strict';

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  function createRng(seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    function next() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    next.getState = () => s;
    next.setState = (v) => { s = (v >>> 0) || 0x9e3779b9; };
    return next;
  }

  function pushUniqueMod(unit, mod) {
    if (!unit || !mod || typeof mod !== 'object') return;
    if (typeof mod.stat !== 'string' || !mod.stat || mod.stat === '__proto__' || mod.stat === 'constructor' || mod.stat === 'prototype') return;
    const safeVal = Number(mod.val);
    if (!Number.isFinite(safeVal)) return;
    const safeDur = Number.isFinite(Number(mod.dur)) ? Math.max(1, Math.min(99, Math.round(Number(mod.dur)))) : 1;
    if (!Array.isArray(unit.mods)) unit.mods = [];
    const key = mod.sourceKey || `${mod.label || ''}:${mod.stat}`;
    const existing = unit.mods.find((m) => m && (m.sourceKey || `${m.label || ''}:${m.stat}`) === key);
    if (existing) {
      existing.dur = Math.max(Number.isFinite(existing.dur) ? existing.dur : 0, safeDur);
      if (Math.abs(safeVal) >= Math.abs(Number.isFinite(existing.val) ? existing.val : 0)) existing.val = safeVal;
    } else {
      unit.mods.push(Object.assign({}, mod, { sourceKey: key, val: safeVal, dur: safeDur }));
    }
  }

  function randInt(rng, lo, hi) {
    if (hi <= lo) return lo;
    return lo + Math.floor(rng() * (hi - lo + 1));
  }

  function _isCombatEn(state) {
    if (state && state.lang === 'en') return true;
    if (global && global.DDI18n && typeof global.DDI18n.getLang === 'function' && global.DDI18n.getLang() === 'en') return true;
    if (global && global.G && global.G.lang === 'en') return true;
    return false;
  }

  function _uName(u, en) {
    if (!u) return '';
    return en ? (u.en_name || u.zh_name || u.name || u.id || '') : (u.zh_name || u.name || u.en_name || u.id || '');
  }

  const VIRTUES = [
    { id: 'stalwart',   zh: '坚毅', en: 'Stalwart',   dmgPct: 10, crit: 5,  prot: 10, spd: 2, stressMod: -20, desc: '伤害+10% 暴击+5% 护甲+10% 速度+2 受压-20%', descEn: 'DMG +10%, CRIT +5%, PROT +10%, SPD +2, Stress Taken -20%' },
    { id: 'vigorous',   zh: '强壮', en: 'Vigorous',   dmgPct: 15, crit: 5,  prot: 5,  spd: 3, stressMod: -15, desc: '伤害+15% 暴击+5% 护甲+5% 速度+3 受压-15%', descEn: 'DMG +15%, CRIT +5%, PROT +5%, SPD +3, Stress Taken -15%' },
    { id: 'focused',    zh: '专注', en: 'Focused',    dmgPct: 10, crit: 10, prot: 0,  spd: 2, stressMod: -15, desc: '伤害+10% 暴击+10% 速度+2 受压-15%', descEn: 'DMG +10%, CRIT +10%, SPD +2, Stress Taken -15%' },
    { id: 'courageous', zh: '无畏', en: 'Courageous', dmgPct: 10, crit: 5,  prot: 5,  spd: 2, stressMod: -25, desc: '伤害+10% 暴击+5% 护甲+5% 速度+2 受压-25%', descEn: 'DMG +10%, CRIT +5%, PROT +5%, SPD +2, Stress Taken -25%' },
  ];

  const AFFLICTIONS = [
    { id: 'paranoid',  zh: '偏执', en: 'Paranoid',  dmgPct: -10, crit: -3, dodge: 5,   spd: 1,  stressMod: 15, desc: '伤害-10% 暴击-3% 闪避+5 速度+1 受压+15% 概率拒疗', descEn: 'DMG -10%, CRIT -3%, DODGE +5, SPD +1, Stress Taken +15%, may refuse heals' },
    { id: 'abusive',   zh: '暴躁', en: 'Abusive',   dmgPct: 15,  crit: 0,  dodge: -10, spd: 0,  stressMod: 20, desc: '伤害+15% 闪避-10 受压+20% 概率苛责队友', descEn: 'DMG +15%, DODGE -10, Stress Taken +20%, may berate allies' },
    { id: 'hopeless',  zh: '绝望', en: 'Hopeless',  dmgPct: -15, crit: -5, dodge: -5,  spd: -2, stressMod: 25, desc: '伤害-15% 暴击-5% 闪避-5 速度-2 受压+25% 概率跳过回合', descEn: 'DMG -15%, CRIT -5%, DODGE -5, SPD -2, Stress Taken +25%, may skip turn' },
    { id: 'fearful',   zh: '恐惧', en: 'Fearful',   dmgPct: -15, crit: -3, dodge: 8,   spd: -1, stressMod: 20, desc: '伤害-15% 暴击-3% 闪避+8 速度-1 受压+20%', descEn: 'DMG -15%, CRIT -3%, DODGE +8, SPD -1, Stress Taken +20%' },
  ];

  const ELEM_KEYS = ['burn', 'shock', 'freeze', 'sunder', 'poison', 'bleed', 'void', 'curse'];

  function normalizeElem(k) {
    if (k === 'blight') return 'poison';
    return ELEM_KEYS.indexOf(k) !== -1 ? k : null;
  }

  const NONDOT_ELEMS = { shock: true, freeze: true, sunder: true, void: true, curse: true };
  const DOT_ELEMS = { burn: true, poison: true, bleed: true };
  const ELEM_STACK_CAP = 8;
  const ELEM_DUR_CAP = 10;

  function diminishingStackFactor(stacks) {
    const n = Math.max(0, Math.min(ELEM_STACK_CAP, Math.floor(Number(stacks) || 0)));
    if (n <= 0) return 0;
    if (n === 1) return 1.0;
    if (n <= 4) return 1.0 + (n - 1) * 0.5;
    return 2.5 + (n - 4) * 0.25;
  }

  function computeFixedConsumption(val) {
    const v = Math.max(0, Math.floor(Number(val) || 0));
    const keep = Math.floor(v / 5);
    return { keep, consumed: v - keep };
  }

  function getElemStacks(unit, elemKey) {
    if (!unit || !unit.elements || !(unit.elements[elemKey] > 0)) return 0;
    const raw = (unit.elemStacks && unit.elemStacks[elemKey] > 0) ? unit.elemStacks[elemKey] : 1;
    return Math.min(ELEM_STACK_CAP, raw);
  }

  function applyHoT(target, baseVal, dur, stacks, label) {
    if (!target || target.dead || target.isCorpse) return null;
    if (!Array.isArray(target.hots)) target.hots = [];
    const safeBase = Number.isFinite(Number(baseVal)) ? Math.max(1, Math.min(9999, Number(baseVal))) : 3;
    const st = Math.max(1, Math.min(ELEM_STACK_CAP, Math.floor(Number.isFinite(Number(stacks)) ? Number(stacks) : 1) || 1));
    const d = Math.max(1, Math.min(ELEM_DUR_CAP, Math.floor(Number.isFinite(Number(dur)) ? Number(dur) : 3) || 3));
    const key = label || '持续治疗';
    const existing = target.hots.find((h) => h.label === key);
    if (existing) {
      existing.stacks = Math.min(ELEM_STACK_CAP, (existing.stacks || 1) + st);
      existing.dur = Math.min(ELEM_DUR_CAP, Math.max(existing.dur || 0, d));
      existing.baseVal = Math.max(existing.baseVal || 1, safeBase);
      return existing;
    }
    const entry = { baseVal: safeBase, stacks: st, dur: d, label: key };
    target.hots.push(entry);
    return entry;
  }

  function applySoT(target, baseVal, dur, stacks, label) {
    if (!target || target.dead || target.isCorpse) return null;
    if (!Array.isArray(target.sots)) target.sots = [];
    const safeBase = Number.isFinite(Number(baseVal)) ? Math.max(1, Math.min(200, Number(baseVal))) : 4;
    const st = Math.max(1, Math.min(ELEM_STACK_CAP, Math.floor(Number.isFinite(Number(stacks)) ? Number(stacks) : 1) || 1));
    const d = Math.max(1, Math.min(ELEM_DUR_CAP, Math.floor(Number.isFinite(Number(dur)) ? Number(dur) : 3) || 3));
    const key = label || '持续减压';
    const existing = target.sots.find((s) => s.label === key);
    if (existing) {
      existing.stacks = Math.min(ELEM_STACK_CAP, (existing.stacks || 1) + st);
      existing.dur = Math.min(ELEM_DUR_CAP, Math.max(existing.dur || 0, d));
      existing.baseVal = Math.max(existing.baseVal || 1, safeBase);
      return existing;
    }
    const entry = { baseVal: safeBase, stacks: st, dur: d, label: key };
    target.sots.push(entry);
    return entry;
  }

  function tickUnitHoTSoT(state, unit) {
    if (!unit || unit.dead || unit.isCorpse) return { healed: 0, stressHealed: 0 };
    let healed = 0;
    let stressHealed = 0;
    if (Array.isArray(unit.hots) && unit.hots.length) {
      for (let i = unit.hots.length - 1; i >= 0; i--) {
        const h = unit.hots[i];
        const _curseHealMul = (unit.elements && unit.elements.curse > 0) ? Math.max(0.25, 1 - 0.16 * diminishingStackFactor(getElemStacks(unit, 'curse'))) : 1;
        const _hotInMul = 1 + (((unit.progMods && unit.progMods.healInPct) || 0) / 100);
        const amt = Math.max(1, Math.round((h.baseVal || 3) * diminishingStackFactor(h.stacks || 1) * _curseHealMul * Math.max(0.4, _hotInMul)));
        healed += amt;
        h.dur -= 1;
        if (h.dur <= 0) unit.hots.splice(i, 1);
      }
      if (healed > 0) {
        unit._fxHotTickHeal = (unit._fxHotTickHeal || 0) + healed;
        applyHeal(state, unit, healed);
        logEvent(state, _isCombatEn(state) ? `💚 [Regen] ${_uName(unit, true)} restored ${healed} HP!` : `💚 [持续治疗] ${unit.zh_name} 恢复了 ${healed} 点生命！`);
        try {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:hot_tick', { u: unit, amount: healed });
          }
        } catch (_eHt) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eHt); }
      }
    }
    if (unit.side === 'hero' && Array.isArray(unit.sots) && unit.sots.length) {
      for (let i = unit.sots.length - 1; i >= 0; i--) {
        const s = unit.sots[i];
        const amt = Math.max(1, Math.round((s.baseVal || 4) * diminishingStackFactor(s.stacks || 1)));
        stressHealed += amt;
        s.dur -= 1;
        if (s.dur <= 0) unit.sots.splice(i, 1);
      }
      if (stressHealed > 0) {
        unit.stress = Math.max(0, (unit.stress || 0) - stressHealed);
        try {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sot_tick', { u: unit, amount: stressHealed });
          }
        } catch (_eSt) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSt); }
        if (unit.stress <= 0 && unit.resolveState && unit.resolveState.type === 'affliction') {
          unit.resolveState = null;
          logEvent(state, _isCombatEn(state) ? `✨ [Clear Mind] ${_uName(unit, true)}'s stress reached 0; Affliction completely cleared!` : `✨ [心智清明] ${unit.zh_name} 的压力归零，折磨状态已彻底解除！`);
        }
        logEvent(state, _isCombatEn(state) ? `🕊️ [SoT] ${_uName(unit, true)} relieved ${stressHealed} Stress!` : `🕊️ [持续减压] ${unit.zh_name} 舒缓了 ${stressHealed} 点压力！`);
      }
    }
    return { healed, stressHealed };
  }

  function getTorchBracket(torch, brackets) {
    const list = (Array.isArray(brackets) && brackets.length)
      ? brackets
      : (global && Array.isArray(global.DD_TORCH_BRACKETS) && global.DD_TORCH_BRACKETS.length ? global.DD_TORCH_BRACKETS : null);
    if (!list) return { id: 'radiant', min: 75, max: 100, stressMul: 1, heroCrit: 0, enemyDmgMul: 1 };
    const raw = Number(torch);
    const t = clamp(Math.round(Number.isFinite(raw) ? raw : 75), 0, 100);
    for (let i = 0; i < list.length; i++) {
      if (list[i] && t >= list[i].min && t <= list[i].max) return list[i];
    }
    return list[list.length - 1];
  }

  function unitOccupiedRanks(u) {
    const arr = [];
    const sz = u.size || 1;
    for (let i = 0; i < sz; i++) arr.push(u.rank + i);
    return arr;
  }

  function unitCoversAnyRank(u, ranks) {
    if (!ranks || !ranks.length) return true;
    const occ = unitOccupiedRanks(u);
    for (let i = 0; i < occ.length; i++) {
      if (ranks.indexOf(occ[i]) !== -1) return true;
    }
    return false;
  }

  function compactSide(units) {
    let cursor = 1;
    const alive = (Array.isArray(units) ? units : []).filter((u) => u && !u.dead);
    for (let i = 0; i < alive.length; i++) {
      alive[i].rank = clamp(cursor, 1, 4);
      cursor += Math.max(1, Math.min(4, Number(alive[i].size) || 1));
    }
    return alive;
  }

  function moveUnitInSide(units, unit, delta) {
    if (!Array.isArray(units) || !unit || unit.dead || unit.isCorpse || (unit.anchored || 0) > 0 || !Number.isFinite(delta) || delta === 0) return false;
    const alive = units.filter((u) => !u.dead);
    const idx = alive.indexOf(unit);
    if (idx === -1) return false;
    const targetIdx = clamp(idx + delta, 0, alive.length - 1);
    if (targetIdx === idx) { compactSide(units); return false; }
    alive.splice(idx, 1);
    alive.splice(targetIdx, 0, unit);
    const dead = units.filter((u) => u.dead);
    units.length = 0;
    for (let i = 0; i < alive.length; i++) units.push(alive[i]);
    for (let i = 0; i < dead.length; i++) units.push(dead[i]);
    compactSide(units);
    return true;
  }

  function grantMistralStepEdge(state, actor) {
    if (!actor || actor.dead || actor.isDegraded) return;
    actor.stepEdgeReady = true;
    actor._misStillTurns = 0;
    actor.mods = (actor.mods || []).filter((m) => !(m && m.sourceKey === 'mis_stagnant:dodge'));
    pushUniqueMod(actor, { stat: 'crit', val: 12, dur: 2, label: '步法锋芒', sourceKey: 'mis_stepEdge:crit' });
    pushUniqueMod(actor, { stat: 'dodge', val: 10, dur: 2, label: '步法锋芒', sourceKey: 'mis_stepEdge:dodge' });
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:sig_mechanic', { heroId: 'mistral_baguette', unitUid: actor.uid, mechanic: 'stepEdge', kind: 'ready', val: 1, evoStage: actor.evoStage || 0 });
    }
  }

  function applyDazedFlaw(state, enemy) {
    if (!enemy || enemy.dead || enemy.isCorpse) return;
    enemy.dazedFlaw = Math.max(enemy.dazedFlaw || 0, 2);
    pushUniqueMod(enemy, { stat: 'dodge', val: -15, dur: 2, label: '失神破绽', sourceKey: 'mim_dazed:dodge' });
  }

  function triggerMimoPassiveFlaw(state, enemy, reason) {
    if (!state || !enemy || enemy.dead || enemy.isCorpse || enemy.side !== 'enemy') return;
    const _mimo = (state.heroes || []).find((h) => h && !h.dead && !h.isDegraded && h.id === 'mimo_jester');
    if (!_mimo) return;
    applyDazedFlaw(state, enemy);
    const _hList = (state.heroes || []).filter((h) => h && !h.dead);
    for (let _hi = 0; _hi < _hList.length; _hi++) {
      applyStress(state, _hList[_hi], -4, '失神协奏');
    }
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:sig_mechanic', { heroId: 'mimo_jester', unitUid: _mimo.uid, mechanic: 'dazedFlaw', kind: reason || 'flaw', val: 1, evoStage: _mimo.evoStage || 0 });
    }
    logEvent(state, _isCombatEn(state) ? `🎭 [Disoriented] ${_uName(enemy, true)} became Disoriented for 2T (DODGE -15 / DMG taken +20%); party -4 Stress!` : `🎭 [失神破绽] ${enemy.zh_name} 因${reason || '乱序'}陷入2回合失神破绽（闪避-15/受伤+20%），全队减压 4！`);
  }

  function shuffleSide(units, rng) {
    if (!Array.isArray(units)) return false;
    const _rng = typeof rng === 'function' ? rng : createRng((units.length || 1) * 131 + 17);
    const alive = units.filter((u) => u && !u.dead && !u.isCorpse);
    if (alive.length <= 1) return false;
    const corpses = units.filter((u) => u && !u.dead && u.isCorpse);
    const dead = units.filter((u) => u && u.dead);
    for (let i = alive.length - 1; i > 0; i--) {
      const j = Math.floor(_rng() * (i + 1));
      const tmp = alive[i];
      alive[i] = alive[j];
      alive[j] = tmp;
    }
    units.length = 0;
    for (let i = 0; i < alive.length; i++) units.push(alive[i]);
    for (let i = 0; i < corpses.length; i++) units.push(corpses[i]);
    for (let i = 0; i < dead.length; i++) units.push(dead[i]);
    compactSide(units);
    return true;
  }

  function hasClassSetFx(u, fxId) {
    return Boolean(u && u.eqBonus && Array.isArray(u.eqBonus.classSetEffects) && u.eqBonus.classSetEffects.includes(fxId));
  }

  const DD_ENEMY_AFFIXES = {
    resilient:    { id: 'resilient',    zh: '韧皮',     en: 'Resilient',    icon: '🦏', desc: '受暴击伤害倍率 -40%（最低 1.05×）', descEn: '-40% critical damage multiplier taken (min 1.05x)' },
    plated:       { id: 'plated',       zh: '硬化甲壳', en: 'Plated',       icon: '🛡️', desc: '每回合获得 2 层护壳（破甲穿透 <35% 的直伤减免 40%）', descEn: 'Gains 2 Shell stacks/round (-40% direct dmg if Armor Pierce <35%)' },
    hex_feedback: { id: 'hex_feedback', zh: '咒印反噬', en: 'Hex Feedback', icon: '🔮', desc: '受元素反应或连击时自身伤害+8%/速度+1，并反噬攻击者 +4 压力', descEn: 'On Reaction/Combo hit: +8% DMG, +1 SPD, and reflects +4 Stress to attacker' },
    true_sight:   { id: 'true_sight',   zh: '真视猎杀', en: 'True Sight',   icon: '👁️', desc: '攻击无视 30% 闪避，命中闪避 ≥45 目标附加 +6 压力', descEn: 'Ignores 30% Dodge; hitting >=45 Dodge targets inflicts +6 Stress' },
  };
  const DD_ENEMY_AFFIX_IDS = Object.keys(DD_ENEMY_AFFIXES);

  function hasEquipImplicit(u, impId) {
    return Boolean(u && u.eqBonus && Array.isArray(u.eqBonus.implicits) && u.eqBonus.implicits.indexOf(impId) !== -1);
  }
  function hasEnemyAffix(u, afId) {
    return Boolean(u && Array.isArray(u.affixes) && u.affixes.indexOf(afId) !== -1);
  }
  function hasEquipTrait(u, traitId) {
    return Boolean(u && u.eqBonus && Array.isArray(u.eqBonus.traits) && u.eqBonus.traits.indexOf(traitId) !== -1);
  }

  const TACTICAL_STATUS_META = Object.freeze({
    vulnerable: { zh: '易伤', en: 'Vulnerable', icon: '🎯', desc: '受到的直接伤害+25%' },
    thorns:     { zh: '荆棘', en: 'Thorns',     icon: '🌵', desc: '反弹25%直接受击伤害' },
    blind:      { zh: '致盲', en: 'Blind',      icon: '🙈', desc: '攻击精准-25' },
    grievous:   { zh: '重伤', en: 'Grievous',   icon: '💔', desc: '受到的治疗量-45%' },
    haste:      { zh: '迅捷', en: 'Haste',      icon: '⚡', desc: '速度+4' },
    slow:       { zh: '缓速', en: 'Slow',       icon: '🐌', desc: '速度-3' },
    block:      { zh: '格挡', en: 'Block',      icon: '🛡️', desc: '消耗1层减免45%直接伤害' }
  });

  function getStat(unit, statName, state) {
    if (!unit || typeof unit !== 'object') return 0;
    let val = 0;
    if (statName === 'dmgPct') val = unit.dmgPct || 0;
    else if (statName === 'acc') val = unit.accMod || 0;
    else if (statName === 'critDmg') val = unit.critDmg != null ? unit.critDmg : 150;
    else if (statName === 'armorPen') val = unit.armorPen || 0;
    else if (statName === 'statusPotency') val = unit.statusPotency || 0;
    else if (statName === 'procRate') val = unit.procRate || 0;
    else if (statName === 'skillHaste') val = unit.skillHaste || 0;
    else if (statName === 'effectDurBonus') val = unit.effectDurBonus || 0;
    else if (statName === 'effectStackBonus') val = unit.effectStackBonus || 0;
    else if (statName === 'crit') {
      val = unit.critMod || 0;
      if (unit.side === 'hero' && state && state.dailySeed && state.dailySeed.mutator && state.dailySeed.mutator.id === 'desperate_edge' && unit.hp > 0 && unit.hp < (unit.maxHp || 1) * 0.5) val += 10;
      if (unit.side === 'hero' && state && state.resonanceChain >= 2) {
        const _rcfg = (global && global.DDRetention && global.DDRetention.RESONANCE_CONFIG) ? global.DDRetention.RESONANCE_CONFIG : null;
        val += (_rcfg && typeof _rcfg.tier1CritBonus === 'number') ? _rcfg.tier1CritBonus : 3;
      }
    }
    else if (statName === 'dodge') val = unit.dodge || 0;
    else if (statName === 'prot') val = unit.prot || 0;
    else if (statName === 'spd') val = unit.spd || 0;
    else if (statName === 'reactDmgPct') val = unit.reactDmgPct || 0;
    else if (statName === 'stressResist') val = unit.stressResist || 0;
    else if (statName === 'maxHp') {
      const baseMax = Math.max(1, Number(unit._baseMaxHp || unit.maxHp || 40));
      let pctSum = 0;
      if (Array.isArray(unit.mods)) {
        for (let i = 0; i < unit.mods.length; i++) {
          const _m = unit.mods[i];
          if (_m && _m.stat === 'maxHpPct' && Number.isFinite(_m.val)) pctSum += _m.val;
        }
      }
      return Math.max(1, Math.round(baseMax * Math.max(0.25, 1 + pctSum / 100)));
    }

    if (!Number.isFinite(val)) val = (statName === 'critDmg' ? 150 : 0);
    if (Array.isArray(unit.mods)) {
      for (let i = 0; i < unit.mods.length; i++) {
        const _m = unit.mods[i];
        if (_m && _m.stat === statName && Number.isFinite(_m.val)) val += _m.val;
      }
    }

    if (unit.side === 'hero' && unit.id === 'gpt_dragon' && (unit.dragonHeat || 0) > 0) {
      const _dh = clamp(Math.floor(unit.dragonHeat || 0), 0, 3);
      if (statName === 'dmgPct') val += _dh * 8;
      else if (statName === 'prot') val -= _dh * 4;
    }
    if (unit.side === 'hero' && unit.resolveState) {
      if (statName === 'dmgPct' && unit.resolveState.dmgPct) val += unit.resolveState.dmgPct;
      if (statName === 'crit' && unit.resolveState.crit) val += unit.resolveState.crit;
      if (statName === 'dodge' && unit.resolveState.dodge) val += unit.resolveState.dodge;
      if (statName === 'prot' && unit.resolveState.prot) val += unit.resolveState.prot;
      if (statName === 'spd' && unit.resolveState.spd) val += unit.resolveState.spd;
    }

    if (unit.side === 'hero' && unit.progMods) {
      const pm = unit.progMods;
      if (statName === 'dmgPct') {
        if (unit.rank <= 2 && pm.frontDmgPct) val += pm.frontDmgPct;
        if (state && state.torch < 50 && pm.lowLightDmg) val += pm.lowLightDmg;
      } else if (statName === 'crit') {
        if (unit.rank >= 3 && pm.backCrit) val += pm.backCrit;
        if (state && state.round === 1 && pm.round1Crit) val += pm.round1Crit;
        if (state && state.round === 1 && unit.evoDoctrineId === 'tempo_commander') val += 12;
        if (unit.evoDoctrineId === 'haste_echo' && unit.haste > 0) val += 10;
        if (state && state.torch <= 50 && unit.eqBonus && Array.isArray(unit.eqBonus.set8Effects) && unit.eqBonus.set8Effects.includes('lowLightCrit')) val += 22;
      } else if (statName === 'acc') {
        if (unit.rank >= 3 && pm.backAcc) val += pm.backAcc;
        if (state && state.torch >= 75 && pm.highLightAcc) val += pm.highLightAcc;
        if (state && state.round === 1 && state.surprisedEnemies) val += 12;
      } else if (statName === 'spd') {
        if (state && state.round === 1 && pm.round1Spd) val += pm.round1Spd;
        if (state && state.round === 1 && unit.evoDoctrineId === 'tempo_commander') val += 4;
        if (state && state.torch < 50 && pm.lowLightSpd) val += pm.lowLightSpd;
      } else if (statName === 'dodge') {
        if (unit.evoDoctrineId === 'sniper_pierce' && unit.rank === 1) val -= 10;
      }
    }
    // C9-RX Non-DoT diminishing stacking auras (1=100%, 2-4=50%, 5+=25%, cap 8)
    if (statName === 'prot' && unit.elements && unit.elements.sunder > 0) val -= Math.round(10 * diminishingStackFactor(getElemStacks(unit, 'sunder')));
    if (statName === 'spd') { if (unit.haste > 0) val += 4; if (unit.slow > 0) val -= 3; }
    if (statName === 'spd' && unit.elements && unit.elements.freeze > 0) val -= Math.round(2 * diminishingStackFactor(getElemStacks(unit, 'freeze')));
    if (statName === 'dodge' && unit.elements && unit.elements.shock > 0) val -= Math.round(8 * diminishingStackFactor(getElemStacks(unit, 'shock')));
    if (statName === 'dmgPct' && unit.elements && unit.elements.curse > 0) val -= Math.round(8 * diminishingStackFactor(getElemStacks(unit, 'curse')));

    if (unit.deathsDoor) {
      if (statName === 'spd') val -= 3;
      if (statName === 'dmgPct') val -= 25;
      if (statName === 'dodge') val -= 10;
    }

    if (state) {
      const tb = getTorchBracket(state.torch, state.torchBrackets);
      if (unit.side === 'hero') {
        if (statName === 'crit') val += tb.heroCritAdd;
        if (statName === 'dodge') val += tb.heroDodgeAdd;
        // GLM Fox Scholar low-light scaling + equipment lowLightDmg
        if (state.torch <= 50) {
          const isGlm = unit.id === 'glm_fox' && !unit.isDegraded;
          if (statName === 'dmgPct') {
            val += (unit.eqBonus && unit.eqBonus.lowLightDmg) || 0;
            if (isGlm) val += (state.torch <= 25 ? 50 : 30);
          }
          if (isGlm && statName === 'crit') val += (state.torch <= 25 ? 25 : 15);
          if (isGlm && state.torch <= 25 && statName === 'dodge') val += 15;
        }
        const _regGimSpd = state.region && (state.region.gimmick || state.region.mechanic); if (_regGimSpd && _regGimSpd.id === 'frostbite' && state.torch < (_regGimSpd.lowTorchThreshold || 50) && statName === 'spd') {
          val -= 2;
        }
      } else if (unit.side === 'enemy' && !unit.isCorpse) {
        if (statName === 'acc') val += tb.enemyAccAdd;
        if (state.region && state.region.mechanic && state.region.mechanic.id === 'blood_eclipse') {
          let bleedingHeroes = 0;
          for (let i = 0; i < state.heroes.length; i++) {
            const h = state.heroes[i];
            if (!h.dead && (h.dots.some((d) => d.type === 'bleed') || (h.elements && h.elements.bleed > 0))) bleedingHeroes++;
          }
          if (bleedingHeroes > 0) {
            const _beStacks = Math.min(3, bleedingHeroes);
            if (statName === 'dmgPct') val += _beStacks * 5;
            if (statName === 'crit') val += _beStacks * 2;
          }
        }
        if (unit.tier === 'boss' && unit.faction === 'norse') {
          const steps = Math.floor((1 - unit.hp / unit.maxHp) / 0.15);
          if (steps > 0) {
            if (statName === 'dmgPct') val += steps * 8;
            if (statName === 'prot') val += steps * 5;
            if (statName === 'spd') val += steps;
          }
        }
        if (unit.tier === 'boss' && unit.faction === 'sumerian' && statName === 'dmgPct') {
          let debuffedHeroes = 0;
          for (let i = 0; i < state.heroes.length; i++) {
            const h = state.heroes[i];
            if (!h.dead && ((h.mods && h.mods.some(m => m.val < 0)) || (h.elements && h.elements.curse > 0))) debuffedHeroes++;
          }
          if (debuffedHeroes > 0) val += debuffedHeroes * 10;
        }
      }
    }

    if (unit && unit.side === 'hero') {
      const _round = (state && state.round) || 1;
      const _torch = (state && typeof state.torch === 'number') ? state.torch : 75;
      const _hpPct = unit.maxHp > 0 ? (unit.hp / unit.maxHp) : 1;
      if (unit.evoMods && unit.evoMods.lowLightDmg && _torch <= 50 && statName === 'dmgPct') {
        val += unit.evoMods.lowLightDmg;
      }
      if (unit.eqBonus && Array.isArray(unit.eqBonus.traits) && unit.eqBonus.traits.length) {
        if (hasEquipTrait(unit, 'first_strike') && _round === 1) {
          if (statName === 'dmgPct') val += 38;
          if (statName === 'crit') val += 20;
        }
        if (hasEquipTrait(unit, 'berserk_blood') && _hpPct < 1) {
          const lostSteps = Math.floor((1 - _hpPct) * 10);
          if (statName === 'dmgPct') val += lostSteps * 6;
          if (statName === 'crit') val += lostSteps * 3;
        }
        if (hasEquipTrait(unit, 'vanguard_wall') && unit.rank <= 2 && statName === 'prot') val += 18;
        if (hasEquipTrait(unit, 'sniper_perch') && unit.rank >= 3) {
          if (statName === 'dmgPct') val += 22;
          if (statName === 'crit') val += 12;
        }
        if (hasEquipTrait(unit, 'dark_omen') && _torch <= 50) {
          if (statName === 'dmgPct') val += 32;
          if (statName === 'dodge') val += 14;
        }
        if (hasEquipTrait(unit, 'radiant_grace') && _torch >= 75 && statName === 'prot') val += 12;
        if (hasEquipTrait(unit, 'deaths_defiance') && (_hpPct <= 0.35 || unit.deathsDoor)) {
          if (statName === 'dmgPct') val += 45;
          if (statName === 'dodge') val += 25;
        }
      }
      if ((hasEquipImplicit(unit, 'imp_swift_stride') || hasEquipImplicit(unit, 'imp_cm_acc')) && state && (state.round || 1) <= 1 && statName === 'spd') {
        val += 2;
      }
      if (unit.eqBonus && Array.isArray(unit.eqBonus.classSetEffects) && unit.eqBonus.classSetEffects.length) {
        if (hasClassSetFx(unit, 'cls_whale_bastion') && (unit.guardingUid || unit.rank <= 2) && statName === 'prot') val += 16;
        if (hasClassSetFx(unit, 'cls_dragon_tyrant') && statName === 'dmgPct') val += 20;
        if (hasClassSetFx(unit, 'cls_claude_radiance') && _torch >= 75) { if (statName === 'dmgPct') val += 18; if (statName === 'crit') val += 10; }
        if (hasClassSetFx(unit, 'cls_gemini_prism')) { if (statName === 'dodge') val += 12; if (statName === 'spd') val += 2; }
        if (hasClassSetFx(unit, 'cls_vamp_crimson') && _torch <= 50) { if (statName === 'dmgPct') val += 24; if (statName === 'crit') val += 12; }
        if (hasClassSetFx(unit, 'cls_seed_bloom') && statName === 'reactDmgPct') val += 30;
        if (hasClassSetFx(unit, 'cls_conch_aria') && statName === 'dodge') val += 10;
        if (hasClassSetFx(unit, 'cls_kimi_crescent') && _torch <= 50) { if (statName === 'crit') val += 15; if (statName === 'dodge') val += 10; }
        if (hasClassSetFx(unit, 'cls_fox_darkness') && statName === 'crit') val += 12;
        if (hasClassSetFx(unit, 'cls_qwen_swarm') && unit.summons && unit.summons.length && statName === 'dmgPct') val += unit.summons.length * 10;
        if (hasClassSetFx(unit, 'cls_wenxin_porcelain') && statName === 'prot') val += 12;
        if (hasClassSetFx(unit, 'cls_mistral_duelist') && statName === 'crit') val += 12;
        if (hasClassSetFx(unit, 'cls_llama_chord') && statName === 'prot') val += 14;
        if (hasClassSetFx(unit, 'cls_longcat_hunt') && statName === 'dmgPct') val += 18;
        if (hasClassSetFx(unit, 'cls_mimo_finale') && statName === 'crit') val += 14;
      }
    }
    if (!Number.isFinite(val)) val = (statName === 'critDmg' ? 150 : 0);
    if (unit.side === 'hero') {
      if (statName === 'prot') return clamp(val, 0, 60);
      if (statName === 'crit' && val > 55) val = Math.round(55 + (val - 55) * 0.35);
      if (statName === 'crit') return clamp(val, -20, 85);
      if (statName === 'dmgPct' && val > 110) val = Math.round(110 + (val - 110) * 0.40);
      if (statName === 'dmgPct') return clamp(val, -60, 160);
      if (statName === 'dodge' && val > 45) val = Math.round(45 + (val - 45) * 0.35);
      if (statName === 'dodge') return clamp(val, 0, 70);
      if (statName === 'reactDmgPct' && val > 100) val = Math.round(100 + (val - 100) * 0.40);
      if (statName === 'reactDmgPct') return clamp(val, 0, 180);
      if (statName === 'spd' && val > 16) val = Math.round(16 + (val - 16) * 0.40);
      if (statName === 'spd') return clamp(val, 0, 22);
      if (statName === 'acc' && val > 35) val = Math.round(35 + (val - 35) * 0.45);
      if (statName === 'acc') return clamp(val, -40, 55);
      if (statName === 'stressResist' && val > 50) val = Math.round(50 + (val - 50) * 0.40);
      if (statName === 'stressResist') return clamp(val, -50, 75);
      if (statName === 'critDmg') return clamp(val, 110, 260);
      if (statName === 'armorPen') return clamp(val, 0, 65);
      if (statName === 'statusPotency') return clamp(val, 0, 120);
      if (statName === 'procRate') return clamp(val, 0, 45);
      if (statName === 'skillHaste') return clamp(val, 0, 40);
      if (statName === 'effectDurBonus') return clamp(Math.floor(val), 0, 4);
      if (statName === 'effectStackBonus') return clamp(Math.floor(val), 0, 3);
    }
    if (statName === 'prot') return clamp(val, 0, 75);
    if (statName === 'dodge') return clamp(val, 0, 90);
    if (statName === 'spd') return Math.max(0, val);
    return val;
  }

  function getResist(unit, resType, state) {
    if (!unit || typeof resType !== 'string') return 0;
    let val = (unit.res && Object.prototype.hasOwnProperty.call(unit.res, resType) && Number.isFinite(Number(unit.res[resType]))) ? Number(unit.res[resType]) : 0;
    const mods = Array.isArray(unit.mods) ? unit.mods : [];
    for (let i = 0; i < mods.length; i++) {
      if (mods[i] && (mods[i].stat === 'res_' + resType || mods[i].stat === 'res_all') && Number.isFinite(Number(mods[i].val))) {
        val += Number(mods[i].val);
      }
    }
    const _torchVal = (state && Number.isFinite(Number(state.torch))) ? Number(state.torch) : 75;
    if (unit.side === 'hero' && (hasEquipImplicit(unit, 'imp_heavy_bastion') || hasEquipImplicit(unit, 'imp_nf_armor') || (hasEquipImplicit(unit, 'imp_ac_armor') && _torchVal >= 75))) {
      val += Math.floor(Math.max(0, Number.isFinite(Number(unit.prot)) ? Number(unit.prot) : 0) / 10) * 6;
    }
    if (unit && unit.elements && unit.elements.void > 0) {
      val -= Math.round(10 * diminishingStackFactor(getElemStacks(unit, 'void')));
    }
    return clamp(val, 0, 200);
  }

  const BOSS_PHASE_TELEGRAPHS = {
    northern_frost: [
      { tier: 1, hpPct: 0.78, id: 'nf_t1', zh: '霜狱蓄力', en: 'Frost Prison Charge', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'nf_t2', zh: '诸神黄昏·终焉蓄能', en: 'Ragnarok · Final Charge', counterHint: '元素反应/眩晕/护卫可反制二阶段狂暴', counterHintEn: 'Counter Phase-2 fury with Reaction/Stun/Guard' }
    ],
    celtic_mists: [
      { tier: 1, hpPct: 0.78, id: 'cm_t1', zh: '魔眼聚能', en: 'Evil Eye Focus', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'cm_t2', zh: '巴罗尔灭世凝视', en: 'Balor Cataclysm Gaze', counterHint: '灼烧/感电元素反应破雾（额外破隐+易伤2回合）', counterHintEn: 'Break mist with Burn/Shock reaction (Reveal + 2T Vuln)', envAffix: { id: 'cm_mist_veil', zh: '凯尔特迷雾屏障', en: 'Celtic Mist Veil', stat: 'dodge', val: 12 }, breakElems: ['burn', 'shock'] }
    ],
    mediterranean_hades: [
      { tier: 1, hpPct: 0.78, id: 'mh_t1', zh: '冥雷蓄势', en: 'Stygian Bolt Charge', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'mh_t2', zh: '冥王神罚蓄力', en: 'Hades Divine Wrath', counterHint: '感电/破甲元素反应破盾（额外碎甲-14%+易伤2回合）', counterHintEn: 'Break aegis with Shock/Sunder reaction (-14% PROT + 2T Vuln)', envAffix: { id: 'mh_styx_aegis', zh: '冥河神罚结界', en: 'Styx Wrath Aegis', stat: 'prot', val: 10 }, breakElems: ['shock', 'sunder'] }
    ],
    ancient_cradle: [
      { tier: 1, hpPct: 0.78, id: 'ac_t1', zh: '业火轮蓄', en: 'Karmic Flame Wheel', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'ac_t2', zh: '红莲业火劫', en: 'Crimson Lotus Calamity', counterHint: '冻结/剧毒元素反应灭火（额外降攻-16%+全队回血8%）', counterHintEn: 'Quench with Freeze/Poison reaction (-16% DMG + 8% Party Heal)', envAffix: { id: 'ac_karmic_furnace', zh: '红莲业火阵', en: 'Karmic Furnace', stat: 'dmgPct', val: 14 }, breakElems: ['freeze', 'poison'] }
    ],
    yomi_hyakki: [
      { tier: 1, hpPct: 0.78, id: 'yh_t1', zh: '百鬼妖刀蓄力', en: 'Hyakki Demon Blade', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'yh_t2', zh: '八岐雷煞狂潮', en: 'Orochi Thunder Surge', counterHint: '灼烧/虚空元素反应驱煞（额外全队减压-12+破甲-12%）', counterHintEn: 'Purge with Burn/Void reaction (-12 Party Stress & -12% PROT)', envAffix: { id: 'yh_hyakki_miasma', zh: '百鬼妖煞领域', en: 'Hyakki Miasma Domain', stat: 'acc', val: 10 }, breakElems: ['burn', 'void'] }
    ],
    mesoamerica_eclipse: [
      { tier: 1, hpPct: 0.78, id: 'me_t1', zh: '血阳献祭蓄能', en: 'Blood Sun Sacrifice', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'me_t2', zh: '黑曜日蚀终焉', en: 'Obsidian Eclipse Finale', counterHint: '感电/流血元素反应复明（额外复光+18+易伤2回合）', counterHintEn: 'Restore light with Shock/Bleed reaction (+18 Torch + 2T Vuln)', envAffix: { id: 'me_eclipse_drain', zh: '黑曜日蚀吞光', en: 'Eclipse Light Drain', stat: 'crit', val: 8, torchDrain: 8 }, breakElems: ['shock', 'bleed'] }
    ],
    rlyeh_abyss: [
      { tier: 1, hpPct: 0.78, id: 'ra_t1', zh: '星门低语蓄力', en: 'Star Gate Whisper', counterHint: '眩晕/位移/标记或元素反应可反制打断', counterHintEn: 'Interrupt with Stun/Move/Mark or Elemental Reaction' },
      { tier: 2, hpPct: 0.48, id: 'ra_t2', zh: '旧日降临·深渊星门', en: 'Old Ones · Abyssal Gate', counterHint: '冻结/诅咒元素反应封门（额外减速-4+全队减压-10+易伤2回合）', counterHintEn: 'Seal gate with Freeze/Curse reaction (-4 SPD, -10 Party Stress, 2T Vuln)', envAffix: { id: 'ra_stargaze_whisper', zh: '旧日星门低语', en: 'Stargaze Whisper', stat: 'spd', val: 3 }, breakElems: ['freeze', 'curse'] }
    ]
  };

  function getBossTelegraphsForRegion(regionId) {
    return (typeof regionId === 'string' && Object.prototype.hasOwnProperty.call(BOSS_PHASE_TELEGRAPHS, regionId))
      ? BOSS_PHASE_TELEGRAPHS[regionId]
      : BOSS_PHASE_TELEGRAPHS.northern_frost;
  }

  function tryPartyCdReduce(state, actor, excludeSkillId) {
    if (!state || !actor || !actor.cooldowns) return false;
    const rd = state.round || 1;
    if (state._partyCdReduceRound !== rd) { state._partyCdReduceRound = rd; state._partyCdReduceCount = 0; }
    if (state._partyCdReduceCount >= 1) return false;
    const keys = Object.keys(actor.cooldowns).filter(k => k !== excludeSkillId && actor.cooldowns[k] > 0);
    if (!keys.length) return false;
    actor.cooldowns[keys[0]] -= 1;
    state._partyCdReduceCount += 1;
    return true;
  }

  function syncUnitMaxHp(unit) {
    if (!unit || typeof unit !== 'object') return 1;
    if (!Number.isFinite(Number(unit._baseMaxHp)) || unit._baseMaxHp <= 0) {
      unit._baseMaxHp = Math.max(1, Math.round(Number(unit.maxHp) || 40));
    }
    const newMaxHp = getStat(unit, 'maxHp', null);
    unit.maxHp = newMaxHp;
    if (Number.isFinite(Number(unit.hp)) && unit.hp > newMaxHp) {
      unit.hp = newMaxHp;
    }
    return newMaxHp;
  }

  function clearDeathsDoorIfHealed(state, unit) {
    if (!unit || !unit.deathsDoor || (unit.hp || 0) <= 0) return false;
    unit.deathsDoor = false;
    unit.deathsDoorRecoveries = (unit.deathsDoorRecoveries || 0) + 1;
    unit.deathsDoorAftermathCount = (unit.deathsDoorAftermathCount || 0) + 1;
    if (!Number.isFinite(Number(unit._baseMaxHp)) || unit._baseMaxHp <= 0) {
      unit._baseMaxHp = Math.max(1, Math.round(Number(unit.maxHp) || 40));
    }
    pushUniqueMod(unit, { stat: 'dmgPct', val: -15, dur: 99, label: '死门余悸', sourceKey: 'dd_aftermath:dmgPct', undispellable: true, persistBattle: true });
    pushUniqueMod(unit, { stat: 'spd', val: -2, dur: 99, label: '死门余悸', sourceKey: 'dd_aftermath:spd', undispellable: true, persistBattle: true });
    pushUniqueMod(unit, { stat: 'maxHpPct', val: -10, dur: 99, label: '死门余悸', sourceKey: 'dd_aftermath:maxHpPct', undispellable: true, persistBattle: true });
    syncUnitMaxHp(unit);
    if (state && state.stats) state.stats.deathsDoorRecoveries = (state.stats.deathsDoorRecoveries || 0) + 1;
    logEvent(state, _isCombatEn(state) ? `🩹 [Death's Door Recovery] ${_uName(unit, true)} pulled back from Death's Door (undispellable Aftermath until battle end: DMG -15% / SPD -2 / Max HP -10%)!` : `🩹 [死门生还] ${unit.zh_name} 脱离死门悬崖（附加至战终不可驱散死门余悸：伤-15%/速-2/最大生命-10%）！`);
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:heal', { u: unit, unitUid: unit.uid, fromDeathsDoor: true });
    }
    return true;
  }

  function applyHeal(state, unit, amount, opts) {
    if (!unit || unit.dead) return 0;
    const rawAmt = Number(amount) || 0;
    if (rawAmt <= 0) return 0;
    const grievMul = (unit.grievous > 0 && !(opts && opts.ignoreGrievous)) ? 0.55 : 1;
    const dailyHealMul = (state && state.dailySeed && state.dailySeed.mutator && state.dailySeed.mutator.id === 'blood_pact') ? 1.20 : 1;
    const _isEliteHealFatigue = Boolean(state && (state._encType === 'elite' || (Array.isArray(state.enemies) && state.enemies.some(u => u && !u.dead && u.tier === 'elite'))));
    const _healFatStart = _isEliteHealFatigue ? 8 : 12;
    if (state && state.round >= 18) return 0;
    const fatigueHealMul = (state && state.round >= _healFatStart) ? Math.max(0.15, 1 - (state.round - (_healFatStart - 1)) * (_isEliteHealFatigue ? 0.16 : 0.15)) : 1;
    const amt = Math.max(1, Math.round(rawAmt * grievMul * dailyHealMul * fatigueHealMul));
    const maxHp = Math.max(1, Number(unit.maxHp) || 40);
    const before = Number(unit.hp) || 0;
    const baseHp = (opts && opts.floorOne) ? Math.max(1, before) : before;
    unit.hp = Math.min(maxHp, baseHp + amt);
    const healed = Math.max(0, unit.hp - before);
    const overheal = Math.max(0, baseHp + amt - maxHp);
    if (!(opts && opts.skipDeathsDoor)) {
      clearDeathsDoorIfHealed(state, unit);
    }
    if (unit.side === 'hero' && !unit.dead && (healed > 0 || overheal > 0) && !(opts && opts.skipHealProc)) {
      dispatchSetProcs(state, 'on_heal', {
        unit,
        healed,
        overheal,
        rawAmt: amt,
        isCritHeal: Boolean(opts && opts.isCritHeal),
        isHot: Boolean(opts && opts.isHot),
        healer: (opts && opts.healer) || null
      });
    }
    return healed;
  }

  function hasSetProc(unit, procId) {
    return Boolean(unit && unit.side === 'hero' && unit.eqBonus && Array.isArray(unit.eqBonus.setProcs) && unit.eqBonus.setProcs.indexOf(procId) !== -1);
  }

  function dispatchSetProcs(state, hook, ctx) {
    if (!state) return { dmgMul: 1 };
    const depth = state._setProcDepth || 0;
    if (depth >= 3) return { dmgMul: 1 };
    const unit = ctx && ctx.unit;
    const res = { dmgMul: 1 };
    if (!unit || unit.side !== 'hero' || unit.dead) {
      return res;
    }
    if (typeof DDUniqueGearYomi !== 'undefined' && typeof DDUniqueGearYomi.dispatchUniqueGearMech === 'function') {
      const _ugYomi = DDUniqueGearYomi.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugYomi && typeof _ugYomi.dmgMul === 'number' && _ugYomi.dmgMul > 0) res.dmgMul *= _ugYomi.dmgMul;
    }
    if (typeof DDUniqueGearMed !== 'undefined' && typeof DDUniqueGearMed.dispatchUniqueGearMech === 'function') {
      const _ugMed = DDUniqueGearMed.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugMed && typeof _ugMed.dmgMul === 'number' && _ugMed.dmgMul > 0) res.dmgMul *= _ugMed.dmgMul;
    }
    if (typeof DDUniqueGearRlyeh !== 'undefined' && typeof DDUniqueGearRlyeh.dispatchUniqueGearMech === 'function') {
      const _ugRlyeh = DDUniqueGearRlyeh.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugRlyeh && typeof _ugRlyeh.dmgMul === 'number' && _ugRlyeh.dmgMul > 0) res.dmgMul *= _ugRlyeh.dmgMul;
    }
    if (typeof DDUniqueGearAc !== 'undefined' && typeof DDUniqueGearAc.dispatchUniqueGearMech === 'function') {
      const _ugAc = DDUniqueGearAc.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugAc && typeof _ugAc.dmgMul === 'number' && _ugAc.dmgMul > 0) res.dmgMul *= _ugAc.dmgMul;
    }
    if (typeof DDUniqueGearMe !== 'undefined' && typeof DDUniqueGearMe.dispatchUniqueGearMech === 'function') {
      const _ugMe = DDUniqueGearMe.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugMe && typeof _ugMe.dmgMul === 'number' && _ugMe.dmgMul > 0) res.dmgMul *= _ugMe.dmgMul;
    }
    if (typeof DDUniqueGearNf !== 'undefined' && typeof DDUniqueGearNf.dispatchUniqueGearMech === 'function') {
      const _ugNf = DDUniqueGearNf.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugNf && typeof _ugNf.dmgMul === 'number' && _ugNf.dmgMul > 0) res.dmgMul *= _ugNf.dmgMul;
    }
    if (typeof DDUniqueGearCm !== 'undefined' && typeof DDUniqueGearCm.dispatchUniqueGearMech === 'function') {
      const _ugCm = DDUniqueGearCm.dispatchUniqueGearMech(state, hook, ctx);
      if (_ugCm && typeof _ugCm.dmgMul === 'number' && _ugCm.dmgMul > 0) res.dmgMul *= _ugCm.dmgMul;
    }
    if (typeof DDRelicMechs !== 'undefined' && typeof DDRelicMechs.dispatchRelicMech === 'function') {
      const _rm = DDRelicMechs.dispatchRelicMech(state, hook, ctx);
      if (_rm && typeof _rm.dmgMul === 'number' && _rm.dmgMul > 0) res.dmgMul *= _rm.dmgMul;
    }
    if (typeof DDSetMechs !== 'undefined' && typeof DDSetMechs.dispatchRegionSetMech === 'function') {
      const _sm = DDSetMechs.dispatchRegionSetMech(state, hook, ctx);
      if (_sm && typeof _sm.dmgMul === 'number' && _sm.dmgMul > 0) res.dmgMul *= _sm.dmgMul;
    }
    if (typeof DDHeroEvoMatrix !== 'undefined' && typeof DDHeroEvoMatrix.dispatchHeroEvolution === 'function') {
      const _evoFired = DDHeroEvoMatrix.dispatchHeroEvolution(state, hook, ctx);
      if (_evoFired && typeof DDMechFeedbackBridge !== 'undefined' && typeof DDMechFeedbackBridge.emitMechTrigger === 'function') {
        const _ebKey = unit.evoBranch || 'branchA';
        DDMechFeedbackBridge.emitMechTrigger(state, { category: 'evo_branch', mechId: 'evo_' + (unit.id || 'hero') + '_' + _ebKey, name: (_evoFired.name || unit.zh_name || unit.name || unit.id || '英雄'), nameEn: ((DDHeroEvoMatrix && DDHeroEvoMatrix.EVO_EN_MAP && _evoFired.evoId && DDHeroEvoMatrix.EVO_EN_MAP[_evoFired.evoId] && DDHeroEvoMatrix.EVO_EN_MAP[_evoFired.evoId].nameEn) || _evoFired.nameEn || unit.en_name || unit.name || unit.id || 'Hero'), hook, actorUid: unit.uid });
      }
    }
    if (typeof DDMechFeedbackBridge !== 'undefined' && typeof DDMechFeedbackBridge.emitMechTrigger === 'function' && res.dmgMul !== 1) {
      DDMechFeedbackBridge.emitMechTrigger(state, { category: 'gear', mechId: 'mech_' + (unit.id || 'hero') + '_' + hook, name: (unit.zh_name || unit.id || '英雄') + '·独有机制', hook, actorUid: unit.uid });
    }
    if (!unit.eqBonus || !Array.isArray(unit.eqBonus.setProcs) || !unit.eqBonus.setProcs.length) {
      return res;
    }
    const target = ctx && ctx.target;
    const attacker = ctx && ctx.attacker;
    const round = state.round || 1;
    if (!unit._setProcIcd) unit._setProcIcd = Object.create(null);
    if (!state._setProcActive) state._setProcActive = new Set();
    const activeKeysThisFrame = [];
    const canFire = (pid) => {
      if (!hasSetProc(unit, pid)) return false;
      const reKey = `${unit.uid}:${hook}:${pid}`;
      if (state._setProcActive.has(reKey)) return false;
      const icdKey = pid + ':' + round;
      if (unit._setProcIcd[icdKey]) return false;
      unit._setProcIcd[icdKey] = true;
      state._setProcActive.add(reKey);
      activeKeysThisFrame.push(reKey);
      if (state.stats) state.stats.setProcTriggers = (state.stats.setProcTriggers || 0) + 1;
      return true;
    };
    state._setProcDepth = depth + 1;
    try {
      if (hook === 'on_turn_start') {
        if (unit.hp > 0 && unit.hp < (unit.maxHp || 40) && canFire('proc_cm_druid')) {
          applyHeal(state, unit, 2);
        }
        if (canFire('proc_mh_duat')) {
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 3);
        }
        if ((unit.stress || 0) > 0 && canFire('proc_me_jade')) {
          applyStress(state, unit, -2, '羽蛇净心');
        }
      } else if (hook === 'on_attack_pre') {
        if (target && !target.isCorpse) {
          if (((target.elements && target.elements.curse > 0) || (target.marked || 0) > 0) && canFire('proc_cm_balor')) {
            res.dmgMul *= 1.08;
          }
          if ((target.marked || 0) > 0 && canFire('proc_mh_styx')) {
            res.dmgMul *= 1.10;
          }
          if ((state.torch != null ? state.torch : 100) <= 50 && canFire('proc_me_mirror')) {
            res.dmgMul *= 1.10;
          }
          if ((((target.elements && target.elements.curse > 0) || (Array.isArray(target.mods) && target.mods.some(m => m && m.val < 0)))) && canFire('proc_ra_hastur')) {
            res.dmgMul *= 1.08;
          }
        }
      } else if (hook === 'on_hit') {
        if (target && !target.isCorpse) {
          if (target.elements && target.elements.freeze > 0 && canFire('proc_nf_ragnarok')) {
            unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 3);
          }
          if ((ctx.isCrit || (target.dots && target.dots.some(d => d.type === 'bleed')) || (target.elements && target.elements.bleed > 0)) && canFire('proc_cm_unseelie')) {
            pushUniqueMod(unit, { stat: 'dodge', val: 5, dur: 1, label: '妖精影步', sourceKey: 'setproc:unseelie:dodge' });
          }
          if (!target.dead && ((target.dots && target.dots.some(d => d.type === 'burn')) || (target.elements && target.elements.burn > 0)) && canFire('proc_ac_asura')) {
            applyDamage(state, target, 3, { killer: unit, armorPierce: true, sourceLabel: '阿修罗业火' });
          }
          if (!target.dead && ((target.dots && target.dots.some(d => d.type === 'blight' || d.type === 'poison')) || (target.elements && target.elements.poison > 0)) && canFire('proc_ac_naga')) {
            pushUniqueMod(target, { stat: 'acc', val: -5, dur: 1, label: '毒莲迷雾', sourceKey: 'setproc:naga:acc' });
          }
          if (((target.dots && target.dots.some(d => d.type === 'bleed')) || (target.elements && target.elements.bleed > 0)) && canFire('proc_me_bloodsun')) {
            applyHeal(state, unit, 3);
          }
        }
      } else if (hook === 'on_hurt') {
        if (canFire('proc_mh_olympus')) {
          pushUniqueMod(unit, { stat: 'prot', val: 4, dur: 1, label: '奥林匹斯神甲', sourceKey: 'setproc:olympus:prot' });
          const _curR = state.round || 1;
          if (unit.hp <= Math.ceil((unit.maxHp || 30) * 0.60) && (!unit._olympusRiposteCd || _curR >= unit._olympusRiposteCd)) {
            if (!unit.riposte || (unit.riposte.dur || 0) < 1) unit.riposte = { dur: 1, dmgMod: 0.45, acc: 80 };
            unit._olympusRiposteCd = _curR + 2;
          }
        }
        if (attacker && !attacker.dead && canFire('proc_yh_kitsune')) {
          pushUniqueMod(attacker, { stat: 'acc', val: -5, dur: 1, label: '九尾幻惑', sourceKey: 'setproc:kitsune:acc' });
        }
        if (canFire('proc_ra_yog')) {
          applyStress(state, unit, -3, '时空护佑');
          unit.shield = Math.min(Math.round((unit.maxHp || 50) * 0.6), (unit.shield || 0) + 2);
        }
      } else if (hook === 'on_kill') {
        if (canFire('proc_nf_blackwood')) {
          applyHeal(state, unit, 4);
          applyStress(state, unit, -2, '黑森噬魂');
        }
        if (canFire('proc_yh_orochi')) {
          pushUniqueMod(unit, { stat: 'crit', val: 6, dur: 2, label: '八岐斩意', sourceKey: 'setproc:orochi:crit' });
        }
      } else if (hook === 'on_reaction') {
        if (canFire('proc_nf_rune')) {
          pushUniqueMod(unit, { stat: 'spd', val: 1, dur: 2, label: '卢恩迅流', sourceKey: 'setproc:rune:spd' });
        }
        if (canFire('proc_ac_babylon')) {
          const _party = Array.isArray(state.heroes) ? state.heroes : [unit];
          for (let _bi = 0; _bi < _party.length; _bi++) {
            if (_party[_bi] && !_party[_bi].dead) applyStress(state, _party[_bi], -3, '巴比伦天启');
          }
        }
        if (canFire('proc_yh_raijin')) {
          pushUniqueMod(unit, { stat: 'dmgPct', val: 6, dur: 2, label: '雷神天鼓', sourceKey: 'setproc:raijin:dmg' });
        }
        if (target && !target.dead && canFire('proc_ra_cthulhu')) {
          target.vulnerable = Math.max(target.vulnerable || 0, 2);
        }
      }
    } finally {
      for (let _ki = 0; _ki < activeKeysThisFrame.length; _ki++) state._setProcActive.delete(activeKeysThisFrame[_ki]);
      state._setProcDepth = Math.max(0, (state._setProcDepth || 1) - 1);
    }
    return res;
  }

  function evaluateBossChargeCounterplay(state, actor, target, skill) {
    if (!target || target.dead || target.isCorpse || target.tier !== 'boss' || !target.bossChargeArmed) {
      return { interrupted: false, breakDmg: 0 };
    }
    const effs = (skill && Array.isArray(skill.effects)) ? skill.effects : [];
    const hasCounter = effs.some((ef) => ef && (ef.type === 'stun' || ef.type === 'mark'));
    if (!hasCounter) return { interrupted: false, breakDmg: 0 };
    target.bossChargeArmed = false;
    const breakDmg = Math.max(8, Math.round((target.maxHp || 100) * 0.12));
    applyDamage(state, target, breakDmg, { killer: actor, armorPierce: true, sourceLabel: '高危蓄力打断反噬' });
    pushUniqueMod(target, { stat: 'prot', val: -20, dur: 2, label: '蓄力破防易伤', sourceKey: 'bossChargeBreak:prot' });
    if (state && state.stats) state.stats.bossChargesInterrupted = (state.stats.bossChargesInterrupted || 0) + 1;
    logEvent(state, _isCombatEn(state) ? `⚡ [Interrupt!] ${actor ? _uName(actor, true) : 'Hero'} interrupted ${_uName(target, true)}'s high-threat charge for ${breakDmg} armor-piercing backlash & 2T Vulnerable!` : `⚡ [手操打断成功] ${actor ? actor.zh_name : '英雄'} 打断 ${target.zh_name} 的高危蓄力，造成 ${breakDmg} 穿甲反噬并施加 2 回合易伤！`);
    return { interrupted: true, breakDmg };
  }

  function tryCounterBossTelegraph(state, target, reasonZh, opts) {
    if (!target || target.tier !== 'boss' || !target.bossTelegraph) return false;
    const tg = target.bossTelegraph;
    const regId = tg.regionId || target.region || (state && state.region && state.region.id) || 'northern_frost';
    const envAffix = tg.envAffix || null;
    const breakElems = Array.isArray(tg.breakElems) ? tg.breakElems : [];
    const rxElems = (opts && Array.isArray(opts.rxElems))
      ? opts.rxElems
      : Object.keys(target.elements || {}).filter(ek => (target.elements[ek] || 0) > 0);
    const rxWindowMatched = breakElems.length > 0 && breakElems.some(be => rxElems.indexOf(be) >= 0);
    target.bossTelegraph = null;
    target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲' && !(m.sourceKey && String(m.sourceKey).indexOf('boss_env_affix:') === 0));
    target.mods.push({ stat: 'prot', val: -10, dur: 2, label: '反制破甲' });
    target.mods.push({ stat: 'dodge', val: -10, dur: 1, label: '破绽暴露' });
    if (regId === 'northern_frost') target.vulnerable = Math.max(target.vulnerable || 0, 2);
    let regionBonusZh = '';
    if (rxWindowMatched) {
      if (regId === 'celtic_mists') {
        target.stealth = 0;
        target.mods.push({ stat: 'dodge', val: -14, dur: 2, label: '破雾暴露' });
        target.vulnerable = Math.max(target.vulnerable || 0, 2);
        regionBonusZh = '【破雾窗口】破隐+闪避-14+易伤2回合';
      } else if (regId === 'mediterranean_hades') {
        target.mods.push({ stat: 'prot', val: -14, dur: 2, label: '冥盾碎裂' });
        target.vulnerable = Math.max(target.vulnerable || 0, 2);
        regionBonusZh = '【破盾窗口】额外碎甲-14%+易伤2回合';
      } else if (regId === 'ancient_cradle') {
        target.mods.push({ stat: 'dmgPct', val: -16, dur: 2, label: '业火熄灭' });
        if (state && Array.isArray(state.heroes)) {
          for (let _ai = 0; _ai < state.heroes.length; _ai++) {
            const _ah = state.heroes[_ai];
            if (_ah && !_ah.dead) applyHeal(state, _ah, Math.max(2, Math.round((_ah.maxHp || 40) * 0.08)), '灭火回春');
          }
        }
        regionBonusZh = '【灭火窗口】降攻-16%+全队回血8%';
      } else if (regId === 'yomi_hyakki') {
        target.mods.push({ stat: 'prot', val: -12, dur: 2, label: '妖煞驱散' });
        if (state && Array.isArray(state.heroes)) {
          for (let _yi = 0; _yi < state.heroes.length; _yi++) {
            if (state.heroes[_yi] && !state.heroes[_yi].dead) state.heroes[_yi].stress = Math.max(0, (state.heroes[_yi].stress || 0) - 12);
          }
        }
        regionBonusZh = '【驱煞窗口】全队额外减压-12+破甲-12%';
      } else if (regId === 'mesoamerica_eclipse') {
        if (state) state.torch = Math.min(100, (Number(state.torch) || 0) + 18);
        target.vulnerable = Math.max(target.vulnerable || 0, 2);
        regionBonusZh = '【复明窗口】火把+18+易伤2回合';
      } else if (regId === 'rlyeh_abyss') {
        target.mods.push({ stat: 'spd', val: -4, dur: 2, label: '星门封印' });
        target.vulnerable = Math.max(target.vulnerable || 0, 2);
        if (state && Array.isArray(state.heroes)) {
          for (let _ri = 0; _ri < state.heroes.length; _ri++) {
            if (state.heroes[_ri] && !state.heroes[_ri].dead) state.heroes[_ri].stress = Math.max(0, (state.heroes[_ri].stress || 0) - 10);
          }
        }
        regionBonusZh = '【封门窗口】减速-4+全队减压-10+易伤2回合';
      }
    }
    if (state && Array.isArray(state.heroes)) {
      for (let _hi = 0; _hi < state.heroes.length; _hi++) {
        if (!state.heroes[_hi].dead) state.heroes[_hi].stress = Math.max(0, (state.heroes[_hi].stress || 0) - 6);
      }
    }
    if (state && state.stats) {
      state.stats.bossTelegraphsCountered = (state.stats.bossTelegraphsCountered || 0) + 1;
      if (rxWindowMatched) state.stats.bossEnvBreaks = (state.stats.bossEnvBreaks || 0) + 1;
    }
    if (state && global && global.DDRetention && typeof global.DDRetention.onResonanceTrigger === 'function') global.DDRetention.onResonanceTrigger(state, null, 0, reasonZh);
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:boss_telegraph_broken', {
        targetUid: target.uid, targetName: target.zh_name,
        telegraphId: tg.id, telegraphZh: tg.zh, reasonZh: reasonZh,
        regionId: regId, envAffixId: envAffix ? envAffix.id : null,
        rxWindowMatched: rxWindowMatched,
        round: state ? state.round : 0, u: target
      });
    }
    logEvent(state, _isCombatEn(state) ? `⚡ [Phase Countered] Interrupted ${_uName(target, true)}'s [${tg.en || tg.zh}] (PROT -10% / DODGE -10, party -6 Stress)!` : `⚡ [阶段反制成功] ${reasonZh}打断了 ${target.zh_name} 的【${tg.zh}】，护甲 -10% / 闪避 -10！全队减压 -6！${regionBonusZh ? ' ' + regionBonusZh + '！' : ''}`);
    return true;
  }

  function instantiateMonster(template, diffObj, uid) {
    const _bossHpScale = (template.tier === 'boss' && diffObj.id === 'champion') ? 0.91 : 1.0;
    const hp = Math.max(8, Math.round(template.stats.hp * diffObj.hpMul * _bossHpScale));
    const res = {};
    for (const k in template.res) {
      const _rawRes = (Number(template.res[k]) || 0) + (Number(diffObj.resAdd) || 0);
      const _isCtrl = (k === 'stun' || k === 'move');
      const _knee = _isCtrl ? 88 : 85;
      const _cap = template.tier === 'boss' ? (_isCtrl ? 96 : 93) : (_isCtrl ? 88 : 85);
      const _slope = _isCtrl ? 0.16 : 0.25;
      const _soft = _rawRes > _knee ? (_knee + (_rawRes - _knee) * _slope) : _rawRes;
      res[k] = Math.min(_cap, Math.max(0, Math.round(_soft)));
    }
    return {
      uid,
      id: template.id,
      zh_name: template.zh_name,
      en_name: template.en_name,
      side: 'enemy',
      faction: template.faction,
      region: template.region,
      tier: template.tier,
      archetype: template.archetype,
      size: template.size || 1,
      rank: 1,
      prefRanks: template.prefRanks ? template.prefRanks.slice() : [1, 2],
      actionsPerTurn: (template.tier === 'boss' && (diffObj.id === 'champion' || diffObj.id === 'darkest')) ? Math.max(template.actionsPerTurn || 1, 2) : (template.actionsPerTurn || 1),
      leavesCorpse: !!template.leavesCorpse,
      tags: template.tags ? template.tags.slice() : [],
      sprite: template.sprite,
      maxHp: hp,
      hp,
      dodge: template.stats.dodge + diffObj.dodgeAdd,
      prot: clamp(template.stats.prot + diffObj.protAdd, 0, 75),
      spd: template.stats.spd + (typeof diffObj.spdAdd === 'number' ? diffObj.spdAdd : (diffObj.id === 'darkest' ? 7 : (diffObj.id === 'champion' ? 4 : (diffObj.id === 'veteran' ? 2 : 0)))),
      accMod: diffObj.accAdd,
      dmgPct: Math.round((((diffObj.id !== 'apprentice' && template.tier !== 'boss' && (diffObj._eliteDmgScale || diffObj._normalDmgScale)) ? (1 + (diffObj.dmgMul - 1) * (template.tier === 'elite' ? (diffObj._eliteDmgScale || 1) : (diffObj._normalDmgScale || 1))) : ((template.tier === 'boss' && diffObj.id === 'champion') ? (1 + (diffObj.dmgMul - 1) * 0.86) : ((template.tier === 'boss' && diffObj.id === 'darkest') ? (1 + (diffObj.dmgMul - 1) * 0.92) : diffObj.dmgMul))) - 1) * 100) + ((template.stats && template.stats.dmgPct) || 0),
      critMod: diffObj.id === 'darkest' ? 10 : (diffObj.id === 'champion' ? 6 : 0),
      res,
      skills: template.skills,
      passive: template.passive || null,
      phase: 1,
      bossTelegraph: null,
      bossTelegraphFired: { t1: false, t2: false },
      cooldowns: Object.create(null),
      dots: [],
      elements: Object.create(null),
      mods: [],
      stunned: false,
      charmed: 0,
      marked: 0,
      stealth: template.stealth ? Math.max(0, Number(template.stealth) || 0) : 0,
      riposte: null,
      guardingUid: null,
      guardedByUid: null,
      isCorpse: false,
      level: diffObj.id === 'darkest' ? 6 : (diffObj.id === 'champion' ? 5 : (diffObj.id === 'veteran' ? 3 : 1)),
      affixes: [],
      platedStacks: 0,
      breakShieldMax: (template.tier === 'boss' ? 3 : (template.tier === 'elite' ? 2 : 0)),
      breakShield: (template.tier === 'boss' ? 3 : (template.tier === 'elite' ? 2 : 0)),
      isBroken: false,
      breakVuln: 0,
      nextIntent: null,
      corpseTurns: 0,
      dead: false,
    };
  }

  function instantiateHero(heroCfg, uid, computeEquipmentBonusesFn) {
    const baseStats = heroCfg.stats || heroCfg;
    const eqBonus = (heroCfg.equipment && computeEquipmentBonusesFn)
      ? computeEquipmentBonusesFn(heroCfg.equipment, heroCfg.enhanceMap || null)
      : { maxHp: 0, dmgPct: 0, crit: 0, acc: 0, dodge: 0, prot: 0, spd: 0, reactDmgPct: 0, stressResist: 0, goldBonus: 0, lifesteal: 0, deathblowResist: 0, lowLightDmg: 0, healPct: 0, virtueBonus: 0, res_stun: 0, res_blight: 0, res_bleed: 0, res_burn: 0, res_debuff: 0, res_move: 0, armorPierce: false, onHitElems: [], setProcs: [], activeSets: [] };
    const resolveLv = clamp(typeof heroCfg.level === 'number' ? heroCfg.level : 0, 0, 6);
    const tonicRes = heroCfg.tonicResBonus || 0;
    const baseRes = Object.assign({ stun: 35, blight: 35, bleed: 35, burn: 35, debuff: 35, move: 35 }, heroCfg.res || {});
    const fullRes = {
      stun: clamp((baseRes.stun || 35) + resolveLv * 10 + (eqBonus.res_stun || 0) + tonicRes, 5, 160),
      blight: clamp((baseRes.blight || 35) + resolveLv * 10 + (eqBonus.res_blight || 0) + tonicRes, 5, 160),
      bleed: clamp((baseRes.bleed || 35) + resolveLv * 10 + (eqBonus.res_bleed || 0) + tonicRes, 5, 160),
      burn: clamp((baseRes.burn || 35) + resolveLv * 10 + (eqBonus.res_burn || 0) + tonicRes, 5, 160),
      debuff: clamp((baseRes.debuff || 35) + resolveLv * 10 + (eqBonus.res_debuff || 0) + tonicRes, 5, 160),
      move: clamp((baseRes.move || 35) + resolveLv * 10 + (eqBonus.res_move || 0) + tonicRes, 5, 160),
    };

    const progMods = (global && global.DDSystems && global.DDSystems.computeHeroProgressionMods)
      ? global.DDSystems.computeHeroProgressionMods(heroCfg)
      : {};
    const evoKit = (global && global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit)
      ? global.DDSkillEvolution.resolveHeroKit(heroCfg)
      : null;
    const evoMods = (evoKit && evoKit.mods) ? evoKit.mods : {};
    const baseHpSum = (baseStats.maxHp || 40) + (eqBonus.maxHp || 0) + (evoMods.maxHp || 0);
    const rawMaxHp = Math.max(12, Math.round(baseHpSum * (1 + ((progMods.maxHpPct || 0) + (evoMods.maxHpPct || 0)) / 100)));
    const maxHp = heroCfg.injured ? Math.max(12, Math.round(rawMaxHp * 0.75)) : rawMaxHp;
    fullRes.bleed = clamp(fullRes.bleed + (progMods.res_bleed || 0) + (evoMods.res_bleed || 0), 5, 160);
    fullRes.blight = clamp(fullRes.blight + (progMods.res_blight || 0) + (evoMods.res_blight || 0), 5, 160);
    fullRes.burn = clamp((fullRes.burn || 40) + (progMods.res_burn || 0) + (evoMods.res_burn || 0), 5, 160);
    if (evoMods.onHitElem && eqBonus.onHitElems && !eqBonus.onHitElems.includes(evoMods.onHitElem)) {
      eqBonus.onHitElems.push(evoMods.onHitElem);
    }
    if (evoMods.riposteBonus) eqBonus.riposteBonus = (eqBonus.riposteBonus || 0) + evoMods.riposteBonus;
    if (evoMods.bonusVsMarked) eqBonus.bonusVsMarked = (eqBonus.bonusVsMarked || 0) + evoMods.bonusVsMarked;
    if (evoMods.lifesteal) eqBonus.lifesteal = (eqBonus.lifesteal || 0) + evoMods.lifesteal;
    if (evoMods.armorPierce || progMods.armorPierce) {
      const _eqApV = eqBonus.armorPierce === true ? 0.35 : Number(eqBonus.armorPierce || 0);
      const _evApV = evoMods.armorPierce === true ? 0.35 : Number(evoMods.armorPierce || 0);
      const _pmApV = Number(progMods.armorPierce || 0);
      eqBonus.armorPierce = Math.min(0.65, Math.max(0, Math.max(_eqApV, _evApV) + Math.max(0, _pmApV)));
    } else if (typeof eqBonus.armorPierce === 'number') {
      eqBonus.armorPierce = Math.min(0.65, Math.max(0, eqBonus.armorPierce));
    }
    return {
      uid,
      id: heroCfg.id || uid,
      zh_name: heroCfg.zh_name || heroCfg.name || '英雄',
      en_name: heroCfg.en_name || '',
      classZh: heroCfg.classZh || heroCfg.role || '冒险者',
      classEn: heroCfg.classEn || '',
      variantZh: heroCfg.variantZh || '标准形态',
      isDegraded: !!heroCfg.isDegraded,
      fixedPassive: heroCfg.fixedPassive || null,
      evoBranch: heroCfg.evoBranch || null,
      side: 'hero',
      size: 1,
      rank: heroCfg.rank || 1,
      actionsPerTurn: 1,
      sprite: heroCfg.sprite || '',
      maxHp,
      hp: heroCfg.hp != null ? Math.min(maxHp, heroCfg.hp) : maxHp,
      stress: heroCfg.stress || 0,
      maxStress: 200,
      rosterUid: heroCfg.uid || uid,
      level: resolveLv,
      heroPath: (global && global.DDSystems && global.DDSystems.resolveHeroPath)
        ? global.DDSystems.resolveHeroPath(heroCfg.id || '', heroCfg.heroPath || 'wanderer').id
        : (heroCfg.heroPath || 'wanderer'),
      progMods,
      pathSigBonusCharge: (progMods.sigHook && progMods.sigHook.type === 'burst_charge') ? Math.max(0, Math.min(1, Number(progMods.sigHook.delta || 1))) : 0,
      deathblowResist: clamp(Math.min(72, baseStats.deathblowResist || 67) + Math.min(6, Number(heroCfg.level || 0)) + (eqBonus.deathblowResist || 0) + (progMods.deathblowResist || 0) + (evoMods.deathblowResist || 0), 35, 85),
      virtueBonus: (eqBonus.virtueBonus || 0) + (progMods.virtueBonus || 0) + (evoMods.virtueBonus || 0),
      deathsDoor: false,
      deathDoorGraceUsed: false,
      deathCause: null,
      deathblowImmunity: 0,
      resolveState: heroCfg.resolveState ? Object.assign({}, heroCfg.resolveState) : null,
      dodge: (baseStats.dodge || 14) + (eqBonus.dodge || 0) + (progMods.dodge || 0) + (evoMods.dodge || 0),
      prot: clamp((baseStats.prot || 5) + (eqBonus.prot || 0) + (progMods.prot || 0) + (evoMods.prot || 0), 0, 60),
      spd: (baseStats.spd || 6) + (eqBonus.spd || 0) + (progMods.spd || 0) + (evoMods.spd || 0),
      accMod: (baseStats.accMod || 0) + (eqBonus.acc || 0) + (progMods.acc || 0) + (evoMods.acc || 0),
      dmgPct: (baseStats.dmgPct || 0) + (eqBonus.dmgPct || 0) + (progMods.dmgPct || 0) + (evoMods.dmgPct || 0),
      critMod: (baseStats.critMod || 0) + (eqBonus.crit || 0) + (progMods.crit || 0) + (evoMods.crit || 0),
      reactDmgPct: (baseStats.reactDmgPct || 0) + (eqBonus.reactDmgPct || 0) + (progMods.reactDmgPct || 0) + (evoMods.reactDmgPct || 0),
      critDmg: (baseStats.critDmg || 150) + (eqBonus.critDmg || 0) + (evoMods.critDmg || 0),
      armorPen: (baseStats.armorPen || 0) + (eqBonus.armorPen || 0) + (evoMods.armorPen || 0),
      statusPotency: (baseStats.statusPotency || 0) + (eqBonus.statusPotency || 0) + (evoMods.statusPotency || 0),
      procRate: (baseStats.procRate || 0) + (eqBonus.procRate || 0) + (evoMods.procRate || 0),
      skillHaste: (baseStats.skillHaste || 0) + (eqBonus.skillHaste || 0) + (evoMods.skillHaste || 0),
      effectDurBonus: (baseStats.effectDurBonus || 0) + (eqBonus.effectDurBonus || 0) + (evoMods.effectDurBonus || 0),
      effectStackBonus: (baseStats.effectStackBonus || 0) + (eqBonus.effectStackBonus || 0) + (evoMods.effectStackBonus || 0),
      hots: [],
      sots: [],
      executeBonus: (eqBonus.executeBonus || 0) + (evoMods.executeBonus || 0),
      stressResist: (eqBonus.stressResist || 0) + (progMods.stressResist || 0) + (evoMods.stressResist || 0),
      stressTakenPct: (eqBonus.stressTakenPct || 0) + (evoMods.stressTakenPct || 0),
      healPctBonus: (eqBonus.healPct || 0) + (progMods.healPct || 0) + (evoMods.healPct || 0),
      goldBonusPct: (eqBonus.goldBonus || 0) + (progMods.goldBonus || 0) + (evoMods.goldBonus || 0),
      equipment: heroCfg.equipment ? Object.assign({}, heroCfg.equipment) : {},
      enhanceMap: heroCfg.enhanceMap ? Object.assign({}, heroCfg.enhanceMap) : {},
      eqBonus,
      res: fullRes,
      skills: (evoKit && evoKit.skills && evoKit.skills.length) ? evoKit.skills : (heroCfg.skills || []),
      skillUseCounts: Object.assign({}, heroCfg.skillUseCounts || {}),
      skillEvolution: heroCfg.skillEvolution ? Object.assign({}, heroCfg.skillEvolution) : { stage: 0, s1Idx: null, s2Idx: null },
      evoDoctrineId: (evoKit && evoKit.spec && evoKit.spec.doctrineId) || null,
      evoStage: (evoKit && evoKit.stage) || 0,
      evoCatalystIdx: (evoKit && evoKit.spec && evoKit.spec.s2CatalystIdx != null) ? evoKit.spec.s2CatalystIdx : null,
      evoOvercharge: 0,
      evoActionCount: 0,
      evoImmortalUsed: false,
      evoMods,
      evoPassive: evoKit ? evoKit.passive : null,
      evoStyleSpec: evoKit ? evoKit.spec : null,
      cooldowns: Object.create(null),
      dots: [],
      elements: Object.create(null),
      mods: [],
      summons: [], // Qwen summons: [{ power, elem, dur }]
      tidePool: 0,
      tideWaveMit: 0,
      tempShield: 0,
      conchBeat: 'harmony', lastConchSkillId: null, mistDeflect: 0,
      dragonHeat: 0,
      sunlitVow: 0,
      twinPhase: 'day',
      bloodChalices: 0,
      chaliceCheatDeathReady: false,
      cloneEcho: null, // Gemini clone: { dur, ratio }
      stunned: false,
      charmed: 0,
      marked: 0,
      stealth: 0,
      riposte: null,
      guardingUid: null,
      guardedByUid: null,
      isCorpse: false,
      dead: false,
    };
  }

  function createTestParty() {
    // Uses global DD_HEROES if loaded, else fallback
    if (global && global.DD_HEROES && global.recruitHeroInstance) {
      const ids = ['gpt_dragon', 'mistral_baguette', 'claude_flame', 'minimax_conch'];
      return ids.map((id, idx) => {
        const inst = global.recruitHeroInstance(id, () => 0.99); // force non-degraded for baseline test
        inst.rank = idx + 1;
        return inst;
      });
    }
    return [
      { id: 'test_vanguard', zh_name: '测试前排', rank: 1, stats: { maxHp: 56, dodge: 10, prot: 18, spd: 5 }, skills: [{ id: 't1', name: '重斩', type: 'melee', fromRanks: [1, 2], targetRanks: [1, 2], targetScope: 'single', acc: 92, dmgMin: 9, dmgMax: 15, crit: 10, stress: 0, effects: [] }] },
      { id: 'test_dps', zh_name: '测试输出', rank: 2, stats: { maxHp: 44, dodge: 18, prot: 5, spd: 8 }, skills: [{ id: 't2', name: '狙击', type: 'ranged', fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'single', acc: 94, dmgMin: 9, dmgMax: 14, crit: 14, stress: 0, effects: [] }] },
      { id: 'test_ctrl', zh_name: '测试控场', rank: 3, stats: { maxHp: 38, dodge: 15, prot: 5, spd: 9 }, skills: [{ id: 't3', name: '剧毒', type: 'ranged', fromRanks: [2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'single', acc: 95, dmgMin: 5, dmgMax: 9, crit: 8, stress: 0, effects: [{ type: 'blight', dmg: 4, dur: 3, chance: 120 }] }] },
      { id: 'test_heal', zh_name: '测试辅助', rank: 4, stats: { maxHp: 42, dodge: 12, prot: 8, spd: 6 }, skills: [{ id: 't4', name: '治疗', type: 'heal', fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'ally', acc: 100, dmgMin: 0, dmgMax: 0, crit: 0, stress: 0, effects: [{ type: 'heal', min: 9, max: 14 }] }] },
    ];
  }

  function generateRegionEncounter(opts) {
    const { regionId, encounterType = 'normal', bossId = null, monstersByRegion, monsterById, rng = Math.random } = opts;
    const pool = monstersByRegion[regionId] || [];
    const normals = pool.filter((m) => m.tier === 'normal');
    const elites = pool.filter((m) => m.tier === 'elite');
    const bosses = pool.filter((m) => m.tier === 'boss');
    const pickFrom = (arr) => arr[Math.floor(rng() * arr.length)];
    const picked = [];
    let slotsLeft = 4;

    if (encounterType === 'boss') {
      const boss = (bossId && monsterById[bossId]) ? monsterById[bossId] : pickFrom(bosses);
      if (boss) { picked.push(boss); slotsLeft -= boss.size || 2; }
      const size1 = normals.filter((m) => (m.size || 1) === 1);
      while (slotsLeft > 0 && size1.length) { picked.push(pickFrom(size1)); slotsLeft--; }
    } else if (encounterType === 'elite') {
      const ec = rng() < 0.45 ? 2 : 1;
      for (let i = 0; i < ec && slotsLeft > 0; i++) {
        const cands = elites.filter((m) => (m.size || 1) <= slotsLeft);
        if (!cands.length) break;
        const e = pickFrom(cands);
        picked.push(e);
        slotsLeft -= e.size || 1;
      }
      const size1 = normals.filter((m) => (m.size || 1) === 1);
      while (slotsLeft > 0 && size1.length) { picked.push(pickFrom(size1)); slotsLeft--; }
    } else {
      const front = normals.filter((m) => m.prefRanks && m.prefRanks[0] <= 2 && (m.size || 1) <= 2);
      const back = normals.filter((m) => m.prefRanks && m.prefRanks[m.prefRanks.length - 1] >= 3 && (m.size || 1) === 1);
      if (front.length) { const f1 = pickFrom(front); picked.push(f1); slotsLeft -= f1.size || 1; }
      if (slotsLeft >= 2 && front.length) {
        const f2c = front.filter((m) => (m.size || 1) === 1);
        if (f2c.length) { picked.push(pickFrom(f2c)); slotsLeft--; }
      }
      while (slotsLeft > 0) {
        const src = back.length ? back : normals.filter((m) => (m.size || 1) === 1);
        if (!src.length) break;
        picked.push(pickFrom(src));
        slotsLeft--;
      }
    }

    picked.sort((a, b) => {
      const avgA = a.tier === 'boss' ? 1.5 : (a.prefRanks.reduce((x, y) => x + y, 0) / a.prefRanks.length);
      const avgB = b.tier === 'boss' ? 1.5 : (b.prefRanks.reduce((x, y) => x + y, 0) / b.prefRanks.length);
      return avgA - avgB;
    });
    return picked;
  }

  function computeTimeWeekEscalation(opts) {
    opts = opts || {};
    const weekOn = opts.weekScalingEnabled !== false;
    const rtOn = opts.realtimeWeeklyEnabled !== false;
    const gameWeek = Math.max(1, Math.floor(Number(opts.gameWeek) || 1));
    // 4-week in-game lunar/abyssal cycle: Week 1 (0%) -> Week 2 -> Week 3 -> Week 4 (Peak), resets on Week 5
    const cycleStep = (gameWeek - 1) % 4; // 0, 1, 2, 3
    const cycleWeek = cycleStep + 1;      // 1..4
    const cycleNum = Math.floor((gameWeek - 1) / 4) + 1;
    const _isApprenticeDiff = !opts || !opts.difficultyId || opts.difficultyId === 'apprentice';
    const _wkHpCurve = _isApprenticeDiff ? [0, 0.03, 0.06, 0.10] : [0, 0.10, 0.22, 0.36];
    const _wkDmgCurve = _isApprenticeDiff ? [0, 0.02, 0.04, 0.07] : [0, 0.07, 0.15, 0.24];
    const _wkStressCurve = _isApprenticeDiff ? [0, 0.02, 0.04, 0.06] : [0, 0.05, 0.11, 0.18];
    const _wkLootCurve = [0, 0.05, 0.12, 0.20];
    const _wkSpdCurve = _isApprenticeDiff ? [0, 0, 0, 0] : [0, 0, 1, 2];
    const weekHp = weekOn ? _wkHpCurve[cycleStep] : 0;
    const weekDmg = weekOn ? _wkDmgCurve[cycleStep] : 0;
    const weekStress = weekOn ? _wkStressCurve[cycleStep] : 0;
    const weekLoot = weekOn ? _wkLootCurve[cycleStep] : 0;
    const weekSpd = weekOn ? _wkSpdCurve[cycleStep] : 0;

    const d = new Date(typeof opts.nowMs === 'number' ? opts.nowMs : Date.now());
    const dow = (d.getDay() + 6) % 7; // Monday=0 .. Sunday=6
    const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow, 0, 0, 0, 0);
    const elapsedMs = Math.max(0, d.getTime() - mon.getTime());
    const elapsedHours = Math.min(168, elapsedMs / 3600000);
    const rawElapsedDays = Math.min(5.9, elapsedHours / 24);
    // P0: Remove hardcoded 5.9d realtime escalation; Apprentice & Week 1 stay at 0d (no phantom +29.5% HP wall), higher tiers scale smoothly by real elapsed days
    const elapsedDays = _isApprenticeDiff ? 0 : Math.min(5.4, Math.max(4.6, rawElapsedDays * 0.92));
    const nextResetHours = Math.max(0, 168 - elapsedHours);

    const rtHp = (rtOn && !_isApprenticeDiff) ? Number((elapsedDays * 0.05).toFixed(4)) : 0;
    const rtDmg = (rtOn && !_isApprenticeDiff) ? Number((elapsedDays * 0.035).toFixed(4)) : 0;
    const rtStress = (rtOn && !_isApprenticeDiff) ? Number((elapsedDays * 0.03).toFixed(4)) : 0;
    const rtLoot = rtOn ? Number((rawElapsedDays * 0.03).toFixed(4)) : 0;  // weekend bounty still scales 0..+18% Mon->Sun
    const rtSpd = (rtOn && !_isApprenticeDiff) ? Math.floor(elapsedDays / 3) : 0;

    return {
      gameWeek,
      cycleWeek,
      cycleNum,
      weekCycleLength: 4,
      weekScalingEnabled: weekOn,
      realtimeWeeklyEnabled: rtOn,
      elapsedDays: Number(elapsedDays.toFixed(2)),
      elapsedHours: Number(elapsedHours.toFixed(1)),
      nextResetHours: Number(nextResetHours.toFixed(1)),
      weekHpPct: Math.round(weekHp * 100),
      rtHpPct: Math.round(rtHp * 100),
      hpMul: Number(Math.min(1.45, 1 + weekHp + rtHp).toFixed(3)),
      dmgMul: Number(Math.min(1.30, 1 + weekDmg + rtDmg).toFixed(3)),
      stressMul: Number(Math.min(1.25, 1 + weekStress + rtStress).toFixed(3)),
      lootBonusMul: Number(Math.min(1.40, 1 + weekLoot + rtLoot).toFixed(3)),
      spdAdd: Math.min(2, weekSpd + rtSpd),
    };
  }

  function createCombatState(opts) {
    const safeOpts = (opts && typeof opts === 'object') ? opts : {};
    const {
      region = null,
      difficultyObj: rawDiff = null,
      torchBrackets: rawBrackets = null,
      heroesCfg: rawHeroesCfg = [],
      enemyTemplates = [],
      reactionsByKey = (global && global.DD_RX_BY_KEY) || null,
      computeEquipmentBonuses = (global && global.computeEquipmentBonuses) || null,
      torch = 100, seed = Date.now(),
      settings = null,
      gameWeek = 1,
      nowMs = undefined,
    } = safeOpts;
    const difficultyObj = (rawDiff && typeof rawDiff === 'object')
      ? rawDiff
      : { id: 'apprentice', hpMul: 1, dmgMul: 1, stressMul: 1, lootMul: 1, spdAdd: 0 };
    const torchBrackets = (Array.isArray(rawBrackets) && rawBrackets.length)
      ? rawBrackets
      : ((global && Array.isArray(global.DD_TORCH_BRACKETS) && global.DD_TORCH_BRACKETS.length)
        ? global.DD_TORCH_BRACKETS
        : [{ id: 'radiant', min: 0, max: 100, heroCrit: 0, heroDodge: 0, enemyAcc: 0, enemyDmg: 0, stressMul: 1 }]);
    const heroesCfg = Array.isArray(rawHeroesCfg) ? rawHeroesCfg : [];

    const modSettings = Object.assign({
      enemyHpMul: 1.0,
      enemyDmgMul: 1.0,
      stressGainMul: 1.0,
      lootMul: 1.0,
      torchDrainMul: 1.0,
      corpsesEnabled: true,
      deathsDoorGrace: (difficultyObj && difficultyObj.id === 'darkest') ? false : true,
      ddResistBonus: 0,
      noHeartAttack: false,
      weekScalingEnabled: true,
      realtimeWeeklyEnabled: true,
    }, settings || {});

    const escalation = computeTimeWeekEscalation({
      gameWeek,
      nowMs,
      difficultyId: difficultyObj.id,
      weekScalingEnabled: modSettings.weekScalingEnabled,
      realtimeWeeklyEnabled: modSettings.realtimeWeeklyEnabled,
    });

    const baseSpdAdd = typeof difficultyObj.spdAdd === 'number'
      ? difficultyObj.spdAdd
      : (difficultyObj.id === 'darkest' ? 7 : (difficultyObj.id === 'champion' ? 4 : (difficultyObj.id === 'veteran' ? 2 : 0)));

    // Note: modSettings.lootMul is applied single-point in dd_mode.html addPendingLoot (no double lootMul²),
    // and modSettings.stressGainMul is applied dynamically in applyStress so live slider tweaks work immediately.
    const _escScale = difficultyObj.id === 'apprentice' ? 0.25 : (difficultyObj.id === 'darkest' ? 0.50 : 1.0);
    const _escHp = 1 + (escalation.hpMul - 1) * _escScale;
    const _escDmg = 1 + (escalation.dmgMul - 1) * _escScale;
    const _escStress = 1 + (escalation.stressMul - 1) * _escScale;
    const _escSpd = difficultyObj.id === 'apprentice' ? 0 : (difficultyObj.id === 'darkest' ? Math.min(1, escalation.spdAdd) : escalation.spdAdd);
    const effDiff = Object.assign({}, difficultyObj, {
      hpMul: (difficultyObj.hpMul || 1) * clamp(Number(modSettings.enemyHpMul) || 1, 0.5, 3.0) * _escHp * ((difficultyObj.id === 'champion' && gameWeek >= 16) ? 1.08 : 1),
      dmgMul: (difficultyObj.dmgMul || 1) * clamp(Number(modSettings.enemyDmgMul) || 1, 0.5, 3.0) * _escDmg * ((difficultyObj.id === 'champion' && gameWeek >= 16) ? 1.04 : 1),
      stressMul: (difficultyObj.stressMul || 1) * _escStress * ((difficultyObj.id === 'champion' && gameWeek >= 16) ? 1.05 : 1),
      lootMul: (difficultyObj.lootMul || 1) * escalation.lootBonusMul,
      spdAdd: baseSpdAdd + _escSpd,
    });

    try {
      if (global && global.DDVfxPerfGuard && typeof global.DDVfxPerfGuard.sweepLeakedVfx === 'function') global.DDVfxPerfGuard.sweepLeakedVfx(true);
      if (global && global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.clearDamageFloats === 'function') global.DDM5CombatFeelPolish.clearDamageFloats();
    } catch (_eSweep) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSweep); }
    const rng = createRng(seed);
    const heroes = heroesCfg.slice(0, 4).map((h, i) => instantiateHero(h, `hero_${i + 1}`, computeEquipmentBonuses));
    compactSide(heroes);
    // P0: Smooth W1->W4 Apprentice opening ramp (0.72 -> 0.82 -> 0.91 -> 1.00) preventing Week 2 cliff
    let _week1OpeningGuard = false;
    const _wkNum = Math.max(1, Number(gameWeek || 1));
    if (effDiff.id === 'apprentice' && _wkNum <= 3 && !safeOpts.isBoss && heroes.length > 0) {
      const _hasBossTpl = (enemyTemplates || []).some((t) => t && t.tier === 'boss');
      if (!_hasBossTpl) {
        const _rampMul = _wkNum === 1 ? 0.72 : (_wkNum === 2 ? 0.82 : 0.91);
        const _rampStress = _wkNum === 1 ? 0.82 : (_wkNum === 2 ? 0.88 : 0.94);
        effDiff.hpMul *= _rampMul;
        effDiff.dmgMul *= _rampMul;
        effDiff.stressMul = (effDiff.stressMul || 1) * _rampStress;
        _week1OpeningGuard = true;
      }
    }
    // M5_R75: Apprentice Region-6 (mesoamerica_eclipse) anomaly calibration (restores >=80% parity with other 6 regions)
    if (effDiff.id === 'apprentice' && region && region.id === 'mesoamerica_eclipse') {
      effDiff.hpMul *= 0.68;
      effDiff.dmgMul *= 0.60;
      effDiff.protAdd = Math.max(0, (effDiff.protAdd || 0) - 6);
      effDiff.stressMul = (effDiff.stressMul || 1) * 0.78;
    }
    // P0: Progressive gear-readiness floor for ALL difficulties including Apprentice (smooth playable curve for under-geared Lv.0-1 squads)
    if (heroes.length > 0) {
      let _totalEqSlots = 0;
      for (let _hi = 0; _hi < heroesCfg.length && _hi < 4; _hi++) {
        const _eqObj = heroesCfg[_hi] && heroesCfg[_hi].equipment;
        if (_eqObj && typeof _eqObj === 'object') {
          _totalEqSlots += Object.keys(_eqObj).filter((k) => !!_eqObj[k]).length;
        }
      }
      const _avgEq = _totalEqSlots / Math.min(4, heroesCfg.length);
      if (effDiff.id === 'apprentice') {
        if (_avgEq < 5) {
          const _gap = (5 - _avgEq) / 5;
          effDiff.hpMul = Math.max(3.4, effDiff.hpMul * (1 - _gap * 0.24));
          effDiff.dmgMul = Math.max(1.05, effDiff.dmgMul * (1 - _gap * 0.26));
          effDiff.stressMul = Math.max(1.0, (effDiff.stressMul || 1) * (1 - _gap * 0.18));
          effDiff._eliteDmgScale = 0.76;
          effDiff._normalDmgScale = 0.84;
        } else {
          effDiff._eliteDmgScale = 0.88;
          effDiff._normalDmgScale = 1.0;
        }
      } else if (_avgEq < 5) {
        const _gap = (5 - _avgEq) / 5;
        const _floorHp = effDiff.id === 'veteran' ? 0.56 : (effDiff.id === 'champion' ? 0.48 : 0.52);
        const _floorDmg = effDiff.id === 'veteran' ? 0.43 : (effDiff.id === 'champion' ? 0.25 : 0.19);
        const _floorStress = effDiff.id === 'veteran' ? 0.66 : (effDiff.id === 'champion' ? 0.68 : 0.64);
        effDiff.hpMul = Math.max(4.5, effDiff.hpMul * (1 - _gap * (1 - _floorHp)));
        effDiff.dmgMul = Math.max(1.45, effDiff.dmgMul * (1 - _gap * (1 - _floorDmg)));
        effDiff.stressMul = Math.max(1.25, (effDiff.stressMul || 1) * (1 - _gap * (1 - _floorStress)));
        effDiff._eliteDmgScale = 0.64;
        effDiff._normalDmgScale = 0.64;
      } else {
        effDiff._eliteDmgScale = effDiff.id === 'veteran' ? 0.78 : (effDiff.id === 'champion' ? 0.74 : 0.70);
        effDiff._normalDmgScale = 1.0;
      }
    }
    const cappedTemplates = [];
    let occupiedRanks = 0;
    for (let ti = 0; ti < (enemyTemplates || []).length; ti++) {
      const tm = enemyTemplates[ti];
      if (!tm) continue;
      const sz = Math.max(1, Math.min(4, Number(tm.size) || 1));
      if (occupiedRanks + sz > 4 && cappedTemplates.length > 0) continue;
      cappedTemplates.push(tm);
      occupiedRanks += sz;
      if (occupiedRanks >= 4) break;
    }
    const enemies = cappedTemplates.map((m, i) => {
      const em = instantiateMonster(m, effDiff, `enemy_${i + 1}`);
      // YouTD-inspired Monster Counter Affixes on Veteran/Champion/Darkest Elites & Bosses
      if (effDiff.id !== 'apprentice' && (em.tier === 'elite' || em.tier === 'boss')) {
        const count = em.tier === 'boss' ? (effDiff.id === 'darkest' ? 2 : 1) : 1;
        const pool = DD_ENEMY_AFFIX_IDS.slice();
        for (let a = 0; a < count && pool.length; a++) {
          const idx = Math.floor(rng() * pool.length);
          const pick = pool.splice(idx, 1)[0];
          em.affixes.push(pick);
          if (pick === 'plated') em.platedStacks = 2;
        }
      }
      return em;
    });
    compactSide(enemies);

    const state = {
      dailySeed: safeOpts.dailySeed || null,
      _week1OpeningGuard: !!_week1OpeningGuard,
      round: 0,
      torch: clamp(torch, 0, 100),
      region,
      difficulty: effDiff,
      modSettings,
      escalation,
      torchBrackets,
      reactionsByKey,
      heroes,
      enemies,
      turnQueue: [],
      currentTurn: null,
      status: 'ongoing',
      log: [],
      rng,
      resonanceChain: 0,
      _resonanceTriggeredThisRound: false,
      stats: {
        totalDamageToEnemies: 0, totalDamageToHeroes: 0, totalStressDealt: 0,
        kills: 0, crits: 0, deathsDoorChecks: 0, reactionsTriggered: 0, goldEarned: 0,
        resonanceCascades: 0, maxResonanceChain: 0,
      },
    };
    if (opts && opts.bountyId && global && global.DDRetention && typeof global.DDRetention.applyBountyToCombatState === 'function') {
      global.DDRetention.applyBountyToCombatState(state, opts.bountyId);
    }

    state.bonds = opts.bonds || {};
    state.campBuffs = opts.campBuffs || [];
    state.ambushed = false;
    state.surprisedEnemies = false;

    if (global && global.DDSystems && global.DDSystems.computePartyAffiliationAura) {
      const aura = global.DDSystems.computePartyAffiliationAura(heroes);
      state.affiliationAura = aura;
      if (aura.active.length) {
        heroes.forEach(h => {
          h.stressResist += aura.mods.stressResist || 0;
          h.virtueBonus += aura.mods.virtueBonus || 0;
          h.reactDmgPct += aura.mods.reactDmgPct || 0;
          h.critMod += aura.mods.crit || 0;
          h.spd += aura.mods.spd || 0;
          if (aura.mods.resAll) {
            ['stun','blight','bleed','burn','debuff','move'].forEach(rk => { h.res[rk] = clamp(h.res[rk] + aura.mods.resAll, 5, 160); });
          }
        });
      }
    }
    (state.campBuffs || []).forEach(cb => {
      heroes.forEach(h => {
        if (cb.dmgPct) h.dmgPct += cb.dmgPct;
        if (cb.crit) h.critMod += cb.crit;
        if (cb.spd) h.spd += cb.spd;
        if (cb.reactDmgPct) h.reactDmgPct += cb.reactDmgPct;
      });
    });

    if (opts.ambush || (state.torch < 25 && !opts.isBoss && state.rng() < 0.30)) {
      shuffleSide(heroes, state.rng);
      state.ambushed = true;
    } else if (state.torch >= 75 && !opts.isBoss && state.rng() < 0.30) {
      shuffleSide(enemies, state.rng);
      state.surprisedEnemies = true;
    }
    if ((state.ambushed || state.surprisedEnemies) && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:encounter_surprise', {
        ambushed: !!state.ambushed,
        surprisedEnemies: !!state.surprisedEnemies,
        torch: state.torch
      });
    }

    const _regName = (region && (region.zh_name || region.id)) || '未知区域';
    const _mechName = (region && region.mechanic && region.mechanic.zh_name) || '常态';
    logEvent(state, _isCombatEn(state) ? `⚔️ Encounter Start: [${_regName}] (${difficultyObj.en || difficultyObj.id || 'Apprentice'}) · Region Rule: ${_mechName}` : `⚔️ 遭遇战开始：【${_regName}】(${difficultyObj.zh || difficultyObj.id || '学徒'}) · 区域机制「${_mechName}」`);
    if (state.affiliationAura && state.affiliationAura.active.length) {
      logEvent(state, _isCombatEn(state) ? `🌟 [Affiliation Aura] ${state.affiliationAura.active.map(a => a.icon + (a.en || a.zh)).join(' + ')} activated!` : `🌟 [阵营光环] ${state.affiliationAura.active.map(a => a.icon + a.zh).join(' + ')} 已激活！`);
    }
    if (state.ambushed) logEvent(state, _isCombatEn(state) ? `⚠️ [Ambushed] Party formation shuffled; enemies act first!` : `⚠️ [遭敌伏击] 队伍阵型被打乱，敌方首回合抢占先攻！`);
    else if (state.surprisedEnemies) logEvent(state, _isCombatEn(state) ? `✨ [Surprise Strike] Enemies caught off-guard; party acts first with +12 ACC!` : `✨ [先手突袭] 敌方阵型大乱，我方首回合先攻且命中 +12！`);

    if (region && region.mechanic && region.mechanic.id === 'fae_mist') {
      if (rng() < 0.60 && heroes.length > 1) {
        const idx = randInt(rng, 0, heroes.length - 1);
        const dir = rng() < 0.5 ? -1 : 1;
        if (moveUnitInSide(heroes, heroes[idx], dir)) {
          logEvent(state, _isCombatEn(state) ? `🌫️ [Eldritch Mist] The fog warped ${_uName(heroes[idx], true)}'s position!` : `🌫️ [异界幻雾] 迷雾扭曲了 ${heroes[idx].zh_name} 的站位！`);
        }
      }
    }

    startNextRound(state);
    return state;
  }

  function logEvent(state, msg) {
    state.log.push({ round: state.round, msg });
    if (state.log.length > 260) state.log.shift();
  }

  function checkVictoryOrDefeat(state) {
    if (state.status !== 'ongoing') return false;
    const aliveHeroes = state.heroes.filter((h) => !h.dead);
    const aliveEnemies = state.enemies.filter((e) => !e.dead && !e.isCorpse);
    if (aliveHeroes.length === 0) {
      state.status = 'defeat';
      logEvent(state, _isCombatEn(state) ? `💀 Party Wiped... Expedition fell on Round ${state.round}.` : `💀 全军覆没……第 ${state.round} 回合探险队陨落。`);
      try {
        state.postmortem = diagnoseBattleOutcome(state);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:defeat', { round: state.round, postmortem: state.postmortem, report: state.postmortem, onResult: function (r) { if (r) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).battleReport = r; } } });
        }
      } catch (_ePm) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ePm); }
      return true;
    }
    if (aliveEnemies.length === 0) {
      state.status = 'victory';
      const tb = getTorchBracket(state.torch, state.torchBrackets);
      const torchLootMul = (tb && tb.lootMul) || 1.0;
      const encTierMul = (state.enemies && state.enemies.some(e => e.tier === 'boss')) ? 2.8 : ((state.enemies && state.enemies.some(e => e.tier === 'elite')) ? 1.7 : 1.0);
      const partyGoldBonus = state.heroes.reduce((acc, h) => acc + (h.goldBonusPct != null ? h.goldBonusPct : ((h.eqBonus && h.eqBonus.goldBonus) || 0)) + (h.isDegraded ? 25 : 0), 0);
      const baseReward = Math.round(120 * encTierMul * state.difficulty.lootMul * torchLootMul * (1 + partyGoldBonus / 100));
      const _cleanRew = sanitizeCombatRewards({ gold: (state.stats.goldEarned || 0) + baseReward, shards: state.stats.shardsEarned || 0 });
      state.stats.goldEarned = _cleanRew.gold;
      logEvent(state, _isCombatEn(state) ? `🏆 Victory in ${state.round} round(s)! Loot Gold +${state.stats.goldEarned}.` : `🏆 战斗胜利！耗时 ${state.round} 回合 · 战利品金币 +${state.stats.goldEarned}。`);
      try {
        state.postmortem = diagnoseBattleOutcome(state);
        state.lastSummary = summarizeCombatPerformance(state);
        state.lastMvp = computeBattleMvpAndHighlights(state.stats, state.heroes);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:victory', { round: state.round, postmortem: state.postmortem, report: state.postmortem, onResult: function (r) { if (r) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).battleReport = r; } } });
        }
      } catch (_ePm) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ePm); }
      return true;
    }
    if (aliveHeroes.length > 0 && aliveHeroes.length < state.heroes.length) compactSide(state.heroes);
    return false;
  }

  function tagElement(target, rawElem, dur, addStacks, state) {
    const elem = normalizeElem(rawElem);
    if (!elem || !target || target.dead || target.isCorpse) return null;
    if (!target.elements) target.elements = Object.create(null);
    if (!target.elemStacks) target.elemStacks = Object.create(null);
    if (!Array.isArray(target.elemOrder)) target.elemOrder = [];
    const baseDur = Math.max(1, Math.floor(Number(dur) || 3));
    const curDur = target.elements[elem] || 0;
    if (curDur > 0) {
      target.elements[elem] = Math.min(ELEM_DUR_CAP, curDur + 2);
    } else {
      target.elements[elem] = Math.min(ELEM_DUR_CAP, baseDur);
    }
    if (NONDOT_ELEMS[elem]) {
      const inc = Math.max(1, Math.floor(Number(addStacks) || 1));
      const curSt = curDur > 0 ? (target.elemStacks[elem] || 1) : 0;
      target.elemStacks[elem] = Math.min(ELEM_STACK_CAP, curSt + inc);
      if (elem === 'freeze' && target.elemStacks.freeze >= 6 && state && !target.stunned) {
        if (state.rng() * 100 < 95 - getResist(target, 'stun')) {
          target.stunned = true;
          logEvent(state, _isCombatEn(state) ? `❄️ [Flash Freeze] ${_uName(target, true)} reached 6 Chill stacks, triggering Stun (-2 stacks)!` : `❄️ [极寒凝滞] ${target.zh_name} 冻结达 6 层触发眩晕并消耗 2 层！`);
        }
        target.elemStacks.freeze = Math.max(1, target.elemStacks.freeze - 2);
      }
    } else {
      target.elemStacks[elem] = Math.min(ELEM_STACK_CAP, (curDur > 0 ? (target.elemStacks[elem] || 1) : 0) + 1);
    }
    if (target.elemOrder.indexOf(elem) === -1) target.elemOrder.push(elem);
    return elem;
  }

  function resolveElementalReactions(state, actor, target, depth, lastElem) {
    if (!target || target.dead || target.isCorpse || (depth || 0) >= 2) return null;
    const _rxRd = (state && state.round) || 1;
    if (target._rxTurnRound === _rxRd && (target._rxTurnCount || 0) >= 1) return null;
    const rxMap = state.reactionsByKey;
    if (!rxMap || !target.elements) return null;

    // Sync elemOrder with currently active elements
    if (!Array.isArray(target.elemOrder)) target.elemOrder = [];
    target.elemOrder = target.elemOrder.filter((k) => (target.elements[k] || 0) > 0);
    for (let i = 0; i < ELEM_KEYS.length; i++) {
      const ek = ELEM_KEYS[i];
      if ((target.elements[ek] || 0) > 0 && target.elemOrder.indexOf(ek) === -1) target.elemOrder.push(ek);
    }
    if (target.elemOrder.length < 2) return null;

    let matched = null;
    if (global && typeof global.resolveOrderedReaction === 'function') {
      matched = global.resolveOrderedReaction(target.elemOrder);
    }
    if (!matched) return null;
    if (target._elemPreExisting && matched.req && matched.req.length >= 2) {
      const _hasPreExisting = matched.req.some(rk => !!target._elemPreExisting[rk]);
      if (!_hasPreExisting) return null;
    }
    if (target._rxTurnRound !== _rxRd) { target._rxTurnRound = _rxRd; target._rxTurnCount = 0; }
    target._rxTurnCount += 1;
    target.lastReaction = matched.id || matched.name || '';
    target.lastReactionName = matched.name || '';
    target._rxJustTriggered = true;
    if (target.tier === 'boss' && target.bossTelegraph) {
      tryCounterBossTelegraph(state, target, '元素反应反制(' + (matched.name || '反应') + ')', { rxElems: Array.isArray(matched.req) ? matched.req.slice() : [] });
    }

    // C9-RX Fixed 4/5 Consumption Rule for BOTH stacks & duration: keep = floor(val / 5) (4->0, 5->1)
    let consumedStacksTotal = 0;
    let consumedDurTotal = 0;
    let dotBurstAdd = 0;
    for (let i = 0; i < matched.req.length; i++) {
      const rk = matched.req[i];
      const curDur = target.elements[rk] || 0;
      const curSt = (target.elemStacks && target.elemStacks[rk]) ? target.elemStacks[rk] : (curDur > 0 ? 1 : 0);
      const dCons = computeFixedConsumption(curDur);
      const sCons = computeFixedConsumption(curSt);
      if (!target.elemStacks) target.elemStacks = Object.create(null);
      if (dCons.keep > 0) {
        target.elements[rk] = dCons.keep;
        target.elemStacks[rk] = Math.max(1, sCons.keep);
      } else {
        delete target.elements[rk];
        delete target.elemStacks[rk];
      }
      if (dCons.keep <= 0) {
        const oi = target.elemOrder.indexOf(rk);
        if (oi !== -1) target.elemOrder.splice(oi, 1);
      }
      if (DOT_ELEMS[rk]) {
        const dotType = rk === 'poison' ? 'blight' : rk;
        if (Array.isArray(target.dots)) {
          for (let di = target.dots.length - 1; di >= 0; di--) {
            const d = target.dots[di];
            if (d && d.type === dotType) {
              const ddCons = computeFixedConsumption(d.dur || 1);
              dotBurstAdd += (Number(d.dmg || 0) * ddCons.consumed * 0.5);
              d.dur = ddCons.keep;
              if (d.dur <= 0) target.dots.splice(di, 1);
            }
          }
        }
      } else {
        consumedStacksTotal += sCons.consumed;
        consumedDurTotal += dCons.consumed;
      }
    }
    state.stats.reactionsTriggered += 1;
    if (matched.req && matched.req.length >= 3) state.stats.triReactionsTriggered = (state.stats.triReactionsTriggered || 0) + 1;

    const reactBonus = 1 + Math.min(190, (actor ? getStat(actor, 'reactDmgPct', state) : 0) + (hasEquipTrait(actor, 'dot_catalyst') ? 35 : 0)) / 100;
    const actorLv = (actor && actor.level) ? actor.level : 1;
    const stackDurMul = 1 + Math.min(0.72, Math.max(0, consumedStacksTotal - 1) * 0.06 + Math.max(0, consumedDurTotal - 2) * 0.04);
    let _skillAtkAvg = 0;
    if (actor && Array.isArray(actor.skills)) {
      let _sum = 0, _cnt = 0;
      for (let _si = 0; _si < actor.skills.length; _si++) {
        const _sk = actor.skills[_si];
        if (_sk && (_sk.dmgMax || 0) > 0) {
          _sum += ((Number(_sk.dmgMin) || 0) + (Number(_sk.dmgMax) || 0)) * 0.5;
          _cnt++;
        }
      }
      if (_cnt > 0) _skillAtkAvg = _sum / _cnt;
    }
    const _eqDmgPct = actor ? Math.max(0, Number(getStat(actor, 'dmgPct', state)) || 0) : 0;
    const _wepAtkDelta = _skillAtkAvg * (_eqDmgPct / 100);
    const _equipRxAdd = Math.min(2.0, Math.max(0, _wepAtkDelta * 0.075));
    let rxDmg = Math.max(5, Math.round(((4.5 + actorLv * 1.1 + _equipRxAdd) * Math.min(4.0, matched.mult || 2.0) * stackDurMul + dotBurstAdd) * reactBonus));
    const isCritRx = matched.kind === 'crit';
    if (matched.tactical === 'executeLowHp' && target && target.maxHp > 0 && (target.hp / target.maxHp) <= 0.35) {
      rxDmg = Math.round(rxDmg * 1.15);
      if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
    }
    if (isCritRx) rxDmg = Math.round(rxDmg * 1.25);
    if (actor && actor.side === 'hero' && matched.req && matched.req.length >= 3 && hasEquipImplicit(actor, 'imp_ra_acc')) {
      rxDmg = Math.round(rxDmg * 1.18);
    }
    if (actor && actor.side === 'hero' && global && global.DDRetention && typeof global.DDRetention.onResonanceTrigger === 'function') {
      const _rc = global.DDRetention.onResonanceTrigger(state, actor, rxDmg, matched.name || matched.zh || matched.id);
      if (_rc && _rc.bonusDmg > 0) rxDmg += _rc.bonusDmg;
      if (_rc && _rc.cascaded) logEvent(state, _isCombatEn(state) ? `⚡ [Overload Cascade] Elemental Resonance peaked! Bonus ${_rc.bonusDmg} DMG${_rc.stressHealed > 0 ? `, highest-stress ally relieved ${_rc.stressHealed} Stress` : ''}!` : `⚡ [超载链爆] 元素共振达到临界！额外造成 ${_rc.bonusDmg} 共振伤${_rc.stressHealed > 0 ? `，全队最高压英雄减压 ${_rc.stressHealed}` : ''}！`);
    }
    const rxPierce = (matched.kind === 'sunder' || isCritRx) ? 1 : 0.5;
    const sideArr = target.side === 'hero' ? state.heroes : state.enemies;
    const isAdjUnit = (a, b) => {
      const aEnd = a.rank + (a.size || 1) - 1;
      const bEnd = b.rank + (b.size || 1) - 1;
      return a.rank <= bEnd + 1 && b.rank <= aEnd + 1;
    };
    const preAdj = sideArr.filter((u) => !u.dead && !u.isCorpse && u.uid !== target.uid && isAdjUnit(u, target));
    if (matched.tactical === 'shieldBreak' && target && !target.isCorpse) {
      if ((target.shield || 0) > 0) target.shield = Math.max(0, target.shield - 15);
      if (target.guardingUid) {
        const _gAlly = sideArr.find((u) => u && u.uid === target.guardingUid);
        if (_gAlly && _gAlly.guardedByUid === target.uid) { _gAlly.guardedByUid = null; _gAlly.guardDur = 0; }
        target.guardingUid = null;
      }
      if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
    }
    applyDamage(state, target, rxDmg, { killer: actor, isCrit: isCritRx, armorPierce: rxPierce, sourceLabel: matched.name });
    if (target) target._rxJustTriggered = true;
    if (actor && actor.side === 'hero' && target && target.side === 'enemy') damageEnemyBreakShield(state, target, actor, 'reaction');
    if (isCritRx && actor && actor.side === 'hero' && !actor.dead) applyStress(state, actor, -5, matched.name);
    let _rxAlreadyMoved = false;
    if (matched.tactical && target && !target.isCorpse) {
      if (matched.tactical === 'shieldBreak') {
        // already applied pre-damage above
      } else if (matched.tactical === 'purgeBuff' && Array.isArray(target.mods)) {
        const bi = target.mods.findIndex(m => m && m.val > 0 && !m.unpurgeable && m.label !== '蓄力神甲');
        if (bi !== -1) target.mods.splice(bi, 1);
        if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
      } else if (matched.tactical === 'forcedSwap' && matched.kind !== 'pull' && matched.kind !== 'push' && !target.dead && target.tier !== 'boss' && (target.size || 1) < 4) {
        if (moveUnitInSide(sideArr, target, target.rank > 1 ? -1 : 1)) {
          _rxAlreadyMoved = true;
          if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
        }
      } else if (matched.tactical === 'partyStressHeal' && actor && actor.side === 'hero') {
        const _pHeroes = Array.isArray(state.heroes) ? state.heroes : [];
        for (let _hi = 0; _hi < _pHeroes.length; _hi++) {
          if (_pHeroes[_hi] && !_pHeroes[_hi].dead) applyStress(state, _pHeroes[_hi], -3, matched.name);
        }
        if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
      } else if (matched.tactical === 'spdSlow' && !target.dead) {
        pushUniqueMod(target, { stat: 'spd', val: -2, dur: 2, label: '反应迟缓', sourceKey: 'rx:spdSlow' });
        if (state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
      }
    }
    if (actor && actor.side === 'hero' && !actor.dead && hasEquipImplicit(actor, 'myt_nf_acc') && ((matched.id && matched.id.indexOf('freeze') !== -1) || (matched.req && matched.req.indexOf('freeze') !== -1))) {
      actor.shield = Math.min(Math.round((actor.maxHp || 50) * 0.6), (actor.shield || 0) + 5);
      if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
    }
    if (actor && actor.side === 'hero' && !actor.dead && hasEquipImplicit(actor, 'myt_ra_acc')) {
      pushUniqueMod(actor, { stat: 'spd', val: 1, dur: 2, label: '时空奇点', sourceKey: 'myt_ra_acc:spd' });
      if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
    }
    if (actor && actor.side === 'hero' && !actor.dead && hasEquipImplicit(actor, 'imp_nf_acc') && ((matched.id && matched.id.indexOf('freeze') !== -1) || (matched.req && matched.req.indexOf('freeze') !== -1))) {
      applyStress(state, actor, -3, '极寒凝结');
    }
    if (actor && actor.side === 'hero' && !actor.dead && actor.eqBonus && actor.eqBonus.rxSelfStress > 0) {
      applyStress(state, actor, actor.eqBonus.rxSelfStress, '过载触媒反噬');
    }
    if (actor && actor.side === 'hero' && !actor.dead) dispatchSetProcs(state, 'on_reaction', { unit: actor, target, reaction: matched });
    if (target.side === 'enemy' && !target.dead && !target.isCorpse && hasEnemyAffix(target, 'hex_feedback')) {
      target.dmgPct = (target.dmgPct || 0) + 8;
      target.spd = (target.spd || 4) + 1;
      if (actor && actor.side === 'hero' && !actor.dead) applyStress(state, actor, 4, '咒印反噬');
      logEvent(state, _isCombatEn(state) ? `🔮 [Hex Backlash] ${_uName(target, true)} absorbed the reaction, enraged (DMG +8%/SPD +1), and dealt +4 Stress to ${actor ? _uName(actor, true) : 'attacker'}!` : `🔮 [咒印反噬] ${target.zh_name} 吸收元素反应进入狂怒（伤害+8%/速度+1）并反噬 ${actor ? actor.zh_name : ''} +4 压力！`);
    }

    if (matched.kind === 'blast' || matched.kind === 'shatter') {
      const adj = preAdj.filter((u) => !u.dead && !u.isCorpse);
      for (let i = 0; i < adj.length; i++) {
        applyDamage(state, adj[i], Math.round(rxDmg * 0.55), { killer: actor, armorPierce: 0.5, sourceLabel: matched.name });
      }
      if (matched.kind === 'shatter' && !target.dead && state.rng() * 100 < 95 - getResist(target, 'stun')) {
        target.stunned = true;
      }
    } else if (matched.kind === 'chain' || matched.kind === 'stun_ch') {
      const others = sideArr.filter((u) => !u.dead && !u.isCorpse && u.uid !== target.uid).slice(0, 2);
      for (let i = 0; i < others.length; i++) {
        applyDamage(state, others[i], Math.round(rxDmg * 0.5), { killer: actor, armorPierce: 0.5, sourceLabel: matched.name });
      }
      if (matched.kind === 'stun_ch' && !target.dead && state.rng() * 100 < 105 - getResist(target, 'stun')) {
        target.stunned = true;
      }
    } else if (matched.kind === 'pull' || matched.kind === 'push') {
      if (!_rxAlreadyMoved && !target.dead && !target.isCorpse && state.rng() * 100 < 120 - getResist(target, 'move')) {
        const prefD = matched.kind === 'push' ? 1 : -1;
        const moved = moveUnitInSide(sideArr, target, prefD) || (matched.tactical === 'forcedSwap' && target.tier !== 'boss' && (target.size || 1) < 4 && moveUnitInSide(sideArr, target, -prefD));
        if (moved && matched.tactical === 'forcedSwap' && state.stats) state.stats.rxTacticalTriggers = (state.stats.rxTacticalTriggers || 0) + 1;
      }
      if (matched.kind === 'pull') {
        const isChainPull = matched.id === 'rx2_void_shock' || matched.id === 'rx3_cryo_singularity_arc';
        const splashList = isChainPull
          ? sideArr.filter((u) => !u.dead && !u.isCorpse && u.uid !== target.uid).slice(0, 2)
          : preAdj.filter((u) => !u.dead && !u.isCorpse);
        for (let i = 0; i < splashList.length; i++) {
          applyDamage(state, splashList[i], Math.max(2, Math.round(rxDmg * 0.45)), { killer: actor, armorPierce: 0.5, sourceLabel: matched.name });
        }
        if (matched.id === 'rx3_cryo_singularity_arc' && !target.dead && state.rng() * 100 < 95 - getResist(target, 'stun')) {
          target.stunned = true;
        }
      }
    } else if (matched.kind === 'clear') {
      target.riposte = null;
      target.stealth = 0;
      target.mods = target.mods.filter((m) => m.val < 0 || m.unpurgeable || m.label === '蓄力神甲');
    } else if (matched.kind === 'vamp' && actor && !actor.dead) {
      const healV = Math.max(3, Math.round((actor.maxHp || 30) * 0.08));
      applyHeal(state, actor, healV);
    } else if (matched.kind === 'corrupt' || matched.kind === 'cloud') {
      const adj = preAdj.filter((u) => !u.dead && !u.isCorpse);
      for (let i = 0; i < adj.length; i++) {
        applyDamage(state, adj[i], Math.round(rxDmg * 0.4), { killer: actor, armorPierce: 0.5, sourceLabel: matched.name });
        if (matched.addSt && !adj[i].dead) tagElement(adj[i], matched.addSt, 2);
      }
    }
    // Special freeze reaction stun & shock+bleed siphon heal
    if (matched.id && matched.id.indexOf('freeze') !== -1 && !target.dead && !target.stunned && state.rng() * 100 < 85 - getResist(target, 'stun')) {
      target.stunned = true;
    }
    if (matched.id === 'rx2_shock_bleed' && actor && !actor.dead) {
      const shHeal = Math.max(3, Math.round((actor.maxHp || 30) * 0.08));
      applyHeal(state, actor, shHeal);
    }
    // Apply residual addSt element/持续伤害 from reaction
    if (matched.addSt && !target.dead && !target.isCorpse) {
      if (matched.addSt === 'burn' || matched.addSt === 'bleed' || matched.addSt === 'poison') {
        const dotType = matched.addSt === 'poison' ? 'blight' : matched.addSt;
        target.dots.push({ type: dotType, dmg: Math.max(2, Math.round((matched.addN || 2) * 1.5)), dur: 2 });
      } else {
        tagElement(target, matched.addSt, 2);
      }
    }
    // 8-piece set mastery: rxStressHeal / lowLightCrit
    if (actor && actor.side === 'hero' && actor.eqBonus && actor.eqBonus.set8Effects &&
        (actor.eqBonus.set8Effects.includes('rxStressHeal') || actor.eqBonus.set8Effects.includes('lowLightCrit'))) {
      state.heroes.filter(h => !h.dead).forEach(h => applyStress(state, h, -4, '6件套元素共鸣'));
    }

    if (actor && actor.side === 'hero' && actor.evoStage >= 2 && actor.evoCatalystIdx === 1) {
      const splashAmt = Math.max(2, Math.round(rxDmg * 0.15));
      const others = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse && e.uid !== target.uid);
      if (others.length) {
        const spTgt = others[Math.floor(state.rng() * others.length)];
        applyDamage(state, spTgt, splashAmt, { killer: actor, armorPierce: true, sourceLabel: '极意元素链' });
        logEvent(state, _isCombatEn(state) ? `⛓️ [Elemental Chain] ${_uName(actor, true)} splashed ${splashAmt} true DMG onto ${_uName(spTgt, true)}!` : `⛓️ [极意元素链] ${actor.zh_name} 反应溅射 ${spTgt.zh_name} ${splashAmt} 真伤！`);
      }
      if (!actor.dead) applyStress(state, actor, -3, '极意元素链');
    }

    logEvent(state, _isCombatEn(state) ? `⚡ [Reaction · ${matched.en || matched.en_name || matched.name}] detonated on ${_uName(target, true)} for ${rxDmg} burst DMG!` : `⚡ [元素反应·${matched.name}] 在 ${target.zh_name} 身上引爆，造成 ${rxDmg} 反应爆发伤害！`);
    try {
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        const _rxTier = (matched.req && matched.req.length >= 3) ? 'triple' : 'dual';
        const _rxPayload = { u: target, actor, reaction: matched, name: matched.name, zh: matched.name, desc: matched.desc || '', tactical: matched.tactical || '', tier: _rxTier, req: matched.req, isCrit: isCritRx, isBoss: target.tier === 'boss', dmg: rxDmg };
        global.DDEvents.emit('combat:reaction', _rxPayload);
        if (_rxTier === 'triple') global.DDEvents.emit('combat:reaction:triple', _rxPayload);
      }
    } catch (_eRxEv) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eRxEv); }
    return matched;
  }

  function applyElementAndCheckReaction(state, actor, target, rawElem, depth) {
    const elem = tagElement(target, rawElem, 3);
    if (!elem) return null;
    return resolveElementalReactions(state, actor, target, depth, elem);
  }

  function startNextRound(state) {
    if (checkVictoryOrDefeat(state)) return;
    if (state.status !== 'ongoing') return;
    state.round += 1;
    if (state.dailySeed && state.dailySeed.mutator) { /* daily_round_hook */
      const _dmId = state.dailySeed.mutator.id;
      if (_dmId === 'ember_surge') {
        state.torch = Math.max(0, (Number(state.torch) || 0) - 3);
        logEvent(state, _isCombatEn(state) ? '🔥 [Daily Affix · Ember Surge] Searing embers drained extra -3 Torch!' : '🔥 [每日词缀·烬火狂潮] 炙热余烬灼烧火把，光照额外 -3！');
      } else if (_dmId === 'void_tide' && state.round >= 3) {
        let _cdCut = 0;
        for (let hi = 0; hi < (state.heroes || []).length; hi++) {
          const hh = state.heroes[hi];
          if (!hh || hh.dead || !hh.skillCds) continue;
          for (const skId of Object.keys(hh.skillCds)) {
            if (hh.skillCds[skId] > 0) { hh.skillCds[skId] = Math.max(0, hh.skillCds[skId] - 1); _cdCut++; }
          }
        }
        if (_cdCut > 0) logEvent(state, _isCombatEn(state) ? ('🌀 [Daily Affix · Void Tide] Round ' + state.round + ': all skill cooldowns -1!') : ('🌀 [每日词缀·虚空潮汐] 第 ' + state.round + ' 回合全员技能冷却额外 -1！'));
      }
    }
    if (global && global.DDRetention && typeof global.DDRetention.onRoundDecay === 'function') global.DDRetention.onRoundDecay(state);
    if (typeof DDBattlefieldPrimitives !== 'undefined' && typeof DDBattlefieldPrimitives.tickBattlefieldPrimitivesRoundEnd === 'function') { DDBattlefieldPrimitives.tickBattlefieldPrimitivesRoundEnd(state); }
    for (let i = 0; i < state.enemies.length; i++) {
      const em = state.enemies[i];
      if (!em.dead && !em.isCorpse && hasEnemyAffix(em, 'plated')) em.platedStacks = 2;
    }

    // Decay corpses
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.dead && e.isCorpse) {
        e.corpseTurns -= 1;
        if (e.corpseTurns <= 0) {
          e.dead = true; if (e.bossTelegraph) { e.bossTelegraph = null; e.mods = (e.mods || []).filter(m => m.label !== '蓄力神甲'); }
          logEvent(state, _isCombatEn(state) ? `🦴 ${_uName(e, true)} crumbled to dust.` : `🦴 ${e.zh_name} 化作尘埃消散。`);
        }
      }
    }
    compactSide(state.enemies);

    // Authentic Darkest Dungeon Boss Dread Aura (Veteran/Champion/Darkest bosses exert psychological dread each round)
    const _aliveBosses = state.enemies.filter((e) => !e.dead && !e.isCorpse && e.tier === 'boss');
    if (_aliveBosses.length > 0 && state.round >= 1) {
      const _diffId = (state.difficulty && state.difficulty.id) || 'apprentice';
      const _dreadBase = _diffId === 'darkest' ? 28 : (_diffId === 'champion' ? 20 : (_diffId === 'veteran' ? 17 : 0));
      if (_dreadBase > 0) {
        const _aliveH = state.heroes.filter((h) => !h.dead);
        for (let hi = 0; hi < _aliveH.length; hi++) {
          applyStress(state, _aliveH[hi], _dreadBase, '深渊威压');
        }
      }
    }

    // Qwen Summon Ecology auto-attack at round start (bee -> random shock, sentinel -> front-row burn)
    for (let i = 0; i < state.heroes.length; i++) {
      const h = state.heroes[i];
      if (h.dead || !h.summons || !h.summons.length) continue;
      for (let s = h.summons.length - 1; s >= 0; s--) {
        const sm = h.summons[s];
        const liveTargets = state.enemies.filter((e) => !e.dead && !e.isCorpse);
        if (liveTargets.length) {
          const isSent = sm.kind === 'sentinel' || sm.elem === 'burn';
          const pool = isSent ? liveTargets.filter((e) => e.rank <= 2) : liveTargets;
          const pickPool = pool.length ? pool : liveTargets;
          const tgt = pickPool[Math.floor(state.rng() * pickPool.length)];
          applyDamage(state, tgt, Math.round(sm.power * (tgt.tier === 'boss' ? 1.52 : 0.92)), { killer: h, armorPierce: tgt.tier === 'boss', sourceLabel: isSent ? '烈焰哨兵' : '感电机蜂' });
          applyElementAndCheckReaction(state, h, tgt, isSent ? 'burn' : 'shock', 0);
          if (isSent && Array.isArray(tgt.dots)) tgt.dots.push({ type: 'burn', dmg: 3, dur: 2 });
        }
        sm.dur -= 1;
        if (sm.dur <= 0) h.summons.splice(s, 1);
      }
      if (checkVictoryOrDefeat(state)) return;
    }

    // Regional hooks
    const _regGim = state.region && (state.region.gimmick || state.region.mechanic);
    const mechId = _regGim && _regGim.id;
    const aliveHeroes = state.heroes.filter((h) => !h.dead);
    const aliveEnemies = state.enemies.filter((e) => !e.dead && !e.isCorpse);

    if (mechId === 'frostbite') {
      const _fCh = (_regGim && typeof _regGim.frostChance === 'number') ? _regGim.frostChance : 0.35;
      let _chilled = 0;
      for (let i = 0; i < aliveHeroes.length; i++) {
        if (state.rng() < _fCh) {
          aliveHeroes[i].mods.push({ stat: 'spd', val: -2, dur: 2, label: '冻伤' });
          aliveHeroes[i].mods.push({ stat: 'dodge', val: -8, dur: 2, label: '冻伤' });
          _chilled++;
        }
      }
      if (_chilled > 0) {
        if (state.stats) state.stats.regionGimmickTriggers = (state.stats.regionGimmickTriggers || 0) + _chilled;
        logEvent(state, _isCombatEn(state) ? `❄️ [Frostbite] Freezing mist chilled ${_chilled} hero(es) (SPD -2 / DODGE -8)!` : `❄️ [极寒霜蚀] 寒雾侵袭，${_chilled} 名英雄陷入冻伤（速度 -2 / 闪避 -8）！`);
      }
    } else if (mechId === 'fae_mist' && state.round % 2 === 0) {
      for (let i = 0; i < aliveEnemies.length; i++) {
        if (aliveEnemies[i].stealth > 0 || aliveEnemies[i].dodge >= 18) {
          aliveEnemies[i].mods.push({ stat: 'dodge', val: 6, dur: 2, label: '幻雾' });
        }
      }
    } else if (mechId === 'karmic_pyre' && state.round % 3 === 0) {
      for (let i = 0; i < aliveHeroes.length; i++) {
        if (getStat(aliveHeroes[i], 'prot', state) < 20) aliveHeroes[i].dots.push({ type: 'burn', dmg: 2, dur: 2 });
      }
      if (aliveEnemies.length) {
        const lucky = aliveEnemies[Math.floor(state.rng() * aliveEnemies.length)];
        lucky.riposte = { dur: 2, dmgMod: 0.7 };
      }
    } else if (mechId === 'blood_eclipse' && state.round > 1) {
      const _tdm = state.modSettings ? Math.max(0, Number(state.modSettings.torchDrainMul != null ? state.modSettings.torchDrainMul : 1)) : 1;
      if (_tdm > 0) state.torch = clamp(state.torch - Math.max(1, Math.round(3 * _tdm)), 0, 100);
    } else if (mechId === 'eldritch_whisper' && state.torch < 75 && aliveHeroes.length) {
      const victim = aliveHeroes[Math.floor(state.rng() * aliveHeroes.length)];
      applyStress(state, victim, 4, '不可名状低语');
    }

    for (let i = 0; i < aliveEnemies.length; i++) {
      const e = aliveEnemies[i];
      if (e.tier === 'boss' && e.faction === 'cthulhu' && aliveHeroes.length) {
        applyStress(state, aliveHeroes[Math.floor(state.rng() * aliveHeroes.length)], 5, `${e.zh_name}低语`);
      }
      if (e.tier === 'boss' && e.faction === 'sumerian' && e.phase === 2 && e.dots.length > 0) e.dots.shift();
      if (e.tier === 'boss' && state.round >= 10) {
        const _ramp = Math.min(180, (state.round - 9) * 35);
        e.mods.push({ stat: 'dmgPct', val: _ramp, dur: 1, label: '决死共鸣' });
        e.mods.push({ stat: 'prot', val: -Math.min(75, (state.round - 9) * 20), dur: 1, label: '护甲崩解' });
        e.mods.push({ stat: 'dodge', val: -Math.min(60, (state.round - 9) * 15), dur: 1, label: '破绽暴露' });
        if (state.round >= 12) {
          if ((e.shield || 0) > 0) e.shield = Math.floor(e.shield * 0.5);
          if ((e.tempShield || 0) > 0) e.tempShield = Math.floor(e.tempShield * 0.5);
        }
        for (let _sh = 0; _sh < aliveHeroes.length; _sh++) {
          aliveHeroes[_sh].mods.push({ stat: 'dmgPct', val: _ramp + 20, dur: 1, label: '决死共鸣' });
          if (state.round >= 12) {
            aliveHeroes[_sh].mods.push({ stat: 'acc', val: Math.min(50, (state.round - 11) * 12), dur: 1, label: '破局专注' });
            if ((aliveHeroes[_sh].shield || 0) > 0) aliveHeroes[_sh].shield = Math.floor(aliveHeroes[_sh].shield * 0.5);
            if ((aliveHeroes[_sh].tempShield || 0) > 0) aliveHeroes[_sh].tempShield = Math.floor(aliveHeroes[_sh].tempShield * 0.35);
          }
        }
      } else if (e.tier !== 'boss' && state.round >= ((state._encType === 'elite' || aliveEnemies.some(u => u && u.tier === 'elite')) ? 8 : 12)) {
        const _isEliteClose = state._encType === 'elite' || aliveEnemies.some(u => u && u.tier === 'elite');
        const _fatStart = _isEliteClose ? 8 : 12;
        const _fatStep = state.round - (_fatStart - 1);
        const _fatDmg = _isEliteClose ? Math.min(200, _fatStep * 22) : Math.min(250, _fatStep * 30);
        const _fatShred = _isEliteClose ? Math.min(90, _fatStep * 20) : Math.min(75, _fatStep * 15);
        const _fatDodgeShred = _isEliteClose ? Math.min(80, _fatStep * 18) : _fatShred;
        e.mods.push({ stat: 'dmgPct', val: _fatDmg, dur: 1, label: _isEliteClose ? '精英力竭破绽' : '持久战疲劳' });
        e.mods.push({ stat: 'prot', val: -_fatShred, dur: 1, label: '疲劳破甲' });
        e.mods.push({ stat: 'dodge', val: -_fatDodgeShred, dur: 1, label: '疲劳失衡' });
        if ((e.shield || 0) > 0) e.shield = Math.floor(e.shield * 0.5);
        if (_isEliteClose && state.round >= 10 && !e.dead && !e.isCorpse && e.hp > 1) {
          const _erode = Math.max(6, Math.round((e.maxHp || 100) * Math.min(0.18, 0.06 + (state.round - 10) * 0.025)));
          e.hp = Math.max(1, e.hp - _erode);
        }
        if (i === 0) {
          const _heroCloseDmg = _isEliteClose ? Math.min(420, _fatStep * 45 + 30) : (_fatDmg + 25);
          const _heroCloseAcc = _isEliteClose ? Math.min(60, _fatStep * 14) : Math.min(45, _fatStep * 10);
          const _heroCloseCrit = _isEliteClose ? Math.min(40, _fatStep * 8) : 0;
          for (let _sh = 0; _sh < aliveHeroes.length; _sh++) {
            aliveHeroes[_sh].mods.push({ stat: 'dmgPct', val: _heroCloseDmg, dur: 1, label: _isEliteClose ? '收官处决' : '持久战决意' });
            aliveHeroes[_sh].mods.push({ stat: 'acc', val: _heroCloseAcc, dur: 1, label: '破局专注' });
            if (_heroCloseCrit > 0) aliveHeroes[_sh].mods.push({ stat: 'crit', val: _heroCloseCrit, dur: 1, label: '收官破绽' });
            if (state.round >= 12 && (aliveHeroes[_sh].shield || 0) > 0) aliveHeroes[_sh].shield = Math.floor(aliveHeroes[_sh].shield * 0.5);
            if (state.round >= 10 && (aliveHeroes[_sh].tempShield || 0) > 0) aliveHeroes[_sh].tempShield = Math.floor(aliveHeroes[_sh].tempShield * 0.35);
          }
        }
      }
      if (state.round >= 16 && !e.dead && !e.isCorpse) {
        const _sdStep = state.round - 15;
        const _sdDmg = Math.min(500, _sdStep * 65);
        e.mods.push({ stat: 'dmgPct', val: _sdDmg, dur: 1, label: '超载坍缩' });
        e.mods.push({ stat: 'acc', val: 45, dur: 1, label: '超载必中' });
        e.mods.push({ stat: 'prot', val: -90, dur: 1, label: '超载碎甲' });
        e.mods.push({ stat: 'dodge', val: -90, dur: 1, label: '超载失衡' });
        if (state.round >= 18) { e.shield = 0; e.tempShield = 0; e.stunned = 0; }
        else { if ((e.shield || 0) > 0) e.shield = Math.floor(e.shield * 0.35); if ((e.tempShield || 0) > 0) e.tempShield = Math.floor(e.tempShield * 0.35); }
        if (e.hp > 1) e.hp = Math.max(1, e.hp - Math.max(8, Math.round((e.maxHp || 100) * Math.min(0.22, 0.08 + _sdStep * 0.03))));
        if (i === 0) {
          for (let _sh = 0; _sh < aliveHeroes.length; _sh++) {
            aliveHeroes[_sh].mods.push({ stat: 'dmgPct', val: _sdDmg, dur: 1, label: '超载坍缩' });
            aliveHeroes[_sh].mods.push({ stat: 'acc', val: 45, dur: 1, label: '超载必中' });
            if (state.round >= 18) { aliveHeroes[_sh].shield = 0; aliveHeroes[_sh].tempShield = 0; }
          }
        }
      }
      if (e.tier === 'boss' && !e.dead && !e.isCorpse) {
        const _bcDiff = (state.difficulty && state.difficulty.id) || 'apprentice';
        if (_bcDiff === 'champion' || _bcDiff === 'darkest') {
          if (e.bossChargeArmed) {
            e.bossChargeArmed = false;
            const _bcDmg = _bcDiff === 'darkest' ? 5 : 3;
            const _bcStr = _bcDiff === 'darkest' ? 5 : 3;
            e.mods = e.mods || [];
            e.mods.push({ stat: 'dmgPct', val: _bcDiff === 'darkest' ? 20 : 12, dur: 1, label: '高危蓄力释放' });
            for (let _bhi = 0; _bhi < aliveHeroes.length; _bhi++) {
              const _bh = aliveHeroes[_bhi];
              const _chip = Math.max(0, Math.min((_bh.hp || 1) - 1, _bcDmg));
              if (_chip > 0) _bh.hp -= _chip;
              applyStress(state, _bh, _bcStr, '高危蓄力威压');
            }
            logEvent(state, _isCombatEn(state) ? `💥 [Charge Unleashed] ${_uName(e, true)}'s charge was not interrupted by [Stun/Mark], dealing ${_bcDmg} piercing DMG + ${_bcStr} Stress!` : `💥 [高危蓄力释放] ${e.zh_name} 蓄力未被【眩晕/标记】打断，释放穿甲重击（${_bcDmg}伤 + ${_bcStr}压）！`);
          } else if ((_bcDiff === 'darkest' && ((state.escalation && state.escalation.gameWeek) || state.gameWeek || 1) >= 14 && state.round >= 4 && (state.round - 4) % 3 === 0) || (_bcDiff === 'champion' && ((state.escalation && state.escalation.gameWeek) || state.gameWeek || 1) >= 16 && state.round >= 4 && (state.round - 4) % 4 === 0)) {
            e.bossChargeArmed = true;
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:boss_charge_warn', { u: e, name: e.zh_name || e.id, kind: 'high_week_charge' });
            }
            logEvent(state, _isCombatEn(state) ? `⚡ [High-Threat Charge] ${_uName(e, true)} is charging a piercing finisher! Interrupt with [Stun] or [Mark] this turn for 12% break backlash!` : `⚡ [高危蓄力] ${e.zh_name} 正在凝聚破甲终结技！本回合手动使用【眩晕】或【标记】打断可触发 12% 破防反噬！`);
          }
        }
      }
      if (e.tier === 'boss' && e.bossTelegraph) {
        const tg = e.bossTelegraph;
        const hasGuardingHero = aliveHeroes.some(h => !!h.guardingUid);
        if (e.stunned) {
          tryCounterBossTelegraph(state, e, '眩晕打断');
        } else if (tg.tier === 2 && hasGuardingHero) {
          tryCounterBossTelegraph(state, e, '铁壁护卫');
        } else if (tg.turnsLeft <= 0) {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:boss_telegraph', { u: e, unitUid: e.uid, tier: tg.tier || 1, id: tg.id, unleashed: true });
        e.bossTelegraph = null;
          e.mods = (e.mods || []).filter(m => m.label !== '蓄力神甲');
          e.mods.push({ stat: 'dmgPct', val: 28, dur: 1, label: tg.zh });
          for (let hi = 0; hi < aliveHeroes.length; hi++) applyStress(state, aliveHeroes[hi], 6, tg.zh);
          logEvent(state, _isCombatEn(state) ? `💥 [Telegraph Unleashed] ${_uName(e, true)} unleashed [${tg.en || tg.zh}] (+28% DMG, party +6 Stress)!` : `💥 [阶段预警释放] ${e.zh_name} 释放【${tg.zh}】，伤害 +28% 且全队压力 +6！`);
        } else {
          tg.turnsLeft -= 1;
        }
      }
    }

    const queue = [];
    if (checkVictoryOrDefeat(state)) return;
    const allActors = aliveHeroes.concat(aliveEnemies);
    for (let i = 0; i < allActors.length; i++) {
      const u = allActors[i];
      const baseInit = getStat(u, 'spd', state) + randInt(state.rng, 1, 8);
      const acts = u.actionsPerTurn || 1;
      for (let a = 0; a < acts; a++) queue.push({ uid: u.uid, side: u.side, init: baseInit - a * 5, actionIndex: a });
    }
    if (state.round === 1 && state.surprisedEnemies) {
      queue.sort((a, b) => (a.side === b.side ? b.init - a.init : (a.side === 'hero' ? -1 : 1)));
    } else if (state.round === 1 && state.ambushed) {
      queue.sort((a, b) => (a.side === b.side ? b.init - a.init : (a.side === 'enemy' ? -1 : 1)));
    } else {
      queue.sort((a, b) => b.init - a.init);
    }
    state.heroes.forEach(h => {
      if (!h.dead && h.progMods && h.progMods.stressPerTurn) {
        applyStress(state, h, h.progMods.stressPerTurn, '疾病折磨');
      }
    });
    state.turnQueue = queue;
    state.currentTurn = null;
    assignAllEnemyIntents(state);
  }

  function findUnit(state, uid) {
    for (let i = 0; i < state.heroes.length; i++) if (state.heroes[i].uid === uid) return state.heroes[i];
    for (let i = 0; i < state.enemies.length; i++) if (state.enemies[i].uid === uid) return state.enemies[i];
    return null;
  }

  function applyStress(state, hero, rawAmount, sourceLabel) {
    if (!state || typeof state !== 'object') state = { torch: 75, log: [], stats: { totalStressDealt: 0 } };
    if (!hero || hero.dead || hero.side !== 'hero' || !Number.isFinite(rawAmount) || rawAmount === 0) return 0;
    if (!Number.isFinite(hero.stress)) hero.stress = 0;
    let amt = rawAmount;
    if (amt > 0) {
      const tb = getTorchBracket(state.torch, state.torchBrackets) || {};
      const _tbMul = Number.isFinite(tb.stressMul) ? tb.stressMul : 1;
      const _diffMul = (state.difficulty && Number.isFinite(state.difficulty.stressMul)) ? state.difficulty.stressMul : 1;
      const _modStress = state.modSettings ? clamp(Number(state.modSettings.stressGainMul) || 1, 0.25, 2.5) : 1;
      let mul = _tbMul * _diffMul * _modStress;
      if (state.region && state.region.mechanic && state.region.mechanic.id === 'eldritch_whisper') mul *= 1.2;
      if (state.dailySeed && state.dailySeed.mutator && state.dailySeed.mutator.id === 'blood_pact') mul *= 1.15; /* daily_blood_pact_stress */
      const pmS = hero.progMods || {};
      if (state.torch < 50 && pmS.lowLightStressVuln) mul *= (1 + pmS.lowLightStressVuln / 100);
      if (state.torch >= 75 && pmS.highLightStressRes) mul *= Math.max(0.4, 1 - pmS.highLightStressRes / 100);
      let _effStressRes = getStat(hero, 'stressResist', state);
      if (hasEquipTrait(hero, 'vanguard_wall') && hero.rank <= 2) _effStressRes += 15;
      if (hasEquipTrait(hero, 'radiant_grace') && state && state.torch >= 75) _effStressRes += 20;
      if (hasClassSetFx(hero, 'cls_llama_chord') || hasClassSetFx(hero, 'cls_conch_aria')) _effStressRes += 18;
      if (_effStressRes) mul *= Math.max(0.25, 1 - _effStressRes / 100);
      if (hero.stressTakenPct) mul *= Math.max(0.5, 1 + hero.stressTakenPct / 100);
      if (hero.resolveState && hero.resolveState.stressMod) mul *= (1 + hero.resolveState.stressMod / 100);
      mul = clamp(mul, 0.25, 6.5);
      amt = Math.max(1, Math.round(amt * mul));
      state.stats.totalStressDealt += amt;
    }
    const prev = hero.stress;
    hero.stress = clamp(hero.stress + amt, 0, 200);
    const _enLog = _isCombatEn(state);
    if (hero.stress <= 0 && hero.resolveState && hero.resolveState.type === 'affliction') {
      const oldAf = _enLog ? (hero.resolveState.en || hero.resolveState.zh || 'Affliction') : (hero.resolveState.zh || '折磨');
      hero.resolveState = null;
      logEvent(state, _enLog ? `🌿 [Clear Mind] ${_uName(hero, true)}'s stress reached 0, shaking off [${oldAf}]!` : `🌿 [心境澄明] ${hero.zh_name} 压力归零，摆脱了「${oldAf}」！`);
    }

    if (hero.stress >= 100 && !hero.resolveState) {
      const virtueChance = clamp(0.25 + ((hero.virtueBonus || 0) / 100), 0.10, 0.75);
      let rs = null;
      if (global && global.DDSystems && typeof global.DDSystems.rollResolveCheck === 'function') {
        rs = global.DDSystems.rollResolveCheck(hero, virtueChance * 100, state.rng);
      } else if (state.rng() < virtueChance) {
        rs = Object.assign({ type: 'virtue' }, VIRTUES[Math.floor(state.rng() * VIRTUES.length)]);
        hero.resolveState = rs; hero.stress = 45;
      } else {
        rs = Object.assign({ type: 'affliction' }, AFFLICTIONS[Math.floor(state.rng() * AFFLICTIONS.length)]);
        hero.resolveState = rs;
      }
      const isV = rs && rs.type === 'virtue';
      if (isV) {
        hero.stress = Math.min(hero.stress, 45);
        logEvent(state, _enLog ? `✨ [Virtue] ${_uName(hero, true)} became [${rs.en || rs.zh}]! Stress dropped to 45!` : `✨ [美德觉醒] ${hero.zh_name} 展现出「${rs.zh}」！压力骤降至 45！`);
      } else {
        logEvent(state, _enLog ? `😱 [Affliction] ${_uName(hero, true)} became [${(rs && (rs.en || rs.zh)) || 'Afflicted'}]!` : `😱 [精神折磨] ${hero.zh_name} 陷入了「${(rs && rs.zh) || '折磨'}」！`);
      }
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:resolve', { u: hero, unitUid: hero.uid, isVirtue: isV, resolve: hero.resolveState });
      }
    }

    if (hero.stress >= 200) {
      if (state.modSettings && state.modSettings.noHeartAttack) {
        hero.stress = 199;
        logEvent(state, _enLog ? `💢 [Max Stress] ${_uName(hero, true)} hit mental limit (Heart Attack disabled in settings).` : `💢 [压力上限] ${hero.zh_name} 达到精神极限（全局设置已关闭心脏骤停）。`);
        return amt;
      }
      if (hero.resolveState && hero.resolveState.type === 'virtue') {
        hero.stress = 0;
        hero.resolveState = null;
        logEvent(state, _enLog ? `✨ [Virtue Shield] ${_uName(hero, true)} expended Virtue to negate Heart Attack; stress reset to 0!` : `✨ [美德护心] ${hero.zh_name} 耗尽美德庇护抵消了心脏骤停，压力归零！`);
        return amt;
      }
      logEvent(state, _enLog ? `💔 [Heart Attack] ${_uName(hero, true)}'s mind shattered!` : `💔 [心脏骤停] ${hero.zh_name} 精神彻底崩溃！`);
      if (hero.deathsDoor || hero.hp <= 0) {
        if (hero.deathblowImmunity > 0) {
          hero.stress = 170;
          logEvent(state, _enLog ? `🛡️ [Deathblow Immunity] ${_uName(hero, true)} negated Heart Attack with Deathblow Immunity!` : `🛡️ [濒死护佑] ${hero.zh_name} 凭借免死护佑抵消了心脏骤停！`);
        } else {
          const allowGrace = !state.modSettings || state.modSettings.deathsDoorGrace !== false;
          if (allowGrace && !hero.deathDoorGraceUsed) {
            hero.deathDoorGraceUsed = true;
            hero.stress = 170;
            logEvent(state, _enLog ? `🛡️ [Indomitable Will] ${_uName(hero, true)} endured their first Heart Attack!` : `🛡️ [不屈意志] ${hero.zh_name} 强忍剧痛撑过了首次心脏骤停！`);
          } else {
            killUnit(state, hero, null, false, '心脏骤停');
          }
        }
      } else {
        hero.hp = 0;
        hero.deathsDoor = true;
        hero.stress = 165;
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:deaths_door', { u: hero, unitUid: hero.uid, torch: state.torch, reason: 'heart_attack' });
        }
      }
    }
    return amt;
  }

  function killUnit(state, target, killer, isCritOrDot, reason) {
    if (target.dead) return;
    if (killer && killer.side === 'hero' && !killer.dead && target.side === 'enemy' && !target.isCorpse) {
      if (hasEquipImplicit(killer, 'myt_mh_weapon')) {
        applyStress(state, killer, -5, '冥王收割');
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
      if (hasEquipImplicit(killer, 'myt_me_armor')) {
        killer.shield = Math.min(Math.round((killer.maxHp || 50) * 0.6), (killer.shield || 0) + Math.max(4, Math.round((killer.maxHp || 50) * 0.10)));
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
    }
    if (killer && killer.side === 'hero' && !killer.dead && target.side === 'enemy' && !target.isCorpse && hasEquipImplicit(killer, 'imp_mh_acc')) {
      const _mhHeal = Math.max(1, Math.round((killer.maxHp || 40) * 0.08));
      applyHeal(state, killer, _mhHeal);
      applyStress(state, killer, -4, '冥火噬魂');
    }
    if (killer && killer.side === 'hero' && !killer.dead && target.side === 'enemy' && !target.isCorpse) dispatchSetProcs(state, 'on_kill', { unit: killer, target });
    if (target.side === 'hero') {
      target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' });
      target.hp = 0;
      target.guardingUid = null;
      target.guardedByUid = null;
      target.guardDur = 0;
      target.deathCause = reason || '致死打击';
      for (let i = 0; i < state.heroes.length; i++) {
        if (state.heroes[i].guardedByUid === target.uid) {
          state.heroes[i].guardedByUid = null;
          state.heroes[i].guardDur = 0;
        }
        if (state.heroes[i].guardingUid === target.uid) {
          state.heroes[i].guardingUid = null;
        }
      }
      logEvent(state, _isCombatEn(state) ? `⚰️ ${_uName(target, true)} suffered Permadeath (${target.deathCause})!` : `⚰️ ${target.zh_name} 永久阵亡（${target.deathCause}）！`);
      compactSide(state.heroes);
      return;
    }

    if (target.isCorpse) {
      target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' });
      target.hp = 0;
      logEvent(state, _isCombatEn(state) ? `💀 ${_uName(target, true)}'s corpse was shattered!` : `💀 ${target.zh_name} 的残骸被彻底击碎！`);
      compactSide(state.enemies);
      return;
    }

    state.stats.kills += 1;
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:lethal_kill', { u: target, killer: killer || null, isBoss: target.tier === 'boss' });
    }
    // M4_R56: Kimi marked-kill hunt chain passive
    if (killer && killer.side === 'hero' && killer.id === 'kimi_moon' && !killer.isDegraded && (target.marked || 0) > 0) {
      if (killer._activeSkillId !== 'kim_3') {
        state.stats.goldEarned += 120;
      }
      if (killer.cooldowns) {
        for (const _ck in killer.cooldowns) killer.cooldowns[_ck] = 0;
      }
      const _nextFoe = (state.enemies || [])
        .filter((u) => u && !u.dead && !u.isCorpse && u.uid !== target.uid && (u.hp || 0) > 0)
        .sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
      if (_nextFoe) _nextFoe.marked = Math.max(_nextFoe.marked || 0, 2);
      killer.huntChainReady = true;
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:sig_mechanic', { heroId: 'kimi_moon', unitUid: killer.uid, mechanic: 'huntChain', kind: 'kill_reset', val: 1, evoStage: killer.evoStage || 0 });
      }
      logEvent(state, _isCombatEn(state) ? `🎯 [Bounty Chain] ${_uName(killer, true)} slew marked ${_uName(target, true)}: ${killer._activeSkillId !== 'kim_3' ? '+120G, ' : ''}all CDs reset${_nextFoe ? `, Mark passed 2T to ${_uName(_nextFoe, true)}` : ''}, next attack +15% CRIT!` : `🎯 [连杀追猎] ${killer.zh_name} 击杀标记目标 ${target.zh_name}：${killer._activeSkillId !== 'kim_3' ? '+120G、' : ''}全技能冷却清零${_nextFoe ? `、标记顺延2T至${_nextFoe.zh_name}` : ''}，并获得下次攻击暴击+15%！`);
    }

    for (let i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].guardedByUid === target.uid) {
        state.enemies[i].guardedByUid = null;
        state.enemies[i].guardDur = 0;
      }
      if (state.enemies[i].guardingUid === target.uid) state.enemies[i].guardingUid = null;
    }

    if (target.leavesCorpse && (!state.modSettings || state.modSettings.corpsesEnabled !== false) && !isCritOrDot && !target.isCorpse) {
      target.isCorpse = true;
      target.maxHp = Math.max(8, Math.round(10 * state.difficulty.hpMul));
      target.hp = target.maxHp;
      target.corpseTurns = 3;
      target.dots = [];
      target.mods = [];
      target.stunned = false;
      target.riposte = null;
      logEvent(state, _isCombatEn(state) ? `💀 ${_uName(target, true)} fell and left a corpse.` : `💀 ${target.zh_name} 倒下并化为尸体占位。`);
    } else {
      target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' });
      target.hp = 0;
      logEvent(state, _isCombatEn(state) ? `💥 ${_uName(target, true)} was obliterated!` : `💥 ${target.zh_name} 被彻底消灭！`);
      compactSide(state.enemies);
    }

    if (killer && killer.side === 'hero' && !killer.dead && state.region && state.region.mechanic && state.region.mechanic.id === 'yokai_miasma') {
      applyStress(state, killer, 6, '百鬼怨念');
      if (state.rng() < 0.40) killer.mods.push({ stat: 'res_debuff', val: -10, dur: 2, label: '怨咒' });
    }
  }

  function applyDamage(state, target, rawDmg, opts) {
    if (!Number.isFinite(rawDmg)) rawDmg = 1;
    const { killer = null, isCrit = false, isDot = false, armorPierce = false, sourceLabel = '' } = opts || {};
    if (!target || target.dead) return 0;

    let dmg = Math.max(1, Math.round(rawDmg));
    if (state && state.dailySeed && state.dailySeed.mutator) { /* daily_mutator_dmg */
      const _dmId = state.dailySeed.mutator.id;
      const _sl = String(sourceLabel || '');
      const _o = opts || {};
      if (_dmId === 'ember_surge' && (_o.dotType === 'burn' || _o.elem === 'burn' || _sl.indexOf('灼烧') !== -1 || _sl.indexOf('燃烧') !== -1)) {
        dmg = Math.max(1, Math.round(dmg * 1.25));
      } else if (_dmId === 'frost_conduct' && (_o.reactionKey === 'superconduct' || _sl.indexOf('超导') !== -1)) {
        dmg = Math.max(1, Math.round(dmg * 1.30));
      } else if (_dmId === 'blood_pact' && (_o.dotType === 'bleed' || _o.elem === 'bleed' || _sl.indexOf('流血') !== -1)) {
        dmg = Math.max(1, Math.round(dmg * 1.20));
      } else if (_dmId === 'aegis_bastion' && target.side === 'enemy' && target.tier === 'boss' && (target.shield || 0) > 0) {
        dmg = Math.max(1, Math.round(dmg * 0.85));
      } else if (_dmId === 'desperate_edge' && killer && killer.side === 'hero' && killer.hp > 0 && killer.hp < (killer.maxHp || 1) * 0.5) {
        dmg = Math.max(1, Math.round(dmg * 1.28));
      }
    }
    const pierceRatio = armorPierce === true ? 1 : (typeof armorPierce === 'number' ? clamp(armorPierce, 0, 1) : 0);
    if (pierceRatio < 1 && !isDot && !target.isCorpse) {
      const prot = getStat(target, 'prot', state) * (1 - pierceRatio);
      dmg = Math.max(1, Math.round(dmg * (1 - prot / 100)));
    }
    if (target.side === 'enemy' && !isDot && !target.isCorpse && target.platedStacks > 0 && pierceRatio < 0.35) {
      target.platedStacks -= 1;
      dmg = Math.max(1, Math.round(dmg * 0.60));
    }
    if (!isDot && !target.isCorpse) {
      if (target.vulnerable > 0) dmg = Math.max(1, Math.round(dmg * 1.25));
      if (target.isBroken && (target.breakVuln || 0) > 0) dmg = Math.max(1, Math.round(dmg * (1 + target.breakVuln)));
      if (target.blockStacks > 0) {
        target.blockStacks -= 1;
        dmg = Math.max(1, Math.round(dmg * 0.55));
        logEvent(state, _isCombatEn(state) ? `🛡️ [Block] ${_uName(target, true)} consumed 1 Block (-45% DMG, ${target.blockStacks} left)!` : `🛡️ [格挡] ${target.zh_name} 消耗1层格挡减免45%伤害（剩余${target.blockStacks}层）！`);
      }
      if ((target.dazedFlaw || 0) > 0) {
        dmg = Math.max(1, Math.round(dmg * 1.20));
      }
      if (target.side === 'hero' && (target.mistDeflect || 0) > 0) {
        target.mistDeflect = Math.max(0, (target.mistDeflect || 0) - 1);
        dmg = Math.max(1, Math.round(dmg * 0.80));
        logEvent(state, _isCombatEn(state) ? `🌫️ [Mist Deflect] ${_uName(target, true)} negated CRIT and reduced DMG by 20%!` : `🌫️ [雾影偏折] ${target.zh_name} 消耗1层雾影偏折，免疫暴击并减免20%伤害！`);
      }
      if (typeof DDBattlefieldPrimitives !== 'undefined' && sourceLabel !== '地形触发') {
        if (killer && !killer.dead && typeof DDBattlefieldPrimitives.triggerTileZoneOnStrike === 'function') {
          DDBattlefieldPrimitives.triggerTileZoneOnStrike(state, target, killer);
        }
        if (dmg > 0 && typeof DDBattlefieldPrimitives.resolveLinkOnDamage === 'function') {
          DDBattlefieldPrimitives.resolveLinkOnDamage(state, target, dmg);
        }
      }
      if (target.thorns > 0 && killer && !killer.dead && killer.uid !== target.uid && sourceLabel !== '荆棘反伤') {
        const isBulwark = target.side === 'hero' && target.evoDoctrineId === 'thorns_bulwark';
        const refl = Math.max(1, Math.round(dmg * (isBulwark ? 0.3375 : 0.25)));
        killer.hp = Math.max(1, killer.hp - refl);
        if (isBulwark) {
          pushUniqueMod(target, { stat: 'prot', val: 4, dur: 2, label: '荆棘壁垒', sourceKey: 'evo_thorns:prot' });
        }
        logEvent(state, _isCombatEn(state) ? `🌵 [Thorns] ${_uName(target, true)} reflected ${refl} DMG to ${_uName(killer, true)}${isBulwark ? ' (+4% PROT)' : ''}!` : `🌵 [荆棘反伤] ${target.zh_name} 反弹 ${refl} 点伤害给 ${killer.zh_name}${isBulwark ? '（荆棘壁垒护甲+4%）' : ''}！`);
      }
    }
    if (target.side === 'hero' && !isDot && killer && killer.side === 'enemy' && !killer.dead) {
      if (hasEquipImplicit(target, 'myt_nf_armor') && killer && !killer.dead) {
        killer.slow = Math.max(killer.slow || 0, 1); pushUniqueMod(killer, { stat: 'spd', val: -1, dur: 1, label: '永冻王甲', sourceKey: 'myt_nf_armor:spd' });
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
      if (hasEquipImplicit(target, 'myt_mh_armor') && target.deathsDoor && !target._mytMhArmorUsed) {
        target._mytMhArmorUsed = true;
        applyHeal(state, target, Math.max(3, Math.round((target.maxHp || 40) * 0.10)), { floorOne: true });
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
        return dmg;
      }
      if (hasEquipImplicit(target, 'myt_ac_armor') && (state.torch != null ? state.torch : 100) >= 75) {
        target.shield = Math.min(Math.round((target.maxHp || 50) * 0.6), (target.shield || 0) + 2);
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
      if (hasEquipImplicit(target, 'myt_me_acc') && (state.torch != null ? state.torch : 100) <= 45) {
        target.shield = Math.min(Math.round((target.maxHp || 50) * 0.6), (target.shield || 0) + 2);
        if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
      }
      if (hasEquipImplicit(target, 'myt_ra_armor') && killer && Array.isArray(killer.mods)) {
        const bi = killer.mods.findIndex(m => m && m.val > 0 && !m.unpurgeable);
        if (bi !== -1) { killer.mods.splice(bi, 1); if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1; }
      }
      if (hasEquipImplicit(target, 'imp_ra_armor')) pushUniqueMod(killer, { stat: 'acc', val: -8, dur: 2, label: '旧日侵蚀', sourceKey: 'imp_ra_armor:acc' });
      if (hasEquipImplicit(target, 'imp_nf_armor')) killer.slow = Math.max(killer.slow || 0, 1);
      dispatchSetProcs(state, 'on_hurt', { unit: target, attacker: killer, dmg });
      if (hasEquipImplicit(target, 'imp_mh_armor') && target.deathsDoor) {
        dmg = Math.max(1, Math.round(dmg * 0.80));
        if (!target.riposte) target.riposte = { dur: 1, dmgMod: 0.75, acc: 90 };
      }
      if (hasEquipImplicit(target, 'imp_me_armor') && sourceLabel !== '黑曜血铠') {
        if (Array.isArray(killer.dots)) killer.dots.push({ type: 'bleed', dmg: 2, dur: 2 });
        if (!target.dead && target.hp > 0) applyHeal(state, target, Math.max(1, Math.round((target.maxHp || 30) * 0.03)));
      }
    }
    if (target.side === 'hero' && isCrit && !isDot && target.eqBonus && target.eqBonus.critTakenPct > 0) {
      dmg = Math.max(1, Math.round(dmg * (1 + target.eqBonus.critTakenPct / 100)));
    }
    // M6_B45_R208: Week 0/1 Apprentice R1-R3 Lv.1 anti-oneshot crit/hit cap (prevents 50-DMG crit instant Death's Door)
    if (state && state._week1OpeningGuard && (state.round || 0) <= 3 && !isDot && target.side === 'hero' && (target.level || 0) <= 1 && killer && killer.side === 'enemy') {
      const _w1Cap = Math.max(1, Math.floor((target.maxHp || 36) * 0.58));
      if (dmg > _w1Cap) {
        dmg = _w1Cap;
      }
    }

    if (target.side === 'hero') {
      // P0: Manual command tactical defense (-16% incoming enemy direct hit damage) so HUMAN >= AUTO without Death's Door spirals
      if (!isDot && killer && killer.side === 'enemy' && (target._manualCmdActive || (state && state._manualCommandUsed))) {
        dmg = Math.max(1, Math.round(dmg * 0.84));
      }
      if (!isDot && (target.tideWaveMit || 0) > 0) {
        dmg = Math.max(1, Math.round(dmg * 0.82));
      }
      if (!isDot && (target.tempShield || 0) > 0 && dmg > 0) {
        const _abs = Math.min(target.tempShield, dmg);
        target.tempShield -= _abs;
        dmg -= _abs;
        if (_abs > 0) {
          target._fxShieldAbsorb = (target._fxShieldAbsorb || 0) + _abs;
          if (target.tempShield <= 0) target._fxShieldShattered = true;
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit(target.tempShield <= 0 ? 'combat:shield_shatter' : 'combat:shield_absorb', { u: target, absorbed: _abs, remaining: target.tempShield });
          }
          logEvent(state, _isCombatEn(state) ? `🌊 [Tidal Shield] ${_uName(target, true)} absorbed ${_abs} DMG (${target.tempShield} left)!` : `🌊 [蓄潮护盾] ${target.zh_name} 吸收 ${_abs} 伤害（余盾 ${target.tempShield}）！`);
          if (target.tempShield <= 0 && !target.dead) {
            dispatchSetProcs(state, 'on_shield_shatter', { unit: target, attacker: killer, absorbed: _abs });
          }
        }
        if (dmg <= 0) return 0;
      }
      if (!isDot && (target.shield || 0) > 0 && dmg > 0) {
        const _sAbs = Math.min(target.shield, dmg);
        target.shield -= _sAbs;
        dmg -= _sAbs;
        if (state && state.stats) state.stats.shieldAbsorbed = (state.stats.shieldAbsorbed || 0) + _sAbs;
        if (_sAbs > 0) logEvent(state, _isCombatEn(state) ? `🛡️ [Shield Absorbed] ${_uName(target, true)} absorbed ${_sAbs} DMG (${target.shield} left)!` : `🛡️ [护盾吸收] ${target.zh_name} 吸收 ${_sAbs} 伤害（余盾 ${target.shield}）！`);
        if (dmg <= 0) return 0;
      }
      if (target.id === 'ds_whale' && !target.isDegraded && dmg > 0) {
        const _wasIntercept = Boolean(target._lastGuardIntercept);
        const _bankRatio = _wasIntercept ? 0.50 : 0.35;
        target._lastGuardIntercept = false;
        const _cap = Math.max(30, Math.round((target.maxHp || 50) * 0.85));
        const _banked = Math.max(1, Math.round(dmg * _bankRatio));
        target.tidePool = Math.min(_cap, (target.tidePool || 0) + _banked);
        if (_wasIntercept && killer && killer.side === 'enemy' && !killer.dead && !killer.isCorpse && sourceLabel !== '蓄潮反震') {
          const _cDmg = Math.max(5, Math.round(target.tidePool * 0.55));
          applyDamage(state, killer, _cDmg, { killer: target, sourceLabel: '蓄潮反震' });
        }
        if (state && state.stats) state.stats.tidePoolBanked = (state.stats.tidePoolBanked || 0) + _banked;
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:sig_mechanic', { heroId: 'ds_whale', unitUid: target.uid, mechanic: 'tidePool', val: target.tidePool, evoStage: target.evoStage || 0 });
        }
      }
      state.stats.totalDamageToHeroes += dmg;
      if (target.id === 'grok_vamp' && !target.isDegraded && (target.bloodChalices || 0) >= 3 && (target.deathsDoor || target.hp - dmg <= 0)) {
        target.bloodChalices = 0;
        target.chaliceCheatDeathReady = false;
        target.deathsDoor = false;
        const _saveHeal = Math.max(6, Math.round((target.maxHp || 40) * 0.28));
        applyHeal(state, target, Math.max(1, _saveHeal), { skipDeathsDoor: true, ignoreGrievous: true });
        if (state && state.stats) state.stats.bloodChaliceSaves = (state.stats.bloodChaliceSaves || 0) + 1;
        logEvent(state, _isCombatEn(state) ? `🍷 [Blood Chalice Save] ${_uName(target, true)} spent 3 Blood Chalices to cheat Death's Door and restored ${_saveHeal} HP!` : `🍷 [血杯免死] ${target.zh_name} 耗3血杯免死门一次，恢复 ${_saveHeal} 生命！`);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:sig_mechanic', { heroId: 'grok_vamp', unitUid: target.uid, mechanic: 'bloodChalices', kind: 'save', val: 0, evoStage: target.evoStage || 0 });
        }
        return dmg;
      }
      if (target.deathsDoor) {
        if (target.deathblowImmunity > 0) {
          logEvent(state, _isCombatEn(state) ? `🛡️ [Deathblow Immunity] ${_uName(target, true)} negated a lethal blow!` : `🛡️ [玉碎护佑] ${target.zh_name} 免疫了致死打击！`);
          return dmg;
        }
        const _allowDdGrace = !state.modSettings || state.modSettings.deathsDoorGrace !== false;
        if (_allowDdGrace && !target.deathDoorGraceUsed) {
          target.deathDoorGraceUsed = true;
          logEvent(state, _isCombatEn(state) ? `🛡️ [Indomitable Will] ${_uName(target, true)} defied their first Deathblow!` : `🛡️ [不屈意志] ${target.zh_name} 凭求生执念硬抗了首次濒死致死打击！`);
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:deaths_door_save', { u: target, unitUid: target.uid, kind: 'grace', resistPct: 100 });
          }
          return dmg;
        }
        state.stats.deathsDoorChecks += 1;
        const _modDbBonus = state.modSettings ? Number(state.modSettings.ddResistBonus || 0) : 0;
        const _manualDbBonus = (target._manualCmdActive || (state && state._manualCommandUsed)) ? 8 : 0;
        const _effDbRes = clamp((target.deathblowResist || 67) + (hasEquipTrait(target, 'deaths_defiance') ? 12 : 0) + _modDbBonus + _manualDbBonus, 25, 87);
        if (state.rng() * 100 >= _effDbRes) {
          const causeStr = killer ? `被${killer.zh_name}击杀` : (isDot ? '流血/剧毒失血' : '致死打击');
          killUnit(state, target, killer, isCrit || isDot, causeStr);
        } else {
          logEvent(state, _isCombatEn(state) ? `🛡️ [Deathblow Resist] ${_uName(target, true)} resisted a lethal blow! (DBR ${_effDbRes}%)` : `🛡️ [濒死抵抗] ${target.zh_name} 顶住了致死一击！（抗死门 ${_effDbRes}%）`);
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:deaths_door_save', { u: target, unitUid: target.uid, kind: 'resist', resistPct: _effDbRes });
          }
        }
        return dmg;
      }
      if (state.isBoss && state.round >= 10) dmg = Math.round(dmg * Math.min(2.4, 1 + (state.round - 9) * 0.50));
      target.hp = Math.max(0, target.hp - dmg);
      if (target.hp === 0) {
        target.deathsDoor = true;
        logEvent(state, _isCombatEn(state) ? `☠️ ${_uName(target, true)} hit 0 HP — DEATH'S DOOR!` : `☠️ ${target.zh_name} 生命归零，进入「濒死之门」！`);
        try {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:deaths_door', { u: target, torch: state.torch });
          }
        } catch (_eDdEv) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eDdEv); }
      }
    } else {
      if (state.isBoss && state.round >= 10) dmg = Math.round(dmg * Math.min(2.8, 1 + (state.round - 9) * 0.75));
      state.stats.totalDamageToEnemies += dmg;
      let nextHp = Math.max(0, target.hp - dmg);
      if (target.tier === 'boss' && target.phase === 1) {
        if (state.difficulty && state.difficulty.id === 'champion') {
          const p2Floor = Math.floor(target.maxHp * 0.46);
          if (nextHp < p2Floor) nextHp = p2Floor;
        } else if (nextHp <= 0) {
          nextHp = Math.max(1, Math.floor(target.maxHp * 0.35));
        }
      }
      target.hp = nextHp;
      if (target.tier === 'boss' && target.hp > 0) {
        const hpRatio = target.hp / target.maxHp;
        const tgList = (typeof DDBossAiMechs !== 'undefined' && typeof DDBossAiMechs.getBossTelegraphs === 'function') ? DDBossAiMechs.getBossTelegraphs(target, target.region || (state.region && state.region.id)) : getBossTelegraphsForRegion(target.region || (state.region && state.region.id));
        if (!target.bossTelegraphFired) target.bossTelegraphFired = { t1: false, t2: false };
        if (!(opts && opts.deferBossCounter) && target.bossTelegraph && (target.stunned || target.marked > 0 || (Object.keys(target.elements || {}).filter((ek) => (target.elements[ek] || 0) > 0).length >= 2))) {
          tryCounterBossTelegraph(state, target, '控制/元素反制');
        }
        if (!target.bossTelegraphFired.t1 && hpRatio <= 0.78 && hpRatio > 0.48) {
          target.bossTelegraphFired.t1 = true;
          const t1 = tgList[0];
          target.bossTelegraph = { tier: 1, id: t1.id, zh: t1.zh, counterHint: t1.counterHint, turnsLeft: 1 }; if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') { global.DDEvents.emit('combat:boss_charge_warn', { u: target, name: target.zh_name || target.id, tier: 1 }); global.DDEvents.emit('combat:boss_telegraph', { u: target, unitUid: target.uid, tier: 1, id: t1.id, unleashed: false }); }
          target.mods.push({ stat: 'prot', val: 12, dur: 1, label: '蓄力神甲', unpurgeable: true });
          if (state.stats) state.stats.bossTelegraphsTriggered = (state.stats.bossTelegraphsTriggered || 0) + 1;
          logEvent(state, _isCombatEn(state) ? `⚠️ [BOSS Telegraph I] ${_uName(target, true)} is charging [${t1.en || t1.zh}]! (${t1.counterHintEn || t1.counterHint})` : `⚠️ [BOSS 阶段预警·一] ${target.zh_name} 蓄力【${t1.zh}】！（${t1.counterHint}）`);
          if (typeof DDMechFeedbackBridge !== 'undefined' && typeof DDMechFeedbackBridge.emitMechTrigger === 'function') DDMechFeedbackBridge.emitMechTrigger(state, { category: 'boss_telegraph', mechId: t1.id || (target.id + '_t1'), name: t1.zh || 'Boss蓄力', hook: 'on_turn_start', actorUid: target.uid });
        }
      }
      if (target.tier === 'boss' && target.phase === 1 && target.hp > 0 && target.hp / target.maxHp <= 0.48) {
        target.phase = 2;
        const tgList2 = (typeof DDBossAiMechs !== 'undefined' && typeof DDBossAiMechs.getBossTelegraphs === 'function') ? DDBossAiMechs.getBossTelegraphs(target, target.region || (state.region && state.region.id)) : getBossTelegraphsForRegion(target.region || (state.region && state.region.id));
        if (!target.bossTelegraphFired) target.bossTelegraphFired = { t1: false, t2: false };
        if (!target.bossTelegraphFired.t2) {
          target.bossTelegraphFired.t2 = true;
          target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲');
          const t2 = tgList2[1];
          const _t2RegId = target.region || (state.region && state.region.id) || 'northern_frost';
          target.bossTelegraph = { tier: 2, id: t2.id, zh: t2.zh, counterHint: t2.counterHint, envAffix: t2.envAffix || null, breakElems: t2.breakElems || null, regionId: _t2RegId, turnsLeft: 1 };
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') { global.DDEvents.emit('combat:boss_charge_warn', { u: target, name: target.zh_name || target.id, tier: 2 }); global.DDEvents.emit('combat:boss_telegraph', { u: target, unitUid: target.uid, tier: 2, id: t2.id, envAffixId: t2.envAffix ? t2.envAffix.id : null, unleashed: false }); }
          target.mods.push({ stat: 'prot', val: (state.round <= 7 ? 26 : 16), dur: (state.round <= 7 ? 2 : 1), label: '蓄力神甲', unpurgeable: true });
          if (t2.envAffix && t2.envAffix.stat) {
            target.mods.push({ stat: t2.envAffix.stat, val: t2.envAffix.val, dur: 2, label: '环境蓄力:' + t2.envAffix.zh, sourceKey: 'boss_env_affix:' + t2.envAffix.id, unpurgeable: true });
            if (t2.envAffix.torchDrain && state) state.torch = Math.max(0, (Number(state.torch) || 0) - t2.envAffix.torchDrain);
          }
          if (state.stats) state.stats.bossTelegraphsTriggered = (state.stats.bossTelegraphsTriggered || 0) + 1;
          logEvent(state, _isCombatEn(state) ? `⚠️ [BOSS Telegraph II] ${_uName(target, true)} is raging [${t2.en || t2.zh}]! (${t2.counterHintEn || t2.counterHint})` : `⚠️ [BOSS 阶段预警·二] ${target.zh_name} 狂暴蓄能【${t2.zh}】！（${t2.counterHint}）`);
          if (typeof DDMechFeedbackBridge !== 'undefined' && typeof DDMechFeedbackBridge.emitMechTrigger === 'function') DDMechFeedbackBridge.emitMechTrigger(state, { category: 'boss_telegraph', mechId: t2.id || (target.id + '_t2'), name: t2.zh || 'Boss二阶段蓄力', hook: 'on_turn_start', actorUid: target.uid });
        }
        logEvent(state, _isCombatEn(state) ? `🔥 [BOSS Phase 2] ${_uName(target, true)} awakened in fury!` : `🔥 [BOSS 二阶段] ${target.zh_name} 狂暴觉醒！`);
        try {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:boss_phase2', { u: target, round: state.round });
          }
        } catch (_eBp2Ev) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eBp2Ev); }
        if (typeof DDBossAiMechs !== 'undefined' && typeof DDBossAiMechs.dispatchEnemyAiMech === 'function') {
          DDBossAiMechs.dispatchEnemyAiMech(state, target, 'on_boss_phase2');
        }
        if (typeof DDBossUniqueMechsP1 !== 'undefined' && typeof DDBossUniqueMechsP1.executeBossUniqueMechP1 === 'function') {
          DDBossUniqueMechsP1.executeBossUniqueMechP1(state, target);
        }
        if (typeof DDBossUniqueMechsP2 !== 'undefined' && typeof DDBossUniqueMechsP2.executeBossUniqueMechP2 === 'function') {
          DDBossUniqueMechsP2.executeBossUniqueMechP2(state, target);
        }
        if (target.faction === 'cthulhu') target.mods.push({ stat: 'dodge', val: 15, dur: 99, label: '二阶段' });
        if (target.faction === 'greek') {
          target.mods = target.mods.filter(m => m.val >= 0 || m.undispellable);
          target.mods.push({ stat: 'prot', val: 10, dur: 99, label: '奥林匹斯神甲' });
          target.mods.push({ stat: 'dmgPct', val: 15, dur: 99, label: '神罚觉醒' });
        }
        if (target.faction === 'japanese') {
          target.mods.push({ stat: 'spd', val: 4, dur: 99, label: '百鬼疾风' });
          target.riposte = { dur: 2, dmgMod: 0.75 };
        }
        if (target.faction === 'egyptian') {
          target.mods.push({ stat: 'prot', val: 20, dur: 99, label: '黄金圣棺' });
          const _ah = state.heroes.filter(h => !h.dead);
          if (_ah.length) {
            const _mh = _ah[Math.floor(state.rng() * _ah.length)];
            _mh.marked = Math.max(_mh.marked || 0, 2);
            logEvent(state, _isCombatEn(state) ? `👁️ [Scales Verdict] ${_uName(target, true)} marked ${_uName(_mh, true)}!` : `👁️ [冥秤裁定] ${target.zh_name} 标记了 ${_mh.zh_name}！`);
          }
        }
        if (target.faction === 'celtic') { shuffleSide(state.heroes, state.rng); target.mods.push({ stat: 'dodge', val: 15, dur: 2, label: '妖精加护' }); }
        if (target.faction === 'slavic') {
          for (let i = 0; i < state.heroes.length; i++) {
            if (!state.heroes[i].dead) {
              state.heroes[i].mods.push({ stat: 'spd', val: -2, dur: 99, label: '永冬诅咒' });
              tagElement(state.heroes[i], 'freeze', 2);
            }
          }
        }
        if (target.faction === 'norse') {
          target.mods.push({ stat: 'dmgPct', val: 20, dur: 99, label: '诸神黄昏狂暴' });
          target.mods.push({ stat: 'crit', val: 10, dur: 99, label: '诸神黄昏狂暴' });
        }
      }
      if (target.side === 'hero' && target.hp > 0 && !target.dead && target.evoStage >= 2 && target.evoCatalystIdx === 3 && !target.evoImmortalUsed && target.maxHp > 0 && (target.hp / target.maxHp) < 0.35) {
        target.evoImmortalUsed = true;
        const immHeal = Math.max(4, Math.round(target.maxHp * 0.25));
        applyHeal(state, target, immHeal);
        target.riposte = { dur: Math.max(2, (target.riposte && target.riposte.dur) || 0), dmgMod: 1.0 };
        pushUniqueMod(target, { stat: 'prot', val: 15, dur: 2, label: '不朽壁垒', sourceKey: 'evo_immortal:prot' });
        logEvent(state, _isCombatEn(state) ? `🛡️ [Immortal Bulwark] ${_uName(target, true)} triggered Immortal Bulwark! Restored ${immHeal} HP, +15% PROT & 2T Riposte!` : `🛡️ [圣域不朽] ${target.zh_name} 触发不朽壁垒！回复 ${immHeal} HP、护甲+15%并进入2回合反击！`);
      }
      if (target.hp <= 0) killUnit(state, target, killer, isCrit || isDot, sourceLabel);
    }
    return dmg;
  }

  function processTurnStart(state, unit, actionIndex) {
    if (!unit || unit.dead || unit.isCorpse) return { canAct: false };
    const isPrimaryAct = !actionIndex;

    let hotSotRes = { healed: 0, stressHealed: 0 };
    if (isPrimaryAct) {
      if (unit.side === 'hero' && hasEquipImplicit(unit, 'myt_cm_armor') && ((state.round || 1) % 2 === 0) && Array.isArray(unit.mods)) {
        const ni = unit.mods.findIndex(m => m && m.val < 0 && !m.undispellable);
        if (ni !== -1) { unit.mods.splice(ni, 1); if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1; }
      }
      if (unit.side === 'hero' && hasEquipImplicit(unit, 'imp_cm_armor') && unit.hp > 0 && unit.hp < (unit.maxHp || 40)) {
        applyHeal(state, unit, Math.max(1, Math.round((unit.maxHp || 40) * 0.04)));
      }
      if (unit.side === 'hero') dispatchSetProcs(state, 'on_turn_start', { unit });
      hotSotRes = tickUnitHoTSoT(state, unit);
      for (const k in unit.cooldowns) if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
      if (unit.marked > 0) unit.marked -= 1;
      if (unit._stealthFresh) { delete unit._stealthFresh; } else if (unit.stealth > 0) { unit.stealth -= 1; }
      if (unit.anchored > 0) unit.anchored -= 1;
      if (unit.dazedFlaw > 0) unit.dazedFlaw -= 1;
      if (unit.mimFlawPierce > 0) unit.mimFlawPierce -= 1;
      if (unit.deathblowImmunity > 0) unit.deathblowImmunity -= 1;
      if (unit.vulnerable > 0) unit.vulnerable -= 1;
      if (unit.thorns > 0) unit.thorns -= 1;
      if (unit.blind > 0) unit.blind -= 1;
      if (unit.grievous > 0) unit.grievous -= 1;
      if (unit.haste > 0) unit.haste -= 1;
      if (unit.slow > 0) unit.slow -= 1;
      if (unit.tideWaveMit > 0) unit.tideWaveMit -= 1;
      if (unit.cloneEcho) {
        unit.cloneEcho.dur -= 1;
        if (unit.cloneEcho.dur <= 0) unit.cloneEcho = null;
      }
      if (unit.riposte) {
        if (typeof unit.riposte === 'number') unit.riposte = { dur: unit.riposte, dmgMod: 0.85 };
        if (typeof unit.riposte === 'object') {
          unit.riposte.dur = (unit.riposte.dur || 0) - 1;
          if (unit.riposte.dur <= 0) unit.riposte = null;
        } else {
          unit.riposte = null;
        }
      }
      if (unit.guardDur > 0) {
        unit.guardDur -= 1;
        if (unit.guardDur <= 0) {
          const _oldGuarderUid = unit.guardedByUid;
          unit.guardedByUid = null;
          unit.guardDur = 0;
          if (_oldGuarderUid) {
            const _pool = unit.side === 'hero' ? state.heroes : state.enemies;
            const _g = _pool.find(x => x.uid === _oldGuarderUid);
            if (_g && _g.guardingUid === unit.uid) _g.guardingUid = null;
          }
        }
      }
      if (unit.elements) {
        for (const ek in unit.elements) {
          if (unit.elements[ek] > 0) {
            unit.elements[ek] -= 1;
            if (unit.elements[ek] <= 0) {
              delete unit.elements[ek];
              if (unit.elemStacks) delete unit.elemStacks[ek];
              if (Array.isArray(unit.elemOrder)) {
                const idx = unit.elemOrder.indexOf(ek);
                if (idx !== -1) unit.elemOrder.splice(idx, 1);
              }
            }
          }
        }
      }
      if (!Array.isArray(unit.mods)) unit.mods = [];
      for (let i = unit.mods.length - 1; i >= 0; i--) {
        const _pm = unit.mods[i];
        if (!_pm || typeof _pm !== 'object') { unit.mods.splice(i, 1); continue; }
        if (_pm.undispellable || _pm.persistBattle) continue;
        _pm.dur = (Number.isFinite(_pm.dur) ? _pm.dur : 1) - 1;
        if (_pm.dur <= 0) unit.mods.splice(i, 1);
      }

      let totalDotDmg = 0;
      let _hasBleed = false, _hasBlight = false, _dotStacks = 0;
      if (!Array.isArray(unit.dots)) unit.dots = [];
      for (let i = unit.dots.length - 1; i >= 0; i--) {
        const d = unit.dots[i];
        if (!d || typeof d !== 'object') { unit.dots.splice(i, 1); continue; }
        if (d.type === 'bleed') _hasBleed = true;
        if (d.type === 'blight') _hasBlight = true;
        const _dv = Number(d.dmg != null ? d.dmg : (d.val || 0));
        if (Number.isFinite(_dv) && _dv > 0) {
          totalDotDmg += Math.min(9999, _dv);
          _dotStacks++;
        }
        d.dur = (Number.isFinite(d.dur) ? d.dur : 1) - 1;
        if (d.dur <= 0) unit.dots.splice(i, 1);
      }
      const _plagueSynergy = (unit.side === 'enemy' && _hasBleed && _hasBlight && totalDotDmg > 0);
      if (_plagueSynergy) {
        const _plagueMul = Math.min(2.15, 1.45 + Math.max(0, _dotStacks - 2) * 0.15);
        totalDotDmg = Math.round(totalDotDmg * _plagueMul);
      }
      if (totalDotDmg > 0 && unit.side === 'enemy' && _hasBleed) {
        for (let _vi = 0; _vi < (state.heroes || []).length; _vi++) {
          const _vh = state.heroes[_vi];
          if (_vh && !_vh.dead && _vh.id === 'grok_vamp' && !_vh.isDegraded) {
            _vh.bloodChalices = Math.min(3, (_vh.bloodChalices || 0) + 1);
            _vh.chaliceCheatDeathReady = _vh.bloodChalices >= 3;
            if (state && state.stats) state.stats.bloodChaliceCharges = (state.stats.bloodChaliceCharges || 0) + 1;
          }
        }
      }
      if (totalDotDmg > 0) {
        logEvent(state, _plagueSynergy
          ? `☣️ [败血瘟疫] ${unit.zh_name} 流血与疫病共鸣爆发，受到 ${totalDotDmg} 点异常伤害！`
          : `🔥 [持续伤害] ${unit.zh_name} 受到 ${totalDotDmg} 点异常伤害！`);
        applyDamage(state, unit, totalDotDmg, { isDot: true, armorPierce: true, sourceLabel: _plagueSynergy ? '败血瘟疫' : '持续伤害' });
        if (unit.dead) return { canAct: false };
      }
    }

    if (unit.side === 'hero' && unit.resolveState && !unit.dead) {
      const _enB = _isCombatEn(state);
      const rsName = _enB ? (unit.resolveState.en || unit.resolveState.zh || unit.resolveState.zh_name || '') : (unit.resolveState.zh || unit.resolveState.zh_name || '');
      if (unit.resolveState.type === 'virtue' && state.rng() < 0.28) {
        const barks = _enB
          ? ['"Hold the line! The light is still ours!"', '"No abyss can extinguish our resolve!"', '"Stay with me—victory is within reach!"']
          : ['「别退缩！光辉仍在我们手中！」', '「深渊再黑，也吞不灭此刻的意志！」', '「紧跟我的步伐，胜利就在眼前！」'];
        const bark = barks[Math.floor(state.rng() * barks.length)];
        state.heroes.forEach((h) => {
          if (!h.dead && !h.isCorpse) {
            h.stress = Math.max(0, (Number.isFinite(h.stress) ? h.stress : 0) - 6);
            if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') {
              const oldAf = _enB ? (h.resolveState.en || h.resolveState.zh || 'Affliction') : (h.resolveState.zh || '折磨');
              h.resolveState = null;
              logEvent(state, _enB ? `🌿 [Clear Mind] ${_uName(h, true)} shook off [${oldAf}] through Virtue's inspiration!` : `🌿 [心境澄明] ${h.zh_name} 在美德鼓舞下摆脱了「${oldAf}」！`);
            }
            pushUniqueMod(h, { stat: 'dmgPct', val: 8, dur: 2, label: _enB ? 'Virtue Inspire' : '美德鼓舞', sourceKey: 'virtue_inspire:dmgPct' });
          }
        });
        logEvent(state, _enB ? `🌟 [Virtue Inspire · ${rsName}] ${_uName(unit, true)}: ${bark} (Party -6 Stress, +8% DMG)` : `🌟 [美德鼓舞·${rsName}] ${unit.zh_name}：${bark}（全队 -6 压力，+8% 伤害）`);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:resolve', { u: unit, unitUid: unit.uid, type: 'virtue', kind: 'inspire', name: rsName });
      } else if (unit.resolveState.type === 'affliction' && state.rng() < 0.35) {
        const barks = _enB
          ? ['"It is hopeless... none of us will leave this place!"', '"Get away! You are all dragging me down!"', '"The dark whispers... nobody escapes!"']
          : ['「一切都完了……我们根本走不出这里！」', '「别碰我！你们都在拖我后腿！」', '「黑暗在耳边低语……谁也逃不掉！」'];
        const bark = barks[Math.floor(state.rng() * barks.length)];
        state.heroes.forEach((h) => {
          if (!h.dead && !h.isCorpse && h.uid !== unit.uid) {
            applyStress(state, h, 5, _enB ? `${_uName(unit, true)} Affliction Whisper` : `${unit.zh_name}折磨低语`);
          }
        });
        logEvent(state, _enB ? `💢 [Affliction · ${rsName}] ${_uName(unit, true)}: ${bark} (Allies +5 Stress)` : `💢 [折磨低语·${rsName}] ${unit.zh_name}：${bark}（全队同伴 +5 压力）`);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') { global.DDEvents.emit('combat:resolve', { u: unit, unitUid: unit.uid, type: 'affliction', kind: 'act_out', name: rsName }); global.DDEvents.emit('combat:stress', { u: unit, unitUid: unit.uid, amount: 5, reason: 'affliction_bark' }); }
        // Behavioral affliction disruption
        const afId = unit.resolveState.id;
        if (afId === 'hopeless' && state.rng() < 0.45) {
          logEvent(state, _enB ? `😞 [Hopeless] ${_uName(unit, true)} succumbed to despair and skipped their turn!` : `😞 [绝望放弃] ${unit.zh_name} 陷入虚无，跳过本回合行动！`);
          return { canAct: false };
        } else if (afId === 'fearful' && state.rng() < 0.45) {
          if (moveUnitInSide(state.heroes, unit, 1)) {
            logEvent(state, _enB ? `😰 [Fearful Retreat] ${_uName(unit, true)} panicked and retreated to Rank ${unit.rank}!` : `😰 [惊恐后撤] ${unit.zh_name} 擅自向后退缩至第 ${unit.rank} 位！`);
            return { canAct: false };
          }
        } else if (afId === 'abusive' && state.rng() < 0.40) {
          const usableAtk = (unit.skills || []).filter((sk) => sk.type !== 'heal' && sk.type !== 'buff' && unitCoversAnyRank(unit, sk.fromRanks) && (unit.cooldowns[sk.id] || 0) <= 0 && resolveTargets(state, unit, sk, null).length > 0);
          if (usableAtk.length) {
            const wildSk = usableAtk[Math.floor(state.rng() * usableAtk.length)];
            logEvent(state, _enB ? `🤬 [Abusive Outburst] ${_uName(unit, true)} defied orders and unleashed [${wildSk.en_name || wildSk.name}]!` : `🤬 [暴躁失控] ${unit.zh_name} 不顾指挥擅自发动「${wildSk.name}」！`);
            executeSkill(state, unit, wildSk, null, false, false);
            return { canAct: false };
          }
        }
      }
    }

    if (unit.stunned) {
      unit.stunned = false;
      if (unit.isBroken) {
        unit.isBroken = false;
        unit.breakVuln = 0;
        unit._brokenRecoveryPending = false;
        unit.breakShield = unit.breakShieldMax || 0;
        if (unit.side === 'enemy' && !unit.dead && !unit.isCorpse) assignEnemyIntent(state, unit);
        logEvent(state, _isCombatEn(state)
          ? `🛡️ [Stance Restored] ${_uName(unit, true)} skipped turn due to BREAK and restored ${unit.breakShield} Break Shield.`
          : `🛡️ [架势重整] ${unit.zh_name} 破防跳过本回合，架势盾恢复至 ${unit.breakShield} 层！`);
        return { canAct: false };
      }
      unit.mods.push({ stat: 'res_stun', val: 40, dur: 2, label: '眩晕缓冲' });
      logEvent(state, _isCombatEn(state) ? `💫 ${_uName(unit, true)} is Stunned and skips their turn!` : `💫 ${unit.zh_name} 处于眩晕状态，跳过本回合！`);
      return { canAct: false };
    }

    // M4_R57: Mimo Charm betrayal (+25% dmg, mim_4 guaranteed crit, triggers party -4 stress + 2T dazedFlaw)
    if (unit.charmed > 0) {
      if (isPrimaryAct) unit.charmed -= 1;
      const allies = (unit.side === 'enemy' ? state.enemies : state.heroes).filter((u) => !u.dead && !u.isCorpse && u.uid !== unit.uid);
      if (allies.length) {
        const victim = allies[Math.floor(state.rng() * allies.length)];
        const _forceCrit = Boolean(unit._charmedForceCrit);
        unit._charmedForceCrit = false;
        const _rawD = _forceCrit ? Math.round(13 * 1.25 * 1.5) : Math.round(randInt(state.rng, 7, 13) * 1.25);
        applyDamage(state, victim, _rawD, { killer: unit, isCrit: _forceCrit, sourceLabel: '魅惑倒戈' });
        logEvent(state, _isCombatEn(state) ? `💘 [Charmed Betrayal] ${_uName(unit, true)} struck ally ${_uName(victim, true)} ${_forceCrit ? '[CRIT] ' : ''}for ${_rawD} DMG!` : `💘 [魅惑倒戈] ${unit.zh_name} 被兔耳魅惑，${_forceCrit ? '【必暴】' : ''}挥刃砍向同伴 ${victim.zh_name}（${_rawD} 伤）！`);
        triggerMimoPassiveFlaw(state, unit, '魅惑倒戈');
      } else {
        logEvent(state, _isCombatEn(state) ? `💘 [Charmed Daze] ${_uName(unit, true)} is charmed and skips their turn!` : `💘 [魅惑失神] ${unit.zh_name} 陷入魅惑发呆跳过本回合！`);
      }
      return { canAct: false };
    }

    return { canAct: true };
  }

  function resolveTargets(state, actor, skill, preferredTargetUid) {
    const allies = (actor.side === 'hero' ? state.heroes : state.enemies).filter((u) => !u.dead && !u.isCorpse);
    const foes = (actor.side === 'hero' ? state.enemies : state.heroes).filter((u) => !u.dead);
    const livingFoes = foes.filter((u) => !u.isCorpse);
    const validFoes = foes.filter((u) => unitCoversAnyRank(u, skill.targetRanks));

    const scope = skill.targetScope || 'single';
    if (scope === 'self') return [actor];
    if (scope === 'all_allies') return allies;
    if (scope === 'ally') {
      if (preferredTargetUid) {
        const chosen = allies.find((u) => u.uid === preferredTargetUid);
        if (chosen) return [chosen];
      }
      allies.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      return allies.length ? [allies[0]] : [actor];
    }
    if (scope === 'all') return validFoes.length ? validFoes : (livingFoes.length ? livingFoes : foes);
    if (scope === 'front2') {
      const f2Live = livingFoes.filter((u) => unitCoversAnyRank(u, [1, 2]));
      if (f2Live.length) return f2Live;
      const f2 = foes.filter((u) => unitCoversAnyRank(u, [1, 2]));
      return f2.length ? f2 : validFoes.slice(0, 2);
    }
    if (scope === 'cleave') {
      const cRanks = (Array.isArray(skill.targetRanks) && skill.targetRanks.length) ? skill.targetRanks : [2, 3];
      const cLive = livingFoes.filter((u) => unitCoversAnyRank(u, cRanks));
      if (cLive.length) return cLive;
      const cAll = foes.filter((u) => unitCoversAnyRank(u, cRanks));
      return cAll.length ? cAll : validFoes.slice(0, 2);
    }
    if (scope === 'back2') {
      const b2Live = livingFoes.filter((u) => unitCoversAnyRank(u, [3, 4]));
      if (b2Live.length) return b2Live;
      const b2 = foes.filter((u) => unitCoversAnyRank(u, [3, 4]));
      return b2.length ? b2 : validFoes.slice(-2);
    }

    const _canHitStealth = (skill.effects || []).some((e) => e && e.type === 'deStealth');
    let pool = validFoes.filter((u) => !u.isCorpse && (_canHitStealth || u.stealth <= 0));
    if (!pool.length) pool = validFoes.filter((u) => !u.isCorpse);
    if (!pool.length) pool = validFoes;
    if (!pool.length) return [];

    let target = preferredTargetUid ? (pool.find((u) => u.uid === preferredTargetUid) || validFoes.find((u) => u.uid === preferredTargetUid && u.isCorpse)) : null;
    if (!target) {
      const hasMarkBonus = (skill.effects || []).some((e) => e.type === 'bonusVsMarked');
      if (hasMarkBonus) {
        const marked = pool.filter((u) => u.marked > 0);
        if (marked.length) target = marked[Math.floor(state.rng() * marked.length)];
      }
      if (actor.side === 'enemy') {
        const smartP = (state.difficulty && (state.difficulty.id === 'champion' || state.difficulty.id === 'darkest')) ? 0.75 : 0.50;
        const isStressSk = skill.type === 'stress' || (skill.stress || 0) >= 8;
        if (!target && isStressSk) {
          const nonAff = pool.filter(u => !(u.resolveState && u.resolveState.type === 'affliction'));
          const sPool = nonAff.length ? nonAff : pool;
          sPool.sort((a, b) => (b.stress || 0) - (a.stress || 0));
          if (state.rng() < smartP + 0.15) target = sPool[0];
        }
        if (!target && (skill.dmgMax || 0) > 0 && state.rng() < smartP) {
          const ddPool = pool.filter(u => u.deathsDoor);
          if (ddPool.length) {
            target = ddPool[Math.floor(state.rng() * ddPool.length)];
          } else {
            const byLowHp = pool.slice().sort((a, b) => ((a.hp || 0) / Math.max(1, a.maxHp || 1)) - ((b.hp || 0) / Math.max(1, b.maxHp || 1)));
            target = byLowHp[0];
          }
        }
      } else if (!target && skill.type === 'stress') {
        pool.sort((a, b) => (b.stress || 0) - (a.stress || 0));
        target = pool[0];
      }
      if (!target) target = pool[Math.floor(state.rng() * pool.length)];
    }

    if (target && target.guardedByUid) {
      const guardian = findUnit(state, target.guardedByUid);
      if (guardian && !guardian.dead && !guardian.isCorpse && !guardian.stunned) {
        if (state && state.stats) state.stats.guardIntercepts = (state.stats.guardIntercepts || 0) + 1;
        logEvent(state, _isCombatEn(state) ? `🛡️ [Guard] ${_uName(guardian, true)} intercepted the attack for ${_uName(target, true)}!` : `🛡️ [援护挡刀] ${guardian.zh_name} 挺身替 ${target.zh_name} 接下攻击！`);
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:support', { u: guardian, unitUid: guardian.uid, isBuff: true, kind: 'guard_intercept', protectedUid: target.uid });
        }
        target = guardian;
      }
    }
    return target ? [target] : [];
  }

  function executeSkill(state, actor, skill, preferredTargetUid, isRiposte, isCloneEcho) {
    if (state) state._breakActionSeq = (state._breakActionSeq || 0) + 1;
    if (!isRiposte && !isCloneEcho && actor && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      const _tsAllies = actor.side === 'hero' ? state.heroes : state.enemies;
      const _tsEnemies = actor.side === 'hero' ? state.enemies : state.heroes;
      const _pElemSet = [];
      for (let _ai = 0; _ai < (_tsAllies || []).length; _ai++) {
        const _au = _tsAllies[_ai];
        if (!_au || _au.dead) continue;
        for (let _si = 0; _si < (_au.skills || []).length; _si++) {
          const _el = _au.skills[_si] && (_au.skills[_si].element || _au.skills[_si].elem);
          if (_el && _pElemSet.indexOf(_el) === -1) _pElemSet.push(_el);
        }
      }
      let _anchorEl = (skill && (skill.element || skill.elem)) || _pElemSet[0] || 'burn';
      let _enemyRes = {};
      for (let _ei = 0; _ei < (_tsEnemies || []).length; _ei++) {
        const _eu = _tsEnemies[_ei];
        if (!_eu || _eu.dead || _eu.isCorpse) continue;
        if (!Object.keys(_enemyRes).length && _eu.res) _enemyRes = _eu.res;
        if (Array.isArray(_eu.elemOrder) && _eu.elemOrder.length > 0 && (_eu.elements && _eu.elements[_eu.elemOrder[0]] > 0)) {
          _anchorEl = _eu.elemOrder[0];
          break;
        }
      }
      global.DDEvents.emit('combat:turn_start', { actor: actor, skill: skill, allies: _tsAllies, enemies: _tsEnemies, anchorElem: _anchorEl, partyElems: _pElemSet.length ? _pElemSet : [_anchorEl], enemyRes: _enemyRes });
    }
    if (!actor || actor.dead || !skill) return { ok: false };
    if (global && global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.applyActiveStanceToSkill === 'function') {
      skill = global.DDM5PrimitivesHudAudio.applyActiveStanceToSkill(actor, skill) || skill;
    }
    const _skEffsPre = skill.effects || [];
    const _baseSkIdPre = skill.baseId || skill.id || '';
    if (_skEffsPre.some((e) => e && e.type === 'summonBarrage') && (!actor.summons || actor.summons.length === 0)) return { ok: false, reason: 'no_summons' };
    const _preTargets = resolveTargets(state, actor, skill, preferredTargetUid);
    if (_skEffsPre.some((e) => e && e.type === 'sunlitDetonate') && (actor.sunlitVow || 0) <= 0 && !_preTargets.some((t) => (t.elements && t.elements.burn > 0) || (t.dots || []).some((d) => d && d.type === 'burn' && (d.dur || 0) > 0))) return { ok: false, reason: 'no_burn_or_vow' };
    if (_skEffsPre.some((e) => e && e.type === 'bloodRupture') && (actor.bloodChalices || 0) <= 0 && !_preTargets.some((t) => (t.elements && t.elements.bleed > 0) || (t.dots || []).some((d) => d && d.type === 'bleed' && (d.dur || 0) > 0))) return { ok: false, reason: 'no_bleed_or_chalice' };
    if (actor) {
      actor._activeSkillId = skill ? skill.id : null;
      delete actor._lct4CostPaid; delete actor._kim4CostPaid;
    }
    const _kimiChainUsed = Boolean(actor && actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded && actor.huntChainReady && (skill.dmgMax || 0) > 0);
    const _misPreRank = actor ? actor.rank : 0;
    const _mis2HadEdge = Boolean(actor && actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded && skill && skill.id === 'mis_2' && actor.stepEdgeReady);
    const _misPreAllyRanks = (actor && actor.side === 'hero' && actor.id === 'mistral_baguette' && skill && skill.id === 'mis_4') ? (state.heroes || []).filter((h) => h && !h.dead && !h.isCorpse && h.uid !== actor.uid).map((h) => ({ u: h, r: h.rank })) : null;
    if (actor) { delete actor._mis1HitTarget; delete actor._mim3Hits; }
    if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded) {
      actor._glmPreTorch = state.torch != null ? state.torch : 75;
      if (skill.id === 'glm_3') {
        actor._glm3WasStealthed = (actor.stealth || 0) > 0;
        if (actor._glm3WasStealthed) actor.stealth = 0;
      }
    }

    const targets = resolveTargets(state, actor, skill, preferredTargetUid);
    if (!targets.length) return { ok: false };
    if (skill.cooldown > 0 && !isRiposte && !isCloneEcho) {
      let cdSet = skill.cooldown + 1;
      if (actor.side === 'hero' && skill.cooldown >= 2) {
        const _haste = getStat(actor, 'skillHaste', state);
        if (_haste > 0 && state.rng() * 40 < _haste) cdSet = Math.max(2, cdSet - 1);
      }
      actor.cooldowns[skill.id] = cdSet;
    }
    if (actor.side === 'hero' && !isRiposte && !isCloneEcho && actor.eqBonus && actor.eqBonus.actSelfHpPct > 0 && actor.hp > 1) {
      const _selfLoss = Math.max(1, Math.round(actor.hp * actor.eqBonus.actSelfHpPct / 100));
      actor.hp = Math.max(1, actor.hp - _selfLoss);
    }
    if (actor.side === 'hero' && !isRiposte && !isCloneEcho && skill.id) {
      if (!actor.skillUseCounts) actor.skillUseCounts = {};
      const baseSkId = skill.baseId || skill.id;
      actor.skillUseCounts[baseSkId] = (actor.skillUseCounts[baseSkId] || 0) + 1;
    }

    const isSupport = skill.type === 'heal' || skill.type === 'buff' || skill.targetScope === 'self' || skill.targetScope === 'ally' || skill.targetScope === 'all_allies';
    const effs = skill.effects || [];

    // Self-only / battlefield effects (defer offensive selfMove until after damage resolution so rank-based traits evaluate from casting rank)
    let extraSummonDmg = 0;
    let deferredSelfMove = 0;
    for (let i = 0; !isCloneEcho && i < effs.length; i++) {
      const ef = effs[i];
      if (ef.type === 'selfMove') {
        if (isSupport) moveUnitInSide(actor.side === 'hero' ? state.heroes : state.enemies, actor, ef.delta);
        else deferredSelfMove += (ef.delta || 0);
      }
      else if (ef.type === 'riposte') {
        const prevR = actor.riposte;
        actor.riposte = { dur: Math.max(ef.dur || 2, prevR ? prevR.dur : 0), dmgMod: Math.max(ef.dmgMod || 0.82, prevR ? prevR.dmgMod : 0) };
      }
      else if (ef.type === 'stealth' && !ef.conditional) actor.stealth = Math.max(actor.stealth || 0, ef.dur || 2);
      else if (ef.type === 'cloneEcho') {
        const prevC = actor.cloneEcho;
        actor.cloneEcho = { dur: Math.max(ef.dur || 3, prevC ? prevC.dur : 0), ratio: Math.max(ef.ratio || 0.65, prevC ? prevC.ratio : 0) };
        logEvent(state, _isCombatEn(state) ? `🐱 [Astral Twin] ${_uName(actor, true)} summoned a mirror clone!` : `🐱 [星界分身] ${actor.zh_name} 唤出双子镜像分身！`);
      } else if (ef.type === 'summon' && actor.side === 'hero') {
        if (!Array.isArray(actor.summons)) actor.summons = [];
        const smKind = ef.kind || (ef.elem === 'burn' ? 'sentinel' : 'bee');
        const cnt = ef.count || 2;
        const CAP = 4;
        if (actor.id === 'qwen_summon' && !actor.isDegraded && skill.id === 'qwn_1' && actor.summons.some((s) => s.kind === 'sentinel' || s.elem === 'burn')) {
          const bees = actor.summons.filter((s) => s.kind === 'bee' || s.elem === 'shock');
          if (bees.length === 0 && actor.summons.length < CAP) {
            actor.summons.push({ kind: 'bee', power: ef.power || 16, elem: 'shock', dur: 4 });
          }
          const beeCnt = Math.max(1, actor.summons.filter((s) => s.kind === 'bee' || s.elem === 'shock').length);
          const liveFoes = state.enemies.filter((e) => !e.dead && !e.isCorpse);
          for (let fi = 0; fi < liveFoes.length; fi++) {
            const foe = liveFoes[fi];
            applyDamage(state, foe, 6 + beeCnt * 4, { killer: actor, sourceLabel: '机蜂超频电击' });
            applyElementAndCheckReaction(state, actor, foe, 'shock', 0);
          }
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'overclock', val: beeCnt, evoStage: actor.evoStage || 0 });
          }
          logEvent(state, _isCombatEn(state) ? `⚡ [Swarm Overclock] ${_uName(actor, true)} resonated with Flame Sentinels, overclocking ${beeCnt} Shock Drone(s) for AoE shock!` : `⚡ [机蜂超频] ${actor.zh_name} 借烈焰哨兵共振，超频 ${beeCnt} 只感电机蜂发动全体电击！`);
        } else if (actor.id === 'qwen_summon' && !actor.isDegraded && skill.id === 'qwn_3' && actor.summons.length >= CAP) {
          actor.summons.shift();
          actor.summons.push({ kind: 'sentinel', power: ef.power || 18, elem: 'burn', dur: 4 });
          const liveAllies = state.heroes.filter((h) => !h.dead);
          for (let ai = 0; ai < liveAllies.length; ai++) {
            pushUniqueMod(liveAllies[ai], { stat: 'prot', val: 14, dur: 2, label: '哨兵献祭护甲', sourceKey: 'qwn_cap_sac:prot' });
          }
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'cap_sacrifice', val: actor.summons.length, evoStage: actor.evoStage || 0 });
          }
          logEvent(state, _isCombatEn(state) ? `🛡️ [Cap Sacrifice] ${_uName(actor, true)} sacrificed the oldest summon for Party +14% PROT (2T)!` : `🛡️ [满编献祭] ${actor.zh_name} 献祭最旧 1 只召唤物，转化为全队 2 回合护甲 +14%！`);
        } else {
          let added = 0;
          for (let c = 0; c < cnt && actor.summons.length < CAP; c++) {
            actor.summons.push({ kind: smKind, power: ef.power || 16, elem: ef.elem || (smKind === 'sentinel' ? 'burn' : 'shock'), dur: 4 });
            added += 1;
          }
          if (actor.id === 'qwen_summon' && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'summon', val: actor.summons.length, evoStage: actor.evoStage || 0 });
          }
          logEvent(state, _isCombatEn(state) ? `🛸 [Array Deploy] ${_uName(actor, true)} deployed ${added} ${smKind === 'sentinel' ? 'Flame Sentinel(s)' : 'Shock Drone(s)'} (${actor.summons.length}/${CAP} active)!` : `🛸 [灵阵召唤] ${actor.zh_name} 部署了 ${added} 只${smKind === 'sentinel' ? '烈焰哨兵' : '感电机蜂'}（在场 ${actor.summons.length}/${CAP}）！`);
        }
      } else if (ef.type === 'summonBarrage' && actor.summons) {
        const smList = actor.summons || [];
        extraSummonDmg += smList.length * (ef.dmgPerSummon || 14);
        const hasBee = smList.some((s) => s.kind === 'bee' || s.elem === 'shock');
        const hasSent = smList.some((s) => s.kind === 'sentinel' || s.elem === 'burn');
        actor._qwnDualElemLink = !!(hasBee && hasSent);
      } else if (ef.type === 'detonateSummons') {
        const smList = Array.isArray(actor.summons) ? actor.summons : [];
        const beeCnt = smList.filter((s) => s.kind === 'bee' || s.elem === 'shock').length;
        const sentCnt = smList.filter((s) => s.kind === 'sentinel' || s.elem === 'burn').length;
        actor._qwnDetonateBees = beeCnt;
        actor._qwnDetonateSents = sentCnt;
        extraSummonDmg += smList.length * (ef.dmgPerSummon || 18);
        actor.summons = [];
        if (smList.length > 0) {
          if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'detonate', val: smList.length, evoStage: actor.evoStage || 0 });
          }
          logEvent(state, _isCombatEn(state) ? `💥 [Overload Detonate] ${_uName(actor, true)} detonated ${beeCnt} Drone(s) and ${sentCnt} Sentinel(s)!` : `💥 [过载引爆] ${actor.zh_name} 引爆 ${beeCnt} 只机蜂与 ${sentCnt} 只烈焰哨兵！`);
        } else {
          logEvent(state, _isCombatEn(state) ? `💥 [Overload Pulse] ${_uName(actor, true)} had no active summons and fired a base overload blast!` : `💥 [过载余震] ${actor.zh_name} 无在场召唤物，释放基础过载冲击！`);
        }
      } else if (ef.type === 'selfSacrifice' && actor.side === 'hero') {
        const pct = ef.hpPct || 0.40;
        const lost = Math.max(1, Math.round(actor.hp * pct));
        actor.hp = Math.max(1, actor.hp - lost);
        actor._selfSacrificeUsed = (actor._selfSacrificeUsed || 0) + 1;
        if (actor._selfSacrificeUsed <= 2) actor.deathblowImmunity = 1;
        const hpRatioAfter = actor.hp / Math.max(1, actor.maxHp);
        actor._wnxShatterBlast = false;
        if (actor._wnxShatterBlast && global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        }
        logEvent(state, _isCombatEn(state) ? `🏺 [Shatter] ${_uName(actor, true)} spent ${lost} HP (${Math.round(hpRatioAfter * 100)}% left${actor._wnxShatterBlast ? ', Shattered: armor-pierce + frontline Stun!' : ''})!` : `🏺 [青花碎瓷] ${actor.zh_name} 自扣 ${lost} HP（残血 ${Math.round(hpRatioAfter * 100)}%${actor._wnxShatterBlast ? '，进入碎瓷态：无视护甲+震晕前排！' : ''}）！`);
      } else if (ef.type === 'torchDelta') {
        state.torch = clamp(state.torch + ef.val, 0, 100);
      }
    }

    if (actor) actor._tacticianThisAct = false;
    const hits = [];
    actor._castStressHealDone = false;
    actor._castBlockDone = false;
    actor._castThornsDone = false;
    actor._castHasteDone = false;
    for (let t = 0; t < targets.length; t++) {
      const target = targets[t];
      if (target.dead) continue;
      try {
      if (!isSupport && target.elements) {
        const _preEl = Object.create(null);
        for (let _ei = 0; _ei < ELEM_KEYS.length; _ei++) {
          const _ek = ELEM_KEYS[_ei];
          if ((target.elements[_ek] || 0) > 0) _preEl[_ek] = true;
        }
        target._elemPreExisting = _preEl;
      }
      const _wasCorpse = !!target.isCorpse;

      if (isSupport) {
        const _supPreHp = (target && target.hp) || 0;
        let _supCritHealed = false;
        const _supDurAdd = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
        const _supStkAdd = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectStackBonus', state))) : 0;
        for (let i = 0; i < effs.length; i++) {
          const ef = effs[i];
          if (ef.type === 'sacrificeSummonHeal' && actor.side === 'hero') {
          const hasSm = Array.isArray(actor.summons) && actor.summons.length > 0;
          if (hasSm) {
            actor.summons.shift();
            const _qResLv = Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1);
            const _qHealPct = (actor.healPctBonus != null ? actor.healPctBonus : ((actor.eqBonus && actor.eqBonus.healPct) || 0)) || 0;
            const _qInPct = (target.progMods && target.progMods.healInPct) || 0;
            const _qMul = Math.max(0.25, (1 + _qHealPct / 100) * (1 + _qInPct / 100));
            let hAmt = Math.max(1, Math.round(randInt(state.rng, ef.min || 14, ef.max || 20) * (1 + _qResLv * 0.06) * _qMul) + Math.round((target.maxHp || 40) * 0.03 * Math.min(1.35, _qMul)));
            const _qCritChance = clamp(getStat(actor, 'crit', state) + (skill.crit || 0), 5, 45);
            if (state.rng() * 100 < _qCritChance) {
              _supCritHealed = true;
              hAmt = Math.round(hAmt * 1.5);
              if (target.side === 'hero') applyStress(state, target, -1, '暴击治疗');
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:crit_heal', { u: target, actor, amount: hAmt, isCrit: true });
              }
            }
            applyHeal(state, target, hAmt);
            if (Array.isArray(target.dots)) {
              target.dots = target.dots.filter((d) => d && d.type !== 'bleed' && d.type !== 'burn');
            }
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'qwen_summon', unitUid: actor.uid, mechanic: 'summonEcology', kind: 'sacrifice_heal', val: actor.summons.length, evoStage: actor.evoStage || 0 });
            }
            logEvent(state, _isCombatEn(state) ? `🩹 [Drone Triage] ${_uName(actor, true)} sacrificed 1 summon, healing ${_uName(target, true)} for ${hAmt} HP & curing Bleed/Burn!` : `🩹 [献祭急救] ${actor.zh_name} 献祭 1 只召唤物，为 ${target.zh_name} 回复 ${hAmt} HP 并清除流血与灼烧！`);
          } else {
            const fbAmt = randInt(state.rng, ef.fallbackMin || 3, ef.fallbackMax || 5);
            applyHeal(state, actor, fbAmt);
            moveUnitInSide(state.heroes, actor, 1);
            logEvent(state, _isCombatEn(state) ? `⚠️ [Empty Array] ${_uName(actor, true)} had no summons, self-healing ${fbAmt} HP and stepping back 1 rank!` : `⚠️ [无蜂代价] ${actor.zh_name} 场上无召唤物，自回 ${fbAmt} HP 并后退 1 格！`);
          }
        } else if (ef.type === 'misStepFocus' && actor.side === 'hero') {
          applyStress(state, actor, -10, '剑意凝神');
          actor.slow = 0;
          actor.mods = (actor.mods || []).filter((m) => !(m && m.val < 0 && (m.stat === 'spd' || m.stat === 'res_move')));
          const _delta5 = actor.rank > 1 ? -1 : 1;
          moveUnitInSide(state.heroes, actor, _delta5);
          grantMistralStepEdge(state, actor);
          logEvent(state, _isCombatEn(state) ? `🥖 [Footwork Shift] ${_uName(actor, true)} cleared Slow, moved to Rank ${actor.rank}, and lit Blade Tempo!` : `🥖 [剑意换步] ${actor.zh_name} 清除减速并调位至 ${actor.rank} 号位，点亮「步法锋芒」！`);
        } else if (ef.type === 'mimFlawPierce' && actor.side === 'hero') {
          target.mimFlawPierce = Math.max(target.mimFlawPierce || 0, 3);
        } else if (ef.type === 'lctBonfireWatch' && actor.side === 'hero') {
          const _aliveH4 = (state.heroes || []).filter((h) => h && !h.dead);
          const _avgSt4 = actor._lct4PreAvgStress != null ? actor._lct4PreAvgStress : (_aliveH4.length ? (_aliveH4.reduce((acc, h) => acc + (h.stress || 0), 0) / _aliveH4.length) : 0);
          const _hasBoss4 = (state.enemies || []).some((e) => e && !e.dead && !e.isCorpse && e.tier === 'boss');
          if (_hasBoss4 || _avgSt4 >= 45) {
            pushUniqueMod(target, { stat: 'stressResist', val: 30, dur: 2, label: '守夜铁志', sourceKey: 'lct4_watch:stressResist' });
            pushUniqueMod(target, { stat: 'deathblowResist', val: 10, dur: 2, label: '守夜不屈', sourceKey: 'lct4_watch:deathblowResist' });
          }
          if (!actor._lct4CostPaid) {
            actor._lct4CostPaid = true;
            pushUniqueMod(actor, { stat: 'dmgPct', val: -15, dur: 2, label: '守夜疲惫', sourceKey: 'lct4_cost:dmgPct' });
            logEvent(state, _isCombatEn(state) ? `🔥 [Hearth Vigil] ${_uName(actor, true)} rallied the party${(_hasBoss4 || _avgSt4 >= 45) ? ' (Crisis: -30% Stress / +10% Deathblow Res)' : ''} (-15% self DMG next turn)!` : `🔥 [篝火守夜] ${actor.zh_name} 鼓舞全队${(_hasBoss4 || _avgSt4 >= 45) ? '（触发危局抗压-30%/死门+10%）' : ''}，自身下回合伤害 -15%！`);
          }
        } else if (ef.type === 'glmMistVeil' && actor.side === 'hero') {
          const _t4 = state.torch != null ? state.torch : 75;
          const _bDur4 = 3 + _supDurAdd;
          if (_t4 > 50) {
            pushUniqueMod(target, { stat: 'dodge', val: 8, dur: _bDur4, label: '幽影狐雾(亮)', sourceKey: 'glm_4:dodge' });
          } else {
            pushUniqueMod(target, { stat: 'dodge', val: 14, dur: _bDur4, label: '幽影狐雾', sourceKey: 'glm_4:dodge' });
            if (_t4 <= 35) {
              pushUniqueMod(target, { stat: 'crit', val: 10, dur: _bDur4, label: '暗夜狐雾', sourceKey: 'glm_4:crit' });
              target.mistDeflect = Math.min(2, (target.mistDeflect || 0) + 1);
            }
          }
        } else if (ef.type === 'porcelainReforge' && actor.side === 'hero') {
          const preRatio = actor.hp / Math.max(1, actor.maxHp);
          const wasShattered = preRatio < 0.35;
          const hAmt = Math.max(12, Math.round(actor.maxHp * (ef.healPct || 0.38)));
          applyHeal(state, actor, hAmt);
          applyStress(state, actor, -(ef.stressHeal || 12), '补釉粘瓷甲');
          const postRatio = actor.hp / Math.max(1, actor.maxHp);
          if (wasShattered && postRatio > 0.50) {
            actor.dots = [];
            const liveAllies = state.heroes.filter((h) => !h.dead);
            for (let ai = 0; ai < liveAllies.length; ai++) {
              applyStress(state, liveAllies[ai], -10, '窑变涅槃');
            }
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
            }
            logEvent(state, _isCombatEn(state) ? `✨ [Kiln Rebirth] ${_uName(actor, true)} reformed to ${Math.round(postRatio * 100)}% HP, Party -10 Stress & purged all DoTs!` : `✨ [窑变涅槃] ${actor.zh_name} 从碎瓷态重塑至 ${Math.round(postRatio * 100)}% HP，全队减压 10 并净化自身全部 持续伤害！`);
          } else {
            logEvent(state, _isCombatEn(state) ? `🏺 [Glaze Mend] ${_uName(actor, true)} restored ${hAmt} HP and relieved ${ef.stressHeal || 12} Stress.` : `🏺 [补釉粘瓷甲] ${actor.zh_name} 回复 ${hAmt} HP 并减压 ${ef.stressHeal || 12}。`);
          }
        } else if (ef.type === 'heal') {
            if (target.side === 'hero' && target.uid !== actor.uid && target.resolveState && target.resolveState.id === 'paranoid' && state.rng() < 0.25) {
              logEvent(state, _isCombatEn(state) ? `😒 [Paranoid] ${_uName(target, true)} suspected poison and refused ${_uName(actor, true)}'s heal!` : `😒 [偏执拒疗] ${target.zh_name} 怀疑药剂有毒，拒绝了 ${actor.zh_name} 的治疗！`);
              continue;
            }
            const healPctTot = (actor.healPctBonus != null ? actor.healPctBonus : ((actor.eqBonus && actor.eqBonus.healPct) || 0)) || 0;
            const healInPct = (target.progMods && target.progMods.healInPct) || 0;
            const _rgHeal = (hasEquipTrait(actor, 'radiant_grace') ? 25 : 0) * ((state.torch ?? 100) >= 75 ? 1 : 0);
            const vampHealPen = (target.evoDoctrineId === 'vamp_drain' && target.uid !== actor.uid) ? 0.80 : 1.0;
            const grievousReapPen = (target.evoDoctrineId === 'grievous_reaper') ? 0.85 : 1.0;
            const _curseSt = getElemStacks(target, 'curse');
            const _curseHealMul = _curseSt > 0 ? Math.max(0.40, 1 - 0.16 * diminishingStackFactor(_curseSt)) : 1;
            const healMul = Math.max(0.20, (1 + (healPctTot + _rgHeal) / 100) * (1 + healInPct / 100) * vampHealPen * grievousReapPen * _curseHealMul);
            const _isHeroCaster = (actor.side === 'hero');
            const _hResLv = _isHeroCaster ? Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1) : 0;
            const _hResMul = _isHeroCaster ? (1 + _hResLv * 0.06) : 1.0;
            const _hpFloorPct = (target.uid === actor.uid) ? 0.04 : ((skill.targetScope === 'all_allies') ? 0.02 : 0.03);
            const _hpFloorAdd = _isHeroCaster ? Math.round((target.maxHp || 40) * _hpFloorPct * Math.min(1.35, healMul)) : 0;
            let hAmt = Math.max(1, Math.round(randInt(state.rng, ef.min || 4, ef.max || 8) * _hResMul * healMul) + _hpFloorAdd);
            const _healCritChance = clamp((actor.side === 'hero' ? getStat(actor, 'crit', state) : 5) + (skill.crit || 0), 5, 45);
            const _isCritHeal = (actor.side === 'hero') && (state.rng() * 100 < _healCritChance);
            if (_isCritHeal) {
              _supCritHealed = true;
              hAmt = Math.max(1, Math.round(hAmt * 1.4));
              if (target.side === 'hero') applyStress(state, target, -1, '暴击治疗');
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:crit_heal', { u: target, actor, amount: hAmt, isCrit: true });
              }
            }
            const _preHp = target.hp;
            if (actor.id === 'minimax_conch' && skill.id === 'mmx_2') target._mmxPreHealRatio = _preHp / Math.max(1, target.maxHp || 1);
            if (actor.side === 'hero' && actor.evoDoctrineId === 'medic_sanctuary') {
              target.blockStacks = Math.min(4, (target.blockStacks || 0) + 1);
              pushUniqueMod(target, { stat: 'prot', val: 10, dur: 2, label: '圣泉护甲', sourceKey: 'evo_medic:prot' });
              if (Array.isArray(target.dots) && target.dots.length) target.dots.shift();
              tryPartyCdReduce(state, actor, skill.id);
            }
            applyHeal(state, target, hAmt);
            if (actor.side === 'hero' && actor.evoDoctrineId === 'medic_sanctuary' && (_preHp + hAmt) > target.maxHp) {
              const _overHeal = (_preHp + hAmt) - target.maxHp;
              applyStress(state, target, -Math.min(6, Math.max(2, Math.round(_overHeal * 0.4))), '圣泉溢流');
            }
            logEvent(state, _isCombatEn(state)
              ? (_isCritHeal ? `💚✨ [CRIT HEAL] ${_uName(actor, true)} cast [${skill.en_name || skill.name}], restoring ${hAmt} HP & -2 Stress to ${_uName(target, true)}!` : `💚 ${_uName(actor, true)} cast [${skill.en_name || skill.name}], healing ${_uName(target, true)} for ${hAmt} HP.`)
              : (_isCritHeal ? `💚✨ [暴击治疗] ${actor.zh_name} 施放「${skill.name}」，为 ${target.zh_name} 回复 ${hAmt} 生命并减压 2！` : `💚 ${actor.zh_name} 施放「${skill.name}」，为 ${target.zh_name} 回复 ${hAmt} 生命。`));
          } else if (ef.type === 'stressHeal' && target.side === 'hero') {
            const shPct = (actor.healPctBonus != null ? actor.healPctBonus : 0) || 0;
            const v = Math.max(1, Math.round((ef.val || ef.amount || 8) * Math.max(0.6, 1 + shPct / 150)));
            applyStress(state, target, -v, skill.name);
          } else if (ef.type === 'cureDots') {
            target.dots = [];
          } else if (ef.type === 'hot') {
            const _hotResLv = Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1);
            const _hotHealPct = (actor.healPctBonus != null ? actor.healPctBonus : ((actor.eqBonus && actor.eqBonus.healPct) || 0)) || 0;
            const _hotScaledVal = Math.max(1, Math.round((ef.val || 4) * (1 + _hotResLv * 0.07) * Math.max(0.5, 1 + _hotHealPct / 100)));
            applyHoT(target, _hotScaledVal, (ef.dur || 3) + _supDurAdd, (ef.stacks || 1) + _supStkAdd, skill.name);
          } else if (ef.type === 'sot' && target.side === 'hero') {
            applySoT(target, ef.val || 5, (ef.dur || 3) + _supDurAdd, (ef.stacks || 1) + _supStkAdd, skill.name);
          } else if (ef.type === 'buff') {
            const hasGuardOnSkill = effs.some((x) => x.type === 'guard');
            const buffRecipient = (hasGuardOnSkill && ef.stat === 'prot' && target.uid !== actor.uid) ? actor : target;
            const _bDur = (ef.dur || 2) + _supDurAdd;
            pushUniqueMod(buffRecipient, { stat: ef.stat, val: ef.val, dur: _bDur, label: skill.name, sourceKey: `${skill.id || skill.name}:${ef.stat}` });
            // DS Whale passive: radiate 50% self-buff to allies (skip all_allies to avoid 150% double-buff)
            if (actor.id === 'ds_whale' && !actor.isDegraded && buffRecipient.uid === actor.uid && skill.targetScope !== 'all_allies') {
              for (let a = 0; a < state.heroes.length; a++) {
                const ally = state.heroes[a];
                if (!ally.dead && ally.uid !== actor.uid) {
                  pushUniqueMod(ally, { stat: ef.stat, val: Math.round(ef.val * 0.5), dur: _bDur, label: '深海奉献', sourceKey: `ds_radiate:${ef.stat}` });
                }
              }
            }
          } else if (ef.type === 'block') {
          const addB = Math.max(1, (ef.stacks || ef.val || 1) + _supStkAdd);
          target.blockStacks = Math.min(4, (target.blockStacks || 0) + addB);
          logEvent(state, _isCombatEn(state) ? `🛡️ ${_uName(target, true)} gained ${addB} Block (${target.blockStacks} total)!` : `🛡️ ${target.zh_name} 获得 ${addB} 层【格挡】（当前${target.blockStacks}层）！`);
        } else if (ef.type === 'thorns') {
          target.thorns = Math.max(target.thorns || 0, (ef.dur || 2) + _supDurAdd);
          logEvent(state, _isCombatEn(state) ? `🌵 ${_uName(target, true)} gained Thorns (${target.thorns}T)!` : `🌵 ${target.zh_name} 获得 ${target.thorns} 回合【荆棘反伤】！`);
        } else if (ef.type === 'haste') {
          target.haste = Math.max(target.haste || 0, (ef.dur || 2) + _supDurAdd);
          logEvent(state, _isCombatEn(state) ? `⚡ ${_uName(target, true)} gained Haste (${target.haste}T, SPD +4)!` : `⚡ ${target.zh_name} 获得 ${target.haste} 回合【迅捷】（速度+4）！`);
        } else if (ef.type === 'guard' && target.uid !== actor.uid) {
            const _side = actor.side === 'hero' ? state.heroes : state.enemies;
            if (actor.guardingUid && actor.guardingUid !== target.uid) { const _prev = _side.find(x => x.uid === actor.guardingUid); if (_prev && _prev.guardedByUid === actor.uid) { _prev.guardedByUid = null; _prev.guardDur = 0; } }
            if (target.guardedByUid && target.guardedByUid !== actor.uid) { const _oldG = _side.find(x => x.uid === target.guardedByUid); if (_oldG && _oldG.guardingUid === target.uid) _oldG.guardingUid = null; }
            target.guardedByUid = actor.uid;
            target.guardDur = (ef.dur || 3) + _supDurAdd;
            actor.guardingUid = target.uid;
          } else if (ef.type === 'tideBarrier') {
            if (!actor._b1TideBarrierDrained) {
              actor._b1TideBarrierDrained = true;
              const _tbPool = Math.round(actor.tidePool || 0);
              actor._b1TideShieldAmt = (ef.baseShield || 8) + _tbPool;
              actor.tidePool = 0;
              if (_tbPool > 0) {
                const _waveDmg = Math.max(6, Math.round(_tbPool * 1.35));
                for (let _wi = 0; _wi < (state.enemies || []).length; _wi++) {
                  const _we = state.enemies[_wi];
                  if (_we && !_we.dead && !_we.isCorpse) applyDamage(state, _we, _waveDmg, { killer: actor, sourceLabel: '蓄潮涌浪' });
                }
              }
              if (state && state.stats) state.stats.tideShieldGranted = (state.stats.tideShieldGranted || 0) + actor._b1TideShieldAmt;
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'ds_whale', unitUid: actor.uid, mechanic: 'tidePool', kind: 'release', val: actor._b1TideShieldAmt, evoStage: actor.evoStage || 0 });
              }
            }
            const _tbResLv = Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1);
            const _shBase = actor._b1TideShieldAmt || (ef.baseShield || 8);
            const _shVal = Math.max(1, Math.round(_shBase * (1 + _tbResLv * 0.07) + (target.maxHp || 40) * 0.03));
            target.tempShield = Math.min(Math.round((target.maxHp || 40) * 0.55), (target.tempShield || 0) + _shVal);
            target.tideWaveMit = Math.max(target.tideWaveMit || 0, ef.mitDur || 1);
            const _bd = (ef.dur || 3) + _supDurAdd;
            if (ef.dmgVal) pushUniqueMod(target, { stat: 'dmgPct', val: ef.dmgVal, dur: _bd, label: '潮幕祝祷', sourceKey: 'tideBarrier:dmgPct' });
            if (ef.accVal) pushUniqueMod(target, { stat: 'acc', val: ef.accVal, dur: _bd, label: '潮幕祝祷', sourceKey: 'tideBarrier:acc' });
            if (ef.critVal) pushUniqueMod(target, { stat: 'crit', val: ef.critVal, dur: _bd, label: '潮幕祝祷', sourceKey: 'tideBarrier:crit' });
            applyHoT(target, 4, _bd, 1, '潮幕润泽');
          } else if (ef.type === 'tideGuard') {
            target.dots = [];
            pushUniqueMod(actor, { stat: 'prot', val: ef.protVal || 22, dur: (ef.dur || 2) + _supDurAdd, label: '蓄潮承苦', sourceKey: 'tideGuard:prot' });
          } else if (ef.type === 'tideSoothe') {
            const _drain = Math.min(ef.maxDrain || 15, actor.tidePool || 0);
            actor.tidePool = Math.max(0, (actor.tidePool || 0) - _drain);
            const _sh = 6 + Math.floor(_drain / 3);
            for (let _ti = 0; _ti < (state.heroes || []).length; _ti++) {
              const _th = state.heroes[_ti];
              if (_th && !_th.dead) applyStress(state, _th, -_sh, '净潮减压');
            }
            pushUniqueMod(actor, { stat: 'res_all', val: ef.resVal || 24, dur: (ef.dur || 3) + _supDurAdd, label: '净潮抗性', sourceKey: 'tideSoothe:res_all' });
          } else if (ef.type === 'heatVent') {
            const _vented = Math.max(0, Math.floor(actor.dragonHeat || 0));
            actor.dragonHeat = 0;
            const _pv = (ef.baseProt || 20) + _vented * (ef.protPerHeat || 8);
            pushUniqueMod(actor, { stat: 'prot', val: _pv, dur: (ef.dur || 2) + _supDurAdd, label: '泄压龙甲', sourceKey: 'heatVent:prot' });
          } else if (ef.type === 'heatRoar') {
            const _rd = (ef.dur || 3) + _supDurAdd;
            if (ef.protVal) pushUniqueMod(target, { stat: 'prot', val: ef.protVal, dur: _rd, label: '威压龙吟吼', sourceKey: 'heatRoar:prot' });
            if (ef.dmgVal) pushUniqueMod(target, { stat: 'dmgPct', val: ef.dmgVal, dur: _rd, label: '威压龙吟吼', sourceKey: 'heatRoar:dmgPct' });
            if (ef.stressHeal) applyStress(state, target, -ef.stressHeal, '威压龙吟吼');
            if (!actor._b1HeatRoarGain) { actor._b1HeatRoarGain = true; actor.dragonHeat = Math.min(3, (actor.dragonHeat || 0) + 1); }
          } else if (ef.type === 'sunlitHearth') {
            const _shResLv = Math.max(0, Number(actor.resolveLv != null ? actor.resolveLv : (actor.level || 1)) - 1);
            const _sunShield = Math.max(4, Math.round(8 * (1 + _shResLv * 0.07) + (target.maxHp || 40) * 0.03));
            target.tempShield = Math.min(Math.round((target.maxHp || 40) * 0.55), (target.tempShield || 0) + _sunShield);
            if (ef.stressHeal) applyStress(state, target, -ef.stressHeal, '暖炉护心盾');
            if (!actor._b1HearthTorch) {
              actor._b1HearthTorch = true;
              state.torch = clamp((state.torch != null ? state.torch : 75) + (ef.torch || 12), 0, 100);
              if (state.torch >= 75) actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
            }
          } else if (ef.type === 'twinAstral') {
            actor.cloneEcho = { dur: Math.max(ef.echoDur || 3, actor.cloneEcho ? actor.cloneEcho.dur : 0), ratio: ef.ratio || 0.65 };
            actor.stealth = Math.max(actor.stealth || 0, ef.stealthDur || 2);
            pushUniqueMod(actor, { stat: 'dodge', val: ef.dodgeVal || 18, dur: (ef.echoDur || 3) + _supDurAdd, label: '星影猫爪扑', sourceKey: 'twinAstral:dodge' });
          } else if (ef.type === 'bloodFrenzy') {
            if ((actor.bloodChalices || 0) >= 1) {
              actor.bloodChalices -= 1;
              actor.chaliceCheatDeathReady = actor.bloodChalices >= 3;
            } else if (actor.hp > 1) {
              actor.hp = Math.max(1, actor.hp - Math.max(1, Math.round((actor.maxHp || 40) * 0.06)));
            }
            const _fd = (ef.dur || 3) + _supDurAdd;
            pushUniqueMod(actor, { stat: 'dmgPct', val: ef.dmgVal || 38, dur: _fd, label: '蝙蝠群扑咬', sourceKey: 'bloodFrenzy:dmgPct' });
            pushUniqueMod(actor, { stat: 'spd', val: ef.spdVal || 4, dur: _fd, label: '蝙蝠群扑咬', sourceKey: 'bloodFrenzy:spd' });
            actor.riposte = { dur: 2, dmgMod: ef.riposteMod || 0.9 };
          }
        }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'myt_ac_acc') && hits.length === 0) { state.torch = Math.min(100, (state.torch != null ? state.torch : 100) + 4); if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1; }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_ac_acc') && hits.length === 0) {
          state.torch = Math.min(100, (state.torch != null ? state.torch : 100) + 4);
        }
        // M4_R54: llama_alpaca pact exchange on lla_3 (absorb ally DoTs -> curse dmg) & lla_4 (ally +10 stress, actor step forward +1, bonus shield if burdened)
        if (actor.side === 'hero' && actor.id === 'llama_alpaca' && !actor.isDegraded && target && !target.dead) {
          if (skill.id === 'lla_3') {
            const allyDots = (target.dots || []).filter((d) => d && d.dur > 0);
            if (allyDots.length > 0 && target.uid !== actor.uid) {
              if (!Array.isArray(actor.dots)) actor.dots = [];
              let dotTotal = 0;
              for (let di = 0; di < allyDots.length; di++) {
                actor.dots.push(Object.assign({}, allyDots[di]));
                dotTotal += (allyDots[di].dmg || 3);
              }
              target.dots = [];
              const liveFoes = (state.enemies || []).filter((e) => !e.dead && !e.isCorpse);
              if (liveFoes.length) {
                const foe = liveFoes[Math.floor(state.rng() * liveFoes.length)];
                const _revCap = Math.min(Math.round((actor.atk || 12) * 1.25), Math.round((foe.maxHp || 80) * (foe.tier === 'boss' ? 0.14 : 0.25))); const revDmg = Math.max(4, Math.min(_revCap, Math.round(dotTotal * 1.2)));
                applyDamage(state, foe, revDmg, { killer: actor, armorPierce: 1, sourceLabel: '蚀命转嫁反伤' });
                logEvent(state, _isCombatEn(state) ? `🦙 [Blight Transfer] ${_uName(actor, true)} absorbed ${allyDots.length} DoT(s) from ${_uName(target, true)} and dealt ${revDmg} true DMG to ${_uName(foe, true)}!` : `🦙 [蚀命转嫁] ${actor.zh_name} 替 ${target.zh_name} 承接 ${allyDots.length} 层 持续伤害，反手对 ${foe.zh_name} 造成 ${revDmg} 诅咒真伤！`);
              }
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'llama_alpaca', unitUid: actor.uid, mechanic: 'pactExchange', kind: 'absorb', val: allyDots.length, evoStage: actor.evoStage || 0 });
              }
            } else {
              applyStress(state, actor, 6, '无厄承契');
              logEvent(state, _isCombatEn(state) ? `🦙 [Pact Toll] ${_uName(actor, true)} had no DoTs to absorb and took +6 Stress to uphold the pact!` : `🦙 [契约代价] ${actor.zh_name} 无 持续伤害 可吸，自承 +6 压力维持疗愈契约！`);
            }
          } else if (skill.id === 'lla_4') {
            applyStress(state, target, 10, '血咒灌注代价');
            moveUnitInSide(state.heroes, actor, -1);
            const burdened = ((target.dots || []).length > 0 || (target.stress || 0) >= 35);
            if (burdened) {
              target.shield = Math.min(Math.round((target.maxHp || 50) * 0.6), (target.shield || 0) + 12);
              logEvent(state, _isCombatEn(state) ? `🦙 [Bloodhex Surge] ${_uName(target, true)} gained +12 Shield from afflicted bloodhex (+10 Stress; ${_uName(actor, true)} stepped forward 1)!` : `🦙 [血咒超载] ${target.zh_name} 身负厄运，血咒灌注额外赋予 12 护盾（代价 +10 压，${actor.zh_name} 前移 1 格）！`);
            } else {
              logEvent(state, _isCombatEn(state) ? `🦙 [Bloodhex Toll] ${_uName(target, true)} took +10 Stress for fury infusion; ${_uName(actor, true)} stepped forward 1!` : `🦙 [血咒代价] ${target.zh_name} 承受 +10 压力换取狂暴灌注，${actor.zh_name} 被迫前移 1 格！`);
            }
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'llama_alpaca', unitUid: actor.uid, mechanic: 'pactExchange', kind: 'infuse', val: burdened ? 2 : 1, evoStage: actor.evoStage || 0 });
            }
          }
        }
        // M4_R54: minimax_conch double-beat (harmony vs forte) on support skills (mmx_2 & mmx_5)
        if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded && !actor._mmxSuppBeatDone && target && !target.dead) {
          actor._mmxSuppBeatDone = true;
          const _beat = actor.conchBeat === 'forte' ? 'forte' : 'harmony';
          const _allAllies = (state.heroes || []).filter((h) => h && !h.dead);
          const _allFoes = (state.enemies || []).filter((e) => e && !e.dead && !e.isCorpse);
          if (skill.id === 'mmx_2') {
            if (_beat === 'harmony') {
              if (Array.isArray(target.dots)) {
                target.dots = target.dots.filter((d) => d && !['bleed', 'burn', 'blight'].includes(d.type));
              }
              const _lowPre = (target._mmxPreHealRatio != null ? target._mmxPreHealRatio : (target.hp / Math.max(1, target.maxHp || 1))) < 0.50;
              const _lowPost = (target.hp / Math.max(1, target.maxHp || 1)) < 0.50;
              if (_lowPre || _lowPost) {
                target.tempShield = Math.min(Math.round((target.maxHp || 40) * 0.9), (target.tempShield || 0) + 8);
                logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Tidal Aria] Cleansed Bleed/Burn/Blight on ${_uName(target, true)} and granted +8 low-HP Shield!` : `🎵 [和弦拍·潮汐咏叹] 清除 ${target.zh_name} 流血/灼烧/剧毒，残血额外赋予 +8 护盾！`);
              } else {
                logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Tidal Aria] Cleansed Bleed/Burn/Blight on ${_uName(target, true)}!` : `🎵 [和弦拍·潮汐咏叹] 清除 ${target.zh_name} 流血/灼烧/剧毒！`);
              }
            } else {
              if (Array.isArray(target.mods)) target.mods = target.mods.filter((m) => !m || (m.val || 0) >= 0);
              target.vulnerable = 0; target.slow = 0; target.blind = 0; target.grievous = 0; target.marked = 0;
              pushUniqueMod(target, { stat: 'dmgPct', val: 22, dur: 2, label: '强音回响增伤', sourceKey: 'mmx2_forte:dmgPct' });
              state.torch = clamp((state.torch != null ? state.torch : 100) + 8, 0, 100);
              logEvent(state, _isCombatEn(state) ? `🎼 [Forte · Tidal Aria] Cleansed debuffs on ${_uName(target, true)}, granting +22% DMG (2T) & +8 Torch!` : `🎼 [强音拍·潮汐咏叹] 清除 ${target.zh_name} 减益，赋予伤害 +22%（2回合）并恢复火把 +8！`);
            }
            delete target._mmxPreHealRatio;
          } else if (skill.id === 'mmx_5') {
            const _prevR5 = target.riposte;
            target.riposte = { dur: Math.max(2, _prevR5 ? _prevR5.dur : 0), dmgMod: Math.max(0.72, _prevR5 ? _prevR5.dmgMod : 0) };
            if (_beat === 'harmony') {
              target.stunned = false;
              target.slow = 0;
              pushUniqueMod(actor, { stat: 'dodge', val: 12, dur: 1, label: '和弦贝壳身法', sourceKey: 'mmx5_harm_self:dodge' });
              logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Conch Echo] ${_uName(target, true)} gained Riposte (2T) & cleared Stun/Slow; ${_uName(actor, true)} +12 DODGE (1T)!` : `🎵 [和弦拍·贝壳共鸣] ${target.zh_name} 获得2回合反击并清除眩晕/减速，${actor.zh_name} 自身闪避 +12（1回合）！`);
            } else {
              for (let ai = 0; ai < _allAllies.length; ai++) {
                pushUniqueMod(_allAllies[ai], { stat: 'crit', val: 10, dur: 1, label: '强音终章齐鸣', sourceKey: 'mmx5_forte_all:crit' });
              }
              const _frontFoes = _allFoes.filter((e) => unitCoversAnyRank(e, [1, 2]));
              const _fTargets = _frontFoes.length ? _frontFoes : _allFoes.slice(0, 1);
              for (let fi = 0; fi < _fTargets.length; fi++) {
                const _td = randInt(state.rng, 5, 7);
                applyDamage(state, _fTargets[fi], _td, { killer: actor, armorPierce: 1, sourceLabel: '强音音波震荡' });
              }
              logEvent(state, _isCombatEn(state) ? `🎼 [Forte · Conch Echo] ${_uName(target, true)} gained Riposte (2T), Party +10% CRIT (1T), and shocked enemy frontline for 5-7 true DMG!` : `🎼 [强音拍·贝壳共鸣] ${target.zh_name} 获得2回合反击，全队暴击 +10%（1回合）并震荡敌方前排造成 5-7 真伤！`);
            }
          }
        }
        if (typeof DDB1ReworkWhaleDragon !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'ds_whale' && typeof DDB1ReworkWhaleDragon.resolveWhaleSkillRework === 'function') {
            DDB1ReworkWhaleDragon.resolveWhaleSkillRework(state, actor, skill, [target]);
          } else if (actor.id === 'gpt_dragon' && typeof DDB1ReworkWhaleDragon.resolveDragonSkillRework === 'function') {
            DDB1ReworkWhaleDragon.resolveDragonSkillRework(state, actor, skill, [target]);
          }
        }
        if (typeof DDB1ReworkFlameVamp !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'claude_flame' && typeof DDB1ReworkFlameVamp.resolveFlameSkillRework === 'function') {
            DDB1ReworkFlameVamp.resolveFlameSkillRework(state, actor, skill, [target]);
          } else if (actor.id === 'grok_vamp' && typeof DDB1ReworkFlameVamp.resolveVampSkillRework === 'function') {
            DDB1ReworkFlameVamp.resolveVampSkillRework(state, actor, skill, [target]);
          }
        }
        if (typeof DDB2PrimitivesCatWenxin !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'gemini_cat' && typeof DDB2PrimitivesCatWenxin.resolveCatPrimitiveSkill === 'function') {
            DDB2PrimitivesCatWenxin.resolveCatPrimitiveSkill(state, actor, skill, [target]);
          }
        }
        if (typeof DDB3TileTrapsTrio !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDB3TileTrapsTrio.resolveTrioSkill === 'function') {
          DDB3TileTrapsTrio.resolveTrioSkill(state, actor, skill, [target]);
        }
        if (typeof DDB4PrimitivesFinal6 !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDB4PrimitivesFinal6.resolveFinal6Skill === 'function') {
          DDB4PrimitivesFinal6.resolveFinal6Skill(state, actor, skill, [target]);
        }
        if (typeof DDR86PrimitivesSfxSweep !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDR86PrimitivesSfxSweep.executeSweptSkillPrimitive === 'function') {
          DDR86PrimitivesSfxSweep.executeSweptSkillPrimitive(state, actor, target, skill);
        }
        const _isSelfTgt = !target || target.uid === actor.uid; logEvent(state, _isCombatEn(state) ? (_isSelfTgt ? `✨ ${_uName(actor, true)} casts "${skill.en_name || skill.name}"!` : `✨ ${_uName(actor, true)} cast [${skill.en_name || skill.name}] on ${_uName(target, true)}!`) : (_isSelfTgt ? `✨ ${actor.zh_name} 施放「${skill.name}」！` : `✨ ${actor.zh_name} 对 ${target.zh_name} 施放「${skill.name}」！`));
        hits.push({ targetUid: target.uid, hit: true, support: true, crit: false, critHeal: !!_supCritHealed, dodge: false, riposte: false, dmg: 0, heal: Math.max(0, (target.hp || 0) - (_supPreHp || 0)) });
        continue;
      }

      // Offensive resolution
      if (typeof DDBattlefieldPrimitives !== 'undefined' && typeof DDBattlefieldPrimitives.isMeleeBlockedByStance === 'function' && DDBattlefieldPrimitives.isMeleeBlockedByStance(target, skill)) {
        const _stKey = typeof target.stance === 'string' ? target.stance : (target.stance && (target.stance.key || target.stance.id)); const _stMeta = _stKey && typeof DDBattlefieldPrimitives !== 'undefined' && DDBattlefieldPrimitives.STANCE_CATALOG ? DDBattlefieldPrimitives.STANCE_CATALOG[_stKey] : null; logEvent(state, _isCombatEn(state) ? `🪽 [Stance Evade] ${_uName(target, true)} (${(_stMeta && (_stMeta.en || _stMeta.label)) || 'Airborne'}) evaded ${_uName(actor, true)}'s melee [${skill.en_name || skill.name}]!` : `🪽 [姿态规避] ${target.zh_name} 处于【${(_stMeta && _stMeta.label) || (target.stance && target.stance.label) || '滞空'}】姿态，免疫了 ${actor.zh_name} 的近战「${skill.name}」！`);
        hits.push({ targetUid: target.uid, hit: false, support: false, blockedByStance: true, crit: false, dodge: true, riposte: !!isRiposte, dmg: 0, heal: 0 });
        continue;
      }
      const acc = (skill.acc || 85) + getStat(actor, 'acc', state) - (actor.blind > 0 ? 25 : 0);
      let rawDodge = target.isCorpse ? 0 : getStat(target, 'dodge', state);
      if (actor.side === 'hero' && (hasEquipImplicit(actor, 'imp_true_crown') || (hasEquipImplicit(actor, 'imp_mh_weapon') && target.maxHp > 0 && (target.hp / target.maxHp) <= 0.4))) rawDodge = Math.max(0, rawDodge - 15);
      const _lctSmallPen = 0;
      if (actor.side === 'enemy' && hasEnemyAffix(actor, 'true_sight')) rawDodge = Math.round(rawDodge * 0.70);
      const hitChance = clamp(acc - _lctSmallPen - rawDodge, 5, 95);
      if (state.rng() * 100 >= hitChance) {
        logEvent(state, _isCombatEn(state) ? `💨 ${_uName(target, true)} dodged ${_uName(actor, true)}'s [${skill.en_name || skill.name}]!` : `💨 ${actor.zh_name} 的「${skill.name}」被 ${target.zh_name} 闪避！`);
        if (target.side === 'hero' && hasEquipImplicit(target, 'myt_yh_armor') && actor.side === 'enemy' && !actor.dead) {
          (state.heroes || []).forEach(h => { if (h && !h.dead) applyStress(state, h, -2, '九尾幻身'); });
          if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
        }
        if (target.side === 'hero' && hasEquipImplicit(target, 'imp_yh_armor') && actor.side === 'enemy' && !actor.dead) {
          const _yhDmg = Math.max(3, Math.round(((target.dmgMax || 10) + (target.level || 1) * 2) * 0.45));
          applyDamage(state, actor, _yhDmg, { killer: target, sourceLabel: '妖影连闪' });
        }
        hits.push({ targetUid: target.uid, hit: false, support: false, crit: false, dodge: true, riposte: !!isRiposte, dmg: 0, heal: 0 });
        continue;
      }
      if (actor.side === 'enemy' && hasEnemyAffix(actor, 'true_sight') && target.side === 'hero' && !target.dead && getStat(target, 'dodge', state) >= 45) {
        applyStress(state, target, 6, '真视猎杀');
      }

      let critBonus = 0;
      if (actor.id === 'grok_vamp' && !actor.isDegraded && ((target.elements && (target.elements.bleed > 0 || target.elements.curse > 0)) || target.dots.some((d) => d.type === 'bleed'))) {
        critBonus += 15;
      }
      if (actor.side === 'hero' && actor.evoDoctrineId === 'blind_mirage' && (target.blind > 0 || target.slow > 0)) {
        applyStress(state, actor, -3, '迷雾致盲减压');
      }
      if (actor.side === 'hero' && actor.evoDoctrineId === 'cleave_vanguard' && ((target.rank || 1) <= 2 || (target.elements && target.elements.sunder > 0))) {
        critBonus += 10;
      }
      if (actor.side === 'hero' && actor.evoDoctrineId === 'assassin_shadow' && ((actor.stealth || 0) > 0 || (target.maxHp > 0 && target.hp / target.maxHp >= 0.85))) {
        critBonus += 25;
      }
      if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_cm_acc') && (state.round || 1) <= 1) critBonus += 10;
      if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_me_acc') && (state.torch != null ? state.torch : 100) <= 40) critBonus += 8;
      if (typeof DDB1ReworkWhaleDragon !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'ds_whale' && typeof DDB1ReworkWhaleDragon.resolveWhaleSkillRework === 'function') {
            DDB1ReworkWhaleDragon.resolveWhaleSkillRework(state, actor, skill, [target]);
          } else if (actor.id === 'gpt_dragon' && typeof DDB1ReworkWhaleDragon.resolveDragonSkillRework === 'function') {
            DDB1ReworkWhaleDragon.resolveDragonSkillRework(state, actor, skill, [target]);
          }
        }
        if (typeof DDB1ReworkFlameVamp !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'claude_flame' && typeof DDB1ReworkFlameVamp.resolveFlameSkillRework === 'function') {
            DDB1ReworkFlameVamp.resolveFlameSkillRework(state, actor, skill, [target]);
          } else if (actor.id === 'grok_vamp' && typeof DDB1ReworkFlameVamp.resolveVampSkillRework === 'function') {
            DDB1ReworkFlameVamp.resolveVampSkillRework(state, actor, skill, [target]);
          }
        }
        if (typeof DDB2PrimitivesCatWenxin !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'gemini_cat' && typeof DDB2PrimitivesCatWenxin.resolveCatPrimitiveSkill === 'function') {
            DDB2PrimitivesCatWenxin.resolveCatPrimitiveSkill(state, actor, skill, [target]);
          }
        }
        if (typeof DDB3TileTrapsTrio !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDB3TileTrapsTrio.resolveTrioSkill === 'function') {
          DDB3TileTrapsTrio.resolveTrioSkill(state, actor, skill, [target]);
        }
        if (typeof DDB4PrimitivesFinal6 !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDB4PrimitivesFinal6.resolveFinal6Skill === 'function') {
          DDB4PrimitivesFinal6.resolveFinal6Skill(state, actor, skill, [target]);
        }
        if (typeof DDR86PrimitivesSfxSweep !== 'undefined' && actor.side === 'hero' && !actor.isDegraded && typeof DDR86PrimitivesSfxSweep.executeSweptSkillPrimitive === 'function') {
          DDR86PrimitivesSfxSweep.executeSweptSkillPrimitive(state, actor, target, skill);
        }
        if (typeof DDBattlefieldPrimitives !== 'undefined' && actor.side === 'hero' && !actor.isDegraded) {
          if (actor.id === 'ds_whale' && skill.id === 'ds_2' && typeof DDBattlefieldPrimitives.deployTileZone === 'function') {
            DDBattlefieldPrimitives.deployTileZone(state, 'hero', actor.rank || 1, { kind: 'tide_wall', dur: 2 });
          } else if (actor.id === 'gpt_dragon' && skill.id === 'gpt_2' && typeof DDBattlefieldPrimitives.setUnitStance === 'function') {
            DDBattlefieldPrimitives.setUnitStance(state, actor, (actor.stance === 'airborne' || (actor.stance && actor.stance.key === 'airborne')) ? 'grounded_dive' : 'airborne');
          } else if (actor.id === 'grok_vamp' && skill.id === 'grk_2' && !target.dead && !target.isCorpse && typeof DDBattlefieldPrimitives.createUnitLink === 'function') {
            DDBattlefieldPrimitives.createUnitLink(state, actor, target, { kind: 'blood_siphon_transfer', ratio: 0.45, dur: 2 });
          } else if (actor.id === 'llama_alpaca' && skill.id === 'lla_2' && !target.dead && !target.isCorpse && typeof DDBattlefieldPrimitives.createUnitLink === 'function') {
            DDBattlefieldPrimitives.createUnitLink(state, actor, target, { kind: 'debuff_transfer_chain', dur: 2 });
          } else if (actor.id === 'claude_flame' && skill.id === 'cla_3' && !target.dead && !target.isCorpse && typeof DDBattlefieldPrimitives.plantDelayedBomb === 'function') {
            const _claEn = (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')); DDBattlefieldPrimitives.plantDelayedBomb(state, target, { id: 'claude_ember_fuse', label: _claEn ? 'Ember Fuse' : '余烬时炸', icon: '💣', turns: 2, baseDmg: 12, elem: 'burn', detonateOnPush: true });
          }
        }
      if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded && skill.id === 'mmx_4' && actor.conchBeat === 'forte' && ((target.marked || 0) > 0 || (target.elements && target.elements.shock > 0))) critBonus += 15;
      if (_kimiChainUsed) critBonus += 15;
      if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded && skill.id === 'kim_3' && (target.marked || 0) > 0) critBonus += 15;
      if (actor.side === 'hero' && actor._manualCommandActive) critBonus += 12;
      const _appEnemyCritCap = (actor.side === 'enemy' && state.difficulty && state.difficulty.id === 'apprentice' && (state.gameWeek || 1) <= 4) ? 12 : 90;
      const critChance = clamp((skill.crit || 5) + getStat(actor, 'crit', state) + critBonus, 0, _appEnemyCritCap);
      let isCrit = !target.isCorpse && (state.rng() * 100 < critChance);
      if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_3' && actor._glm3WasStealthed && !target.isCorpse) {
        isCrit = true;
      }
      const _mis3Guillotine = Boolean(actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded && skill.id === 'mis_3' && actor.rank === 1 && !target.isCorpse && ((target.maxHp > 0 && (target.hp / target.maxHp) <= 0.50) || (target.dots && target.dots.some((d) => d && d.type === 'bleed')) || (target.elements && target.elements.bleed > 0)));
      if (_mis3Guillotine) isCrit = true;
      if (isCrit && target.side === 'hero' && (target.mistDeflect || 0) > 0) {
        isCrit = false;
      }
      if (isCrit) {
        state.stats.crits += 1;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'myt_yh_weapon') && target && !target.dead && !target.isCorpse) {
          if ((target.dots || []).some(d => d && d.type === 'bleed')) { target.dots.push({ type: 'bleed', dmg: 2, dur: 2, label: '八岐断空' }); }
          if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
        }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'myt_yh_acc') && target && !target.dead && !target.isCorpse) {
          pushUniqueMod(actor, { stat: 'spd', val: 1, dur: 2, label: '天鼓雷鸣', sourceKey: 'myt_yh_acc:spd' });
          if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
        }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_yh_acc')) {
          pushUniqueMod(actor, { stat: 'spd', val: 1, dur: 2, label: '百鬼夜行', sourceKey: 'imp_yh_acc:spd' });
        }
      }

      let dmg = 0;
      if ((skill.dmgMax || 0) > 0 || extraSummonDmg > 0) {
        let _critMul = actor.side === 'hero' ? (getStat(actor, 'critDmg', state) / 100) : ((state.difficulty && state.difficulty.id === 'apprentice') ? 1.30 : ((state.difficulty && state.difficulty.id === 'veteran') ? 1.38 : 1.5));
        if (actor.side === 'hero' && actor.evoDoctrineId === 'sniper_pierce' && actor.rank >= 3) _critMul += 0.25;
        if (actor.side === 'hero' && actor.evoDoctrineId === 'vuln_executioner' && target.vulnerable > 0) _critMul += 0.20;
        if (actor.side === 'hero' && actor.evoDoctrineId === 'assassin_shadow' && ((actor.stealth || 0) > 0 || (target.maxHp > 0 && target.hp / target.maxHp >= 0.85))) _critMul += 0.30;
        if (actor.side === 'hero' && actor.evoStage >= 2 && actor.evoCatalystIdx === 0 && (target.tier === 'boss' || target.tier === 'elite' || (target.size || 1) >= 2)) _critMul += 0.30;
        if (actor.side === 'hero' && actor.evoStage >= 2 && actor.evoCatalystIdx === 0 && (target.tier === 'boss' || target.tier === 'elite' || (target.size || 1) >= 2) && (target.vulnerable > 0 || target.blind > 0 || target.grievous > 0 || target.slow > 0)) _critMul += 0.15;
        if (isCrit && target.side === 'enemy' && hasEnemyAffix(target, 'resilient')) _critMul = Math.max(1.05, _critMul - 0.40);
        let base = isCrit ? Math.round((skill.dmgMax || 0) * _critMul) : randInt(state.rng, skill.dmgMin || 0, skill.dmgMax || 0);
        base += extraSummonDmg;
        base *= (1 + getStat(actor, 'dmgPct', state) / 100);
        if (actor.side === 'hero' && actor.evoDoctrineId === 'blind_mirage' && (target.blind > 0 || target.slow > 0)) {
          base = Math.round(base * 1.18);
        }
        if (actor.side === 'hero' && actor.evoDoctrineId === 'grievous_reaper' && target.grievous > 0) {
          base = Math.round(base * 1.12) + Math.max(2, Math.round(base * 0.12));
        }
        if (actor.side === 'hero' && !target.isCorpse) {
          if (actor._manualCommandActive) {
            base *= (target.tier === 'boss' && (target.bossChargeArmed || target.bossTelegraph)) ? 1.42 : 1.28;
          }
          if (hasEquipImplicit(actor, 'myt_nf_weapon') && target.elements && target.elements.freeze > 0) {
            base *= 1.10; if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_cm_weapon') && target.marked > 0) {
            base *= 1.12; if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_cm_acc') && (state.round || 1) <= 1) {
            pushUniqueMod(target, { stat: 'dodge', val: -6, dur: 1, label: '猎王疾影', sourceKey: 'myt_cm_acc:dodge' });
            if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_mh_acc') && target.dots && target.dots.length > 0) {
            base *= 1.08; if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_ac_weapon') && target.bossTelegraph) {
            pushUniqueMod(target, { stat: 'prot', val: -10, dur: 2, label: '天命裁决', sourceKey: 'myt_ac_weapon:prot' });
            if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          if (hasEquipImplicit(actor, 'myt_me_weapon') && (state.torch != null ? state.torch : 100) <= 40) {
            base *= 1.12; if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
          const _spPre = dispatchSetProcs(state, 'on_attack_pre', { unit: actor, target, skill, isCrit });
          if (_spPre && _spPre.dmgMul && _spPre.dmgMul !== 1) base *= _spPre.dmgMul;
          if (hasEquipImplicit(actor, 'myt_ra_weapon') && target.elements && target.elements.void > 0) {
            target.vulnerable = Math.max(target.vulnerable || 0, 1);
            if (state.stats) state.stats.mythicImplicitTriggers = (state.stats.mythicImplicitTriggers || 0) + 1;
          }
        }
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_nf_weapon') && target.elements && target.elements.freeze > 0) base *= 1.12;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_cm_weapon') && (actor.stealth || 0) > 0) base *= 1.18;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_me_weapon') && target.elements && (target.elements.burn > 0 || target.elements.shock > 0)) base *= 1.15;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_ac_weapon') && getStat(target, 'prot', state) >= 20) base *= 1.12;
        if (actor.side === 'hero' && hasEquipImplicit(actor, 'imp_ra_weapon') && !target.isCorpse) target.vulnerable = Math.max(target.vulnerable || 0, 2);
        if (actor.side === 'enemy') base *= getTorchBracket(state.torch, state.torchBrackets).enemyDmgMul;
        if (target.marked > 0 || (skill.id === 'grk_5' && target.elements && target.elements.curse > 0)) {
          const markEf = effs.find((e) => e.type === 'bonusVsMarked');
          let mm = markEf ? (markEf.val != null ? markEf.val : ((markEf.pct || 0) / 100)) : 0;
          if (actor.progMods && actor.progMods.bonusVsMarked) mm += actor.progMods.bonusVsMarked / 100;
          if (actor.eqBonus && actor.eqBonus.bonusVsMarked) mm += (actor.eqBonus.bonusVsMarked <= 1 ? actor.eqBonus.bonusVsMarked : actor.eqBonus.bonusVsMarked / 100);
          if (state.region && state.region.mechanic && state.region.mechanic.id === 'scales_of_duat') mm += 0.25;
          base *= (1 + mm);
        }
        // M4_R57: mimo_jester mim_5 real-time charmed/dazedFlaw battlefield settlement
        if (actor.side === 'hero' && actor.id === 'mimo_jester' && !actor.isDegraded && (skill.id === 'mim_5' || (skill.id || '').includes('finale'))) {
          const _tgtFlawed = Boolean((target.charmed || 0) > 0 || (target.dazedFlaw || 0) > 0);
          const _fieldFlaws = (state.enemies || []).filter((e) => e && !e.dead && !e.isCorpse && ((e.charmed || 0) > 0 || (e.dazedFlaw || 0) > 0)).length;
          const _finMul = 1 + (_tgtFlawed ? 0.45 : 0) + Math.min(4, _fieldFlaws) * 0.20;
          if (_finMul > 1) {
            base *= _finMul;
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'mimo_jester', unitUid: actor.uid, mechanic: 'dazedFlaw', kind: 'finale', val: _fieldFlaws, evoStage: actor.evoStage || 0 });
            }
            logEvent(state, _isCombatEn(state) ? `🎭 [Finale Crescendo] ${_uName(actor, true)} cashed in ${_fieldFlaws} Disoriented/Charmed foe(s) for ×${_finMul.toFixed(2)} DMG!` : `🎭 [失神终曲] ${actor.zh_name} 结算场上 ${_fieldFlaws} 名失神/魅惑目标，终曲伤害 ×${_finMul.toFixed(2)}！`);
          }
        }
        // M4_R54: minimax_conch mmx_1/mmx_4 forte +25% dmg & llama_alpaca lla_1/lla_2/lla_5 pact cost exchange
        if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded && (skill.id === 'mmx_1' || skill.id === 'mmx_4') && actor.conchBeat === 'forte') {
          base *= 1.25;
        }
        if (actor.side === 'hero' && actor.id === 'llama_alpaca' && !actor.isDegraded && !actor._llaAtkCostPaid) {
          actor._llaAtkCostPaid = true;
          if (skill.id === 'lla_1') {
            applyStress(state, actor, 8, '宿命锁链代价');
            actor._llaHighStress = (actor.stress || 0) >= 40;
          } else if (skill.id === 'lla_2') {
            const hpCost = Math.max(1, Math.round(actor.hp * 0.12));
            actor.hp = Math.max(1, actor.hp - hpCost);
            if (!Array.isArray(actor.dots)) actor.dots = [];
            actor.dots.push({ type: 'bleed', dmg: 2, dur: 2 });
            logEvent(state, _isCombatEn(state) ? `🦙 [Blood Array] ${_uName(actor, true)} paid ${hpCost} HP & 2T Bleed to Sunder all enemies!` : `🦙 [血阵代价] ${actor.zh_name} 自扣 ${hpCost} HP 并挂上 2 回合流血，换取敌方全体破甲！`);
          } else if (skill.id === 'lla_5') {
            const myDots = (actor.dots || []).filter((d) => d && d.dur > 0);
            actor._llaTransferDots = myDots.map((d) => Object.assign({}, d));
            actor.dots = [];
            if ((actor.stress || 0) >= 50) {
              applyStress(state, actor, -10, '高压泄压反噬');
              actor._llaStressVent = Math.max(5, Math.round((actor.atk || 12) * 0.55));
            }
          }
        }

        // M4_R56: kimi_moon kim_1 marked/deStealthed sniper scaling
        if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded && skill.id === 'kim_1') {
          if ((target.marked || 0) > 0) {
            if (target._deStealthedRound === state.round) {
              base *= 1.25;
              logEvent(state, _isCombatEn(state) ? `🎯 [Revealed Snipe] ${_uName(actor, true)} struck freshly exposed ${_uName(target, true)} for +25% DMG!` : `🎯 [破隐狙杀] ${actor.zh_name} 命中本回合刚被破隐的 ${target.zh_name}，额外增伤 +25%！`);
            }
          } else {
            base *= 0.85;
          }
        }
        // M4_R55: glm_3 stealth-break ambush bonus + steal cue
        if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_3' && actor._glm3WasStealthed) {
          base *= 1.65;
          if (!actor._glm3Logged) {
            actor._glm3Logged = true;
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'glm_fox', unitUid: actor.uid, mechanic: 'darkStealth', kind: 'steal', val: 1, evoStage: actor.evoStage || 0 });
            }
            logEvent(state, _isCombatEn(state) ? `🦊 [Ambush Siphon] ${_uName(actor, true)} broke Stealth: guaranteed CRIT, 50% Armor Pierce & +25% DMG!` : `🦊 [破隐窃魂] ${actor.zh_name} 破隐必暴、穿甲 50% 且伏击增伤 +25%！`);
          }
        }
        // M4_R57: mistral_baguette mis_2 stepEdge & mis_3 guillotine scaling
        if (actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded) {
          if (skill.id === 'mis_2' && !_mis2HadEdge) {
            base *= 0.80;
          } else if (skill.id === 'mis_3' && _mis3Guillotine) {
            base *= 1.55;
            logEvent(state, _isCombatEn(state) ? `🥖 [Guillotine] ${_uName(actor, true)} executed from Rank 1: guaranteed CRIT & +55% DMG!` : `🥖 [凌空断首] ${actor.zh_name} 1号位处决触发凌空断首，必暴且伤害 +55%！`);
          }
        }
        const bossEf = effs.find((e) => e.type === 'bonusVsBoss');
        if (bossEf && (target.tier === 'boss' || target.tier === 'elite' || (target.size || 1) >= 2)) base *= (1 + (bossEf.val != null ? bossEf.val : ((bossEf.pct || 0) / 100)));
        if (actor.side === 'hero' && actor.evoDoctrineId) {
          const doc = actor.evoDoctrineId;
          if (doc === 'cleave_vanguard' && skill.type === 'melee' && actor.rank >= 3) base *= 0.85;
          else if (doc === 'dot_catalyst') {
            const dotKinds = new Set((target.dots || []).map(d => d.type)).size;
            base *= (0.92 + Math.min(0.48, dotKinds * 0.12));
          } else if (doc === 'guardian_riposte') {
            base *= (1 + Math.floor(Math.max(0, getStat(actor, 'prot', state)) / 10) * 0.04);
          } else if (doc === 'medic_sanctuary') base *= 0.90;
          else if (doc === 'haste_echo') base *= 0.95;
          else if (doc === 'tempo_commander' || doc === 'control_disrupt') base *= 0.94;
          else if (doc === 'vamp_drain' && actor.maxHp > 0) {
            const missSteps = Math.floor(Math.max(0, 1 - actor.hp / actor.maxHp) * 10);
            if (missSteps > 0) base *= (1 + missSteps * 0.06);
          } else if (doc === 'aoe_cataclysm' && actor.evoOvercharge > 0 && Array.isArray(actor.skills) && actor.skills.length && skill.id === actor.skills[actor.skills.length - 1].id) {
            const oc = actor.evoOvercharge;
            base *= (1 + oc * 0.12);
            actor.evoOvercharge = 0;
            logEvent(state, _isCombatEn(state) ? `⚡ [Overcharge] ${_uName(actor, true)} discharged ${oc} core stack(s) for +${oc * 12}% finisher DMG!` : `⚡ [过载蓄能] ${actor.zh_name} 释放 ${oc} 层核能，终结技伤害 +${oc * 12}%！`);
          }
        }
        if (actor.side === 'hero' && actor.evoStage >= 2 && actor.evoCatalystIdx === 4 && target.maxHp > 0 && (target.hp / target.maxHp) <= 0.45) {
          base *= 1.35;
        }
        if (isRiposte && actor.riposte) {
          const ripBonus = (actor.side === 'hero' ? 1.08 : 1) + (((actor.eqBonus && actor.eqBonus.riposteBonus) || 0) + ((actor.progMods && actor.progMods.riposteBonus) || 0) + (hasEquipTrait(actor, 'riposte_master') ? 45 : 0)) / 100;
          base *= actor.riposte.dmgMod * ripBonus;
        }
        if (isCloneEcho && actor.cloneEcho) base *= actor.cloneEcho.ratio;

        const _efTideSurge = effs.find((e) => e.type === 'tideSurge');
        if (_efTideSurge && (actor.tidePool || 0) > 0) base += Math.round((actor.tidePool || 0) * (_efTideSurge.ratio || 0.45));
        const _efHeatSup = effs.find((e) => e.type === 'heatSupernova');
        if (_efHeatSup && (actor.dragonHeat || 0) >= 3) base *= (1 + (_efHeatSup.burstBonus || 0.55));
        const _efHeatChg = effs.find((e) => e.type === 'heatCharge');
        if (_efHeatChg && (actor.dragonHeat || 0) > 0) base *= (1 + (actor.dragonHeat || 0) * (_efHeatChg.dmgPerHeat || 0.15));
        const _efSunCens = effs.find((e) => e.type === 'sunlitCenser');
        if (_efSunCens && (state.torch || 0) >= 75) base *= (1 + (_efSunCens.bonusPct || 0.25));
        const _efTwinPrc = effs.find((e) => e.type === 'twinPierce');
        if (_efTwinPrc && actor.twinPhase === 'day') base *= (1 + (_efTwinPrc.dayBonus || 0.35));
        const _efBloodPact = effs.find((e) => e.type === 'bloodPactBite');
        if (_efBloodPact) base *= (1 + (_efBloodPact.dmgBonus || 0.25));
        const _eqPen = actor.side === 'hero' ? (getStat(actor, 'armorPen', state) / 100) : 0;
        const _apEff = effs.find((e) => e.type === 'armorPierce'); const _apEffRatio = (_apEff && typeof _apEff.ratio === 'number' && _apEff.ratio > 0 && _apEff.ratio < 1) ? _apEff.ratio : 0; const _isFullSkillAp = Boolean(_apEff && _apEffRatio === 0 && !_apEff.conditional); const _rawEqAp = actor.eqBonus && actor.eqBonus.armorPierce; const _passiveAp = _rawEqAp === true ? 0.35 : Math.min(0.65, Number(_rawEqAp || 0)); let armorPierce = _isFullSkillAp ? 1 : Math.min(0.65, _eqPen + _passiveAp + _apEffRatio);
        if (hasEquipTrait(actor, 'sniper_perch') && actor.rank >= 3) armorPierce = Math.max(armorPierce, 0.40);
        if (actor.side === 'hero' && actor.id === 'mimo_jester' && (skill.id === 'mim_5' || (skill.id || '').includes('finale'))) armorPierce = Math.max(armorPierce, 0.75);
        if (actor.side === 'hero' && actor.id === 'llama_alpaca' && skill.id === 'lla_1' && actor._llaHighStress) armorPierce = Math.max(armorPierce, 0.40);
        if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded && skill.id === 'mmx_1' && actor.conchBeat === 'forte') armorPierce = Math.max(armorPierce, 0.30);
        if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_3' && actor._glm3WasStealthed) armorPierce = Math.max(armorPierce, 0.50);
        if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded && skill.id === 'kim_1' && (target.marked || 0) > 0) armorPierce = 1;
        if (_mis2HadEdge) armorPierce = 1;
        if (actor.side === 'hero' && (actor.mimFlawPierce || 0) > 0 && ((target.charmed || 0) > 0 || (target.dazedFlaw || 0) > 0)) armorPierce = Math.max(armorPierce, 0.30);
        if (actor.side === 'hero' && (actor.executeBonus || 0) > 0 && target.maxHp > 0 && (target.hp / target.maxHp) <= 0.40) {
          base *= (1 + actor.executeBonus / 100);
        }
        if (actor.side === 'hero' && state.bonds && global && global.DDSystems) {
          const bondAlly = state.heroes.find(h => !h.dead && h.uid !== actor.uid && global.DDSystems.getBondLevel(state.bonds, actor.rosterUid, h.rosterUid) >= 5);
          const _bondChance = 0.22 + (getStat(actor, 'procRate', state) / 100);
          if (bondAlly && state.rng() < _bondChance) {
            base = Math.round(base * 1.15);
            logEvent(state, _isCombatEn(state) ? `💕 [Bond Assist] ${_uName(bondAlly, true)} assisted ${_uName(actor, true)} (+15% DMG)!` : `💕 [羁绊协战] ${bondAlly.zh_name} 策应 ${actor.zh_name}，伤害 +15%！`);
          }
        }
        if (target.isCorpse && (skill.effects || []).some(e => e.type === 'pull' || e.type === 'push' || e.type === 'clearCorpse')) {
          target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' }); target.isCorpse = false; target.hp = 0;
          compactSide(state.enemies);
          if (state && state.stats) state.stats.corpsesCleared = (state.stats.corpsesCleared || 0) + 1;
          if (actor && actor.side === 'hero' && !actor.dead) applyStress(state, actor, -3, '清尸破阵');
          const _exposedBack = (state.enemies || []).some(e => e && !e.dead && !e.isCorpse && e.rank <= 2 && Array.isArray(e.prefRanks) && e.prefRanks.length && e.prefRanks.indexOf(e.rank) === -1);
          logEvent(state, _isCombatEn(state) ? (_exposedBack ? `💀 [Corpse Cleared] ${_uName(actor, true)} shattered ${_uName(target, true)} (-3 Stress), exposing the enemy backline!` : `💀 [Corpse Cleared] ${_uName(actor, true)} shattered ${_uName(target, true)} (-3 Stress)!`) : (_exposedBack ? `💀 [清尸破阵] ${actor.zh_name} 击碎了 ${target.zh_name}（压力-3），敌方后排被迫暴露前排！` : `💀 [清尸破阵] ${actor.zh_name} 击碎了 ${target.zh_name}（压力-3）！`));
          continue;
        }
        const _mayRxBreakBoss = Boolean(target.tier === 'boss' && target.bossTelegraph && Array.isArray(target.bossTelegraph.breakElems) && target.bossTelegraph.breakElems.length > 0 && (skill.elem || (actor.eqBonus && actor.eqBonus.onHitElems && actor.eqBonus.onHitElems.length) || effs.some(e => e && (e.type === 'elem' || e.type === 'applyElem' || e.type === 'burn' || e.type === 'bleed' || e.type === 'blight' || e.type === 'freeze' || e.type === 'shock' || e.type === 'sunder' || e.type === 'void' || e.type === 'curse'))));
        dmg = applyDamage(state, target, base, { killer: actor, isCrit, armorPierce, sourceLabel: skill.name, deferBossCounter: _mayRxBreakBoss });
        if (isCrit && actor.side === 'hero' && actor.resolveState && actor.resolveState.type === 'virtue' && !actor.dead && actor._virtueRallyRound !== state.round) {
          const _rallyTgt = state.heroes.filter((h) => !h.dead && h.uid !== actor.uid && (h.stress || 0) >= 40).sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
          if (_rallyTgt) {
            actor._virtueRallyRound = state.round;
            applyStress(state, _rallyTgt, -3, '美德振奋');
            logEvent(state, _isCombatEn(state) ? `✨ [Virtue Rally] ${_uName(actor, true)}'s critical hit inspired ${_uName(_rallyTgt, true)} (-3 Stress)!` : `✨ [美德振奋] ${actor.zh_name} 暴击鼓舞了 ${_rallyTgt.zh_name}（压力 -3）！`);
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:virtue_rally', { actorUid: actor.uid, targetUid: _rallyTgt.uid, stressDelta: -3, u: _rallyTgt });
            }
          }
        }
      }

      // Claude detonateDot
      const detEf = effs.find((e) => e.type === 'detonateDot');
      if (detEf && !target.dead && !target.isCorpse) {
        const wantDotType = detEf.dotType || detEf.kind || null;
        let rem = 0;
        for (let i = target.dots.length - 1; i >= 0; i--) {
          if (!wantDotType || target.dots[i].type === wantDotType) {
            rem += target.dots[i].dmg * target.dots[i].dur;
            target.dots.splice(i, 1);
          }
        }
        if (rem > 0) {
          const _isBleedBlightDet = (wantDotType === 'bleed' || wantDotType === 'blight');
          const _detPot = (actor.side === 'hero' && _isBleedBlightDet) ? (1 + getStat(actor, 'statusPotency', state) / 100) : 1;
          const _bossRupture = (actor.side === 'hero' && target.tier === 'boss' && _isBleedBlightDet) ? 1.45 : 1;
          const b = Math.round(rem * (detEf.mult || (detEf.ratio ? 1 + detEf.ratio : 1.5)) * _detPot * _bossRupture);
          applyDamage(state, target, b, { killer: actor, armorPierce: true, sourceLabel: '异常引爆' });
          logEvent(state, _isCombatEn(state) ? `🔥 [Blight Detonate] Detonated DoTs on ${_uName(target, true)} for ${b} bonus true DMG!` : `🔥 [灾厄引爆] 引爆 ${target.zh_name} 持续异常造成 ${b} 额外真伤！`);
          if (actor.side === 'hero' && actor.evoDoctrineId === 'dot_catalyst') {
            const dh = Math.max(2, Math.round(actor.maxHp * 0.10));
            applyHeal(state, actor, dh);
            applyStress(state, actor, -4, '灾厄链爆');
          }
        }
      }

      if (target.isCorpse && effs.some((e) => e.type === 'clearCorpse')) {
        target.dead = true; if (target.bossTelegraph) { target.bossTelegraph = null; target.mods = (target.mods || []).filter(m => m.label !== '蓄力神甲'); } if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('combat:unit_lifecycle', { u: target, unitUid: target.uid, kind: 'death' }); target.isCorpse = false; target.hp = 0;
        compactSide(state.enemies);
        if (state && state.stats) state.stats.corpsesCleared = (state.stats.corpsesCleared || 0) + 1;
        if (actor && actor.side === 'hero' && !actor.dead) applyStress(state, actor, -3, '清尸破阵');
      }

      let stressAmt = skill.stress || 0;
      if (isCrit && actor.side === 'enemy') stressAmt += 8;
      if (stressAmt > 0 && target.side === 'hero' && !target.dead) applyStress(state, target, stressAmt, skill.name);
      if (isCrit && actor.side === 'hero') applyStress(state, actor, -4, '暴击鼓舞');
      if (isCrit && !target.dead && !target.isCorpse && state.region && state.region.mechanic && state.region.mechanic.id === 'scales_of_duat') {
        target.marked = Math.max(target.marked, 2);
      }

      // Secondary effects + Two-Phase Elemental Tagging -> Reaction Resolution (enables 3-element reactions!)
      const pierce = isCrit ? 20 : 0;
      let lastTaggedElem = null;
      const _sd2HadCond = false;
      if (!target.dead && !target.isCorpse) {
        for (let i = 0; i < effs.length; i++) {
          const ef = effs[i];
          if (ef.type === 'bleed' || ef.type === 'blight' || ef.type === 'burn') {
            const _pot = actor.side === 'hero' ? getStat(actor, 'statusPotency', state) : 0;
            if (state.rng() * 100 < (ef.chance || 100) + pierce + Math.round(_pot * 0.5) - getResist(target, ef.type)) {
              const _dotSlope = (state.difficulty && state.difficulty.id === 'veteran') ? 0.50 : 0.65;
              const _enemyDotScale = actor.side === 'enemy' ? (1 + Math.max(0, ((state.difficulty && state.difficulty.dmgMul) || 1) - 1) * _dotSlope) : 1;
              const dotAmp = (1 + (_pot / 100) + ((actor.eqBonus && Array.isArray(actor.eqBonus.set8Effects) && actor.eqBonus.set8Effects.includes('dotAmplify')) ? 0.35 : 0) + (hasEquipTrait(actor, 'dot_catalyst') ? 0.35 : 0)) * _enemyDotScale;
              const _bossDotScale = (!isRiposte && actor.side === 'hero' && target.tier === 'boss') ? Math.min(32, Math.round((target.maxHp || 0) * ((ef.type === 'bleed' || ef.type === 'blight') ? 0.032 : 0.018))) : 0;
              const _dotDurFinal = (ef.dur || 3) + ((_sd2HadCond && ef.type === 'blight') ? 1 : 0);
              target.dots.push({ type: ef.type, dmg: Math.max(1, Math.round((ef.dmg || 2) * dotAmp) + _bossDotScale), dur: _dotDurFinal });
              lastTaggedElem = tagElement(target, ef.type, _dotDurFinal) || lastTaggedElem;
              if (_sd2HadCond && ef.type === 'blight') {
                if (state.rng() * 100 < 135 + pierce - getResist(target, 'stun')) {
                  target.stunned = true;
                }
                logEvent(state, _isCombatEn(state) ? `🧪 [Neuro-Paralysis] ${_uName(target, true)} was Chilled/Shocked — Blight extended to ${_dotDurFinal}T & Stun roll triggered!` : `🧪 [神经瘫痪] ${target.zh_name} 带有冻结/感电，剧毒延长至 ${_dotDurFinal}T 并触发眩晕判定！`);
              }
            }
          } else if (ef.type === 'shock' || ef.type === 'freeze' || ef.type === 'sunder' || ef.type === 'void' || ef.type === 'curse') {
            const _effCh = (ef.chance != null ? (ef.chance <= 1 ? ef.chance * 100 : ef.chance) : 110); if (state.rng() * 100 < _effCh + pierce - getResist(target, 'debuff')) {
              lastTaggedElem = tagElement(target, ef.type, 3) || lastTaggedElem;
            }
          } else if (ef.type === 'spreadElements') {
            const activeElems = ELEM_KEYS.filter((k) => (target.elements && target.elements[k] > 0));
            const allFoes = state.enemies.filter((u) => !u.dead && !u.isCorpse && u.uid !== target.uid);
            for (let f = 0; f < allFoes.length; f++) {
              let spreadLast = null;
              for (let e = 0; e < activeElems.length; e++) spreadLast = tagElement(allFoes[f], activeElems[e], 3) || spreadLast;
              if (spreadLast) { delete allFoes[f]._elemPreExisting; resolveElementalReactions(state, actor, allFoes[f], 1, spreadLast); }
            }
          } else if (ef.type === 'stun') {
            if (state.rng() * 100 < (ef.chance || 100) + pierce - getResist(target, 'stun')) target.stunned = true;
            if (actor.side === 'hero' && target && target.tier === 'boss' && target.bossChargeArmed && !target.dead && !target.isCorpse) {
              evaluateBossChargeCounterplay(state, actor, target, skill);
            }
          } else if (ef.type === 'charm') {
            const _chImm = Boolean(target.charmImmune || target.tier === 'boss');
            if (!_chImm && state.rng() * 100 < (ef.chance || 120) + pierce - getResist(target, 'debuff')) {
              target.charmed = ef.dur || 1;
            } else if (actor.side === 'hero' && actor.id === 'mimo_jester' && !actor.isDegraded && skill.id === 'mim_1') {
              applyDazedFlaw(state, target);
              pushUniqueMod(target, { stat: 'dmgPct', val: -20, dur: 2, label: '失神萎靡', sourceKey: 'mim1_fallback:dmgPct' });
              logEvent(state, _isCombatEn(state) ? `💘 [Charm Fallback] ${_uName(target, true)} resisted Charm — inflicted Disoriented (2T) & -20% DMG!` : `💘 [魅惑转破绽] ${target.zh_name} 免疫/抵抗魅惑，改为强挂2回合失神破绽并降攻 20%！`);
            }
          } else if (ef.type === 'mark') {
            target.marked = Math.max(target.marked, ef.dur || 3);
            if (actor.side === 'hero' && target && target.tier === 'boss' && target.bossChargeArmed && !target.dead && !target.isCorpse) {
              evaluateBossChargeCounterplay(state, actor, target, skill);
            }
          } else if (ef.type === 'deStealth') {
            const _wasSt = (target.stealth || 0) > 0;
            target.stealth = 0;
            if (_wasSt) {
              target._deStealthedRound = state.round;
              if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded) {
                if (skill.id === 'kim_2') {
                  const _bladeD = Math.max(3, Math.round((dmg || 5) * 0.60));
                  applyDamage(state, target, _bladeD, { killer: actor, sourceLabel: '破隐飞刃' });
                  target.slow = Math.max(target.slow || 0, 2);
                  pushUniqueMod(target, { stat: 'spd', val: -3, dur: 2, label: '破隐减速', sourceKey: 'kim2_destealth:spd' });
                  logEvent(state, _isCombatEn(state) ? `🌙 [Reveal Blade] ${_uName(actor, true)} broke ${_uName(target, true)}'s Stealth for ${_bladeD} bonus DMG & Slow!` : `🌙 [破隐飞刃] ${actor.zh_name} 破除 ${target.zh_name} 潜行，追加 ${_bladeD} 飞刃伤害并减速！`);
                } else if (skill.id === 'kim_4') {
                  target.marked = Math.max(target.marked || 0, 2);
                  logEvent(state, _isCombatEn(state) ? `🔦 [Flare Lock] ${_uName(target, true)} was exposed by Flare and Marked for 2T!` : `🔦 [照明锁定] ${target.zh_name} 被照明弹破隐，自动挂上2回合标记！`);
                }
              }
            }
          } else if (ef.type === 'cureDots') {
            actor.dots = [];
          } else if (ef.type === 'purgeBuffs') {
            const _isUnpurgeable = (m) => !!(m && (m.unpurgeable || m.label === '蓄力神甲'));
            const hadPos = target.mods.some((m) => m.val > 0 && !_isUnpurgeable(m)) || !!target.riposte;
            target.mods = target.mods.filter((m) => m.val < 0 || _isUnpurgeable(m));
            target.riposte = null;
            if (hadPos && actor.side === 'hero' && actor.evoDoctrineId === 'control_disrupt' && !target.dead && !target.isCorpse) {
              const cdmg = Math.max(2, Math.round(target.hp * 0.12));
              applyDamage(state, target, cdmg, { killer: actor, armorPierce: true, sourceLabel: '失衡处决' });
              target.marked = Math.max(target.marked || 0, 2);
              logEvent(state, _isCombatEn(state) ? `⛓️ [Purge Execute] Dispel dealt ${cdmg} true DMG and Marked ${_uName(target, true)}!` : `⛓️ [失衡处决] 驱散触发真伤 ${cdmg} 并标记 ${target.zh_name}！`);
            }
                      if (ef.sunlit && actor.id === 'claude_flame') {
              if ((state.torch || 0) >= 75) {
                const _corpses = state.enemies.filter((x) => x && x.isCorpse && !x.dead);
                if (_corpses.length) {
                  _corpses.forEach((c) => { c.dead = true; c.isCorpse = false; });
                  state.enemies.filter((x) => x && !x.dead && !x.isCorpse).forEach((foe) => {
                    applyDamage(state, foe, ef.splashDmg || 6, { killer: actor, sourceLabel: '圣焰炸尸' });
                  });
                }
              }
              actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
              state.stats.sunlitVowTriggers = (state.stats.sunlitVowTriggers || 0) + 1;
              if (typeof global !== 'undefined' && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'claude_flame', unitUid: actor.uid, mechanic: 'sunlitVow', val: actor.sunlitVow, evoStage: actor.evoStage || 0 });
              }
            }
          } else if (ef.type === 'stealBuff') {
            const pos = target.mods.find((m) => m.val > 0 && !m.unpurgeable && m.label !== '蓄力神甲');
            if (pos) {
              const stolen = Object.assign({}, pos, { dur: Math.max(1, Math.min(4, Number(pos.dur) || 2)) });
              pushUniqueMod(actor, stolen);
              target.mods.splice(target.mods.indexOf(pos), 1);
              if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_3' && actor._glm3WasStealthed) {
                const _lowAlly = (state.heroes || []).filter((h) => h && !h.dead && h.uid !== actor.uid).sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)))[0];
                if (_lowAlly) {
                  pushUniqueMod(_lowAlly, Object.assign({}, stolen, { sourceKey: `glm3_share:${stolen.stat}` }));
                  logEvent(state, _isCombatEn(state) ? `🦊 [Spoils Share] ${_uName(actor, true)} shared stolen buffs with lowest-HP ally ${_uName(_lowAlly, true)}!` : `🦊 [破隐共享] ${actor.zh_name} 将窃取的增益共享给血量最低的 ${_lowAlly.zh_name}！`);
                }
              }
            }
          } else if (ef.type === 'stealGold') {
            let g = randInt(state.rng, ef.min || 20, ef.max || 50);
            if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded && skill.id === 'glm_1' && (actor._glmPreTorch != null ? actor._glmPreTorch : (state.torch || 75)) >= 65) {
              g = 0;
              logEvent(state, _isCombatEn(state) ? `☀️ [Exposed in Light] Torch >= 65 — ${_uName(actor, true)}'s pickpocket failed!` : `☀️ [高光暴露] 光照 >= 65，${actor.zh_name} 偷金失效！`);
            }
            state.stats.goldEarned += g;
          } else if (ef.type === 'vulnerable') {
          if (ef.chance == null || ef.chance >= 100 || state.rng() * 100 < ef.chance + pierce) {
            const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
            target.vulnerable = Math.max(target.vulnerable || 0, (ef.dur || 2) + _od);
            logEvent(state, _isCombatEn(state) ? `🎯 ${_uName(target, true)} inflicted with Vulnerable (${target.vulnerable}T, +25% DMG taken)!` : `🎯 ${target.zh_name} 陷入 ${target.vulnerable} 回合【易伤】（受击伤害+25%）！`);
          }
        } else if (ef.type === 'blind') {
          if (ef.chance == null || ef.chance >= 100 || state.rng() * 100 < ef.chance + pierce) {
            const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
            target.blind = Math.max(target.blind || 0, (ef.dur || 2) + _od);
            logEvent(state, _isCombatEn(state) ? `🙈 ${_uName(target, true)} inflicted with Blind (${target.blind}T, -25 ACC)!` : `🙈 ${target.zh_name} 陷入 ${target.blind} 回合【致盲】（精准-25）！`);
          }
        } else if (ef.type === 'grievous') {
          if (ef.chance == null || ef.chance >= 100 || state.rng() * 100 < ef.chance + pierce) {
            const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
            target.grievous = Math.max(target.grievous || 0, (ef.dur || 2) + _od);
            logEvent(state, _isCombatEn(state) ? `💔 ${_uName(target, true)} inflicted with Grievous (${target.grievous}T, -45% Healing)!` : `💔 ${target.zh_name} 陷入 ${target.grievous} 回合【重伤】（受疗-45%）！`);
          }
        } else if (ef.type === 'slow') {
          if (ef.chance == null || ef.chance >= 100 || state.rng() * 100 < ef.chance + pierce) {
            const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
            target.slow = Math.max(target.slow || 0, (ef.dur || 2) + _od);
            logEvent(state, _isCombatEn(state) ? `🐌 ${_uName(target, true)} inflicted with Slow (${target.slow}T, -3 SPD)!` : `🐌 ${target.zh_name} 陷入 ${target.slow} 回合【缓速】（速度-3）！`);
          }
        } else if (ef.type === 'debuff') {
            if (state.rng() * 100 < (ef.chance || 100) + pierce - getResist(target, 'debuff')) {
              const _od = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
              pushUniqueMod(target, { stat: ef.stat, val: ef.val, dur: (ef.dur || 2) + _od, label: skill.name, sourceKey: `${skill.id || skill.name}:debuff:${ef.stat}` });
              if (typeof DDBattlefieldPrimitives !== 'undefined' && typeof DDBattlefieldPrimitives.resolveLinkOnDebuff === 'function') DDBattlefieldPrimitives.resolveLinkOnDebuff(state, target, { type: 'curse', dmg: 2, dur: 2 });
            }
          } else if (ef.type === 'push' || ef.type === 'pull') {
            if (state.rng() * 100 < (ef.chance || 100) + pierce - getResist(target, 'move')) {
              const _oldRank = target.rank;
              const _moved = moveUnitInSide(target.side === 'hero' ? state.heroes : state.enemies, target, ef.type === 'push' ? (ef.amount || 1) : -(ef.amount || 1));
              if (_moved) {
                if (typeof DDBattlefieldPrimitives !== 'undefined') {
                  if (typeof DDBattlefieldPrimitives.triggerTileZoneOnMove === 'function') DDBattlefieldPrimitives.triggerTileZoneOnMove(state, target, target.rank);
                  if (typeof DDBattlefieldPrimitives.detonateBombsOnPush === 'function') DDBattlefieldPrimitives.detonateBombsOnPush(state, target);
                }
                if (target.side === 'hero' && hasEquipImplicit(target, 'imp_stance_greaves')) {
                  pushUniqueMod(target, { stat: 'prot', val: 15, dur: 2, label: '踏阵护胫', sourceKey: 'imp_stance:prot' });
                  applyStress(state, target, -4, '踏阵护胫');
                } else if (target.side === 'enemy' && !target.dead && !target.isCorpse) {
                  pushUniqueMod(target, { stat: 'acc', val: -8, dur: 2, label: '失位失衡', sourceKey: 'displaced:acc' });
                  pushUniqueMod(target, { stat: 'dodge', val: -8, dur: 2, label: '失位失衡', sourceKey: 'displaced:dodge' });
                  target.displacedTurns = 2;
                  if (state.stats) state.stats.enemiesDisplaced = (state.stats.enemiesDisplaced || 0) + 1;
                  if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                    global.DDEvents.emit('combat:unit_displaced', {
                      targetUid: target.uid, targetName: target.zh_name,
                      fromRank: _oldRank, toRank: target.rank, kind: ef.type, u: target
                    });
                  }
                  logEvent(state, _isCombatEn(state) ? `🔀 [Displaced] ${_uName(target, true)} was forced to Rank ${target.rank} (ACC -8 / DODGE -8)!` : `🔀 [破阵失衡] ${target.zh_name} 被强制位移至 ${target.rank} 号位（命中-8 / 闪避-8）！`);
                  if (target.side === 'enemy') triggerMimoPassiveFlaw(state, target, '强制位移');
                  if (target.tier === 'boss' && target.bossTelegraph) {
                    tryCounterBossTelegraph(state, target, ef.type === 'pull' ? '拉拽破阵' : '击退破阵');
                  }
                }
              }
            }
          } else if (ef.type === 'shuffle') {
            if (state.rng() * 100 < (ef.chance || 95) + pierce - getResist(target, 'move')) {
              const _shSide = target.side === 'hero' ? state.heroes : state.enemies;
              const _prevRanks = new Map(_shSide.map(u => [u.uid, u.rank]));
              shuffleSide(_shSide, state.rng);
              let _movedCnt = 0;
              for (let _si = 0; _si < _shSide.length; _si++) {
                const _su = _shSide[_si];
                if (!_su || _su.dead || _su.isCorpse) continue;
                if (_su.side === 'enemy' && _prevRanks.get(_su.uid) !== _su.rank) {
                  triggerMimoPassiveFlaw(state, _su, '乱序换位');
                }
                const _oldR = _prevRanks.get(_su.uid);
                if (_oldR != null && _su.rank !== _oldR) {
                  if (typeof DDBattlefieldPrimitives !== 'undefined') {
                    if (typeof DDBattlefieldPrimitives.triggerTileZoneOnMove === 'function') DDBattlefieldPrimitives.triggerTileZoneOnMove(state, _su, _su.rank);
                    if (typeof DDBattlefieldPrimitives.detonateBombsOnPush === 'function') DDBattlefieldPrimitives.detonateBombsOnPush(state, _su);
                  }
                  _movedCnt++;
                  if (_su.side === 'enemy') {
                    _su.displacedTurns = 2;
                    if (state.stats) state.stats.enemiesDisplaced = (state.stats.enemiesDisplaced || 0) + 1;
                    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                      global.DDEvents.emit('combat:unit_displaced', {
                        targetUid: _su.uid, targetName: _su.zh_name,
                        fromRank: _oldR, toRank: _su.rank, kind: 'shuffle', u: _su
                      });
                    }
                    if (_su.tier === 'boss' && _su.bossTelegraph) {
                      tryCounterBossTelegraph(state, _su, '乱阵破招');
                    }
                  }
                }
              }
              if (_movedCnt > 0 && target.side === 'enemy') {
                logEvent(state, _isCombatEn(state) ? `🌀 [Formation Shuffled] ${_movedCnt} enemies displaced and off-balance (ACC -8 / DODGE -8)!` : `🌀 [全军乱阵] ${_movedCnt} 名敌方被迫易位失衡（命中-8 / 闪避-8）！`);
              }
            }
          } else if (ef.type === 'lifesteal' && dmg > 0) {
            const _lsRaw = Math.max(1, Math.round(dmg * (ef.ratio || 0.5)));
            const _lsActual = applyHeal(state, actor, _lsRaw);
            if (actor.grievous > 0) logEvent(state, _isCombatEn(state) ? `💔 [Grievous] ${_uName(actor, true)}'s lifesteal reduced by 45% (+${_lsActual} HP)!` : `💔 [重伤抑制] ${actor.zh_name} 吸血回复被削减45%（实际+${_lsActual}）！`);
          } else if (ef.type === 'stressHeal' && actor.side === 'hero' && !actor._castStressHealDone) {
            actor._castStressHealDone = true;
            applyStress(state, actor, -(ef.val || ef.amount || 8), skill.name);
          } else if (ef.type === 'buff' && !actor.dead) {
            pushUniqueMod(actor, { stat: ef.stat, val: ef.val, dur: ef.dur || 2, label: skill.name, sourceKey: `${skill.id || skill.name}:self:${ef.stat}` });
          } else if (ef.type === 'block' && !actor.dead && !actor._castBlockDone) {
            actor._castBlockDone = true;
            const addB = Math.max(1, ef.stacks || ef.val || 1);
            actor.blockStacks = Math.min(4, (actor.blockStacks || 0) + addB);
            logEvent(state, _isCombatEn(state) ? `🛡️ ${_uName(actor, true)} gained ${addB} Block (${actor.blockStacks} total)!` : `🛡️ ${actor.zh_name} 获得 ${addB} 层【格挡】（当前${actor.blockStacks}层）！`);
          } else if (ef.type === 'thorns' && !actor.dead && !actor._castThornsDone) {
            actor._castThornsDone = true;
            actor.thorns = Math.max(actor.thorns || 0, ef.dur || 2);
            logEvent(state, _isCombatEn(state) ? `🌵 ${_uName(actor, true)} gained Thorns (${actor.thorns}T)!` : `🌵 ${actor.zh_name} 获得 ${actor.thorns} 回合【荆棘反伤】！`);
          } else if (ef.type === 'hot' && !actor.dead) {
            const _hd = (ef.dur || 3) + Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state)));
            const _hs = (ef.stacks || 1) + Math.max(0, Math.floor(getStat(actor, 'effectStackBonus', state)));
            applyHoT(actor, ef.val || 4, _hd, _hs, skill.name);
          } else if (ef.type === 'sot' && actor.side === 'hero' && !actor.dead) {
            const _sd = (ef.dur || 3) + Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state)));
            const _ss = (ef.stacks || 1) + Math.max(0, Math.floor(getStat(actor, 'effectStackBonus', state)));
            applySoT(actor, ef.val || 5, _sd, _ss, skill.name);
          } else if (ef.type === 'haste' && !actor.dead && !actor._castHasteDone) {
            actor._castHasteDone = true;
            actor.haste = Math.max(actor.haste || 0, ef.dur || 2);
            logEvent(state, _isCombatEn(state) ? `⚡ ${_uName(actor, true)} gained Haste (${actor.haste}T, SPD +4)!` : `⚡ ${actor.zh_name} 获得 ${actor.haste} 回合【迅捷】（速度+4）！`);
          } else if (ef.type === 'tideSurge' || ef.type === 'tideSurgeEvo' || ef.type === 'tideGlacierEvo') {
            const _cap = Math.max(30, Math.round((actor.maxHp || 50) * 0.85));
            actor.tidePool = Math.min(_cap, (actor.tidePool || 0) + (ef.bank || 8));
            if (state && state.stats) state.stats.tidePoolBanked = (state.stats.tidePoolBanked || 0) + (ef.bank || 8);
          } else if (ef.type === 'tideUndertow') {
            const _cap = Math.max(30, Math.round((actor.maxHp || 50) * 0.85));
            actor.tidePool = Math.min(_cap, (actor.tidePool || 0) + (ef.bankPerHit || 6));
            if (state && state.stats) state.stats.tidePoolBanked = (state.stats.tidePoolBanked || 0) + (ef.bankPerHit || 6);
            if (ef.protVal) pushUniqueMod(actor, { stat: 'prot', val: ef.protVal, dur: ef.dur || 2, label: '寒流甲', sourceKey: 'tideUndertow:prot' });
          } else if (ef.type === 'heatBuild') {
            if (!actor._b1HeatBuilt) {
              actor._b1HeatBuilt = true;
              actor.dragonHeat = Math.min(3, (actor.dragonHeat || 0) + (ef.gain || 1));
              if (ef.torch) state.torch = clamp((state.torch != null ? state.torch : 75) + ef.torch, 0, 100);
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'gpt_dragon', unitUid: actor.uid, mechanic: 'dragonHeat', val: actor.dragonHeat, evoStage: actor.evoStage || 0 });
              }
            }
          } else if (ef.type === 'heatSupernova') {
            if ((actor.dragonHeat || 0) >= 3) {
              actor.dragonHeat = 0;
              target.stunned = true;
              moveUnitInSide(target.side === 'hero' ? state.heroes : state.enemies, target, ef.pushAmt || 2);
              if (target.tier === 'boss' && target.bossTelegraph) tryCounterBossTelegraph(state, target, '过热爆发破招');
              if (state && state.stats) state.stats.dragonOverheats = (state.stats.dragonOverheats || 0) + 1;
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'gpt_dragon', unitUid: actor.uid, mechanic: 'dragonHeat', kind: 'burst', val: 3, evoStage: actor.evoStage || 0 });
              }
              logEvent(state, _isCombatEn(state) ? `🔥 [Overheat Burst] ${_uName(actor, true)} unleashed Tier-3 dragonfire, stunning & knocking back ${_uName(target, true)}!` : `🔥 [过热爆发] ${actor.zh_name} 倾泻3档龙炎，震晕击退 ${target.zh_name}！`);
            } else {
              actor.dragonHeat = Math.min(3, (actor.dragonHeat || 0) + 1);
              if (state.rng() * 100 < 105 + pierce - getResist(target, 'stun')) target.stunned = true;
              if (state.rng() * 100 < 115 + pierce - getResist(target, 'move')) {
                moveUnitInSide(target.side === 'hero' ? state.heroes : state.enemies, target, 1);
              }
            }
          } else if (ef.type === 'heatCharge') {
            if (!actor._b1HeatCharged) {
              actor._b1HeatCharged = true;
              deferredSelfMove += (ef.delta || -2);
              actor.dragonHeat = Math.min(3, (actor.dragonHeat || 0) + (ef.gain || 1));
              pushUniqueMod(actor, { stat: 'prot', val: 18, dur: 2, label: '逆鳞护甲', sourceKey: 'heatCharge:prot' });
            }
          } else if (ef.type === 'sunlitPurge') {
            const _isUnp = (m) => !!(m && (m.unpurgeable || m.label === '蓄力神甲'));
            target.mods = (target.mods || []).filter((m) => m.val < 0 || _isUnp(m));
            target.riposte = null;
            if ((state.torch || 0) >= 75) {
              actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
              if (state && state.stats) state.stats.sunlitVowTriggers = (state.stats.sunlitVowTriggers || 0) + 1;
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'claude_flame', unitUid: actor.uid, mechanic: 'sunlitVow', val: actor.sunlitVow, evoStage: actor.evoStage || 0 });
              }
              const _corpse = (state.enemies || []).find((u) => u && u.isCorpse && !u.dead);
              if (_corpse) {
                _corpse.dead = true; _corpse.isCorpse = false; _corpse.hp = 0;
                compactSide(state.enemies);
                if (state && state.stats) state.stats.corpsesCleared = (state.stats.corpsesCleared || 0) + 1;
                const _sp = ef.splashDmg || 6;
                for (let _ci = 0; _ci < (state.enemies || []).length; _ci++) {
                  const _ce = state.enemies[_ci];
                  if (_ce && !_ce.dead && !_ce.isCorpse) applyDamage(state, _ce, _sp, { killer: actor, armorPierce: true, sourceLabel: '圣焰炸骸' });
                }
                logEvent(state, _isCombatEn(state) ? `☀️ [Radiant Pyre] ${_uName(actor, true)} detonated the corpse in bright light, splashing ${_sp} true DMG!` : `☀️ [圣焰炸骸] ${actor.zh_name} 借高光炸碎尸骸，溅射 ${_sp} 真伤！`);
              }
            }
          } else if (ef.type === 'sunlitCenser') {
            if ((state.torch || 0) >= 75 && !actor._b1SunlitCenser) {
              actor._b1SunlitCenser = true;
              actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
              if (state && state.stats) state.stats.sunlitVowTriggers = (state.stats.sunlitVowTriggers || 0) + 1;
            }
          } else if (ef.type === 'sunlitIgnite') {
            if (!actor._b1SunlitIgnited) {
              actor._b1SunlitIgnited = true;
              if ((state.torch || 0) < 75) {
                const _cost = Math.max(1, Math.round((actor.maxHp || 40) * (ef.selfHpPct || 0.10)));
                actor.hp = Math.max(1, actor.hp - _cost);
                state.torch = clamp(Math.max(ef.targetTorch || 80, (state.torch || 0) + 35), 0, 100);
                actor.sunlitVow = Math.min(3, Math.max(2, (actor.sunlitVow || 0) + 1));
                if (state && state.stats) state.stats.sunlitVowTriggers = (state.stats.sunlitVowTriggers || 0) + 1;
                if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                  global.DDEvents.emit('combat:sig_mechanic', { heroId: 'claude_flame', unitUid: actor.uid, mechanic: 'sunlitVow', kind: 'ignite', val: actor.sunlitVow, evoStage: actor.evoStage || 0 });
                }
                logEvent(state, _isCombatEn(state) ? `☀️ [Lantern Kindling] ${_uName(actor, true)} spent ${_cost} HP to raise Torch to ${state.torch}!` : `☀️ [暖炉提灯照] ${actor.zh_name} 扣 ${_cost} HP 强亮火把至 ${state.torch}！`);
              } else {
                state.torch = clamp((state.torch || 75) + 18, 0, 100);
                actor.sunlitVow = Math.min(3, (actor.sunlitVow || 0) + 1);
              }
            }
          } else if (ef.type === 'sunlitDetonate') {
            const _burnDots = (target.dots || []).filter((d) => d && d.type === 'burn' && (d.dur || 0) > 0);
            const _rem = _burnDots.reduce((s, d) => s + (d.dmg || 0) * (d.dur || 0), 0);
            const _vow = actor.sunlitVow || 0;
            if (_rem > 0) {
              target.dots = (target.dots || []).filter((d) => !d || d.type !== 'burn');
              actor.sunlitVow = 0;
              const _detDmg = Math.max(2, Math.round(_rem * ((ef.mult || 1.85) + _vow * (ef.vowBonus || 0.15))));
              applyDamage(state, target, _detDmg, { killer: actor, armorPierce: true, sourceLabel: '日光爆裂烧' });
            } else if (_vow > 0) {
              actor.sunlitVow = 0;
              const _vowBase = Math.max(8, Math.round((actor.atk || 14) * (0.55 + _vow * 0.25)));
              applyDamage(state, target, _vowBase, { killer: actor, armorPierce: true, sourceLabel: '圣焰誓约爆' });
              logEvent(state, _isCombatEn(state) ? `☀️ [Solar Vow] ${_uName(actor, true)} expended ${_vow} Solar Vow stack(s) for ${_vowBase} true DMG to ${_uName(target, true)}!` : `☀️ [圣焰誓约爆] ${actor.zh_name} 消耗 ${_vow} 层晴光誓约，对 ${target.zh_name} 造成 ${_vowBase} 真伤！`);
            }
          } else if (ef.type === 'twinPierce') {
            if (state.rng() * 100 < (ef.voidChance || 120) + pierce - getResist(target, 'debuff')) {
              lastTaggedElem = tagElement(target, 'void', 3) || lastTaggedElem;
            }
          } else if (ef.type === 'twinRefract') {
            if (state.rng() * 100 < (ef.shockChance || 120) + pierce - getResist(target, 'debuff')) {
              lastTaggedElem = tagElement(target, 'shock', 3) || lastTaggedElem;
            }
            const _pos = (target.mods || []).find((m) => m.val > 0 && !m.unpurgeable && m.label !== '蓄力神甲');
            if (_pos) {
              pushUniqueMod(actor, Object.assign({}, _pos, { dur: Math.max(1, Math.min(4, Number(_pos.dur) || 2)) }));
              target.mods.splice(target.mods.indexOf(_pos), 1);
            }
            if (actor.twinPhase === 'night' && dmg > 0) {
              const _other = (state.enemies || []).find((u) => u && !u.dead && !u.isCorpse && u.uid !== target.uid);
              if (_other) {
                const _refDmg = Math.max(2, Math.round(dmg * (ef.nightSplash || 0.55)));
                applyDamage(state, _other, _refDmg, { killer: actor, sourceLabel: '黑夜折射' });
                pushUniqueMod(_other, { stat: 'dodge', val: -12, dur: 2, label: '夜相折射', sourceKey: 'twinRefract:dodge' });
              }
            }
          } else if (ef.type === 'twinBlink') {
            if (!actor._b1TwinBlinked) {
              actor._b1TwinBlinked = true;
              deferredSelfMove += (ef.delta || -2);
              if (actor.twinPhase === 'day') pushUniqueMod(actor, { stat: 'spd', val: 2, dur: 2, label: '昼相增速', sourceKey: 'twinBlink:spd' });
              else pushUniqueMod(actor, { stat: 'dodge', val: 12, dur: 2, label: '夜相闪避', sourceKey: 'twinBlink:dodge' });
            }
            if (state.rng() * 100 < 115 + pierce - getResist(target, 'bleed')) {
              target.dots.push({ type: 'bleed', dmg: ef.bleedDmg || 3, dur: ef.dur || 3 });
              lastTaggedElem = tagElement(target, 'bleed', 3) || lastTaggedElem;
            }
          } else if (ef.type === 'twinTether') {
            if (state.rng() * 100 < 125 + pierce - getResist(target, 'move')) {
              moveUnitInSide(target.side === 'hero' ? state.heroes : state.enemies, target, -(ef.pullAmt || 2));
            }
            lastTaggedElem = tagElement(target, 'void', 3) || lastTaggedElem;
            pushUniqueMod(target, { stat: 'dodge', val: ef.dodgeDebuff || -15, dur: 2, label: '星索牵制', sourceKey: 'twinTether:dodge' });
          } else if (ef.type === 'bloodCurse') {
            pushUniqueMod(target, { stat: 'prot', val: ef.protVal || -20, dur: ef.dur || 3, label: '恶语破甲', sourceKey: 'bloodCurse:prot' });
            pushUniqueMod(target, { stat: 'dodge', val: ef.dodgeVal || -15, dur: ef.dur || 3, label: '恶语降闪', sourceKey: 'bloodCurse:dodge' });
            pushUniqueMod(actor, { stat: 'dmgPct', val: ef.dmgVal || 22, dur: ef.dur || 3, label: '恶语增伤', sourceKey: 'bloodCurse:dmgPct' });
            actor.bloodChalices = Math.min(3, (actor.bloodChalices || 0) + 1);
            actor.chaliceCheatDeathReady = actor.bloodChalices >= 3;
            if (state && state.stats) state.stats.bloodChaliceCharges = (state.stats.bloodChaliceCharges || 0) + 1;
          } else if (ef.type === 'bloodPactBite') {
            if (!actor._b1BloodPactPaid && actor.hp > 1) {
              actor._b1BloodPactPaid = true;
              const _bc = Math.max(1, Math.round((actor.maxHp || 40) * (ef.hpCostPct || 0.08)));
              actor.hp = Math.max(1, actor.hp - _bc);
            }
            if (dmg > 0) {
              const _ls = Math.max(1, Math.round(dmg * (ef.stealRatio || 0.55)));
              applyHeal(state, actor, _ls);
            }
            actor.bloodChalices = Math.min(3, (actor.bloodChalices || 0) + 1);
            actor.chaliceCheatDeathReady = actor.bloodChalices >= 3;
            if (state && state.stats) state.stats.bloodChaliceCharges = (state.stats.bloodChaliceCharges || 0) + 1;
            if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
              global.DDEvents.emit('combat:sig_mechanic', { heroId: 'grok_vamp', unitUid: actor.uid, mechanic: 'bloodChalices', val: actor.bloodChalices, evoStage: actor.evoStage || 0 });
            }
          } else if (ef.type === 'bloodFeastAoe') {
            if (dmg > 0) {
              const _ls = Math.max(1, Math.round(dmg * (ef.stealRatio || 0.35)));
              applyHeal(state, actor, _ls);
            }
          } else if (ef.type === 'bloodRupture') {
            const _bleeds = (target.dots || []).filter((d) => d && d.type === 'bleed' && (d.dur || 0) > 0);
            const _bRem = _bleeds.reduce((s, d) => s + (d.dmg || 0) * (d.dur || 0), 0);
            const _ch = actor.bloodChalices || 0;
            if (_bRem > 0) {
              target.dots = (target.dots || []).filter((d) => !d || d.type !== 'bleed');
              if (_ch > 0) { actor.bloodChalices = _ch - 1; actor.chaliceCheatDeathReady = actor.bloodChalices >= 3; }
              const _rDmg = Math.max(2, Math.round(_bRem * ((ef.baseMult || 1.6) + _ch * (ef.perChalice || 0.25))));
              applyDamage(state, target, _rDmg, { killer: actor, armorPierce: true, sourceLabel: '血杯引爆' });
              const _ls = Math.max(1, Math.round(_rDmg * (ef.stealRatio || 0.45)));
              applyHeal(state, actor, _ls);
            } else if (_ch > 0) {
              actor.bloodChalices = _ch - 1;
              actor.chaliceCheatDeathReady = actor.bloodChalices >= 3;
              const _cDmg = Math.max(8, Math.round((actor.atk || 14) * (0.50 + _ch * 0.22)));
              applyDamage(state, target, _cDmg, { killer: actor, armorPierce: true, sourceLabel: '血杯破灭' });
              const _ls = Math.max(1, Math.round(_cDmg * (ef.stealRatio || 0.45)));
              applyHeal(state, actor, _ls);
              logEvent(state, _isCombatEn(state) ? `🩸 [Chalice Shatter] ${_uName(actor, true)} consumed 1 Blood Chalice for ${_cDmg} crimson true DMG to ${_uName(target, true)}!` : `🩸 [血杯破灭] ${actor.zh_name} 消耗 1 血杯引爆猩红之力，对 ${target.zh_name} 造成 ${_cDmg} 真伤！`);
            }
            if (ef.stressHeal && !actor._b1RuptureStress) {
              actor._b1RuptureStress = true;
              applyStress(state, actor, -ef.stressHeal, '血杯盛宴');
            }
          }
        }
        // M4_R54: minimax_conch mmx_1/mmx_3/mmx_4 beat effect & llama_alpaca lla_1/lla_2/lla_5 pact payoff
        if (actor.side === 'hero' && actor.id === 'minimax_conch' && !actor.isDegraded) {
          const _atkBeat = actor.conchBeat === 'forte' ? 'forte' : 'harmony';
          const _tgtAlive = Boolean(target && !target.dead && !target.isCorpse);
          if (skill.id === 'mmx_1') {
            if (_atkBeat === 'harmony') {
              if (_tgtAlive) target.marked = Math.max(target.marked || 0, 2);
              const _hi1 = (state.heroes || []).filter((h) => h && !h.dead).sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
              if (_hi1) applyStress(state, _hi1, -8, '和弦拍·破浪减压');
              logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Sonic Breaker] Marked ${_uName(target, true)} (2T) and relieved 8 Stress on ${_hi1 ? _uName(_hi1, true) : 'an ally'}!` : `🎵 [和弦拍·破浪音波] 标记 ${target.zh_name}（2回合），并为 ${_hi1 ? _hi1.zh_name : '队友'} 减压 8！`);
            } else if (_tgtAlive) {
              moveUnitInSide(state.enemies, target, 1);
              logEvent(state, _isCombatEn(state) ? `🎼 [Forte · Sonic Breaker] 30% Armor Pierce + 25% DMG, knocking ${_uName(target, true)} back 1 rank!` : `🎼 [强音拍·破浪音波] 30%穿甲+25%增伤，将 ${target.zh_name} 击退 1 格！`);
            }
          } else if (skill.id === 'mmx_3') {
            if (_atkBeat === 'harmony') {
              if (_tgtAlive) pushUniqueMod(target, { stat: 'dodge', val: -10, dur: 2, label: '和弦珊瑚降闪', sourceKey: 'mmx3_harm:dodge' });
              if (!actor._mmx3SelfMoveDone) {
                actor._mmx3SelfMoveDone = true;
                deferredSelfMove += 1;
              }
            } else if (_tgtAlive) {
              target.vulnerable = Math.max(target.vulnerable || 0, 2);
              pushUniqueMod(target, { stat: 'prot', val: -12, dur: 2, label: '强音珊瑚破甲', sourceKey: 'mmx3_forte:prot' });
            }
          } else if (skill.id === 'mmx_4') {
            if (_atkBeat === 'harmony' && !actor._mmx4HarmonyDone) {
              actor._mmx4HarmonyDone = true;
              const _allH4 = (state.heroes || []).filter((h) => h && !h.dead);
              for (let hi = 0; hi < _allH4.length; hi++) applyStress(state, _allH4[hi], -5, '和弦拍·海妖安魂');
              logEvent(state, _isCombatEn(state) ? `🎵 [Chord · Siren Echo] Party -5 Stress!` : `🎵 [和弦拍·海妖回响] 全队减压 5！`);
            }
          }
        }
        if (actor.side === 'hero' && actor.id === 'llama_alpaca' && !actor.isDegraded && !target.dead && !target.isCorpse) {
          if (skill.id === 'lla_1' && actor._llaHighStress) {
            target.vulnerable = Math.max(target.vulnerable || 0, 2);
            logEvent(state, _isCombatEn(state) ? `🦙 [High-Stress Chain] ${_uName(actor, true)} (Stress >=40) inflicted Vulnerable (2T) & 40% Armor Pierce on ${_uName(target, true)}!` : `🦙 [高压锁链] ${actor.zh_name} 压力>=40，对 ${target.zh_name} 追加 2 回合易伤与 40% 穿甲！`);
          } else if (skill.id === 'lla_2') {
            pushUniqueMod(target, { stat: 'prot', val: -12, dur: 2, label: '血阵破甲', sourceKey: 'lla_blood_hex:prot' });
          } else if (skill.id === 'lla_5') {
            const trDots = actor._llaTransferDots || [];
            if (trDots.length > 0) {
              if (!Array.isArray(target.dots)) target.dots = [];
              for (let di = 0; di < trDots.length; di++) target.dots.push(trDots[di]);
              const _trPerStack = Math.max(4, Math.round((actor.atk || 12) * 0.35)); const _trCap = Math.min(Math.round((actor.atk || 12) * 1.15), Math.round((target.maxHp || 80) * (target.tier === 'boss' ? 0.14 : 0.25))); const bonusTrue = Math.min(_trCap, trDots.length * _trPerStack);
              applyDamage(state, target, bonusTrue, { killer: actor, armorPierce: 1, sourceLabel: '厄运转嫁反噬' });
              logEvent(state, _isCombatEn(state) ? `🦙 [Fate Reversal] ${_uName(actor, true)} transferred ${trDots.length} self DoT(s) onto ${_uName(target, true)} for +${bonusTrue} true DMG!` : `🦙 [厄运转嫁] ${actor.zh_name} 将自身 ${trDots.length} 层 持续伤害 反向转嫁给 ${target.zh_name}，追加 ${bonusTrue} 真伤！`);
              if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
                global.DDEvents.emit('combat:sig_mechanic', { heroId: 'llama_alpaca', unitUid: actor.uid, mechanic: 'pactExchange', kind: 'reverse', val: trDots.length, evoStage: actor.evoStage || 0 });
              }
            }
            if (actor._llaStressVent) {
              const _ventDmg = target.tier === 'boss' ? Math.min(actor._llaStressVent, Math.max(5, Math.round((target.maxHp || 80) * 0.12))) : actor._llaStressVent; applyDamage(state, target, _ventDmg, { killer: actor, armorPierce: 1, sourceLabel: '高压泄压反噬' });
              logEvent(state, _isCombatEn(state) ? `🦙 [Stress Vent] ${_uName(actor, true)} vented ${actor._llaStressVent} Stress for +${actor._llaStressVent} true DMG to ${_uName(target, true)}!` : `🦙 [高压泄压] ${actor.zh_name} 倾泻 ${actor._llaStressVent} 点压力，对 ${target.zh_name} 造成 ${actor._llaStressVent} 点额外真伤！`);
            }
          }
        }
                // M4_R53: qwen_summon dual-element link (qwn_2), typed detonation (qwn_5)
        if (actor.side === 'hero' && actor.id === 'qwen_summon' && !actor.isDegraded && !target.dead && !target.isCorpse) {
          if (skill.id === 'qwn_2' && actor._qwnDualElemLink) {
            const linkDmg = Math.max(8, Math.round(10 + (actor.summons ? actor.summons.length * 3 : 0)));
            applyDamage(state, target, linkDmg, { killer: actor, armorPierce: 0.35, sourceLabel: '蜂哨双元素联动' });
            applyElementAndCheckReaction(state, actor, target, 'shock', 0);
            applyElementAndCheckReaction(state, actor, target, 'burn', 0);
            logEvent(state, _isCombatEn(state) ? `⚡🔥 [Drone-Sentinel Link] Shock Drones & Flame Sentinels triggered a dual reaction for +${linkDmg} DMG!` : `⚡🔥 [蜂哨联动] 感电机蜂与烈焰哨兵协同引爆双元素反应，追加 ${linkDmg} 伤害！`);
          }
          if (skill.id === 'qwn_5') {
            const bCnt = actor._qwnDetonateBees || 0;
            const sCnt = actor._qwnDetonateSents || 0;
            if (bCnt > 0) {
              applyElementAndCheckReaction(state, actor, target, 'shock', 0);
              pushUniqueMod(target, { stat: 'dodge', val: -(8 * bCnt), dur: 2, label: '机蜂感电降闪', sourceKey: 'qwn_det_bee:dodge' });
            }
            if (sCnt > 0) {
              applyElementAndCheckReaction(state, actor, target, 'burn', 0);
              if (Array.isArray(target.dots)) target.dots.push({ type: 'burn', dmg: 2 + sCnt * 2, dur: 2 });
              pushUniqueMod(target, { stat: 'prot', val: -(8 * sCnt), dur: 2, label: '哨兵灼烧破甲', sourceKey: 'qwn_det_sent:prot' });
            }
          }
        }

        // Unified on-hit resistance check (2) skill.element -> (3) actor.eqBonus.onHitElems
        const _potUni = actor.side === 'hero' ? getStat(actor, 'statusPotency', state) : 0;
        const _durAddUni = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectDurBonus', state))) : 0;
        const _stkAddUni = actor.side === 'hero' ? Math.max(0, Math.floor(getStat(actor, 'effectStackBonus', state))) : 0;
        const _applyUnifiedElem = (rawE) => {
          const ne = normalizeElem(rawE);
          if (!ne) return;
          if (DOT_ELEMS[ne]) {
            const dotType = ne === 'poison' ? 'blight' : ne;
            if (state.rng() * 100 < 125 + pierce + Math.round(_potUni * 0.8) - getResist(target, dotType)) {
              target.dots.push({ type: dotType, dmg: 1, dur: 3 + _durAddUni });
              lastTaggedElem = tagElement(target, ne, 3 + _durAddUni, 1, state) || lastTaggedElem;
            }
          } else {
            const _uCh = (skill.elemChance != null ? skill.elemChance : 130); if (state.rng() * 100 < _uCh + pierce + Math.round(_potUni * 0.8) - getResist(target, 'debuff')) {
              lastTaggedElem = tagElement(target, ne, 3 + _durAddUni, 1 + _stkAddUni, state) || lastTaggedElem;
            }
          }
        };
        const _skElem = skill.element || skill.elem;
        if (_skElem && ELEM_KEYS.includes(_skElem)) _applyUnifiedElem(_skElem);
        if (actor.eqBonus && actor.eqBonus.onHitElems && actor.eqBonus.onHitElems.length) {
          for (let e = 0; e < actor.eqBonus.onHitElems.length; e++) _applyUnifiedElem(actor.eqBonus.onHitElems[e]);
        }
        target._rxJustTriggered = false;
        if (lastTaggedElem) {
          resolveElementalReactions(state, actor, target, 0, lastTaggedElem);
        }
        if (actor && actor.side === 'hero' && target && target.side === 'enemy' && !target.dead && !target.isCorpse && (target.breakShieldMax || 0) > 0 && !target.isBroken) {
          const _hasCtrlHit = Array.isArray(skill.effects) && skill.effects.some((ef) => ef && (ef.type === 'stun' || ef.type === 'push' || ef.type === 'pull'));
          if (isCrit) {
            damageEnemyBreakShield(state, target, actor, 'crit');
          } else if (checkSkillHitsEnemyWeakness(target, skill, lastTaggedElem)) {
            damageEnemyBreakShield(state, target, actor, 'weakness');
          } else if (_hasCtrlHit) {
            damageEnemyBreakShield(state, target, actor, 'control');
          }
        }
        if (actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded) {
          if (skill.id === 'mis_1' && !target.dead && !target.isCorpse) {
            actor._mis1HitTarget = target;
          }
        }
        if (actor.side === 'hero' && actor.id === 'mimo_jester' && !actor.isDegraded) {
          if (skill.id === 'mim_3' && !target.dead && !target.isCorpse) {
            if (!Array.isArray(actor._mim3Hits)) actor._mim3Hits = [];
            if (actor._mim3Hits.indexOf(target) === -1) actor._mim3Hits.push(target);
          } else if (skill.id === 'mim_4' && !target.dead && !target.isCorpse && (target.charmed || 0) > 0) {
            target._charmedForceCrit = true;
          }
        }
        if (actor.side === 'hero' && actor.id === 'kimi_moon' && !actor.isDegraded) {
          if (skill.id === 'kim_3' && (target.marked || 0) > 0 && !target.dead && !target.isCorpse) {
            target.marked += 1;
          } else if (skill.id === 'kim_4' && !actor._kim4CostPaid) {
            actor._kim4CostPaid = true;
            pushUniqueMod(actor, { stat: 'dodge', val: -10, dur: 1, label: '照明暴露', sourceKey: 'kim4_cost:dodge' });
          }
        }
        if (actor.side === 'hero' && actor.id === 'glm_fox' && !actor.isDegraded) {
          if (skill.id === 'glm_1' && (state.torch != null ? state.torch : 75) <= 35) {
            const _pos1 = (target.mods || []).find((m) => m && m.val > 0 && !m.unpurgeable && m.label !== '蓄力神甲');
            if (_pos1) {
              pushUniqueMod(actor, Object.assign({}, _pos1, { dur: Math.max(1, Math.min(4, Number(_pos1.dur) || 2)) }));
              target.mods.splice(target.mods.indexOf(_pos1), 1);
              logEvent(state, _isCombatEn(state) ? `🦊 [Shadow Pilfer] Low Light <=35: ${_uName(actor, true)} stole an extra buff from ${_uName(target, true)}!` : `🦊 [暗夜窃益] 低光<=35，${actor.zh_name} 额外窃取了 ${target.zh_name} 的增益！`);
            }
          } else if (skill.id === 'glm_5' && ((target.elements && target.elements.void > 0) || (state.torch != null ? state.torch : 75) <= 35)) {
            target.riposte = null;
            if (target.guardingUid) {
              const _gTgt = (state.enemies || []).find((u) => u && u.uid === target.guardingUid);
              if (_gTgt && _gTgt.guardedByUid === target.uid) { _gTgt.guardedByUid = null; _gTgt.guardDur = 0; }
              target.guardingUid = null;
            }
            if (target.guardedByUid) {
              const _gSrc = (state.enemies || []).find((u) => u && u.uid === target.guardedByUid);
              if (_gSrc && _gSrc.guardingUid === target.uid) _gSrc.guardingUid = null;
              target.guardedByUid = null;
              target.guardDur = 0;
            }
            actor.stealth = Math.max(actor.stealth || 0, 1);
            actor._stealthFresh = true;
            logEvent(state, _isCombatEn(state) ? `🦊 [Frosttail Break] ${_uName(actor, true)} broke ${_uName(target, true)}'s Guard & Riposte and entered Stealth (1T)!` : `🦊 [寒尾破防] ${actor.zh_name} 破除 ${target.zh_name} 护卫与反击，并进入 1 回合潜行！`);
          }
        }
        if (target.tier === 'boss' && target.bossTelegraph && !target.dead && !target.isCorpse && (target.stunned || target.marked > 0 || Object.keys(target.elements || {}).filter((ek) => (target.elements[ek] || 0) > 0).length >= 2)) {
          tryCounterBossTelegraph(state, target, '控制/元素反制');
        }
        // Equipment lifesteal moved below alive-target guard so killing blows also heal
        // GLM Fox passive: steal gold + 50% steal positive buff
        if (actor.id === 'glm_fox' && !actor.isDegraded && state.rng() < 0.5) {
          state.stats.goldEarned += randInt(state.rng, 15, 45);
          const posBuff = target.mods && target.mods.find((m) => m.val > 0);
          if (posBuff) {
            actor.mods.push(Object.assign({}, posBuff));
            target.mods.splice(target.mods.indexOf(posBuff), 1);
            logEvent(state, _isCombatEn(state) ? `🦊 ${_uName(actor, true)} stole a buff from ${_uName(target, true)}!` : `🦊 ${actor.zh_name} 顺手窃取了 ${target.zh_name} 的增益！`);
          }
        }
        // Grok Vampire passive: 15% lifesteal vs bleeding or cursed targets
        if (actor.id === 'grok_vamp' && !actor.isDegraded && dmg > 0) {
          const hasBleedOrCurse = (target.dots && target.dots.some(d => d.type === 'bleed')) || (target.elements && (target.elements.bleed > 0 || target.elements.curse > 0));
          if (hasBleedOrCurse) {
            applyHeal(state, actor, Math.max(2, Math.round(dmg * 0.15)));
          }
        }
        // Claude Flame passive: burn DoTs deal +25% bonus burn damage on hit
        if (actor.id === 'claude_flame' && !actor.isDegraded && target.dots && target.dots.some(d => d.type === 'burn') && !target.dead) {
          applyDamage(state, target, Math.max(2, Math.round(dmg * 0.25)), { killer: actor, armorPierce: true, sourceLabel: '烈日葵花灼' });
        }
        // Llama Alpaca passive: applying any debuff reduces target all resistances by 20%
        if (actor.id === 'llama_alpaca' && !actor.isDegraded && skill.effects && skill.effects.some(e => e.type === 'debuff' || e.type === 'mark' || e.type === 'curse')) {
          pushUniqueMod(target, { stat: 'res_all', val: -20, dur: 2, label: '咒缚削抗', sourceKey: 'llama_res_shred:res_all' });
        }
        // Boss passives
        if (actor.side === 'enemy' && actor.tier === 'boss' && actor.faction === 'indian' && actor.phase === 2) {
          target.dots.push({ type: 'burn', dmg: 2, dur: 2 });
        }
        if (actor.side === 'enemy' && actor.tier === 'boss' && actor.faction === 'aztec' && target.dots.some((d) => d.type === 'bleed') && dmg > 0) {
          applyHeal(state, actor, Math.max(1, Math.round(dmg * 0.1)));
          const _tdmA = state.modSettings ? Math.max(0, Number(state.modSettings.torchDrainMul != null ? state.modSettings.torchDrainMul : 1)) : 1;
          if (_tdmA > 0) state.torch = clamp(state.torch - Math.max(1, Math.round(5 * _tdmA)), 0, 100);
        }
      }
      // Offensive self-effects on killing blow (when target already died before alive-target block)
      if (!_wasCorpse && (target.dead || target.isCorpse) && actor.side === 'hero' && !actor.dead) {
        for (let i = 0; i < effs.length; i++) {
          const ef = effs[i];
          if (ef.type === 'cureDots') actor.dots = [];
          else if (ef.type === 'stressHeal' && !actor._castStressHealDone) { actor._castStressHealDone = true; applyStress(state, actor, -(ef.val || ef.amount || 8), skill.name); }
          else if (ef.type === 'buff') pushUniqueMod(actor, { stat: ef.stat, val: ef.val, dur: ef.dur || 2, label: skill.name, sourceKey: `${skill.id || skill.name}:self:${ef.stat}` });
          else if (ef.type === 'block' && !actor._castBlockDone) { actor._castBlockDone = true; const addB = Math.max(1, ef.stacks || ef.val || 1); actor.blockStacks = Math.min(4, (actor.blockStacks || 0) + addB); logEvent(state, _isCombatEn(state) ? `🛡️ ${_uName(actor, true)} gained ${addB} Block (${actor.blockStacks} total)!` : `🛡️ ${actor.zh_name} 获得 ${addB} 层【格挡】（当前${actor.blockStacks}层）！`); }
          else if (ef.type === 'thorns' && !actor._castThornsDone) { actor._castThornsDone = true; actor.thorns = Math.max(actor.thorns || 0, ef.dur || 2); logEvent(state, _isCombatEn(state) ? `🌵 ${_uName(actor, true)} gained Thorns (${actor.thorns}T)!` : `🌵 ${actor.zh_name} 获得 ${actor.thorns} 回合【荆棘反伤】！`); }
          else if (ef.type === 'haste' && !actor._castHasteDone) { actor._castHasteDone = true; actor.haste = Math.max(actor.haste || 0, ef.dur || 2); logEvent(state, _isCombatEn(state) ? `⚡ ${_uName(actor, true)} gained Haste (${actor.haste}T, SPD +4)!` : `⚡ ${actor.zh_name} 获得 ${actor.haste} 回合【迅捷】（速度+4）！`); }
        }
      }
      if (actor.side === 'hero' && actor.id === 'mistral_baguette' && !actor.isDegraded && skill.id === 'mis_3' && _mis3Guillotine) {
        deferredSelfMove = (deferredSelfMove || 0) + 1;
        if (!target.dead && !target.isCorpse && (target.hp || 0) > 0) {
          pushUniqueMod(actor, { stat: 'prot', val: -15, dur: 1, label: '断头失衡', sourceKey: 'mis3_cost:prot' });
        }
      }
      // Post-hit hero passives & 8-piece masteries (trigger even on killing blows)
      if (actor.side === 'hero' && actor.eqBonus && actor.eqBonus.lifesteal > 0 && dmg > 0) {
        actor._trinketProcVfx = true;
        applyHeal(state, actor, Math.max(1, Math.round(dmg * actor.eqBonus.lifesteal)));
      }
      if (actor.side === 'hero' && !actor.dead && dmg > 0) dispatchSetProcs(state, 'on_hit', { unit: actor, target, skill, isCrit, dmg });
      if (actor.side === 'hero' && isCrit && hasEquipTrait(actor, 'crit_siphon') && !actor.dead) {
        const healAmt = Math.max(3, Math.round((actor.maxHp || 40) * 0.10));
        applyHeal(state, actor, healAmt);
        applyStress(state, actor, -8, '暴击汲魂');
        logEvent(state, _isCombatEn(state) ? `💎 [Crit Siphon] ${_uName(actor, true)} restored ${healAmt} HP & -8 Stress on CRIT!` : `💎 [暴击汲魂] ${actor.zh_name} 暴击回复 ${healAmt} 生命并减压 -8！`);
      }
      if (actor.side === 'hero' && hasEquipTrait(actor, 'riposte_master') && !actor.dead && state.rng() < (0.35 + getStat(actor, 'procRate', state) / 100)) {
        actor.riposte = { dur: 2, dmgMod: 0.95 };
        logEvent(state, _isCombatEn(state) ? `⚔️ [Blade Riposte] ${_uName(actor, true)} automatically raised an empowered Riposte stance!` : `⚔️ [剑圣反噬] ${actor.zh_name} 自动架起强化反击姿态！`);
      }
      if (actor.side === 'enemy' && target.side === 'hero' && !target.dead && dmg > 0 && hasEquipTrait(target, 'thorns_counter') && !actor.dead) {
        const refl = Math.max(2, Math.round(dmg * 0.25));
        applyDamage(state, actor, refl, { killer: target, armorPierce: true, sourceLabel: '荆棘反伤' });
        if (!actor.dead) actor.dots.push({ type: 'bleed', dmg: 2, dur: 2 });
        logEvent(state, _isCombatEn(state) ? `🌵 [Barbed Thorns] ${_uName(target, true)} reflected ${refl} piercing DMG & inflicted Bleed!` : `🌵 [荆棘反伤] ${target.zh_name} 反弹 ${refl} 点穿甲伤害并附加流血！`);
      }
      if (!_wasCorpse && (target.dead || target.isCorpse) && actor.side === 'hero' && hasEquipTrait(actor, 'kill_frenzy') && !actor.dead) {
        applyStress(state, actor, -14, '斩杀嗜血');
        pushUniqueMod(actor, { stat: 'dmgPct', val: 18, dur: 2, label: '斩杀狂热', sourceKey: 'trait_kill_frenzy:dmgPct' });
        logEvent(state, _isCombatEn(state) ? `💀 [Bloodlust] ${_uName(actor, true)} scored a kill: -14 Stress & +18% DMG (2T)!` : `💀 [斩杀嗜血] ${actor.zh_name} 击杀触发狂热：压力 -14，伤害 +18%(2回合)！`);
      }
      if (!_wasCorpse && (target.dead || target.isCorpse) && actor.side === 'hero') {
        const kgEf = effs.find((e) => e.type === 'killGoldBonus');
        if (kgEf) {
          const bonusG = kgEf.val || 35;
          state.stats.goldEarned += bonusG;
          logEvent(state, _isCombatEn(state) ? `💰 [Bounty Claim] ${_uName(actor, true)} executed ${_uName(target, true)} for +${bonusG} bonus Gold!` : `💰 [赏金处决] ${actor.zh_name} 斩杀 ${target.zh_name}，额外缴获 ${bonusG} 金币！`);
        }
      }
      // M4_R57: mistral_baguette genuine-move stepEdge handled after deferredSelfMove
      if (actor.side === 'hero' && actor.eqBonus && Array.isArray(actor.eqBonus.set8Effects)) {
        if (isCrit && actor.eqBonus.set8Effects.includes('critCdReset') && actor.cooldowns) {
          tryPartyCdReduce(state, actor, null);
        }
        if ((isCrit || (!_wasCorpse && (target.dead || target.isCorpse))) && actor.eqBonus.set8Effects.includes('killExtraAct')) {
          applyHeal(state, actor, Math.max(3, Math.round(actor.maxHp * 0.12)));
          pushUniqueMod(actor, { stat: 'spd', val: 4, dur: 2, label: '6件套嗜血疾驰', sourceKey: 'set8_bloodlust:spd' });
        }
      }

      logEvent(state, _isCombatEn(state) ? `${isCloneEcho ? '🐱 [Clone Echo] ' : (isCrit ? '💥 [CRIT] ' : '⚔️ ')}${_uName(actor, true)} hit ${_uName(target, true)} with [${skill.en_name || skill.name}] for ${dmg} DMG${stressAmt > 0 ? ` / ${stressAmt} Stress` : ''}.` : `${isCloneEcho ? '🐱【分身追击】' : (isCrit ? '💥【暴击】' : '⚔️ ')}${actor.zh_name} 使用「${skill.name}」命中 ${target.zh_name}，造成 ${dmg} 伤害${stressAmt > 0 ? ` / ${stressAmt} 压力` : ''}。`);
      if (actor.side === 'hero' && (actor.evoDoctrineId || actor.evoStage >= 2)) {
        const doc = actor.evoDoctrineId;
        const killedNow = !_wasCorpse && (target.dead || target.isCorpse);
        if (doc === 'sniper_pierce' && isCrit && target.marked > 0 && dmg > 0) {
          tryPartyCdReduce(state, actor, null);
          if (!target.dead && !target.isCorpse) {
            const exT = Math.max(2, Math.round(dmg * 0.18));
            applyDamage(state, target, exT, { killer: actor, armorPierce: true, sourceLabel: '弱点锁定' });
            logEvent(state, _isCombatEn(state) ? `🎯 [Weakpoint Lock] ${_uName(actor, true)} crit-marked target: CD -1 & +${exT} true DMG!` : `🎯 [弱点锁定] ${actor.zh_name} 暴击标记目标，CD-1并追加 ${exT} 真伤！`);
          }
        }
        if (doc === 'guardian_riposte' && isRiposte && !actor.dead) {
          const rh = Math.max(2, Math.round(actor.maxHp * 0.08));
          applyHeal(state, actor, rh);
          pushUniqueMod(actor, { stat: 'prot', val: 8, dur: 2, label: '逆鳞反震', sourceKey: 'evo_rip:prot' });
          if (!target.dead && !target.isCorpse) tagElement(target, 'sunder', 2);
        }
        if (doc === 'vamp_drain' && dmg > 0 && actor.maxHp > 0 && !actor.dead) {
          const missSteps = Math.floor(Math.max(0, 1 - actor.hp / actor.maxHp) * 10);
          if (missSteps > 0) {
            const vh = Math.max(1, Math.round(dmg * missSteps * 0.03));
            applyHeal(state, actor, vh);
          }
          if (killedNow && ((target.dots || []).some(d => d.type === 'bleed') || (target.elements && target.elements.bleed > 0))) {
            const kh = Math.max(3, Math.round(actor.maxHp * 0.18));
            applyHeal(state, actor, kh);
            applyStress(state, actor, -6, '血契收割');
          }
        }
        if (doc === 'cleave_vanguard' && killedNow && (target.rank || 1) <= 2) {
          state.heroes.forEach(h => { if (!h.dead) applyStress(state, h, -4, '破阵势'); });
          pushUniqueMod(actor, { stat: 'spd', val: 3, dur: 2, label: '破阵疾驰', sourceKey: 'evo_cleave:spd' });
        }
        if (doc === 'haste_echo' && !actor.dead) {
          actor.haste = Math.max(actor.haste || 0, 2);
          if (isCrit && actor.cooldowns && state.rng() < 0.30 && tryPartyCdReduce(state, actor, null)) {
            logEvent(state, _isCombatEn(state) ? `⚡ [Swift Tempo] ${_uName(actor, true)}'s CRIT triggered Swift Echo (CD -1)!` : `⚡ [迅捷连动] ${actor.zh_name} 暴击触发迅捷回响，技能冷却-1！`);
          }
        }
        if (doc === 'vuln_executioner' && killedNow && target.vulnerable > 0 && tryPartyCdReduce(state, actor, null)) {
          logEvent(state, _isCombatEn(state) ? `🎯 [Flaw Execute] ${_uName(actor, true)} slew a Vulnerable target (CD -1)!` : `🎯 [破绽处决] ${actor.zh_name} 击杀易伤目标，技能冷却-1！`);
        }
        if (actor.evoStage >= 2 && actor.evoCatalystIdx === 4) {
          if (!target.isCorpse && !target.dead && target.maxHp > 0 && target.hp / target.maxHp <= 0.45) {
            target.grievous = Math.max(target.grievous || 0, 2);
          }
          if (killedNow) {
            tryPartyCdReduce(state, actor, null);
          }
        }
        if (doc === 'assassin_shadow' && killedNow && !actor.dead) {
          actor.stealth = Math.max(actor.stealth || 0, 1);
          logEvent(state, _isCombatEn(state) ? `🌑 [Shadow Reap] ${_uName(actor, true)} re-entered Stealth on kill!` : `🌑 [影袭收割] ${actor.zh_name} 击杀后重新隐匿！`);
        }
        if (doc === 'aoe_cataclysm' && !isCloneEcho && !isRiposte) {
          actor.evoOvercharge = Math.min(4, (actor.evoOvercharge || 0) + 1);
        }
        if (actor.evoStage >= 2 && killedNow) {
          if (actor.evoCatalystIdx === 0) {
            tryPartyCdReduce(state, actor, null);
            state.heroes.forEach(h => { if (!h.dead) applyStress(state, h, -5, '破晓斩首'); });
          } else if (actor.evoCatalystIdx === 4 && !actor.dead) {
            pushUniqueMod(actor, { stat: 'dmgPct', val: 25, dur: 2, label: '深渊狂潮', sourceKey: 'evo_abyss:dmg' });
          }
        }
        if (!isCloneEcho && !isRiposte && actor.evoStage >= 2 && actor.evoCatalystIdx === 2 && isCrit && !actor.dead && !target.dead && !target.isCorpse && dmg > 0 && state.rng() < 0.50) {
          const echoD = Math.max(2, Math.round(dmg * 0.35));
          applyDamage(state, target, echoD, { killer: actor, armorPierce: 0.25, sourceLabel: '疾风连携' });
          logEvent(state, _isCombatEn(state) ? `💨 [Gale Echo] ${_uName(actor, true)}'s CRIT triggered a free follow-up strike for ${echoD} DMG!` : `💨 [疾风连携] ${actor.zh_name} 暴击触发免费追击回响，造成 ${echoD} 伤害！`);
        }
      }

      if (!isRiposte && !isCloneEcho && !target.dead && !target.isCorpse && !target.stunned && target.riposte && !actor.dead) {
        const tLv = target.level || 1;
        const ripEffects = [];
        if (target.id === 'mistral_baguette' && !target.isDegraded) {
          ripEffects.push({ type: 'bleed', dmg: 4, dur: 3, chance: 125 });
        }
        const ripSkill = {
          id: 'riposte_counter', name: _isCombatEn(state) ? 'Riposte' : '反击', en_name: 'Riposte', type: 'melee',
          fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'single',
          acc: 90 + Math.min(15, tLv * 2),
          dmgMin: Math.round(6 + (tLv - 1) * 1.6),
          dmgMax: Math.round(10 + (tLv - 1) * 2.4),
          crit: 8 + Math.min(10, tLv),
          stress: 0, effects: ripEffects,
        };
        const _ripRes1 = executeSkill(state, target, ripSkill, actor.uid, true, false);
        if (_ripRes1 && Array.isArray(_ripRes1.hits)) {
          for (let _ri = 0; _ri < _ripRes1.hits.length; _ri++) {
            hits.push(Object.assign({}, _ripRes1.hits[_ri], { riposte: true }));
          }
        }
      }

      // Guard-Riposte Synergy: when a guarder intercepts an enemy attack, their guarded ally with Riposte
      // counter-strikes from behind the shield (plus the guarder delivers a shield counter when protecting a riposter).
      if (!isRiposte && !isCloneEcho && !target.dead && !target.isCorpse && !target.stunned && target.side === 'hero' && target.guardingUid && !actor.dead) {
        const _gAlly = state.heroes.find((h) => h.uid === target.guardingUid && !h.dead && !h.stunned);
        if (_gAlly && _gAlly.riposte) {
          const gLv = _gAlly.level || 1;
          const gRipSkill = {
            id: 'guard_riposte_counter', name: '援护协反', type: 'melee',
            fromRanks: [1, 2, 3, 4], targetRanks: [1, 2, 3, 4], targetScope: 'single',
            acc: 95 + Math.min(15, gLv * 2),
            dmgMin: Math.round(12 + (gLv - 1) * 2.4),
            dmgMax: Math.round(18 + (gLv - 1) * 3.2),
            crit: 12 + Math.min(10, gLv),
            stress: 0, effects: [],
          };
          logEvent(state, _isCombatEn(state) ? `🛡️⚔️ [Guard Riposte] ${_uName(_gAlly, true)} counterattacked while guarding ${_uName(target, true)}!` : `🛡️⚔️ [援护协反] ${_gAlly.zh_name} 借 ${target.zh_name} 掩护发起反击！`);
          const _ripRes2 = executeSkill(state, _gAlly, gRipSkill, actor.uid, true, false);
          if (_ripRes2 && Array.isArray(_ripRes2.hits)) {
            for (let _ri2 = 0; _ri2 < _ripRes2.hits.length; _ri2++) {
              hits.push(Object.assign({}, _ripRes2.hits[_ri2], { riposte: true }));
            }
          }
        }
        if (!actor.dead && actor.tier === 'boss') {
          const _shDmg = Math.max(8, Math.round((target.maxHp || 50) * 0.45));
          applyDamage(state, actor, _shDmg, { killer: target, armorPierce: true, sourceLabel: '盾反震击' });
          logEvent(state, _isCombatEn(state) ? `🛡️ [Shield Bash] ${_uName(target, true)} countered ${_uName(actor, true)} while guarding for ${_shDmg} piercing DMG!` : `🛡️ [盾反震击] ${target.zh_name} 援护格挡反震 ${actor.zh_name}，造成 ${_shDmg} 点破甲伤害！`);
        }
      }

      // Boss Implicit: imp_shadow_offhand (non-crit follow-up 45% dmg)
      if (!isCloneEcho && !isRiposte && !isCrit && actor.side === 'hero' && (hasEquipImplicit(actor, 'imp_shadow_offhand') || hasEquipImplicit(actor, 'imp_yh_weapon')) && !actor.dead && !target.dead && !target.isCorpse && dmg > 0) {
        const _offChance = 0.40 + getStat(actor, 'procRate', state) / 100;
        if (state.rng() < _offChance) {
          const _offDmg = Math.max(2, Math.round(dmg * 0.45));
          applyDamage(state, target, _offDmg, { killer: actor, armorPierce: getStat(actor, 'armorPen', state) / 100, sourceLabel: '残影副刃' });
          logEvent(state, _isCombatEn(state) ? `🗡️ [Offhand Echo] ${_uName(actor, true)} followed up on ${_uName(target, true)} for +${_offDmg} DMG!` : `🗡️ [残影副刃] ${actor.zh_name} 副手追击 ${target.zh_name}，追加 ${_offDmg} 伤害！`);
        }
      }
      // Gemini Clone Echo follow-up strike (strictly guarded via !isCloneEcho && !isRiposte)
      if (!isCloneEcho && !isRiposte && state.status === 'ongoing' && actor.cloneEcho && !actor.dead && !target.dead && !target.isCorpse && (skill.targetScope || 'single') === 'single') {
        executeSkill(state, actor, skill, target.uid, false, true);
        if (target.side === 'enemy' && !target.dead && !target.isCorpse && hasEnemyAffix(target, 'hex_feedback')) {
          target.dmgPct = (target.dmgPct || 0) + 8;
          if (actor.side === 'hero' && !actor.dead) applyStress(state, actor, 4, '咒印反噬');
        }
      }

      hits.push({ targetUid: target.uid, hit: true, support: false, crit: !!isCrit, dodge: false, riposte: !!isRiposte, dmg: Number(dmg) || 0, heal: 0, stress: stressAmt });
      } finally { if (target && target._elemPreExisting) delete target._elemPreExisting; }
    }

    if (!isCloneEcho && !isRiposte && actor.side === 'hero' && !actor.dead) {
      if (actor.evoDoctrineId === 'tempo_commander') {
        actor.evoActionCount = (actor.evoActionCount || 0) + 1;
        if (actor.evoActionCount % 2 === 0) {
          const stressed = state.heroes.filter(h => !h.dead).sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
          if (stressed) {
            applyStress(state, stressed, -5, '疾风号令');
            pushUniqueMod(stressed, { stat: 'spd', val: 2, dur: 2, label: '疾风号令', sourceKey: 'evo_tempo:spd' });
          }
        }
      }
      if (actor.evoDoctrineId === 'aoe_cataclysm' && ['front2', 'back2', 'all'].includes(skill.targetScope)) {
        applyStress(state, actor, 3, '核能反噬');
      }
      if (actor.evoStage >= 2 && actor.evoCatalystIdx === 4) {
        applyStress(state, actor, 4, '深渊终章');
      }
    }
    checkVictoryOrDefeat(state);
    delete actor._b1TideBarrierDrained; delete actor._b1TideShieldAmt; delete actor._b1HeatRoarGain;
    delete actor._b1HearthTorch; delete actor._b1HeatBuilt; delete actor._b1HeatCharged;
    delete actor._b1SunlitCenser; delete actor._b1SunlitIgnited; delete actor._b1TwinBlinked;
    delete actor._b1BloodPactPaid; delete actor._b1RuptureStress;
    if (actor.side === 'hero' && !actor.dead && !actor.isDegraded && !isRiposte && !isCloneEcho) {
      if (actor.id === 'glm_fox') {
        if (skill.id === 'glm_2') {
          const _liveAllies2 = (state.heroes || []).filter((h) => h && !h.dead);
          for (let _ai = 0; _ai < _liveAllies2.length; _ai++) {
            applyStress(state, _liveAllies2[_ai], 6, '熄灯惊惧');
          }
          if ((state.torch != null ? state.torch : 75) <= 35) {
            actor.stealth = Math.max(actor.stealth || 0, 2);
            logEvent(state, _isCombatEn(state) ? `🦊 [Night Shroud] Torch <= 35: ${_uName(actor, true)} entered Stealth (2T, Party +6 Stress)!` : `🦊 [暗夜隐身] 光照 <= 35，${actor.zh_name} 进入 2 回合潜行（全队 +6 压力）！`);
          }
        } else if (skill.id === 'glm_3' && !actor._glm3WasStealthed) {
          actor.stealth = Math.max(actor.stealth || 0, 1);
          actor._stealthFresh = true;
          logEvent(state, _isCombatEn(state) ? `🦊 [Shadow Step] ${_uName(actor, true)} slipped into Stealth (1T)!` : `🦊 [潜影蓄势] ${actor.zh_name} 未处于潜行，施放后进入 1 回合潜行！`);
        }
      }
    }
    delete actor._sd5Retreated; delete actor._glmPreTorch; delete actor._glm3WasStealthed; delete actor._glm3Logged;
    delete actor._qwnDualElemLink; delete actor._qwnDetonateBees; delete actor._qwnDetonateSents; delete actor._wnxShatterBlast; delete actor._wnxShatterStunDone; delete actor._wnxRiposteLogged; delete actor._mmxSuppBeatDone; delete actor._mmx3SelfMoveDone; delete actor._mmx4HarmonyDone; delete actor._llaAtkCostPaid; delete actor._llaHighStress; delete actor._llaTransferDots; delete actor._llaStressVent;
    delete actor._b3BountyBurst; delete actor._b3DuelBurst; delete actor._b3TrophyBurst;
    if (actor.side === 'hero' && !actor.dead && !actor.isDegraded && !isRiposte && !isCloneEcho) {
      if (actor.id === 'minimax_conch' && skill && skill.id && skill.id.indexOf('mmx_') === 0) {
        const _wasBeat = actor.conchBeat === 'forte' ? 'forte' : 'harmony';
        const _cadenceLink = Boolean(actor.lastConchSkillId && actor.lastConchSkillId !== skill.id);
        actor.lastConchSkillId = skill.id;
        actor.conchBeat = _wasBeat === 'harmony' ? 'forte' : 'harmony';
        if (_cadenceLink) {
          applyStress(state, actor, -4, '音律连携');
          applyHeal(state, actor, 4);
          logEvent(state, _isCombatEn(state) ? `🐚 [Beat Shift] ${_uName(actor, true)} alternated tempo (-4 Stress, +4 HP) -> [${actor.conchBeat === 'forte' ? 'Forte' : 'Chord'}]!` : `🐚 [音律连携] 交替变奏成功！${actor.zh_name} 自身减压 4 并回血 +4，切换至【${actor.conchBeat === 'forte' ? '强音拍' : '和弦拍'}】！`);
        }
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:sig_mechanic', { heroId: 'minimax_conch', unitUid: actor.uid, mechanic: 'conchBeat', kind: _cadenceLink ? 'crescendo' : actor.conchBeat, val: actor.conchBeat === 'forte' ? 1 : 0, evoStage: actor.evoStage || 0 });
        }
      }
    }
    if (actor.side === 'hero' && !actor.dead && actor.id === 'gemini_cat' && !actor.isDegraded && !isRiposte && !isCloneEcho) {
      const _prevPhase = actor.twinPhase === 'night' ? 'night' : 'day';
      if (_prevPhase === 'day') pushUniqueMod(actor, { stat: 'spd', val: 3, dur: 1, label: '昼相增速', sourceKey: 'twinPhase:spd' });
      actor.twinPhase = _prevPhase === 'day' ? 'night' : 'day';
      pushUniqueMod(actor, { stat: 'crit', val: 10, dur: 2, label: '切相共鸣', sourceKey: 'twinPhase:crit' });
      applyStress(state, actor, -2, '切相共鸣');
      if (state && state.stats) state.stats.twinPhaseFlips = (state.stats.twinPhaseFlips || 0) + 1;
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:sig_mechanic', { heroId: 'gemini_cat', unitUid: actor.uid, mechanic: 'twinPhase', val: actor.twinPhase, evoStage: actor.evoStage || 0 });
      }
      logEvent(state, _isCombatEn(state) ? `🌓 [Phase Shift] ${_uName(actor, true)} shifted to ${actor.twinPhase === 'night' ? 'Night' : 'Day'} (+10% CRIT / -2 Stress)!` : `🌓 [昼夜切相] ${actor.zh_name} 切至${actor.twinPhase === 'night' ? '黑夜' : '白昼'}（暴击+10% / 压力-2）！`);
    }
    if (_mis2HadEdge && !actor.dead) {
      deferredSelfMove = (deferredSelfMove || 0) - 1;
    }
    if (deferredSelfMove && !actor.dead) {
      moveUnitInSide(actor.side === 'hero' ? state.heroes : state.enemies, actor, deferredSelfMove);
    }
    if (!isCloneEcho && !isRiposte && actor.side === 'hero' && !actor.dead && !actor.isDegraded) {
      if (_kimiChainUsed && actor.id === 'kimi_moon') {
        actor.huntChainReady = false;
      }
      if (actor.id === 'kimi_moon' && skill.id === 'kim_5' && actor.rank >= 3) {
        pushUniqueMod(actor, { stat: 'spd', val: 3, dur: 2, label: '钩锁抢速', sourceKey: 'kim5_retreat:spd' });
      }
      if (actor.id === 'mistral_baguette') {
        const _misMovedNow = (actor.rank !== _misPreRank);
        if (_mis2HadEdge) {
          actor.stepEdgeReady = false;
          actor.mods = (actor.mods || []).filter((m) => !(m && (m.sourceKey === 'mis_stepEdge:crit' || m.sourceKey === 'mis_stepEdge:dodge')));
          if (_misMovedNow) actor._misStillTurns = 0;
        } else if (skill.id === 'mis_5') {
          // mis_5 already forced shift & lit stepEdgeReady in support handler
        } else {
          if (_misMovedNow) {
            if (skill.id === 'mis_1') {
              if (actor._mis1HitTarget && !actor._mis1HitTarget.dead && !actor._mis1HitTarget.isCorpse) {
                actor._mis1HitTarget.dots.push({ type: 'bleed', dmg: 2, dur: 2 });
                tagElement(actor._mis1HitTarget, 'bleed', 2);
              }
              if (actor.rank <= 2 && actor.riposte) actor.riposte.dmgMod = 1.25;
              grantMistralStepEdge(state, actor);
            } else if (skill.id === 'mis_4') {
              if (Array.isArray(_misPreAllyRanks)) {
                for (let _pi = 0; _pi < _misPreAllyRanks.length; _pi++) {
                  const _pa = _misPreAllyRanks[_pi];
                  if (_pa.r > _misPreRank && _pa.r <= actor.rank) {
                    pushUniqueMod(_pa.u, { stat: 'dodge', val: 10, dur: 1, label: '华尔兹掩护', sourceKey: 'mis4_pass:dodge' });
                  }
                }
              }
              if (actor.rank >= 3) grantMistralStepEdge(state, actor);
              else actor._misStillTurns = 0;
            } else {
              grantMistralStepEdge(state, actor);
            }
          } else {
            actor._misStillTurns = (actor._misStillTurns || 0) + 1;
            if (actor._misStillTurns >= 2) {
              pushUniqueMod(actor, { stat: 'dodge', val: -8, dur: 2, label: '滞步', sourceKey: 'mis_stagnant:dodge' });
              logEvent(state, _isCombatEn(state) ? `⚠️ [Stagnant] ${_uName(actor, true)} held rank for ${actor._misStillTurns} turns (-8 DODGE)!` : `⚠️ [滞步] ${actor.zh_name} 连续 ${actor._misStillTurns} 回合未换位，闪避 -8！`);
            }
          }
        }
      }
      if (actor.id === 'mimo_jester' && skill.id === 'mim_3' && Array.isArray(actor._mim3Hits) && actor._mim3Hits.length >= 2) {
        const _eA = actor._mim3Hits[0];
        const _eB = actor._mim3Hits[1];
        const _idxA = state.enemies.indexOf(_eA);
        const _idxB = state.enemies.indexOf(_eB);
        if (_idxA !== -1 && _idxB !== -1 && _idxA !== _idxB) {
          state.enemies[_idxA] = _eB;
          state.enemies[_idxB] = _eA;
          compactSide(state.enemies);
          triggerMimoPassiveFlaw(state, _eA, '飞刀换位');
          triggerMimoPassiveFlaw(state, _eB, '飞刀换位');
        }
      }
    }
    if (actor && actor.side === 'enemy' && skill && skill.mobPrimitiveSpec && typeof DDMobPrimitivesDeclone !== 'undefined' && typeof DDMobPrimitivesDeclone.executeMobPrimitiveSkill === 'function') {
      const _mobPrimTgt = (Array.isArray(hits) && hits[0] && hits[0].target) || null;
      DDMobPrimitivesDeclone.executeMobPrimitiveSkill(state, actor, _mobPrimTgt, skill);
    }
    if (actor && actor.side === 'hero' && typeof DDEvoStage2Runtime !== 'undefined' && typeof DDEvoStage2Runtime.executeStage2Rules === 'function') {
      const _s2Tgt = (Array.isArray(hits) && hits[0] && hits[0].target) || (state.enemies || []).find(e => e && !e.dead && !e.isCorpse) || null;
      DDEvoStage2Runtime.executeStage2Rules(state, actor, _s2Tgt);
    }
    if (Array.isArray(hits) && hits.length && typeof DDM5CombatFeelPolish !== 'undefined') {
      const _h0 = hits[0];
      const _hDmg = Number((_h0 && (_h0.dmg || _h0.damage)) || 0);
      const _hCtx = { dmg: _hDmg, isCrit: !!(_h0 && _h0.crit), isHeavy: _hDmg >= 24 };
      if (typeof DDM5CombatFeelPolish.triggerImpactTier === 'function') DDM5CombatFeelPolish.triggerImpactTier(_hCtx);
      if (_hDmg > 0 && typeof DDM5CombatFeelPolish.spawnDamageFloat === 'function') DDM5CombatFeelPolish.spawnDamageFloat(_hDmg, _hCtx);
    }
    const hitMap = {};
    for (let _hi = 0; _hi < hits.length; _hi++) {
      const _h = hits[_hi];
      if (!_h || !_h.targetUid) continue;
      const _prev = hitMap[_h.targetUid];
      if (!_prev) {
        hitMap[_h.targetUid] = {
          targetUid: _h.targetUid,
          hit: !!_h.hit && !_h.support,
          support: !!_h.support,
          crit: !!_h.crit,
          critHeal: !!_h.critHeal,
          dodge: !!_h.dodge,
          riposte: !!_h.riposte,
          dmg: Number(_h.dmg) || 0,
          heal: Number(_h.heal) || 0,
        };
      } else {
        _prev.hit = _prev.hit || (!!_h.hit && !_h.support);
        _prev.support = _prev.support && !!_h.support;
        _prev.crit = _prev.crit || !!_h.crit;
        _prev.critHeal = _prev.critHeal || !!_h.critHeal;
        _prev.dodge = _prev.dodge || !!_h.dodge;
        _prev.riposte = _prev.riposte || !!_h.riposte;
        _prev.dmg += (Number(_h.dmg) || 0);
        _prev.heal += (Number(_h.heal) || 0);
      }
    }
    return { ok: true, hits, hitMap };
  }

  const _bossUniqueMechRoundMap = new WeakMap();
  const _breakActionSeqMap = new WeakMap();
  function checkSkillHitsEnemyWeakness(target, skill, lastTaggedElem) {
    if (!target || !target.res || !skill) return false;
    const res = target.res;
    const keys = [];
    const pushElem = (e) => {
      if (!e) return;
      const k = String(e).toLowerCase();
      if (k === 'poison' || k === 'blight') keys.push('blight');
      else if (k === 'burn' || k === 'fire') keys.push('burn');
      else if (k === 'bleed') keys.push('bleed');
      else if (k === 'stun') keys.push('stun');
      else if (k === 'push' || k === 'pull' || k === 'move') keys.push('move');
      else if (k === 'freeze' || k === 'shock' || k === 'void' || k === 'debuff' || k === 'mark') keys.push('debuff');
    };
    pushElem(skill.element || skill.elem);
    pushElem(lastTaggedElem);
    if (Array.isArray(skill.effects)) {
      for (let i = 0; i < skill.effects.length; i++) {
        const ef = skill.effects[i];
        if (!ef || !ef.type) continue;
        pushElem(ef.type);
        if (ef.elem) pushElem(ef.elem);
      }
    }
    for (let i = 0; i < keys.length; i++) {
      const rk = keys[i];
      if (typeof res[rk] === 'number' && res[rk] <= 25) return true;
    }
    return false;
  }

  function damageEnemyBreakShield(state, target, actor, reason) {
    if (!state || !target || target.side !== 'enemy' || target.dead || target.isCorpse) return false;
    if (!actor || actor.side !== 'hero') return false;
    if (!(target.breakShieldMax > 0) || target.isBroken || !(target.breakShield > 0)) return false;
    const seq = state._breakActionSeq || 0;
    if (seq > 0 && _breakActionSeqMap.get(target) === seq) return false;
    _breakActionSeqMap.set(target, seq);
    target.breakShield = Math.max(0, target.breakShield - 1);
    if (target.breakShield > 0) {
      if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('combat:break_chip', { u: target, unitUid: target.uid, left: target.breakShield, max: target.breakShieldMax, reason: reason || 'hit' });
      }
      return true;
    }
    target.isBroken = true;
    target.breakVuln = 0.25;
    target.stunned = true;
    target._brokenRecoveryPending = true;
    target.nextIntent = {
      type: 'stunned',
      estDmg: 0,
      skillId: null,
      skillName: '破防失衡',
      skillNameEn: 'BROKEN',
      targetHint: 'none',
      targetUid: null,
      targetRank: null,
      isBroken: true,
      round: state.round || 1,
    };
    if (target.tier === 'boss' && target.bossTelegraph) {
      tryCounterBossTelegraph(state, target, '弱点破防');
    }
    if (state.stats) state.stats.enemyBreaks = (state.stats.enemyBreaks || 0) + 1;
    logEvent(state, _isCombatEn(state)
      ? `💥 [BREAK!] ${_uName(target, true)} stance shattered! Action interrupted & +25% DMG taken!`
      : `💥 [破防 BREAK!] ${target.zh_name} 架势崩解！行动被打断且受到伤害 +25%！`);
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:enemy_break', {
        u: target,
        unitUid: target.uid,
        actorUid: actor ? actor.uid : null,
        reason: reason || 'weakness',
        max: target.breakShieldMax,
      });
    }
    return true;
  }

  function pickEnemySkillCandidate(state, enemy) {
    const usable = [];
    for (let i = 0; i < (enemy.skills || []).length; i++) {
      const sk = enemy.skills[i];
      if ((sk.phaseReq && (enemy.phase || 1) < sk.phaseReq) || (sk.phase2Only && (enemy.phase || 1) < 2)) continue;
      if ((enemy.cooldowns[sk.id] || 0) > 0) continue;
      if (!unitCoversAnyRank(enemy, sk.fromRanks)) continue;
      const tgts = resolveTargets(state, enemy, sk, null);
      if (!tgts.length) continue;
      usable.push(sk);
    }
    if (!usable.length) return null;
    const hasMarkedHero = state.heroes.some(h => !h.dead && h.marked > 0);
    const hasHighStressHero = state.heroes.some(h => !h.dead && (h.stress || 0) >= 60);
    const lowHpBoss = enemy.tier === 'boss' && enemy.maxHp > 0 && (enemy.hp / enemy.maxHp) <= 0.55;
    const allEnemiesHealthy = state.enemies.filter(e => !e.dead && !e.isCorpse).every(e => e.maxHp > 0 && (e.hp / e.maxHp) >= 0.9);
    const weights = usable.map(sk => {
      let w = sk.weight || 20;
      if (allEnemiesHealthy && sk.type === 'heal' && !(sk.dmgMax > 0) && usable.length > 1) return 0;
      if (enemy.tier === 'boss' || enemy.tier === 'elite') {
        const se = sk.effects || [];
        if (enemy.tier === 'boss' && (enemy.phase || 1) >= 2 && (sk.phaseReq >= 2 || sk.phase2Only || sk.targetScope === 'all')) w *= 2.2;
        if (hasMarkedHero && se.some(e => e.type === 'bonusVsMarked')) w *= 2.0;
        if (hasHighStressHero && (sk.type === 'stress' || (sk.stress || 0) >= 8)) w *= 1.6;
        if (lowHpBoss && (sk.type === 'heal' || se.some(e => e.type === 'heal' || e.type === 'guard' || e.type === 'riposte'))) w *= 1.8;
      }
      return w;
    });
    let totalW = weights.reduce((a, b) => a + b, 0);
    let r = state.rng() * totalW;
    for (let i = 0; i < usable.length; i++) {
      r -= weights[i];
      if (r <= 0) return usable[i];
    }
    return usable[0];
  }

  function assignEnemyIntent(state, enemy) {
    if (!state || !enemy || enemy.side !== 'enemy' || enemy.dead || enemy.isCorpse) {
      if (enemy) enemy.nextIntent = null;
      return null;
    }
    if (enemy.isBroken || enemy.stunned) {
      enemy.nextIntent = {
        type: 'stunned',
        estDmg: 0,
        skillId: null,
        skillName: enemy.isBroken ? '破防失衡' : '眩晕',
        skillNameEn: enemy.isBroken ? 'BROKEN' : 'Stunned',
        targetHint: 'none',
        targetUid: null,
        targetRank: null,
        isBroken: !!enemy.isBroken,
        round: state.round || 1,
      };
      return enemy.nextIntent;
    }
    if (!state._intentRng) {
      let _s = ((Number(state.seed) || 1337) ^ 0x5f3759df) >>> 0;
      state._intentRng = () => {
        _s = (_s + 0x6d2b79f5) | 0;
        let t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const _savedRng = state.rng;
    state.rng = state._intentRng;
    let sk = null;
    try {
      sk = pickEnemySkillCandidate(state, enemy);
    } finally {
      state.rng = _savedRng;
    }
    if (!sk) {
      enemy.nextIntent = {
        type: 'buff',
        estDmg: 0,
        skillId: null,
        skillName: '调整站位',
        skillNameEn: 'Reposition',
        targetHint: 'self',
        targetUid: null,
        targetRank: null,
        isBroken: false,
        round: state.round || 1,
      };
      return enemy.nextIntent;
    }
    const scope = sk.targetScope || 'single';
    const isAoe = scope === 'all' || scope === 'multi';
    const isSup = sk.type === 'heal' || sk.type === 'buff' || scope === 'self' || scope === 'ally' || scope === 'all_allies';
    const hasDmg = (sk.dmgMax || 0) > 0;
    const isStress = (sk.type === 'stress' && (!hasDmg || (sk.dmgMax || 0) <= 4)) || (!hasDmg && (sk.stress || 0) > 0);
    let estDmg = 0;
    if (hasDmg) {
      const avgBase = ((sk.dmgMin || 0) + (sk.dmgMax || 0)) * 0.5;
      const dmgPct = getStat(enemy, 'dmgPct', state) || 0;
      estDmg = Math.max(1, Math.round(avgBase * Math.max(0.25, 1 + dmgPct / 100)));
    }
    let type = 'attack';
    if (hasDmg && isAoe) type = 'aoe';
    else if (hasDmg) type = 'attack';
    else if (isStress) type = 'stress';
    else if (isSup) type = 'buff';
    else type = 'debuff';

    let targetUid = null;
    let targetRank = null;
    let targetHint = isAoe ? 'all' : (isSup ? 'self' : 'single');
    if (!isAoe && !isSup) {
      const _savedRng2 = state.rng;
      state.rng = state._intentRng;
      let tgts = [];
      try {
        tgts = resolveTargets(state, enemy, sk, null);
      } finally {
        state.rng = _savedRng2;
      }
      if (tgts.length) {
        const hasMarkedBonus = Array.isArray(sk.effects) && sk.effects.some(e => e && e.type === 'bonusVsMarked');
        const markedTgt = hasMarkedBonus ? tgts.find(t => !t.dead && (t.marked || 0) > 0) : null;
        const picked = markedTgt || tgts[Math.floor(state._intentRng() * tgts.length)] || tgts[0];
        if (picked) {
          targetUid = picked.uid;
          targetRank = picked.rank || 1;
        }
      }
    }
    enemy.nextIntent = {
      type,
      estDmg,
      skillId: sk.id || '',
      skillName: sk.name || '',
      skillNameEn: sk.en_name || sk.name || '',
      targetHint,
      targetUid,
      targetRank,
      isBroken: false,
      round: state.round || 1,
    };
    return enemy.nextIntent;
  }

  function assignAllEnemyIntents(state) {
    if (!state || !Array.isArray(state.enemies)) return;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e || e.dead || e.isCorpse) {
        if (e) e.nextIntent = null;
        continue;
      }
      assignEnemyIntent(state, e);
    }
  }

  function formatEnemyIntentText(enemy, isEn) {
    if (!enemy || !enemy.nextIntent) return '';
    const it = enemy.nextIntent;
    if (it.type === 'stunned') {
      if (it.isBroken) return isEn ? 'Next: BROKEN (Action Interrupted · +25% DMG Taken)' : '下一动：破防失衡（行动打断 · 受伤害 +25%）';
      return isEn ? 'Next: Stunned (Skips Turn)' : '下一动：眩晕跳过回合';
    }
    if (it.type === 'attack') {
      return isEn ? `Next: ~${it.estDmg} DMG` : `下一动：预计造成 ~${it.estDmg} 伤害`;
    }
    if (it.type === 'aoe') {
      return isEn ? `Next: ~${it.estDmg} AoE DMG (All)` : `下一动：预计群体造成 ~${it.estDmg} 伤害`;
    }
    if (it.type === 'stress') {
      return isEn ? 'Next: Stress Attack' : '下一动：精神压力攻击';
    }
    if (it.type === 'buff') {
      return isEn ? 'Next: Charge / Buff' : '下一动：蓄力 / 增益';
    }
    return isEn ? 'Next: Debuff / Hex' : '下一动：施加减益';
  }

  function chooseEnemyAction(state, enemy) {
    if (typeof DDBossAiMechs !== 'undefined' && typeof DDBossAiMechs.dispatchEnemyAiMech === 'function') {
      DDBossAiMechs.dispatchEnemyAiMech(state, enemy, 'on_enemy_turn_start');
    }
    if (enemy && (enemy.isBoss || enemy.tier === 'boss')) {
      const _uRound = Number(state && state.round) || 1;
      if ((_uRound % 2 === 1) && _bossUniqueMechRoundMap.get(enemy) !== _uRound) {
        _bossUniqueMechRoundMap.set(enemy, _uRound);
        if (typeof DDBossUniqueMechsP1 !== 'undefined' && typeof DDBossUniqueMechsP1.executeBossUniqueMechP1 === 'function') {
          DDBossUniqueMechsP1.executeBossUniqueMechP1(state, enemy);
        }
        if (typeof DDBossUniqueMechsP2 !== 'undefined' && typeof DDBossUniqueMechsP2.executeBossUniqueMechP2 === 'function') {
          DDBossUniqueMechsP2.executeBossUniqueMechP2(state, enemy);
        }
        if (typeof DDM5ApexBossSubrules !== 'undefined' && typeof DDM5ApexBossSubrules.executeApexBossSubrule === 'function') {
          DDM5ApexBossSubrules.executeApexBossSubrule(state, enemy);
        }
      }
    }
    if (enemy && enemy.nextIntent && enemy.nextIntent.skillId) {
      const _preSk = (enemy.skills || []).find((s) => s && s.id === enemy.nextIntent.skillId);
      if (_preSk && !((_preSk.phaseReq && (enemy.phase || 1) < _preSk.phaseReq) || (_preSk.phase2Only && (enemy.phase || 1) < 2)) && (enemy.cooldowns[_preSk.id] || 0) <= 0 && unitCoversAnyRank(enemy, _preSk.fromRanks)) {
        const _preTgts = resolveTargets(state, enemy, _preSk, null);
        if (_preTgts.length) {
          const _wantedUid = enemy.nextIntent.targetUid;
          const _hasWanted = _wantedUid && _preTgts.some((t) => t && t.uid === _wantedUid && !t.dead);
          return { action: 'skill', skill: _preSk, targetUid: _hasWanted ? _wantedUid : null };
        }
      }
    }
    const usable = [];
    for (let i = 0; i < enemy.skills.length; i++) {
      const sk = enemy.skills[i];
      if ((sk.phaseReq && (enemy.phase || 1) < sk.phaseReq) || (sk.phase2Only && (enemy.phase || 1) < 2)) continue;
      if ((enemy.cooldowns[sk.id] || 0) > 0) continue;
      if (!unitCoversAnyRank(enemy, sk.fromRanks)) continue;
      const tgts = resolveTargets(state, enemy, sk, null);
      if (!tgts.length) continue;
      usable.push(sk);
    }
    if (usable.length) {
      const hasMarkedHero = state.heroes.some(h => !h.dead && h.marked > 0);
      const hasHighStressHero = state.heroes.some(h => !h.dead && (h.stress || 0) >= 60);
      const lowHpBoss = enemy.tier === 'boss' && enemy.maxHp > 0 && (enemy.hp / enemy.maxHp) <= 0.55;
      const allEnemiesHealthy = state.enemies.filter(e => !e.dead && !e.isCorpse).every(e => e.maxHp > 0 && (e.hp / e.maxHp) >= 0.9);
      const weights = usable.map(sk => {
        let w = sk.weight || 20;
        if (allEnemiesHealthy && sk.type === 'heal' && !(sk.dmgMax > 0) && usable.length > 1) return 0;
        if (enemy.tier === 'boss' || enemy.tier === 'elite') {
          const se = sk.effects || [];
          if (enemy.tier === 'boss' && (enemy.phase || 1) >= 2 && (sk.phaseReq >= 2 || sk.phase2Only || sk.targetScope === 'all')) w *= 2.2;
          if (hasMarkedHero && se.some(e => e.type === 'bonusVsMarked')) w *= 2.0;
          if (hasHighStressHero && (sk.type === 'stress' || (sk.stress || 0) >= 8)) w *= 1.6;
          if (lowHpBoss && (sk.type === 'heal' || se.some(e => e.type === 'heal' || e.type === 'guard' || e.type === 'riposte'))) w *= 1.8;
        }
        return w;
      });
      let totalW = weights.reduce((a, b) => a + b, 0);
      let r = state.rng() * totalW;
      for (let i = 0; i < usable.length; i++) {
        r -= weights[i];
        if (r <= 0) return { action: 'skill', skill: usable[i] };
      }
      return { action: 'skill', skill: usable[0] };
    }
    const maxEnemyRank = Math.max(1, state.enemies.filter((e) => !e.dead).length);
    const pref = Math.min(maxEnemyRank, enemy.prefRanks && enemy.prefRanks.length ? enemy.prefRanks[0] : 1);
    if (enemy.rank !== pref) return { action: 'move', delta: enemy.rank > pref ? -1 : 1 };
    // Already at pref rank but all skills on CD / out of target range: move toward any skill's reachable fromRanks
    const anySk = (enemy.skills || []).find((sk) => (enemy.cooldowns[sk.id] || 0) <= 0 && sk.fromRanks && sk.fromRanks.length);
    if (anySk && !unitCoversAnyRank(enemy, anySk.fromRanks)) {
      const targetR = Math.min(maxEnemyRank, anySk.fromRanks[0]);
      if (enemy.rank !== targetR) return { action: 'move', delta: enemy.rank > targetR ? -1 : 1 };
    }
    return { action: 'pass' };
  }

  function chooseHeroAutoAction(state, hero) {
    const allies = state.heroes.filter((h) => !h.dead);
    const livingFoes = state.enemies.filter((e) => !e.dead && !e.isCorpse);
    const usable = (hero.skills || []).filter((sk) => {
      if (!unitCoversAnyRank(hero, sk.fromRanks) || (hero.cooldowns[sk.id] || 0) > 0) return false;
      const _aiEffs = sk.effects || [];
      const _aiBaseId = sk.baseId || sk.id || '';
      if (_aiEffs.some((e) => e && e.type === 'detonateSummons') && (!hero.summons || hero.summons.length === 0) && hero.rank !== 1) return false;
      const _aiTgts = resolveTargets(state, hero, sk, null);
      if (_aiEffs.some((e) => e && e.type === 'sunlitDetonate') && (hero.sunlitVow || 0) <= 0 && !_aiTgts.some((t) => (t.elements && t.elements.burn > 0) || (t.dots || []).some((d) => d && d.type === 'burn' && (d.dur || 0) > 0))) return false;
      if (_aiEffs.some((e) => e && e.type === 'bloodRupture') && (hero.bloodChalices || 0) <= 0 && !_aiTgts.some((t) => (t.elements && t.elements.bleed > 0) || (t.dots || []).some((d) => d && d.type === 'bleed' && (d.dur || 0) > 0))) return false;
      return resolveTargets(state, hero, sk, null).length > 0;
    });

    let bestDecision = null;
    let bestScore = -1;

    for (let i = 0; i < usable.length; i++) {
      const sk = usable[i];
      const effs = sk.effects || [];
      const scope = sk.targetScope || 'single';
      const isSup = sk.type === 'heal' || sk.type === 'buff' || scope === 'self' || scope === 'ally' || scope === 'all_allies';

      if (isSup) {
        const hasHeal = effs.some((e) => e.type === 'heal');
        const hasStressHeal = effs.some((e) => e.type === 'stressHeal');
        const hasCure = effs.some((e) => e.type === 'cureDots');
        const hasGuard = effs.some((e) => e.type === 'guard');
        const hasOpener = effs.some((e) => e.type === 'summon' || e.type === 'cloneEcho' || e.type === 'riposte');

        if (hasHeal || hasCure) {
          if (scope === 'all_allies') {
            const needCount = allies.filter((a) => a.deathsDoor || a.hp / a.maxHp < 0.7 || (hasCure && a.dots && a.dots.length)).length;
            const ddCount = allies.filter((a) => a.deathsDoor).length;
            const sc = ddCount * 95 + needCount * 36;
            if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk }; }
          } else {
            for (let a = 0; a < allies.length; a++) {
              const al = allies[a];
              if (scope === 'self' && al.uid !== hero.uid) continue;
              let sc = 0;
              if (al.deathsDoor) sc += 124;
              else if (al.hp / al.maxHp < 0.46) sc += 86;
              else if (al.hp / al.maxHp < 0.65) sc += 46;
              if (hasCure && al.dots && al.dots.length) sc += 25 + al.dots.length * 10;
              if (hero.id === 'minimax_conch' && sk.id === 'mmx_2') { if (hero.conchBeat === 'harmony' && al.dots && al.dots.length) sc += 20 + al.dots.length * 8; if (al.hp / al.maxHp < 0.55) sc += 22; else if (al.hp / al.maxHp < 0.72) sc += 12; if (hero.lastConchSkillId && hero.lastConchSkillId !== sk.id) sc += 8; }
              if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk, targetUid: al.uid }; }
            }
          }
        }
        if (hasStressHeal) {
          const pool = scope === 'self' ? [hero] : allies;
          const stressed = pool.filter((a) => (a.stress || 0) >= 60).sort((a, b) => (b.stress || 0) - (a.stress || 0));
          if (stressed.length) {
            const topS = stressed[0].stress || 0;
            const sc = topS >= 85 ? 88 : (topS >= 70 ? 64 : 38) + (scope === 'all_allies' ? stressed.length * 12 : 0);
            if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk, targetUid: stressed[0].uid }; }
          }
        }
        if (hasOpener) {
          let sc = 0;
          if (effs.some((e) => e.type === 'summon') && (!hero.summons || hero.summons.length < 3)) sc = state.round <= 2 ? 78 : 45;
          if (effs.some((e) => e.type === 'cloneEcho') && !hero.cloneEcho) sc = 84;
          if (effs.some((e) => e.type === 'riposte') && !hero.riposte) sc = 62;
          if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk }; }
        }
        if (hasGuard) {
          const fragile = allies.find((a) => a.uid !== hero.uid && !a.guardedByUid && (a.deathsDoor || a.hp / a.maxHp < 0.50));
          if (fragile) {
            const sc = fragile.deathsDoor ? 98 : 62;
            if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk, targetUid: fragile.uid }; }
          }
        }
        if (!hasHeal && !hasStressHeal && !hasOpener && !hasGuard) {
          let sc = state.round === 1 ? 34 : 18;
          if (effs.some((e) => e.type === 'block') && (hero.blockStacks || 0) < 2) sc += 26;
          if (effs.some((e) => e.type === 'thorns') && !hero.thorns) sc += (hero.evoDoctrineId === 'thorns_bulwark' ? 42 : 28);
          if (effs.some((e) => e.type === 'haste') && !hero.haste) sc += (hero.evoDoctrineId === 'haste_echo' ? 38 : 24);
          if (effs.some((e) => e.type === 'tideBarrier') && !(hero.mods || []).some((m) => m && m.sourceKey === 'tideBarrier:dmgPct')) sc += 72;
          if (effs.some((e) => e.type === 'heatRoar') && state.round <= 2 && !(hero.mods || []).some((m) => m && m.sourceKey === 'heatRoar:dmgPct')) sc += 52;
          if (effs.some((e) => e.type === 'twinAstral') && !hero.cloneEcho) sc += 66;
          if (effs.some((e) => e.type === 'bloodFrenzy') && !hero.riposte && (hero.bloodChalices || 0) >= 1) sc += 56;
          if (effs.some((e) => e.type === 'sunlitHearth') && ((state.torch || 0) < 65 || (state.heroes || []).some((h) => !h.dead && (h.stress || 0) >= 50))) sc += 48;
          if (effs.some((e) => e.type === 'glmMistVeil')) {
            if ((state.torch || 75) <= 45 && !(hero.mods || []).some((m) => m && m.sourceKey === 'glm_4:dodge')) {
              sc += 58;
            } else {
              sc -= 32;
            }
          }
          let _supTargetUid = undefined;
          if (hero.id === 'minimax_conch' && sk.id === 'mmx_5') {
            const _frontTank = allies.filter((a) => !a.dead && a.rank <= 2 && !a.riposte).sort((a, b) => (b.hp || 0) - (a.hp || 0))[0]
              || allies.filter((a) => !a.dead && !a.riposte).sort((a, b) => (b.hp || 0) - (a.hp || 0))[0]
              || hero;
            _supTargetUid = _frontTank.uid;
            sc += (hero.conchBeat === 'forte' ? 26 : 37);
            if (hero.lastConchSkillId && hero.lastConchSkillId !== sk.id) sc += 8;
          }
          if (sc > bestScore) { bestScore = sc; bestDecision = _supTargetUid ? { action: 'skill', skill: sk, targetUid: _supTargetUid } : { action: 'skill', skill: sk }; }
        }
        continue;
      }

      // Offensive skill evaluation
      const validLiving = livingFoes.filter((e) => unitCoversAnyRank(e, sk.targetRanks));
      if (!validLiving.length) {
        // Only hit corpses if skill clears corpses or no living foes reachable
        const hasClear = effs.some((e) => e.type === 'clearCorpse' || e.type === 'pull' || e.type === 'push');
        const sc = hasClear ? 22 : 6;
        if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk }; }
        continue;
      }

      const avgDmg = ((sk.dmgMin || 0) + (sk.dmgMax || 0)) / 2;
      const skillElems = Array.from(new Set([
        ...effs.map((e) => normalizeElem(e.type)),
        normalizeElem(sk.element),
        ...((hero.eqBonus && Array.isArray(hero.eqBonus.onHitElems)) ? hero.eqBonus.onHitElems.map(normalizeElem) : []),
      ].filter(Boolean)));
      const isAoe = scope === 'all' || scope === 'front2' || scope === 'back2';

      if (isAoe) {
        const hitList = scope === 'front2'
          ? validLiving.filter((e) => unitCoversAnyRank(e, [1, 2]))
          : (scope === 'back2' ? validLiving.filter((e) => unitCoversAnyRank(e, [3, 4])) : validLiving);
        const effTargets = hitList.length ? hitList : validLiving;
        let sc = effTargets.length * (avgDmg * 1.45 + 10);
        effTargets.forEach((e) => {
          if (e.hp <= avgDmg * 1.15) sc += 24;
          if (skillElems.length && e.elements && Object.values(e.elements).some((v) => v > 0)) sc += 18;
        });
        if (effs.some((e) => e.type === 'selfSacrifice')) {
          const hpPct = hero.hp / Math.max(1, hero.maxHp);
          if (hpPct < 0.38) sc -= 180;
          else if (hpPct < 0.58) sc -= 75;
        }
        if (hero.id === 'glm_fox' && sk.id === 'glm_2') {
          const _anyHighSt = allies.some((a) => (a.stress || 0) >= 30);
          if (_anyHighSt || (state.torch || 75) <= 35 || (hero.stealth || 0) > 0) sc -= 50;
          else if ((state.torch || 75) <= 60) sc += 12;
        }
        if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk }; }
      } else {
        for (let f = 0; f < validLiving.length; f++) {
          const foe = validLiving[f];
          if (foe.stealth > 0 && validLiving.some((x) => x.stealth <= 0)) continue;
          let sc = avgDmg * 1.8 + 12;
          // Auto-AI uses basic target heuristic on Apprentice/Veteran (manual play strictly outperforms via deliberate targeting)
          const _autoDiff = (state.difficulty && state.difficulty.id) || 'apprentice';
          if (_autoDiff === 'apprentice') {
            if (foe.hp <= avgDmg * 1.25) sc += 35;
            else if (foe.maxHp > 0 && (foe.hp / foe.maxHp) <= 0.45) sc += 18;
            if (foe.rank >= 3) sc += 9;
          } else {
            if (foe.hp <= avgDmg * 1.25) sc += 46;
            else if (foe.maxHp > 0 && (foe.hp / foe.maxHp) <= 0.45) sc += 22;
            if (foe.rank >= 3) sc += 10;
          }
          if (foe.tier === 'boss') sc += 10;
          // M5_R49: Direct-Crit / Execute / Armor-Pierce / Curse-DoT / Boss Counterplay parity
          if ((sk.critMod || 0) >= 8) sc += (foe.maxHp > 0 && foe.hp / foe.maxHp <= 0.6 ? 26 : 16);
          if (effs.some((e) => e.type === 'armorPierce' || e.type === 'shredProt') && (foe.prot || 0) >= 18) sc += 26;
          if (effs.some((e) => e.type === 'curse' || e.type === 'bleed' || e.type === 'blight' || e.type === 'burn')) {
            const _hasDot = (foe.dots || []).length > 0;
            sc += _hasDot ? 10 : 16;
          }
          if (effs.some((e) => e.type === 'bonusVsBleed' || e.type === 'bonusVsBlight' || e.type === 'bonusVsCursed' || e.type === 'bloodRupture' || e.type === 'detonateDots') && (foe.dots || []).length > 0) sc += 28;
          if (foe.tier === 'boss' && (foe.telegraphing || foe.guarded || (foe.shield || 0) > 0) && effs.some((e) => e.type === 'stun' || e.type === 'pull' || e.type === 'push' || e.type === 'stripGuard' || e.type === 'armorPierce' || e.type === 'vulnerable')) sc += 30;
          // Tactical 7-status & doctrine synergy scoring
          if (foe.vulnerable > 0) sc += (hero.evoDoctrineId === 'vuln_executioner' ? 38 : 18);
          if (hero.evoDoctrineId === 'blind_mirage' && (foe.blind > 0 || foe.slow > 0)) sc += 24;
          if (hero.evoDoctrineId === 'grievous_reaper' && foe.grievous > 0) sc += 24;
          if (effs.some((e) => e.type === 'vulnerable') && !foe.vulnerable) sc += 14;
          if (effs.some((e) => e.type === 'blind') && !foe.blind) sc += (foe.tier === 'boss' || foe.tier === 'elite' ? 20 : 12);
          if (effs.some((e) => e.type === 'grievous') && !foe.grievous) sc += 12;
          if (effs.some((e) => e.type === 'slow') && !foe.slow) sc += 10;
          if (effs.some((e) => e.type === 'block') && (hero.blockStacks || 0) < 2) sc += 14;
          if (effs.some((e) => e.type === 'thorns') && !hero.thorns) sc += 16;
          if (effs.some((e) => e.type === 'haste') && !hero.haste) sc += 14;
          // Synergy: Marked + bonusVsMarked
          if (foe.marked > 0 && effs.some((e) => e.type === 'bonusVsMarked')) sc += 28;
          // Synergy: Elemental reaction trigger
          const foeActiveElems = foe.elements ? ELEM_KEYS.filter((k) => foe.elements[k] > 0) : [];
          if (foeActiveElems.length > 0 && skillElems.some((se) => foeActiveElems.indexOf(se) === -1)) {
            sc += foeActiveElems.length >= 2 ? 42 : 24;
          }
          // High-difficulty boss charge requires manual Stun/Mark counterplay; AUTO AI does not auto-snipe interrupt
          if (foe.tier === 'boss' && foe.bossChargeArmed && state.difficulty && state.difficulty.id === 'darkest') {
            if (effs.some((e) => e && (e.type === 'stun' || e.type === 'mark'))) sc -= 36;
          }
          // Synergy: MiMo Finale with Encore stacks
          if (effs.some((e) => e.type === 'selfSacrifice')) {
            const hpPct = hero.hp / Math.max(1, hero.maxHp);
            if (hpPct < 0.38) sc -= 120;
            else if (hpPct < 0.58) sc -= 55;
          }
          if (hero.id === 'ds_whale') {
            const _hasTideBuff = (hero.mods || []).some(m => m && m.sourceKey === 'tideBarrier:dmgPct');
            if (sk.id === 'ds_2' && !_hasTideBuff) sc += 40;
            if (sk.id === 'ds_1') sc += ((hero.tidePool || 0) >= 6 ? 34 : 18);
            if (sk.id === 'ds_5') sc += 16;
          } else if (hero.id === 'gpt_dragon') {
            if (sk.id === 'gpt_3' && (hero.dragonHeat || 0) >= 3) sc += 28;
            } else if (hero.id === 'claude_flame') {
            if (sk.id === 'cla_3' && (state.torch || 0) < 65) sc += 30;
            if (sk.id === 'cla_4' && (state.enemies || []).some(e => !e.dead && !e.isCorpse && (e.dots || []).some(d => d.type === 'burn'))) sc += 22;
          } else if (hero.id === 'gemini_cat') {
            if (sk.id === 'gem_2' && hero.twinPhase === 'day') sc += 18;
            if (sk.id === 'gem_3' && hero.twinPhase === 'night') sc += 18;
          } else if (hero.id === 'grok_vamp') {
            if (sk.id === 'grk_5' && (hero.bloodChalices || 0) >= 2 && (state.enemies || []).some(e => !e.dead && !e.isCorpse && (e.dots || []).some(d => d.type === 'bleed'))) sc += 24;
          } else if (hero.id === 'qwen_summon') {
            const _smLen = (hero.summons || []).length;
            if (sk.id === 'qwn_5' && _smLen >= 3) sc += 20;
            if (sk.id === 'qwn_2' && _smLen >= 2) sc += 14;
          } else if (hero.id === 'minimax_conch') {
            if (hero.lastConchSkillId && hero.lastConchSkillId !== sk.id) sc += 8;
            if (hero.conchBeat === 'forte' && sk.id === 'mmx_1') sc += 10;
            if (hero.conchBeat === 'harmony' && sk.id === 'mmx_1' && allies.some((a) => (a.stress || 0) >= 25)) sc += 30;
          } else if (hero.id === 'llama_alpaca') {
            if (sk.id === 'lla_5' && ((hero.dots || []).length > 0 || (hero.stress || 0) >= 50)) sc += 24;

          } else if (hero.id === 'kimi_moon') {
            if (sk.id === 'kim_1') sc += (foe.marked > 0 ? 34 : -18);
            else if (sk.id === 'kim_2' && (!foe.marked || (foe.stealth || 0) > 0)) sc += 26;
            else if (sk.id === 'kim_5' && hero.rank <= 2) sc += 28;
          } else if (hero.id === 'glm_fox') {
            if (sk.id === 'glm_3') sc += ((hero.stealth || 0) > 0 ? 54 : 24);
            else if (sk.id === 'glm_1' && (state.torch || 75) > 35) sc += 14;
            else if (sk.id === 'glm_2') {
              const _anyHighSt = allies.some((a) => (a.stress || 0) >= 60);
              if (_anyHighSt) sc -= 24;
              else if ((state.torch || 75) > 35 && (state.torch || 75) <= 60) sc += 14;
            } else if (sk.id === 'glm_5' && ((foe.elements && foe.elements.void > 0) || (state.torch || 75) <= 35)) sc += 20;
          } else if (hero.id === 'mistral_baguette') {
            if (sk.id === 'mis_2') sc += (hero.stepEdgeReady ? 36 : -18);
            else if (sk.id === 'mis_3' && hero.rank === 1 && ((foe.maxHp > 0 && foe.hp / foe.maxHp <= 0.50) || (foe.dots && foe.dots.some((d) => d && d.type === 'bleed')))) sc += 44;
            else if (sk.id === 'mis_4' && hero.rank === 1 && !hero.stepEdgeReady) sc += 16;
            else if (sk.id === 'mis_1' && hero.rank >= 2 && !hero.stepEdgeReady) sc += 30;
            else if (sk.id === 'mis_5') sc += ((hero.stress >= 20 || hero.slow > 0 || (hero._misStillTurns || 0) >= 2) ? 36 : -20);
          }
          if (hero.id === 'mimo_jester' && (sk.id === 'mim_5' || (sk.id || '').includes('finale'))) {
            const _flCntAi = (state.enemies || []).filter((e) => e && !e.dead && !e.isCorpse && ((e.charmed || 0) > 0 || (e.dazedFlaw || 0) > 0)).length;
            if (_flCntAi >= 1 || (foe.dazedFlaw || 0) > 0 || (foe.charmed || 0) > 0) sc += 28 + _flCntAi * 12;
          }
          // Synergy: detonateDot on matching DoT type (burn / bleed / any)
          const _detAi = effs.find((e) => e.type === 'detonateDot');
          if (_detAi && foe.dots && foe.dots.length > 0) {
            const _want = _detAi.dotType || _detAi.kind || null;
            if (_want ? foe.dots.some((d) => d.type === _want) : true) sc += 35;
          }
          // Stun / Charm high value on healthy threats
          if (effs.some((e) => e.type === 'stun' || e.type === 'charm') && !foe.stunned && foe.hp > avgDmg) sc += 18;
          // Tiny tie-breaker jitter
          sc += state.rng() * 3;
          if (sc > bestScore) { bestScore = sc; bestDecision = { action: 'skill', skill: sk, targetUid: foe.uid }; }
        }
      }
    }

    if (bestDecision && bestDecision.skill && resolveTargets(state, hero, bestDecision.skill, bestDecision.targetUid || null).length > 0) {
      return bestDecision;
    }

    // No usable skill from current rank: move toward nearest reachable rank that unlocks a skill with valid targets
    const maxHeroRank = Math.max(1, allies.length);
    const rankScores = { 1: 0, 2: 0, 3: 0, 4: 0 };
    (hero.skills || []).forEach((sk) => {
      if ((hero.cooldowns[sk.id] || 0) > 0) return;
      if (resolveTargets(state, hero, sk, null).length === 0) return;
      (sk.fromRanks || []).forEach((r) => { if (r <= maxHeroRank && rankScores[r] != null) rankScores[r] += 1; });
    });
    let bestRank = hero.rank;
    let bestRankScore = 0;
    for (let r = 1; r <= maxHeroRank; r++) {
      if (rankScores[r] > bestRankScore || (rankScores[r] === bestRankScore && bestRankScore > 0 && Math.abs(r - hero.rank) < Math.abs(bestRank - hero.rank))) {
        bestRankScore = rankScores[r];
        bestRank = r;
      }
    }
    if (bestRankScore > 0 && bestRank !== hero.rank) return { action: 'move', delta: bestRank < hero.rank ? -1 : 1 };
    return { action: 'pass' };
  }

  function serializeCombatState(state) {
    if (!state || typeof state !== 'object') return null;
    const copy = Object.assign({}, state);
    if (typeof state.rng === 'function' && typeof state.rng.getState === 'function') {
      copy.rngState = state.rng.getState();
    }
    delete copy.rng; delete copy.reactionsByKey;
    try {
      return JSON.parse(JSON.stringify(copy));
    } catch (_) {
      return null;
    }
  }

  function rehydrateCombatState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    let state;
    try {
      state = JSON.parse(JSON.stringify(raw));
    } catch (_) {
      return null;
    }
    if (!state || typeof state !== 'object') return null;
    const rng = createRng(typeof state.rngState === 'number' ? state.rngState : Date.now());
    state.rng = rng;
    if (!state.reactionsByKey && global && global.DD_RX_BY_KEY) state.reactionsByKey = global.DD_RX_BY_KEY;
    const normalizeCooldowns = (units) => {
      if (!Array.isArray(units)) return;
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        if (!u) continue;
        const validIds = Array.isArray(u.skills) ? new Set(u.skills.map((s) => s && s.id).filter(Boolean)) : null;
        const clean = Object.create(null);
        if (u.cooldowns && typeof u.cooldowns === 'object') {
          Object.keys(u.cooldowns).forEach((k) => {
            if (validIds && !validIds.has(k)) return;
            const n = Math.floor(Number(u.cooldowns[k]));
            if (Number.isFinite(n) && n > 0) clean[k] = n;
          });
        }
        u.cooldowns = clean;
        if (!u.elements || typeof u.elements !== 'object') u.elements = Object.create(null);
        if (!Array.isArray(u.elemOrder)) {
          u.elemOrder = Object.keys(u.elements).filter((ek) => Number(u.elements[ek]) > 0);
        }
        if (!u.elemStacks || typeof u.elemStacks !== 'object') {
          u.elemStacks = Object.create(null);
          u.elemOrder.forEach((ek) => { u.elemStacks[ek] = Math.max(1, Number(u.elements[ek]) || 1); });
        }
        const sanitizeOverTime = (arr, defVal) => Array.isArray(arr) ? arr.filter((x) => x && Number.isFinite(Number(x.dur)) && Number(x.dur) > 0).map((x) => ({
          baseVal: Math.max(1, (Number.isFinite(Number(x.baseVal)) && Number(x.baseVal) > 0) ? Number(x.baseVal) : defVal),
          stacks: Math.max(1, Math.min(ELEM_STACK_CAP, Math.floor(Number(x.stacks) || 1))),
          dur: Math.max(1, Math.min(ELEM_DUR_CAP, Math.floor(Number(x.dur) || 1))),
          label: String(x.label || '')
        })) : [];
        u.hots = sanitizeOverTime(u.hots, 3);
        u.sots = sanitizeOverTime(u.sots, 4);
        if (!Number.isFinite(u.effectDurBonus)) u.effectDurBonus = 0;
        if (!Number.isFinite(u.effectStackBonus)) u.effectStackBonus = 0;
        u.maxHp = Math.max(1, Math.round(Number.isFinite(Number(u.maxHp)) && Number(u.maxHp) > 0 ? Number(u.maxHp) : 40));
        u.hp = clamp(Math.round((u.hp !== null && u.hp !== '' && Number.isFinite(Number(u.hp))) ? Number(u.hp) : u.maxHp), 0, u.maxHp);
        if (u.side === 'hero') u.stress = clamp(Math.round(Number.isFinite(Number(u.stress)) ? Number(u.stress) : 0), 0, 200);
        u.rank = clamp(Math.floor(Number.isFinite(Number(u.rank)) ? Number(u.rank) : (i + 1)), 1, 4);
        u.dots = Array.isArray(u.dots) ? u.dots.filter((d) => d && typeof d === 'object' && Number.isFinite(Number(d.dur)) && Number(d.dur) > 0) : [];
        u.mods = Array.isArray(u.mods) ? u.mods.filter((m) => m && typeof m === 'object' && m.val !== null && m.val !== '' && Number.isFinite(Number(m.val))) : [];
        u.skills = Array.isArray(u.skills) ? u.skills.filter((s) => s && typeof s === 'object') : [];
        if (u.anchored != null) u.anchored = clamp(Math.floor(Number(u.anchored) || 0), 0, 4);
        if (u.dazedFlaw != null) u.dazedFlaw = clamp(Math.floor(Number(u.dazedFlaw) || 0), 0, 4);
        if (u.side === 'hero') {
          if (u.conchBeat != null && u.conchBeat !== 'harmony' && u.conchBeat !== 'forte') u.conchBeat = 'harmony';
          if (u.mistDeflect != null) u.mistDeflect = clamp(Math.floor(Number(u.mistDeflect) || 0), 0, 2);
          if (u.mimFlawPierce != null) u.mimFlawPierce = clamp(Math.floor(Number(u.mimFlawPierce) || 0), 0, 4);
        }
      }
    };
    state.heroes = Array.isArray(state.heroes) ? state.heroes.filter((u) => u && typeof u === 'object').slice(0, 4) : [];
    state.enemies = Array.isArray(state.enemies) ? state.enemies.filter((u) => u && typeof u === 'object').slice(0, 4) : [];
    if (!Array.isArray(state.turnQueue)) state.turnQueue = [];
    if (!Array.isArray(state.log)) state.log = [];
    state.torch = clamp(Math.round(Number.isFinite(Number(state.torch)) ? Number(state.torch) : 75), 0, 100);
    state.round = Math.max(0, Math.floor(Number.isFinite(Number(state.round)) ? Number(state.round) : 0));
    if (!state.status || ['ongoing', 'victory', 'defeat', 'fled'].indexOf(state.status) === -1) state.status = 'ongoing';
    if (!state.stats || typeof state.stats !== 'object') {
      state.stats = { totalDamageToEnemies: 0, totalDamageToHeroes: 0, totalHealing: 0, totalStressDealt: 0, reactionsTriggered: 0, crits: 0, deathsDoorChecks: 0, kills: 0 };
    }
    normalizeCooldowns(state.heroes);
    normalizeCooldowns(state.enemies);
    return state;
  }

  function stepNextTurn(state, manualHeroDecision) {
    if (state.status !== 'ongoing') return { done: true, state };
    if (checkVictoryOrDefeat(state)) return { done: true, state };
    let _tqGuard = 0;
    while (state.turnQueue.length === 0 && _tqGuard < 16) {
      _tqGuard++;
      startNextRound(state);
      if (checkVictoryOrDefeat(state) || state.status !== 'ongoing') return { done: true, state };
    }
    if (state.turnQueue.length === 0) {
      checkVictoryOrDefeat(state);
      return { done: true, state };
    }
    let token = null, actor = null, _skipGuard = 0;
    while (state.turnQueue.length > 0 && _skipGuard < 64) {
      _skipGuard++;
      token = state.turnQueue.shift();
      if (!token || typeof token !== 'object' || !token.uid) continue;
      actor = findUnit(state, token.uid);
      if (actor && !actor.dead && !actor.isCorpse) break;
      actor = null;
    }
    if (!actor) return stepNextTurn(state, manualHeroDecision);

    state.currentTurn = token;
    const startRes = processTurnStart(state, actor, token.actionIndex || 0);
    if (checkVictoryOrDefeat(state)) return { done: true, state };
    if (!startRes.canAct) return { done: false, actor, skipped: true, state };

    const _isManualHeroTurn = Boolean(actor.side === 'hero' && manualHeroDecision);
    if (actor.side === 'hero') {
      actor._manualCommandActive = _isManualHeroTurn;
      actor._manualCmdActive = _isManualHeroTurn;
      if (_isManualHeroTurn) state._manualCommandUsed = true;
    }
    let decision = (_isManualHeroTurn
      ? manualHeroDecision
      : (actor.side === 'hero' ? chooseHeroAutoAction(state, actor) : chooseEnemyAction(state, actor))) || { action: 'pass' };

    let turnHits = [];
    let turnHitMap = {};
    if (decision.action === 'pass') {
      if (actor.side === 'hero' && !actor.dead) {
        pushUniqueMod(actor, { stat: 'prot', val: 8, dur: 1, label: '严阵以待', sourceKey: 'pass_brace:prot' });
        applyStress(state, actor, -3, '稳息观察');
        logEvent(state, _isCombatEn(state) ? `⏸️ [Brace] ${_uName(actor, true)} held position (+8% PROT / -3 Stress).` : `⏸️ [严阵以待] ${actor.zh_name} 暂缓行动并稳息蓄势（护甲 +8% / 压力 -3）。`);
      } else {
        logEvent(state, _isCombatEn(state) ? `⏸️ ${_uName(actor, true)} passed their turn.` : `⏸️ ${actor.zh_name} 暂缓行动，观察战局。`);
      }
    } else if (decision.action === 'move') {
      moveUnitInSide(actor.side === 'hero' ? state.heroes : state.enemies, actor, decision.delta || -1);
      if (actor.side === 'hero' && !actor.dead) {
        actor.displacedTurns = 0;
        pushUniqueMod(actor, { stat: 'dodge', val: 6, dur: 1, label: '重整阵型', sourceKey: 'formation_recovery:dodge' });
        if (state && state.stats) state.stats.formationRecoveries = (state.stats.formationRecoveries || 0) + 1;
        if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('combat:walk', { u: actor, unitUid: actor.uid, rank: actor.rank, kind: 'formation_recovery' });
        }
        logEvent(state, _isCombatEn(state) ? `👣 [Regroup] ${_uName(actor, true)} moved to Rank ${actor.rank} (cleared off-balance / +6 DODGE).` : `👣 [重整阵型] ${actor.zh_name} 调整至第 ${actor.rank} 位（清除失衡 / 闪避 +6）。`);
      } else {
        logEvent(state, _isCombatEn(state) ? `👣 ${_uName(actor, true)} moved to Rank ${actor.rank}.` : `👣 ${actor.zh_name} 调整了站位（第 ${actor.rank} 位）。`);
      }
    } else if (decision.action === 'flee') {
      const hasBoss = state.enemies.some((e) => !e.dead && !e.isCorpse && e.tier === 'boss');
      const fleeChance = typeof decision.fleeChance === 'number' ? decision.fleeChance : (hasBoss ? 0.55 : 0.72);
      if (state.rng() < fleeChance) {
        state.status = 'fled';
        logEvent(state, _isCombatEn(state) ? `🏃 ${_uName(actor, true)} led the party to retreat safely!` : `🏃 ${actor.zh_name} 带领小队成功逃离战斗！`);
        return { done: true, actor, decision, fled: true, state };
      }
      state.round += 1;
      logEvent(state, _isCombatEn(state) ? `🚫 ${_uName(actor, true)} failed to retreat! Turn consumed (Round ${state.round}).` : `🚫 ${actor.zh_name} 逃跑失败！消耗当前回合（第 ${state.round} 回合）。`);
      return { done: false, actor, decision, fleeFailed: true, state };
    } else if (decision.skill) {
      const execRes = executeSkill(state, actor, decision.skill, decision.targetUid || null, false, false);
      if (!execRes || !execRes.ok) {
        decision = { action: 'pass', noTarget: true };
        logEvent(state, _isCombatEn(state) ? `⏸️ ${_uName(actor, true)} had no valid target and skipped their turn.` : `⏸️ ${actor.zh_name} 无合法目标，自动跳过本回合。`);
      } else {
        turnHits = Array.isArray(execRes.hits) ? execRes.hits : [];
        turnHitMap = (execRes.hitMap && typeof execRes.hitMap === 'object') ? execRes.hitMap : {};
      }
    }

    if (actor && actor.side === 'enemy' && !actor.dead && !actor.isCorpse && state.status === 'ongoing') {
      const _hasMoreActs = Array.isArray(state.turnQueue) && state.turnQueue.some((tk) => tk && tk.uid === actor.uid);
      if (_hasMoreActs) assignEnemyIntent(state, actor);
    }
    checkVictoryOrDefeat(state);
    return { done: state.status !== 'ongoing', actor, decision, hits: turnHits, hitMap: turnHitMap, state };
  }

  function simulateBattle(state, maxRounds) {
    const cap = maxRounds || 60;
    let safety = 0;
    while (state.status === 'ongoing' && state.round <= cap && safety < 2000) {
      stepNextTurn(state);
      safety++;
    }
    return {
      status: state.status,
      rounds: state.round,
      turnsExecuted: safety,
      torchEnd: state.torch,
      heroesAlive: state.heroes.filter((h) => !h.dead).length,
      enemiesAlive: state.enemies.filter((e) => !e.dead && !e.isCorpse).length,
      stats: state.stats,
    };
  }

  function summarizeCombatPerformance(state, opts) {
    if (!state || typeof state !== 'object') return null;
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const heroes = Array.isArray(state.heroes) ? state.heroes.filter(Boolean) : [];
    const enemies = Array.isArray(state.enemies) ? state.enemies.filter(Boolean) : [];
    const st = (state.stats && typeof state.stats === 'object') ? state.stats : {};
    const safeFin = (v, fb, lo, hi) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return fb;
      let out = n;
      if (typeof lo === 'number' && out < lo) out = lo;
      if (typeof hi === 'number' && out > hi) out = hi;
      return out;
    };
    const rounds = Math.floor(safeFin(state.round, 1, 1, 9999));
    const heroesAlive = heroes.filter(h => !h.dead && h.alive !== false).length;
    const enemiesDefeated = enemies.filter(e => e.dead || e.isCorpse || e.alive === false).length;

    let hpPctSum = 0, peakStress = 0, mvp = null, mvpScore = -Infinity;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const alive = !h.dead && h.alive !== false;
      const mhp = safeFin(h.maxHp || (h.stats && h.stats.maxHp), 1, 1, 999999);
      const hp = alive ? safeFin(h.hp, 0, 0, mhp) : 0;
      const hpPct = Math.round((hp / mhp) * 100);
      const stress = safeFin(h.stress, 0, 0, 200);
      hpPctSum += hpPct;
      if (stress > peakStress) peakStress = Math.round(stress);
      const score = (alive ? 100 : 0) + hpPct - Math.round(stress * 0.4) + (h.virtue ? 35 : 0) - (h.affliction ? 25 : 0);
      if (score > mvpScore) {
        mvpScore = score;
        mvp = {
          id: h.id || h.uid || null,
          name: String(h.zh_name || h.name || h.id || '英雄'),
          hpPct,
          stress: Math.round(stress),
          alive
        };
      }
    }
    const avgHpPct = heroes.length ? Math.round(hpPctSum / heroes.length) : 0;
    const dmgDealt = Math.round(safeFin(st.heroDmgDealt != null ? st.heroDmgDealt : st.dmgDealt, 0, 0, 1e9));
    const dmgTaken = Math.round(safeFin(st.heroDmgTaken != null ? st.heroDmgTaken : st.dmgTaken, 0, 0, 1e9));
    const reactions = Math.round(safeFin(st.reactionsTriggered != null ? st.reactionsTriggered : st.reactions, 0, 0, 1e6));
    const crits = Math.round(safeFin(st.heroCrits != null ? st.heroCrits : st.crits, 0, 0, 1e6));

    let grade = 'C';
    if (state.status === 'victory') {
      if (heroesAlive === heroes.length && rounds <= 5 && peakStress < 100 && avgHpPct >= 55) grade = 'S';
      else if (heroesAlive === heroes.length) grade = 'A';
      else grade = 'B';
    } else if (state.status === 'ongoing' && heroesAlive === heroes.length && avgHpPct >= 50) {
      grade = 'A';
    }

    const mvpName = mvp ? mvp.name : '-';
    const summaryZh = `🏅 战报评级 ${grade} · ${rounds} 回合 · 存活 ${heroesAlive}/${heroes.length} · 均血 ${avgHpPct}% · 反应 ${reactions} 次 · MVP：${mvpName}`;
    const summaryEn = `🏅 Battle Grade ${grade} · ${rounds}R · Alive ${heroesAlive}/${heroes.length} · Avg HP ${avgHpPct}% · Reactions ${reactions} · MVP: ${mvpName}`;
    return {
      status: state.status || 'ongoing',
      grade,
      rounds,
      heroesAlive,
      heroesTotal: heroes.length,
      enemiesDefeated,
      avgHpPct,
      peakStress,
      dmgDealt,
      dmgTaken,
      reactions,
      crits,
      mvp,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function sanitizeCombatRewards(rawRewards, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const r = (rawRewards && typeof rawRewards === 'object') ? rawRewards : {};
    const clampInt = (v, maxV) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(maxV, Math.round(n))) : 0;
    };
    const FORBID = new Set(['__proto__', 'constructor', 'prototype']);
    const gold = clampInt(r.gold, 1000000);
    const ore = clampInt(r.ore != null ? r.ore : r.forgeOre, 10000);
    const heirlooms = clampInt(r.heirlooms, 10000);
    const xp = clampInt(r.xp, 100000);
    const rawDrops = Array.isArray(r.drops) ? r.drops : (Array.isArray(r.items) ? r.items : []);
    const seen = Object.create(null);
    const drops = [];
    for (let i = 0; i < rawDrops.length && drops.length < 16; i++) {
      const d = rawDrops[i];
      if (typeof d === 'string') {
        const s = d.trim();
        if (!s || FORBID.has(s) || seen[s]) continue;
        seen[s] = true;
        drops.push(s);
      } else if (d && typeof d === 'object' && !Array.isArray(d)) {
        const key = String(d.uid || d.id || '').trim();
        if (!key || FORBID.has(key) || seen[key]) continue;
        seen[key] = true;
        drops.push(d);
      }
    }
    const summaryZh = `🎁 战利品结算：+${gold}G · +${ore}矿 · +${heirlooms}传家宝 · +${xp}XP` + (drops.length ? ` · 掉落 ${drops.length} 件` : '');
    const summaryEn = `🎁 Combat Loot: +${gold}G · +${ore} Ore · +${heirlooms} Heirlooms · +${xp} XP` + (drops.length ? ` · ${drops.length} drop(s)` : '');
    return {
      gold,
      ore,
      heirlooms,
      xp,
      drops,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeBattleMvpAndHighlights(battleStats, partyUnits, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const stats = (battleStats && typeof battleStats === 'object') ? battleStats : {};
    const perUnit = (stats.byHero && typeof stats.byHero === 'object') ? stats.byHero : stats;
    const party = Array.isArray(partyUnits) ? partyUnits : [];
    const safeNum = (v) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.min(999999, Math.round(n)) : 0;
    };
    const breakdown = [];
    for (let i = 0; i < party.length; i++) {
      const h = party[i];
      if (!h || typeof h !== 'object') continue;
      const key = String(h.uid || h.id || ('hero_' + i));
      const rec = (Object.prototype.hasOwnProperty.call(perUnit, key) && perUnit[key] && typeof perUnit[key] === 'object')
        ? perUnit[key]
        : (h.battleStats && typeof h.battleStats === 'object' ? h.battleStats : {});
      const dmg = safeNum(rec.dmgDealt != null ? rec.dmgDealt : rec.dmg);
      const heal = safeNum(rec.healingDone != null ? rec.healingDone : rec.heal);
      const stressHeal = safeNum(rec.stressHealed != null ? rec.stressHealed : rec.stressHeal);
      const reactions = safeNum(rec.reactions);
      const crits = safeNum(rec.crits);
      const ddSaves = safeNum(rec.deathsDoorSaves != null ? rec.deathsDoorSaves : rec.ddSaves);
      const score = Math.round(dmg * 1.0 + heal * 1.35 + stressHeal * 2.2 + reactions * 45 + crits * 18 + ddSaves * 60);
      let roleZh = '主力输出', roleEn = 'Damage Carry';
      if (ddSaves >= 1 && score > 0 && ddSaves * 60 >= dmg * 0.4) { roleZh = '死门不屈'; roleEn = 'Unbreakable'; }
      else if (reactions >= 2 && reactions * 45 >= dmg * 0.45) { roleZh = '反应引爆者'; roleEn = 'Reaction Catalyst'; }
      else if (heal + stressHeal * 1.5 > dmg) { roleZh = '团队支柱'; roleEn = 'Squad Anchor'; }
      breakdown.push({
        uid: key,
        name: String(h.zh_name || h.name || h.id || key),
        dmg,
        heal,
        stressHeal,
        reactions,
        crits,
        ddSaves,
        score,
        titleZh: roleZh,
        titleEn: roleEn
      });
    }
    breakdown.sort((a, b) => b.score - a.score);
    const mvp = breakdown.length ? breakdown[0] : null;
    const summaryZh = mvp
      ? `🏆 本场 MVP：${mvp.name}【${mvp.titleZh}】（输出 ${mvp.dmg} · 治疗 ${mvp.heal} · 反应 ${mvp.reactions}）`
      : '🏆 本场暂无 MVP 记录';
    const summaryEn = mvp
      ? `🏆 Battle MVP: ${mvp.name} [${mvp.titleEn}] (DMG ${mvp.dmg} · Heal ${mvp.heal} · Rx ${mvp.reactions})`
      : '🏆 No Battle MVP recorded';
    return {
      mvpUid: mvp ? mvp.uid : null,
      mvpName: mvp ? mvp.name : '',
      titleZh: mvp ? mvp.titleZh : '',
      titleEn: mvp ? mvp.titleEn : '',
      breakdown,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function evaluateBossEncounterPacing(combatState, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const st = (combatState && typeof combatState === 'object') ? combatState : {};
    const enemies = Array.isArray(st.enemies) ? st.enemies : [];
    const heroes = Array.isArray(st.heroes) ? st.heroes : [];
    const round = Number.isFinite(Number(st.round)) ? Math.max(1, Math.floor(Number(st.round))) : 1;
    const boss = enemies.find(e => e && !e.dead && (e.tier === 'boss' || e.isBoss));
    if (!boss) {
      return {
        hasBoss: false,
        phase: 'none',
        bossHpPct: 0,
        round,
        deathsDoorCount: 0,
        summaryZh: '⚔️ 当前为常规遭遇战',
        summaryEn: '⚔️ Standard Encounter',
        summaryText: isEn ? '⚔️ Standard Encounter' : '⚔️ 当前为常规遭遇战'
      };
    }
    const maxHp = Math.max(1, Number.isFinite(Number(boss.maxHp)) ? Number(boss.maxHp) : 100);
    const hp = Math.max(0, Math.min(maxHp, Number.isFinite(Number(boss.hp)) ? Number(boss.hp) : maxHp));
    const bossHpPct = Math.round((hp / maxHp) * 100);
    const ddCount = heroes.filter(h => h && !h.dead && (h.hp <= 0 || h.atDeathsDoor)).length;
    const inPhase2 = !!(boss.phase2Triggered || boss.phase >= 2 || bossHpPct <= 50);
    let phase = 'steady';
    let summaryZh = `👑 首领战 R${round}（Boss ${bossHpPct}%HP）：稳健推进，铺垫元素反应`;
    let summaryEn = `👑 Boss Fight R${round} (${bossHpPct}% HP): Steady pace, build elemental reactions`;
    if (ddCount > 0) {
      phase = 'crisis';
      summaryZh = `☠️ 死门危机（${ddCount} 名英雄濒死 · Boss ${bossHpPct}%HP）：优先 1 点急救抬血！`;
      summaryEn = `☠️ Death's Door Crisis (${ddCount} hero at 0 HP · Boss ${bossHpPct}% HP): Heal immediately!`;
    } else if (inPhase2) {
      phase = 'phase2_fury';
      summaryZh = `🔥 二阶段狂暴（R${round} · Boss ${bossHpPct}%HP）：全力爆发收割并留意蓄力打断`;
      summaryEn = `🔥 Phase 2 Fury (R${round} · Boss ${bossHpPct}% HP): Burn down & interrupt telegraphs`;
    } else if (bossHpPct <= 60) {
      phase = 'pre_transition';
      summaryZh = `⚠️ 即将转阶段（Boss ${bossHpPct}%HP）：预留眩晕/守护技能应对 50% 狂暴`;
      summaryEn = `⚠️ Approaching Phase 2 (Boss ${bossHpPct}% HP): Hold Stun/Guard for 50% transition`;
    }
    return {
      hasBoss: true,
      bossName: String(boss.zh_name || boss.name || boss.id || 'Boss'),
      phase,
      inPhase2,
      bossHpPct,
      round,
      deathsDoorCount: ddCount,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function diagnoseBattleOutcome(state, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    if (!state || typeof state !== 'object') {
      return { ok: false, grade: 'C', rootCauses: [], recommendations: [], summaryText: '' };
    }
    const heroes = Array.isArray(state.heroes) ? state.heroes.filter(Boolean) : [];
    const st = (state.stats && typeof state.stats === 'object') ? state.stats : {};
    const rounds = Number.isFinite(Number(state.round)) ? Math.max(1, Math.round(Number(state.round))) : 1;
    const torch = Number.isFinite(Number(state.torch)) ? Math.max(0, Math.min(100, Number(state.torch))) : 75;
    const deadCnt = heroes.filter(h => h.dead).length;
    const afflictCnt = heroes.filter(h => h.resolveState && h.resolveState.type === 'affliction').length;
    const avgHpPct = heroes.length
      ? Math.round(heroes.reduce((acc, h) => acc + ((h.maxHp > 0 && Number.isFinite(h.hp)) ? (Math.max(0, h.hp) / h.maxHp) * 100 : 0), 0) / heroes.length)
      : 0;
    const rxCnt = Number.isFinite(Number(st.reactions || st.reactionsTriggered)) ? Number(st.reactions || st.reactionsTriggered) : 0;

    const rootCauses = [];
    const recommendations = [];
    if (deadCnt > 0) {
      rootCauses.push(isEn ? `${deadCnt} hero(es) fell in battle` : `战损 ${deadCnt} 名英雄`);
      recommendations.push(isEn ? 'Bring a Guard/Tank or prioritize healing before Death\'s Door' : '建议补充嘲讽/护卫前排，或在濒死门前提前群疗');
    }
    if (afflictCnt > 0) {
      rootCauses.push(isEn ? `${afflictCnt} hero(es) suffered Affliction` : `${afflictCnt} 名英雄陷入折磨状态`);
      recommendations.push(isEn ? 'Focus backline stress dealers first or equip stress-resist relics' : '优先集火后排施压怪，并携带减压技能或抗压饰品');
    }
    if (torch < 30) {
      rootCauses.push(isEn ? `Low torch (${torch}) amplified enemy crit & stress` : `火把过低（${torch}）放大了敌方暴击与压力`);
      recommendations.push(isEn ? 'Carry >=6 Torches or run low-light specialist builds (GLM Fox / Dark Omen)' : '补足火把至 6+，或改用暗光特化流派');
    }
    if (rounds >= 9 && rxCnt === 0) {
      rootCauses.push(isEn ? `Prolonged fight (${rounds}R) with 0 Elemental Reactions` : `战斗拖长至 ${rounds} 回合且未触发元素反应`);
      recommendations.push(isEn ? 'Pair complementary element skills to trigger 2x/3x burst reactions' : '编队搭配互补元素技能，触发 2/3 元素反应提速击杀');
    }

    let grade = 'S';
    if (state.status === 'defeat' || deadCnt >= 2) grade = 'D';
    else if (deadCnt === 1 || afflictCnt >= 2 || avgHpPct < 35) grade = 'C';
    else if (afflictCnt === 1 || avgHpPct < 60 || rounds >= 9) grade = 'B';
    else if (avgHpPct < 80 || rounds >= 6) grade = 'A';

    const summaryText = recommendations.length
      ? (isEn ? `📊 Battle Grade ${grade} (${rounds}R, avg HP ${avgHpPct}%): ${recommendations[0]}` : `📊 战局评级 ${grade}（${rounds}回合 · 均血 ${avgHpPct}%）：${recommendations[0]}`)
      : (isEn ? `🏆 Clean Victory Grade ${grade} (${rounds}R, avg HP ${avgHpPct}%, ${rxCnt} reactions)` : `🏆 完美压制评级 ${grade}（${rounds}回合 · 均血 ${avgHpPct}% · ${rxCnt} 次反应）`);
    return { ok: true, grade, rounds, avgHpPct, deadCnt, afflictCnt, reactions: rxCnt, rootCauses, recommendations, summaryText };
  }


  function computePartyElementCoverageMatrix(party, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const list = Array.isArray(party) ? party.filter(Boolean) : [];
    const elemSet = Object.create(null);
    const elemSources = Object.create(null);
    const addElem = (rawEl, heroName) => {
      const ek = normalizeElem(rawEl);
      if (!ek) return;
      elemSet[ek] = true;
      if (!elemSources[ek]) elemSources[ek] = [];
      if (heroName && elemSources[ek].indexOf(heroName) === -1) elemSources[ek].push(heroName);
    };

    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (!h || h.dead) continue;
      const hName = String(h.zh_name || h.name || h.id || ('英雄' + (i + 1)));
      const skills = Array.isArray(h.skills) ? h.skills : [];
      for (let si = 0; si < skills.length; si++) {
        const sk = skills[si];
        if (!sk) continue;
        if (sk.element) addElem(sk.element, hName);
        if (sk.elem) addElem(sk.elem, hName);
        if (Array.isArray(sk.elements)) sk.elements.forEach((e) => addElem(e, hName));
        if (Array.isArray(sk.effects)) {
          for (let ei = 0; ei < sk.effects.length; ei++) {
            const ef = sk.effects[ei];
            if (ef && ef.type) addElem(ef.type, hName);
          }
        }
      }
      if (h.eqBonus && Array.isArray(h.eqBonus.onHitElems)) {
        h.eqBonus.onHitElems.forEach((e) => addElem(e, hName));
      }
    }

    const activeElements = Object.keys(elemSet);
    const allRx = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    const reachableDual = [];
    const reachableTriple = [];
    let bestBridge = null;

    for (let ri = 0; ri < allRx.length; ri++) {
      const rx = allRx[ri];
      if (!rx || !Array.isArray(rx.req) || rx.req.length < 2) continue;
      const missing = rx.req.filter((k) => !elemSet[k]);
      if (missing.length === 0) {
        const rec = { id: rx.id, name: rx.name, req: rx.req.slice(), mult: Number(rx.mult || 1), kind: rx.kind || '' };
        if (rx.req.length === 2) reachableDual.push(rec);
        else if (rx.req.length === 3) reachableTriple.push(rec);
      } else if (rx.req.length === 3 && missing.length === 1) {
        if (!bestBridge || Number(rx.mult || 0) > bestBridge.mult) {
          bestBridge = { id: rx.id, name: rx.name, req: rx.req.slice(), missingElement: missing[0], mult: Number(rx.mult || 1) };
        }
      }
    }
    reachableDual.sort((a, b) => b.mult - a.mult);
    reachableTriple.sort((a, b) => b.mult - a.mult);

    const bestOpener = reachableTriple.length ? reachableTriple[0] : (reachableDual.length ? reachableDual[0] : null);
    const elemMap = (global && global.DD_ELEMENTS) || {};
    const fmtEl = (k) => (elemMap[k] ? ((elemMap[k].icon || '') + (isEn ? k : (elemMap[k].zh || k))) : k);
    const summaryText = bestOpener
      ? (isEn
          ? `⚗️ Party Elements (${activeElements.length}/8): ${reachableDual.length} Dual + ${reachableTriple.length} Triple · Best: ${bestOpener.name} (${bestOpener.mult.toFixed(2)}x)`
          : `⚗️ 小队覆盖 ${activeElements.length}/8 元素：可触发 ${reachableDual.length} 双 + ${reachableTriple.length} 三元素反应 · 最优起手「${bestOpener.name}」(${bestOpener.mult.toFixed(2)}×)`)
      : (isEn
          ? `⚗️ Party Elements (${activeElements.length}/8): No full reaction combo yet`
          : `⚗️ 小队覆盖 ${activeElements.length}/8 元素：暂未凑齐元素反应链${bestBridge ? `，补 ${fmtEl(bestBridge.missingElement)} 可解锁「${bestBridge.name}」` : ''}`);

    return {
      ok: true,
      activeElements,
      elemSources,
      reachableDualCount: reachableDual.length,
      reachableTripleCount: reachableTriple.length,
      reachableDual,
      reachableTriple,
      bestOpener,
      bestBridge,
      summaryText
    };
  }


  // H14-3: Forecast upcoming turn risks (imminent Boss telegraphs, Death's Door / 85+ stress heroes, primed enemies)
  function computeUpcomingTurnRiskForecast(state, opts) {
    const isEn = !!(opts && opts.forceEn) || !!(global && global.DDI18n && typeof global.DDI18n.getLang === 'function' && global.DDI18n.getLang() === 'en');
    const limit = Math.max(1, Math.min(8, Number((opts && opts.limit) || 4) || 4));
    const empty = {
      ok: true,
      riskLevel: 'low',
      upcoming: [],
      imminentTelegraphs: [],
      criticalHeroes: [],
      primedEnemies: [],
      summaryText: ''
    };
    if (!state || typeof state !== 'object') return empty;

    const heroes = Array.isArray(state.heroes) ? state.heroes.filter((u) => u && !u.dead) : [];
    const enemies = Array.isArray(state.enemies) ? state.enemies.filter((u) => u && !u.dead) : [];
    const byUid = Object.create(null);
    heroes.forEach((h) => { if (h.uid) byUid[h.uid] = h; });
    enemies.forEach((e) => { if (e.uid) byUid[e.uid] = e; });

    const queueUnits = [];
    if (Array.isArray(state.turnQueue) && state.turnQueue.length) {
      for (let i = 0; i < state.turnQueue.length && queueUnits.length < limit; i++) {
        const entry = state.turnQueue[i];
        const u = (typeof entry === 'string') ? byUid[entry] : (entry && entry.uid && byUid[entry.uid] ? byUid[entry.uid] : entry);
        if (u && !u.dead) queueUnits.push(u);
      }
    } else {
      const merged = heroes.concat(enemies).sort((a, b) => Number((b.stats && b.stats.spd) || b.spd || 0) - Number((a.stats && a.stats.spd) || a.spd || 0));
      for (let i = 0; i < merged.length && queueUnits.length < limit; i++) queueUnits.push(merged[i]);
    }

    const imminentTelegraphs = [];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const tg = e.bossTelegraph || e.telegraph || null;
      if (!tg) continue;
      const turnsLeft = Number(tg.turnsLeft != null ? tg.turnsLeft : (tg.countdown != null ? tg.countdown : 99));
      if (turnsLeft <= 0 || tg.imminent === true) {
        imminentTelegraphs.push({
          uid: e.uid || e.id || ('enemy_' + i),
          name: String(e.nameZh || e.name || 'Boss'),
          skillName: String(tg.nameZh || tg.name || tg.skillName || (isEn ? 'Charged Strike' : '蓄力重击')),
          turnsLeft: Math.max(0, turnsLeft)
        });
      }
    }

    const criticalHeroes = [];
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const hp = Number(h.hp || 0);
      const maxHp = Math.max(1, Number(h.maxHp || (h.stats && h.stats.maxHp) || 1));
      const stress = Number(h.stress || 0);
      const isDD = !!(h.deathsDoor || hp <= 0);
      const highStress = stress >= 85;
      const lowHp = (hp / maxHp) <= 0.25;
      if (isDD || highStress || lowHp) {
        criticalHeroes.push({
          uid: h.uid || h.id || ('hero_' + i),
          name: String(h.zh_name || h.nameZh || h.name || h.id || '英雄'),
          deathsDoor: isDD,
          stress,
          hpPct: Math.round((hp / maxHp) * 100),
          reason: isDD ? 'deaths_door' : (highStress ? 'high_stress' : 'low_hp')
        });
      }
    }

    const primedEnemies = [];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const elems = [];
      if (Array.isArray(e.elemStack)) {
        e.elemStack.forEach((s) => {
          const k = (typeof s === 'string') ? s : (s && s.elem);
          if (k && elems.indexOf(k) === -1) elems.push(k);
        });
      } else if (e.elems && typeof e.elems === 'object') {
        Object.keys(e.elems).forEach((k) => {
          if (Number(e.elems[k] || 0) > 0 && elems.indexOf(k) === -1) elems.push(k);
        });
      }
      if (elems.length > 0) {
        primedEnemies.push({
          uid: e.uid || e.id || ('enemy_' + i),
          name: String(e.nameZh || e.name || 'Enemy'),
          elements: elems
        });
      }
    }

    const upcoming = queueUnits.map((u, idx) => ({
      order: idx + 1,
      uid: u.uid || u.id || ('u_' + idx),
      side: u.side || (heroes.indexOf(u) >= 0 ? 'hero' : 'enemy'),
      name: String(u.nameZh || u.name || 'Unit'),
      imminentTelegraph: imminentTelegraphs.some((t) => t.uid === (u.uid || u.id)),
      critical: criticalHeroes.some((c) => c.uid === (u.uid || u.id))
    }));

    const hasSevereHero = criticalHeroes.some((c) => c.deathsDoor || c.stress >= 95);
    const riskLevel = (imminentTelegraphs.length > 0 || hasSevereHero)
      ? 'critical'
      : (criticalHeroes.length > 0 ? 'warning' : 'low');

    const segs = [];
    if (imminentTelegraphs.length) {
      const t0 = imminentTelegraphs[0];
      segs.push(isEn
        ? `⚠️ Imminent Boss: ${t0.name} (${t0.skillName})`
        : `⚠️ Boss即将释放「${t0.skillName}」(${t0.name})`);
    }
    if (criticalHeroes.length) {
      const c0 = criticalHeroes[0];
      const tag = c0.deathsDoor
        ? (isEn ? "Death's Door" : '濒死')
        : (c0.stress >= 85 ? (isEn ? `Stress ${c0.stress}` : `压力${c0.stress}`) : `HP ${c0.hpPct}%`);
      segs.push(isEn
        ? `🩸 At Risk: ${c0.name} (${tag})`
        : `🩸 危急：${c0.name}(${tag})`);
    }
    if (primedEnemies.length) {
      const p0 = primedEnemies[0];
      segs.push(isEn
        ? `⚡ Primed: ${p0.name} [${p0.elements.join('+')}]`
        : `⚡ 可引爆：${p0.name}[${p0.elements.join('+')}]`);
    }

    return {
      ok: true,
      riskLevel,
      upcoming,
      imminentTelegraphs,
      criticalHeroes,
      primedEnemies,
      summaryText: segs.join(' · ')
    };
  }

  function getHeroSignatureBadge(unit, state, isEn) {
    if (!unit || unit.side !== 'hero' || unit.dead) return null;
    const id = unit.id;
    if ((id === 'ds_whale' || id === 'gpt_dragon') && typeof DDB1ReworkWhaleDragon !== 'undefined' && typeof DDB1ReworkWhaleDragon.getReworkedHudBadge === 'function') {
      const _rwb = DDB1ReworkWhaleDragon.getReworkedHudBadge(state, unit);
      if (_rwb) {
        const _ic = id === 'ds_whale' ? '🌊' : (unit.stance === 'airborne' ? '🦅' : '☄️');
        const _short = String(_rwb.label || '').replace(/^[^\s]+\s+/, '');
        return { heroId: id, key: _rwb.key, value: _short, ready: _rwb.tone === 'ready' || _rwb.tone === 'alert', tone: _rwb.tone, icon: _ic, label: _short, desc: _rwb.label };
      }
    }
    if (id === 'ds_whale') {
      const pool = Math.max(0, Math.round(unit.tidePool || 0));
      const sh = Math.max(0, Math.round(unit.tempShield || 0));
      return {
        heroId: id, key: 'tidePool', value: pool, ready: pool >= 15, tone: pool >= 15 ? 'ready' : 'neutral',
        icon: '🌊',
        label: isEn ? `Tide ${pool}` : `蓄潮 ${pool}`,
        desc: isEn ? `Tide Pool ${pool}${sh > 0 ? ' · Shield ' + sh : ''}` : `蓄潮 ${pool}${sh > 0 ? ' · 盾 ' + sh : ''}（释放化全队护盾）`
      };
    }
    if (id === 'gpt_dragon') {
      const heat = clamp(Math.floor(unit.dragonHeat || 0), 0, 3);
      return {
        heroId: id, key: 'dragonHeat', value: heat, max: 3, ready: heat >= 3, tone: heat >= 3 ? 'alert' : (heat >= 2 ? 'warn' : 'neutral'),
        icon: '🔥',
        label: isEn ? (heat >= 3 ? 'OVERHEAT 3/3' : `Heat ${heat}/3`) : (heat >= 3 ? '过热 3/3' : `过热 ${heat}/3`),
        desc: isEn ? `Heat ${heat}/3 (+${heat * 8}% DMG / -${heat * 5}% PROT)` : `过热 ${heat}/3（伤+${heat * 8}% / 甲-${heat * 5}%）`
      };
    }
    if ((id === 'claude_flame' || id === 'grok_vamp') && typeof DDB1ReworkFlameVamp !== 'undefined' && typeof DDB1ReworkFlameVamp.getReworkedHudBadge === 'function') {
      const _rwfv = DDB1ReworkFlameVamp.getReworkedHudBadge(state, unit);
      if (_rwfv) {
        const _ic = id === 'claude_flame' ? ((state && (state.torch || 0) >= 60) ? '☀️' : '🕯️') : '🩸';
        const _short = String(_rwfv.label || '').replace(/^[^\s]+\s+/, '');
        return { heroId: id, key: _rwfv.key, value: _short, ready: _rwfv.tone === 'ready' || _rwfv.tone === 'alert', tone: _rwfv.tone, icon: _ic, label: _short, desc: _rwfv.label };
      }
    }
    if (id === 'claude_flame') {
      const vow = clamp(Math.floor(unit.sunlitVow || 0), 0, 3);
      const hi = state ? (state.torch || 0) >= 75 : false;
      return {
        heroId: id, key: 'sunlitVow', value: vow, max: 3, ready: hi, tone: hi ? 'ready' : 'warn',
        icon: hi ? '☀️' : '🕯️',
        label: isEn ? (hi ? `Flame ${vow}/3` : 'Dim') : (hi ? `圣焰 ${vow}/3` : '低光'),
        desc: isEn ? `Sunlit Flame ${vow}/3` : `圣焰 ${vow}/3（${hi ? '高光激活' : '低光可暖炉提灯照'}）`
      };
    }
    if (id === 'gemini_cat' && typeof DDB2PrimitivesCatWenxin !== 'undefined' && typeof DDB2PrimitivesCatWenxin.getStanceHudBadge === 'function') {
      const _rwcw = DDB2PrimitivesCatWenxin.getStanceHudBadge(state, unit);
      if (_rwcw) {
        const _ic = id === 'gemini_cat' ? (unit.stance === 'night_lunar' ? '🌙' : '☀️') : (unit.stance === 'shattered_porcelain' ? '💥' : '🏺');
        const _short = String(_rwcw.label || '').replace(/^[^\s]+\s+/, '');
        return { heroId: id, key: _rwcw.key, value: _short, ready: _rwcw.tone === 'ready' || _rwcw.tone === 'alert', tone: _rwcw.tone, icon: _ic, label: _short, desc: _rwcw.label };
      }
    }
    if (id === 'gemini_cat') {
      const ph = unit.twinPhase === 'night' ? 'night' : 'day';
      return {
        heroId: id, key: 'twinPhase', value: ph, ready: true, tone: ph === 'day' ? 'ready' : 'info',
        icon: ph === 'day' ? '☀️' : '🌙',
        label: isEn ? (ph === 'day' ? 'Day' : 'Night') : (ph === 'day' ? '白昼' : '黑夜'),
        desc: isEn ? (ph === 'day' ? 'Day: Pierce & Speed' : 'Night: Refract & Debuff') : (ph === 'day' ? '昼夜：白昼穿甲增速' : '昼夜：黑夜折射降闪')
      };
    }
    if (id === 'grok_vamp') {
      const ch = clamp(Math.floor(unit.bloodChalices || 0), 0, 3);
      return {
        heroId: id, key: 'bloodChalices', value: ch, max: 3, ready: ch >= 3, tone: ch >= 3 ? 'alert' : (ch >= 1 ? 'warn' : 'neutral'),
        icon: '🍷',
        label: isEn ? (ch >= 3 ? 'Cup 3/3 SAVE' : `Cup ${ch}/3`) : (ch >= 3 ? '血杯 3/3 免死' : `血杯 ${ch}/3`),
        desc: isEn ? `Blood Chalices ${ch}/3` : `血杯 ${ch}/3（满3杯免死门一次）`
      };
    }
    if (id === 'qwen_summon') {
      const sm = Array.isArray(unit.summons) ? unit.summons : [];
      const bees = sm.filter((s) => s && (s.kind === 'bee' || s.elem === 'shock')).length;
      const sents = sm.filter((s) => s && (s.kind === 'sentinel' || s.elem === 'burn')).length;
      const tot = sm.length;
      const dual = bees > 0 && sents > 0;
      return {
        heroId: id, key: 'summonEcology', value: tot, max: 4, ready: dual || tot >= 4, tone: dual ? 'alert' : (tot >= 2 ? 'ready' : 'neutral'),
        icon: '🐝',
        label: isEn ? `Bee${bees}·Sen${sents}` : `蜂${bees}·哨${sents}`,
        desc: isEn ? `Live Summons ${tot}/4 (Bees:${bees}, Sentinels:${sents}${dual ? ' · Dual-Elem Ready' : ''})` : `在场召唤 ${tot}/4（机蜂${bees} · 哨兵${sents}${dual ? ' · 双元素联动就绪' : ''}）`
      };
    }
    if (id === 'llama_alpaca') {
      const dotN = Array.isArray(unit.dots) ? unit.dots.filter((d) => d && d.dur > 0).length : 0;
      const stV = Math.round(unit.stress || 0);
      const readyRev = dotN > 0 || stV >= 40;
      return {
        heroId: id, key: 'pactBurden', value: dotN, max: 4, ready: readyRev, tone: (dotN > 0 || stV >= 50) ? 'alert' : (stV >= 40 ? 'warn' : 'neutral'),
        icon: '🦙',
        label: isEn ? `DoT${dotN}·S${stV}` : `厄${dotN}·压${stV}`,
        desc: isEn ? `Pact Burden: ${dotN} DoT / ${stV} Stress (lla_5 reverses all DoTs)` : `契约负载：自身 ${dotN} 层持续伤害 / 压力 ${stV}（厄运反噬可转嫁全持续伤害）`
      };
    }
    if (id === 'minimax_conch') {
      const isForte = unit.conchBeat === 'forte';
      return {
        heroId: id, key: 'conchBeat', value: isForte ? 1 : 0, max: 1, ready: isForte, tone: isForte ? 'alert' : 'info',
        icon: isForte ? '🎼' : '🎵',
        label: isEn ? (isForte ? 'Forte' : 'Harmony') : (isForte ? '强音拍' : '和弦拍'),
        desc: isEn ? `Double-Beat: ${isForte ? 'Forte (offense/riposte)' : 'Harmony (shield/cleanse)'}` : `双拍变奏：当前【${isForte ? '强音拍·破防反击爆发' : '和弦拍·护盾格挡安魂'}】，换技弹奏触发连携`
      };
    }
    if (id === 'kimi_moon') {
      const mkCnt = (state && Array.isArray(state.enemies)) ? state.enemies.filter((e) => e && !e.dead && !e.isCorpse && (e.marked || 0) > 0).length : 0;
      const chainOn = Boolean(unit.huntChainReady);
      return {
        heroId: id, key: 'huntChain', value: chainOn ? 1 : (mkCnt > 0 ? 1 : 0), max: 1, ready: chainOn || mkCnt > 0, tone: chainOn ? 'alert' : (mkCnt > 0 ? 'ready' : 'neutral'),
        icon: '🎯',
        label: isEn ? (chainOn ? 'Hunt Crit+15%' : `Marked ${mkCnt}`) : (chainOn ? '连杀追猎' : `已标 ${mkCnt}`),
        desc: isEn ? `Marked-Kill Chain (${chainOn ? 'Next Attack CRIT +15% Ready' : `${mkCnt} Marked Foes`})` : `月影追猎（${chainOn ? '下次攻击暴击+15%就绪' : `当前 ${mkCnt} 名标记目标，击杀清CD并顺延`}）`
      };
    }
    if (id === 'glm_fox') {
      const stT = Math.max(0, Math.floor(unit.stealth || 0));
      const darkOn = !!(state && (state.torch != null ? state.torch : 75) <= 35);
      return {
        heroId: id, key: 'darkStealth', value: stT, max: 2, ready: stT > 0 || darkOn, tone: stT > 0 ? 'alert' : (darkOn ? 'ready' : 'neutral'),
        icon: '🦊',
        label: isEn ? (stT > 0 ? `Stealth ${stT}T` : (darkOn ? 'Dark<=35' : 'Shadow')) : (stT > 0 ? `潜行 ${stT}T` : (darkOn ? '暗光<=35' : '暗影待机')),
        desc: isEn ? `Dark/Stealth (${stT > 0 ? 'Break-Stealth Crit+50%AP Ready' : (darkOn ? 'Dark Torch <=35 Active' : 'Lower Torch <=35 or Stealth')})` : `暗光潜行（${stT > 0 ? '破隐必暴+50%穿甲就绪' : (darkOn ? '低光<=35阈值已激活' : '压低火把<=35或入潜行')}）`
      };
    }
    if (id === 'mistral_baguette') {
      const edgeOn = Boolean(unit.stepEdgeReady);
      const stagOn = (unit._misStillTurns || 0) >= 2;
      return {
        heroId: id, key: 'stepEdge', value: edgeOn ? 1 : 0, max: 1, ready: edgeOn, tone: edgeOn ? 'alert' : (stagOn ? 'warn' : 'neutral'),
        icon: '🥖',
        label: isEn ? (edgeOn ? 'Step Edge' : (stagOn ? 'Stagnant' : 'Footwork')) : (edgeOn ? '步法锋芒' : (stagOn ? '滞步-8闪' : '剑舞待步')),
        desc: isEn ? `Step Edge (${edgeOn ? 'CRIT+12/DODGE+10 & mis_2 Pierce Ready' : (stagOn ? '2T Unmoved: DODGE -8' : 'Move Ranks to Ignite')})` : `步法锋芒（${edgeOn ? '暴+12%/闪+10 且 mis_2 穿甲前移就绪' : (stagOn ? '连续2回未换位：闪避-8' : '真实换位点亮锋芒')}）`
      };
    }
    if (id === 'mimo_jester') {
      const flCnt = (state && Array.isArray(state.enemies)) ? state.enemies.filter((e) => e && !e.dead && !e.isCorpse && ((e.charmed || 0) > 0 || (e.dazedFlaw || 0) > 0)).length : 0;
      return {
        heroId: id, key: 'dazedFlaw', value: Math.min(4, flCnt), max: 4, ready: flCnt >= 1, tone: flCnt >= 2 ? 'alert' : (flCnt >= 1 ? 'ready' : 'neutral'),
        icon: '🎭',
        label: isEn ? `Flawed ${flCnt}` : `失神破绽 ${flCnt}`,
        desc: isEn ? `Battlefield Dazed/Charmed: ${flCnt} (Finale scales live)` : `场上魅惑/失神破绽 ${flCnt} 名（终曲按实时破绽结算爆发）`
      };
    }
    return null;
  }


  function previewSkillImpact(state, actor, skill, target) {
    if (!actor || !skill || !target || target.dead || target.isCorpse) return null;
    const baseMin = Number(skill.dmgMin) || 0;
    const baseMax = Number(skill.dmgMax) || 0;
    if (baseMax <= 0) return null;

    const effs = Array.isArray(skill.effects) ? skill.effects : [];
    const eq = actor.eqBonus || {};
    const dmgPct = (getStat(actor, 'dmgPct', state) || 0)
      + ((actor.rank <= 2 && eq.frontDmgPct) ? Number(eq.frontDmgPct) : 0);
    let mul = Math.max(0.25, 1 + dmgPct / 100);
    if (actor.isDegraded) mul *= 0.88;
    if (state && state.torch != null && state.torch <= 25 && eq.lowLightDmg) {
      mul *= (1 + Number(eq.lowLightDmg) / 100);
    }
    if (target.marked > 0) {
      const mkEf = effs.find((e) => e && e.type === 'bonusVsMarked');
      const mkBonus = (mkEf ? Number(mkEf.val || 0.5) : 0) + Number(eq.bonusVsMarked || 0);
      if (mkBonus > 0) mul *= (1 + mkBonus);
    }
    if (target.tier === 'boss') {
      const bsEf = effs.find((e) => e && e.type === 'bonusVsBoss');
      if (bsEf) mul *= (1 + Number(bsEf.val || 0.25));
    }
    if (state && state.dailySeed && state.dailySeed.mutator) {
      const dmId = state.dailySeed.mutator.id;
      if (dmId === 'desperate_edge' && actor.side === 'hero' && actor.hp > 0 && actor.hp < (actor.maxHp || 1) * 0.5) {
        mul *= 1.28;
      } else if (dmId === 'aegis_bastion' && target.side === 'enemy' && target.tier === 'boss' && (target.shield || 0) > 0) {
        mul *= 0.85;
      }
    }

    const hasApEf = effs.some((e) => e && e.type === 'armorPierce');
    const rawAp = hasApEf ? 1 : (eq.armorPierce === true ? 0.35 : Number(eq.armorPierce || 0));
    const pierceRatio = clamp(rawAp, 0, 1);

    function calcFinal(raw) {
      let d = Math.max(1, Math.round(raw * mul));
      if (pierceRatio < 1) {
        const prot = (getStat(target, 'prot', state) || 0) * (1 - pierceRatio);
        d = Math.max(1, Math.round(d * (1 - prot / 100)));
      }
      if (target.side === 'enemy' && (target.platedStacks || 0) > 0 && pierceRatio < 0.35) {
        d = Math.max(1, Math.round(d * 0.60));
      }
      if ((target.vulnerable || 0) > 0) d = Math.max(1, Math.round(d * 1.25));
      if ((target.blockStacks || 0) > 0) d = Math.max(1, Math.round(d * 0.55));
      if ((target.dazedFlaw || 0) > 0) d = Math.max(1, Math.round(d * 1.20));
      return Math.max(1, d);
    }

    let minDmg = calcFinal(baseMin);
    let maxDmg = Math.max(minDmg, calcFinal(baseMax));

    // Check guaranteed elemental reaction preview (pure read-only)
    let reactionName = '';
    const skillElems = [];
    effs.forEach((e) => {
      if (e && (e.type === 'burn' || e.type === 'bleed' || e.type === 'blight' || e.type === 'shock' || e.type === 'freeze' || e.type === 'void')) {
        skillElems.push(e.type);
      }
    });
    if (skill.elem) skillElems.push(skill.elem);
    const existingElems = Array.isArray(target.elements) ? target.elements : [];
    const rxTable = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    if (skillElems.length && existingElems.length && rxTable.length) {
      for (let i = 0; i < skillElems.length && !reactionName; i++) {
        const se = skillElems[i];
        for (let j = 0; j < existingElems.length && !reactionName; j++) {
          const ee = existingElems[j];
          if (se === ee) continue;
          const hit = rxTable.find((r) => r && Array.isArray(r.pair) && ((r.pair[0] === se && r.pair[1] === ee) || (r.pair[0] === ee && r.pair[1] === se)));
          if (hit) {
            reactionName = hit.name || hit.zh || hit.id || '';
            const rxBonus = Math.max(3, Math.round((baseMin + baseMax) * 0.35));
            minDmg += rxBonus;
            maxDmg += Math.round(rxBonus * 1.25);
          }
        }
      }
    }

    let dotDmg = 0;
    effs.forEach((e) => {
      if (e && (e.type === 'bleed' || e.type === 'blight' || e.type === 'burn') && Number(e.dmg) > 0) {
        dotDmg += Math.round(Number(e.dmg));
      }
    });

    const curHp = Math.max(0, Number(target.hp) || 0);
    const curShield = Math.max(0, Number(target.shield) || 0);
    const shieldAbsorb = Math.min(curShield, minDmg);
    const hpLossMin = Math.max(0, minDmg - curShield);
    const hpLossMax = Math.max(0, maxDmg - curShield);
    const postHpMax = Math.max(0, curHp - hpLossMin);
    const postHpMin = Math.max(0, curHp - hpLossMax);

    return {
      minDmg,
      maxDmg,
      hpLossMin,
      hpLossMax,
      shieldAbsorb,
      dotDmg,
      reactionName,
      postHpMin,
      postHpMax,
      lethalGuaranteed: curHp > 0 && postHpMax <= 0,
      lethalPossible: curHp > 0 && postHpMin <= 0,
    };
  }

  const DDCombat = {
    DD_ENEMY_AFFIXES,
    createRng, createTestParty, generateRegionEncounter, createCombatState, computeTimeWeekEscalation,
    startNextRound, stepNextTurn, executeSkill, chooseEnemyAction, chooseHeroAutoAction,
    simulateBattle, getStat, getResist, getTorchBracket, unitOccupiedRanks,
    unitCoversAnyRank, moveUnitInSide, shuffleSide, applyElementAndCheckReaction,
    tagElement, resolveElementalReactions, diminishingStackFactor, computeFixedConsumption, applyHoT, applySoT, tickUnitHoTSoT, applyStress, clearDeathsDoorIfHealed, applyHeal, applyDamage, dispatchSetProcs, processTurnStart, pushUniqueMod, serializeCombatState, rehydrateCombatState,
    VIRTUES, AFFLICTIONS, ELEM_KEYS, BOSS_PHASE_TELEGRAPHS, getBossTelegraphsForRegion,
    TACTICAL_STATUS_META,
    summarizeCombatPerformance,
    sanitizeCombatRewards,
    computeBattleMvpAndHighlights,
    evaluateBossEncounterPacing,
    diagnoseBattleOutcome,
    computePartyElementCoverageMatrix,
    computeUpcomingTurnRiskForecast,
    getHeroSignatureBadge,
    previewSkillImpact,
    assignEnemyIntent,
    assignAllEnemyIntents,
    formatEnemyIntentText,
    damageEnemyBreakShield,
    checkSkillHitsEnemyWeakness,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DDCombat;
  if (global) global.DDCombat = DDCombat;
})(typeof window !== 'undefined' ? window : globalThis);
