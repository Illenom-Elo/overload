/* M5_R62: Expedition 7-Region Card Boss, Set-Drop & Torch-Drain Tactical Intel
 * Enriches each region card inside #regionMapGrid with:
 *   1. Recommended difficulty tier badge (live-compared against #mapDiffSelect)
 *   2. Exact torch drain modifier (+15%, -10%, standard)
 *   3. Owned gear collection count for that region (vault + equipped + crafted)
 *   4. Regional Boss lineup preview (top 3 bosses + total count)
 *   5. Regional exclusive Equipment Sets (3 sets per region with element icon & hover tooltip)
 * Zero backdrop-filter, zero MutationObserver, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  var TIER_LABELS = {
    zh: { apprentice: '见习', veteran: '老兵', champion: '冠军', darkest: '极暗' },
    en: { apprentice: 'Apprentice', veteran: 'Veteran', champion: 'Champion', darkest: 'Darkest' },
  };
  var TIER_ORDER = { apprentice: 0, veteran: 1, champion: 2, darkest: 3 };
  var ELEM_ICONS = {
    freeze: '❄️',
    burn: '🔥',
    poison: '☠️',
    bleed: '🩸',
    shock: '⚡',
    void: '🌀',
    sunder: '💥',
    curse: '🕯️',
    holy: '✨',
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveItemRegion(itemOrId, equipById) {
    if (!itemOrId) return '';
    if (typeof itemOrId === 'string') {
      var ref = equipById && equipById[itemOrId];
      return ref ? (ref.region || ref.regionId || '') : '';
    }
    if (typeof itemOrId === 'object') {
      if (itemOrId.region) return itemOrId.region;
      if (itemOrId.regionId) return itemOrId.regionId;
      if (itemOrId.id && equipById && equipById[itemOrId.id]) {
        return equipById[itemOrId.id].region || equipById[itemOrId.id].regionId || '';
      }
    }
    return '';
  }

  function countOwnedRegionGear(state, regionId, equipById) {
    if (!state || !regionId) return 0;
    var count = 0;
    var seenCrafted = {};
    if (Array.isArray(state.vault)) {
      for (var i = 0; i < state.vault.length; i++) {
        var v = state.vault[i];
        if (resolveItemRegion(v, equipById) === regionId) count++;
        if (v && typeof v === 'string' && v.indexOf('crafted_') === 0) seenCrafted[v] = true;
      }
    }
    if (Array.isArray(state.roster)) {
      for (var r = 0; r < state.roster.length; r++) {
        var h = state.roster[r];
        var hEq = (h && h.equipment && typeof h.equipment === 'object') ? h.equipment : ((h && h.equip && typeof h.equip === 'object') ? h.equip : null);
        if (!hEq) continue;
        var keys = Object.keys(hEq);
        for (var k = 0; k < keys.length; k++) {
          var eqVal = hEq[keys[k]];
          if (!eqVal) continue;
          if (resolveItemRegion(eqVal, equipById) === regionId) count++;
          if (typeof eqVal === 'string' && eqVal.indexOf('crafted_') === 0) seenCrafted[eqVal] = true;
        }
      }
    }
    if (Array.isArray(state.craftedItems)) {
      for (var c = 0; c < state.craftedItems.length; c++) {
        var ci = state.craftedItems[c];
        if (!ci || !ci.id || seenCrafted[ci.id]) continue;
        if (resolveItemRegion(ci, equipById) === regionId) count++;
      }
    }
    return count;
  }

  function computeRegionIntel(region, ctx) {
    ctx = ctx || {};
    var lang = (ctx.lang === 'en' || (ctx.state && ctx.state.lang === 'en')) ? 'en' : 'zh';
    var recTier = (region && region.recommendedTier) || 'apprentice';
    var selDiff = ctx.selectedDiffId || 'apprentice';
    var recOrd = TIER_ORDER[recTier] != null ? TIER_ORDER[recTier] : 0;
    var selOrd = TIER_ORDER[selDiff] != null ? TIER_ORDER[selDiff] : 0;
    var tierMatch = selOrd === recOrd ? 'match' : (selOrd > recOrd ? 'over' : 'under');

    var torchMod = Number(region && region.torchDrainMod);
    if (!isFinite(torchMod) || torchMod <= 0) torchMod = 1;
    var torchDrainPct = Math.round((torchMod - 1) * 100);

    var bosses = Array.isArray(region && region.bosses) ? region.bosses : [];
    var mById = (ctx.monsterById && typeof ctx.monsterById === 'object') ? ctx.monsterById : ((root && root.DD_MONSTER_BY_ID) || null);
    if (!mById && root && Array.isArray(root.DD_MONSTERS)) {
      mById = {};
      for (var mi = 0; mi < root.DD_MONSTERS.length; mi++) {
        var mm = root.DD_MONSTERS[mi];
        if (mm && mm.id) mById[mm.id] = mm;
      }
    }
    var bossNames = [];
    for (var i = 0; i < Math.min(3, bosses.length); i++) {
      var b = bosses[i];
      var mRef = (mById && b && b.id && Object.prototype.hasOwnProperty.call(mById, b.id)) ? mById[b.id] : null;
      var enBoss = (b && b.en_name) || (mRef && mRef.en_name) || '';
      var bn = lang === 'en' ? (enBoss || b.zh_name || b.id) : (b.zh_name || enBoss || b.id);
      if (bn) bossNames.push(bn);
    }

    var allSets = Array.isArray(ctx.sets) ? ctx.sets : [];
    var regionSets = [];
    for (var s = 0; s < allSets.length; s++) {
      var st = allSets[s];
      if (!st || (st.region !== region.id && st.regionId !== region.id)) continue;
      regionSets.push({
        id: st.id,
        zh: st.zh || st.en || st.id,
        en: st.en || st.nameEn || st.zh || st.id,
        elem: st.elem || '',
        elemIcon: ELEM_ICONS[st.elem] || '✨',
        desc: st.desc || '',
        descEn: st.descEn || '',
        setProcZh: (st.setProc && st.setProc.zh) ? st.setProc.zh : '',
        setProcEn: (st.setProc && st.setProc.en) ? st.setProc.en : '',
      });
    }

    var ownedGear = countOwnedRegionGear(ctx.state, region && region.id, ctx.equipById);
    var recLabel = (TIER_LABELS[lang] && TIER_LABELS[lang][recTier]) || recTier;

    return {
      regionId: region ? region.id : '',
      recommendedTier: recTier,
      recommendedTierLabel: recLabel,
      selectedDiffId: selDiff,
      tierMatch: tierMatch,
      torchDrainMod: torchMod,
      torchDrainPct: torchDrainPct,
      bossNames: bossNames,
      bossTotal: bosses.length,
      regionSets: regionSets,
      ownedRegionGearCount: ownedGear,
    };
  }

  function buildRegionIntelHtml(intel, lang) {
    var en = lang === 'en';
    var tierCls = intel.tierMatch === 'match'
      ? 'dd-ri-tier-match'
      : (intel.tierMatch === 'under' ? 'dd-ri-tier-warn' : 'dd-ri-tier-easy');
    var tierNote = intel.tierMatch === 'match'
      ? (en ? 'Matched' : '难度契合')
      : (intel.tierMatch === 'under'
        ? (en ? 'Under-tiered' : '建议提升难度')
        : (en ? 'Higher Diff' : '越级挑战'));
    var torchText = intel.torchDrainPct === 0
      ? (en ? '🔥 Torch Std' : '🔥 标准火把')
      : (intel.torchDrainPct > 0
        ? (en ? ('🔥 Torch +' + intel.torchDrainPct + '%') : ('🔥 火把消耗 +' + intel.torchDrainPct + '%'))
        : (en ? ('🔥 Torch ' + intel.torchDrainPct + '%') : ('🔥 火把消耗 ' + intel.torchDrainPct + '%')));
    var torchCls = intel.torchDrainPct > 0 ? 'dd-ri-torch-hi' : (intel.torchDrainPct < 0 ? 'dd-ri-torch-lo' : '');
    var gearText = en
      ? ('📦 Owned ' + intel.ownedRegionGearCount)
      : ('📦 已收装备 ' + intel.ownedRegionGearCount + ' 件');

    var bossLine = '';
    if (intel.bossNames.length > 0) {
      var moreTxt = intel.bossTotal > intel.bossNames.length
        ? (en ? (' +' + (intel.bossTotal - intel.bossNames.length)) : (' 等共' + intel.bossTotal + '位'))
        : '';
      bossLine =
        '<div class="dd-ri-row dd-ri-boss">' +
          '<span class="dd-ri-lbl">' + (en ? '👑 Bosses: ' : '👑 镇守首领：') + '</span>' +
          '<span class="dd-ri-val">' + escHtml(intel.bossNames.join(' · ') + moreTxt) + '</span>' +
        '</div>';
    }

    var setsLine = '';
    if (intel.regionSets.length > 0) {
      var pills = intel.regionSets.map(function (st) {
        var label = en ? (st.en || st.zh) : st.zh;
        var tip = en ? (st.descEn || st.setProcEn || label) : (st.desc || st.setProcZh || st.zh);
        return '<span class="dd-ri-set-pill" title="' + escHtml(tip) + '">' +
          st.elemIcon + ' ' + escHtml(label) +
        '</span>';
      }).join('');
      setsLine =
        '<div class="dd-ri-row dd-ri-sets">' +
          '<span class="dd-ri-lbl">' + (en ? '🎁 Sets: ' : '🎁 专属套装：') + '</span>' +
          '<span class="dd-ri-set-list">' + pills + '</span>' +
        '</div>';
    }

    return (
      '<div class="dd-reg-intel-block" data-region-intel="' + escHtml(intel.regionId) + '">' +
        '<div class="dd-ri-badges">' +
          '<span class="dd-ri-pill ' + tierCls + '">🎯 ' + (en ? 'Rec: ' : '推荐：') + escHtml(intel.recommendedTierLabel) + ' · ' + tierNote + '</span>' +
          '<span class="dd-ri-pill ' + torchCls + '">' + torchText + '</span>' +
          '<span class="dd-ri-pill">' + gearText + '</span>' +
        '</div>' +
        bossLine +
        setsLine +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddRegionCardIntelStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddRegionCardIntelStyles';
    st.textContent = [
      '.dd-reg-intel-block{margin:8px 0 6px;padding:7px 9px;background:rgba(20,16,34,0.92);border:1px solid rgba(138,112,174,0.45);border-radius:10px;display:flex;flex-direction:column;gap:5px;font-size:11.5px;line-height:1.4;color:#e6ddf3;}',
      '.dd-ri-badges{display:flex;flex-wrap:wrap;gap:5px;align-items:center;}',
      '.dd-ri-pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(48,39,74,0.95);border:1px solid rgba(154,132,190,0.45);color:#efe6ff;white-space:nowrap;}',
      '.dd-ri-tier-match{background:rgba(24,78,56,0.92);border-color:rgba(92,214,158,0.65);color:#c7ffe3;}',
      '.dd-ri-tier-warn{background:rgba(88,58,20,0.92);border-color:rgba(245,190,82,0.65);color:#ffe4a6;}',
      '.dd-ri-tier-easy{background:rgba(32,56,94,0.92);border-color:rgba(116,174,245,0.65);color:#d1e7ff;}',
      '.dd-ri-torch-hi{background:rgba(94,36,28,0.92);border-color:rgba(235,120,96,0.6);color:#ffd0c4;}',
      '.dd-ri-torch-lo{background:rgba(26,70,62,0.92);border-color:rgba(98,210,185,0.55);color:#c7fff0;}',
      '.dd-ri-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px;}',
      '.dd-ri-lbl{color:#bfaee0;font-weight:700;white-space:nowrap;}',
      '.dd-ri-val{color:#f5ebd4;}',
      '.dd-ri-set-list{display:inline-flex;flex-wrap:wrap;gap:4px;}',
      '.dd-ri-set-pill{display:inline-flex;align-items:center;padding:1px 6px;border-radius:6px;background:rgba(62,46,96,0.9);border:1px solid rgba(212,175,92,0.45);color:#ffeab8;font-size:11px;font-weight:700;}',
      '@media (max-width:520px){.dd-reg-intel-block{padding:6px 8px;font-size:11px;}.dd-ri-pill,.dd-ri-set-pill{font-size:10.5px;}}',
    ].join('');
    document.head.appendChild(st);
  }

  function enhanceRegionCards(state, opts) {
    if (typeof document === 'undefined') return 0;
    opts = opts || {};
    var grid = document.getElementById('regionMapGrid');
    if (!grid) return 0;
    injectStyles();

    var regions = Array.isArray(opts.regions) ? opts.regions : (typeof root.DD_REGIONS !== 'undefined' ? root.DD_REGIONS : []);
    var sets = Array.isArray(opts.sets) ? opts.sets : (typeof root.DD_SETS !== 'undefined' ? root.DD_SETS : []);
    var equipById = opts.equipById || (typeof root.DD_EQUIP_BY_ID !== 'undefined' ? root.DD_EQUIP_BY_ID : null);
    var diffSel = document.getElementById('mapDiffSelect');
    var selectedDiffId = (diffSel && diffSel.value) || 'apprentice';
    var lang = ((state && state.lang === 'en') || (root && root.__DD_LANG__ === 'en') || (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || ''))) ? 'en' : 'zh';

    var regById = {};
    for (var i = 0; i < regions.length; i++) {
      if (regions[i] && regions[i].id) regById[regions[i].id] = regions[i];
    }

    var btns = grid.querySelectorAll('[data-launch]');
    var updated = 0;
    for (var b = 0; b < btns.length; b++) {
      var btn = btns[b];
      var rid = btn.getAttribute('data-launch');
      var reg = regById[rid];
      if (!reg) continue;
      var card = btn.parentElement;
      if (!card) continue;
      var prev = card.querySelector('.dd-reg-intel-block');
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

      var intel = computeRegionIntel(reg, {
        sets: sets,
        state: state,
        selectedDiffId: selectedDiffId,
        equipById: equipById,
        lang: lang,
      });
      var wrap = document.createElement('div');
      wrap.innerHTML = buildRegionIntelHtml(intel, lang);
      var node = wrap.firstElementChild;
      if (node) {
        card.insertBefore(node, btn);
        updated++;
      }
    }

    if (diffSel && !diffSel.dataset.ddRegIntelBound) {
      diffSel.dataset.ddRegIntelBound = '1';
      diffSel.addEventListener('change', function () {
        var liveState = (root.DDAppState && root.DDAppState.G) ? root.DDAppState.G : state;
        enhanceRegionCards(liveState, opts);
      });
    }
    return updated;
  }

  var api = {
    TIER_LABELS: TIER_LABELS,
    TIER_ORDER: TIER_ORDER,
    ELEM_ICONS: ELEM_ICONS,
    countOwnedRegionGear: countOwnedRegionGear,
    computeRegionIntel: computeRegionIntel,
    buildRegionIntelHtml: buildRegionIntelHtml,
    enhanceRegionCards: enhanceRegionCards,
  };

  root.DDRegionCardIntel = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
