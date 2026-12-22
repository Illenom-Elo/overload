/* ============================================================================
   M5_R55: Roster Filter, Smart Sort & Healthy Squad Auto-Fill Bar
   - Renders #ddRosterToolbar right above #rosterGrid in #secStagecoach
     (below #stagecoachGrid so desktop 5-col stagecoach layout is untouched).
   - Supports instant filtering (all / in_party / needs_care / resting),
     deterministic sorting (default / level / stress / hp_ratio), and 1-tap
     healthy squad auto-fill (#btnRosterAutoFillSquad) when partyUids < 4.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getHeroHealthRatio(h, getMaxHpFn) {
    if (!h) return 1;
    var maxHp = typeof getMaxHpFn === 'function' ? Number(getMaxHpFn(h) || h.maxHp || 100) : Number((h.stats && h.stats.maxHp) || h.maxHp || 100);
    var hp = Number(h.hp != null ? h.hp : maxHp);
    return maxHp > 0 ? hp / maxHp : 1;
  }

  function heroNeedsCare(h, getMaxHpFn) {
    if (!h) return false;
    var ratio = getHeroHealthRatio(h, getMaxHpFn);
    var stress = Number(h.stress || 0);
    var hasDisease = Array.isArray(h.diseases) && h.diseases.length > 0;
    var hasAff = Boolean(h.resolveState && h.resolveState.type === 'affliction');
    return ratio < 0.85 || stress >= 40 || !!h.injured || hasDisease || hasAff;
  }

  function computeFilteredSortedUids(G, filterMode, sortMode, getMaxHpFn) {
    if (!G || !Array.isArray(G.roster)) return [];
    var partySet = new Set(Array.isArray(G.partyUids) ? G.partyUids : []);
    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    var f = String(filterMode || 'all');
    var s = String(sortMode || 'default');

    var list = G.roster.map(function (h, idx) {
      return {
        h: h,
        uid: h.uid,
        idx: idx,
        inParty: partySet.has(h.uid),
        resting: restSet.has(h.uid),
        needsCare: heroNeedsCare(h, getMaxHpFn),
        hpRatio: getHeroHealthRatio(h, getMaxHpFn),
        stress: Number(h.stress || 0),
        level: Number(h.level || 0),
      };
    });

    if (f === 'in_party') list = list.filter(function (x) { return x.inParty; });
    else if (f === 'needs_care') list = list.filter(function (x) { return x.needsCare; });
    else if (f === 'resting') list = list.filter(function (x) { return x.resting; });

    if (s === 'level_desc') {
      list.sort(function (a, b) { return (b.level - a.level) || (a.idx - b.idx); });
    } else if (s === 'stress_desc') {
      list.sort(function (a, b) { return (b.stress - a.stress) || (a.idx - b.idx); });
    } else if (s === 'hp_asc') {
      list.sort(function (a, b) { return (a.hpRatio - b.hpRatio) || (a.idx - b.idx); });
    }
    return list.map(function (x) { return x.uid; });
  }

  function autoFillHealthySquad(G, getMaxHpFn) {
    if (!G || !Array.isArray(G.roster)) return { added: 0, partyCount: 0 };
    if (!Array.isArray(G.partyUids)) G.partyUids = [];
    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    // Clean stale/resting UIDs first
    var validSet = new Set(G.roster.map(function (h) { return h.uid; }));
    G.partyUids = G.partyUids.filter(function (u) { return validSet.has(u) && !restSet.has(u); });
    if (G.partyUids.length >= 4) return { added: 0, partyCount: G.partyUids.length };

    var inParty = new Set(G.partyUids);
    var avail = G.roster.filter(function (h) { return !inParty.has(h.uid) && !restSet.has(h.uid); });
    avail.sort(function (a, b) {
      var ra = getHeroHealthRatio(a, getMaxHpFn);
      var rb = getHeroHealthRatio(b, getMaxHpFn);
      var sa = (ra * 100) - (Number(a.stress || 0) * 0.6) + (Number(a.level || 0) * 8) - (a.injured ? 30 : 0);
      var sb = (rb * 100) - (Number(b.stress || 0) * 0.6) + (Number(b.level || 0) * 8) - (b.injured ? 30 : 0);
      return sb - sa;
    });

    var added = 0;
    for (var i = 0; i < avail.length && G.partyUids.length < 4; i++) {
      G.partyUids.push(avail[i].uid);
      added++;
    }
    return { added: added, partyCount: G.partyUids.length };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddRosterToolbarStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddRosterToolbarStyle';
    st.textContent =
      'body.dd-m5r37-onboarding #ddRosterToolbar{display:none!important;}' +
      '#ddRosterToolbar{margin:6px 0 10px;padding:8px 10px;border-radius:12px;background:rgba(22,19,40,0.92);border:1.5px solid rgba(148,163,184,0.35);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}' +
      '#ddRosterToolbar .dd-rt-filters{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddRosterToolbar .dd-rt-chip{min-height:44px;padding:6px 11px;border-radius:10px;border:1px solid rgba(148,163,184,0.4);background:#1b1633;color:#cbd5e1;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;}' +
      '#ddRosterToolbar .dd-rt-chip.active{border-color:#fbbf24;background:rgba(251,191,36,0.2);color:#fef08a;}' +
      '#ddRosterToolbar .dd-rt-right{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddRosterSortSel{min-height:44px;padding:6px 10px;border-radius:10px;background:#1b1633;color:#e2e8f0;border:1px solid rgba(148,163,184,0.45);font-size:12px;font-weight:700;}' +
      '#btnRosterAutoFillSquad{min-height:44px;min-width:136px;padding:6px 12px;border-radius:10px;border:1.5px solid #34d399;background:linear-gradient(180deg,#065f46,#064e3b);color:#d1fae5;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;}' +
      '#btnRosterAutoFillSquad:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function applyFilterAndSortDom(G, grid, filterMode, sortMode, getMaxHpFn) {
    if (!grid) return 0;
    var cards = Array.prototype.slice.call(grid.children);
    var byUid = Object.create(null);
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var marker = c.querySelector('[data-goto-guild]');
      var uid = (marker && marker.getAttribute('data-goto-guild')) || (G.roster[i] && G.roster[i].uid);
      if (uid) {
        c.dataset.rosterUid = uid;
        byUid[uid] = c;
      }
    }
    var visibleUids = computeFilteredSortedUids(G, filterMode, sortMode, getMaxHpFn);
    var visSet = new Set(visibleUids);
    for (var k = 0; k < cards.length; k++) {
      var u = cards[k].dataset.rosterUid;
      cards[k].style.display = (!u || visSet.has(u)) ? '' : 'none';
    }
    for (var j = 0; j < visibleUids.length; j++) {
      var el = byUid[visibleUids[j]];
      if (el) grid.appendChild(el);
    }
    return visibleUids.length;
  }

  function renderRosterToolbar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('rosterGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean((G && G.lang === 'en') || global.__DD_LANG__ === 'en');
    var filterMode = global._ddRosterFilter || 'all';
    var sortMode = global._ddRosterSort || 'default';

    var bar = document.getElementById('ddRosterToolbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddRosterToolbar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var restSet = new Set(Array.isArray(G.restingUids) ? G.restingUids : []);
    var partyLen = Array.isArray(G.partyUids) ? G.partyUids.length : 0;
    var availToFill = (G.roster || []).filter(function (h) {
      return !(G.partyUids || []).includes(h.uid) && !restSet.has(h.uid);
    }).length;
    var canFill = partyLen < 4 && availToFill > 0;
    var careCount = (G.roster || []).filter(function (h) { return heroNeedsCare(h, o.getHeroMaxHp); }).length;

    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', isEn ? 'Roster filter and sort toolbar' : '英雄筛选与排序工具栏');
    bar.dataset.filter = filterMode;
    bar.dataset.sort = sortMode;
    bar.innerHTML =
      '<div class="dd-rt-filters">' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'all' ? ' active' : '') + '" data-rt-filter="all" aria-pressed="' + (filterMode === 'all' ? 'true' : 'false') + '">' + (isEn ? 'All' : '全部') + ' (' + (G.roster || []).length + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'in_party' ? ' active' : '') + '" data-rt-filter="in_party" aria-pressed="' + (filterMode === 'in_party' ? 'true' : 'false') + '">🛡️ ' + (isEn ? 'Squad' : '出战中') + ' (' + partyLen + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'needs_care' ? ' active' : '') + '" data-rt-filter="needs_care" aria-pressed="' + (filterMode === 'needs_care' ? 'true' : 'false') + '">🩺 ' + (isEn ? 'Needs Care' : '伤病/高压') + ' (' + careCount + ')</button>' +
        '<button type="button" class="dd-rt-chip' + (filterMode === 'resting' ? ' active' : '') + '" data-rt-filter="resting" aria-pressed="' + (filterMode === 'resting' ? 'true' : 'false') + '">⛺ ' + (isEn ? 'Resting' : '休养中') + ' (' + restSet.size + ')</button>' +
      '</div>' +
      '<div class="dd-rt-right">' +
        '<select id="ddRosterSortSel" aria-label="' + (isEn ? 'Roster Sort' : '英雄排序') + '">' +
          '<option value="default"' + (sortMode === 'default' ? ' selected' : '') + '>' + (isEn ? 'Default Order' : '默认排序') + '</option>' +
          '<option value="level_desc"' + (sortMode === 'level_desc' ? ' selected' : '') + '>' + (isEn ? 'Level ↓' : '等级从高到低') + '</option>' +
          '<option value="stress_desc"' + (sortMode === 'stress_desc' ? ' selected' : '') + '>' + (isEn ? 'Stress ↓' : '压力从高到低') + '</option>' +
          '<option value="hp_asc"' + (sortMode === 'hp_asc' ? ' selected' : '') + '>' + (isEn ? 'HP% ↑' : '血量从低到高') + '</option>' +
        '</select>' +
        '<button type="button" id="btnRosterAutoFillSquad" aria-label="' + (isEn ? 'Auto-fill healthy squad' : '一键补齐健康小队') + '"' + (canFill ? '' : ' disabled') + '>' +
          (isEn ? ('⚡ Fill Squad (' + partyLen + '/4)') : ('⚡ 补齐健康小队 (' + partyLen + '/4)')) +
        '</button>' +
      '</div>';

    var visCount = applyFilterAndSortDom(G, grid, filterMode, sortMode, o.getHeroMaxHp);
    bar.dataset.visibleCount = String(visCount);

    bar.querySelectorAll('[data-rt-filter]').forEach(function (btn) {
      btn.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        global._ddRosterFilter = btn.getAttribute('data-rt-filter') || 'all';
        renderRosterToolbar(G, o);
      };
    });
    var sel = document.getElementById('ddRosterSortSel');
    if (sel) {
      sel.onchange = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62, pitchMul: 1.05 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        global._ddRosterSort = sel.value || 'default';
        renderRosterToolbar(G, o);
      };
    }
    var fillBtn = document.getElementById('btnRosterAutoFillSquad');
    if (fillBtn) {
      fillBtn.onclick = function () {
        var res = autoFillHealthySquad(G, o.getHeroMaxHp);
        try {
          if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
            if (res && res.added > 0) global.DDAudioSfx.playSfx('equip', { gainScale: 0.8 });
            else global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.6 });
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof o.onSquadFilled === 'function') o.onSquadFilled(res);
      };
    }
    return { visibleCount: visCount, careCount: careCount, canFill: canFill };
  }

  global.DDRosterFilterBar = {
    heroNeedsCare: heroNeedsCare,
    computeFilteredSortedUids: computeFilteredSortedUids,
    autoFillHealthySquad: autoFillHealthySquad,
    renderRosterToolbar: renderRosterToolbar,
  };
})(typeof window !== 'undefined' ? window : globalThis);
