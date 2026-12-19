/**
 * Overload: Chibi-Dungeon — M5_R57 Dungeon Loot Haul Summary, Rarity Color-Coding & Live Bag Counter
 * Renders #ddLootHaulSummaryBar inside #cPaneLoot with live gold/ore/heirloom totals,
 * rarity breakdown, estimated liquidation value, room exploration progress, rarity-sorted items,
 * and live item count badge on #cTabLoot.
 * Zero MutationObserver, zero backdrop-filter, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddDungeonLootSummaryStyles';

  var RARITY_META = {
    mythic:    { order: 0, zh: '神话', en: 'Mythic',    color: '#fb7185', bg: 'rgba(244,63,94,0.18)',  border: 'rgba(251,113,133,0.52)', estGold: 320 },
    legendary: { order: 1, zh: '传说', en: 'Legendary', color: '#fbbf24', bg: 'rgba(245,158,11,0.18)', border: 'rgba(251,191,36,0.52)',  estGold: 180 },
    epic:      { order: 2, zh: '史诗', en: 'Epic',      color: '#c084fc', bg: 'rgba(168,85,247,0.18)', border: 'rgba(192,132,252,0.5)',  estGold: 95  },
    rare:      { order: 3, zh: '精良', en: 'Rare',      color: '#38bdf8', bg: 'rgba(56,189,248,0.16)', border: 'rgba(56,189,248,0.48)',  estGold: 45  },
    uncommon:  { order: 4, zh: '优秀', en: 'Uncommon',  color: '#4ade80', bg: 'rgba(74,222,128,0.15)', border: 'rgba(74,222,128,0.45)',  estGold: 20  }
  };
  var RARITY_ORDER = ['mythic', 'legendary', 'epic', 'rare', 'uncommon'];

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#ddLootHaulSummaryBar{display:flex;flex-direction:column;gap:5px;padding:7px 9px;margin-bottom:6px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.32);box-sizing:border-box;max-width:100%;}',
      '.dd-loot-sum-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;color:#f8fafc;}',
      '.dd-loot-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 6px;border-radius:6px;background:rgba(30,41,59,0.88);border:1px solid rgba(148,163,184,0.28);font-weight:700;font-size:11px;white-space:nowrap;}',
      '.dd-loot-chip.gold{color:#fde047;border-color:rgba(250,204,21,0.42);}',
      '.dd-loot-chip.est{color:#86efac;border-color:rgba(74,222,128,0.4);}',
      '.dd-loot-chip.room{color:#7dd3fc;border-color:rgba(56,189,248,0.38);}',
      '.dd-loot-sum-rarities{display:flex;flex-wrap:wrap;gap:4px;align-items:center;}',
      '.dd-loot-rar-pill{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;font-size:10.5px;font-weight:800;border:1px solid transparent;white-space:nowrap;}',
      '.dd-loot-item-list{display:flex;flex-direction:column;gap:4px;max-width:100%;box-sizing:border-box;}',
      '.dd-loot-item-row{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 7px;border-radius:6px;background:rgba(20,16,40,0.84);border-left:3px solid #94a3b8;font-size:11.5px;box-sizing:border-box;max-width:100%;}',
      '.dd-loot-item-main{display:flex;align-items:center;gap:5px;min-width:0;flex:1 1 auto;overflow:hidden;}',
      '.dd-loot-item-name{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dd-loot-item-set{font-size:10.5px;color:#cbd5e1;white-space:nowrap;flex-shrink:0;}',
      '.dd-loot-item-val{font-size:10.5px;color:#fde68a;font-weight:700;white-space:nowrap;flex-shrink:0;}',
      '.dd-loot-empty{padding:8px 6px;font-size:11.5px;color:#94a3b8;text-align:center;}'
    ].join('');
    document.head.appendChild(st);
  }

  function normalizeRarity(r) {
    var k = String(r || 'uncommon').toLowerCase();
    return RARITY_META[k] ? k : 'uncommon';
  }

  function computeLootSummary(exp, equipById) {
    var e = exp || {};
    var db = equipById || (global && global.DD_EQUIP_BY_ID) || {};
    var rawItems = Array.isArray(e.lootItems) ? e.lootItems : [];
    var counts = { mythic: 0, legendary: 0, epic: 0, rare: 0, uncommon: 0 };
    var estGearGold = 0;
    var items = [];

    for (var i = 0; i < rawItems.length; i++) {
      var id = rawItems[i];
      var it = db[id];
      if (!it) continue;
      var rar = normalizeRarity(it.rarity);
      var meta = RARITY_META[rar];
      counts[rar] = (counts[rar] || 0) + 1;
      estGearGold += meta.estGold;
      var sid = it.setId || it.infusedSetId || '';
      var setDef = (sid && global.DD_SET_BY_ID && Object.prototype.hasOwnProperty.call(global.DD_SET_BY_ID, sid)) ? global.DD_SET_BY_ID[sid] : null;
      items.push({
        id: id,
        name: it.name || id,
        nameEn: it.en_name || it.nameEn || '',
        setZh: it.setZh || it.infusedSetZh || (setDef && setDef.zh) || '',
        setEn: it.setEn || it.infusedSetEn || (setDef && (setDef.en || setDef.nameEn)) || '',
        implicitZh: it.implicitZh || '',
        implicitEn: it.implicitEn || '',
        slot: it.slot || '',
        rarity: rar,
        order: meta.order,
        estGold: meta.estGold
      });
    }

    items.sort(function (a, b) {
      if (a.order !== b.order) return a.order - b.order;
      return String(a.name).localeCompare(String(b.name));
    });

    var rooms = (e.map && Array.isArray(e.map.rooms)) ? e.map.rooms : (Array.isArray(e.rooms) ? e.rooms : []);
    var visitedRooms = 0;
    for (var ri = 0; ri < rooms.length; ri++) {
      if (rooms[ri] && rooms[ri].visited) visitedRooms++;
    }

    var gold = Math.max(0, Math.round(Number(e.lootGold || 0)));
    var ore = Math.max(0, Math.round(Number(e.lootOre || 0)));
    var heirlooms = Math.max(0, Math.round(Number(e.lootHeirlooms || 0)));

    return {
      gold: gold,
      ore: ore,
      heirlooms: heirlooms,
      itemCount: items.length,
      counts: counts,
      estGearGold: estGearGold,
      totalEstGold: gold + estGearGold,
      floor: Number(e.floor || 1),
      visitedRooms: visitedRooms,
      totalRooms: rooms.length,
      items: items
    };
  }

  function renderLootPaneHtml(exp, equipById, isEn) {
    injectStyles();
    var en = !!isEn;
    var sum = computeLootSummary(exp, equipById);

    var topChips = [
      '<span class="dd-loot-chip gold">🪙 +' + sum.gold + 'G</span>',
      '<span class="dd-loot-chip">📦 ' + (en ? (sum.itemCount + ' Gear') : ('装备 ' + sum.itemCount + ' 件')) + '</span>',
      '<span class="dd-loot-chip est">💰 ' + (en ? ('Est. ' + sum.totalEstGold + 'G') : ('总估值 ≈ ' + sum.totalEstGold + 'G')) + '</span>'
    ];
    if (sum.ore > 0) {
      topChips.push('<span class="dd-loot-chip">⚒️ +' + sum.ore + '</span>');
    }
    if (sum.heirlooms > 0) {
      topChips.push('<span class="dd-loot-chip">🏺 +' + sum.heirlooms + '</span>');
    }
    if (sum.totalRooms > 0) {
      topChips.push('<span class="dd-loot-chip room">🗺️ ' + (en ? ('F' + sum.floor + ' · ' + sum.visitedRooms + '/' + sum.totalRooms) : ('第' + sum.floor + '层 · ' + sum.visitedRooms + '/' + sum.totalRooms + '房')) + '</span>');
    }

    var rarPills = [];
    for (var i = 0; i < RARITY_ORDER.length; i++) {
      var rk = RARITY_ORDER[i];
      var cnt = sum.counts[rk] || 0;
      if (cnt <= 0) continue;
      var rm = RARITY_META[rk];
      rarPills.push(
        '<span class="dd-loot-rar-pill" style="color:' + rm.color + ';background:' + rm.bg + ';border-color:' + rm.border + ';">' +
          escHtml(en ? rm.en : rm.zh) + ' ×' + cnt +
        '</span>'
      );
    }

    var summaryHtml =
      '<div id="ddLootHaulSummaryBar">' +
        '<div class="dd-loot-sum-top">' + topChips.join('') + '</div>' +
        (rarPills.length ? '<div class="dd-loot-sum-rarities">' + rarPills.join('') + '</div>' : '') +
      '</div>';

    if (!sum.items.length) {
      return summaryHtml +
        '<div class="dd-loot-empty">' +
          (en ? 'No gear looted yet — defeat enemies or open curios/vaults to collect loot.' : '尚未拾取装备，击败遭遇战或开启秘宝宝库即可收获战利品。') +
        '</div>';
    }

    var SLOT_EN = { weapon: 'Weapon', offhand: 'Offhand', helm: 'Helm', armor: 'Armor', legs: 'Legs', boots: 'Boots', ring: 'Ring', amulet: 'Amulet', charm: 'Charm', signet: 'Signet', trinket: 'Trinket' };
    var rowsHtml = sum.items.map(function (item) {
      var rm = RARITY_META[item.rarity] || RARITY_META.uncommon;
      var rawSet = en ? (item.setEn || '') : (item.setZh || '');
      var setLabel = rawSet ? ('[' + escHtml(rawSet) + ']') : '';
      var rawImp = en ? (item.implicitEn || item.implicitZh) : item.implicitZh;
      var impLabel = rawImp ? ('<span class="dd-loot-item-set" style="color:#d8b4fe;">' + escHtml(rawImp) + '</span>') : '';
      var dispName = en
        ? (item.nameEn || (item.setEn ? (item.setEn + ' ' + (SLOT_EN[item.slot] || 'Gear')) : (rm.en + ' ' + (SLOT_EN[item.slot] || 'Gear'))))
        : item.name;
      return (
        '<div class="dd-loot-item-row" data-rarity="' + escHtml(item.rarity) + '" style="border-left-color:' + rm.color + ';">' +
          '<div class="dd-loot-item-main">' +
            '<span class="dd-loot-rar-pill" style="color:' + rm.color + ';background:' + rm.bg + ';border-color:' + rm.border + ';">' + escHtml(en ? rm.en : rm.zh) + '</span>' +
            '<span class="dd-loot-item-name" style="color:' + rm.color + ';">' + escHtml(dispName) + '</span>' +
            (setLabel ? '<span class="dd-loot-item-set">' + setLabel + '</span>' : '') +
            impLabel +
          '</div>' +
          '<span class="dd-loot-item-val">≈' + item.estGold + 'G</span>' +
        '</div>'
      );
    }).join('');

    return summaryHtml + '<div class="dd-loot-item-list">' + rowsHtml + '</div>';
  }

  function syncLootTabBadge(exp, isEn) {
    if (typeof document === 'undefined') return false;
    var tab = document.getElementById('cTabLoot');
    if (!tab) return false;
    var n = (exp && Array.isArray(exp.lootItems)) ? exp.lootItems.length : 0;
    var base = isEn ? '🎁 Loot' : '🎁 战利品';
    var nextText = n > 0 ? (base + ' (' + n + ')') : base;
    if (tab.textContent !== nextText) {
      tab.textContent = nextText;
    }
    return true;
  }

  global.DDDungeonLootSummary = {
    version: 'm5_r57',
    RARITY_META: RARITY_META,
    computeLootSummary: computeLootSummary,
    renderLootPaneHtml: renderLootPaneHtml,
    syncLootTabBadge: syncLootTabBadge
  };
})(typeof window !== 'undefined' ? window : globalThis);
