/* M5_R67: Blacksmith Affix Reforge Before/After Diff Strip, Affordable Rolls Counter & 44px Lock Pills
 * Enriches the 'reforge' sub-tab inside renderBlacksmith():
 *   1. Shows exact remaining affordable reforge count (or exact gold/ore shortage) for free vs locked mode
 *   2. Snapshots item affixes before reforge and displays color-coded before/after diff chips
 *      (🔒 locked, 📈 increased, 📉 decreased, 🆕 newly rolled, ❌ replaced) immediately after reforge
 *   3. Upgrades .bs-affix-pill and #btnBsReforge to >=44px mobile touch targets
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  var _lastDiffByItem = {};
  var STAT_EN = {
    maxHp: 'Max HP', maxHpPct: 'HP%', dmgPct: 'DMG%', crit: 'CRIT%', acc: 'ACC',
    spd: 'SPD', prot: 'PROT%', dodge: 'DODGE', healPct: 'HEAL%', reactDmgPct: 'React DMG%',
    bleedRes: 'Bleed Res', blightRes: 'Blight Res', stunRes: 'Stun Res', moveRes: 'Move Res',
    debuffRes: 'Debuff Res', deathBlowRes: 'Deathblow Res', stressRes: 'Stress Res',
    dotDmgPct: 'DoT DMG%', shieldPct: 'Shield%', statusPotency: 'Status Potency%', procRate: 'Proc Rate%',
    critDmg: 'Crit DMG%', armorPen: 'Armor Pen%', armorPierce: 'Armor Pierce', skillHaste: 'Skill Haste%',
    executeBonus: 'Execute DMG%', bonusVsMarked: 'vs Marked%', riposteBonus: 'Riposte DMG%', lifesteal: 'Lifesteal%',
    lowLightCrit: 'Low-Light CRIT%', lowLightDmg: 'Low-Light DMG%', effectDurBonus: 'Effect Dur', effectStackBonus: 'Max Stacks',
    deathblowResist: 'Deathblow Res%', stressResist: 'Stress Res%', goldBonus: 'Gold%', virtueBonus: 'Virtue%',
    res_bleed: 'Bleed Res%', res_blight: 'Blight Res%', res_burn: 'Burn Res%', res_stun: 'Stun Res%', res_debuff: 'Debuff Res%', res_move: 'Move Res%', onHitElem: 'Imbue Elem'
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cloneNumericStats(stats) {
    var out = {};
    if (!stats || typeof stats !== 'object') return out;
    var keys = Object.keys(stats);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'stressTakenPct') continue;
      var v = stats[k];
      if (typeof v === 'number' && isFinite(v) && v > 0) out[k] = v;
    }
    return out;
  }

  function computeReforgeBudget(state, lockKey) {
    var gold = Math.max(0, Number(state && state.gold) || 0);
    var ore = Math.max(0, Number(state && state.forgeOre) || 0);
    var locked = Boolean(lockKey);
    var rfGold = locked ? 110 : 70;
    var rfOre = locked ? 6 : 4;
    var maxRolls = Math.min(Math.floor(gold / rfGold), Math.floor(ore / rfOre));
    var needGold = Math.max(0, rfGold - gold);
    var needOre = Math.max(0, rfOre - ore);
    return {
      locked: locked,
      rfGold: rfGold,
      rfOre: rfOre,
      maxRolls: maxRolls,
      canAfford: maxRolls >= 1,
      needGold: needGold,
      needOre: needOre,
    };
  }

  function computeReforgeDiff(beforeStats, afterStats, lockStatKey, statZhMap) {
    var before = cloneNumericStats(beforeStats);
    var after = cloneNumericStats(afterStats);
    var zh = statZhMap || {};
    var keySet = {};
    Object.keys(before).forEach(function (k) { keySet[k] = true; });
    Object.keys(after).forEach(function (k) { keySet[k] = true; });
    var keys = Object.keys(keySet);

    var entries = [];
    var improvedCount = 0;
    var droppedCount = 0;
    var addedCount = 0;
    var removedCount = 0;

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var b = before[k] || 0;
      var a = after[k] || 0;
      var name = zh[k] || k;
      if (k === lockStatKey && b > 0 && a > 0) {
        entries.push({ key: k, kind: 'locked', name: name, before: b, after: a, delta: a - b });
      } else if (b === 0 && a > 0) {
        addedCount++;
        entries.push({ key: k, kind: 'added', name: name, before: 0, after: a, delta: a });
      } else if (b > 0 && a === 0) {
        removedCount++;
        entries.push({ key: k, kind: 'removed', name: name, before: b, after: 0, delta: -b });
      } else if (a > b) {
        improvedCount++;
        entries.push({ key: k, kind: 'up', name: name, before: b, after: a, delta: a - b });
      } else if (a < b) {
        droppedCount++;
        entries.push({ key: k, kind: 'down', name: name, before: b, after: a, delta: a - b });
      } else if (a > 0) {
        entries.push({ key: k, kind: 'same', name: name, before: b, after: a, delta: 0 });
      }
    }

    var order = { locked: 1, up: 2, added: 3, same: 4, down: 5, removed: 6 };
    entries.sort(function (x, y) { return (order[x.kind] || 9) - (order[y.kind] || 9); });

    return {
      entries: entries,
      improvedCount: improvedCount,
      droppedCount: droppedCount,
      addedCount: addedCount,
      removedCount: removedCount,
    };
  }

  function recordReforgeResult(itemId, beforeStats, afterStats, lockStatKey, statZhMap) {
    if (!itemId) return null;
    var diff = computeReforgeDiff(beforeStats, afterStats, lockStatKey, statZhMap);
    diff.itemId = itemId;
    _lastDiffByItem[itemId] = diff;
    return diff;
  }

  function getLastReforgeDiff(itemId) {
    return (itemId && _lastDiffByItem[itemId]) ? _lastDiffByItem[itemId] : null;
  }

  function buildReforgePanelHtml(budget, lastDiff, lang) {
    var en = lang === 'en';
    var rollCls = budget.canAfford ? 'dd-rf-ok' : 'dd-rf-short';
    var rollTxt = '';
    if (budget.canAfford) {
      rollTxt = en
        ? ('🎲 ' + budget.maxRolls + ' Reforges Affordable')
        : ('🎲 当前余额可重铸 ' + budget.maxRolls + ' 次');
    } else {
      var parts = [];
      if (budget.needGold > 0) parts.push(budget.needGold + '🪙');
      if (budget.needOre > 0) parts.push(budget.needOre + '⚒️');
      rollTxt = (en ? '⚠️ Need ' : '⚠️ 资源不足：差 ') + parts.join(' + ');
    }
    var modeTxt = budget.locked
      ? (en ? ('🔒 1 Affix Locked (' + budget.rfGold + '🪙+' + budget.rfOre + '⚒️)') : ('🔒 锁词条模式 (' + budget.rfGold + '🪙+' + budget.rfOre + '⚒️)'))
      : (en ? ('🔓 Free Reforge (' + budget.rfGold + '🪙+' + budget.rfOre + '⚒️)') : ('🔓 自由重铸模式 (' + budget.rfGold + '🪙+' + budget.rfOre + '⚒️)'));

    var diffHtml = '';
    if (lastDiff && Array.isArray(lastDiff.entries) && lastDiff.entries.length > 0) {
      var chips = lastDiff.entries.map(function (e) {
        var dispName = en ? (STAT_EN[e.key] || e.key) : e.name;
        if (e.kind === 'locked') {
          return '<span class="dd-rf-chip dd-rf-c-lock">🔒 ' + escHtml(dispName) + ' +' + e.after + '</span>';
        }
        if (e.kind === 'up') {
          return '<span class="dd-rf-chip dd-rf-c-pos">📈 ' + escHtml(dispName) + ' ' + e.before + '→' + e.after + ' (+' + e.delta + ')</span>';
        }
        if (e.kind === 'added') {
          return '<span class="dd-rf-chip dd-rf-c-pos">🆕 ' + escHtml(dispName) + ' +' + e.after + '</span>';
        }
        if (e.kind === 'down') {
          return '<span class="dd-rf-chip dd-rf-c-neg">📉 ' + escHtml(dispName) + ' ' + e.before + '→' + e.after + ' (' + e.delta + ')</span>';
        }
        if (e.kind === 'removed') {
          return '<span class="dd-rf-chip dd-rf-c-neg">❌ ' + escHtml(dispName) + ' -' + e.before + '</span>';
        }
        return '<span class="dd-rf-chip dd-rf-c-eq">＝ ' + escHtml(dispName) + ' +' + e.after + '</span>';
      }).join('');
      diffHtml =
        '<div id="ddBsReforgeDiffBox" class="dd-rf-diff-box" role="status" aria-live="polite" aria-label="' + escHtml(en ? 'Last reforge affix changes' : '本次重铸词条变化') + '">' +
          '<div class="dd-rf-diff-title">✨ ' + (en ? 'Last Reforge Changes:' : '本次重铸词条变化：') + '</div>' +
          '<div class="dd-rf-diff-chips">' + chips + '</div>' +
        '</div>';
    }

    return (
      '<div id="ddBsReforgeEnhWrap" class="dd-rf-wrap" role="region" aria-label="' + escHtml(en ? 'Affix reforge budget and diff' : '词条重铸预算与变化') + '">' +
        '<div id="ddBsReforgeBudgetBar" class="dd-rf-budget">' +
          '<span class="dd-rf-pill ' + rollCls + '">' + rollTxt + '</span>' +
          '<span class="dd-rf-pill dd-rf-mode">' + modeTxt + '</span>' +
        '</div>' +
        diffHtml +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddBsReforgeDiffStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddBsReforgeDiffStyles';
    st.textContent = [
      '.dd-rf-wrap{margin-top:8px;display:flex;flex-direction:column;gap:7px;}',
      '.dd-rf-budget{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.dd-rf-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;}',
      '.dd-rf-ok{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.65);color:#c8ffe4;}',
      '.dd-rf-short{background:rgba(94,48,24,0.94);border:1px solid rgba(244,174,78,0.68);color:#ffe4a8;}',
      '.dd-rf-mode{background:rgba(48,38,76,0.94);border:1px solid rgba(154,132,190,0.48);color:#efe6ff;}',
      '.dd-rf-diff-box{padding:8px 9px;background:rgba(18,14,32,0.94);border:1px solid rgba(212,175,92,0.52);border-radius:10px;display:flex;flex-direction:column;gap:5px;}',
      '.dd-rf-diff-title{font-size:11.5px;font-weight:900;color:#ffe494;}',
      '.dd-rf-diff-chips{display:flex;flex-wrap:wrap;gap:5px;}',
      '.dd-rf-chip{display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:800;}',
      '.dd-rf-c-lock{background:rgba(76,58,24,0.92);border:1px solid rgba(245,197,86,0.65);color:#fff0be;}',
      '.dd-rf-c-pos{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.62);color:#c8ffe4;}',
      '.dd-rf-c-neg{background:rgba(96,30,36,0.92);border:1px solid rgba(238,118,118,0.62);color:#ffd2d2;}',
      '.dd-rf-c-eq{background:rgba(44,36,66,0.9);border:1px solid rgba(144,128,176,0.42);color:#d7cee9;}',
      '#bsWorkbenchBody .bs-affix-pill{min-height:44px !important;padding:6px 10px !important;display:inline-flex;align-items:center;}',
      '#btnBsReforge{min-height:44px !important;width:100%;}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceReforgePanel(state, selIt, lockKey, statZhMap) {
    if (typeof document === 'undefined' || !selIt || !selIt.isCrafted) return null;
    var bodyEl = document.getElementById('bsWorkbenchBody');
    if (!bodyEl) return null;
    injectStyles();

    var prev = bodyEl.querySelector('#ddBsReforgeEnhWrap');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var budget = computeReforgeBudget(state, lockKey);
    var lastDiff = getLastReforgeDiff(selIt.id);
    var lang = ((state && state.lang === 'en') || ((!state || !state.lang) && root.__DD_LANG__ === 'en')) ? 'en' : 'zh';

    var wrap = document.createElement('div');
    wrap.innerHTML = buildReforgePanelHtml(budget, lastDiff, lang);
    if (wrap.firstElementChild) {
      bodyEl.appendChild(wrap.firstElementChild);
    }
    return { budget: budget, lastDiff: lastDiff };
  }

  var api = {
    cloneNumericStats: cloneNumericStats,
    computeReforgeBudget: computeReforgeBudget,
    computeReforgeDiff: computeReforgeDiff,
    recordReforgeResult: recordReforgeResult,
    getLastReforgeDiff: getLastReforgeDiff,
    buildReforgePanelHtml: buildReforgePanelHtml,
    enhanceReforgePanel: enhanceReforgePanel,
  };

  root.DDBlacksmithReforgeDiff = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
