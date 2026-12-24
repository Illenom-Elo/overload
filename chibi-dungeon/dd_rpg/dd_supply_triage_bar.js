/**
 * Overload: Chibi-Dungeon — M5_R59 Dungeon Supply Target Selector & Smart Triage Strip
 * Mounts #ddSupplyTriageBar at the top of #cPaneSupplies so players can 1-tap select
 * which hero receives Food/Bandage/Antivenom/HolyWater directly inside the Bag tab,
 * with live HP%/Stress/DoT indicators and smart highlight on urgently needed supplies.
 * Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddSupplyTriageBarStyles';
  var BAR_ID = 'ddSupplyTriageBar';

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
      '#' + BAR_ID + '{grid-column:1 / -1;display:flex;flex-direction:column;gap:5px;padding:7px 8px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.3);box-sizing:border-box;max-width:100%;}',
      '.dd-sup-triage-heroes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;width:100%;box-sizing:border-box;}',
      '.dd-sup-hero-pill{display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:44px;padding:4px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:rgba(30,41,59,0.84);color:#e2e8f0;font-size:11px;text-align:left;cursor:pointer;box-sizing:border-box;min-width:0;}',
      '.dd-sup-hero-pill.active{border-color:#facc15;background:rgba(113,63,18,0.45);box-shadow:0 0 0 1px rgba(250,204,21,0.32);}',
      '.dd-sup-hero-pill.urgent{border-color:rgba(248,113,113,0.62);}',
      '.dd-sup-hero-pill.active.urgent{border-color:#facc15;}',
      '.dd-sup-hero-top{display:flex;align-items:center;justify-content:space-between;gap:4px;font-weight:800;white-space:nowrap;overflow:hidden;}',
      '.dd-sup-hero-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dd-sup-hero-meta{display:flex;align-items:center;gap:5px;font-size:10px;color:#cbd5e1;white-space:nowrap;}',
      '.dd-sup-hp-low{color:#fca5a5;font-weight:800;}',
      '.dd-sup-hp-ok{color:#86efac;font-weight:700;}',
      '.dd-sup-stress-hi{color:#f5d0fe;font-weight:800;}',
      '.dd-sup-triage-hint{font-size:11px;font-weight:700;color:#fde68a;line-height:1.35;}',
      '.dd-sup-triage-hint.ok{color:#86efac;}',
      '#cPaneSupplies .supply-item.dd-sup-recommended{border-color:#facc15 !important;box-shadow:0 0 0 1px rgba(250,204,21,0.45),inset 0 0 10px rgba(250,204,21,0.14) !important;}'
    ].join('');
    document.head.appendChild(st);
  }

  function hasStatus(hero, keys) {
    if (!hero) return false;
    var st = hero.statuses || hero.status || hero.effects || null;
    if (!st) return false;
    if (Array.isArray(st)) {
      for (var i = 0; i < st.length; i++) {
        var item = st[i];
        var k = String((item && (item.id || item.type || item.key)) || item || '').toLowerCase();
        for (var j = 0; j < keys.length; j++) {
          if (k.indexOf(keys[j]) !== -1) return true;
        }
      }
      return false;
    }
    if (typeof st === 'object') {
      for (var j2 = 0; j2 < keys.length; j2++) {
        var val = st[keys[j2]];
        if (val && ((typeof val === 'number' && val > 0) || (typeof val === 'object' && (val.stacks > 0 || val.turns > 0)))) {
          return true;
        }
      }
    }
    return false;
  }

  function computeSupplyTriage(exp, heroes, selectedUid, getHeroMaxHpFn) {
    var e = exp || {};
    var sup = e.supplies || {};
    var list = Array.isArray(heroes) ? heroes.filter(function (h) { return h && !h.dead && Number(h.hp) > 0; }) : [];
    var rows = list.map(function (h) {
      var uid = h.rosterUid || h.uid || '';
      var maxHp = Math.max(1, Number(h.maxHp || (typeof getHeroMaxHpFn === 'function' ? getHeroMaxHpFn(h) : 100) || 100));
      var hp = Math.max(0, Math.min(maxHp, Math.round(Number(h.hp || 0))));
      var hpPct = Math.round((hp / maxHp) * 100);
      var stress = Math.max(0, Math.round(Number(h.stress || 0)));
      var bleed = hasStatus(h, ['bleed']);
      var poisonOrBurn = hasStatus(h, ['blight', 'poison', 'burn']);
      var urgent = bleed || poisonOrBurn || hpPct < 70 || stress >= 60;
      var hDef = (global && global.DD_HERO_BY_ID && (global.DD_HERO_BY_ID[h.heroId] || global.DD_HERO_BY_ID[h.id])) || null;
      var fullName = String((hDef && (hDef.zh_name || hDef.zh || hDef.name)) || h.zh_name || h.zh || h.name || h.heroId || h.id || 'Hero');
      var shortName = fullName;
      var shortNameEn = String((hDef && (hDef.en_name || hDef.en)) || h.en_name || h.en || fullName);
      return {
        uid: uid,
        name: fullName,
        shortName: shortName,
        shortNameEn: shortNameEn,
        hp: hp,
        maxHp: maxHp,
        hpPct: hpPct,
        stress: stress,
        bleed: bleed,
        poisonOrBurn: poisonOrBurn,
        urgent: urgent
      };
    });

    var activeRow = null;
    if (selectedUid) {
      activeRow = rows.find(function (r) { return r.uid === selectedUid; }) || null;
    }
    if (!activeRow) {
      activeRow = rows.find(function (r) { return r.urgent; }) || rows[0] || null;
    }
    var activeUid = activeRow ? activeRow.uid : '';

    var rec = [];
    var reasonsZh = [];
    var reasonsEn = [];
    var torchVal = Number(e.torch != null ? e.torch : 100);
    if (torchVal < 55 && Number(sup.torch || 0) > 0) {
      rec.push('torch');
      reasonsZh.push('火把(光照' + Math.round(torchVal) + ')');
      reasonsEn.push('Torch(' + Math.round(torchVal) + ')');
    }
    if (activeRow) {
      if (activeRow.bleed && Number(sup.bandage || 0) > 0) {
        rec.push('bandage');
        reasonsZh.push('绷带(' + activeRow.shortName + '流血)');
        reasonsEn.push('Bandage(' + activeRow.shortNameEn + ' Bleed)');
      }
      if (activeRow.poisonOrBurn && Number(sup.antivenom || 0) > 0) {
        rec.push('antivenom');
        reasonsZh.push('解毒剂(' + activeRow.shortName + '毒/灼)');
        reasonsEn.push('Antivenom(' + activeRow.shortNameEn + ' DoT)');
      }
      if (activeRow.hpPct < 75 && Number(sup.food || 0) > 0) {
        rec.push('food');
        reasonsZh.push('食物(' + activeRow.shortName + ' 生命 ' + activeRow.hpPct + '%)');
        reasonsEn.push('Food(' + activeRow.shortNameEn + ' ' + activeRow.hpPct + '%)');
      }
      if (activeRow.stress >= 55 && Number(sup.holywater || 0) > 0) {
        rec.push('holywater');
        reasonsZh.push('圣水(' + activeRow.shortName + ' 压力' + activeRow.stress + ')');
        reasonsEn.push('HolyWater(' + activeRow.shortNameEn + ' Str ' + activeRow.stress + ')');
      }
    }
    if (rows.length > 0 && Number(sup.herbs || 0) > 0) {
      var avgStress = rows.reduce(function (s, r) { return s + r.stress; }, 0) / rows.length;
      if (avgStress >= 45) {
        rec.push('herbs');
        reasonsZh.push('药草(全队均压' + Math.round(avgStress) + ')');
        reasonsEn.push('Herbs(Avg Str ' + Math.round(avgStress) + ')');
      }
    }

    return {
      activeUid: activeUid,
      heroes: rows,
      recommendedSupIds: rec,
      hintZh: reasonsZh.length
        ? ('推荐补给：' + reasonsZh.slice(0, 2).join(' · '))
        : ('目标：' + (activeRow ? activeRow.shortName : '全队') + '（点上方头像可切补给对象）'),
      hintEn: reasonsEn.length
        ? ('Suggested: ' + reasonsEn.slice(0, 2).join(' · '))
        : ('Target: ' + (activeRow ? activeRow.shortNameEn : 'Party') + ' (tap hero to switch)')
    };
  }

  function renderTriageBarHtml(triage, isEn) {
    var en = !!isEn;
    var pillsHtml = (triage.heroes || []).map(function (h) {
      var isAct = h.uid === triage.activeUid;
      var flags = (h.bleed ? '[血]' : '') + (h.poisonOrBurn ? '[毒]' : '');
      var hpCls = h.hpPct < 70 ? 'dd-sup-hp-low' : 'dd-sup-hp-ok';
      var stCls = h.stress >= 55 ? 'dd-sup-stress-hi' : '';
      var dispName = en ? (h.shortNameEn || h.shortName) : h.shortName;
      var pillAria = en
        ? ('Select supply target: ' + dispName + ' (HP ' + h.hpPct + '%, Stress ' + h.stress + ')')
        : ('选择补给目标：' + dispName + '（生命 ' + h.hpPct + '%，压力 ' + h.stress + '）');
      return (
        '<button type="button" class="dd-sup-hero-pill' + (isAct ? ' active' : '') + (h.urgent ? ' urgent' : '') + '" data-sup-hero="' + escHtml(h.uid) + '" aria-pressed="' + (isAct ? 'true' : 'false') + '" aria-label="' + escHtml(pillAria) + '">' +
          '<div class="dd-sup-hero-top">' +
            '<span class="dd-sup-hero-nm">' + (isAct ? '▸ ' : '') + escHtml(dispName) + '</span>' +
            '<span>' + flags + '</span>' +
          '</div>' +
          '<div class="dd-sup-hero-meta">' +
            '<span class="' + hpCls + '">HP ' + h.hpPct + '%</span>' +
            '<span class="' + stCls + '">' + (en ? 'STR ' : '压') + h.stress + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    var hasRec = triage.recommendedSupIds && triage.recommendedSupIds.length > 0;
    return (
      '<div id="' + BAR_ID + '" role="region" aria-label="' + escHtml(en ? 'Supply target selector' : '补给对象选择条') + '">' +
        (pillsHtml ? '<div class="dd-sup-triage-heroes">' + pillsHtml + '</div>' : '') +
        '<div id="ddSupplyTriageHint" class="dd-sup-triage-hint' + (hasRec ? '' : ' ok') + '">' +
          escHtml(en ? triage.hintEn : triage.hintZh) +
        '</div>' +
      '</div>'
    );
  }

  function mountSupplyTriage(supEl, exp, heroes, selectedUid, getHeroMaxHpFn, isEn, onSelectHero) {
    if (typeof document === 'undefined' || !supEl) return null;
    injectStyles();
    var triage = computeSupplyTriage(exp, heroes, selectedUid, getHeroMaxHpFn);
    var oldBar = document.getElementById(BAR_ID);
    if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);

    var wrap = document.createElement('div');
    wrap.innerHTML = renderTriageBarHtml(triage, isEn);
    var barNode = wrap.firstElementChild;
    if (barNode) {
      supEl.insertBefore(barNode, supEl.firstChild);
      if (typeof onSelectHero === 'function') {
        var btns = barNode.querySelectorAll('[data-sup-hero]');
        for (var i = 0; i < btns.length; i++) {
          (function (btn) {
            btn.onclick = function () {
              var uid = btn.getAttribute('data-sup-hero');
              if (uid) {
                try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.68, pitchMul: 1.04 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
                onSelectHero(uid);
              }
            };
          })(btns[i]);
        }
      }
    }

    var recSet = {};
    for (var ri = 0; ri < triage.recommendedSupIds.length; ri++) {
      recSet[triage.recommendedSupIds[ri]] = true;
    }
    var items = supEl.querySelectorAll('[data-sup]');
    for (var si = 0; si < items.length; si++) {
      var sid = items[si].getAttribute('data-sup');
      if (recSet[sid]) items[si].classList.add('dd-sup-recommended');
      else items[si].classList.remove('dd-sup-recommended');
    }
    return triage;
  }

  global.DDSupplyTriageBar = {
    version: 'm5_r59',
    computeSupplyTriage: computeSupplyTriage,
    renderTriageBarHtml: renderTriageBarHtml,
    mountSupplyTriage: mountSupplyTriage
  };
})(typeof window !== 'undefined' ? window : globalThis);
