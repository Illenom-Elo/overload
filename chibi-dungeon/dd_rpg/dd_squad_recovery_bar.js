/* ============================================================================
   M5_R52: One-Tap Squad Recovery & Cost Preview (Sanitarium + Tavern)
   - Renders #ddSanitariumQuickHealBar above #sanitariumGrid and
     #ddTavernQuickAleBar above #tavernGrid.
   - Uses exact in-game facility discount formulas (cHeal / cDrink) and weekly
     limits; prioritizes lowest HP / injured / diseased or highest stress
     active party members when Gold only covers a subset.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getFacilityDiscount(G) {
    var sanLv = (G && G.facilities && G.facilities.sanitarium) || 1;
    return Math.max(0.4, 1 - (sanLv - 1) * 0.12);
  }

  function getActiveSquad(G) {
    if (!G || !Array.isArray(G.roster)) return [];
    var uids = Array.isArray(G.partyUids) && G.partyUids.length ? G.partyUids : G.roster.slice(0, 4).map(function (h) { return h.uid; });
    var out = [];
    for (var i = 0; i < uids.length; i++) {
      var h = G.roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) out.push(h);
    }
    return out;
  }

  function previewSquadHeal(G, getMaxHpFn) {
    var disc = getFacilityDiscount(G);
    var earlySafe = (Number(G && G.week) || 1) <= 3;
    var earlyFree = earlySafe && (Number(G && G.gold) || 0) < 260;
    var unitCost = earlyFree ? 0 : Math.round(100 * disc * (earlySafe ? 0.5 : 1));
    var squad = getActiveSquad(G);
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var maxHp = typeof getMaxHpFn === 'function' ? Number(getMaxHpFn(h) || h.maxHp || 100) : Number(h.maxHp || 100);
      var hp = Number(h.hp != null ? h.hp : maxHp);
      var hasDisease = Array.isArray(h.diseases) && h.diseases.length > 0;
      if (hp < maxHp || h.injured || hasDisease) {
        var ratio = maxHp > 0 ? hp / maxHp : 1;
        candidates.push({ hero: h, maxHp: maxHp, ratio: ratio, injured: !!h.injured, hasDisease: hasDisease });
      }
    }
    candidates.sort(function (a, b) {
      if (a.ratio !== b.ratio) return a.ratio - b.ratio;
      if (a.hasDisease !== b.hasDisease) return a.hasDisease ? -1 : 1;
      return a.injured === b.injured ? 0 : (a.injured ? -1 : 1);
    });
    var gold = Number((G && G.gold) || 0);
    var affordable = unitCost > 0 ? Math.min(candidates.length, Math.floor(gold / unitCost)) : candidates.length;
    return {
      unitCost: unitCost,
      needCount: candidates.length,
      affordableCount: affordable,
      totalCost: candidates.length * unitCost,
      affordableCost: affordable * unitCost,
      candidates: candidates,
    };
  }

  function executeSquadHeal(G, getMaxHpFn) {
    var prev = previewSquadHeal(G, getMaxHpFn);
    if (!prev.affordableCount) return { count: 0, spent: 0, remainingNeed: prev.needCount };
    var healed = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordableCount; i++) {
      var c = prev.candidates[i];
      if ((G.gold || 0) < prev.unitCost) break;
      G.gold -= prev.unitCost;
      c.hero.injured = false;
      c.hero.diseases = [];
      c.hero.hp = c.maxHp;
      healed++;
      spent += prev.unitCost;
    }
    return { count: healed, spent: spent, remainingNeed: Math.max(0, prev.needCount - healed) };
  }

  function previewSquadAle(G) {
    var disc = getFacilityDiscount(G);
    var earlySafe = (Number(G && G.week) || 1) <= 3;
    var earlyFree = earlySafe && (Number(G && G.gold) || 0) < 260;
    var unitCost = earlyFree ? 0 : Math.round(120 * disc * (earlySafe ? 0.5 : 1));
    var squad = getActiveSquad(G);
    var week = (G && G.week) || 1;
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var st = Number(h.stress || 0);
      if (st > 0 && h._drankWeek !== week) {
        candidates.push({ hero: h, stress: st });
      }
    }
    candidates.sort(function (a, b) { return b.stress - a.stress; });
    var gold = Number((G && G.gold) || 0);
    var affordable = unitCost > 0 ? Math.min(candidates.length, Math.floor(gold / unitCost)) : candidates.length;
    return {
      unitCost: unitCost,
      needCount: candidates.length,
      affordableCount: affordable,
      totalCost: candidates.length * unitCost,
      affordableCost: affordable * unitCost,
      candidates: candidates,
    };
  }

  function executeSquadAle(G) {
    var prev = previewSquadAle(G);
    if (!prev.affordableCount) return { count: 0, spent: 0, remainingNeed: prev.needCount };
    var week = (G && G.week) || 1;
    var treated = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordableCount; i++) {
      var h = prev.candidates[i].hero;
      if ((G.gold || 0) < prev.unitCost) break;
      G.gold -= prev.unitCost;
      h.stress = Math.max(0, (h.stress || 0) - 25);
      if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') {
        h.resolveState = null;
      }
      h._drankWeek = week;
      treated++;
      spent += prev.unitCost;
    }
    return { count: treated, spent: spent, remainingNeed: Math.max(0, prev.needCount - treated) };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddSquadRecoveryStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddSquadRecoveryStyle';
    st.textContent =
      '.dd-sq-rec-bar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(16,28,44,0.92);border:1.5px solid rgba(52,211,153,0.45);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}' +
      '.dd-sq-rec-bar.is-tavern{background:rgba(36,20,44,0.92);border-color:rgba(251,191,36,0.48);}' +
      '.dd-sq-rec-info{flex:1 1 210px;min-width:0;font-size:12px;color:#e2f8f0;line-height:1.4;}' +
      '.dd-sq-rec-sub{font-size:11px;color:#a7f3d0;margin-top:2px;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-info{color:#fef3c7;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-sub{color:#fde68a;}' +
      '.dd-sq-rec-btn{min-height:44px;min-width:152px;padding:6px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;border:1.5px solid #34d399;background:linear-gradient(180deg,#115e59,#0f3f3c);color:#d1fae5;white-space:nowrap;}' +
      '.dd-sq-rec-bar.is-tavern .dd-sq-rec-btn{border-color:#fbbf24;background:linear-gradient(180deg,#78350f,#451a03);color:#fef08a;}' +
      '.dd-sq-rec-btn:disabled{opacity:0.45;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function renderSanitariumRecoveryBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('sanitariumGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddSanitariumQuickHealBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddSanitariumQuickHealBar';
      bar.className = 'dd-sq-rec-bar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadHeal(G, o.getHeroMaxHp);
    bar.dataset.needCount = String(prev.needCount);
    bar.dataset.affordableCount = String(prev.affordableCount);
    var summary = prev.needCount === 0
      ? (isEn ? 'All active squad heroes are at full HP & disease-free' : '出征小队全员满血无伤病，可直接出征')
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.needCount + '</b> squad heroes ready to heal · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#6ee7b7">' + prev.affordableCount + '/' + prev.needCount + ' 人</b> 可一键满血清病 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? ('Need <b>' + prev.unitCost + '🪙</b> per hero (insufficient Gold)')
              : ('小队 ' + prev.needCount + ' 人待治疗，单人需 <b style="color:#fde047">' + prev.unitCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-sq-rec-info">' +
        '<div><b>💉 ' + (isEn ? 'One-Tap Squad Recovery' : '全队一键伤病全愈') + '</b> · ' + summary + '</div>' +
        '<div class="dd-sq-rec-sub">' + (isEn ? 'Prioritizes lowest HP & diseased squad members; uses exact facility discount.' : '优先治疗血量最低与带病英雄，严格按疗养院折扣结算，绝不超扣。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnSquadQuickHeal" class="dd-sq-rec-btn"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('💉 Heal Squad (' + prev.affordableCount + ')') : ('💉 全队全愈 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnSquadQuickHeal');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadHeal(G, o.getHeroMaxHp);
        if (res && res.count > 0) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('heal', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
        if (typeof o.onRecovered === 'function') o.onRecovered(res);
      };
    }
    return prev;
  }

  function renderTavernRecoveryBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('tavernGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddTavernQuickAleBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddTavernQuickAleBar';
      bar.className = 'dd-sq-rec-bar is-tavern';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadAle(G);
    bar.dataset.needCount = String(prev.needCount);
    bar.dataset.affordableCount = String(prev.affordableCount);
    var summary = prev.needCount === 0
      ? (isEn ? 'No stressed squad heroes eligible for Quick Ale this week' : '出征小队暂无压力或本周已全员饮酒减压')
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.needCount + '</b> squad heroes -25 Stress · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#fde047">' + prev.affordableCount + '/' + prev.needCount + ' 人</b> 可应急减压 -25 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? ('Need <b>' + prev.unitCost + '🪙</b> per hero (insufficient Gold)')
              : ('小队 ' + prev.needCount + ' 人待减压，单人需 <b style="color:#fde047">' + prev.unitCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-sq-rec-info">' +
        '<div><b>🍺 ' + (isEn ? 'One-Tap Squad Stress Relief' : '全队一键应急减压') + '</b> · ' + summary + '</div>' +
        '<div class="dd-sq-rec-sub">' + (isEn ? 'Prioritizes highest-stress squad members; respects 1×/week limit.' : '优先安抚高压英雄，严格遵守每周 1 次应急畅饮上限与设施折扣。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnSquadQuickAle" class="dd-sq-rec-btn"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('🍺 Destress (' + prev.affordableCount + ')') : ('🍺 全队减压 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnSquadQuickAle');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadAle(G);
        if (res && res.count > 0) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
        if (typeof o.onRecovered === 'function') o.onRecovered(res);
      };
    }
    return prev;
  }

  global.DDSquadRecoveryBar = {
    getFacilityDiscount: getFacilityDiscount,
    previewSquadHeal: previewSquadHeal,
    executeSquadHeal: executeSquadHeal,
    previewSquadAle: previewSquadAle,
    executeSquadAle: executeSquadAle,
    renderSanitariumRecoveryBar: renderSanitariumRecoveryBar,
    renderTavernRecoveryBar: renderTavernRecoveryBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);
