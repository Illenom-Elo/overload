/* M5_R81: Blacksmith Selected-Hero Gear Gap & Vault Item Delta Comparator (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_GEAR_COMPARE_DELTA_V1__) return;
  global.__DD_GEAR_COMPARE_DELTA_V1__ = true;

  var STAT_META = [
    { key: 'atk', zh: '攻', en: 'ATK' },
    { key: 'hp', zh: '血', en: 'HP' },
    { key: 'def', zh: '防', en: 'DEF' },
    { key: 'prot', zh: '护', en: 'PROT' },
    { key: 'spd', zh: '速', en: 'SPD' },
    { key: 'crit', zh: '暴', en: 'CRIT' },
    { key: 'acc', zh: '准', en: 'ACC' },
    { key: 'dodge', zh: '闪', en: 'DODGE' }
  ];

  var SLOT_ZH = {
    hat: '帽饰', weapon_l: '主手', weapon_r: '副手', clothes: '上衣', pants: '下装',
    bracer: '护腕', shoes: '战靴', acc_l: '左饰', acc_r: '右饰', acc_c: '核心圣物',
    weapon: '武器', offhand: '副手', helm: '头盔', armor: '护甲',
    gloves: '护手', boots: '战靴', ring: '戒指', amulet: '护符', trinket: '饰品', relic: '圣物'
  };
  var SLOT_EN = {
    hat: 'Hat', weapon_l: 'Left Weapon', weapon_r: 'Right Weapon', clothes: 'Armor', pants: 'Greaves',
    bracer: 'Bracer', shoes: 'Boots', acc_l: 'Left Ring', acc_r: 'Right Ring', acc_c: 'Relic',
    weapon: 'Weapon', offhand: 'Offhand', helm: 'Helm', armor: 'Armor',
    gloves: 'Gloves', boots: 'Boots', ring: 'Ring', amulet: 'Amulet', trinket: 'Trinket', relic: 'Relic'
  };

  function isEn() {
    try {
      if (global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (typeof global.DD_LANG === 'string') return /^en/i.test(global.DD_LANG);
      if (typeof global.__DD_LANG === 'string') return /^en/i.test(global.__DD_LANG);
      if (typeof global.__DD_LANG__ === 'string') return /^en/i.test(global.__DD_LANG__);
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var langBtn = document.getElementById('btnLangHamlet') || document.getElementById('btnLangStage');
        if (langBtn && /中文/.test(langBtn.textContent || '')) return true;
      }
      if (global.localStorage) {
        var saved = global.localStorage.getItem('dd_lang') || global.localStorage.getItem('overload_dd_lang_v1');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) {}
    return false;
  }

  function extractStats(item) {
    var out = Object.create(null);
    if (!item || typeof item !== 'object') return out;
    var src = item.stats || item.bonuses || item;
    for (var i = 0; i < STAT_META.length; i++) {
      var k = STAT_META[i].key;
      var v = Number(src[k]);
      if (!isNaN(v) && v !== 0) out[k] = v;
    }
    return out;
  }

  function compareItems(candidate, current, en) {
    if (!candidate) return { isUpgrade: false, emptySlot: false, deltas: [] };
    if (!current) {
      return {
        isUpgrade: true,
        emptySlot: true,
        deltas: [{ key: 'slot', delta: 1, text: en ? '✨ Empty Slot Fit' : '✨ 空槽直装', cls: 'is-up' }]
      };
    }
    var a = extractStats(candidate);
    var b = extractStats(current);
    var deltas = [];
    var score = 0;
    for (var i = 0; i < STAT_META.length; i++) {
      var m = STAT_META[i];
      var d = (a[m.key] || 0) - (b[m.key] || 0);
      if (d !== 0) {
        score += d;
        deltas.push({
          key: m.key,
          delta: d,
          text: (d > 0 ? '▲ ' : '▼ ') + (en ? m.en : m.zh) + (d > 0 ? '+' : '') + d,
          cls: d > 0 ? 'is-up' : 'is-down'
        });
      }
    }
    return { isUpgrade: score > 0, emptySlot: false, deltas: deltas.slice(0, 3) };
  }

  function analyzeHeroGear(heroObj, en) {
    if (!heroObj || typeof heroObj !== 'object') {
      return { filled: 0, totalSlots: 10, lowestEnhanceSlot: null, emptySlots: [] };
    }
    var eq = heroObj.equipment && typeof heroObj.equipment === 'object' ? heroObj.equipment : {};
    var keys = Object.keys(eq);
    var totalSlots = Math.max(10, keys.length || 10);
    var filled = 0;
    var emptySlots = [];
    var lowest = null;
    for (var i = 0; i < keys.length; i++) {
      var slot = keys[i];
      var it = eq[slot];
      if (it) {
        filled++;
        var elv = Math.max(0, Number(it.enhance || it.enhanceLv || 0) || 0);
        if (!lowest || elv < lowest.elv) {
          lowest = { slot: slot, label: en ? (SLOT_EN[slot] || slot) : (SLOT_ZH[slot] || slot), elv: elv };
        }
      } else {
        emptySlots.push(en ? (SLOT_EN[slot] || slot) : (SLOT_ZH[slot] || slot));
      }
    }
    return {
      heroName: en ? (heroObj.en_name || (global.DD_HERO_BY_ID && global.DD_HERO_BY_ID[heroObj.id] && global.DD_HERO_BY_ID[heroObj.id].en_name) || heroObj.name || heroObj.zh_name || heroObj.id || 'Hero') : (heroObj.zh_name || heroObj.name || heroObj.id || 'Hero'),
      filled: filled,
      totalSlots: totalSlots,
      lowestEnhanceSlot: lowest,
      emptySlots: emptySlots
    };
  }

  function getSelectedHero(customSnap) {
    var snap = customSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    if (!snap || !Array.isArray(snap.roster) || !snap.roster.length) return null;
    var sel = (typeof document !== 'undefined') ? document.getElementById('gearHeroSelect') : null;
    var uid = sel ? sel.value : '';
    if (uid) {
      var found = snap.roster.find(function (u) { return u && (u.uid === uid || u.id === uid); });
      if (found) return found;
    }
    var pids = Array.isArray(snap.partyUids) ? snap.partyUids : [];
    if (pids.length) {
      var lead = snap.roster.find(function (u) { return u && (u.uid === pids[0] || u.id === pids[0]); });
      if (lead) return lead;
    }
    return snap.roster[0];
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R81GearDeltaStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R81GearDeltaStyle';
    st.textContent = [
      '.dd-gear-delta-bar{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:6px 0 4px;padding:5px 8px;border-radius:8px;background:rgba(16,12,32,0.88);border:1px solid rgba(56,189,248,0.34);font-size:11px;line-height:1.3;color:#e8e3ff;box-sizing:border-box;max-width:100%;}',
      '.dd-gd-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;font-weight:800;white-space:nowrap;}',
      '.dd-gd-pill.is-up{background:rgba(52,211,153,0.18);color:#a7f3d0;border:1px solid rgba(52,211,153,0.45);}',
      '.dd-gd-pill.is-down{background:rgba(248,113,113,0.18);color:#fecaca;border:1px solid rgba(248,113,113,0.45);}',
      '.dd-gd-pill.is-info{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.38);}',
      '.dd-gd-pill.is-warn{background:rgba(251,191,36,0.18);color:#fde68a;border:1px solid rgba(251,191,36,0.45);}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderBlacksmithDeltaBar(customSnap) {
    if (typeof document === 'undefined') return null;
    var anchor = document.getElementById('heroActiveSets');
    if (!anchor || !anchor.parentNode) return null;
    ensureStyle();
    var en = isEn();
    var hero = getSelectedHero(customSnap);
    var info = analyzeHeroGear(hero, en);
    var bar = document.getElementById('ddGearCompareDeltaBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddGearCompareDeltaBar';
      bar.className = 'dd-gear-delta-bar';
      anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    }
    var pills = [];
    pills.push({
      cls: info.filled >= 6 ? 'is-up' : 'is-info',
      txt: en
        ? ('🛡️ ' + info.heroName + ': ' + info.filled + '/' + info.totalSlots + ' Slots')
        : ('🛡️ ' + info.heroName + ' · 已穿 ' + info.filled + '/' + info.totalSlots + ' 槽')
    });
    if (info.emptySlots.length > 0) {
      pills.push({
        cls: 'is-warn',
        txt: en
          ? ('Empty: ' + info.emptySlots.slice(0, 2).join('/'))
          : ('优先补槽：' + info.emptySlots.slice(0, 2).join('/'))
      });
    } else if (info.lowestEnhanceSlot) {
      pills.push({
        cls: 'is-info',
        txt: en
          ? ('Lowest: ' + info.lowestEnhanceSlot.label + ' +' + info.lowestEnhanceSlot.elv)
          : ('优先强化：' + info.lowestEnhanceSlot.label + ' +' + info.lowestEnhanceSlot.elv)
      });
    } else {
      pills.push({
        cls: 'is-warn',
        txt: en ? 'Tip: Forge starter weapon/armor first' : '建议：优先锻造武器/护甲填满基础槽位'
      });
    }
    bar.innerHTML = pills.map(function (p) {
      return '<span class="dd-gd-pill ' + p.cls + '">' + p.txt + '</span>';
    }).join('');
    return info;
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    renderBlacksmithDeltaBar();
    var sel = document.getElementById('gearHeroSelect');
    if (sel && !sel.__ddGearDeltaBound) {
      sel.__ddGearDeltaBound = true;
      sel.addEventListener('change', function () { renderBlacksmithDeltaBar(); });
    }
    if (!global.__ddGearDeltaLangBound) {
      global.__ddGearDeltaLangBound = true;
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet, #btnLangStage, [data-sec="secBlacksmith"], [data-bs-tab]') : null;
        if (t) setTimeout(function () { renderBlacksmithDeltaBar(); }, 30);
      }, true);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r81_v1',
    compareItems: compareItems,
    analyzeHeroGear: analyzeHeroGear,
    renderBlacksmithDeltaBar: renderBlacksmithDeltaBar
  };
  global.DDGearCompareDelta = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
