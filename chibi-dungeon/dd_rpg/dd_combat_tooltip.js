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
    '#ddStatusHoverPop{position:fixed;z-index:9999;pointer-events:none;opacity:0;transform:translateY(3px);transition:opacity .12s ease,transform .12s ease;max-width:215px;padding:6px 9px;border-radius:8px;background:rgba(16,12,28,0.96);border:1px solid #d4af37;color:#fff4d6;font-size:11.5px;line-height:1.35;box-shadow:0 6px 18px rgba(0,0,0,0.55);}' +
    '#ddStatusHoverPop.visible{opacity:1;transform:translateY(0);}' +
    '#ddStatusHoverPop .dd-stp-desc{color:#d8ccf0;font-size:11px;margin-top:2px;}';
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
    slow:       { key: 'slow',       icon: '🐌', vfx: 'vfx_status_debuff', zh: '缓速', en: 'Slow',       descZh: '速度 -3', descEn: '-3 Speed', mode: 'crest', tone: 'ctrl', prio: 63 }
  });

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
    return list;
  }

  var _stPopEl = null;
  function ensureStatusPopover() {
    if (_stPopEl && document.body.contains(_stPopEl)) return _stPopEl;
    _stPopEl = document.getElementById('ddStatusHoverPop');
    if (!_stPopEl) {
      _stPopEl = document.createElement('div');
      _stPopEl.id = 'ddStatusHoverPop';
      document.body.appendChild(_stPopEl);
    }
    return _stPopEl;
  }

  function showStatusPopover(badgeEl) {
    if (!badgeEl) return;
    var lbl = badgeEl.getAttribute('data-st-label') || badgeEl.getAttribute('title') || '';
    var desc = badgeEl.getAttribute('data-st-desc') || '';
    if (!lbl && !desc) return;
    var pop = ensureStatusPopover();
    pop.innerHTML = '<b>' + lbl + '</b>' + (desc ? '<div class="dd-stp-desc">' + desc + '</div>' : '');
    pop.classList.add('visible');
    var rect = badgeEl.getBoundingClientRect();
    var left = Math.max(8, Math.min(window.innerWidth - 220, rect.left + rect.width / 2 - 96));
    var top = Math.max(8, rect.top - pop.offsetHeight - 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function hideStatusPopover() {
    if (_stPopEl) _stPopEl.classList.remove('visible');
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
      document.addEventListener('mouseover', function (ev) {
        var b = ev && ev.target && ev.target.closest ? ev.target.closest('.st-vfx-badge[data-st-label]') : null;
        if (b) showStatusPopover(b); else hideStatusPopover();
      }, true);
      document.addEventListener('scroll', hideStatusPopover, true);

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

      // Live re-render active formula strip on language toggle
      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
        if (tgt && _lastSkillId) setTimeout(function () { renderForSkill(_lastSkillId); }, 30);
      }, true);
    } catch (_) {}
  }

  global.DDCombatTooltip = {
    isEnglish: isEnglish,
    ELEM_LABELS_ZH: ELEM_LABELS_ZH,
    ELEM_LABELS_EN: ELEM_LABELS_EN,
    computeSkillFormula: computeSkillFormula,
    renderForSkill: renderForSkill,
    TACTICAL_STATUS_HUD: TACTICAL_STATUS_HUD,
    appendTacticalStatuses: appendTacticalStatuses
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
