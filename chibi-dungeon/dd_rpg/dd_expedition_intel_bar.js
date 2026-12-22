/* ============================================================================
   M5_R53: Expedition Difficulty Intel & Supply Fee Preview Bar
   - Renders #ddExpeditionIntelBar right above #regionMapGrid in #secExpedition.
   - Reads real DD_DIFFICULTIES scaling (hpMul/dmgMul/stressMul/lootMul),
     exact supply fee & barebones fallback rules, and active squad avg resolve
     level vs recommended tier.
   - Live-updates when #mapDiffSelect or #mapLengthSelect changes.
   - Zero MutationObserver, zero backdrop-filter, responsive 390px mobile safe.
   ============================================================================ */
(function (global) {
  'use strict';

  var REC_LV = { apprentice: 0, veteran: 2, champion: 4, darkest: 5 };

  function computeExpeditionPreview(G, diffId, totalFloors, diffsMap) {
    var dKey = String(diffId || 'apprentice');
    var floors = Math.max(1, Math.min(3, Number(totalFloors || 3)));
    var diffs = diffsMap || (global.DD_DIFFICULTIES || {});
    var spec = diffs[dKey] || diffs.apprentice || {
      id: dKey, zh: dKey, hpMul: 1, dmgMul: 1, stressMul: 1, lootMul: 1
    };

    var week = Number((G && G.week) || 1);
    var gold = Number((G && G.gold) || 0);
    var torches = Number((G && G.torches) || 0);
    var rawFee = (week <= 2 || floors <= 1) ? 0 : (floors === 3 ? 420 : 260);
    var barebones = rawFee > 0 && gold < rawFee;
    var paidFee = barebones ? 0 : rawFee;
    var torchSpend = torches >= 2 ? 2 : 0;

    var roster = (G && Array.isArray(G.roster)) ? G.roster : [];
    var uids = (G && Array.isArray(G.partyUids) && G.partyUids.length)
      ? G.partyUids
      : roster.slice(0, 4).map(function (h) { return h.uid; });
    var squad = [];
    for (var i = 0; i < uids.length; i++) {
      var h = roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) squad.push(h);
    }
    var avgLv = squad.length
      ? squad.reduce(function (s, h) { return s + Number(h.level || 0); }, 0) / squad.length
      : 0;
    var recLv = REC_LV[dKey] != null ? REC_LV[dKey] : 0;
    var gap = avgLv - recLv;
    var tier = gap >= 0 ? 'ready' : (gap >= -1.5 ? 'caution' : 'danger');

    return {
      diffId: dKey,
      diffZh: spec.zh || dKey,
      diffEn: spec.en || ({ apprentice: 'Apprentice (Lv.1)', veteran: 'Veteran (Lv.3)', champion: 'Champion (Lv.5)', darkest: 'Darkest (Lv.6)' }[dKey] || spec.zh || dKey),
      floors: floors,
      hpMul: Number(spec.hpMul || 1),
      dmgMul: Number(spec.dmgMul || 1),
      stressMul: Number(spec.stressMul || 1),
      lootMul: Number(spec.lootMul || 1),
      rawFee: rawFee,
      paidFee: paidFee,
      barebones: barebones,
      torchSpend: torchSpend,
      weekFree: week <= 2 && floors > 1,
      avgLv: Math.round(avgLv * 10) / 10,
      recLv: recLv,
      matchupTier: tier,
    };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddExpeditionIntelStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddExpeditionIntelStyle';
    st.textContent =
      '#ddExpeditionIntelBar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(20,24,46,0.92);border:1.5px solid rgba(96,165,250,0.45);display:flex;flex-direction:column;gap:6px;font-size:12px;color:#e2e8f0;line-height:1.4;}' +
      '#ddExpeditionIntelBar .dd-ei-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}' +
      '#ddExpeditionIntelBar .dd-ei-badge{padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:800;white-space:nowrap;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.ready{background:rgba(16,185,129,0.22);border:1px solid #34d399;color:#a7f3d0;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.caution{background:rgba(245,158,11,0.22);border:1px solid #fbbf24;color:#fde68a;}' +
      '#ddExpeditionIntelBar .dd-ei-badge.danger{background:rgba(239,68,68,0.24);border:1px solid #f87171;color:#fecaca;}' +
      '#ddExpeditionIntelBar .dd-ei-chips{display:flex;flex-wrap:wrap;gap:6px;}' +
      '#ddExpeditionIntelBar .dd-ei-chip{padding:3px 8px;border-radius:8px;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.3);font-size:11.5px;color:#cbd5e1;}';
    document.head.appendChild(st);
  }

  function renderExpeditionIntelBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('regionMapGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var diffSel = document.getElementById('mapDiffSelect');
    var lenSel = document.getElementById('mapLengthSelect');
    var diffId = (diffSel && diffSel.value) || 'apprentice';
    var floors = Number((lenSel && lenSel.value) || 3);
    var isEn = Boolean((G && G.lang === 'en') || ((!G || !G.lang) && global.__DD_LANG__ === 'en'));

    var info = computeExpeditionPreview(G, diffId, floors, o.difficulties || global.DD_DIFFICULTIES);

    var bar = document.getElementById('ddExpeditionIntelBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddExpeditionIntelBar';
      grid.parentNode.insertBefore(bar, grid);
    }
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', isEn ? 'Expedition difficulty intel and supply cost estimate' : '远征难度情报与补给费用预估');

    var badgeText = info.matchupTier === 'ready'
      ? (isEn ? '✅ Squad Ready' : '✅ 战力稳健')
      : (info.matchupTier === 'caution'
          ? (isEn ? '⚠️ Challenging · Upgrade Advised' : '⚠️ 略有压力 · 建议先强化')
          : (isEn ? '🔥 High Risk · Under-leveled' : '🔥 越级高压攻坚'));

    var feeText = info.barebones
      ? (isEn ? '0🪙 (Free Light Kit Fallback)' : '0🪙（金币不足自动转轻装免押金补给）')
      : (info.paidFee === 0
          ? (info.weekFree
              ? (isEn ? '0🪙 (Week 1-2 Free Supplies)' : '0🪙（前2周目新手免补给费）')
              : (isEn ? '0🪙 (1-Floor Free Entry)' : '0🪙（1层速刷免补给费）'))
          : (info.paidFee + '🪙'));

    bar.dataset.diffId = info.diffId;
    bar.dataset.floors = String(info.floors);
    bar.dataset.matchup = info.matchupTier;
    bar.innerHTML =
      '<div class="dd-ei-top">' +
        '<div><b>🧭 ' + (isEn ? 'Expedition Intel' : '远征情报与补给预估') + '</b> · ' +
          '<b style="color:#93c5fd">' + (isEn ? info.diffEn : info.diffZh) + '</b> · ' + info.floors + (isEn ? 'F' : ' 层') +
        '</div>' +
        '<span class="dd-ei-badge ' + info.matchupTier + '">' + badgeText + ' (Lv.' + info.avgLv + '/' + info.recLv + ')</span>' +
      '</div>' +
      '<div class="dd-ei-chips">' +
        '<span class="dd-ei-chip">' + (isEn ? 'Enemy HP ' : '敌血 ') + '<b>×' + info.hpMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Enemy DMG ' : '敌伤 ') + '<b>×' + info.dmgMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Stress ' : '压力 ') + '<b>×' + info.stressMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip" style="color:#fde047">' + (isEn ? 'Loot ' : '战利品 ') + '<b>×' + info.lootMul.toFixed(2) + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Supply Fee: ' : '补给费：') + '<b>' + feeText + '</b></span>' +
        '<span class="dd-ei-chip">' + (isEn ? 'Torch: ' : '火把：') + '<b>-' + info.torchSpend + '🔥</b></span>' +
      '</div>';

    var bindRefresh = function (el) {
      if (el && !el.dataset.ddIntelBound) {
        el.dataset.ddIntelBound = '1';
        el.addEventListener('change', function () {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.58, pitchMul: 1.04 }); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          renderExpeditionIntelBar((global.DDAppState && global.DDAppState.G) || G, o);
        });
      }
    };
    bindRefresh(diffSel);
    bindRefresh(lenSel);
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddExpeditionIntelLangBound) {
      global.__ddExpeditionIntelLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('regionMapGrid')) {
          renderExpeditionIntelBar((global.DDAppState && global.DDAppState.G) || G, o);
        }
      });
    }
    return info;
  }

  global.DDExpeditionIntelBar = {
    computeExpeditionPreview: computeExpeditionPreview,
    renderExpeditionIntelBar: renderExpeditionIntelBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);
