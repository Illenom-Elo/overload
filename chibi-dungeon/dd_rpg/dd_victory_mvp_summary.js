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
    stats.actorHits = Object.create(null);
    lastAttackerName = '';
  }

  function isEn() {
    try {
      return (document.documentElement && document.documentElement.lang === 'en') ||
        (global.localStorage && global.localStorage.getItem('dd_lang') === 'en');
    } catch (_) {
      return false;
    }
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
    if ((s.deathsDoor || 0) === 0 && (s.afflictions || 0) === 0 && ((s.crits || 0) >= 2 || (s.kills || 0) >= 2)) {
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
      deathsDoor: s.deathsDoor || 0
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
      '.dd-vmvp-pill{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.14);font-size:10.5px;font-weight:700;color:#e0d8fa;white-space:nowrap;}'
    ].join('\n');
    document.head.appendChild(st);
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
        (sum.deathsDoor > 0 ? ('<span class="dd-vmvp-pill">🕯️ ' + (en ? 'DD Saves ' : '死门抢救 ') + sum.deathsDoor + '</span>') : '') +
      '</div>';
    var actions = host.querySelector('.prop-actions');
    if (actions) host.insertBefore(card, actions);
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
    injectVictoryCard: injectVictoryCard
  };
  global.DDVictoryMvpSummary = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
