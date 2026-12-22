/* M5_R65: Hero Path Party Quick-Switch Strip & Live Stat-Delta Comparison Chips
 * Enriches #campHeroPathsSection rendered by renderCampHeroPathsSection():
 *   1. Displays a party-wide specialization status pill (e.g., "🧭 小队专精 2/4") + 44px quick-switch
 *      pills for each active party hero showing their current Hero Path name.
 *   2. Injects exact color-coded stat delta chips (vs. the hero's currently active path) onto every
 *      candidate .camp-path-card (HP, DMG%, CRIT%, PROT%, SPD, DODGE, REACT%, HEAL%) so build
 *      trade-offs are immediately readable without mental arithmetic.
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

  function resolvePathObj(hero, state, ddSystems) {
    var sys = ddSystems || root.DDSystems;
    var rawId = (hero && hero.heroPath) || (state && state.heroPaths && hero && state.heroPaths[hero.id]) || 'wanderer';
    if (sys && typeof sys.resolveHeroPath === 'function') {
      return sys.resolveHeroPath(hero && hero.id, rawId) || { id: rawId, zh: rawId, icon: '🧭' };
    }
    return { id: rawId, zh: rawId, icon: '🧭' };
  }

  function computeEffectiveSnapshot(hero, pathId, ddSystems) {
    var sys = ddSystems || root.DDSystems;
    var pm = (sys && typeof sys.computeHeroProgressionMods === 'function')
      ? (sys.computeHeroProgressionMods(Object.assign({}, hero, { heroPath: pathId })) || {})
      : {};
    var base = (hero && hero.stats) || {};
    return {
      hp: Math.max(12, Math.round((base.maxHp || 40) * (1 + (pm.maxHpPct || 0) / 100))),
      dmgPct: Number(pm.dmgPct) || 0,
      crit: Number(pm.crit) || 0,
      prot: Math.max(0, Math.min(60, (base.prot || 5) + (pm.prot || 0))),
      spd: (base.spd || 5) + (pm.spd || 0),
      dodge: (base.dodge || 10) + (pm.dodge || 0),
      reactDmgPct: Number(pm.reactDmgPct) || 0,
      healPct: Number(pm.healPct) || 0,
    };
  }

  function computePathStatDeltas(hero, candidatePathId, activePathId, ddSystems, lang) {
    var en = lang === 'en';
    var cur = computeEffectiveSnapshot(hero, activePathId, ddSystems);
    var cand = computeEffectiveSnapshot(hero, candidatePathId, ddSystems);
    var fields = [
      { key: 'hp', zh: '生命', en: 'HP', suffix: '' },
      { key: 'dmgPct', zh: '伤害', en: 'DMG', suffix: '%' },
      { key: 'crit', zh: '暴击', en: 'CRIT', suffix: '%' },
      { key: 'prot', zh: '护甲', en: 'PROT', suffix: '%' },
      { key: 'spd', zh: '速度', en: 'SPD', suffix: '' },
      { key: 'dodge', zh: '闪避', en: 'DODGE', suffix: '' },
      { key: 'reactDmgPct', zh: '反应', en: 'REACT', suffix: '%' },
      { key: 'healPct', zh: '治疗', en: 'HEAL', suffix: '%' },
    ];
    var deltas = [];
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var d = cand[f.key] - cur[f.key];
      if (!d) continue;
      deltas.push({
        key: f.key,
        delta: d,
        positive: d > 0,
        label: (en ? f.en : f.zh) + (d > 0 ? '+' : '') + d + f.suffix,
      });
    }
    return deltas;
  }

  function computePartyPathSummary(state, selectedUid, ddSystems) {
    var g = state || {};
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var partyUids = Array.isArray(g.partyUids) ? g.partyUids : [];
    var byUid = {};
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && roster[i].uid) byUid[roster[i].uid] = roster[i];
    }
    var members = [];
    var specializedCount = 0;
    for (var p = 0; p < partyUids.length; p++) {
      var h = byUid[partyUids[p]];
      if (!h) continue;
      var pathObj = resolvePathObj(h, g, ddSystems);
      var isSpecialized = pathObj.id !== 'wanderer';
      if (isSpecialized) specializedCount++;
      members.push({
        rank: p + 1,
        uid: h.uid,
        id: h.id,
        name: ((typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (g && g.lang === 'en') ? (h.en_name || h.zh_name || h.id) : (h.zh_name || h.id)),
        pathId: pathObj.id,
        pathName: ((typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')) || (g && g.lang === 'en') ? (pathObj.en || pathObj.zh || pathObj.id) : (pathObj.zh || pathObj.id)),
        pathIcon: pathObj.icon || '🧭',
        isSpecialized: isSpecialized,
        isSelected: h.uid === selectedUid,
      });
    }
    return {
      partyCount: members.length,
      specializedCount: specializedCount,
      members: members,
    };
  }

  function buildPartyStripHtml(summary, lang) {
    var en = lang === 'en';
    var statusCls = summary.specializedCount === summary.partyCount && summary.partyCount > 0
      ? 'dd-hp-sum-done'
      : 'dd-hp-sum-hint';
    var statusTxt = summary.partyCount === 0
      ? (en ? '🧭 No active party' : '🧭 暂无出战小队')
      : (en
        ? ('🧭 Party Paths ' + summary.specializedCount + '/' + summary.partyCount + ' Specialized')
        : ('🧭 出战小队道途专精 ' + summary.specializedCount + '/' + summary.partyCount));

    var pills = summary.members.map(function (m) {
      var cls = 'dd-hp-member-btn' + (m.isSelected ? ' active' : '') + (m.isSpecialized ? ' spec' : '');
      var mAria = 'R' + m.rank + ' ' + m.name + ' · ' + m.pathName;
      return '<button type="button" class="' + cls + '" data-path-hero-uid="' + escHtml(m.uid) + '" aria-pressed="' + (m.isSelected ? 'true' : 'false') + '" aria-label="' + escHtml(mAria) + '">' +
        '<span class="dd-hp-m-rank">R' + m.rank + '</span>' +
        '<span class="dd-hp-m-name">' + escHtml(m.name) + '</span>' +
        '<span class="dd-hp-m-path">' + m.pathIcon + ' ' + escHtml(m.pathName) + '</span>' +
      '</button>';
    }).join('');

    return (
      '<div id="ddPathPartyStrip" class="dd-hp-strip" role="region" aria-label="' + escHtml(en ? 'Party hero path quick switch' : '出战小队道途快速切换') + '">' +
        '<div class="dd-hp-strip-head">' +
          '<span class="dd-hp-sum-pill ' + statusCls + '">' + statusTxt + '</span>' +
          '<span class="dd-hp-tip">' + (en ? 'Tap hero to compare stat deltas' : '点选出战英雄直看道途属性差值') + '</span>' +
        '</div>' +
        '<div class="dd-hp-member-row">' + pills + '</div>' +
      '</div>'
    );
  }

  function buildDeltaChipsHtml(deltas, isActive, lang) {
    var en = lang === 'en';
    if (isActive) {
      return '<div class="dd-hp-delta-row"><span class="dd-hp-d-cur">★ ' + (en ? 'Active Path Baseline' : '当前启用道途基准') + '</span></div>';
    }
    if (!deltas || !deltas.length) {
      return '<div class="dd-hp-delta-row"><span class="dd-hp-d-eq">' + (en ? 'Same base stats' : '基础属性持平') + '</span></div>';
    }
    var chips = deltas.map(function (d) {
      return '<span class="dd-hp-d-chip ' + (d.positive ? 'pos' : 'neg') + '">' + escHtml(d.label) + '</span>';
    }).join('');
    return '<div class="dd-hp-delta-row"><span class="dd-hp-d-lbl">' + (en ? 'vs Cur:' : '较当前:') + '</span>' + chips + '</div>';
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddHeroPathDeltaStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddHeroPathDeltaStyles';
    st.textContent = [
      '.dd-hp-strip{margin:6px 0 10px;padding:8px 9px;background:rgba(20,16,36,0.92);border:1px solid rgba(142,118,184,0.44);border-radius:10px;display:flex;flex-direction:column;gap:7px;}',
      '.dd-hp-strip-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}',
      '.dd-hp-sum-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;}',
      '.dd-hp-sum-done{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.68);color:#c8ffe4;}',
      '.dd-hp-sum-hint{background:rgba(56,42,88,0.94);border:1px solid rgba(212,175,92,0.58);color:#ffe9b5;}',
      '.dd-hp-tip{font-size:11px;color:#b8acd0;}',
      '.dd-hp-member-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
      '@media (min-width:720px){.dd-hp-member-row{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '.dd-hp-member-btn{min-height:44px;padding:6px 8px;border-radius:9px;background:rgba(36,29,58,0.94);border:1px solid rgba(142,120,180,0.45);color:#efe6ff;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;cursor:pointer;text-align:left;box-sizing:border-box;}',
      '.dd-hp-member-btn.active{background:rgba(70,50,108,0.96);border-color:#f5c556;box-shadow:0 0 0 1px rgba(245,197,86,0.45);}',
      '.dd-hp-member-btn.spec .dd-hp-m-path{color:#9ff7cb;}',
      '.dd-hp-m-rank{font-size:10px;font-weight:900;color:#ffd875;}',
      '.dd-hp-m-name{font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '.dd-hp-m-path{font-size:10.5px;color:#c9bedf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '.dd-hp-delta-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:5px;}',
      '.dd-hp-d-lbl{font-size:10.5px;color:#b6a9ce;font-weight:700;}',
      '.dd-hp-d-chip{display:inline-flex;align-items:center;padding:1px 6px;border-radius:6px;font-size:10.5px;font-weight:800;}',
      '.dd-hp-d-chip.pos{background:rgba(22,82,58,0.92);border:1px solid rgba(92,218,162,0.58);color:#c8ffe4;}',
      '.dd-hp-d-chip.neg{background:rgba(94,32,36,0.92);border:1px solid rgba(238,118,118,0.58);color:#ffd2d2;}',
      '.dd-hp-d-cur{font-size:10.5px;font-weight:800;color:#ffe494;}',
      '.dd-hp-d-eq{font-size:10.5px;color:#b8acd0;}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceCampHeroPaths(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var box = document.getElementById('campHeroPathsSection');
    if (!box) return 0;
    var sel = document.getElementById('campPathHeroSelect');
    if (!sel) return 0;
    injectStyles();

    var liveG = state || (root.DDAppState && root.DDAppState.G) || null;
    if (!liveG || !Array.isArray(liveG.roster)) return 0;
    var ddSystems = opts.ddSystems || root.DDSystems;
    var lang = (liveG.lang === 'en' || (!liveG.lang && root.__DD_LANG__ === 'en')) ? 'en' : 'zh';
    var selectedUid = sel.value;
    var hero = liveG.roster.find(function (h) { return h && h.uid === selectedUid; }) || liveG.roster[0];
    if (!hero) return 0;

    // 1. Mount party quick-switch strip right below .camp-paths-bar
    var prevStrip = box.querySelector('#ddPathPartyStrip');
    if (prevStrip && prevStrip.parentNode) prevStrip.parentNode.removeChild(prevStrip);
    var summary = computePartyPathSummary(liveG, hero.uid, ddSystems);
    var wrapStrip = document.createElement('div');
    wrapStrip.innerHTML = buildPartyStripHtml(summary, lang);
    var stripNode = wrapStrip.firstElementChild;
    var grid = box.querySelector('.camp-paths-grid');
    if (stripNode && grid && grid.parentNode) {
      grid.parentNode.insertBefore(stripNode, grid);
      stripNode.querySelectorAll('[data-path-hero-uid]').forEach(function (btn) {
        btn.onclick = function () {
          var targetUid = btn.getAttribute('data-path-hero-uid');
          var liveSel = document.getElementById('campPathHeroSelect');
          if (liveSel && targetUid && liveSel.value !== targetUid) {
            try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.68, pitchMul: 1.04 }); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
            liveSel.value = targetUid;
            if (typeof liveSel.onchange === 'function') liveSel.onchange();
            else liveSel.dispatchEvent(new Event('change'));
          }
        };
      });
    }

    // 2. Inject stat delta chips into each .camp-path-card
    var activePathId = resolvePathObj(hero, liveG, ddSystems).id;
    var cards = box.querySelectorAll('.camp-path-card[data-camp-path-id]');
    var updated = 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var pid = card.getAttribute('data-camp-path-id');
      var prevDelta = card.querySelector('.dd-hp-delta-row');
      if (prevDelta && prevDelta.parentNode) prevDelta.parentNode.removeChild(prevDelta);
      var isAct = pid === activePathId;
      var deltas = isAct ? [] : computePathStatDeltas(hero, pid, activePathId, ddSystems, lang);
      var w = document.createElement('div');
      w.innerHTML = buildDeltaChipsHtml(deltas, isAct, lang);
      if (w.firstElementChild) {
        card.appendChild(w.firstElementChild);
        updated++;
      }
    }
    return updated;
  }

  var api = {
    computeEffectiveSnapshot: computeEffectiveSnapshot,
    computePathStatDeltas: computePathStatDeltas,
    computePartyPathSummary: computePartyPathSummary,
    buildPartyStripHtml: buildPartyStripHtml,
    buildDeltaChipsHtml: buildDeltaChipsHtml,
    enhanceCampHeroPaths: enhanceCampHeroPaths,
  };

  if (typeof document !== 'undefined') {
    var _bootPathDelta = function () {
      var box = document.getElementById('campHeroPathsSection');
      if (box && document.getElementById('campPathHeroSelect') && !document.getElementById('ddPathPartyStrip')) {
        enhanceCampHeroPaths((root.DDAppState && root.DDAppState.G) || null, {});
      }
    };
    if (typeof window !== 'undefined' && window.addEventListener && !root.__ddHeroPathDeltaLangBound) {
      root.__ddHeroPathDeltaLangBound = true;
      window.addEventListener('dd:lang-changed', function () {
        if (document.getElementById('campHeroPathsSection') && document.getElementById('campPathHeroSelect')) {
          enhanceCampHeroPaths((root.DDAppState && root.DDAppState.G) || null, {});
        }
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootPathDelta);
    else _bootPathDelta();
  }

  root.DDHeroPathDeltaStrip = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
