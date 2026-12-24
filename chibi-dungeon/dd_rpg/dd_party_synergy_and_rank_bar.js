/* M5_R64: Party Formation Fit, Affiliation Aura Breakdown & One-Tap Optimal Rank Auto-Sort Bar
 * Mounts #ddPartySynergyRankBar right above #rosterGrid (without touching .hamlet-footer height):
 *   1. Evaluates current party rank fit against each hero's prefRanks (R1=index 0 .. R4=index 3)
 *   2. Computes exact maximum-fit permutation across all <=24 permutations with minimal-swap tie-breaker
 *   3. Displays live Affiliation Aura breakdown (order / chaos / wild: active vs 1-away progress)
 *   4. Provides a 44px one-tap "🎯 一键最优站位" CTA button to fix misplaced heroes instantly
 * Zero backdrop-filter, zero MutationObserver, defer-safe self-bootstrap, 100% unit-testable.
 */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isRankFit(hero, rank) {
    if (!hero) return true;
    if (!Array.isArray(hero.prefRanks) || !hero.prefRanks.length) return true;
    return hero.prefRanks.indexOf(rank) !== -1;
  }

  function permuteIndices(n) {
    var results = [];
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    function gen(k) {
      if (k === n) {
        results.push(arr.slice());
        return;
      }
      for (var j = k; j < n; j++) {
        var tmp = arr[k]; arr[k] = arr[j]; arr[j] = tmp;
        gen(k + 1);
        tmp = arr[k]; arr[k] = arr[j]; arr[j] = tmp;
      }
    }
    gen(0);
    return results;
  }

  function computeOptimalPartyOrder(partyUids, roster) {
    var uids = Array.isArray(partyUids) ? partyUids.filter(Boolean).slice(0, 4) : [];
    var rosterArr = Array.isArray(roster) ? roster : [];
    var byUid = {};
    for (var i = 0; i < rosterArr.length; i++) {
      if (rosterArr[i] && rosterArr[i].uid) byUid[rosterArr[i].uid] = rosterArr[i];
    }

    var heroes = uids.map(function (u) { return byUid[u] || null; }).filter(Boolean);
    var n = heroes.length;
    if (n === 0) {
      return {
        partyCount: 0,
        currentFitCount: 0,
        optimalFitCount: 0,
        misplacedCount: 0,
        misplacedNames: [],
        optimalUids: [],
        needsReorder: false,
      };
    }

    var currentFitCount = 0;
    var misplacedNames = [];
    for (var r = 0; r < n; r++) {
      var rank = r + 1;
      if (isRankFit(heroes[r], rank)) {
        currentFitCount++;
      } else {
        var _enRank = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en'); misplacedNames.push('R' + rank + ' ' + (_enRank ? (heroes[r].en_name || heroes[r].zh_name || heroes[r].id || 'Hero') : (heroes[r].zh_name || heroes[r].id || 'Hero')));
      }
    }

    var perms = permuteIndices(n);
    var bestPerm = null;
    var bestFit = -1;
    var bestStay = -1;
    var bestPrefDist = 9999;

    for (var p = 0; p < perms.length; p++) {
      var perm = perms[p];
      var fit = 0;
      var stay = 0;
      var prefDist = 0;
      for (var pos = 0; pos < n; pos++) {
        var h = heroes[perm[pos]];
        var rankNum = pos + 1;
        if (isRankFit(h, rankNum)) fit++;
        if (perm[pos] === pos) stay++;
        if (Array.isArray(h.prefRanks) && h.prefRanks.length) {
          var minD = 99;
          for (var k = 0; k < h.prefRanks.length; k++) {
            var d = Math.abs(h.prefRanks[k] - rankNum);
            if (d < minD) minD = d;
          }
          prefDist += minD;
        }
      }
      if (
        fit > bestFit ||
        (fit === bestFit && prefDist < bestPrefDist) ||
        (fit === bestFit && prefDist === bestPrefDist && stay > bestStay)
      ) {
        bestFit = fit;
        bestPrefDist = prefDist;
        bestStay = stay;
        bestPerm = perm;
      }
    }

    var optimalUids = bestPerm ? bestPerm.map(function (idx) { return heroes[idx].uid; }) : uids.slice();
    var needsReorder = bestFit > currentFitCount;
    // Also allow fixing order if current has misplaced heroes and optimal strictly lowers total prefDist
    if (!needsReorder && misplacedNames.length > 0) {
      var curDist = 0;
      for (var c = 0; c < n; c++) {
        var hc = heroes[c];
        if (Array.isArray(hc.prefRanks) && hc.prefRanks.length) {
          var md = 99;
          for (var ck = 0; ck < hc.prefRanks.length; ck++) {
            var cd = Math.abs(hc.prefRanks[ck] - (c + 1));
            if (cd < md) md = cd;
          }
          curDist += md;
        }
      }
      if (bestPrefDist < curDist) needsReorder = true;
    }

    return {
      partyCount: n,
      currentFitCount: currentFitCount,
      optimalFitCount: bestFit,
      misplacedCount: misplacedNames.length,
      misplacedNames: misplacedNames,
      optimalUids: optimalUids,
      needsReorder: needsReorder,
    };
  }

  function computeAffiliationBreakdown(partyHeroes, ddSystems) {
    var sys = ddSystems || root.DDSystems || null;
    var affMap = (sys && sys.DD_AFFILIATIONS) || {
      order: { id: 'order', zh: '圣辉秩序', icon: '', auraDesc: '同阵营≥2人：全队受压-10%、美德率+6%' },
      chaos: { id: 'chaos', zh: '深渊异端', icon: '', auraDesc: '同阵营≥2人：全队元素反应+18%、暴击+4%' },
      wild: { id: 'wild', zh: '秘境自然', icon: '', auraDesc: '同阵营≥2人：全队速度+1、抗性+12%' },
    };
    var counts = { order: 0, chaos: 0, wild: 0 };
    var heroes = Array.isArray(partyHeroes) ? partyHeroes : [];
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      if (!h) continue;
      var aff = (sys && typeof sys.getHeroAffiliation === 'function')
        ? sys.getHeroAffiliation(h.id || h)
        : (h.affiliation || null);
      var aid = aff && typeof aff === 'object' ? aff.id : aff;
      if (aid && counts[aid] != null) counts[aid]++;
    }
    var keys = ['order', 'chaos', 'wild'];
    var items = [];
    var activeCount = 0;
    for (var k = 0; k < keys.length; k++) {
      var id = keys[k];
      var def = affMap[id] || { id: id, zh: id, icon: '', auraDesc: '' };
      var cnt = counts[id] || 0;
      var active = cnt >= 2;
      if (active) activeCount++;
      items.push({
        id: id,
        zh: def.zh || id,
        en: def.en || (id === 'order' ? 'Radiant Order' : id === 'chaos' ? 'Abyssal Heresy' : id === 'wild' ? 'Wild Nature' : id),
        icon: (id === 'order' ? '·' : id === 'chaos' ? '·' : id === 'wild' ? '·' : '·'),
        auraDesc: def.auraDesc || '',
        auraDescEn: def.auraDescEn || (id === 'order' ? '2+ same faction: Party Stress -10%, Virtue +6%' : id === 'chaos' ? '2+ same faction: Party Reaction +18%, Crit +4%' : id === 'wild' ? '2+ same faction: Party SPD +1, Resist +12%' : ''),
        count: cnt,
        active: active,
        oneAway: cnt === 1,
      });
    }
    return { activeCount: activeCount, items: items };
  }

  function buildSynergyRankBarHtml(orderInfo, affInfo, lang) {
    var en = lang === 'en';
    var fitCls = orderInfo.misplacedCount === 0 ? 'dd-psr-ok' : 'dd-psr-warn';
    var fitTxt = orderInfo.partyCount === 0
      ? (en ? '! No active party' : '! 尚未编入出战英雄')
      : (orderInfo.misplacedCount === 0
        ? (en ? ('Ranks Fit ' + orderInfo.currentFitCount + '/' + orderInfo.partyCount) : ('站位全契合 ' + orderInfo.currentFitCount + '/' + orderInfo.partyCount))
        : (en ? ('! ' + orderInfo.misplacedCount + ' Misplaced (' + orderInfo.currentFitCount + '/' + orderInfo.partyCount + ')') : ('! ' + orderInfo.misplacedCount + ' 人错位（' + orderInfo.currentFitCount + '/' + orderInfo.partyCount + ' 契合）')));

    var affPills = affInfo.items.map(function (it) {
      var cls = it.active ? 'dd-psr-aff-on' : (it.oneAway ? 'dd-psr-aff-near' : 'dd-psr-aff-off');
      var tag = it.active ? (en ? ' · Active' : ' · 已激活') : (it.oneAway ? (en ? ' · 1 away' : ' · 差1人') : '');
      var label = en ? (it.en || it.zh || it.id) : it.zh;
      var tip = en ? (it.auraDescEn || it.auraDesc) : it.auraDesc;
      return '<span class="dd-psr-pill ' + cls + '" title="' + escHtml(tip) + '">' +
        it.icon + ' ' + escHtml(label) + ' ' + it.count + '/2' + tag +
      '</span>';
    }).join('');

    var btnDisabled = !orderInfo.needsReorder ? 'disabled' : '';
    var btnCls = orderInfo.needsReorder ? 'q-btn q-btn-gold' : 'q-btn';
    var btnLabel = orderInfo.needsReorder
      ? (en ? ('🎯 Auto-Sort Ranks (' + orderInfo.currentFitCount + '→' + orderInfo.optimalFitCount + ')') : ('🎯 一键最优站位（' + orderInfo.currentFitCount + '→' + orderInfo.optimalFitCount + ' 契合）'))
      : (en ? 'Formation Optimal' : '当前站位已达最优');
    var barAria = en ? 'Party formation fit and affiliation synergy' : '小队站位契合与阵营光环';
    var btnAria = orderInfo.needsReorder
      ? (en ? 'Auto-sort party ranks for optimal formation fit' : '一键调整小队站位至最优契合')
      : (en ? 'Party formation is already optimal' : '当前小队站位已达最优');

    return (
      '<div id="ddPartySynergyRankBar" class="dd-psr-bar" role="region" aria-label="' + escHtml(barAria) + '">' +
        '<div class="dd-psr-top">' +
          '<span class="dd-psr-pill ' + fitCls + '">' + fitTxt + '</span>' +
          affPills +
        '</div>' +
        '<button type="button" id="btnAutoSortPartyRanks" class="' + btnCls + ' dd-psr-btn" aria-label="' + escHtml(btnAria) + '" title="' + escHtml(btnAria) + '" ' + btnDisabled + '>' + btnLabel + '</button>' +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddPartySynergyRankStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddPartySynergyRankStyles';
    st.textContent = [
      '.dd-psr-bar{margin:8px 0 10px;padding:8px 10px;background:rgba(22,18,38,0.94);border:1px solid rgba(146,122,188,0.48);border-radius:11px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.dd-psr-top{display:flex;flex-wrap:wrap;gap:5px;align-items:center;flex:1 1 220px;}',
      '.dd-psr-pill{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;border:1px solid rgba(154,132,190,0.45);background:rgba(44,36,68,0.92);color:#e9e1f8;}',
      '.dd-psr-ok{background:rgba(22,82,58,0.92);border-color:rgba(92,218,162,0.68);color:#c8ffe4;}',
      '.dd-psr-warn{background:rgba(94,48,24,0.94);border-color:rgba(244,174,78,0.72);color:#ffe2a8;}',
      '.dd-psr-aff-on{background:rgba(66,46,104,0.95);border-color:rgba(232,192,98,0.72);color:#fff0be;}',
      '.dd-psr-aff-near{background:rgba(46,42,74,0.92);border-color:rgba(162,146,204,0.55);color:#dcd3f2;}',
      '.dd-psr-aff-off{background:rgba(32,28,50,0.78);border-color:rgba(116,104,148,0.35);color:#9f96b8;}',
      '.dd-psr-btn{min-height:44px !important;padding:8px 14px !important;font-size:12px !important;font-weight:800 !important;flex:0 0 auto;}',
      '@media (max-width:520px){.dd-psr-btn{width:100%;}.dd-psr-pill{font-size:10.5px;}}',
      '@media (max-height:460px) and (orientation:landscape){.dd-psr-bar{display:none !important;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function renderPartySynergyBar(state, opts) {
    if (typeof document === 'undefined') return null;
    opts = opts || {};
    var rosterGrid = document.getElementById('rosterGrid');
    if (!rosterGrid || !rosterGrid.parentNode) return null;
    injectStyles();

    var liveG = state || (root.DDAppState && root.DDAppState.G) || null;
    if (!liveG) return null;

    var orderInfo = computeOptimalPartyOrder(liveG.partyUids, liveG.roster);
    var partyHeroes = (liveG.partyUids || []).map(function (u) {
      return (liveG.roster || []).find(function (h) { return h && h.uid === u; });
    }).filter(Boolean);
    var affInfo = computeAffiliationBreakdown(partyHeroes, opts.ddSystems || root.DDSystems);
    var lang = (liveG.lang === 'en' || (!liveG.lang && root.__DD_LANG__ === 'en')) ? 'en' : 'zh';

    var prev = document.getElementById('ddPartySynergyRankBar');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var wrap = document.createElement('div');
    wrap.innerHTML = buildSynergyRankBarHtml(orderInfo, affInfo, lang);
    var node = wrap.firstElementChild;
    if (!node) return null;

    // Insert right before #rosterGrid (or right before #ddRosterFilterBar if M5_R55 mounted it)
    var filterBar = rosterGrid.parentNode.querySelector('#ddRosterFilterBar');
    var anchor = (filterBar && filterBar.parentNode === rosterGrid.parentNode) ? filterBar : rosterGrid;
    rosterGrid.parentNode.insertBefore(node, anchor);

    var btn = document.getElementById('btnAutoSortPartyRanks');
    if (btn && orderInfo.needsReorder) {
      btn.onclick = function () {
        var g = (root.DDAppState && root.DDAppState.G) || liveG;
        if (!g) return;
        var fresh = computeOptimalPartyOrder(g.partyUids, g.roster);
        if (!fresh.needsReorder) return;
        g.partyUids = fresh.optimalUids.slice();
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('equip', { gainScale: 0.82 }); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
        if (typeof opts.onSorted === 'function') {
          opts.onSorted(fresh);
        } else {
          renderPartySynergyBar(g, opts);
        }
      };
    }
    return { orderInfo: orderInfo, affInfo: affInfo };
  }

  var api = {
    isRankFit: isRankFit,
    computeOptimalPartyOrder: computeOptimalPartyOrder,
    computeAffiliationBreakdown: computeAffiliationBreakdown,
    buildSynergyRankBarHtml: buildSynergyRankBarHtml,
    renderPartySynergyBar: renderPartySynergyBar,
  };

  if (typeof document !== 'undefined') {
    var _bootPartySynergy = function () {
      var rg = document.getElementById('rosterGrid');
      if (rg && !document.getElementById('ddPartySynergyRankBar')) {
        renderPartySynergyBar((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (typeof window !== 'undefined' && window.addEventListener && !root.__ddPartySynergyLangBound) {
      root.__ddPartySynergyLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('rosterGrid')) {
          renderPartySynergyBar((root.DDAppState && root.DDAppState.G) || null, {});
        }
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootPartySynergy);
    else { _bootPartySynergy(); if (typeof window !== 'undefined' && document.readyState !== 'complete') window.addEventListener('load', _bootPartySynergy); }
  }

  root.DDPartySynergyRankBar = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
