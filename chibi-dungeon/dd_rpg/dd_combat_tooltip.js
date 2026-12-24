/* Overload Chibi-Dungeon — M12/W3-2 In-Combat Real Affix & Damage Formula Inspector
 * External zero-line mount for index.html. Zero backdrop-filter. Zero blocking modals.
 * Displays live computed damage/heal formula, rank/crit/acc, element combo hint,
 * and active Stage-1/Stage-2 branch doctrine + quirk/path affixes with full ZH/EN parity,
 * colorblind-safe prefixes, and keyboard focusin + 1-5 shortcut ergonomics.
 */
(function (global) {
  'use strict';
  function _isEnTip() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (typeof localStorage !== 'undefined') {
        var saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }
  function _unitName(u, fb) {
    if (!u) return fb || '';
    var en = _isEnTip();
    return String(en ? (u.en_name || u.en || u.name_en || u.zh_name || u.name || u.id || fb || '') : (u.zh_name || u.name || u.en_name || u.id || fb || ''));
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_COMBAT_TOOLTIP_LOADED__) return;
  window.__DD_COMBAT_TOOLTIP_LOADED__ = true;

  var SAVE_KEY = 'overload_dd_rpg_save_v1';

  var ELEM_LABELS_ZH = {
    burn: '🔥灼烧', fire: '🔥灼烧',
    freeze: '❄️冻结', ice: '❄️冻结',
    shock: '⚡感电', thunder: '⚡感电',
    poison: '☠️剧毒', blight: '☠️剧毒',
    bleed: '🩸流血',
    sunder: '🔨破甲',
    curse: '🔮衰变(诅咒)',
    void: '🌀虚空'
  };

  var ELEM_LABELS_EN = {
    burn: '🔥 Burn', fire: '🔥 Burn',
    freeze: '❄️ Freeze', ice: '❄️ Freeze',
    shock: '⚡ Shock', thunder: '⚡ Shock',
    poison: '☠️ Blight', blight: '☠️ Blight',
    bleed: '🩸 Bleed',
    sunder: '🔨 Sunder',
    curse: '🔮 Curse',
    void: '🌀 Void'
  };

  var _lastSkillId = null;

  function isEnglish() {
    try {
      if (global && global.G && typeof global.G.lang === 'string') {
        return global.G.lang === 'en';
      }
      if (global && (global.DD_LANG === 'en' || global.__DD_LANG__ === 'en')) return true;
      if (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('dd_lang') === 'en') return true;
      var ids = ['btnLangHamlet', 'btnLangEquip', 'btnLangStage'];
      for (var i = 0; i < ids.length; i++) {
        var btn = document.getElementById(ids[i]);
        if (btn && btn.textContent) {
          if (/(中文|中\s*$)/.test(btn.textContent.trim())) return true;
          if (/EN\s*$/i.test(btn.textContent.trim())) return false;
        }
      }
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.lang === 'string') return parsed.lang === 'en';
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function injectStyles() {
    if (document.getElementById('ddCombatTooltipStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddCombatTooltipStyle';
    style.textContent =
      '#ddFormulaStrip{display:none;margin:4px 0 2px;padding:6px 10px;border-radius:10px;' +
      'background:#151126;border:1px solid rgba(167,139,250,0.45);color:#e7e0ff;' +
      'font:500 11.5px/1.42 system-ui,-apple-system,sans-serif;box-sizing:border-box;max-width:100%;}' +
      '#ddFormulaStrip.visible{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;}' +
      '.dd-fm-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;' +
      'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);font-size:11px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}' +
      '.dd-fm-chip.dmg{border-color:rgba(250,204,21,0.45);color:#fde68a;font-weight:700;}' +
      '.dd-fm-chip.heal{border-color:rgba(74,222,128,0.45);color:#86efac;font-weight:700;}' +
      '.dd-fm-chip.branch{border-color:rgba(192,132,252,0.5);color:#e9d5ff;}' +
      '.dd-fm-chip.elem{border-color:rgba(56,189,248,0.45);color:#bae6fd;}' +
      '.dd-fm-chip.implicit{border-color:rgba(251,191,36,0.58);background:rgba(120,53,15,0.34);color:#fde68a;font-weight:700;}' +
      '#hudSkillRow [data-sk]:focus-visible{outline:2px solid #fde047;outline-offset:2px;}' +
      '.dd-unit.targetable{filter:drop-shadow(0 0 10px rgba(248,113,113,0.72));}' +
      '.dd-unit.ally-targetable{filter:drop-shadow(0 0 10px rgba(74,222,128,0.72));}' +
      '.dd-skill-btn.selected{box-shadow:0 0 0 2px #fde047,0 4px 12px rgba(250,204,21,0.38)!important;}';
    style.textContent += '.st-vfx-badge .st-emoji-ic{font-size:13px;line-height:1;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;}' +
    '#ddStatusHoverPop{position:fixed;z-index:10500;max-width:min(280px,calc(100vw - 16px));padding:8px 11px;border-radius:10px;background:#161028;border:1.5px solid rgba(250,204,21,0.72);color:#f8f5ff;font:600 12px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,0.78);pointer-events:auto;display:none;}#ddStatusHoverPop.visible{display:block;}#ddStatusHoverPop b{color:#fde047;font-size:12.5px;display:block;margin-bottom:3px;}#ddStatusHoverPop .dd-stp-desc{color:#e2dcf7;font-weight:500;font-size:11.5px;white-space:pre-line;}.st-vfx-badge,#unitDetailModal .detail-pill{cursor:help;}' +
    '#ddStatusHoverPop.visible{opacity:1;transform:translateY(0);}' +
    '#ddStatusHoverPop .dd-stp-desc{color:#d8ccf0;font-size:11px;margin-top:2px;}';
    style.textContent += '@keyframes ddTelePulse{0%,100%{filter:drop-shadow(0 0 8px rgba(245,158,11,0.55))}50%{filter:drop-shadow(0 0 16px rgba(239,68,68,0.92))}}' +
      '.dd-unit[data-telegraph="1"],.dd-unit.act-telegraph,.dd-unit.act-boss-phase2{animation:ddTelePulse 1.05s ease-in-out infinite;}' +
      '.dd-fm-chip.dd-telegraph-counter-chip{border-color:rgba(248,113,113,0.72);background:rgba(127,29,29,0.55);color:#fecaca;font-weight:700;}' +
      '@media (prefers-reduced-motion:reduce){.dd-unit[data-telegraph="1"],.dd-unit.act-telegraph,.dd-unit.act-boss-phase2{animation:none!important;}}';
    document.head.appendChild(style);
  }

  function _getLiveCombatState() {
    var g = global && global.G;
    if (g) {
      if (g.combat && typeof g.combat === 'object') return g.combat;
      if (g.exp && g.exp.activeCombat && typeof g.exp.activeCombat === 'object') return g.exp.activeCombat;
    }
    try {
      var raw = (typeof localStorage !== 'undefined' && localStorage.getItem) ? localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var save = JSON.parse(raw);
        if (save && save.exp && save.exp.activeCombat) return save.exp.activeCombat;
      }
    } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    return null;
  }

  function findActiveHeroAndSkill(skillId) {
    try {
      var liveCs = _getLiveCombatState();
      var liveHeroes = (liveCs && Array.isArray(liveCs.heroes)) ? liveCs.heroes : ((global && global.G && Array.isArray(global.G.roster)) ? global.G.roster : null);
      if (liveHeroes) {
        for (var li = 0; li < liveHeroes.length; li++) {
          var lh = liveHeroes[li];
          var lskills = (lh && Array.isArray(lh.skills)) ? lh.skills : [];
          for (var lj = 0; lj < lskills.length; lj++) {
            if (lskills[lj] && lskills[lj].id === skillId) return { hero: lh, skill: lskills[lj] };
          }
        }
      }
      var raw = (typeof localStorage !== 'undefined' && localStorage.getItem) ? localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var save = JSON.parse(raw);
        var roster = (save && Array.isArray(save.roster)) ? save.roster : [];
        var activeList = (save && save.exp && save.exp.activeCombat && Array.isArray(save.exp.activeCombat.heroes))
          ? save.exp.activeCombat.heroes
          : roster;
        for (var i = 0; i < activeList.length; i++) {
          var h = activeList[i];
          var skills = (h && Array.isArray(h.skills)) ? h.skills : [];
          for (var j = 0; j < skills.length; j++) {
            if (skills[j] && skills[j].id === skillId) {
              return { hero: h, skill: skills[j] };
            }
          }
        }
      }
      var db = global.DD_HEROES || [];
      for (var k = 0; k < db.length; k++) {
        var dh = db[k];
        var dsk = (dh && Array.isArray(dh.skills)) ? dh.skills : [];
        for (var m = 0; m < dsk.length; m++) {
          if (dsk[m] && dsk[m].id === skillId) return { hero: dh, skill: dsk[m] };
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return null;
  }


  var ELEM_CANON = {
    burn: 'burn', fire: 'burn',
    freeze: 'freeze', ice: 'freeze',
    shock: 'shock', thunder: 'shock',
    poison: 'poison', blight: 'poison',
    bleed: 'bleed',
    sunder: 'sunder', armor_break: 'sunder',
    curse: 'curse',
    void: 'void'
  };

  function _extractSkillCanonElems(skill) {
    var out = [];
    if (!skill || typeof skill !== 'object') return out;
    var push = function (raw) {
      if (typeof raw !== 'string' || !raw) return;
      var k = raw.toLowerCase();
      var c = Object.prototype.hasOwnProperty.call(ELEM_CANON, k) ? ELEM_CANON[k] : null;
      if (c && out.indexOf(c) === -1) out.push(c);
    };
    push(skill.element);
    push(skill.elem);
    if (Array.isArray(skill.effects)) {
      for (var i = 0; i < skill.effects.length; i++) {
        var ef = skill.effects[i];
        if (ef && typeof ef === 'object') { push(ef.type); push(ef.elem); push(ef.element); }
      }
    }
    return out;
  }

  function resolveSkillReactionPreview(skill, enemies, forceEn) {
    var skElems = _extractSkillCanonElems(skill);
    if (!skElems.length) return null;
    var rxList = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    if (!rxList.length) return null;
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var foeList = Array.isArray(enemies) ? enemies : (
      (global.G && global.G.expedition && global.G.expedition.combat && Array.isArray(global.G.expedition.combat.enemies))
        ? global.G.expedition.combat.enemies
        : []
    );
    var best = null;
    for (var i = 0; i < foeList.length; i++) {
      var foe = foeList[i];
      if (!foe || foe.dead || (typeof foe.hp === 'number' && foe.hp <= 0)) continue;
      if (Array.isArray(foe.elemOrder) && foe.elemOrder.length && global && typeof global.resolveOrderedReaction === 'function') {
        var ord = foe.elemOrder.slice();
        for (var se = 0; se < skElems.length; se++) {
          if (ord.indexOf(skElems[se]) === -1) ord.push(skElems[se]);
        }
        var ordMatch = global.resolveOrderedReaction(ord);
        if (ordMatch && (!best || ordMatch.req.length > best.req.length || (ordMatch.req.length === best.req.length && (ordMatch.mult || 0) > (best.mult || 0)))) {
          best = ordMatch;
          continue;
        }
      }
      var marks = Object.create(null);
      for (var se2 = 0; se2 < skElems.length; se2++) marks[skElems[se2]] = true;
      var _lookupCanon = function (rawKey) {
        if (!rawKey) return null;
        var lk = String(rawKey).toLowerCase();
        return Object.prototype.hasOwnProperty.call(ELEM_CANON, lk) ? ELEM_CANON[lk] : null;
      };
      var addFrom = function (src) {
        if (!src) return;
        if (Array.isArray(src)) {
          for (var k = 0; k < src.length; k++) {
            var item = src[k];
            if (item && typeof item === 'object' && typeof item.dur === 'number' && item.dur <= 0) continue;
            var key = typeof item === 'string' ? item : (item && (item.id || item.type || item.elem));
            var c = _lookupCanon(key);
            if (c) marks[c] = true;
          }
        } else if (typeof src === 'object') {
          var ks = Object.keys(src);
          for (var j = 0; j < ks.length; j++) {
            var v = src[ks[j]];
            if (v && (v === true || v > 0 || (typeof v === 'object' && (v.turns > 0 || v.stacks > 0 || v.dur > 0)))) {
              var c2 = _lookupCanon(ks[j]);
              if (c2) marks[c2] = true;
            }
          }
        }
      };
      addFrom(foe.statuses);
      addFrom(foe.elements);
      addFrom(foe.elemStacks);
      addFrom(foe.dots);
      addFrom(foe.marks);
      if (Object.keys(marks).length < 2) continue;

      for (var r = 0; r < rxList.length; r++) {
        var rx = rxList[r];
        if (!rx || !Array.isArray(rx.req) || !skElems.some(function (el) { return rx.req.indexOf(el) !== -1; })) continue;
        var ok = true;
        for (var q = 0; q < rx.req.length; q++) {
          if (!marks[rx.req[q]]) { ok = false; break; }
        }
        if (!ok) continue;
        // Triple-over-dual priority, then highest multiplier
        if (!best || rx.req.length > best.req.length || (rx.req.length === best.req.length && (rx.mult || 0) > (best.mult || 0))) {
          best = rx;
        }
      }
    }
    if (!best) return null;
    var isTriple = best.req.length === 3;
    var multTxt = Number(best.mult || 1).toFixed(2) + '×';
    return {
      id: best.id,
      name: best.name,
      nameEn: best.en || best.nameEn || best.name,
      tier: isTriple ? 'triple' : 'dual',
      mult: best.mult,
      req: best.req.slice(),
      text: en
        ? ('⚗️ [' + (isTriple ? 'TRIPLE RX' : 'RX READY') + '] ' + (best.en || best.nameEn || best.name) + ' (' + multTxt + ')')
        : ('⚗️ [' + (isTriple ? '三元素终极预告' : '可引爆反应') + '] ' + best.name + '（' + multTxt + '）')
    };
  }

  function computeSkillFormula(hero, sk, forceEn) {
    if (!sk || typeof sk !== 'object') return [];
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var fin = function (v, dft, lo, hi) {
      var n = Number(v);
      if (!Number.isFinite(n)) return dft;
      if (lo != null && n < lo) n = lo;
      if (hi != null && n > hi) n = hi;
      return n;
    };
    var skillLv = Math.max(1, Math.floor(fin(hero && hero.skillLv, 1, 1, 99)));
    var lvDmgPct = (skillLv - 1) * 10;
    var lvAccAdd = (skillLv - 1) * 3;

    var prog = (global.DDSystems && global.DDSystems.computeHeroProgressionMods)
      ? global.DDSystems.computeHeroProgressionMods(hero)
      : {};
    var evoKit = (global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit)
      ? global.DDSkillEvolution.resolveHeroKit(hero)
      : null;
    var evoMods = (evoKit && evoKit.passive && evoKit.passive.mods) ? evoKit.passive.mods : {};

    var totalDmgPct = lvDmgPct + fin(prog.dmgPct, 0, -90, 500) + fin(evoMods.dmgPct, 0, -90, 500);
    var _liveCombat = (global.G && global.G.expedition && global.G.expedition.combat) ? global.G.expedition.combat : null;
    var _resCrit = (_liveCombat && Number(_liveCombat.resonanceChain || 0) >= 2)
      ? ((global.DDRetention && global.DDRetention.RESONANCE_CONFIG && typeof global.DDRetention.RESONANCE_CONFIG.tier1CritBonus === 'number') ? global.DDRetention.RESONANCE_CONFIG.tier1CritBonus : 3)
      : 0;
    var _torchCrit = 0;
    if (_liveCombat && global.DDSystems && typeof global.DDSystems.getTorchTier === 'function') {
      try {
        var _tt = global.DDSystems.getTorchTier(Number(_liveCombat.torch != null ? _liveCombat.torch : 75));
        if (_tt && typeof _tt.heroCrit === 'number') _torchCrit = _tt.heroCrit;
        else if (_tt && typeof _tt.crit === 'number') _torchCrit = _tt.crit;
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var totalCrit = Math.round(fin(sk.crit, 0, -50, 100) + fin(prog.crit, 0, -50, 100) + fin(evoMods.crit, 0, -50, 100) + fin(_resCrit, 0, 0, 50) + fin(_torchCrit, 0, -50, 50));
    var totalAcc = Math.round(fin(sk.acc, 85, 0, 200) + lvAccAdd + fin(prog.acc, 0, -50, 100) + fin(evoMods.acc, 0, -50, 100));
    var totalHealPct = fin(prog.healPct, 0, -90, 500) + fin(evoMods.healPct, 0, -90, 500);

    var chips = [];
    var safeDmgMax = fin(sk.dmgMax, 0, 0, 99999);
    var safeDmgMin = fin(sk.dmgMin, safeDmgMax > 0 ? 1 : 0, 0, safeDmgMax || 99999);
    if (safeDmgMax > 0) {
      var mul = Math.max(0.2, 1 + totalDmgPct / 100);
      var estMin = Math.max(1, Math.round(Math.max(1, safeDmgMin) * mul));
      var estMax = Math.max(estMin, Math.round(Number(sk.dmgMax || 1) * mul));
      chips.push({
        cls: 'dmg',
        text: en
          ? ('📐 [DMG] ' + safeDmgMin + '–' + safeDmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + ' (ACC ' + totalAcc + ' · CRIT +' + totalCrit + '%)')
          : ('📐 [伤害] 基础 ' + safeDmgMin + '–' + safeDmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + '（精准 ' + totalAcc + ' · 暴击 +' + totalCrit + '%）')
      });
    } else if (sk.healMin || sk.healMax || sk.type === 'heal') {
      var hMul = Math.max(0.5, 1 + totalHealPct / 100);
      var hMin = Math.round(Number(sk.healMin || 6) * hMul);
      var hMax = Math.round(Number(sk.healMax || sk.healMin || 10) * hMul);
      chips.push({
        cls: 'heal',
        text: en
          ? ('💚 [HEAL] ' + hMin + '–' + hMax + ' (Bonus +' + totalHealPct + '%)')
          : ('💚 [治疗] ' + hMin + '–' + hMax + '（治疗加成 +' + totalHealPct + '%）')
      });
    } else {
      chips.push({
        cls: 'heal',
        text: en
          ? ('🛡️ [UTIL] Control / Buff (ACC ' + totalAcc + ')')
          : ('🛡️ [战术] 增益/控制（基础精准 ' + totalAcc + '）')
      });
    }

    var elemMap = en ? ELEM_LABELS_EN : ELEM_LABELS_ZH;
    var skCanonEls = _extractSkillCanonElems(sk).filter(function (k) { return !!elemMap[k]; });
    if (skCanonEls.length) {
      var elStr = skCanonEls.map(function (k) { return elemMap[k]; }).join(' + ');
      chips.push({
        cls: 'elem',
        text: en
          ? ('[ELEM] ' + elStr + ' · Pair w/ 2nd elem for Resonance')
          : ('[元素] ' + elStr + ' · 叠第2元素立即引爆共鸣')
      });
    }

    if (evoKit && evoKit.spec) {
      var specLabel = en ? (evoKit.spec.en || evoKit.spec.zh) : evoKit.spec.zh;
      var hk = evoKit.spec.branchHook || null;
      var cardKey = (hero && hero.id && typeof evoKit.branchIdx === 'number') ? (hero.id + '_' + evoKit.branchIdx) : '';
      var uniqCard = (global.DDSkillEvolution && global.DDSkillEvolution.HERO_STAGE1_UNIQUE_CARDS && cardKey)
        ? global.DDSkillEvolution.HERO_STAGE1_UNIQUE_CARDS[cardKey] : null;
      var loopLabel = (hk && hk.loopShort) ? hk.loopShort : (uniqCard ? uniqCard.loopShort : '');
      var tradeLabel = (hk && hk.tradeoffShort) ? hk.tradeoffShort : (uniqCard ? uniqCard.tradeoffShort : '');
      if (tradeLabel) loopLabel = loopLabel ? (loopLabel + ' · ' + tradeLabel) : tradeLabel;
      chips.push({
        cls: 'branch',
        text: '🌟 ' + specLabel + (loopLabel ? (' · ' + String(loopLabel).split(/[；;]/)[0]) : '')
      });
    }

    if (hero && hero.resolveState && (hero.resolveState.zh || hero.resolveState.en)) {
      var isVirtue = hero.resolveState.type === 'virtue';
      var rsName = en ? (hero.resolveState.en || hero.resolveState.zh) : hero.resolveState.zh;
      var rsDesc = en ? (hero.resolveState.descEn || hero.resolveState.desc || '') : (hero.resolveState.desc || '');
      chips.push({
        cls: 'branch',
        text: (isVirtue ? '✨ [+] ' : '💢 [!] ') + rsName + (rsDesc ? (': ' + rsDesc) : '')
      });
    }

    var _cdSt = [];
    if (sk.cooldown > 0) _cdSt.push(en ? ('⏳ CD ' + sk.cooldown) : ('⏳ 冷却 ' + sk.cooldown + ' 回合'));
    var _efs = Array.isArray(sk.effects) ? sk.effects : [];
    var _stMap = en
      ? { vulnerable: '🎯 Vulnerable', thorns: '🌵 Thorns', blind: '🙈 Blind', grievous: '💔 Grievous', haste: '⚡ Haste', slow: '🐌 Slow', block: '🛡️ Block', burn: '🔥 Burn', shock: '⚡ Shock', sunder: '🔨 Sunder', bleed: '🩸 Bleed', blight: '☠️ Blight', freeze: '❄️ Freeze', stun: '💫 Stun', mark: '🎯 Mark', void: '🌀 Void', curse: '🔮 Curse' }
      : { vulnerable: '🎯 易伤', thorns: '🌵 荆棘', blind: '🙈 致盲', grievous: '💔 重伤', haste: '⚡ 迅捷', slow: '🐌 缓速', block: '🛡️ 格挡', burn: '🔥 灼烧', shock: '⚡ 感电', sunder: '🔨 破甲', bleed: '🩸 流血', blight: '☠️ 中毒', freeze: '❄️ 冰冻', stun: '💫 眩晕', mark: '🎯 印记', void: '🌀 虚空', curse: '🔮 诅咒' };
    for (var ei = 0; ei < _efs.length; ei++) {
      var et = _efs[ei] && _efs[ei].type;
      if (et && _stMap[et] && _cdSt.indexOf(_stMap[et]) === -1) _cdSt.push(_stMap[et]);
    }
    if (_cdSt.length) chips.push({ cls: 'elem', text: _cdSt.join(' · ') });
    if (_liveCombat && Array.isArray(_liveCombat.enemies)) {
      var _hasChargingBoss = _liveCombat.enemies.some(function (enU) {
        return enU && enU.hp > 0 && Array.isArray(enU.statuses) && enU.statuses.some(function (st) { return st && st.type === 'boss_charge'; });
      });
      var _canInterruptCharge = _efs.some(function (ef) { return ef && (ef.type === 'stun' || ef.type === 'mark'); });
      if (_hasChargingBoss && _canInterruptCharge) {
        chips.unshift({
          cls: 'branch',
          text: en
            ? '[INTERRUPT] Breaks Boss Charge (-12% Max HP + Vulnerable 2T)'
            : '[破防打断] 可打断首领蓄力（12%最大生命反噬 + 2回合易伤）'
        });
      }
    }

    var rxPrev = resolveSkillReactionPreview(sk, null, en);
    if (rxPrev) chips.push({ cls: rxPrev.tier === 'triple' ? 'branch' : 'dmg', text: rxPrev.text });
    var impSum = formatUnitActiveImplicitsSummary(hero, en);
    if (impSum && impSum.text) {
      chips.push({ cls: 'implicit', text: impSum.text });
    }
    return chips;
  }

  function ensureStrip() {
    var existing = document.getElementById('ddFormulaStrip');
    if (existing) return existing;
    var descEl = document.getElementById('hudSkillDesc');
    if (!descEl || !descEl.parentNode) return null;
    var strip = document.createElement('div');
    strip.id = 'ddFormulaStrip';
    strip.setAttribute('role', 'status');
    strip.setAttribute('aria-live', 'polite');
    descEl.parentNode.insertBefore(strip, descEl.nextSibling);
    return strip;
  }

  function renderForSkill(skillId) {
    _lastSkillId = skillId;
    var strip = ensureStrip();
    if (!strip) return;
    var found = findActiveHeroAndSkill(skillId);
    if (!found) {
      strip.classList.remove('visible');
      return;
    }
    var chips = computeSkillFormula(found.hero, found.skill);
    strip.innerHTML = '';
    var _zhSan = function (s) {
      if (isEnglish() || !s) return s;
      return String(s).replace(/\+\s*(shock|burn|sunder|freeze|bleed|blight|poison|void|curse)\b/gi, function (_, k) {
        var m = { shock: '⚡感电', burn: '🔥灼烧', sunder: '🔨破甲', freeze: '❄️冰冻', bleed: '🩸流血', blight: '☠️中毒', poison: '☠️中毒', void: '🌀虚空', curse: '🔮诅咒' };
        return '+ ' + (m[k.toLowerCase()] || k);
      });
    };
    for (var i = 0; i < chips.length; i++) {
      if (chips[i] && chips[i].text) chips[i].text = _zhSan(chips[i].text);
      var sp = document.createElement('span');
      sp.className = 'dd-fm-chip ' + chips[i].cls;
      sp.textContent = chips[i].text;
      strip.appendChild(sp);
    }
    try {
      var _cs = _getLiveCombatState();
      var _enemies = (_cs && Array.isArray(_cs.enemies)) ? _cs.enemies.filter(function (e) { return e && !e.dead && !e.isCorpse; }) : [];
      var _bestRx = null;
      for (var _ei = 0; _ei < _enemies.length; _ei++) {
        var _pv = computeSkillHoverReactionPreview(found.skill, _enemies[_ei]);
        if (_pv && _pv.willTrigger) { _bestRx = _pv; break; }
        if (!_bestRx && _pv && (_pv.badgeText || _pv.hintText)) _bestRx = _pv;
      }
      var _rxTxt = _bestRx ? (_bestRx.badgeText || _bestRx.hintText || '') : '';
      if (_rxTxt) {
        var _rxSp = document.createElement('span');
        _rxSp.className = 'dd-fm-chip ' + (_bestRx.willTrigger ? 'rx-trigger' : 'rx-prime');
        _rxSp.textContent = _rxTxt;
        strip.appendChild(_rxSp);
      }
    } catch (_eRx) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eRx); }
    strip.classList.add('visible');
  }


  var TACTICAL_STATUS_HUD = Object.freeze({
    vulnerable: { key: 'vulnerable', icon: '🎯', vfx: 'vfx_status_debuff', zh: '易伤', en: 'Vulnerable', descZh: '受到的直接伤害 +25%', descEn: '+25% direct damage taken', mode: 'crest', tone: 'neg', prio: 79 },
    thorns:     { key: 'thorns',     icon: '🌵', vfx: 'vfx_status_riposte', zh: '荆棘', en: 'Thorns',     descZh: '受击时反弹 25% 直接伤害', descEn: 'Reflects 25% direct damage', mode: 'shield', tone: 'pos', prio: 77 },
    blind:      { key: 'blind',      icon: '🙈', vfx: 'vfx_status_debuff', zh: '致盲', en: 'Blind',      descZh: '攻击精准 -25', descEn: '-25 Accuracy on attacks', mode: 'crest', tone: 'ctrl', prio: 76 },
    grievous:   { key: 'grievous',   icon: '💔', vfx: 'vfx_status_bleed',  zh: '重伤', en: 'Grievous',   descZh: '受到的治疗量 -45%', descEn: '-45% healing received', mode: 'ring', tone: 'neg', prio: 75 },
    block:      { key: 'block',      icon: '🛡️', vfx: 'vfx_guard',         zh: '格挡', en: 'Block',      descZh: '消耗 1 层抵消 45% 直接伤害', descEn: 'Consumes 1 stack to cut direct dmg by 45%', mode: 'shield', tone: 'pos', prio: 81 },
    haste:      { key: 'haste',      icon: '⚡', vfx: 'vfx_status_buff',   zh: '迅捷', en: 'Haste',      descZh: '速度 +4', descEn: '+4 Speed', mode: 'crest', tone: 'pos', prio: 64 },
    slow:       { key: 'slow',       icon: '🐌', vfx: 'vfx_status_debuff', zh: '缓速', en: 'Slow',       descZh: '速度 -3', descEn: '-3 Speed', mode: 'crest', tone: 'ctrl', prio: 63 },
    hot:        { key: 'hot',        icon: '💚', vfx: 'vfx_status_buff',   zh: '持续治疗', en: 'Regen (HoT)', descZh: '每回合行动前按递减叠层恢复生命值', descEn: 'Restores HP at turn start with diminishing stack scaling', mode: 'ring', tone: 'pos', prio: 74 },
    sot:        { key: 'sot',        icon: '🕊️', vfx: 'vfx_status_buff',   zh: '持续减压', en: 'Calm (SoT)',  descZh: '每回合行动前按递减叠层舒缓压力，归零可解除折磨', descEn: 'Relieves stress at turn start; clears Affliction at 0 stress', mode: 'ring', tone: 'pos', prio: 73 }
  });

  var STAT_NAME_ZH = {
    dmg: '伤害', dmgPct: '伤害%', acc: '精准', crit: '暴击%', dodge: '闪避', prot: '护甲%',
    spd: '速度', maxHp: '生命上限', healPct: '治疗%', stressTakenPct: '承压%'
  };
  var STAT_NAME_EN = {
    dmg: 'DMG', dmgPct: 'DMG%', acc: 'ACC', crit: 'CRIT%', dodge: 'Dodge', prot: 'PROT%',
    spd: 'SPD', maxHp: 'Max HP', healPct: 'Heal%', stressTakenPct: 'Stress Taken%'
  };

  var STATUS_GLOSSARY = Object.freeze({
    deaths_door: { zh: '死门濒死', en: "Death's Door", descZh: '生命归零仍未阵亡，再受直接伤害将触发致死检定。', descEn: 'At 0 HP; any further direct damage triggers a Deathblow check.' },
    virtue:      { zh: '美德觉醒', en: 'Virtue',       descZh: '压力达100时触发美德，获得正向属性光环并降低承压。', descEn: 'Resolve tested positively; grants strong aura bonuses and stress relief.' },
    affliction:  { zh: '精神折磨', en: 'Affliction',   descZh: '压力过载陷入负面心理状态，可能影响属性或触发异常行为。', descEn: 'Overwhelmed by stress; suffers penalties and erratic behavior.' },
    stun:        { zh: '眩晕',     en: 'Stunned',      descZh: '跳过下一次行动回合，解除后获得临时抗晕缓冲。', descEn: 'Skips next turn; gains brief stun resistance afterward.' },
    charm:       { zh: '魅惑',     en: 'Charmed',      descZh: '心智受控，行动可能转向友军或跳过常规输出。', descEn: 'Mind-controlled; may turn against allies or lose control.' },
    stealth:     { zh: '潜行隐匿', en: 'Stealth',      descZh: '免疫敌方单体直接锁定（群体技能与反潜技能仍可命中）。', descEn: 'Cannot be directly targeted by single-target enemy skills (AoE still hits).' },
    riposte:     { zh: '反击架势', en: 'Riposte',      descZh: '受到敌方直接攻击时立即自动反击造成伤害。', descEn: 'Automatically counterattacks when hit by direct enemy attacks.' },
    guard:       { zh: '援护守护', en: 'Guarded',      descZh: '由守护者代为承受指向目标的单体直接攻击。', descEn: 'Protector intercepts incoming single-target direct attacks.' },
    mark:        { zh: '猎杀标记', en: 'Marked',       descZh: '成为集火目标，触发「对标记增伤」类技能的额外倍率。', descEn: 'Marked for focus fire; takes bonus damage from anti-mark skills.' },
    burn:        { zh: '灼烧',     en: 'Burn',         descZh: '每回合行动前受到持续火焰伤害，可触发元素引爆与反应。', descEn: 'Takes fire damage over time before acting; fuels elemental combos.' },
    bleed:       { zh: '流血',     en: 'Bleed',        descZh: '每回合行动前受到持续物理流血伤害（无视护甲）。', descEn: 'Takes bleed damage over time before acting (ignores PROT).' },
    blight:      { zh: '瘟疫剧毒', en: 'Blight',       descZh: '每回合行动前受到持续剧毒伤害，可叠加多层。', descEn: 'Takes blight poison damage over time; stacks across turns.' },
    freeze:      { zh: '冰霜冻结', en: 'Freeze',       descZh: '附着冰霜元素，降低行动节奏并可触发碎冰/超导反应。', descEn: 'Frost element aura; slows tempo and primes Shatter/Superconduct.' },
    shock:       { zh: '感电麻痹', en: 'Shock',        descZh: '附着雷电元素，易与火/冰/虚空触发连锁元素爆发。', descEn: 'Lightning aura; chains elemental reactions with Fire/Ice/Void.' },
    sunder:      { zh: '破甲碎盾', en: 'Sunder',       descZh: '削弱目标护甲防护，提升后续物理与直伤穿透收益。', descEn: 'Shreds target armor mitigation, boosting follow-up direct hits.' },
    void:        { zh: '虚空侵蚀', en: 'Void',         descZh: '附着虚空元素，可与雷/火/冰触发虚空坍缩与暗影反应。', descEn: 'Void aura; primes high-burst Void Collapse reactions.' },
    curse:       { zh: '诅咒厄运', en: 'Curse',        descZh: '附着诅咒印记，放大负面状态收益并削弱生存能力。', descEn: 'Curse mark amplifying debuffs and weakening survivability.' },
    buff:        { zh: '增益强化', en: 'Buffed',       descZh: '当前拥有正向属性增益效果。', descEn: 'Active positive stat modifiers.' },
    debuff:      { zh: '减益削弱', en: 'Debuffed',     descZh: '当前受到负向属性削弱效果。', descEn: 'Active negative stat penalties.' },
    clone:       { zh: '影分身',   en: 'Clone Echo',   descZh: '激活镜像分身期间，单体攻击自动追加一次额外分身连击并独立附着元素。', descEn: 'While active, single-target attacks trigger an extra clone follow-up hit.' },
    summon:      { zh: '召唤物',   en: 'Summons',      descZh: '场上存在协同作战的召唤单位，协助输出或分担火力。', descEn: 'Active summoned units assisting in combat.' },
    vulnerable:  TACTICAL_STATUS_HUD.vulnerable,
    thorns:      TACTICAL_STATUS_HUD.thorns,
    blind:       TACTICAL_STATUS_HUD.blind,
    grievous:    TACTICAL_STATUS_HUD.grievous,
    block:       TACTICAL_STATUS_HUD.block,
    haste:       TACTICAL_STATUS_HUD.haste,
    slow:        TACTICAL_STATUS_HUD.slow,
    hot:         TACTICAL_STATUS_HUD.hot,
    sot:         TACTICAL_STATUS_HUD.sot
  });

  var KEYWORD_GLOSSARY = [
    { match: ['分身追击', '影分身', 'Clone Echo'], zh: '分身追击', en: 'Clone Echo', descZh: '召唤镜像分身，持续期间单体攻击自动追加分身连击并独立触发元素附着。', descEn: 'Summons a mirror clone that follows up single-target attacks with bonus hits.' },
    { match: ['潜行隐匿', '潜行', 'Stealth'], zh: '潜行隐匿', en: 'Stealth', descZh: '进入隐匿状态，免疫敌方单体直接锁定（群体技能与反潜技能仍可命中）。', descEn: 'Immune to single-target enemy targeting (AoE and anti-stealth still hit).' },
    { match: ['穿甲', 'Armor Pierce'], zh: '无视护甲（穿甲）', en: 'Armor Pierce', descZh: '本次攻击无视目标护甲（PROT）减伤比例，对高甲重装怪与首领收益极高。', descEn: 'Ignores target Armor (PROT) damage reduction; strong vs armored elites/bosses.' },
    { match: ['虚空侵蚀', '虚空', 'Void'], zh: '虚空元素', en: 'Void Element', descZh: '为目标附着「虚空」元素，可与雷/火/冰触发虚空坍缩反应。', descEn: 'Applies Void element to trigger high-damage Void Collapse reactions.' },
    { match: ['破甲碎盾', '破甲', 'Sunder'], zh: '破甲', en: 'Sunder', descZh: '削弱目标护甲减伤，提高全队后续直接伤害。', descEn: 'Reduces target armor mitigation for stronger follow-up hits.' },
    { match: ['冰霜冻结', '冻结', 'Freeze'], zh: '冻结', en: 'Freeze', descZh: '附着冰霜元素，压制目标节奏并可与物理/雷/火触发元素反应。', descEn: 'Applies Frost element to slow tempo and trigger elemental combos.' },
    { match: ['感电麻痹', '感电', 'Shock'], zh: '感电', en: 'Shock', descZh: '附着雷电元素，易与其他元素连锁触发感电爆发。', descEn: 'Applies Lightning element for chained elemental burst reactions.' },
    { match: ['灼烧', 'Burn'], zh: '灼烧', en: 'Burn', descZh: '每回合行动前造成持续火焰伤害，可被「引爆灼烧」立即结算。', descEn: 'Fire DoT before target acts; can be detonated early.' },
    { match: ['流血', 'Bleed'], zh: '流血', en: 'Bleed', descZh: '每回合行动前造成持续流血伤害，无视护甲减免。', descEn: 'Bleed DoT before target acts; bypasses PROT.' },
    { match: ['瘟疫剧毒', '剧毒', 'Blight'], zh: '剧毒 / 瘟疫', en: 'Blight', descZh: '每回合行动前造成持续毒素伤害，可多层叠加。', descEn: 'Poison DoT before target acts; stacks over multiple turns.' },
    { match: ['衰变', 'Decay'], zh: '衰变', en: 'Decay', descZh: '持续侵蚀目标生命与恢复效率，压制高回复敌人。', descEn: 'Erodes vitality and recovery efficiency over time.' },
    { match: ['诅咒厄运', '诅咒', 'Curse'], zh: '诅咒', en: 'Curse', descZh: '附着诅咒印记，削弱目标抗性并强化负面状态联动。', descEn: 'Applies Curse mark weakening defenses and empowering debuff combos.' },
    { match: ['眩晕', 'Stun'], zh: '眩晕', en: 'Stun', descZh: '使目标跳过下一次行动回合（受目标晕抗影响）。', descEn: 'Target skips its next turn (checked against Stun Resist).' },
    { match: ['魅惑', 'Charm'], zh: '魅惑', en: 'Charm', descZh: '干扰目标心智，使其失控或转向攻击敌方同伴。', descEn: 'Charms target into erratic actions or attacking its own side.' },
    { match: ['对标记', '猎杀标记', '标记', 'Marked', 'Mark'], zh: '标记 / 对标记增伤', en: 'Mark / Bonus vs Marked', descZh: '标记目标，触发「对标记增伤」技能的额外伤害倍率。', descEn: 'Marks target to trigger bonus damage multipliers on anti-mark skills.' },
    { match: ['反击架势', '反击', 'Riposte'], zh: '反击架势', en: 'Riposte', descZh: '受到敌方直接攻击时立即自动反击还手。', descEn: 'Automatically strikes back when hit by direct attacks.' },
    { match: ['援护守护', '援护', 'Guarded', 'Guard'], zh: '援护守护', en: 'Guard', descZh: '代替受保护队友承受敌方单体直接攻击。', descEn: 'Intercepts incoming single-target direct attacks for the guarded ally.' },
    { match: ['吸血', 'Lifesteal'], zh: '吸血', en: 'Lifesteal', descZh: '按本次造成伤害的比例回复自身生命（受「重伤」-45%抑制）。', descEn: 'Restores HP based on damage dealt (reduced by 45% under Grievous).' },
    { match: ['净化DoT', '净化', 'Cure'], zh: '净化持续伤害', en: 'Cure DoTs', descZh: '立即清除目标身上的流血、剧毒与灼烧效果。', descEn: 'Cleanses active Bleed, Blight, and Burn effects.' },
    { match: ['驱散增益', '驱散', 'Purge'], zh: '驱散增益', en: 'Purge Buffs', descZh: '移除目标身上激活的正向属性增益效果。', descEn: 'Strips active positive stat buffs from the target.' },
    { match: ['窃取增益', 'Steal Buff'], zh: '窃取增益', en: 'Steal Buff', descZh: '剥离目标的一项正向增益并转移至自身。', descEn: 'Steals an active positive buff from the target to self.' },
    { match: ['引爆灼烧', 'Detonate'], zh: '引爆持续伤害', en: 'Detonate DoT', descZh: '立即提前结算目标剩余的持续伤害并造成爆发输出。', descEn: 'Instantly detonates remaining DoT ticks for burst damage.' },
    { match: ['对首领增伤', 'Boss'], zh: '对首领增伤', en: 'Bonus vs Boss', descZh: '攻击精英或首领单位时获得额外伤害倍率加成。', descEn: 'Deals bonus damage multiplier against Elite and Boss foes.' },
    { match: ['易伤', 'Vulnerable'], zh: '易伤', en: 'Vulnerable', descZh: '受到的直接伤害 +25%，并触发破甲易伤流派斩杀联动。', descEn: '+25% direct damage taken; triggers executioner doctrine bonuses.' },
    { match: ['荆棘', 'Thorns'], zh: '荆棘反伤', en: 'Thorns', descZh: '受到直接攻击时反弹 25% 伤害给攻击者（荆棘壁垒流派额外+35%反伤与护甲）。', descEn: 'Reflects 25% direct damage back to attacker (enhanced by Thorns Bulwark).' },
    { match: ['致盲', 'Blind'], zh: '致盲', en: 'Blind', descZh: '攻击精准 -25，提高目标攻击落空概率。', descEn: '-25 Accuracy on attacks, increasing miss chance.' },
    { match: ['重伤', 'Grievous'], zh: '重伤', en: 'Grievous', descZh: '受到的治疗与吸血回复量 -45%，克制回血与吸血目标。', descEn: '-45% healing and lifesteal received; counters regen/vampire foes.' },
    { match: ['格挡', 'Block'], zh: '格挡盾层', en: 'Block', descZh: '受到直接伤害时自动消耗 1 层，减免 45% 本次伤害（最多叠 4 层）。', descEn: 'Consumes 1 stack on hit to cut direct damage by 45% (max 4 stacks).' },
    { match: ['迅捷', 'Haste'], zh: '迅捷', en: 'Haste', descZh: '速度 +4，抢占回合先手并触发疾风流派追击收益。', descEn: '+4 Speed for earlier turn order and haste-doctrine synergy.' },
    { match: ['缓速', '迟缓', 'Slow'], zh: '缓速 / 迟缓', en: 'Slow', descZh: '速度 -3，延后目标出手顺序并触发致盲幻影增伤。', descEn: '-3 Speed, delaying target turn order and enabling mirage combos.' },
    { match: ['击退', 'Push'], zh: '击退', en: 'Push', descZh: '将目标向后排推动，打乱敌方近战站位。', descEn: 'Pushes target backward to disrupt enemy frontline ranks.' },
    { match: ['拉近', 'Pull'], zh: '拉近', en: 'Pull', descZh: '将后排目标拉至前排，使其暴露在近战火力下。', descEn: 'Pulls backline target forward into melee range.' },
    { match: ['打乱阵型', 'Shuffle'], zh: '打乱阵型', en: 'Shuffle', descZh: '随机重排敌方全体站位，瘫痪依赖固定站位的技能。', descEn: 'Randomizes enemy ranks to disrupt rank-locked skills.' },
    { match: ['召唤', 'Summon'], zh: '召唤', en: 'Summon', descZh: '召唤协助单位加入战斗，提供额外火力或战术效果。', descEn: 'Summons an allied unit to assist in combat.' },
    { match: ['斩杀赏金', '窃金', 'Gold'], zh: '赏金 / 窃金', en: 'Bounty / Steal Gold', descZh: '命中或击杀目标时额外掠夺金币收益。', descEn: 'Grants bonus gold on hit or kill.' },
    { match: ['增益强化', 'Buffed'], zh: '增益强化', en: 'Buffed', descZh: '当前激活正向属性增益，提升作战能力。', descEn: 'Active positive stat modifiers.' },
    { match: ['减益削弱', 'Debuffed'], zh: '减益削弱', en: 'Debuffed', descZh: '当前受到负向属性削弱。', descEn: 'Active negative stat penalties.' },
    { match: ['位移', 'Self Move'], zh: '自身位移', en: 'Self Reposition', descZh: '施放后调整自身在队伍中的前后站位，便于衔接下一回合技能。', descEn: 'Repositions the caster across party ranks to set up follow-up skills.' },
    { match: ['治疗', 'Heal'], zh: '生命治疗', en: 'Healing', descZh: '回复目标生命值（受施法者治疗加成与目标「重伤」-45%影响）。', descEn: 'Restores target HP (scaled by Heal% and reduced 45% by Grievous).' },
    { match: ['减压', 'Stress Heal'], zh: '压力恢复', en: 'Stress Relief', descZh: '降低目标压力值，预防 100 压力崩溃与 200 压力心脏病。', descEn: 'Reduces target stress to prevent 100-stress affliction and heart attacks.' },
    { match: ['伤害', 'DMG'], zh: '技能基础伤害', en: 'Base Damage', descZh: '技能基础伤害区间，实际伤害会叠加英雄攻击加成、暴击倍率、易伤与护甲减免。', descEn: 'Base skill damage range before ATK/DMG%, crit, Vulnerable, and PROT.' },
    { match: ['精准', 'ACC'], zh: '技能精准', en: 'Accuracy (ACC)', descZh: '命中率 = 技能精准 + 命中加成 - 目标闪避；「致盲」会降低 25 点精准。', descEn: 'Hit chance = Skill ACC + bonuses - target Dodge (Blind applies -25 ACC).' },
    { match: ['暴击', 'CRIT'], zh: '暴击率加成', en: 'Crit Chance', descZh: '暴击造成倍率伤害并降低全队压力。', descEn: 'Critical hits deal boosted damage and relieve party stress.' },
    { match: ['冷却', 'CD'], zh: '技能冷却', en: 'Cooldown', descZh: '施放后需等待指定回合数方可再次使用该技能。', descEn: 'Number of turns before this skill can be cast again.' },
    { match: ['压力', 'Stress'], zh: '压力影响', en: 'Stress Impact', descZh: '对目标或自身施加的压力变化；满 100 触发折磨/美德检定。', descEn: 'Stress change applied; reaching 100 triggers an Affliction/Virtue check.' },
    { match: ['全体敌人', '前排2人', '后排2人', 'All Foes', 'Front 2', 'Back 2'], zh: '群体目标范围', en: 'Multi-Target Scope', descZh: '同时命中范围内多名敌人，可穿透「潜行」限制。', descEn: 'Hits multiple enemies at once and bypasses single-target Stealth.' },
    { match: ['全体友军', '单体友军', 'All Allies', 'Ally'], zh: '友军目标范围', en: 'Ally Target Scope', descZh: '作用于指定友军或全队，用于治疗、护盾、增益或减压。', descEn: 'Targets an ally or the whole party for heals, shields, buffs, or stress relief.' },
    { match: ['滞空', '高空俯冲', 'Airborne'], zh: '滞空姿态', en: 'Airborne Stance', descZh: '进入空中姿态，免疫敌方近战直接锁定并强化俯冲/吐息变招。', descEn: 'Aerial stance that blocks enemy melee attacks and empowers dive/breath skills.' },
    { match: ['格区', '战术格区', '潮阵', '熔岩格', 'Tile Zone'], zh: '战场格区', en: 'Battlefield Tile Zone', descZh: '铺设在指定站位上的持续地面效果，单位滞留、移动或出招时自动触发。', descEn: 'Persistent floor effect on a rank that triggers on stay, move, or strike.' },
    { match: ['延迟雷', '延时炸弹', '定时炸弹', 'Delayed Bomb'], zh: '延迟雷 / 延时炸弹', en: 'Delayed Bomb', descZh: '附着在目标身上的倒计时炸弹，回合归零自动爆裂，或被推拉位移提前引爆。', descEn: 'Countdown bomb on a target; detonates at 0T or immediately when pushed/pulled.' },
    { match: ['连携', '灵魂链接', '双单位连携', 'Unit Link'], zh: '双单位连携', en: 'Unit Link', descZh: '将两名单位绑定为连携状态，按规则传导伤害、护盾或负面效果。', descEn: 'Binds two units together to share damage, shields, or debuffs.' },
    { match: ['姿态', '架势切换', 'Stance'], zh: '战斗姿态', en: 'Combat Stance', descZh: '切换单位专属姿态以改变技能形态或获得特殊防御特性（如滞空/反制架势）。', descEn: 'Shifts unit stance to transform skills or grant defensive traits.' },
    { match: ['二阶段质变', '二阶觉醒', '质变分支', 'Stage-2'], zh: '二阶段质变觉醒', en: 'Stage-2 Awakening', descZh: '在圣殿解锁的技能二阶质变或英雄分支机制，在特定战场条件触发质变效果。', descEn: 'Sanctuary Stage-2 skill or hero branch awakening triggered under tactical conditions.' },
    { match: ['单体', '自身', 'Single', 'Self'], zh: '技能作用范围', en: 'Target Scope', descZh: '限定技能作用于单个目标或施法者自身。', descEn: 'Restricts this skill to a single target or the caster.' }
  ];

  function formatModsBreakdown(mods, positive, en) {
    if (!Array.isArray(mods) || !mods.length) return '';
    var map = en ? STAT_NAME_EN : STAT_NAME_ZH;
    var items = [];
    for (var i = 0; i < mods.length; i++) {
      var m = mods[i];
      if (!m || typeof m.val !== 'number') continue;
      if (positive ? m.val <= 0 : m.val >= 0) continue;
      var sName = map[m.stat] || m.stat || (en ? 'Stat' : '属性');
      var sign = m.val > 0 ? '+' : '';
      var durTxt = (m.dur > 0) ? (en ? (' (' + m.dur + 'T)') : (' (剩' + m.dur + '回合)')) : '';
      var src = m.label ? (en ? (' [' + m.label + ']') : (' [' + m.label + ']')) : '';
      items.push(sName + ' ' + sign + m.val + durTxt + src);
    }
    return items.join('\n');
  }

  function appendTacticalStatuses(u, list) {
    if (!u || !Array.isArray(list)) return list;
    var keys = ['block', 'vulnerable', 'thorns', 'blind', 'grievous', 'haste', 'slow'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var cnt = (k === 'block') ? (u.blockStacks || u.block || 0) : (u[k] || 0);
      if (cnt > 0) {
        var meta = TACTICAL_STATUS_HUD[k];
        if (meta && !list.some(function (x) { return x.key === k; })) {
          list.push(Object.assign({ cnt: cnt }, meta));
        }
      }
    }
    if (Array.isArray(u.hots) && u.hots.length && !list.some(function (x) { return x.key === 'hot'; })) {
      var hotStacks = u.hots.reduce(function (s, h) { return s + Math.max(1, Number(h.stacks || 1)); }, 0);
      var hotDescZh = u.hots.map(function (h) { return (h.label || '持续治疗') + ' ×' + (h.stacks || 1) + ' (剩' + (h.dur || 1) + '回合)'; }).join('\n');
      var hotDescEn = u.hots.map(function (h) { return (h.label || 'HoT') + ' x' + (h.stacks || 1) + ' (' + (h.dur || 1) + 'T)'; }).join('\n');
      list.push(Object.assign({}, TACTICAL_STATUS_HUD.hot, { cnt: hotStacks, descZh: hotDescZh, descEn: hotDescEn }));
    }
    if (Array.isArray(u.sots) && u.sots.length && !list.some(function (x) { return x.key === 'sot'; })) {
      var sotStacks = u.sots.reduce(function (s, h) { return s + Math.max(1, Number(h.stacks || 1)); }, 0);
      var sotDescZh = u.sots.map(function (h) { return (h.label || '持续减压') + ' ×' + (h.stacks || 1) + ' (剩' + (h.dur || 1) + '回合)'; }).join('\n');
      var sotDescEn = u.sots.map(function (h) { return (h.label || 'SoT') + ' x' + (h.stacks || 1) + ' (' + (h.dur || 1) + 'T)'; }).join('\n');
      list.push(Object.assign({}, TACTICAL_STATUS_HUD.sot, { cnt: sotStacks, descZh: sotDescZh, descEn: sotDescEn }));
    }
        // Enrich all active statuses with glossary descriptions + exact buff/debuff modifier details
    for (var j = 0; j < list.length; j++) {
      var st = list[j];
      if (!st || !st.key) continue;
      if (st.key === 'buff') {
        var bZh = formatModsBreakdown(u.mods, true, false);
        var bEn = formatModsBreakdown(u.mods, true, true);
        st.descZh = bZh || STATUS_GLOSSARY.buff.descZh;
        st.descEn = bEn || STATUS_GLOSSARY.buff.descEn;
      } else if (st.key === 'debuff') {
        var dZh = formatModsBreakdown(u.mods, false, false);
        var dEn = formatModsBreakdown(u.mods, false, true);
        st.descZh = dZh || STATUS_GLOSSARY.debuff.descZh;
        st.descEn = dEn || STATUS_GLOSSARY.debuff.descEn;
      } else if (!st.descZh || !st.descEn) {
        var g = (typeof st.key === 'string' && Object.prototype.hasOwnProperty.call(STATUS_GLOSSARY, st.key)) ? STATUS_GLOSSARY[st.key] : null;
        if (g) {
          if (!st.descZh) st.descZh = g.descZh;
          if (!st.descEn) st.descEn = g.descEn;
        }
      }
      var _ek = st.key === 'blight' ? 'poison' : st.key;
      if (u.elemStacks && u.elemStacks[_ek] > 0) {
        var _stCnt = Math.min(8, Math.max(1, Math.floor(Number(u.elemStacks[_ek]) || 1)));
        var _effMul = _stCnt <= 1 ? 1 : (_stCnt <= 4 ? (1 + (_stCnt - 1) * 0.5) : (2.5 + (_stCnt - 4) * 0.25));
        var _isAnc = Array.isArray(u.elemOrder) && u.elemOrder[0] === _ek;
        var _zhAdd = '（当前 ' + _stCnt + ' 层 · 递减生效 ' + _effMul + '×' + (_isAnc ? ' · ★先手锚点' : '') + '）';
        var _enAdd = ' (' + _stCnt + ' stacks · ' + _effMul + 'x eff' + (_isAnc ? ' · ★Anchor' : '') + ')';
        if (st.descZh && st.descZh.indexOf('递减生效') === -1) st.descZh += _zhAdd;
        if (st.descEn && st.descEn.indexOf('stacks ·') === -1) st.descEn += _enAdd;
      }
    }
    return list;
  }

  function resolveSetTooltip(setIdOrText) {
    var db = (typeof window !== 'undefined' && window.DD_SET_BY_ID) ? window.DD_SET_BY_ID : null;
    if (!db || !setIdOrText) return null;
    var s = db[setIdOrText];
    if (!s) {
      var keys = Object.keys(db);
      for (var i = 0; i < keys.length; i++) {
        var cand = db[keys[i]];
        if (cand && cand.zh && setIdOrText.indexOf(cand.zh) !== -1) { s = cand; break; }
      }
    }
    if (!s) return null;
    var _enSet = isEnglish();
    var title = '🛡️ ' + (_enSet ? (s.en || s.zh || s.id) : (s.zh || s.id)) + (_enSet ? (s.regionEn ? ' · ' + s.regionEn : '') : (s.regionZh ? ' · ' + s.regionZh : ''));
    var desc = (_enSet ? (s.enDesc || s.descEn || s.desc) : s.desc) || '';
    if (!desc) {
      var parts = [];
      if (s.b2) parts.push(_enSet ? '2pc: Stat Bonus Active' : '2件：已激活属性加成');
      if (s.b4) parts.push(_enSet ? '4pc: Mid-Tier Set Resonance' : '4件：中阶套装共鸣');
      if (s.b6) parts.push(_enSet ? '6pc: Ultimate Set Effect' : '6件：终极套装特效');
      desc = parts.join(' | ');
    }
    var mechHtml = (global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function')
      ? global.DDMechUiBridge.renderSetOrRelicMechHtml(s.id, null)
      : '';
    if (global.DDM5TooltipHighlightPolish) {
      var _r11Html = s.heroId && typeof global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml === 'function'
        ? global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml(s)
        : (typeof global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml === 'function'
          ? global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml(s)
          : '');
      if (_r11Html) mechHtml = _r11Html + mechHtml;
    }
    if (global.DDMechUiBridge) {
      var _enTt = isEnglish();
      var _rm = typeof global.DDMechUiBridge.getRelicMechMeta === 'function' ? global.DDMechUiBridge.getRelicMechMeta(s.id) : null;
      var _sm = !_rm && typeof global.DDMechUiBridge.getSetMechMeta === 'function' ? global.DDMechUiBridge.getSetMechMeta(s.id) : null;
      if (_rm) desc += _enTt ? (' | [Class Relic · ' + _rm.hookZh + '] ' + _rm.name) : (' | 【职业圣契·' + _rm.hookZh + '】' + _rm.name);
      else if (_sm) {
        if (_sm.p4) {
          desc += _enTt
            ? (' | [4p Mech · ' + _sm.p4.hookZh + '] ' + (_sm.p4.nameZh || '4p Tactical Effect') + (_sm.p4.descZh ? ' (' + _sm.p4.descZh + ')' : ''))
            : (' | 【4件机制·' + _sm.p4.hookZh + '】' + (_sm.p4.nameZh || '四件套战术特效') + (_sm.p4.descZh ? '（' + _sm.p4.descZh + '）' : ''));
        }
        if (_sm.p6) {
          desc += _enTt
            ? (' | [6p Keystone · ' + _sm.p6.hookZh + '] ' + (_sm.p6.nameZh || '6p Keystone Decree') + (_sm.p6.descZh ? ' (' + _sm.p6.descZh + ')' : ''))
            : (' | 【6件基石·' + _sm.p6.hookZh + '】' + (_sm.p6.nameZh || '六件套基石律令') + (_sm.p6.descZh ? '（' + _sm.p6.descZh + '）' : ''));
        }
      }
    }
    return { label: title, desc: desc, mechHtml: mechHtml };
  }

  function resolvePillTooltip(el) {
    if (!el || typeof el.getAttribute !== 'function') return null;
    var setId = el.getAttribute('data-set-id') || '';
    if (setId) {
      var stInfo = resolveSetTooltip(setId);
      if (stInfo) return stInfo;
    }
    var hotUnitUid = el.getAttribute('data-hot-unit-uid') || '';
    if (hotUnitUid) {
      var _csH = _getLiveCombatState();
      var _poolH = _csH ? (Array.isArray(_csH.heroes) ? _csH.heroes : []).concat(Array.isArray(_csH.enemies) ? _csH.enemies : []) : [];
      var _uH = _poolH.find(function (x) { return x && x.uid === hotUnitUid; }) || null;
      if (_uH) {
        var _fc = computeUnitHoTSoTForecast(_uH, { forceEn: isEnglish() });
        if (_fc && _fc.summaryText) {
          return { label: (isEnglish() ? (_uH.en_name || _uH.zh_name || 'Regen / HoT') : (_uH.zh_name || '持续恢复')), desc: _fc.summaryText };
        }
      }
    }
    var affixId = el.getAttribute('data-affix-id') || '';
    var enemyUid = el.getAttribute('data-enemy-uid') || '';
    if (affixId || enemyUid) {
      var _csP = _getLiveCombatState();
      var _enObj = null;
      if (enemyUid && _csP && Array.isArray(_csP.enemies)) {
        _enObj = _csP.enemies.find(function (u) { return u && u.uid === enemyUid; }) || null;
      }
      if (!_enObj && affixId) _enObj = { affixes: [affixId] };
      if (_enObj) {
        var _afTip = resolveEnemyAffixCounterTooltip(_enObj);
        if (_afTip && _afTip.summaryText) {
          return {
            label: _unitName(_enObj, affixId || (_isEnTip() ? 'Affix Counter' : '词缀反制')),
            desc: _afTip.summaryText
          };
        }
      }
    }
    if (el.classList && el.classList.contains('dd-unit') && !el.classList.contains('hero-unit')) {
      var liveC = (global.DDAppState && global.DDAppState.combat) || (global.G && global.G.expedition && global.G.expedition.combat) || global.combat || null;
      var uid = el.getAttribute('data-unit-uid') || '';
      var eid = el.getAttribute('data-enemy-id') || el.getAttribute('data-unit-id') || '';
      var enemy = null;
      if (liveC && Array.isArray(liveC.enemies)) {
        enemy = liveC.enemies.find(function (u) {
          return u && !u.dead && !u.isCorpse && ((uid && u.uid === uid) || (eid && (u.id === eid || u.templateId === eid)));
        }) || (el.classList.contains('boss-unit') ? liveC.enemies.find(function (u) { return u && !u.dead && !u.isCorpse && (u.isBoss || u.tier === 'boss'); }) : null);
      }
      if (enemy) {
        var apexHtml = (global.DDM5ApexBossSubrules && typeof global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml === 'function')
          ? global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml(enemy) : '';
        var cpHtml = (global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function')
          ? global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(enemy) : '';
        var primHtml = (global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml === 'function')
          ? global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml(liveC, enemy) : '';
        var _enTip = _isEnTip();
        var _isBossUnit = !!(enemy.isBoss || enemy.tier === 'boss');
        var _cleanTitle = _unitName(enemy, _enTip ? 'Enemy' : '敌方单位') +
          '  HP ' + Math.max(0, Math.round(enemy.hp || 0)) + '/' + Math.max(1, Math.round(enemy.maxHp || 1));
        var titleStr = (_isBossUnit ? (_enTip ? '[Boss] ' : '[首领] ') : '') + _cleanTitle;
        var titleHtml = (_isBossUnit ? '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:4px"><path d="M2 12l1.2-6.5L6.5 8 8 4l1.5 4 3.3-2.5L14 12z"/></svg>' : '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:4px"><path d="M13 3L6.5 9.5M10 3h3v3M4.5 7.5l4 4M3 13l2.5-2.5"/></svg>') + escHtml(_cleanTitle);
        var _intentLine = (global.DDCombat && typeof global.DDCombat.formatEnemyIntentText === 'function')
          ? global.DDCombat.formatEnemyIntentText(enemy, _enTip) : '';
        var _breakLine = '';
        if ((enemy.breakShieldMax || 0) > 0) {
          if (enemy.isBroken) {
            _breakLine = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:3px"><path d="M9 2L4 9h4l-1 5 5-7H8z"/></svg>' + (_enTip ? 'Stance BROKEN (+25% DMG Taken)' : '架势已破防（受伤害 +25%）');
          } else {
            _breakLine = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:3px"><path d="M8 2l5 2v4c0 3.2-2.2 5.3-5 6-2.8-.7-5-2.8-5-6V4z"/></svg>' + (_enTip
              ? ('Break Shield: ' + (enemy.breakShield || 0) + '/' + enemy.breakShieldMax + ' (Weakness / Reaction / Crit / Control)')
              : ('架势盾：' + (enemy.breakShield || 0) + '/' + enemy.breakShieldMax + '（弱点/元素反应/暴击/控制可破防）'));
          }
        }
        var _topInfoParts = [];
        if (_intentLine) _topInfoParts.push('<div class="dd-tip-intent-line">' + _intentLine + '</div>');
        if (_breakLine) _topInfoParts.push('<div class="dd-tip-break-line">' + _breakLine + '</div>');
        var _topInfoHtml = _topInfoParts.join('');
        var richHtml = _topInfoHtml + apexHtml + cpHtml + primHtml;
        var wk = formatEnemyWeaknessSummary(enemy);
        var wkTxt = (wk && wk.summaryText) ? wk.summaryText : '';
        if (richHtml) return { label: titleStr, labelHtml: titleHtml, desc: wkTxt, html: richHtml };
        return { label: titleStr, labelHtml: titleHtml, desc: wkTxt || (_enTip ? 'Click for full stats & skills' : '点击查看完整属性与技能详情') };
      }
    }
    var lbl = el.getAttribute('data-st-label') || '';
    var desc = el.getAttribute('data-st-desc') || '';
    if (lbl || desc) return { label: lbl, desc: desc };
    var rawText = (el.textContent || '').trim();
    if (!rawText) return null;
    var en = isEnglish();
    for (var i = 0; i < KEYWORD_GLOSSARY.length; i++) {
      var item = KEYWORD_GLOSSARY[i];
      for (var k = 0; k < item.match.length; k++) {
        if (rawText.indexOf(item.match[k]) !== -1) {
          return {
            label: en ? item.en : item.zh,
            desc: en ? item.descEn : item.descZh
          };
        }
      }
    }
    var setMatch = resolveSetTooltip(rawText);
    if (setMatch) return setMatch;
    var titleAttr = el.getAttribute('title') || '';
    if (titleAttr) return { label: rawText, desc: titleAttr };
    return null;
  }

  var _stPopEl = null;
  var _stPopPinnedEl = null;
  function ensureStatusPopover() {
    if (_stPopEl && document.body.contains(_stPopEl)) return _stPopEl;
    _stPopEl = document.getElementById('ddStatusHoverPop');
    if (!_stPopEl) {
      _stPopEl = document.createElement('div');
      _stPopEl.id = 'ddStatusHoverPop';
      _stPopEl.setAttribute('role', 'tooltip');
      document.body.appendChild(_stPopEl);
    }
    return _stPopEl;
  }

  function showStatusPopover(badgeEl, pin) {
    if (!badgeEl) return;
    if (typeof document !== 'undefined' && document.body && document.body.classList.contains('dd-settlement-open')) { hideStatusPopover(true); return; }
    var info = resolvePillTooltip(badgeEl);
    if (!info || (!info.label && !info.desc && !info.html)) return;
    var pop = ensureStatusPopover();
    pop.textContent = '';
    pop.style.maxHeight = 'calc(100dvh - 20px)';
    pop.style.overflowY = 'auto';
    if (info.labelHtml || info.label) {
      var b = document.createElement('b');
      if (info.labelHtml) b.innerHTML = info.labelHtml;
      else b.textContent = info.label;
      pop.appendChild(b);
    }
    if (info.desc) {
      var d = document.createElement('div');
      d.className = 'dd-stp-desc';
      d.textContent = info.desc;
      pop.appendChild(d);
    }
    if (info.html) {
      var h = document.createElement('div');
      h.className = 'dd-stp-rich';
      h.innerHTML = info.html;
      pop.appendChild(h);
    }
    try { var _dt = document.getElementById('ddDesktopHoverTip'); if (_dt) _dt.classList.add('hidden'); } catch (_) {}
    pop.classList.add('visible');
    if (pin) _stPopPinnedEl = badgeEl;
    var rect = badgeEl.getBoundingClientRect ? badgeEl.getBoundingClientRect() : { left: 16, top: 80, bottom: 100, width: 60 };
    var vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 390;
    var vh = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 844;
    pop.style.display = '';
    pop.removeAttribute('aria-hidden');
    pop.style.left = '8px';
    pop.style.top = '8px';
    var popW = pop.offsetWidth || 260;
    var popH = pop.offsetHeight || 64;
    var left = Math.max(8, Math.min(vw - popW - 8, rect.left + rect.width / 2 - popW / 2));
    var top = rect.top - popH - 8;
    if (top < 8) top = rect.bottom + 8;
    // Anti-overlap guard against active combat skill banners (#ddStoryboardBanner, #narrationBanner.show, .dd-ambush-banner)
    try {
      var _bNodes = document.querySelectorAll('#ddStoryboardBanner, #narrationBanner.show, .dd-ambush-banner, #stageBanner.show, #combatBanner.show, .dd-intent-pill');
      var _intersects = function (l1, t1, w1, h1, r2) {
        return !(l1 + w1 <= r2.left - 4 || l1 >= r2.right + 4 || t1 + h1 <= r2.top - 4 || t1 >= r2.bottom + 4);
      };
      for (var _bi = 0; _bi < _bNodes.length; _bi++) {
        var _bn = _bNodes[_bi];
        if (!_bn || !_bn.getBoundingClientRect) continue;
        var _cs = window.getComputedStyle ? window.getComputedStyle(_bn) : null;
        if (_cs && (_cs.display === 'none' || _cs.visibility === 'hidden' || parseFloat(_cs.opacity || '1') < 0.08)) continue;
        var _br = _bn.getBoundingClientRect();
        if (_br.width < 12 || _br.height < 8) continue;
        if (_intersects(left, top, popW, popH, _br)) {
          var _aboveTop = _br.top - popH - 8;
          var _belowTop = _br.bottom + 8;
          if (_aboveTop >= 8) top = _aboveTop;
          else if (_belowTop + popH <= vh - 8) top = _belowTop;
          else top = Math.max(8, Math.min(vh - popH - 8, _belowTop));
        }
      }
    } catch (_ovErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ovErr); }
    if (top + popH > vh - 8) top = Math.max(8, vh - popH - 8);
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(Math.max(8, top)) + 'px';
  }

  function hideStatusPopover(force) {
    if (!force && _stPopPinnedEl) return;
    _stPopPinnedEl = null;
    if (_stPopEl) _stPopEl.classList.remove('visible');
  }

  function findTooltipTarget(node) {
    if (!node || !node.closest) return null;
    return node.closest('.st-vfx-badge[data-st-label], #unitDetailModal .detail-pill, [data-st-label], [data-set-id], .eq-crafted-badge, .eq-class-relic-badge, .eq-infuse-badge, #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse), #stageFloor .boss-unit:not(.dead):not(.corpse)');
  }

  var TELEGRAPH_COUNTERS = Object.freeze({
    boss_phase2: {
      zh: '👑 首领二阶段狂暴：优先破甲/减伤，留爆发技能斩杀',
      en: '👑 Boss Phase 2 Enrage: Prioritize Guard/Mitigation & Burst'
    },
    telegraph_charge: {
      zh: '⚠️ 蓄力预警：可眩晕/位移打断，或提前举盾减伤',
      en: '⚠️ Telegraph Charge: Stun, Displace, or Guard now!'
    },
    backline_caster: {
      zh: '🎯 后排威胁：拉拽至前排或点杀，阻断压力/毒伤循环',
      en: '🎯 Backline Threat: Pull forward or snipe to stop stress/DOT'
    },
    frontline_cleave: {
      zh: '🛡️ 前排重击：推后错位或开格挡/闪避化解劈砍',
      en: '🛡️ Frontline Cleave: Knockback or Guard/Dodge to mitigate'
    }
  });


  var RESIST_META_C6 = {
    burn:   { icon: '', zh: '灼烧', en: 'Burn' },
    bleed:  { icon: '', zh: '流血', en: 'Bleed' },
    blight: { icon: '', zh: '剧毒', en: 'Blight' },
    stun:   { icon: '', zh: '眩晕', en: 'Stun' },
    debuff: { icon: '', zh: '减益', en: 'Debuff' },
    move:   { icon: '', zh: '位移', en: 'Move' }
  };

  function formatEnemyWeaknessSummary(enemy, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') return { weaknesses: [], strengths: [], summaryText: '' };
    var res = enemy.res || enemy.resists || enemy.resist || {};
    var entries = Object.keys(RESIST_META_C6).map(function (k) {
      var raw = res[k];
      if (raw === undefined && k === 'blight' && res.poison !== undefined) raw = res.poison;
      var val = Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : 30;
      var m = RESIST_META_C6[k];
      return { key: k, val: val, label: m.icon + (en ? m.en : m.zh) + '(' + val + '%)' };
    });
    entries.sort(function (a, b) { return a.val - b.val; });
    var weaknesses = entries.filter(function (e) { return e.val <= 40; }).slice(0, 2);
    var strengths = entries.filter(function (e) { return e.val >= 75; }).reverse().slice(0, 2);
    var parts = [];
    if (weaknesses.length) {
      parts.push((en ? 'Weak: ' : '弱点：') + weaknesses.map(function (x) { return x.label; }).join(' / '));
    }
    if (strengths.length) {
      parts.push((en ? 'High Res: ' : '高抗：') + strengths.map(function (x) { return x.label; }).join(' / '));
    }
    return {
      weaknesses: weaknesses,
      strengths: strengths,
      summaryText: parts.join(' · ')
    };
  }

  function formatBossPhaseReadinessSummary(enemy, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') return null;
    var isBoss = !!(enemy.isBoss || enemy.tier === 'boss' || enemy.role === 'boss' || (enemy.id && String(enemy.id).indexOf('boss') !== -1));
    if (!isBoss) return null;
    var maxHp = Math.max(1, Number(enemy.maxHp || enemy.hp || (enemy.stats && enemy.stats.hp) || 1));
    var curHp = Math.max(0, Number(enemy.hp != null ? enemy.hp : maxHp));
    var hpPct = Math.round((curHp / maxHp) * 100);
    var p2Threshold = Math.max(20, Math.min(75, Number(enemy.phase2HpPct || 50)));
    var inPhase2 = !!(enemy.phase2 || enemy.bossPhase === 2 || hpPct <= p2Threshold);
    var nearPhase2 = !inPhase2 && (hpPct - p2Threshold <= 15);
    var wk = formatEnemyWeaknessSummary(enemy, en);
    var phaseTag;
    if (inPhase2) {
      phaseTag = en ? ('🔥 BOSS P2 ACTIVE (' + hpPct + '% HP)') : ('🔥 Boss二阶段已激活（' + hpPct + '%血）');
    } else if (nearPhase2) {
      phaseTag = en
        ? ('⚠️ Near P2 (' + hpPct + '%→' + p2Threshold + '%): Shield/Heal before pushing!')
        : ('⚠️ 濒临二阶段（' + hpPct + '%→' + p2Threshold + '%）：先补护盾/减压再压血！');
    } else {
      phaseTag = en
        ? ('👑 BOSS P1 (' + hpPct + '% HP · P2 @ ' + p2Threshold + '%)')
        : ('👑 Boss一阶段（' + hpPct + '%血 · ' + p2Threshold + '%触发二阶段）');
    }
    var uMech = null;
    if (enemy && enemy.id) {
      if (global.DDBossUniqueMechsP1 && typeof global.DDBossUniqueMechsP1.getBossUniqueMechP1 === 'function') {
        uMech = global.DDBossUniqueMechsP1.getBossUniqueMechP1(enemy.id);
      }
      if (!uMech && global.DDBossUniqueMechsP2 && typeof global.DDBossUniqueMechsP2.getBossUniqueMechP2 === 'function') {
        uMech = global.DDBossUniqueMechsP2.getBossUniqueMechP2(enemy.id);
      }
    }
    var fullText = wk && wk.summaryText ? (phaseTag + ' · ' + wk.summaryText) : phaseTag;
    if (uMech && (uMech.nameZh || uMech.nameEn)) {
      var _umName = en ? (uMech.nameEn || uMech.nameZh) : (uMech.nameZh || uMech.nameEn);
      var _umCp = en ? (uMech.counterplayEn || uMech.counterplayZh) : uMech.counterplayZh;
      fullText += ' · ' + (uMech.icon || '👑') + ' ' + _umName + (_umCp ? (en ? (' (Counter: ' + _umCp + ')') : ('（应对：' + _umCp + '）')) : '');
    }
    return {
      isBoss: true,
      uniqueMech: uMech,
      hpPct: hpPct,
      phase2ThresholdPct: p2Threshold,
      phase: inPhase2 ? 2 : 1,
      nearPhase2: nearPhase2,
      weaknesses: wk ? wk.weaknesses : [],
      strengths: wk ? wk.strengths : [],
      text: fullText,
      telegraphPreviewHtml: ((global.DDMechUiBridge && typeof global.DDMechUiBridge.renderBossTelegraphPreviewHtml === 'function')
        ? global.DDMechUiBridge.renderBossTelegraphPreviewHtml(enemy, enemy.region || enemy.regionId || '')
        : '') + ((global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function')
        ? global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(enemy)
        : '') + ((global.DDM5PrimitivesHudAudio && typeof global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml === 'function')
        ? global.DDM5PrimitivesHudAudio.renderUnitPrimitivesTooltipHtml((global.DDAppState && global.DDAppState.combat) || null, enemy)
        : '') + ((global.DDM5ApexBossSubrules && typeof global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml === 'function')
        ? global.DDM5ApexBossSubrules.renderApexBossSubruleTooltipHtml(enemy)
        : '')
    };
  }

  function resolveEnemyTelegraphHint(unitOrEl, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!unitOrEl) return null;
    var isPhase2 = false, isTele = false, pos = -1, isBoss = false;
    if (unitOrEl.classList && typeof unitOrEl.getAttribute === 'function') {
      isPhase2 = unitOrEl.classList.contains('act-boss-phase2') || unitOrEl.getAttribute('data-boss-phase') === '2';
      isTele = unitOrEl.classList.contains('act-telegraph') || unitOrEl.getAttribute('data-telegraph') === '1';
      isBoss = unitOrEl.classList.contains('boss-unit') || unitOrEl.getAttribute('data-is-boss') === '1';
      var pAttr = unitOrEl.getAttribute('data-pos');
      if (pAttr !== null && pAttr !== '') pos = parseInt(pAttr, 10);
    } else if (typeof unitOrEl === 'object') {
      isPhase2 = !!(unitOrEl.phase2 || unitOrEl.bossPhase === 2);
      isTele = !!(unitOrEl.telegraph || unitOrEl.charging || unitOrEl.intent === 'telegraph');
      isBoss = !!unitOrEl.isBoss;
      if (typeof unitOrEl.pos === 'number') pos = unitOrEl.pos;
    }
    var key = null;
    if (isPhase2) key = 'boss_phase2';
    else if (isTele) key = 'telegraph_charge';
    else if (pos >= 2) key = 'backline_caster';
    else if (isBoss || pos === 0 || pos === 1) key = 'frontline_cleave';
    if (!key) return null;
    var spec = (typeof key === 'string' && Object.prototype.hasOwnProperty.call(TELEGRAPH_COUNTERS, key)) ? TELEGRAPH_COUNTERS[key] : null; if (!spec) return null;
    return { key: key, text: en ? spec.en : spec.zh };
  }

  function syncTelegraphCounterStrip() {
    try {
      var strip = document.getElementById('ddFormulaStrip');
      if (!strip) return false;
      var existing = strip.querySelector('.dd-telegraph-counter-chip');
      var teleEl = document.querySelector('#stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse)[data-telegraph="1"], #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse).act-telegraph, #stageFloor .dd-unit:not(.hero-unit):not(.dead):not(.corpse).act-boss-phase2');
      if (!teleEl) {
        if (existing && existing.remove) existing.remove();
        return false;
      }
      var hint = resolveEnemyTelegraphHint(teleEl);
      if (!hint) return false;
      if (!existing) {
        existing = document.createElement('span');
        existing.className = 'dd-fm-chip dd-telegraph-counter-chip';
        strip.appendChild(existing);
      }
      existing.textContent = hint.text;
      try {
        var liveC = (global.DDAppState && global.DDAppState.combat) || (global.G && global.G.expedition && global.G.expedition.combat) || global.combat || null;
        var bossUnit = (liveC && Array.isArray(liveC.enemies))
          ? liveC.enemies.find(function (u) { return u && !u.dead && !u.isCorpse && (u.isBoss || u.tier === 'boss'); })
          : null;
        var bpChip = strip.querySelector('.dd-boss-phase-chip');
        var bpInfo = bossUnit ? formatBossPhaseReadinessSummary(bossUnit) : null;
        if (bpInfo && bpInfo.text) {
          if (!bpChip) {
            bpChip = document.createElement('span');
            bpChip.className = 'dd-fm-chip dd-boss-phase-chip';
            strip.appendChild(bpChip);
          }
          bpChip.textContent = bpInfo.text;
          var bossPrevEl = strip.querySelector('.dd-boss-mech-preview');
          if (bossPrevEl && bossPrevEl.remove) bossPrevEl.remove();
        } else if (bpChip && bpChip.remove) {
          bpChip.remove();
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      strip.classList.add('visible');
      return true;
    } catch (_) { return false; }
  }

  function init() {
    if (global.__ddCombatTooltipInit) return;
    global.__ddCombatTooltipInit = true;
    try {
      injectStyles();
      function handleSkillTarget(ev) {
        var _lc = (global.DDAppState && global.DDAppState.combat) || null;
        var _curAct = _lc && (_lc.activeActor || (typeof _lc.turnIdx === 'number' && Array.isArray(_lc.turnQueue) ? _lc.turnQueue[_lc.turnIdx] : null));
        if (_curAct && _curAct.side === 'enemy') return;
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow [data-sk]') : null;
        if (btn && btn.disabled) return;
        if (btn && btn.dataset && btn.dataset.sk) renderForSkill(btn.dataset.sk);
      }
      document.addEventListener('mouseover', handleSkillTarget, true);
      document.addEventListener('click', handleSkillTarget, true);
      document.addEventListener('focusin', handleSkillTarget, true);

      // Desktop hover & focus
      document.addEventListener('mouseover', function (ev) {
        var b = findTooltipTarget(ev && ev.target);
        if (b) showStatusPopover(b, false);
        else if (!_stPopPinnedEl) hideStatusPopover(false);
      }, true);
      document.addEventListener('focusin', function (ev) {
        var b = findTooltipTarget(ev && ev.target);
        if (b) showStatusPopover(b, false);
      }, true);

      // Mobile tap & desktop click toggle + click-outside dismiss
      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target;
        if (_stPopEl && tgt && _stPopEl.contains && _stPopEl.contains(tgt)) return;
        var b = findTooltipTarget(tgt);
        if (b) {
          if (_stPopPinnedEl === b && _stPopEl && _stPopEl.classList.contains('visible')) {
            hideStatusPopover(true);
          } else {
            showStatusPopover(b, true);
          }
          return;
        }
        hideStatusPopover(true);
      }, true);
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('ui:clear_dungeon_overlays', function () {
          try { hideStatusPopover(true); var fs = document.getElementById('ddFormulaStrip'); if (fs) fs.classList.remove('visible'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        });
      }

      document.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Escape') hideStatusPopover(true);
      }, true);
      document.addEventListener('scroll', function () { hideStatusPopover(true); }, true);

      // Keyboard 1-5 skill focus/select ergonomics when in Dungeon view
      document.addEventListener('keydown', function (ev) {
        if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (!/^[1-5]$/.test(ev.key)) return;
        var dv = document.getElementById('dungeonView');
        if (!dv || dv.classList.contains('hidden')) return;
        var btns = document.querySelectorAll('#hudSkillRow [data-sk]');
        var idx = parseInt(ev.key, 10) - 1;
        if (btns && btns[idx] && !btns[idx].disabled) {
          try { btns[idx].focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          if (btns[idx].dataset && btns[idx].dataset.sk) renderForSkill(btns[idx].dataset.sk);
        }
      });

      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('stage:rendered', function () { syncTelegraphCounterStrip(); });
        global.DDEvents.on('combat:boss_phase2', function () { syncTelegraphCounterStrip(); });
        var _turnStripCtx = null;
        global.DDEvents.on('combat:turn_start', function (ev) {
          if (!ev || !ev.actor) return;
          try {
            var _turnEn = (typeof ev.forceEn === 'boolean') ? ev.forceEn : isEnglish();
            _turnStripCtx = { actor: ev.actor, allies: ev.allies || [], enemies: ev.enemies || [] };
            syncTurnTacticalStrip(ev.actor, ev.allies || [], ev.enemies || [], { forceEn: _turnEn });
            var _sk0 = ev.skill || (ev.actor.skills && ev.actor.skills[0]);
            if (_sk0 && ev.enemies && ev.enemies.length) {
              var _rec = recommendBestTargetForSkill(_sk0, ev.enemies, _turnEn);
              var _tgt = (_rec && _rec.target) || ev.enemies[0];
              computeReactionChainPreview(ev.actor, _sk0, _tgt, ev.allies || []);
              if (_tgt && _tgt.elements) {
                var _ek = Object.keys(_tgt.elements).find(function (k) { return _tgt.elements[k] > 0; });
                if (_ek) formatAnchorNextTriggerHint(_ek, _turnEn);
              }
            }
          } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
        });
        global.DDEvents.on('sanctuary:lang_change', function () {
          try {
            syncTelegraphCounterStrip();
            if (_turnStripCtx) {
              syncTurnTacticalStrip(_turnStripCtx.actor, _turnStripCtx.allies, _turnStripCtx.enemies, { forceEn: isEnglish() });
            }
            if (_lastSkillId) renderForSkill(_lastSkillId);
          } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
        });
      }

      // Live re-render active formula strip on language toggle
      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
        if (tgt && _lastSkillId) setTimeout(function () { renderForSkill(_lastSkillId); }, 30);
      }, true);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function recommendBestTargetForSkill(skill, enemies, forceEn) {
    if (!skill || !Array.isArray(enemies) || enemies.length === 0) return null;
    var en = typeof forceEn === 'boolean' ? forceEn : isEnglish();
    var targetRanks = Array.isArray(skill.targetRanks) ? skill.targetRanks : null;
    var best = null;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead || e.isCorpse || (typeof e.hp === 'number' && e.hp <= 0)) continue;
      if (targetRanks && typeof e.rank === 'number' && targetRanks.indexOf(e.rank) === -1) continue;
      var score = 0;
      var tags = [];
      var reasonsZh = [];
      var reasonsEn = [];
      var rxPrev = resolveSkillReactionPreview(skill, [e], en);
      if (rxPrev && rxPrev.tier === 'triple') {
        score += 50;
        tags.push('triple_rx');
        reasonsZh.push('触发三元素终极反应');
        reasonsEn.push('Triggers Triple Reaction');
      } else if (rxPrev && rxPrev.tier === 'dual') {
        score += 28;
        tags.push('dual_rx');
        reasonsZh.push('触发双元素反应');
        reasonsEn.push('Triggers Dual Reaction');
      }
      if (e.telegraph || e.bossTelegraph) {
        var _skEffs = Array.isArray(skill.effects) ? skill.effects : [];
        var _canCounterTg = _skEffs.some(function (ef) {
          return ef && (ef.type === 'stun' || ef.type === 'pull' || ef.type === 'push' || ef.type === 'mark' || ef.type === 'shuffle');
        }) || !!(rxPrev && (rxPrev.tier === 'dual' || rxPrev.tier === 'triple'));
        if (_canCounterTg) {
          score += 38;
          tags.push('telegraph_counter');
          var _tgZh = (e.bossTelegraph && e.bossTelegraph.zh) ? ('【' + e.bossTelegraph.zh + '】') : '蓄力预告';
          reasonsZh.push('⚡ 可直接反制' + _tgZh);
          reasonsEn.push('⚡ Directly Counters Telegraph');
        } else {
          score += 16;
          tags.push('telegraph');
          reasonsZh.push('蓄力目标集火');
          reasonsEn.push('Focus Telegraph Target');
        }
      }
      var maxHp = (e.maxHp || (e.stats && e.stats.maxHp) || 1);
      if ((e.marked && e.marked > 0) || (typeof e.hp === 'number' && e.hp / maxHp <= 0.30)) {
        score += 15;
        tags.push('execute');
        reasonsZh.push('残血/标记集火');
        reasonsEn.push('Execute / Marked');
      }
      var _dispEffs = Array.isArray(skill.effects) ? skill.effects : [];
      var _hasPull = _dispEffs.some(function (ef) { return ef && ef.type === 'pull'; });
      var _hasPush = _dispEffs.some(function (ef) { return ef && ef.type === 'push'; });
      if ((_hasPull && typeof e.rank === 'number' && e.rank >= 3) || (_hasPush && typeof e.rank === 'number' && e.rank <= 2)) {
        score += 14;
        tags.push('displace');
        reasonsZh.push(_hasPull ? '🔀 拉拽后排破阵（命中/闪避-8）' : '🔀 击退前排破阵（命中/闪避-8）');
        reasonsEn.push(_hasPull ? '🔀 Pull Backline (Disrupt -8 ACC/DODGE)' : '🔀 Push Frontline (Disrupt -8 ACC/DODGE)');
      }
      var wk = formatEnemyWeaknessSummary(e, en);
      var skEls = _extractSkillCanonElems(skill).map(function (k) { return k === 'poison' ? 'blight' : k; });
      if (wk && Array.isArray(wk.weaknesses) && skEls.length && wk.weaknesses.some(function (w) { return skEls.indexOf(w.key) !== -1; })) {
        score += 10;
        tags.push('weakness');
        reasonsZh.push('克制目标弱抗');
        reasonsEn.push('Exploits Weakness');
      }
      var uid = e.uid || e.id || ('e_' + i);
      if (!best || score > best.score) {
        best = {
          bestTargetUid: uid,
          score: score,
          tags: tags,
          reasonZh: reasonsZh.length ? reasonsZh.join(' · ') : '常规最优目标',
          reasonEn: reasonsEn.length ? reasonsEn.join(' · ') : 'Best available target'
        };
      }
    }
    return best;
  }

  function _lookupImplicitDefLocal(impId) {
    if (typeof impId !== 'string' || !impId) return null;
    var mdb = (typeof global !== 'undefined' && global.DD_MYTHIC_IMPLICIT_BY_ID) ? global.DD_MYTHIC_IMPLICIT_BY_ID : null;
    if (mdb && Object.prototype.hasOwnProperty.call(mdb, impId)) return mdb[impId];
    var ldb = (typeof global !== 'undefined' && global.DD_IMPLICIT_BY_ID) ? global.DD_IMPLICIT_BY_ID : null;
    if (ldb && Object.prototype.hasOwnProperty.call(ldb, impId)) return ldb[impId];
    return null;
  }

  function resolveBossImplicitTooltip(impOrItem, forceEn) {
    if (global.DDMechUiBridge && typeof global.DDMechUiBridge.getGearMechMeta === 'function') {
      var _gm = global.DDMechUiBridge.getGearMechMeta(impOrItem);
      if (_gm) {
        var _enGm = Boolean(forceEn || isEnglish());
        return {
          id: _gm.uniqueMechId,
          label: _enGm ? ('[Unique Mech · ' + (_gm.hookEn || _gm.hook || _gm.hookZh) + '] ' + (_gm.nameEn || _gm.name)) : ('【独有机制 · ' + _gm.hookZh + '】' + _gm.name),
          desc: (_enGm ? (_gm.regionEn || _gm.region || _gm.regionZh) : _gm.regionZh) + ' · ' + (_enGm ? (_gm.nameEn || _gm.name) : _gm.name),
          badgeHtml: global.DDMechUiBridge.renderGearMechBadgeHtml(impOrItem)
        };
      }
    }
    var impId = (impOrItem && typeof impOrItem === 'object') ? impOrItem.implicitId : impOrItem;
    var im = _lookupImplicitDefLocal(impId);
    if (!im) return null;
    var isMythic = String(im.id || '').indexOf('myt_') === 0;
    var roleZh = im.role === 'weapon' ? '武器位' : (im.role === 'accessory' ? '饰品位' : '防具位');
    var roleEn = im.role === 'weapon' ? 'Weapon' : (im.role === 'accessory' ? 'Accessory' : 'Armor');
    var kindZh = isMythic ? '神话词条' : '原生基底';
    var kindEn = isMythic ? 'Mythic Implicit' : 'Implicit';
    var _enImp = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var descZh = (im.desc || '') + '（同基底不叠加，多区域混搭可叠加不同机制）';
    var descEn = (im.descEn || im.desc || '') + ' [Non-stacking per hero]';
    return {
      id: im.id,
      region: im.region || '',
      role: im.role || '',
      isMythic: isMythic,
      label: _enImp ? ((im.icon || '') + ' ' + (im.en || im.zh) + ' (' + roleEn + ' ' + kindEn + ')') : ((im.icon || '') + ' ' + im.zh + ' · ' + roleZh + kindZh),
      desc: _enImp ? descEn : descZh,
      descZh: descZh
    };
  }

  function formatUnitActiveImplicitsSummary(unit, forceEn) {
    if (!unit || typeof unit !== 'object') return null;
    var eqById = (typeof global !== 'undefined' && global.DD_EQUIP_BY_ID) ? global.DD_EQUIP_BY_ID : {};
    var seen = Object.create(null);
    var ids = [];
    var pushId = function (id) {
      if (typeof id === 'string' && id && !seen[id] && _lookupImplicitDefLocal(id)) {
        seen[id] = true;
        ids.push(id);
      }
    };
    if (unit.eqBonus && Array.isArray(unit.eqBonus.implicits)) {
      for (var i = 0; i < unit.eqBonus.implicits.length; i++) pushId(unit.eqBonus.implicits[i]);
    }
    if (unit.equipment && typeof unit.equipment === 'object') {
      var slots = Object.keys(unit.equipment);
      for (var s = 0; s < slots.length; s++) {
        var raw = unit.equipment[slots[s]];
        var it = (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(eqById, raw)) ? eqById[raw] : raw;
        if (it && typeof it === 'object' && it.implicitId) pushId(it.implicitId);
      }
    }
    if (!ids.length) return null;
    var isEn = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var items = ids.map(function (id) {
      var im = _lookupImplicitDefLocal(id);
      return { id: im.id, region: im.region || '', role: im.role || '', icon: im.icon || '👑', zh: im.zh || im.id, desc: im.desc || '' };
    });
    var preview = items.slice(0, 3).map(function (x) { return x.icon + x.zh; }).join(' · ');
    var extra = items.length > 3 ? (' +' + (items.length - 3)) : '';
    return {
      count: items.length,
      ids: ids,
      items: items,
      text: isEn
        ? ('👑 Implicits (' + items.length + '): ' + preview + extra)
        : ('👑 区域基底(' + items.length + '): ' + preview + extra)
    };
  }

  function formatAnchorNextTriggerHint(anchorElem, forceEn) {
    if (typeof anchorElem !== 'string' || !anchorElem) return null;
    var getHints = (typeof global !== 'undefined' && typeof global.getAnchorTriggerHints === 'function') ? global.getAnchorTriggerHints : null;
    if (!getHints) return null;
    var h = getHints(anchorElem);
    if (!h || !h.dual || !h.dual.length) return null;
    var isEn = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var map = isEn ? ELEM_LABELS_EN : ELEM_LABELS_ZH;
    var anchorLbl = (map && Object.prototype.hasOwnProperty.call(map, anchorElem)) ? map[anchorElem] : anchorElem;
    var dualParts = h.dual.map(function (d) {
      var tl = (map && Object.prototype.hasOwnProperty.call(map, d.trigger)) ? map[d.trigger] : d.trigger;
      return isEn ? (tl + ' (' + d.mult + 'x)') : (tl + '→' + d.name);
    });
    return {
      anchor: anchorElem,
      dualTriggers: h.dual.map(function (d) { return d.trigger; }),
      tripleCount: h.triple ? h.triple.length : 0,
      text: isEn
        ? ('Anchor [' + anchorLbl + '] → Dual: ' + dualParts.join(' / ') + ' (+' + (h.triple ? h.triple.length : 0) + ' Triples)')
        : ('先手【' + anchorLbl + '】→ 接 ' + dualParts.join(' / ') + '（另有' + (h.triple ? h.triple.length : 0) + '组三元素终极）')
    };
  }

  function computeSurvivalTriageBanner(allies, opts) {
    var list = Array.isArray(allies) ? allies.filter(function (u) { return u && u.alive !== false; }) : [];
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var deathsDoor = [];
    var criticalHp = [];
    var highStress = [];
    var resolveRisk = [];
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      var nm = _unitName(u, isEn ? 'Hero' : '英雄');
      var hp = Number(u.hp);
      var maxHp = Math.max(1, Number(u.maxHp || (u.stats && u.stats.maxHp) || 1));
      var stress = Number(u.stress || 0);
      if (Number.isFinite(hp) && hp <= 0) deathsDoor.push(nm);
      else if (Number.isFinite(hp) && (hp / maxHp) <= 0.25) criticalHp.push(nm);
      if (Number.isFinite(stress) && stress >= 150) highStress.push(nm);
      else if (Number.isFinite(stress) && stress >= 82 && !u.resolveState) resolveRisk.push(nm);
    }
    var torchVal = (opts && typeof opts.torch === 'number' && Number.isFinite(opts.torch)) ? opts.torch : null;
    var lowTorch = (torchVal !== null && torchVal <= 25);
    var severity = 'ok';
    var partsZh = [];
    var partsEn = [];
    if (deathsDoor.length) {
      severity = 'critical';
      partsZh.push('☠ 死门急救：' + deathsDoor.join('、'));
      partsEn.push("☠ Death's Door: " + deathsDoor.join(', '));
    }
    if (criticalHp.length) {
      if (severity !== 'critical') severity = 'warn';
      partsZh.push('🩸 残血警戒：' + criticalHp.join('、'));
      partsEn.push('🩸 Low HP: ' + criticalHp.join(', '));
    }
    if (highStress.length) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('🧠 崩溃临界：' + highStress.join('、'));
      partsEn.push('🧠 Stress Critical: ' + highStress.join(', '));
    }
    if (resolveRisk.length) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('⚡ 折磨临爆：' + resolveRisk.join('、'));
      partsEn.push('⚡ Resolve Check Soon: ' + resolveRisk.join(', '));
    }
    if (lowTorch) {
      if (severity === 'ok') severity = 'warn';
      partsZh.push('🕯 漆黑高压（火把 ' + Math.round(torchVal) + ' · 敌伤+15%/压力+35%）');
      partsEn.push('🕯 Pitch Black (Torch ' + Math.round(torchVal) + ' · +15% Foe DMG/+35% Stress)');
    }
    var textZh = partsZh.length ? partsZh.join(' · ') : '✅ 全队血线与理智稳定';
    var textEn = partsEn.length ? partsEn.join(' · ') : '✅ Party HP & sanity stable';
    return {
      severity: severity,
      deathsDoor: deathsDoor,
      criticalHp: criticalHp,
      highStress: highStress,
      resolveRisk: resolveRisk,
      lowTorch: lowTorch,
      textZh: textZh,
      textEn: textEn,
      text: isEn ? textEn : textZh
    };
  }

  function computeTurnTacticalHint(actor, allies, enemies, opts) {
    if (!actor || !Array.isArray(actor.skills) || !actor.skills.length) return null;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var aliveAllies = Array.isArray(allies) ? allies.filter(function (u) { return u && u.alive !== false; }) : [];
    var aliveFoes = Array.isArray(enemies) ? enemies.filter(function (u) { return u && u.alive !== false; }) : [];
    var allSkills = actor.skills.filter(function (s) { return s && s.id; });
    if (!allSkills.length) return null;
    var skills = (typeof actor.rank === 'number')
      ? allSkills.filter(function (s) { return !Array.isArray(s.fromRanks) || s.fromRanks.indexOf(actor.rank) !== -1; })
      : allSkills;
    if (!skills.length) {
      var prefTxt = (Array.isArray(actor.prefRanks) && actor.prefRanks.length) ? ('（推荐 ' + actor.prefRanks.join('/') + ' 号位）') : '';
      return {
        priority: 'reposition',
        skillId: null,
        skillName: isEn ? 'Move' : '换位',
        targetUid: actor.uid || actor.id || null,
        targetName: _unitName(actor, ''),
        reasonZh: '🔄 当前 ' + actor.rank + ' 号位无可用技能 · 优先【换位】归位' + prefTxt,
        reasonEn: '🔄 Out of position (Rank ' + actor.rank + ') · Reposition to restore skills',
        text: isEn
          ? ('🔄 Out of position (Rank ' + actor.rank + ') · Reposition to restore skills')
          : ('🔄 当前 ' + actor.rank + ' 号位无可用技能 · 优先【换位】归位' + prefTxt)
      };
    }

    function _hasEff(sk, types) {
      if (!sk) return false;
      if (types.indexOf(sk.type) !== -1) return true;
      var effs = Array.isArray(sk.effects) ? sk.effects : [];
      for (var i = 0; i < effs.length; i++) {
        if (effs[i] && types.indexOf(effs[i].type) !== -1) return true;
      }
      return false;
    }

    // Priority 1: Death's Door or critical HP <= 28% ally rescue
    var urgentAlly = null;
    for (var ai = 0; ai < aliveAllies.length; ai++) {
      var a = aliveAllies[ai];
      var hp = Number(a.hp);
      var mhp = Math.max(1, Number(a.maxHp || (a.stats && a.stats.maxHp) || 1));
      if (Number.isFinite(hp) && (hp <= 0 || hp / mhp <= 0.28)) {
        if (!urgentAlly || hp < Number(urgentAlly.hp)) urgentAlly = a;
      }
    }
    if (urgentAlly) {
      var healSk = skills.find(function (s) { return _hasEff(s, ['heal', 'healAll', 'hot', 'guard']); });
      if (healSk) {
        var an = _unitName(urgentAlly, _isEnTip() ? 'Ally' : '队友');
        var sn = isEn ? (healSk.en_name || healSk.nameEn || healSk.en || healSk.name || healSk.id) : (healSk.zh || healSk.name || healSk.id);
        return {
          priority: 'rescue',
          skillId: healSk.id,
          skillName: sn,
          targetUid: urgentAlly.uid || urgentAlly.id || null,
          targetName: an,
          reasonZh: '🛡 优先用「' + sn + '」急救濒危队友 ' + an,
          reasonEn: '🛡 Rescue ' + an + ' with ' + sn,
          text: isEn ? ('🛡 Rescue ' + an + ' with ' + sn) : ('🛡 优先用「' + sn + '」急救濒危队友 ' + an)
        };
      }
    }

    // Priority 2: Preemptive stress relief (>=82 before 100 Resolve Check, or >=150 before 200 Heart Attack)
    var stressedAlly = aliveAllies.find(function (u) {
      var st = Number(u.stress || 0);
      return (!u.resolveState && st >= 82) || st >= 150;
    });
    if (stressedAlly) {
      var calmSk = skills.find(function (s) { return _hasEff(s, ['stressHeal', 'sot']); });
      if (calmSk) {
        var cn = _unitName(stressedAlly, _isEnTip() ? 'Ally' : '队友');
        var csn = isEn ? (calmSk.en_name || calmSk.nameEn || calmSk.en || calmSk.name || calmSk.id) : (calmSk.zh || calmSk.name || calmSk.id);
        return {
          priority: 'stress_relief',
          skillId: calmSk.id,
          skillName: csn,
          targetUid: stressedAlly.uid || stressedAlly.id || null,
          targetName: cn,
          reasonZh: '🧠 用「' + csn + '」稳住高压队友 ' + cn,
          reasonEn: '🧠 Calm high-stress ' + cn + ' with ' + csn,
          text: isEn ? ('🧠 Calm high-stress ' + cn + ' with ' + csn) : ('🧠 用「' + csn + '」稳住高压队友 ' + cn)
        };
      }
    }

    // Priority 3: Interrupt telegraphing / Phase-2 Boss
    var teleFoe = aliveFoes.find(function (e) { return !!(e.telegraph || e.bossTelegraph || e.charging || (Number(e.bossPhase || 1) >= 2)); });
    if (teleFoe) {
      var cntSk = skills.find(function (s) { return _hasEff(s, ['stun', 'pull', 'push', 'guard', 'blind', 'mark', 'sunder']); });
      if (cntSk) {
        var fn = _unitName(teleFoe, _isEnTip() ? 'Enemy' : '强敌');
        var fsn = isEn ? (cntSk.en_name || cntSk.nameEn || cntSk.en || cntSk.name || cntSk.id) : (cntSk.zh || cntSk.name || cntSk.id);
        return {
          priority: 'counter_telegraph',
          skillId: cntSk.id,
          skillName: fsn,
          targetUid: teleFoe.uid || teleFoe.id || null,
          targetName: fn,
          reasonZh: '⚠ 用「' + fsn + '」反制蓄力目标 ' + fn,
          reasonEn: '⚠ Counter telegraphing ' + fn + ' with ' + fsn,
          text: isEn ? ('⚠ Counter telegraphing ' + fn + ' with ' + fsn) : ('⚠ 用「' + fsn + '」反制蓄力目标 ' + fn)
        };
      }
    }

    // Priority 3.5: Relight torch in Pitch Black (<= 25) if hero has a torchDelta skill
    if (opts && typeof opts.torch === 'number' && opts.torch <= 25) {
      var torchSk = skills.find(function (s) { return _hasEff(s, ['torchDelta']); });
      if (torchSk) {
        var tsn = isEn ? (torchSk.en_name || torchSk.nameEn || torchSk.en || torchSk.name || torchSk.id) : (torchSk.zh || torchSk.name || torchSk.id);
        return {
          priority: 'torch_relight',
          skillId: torchSk.id,
          skillName: tsn,
          targetUid: actor.uid || actor.id || null,
          targetName: _unitName(actor, ''),
          reasonZh: '🕯 漆黑高压（火把 ' + Math.round(opts.torch) + '）· 用「' + tsn + '」补火稳住压力',
          reasonEn: '🕯 Pitch Black (Torch ' + Math.round(opts.torch) + ') · Cast ' + tsn + ' to restore light',
          text: isEn
            ? ('🕯 Pitch Black (Torch ' + Math.round(opts.torch) + ') · Cast ' + tsn + ' to restore light')
            : ('🕯 漆黑高压（火把 ' + Math.round(opts.torch) + '）· 用「' + tsn + '」补火稳住压力')
        };
      }
    }

    // Priority 4: Detonate Triple or Dual elemental reaction on alive enemies
    var bestRx = null;
    for (var si = 0; si < skills.length; si++) {
      var rxP = resolveSkillReactionPreview(skills[si], aliveFoes, isEn);
      if (rxP) {
        var score = (rxP.tier === 'triple' ? 100 : 50) + Number(rxP.mult || 1) * 10;
        if (!bestRx || score > bestRx.score) {
          bestRx = { skill: skills[si], rx: rxP, score: score };
        }
      }
    }
    if (bestRx) {
      var rsn = isEn ? (bestRx.skill.en_name || bestRx.skill.nameEn || bestRx.skill.en || bestRx.skill.name || bestRx.skill.id) : (bestRx.skill.zh || bestRx.skill.name || bestRx.skill.id);
      var rxName = bestRx.rx.name || bestRx.rx.id || 'Reaction';
      var rxNameEn = bestRx.rx.nameEn || bestRx.rx.en || rxName;
      var tierTagZh = bestRx.rx.tier === 'triple' ? '三元素终极' : '双元素';
      var tierTagEn = bestRx.rx.tier === 'triple' ? 'Triple' : 'Dual';
      var tgtFoe = aliveFoes[0] || null;
      return {
        priority: bestRx.rx.tier === 'triple' ? 'triple_reaction' : 'dual_reaction',
        skillId: bestRx.skill.id,
        skillName: rsn,
        reactionId: bestRx.rx.id || null,
        reactionName: isEn ? rxNameEn : rxName,
        targetUid: tgtFoe ? (tgtFoe.uid || tgtFoe.id || null) : null,
        targetName: tgtFoe ? _unitName(tgtFoe, '') : '',
        reasonZh: '⚡ 施放「' + rsn + '」引爆' + tierTagZh + '【' + rxName + '】',
        reasonEn: '⚡ Cast ' + rsn + ' to trigger ' + tierTagEn + ' [' + rxNameEn + ']',
        text: isEn ? ('⚡ Cast ' + rsn + ' to trigger ' + tierTagEn + ' [' + rxNameEn + ']') : ('⚡ 施放「' + rsn + '」引爆' + tierTagZh + '【' + rxName + '】')
      };
    }

    // Priority 5: Focus fire lowest HP alive enemy
    if (aliveFoes.length) {
      var atkSk = skills.find(function (s) { return s.type !== 'heal' && s.type !== 'buff' && s.type !== 'guard'; }) || skills[0];
      var lowFoe = aliveFoes.slice().sort(function (a, b) { return (Number(a.hp) || 0) - (Number(b.hp) || 0); })[0];
      var asn = isEn ? (atkSk.en_name || atkSk.nameEn || atkSk.en || atkSk.name || atkSk.id) : (atkSk.zh || atkSk.name || atkSk.id);
      var lfn = _unitName(lowFoe, _isEnTip() ? 'Target' : '目标');
      return {
        priority: 'focus_fire',
        skillId: atkSk.id,
        skillName: asn,
        targetUid: lowFoe.uid || lowFoe.id || null,
        targetName: lfn,
        reasonZh: '[集火] 用「' + asn + '」压低 ' + lfn,
        reasonEn: '[Focus] ' + lfn + ' with ' + asn,
        text: isEn ? ('[Focus] ' + lfn + ' with ' + asn) : ('[集火] 用「' + asn + '」压低 ' + lfn)
      };
    }
    return null;
  }

  function computeEncounterThreatPriority(enemies, opts) {
    var list = Array.isArray(enemies) ? enemies : [];
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var alive = list.filter(function (e) {
      return e && !e.dead && !e.isCorpse && e.alive !== false && (Number(e.hp) > 0 || e.hp === undefined);
    });
    if (!alive.length) {
      return {
        count: 0,
        topTarget: null,
        ranked: [],
        summaryZh: '✅ 场上暂无存活敌方威胁',
        summaryEn: '✅ No active enemy threats',
        summaryText: isEn ? '✅ No active enemy threats' : '✅ 场上暂无存活敌方威胁'
      };
    }

    var ranked = alive.map(function (e, idx) {
      var score = 20;
      var tagsZh = [];
      var tagsEn = [];
      var isBoss = !!(e.isBoss || e.tier === 'boss');
      var isElite = !!(e.isElite || e.tier === 'elite');
      var isPhase2 = !!(e.phase2 || e.bossPhase === 2);
      var isTele = !!(e.telegraph || e.charging || e.intent === 'telegraph' || e.telegraphSkill);
      var arch = String(e.archetype || e.role || '').toLowerCase();
      var _rawMhp = Number(e.maxHp || (e.stats && e.stats.maxHp) || e.hp);
      var mhp = (Number.isFinite(_rawMhp) && _rawMhp > 0) ? _rawMhp : 1;
      var _rawHp = (e.hp !== undefined) ? Number(e.hp) : mhp;
      var hp = Number.isFinite(_rawHp) ? Math.max(0, Math.min(mhp, _rawHp)) : mhp;
      var hpPct = Math.round((hp / mhp) * 100);
      var isStunned = !!(e.stunned || (Array.isArray(e.statuses) && e.statuses.some(function (s) { return s && (s.type === 'stun' || s.id === 'stun'); })));

      if (isBoss) { score += 90; tagsZh.push('Boss'); tagsEn.push('Boss'); }
      if (isPhase2) { score += 35; tagsZh.push('二阶段'); tagsEn.push('P2'); }
      if (isTele) { score += 75; tagsZh.push('蓄力预警'); tagsEn.push('Telegraph'); }
      if (arch.indexOf('stress') >= 0 || arch.indexOf('caster') >= 0) {
        score += 55; tagsZh.push('压力施法'); tagsEn.push('Stress Caster');
      } else if (arch.indexOf('heal') >= 0 || arch.indexOf('support') >= 0) {
        score += 48; tagsZh.push('治疗辅助'); tagsEn.push('Healer');
      } else if (arch.indexOf('blight') >= 0 || arch.indexOf('marksman') >= 0 || arch.indexOf('ranged') >= 0 || arch.indexOf('backline') >= 0) {
        score += 38; tagsZh.push('后排输出'); tagsEn.push('Backline DPS');
      } else if (isElite) {
        score += 25; tagsZh.push('精英'); tagsEn.push('Elite');
      } else {
        score += 15;
      }

      if (hpPct <= 35) { score += 30; tagsZh.push('可斩杀'); tagsEn.push('Execute'); }
      else if (hpPct <= 60) { score += 12; }
      if (isStunned) { score -= 20; tagsZh.push('已眩晕'); tagsEn.push('Stunned'); }

      return {
        uid: e.uid || e.id || ('enemy_' + idx),
        name: _unitName(e, 'Enemy ' + (idx + 1)),
        rank: Number(e.rank || (idx + 1)),
        hpPct: hpPct,
        score: score,
        tagsZh: tagsZh,
        tagsEn: tagsEn
      };
    });

    ranked.sort(function (a, b) { return b.score - a.score || a.hpPct - b.hpPct; });
    var top = ranked[0];
    var topReasonZh = top.tagsZh.length ? ('（' + top.tagsZh.slice(0, 2).join('/') + '）') : '';
    var topReasonEn = top.tagsEn.length ? (' (' + top.tagsEn.slice(0, 2).join('/') + ')') : '';
    var summaryZh = '[集火] 优先目标：' + top.name + topReasonZh + ' [' + top.hpPct + '%HP]';
    var summaryEn = '[Focus] First: ' + top.name + topReasonEn + ' [' + top.hpPct + '% HP]';
    return {
      count: ranked.length,
      topTarget: top,
      ranked: ranked,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function syncTurnTacticalStrip(actor, allies, enemies, opts) {
    if (typeof document === 'undefined') return null;
    if (actor && actor.side === 'enemy') {
      try { var _fsEn = document.getElementById('ddFormulaStrip'); if (_fsEn) _fsEn.innerHTML = ''; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var _aliveEn = Array.isArray(enemies) ? enemies.filter(function (e) { return e && !e.dead && !e.isCorpse && (e.hp == null || e.hp > 0); }) : [];
    if (!_aliveEn.length) {
      var _oldHost = document.getElementById('ddTurnTacticalStrip');
      if (_oldHost) { _oldHost.innerHTML = ''; _oldHost.style.display = 'none'; }
      return null;
    }
    var hint = computeTurnTacticalHint(actor, allies, enemies, opts);
    var triage = computeSurvivalTriageBanner(allies, opts);
    var host = document.getElementById('ddTurnTacticalStrip');
    if (!host) {
      var anchor = document.getElementById('hudCenterCol') || document.getElementById('hudPanel') || document.body;
      if (!anchor || !anchor.appendChild) return { hint: hint, triage: triage, mounted: false };
      host = document.createElement('div');
      host.id = 'ddTurnTacticalStrip';
      host.setAttribute('role', 'status');
      host.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:5px 10px;margin:4px 0;border-radius:8px;background:rgba(15,18,28,0.88);border:1px solid rgba(148,163,184,0.28);font-size:11.5px;color:#e2e8f0;';
      anchor.appendChild(host);
    }
    if (host && host.style && host.style.display === 'none') host.style.display = 'flex';
    var threat = computeEncounterThreatPriority(enemies, opts);
    var initiative = computeInitiativeOrderPreview(allies, enemies, opts);
    var bossPace = (global.DDCombat && typeof global.DDCombat.evaluateBossEncounterPacing === 'function')
      ? global.DDCombat.evaluateBossEncounterPacing({ heroes: allies, enemies: enemies, round: (opts && opts.round) || 1 }, opts)
      : null;
    var riskForecast = (global.DDCombat && typeof global.DDCombat.computeUpcomingTurnRiskForecast === 'function')
      ? global.DDCombat.computeUpcomingTurnRiskForecast({
          heroes: allies,
          enemies: enemies,
          turnQueue: (opts && opts.turnQueue) || null,
          round: (opts && opts.round) || 1
        }, opts)
      : null;
    var parts = [];
    var _ddHero = (Array.isArray(allies) ? allies : []).find(function (h) {
      return h && !h.dead && !h.isCorpse && (h.deathsDoor || (h.hp || 0) <= 0);
    });
    if (_ddHero) {
      var _isEnDd = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
      var _ddName = _isEnDd ? (_ddHero.en_name || _ddHero.zh_name || 'Hero') : (_ddHero.zh_name || _ddHero.en_name || '英雄');
      parts.push(_isEnDd
        ? ('☠️ DEATH\'S DOOR: Heal ' + _ddName + ' NOW!')
        : ('☠️ 死门急救: 立即治疗 ' + _ddName + '！'));
    }
    var _haHero = (Array.isArray(allies) ? allies : []).find(function (h) {
      return h && !h.dead && !h.isCorpse && (h.stress || 0) >= 165;
    });
    if (_haHero) {
      var _isEnHa = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
      var _haName = _isEnHa ? (_haHero.en_name || _haHero.zh_name || 'Hero') : (_haHero.zh_name || _haHero.en_name || '英雄');
      parts.push(_isEnHa
        ? ('💔 HEART ATTACK RISK: ' + _haName + ' (' + Math.round(_haHero.stress || 0) + '/200)')
        : ('💔 心脏病发临界: ' + _haName + ' (' + Math.round(_haHero.stress || 0) + '/200)'));
    }
    if (riskForecast && riskForecast.riskLevel === 'critical' && riskForecast.summaryText) parts.push(riskForecast.summaryText);
    if (triage && triage.severity !== 'ok' && triage.text) parts.push(triage.text);
    if (bossPace && bossPace.hasBoss && bossPace.phase !== 'steady' && bossPace.summaryText) parts.push(bossPace.summaryText);
    if (riskForecast && riskForecast.riskLevel === 'warning' && riskForecast.summaryText) parts.push(riskForecast.summaryText);
    if (initiative && initiative.fastInterruptors && initiative.fastInterruptors.length && initiative.summaryText) parts.push(initiative.summaryText);
    else if (threat && threat.count >= 2 && threat.summaryText) parts.push(threat.summaryText);
    var _oopEnemy = (Array.isArray(enemies) ? enemies : []).find(function (e) {
      if (!e || e.dead || e.isCorpse) return false;
      if ((e.displacedTurns || 0) > 0) return true;
      return Array.isArray(e.prefRanks) && e.prefRanks.length > 0 && e.prefRanks.indexOf(e.rank) === -1;
    });
    if (_oopEnemy) {
      var _isEnOop = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
      var _oopName = _isEnOop ? (_oopEnemy.en_name || _oopEnemy.zh_name || 'Enemy') : (_oopEnemy.zh_name || _oopEnemy.en_name || '敌方');
      parts.push(_isEnOop
        ? ('🔀 OUT OF POS: ' + _oopName + '(R' + (_oopEnemy.rank || 1) + ') -8 ACC/-8 DODGE')
        : ('🔀 失位破绽: ' + _oopName + '(R' + (_oopEnemy.rank || 1) + ') 命中/闪避-8'));
    }
    var _execEnemy = (Array.isArray(enemies) ? enemies : []).find(function (e) {
      return e && !e.dead && !e.isCorpse && (e.maxHp || 0) > 0 && ((e.hp || 0) / e.maxHp) <= 0.25 && (e.hp || 0) > 0;
    });
    if (_execEnemy) {
      var _isEnEx = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
      var _exName = _isEnEx ? (_execEnemy.en_name || _execEnemy.zh_name || 'Enemy') : (_execEnemy.zh_name || _execEnemy.en_name || '敌方');
      parts.push(_isEnEx
        ? ('[Execute] FINISH OFF: ' + _exName + ' (' + Math.ceil(_execEnemy.hp || 1) + ' HP)')
        : ('[斩杀窗口] 集火 ' + _exName + ' (' + Math.ceil(_execEnemy.hp || 1) + ' HP)'));
    }
    var _isEnH19 = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var _liveEnemies = (Array.isArray(enemies) ? enemies : []).filter(function (e) { return e && !e.dead && !e.isCorpse; });
    var _doomedEnemy = _liveEnemies.find(function (e) {
      if (!Array.isArray(e.dots) || !e.dots.length || (e.hp || 0) <= 0) return false;
      var tick = e.dots.reduce(function (s, d) { return s + ((d && (d.dur || 0) > 0) ? (Number(d.dmg) || 0) : 0); }, 0);
      return tick >= (e.hp || 0);
    });
    if (_doomedEnemy) {
      var _dn = _isEnH19 ? (_doomedEnemy.en_name || _doomedEnemy.zh_name || 'Enemy') : (_doomedEnemy.zh_name || _doomedEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('☠️ DOOMED: ' + _dn + ' dies to DOT (switch target)') : ('☠️ 毒火必死: ' + _dn + '(下回合跳死，可转火)'));
    }
    var _ripEnemy = _liveEnemies.find(function (e) { return e.riposte && (e.riposte.turns || 0) > 0; });
    if (_ripEnemy) {
      var _rn = _isEnH19 ? (_ripEnemy.en_name || _ripEnemy.zh_name || 'Enemy') : (_ripEnemy.zh_name || _ripEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('⚔️ RIPOSTE ACTIVE: ' + _rn + ' will counterattack') : ('⚔️ 反击警戒: ' + _rn + '(攻击将遭反击)'));
    }
    var _stEnemy = _liveEnemies.find(function (e) { return (e.stealth || 0) > 0; });
    if (_stEnemy) {
      var _sn = _isEnH19 ? (_stEnemy.en_name || _stEnemy.zh_name || 'Enemy') : (_stEnemy.zh_name || _stEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('👁️ STEALTHED: ' + _sn + ' (use AoE/destealth)') : ('👁️ 潜行目标: ' + _sn + '(需反隐或群体技)'));
    }
    var _mkEnemy = _liveEnemies.find(function (e) { return (e.marked || 0) > 0; });
    var _hasMarkSkill = actor && Array.isArray(actor.skills) && actor.skills.some(function (sk) {
      return sk && Array.isArray(sk.effects) && sk.effects.some(function (ef) { return ef && ef.type === 'bonusVsMarked'; });
    });
    if (_mkEnemy && _hasMarkSkill) {
      var _mn = _isEnH19 ? (_mkEnemy.en_name || _mkEnemy.zh_name || 'Enemy') : (_mkEnemy.zh_name || _mkEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('[Marked] ' + _mn + ' (bonus dmg ready)') : ('[印记] ' + _mn + '（触发印记增伤）'));
    }
    var _triRxEnemy = _liveEnemies.find(function (e) {
      if (!e.elements || typeof e.elements !== 'object') return false;
      return Object.keys(e.elements).filter(function (k) { return (e.elements[k] || 0) > 0; }).length >= 2;
    });
    if (_triRxEnemy) {
      var _tn = _isEnH19 ? (_triRxEnemy.en_name || _triRxEnemy.zh_name || 'Enemy') : (_triRxEnemy.zh_name || _triRxEnemy.en_name || '敌方');
      parts.push(_isEnH19 ? ('⚡ TRIPLE RX READY: ' + _tn + ' (2 elements primed)') : ('⚡ 三元引爆就绪: ' + _tn + '(已有2层元素，补第3元素触发三元反应)'));
    }
    var _regObj = opts && opts.region;
    var _regGimObj = _regObj && (_regObj.gimmick || _regObj.mechanic);
    if (_regGimObj && _regGimObj.id === 'frostbite' && (opts && typeof opts.torch === 'number' ? opts.torch : 60) < (_regGimObj.lowTorchThreshold || 50)) {
      parts.push(_isEnH19 ? '❄️ FROSTBITE: Low torch (-2 SPD party, raise torch!)' : '❄️ 极寒霜蚀: 低光全队速-2，建议提光破寒');
    }
    var _tgBoss = _liveEnemies.find(function (e) { return e && (e.tier === 'boss' || e.isBoss) && e.bossTelegraph; });
    if (_tgBoss && _tgBoss.bossTelegraph) {
      var _tbn = _isEnH19 ? (_tgBoss.en_name || _tgBoss.zh_name || 'Boss') : (_tgBoss.zh_name || _tgBoss.en_name || 'Boss');
      var _tgn = _isEnH19 ? (_tgBoss.bossTelegraph.en || _tgBoss.bossTelegraph.id || 'Charge') : (_tgBoss.bossTelegraph.zh || _tgBoss.bossTelegraph.id || '蓄力');
      parts.push(_isEnH19
        ? ('⚡ TELEGRAPH: ' + _tbn + ' · ' + _tgn + ' (stun/move to expose!)')
        : ('⚡ 蓄力预警: ' + _tbn + ' · ' + _tgn + '（眩晕/位移打断→破绽易伤）'));
    }
    var _p2Boss = _liveEnemies.find(function (e) {
      if (!(e.tier === 'boss' || e.isBoss) || (e.phase || 1) >= 2 || !(e.maxHp > 0)) return false;
      var r = (e.hp || 0) / e.maxHp;
      return r > 0.50 && r <= 0.62;
    });
    if (_p2Boss) {
      var _bn = _isEnH19 ? (_p2Boss.en_name || _p2Boss.zh_name || 'Boss') : (_p2Boss.zh_name || _p2Boss.en_name || 'Boss');
      parts.push(_isEnH19 ? ('🔥 PHASE 2 IMMINENT: ' + _bn + ' (hold stun/move counter)') : ('🔥 Boss二阶段临界: ' + _bn + '(即将蓄力，预留控制/位移反制)'));
    }
    var _curHeroB1 = (actor && !actor.dead) ? actor : null;
    if (_curHeroB1 && global.DDCombat && typeof global.DDCombat.getHeroSignatureBadge === 'function') {
      var _sbB1 = global.DDCombat.getHeroSignatureBadge(_curHeroB1, { heroes: allies, enemies: enemies, torch: (opts && opts.torch) || 60 }, _isEnH19);
      if (_sbB1 && _sbB1.ready) parts.push(_sbB1.icon + ' ' + _sbB1.label);
    }
    if (hint && hint.text) parts.push(hint.text);
    host.textContent = parts.join('  |  ');
    host.style.display = parts.length ? 'flex' : 'none';
    if (host.dataset && riskForecast) host.dataset.riskLevel = riskForecast.riskLevel || 'low';
    return { hint: hint, triage: triage, threat: threat, initiative: initiative, bossPace: bossPace, riskForecast: riskForecast, mounted: true, text: host.textContent };
  }

  function computeReactionChainPreview(actor, skill, target, allies, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var resolveRx = (global.DDReactions && typeof global.DDReactions.resolveOrderedReaction === 'function')
      ? global.DDReactions.resolveOrderedReaction
      : (typeof global.resolveOrderedReaction === 'function' ? global.resolveOrderedReaction : null);
    var ELEM_NORM = { fire: 'burn', burn: 'burn', ice: 'freeze', freeze: 'freeze', thunder: 'shock', shock: 'shock', blight: 'poison', poison: 'poison', sunder: 'bleed', bleed: 'bleed', void: 'curse', curse: 'curse' };
    var normElem = function (e) {
      var k = String(e || '').toLowerCase();
      if (global.DD_ELEMENTS && Object.prototype.hasOwnProperty.call(global.DD_ELEMENTS, k)) return k;
      var mapped = Object.prototype.hasOwnProperty.call(ELEM_NORM, k) ? ELEM_NORM[k] : null;
      if (mapped && (!global.DD_ELEMENTS || Object.prototype.hasOwnProperty.call(global.DD_ELEMENTS, mapped))) return mapped;
      return Object.prototype.hasOwnProperty.call(ELEM_LABELS_ZH, k) ? k : null;
    };
    var empty = {
      willTrigger: false,
      tier: 'none',
      reactionId: null,
      reactionNameZh: '',
      reactionNameEn: '',
      existingElems: [],
      skillElem: null,
      tripleFollowUps: [],
      summaryZh: '',
      summaryEn: '',
      summaryText: ''
    };
    if (!skill || !target || target.dead) return empty;
    var skillElem = skill.elem || skill.element || (Array.isArray(skill.tags) ? skill.tags.find(function (t) { return ELEM_LABELS_ZH && Object.prototype.hasOwnProperty.call(ELEM_LABELS_ZH, t); }) : null);
    skillElem = normElem(skillElem);
    if (!skillElem) return empty;

    var existing = [];
    if (Array.isArray(target.elemStack)) {
      for (var i = 0; i < target.elemStack.length; i++) {
        var e = target.elemStack[i];
        var ek = (typeof e === 'string') ? e : (e && e.elem);
        var nek = normElem(ek);
        if (nek && existing.indexOf(nek) === -1) existing.push(nek);
      }
    } else if (target.elems && typeof target.elems === 'object') {
      var keys = Object.keys(target.elems);
      for (var j = 0; j < keys.length; j++) {
        var nek2 = normElem(keys[j]);
        if (target.elems[keys[j]] > 0 && nek2 && existing.indexOf(nek2) === -1) existing.push(nek2);
      }
    }
    var seq = existing.slice();
    if (seq.indexOf(skillElem) === -1) seq.push(skillElem);

    var resolved = null;
    if (seq.length >= 2 && resolveRx) {
      try { resolved = resolveRx(seq); } catch (_) { resolved = null; }
    }
    var tier = 'prime';
    var rxId = null, rxZh = '', rxEn = '';
    if (resolved) {
      tier = (seq.length >= 3 || resolved.tier === 3 || resolved.isTriple) ? 'triple' : 'dual';
      rxId = resolved.id || resolved.key || null;
      rxZh = String(resolved.zh || resolved.nameZh || resolved.name || rxId || '');
      rxEn = String(resolved.en || resolved.nameEn || resolved.name || rxId || '');
    }

    var followUps = [];
    if (seq.length === 2 && Array.isArray(allies) && resolveRx) {
      for (var a = 0; a < allies.length; a++) {
        var mate = allies[a];
        if (!mate || mate.dead || (actor && mate.uid && actor.uid && mate.uid === actor.uid)) continue;
        var skills = Array.isArray(mate.skills) ? mate.skills : [];
        for (var s = 0; s < skills.length; s++) {
          var sk = skills[s];
          var me = normElem(sk && (sk.elem || sk.element));
          if (!me || seq.indexOf(me) !== -1) continue;
          try {
            var tri = resolveRx(seq.concat([me]));
            if (tri) {
              followUps.push({
                heroName: _unitName(mate, 'Ally'),
                skillName: _unitName(sk, ''),
                elem: me,
                tripleId: tri.id || tri.key || null,
                tripleNameZh: String(tri.zh || tri.nameZh || tri.name || ''),
                tripleNameEn: String(tri.en || tri.nameEn || tri.name || '')
              });
              break;
            }
          } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }
    }

    var elemZh = ELEM_LABELS_ZH[skillElem] || skillElem;
    var elemEn = ELEM_LABELS_EN[skillElem] || skillElem;
    var summaryZh = '';
    var summaryEn = '';
    if (tier === 'triple') {
      summaryZh = '🌟 触发三重反应【' + rxZh + '】';
      summaryEn = '🌟 Triggers Triple Reaction [' + rxEn + ']';
    } else if (tier === 'dual') {
      summaryZh = '⚡ 触发双重反应【' + rxZh + '】' + (followUps.length ? (' · 下步可接 ' + followUps[0].heroName + ' 触发三重【' + followUps[0].tripleNameZh + '】') : '');
      summaryEn = '⚡ Triggers Dual Reaction [' + rxEn + ']' + (followUps.length ? (' · Follow-up: ' + followUps[0].heroName + ' -> [' + followUps[0].tripleNameEn + ']') : '');
    } else {
      summaryZh = '🔸 挂载元素【' + elemZh + '】' + (followUps.length ? (' · 下步可接 ' + followUps[0].heroName + ' 触发三重【' + followUps[0].tripleNameZh + '】') : '（等待下个元素触发反应）');
      summaryEn = '🔸 Primes [' + elemEn + ']' + (followUps.length ? (' · Follow-up: ' + followUps[0].heroName + ' -> [' + followUps[0].tripleNameEn + ']') : ' (ready for follow-up reaction)');
    }
    return {
      willTrigger: tier === 'dual' || tier === 'triple',
      tier: tier,
      reactionId: rxId,
      reactionNameZh: rxZh,
      reactionNameEn: rxEn,
      existingElems: existing,
      skillElem: skillElem,
      tripleFollowUps: followUps,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeInitiativeOrderPreview(allies, enemies, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var list = [];
    var pushSide = function (arr, side) {
      if (!Array.isArray(arr)) return;
      for (var i = 0; i < arr.length; i++) {
        var u = arr[i];
        if (!u || typeof u !== 'object' || u.dead) continue;
        var rawSpd = (u.stats && u.stats.spd != null) ? u.stats.spd : (u.spd != null ? u.spd : 5);
        var spd = Number.isFinite(Number(rawSpd)) ? Math.max(0, Math.min(99, Number(rawSpd))) : 5;
        list.push({
          uid: String(u.uid || u.id || (side + '_' + i)),
          name: _unitName(u, 'Unit'),
          side: side,
          spd: spd,
          isTelegraphing: !!(u.telegraph || u.chargingSkill || u.nextTelegraph)
        });
      }
    };
    pushSide(allies, 'ally');
    pushSide(enemies, 'enemy');
    list.sort(function (a, b) { return b.spd - a.spd || (a.side === 'ally' ? -1 : 1); });

    var enemiesBeforeFirstAlly = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].side === 'ally') break;
      enemiesBeforeFirstAlly++;
    }
    var fastInterruptors = [];
    var teleIdx = -1;
    for (var j = 0; j < list.length; j++) {
      if (list[j].side === 'enemy' && list[j].isTelegraphing) { teleIdx = j; break; }
    }
    if (teleIdx > 0) {
      for (var k = 0; k < teleIdx; k++) {
        if (list[k].side === 'ally') fastInterruptors.push(list[k].name);
      }
    }
    var orderZh = list.slice(0, 4).map(function (x) { return (x.side === 'ally' ? '🟢' : '🔴') + x.name + '(' + x.spd + ')'; }).join(' → ');
    var orderEn = list.slice(0, 4).map(function (x) { return (x.side === 'ally' ? '🟢' : '🔴') + x.name + '(' + x.spd + ')'; }).join(' -> ');
    var summaryZh = '⏱️ 行动序预览：' + (orderZh || '无存活单位') + (fastInterruptors.length ? (' · 可抢先打断：' + fastInterruptors[0]) : '');
    var summaryEn = '⏱️ Initiative Order: ' + (orderEn || 'No living units') + (fastInterruptors.length ? (' · Can interrupt first: ' + fastInterruptors[0]) : '');
    return {
      order: list,
      enemiesBeforeFirstAlly: enemiesBeforeFirstAlly,
      fastInterruptors: fastInterruptors,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  var AFFIX_COUNTER_TIPS = {
    resilient: {
      zh: '韧皮（暴伤-40%）：改用持续流血/中毒/元素反应绕开暴击减免',
      en: 'Resilient (-40% crit dmg): Pivot to DoTs or Elemental Reactions'
    },
    plated: {
      zh: '硬化甲壳（每回合2层护壳）：优先破甲/高穿甲技或元素反应破壳',
      en: 'Plated (2 shells/turn): Strip with Sunder, >=35% Armor Pen, or Reactions'
    },
    hex_feedback: {
      zh: '咒印反噬（受反应/连击反噬+4压）：用高单发直伤点杀，避免高频刮痧',
      en: 'Hex Feedback (+4 stress on combo): Burst with heavy single-hit nukes'
    },
    true_sight: {
      zh: '真视猎杀（无视30%闪避且命中高闪+6压）：改用护盾/格挡/减伤替代堆闪避',
      en: 'True Sight (ignores 30% dodge): Use Guard/Block/PROT instead of Dodge'
    }
  };

  function resolveEnemyAffixCounterTooltip(enemy, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') {
      return { ok: false, affixes: [], tips: [], weakestRes: null, bossWarning: '', summaryText: '' };
    }
    var rawAff = Array.isArray(enemy.affixes) ? enemy.affixes : [];
    var affixes = [];
    var tips = [];
    for (var i = 0; i < rawAff.length; i++) {
      var aid = typeof rawAff[i] === 'string' ? rawAff[i] : '';
      if (aid && Object.prototype.hasOwnProperty.call(AFFIX_COUNTER_TIPS, aid)) {
        affixes.push(aid);
        tips.push(isEn ? AFFIX_COUNTER_TIPS[aid].en : AFFIX_COUNTER_TIPS[aid].zh);
      }
    }
    var resMap = (enemy.res && typeof enemy.res === 'object') ? enemy.res : {};
    var resKeys = ['bleed', 'blight', 'burn', 'stun', 'move'];
    var resNamesZh = { bleed: '流血', blight: '中毒', burn: '灼烧', stun: '眩晕', move: '位移' };
    var weakestRes = null;
    var minVal = Infinity;
    for (var r = 0; r < resKeys.length; r++) {
      var rk = resKeys[r];
      if (!Object.prototype.hasOwnProperty.call(resMap, rk)) continue;
      var rv = Number(resMap[rk]);
      if (Number.isFinite(rv) && rv < minVal) {
        minVal = rv;
        weakestRes = { key: rk, val: Math.round(rv), labelZh: resNamesZh[rk] || rk };
      }
    }
    var hp = Number.isFinite(Number(enemy.hp)) ? Number(enemy.hp) : 0;
    var maxHp = Number.isFinite(Number(enemy.maxHp)) && Number(enemy.maxHp) > 0 ? Number(enemy.maxHp) : 1;
    var hpPct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
    var bossWarning = '';
    if (enemy.tier === 'boss') {
      if (hpPct <= 55 && hpPct > 45) {
        bossWarning = isEn ? '⚠️ Boss near 50% Phase-2 threshold — hold Guard/Heal!' : '⚠️ 首领逼近 50% 二阶段阈值，建议预留护盾/群疗！';
      } else if (hpPct <= 50) {
        bossWarning = isEn ? '[Enrage] Boss Phase-2 — prioritize burst & cleanse!' : '[狂暴] 首领已入二阶段，优先集火斩杀与清异常！';
      }
    }
    var parts = [];
    if (bossWarning) parts.push(bossWarning);
    if (tips.length) parts.push(tips[0]);
    if (weakestRes) {
      parts.push(isEn
        ? ('[Weakness] Resist: ' + weakestRes.key + ' (' + weakestRes.val + '%)')
        : ('[弱点] 最低抗性：' + weakestRes.labelZh + ' (' + weakestRes.val + '%)'));
    }
    return {
      ok: true,
      affixes: affixes,
      tips: tips,
      weakestRes: weakestRes,
      hpPct: hpPct,
      bossWarning: bossWarning,
      summaryText: parts.join(' · ')
    };
  }

  function computeSkillHoverReactionPreview(skill, target, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!skill || typeof skill !== 'object' || !target || typeof target !== 'object') {
      return { willTrigger: false, reaction: null, incomingElem: null, activeElems: [], badgeText: '', hintText: '' };
    }
    var validElems = { burn: 1, shock: 1, freeze: 1, sunder: 1, poison: 1, bleed: 1, void: 1, curse: 1 };
    var norm = function (k) {
      if (k === 'blight') return 'poison';
      return (typeof k === 'string' && Object.prototype.hasOwnProperty.call(validElems, k)) ? k : null;
    };
    var incomingElem = norm(skill.elem || skill.element);
    if (!incomingElem && Array.isArray(skill.effects)) {
      for (var i = 0; i < skill.effects.length; i++) {
        var ef = skill.effects[i];
        if (!ef || typeof ef !== 'object') continue;
        var cand = norm(ef.elem || ef.element || ef.type);
        if (cand) { incomingElem = cand; break; }
      }
    }
    var activeElems = [];
    if (Array.isArray(target.elemOrder)) {
      for (var j = 0; j < target.elemOrder.length; j++) {
        var ek = norm(target.elemOrder[j]);
        if (ek && activeElems.indexOf(ek) === -1) activeElems.push(ek);
      }
    } else if (target.elements && typeof target.elements === 'object') {
      var ekeys = Object.keys(target.elements);
      for (var m = 0; m < ekeys.length; m++) {
        var ek2 = norm(ekeys[m]);
        if (ek2 && Number(target.elements[ekeys[m]]) > 0 && activeElems.indexOf(ek2) === -1) activeElems.push(ek2);
      }
    }
    if (!incomingElem) {
      return { willTrigger: false, reaction: null, incomingElem: null, activeElems: activeElems, badgeText: '', hintText: '' };
    }
    var seq = activeElems.slice();
    if (seq.indexOf(incomingElem) === -1) seq.push(incomingElem);
    var rx = null;
    if (seq.length >= 2 && typeof global.resolveOrderedReaction === 'function') {
      rx = global.resolveOrderedReaction(seq);
    }
    if (rx && typeof rx === 'object') {
      var tier = (Array.isArray(rx.req) && rx.req.length >= 3) ? 'triple' : 'dual';
      var rName = isEn ? (rx.en || rx.name || rx.id || 'Reaction') : (rx.name || rx.zh || rx.id || '元素反应');
      var badgeText = (tier === 'triple' ? '💥💥 ' : '⚡ ') + rName;
      var _elZhMap = { burn: '灼烧', fire: '灼烧', shock: '感电', thunder: '感电', freeze: '冰冻', ice: '冰冻', sunder: '破甲', bleed: '流血', poison: '中毒', blight: '中毒', void: '虚空', curse: '诅咒' };
      var seqZh = seq.map(function (k) { return _elZhMap[k] || k; });
      var hintText = isEn
        ? ('Triggers ' + (tier === 'triple' ? '3-Elem ' : '2-Elem ') + rName + ' [' + seq.join('→') + ']')
        : ('立即触发' + (tier === 'triple' ? '三元素爆发' : '双元素反应') + '【' + rName + '】(' + seqZh.join('→') + ')');
      return { willTrigger: true, tier: tier, reaction: rx, incomingElem: incomingElem, activeElems: activeElems, badgeText: badgeText, hintText: hintText };
    }
    var _pZhMap = { burn: '灼烧', fire: '灼烧', shock: '感电', thunder: '感电', freeze: '冰冻', ice: '冰冻', sunder: '破甲', bleed: '流血', poison: '中毒', blight: '中毒', void: '虚空', curse: '诅咒' };
    var incZh = _pZhMap[incomingElem] || incomingElem;
    var primeHint = isEn
      ? ('Primes [' + incomingElem + '] aura for next-turn reaction')
      : ('挂上【' + incZh + '】元素印记，下回合可衔接元素反应');
    return { willTrigger: false, tier: 'prime', reaction: null, incomingElem: incomingElem, activeElems: activeElems, badgeText: '★ ' + (isEn ? incomingElem : incZh), hintText: primeHint };
  }


  function _dimFactor(stacks) {
    var s = Math.max(1, Math.min(8, Math.floor(Number(stacks) || 1)));
    if (s <= 1) return 1.0;
    if (s <= 4) return 1.0 + (s - 1) * 0.5;
    return 2.5 + (s - 4) * 0.25;
  }

  function computeUnitHoTSoTForecast(unit, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!unit || typeof unit !== 'object') {
      return { ok: false, nextHeal: 0, nextStressHeal: 0, hotTurns: 0, sotTurns: 0, summaryText: '' };
    }
    var hots = Array.isArray(unit.hots) ? unit.hots : [];
    var sots = Array.isArray(unit.sots) ? unit.sots : [];
    var curseSt = (unit.elements && unit.elements.curse > 0) ? Math.max(1, Number((unit.elemStacks && unit.elemStacks.curse) || 1)) : 0;
    var curseMul = curseSt > 0 ? Math.max(0.25, 1 - 0.16 * _dimFactor(curseSt)) : 1;
    var grievMul = (Number(unit.grievous || 0) > 0) ? 0.55 : 1;

    var nextHeal = 0, hotTurns = 0;
    for (var i = 0; i < hots.length; i++) {
      var h = hots[i];
      if (!h || Number(h.dur || 0) <= 0) continue;
      nextHeal += Math.max(1, Math.round((Number(h.baseVal) || 3) * _dimFactor(h.stacks || 1) * grievMul * curseMul));
      hotTurns = Math.max(hotTurns, Math.floor(Number(h.dur) || 0));
    }
    var nextStressHeal = 0, sotTurns = 0;
    for (var j = 0; j < sots.length; j++) {
      var s = sots[j];
      if (!s || Number(s.dur || 0) <= 0) continue;
      nextStressHeal += Math.max(1, Math.round((Number(s.baseVal) || 4) * _dimFactor(s.stacks || 1)));
      sotTurns = Math.max(sotTurns, Math.floor(Number(s.dur) || 0));
    }
    var parts = [];
    if (nextHeal > 0) {
      parts.push(isEn ? ('💚 Regen +' + nextHeal + ' HP/T (' + hotTurns + 'T' + (grievMul < 1 ? ', Grievous -45%' : '') + ')') : ('💚 下回合回血 +' + nextHeal + '（剩' + hotTurns + '回合' + (grievMul < 1 ? '·重伤-45%' : '') + '）'));
    }
    if (nextStressHeal > 0) {
      parts.push(isEn ? ('🕊️ Calm -' + nextStressHeal + ' Stress/T (' + sotTurns + 'T)') : ('🕊️ 下回合减压 -' + nextStressHeal + '（剩' + sotTurns + '回合）'));
    }
    return {
      ok: true,
      nextHeal: nextHeal,
      nextStressHeal: nextStressHeal,
      hotTurns: hotTurns,
      sotTurns: sotTurns,
      grievousReduced: grievMul < 1,
      curseReduced: curseMul < 1,
      summaryText: parts.join(' · ')
    };
  }


  function escHtml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function renderUnitDetailMechHtml(unit, forceEn) {
    if (!unit || typeof unit !== 'object') return '';
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var isEnemy = unit.side === 'enemy' || unit.tier != null;
    var blocks = [];

    if (!isEnemy) {
      var evoObj = (unit.skillEvolution && typeof unit.skillEvolution === 'object') ? unit.skillEvolution : {};
      var s1Idx = (typeof evoObj.s1Idx === 'number') ? evoObj.s1Idx : -1;
      var s2Idx = (typeof evoObj.s2Idx === 'number') ? evoObj.s2Idx : -1;
      var uCard = (s1Idx >= 0 && global.DDSkillEvolution && typeof global.DDSkillEvolution.getUniqueStage1Card === 'function')
        ? global.DDSkillEvolution.getUniqueStage1Card(unit.id, s1Idx) : null;
      var tShort = (uCard && uCard.tradeoffShort) || '';
      var s2List = (s2Idx >= 0 && global.DDSkillEvolution && typeof global.DDSkillEvolution.getHeroStage2List === 'function')
        ? (global.DDSkillEvolution.getHeroStage2List(unit.id) || []) : [];
      var s2Aw = (s2Idx >= 0 && s2List[s2Idx]) ? s2List[s2Idx] : null;
      var s2Syn = (s2Aw && (s2Aw.synergyHook || s2Aw.desc)) || '';
      if (tShort) {
        blocks.push('<div style="margin-top:4px;font-size:11.5px;color:#fbbf24;">⚠️ <b>' + escHtml(en ? 'Branch Tradeoff' : '流派代价') + '</b>：' + escHtml(tShort) + '</div>');
      }
      if (s2Aw && s2Aw.zh) {
        blocks.push('<div style="margin-top:4px;font-size:11.5px;color:#34d399;">🌟 <b>' + escHtml(en ? 'Stage-2 Awakening' : '二阶觉醒') + '【' + escHtml(s2Aw.zh) + '】</b>' + (s2Syn ? '：' + escHtml(s2Syn) : '') + '</div>');
      }
      var impSum = formatUnitActiveImplicitsSummary(unit, en);
      if (impSum) {
        blocks.push('<div style="margin-top:4px;font-size:11px;color:#fde68a;">👑 <b>' + escHtml(en ? 'Boss Mythic Implicits' : '神话隐含词缀') + '</b>：' + escHtml(impSum) + '</div>');
      }
      var eqMap = (unit.equipment && typeof unit.equipment === 'object') ? unit.equipment : ((unit.equips && typeof unit.equips === 'object') ? unit.equips : ((unit.equip && typeof unit.equip === 'object') ? unit.equip : null));
      if (eqMap && global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function') {
        try {
          var setCnt = {};
          var eqVals = Object.keys(eqMap);
          for (var ei = 0; ei < eqVals.length; ei++) {
            var eqItem = eqMap[eqVals[ei]];
            if (eqItem && eqItem.setId) setCnt[eqItem.setId] = (setCnt[eqItem.setId] || 0) + 1;
          }
          var sIds = Object.keys(setCnt);
          for (var si = 0; si < sIds.length; si++) {
            var sid = sIds[si];
            if (setCnt[sid] >= 2) {
              var mHtml = global.DDMechUiBridge.renderSetOrRelicMechHtml(sid, null);
              if (mHtml) blocks.push('<div style="margin-top:4px;font-size:11px;color:#a5f3fc;">' + mHtml + '</div>');
            }
          }
        } catch (_eS) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eS); }
      }
      var clsKey = unit.id ? ('set_cls_' + unit.id) : '';
      var clsSpec = (clsKey && global.DDRelicMechs && global.DDRelicMechs.CLASS_RELIC_MECHS && global.DDRelicMechs.CLASS_RELIC_MECHS[clsKey]) || null;
      if (clsSpec && clsSpec.name && eqMap && Object.keys(eqMap).some(function (k) { return eqMap[k] && eqMap[k].setId === clsKey; })) {
        var _enRel = isEnglish();
        var relicName = _enRel ? (clsSpec.nameEn || clsSpec.name) : clsSpec.name;
        var relicDesc = _enRel ? (clsSpec.descEn || clsSpec.desc || clsSpec.descZh || '') : (clsSpec.descZh || clsSpec.desc || '');
        var relicCost = _enRel
          ? (clsSpec.costEn ? (' · Cost: ' + clsSpec.costEn) : '')
          : (clsSpec.costZh ? (' · 代价：' + clsSpec.costZh) : '');
        if (relicDesc) {
          blocks.push('<div style="margin-top:4px;font-size:11px;color:#c4b5fd;">🏺 <b>' + escHtml(relicName) + '</b>' + (_enRel ? ': ' : '：') + escHtml(relicDesc + relicCost) + '</div>');
        } else if (global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function') {
          var rHtml = global.DDMechUiBridge.renderSetOrRelicMechHtml(clsKey, null);
          if (rHtml) blocks.push('<div style="margin-top:4px;font-size:11px;color:#c4b5fd;">' + rHtml + '</div>');
        }
      }
    } else {
      if (global.DDM5CombatFeelPolish && typeof global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml === 'function') {
        var cp = global.DDM5CombatFeelPolish.renderBossCounterplayStripHtml(unit);
        if (cp) blocks.push('<div style="margin-bottom:6px;">' + cp + '</div>');
      }
      var isBossUnit = !!(unit.isBoss || unit.tier === 'boss' || /_b\d+$/.test(String(unit.id || unit.bossId || '')));
      if (isBossUnit && global.DDMechUiBridge && typeof global.DDMechUiBridge.renderBossTelegraphPreviewHtml === 'function') {
        try {
          var btHtml = global.DDMechUiBridge.renderBossTelegraphPreviewHtml(unit, unit.region || unit.regionId || '');
          if (btHtml) blocks.push('<div style="margin-top:4px;">' + btHtml + '</div>');
        } catch (_eB) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eB); }
      }
    }

    if (unit.stance && global.DDBattlefieldPrimitives && typeof global.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml === 'function') {
      var stBadge = global.DDBattlefieldPrimitives.renderUnitStanceBadgeHtml(unit);
      if (stBadge) blocks.push('<div style="margin-top:5px;">' + stBadge + '</div>');
    }

    if (!blocks.length) return '';
    return '<div class="trait-inline-box dd-unit-detail-mech-box" style="margin-bottom:10px;border-color:rgba(250,204,21,0.38);">' + blocks.join('') + '</div>';
  }

  function renderHeroSignatureBadgeHtml(u, combat, isEn) {
    var _ce = global.DDCombat || (typeof window !== 'undefined' && window.DDCombat);
    if (!u || !_ce || typeof _ce.getHeroSignatureBadge !== 'function') return '';
    var b = _ce.getHeroSignatureBadge(u, combat, Boolean(isEn));
    if (!b) return '';
    var rawLbl = String(b.label || '').replace(/^[\u2600-\u27BF\uD83C-\uDBFF\uDC00-\uDFFF\uFE0F\s]+/, '').trim() || String(b.label || '');
    var safeLbl = rawLbl.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var safeDesc = String(b.desc || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    var _numM = rawLbl.match(/\d+(?:\/\d+)?/);
    var _shortNum = _numM ? _numM[0].split('/')[0] : '';
    var _icoHtml = (global.DDSkillIcons && typeof global.DDSkillIcons.renderStanceIcon === 'function')
      ? global.DDSkillIcons.renderStanceIcon(b.stanceKey || b.key || (u && u.stance) || (u && u.id) || 'grounded', 15)
      : b.icon;
    return '<span class="u-sig-badge sig-' + b.tone + '" data-st-label="' + safeLbl + '" data-st-desc="' + safeDesc + '" title="' + safeDesc + '">' + _icoHtml + '<span class="u-sig-txt">' + safeLbl + '</span>' + (_shortNum ? '<span class="u-sig-num">' + _shortNum + '</span>' : '') + '</span>';
  }

  global.DDCombatTooltip = {
    isEnglish: isEnglish,
    ELEM_LABELS_ZH: ELEM_LABELS_ZH,
    ELEM_LABELS_EN: ELEM_LABELS_EN,
    STATUS_GLOSSARY: STATUS_GLOSSARY,
    KEYWORD_GLOSSARY: KEYWORD_GLOSSARY,
    computeSkillFormula: computeSkillFormula,
    renderForSkill: renderForSkill,
    TACTICAL_STATUS_HUD: TACTICAL_STATUS_HUD,
    appendTacticalStatuses: appendTacticalStatuses,
    resolvePillTooltip: resolvePillTooltip,
    resolveSetTooltip: resolveSetTooltip,
    showStatusPopover: showStatusPopover,
    hideStatusPopover: hideStatusPopover,
    TELEGRAPH_COUNTERS: TELEGRAPH_COUNTERS,
    resolveEnemyTelegraphHint: resolveEnemyTelegraphHint,
    syncTelegraphCounterStrip: syncTelegraphCounterStrip,
    resolveSkillReactionPreview: resolveSkillReactionPreview,
    formatEnemyWeaknessSummary: formatEnemyWeaknessSummary,
    recommendBestTargetForSkill: recommendBestTargetForSkill,
    resolveBossImplicitTooltip: resolveBossImplicitTooltip,
    formatAnchorNextTriggerHint: formatAnchorNextTriggerHint,
    formatUnitActiveImplicitsSummary: formatUnitActiveImplicitsSummary,
    formatBossPhaseReadinessSummary: formatBossPhaseReadinessSummary,
    computeSurvivalTriageBanner: computeSurvivalTriageBanner,
    computeTurnTacticalHint: computeTurnTacticalHint,
    syncTurnTacticalStrip: syncTurnTacticalStrip,
    renderHeroSignatureBadgeHtml: renderHeroSignatureBadgeHtml,
    computeEncounterThreatPriority: computeEncounterThreatPriority,
    computeReactionChainPreview: computeReactionChainPreview,
    computeInitiativeOrderPreview: computeInitiativeOrderPreview,
    resolveEnemyAffixCounterTooltip: resolveEnemyAffixCounterTooltip,
    computeSkillHoverReactionPreview: computeSkillHoverReactionPreview,
    computeUnitHoTSoTForecast: computeUnitHoTSoTForecast,
    renderUnitDetailMechHtml: renderUnitDetailMechHtml
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
