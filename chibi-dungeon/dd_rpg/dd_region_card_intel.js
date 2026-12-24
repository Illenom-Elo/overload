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
        return '<button type="button" class="dd-ri-set-pill dd-ri-set-btn" data-ri-set-id="' + escHtml(st.id || '') + '" title="' + escHtml(tip) + '">' +
          st.elemIcon + ' ' + escHtml(label) +
        '</button>';
      }).join('');
      setsLine =
        '<div class="dd-ri-row dd-ri-sets">' +
          '<span class="dd-ri-lbl">' + (RC_SVG.gift + (en ? 'Sets: ' : '专属套装：')) + '</span>' +
          '<span class="dd-ri-set-list">' + pills + '</span>' +
        '</div>';
    }

    var bossDropCount = (typeof root !== 'undefined' && Array.isArray(root.DD_EQUIPMENT))
      ? root.DD_EQUIPMENT.filter(function (e) { return e && e.region === intel.regionId && e.dropSource === 'boss'; }).length
      : 20;
    var bossDropsBtn =
      '<div class="dd-ri-row dd-ri-boss-drops-row">' +
        '<button type="button" class="dd-ri-boss-drops-btn" data-ri-boss-drops="' + escHtml(intel.regionId) + '">' +
          (RC_SVG.crown + (en ? ('Boss Unique Drops (' + bossDropCount + ') ▸') : ('Boss 专属掉落 (' + bossDropCount + ' 件) ▸'))) +
        '</button>' +
      '</div>';

    return (
      '<div class="dd-reg-intel-block" data-region-intel="' + escHtml(intel.regionId) + '">' +
        '<div class="dd-ri-badges">' +
          '<span class="dd-ri-pill ' + tierCls + '">' + (en ? 'Rec: ' : '推荐：') + escHtml(intel.recommendedTierLabel) + ' · ' + tierNote + '</span>' +
          '<span class="dd-ri-pill ' + torchCls + '">' + torchText + '</span>' +
          '<span class="dd-ri-pill">' + gearText + '</span>' +
        '</div>' +
        bossLine +
        setsLine +
        bossDropsBtn +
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
      '.dd-ri-set-pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;background:rgba(62,46,96,0.92);border:1px solid rgba(212,175,92,0.52);color:#ffeab8;font-size:11px;font-weight:700;cursor:pointer;transition:transform .12s,border-color .12s,background .12s;}',
      '.dd-ri-set-btn:hover{background:rgba(92,66,138,0.98);border-color:#fde047;transform:translateY(-1px);}',
      '.dd-ri-boss-drops-row{margin-top:2px;}',
      '.dd-ri-boss-drops-btn{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:8px;background:linear-gradient(135deg,rgba(120,44,44,0.92),rgba(78,32,94,0.94));border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:11.5px;font-weight:800;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.35);transition:transform .12s,filter .12s;}',
      '.dd-ri-boss-drops-btn:hover{filter:brightness(1.12);transform:translateY(-1px);}',
      '.dd-bd-modal-mask{position:fixed;inset:0;z-index:10050;background:rgba(8,6,16,0.82);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;}',
      '.dd-bd-modal-box{width:min(960px,100%);max-height:88vh;display:flex;flex-direction:column;background:#161126;border:2px solid #b88b3a;border-radius:14px;box-shadow:0 16px 48px rgba(0,0,0,0.75);color:#efe8ff;overflow:hidden;}',
      '.dd-bd-modal-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:linear-gradient(90deg,#25193f,#1b132e);border-bottom:1px solid rgba(212,175,92,0.4);}',
      '.dd-bd-modal-title{font-size:15px;font-weight:900;color:#ffe799;line-height:1.3;}',
      '.dd-bd-close-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:36px;min-height:36px;padding:4px 10px;border-radius:8px;background:#7f1d1d;border:1px solid #f87171;color:#fff;font-size:12px;font-weight:800;cursor:pointer;flex-shrink:0;}',
      '.dd-bd-filter-bar{display:flex;flex-wrap:wrap;gap:6px;padding:9px 14px;background:#120d20;border-bottom:1px solid rgba(138,112,174,0.28);}',
      '.dd-bd-fbtn{padding:5px 11px;min-height:34px;border-radius:999px;background:#261d3e;border:1px solid rgba(167,139,250,0.4);color:#ddd6fe;font-size:12px;font-weight:800;cursor:pointer;}',
      '.dd-bd-fbtn.active{background:#6d28d9;border-color:#fde047;color:#fef08a;}',
      '.dd-bd-grid{padding:12px 14px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:10px;-webkit-overflow-scrolling:touch;}',
      '.dd-bd-card{background:rgba(28,22,46,0.96);border:1.5px solid rgba(168,139,250,0.38);border-radius:11px;padding:10px 11px;display:flex;flex-direction:column;gap:6px;}',
      '.dd-bd-card.is-mythic{border-color:rgba(250,204,21,0.72);background:linear-gradient(160deg,rgba(44,24,52,0.96),rgba(24,18,40,0.98));}',
      '.dd-bd-card.is-legendary{border-color:rgba(251,146,60,0.62);}',
      '.dd-bd-card-top{display:flex;align-items:center;gap:9px;}',
      '.dd-bd-icon{width:42px;height:42px;border-radius:9px;flex-shrink:0;object-fit:contain;background:#0f0b1c;border:1px solid rgba(255,255,255,0.16);}',
      '.dd-bd-name{font-size:13px;font-weight:900;color:#fef3c7;line-height:1.25;}',
      '.dd-bd-meta{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px;font-size:10.5px;}',
      '.dd-bd-tag{padding:1px 6px;border-radius:5px;font-weight:800;}',
      '.dd-bd-tag.mythic{background:rgba(234,179,8,0.22);color:#fde047;border:1px solid rgba(250,204,21,0.55);}',
      '.dd-bd-tag.legendary{background:rgba(249,115,22,0.22);color:#fdba74;border:1px solid rgba(251,146,60,0.55);}',
      '.dd-bd-tag.slot{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.38);}',
      '.dd-bd-stats{display:flex;flex-wrap:wrap;gap:4px;}',
      '.dd-bd-stat{padding:2px 6px;border-radius:5px;font-size:11px;font-weight:800;}',
      '.dd-bd-stat.pos{background:rgba(34,197,94,0.16);color:#bbf7d0;border:1px solid rgba(74,222,128,0.42);}',
      '.dd-bd-stat.neg{background:rgba(220,38,38,0.2);color:#fecaca;border:1px solid rgba(248,113,113,0.52);}',
      '.dd-bd-imp{font-size:11.5px;color:#c4b5fd;background:rgba(88,28,135,0.24);border-left:2.5px solid #a855f7;padding:4px 7px;border-radius:4px;line-height:1.35;}',
      '.dd-bd-mech{font-size:11.5px;color:#fef08a;background:rgba(146,64,14,0.24);border-left:2.5px solid #f59e0b;padding:4px 7px;border-radius:4px;line-height:1.38;}',
      '@media (max-width:520px){.dd-reg-intel-block{padding:6px 8px;font-size:11px;}.dd-ri-pill,.dd-ri-set-pill{font-size:10.5px;}.dd-bd-modal-box{max-height:92vh;}.dd-bd-grid{grid-template-columns:1fr;padding:9px 10px;}}',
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
    if (!grid._ddRegionModalBound) {
      grid._ddRegionModalBound = true;
      grid.addEventListener('click', function (ev) {
        var bdBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ri-boss-drops]') : null;
        if (bdBtn) {
          ev.preventDefault();
          ev.stopPropagation();
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          var curLang = ((root.G && root.G.lang === 'en') || (root.__DD_LANG__ === 'en') || (document.documentElement && /^en/i.test(document.documentElement.lang || ''))) ? 'en' : 'zh';
          openRegionBossDropsModal(bdBtn.getAttribute('data-ri-boss-drops'), curLang);
          return;
        }
        var stBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ri-set-id]') : null;
        if (stBtn) {
          ev.preventDefault();
          ev.stopPropagation();
          try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          var curLang2 = ((root.G && root.G.lang === 'en') || (root.__DD_LANG__ === 'en') || (document.documentElement && /^en/i.test(document.documentElement.lang || ''))) ? 'en' : 'zh';
          openRegionSetDetailModal(stBtn.getAttribute('data-ri-set-id'), curLang2);
          return;
        }
      }, true);
    }
    return updated;
  }

  var STAT_LABELS = {
    dmgPct: ['伤害', 'DMG', '%'], maxHp: ['生命', 'HP', ''], maxHpPct: ['最大生命', 'Max HP', '%'],
    acc: ['命中', 'ACC', ''], crit: ['暴击', 'CRIT', '%'], critDmg: ['爆伤', 'Crit DMG', '%'],
    spd: ['速度', 'SPD', ''], dodge: ['闪避', 'DODGE', ''], prot: ['护甲', 'PROT', '%'],
    armorPen: ['破甲', 'Armor Pen', '%'], armorPierce: ['破甲穿透', 'Armor Pierce', ''],
    reactDmgPct: ['反应伤害', 'Reaction DMG', '%'], healPct: ['治疗效果', 'Heal', '%'],
    stressResist: ['抗压', 'Stress Res', '%'], stressTakenPct: ['受压', 'Stress Taken', '%'],
    bleedDmg: ['流血', 'Bleed', ''], blightDmg: ['枯萎', 'Blight', ''], burnDmg: ['灼烧', 'Burn', ''],
    res_stun: ['晕抗', 'Stun Res', '%'], res_bleed: ['血抗', 'Bleed Res', '%'],
    res_blight: ['毒抗', 'Blight Res', '%'], res_burn: ['灼抗', 'Burn Res', '%'],
    res_debuff: ['弱抗', 'Debuff Res', '%'], res_move: ['移抗', 'Move Res', '%'],
    deathblowResist: ['死门抗性', 'Deathblow Res', '%'], goldBonus: ['金币', 'Gold', '%'],
    virtueBonus: ['美德率', 'Virtue', '%'], statusPotency: ['异常效能', 'Status Potency', '%'],
    procRate: ['触发概率', 'Proc Rate', '%'], skillHaste: ['技能极速', 'Skill Haste', '%'],
    executeBonus: ['斩杀增伤', 'Execute DMG', '%'], bonusVsMarked: ['对标记增伤', 'vs Marked', '%'],
    riposteBonus: ['反击增伤', 'Riposte DMG', '%'], lifesteal: ['吸血', 'Lifesteal', '%'],
    lowLightCrit: ['低亮暴击', 'Low-Light CRIT', '%'], lowLightDmg: ['低亮增伤', 'Low-Light DMG', '%'],
    effectDurBonus: ['效果持续', 'Effect Dur', ''], effectStackBonus: ['效果叠层', 'Effect Stacks', ''],
    onHitElem: ['命中附魔', 'Imbue Elem', ''], critTakenPct: ['受暴增伤', 'CRIT Taken', '%'],
    rxSelfStress: ['反应自压', 'React Self-Stress', ''], actSelfHpPct: ['行动自损HP', 'Action Self-HP', '%']
  };
  var RC_SVG = {
    crown: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 18L5 7l5 4 2-6 2 6 5-4 2 11H3z" fill="#facc15" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    bolt: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.5 2L5 13.5h6L10 22l9-12h-6l.5-8z" fill="#fbbf24" stroke="#160f0d" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    rune: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3l7 9-7 9-7-9 7-9z" fill="#c084fc" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="#f3e8ff"/></svg>',
    gift: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="2" fill="#d4af37" stroke="#160f0d" stroke-width="1.7"/><path d="M12 8v12M4 12h16" stroke="#160f0d" stroke-width="1.6"/></svg>'
  };
  function stripLeadEmoji(s) {
    return String(s || '').replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\s]+/gu, '').trim();
  }
  var SLOT_LABELS = {
    weapon_l: ['左手武器', 'Main-Hand'], weapon_r: ['右手武器', 'Off-Hand'],
    hat: ['帽饰', 'Headwear'], clothes: ['上衣', 'Armor'], pants: ['下装', 'Greaves'],
    shoes: ['战靴', 'Boots'], bracer: ['护腕', 'Bracers'],
    acc_l: ['左饰', 'Left Ring'], acc_r: ['右饰', 'Right Amulet'], acc_c: ['核心圣物', 'Core Relic']
  };

  function formatBossDropCardHtml(item, en) {
    var rCls = item.rarity === 'mythic' ? 'is-mythic' : 'is-legendary';
    var rLbl = item.rarity === 'mythic' ? (en ? 'Mythic' : '神话') : (en ? 'Legendary' : '传说');
    var slPair = SLOT_LABELS[item.slot];
    var slLbl = slPair ? (en ? slPair[1] : slPair[0]) : (item.slotZh || item.slot || '');
    var nm = en ? (item.en_name || item.name || item.id) : (item.name || item.en_name || item.id);
    var stats = item.stats || {};
    var LOWER_BAD = { stressTakenPct: 1, critTakenPct: 1, rxSelfStress: 1, actSelfHpPct: 1 };
    var statPills = Object.keys(stats).map(function (k) {
      var rawV = stats[k];
      var meta = STAT_LABELS[k] || [k, k, ''];
      if (typeof rawV === 'string' && rawV.trim()) {
        return '<span class="dd-bd-stat pos">' + escHtml((en ? meta[1] : meta[0]) + ' ' + rawV) + '</span>';
      }
      var v = Number(rawV);
      if (!Number.isFinite(v) || v === 0) return '';
      var isNeg = LOWER_BAD[k] ? (v > 0) : (v < 0);
      var dispV = (k === 'lifesteal' && Math.abs(v) < 1) ? Math.round(v * 100) : v;
      var suffix = meta[2];
      if (k === 'effectDurBonus') suffix = en ? 't' : '回合';
      if (k === 'effectStackBonus') suffix = en ? 'x' : '层';
      var sign = dispV > 0 ? '+' : '';
      return '<span class="dd-bd-stat ' + (isNeg ? 'neg' : 'pos') + '">' + escHtml((en ? meta[1] : meta[0]) + ' ' + sign + dispV + suffix) + '</span>';
    }).join('');
    var impName = stripLeadEmoji(en ? (item.implicitEn || item.implicitZh || '') : (item.implicitZh || ''));
    var impDesc = en ? (item.implicitDescEn || item.implicitDesc || '') : (item.implicitDesc || '');
    var impHtml = (impName || impDesc)
      ? '<div class="dd-bd-imp">' + RC_SVG.rune + '<b>' + escHtml(impName) + '</b>' + (impDesc ? (' · ' + escHtml(impDesc)) : '') + '</div>'
      : '';
    var bridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.getGearMechMeta === 'function' ? root.DDMechUiBridge : null;
    var gm = bridge ? bridge.getGearMechMeta(item) : null;
    var mechHtml = '';
    if (gm) {
      var hkRaw = en ? (gm.hookEn || gm.hook || 'Passive') : (gm.hookZh || gm.hook || '被动');
      var hk = /^on_/i.test(String(hkRaw)) && bridge && typeof bridge.hookLabel === 'function' ? bridge.hookLabel(hkRaw) : hkRaw;
      var mn = en ? (gm.nameEn || gm.name || '') : (gm.name || gm.nameEn || '');
      var md = en ? (gm.descEn || gm.descZh || '') : (gm.descZh || gm.descEn || '');
      mechHtml = '<div class="dd-bd-mech">' + RC_SVG.bolt + '[' + escHtml(hk) + '] <b>' + escHtml(mn) + '</b>: ' + escHtml(md) + '</div>';
    }
    var iconHtml = item.icon ? '<img class="dd-bd-icon" src="' + escHtml(item.icon) + '" alt="">' : '';
    return (
      '<div class="dd-bd-card ' + rCls + '">' +
        '<div class="dd-bd-card-top">' +
          iconHtml +
          '<div style="min-width:0;flex:1;">' +
            '<div class="dd-bd-name">' + escHtml(nm) + '</div>' +
            '<div class="dd-bd-meta">' +
              '<span class="dd-bd-tag ' + escHtml(item.rarity || 'legendary') + '">' + escHtml(rLbl) + '</span>' +
              '<span class="dd-bd-tag slot">' + escHtml(slLbl) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="dd-bd-stats">' + statPills + '</div>' +
        impHtml +
        mechHtml +
      '</div>'
    );
  }

  function closeBossDropsModal(modalId) {
    if (typeof document === 'undefined') return;
    var el = document.getElementById(modalId || 'ddRegionBossDropsModal');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    if (root.__ddBdEscHandler) {
      document.removeEventListener('keydown', root.__ddBdEscHandler);
      root.__ddBdEscHandler = null;
    }
  }

  function openRegionBossDropsModal(regionId, lang) {
    if (typeof document === 'undefined') return false;
    injectStyles();
    closeBossDropsModal('ddRegionBossDropsModal');
    closeBossDropsModal('ddRegionSetDetailModal');
    var en = lang === 'en';
    var regions = Array.isArray(root.DD_REGIONS) ? root.DD_REGIONS : [];
    var reg = regions.find(function (r) { return r && r.id === regionId; }) || {};
    var regName = en ? (reg.en_name || reg.zh_name || regionId) : (reg.zh_name || regionId);
    var allItems = (Array.isArray(root.DD_EQUIPMENT) ? root.DD_EQUIPMENT : [])
      .filter(function (e) { return e && e.region === regionId && e.dropSource === 'boss'; });
    var mythCnt = allItems.filter(function (e) { return e.rarity === 'mythic'; }).length;
    var legCnt = allItems.filter(function (e) { return e.rarity === 'legendary'; }).length;

    var mask = document.createElement('div');
    mask.id = 'ddRegionBossDropsModal';
    mask.className = 'dd-bd-modal-mask';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-label', en ? (regName + ' Boss Unique Drops') : (regName + ' Boss 专属掉落'));
    mask.innerHTML =
      '<div class="dd-bd-modal-box">' +
        '<div class="dd-bd-modal-head">' +
          '<div class="dd-bd-modal-title">' + RC_SVG.crown + escHtml(regName) + ' · ' + (en ? ('Boss Unique Drops (' + allItems.length + ')') : ('Boss 专属掉落 (' + allItems.length + ' 件)')) + '</div>' +
          '<button type="button" class="dd-bd-close-btn" id="ddBdCloseBtn" aria-label="' + (en ? 'Close' : '关闭') + '"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ' + (en ? 'Close' : '关闭') + '</button>' +
        '</div>' +
        '<div class="dd-bd-filter-bar" role="group" aria-label="' + (en ? 'Filter drops by rarity' : '按稀有度筛选掉落') + '">' +
          '<button type="button" class="dd-bd-fbtn active" data-bd-rarity="all" aria-pressed="true">' + (en ? ('All (' + allItems.length + ')') : ('全部 (' + allItems.length + ')')) + '</button>' +
          '<button type="button" class="dd-bd-fbtn" data-bd-rarity="mythic" aria-pressed="false">' + (en ? ('Mythic (' + mythCnt + ')') : ('神话 (' + mythCnt + ')')) + '</button>' +
          '<button type="button" class="dd-bd-fbtn" data-bd-rarity="legendary" aria-pressed="false">' + (en ? ('Legendary (' + legCnt + ')') : ('传说 (' + legCnt + ')')) + '</button>' +
        '</div>' +
        '<div class="dd-bd-grid" id="ddBdGrid"></div>' +
      '</div>';

    document.body.appendChild(mask);

    function renderGrid(rarityFilter) {
      var grid = mask.querySelector('#ddBdGrid');
      if (!grid) return;
      var list = rarityFilter === 'all' ? allItems : allItems.filter(function (e) { return e.rarity === rarityFilter; });
      grid.innerHTML = list.map(function (it) { return formatBossDropCardHtml(it, en); }).join('');
    }
    renderGrid('all');

    mask.querySelectorAll('[data-bd-rarity]').forEach(function (btn) {
      btn.onclick = function () {
        try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.65 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        mask.querySelectorAll('[data-bd-rarity]').forEach(function (b) {
          var isAct = b === btn;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
        renderGrid(btn.getAttribute('data-bd-rarity') || 'all');
      };
    });
    var closeBtn = mask.querySelector('#ddBdCloseBtn');
    if (closeBtn) closeBtn.onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      closeBossDropsModal('ddRegionBossDropsModal');
    };
    mask.onclick = function (e) { if (e.target === mask) closeBossDropsModal('ddRegionBossDropsModal'); };
    root.__ddBdEscHandler = function (e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeBossDropsModal('ddRegionBossDropsModal');
      }
    };
    document.addEventListener('keydown', root.__ddBdEscHandler);
    return true;
  }

  function openRegionSetDetailModal(setId, lang) {
    if (typeof document === 'undefined' || !setId) return false;
    injectStyles();
    closeBossDropsModal('ddRegionBossDropsModal');
    closeBossDropsModal('ddRegionSetDetailModal');
    var en = lang === 'en';
    var sets = Array.isArray(root.DD_SETS) ? root.DD_SETS : [];
    var st = sets.find(function (s) { return s && s.id === setId; });
    if (!st) return false;
    var title = en ? (st.en || st.nameEn || st.zh || st.id) : (st.zh || st.en || st.id);
    var regLbl = en ? (st.regionEn || st.region || '') : (st.regionZh || '');
    var desc = en ? (st.descEn || st.desc || '') : (st.desc || '');
    var bridge = root && root.DDMechUiBridge && typeof root.DDMechUiBridge.renderSetOrRelicMechHtml === 'function' ? root.DDMechUiBridge : null;
    var mechHtml = bridge ? bridge.renderSetOrRelicMechHtml(st.id, null) : '';

    var mask = document.createElement('div');
    mask.id = 'ddRegionSetDetailModal';
    mask.className = 'dd-bd-modal-mask';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-label', en ? (title + ' Set Details') : (title + ' 套装详情'));
    mask.innerHTML =
      '<div class="dd-bd-modal-box" style="max-width:560px;">' +
        '<div class="dd-bd-modal-head">' +
          '<div class="dd-bd-modal-title">🎁 ' + escHtml(title) + (regLbl ? (' · ' + escHtml(regLbl)) : '') + '</div>' +
          '<button type="button" class="dd-bd-close-btn" id="ddSetCloseBtn" aria-label="' + (en ? 'Close' : '关闭') + '"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ' + (en ? 'Close' : '关闭') + '</button>' +
        '</div>' +
        '<div style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;">' +
          '<div style="font-size:12.5px;line-height:1.55;color:#efe8ff;background:rgba(36,27,58,0.92);border:1px solid rgba(212,175,92,0.45);border-radius:10px;padding:10px 12px;">' + escHtml(desc) + '</div>' +
          (mechHtml ? ('<div>' + mechHtml + '</div>') : '') +
        '</div>' +
      '</div>';
    document.body.appendChild(mask);
    var closeBtn = mask.querySelector('#ddSetCloseBtn');
    if (closeBtn) closeBtn.onclick = function () {
      try { if (root.DDAudioSfx && typeof root.DDAudioSfx.playSfx === 'function') root.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      closeBossDropsModal('ddRegionSetDetailModal');
    };
    mask.onclick = function (e) { if (e.target === mask) closeBossDropsModal('ddRegionSetDetailModal'); };
    root.__ddBdEscHandler = function (e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeBossDropsModal('ddRegionSetDetailModal');
      }
    };
    document.addEventListener('keydown', root.__ddBdEscHandler);
    return true;
  }

  var api = {
    TIER_LABELS: TIER_LABELS,
    TIER_ORDER: TIER_ORDER,
    ELEM_ICONS: ELEM_ICONS,
    countOwnedRegionGear: countOwnedRegionGear,
    computeRegionIntel: computeRegionIntel,
    buildRegionIntelHtml: buildRegionIntelHtml,
    enhanceRegionCards: enhanceRegionCards,
    openRegionBossDropsModal: openRegionBossDropsModal,
    openRegionSetDetailModal: openRegionSetDetailModal,
    formatBossDropCardHtml: formatBossDropCardHtml,
  };

  root.DDRegionCardIntel = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
