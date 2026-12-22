/* ============================================================================
   M5_R50: Expedition Readiness Guard & 1-Tap Tavern/Sanitarium Redirect
   - Pure deterministic party health/stress/disease readiness evaluation
   - Renders #ddReadinessGuardBar inside #secExpedition right below #ddSquadPowerBar
   - Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets
   ============================================================================ */
(function (global) {
  'use strict';

  function getSafeMaxHp(hero, getMaxHpFn) {
    if (!hero) return 1;
    if (typeof getMaxHpFn === 'function') {
      try {
        var v = Number(getMaxHpFn(hero));
        if (v > 0 && isFinite(v)) return v;
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    return Math.max(1, Number(hero.maxHp || (hero.stats && (hero.stats.maxHp || hero.stats.hp)) || 40));
  }

  function evaluatePartyReadiness(G, getMaxHpFn) {
    var out = {
      level: 'ok',
      partyCount: 0,
      lowHpHeroes: [],
      highStressHeroes: [],
      diseasedHeroes: [],
      issues: [],
      recommendedTab: null,
      summaryZh: '✅ 全队状态满格（HP ≥ 75% · 压力安全 · 无伤病），可放心出发',
      summaryEn: '✅ Squad fully ready (HP ≥ 75% · Low Stress · Healthy)',
    };
    if (!G || !Array.isArray(G.partyUids) || !Array.isArray(G.roster)) return out;

    var party = G.partyUids
      .map(function (uid) { return G.roster.find(function (h) { return h && h.uid === uid; }); })
      .filter(Boolean);
    out.partyCount = party.length;
    if (!party.length) {
      out.level = 'warn';
      out.summaryZh = '⚠️ 当前尚未编入出战英雄，请先在营地完成编队';
      out.summaryEn = '⚠️ No heroes assigned to party yet';
      return out;
    }

    var danger = false;
    var issueTagsZh = [];
    var issueTagsEn = [];

    for (var i = 0; i < party.length; i++) {
      var h = party[i];
      var nameZh = h.zh_name || h.en_name || h.id || '英雄';
      var nameEn = h.en_name || h.zh_name || h.id || 'Hero';
      var maxHp = getSafeMaxHp(h, getMaxHpFn);
      var hp = Math.max(0, Number(h.hp != null ? h.hp : maxHp));
      var hpPct = Math.round((hp / maxHp) * 100);
      var stress = Math.max(0, Math.round(Number(h.stress || 0)));
      var hasAff = Boolean(h.resolveState && h.resolveState.type === 'affliction');
      var disCnt = Array.isArray(h.diseases) ? h.diseases.length : 0;
      var injured = Boolean(h.injured);

      if (hpPct < 75) {
        out.lowHpHeroes.push({ uid: h.uid, name: nameZh, hpPct: hpPct });
        if (hpPct < 45) danger = true;
        issueTagsZh.push(nameZh + ' (HP ' + hpPct + '%)');
        issueTagsEn.push(nameEn + ' (HP ' + hpPct + '%)');
      }
      if (stress >= 50 || hasAff) {
        out.highStressHeroes.push({ uid: h.uid, name: nameZh, stress: stress, afflicted: hasAff });
        if (stress >= 80 || hasAff) danger = true;
        issueTagsZh.push(nameZh + ' (' + (hasAff ? '折磨/' : '') + '压力 ' + stress + ')');
        issueTagsEn.push(nameEn + ' (Stress ' + stress + ')');
      }
      if (disCnt > 0 || injured) {
        out.diseasedHeroes.push({ uid: h.uid, name: nameZh, diseases: disCnt, injured: injured });
        issueTagsZh.push(nameZh + ' (' + (injured ? '负伤' : ('疾病×' + disCnt)) + ')');
        issueTagsEn.push(nameEn + ' (' + (injured ? 'Injured' : ('Disease×' + disCnt)) + ')');
      }
    }

    out.issues = issueTagsZh;
    if (issueTagsZh.length > 0) {
      out.level = danger ? 'danger' : 'warn';
      if (out.lowHpHeroes.length > 0 || out.diseasedHeroes.length > 0) {
        out.recommendedTab = 'secSanitarium';
      } else if (out.highStressHeroes.length > 0) {
        out.recommendedTab = 'secTavern';
      }
      var prefixZh = danger ? '🚨 高危出征预警：' : '⚠️ 出征整备提示：';
      var prefixEn = danger ? '🚨 High-Risk Departure: ' : '⚠️ Pre-Departure Alert: ';
      out.summaryZh = prefixZh + issueTagsZh.slice(0, 4).join(' · ') + (issueTagsZh.length > 4 ? ' 等' : '');
      out.summaryEn = prefixEn + issueTagsEn.slice(0, 4).join(' · ');
    }
    return out;
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('ddReadinessGuardStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddReadinessGuardStyle';
    st.textContent =
      '#ddReadinessGuardBar{margin:0 0 10px;padding:8px 12px;border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;line-height:1.4;border:1.5px solid rgba(110,231,183,0.38);background:rgba(16,42,36,0.72);color:#d1fae5;}' +
      '#ddReadinessGuardBar.is-warn{border-color:rgba(251,191,36,0.65);background:rgba(52,36,12,0.84);color:#fef3c7;}' +
      '#ddReadinessGuardBar.is-danger{border-color:rgba(248,113,113,0.78);background:rgba(62,16,24,0.88);color:#fee2e2;}' +
      '#ddReadinessGuardBar .dd-rg-msg{font-weight:700;flex:1 1 200px;min-width:0;word-break:break-word;}' +
      '#ddReadinessGuardBar .dd-rg-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '#ddReadinessGuardBar .dd-rg-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;border:1.5px solid rgba(255,209,102,0.6);background:linear-gradient(180deg,#3d2b5c,#271b3d);color:#ffe7a0;white-space:nowrap;}' +
      '#ddReadinessGuardBar .dd-rg-btn:hover{filter:brightness(1.12);}' +
      '#ddReadinessGuardBar .dd-rg-btn.is-sanitarium{border-color:rgba(125,211,252,0.65);color:#e0f2fe;}';
    document.head.appendChild(st);
  }

  function renderReadinessGuardBar(G, opts) {
    if (typeof document === 'undefined') return null;
    var sec = document.getElementById('secExpedition');
    if (!sec) return null;
    injectStylesOnce();

    var o = opts || {};
    var isEn = Boolean(G && G.lang === 'en');
    var evalRes = evaluatePartyReadiness(G, o.getMaxHpFn);

    var bar = document.getElementById('ddReadinessGuardBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddReadinessGuardBar';
      bar.setAttribute('role', 'status');
      var powerBar = document.getElementById('ddSquadPowerBar');
      if (powerBar && powerBar.parentNode === sec) {
        if (powerBar.nextSibling) sec.insertBefore(bar, powerBar.nextSibling);
        else sec.appendChild(bar);
      } else if (sec.firstChild) {
        sec.insertBefore(bar, sec.firstChild);
      } else {
        sec.appendChild(bar);
      }
    }

    bar.className = evalRes.level === 'danger' ? 'is-danger' : (evalRes.level === 'warn' ? 'is-warn' : 'is-ok');
    bar.dataset.readinessLevel = evalRes.level;

    var actionsHtml = '';
    if (evalRes.level !== 'ok') {
      var btns = [];
      if (evalRes.lowHpHeroes.length > 0 || evalRes.diseasedHeroes.length > 0) {
        btns.push('<button type="button" class="dd-rg-btn is-sanitarium" id="btnQuickGoSanitarium">' + (isEn ? '🏥 Sanitarium' : '🏥 前往疗养院治伤') + '</button>');
      }
      if (evalRes.highStressHeroes.length > 0) {
        btns.push('<button type="button" class="dd-rg-btn" id="btnQuickGoTavern">' + (isEn ? '🍺 Tavern Stress' : '🍺 前往酒馆减压') + '</button>');
      }
      if (btns.length) {
        actionsHtml = '<div class="dd-rg-actions">' + btns.join('') + '</div>';
      }
    }

    bar.innerHTML =
      '<div class="dd-rg-msg">' + (isEn ? evalRes.summaryEn : evalRes.summaryZh) + '</div>' +
      actionsHtml;

    var btnSan = document.getElementById('btnQuickGoSanitarium');
    if (btnSan) {
      btnSan.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof o.onSwitchTab === 'function') o.onSwitchTab('secSanitarium');
        else {
          var t = document.getElementById('tabSanitarium');
          if (t) t.click();
        }
      };
    }
    var btnTav = document.getElementById('btnQuickGoTavern');
    if (btnTav) {
      btnTav.onclick = function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.7 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (typeof o.onSwitchTab === 'function') o.onSwitchTab('secTavern');
        else {
          var t = document.getElementById('tabTavern');
          if (t) t.click();
        }
      };
    }

    return evalRes;
  }

  global.DDExpeditionReadinessGuard = {
    evaluatePartyReadiness: evaluatePartyReadiness,
    renderReadinessGuardBar: renderReadinessGuardBar,
  };
})(typeof window !== 'undefined' ? window : globalThis);
