/* M5_R68: Sanitarium One-Tap Squad Resistance Tonic (+12% RES),
 * Tavern Weekly Rest Capacity & Stress Risk Triage Strip, Party-First Badges & 44px Facility Touch Targets.
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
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

  function getSanitariumLevel(state) {
    return Math.max(1, Number(state && state.facilities && state.facilities.sanitarium) || 1);
  }

  function getSanitariumDiscount(state) {
    var sanLv = getSanitariumLevel(state);
    return Math.max(0.4, 1 - (sanLv - 1) * 0.12);
  }

  function getActivePartyHeroes(state) {
    if (!state || !Array.isArray(state.roster)) return [];
    var uids = Array.isArray(state.partyUids) ? state.partyUids : [];
    var out = [];
    for (var i = 0; i < uids.length; i++) {
      var u = uids[i];
      if (!u) continue;
      for (var j = 0; j < state.roster.length; j++) {
        if (state.roster[j] && state.roster[j].uid === u) {
          out.push(state.roster[j]);
          break;
        }
      }
    }
    return out;
  }

  function computeSquadTonicPlan(state) {
    var party = getActivePartyHeroes(state);
    var disc = getSanitariumDiscount(state);
    var unitCost = Math.round(180 * disc);
    var gold = Math.max(0, Number(state && state.gold) || 0);
    var needHeroes = [];
    var readyCount = 0;
    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      if ((Number(h.tonicResBonus) || 0) > 0) {
        readyCount++;
      } else {
        needHeroes.push(h);
      }
    }
    var totalCost = needHeroes.length * unitCost;
    var affordableCount = unitCost > 0 ? Math.min(needHeroes.length, Math.floor(gold / unitCost)) : needHeroes.length;
    var affordableCost = affordableCount * unitCost;
    var goldShort = needHeroes.length > 0 ? Math.max(0, unitCost - gold) : 0;
    return {
      sanLv: getSanitariumLevel(state),
      unitCost: unitCost,
      partyCount: party.length,
      readyCount: readyCount,
      needCount: needHeroes.length,
      needUids: needHeroes.map(function (h) { return h.uid; }),
      totalCost: totalCost,
      affordableCount: affordableCount,
      affordableCost: affordableCost,
      goldShort: goldShort,
      allReady: party.length > 0 && needHeroes.length === 0,
    };
  }

  function executeSquadTonicAll(state) {
    var plan = computeSquadTonicPlan(state);
    if (!plan.affordableCount || plan.affordableCount <= 0) {
      return { count: 0, spent: 0, remaining: plan.needCount };
    }
    var party = getActivePartyHeroes(state);
    var applied = 0;
    var spent = 0;
    for (var i = 0; i < party.length && applied < plan.affordableCount; i++) {
      var h = party[i];
      if ((Number(h.tonicResBonus) || 0) > 0) continue;
      if ((Number(state.gold) || 0) < plan.unitCost) break;
      state.gold -= plan.unitCost;
      h.tonicResBonus = 12;
      applied++;
      spent += plan.unitCost;
    }
    return {
      count: applied,
      spent: spent,
      remaining: Math.max(0, plan.needCount - applied),
    };
  }

  function computeTavernRestSummary(state) {
    var sanLv = getSanitariumLevel(state);
    var restMax = sanLv + 1;
    var restingUids = Array.isArray(state && state.restingUids) ? state.restingUids : [];
    var roster = Array.isArray(state && state.roster) ? state.roster : [];
    var useEnNames = Boolean((state && state.lang === 'en') || root.__DD_LANG__ === 'en');
    var restingNames = [];
    for (var i = 0; i < restingUids.length; i++) {
      for (var j = 0; j < roster.length; j++) {
        if (roster[j] && roster[j].uid === restingUids[i]) {
          restingNames.push(useEnNames ? (roster[j].en_name || roster[j].zh_name || roster[j].id || restingUids[i]) : (roster[j].zh_name || roster[j].id || restingUids[i]));
          break;
        }
      }
    }
    var party = getActivePartyHeroes(state);
    var highStressCount = 0;
    var midStressCount = 0;
    var maxPartyStress = 0;
    for (var k = 0; k < party.length; k++) {
      var st = Math.max(0, Number(party[k].stress) || 0);
      if (st > maxPartyStress) maxPartyStress = st;
      if (st >= 80) highStressCount++;
      else if (st >= 40) midStressCount++;
    }
    return {
      sanLv: sanLv,
      restUsed: restingUids.length,
      restMax: restMax,
      restFree: Math.max(0, restMax - restingUids.length),
      restingNames: restingNames,
      partyCount: party.length,
      highStressCount: highStressCount,
      midStressCount: midStressCount,
      maxPartyStress: maxPartyStress,
    };
  }

  function buildSanitariumTonicHtml(plan, lang) {
    var en = lang === 'en';
    var statusCls = plan.allReady ? 'dd-pw-ok' : (plan.affordableCount > 0 ? 'dd-pw-info' : 'dd-pw-warn');
    var statusTxt = '';
    if (plan.partyCount === 0) {
      statusTxt = en ? '🧪 No active party selected' : '🧪 当前尚未编入出征小队';
    } else if (plan.allReady) {
      statusTxt = en
        ? ('✅ Squad Tonic Ready (' + plan.readyCount + '/' + plan.partyCount + ' +12% RES)')
        : ('✅ 出征小队全员已服药 (' + plan.readyCount + '/' + plan.partyCount + ' · 全抗性+12%)');
    } else {
      statusTxt = en
        ? ('🧪 Party Tonic: ' + plan.readyCount + '/' + plan.partyCount + ' Ready · ' + plan.unitCost + '🪙/hero')
        : ('🧪 出征全抗药剂：' + plan.readyCount + '/' + plan.partyCount + ' 已服 · 单价 ' + plan.unitCost + '🪙');
    }

    var btnLabel = '';
    if (plan.allReady) {
      btnLabel = en ? '✅ All Party +12% RES Ready' : '✅ 全队 +12% 全抗药剂已就绪';
    } else if (plan.partyCount === 0) {
      btnLabel = en ? '🧪 Squad Tonic (Select Party)' : '🧪 一键全队抗性药剂（请先编队）';
    } else if (plan.affordableCount === 0) {
      btnLabel = en
        ? ('⚠️ Need ' + plan.goldShort + '🪙 more for 1 Tonic')
        : ('⚠️ 金币不足：差 ' + plan.goldShort + '🪙 购入首瓶药剂');
    } else if (plan.affordableCount < plan.needCount) {
      btnLabel = en
        ? ('🧪 Tonic ' + plan.affordableCount + '/' + plan.needCount + ' Heroes (' + plan.affordableCost + '🪙)')
        : ('🧪 购入 ' + plan.affordableCount + '/' + plan.needCount + ' 名英雄抗性药剂 (' + plan.affordableCost + '🪙)');
    } else {
      btnLabel = en
        ? ('🧪 Squad +12% RES Tonic ×' + plan.affordableCount + ' (' + plan.affordableCost + '🪙)')
        : ('🧪 一键全队 +12% 抗性药剂 ×' + plan.affordableCount + ' (' + plan.affordableCost + '🪙)');
    }

    var btnAria = en ? 'Buy +12% resistance tonic for active squad' : '一键为出征小队购入 +12% 全抗药剂';
    return (
      '<div id="ddSanitariumTonicBar" class="dd-pw-bar" role="region" aria-label="' + escHtml(en ? 'Sanitarium squad resistance tonic' : '疗养院小队全抗药剂条') + '">' +
        '<div class="dd-pw-meta">' +
          '<span class="dd-pw-pill ' + statusCls + '">' + statusTxt + '</span>' +
          '<span class="dd-pw-pill dd-pw-sub">' + (en ? ('🏥 Ward Lv.' + plan.sanLv) : ('🏥 疗养院 Lv.' + plan.sanLv + ' 折扣已计入')) + '</span>' +
        '</div>' +
        '<button type="button" id="btnSquadTonicAll" class="dd-pw-btn" aria-label="' + escHtml(btnAria) + '" title="' + escHtml(btnAria) + '"' + (plan.affordableCount > 0 ? '' : ' disabled') + '>' + btnLabel + '</button>' +
      '</div>'
    );
  }

  function buildTavernRestHtml(summary, lang) {
    var en = lang === 'en';
    var slotCls = summary.restFree > 0 ? 'dd-pw-ok' : 'dd-pw-warn';
    var slotTxt = en
      ? ('⛪ Abbey Rest Slots: ' + summary.restUsed + '/' + summary.restMax + ' (' + summary.restFree + ' free)')
      : ('⛪ 修道院周目休养槽位：' + summary.restUsed + '/' + summary.restMax + '（剩余 ' + summary.restFree + ' 席）');

    var stressCls = summary.highStressCount > 0 ? 'dd-pw-danger' : (summary.midStressCount > 0 ? 'dd-pw-warn' : 'dd-pw-ok');
    var stressTxt = '';
    if (summary.highStressCount > 0) {
      stressTxt = en
        ? ('🔴 ' + summary.highStressCount + ' Party Hero(es) High Stress (Peak ' + summary.maxPartyStress + ')')
        : ('🔴 出征队 ' + summary.highStressCount + ' 人高压警戒（峰值 ' + summary.maxPartyStress + '/200）');
    } else if (summary.midStressCount > 0) {
      stressTxt = en
        ? ('🟡 ' + summary.midStressCount + ' Party Hero(es) Moderate Stress (Peak ' + summary.maxPartyStress + ')')
        : ('🟡 出征队 ' + summary.midStressCount + ' 人中度压力（峰值 ' + summary.maxPartyStress + '/200）');
    } else {
      stressTxt = en
        ? ('🟢 Party Stress Stable (Peak ' + summary.maxPartyStress + ')')
        : ('🟢 出征小队心智平稳（峰值 ' + summary.maxPartyStress + '/200）');
    }

    var restingLine = summary.restingNames.length > 0
      ? ('<div class="dd-pw-note">' + (en ? '⛪ Resting: ' : '⛪ 本周驻留休养：') + escHtml(summary.restingNames.join(' · ')) + '</div>')
      : '';

    return (
      '<div id="ddTavernRestStrip" class="dd-pw-bar" role="region" aria-label="' + escHtml(en ? 'Tavern rest capacity and stress summary' : '酒馆休养槽位与压力概览') + '">' +
        '<div class="dd-pw-meta">' +
          '<span class="dd-pw-pill ' + slotCls + '">' + slotTxt + '</span>' +
          '<span class="dd-pw-pill ' + stressCls + '">' + stressTxt + '</span>' +
        '</div>' +
        restingLine +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddPrepWardPolishStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddPrepWardPolishStyles';
    st.textContent = [
      '.dd-pw-bar{margin:0 0 10px 0;padding:9px 11px;border-radius:12px;background:rgba(24,18,44,0.94);border:1px solid rgba(154,132,190,0.46);display:flex;flex-direction:column;gap:8px;}',
      '.dd-pw-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.dd-pw-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;line-height:1.25;}',
      '.dd-pw-ok{background:rgba(20,82,58,0.92);border:1px solid rgba(86,216,158,0.62);color:#c8ffe4;}',
      '.dd-pw-info{background:rgba(34,54,104,0.92);border:1px solid rgba(114,174,248,0.62);color:#d7ecff;}',
      '.dd-pw-warn{background:rgba(96,54,22,0.94);border:1px solid rgba(244,178,78,0.66);color:#ffe7b0;}',
      '.dd-pw-danger{background:rgba(104,28,36,0.94);border:1px solid rgba(244,114,114,0.68);color:#ffd4d4;}',
      '.dd-pw-sub{background:rgba(46,36,74,0.9);border:1px solid rgba(146,128,184,0.44);color:#e4daf8;}',
      '.dd-pw-note{font-size:11.5px;color:#d6ccf2;font-weight:700;}',
      '.dd-pw-btn{min-height:44px;width:100%;padding:8px 12px;border-radius:10px;border:1.5px solid rgba(245,197,86,0.75);background:linear-gradient(180deg,#d99a2b,#a86d14);color:#1b1004;font-size:13px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}',
      '.dd-pw-btn:disabled{opacity:0.55;cursor:not-allowed;background:rgba(52,44,74,0.85);border-color:rgba(130,118,162,0.42);color:#bcb3d6;}',
      '.dd-pw-party-tag{display:inline-flex;align-items:center;margin-left:5px;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:900;background:rgba(76,56,22,0.95);border:1px solid rgba(245,197,86,0.65);color:#ffe89c;vertical-align:middle;}',
      '.dd-pw-party-card{order:-1;border-color:rgba(245,197,86,0.58) !important;}',
      '#sanitariumGrid .facility-btns .q-btn, #tavernGrid .facility-btns .q-btn{min-height:44px !important;}',
    ].join('');
    document.head.appendChild(st);
  }

  function tagPartyCards(gridEl, state, btnAttr) {
    if (!gridEl || !state) return;
    var partySet = {};
    var uids = Array.isArray(state.partyUids) ? state.partyUids : [];
    for (var i = 0; i < uids.length; i++) {
      if (uids[i]) partySet[uids[i]] = true;
    }
    var en = (state.lang === 'en') || (root.__DD_LANG__ === 'en');
    var cards = gridEl.querySelectorAll('.facility-card');
    for (var c = 0; c < cards.length; c++) {
      var card = cards[c];
      var btn = card.querySelector('[' + btnAttr + ']');
      var uid = btn ? btn.getAttribute(btnAttr) : null;
      if (uid && partySet[uid]) {
        card.classList.add('dd-pw-party-card');
        var titleEl = card.querySelector('.facility-head > div > div:first-child');
        if (titleEl && !titleEl.querySelector('.dd-pw-party-tag')) {
          var badge = document.createElement('span');
          badge.className = 'dd-pw-party-tag';
          badge.textContent = en ? '⚔️ Party' : '⚔️ 出征中';
          titleEl.appendChild(badge);
        }
      }
    }
  }

  function enhanceSanitariumPanel(state, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('sanitariumGrid');
    if (!grid || !grid.parentNode) return null;
    injectStyles();

    var prev = document.getElementById('ddSanitariumTonicBar');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var plan = computeSquadTonicPlan(state);
    var lang = ((state && state.lang === 'en') || root.__DD_LANG__ === 'en') ? 'en' : 'zh';
    var wrap = document.createElement('div');
    wrap.innerHTML = buildSanitariumTonicHtml(plan, lang);
    if (wrap.firstElementChild) {
      grid.parentNode.insertBefore(wrap.firstElementChild, grid);
    }

    var btn = document.getElementById('btnSquadTonicAll');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadTonicAll(state);
        try {
          if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') {
            if (res && res.count > 0) root.DDAudioSfx.playSfx('heal', { gainScale: 0.82, pitchMul: 1.08 });
            else root.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 });
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (opts && typeof opts.onTonicApplied === 'function') {
          opts.onTonicApplied(res);
        }
      };
    }

    tagPartyCards(grid, state, 'data-san-tonic');
    return plan;
  }

  function enhanceTavernPanel(state) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('tavernGrid');
    if (!grid || !grid.parentNode) return null;
    injectStyles();

    var prev = document.getElementById('ddTavernRestStrip');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var summary = computeTavernRestSummary(state);
    var lang = ((state && state.lang === 'en') || root.__DD_LANG__ === 'en') ? 'en' : 'zh';
    var wrap = document.createElement('div');
    wrap.innerHTML = buildTavernRestHtml(summary, lang);
    if (wrap.firstElementChild) {
      grid.parentNode.insertBefore(wrap.firstElementChild, grid);
    }

    tagPartyCards(grid, state, 'data-tav-drink');
    return summary;
  }

  var api = {
    getSanitariumLevel: getSanitariumLevel,
    getSanitariumDiscount: getSanitariumDiscount,
    computeSquadTonicPlan: computeSquadTonicPlan,
    executeSquadTonicAll: executeSquadTonicAll,
    computeTavernRestSummary: computeTavernRestSummary,
    buildSanitariumTonicHtml: buildSanitariumTonicHtml,
    buildTavernRestHtml: buildTavernRestHtml,
    enhanceSanitariumPanel: enhanceSanitariumPanel,
    enhanceTavernPanel: enhanceTavernPanel,
  };

  root.DDPrepWardPolish = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
