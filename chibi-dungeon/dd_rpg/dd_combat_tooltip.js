/* Overload Chibi-Dungeon — M12/W3-2 In-Combat Real Affix & Damage Formula Inspector
 * External zero-line mount for index.html. Zero backdrop-filter. Zero blocking modals.
 * Displays live computed damage/heal formula, rank/crit/acc, element combo hint,
 * and active Stage-1/Stage-2 branch doctrine + quirk/path affixes with full ZH/EN parity,
 * colorblind-safe prefixes, and keyboard focusin + 1-5 shortcut ergonomics.
 */
(function (global) {
  'use strict';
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
    } catch (_) {}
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

  function findActiveHeroAndSkill(skillId) {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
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
    } catch (_) {}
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

  function resolveSkillReactionPreview(skill, enemies, forceEn) {
    if (!skill || !skill.element) return null;
    var skElem = ELEM_CANON[String(skill.element).toLowerCase()];
    if (!skElem) return null;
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
        if (ord.indexOf(skElem) === -1) ord.push(skElem);
        var ordMatch = global.resolveOrderedReaction(ord);
        if (ordMatch && (!best || ordMatch.req.length > best.req.length || (ordMatch.req.length === best.req.length && (ordMatch.mult || 0) > (best.mult || 0)))) {
          best = ordMatch;
          continue;
        }
      }
      var marks = {};
      marks[skElem] = true;
      var addFrom = function (src) {
        if (!src) return;
        if (Array.isArray(src)) {
          for (var k = 0; k < src.length; k++) {
            var item = src[k];
            var key = typeof item === 'string' ? item : (item && (item.id || item.type || item.elem));
            var c = key && ELEM_CANON[String(key).toLowerCase()];
            if (c) marks[c] = true;
          }
        } else if (typeof src === 'object') {
          var ks = Object.keys(src);
          for (var j = 0; j < ks.length; j++) {
            var v = src[ks[j]];
            if (v && (v === true || v > 0 || (typeof v === 'object' && (v.turns > 0 || v.stacks > 0)))) {
              var c2 = ELEM_CANON[String(ks[j]).toLowerCase()];
              if (c2) marks[c2] = true;
            }
          }
        }
      };
      addFrom(foe.statuses);
      addFrom(foe.elements);
      addFrom(foe.marks);
      if (Object.keys(marks).length < 2) continue;

      for (var r = 0; r < rxList.length; r++) {
        var rx = rxList[r];
        if (!rx || !Array.isArray(rx.req) || rx.req.indexOf(skElem) === -1) continue;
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
      tier: isTriple ? 'triple' : 'dual',
      mult: best.mult,
      req: best.req.slice(),
      text: en
        ? ('⚗️ [' + (isTriple ? 'TRIPLE RX' : 'RX READY') + '] ' + best.name + ' (' + multTxt + ')')
        : ('⚗️ [' + (isTriple ? '三元素终极预告' : '可引爆反应') + '] ' + best.name + '（' + multTxt + '）')
    };
  }

  function computeSkillFormula(hero, sk, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var skillLv = Math.max(1, Number((hero && hero.skillLv) || 1));
    var lvDmgPct = (skillLv - 1) * 10;
    var lvAccAdd = (skillLv - 1) * 3;

    var prog = (global.DDSystems && global.DDSystems.computeHeroProgressionMods)
      ? global.DDSystems.computeHeroProgressionMods(hero)
      : {};
    var evoKit = (global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit)
      ? global.DDSkillEvolution.resolveHeroKit(hero)
      : null;
    var evoMods = (evoKit && evoKit.passive && evoKit.passive.mods) ? evoKit.passive.mods : {};

    var totalDmgPct = lvDmgPct + Number(prog.dmgPct || 0) + Number(evoMods.dmgPct || 0);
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
      } catch (_) {}
    }
    var totalCrit = Number(sk.crit || 0) + Number(prog.crit || 0) + Number(evoMods.crit || 0) + _resCrit + _torchCrit;
    var totalAcc = Number(sk.acc || 85) + lvAccAdd + Number(prog.acc || 0) + Number(evoMods.acc || 0);
    var totalHealPct = Number(prog.healPct || 0) + Number(evoMods.healPct || 0);

    var chips = [];
    if (sk.dmgMax > 0) {
      var mul = Math.max(0.2, 1 + totalDmgPct / 100);
      var estMin = Math.max(1, Math.round(Number(sk.dmgMin || 1) * mul));
      var estMax = Math.max(estMin, Math.round(Number(sk.dmgMax || 1) * mul));
      chips.push({
        cls: 'dmg',
        text: en
          ? ('📐 [DMG] ' + sk.dmgMin + '–' + sk.dmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + ' (ACC ' + totalAcc + ' · CRIT +' + totalCrit + '%)')
          : ('📐 [伤害] 基础 ' + sk.dmgMin + '–' + sk.dmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + '（精准 ' + totalAcc + ' · 暴击 +' + totalCrit + '%）')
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
    if (sk.element && elemMap[sk.element]) {
      chips.push({
        cls: 'elem',
        text: en
          ? ('[ELEM] ' + elemMap[sk.element] + ' · Pair w/ 2nd elem for Resonance')
          : ('[元素] ' + elemMap[sk.element] + ' · 叠第2元素立即引爆共鸣')
      });
    }

    if (evoKit && evoKit.spec) {
      var docId = evoKit.doctrineId;
      var docObj = (global.DDSkillEvolution && global.DDSkillEvolution.DOCTRINE_MECHANICS && docId)
        ? global.DDSkillEvolution.DOCTRINE_MECHANICS[docId]
        : null;
      var specLabel = en ? (evoKit.spec.en || evoKit.spec.zh) : evoKit.spec.zh;
      var loopLabel = docObj ? (en ? (docObj.loopEn || docObj.loopZh) : docObj.loopZh) : '';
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
      ? { vulnerable: '🎯 Vulnerable', thorns: '🌵 Thorns', blind: '🙈 Blind', grievous: '💔 Grievous', haste: '⚡ Haste', slow: '🐌 Slow', block: '🛡️ Block' }
      : { vulnerable: '🎯 易伤', thorns: '🌵 荆棘', blind: '🙈 致盲', grievous: '💔 重伤', haste: '⚡ 迅捷', slow: '🐌 缓速', block: '🛡️ 格挡' };
    for (var ei = 0; ei < _efs.length; ei++) {
      var et = _efs[ei] && _efs[ei].type;
      if (et && _stMap[et] && _cdSt.indexOf(_stMap[et]) === -1) _cdSt.push(_stMap[et]);
    }
    if (_cdSt.length) chips.push({ cls: 'elem', text: _cdSt.join(' · ') });

    var rxPrev = resolveSkillReactionPreview(sk, null, en);
    if (rxPrev) chips.push({ cls: rxPrev.tier === 'triple' ? 'branch' : 'dmg', text: rxPrev.text });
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
    for (var i = 0; i < chips.length; i++) {
      var sp = document.createElement('span');
      sp.className = 'dd-fm-chip ' + chips[i].cls;
      sp.textContent = chips[i].text;
      strip.appendChild(sp);
    }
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
    virtue:      { zh: '美德觉醒', en: 'Virtue',       descZh: '压力满值后意志爆发，获得强力正向光环并降低承压。', descEn: 'Resolve tested positively; grants strong aura bonuses and stress relief.' },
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
    void:        { zh: '虚空侵蚀', en: 'Void',         descZh: '附着虚空元素，可触发高额虚空坍缩与暗影反应。', descEn: 'Void aura; primes high-burst Void Collapse reactions.' },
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
    { match: ['虚空侵蚀', '虚空', 'Void'], zh: '虚空元素', en: 'Void Element', descZh: '为目标附着「虚空」元素，可与雷/火/冰等元素触发高额虚空坍缩反应。', descEn: 'Applies Void element to trigger high-damage Void Collapse reactions.' },
    { match: ['破甲碎盾', '破甲', 'Sunder'], zh: '破甲', en: 'Sunder', descZh: '削弱目标护甲防护，让全队后续直接伤害大幅提升。', descEn: 'Reduces target armor mitigation for stronger follow-up hits.' },
    { match: ['冰霜冻结', '冻结', 'Freeze'], zh: '冻结', en: 'Freeze', descZh: '附着冰霜元素，压制目标节奏并可与物理/雷/火触发元素反应。', descEn: 'Applies Frost element to slow tempo and trigger elemental combos.' },
    { match: ['感电麻痹', '感电', 'Shock'], zh: '感电', en: 'Shock', descZh: '附着雷电元素，易与其他元素连锁触发感电爆发。', descEn: 'Applies Lightning element for chained elemental burst reactions.' },
    { match: ['灼烧', 'Burn'], zh: '灼烧', en: 'Burn', descZh: '每回合行动前造成持续火焰伤害，可被「引爆灼烧」立即结算。', descEn: 'Fire DoT before target acts; can be detonated early.' },
    { match: ['流血', 'Bleed'], zh: '流血', en: 'Bleed', descZh: '每回合行动前造成持续流血伤害，无视护甲减免。', descEn: 'Bleed DoT before target acts; bypasses PROT.' },
    { match: ['瘟疫剧毒', '剧毒', 'Blight'], zh: '剧毒 / 瘟疫', en: 'Blight', descZh: '每回合行动前造成持续毒素伤害，可多层叠加。', descEn: 'Poison DoT before target acts; stacks over multiple turns.' },
    { match: ['衰变', 'Decay'], zh: '衰变', en: 'Decay', descZh: '持续侵蚀目标生命与恢复效率，压制高回复敌人。', descEn: 'Erodes vitality and recovery efficiency over time.' },
    { match: ['诅咒厄运', '诅咒', 'Curse'], zh: '诅咒', en: 'Curse', descZh: '附着诅咒印记，削弱目标抗性并强化负面状态联动。', descEn: 'Applies Curse mark weakening defenses and empowering debuff combos.' },
    { match: ['眩晕', 'Stun'], zh: '眩晕', en: 'Stun', descZh: '使目标跳过下一次行动回合（受目标晕抗影响）。', descEn: 'Target skips its next turn (checked against Stun Resist).' },
    { match: ['魅惑', 'Charm'], zh: '魅惑', en: 'Charm', descZh: '干扰目标心智，使其失控或转向攻击敌方同伴。', descEn: 'Charms target into erratic actions or attacking its own side.' },
    { match: ['对标记', '猎杀标记', '标记', 'Marked', 'Mark'], zh: '标记 / 对标记增伤', en: 'Mark / Bonus vs Marked', descZh: '标记目标成为集火核心，触发「对标记增伤」技能的高额额外伤害。', descEn: 'Marks target to trigger bonus damage multipliers on anti-mark skills.' },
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
    { match: ['致盲', 'Blind'], zh: '致盲', en: 'Blind', descZh: '攻击精准 -25，大幅提高目标攻击落空概率。', descEn: '-25 Accuracy on attacks, greatly increasing miss chance.' },
    { match: ['重伤', 'Grievous'], zh: '重伤', en: 'Grievous', descZh: '受到的治疗与吸血回复量 -45%，强力克制高回血与吸血怪。', descEn: '-45% healing and lifesteal received; counters regen/vampire foes.' },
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
    { match: ['暴击', 'CRIT'], zh: '暴击率加成', en: 'Crit Chance', descZh: '暴击造成高额倍率伤害并顺带恢复全队少量压力。', descEn: 'Critical hits deal boosted damage and relieve party stress.' },
    { match: ['冷却', 'CD'], zh: '技能冷却', en: 'Cooldown', descZh: '施放后需等待指定回合数方可再次使用该技能。', descEn: 'Number of turns before this skill can be cast again.' },
    { match: ['压力', 'Stress'], zh: '压力影响', en: 'Stress Impact', descZh: '对目标或自身施加的压力变化；满 100 触发折磨/美德检定。', descEn: 'Stress change applied; reaching 100 triggers an Affliction/Virtue check.' },
    { match: ['全体敌人', '前排2人', '后排2人', 'All Foes', 'Front 2', 'Back 2'], zh: '群体目标范围', en: 'Multi-Target Scope', descZh: '同时命中范围内多名敌人，可穿透「潜行」限制。', descEn: 'Hits multiple enemies at once and bypasses single-target Stealth.' },
    { match: ['全体友军', '单体友军', 'All Allies', 'Ally'], zh: '友军目标范围', en: 'Ally Target Scope', descZh: '作用于指定友军或全队，用于治疗、护盾、增益或减压。', descEn: 'Targets an ally or the whole party for heals, shields, buffs, or stress relief.' },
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
        var g = STATUS_GLOSSARY[st.key];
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
    var title = '🛡️ ' + (s.zh || s.id) + (s.regionZh ? ' · ' + s.regionZh : '');
    var desc = s.desc || '';
    if (!desc) {
      var parts = [];
      if (s.b2) parts.push('2件：已激活属性加成');
      if (s.b4) parts.push('4件：中阶套装共鸣');
      if (s.b6) parts.push('6件：终极套装特效');
      desc = parts.join(' | ');
    }
    return { label: title, desc: desc };
  }

  function resolvePillTooltip(el) {
    if (!el) return null;
    var setId = el.getAttribute('data-set-id') || '';
    if (setId) {
      var stInfo = resolveSetTooltip(setId);
      if (stInfo) return stInfo;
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
    var info = resolvePillTooltip(badgeEl);
    if (!info || (!info.label && !info.desc)) return;
    var pop = ensureStatusPopover();
    pop.textContent = '';
    if (info.label) {
      var b = document.createElement('b');
      b.textContent = info.label;
      pop.appendChild(b);
    }
    if (info.desc) {
      var d = document.createElement('div');
      d.className = 'dd-stp-desc';
      d.textContent = info.desc;
      pop.appendChild(d);
    }
    pop.classList.add('visible');
    if (pin) _stPopPinnedEl = badgeEl;
    var rect = badgeEl.getBoundingClientRect ? badgeEl.getBoundingClientRect() : { left: 16, top: 80, bottom: 100, width: 60 };
    var vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 390;
    var vh = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 844;
    var popW = pop.offsetWidth || 240;
    var popH = pop.offsetHeight || 64;
    var left = Math.max(8, Math.min(vw - popW - 8, rect.left + rect.width / 2 - popW / 2));
    var top = rect.top - popH - 8;
    if (top < 8) top = Math.min(vh - popH - 8, rect.bottom + 8);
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
    return node.closest('.st-vfx-badge[data-st-label], #unitDetailModal .detail-pill, [data-st-label], [data-set-id], .eq-crafted-badge, .eq-class-relic-badge, .eq-infuse-badge');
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
    burn:   { icon: '🔥', zh: '灼烧', en: 'Burn' },
    bleed:  { icon: '🩸', zh: '流血', en: 'Bleed' },
    blight: { icon: '☠️', zh: '剧毒', en: 'Blight' },
    stun:   { icon: '⚡', zh: '眩晕', en: 'Stun' },
    debuff: { icon: '🔮', zh: '减益', en: 'Debuff' },
    move:   { icon: '💨', zh: '位移', en: 'Move' }
  };

  function formatEnemyWeaknessSummary(enemy, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    if (!enemy || typeof enemy !== 'object') return { weaknesses: [], strengths: [], summaryText: '' };
    var res = enemy.resists || enemy.resist || {};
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
      parts.push((en ? '🎯 Weak: ' : '🎯 弱点：') + weaknesses.map(function (x) { return x.label; }).join(' / '));
    }
    if (strengths.length) {
      parts.push((en ? '🛡️ High Res: ' : '🛡️ 高抗：') + strengths.map(function (x) { return x.label; }).join(' / '));
    }
    return {
      weaknesses: weaknesses,
      strengths: strengths,
      summaryText: parts.join(' · ')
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
    var spec = TELEGRAPH_COUNTERS[key];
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
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow [data-sk]') : null;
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
          try { btns[idx].focus(); } catch (_) {}
          if (btns[idx].dataset && btns[idx].dataset.sk) renderForSkill(btns[idx].dataset.sk);
        }
      });

      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('stage:rendered', function () { syncTelegraphCounterStrip(); });
        global.DDEvents.on('combat:boss_phase2', function () { syncTelegraphCounterStrip(); });
      }

      // Live re-render active formula strip on language toggle
      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
        if (tgt && _lastSkillId) setTimeout(function () { renderForSkill(_lastSkillId); }, 30);
      }, true);
    } catch (_) {}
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
        score += 22;
        tags.push('telegraph');
        reasonsZh.push('打断蓄力预告');
        reasonsEn.push('Interrupt Telegraph');
      }
      var maxHp = (e.maxHp || (e.stats && e.stats.maxHp) || 1);
      if ((e.marked && e.marked > 0) || (typeof e.hp === 'number' && e.hp / maxHp <= 0.30)) {
        score += 15;
        tags.push('execute');
        reasonsZh.push('残血/标记集火');
        reasonsEn.push('Execute / Marked');
      }
      var wk = formatEnemyWeaknessSummary(e, en);
      var skEl = skill.element || '';
      if (wk && Array.isArray(wk.weaknesses) && skEl && wk.weaknesses.some(function (w) { return w.key === skEl; })) {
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
    recommendBestTargetForSkill: recommendBestTargetForSkill
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
