/* M5_R77: Victory Battle Telemetry & MVP Summary Card (Standalone Additive UI Module) */
(function (global) {
  'use strict';
  if (global.__DD_VICTORY_MVP_SUMMARY_V1__) return;
  global.__DD_VICTORY_MVP_SUMMARY_V1__ = true;

  var stats = {
    hits: 0,
    crits: 0,
    kills: 0,
    heals: 0,
    deathsDoor: 0,
    virtues: 0,
    afflictions: 0,
    breaks: 0,
    setProcs: 0,
    actorHits: Object.create(null)
  };
  var lastAttackerName = '';

  function resetStats() {
    stats.hits = 0;
    stats.crits = 0;
    stats.kills = 0;
    stats.heals = 0;
    stats.deathsDoor = 0;
    stats.virtues = 0;
    stats.afflictions = 0;
    stats.breaks = 0;
    stats.setProcs = 0;
    stats.actorHits = Object.create(null);
    lastAttackerName = '';
  }

  function isEn() {
    try {
      if (typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global.DDI18n && typeof global.DDI18n.getLang === 'function') return /^en/i.test(String(global.DDI18n.getLang() || ''));
      if (global.G && global.G.lang) return String(global.G.lang).toLowerCase().indexOf('en') === 0;
      if (typeof global.DD_LANG === 'string') return /^en/i.test(global.DD_LANG);
      if (typeof global.__DD_LANG === 'string') return /^en/i.test(global.__DD_LANG);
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
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function resolveUnitName(el) {
    if (!el || typeof el.querySelector !== 'function') return '';
    var nmEl = el.querySelector('.unit-name, .u-name, .hero-name');
    return nmEl ? (nmEl.textContent || '').trim() : '';
  }

  function bindEventBus() {
    if (!global.DDEvents || typeof global.DDEvents.on !== 'function') return;
    global.DDEvents.on('combat:clash:start', function (ev) {
      if (ev && ev.attackerEl) {
        var nm = resolveUnitName(ev.attackerEl);
        if (nm) lastAttackerName = nm;
      }
    });
    global.DDEvents.on('combat:hit', function (ev) {
      stats.hits++;
      if (ev && ev.isCrit) stats.crits++;
      if (lastAttackerName) {
        stats.actorHits[lastAttackerName] = (stats.actorHits[lastAttackerName] || 0) + (ev && ev.isCrit ? 2 : 1);
      }
    });
    global.DDEvents.on('combat:kill', function () {
      stats.kills++;
      if (lastAttackerName) {
        stats.actorHits[lastAttackerName] = (stats.actorHits[lastAttackerName] || 0) + 3;
      }
    });
    global.DDEvents.on('combat:heal', function () {
      stats.heals++;
    });
    global.DDEvents.on('combat:deaths_door', function () {
      stats.deathsDoor++;
    });
    global.DDEvents.on('combat:resolve', function (ev) {
      if (ev && ev.isVirtue) stats.virtues++;
      else stats.afflictions++;
    });
    global.DDEvents.on('combat:enemy_break', function () {
      stats.breaks++;
      if (lastAttackerName) {
        stats.actorHits[lastAttackerName] = (stats.actorHits[lastAttackerName] || 0) + 3;
      }
    });
    global.DDEvents.on('combat:set_proc', function () {
      stats.setProcs++;
    });
    global.DDEvents.on('combat:walk', function () {
      // Reset telemetry cleanly when transitioning to next corridor room
      if (stats.hits > 0 || stats.kills > 0) resetStats();
    });
  }

  function computeSummary(customStats) {
    var s = customStats || stats;
    var actorMap = s.actorHits || {};
    var mvpName = '';
    var mvpScore = 0;
    var keys = Object.keys(actorMap);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (actorMap[k] > mvpScore) {
        mvpScore = actorMap[k];
        mvpName = k;
      }
    }
    if (!mvpName && typeof document !== 'undefined') {
      var firstAlive = document.querySelector('#heroFormation .dd-unit:not(.dead):not(.is-dead)');
      mvpName = resolveUnitName(firstAlive);
    }
    var grade = 'A';
    if ((s.deathsDoor || 0) === 0 && (s.afflictions || 0) === 0 && ((s.crits || 0) >= 2 || (s.kills || 0) >= 2 || (s.breaks || 0) >= 1)) {
      grade = 'S';
    } else if ((s.deathsDoor || 0) >= 2 || (s.afflictions || 0) >= 2) {
      grade = 'B';
    }
    return {
      grade: grade,
      mvpName: mvpName || (isEn() ? 'Vanguard Squad' : '先锋小队'),
      hits: s.hits || 0,
      crits: s.crits || 0,
      kills: s.kills || 0,
      heals: s.heals || 0,
      deathsDoor: s.deathsDoor || 0,
      breaks: s.breaks || 0,
      setProcs: s.setProcs || 0
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R77VictoryMvpStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R77VictoryMvpStyle';
    st.textContent = [
      '.dd-victory-mvp-card{margin:8px 0 6px;padding:8px 10px;border-radius:10px;background:rgba(18,14,38,0.88);border:1px solid rgba(255,209,102,0.42);text-align:left;font-size:11.5px;line-height:1.4;color:#f3eeff;box-sizing:border-box;max-width:100%;}',
      '.dd-vmvp-head{display:flex;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;}',
      '.dd-vmvp-mvp{font-weight:900;color:#fde68a;font-size:11.5px;min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dd-vmvp-grade{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;white-space:nowrap;min-width:30px;height:20px;padding:0 6px;border-radius:6px;font-weight:900;font-size:11px;line-height:1;}',
      '.dd-vmvp-grade.is-S{background:rgba(251,191,36,0.24);color:#fde68a;border:1px solid rgba(251,191,36,0.6);}',
      '.dd-vmvp-grade.is-A{background:rgba(56,189,248,0.2);color:#bae6fd;border:1px solid rgba(56,189,248,0.5);}',
      '.dd-vmvp-grade.is-B{background:rgba(167,139,250,0.2);color:#ddd6fe;border:1px solid rgba(167,139,250,0.5);}',
      '.dd-vmvp-pills{display:flex;flex-wrap:wrap;gap:4px;}',
      '.dd-vmvp-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.14);font-size:10.5px;font-weight:700;color:#e0d8fa;white-space:nowrap;}',
      '.dd-vmvp-nudge{margin-top:6px;padding:5px 8px;border-radius:7px;background:rgba(16,185,129,0.14);border:1px solid rgba(52,211,153,0.42);color:#a7f3d0;font-size:11px;line-height:1.35;font-weight:700;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function computeNextStepNudge(saveObj, en) {
    var g = saveObj;
    if (!g && typeof global !== 'undefined' && global.localStorage) {
      try { g = JSON.parse(global.localStorage.getItem('overload_dd_rpg_save_v1') || 'null'); } catch (_) { g = null; }
    }
    if (!g || typeof g !== 'object') return '';
    var wk = Number(g.week || 1);
    var used = Math.max(0, Number(g._noviceCraftsUsed || 0));
    if (wk <= 3 && used < 3 && Number(g.forgeOre || 0) >= 5 && Number(g.gold || 0) >= 90) {
      var rem = 3 - used;
      return en
        ? ('⚒️ Next Step: ' + rem + '/3 Novice Forge Aid crafts ready at Blacksmith — gear up bare slots!')
        : ('⚒️ 回城推荐：铁匠铺尚有 ' + rem + '/3 次新手特惠锻造可用，优先补齐空槽装备！');
    }
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var partyUids = Array.isArray(g.partyUids) ? g.partyUids : [];
    var highStress = roster.some(function (h) {
      return h && (!partyUids.length || partyUids.indexOf(h.uid) !== -1) && Number(h.stress || 0) >= 65;
    });
    if (highStress) {
      return en
        ? '🍺 Next Step: High-stress hero (>=65) in squad — rest at Tavern or Abbey upon return.'
        : '🍺 回城推荐：小队已有高压力英雄（≥65），凯旋后建议前往酒馆或修道院减压。';
    }
    if (Number(g.heirlooms || 0) >= 2 && Number(g.gold || 0) >= 240) {
      return en
        ? '✨ Next Step: Enough resources to forge/enhance gear at Blacksmith or unlock Sanctuary evolutions.'
        : '✨ 回城推荐：资源充裕，可前往铁匠铺锻造强化或圣殿解锁技能进阶。';
    }
    return '';
  }

  function injectVictoryCard(root, customStats) {
    if (typeof document === 'undefined') return false;
    var host = (root || document).querySelector('.dd-settlement-modal .prop-card');
    if (!host) return false;
    if (!host.querySelector('#btnCloseVictory')) return false;
    if (host.querySelector('.dd-victory-mvp-card')) return true;
    ensureStyle();
    var en = isEn();
    var sum = computeSummary(customStats);
    var card = document.createElement('div');
    card.className = 'dd-victory-mvp-card';
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', en ? 'Combat victory MVP summary' : '战斗胜利 MVP 与结算摘要');
    card.innerHTML =
      '<div class="dd-vmvp-head">' +
        '<span class="dd-vmvp-mvp">🏅 MVP · ' + sum.mvpName + '</span>' +
        '<span class="dd-vmvp-grade is-' + sum.grade + '">' + (en ? sum.grade : (sum.grade + '级')) + '</span>' +
      '</div>' +
      '<div class="dd-vmvp-pills">' +
        '<span class="dd-vmvp-pill">⚔️ ' + (en ? 'Hits ' : '命中 ') + sum.hits + '</span>' +
        '<span class="dd-vmvp-pill">💥 ' + (en ? 'Crits ' : '暴击 ') + sum.crits + '</span>' +
        '<span class="dd-vmvp-pill">☠️ ' + (en ? 'Kills ' : '击杀 ') + sum.kills + '</span>' +
        '<span class="dd-vmvp-pill">💚 ' + (en ? 'Heals ' : '治疗 ') + sum.heals + '</span>' +
        (sum.breaks > 0 ? ('<span class="dd-vmvp-pill">🛡️ ' + (en ? 'Breaks ' : '破防 ') + sum.breaks + '</span>') : '') +
        (sum.setProcs > 0 ? ('<span class="dd-vmvp-pill">✨ ' + (en ? 'Set Procs ' : '套装触发 ') + sum.setProcs + '</span>') : '') +
        (sum.deathsDoor > 0 ? ('<span class="dd-vmvp-pill">🕯️ ' + (en ? 'DD Saves ' : '死门抢救 ') + sum.deathsDoor + '</span>') : '') +
      '</div>' + (function () { var n = computeNextStepNudge(null, en); return n ? ('<div class="dd-vmvp-nudge">' + n + '</div>') : ''; })();
    var bodyWrap = host.querySelector('.prop-card-body');
    var actions = host.querySelector('.prop-actions');
    if (bodyWrap) bodyWrap.appendChild(card);
    else if (actions) host.insertBefore(card, actions);
    else host.appendChild(card);
    return true;
  }

  function boot() {
    bindEventBus();
    if (typeof document === 'undefined') return;
    ensureStyle();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r77_v1',
    getStats: function () { return Object.assign({}, stats); },
    resetStats: resetStats,
    computeSummary: computeSummary,
    computeNextStepNudge: computeNextStepNudge,
    injectVictoryCard: injectVictoryCard
  };
  global.DDVictoryMvpSummary = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
