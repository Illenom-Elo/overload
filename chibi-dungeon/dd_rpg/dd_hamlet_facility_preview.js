/* M5_R63: Hamlet Facility Next-Level Preview, Resource Shortage Readout & 44px Touch Upgrade Enhancement
 * Enriches #hamletFacilitiesBar rendered by renderHamletFacilitiesBar():
 *   1. Town development progress summary pill (totalLv/maxTotalLv + affordable upgrade count)
 *   2. Per-facility mini level bar + exact Next-Level unlock preview (f.descByLv(lv + 1))
 *   3. Exact resource shortage readout (gold / heirlooms deficit) or ready-to-upgrade badge
 *   4. Upgrades all [data-up-fac] buttons to >=44px mobile touch targets with clean contrast
 * Zero backdrop-filter, zero MutationObserver, 100% unit-testable pure functions.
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

  function computeFacilityPlans(state, facilities) {
    var facState = (state && state.facilities) || {};
    var gold = Math.max(0, Number(state && state.gold) || 0);
    var heirlooms = Math.max(0, Number(state && state.heirlooms) || 0);
    var list = Array.isArray(facilities) ? facilities : [];

    var totalLv = 0;
    var maxTotalLv = 0;
    var upgradableCount = 0;
    var plans = [];

    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (!f || !f.id) continue;
      var maxLv = Number(f.maxLv) || 5;
      var lv = Math.max(1, Math.min(maxLv, Number(facState[f.id]) || 1));
      var isMax = lv >= maxLv;
      var c = (!isMax && typeof f.cost === 'function') ? (f.cost(lv) || {}) : { gold: 0, heirlooms: 0 };
      var costGold = Math.max(0, Number(c.gold) || 0);
      var costHeirlooms = Math.max(0, Number(c.heirlooms) || 0);
      var off = (!isMax && root.DDSystems && typeof root.DDSystems.computeMaterialGoldOffset === 'function')
        ? root.DDSystems.computeMaterialGoldOffset(costGold, costHeirlooms, 0, state)
        : null;
      var needGold = isMax ? 0 : (off ? off.shortfallGold : Math.max(0, costGold - gold));
      var needHeirlooms = isMax ? 0 : Math.max(0, costHeirlooms - heirlooms);
      var canUpgrade = !isMax && (off ? off.affordable : (needGold === 0 && needHeirlooms === 0));

      totalLv += lv;
      maxTotalLv += maxLv;
      if (canUpgrade) upgradableCount++;

      var isEn = (state && typeof state.lang === 'string' && state.lang) ? /^en/i.test(state.lang) : (root.__DD_LANG__ === 'en' || !!(typeof G !== 'undefined' && G && G.lang === 'en'));
      plans.push({
        id: f.id,
        zh: f.zh || f.id,
        en: f.en || f.zh || f.id,
        icon: f.icon || '🏰',
        lv: lv,
        maxLv: maxLv,
        isMax: isMax,
        progressPct: Math.round((lv / maxLv) * 100),
        curDesc: (isEn && typeof f.descByLvEn === 'function') ? String(f.descByLvEn(lv) || '') : (typeof f.descByLv === 'function' ? String(f.descByLv(lv) || '') : ''),
        nextDesc: !isMax ? ((isEn && typeof f.descByLvEn === 'function') ? String(f.descByLvEn(lv + 1) || '') : (typeof f.descByLv === 'function' ? String(f.descByLv(lv + 1) || '') : '')) : '',
        costGold: costGold,
        costHeirlooms: costHeirlooms,
        needGold: needGold,
        needHeirlooms: needHeirlooms,
        canUpgrade: canUpgrade,
      });
    }

    return {
      totalLv: totalLv,
      maxTotalLv: maxTotalLv,
      upgradableCount: upgradableCount,
      plans: plans,
    };
  }

  function formatShortageText(plan, lang) {
    if (!plan || plan.isMax || plan.canUpgrade) return '';
    var en = lang === 'en';
    var parts = [];
    if (plan.needGold > 0) parts.push(plan.needGold + '🪙');
    if (plan.needHeirlooms > 0) parts.push(plan.needHeirlooms + '🏺');
    if (!parts.length) return '';
    return (en ? 'Need ' : '差 ') + parts.join(' + ');
  }

  function buildFacilitySummaryHtml(summary, lang) {
    var en = lang === 'en';
    var readyCls = summary.upgradableCount > 0 ? 'dd-fac-sum-ready' : 'dd-fac-sum-wait';
    var readyTxt = summary.upgradableCount > 0
      ? (en ? ('⚡ ' + summary.upgradableCount + ' Ready to Upgrade') : ('⚡ 当前可升级 ' + summary.upgradableCount + ' 项'))
      : (en ? '⏳ Gather Gold / Heirlooms' : '⏳ 暂无可立即升级项');
    return (
      '<div id="ddHamletFacSummaryRow" class="dd-fac-sum-row" role="status" aria-live="polite" aria-label="' + escHtml(en ? 'Town facility upgrade summary' : '城镇设施建设进度摘要') + '">' +
        '<span class="dd-fac-sum-pill">🏛️ ' + (en ? 'Town Lv ' : '城镇建设 ') + summary.totalLv + '/' + summary.maxTotalLv + '</span>' +
        '<span class="dd-fac-sum-pill ' + readyCls + '">' + readyTxt + '</span>' +
      '</div>'
    );
  }

  function buildNextPreviewHtml(plan, lang) {
    var en = lang === 'en';
    var statusHtml = '';
    if (plan.isMax) {
      statusHtml = '<div class="dd-fac-status dd-fac-status-max">👑 ' + (en ? 'Max Level Reached' : '已达最高等级') + '</div>';
    } else if (plan.canUpgrade) {
      statusHtml = '<div class="dd-fac-status dd-fac-status-ready">✨ ' + (en ? 'Resources Ready' : '资源已齐，可立即升级') + '</div>';
    } else {
      statusHtml = '<div class="dd-fac-status dd-fac-status-short">⚠️ ' + escHtml(formatShortageText(plan, lang)) + '</div>';
    }

    var nextLine = plan.isMax
      ? ''
      : '<div class="dd-fac-next-txt"><span class="dd-fac-next-lbl">⬆️ ' + (en ? ('Lv.' + (plan.lv + 1) + ': ') : ('下级 Lv.' + (plan.lv + 1) + '：')) + '</span>' + escHtml(plan.nextDesc) + '</div>';
    var facLabel = en ? (plan.en || plan.zh || plan.id) : (plan.zh || plan.id);
    var progAria = en
      ? (facLabel + ' level ' + plan.lv + ' of ' + plan.maxLv)
      : (facLabel + ' 等级 ' + plan.lv + '/' + plan.maxLv);

    return (
      '<div class="dd-fac-next-box" data-fac-preview="' + escHtml(plan.id) + '">' +
        '<div class="dd-fac-prog-track" role="progressbar" aria-valuemin="0" aria-valuemax="' + plan.maxLv + '" aria-valuenow="' + plan.lv + '" aria-label="' + escHtml(progAria) + '"><div class="dd-fac-prog-fill" style="width:' + plan.progressPct + '%"></div></div>' +
        nextLine +
        statusHtml +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddHamletFacPreviewStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddHamletFacPreviewStyles';
    st.textContent = [
      '.dd-fac-sum-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px;align-items:center;}',
      '.dd-fac-sum-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(46,37,72,0.94);border:1px solid rgba(154,132,190,0.5);color:#efe6ff;}',
      '.dd-fac-sum-ready{background:rgba(22,82,58,0.94);border-color:rgba(92,218,162,0.7);color:#c8ffe4;}',
      '.dd-fac-sum-wait{background:rgba(52,44,70,0.88);border-color:rgba(148,136,176,0.45);color:#cfc6e2;}',
      '.dd-fac-next-box{margin:6px 0 8px;padding:6px 8px;background:rgba(19,15,34,0.9);border:1px solid rgba(132,108,172,0.42);border-radius:8px;display:flex;flex-direction:column;gap:4px;font-size:11px;line-height:1.38;}',
      '.dd-fac-prog-track{height:5px;border-radius:999px;background:rgba(62,50,92,0.85);overflow:hidden;}',
      '.dd-fac-prog-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#d9a441,#ffe082);}',
      '.dd-fac-next-txt{color:#e8def8;}',
      '.dd-fac-next-lbl{color:#ffd875;font-weight:800;}',
      '.dd-fac-status{font-size:10.5px;font-weight:800;}',
      '.dd-fac-status-ready{color:#9ff7cb;}',
      '.dd-fac-status-short{color:#ffcf87;}',
      '.dd-fac-status-max{color:#ffe494;}',
      '#hamletFacilitiesBar [data-up-fac]{min-height:44px !important;padding:8px 10px !important;font-size:12px !important;font-weight:800 !important;display:inline-flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;}',
      '@media (max-width:960px) and (max-height:500px){.dd-fac-sum-row,.dd-fac-next-box{display:none !important;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceHamletFacilities(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var bar = document.getElementById('hamletFacilitiesBar');
    if (!bar) return 0;
    injectStyles();

    var facilities = Array.isArray(opts.facilities)
      ? opts.facilities
      : ((root.DDSystems && Array.isArray(root.DDSystems.DD_FACILITIES)) ? root.DDSystems.DD_FACILITIES : []);
    if (!facilities.length) return 0;

    var lang = ((state && state.lang === 'en') || ((!state || !state.lang) && root.__DD_LANG__ === 'en')) ? 'en' : 'zh';
    var summary = computeFacilityPlans(state, facilities);

    var head = bar.querySelector('.hamlet-fac-head');
    if (head) {
      var prevSum = head.querySelector('#ddHamletFacSummaryRow');
      if (prevSum && prevSum.parentNode) prevSum.parentNode.removeChild(prevSum);
      var wrapSum = document.createElement('div');
      wrapSum.innerHTML = buildFacilitySummaryHtml(summary, lang);
      if (wrapSum.firstElementChild) head.appendChild(wrapSum.firstElementChild);
    }

    var planById = {};
    for (var i = 0; i < summary.plans.length; i++) {
      planById[summary.plans[i].id] = summary.plans[i];
    }

    var btns = bar.querySelectorAll('[data-up-fac]');
    var enhanced = 0;
    for (var b = 0; b < btns.length; b++) {
      var btn = btns[b];
      var fid = btn.getAttribute('data-up-fac');
      var plan = planById[fid];
      if (!plan) continue;
      var card = btn.parentElement;
      if (!card) continue;
      var prevBox = card.querySelector('.dd-fac-next-box');
      if (prevBox && prevBox.parentNode) prevBox.parentNode.removeChild(prevBox);
      var wrapBox = document.createElement('div');
      wrapBox.innerHTML = buildNextPreviewHtml(plan, lang);
      if (wrapBox.firstElementChild) {
        card.insertBefore(wrapBox.firstElementChild, btn);
        enhanced++;
      }
    }
    return enhanced;
  }

  var api = {
    computeFacilityPlans: computeFacilityPlans,
    formatShortageText: formatShortageText,
    buildFacilitySummaryHtml: buildFacilitySummaryHtml,
    buildNextPreviewHtml: buildNextPreviewHtml,
    enhanceHamletFacilities: enhanceHamletFacilities,
  };

  if (typeof document !== 'undefined') {
    var _bootFacPreview = function () {
      var bar = document.getElementById('hamletFacilitiesBar');
      if (bar && bar.querySelector('[data-up-fac]') && !bar.querySelector('.dd-fac-next-box')) {
        enhanceHamletFacilities((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (typeof window !== 'undefined' && window.addEventListener && !root.__ddHamletFacPreviewLangBound) {
      root.__ddHamletFacPreviewLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        var bar = document.getElementById('hamletFacilitiesBar');
        if (bar && bar.querySelector('[data-up-fac]')) {
          enhanceHamletFacilities((root.DDAppState && root.DDAppState.G) || null, {});
        }
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootFacPreview);
    else _bootFacPreview();
  }

  root.DDHamletFacilityPreview = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
