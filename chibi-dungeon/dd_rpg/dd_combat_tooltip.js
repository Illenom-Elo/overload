/* Overload Chibi-Dungeon — M12 In-Combat Real Affix & Damage Formula Inspector
 * External zero-line mount for index.html. Zero backdrop-filter. Zero blocking modals.
 * Displays live computed damage/heal formula, rank/crit/acc, element combo hint,
 * and active Stage-1/Stage-2 branch doctrine + quirk/path affixes when hovering or tapping skills.
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_COMBAT_TOOLTIP_LOADED__) return;
  window.__DD_COMBAT_TOOLTIP_LOADED__ = true;

  var ELEM_LABELS = {
    burn: '🔥灼烧', fire: '🔥灼烧',
    freeze: '❄️冻结', ice: '❄️冻结',
    shock: '⚡感电', thunder: '⚡感电',
    poison: '☠️剧毒', blight: '☠️剧毒',
    bleed: '🩸流血',
    sunder: '🔨破甲',
    curse: '🔮衰变(诅咒)',
    void: '🌀虚空'
  };

  function isEnglish() {
    try {
      var btn = document.getElementById('btnLangToggle');
      return !!(btn && /中文/.test(btn.textContent || ''));
    } catch (_) { return false; }
  }

  function injectStyles() {
    if (document.getElementById('ddCombatTooltipStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddCombatTooltipStyle';
    style.textContent =
      '#ddFormulaStrip{display:none;margin:4px 0 2px;padding:6px 10px;border-radius:10px;' +
      'background:#151126;border:1px solid rgba(167,139,250,0.45);color:#e7e0ff;' +
      'font:500 11.5px/1.42 system-ui,-apple-system,sans-serif;}' +
      '#ddFormulaStrip.visible{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;}' +
      '.dd-fm-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;' +
      'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);font-size:11px;white-space:nowrap;}' +
      '.dd-fm-chip.dmg{border-color:rgba(250,204,21,0.45);color:#fde68a;font-weight:700;}' +
      '.dd-fm-chip.heal{border-color:rgba(74,222,128,0.45);color:#86efac;font-weight:700;}' +
      '.dd-fm-chip.branch{border-color:rgba(192,132,252,0.5);color:#e9d5ff;}' +
      '.dd-fm-chip.elem{border-color:rgba(56,189,248,0.45);color:#bae6fd;}';
    document.head.appendChild(style);
  }

  function findActiveHeroAndSkill(skillId) {
    try {
      var raw = localStorage.getItem('overload_dd_rpg_save_v1');
      if (!raw) return null;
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
      // Fallback: search DD_HEROES base definitions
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

  function computeSkillFormula(hero, sk) {
    var en = isEnglish();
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
    var totalCrit = Number(sk.crit || 0) + Number(prog.crit || 0) + Number(evoMods.crit || 0);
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
          ? ('📐 DMG: ' + sk.dmgMin + '–' + sk.dmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + ' (ACC ' + totalAcc + ' · CRIT +' + totalCrit + '%)')
          : ('📐 实算伤害: 基础 ' + sk.dmgMin + '–' + sk.dmgMax + ' × ' + mul.toFixed(2) + ' ≈ ' + estMin + '–' + estMax + '（精准 ' + totalAcc + ' · 暴击 +' + totalCrit + '%）')
      });
    } else if (sk.healMin || sk.healMax || sk.type === 'heal') {
      var hMul = Math.max(0.5, 1 + totalHealPct / 100);
      var hMin = Math.round(Number(sk.healMin || 6) * hMul);
      var hMax = Math.round(Number(sk.healMax || sk.healMin || 10) * hMul);
      chips.push({
        cls: 'heal',
        text: en
          ? ('💚 Heal: ' + hMin + '–' + hMax + ' (Bonus +' + totalHealPct + '%)')
          : ('💚 实算治疗: ' + hMin + '–' + hMax + '（治疗加成 +' + totalHealPct + '%）')
      });
    } else {
      chips.push({
        cls: 'heal',
        text: en
          ? ('🛡️ Utility / Control (ACC ' + totalAcc + ')')
          : ('🛡️ 战术增益/控制（基础精准 ' + totalAcc + '）')
      });
    }

    if (sk.element && ELEM_LABELS[sk.element]) {
      chips.push({
        cls: 'elem',
        text: en
          ? (ELEM_LABELS[sk.element] + ' · Combines w/ 2nd elem for Resonance')
          : (ELEM_LABELS[sk.element] + ' · 叠第2元素立即引爆共鸣')
      });
    }

    if (evoKit && evoKit.spec) {
      var docId = evoKit.doctrineId;
      var docObj = (global.DDSkillEvolution && global.DDSkillEvolution.DOCTRINE_MECHANICS && docId)
        ? global.DDSkillEvolution.DOCTRINE_MECHANICS[docId]
        : null;
      chips.push({
        cls: 'branch',
        text: '🌟 ' + evoKit.spec.zh + (docObj ? (' · ' + docObj.loopZh.split('；')[0]) : '')
      });
    }

    if (hero && hero.resolveState && hero.resolveState.zh) {
      chips.push({
        cls: 'branch',
        text: (hero.resolveState.type === 'virtue' ? '✨ ' : '💢 ') + hero.resolveState.zh + ': ' + (hero.resolveState.desc || '')
      });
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
    strip.setAttribute('aria-live', 'polite');
    descEl.parentNode.insertBefore(strip, descEl.nextSibling);
    return strip;
  }

  function renderForSkill(skillId) {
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

  function init() {
    try {
      injectStyles();
      document.addEventListener('mouseover', function (ev) {
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow [data-sk]') : null;
        if (btn && btn.dataset && btn.dataset.sk) renderForSkill(btn.dataset.sk);
      }, true);
      document.addEventListener('click', function (ev) {
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('#hudSkillRow [data-sk]') : null;
        if (btn && btn.dataset && btn.dataset.sk) renderForSkill(btn.dataset.sk);
      }, true);
    } catch (_) {}
  }

  global.DDCombatTooltip = {
    computeSkillFormula: computeSkillFormula,
    renderForSkill: renderForSkill
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
