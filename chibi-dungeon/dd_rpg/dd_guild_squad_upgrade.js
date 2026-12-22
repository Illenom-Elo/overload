/* ============================================================================
   M5_R54: Guild One-Tap Squad Skill Upgrade Bar
   - Renders #ddGuildSquadUpgradeBar above #guildGrid in #secGuild.
   - Uses exact in-game Guild level cap (G.facilities.guild) and discount
     formula: cost = Math.round((150 + (h.skillLv - 1) * 90) * gDisc).
   - Upgrades lowest-skillLv active squad members first within available Gold.
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
   ============================================================================ */
(function (global) {
  'use strict';

  function getGuildDiscount(G) {
    var curGLv = (G && G.facilities && G.facilities.guild) || 1;
    return {
      guildLv: curGLv,
      disc: Math.max(0.5, 1 - (curGLv - 1) * 0.10),
    };
  }

  function getHeroSkillUpgradeCost(skillLv, disc) {
    var lv = Math.max(1, Number(skillLv || 1));
    return Math.round((150 + (lv - 1) * 90) * disc);
  }

  function getActiveSquad(G) {
    if (!G || !Array.isArray(G.roster)) return [];
    var uids = (Array.isArray(G.partyUids) && G.partyUids.length)
      ? G.partyUids
      : G.roster.slice(0, 4).map(function (h) { return h.uid; });
    var out = [];
    for (var i = 0; i < uids.length; i++) {
      var h = G.roster.find(function (x) { return x && x.uid === uids[i]; });
      if (h) out.push(h);
    }
    return out;
  }

  function previewSquadSkillUpgrade(G) {
    var info = getGuildDiscount(G);
    var squad = getActiveSquad(G);
    var candidates = [];
    for (var i = 0; i < squad.length; i++) {
      var h = squad[i];
      var lv = Math.max(1, Number(h.skillLv || 1));
      if (lv < info.guildLv) {
        candidates.push({
          hero: h,
          skillLv: lv,
          cost: getHeroSkillUpgradeCost(lv, info.disc),
        });
      }
    }
    candidates.sort(function (a, b) { return a.skillLv - b.skillLv; });

    var gold = Number((G && G.gold) || 0);
    var remGold = gold;
    var affordable = [];
    var affordableCost = 0;
    var totalCost = 0;
    for (var j = 0; j < candidates.length; j++) {
      totalCost += candidates[j].cost;
      if (remGold >= candidates[j].cost) {
        remGold -= candidates[j].cost;
        affordable.push(candidates[j]);
        affordableCost += candidates[j].cost;
      }
    }
    return {
      guildLv: info.guildLv,
      disc: info.disc,
      eligibleCount: candidates.length,
      affordableCount: affordable.length,
      totalCost: totalCost,
      affordableCost: affordableCost,
      minCost: candidates.length ? candidates[0].cost : 0,
      affordable: affordable,
    };
  }

  function executeSquadSkillUpgrade(G) {
    var prev = previewSquadSkillUpgrade(G);
    if (!prev.affordableCount) {
      return { count: 0, spent: 0, remainingEligible: prev.eligibleCount };
    }
    var upgraded = 0;
    var spent = 0;
    for (var i = 0; i < prev.affordable.length; i++) {
      var c = prev.affordable[i];
      if ((G.gold || 0) < c.cost) break;
      if ((c.hero.skillLv || 1) >= prev.guildLv) continue;
      G.gold -= c.cost;
      c.hero.skillLv = (c.hero.skillLv || 1) + 1;
      upgraded++;
      spent += c.cost;
    }
    return {
      count: upgraded,
      spent: spent,
      remainingEligible: Math.max(0, prev.eligibleCount - upgraded),
    };
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddGuildSquadUpgradeStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddGuildSquadUpgradeStyle';
    st.textContent =
      '#ddGuildSquadUpgradeBar{margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(28,22,48,0.92);border:1.5px solid rgba(192,132,252,0.45);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}' +
      '#ddGuildSquadUpgradeBar .dd-gu-info{flex:1 1 210px;min-width:0;font-size:12px;color:#f3e8ff;line-height:1.4;}' +
      '#ddGuildSquadUpgradeBar .dd-gu-sub{font-size:11px;color:#d8b4fe;margin-top:2px;}' +
      '#btnGuildSquadUpgrade{min-height:44px;min-width:156px;padding:6px 14px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;border:1.5px solid #c084fc;background:linear-gradient(180deg,#581c87,#3b0764);color:#f5d0fe;white-space:nowrap;}' +
      '#btnGuildSquadUpgrade:disabled{opacity:0.86;cursor:not-allowed;}';
    document.head.appendChild(st);
  }

  function renderGuildSquadUpgradeBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var grid = document.getElementById('guildGrid');
    if (!grid || !grid.parentNode) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var bar = document.getElementById('ddGuildSquadUpgradeBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddGuildSquadUpgradeBar';
      grid.parentNode.insertBefore(bar, grid);
    }

    var prev = previewSquadSkillUpgrade(G);
    bar.dataset.guildLv = String(prev.guildLv);
    bar.dataset.eligibleCount = String(prev.eligibleCount);
    bar.dataset.affordableCount = String(prev.affordableCount);

    var summary = prev.eligibleCount === 0
      ? (isEn
          ? ('All active squad heroes reached Guild cap (Lv.' + prev.guildLv + ')')
          : ('出征小队已全员达到当前公会技能上限（Lv.' + prev.guildLv + '），升级城镇公会可解锁更高阶位'))
      : (prev.affordableCount > 0
          ? (isEn
              ? ('<b>' + prev.affordableCount + '/' + prev.eligibleCount + '</b> squad heroes ready for +1 Skill Lv · <b style="color:#fde047">' + prev.affordableCost + '🪙</b>')
              : ('出征小队 <b style="color:#e9d5ff">' + prev.affordableCount + '/' + prev.eligibleCount + ' 人</b> 可一键升阶 +1 · 需 <b style="color:#fde047">' + prev.affordableCost + '🪙</b>'))
          : (isEn
              ? (prev.eligibleCount + ' squad heroes eligible · Next upgrade needs <b>' + prev.minCost + '🪙</b>')
              : ('小队 ' + prev.eligibleCount + ' 人可升阶，最低需 <b style="color:#fde047">' + prev.minCost + '🪙</b>（当前金币不足）')));

    bar.innerHTML =
      '<div class="dd-gu-info">' +
        '<div><b>📜 ' + (isEn ? 'One-Tap Squad Skill Upgrade' : '全队技能一键升阶') + '</b> · ' + summary + '</div>' +
        '<div class="dd-gu-sub">' + (isEn ? 'Prioritizes lowest skill-level squad heroes; uses exact Guild cap & discount.' : '优先提升技能阶位最低的出征英雄，严格按公会等级上限与折扣结算。') + '</div>' +
      '</div>' +
      '<button type="button" id="btnGuildSquadUpgrade"' + (prev.affordableCount > 0 ? '' : ' disabled') + '>' +
        (isEn ? ('📜 Upgrade Squad (' + prev.affordableCount + ')') : ('📜 全队升阶 (' + prev.affordableCount + '人)')) +
      '</button>';

    var btn = document.getElementById('btnGuildSquadUpgrade');
    if (btn) {
      btn.onclick = function () {
        var res = executeSquadSkillUpgrade(G);
        if (res && res.count > 0) { try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('bounty_complete', { gainScale: 0.8 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
        if (typeof o.onUpgraded === 'function') o.onUpgraded(res);
      };
    }
    return prev;
  }

  global.DDGuildSquadUpgrade = {
    getGuildDiscount: getGuildDiscount,
    getHeroSkillUpgradeCost: getHeroSkillUpgradeCost,
    previewSquadSkillUpgrade: previewSquadSkillUpgrade,
    executeSquadSkillUpgrade: executeSquadSkillUpgrade,
    renderGuildSquadUpgradeBar: renderGuildSquadUpgradeBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);
