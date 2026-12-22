/* M5_R78: Hamlet Pre-Embark Squad Readiness & Elemental Coverage Strip (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_EMBARK_READINESS_BANNER_V1__) return;
  global.__DD_EMBARK_READINESS_BANNER_V1__ = true;

  function isEn(snap) {
    try {
      if (snap && (snap.lang === 'en' || snap.lang === 'zh')) return snap.lang === 'en';
      if (typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
        var s = global.__DD_GET_SAVE_SNAPSHOT__();
        if (s && (s.lang === 'en' || s.lang === 'zh')) return s.lang === 'en';
      }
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
      return false;
    } catch (_) {
      return false;
    }
  }

  function computeReadiness(saveSnap) {
    var snap = saveSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    var party = [];
    var _pids = (snap && Array.isArray(snap.partyUids)) ? snap.partyUids : ((snap && Array.isArray(snap.party)) ? snap.party : null);
    if (snap && _pids && Array.isArray(snap.roster)) {
      for (var i = 0; i < _pids.length; i++) {
        var pid = _pids[i];
        var h = snap.roster.find(function (u) { return u && (u.uid === pid || u.id === pid); });
        if (h) party.push(h);
      }
    }
    var slotsFilled = 0;
    var maxSlots = Math.max(1, party.length) * 8;
    var highStress = 0;
    var wounded = 0;
    var elems = Object.create(null);

    for (var j = 0; j < party.length; j++) {
      var u = party[j];
      var eq = u && u.equipment;
      if (eq && typeof eq === 'object') {
        slotsFilled += Object.keys(eq).filter(function (k) { return !!eq[k]; }).length;
      }
      if ((Number(u && u.stress) || 0) >= 50) highStress++;
      var maxHp = Math.max(1, Number(u && u.maxHp) || 50);
      var hp = (u && u.hp != null) ? Number(u.hp) : maxHp;
      if (hp < maxHp * 0.7) wounded++;
      var tpl = (global.DD_HERO_BY_ID && u) ? (global.DD_HERO_BY_ID[u.heroId || u.tplId || u.id] || u) : u;
      var skills = (tpl && Array.isArray(tpl.skills)) ? tpl.skills : [];
      for (var s = 0; s < skills.length; s++) {
        var sk = skills[s];
        if (sk && sk.element) elems[sk.element] = true;
      }
    }
    var elemCount = Object.keys(elems).length;
    var readyLevel = (party.length >= 4 && highStress === 0 && wounded === 0)
      ? (slotsFilled >= 8 ? 'optimal' : 'ready')
      : 'warn';

    return {
      partyCount: party.length,
      slotsFilled: slotsFilled,
      maxSlots: maxSlots,
      highStress: highStress,
      wounded: wounded,
      elemCount: elemCount,
      readyLevel: readyLevel
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R78EmbarkReadinessStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R78EmbarkReadinessStyle';
    st.textContent = [
      '.dd-embark-readiness-bar{display:flex;flex-wrap:nowrap;overflow:hidden;align-items:center;justify-content:center;gap:3px;margin:2px 0;padding:2px 4px;border-radius:8px;background:rgba(16,12,32,0.86);border:1px solid rgba(167,139,250,0.32);font-size:10px;line-height:1.15;color:#e8e3ff;box-sizing:border-box;max-width:100%;}',
      '.dd-er-pill{display:inline-flex;align-items:center;gap:2px;padding:2px 6px;border-radius:6px;font-weight:700;white-space:nowrap;}',
      '.dd-er-pill.is-ok{background:rgba(52,211,153,0.16);color:#a7f3d0;border:1px solid rgba(52,211,153,0.36);}',
      '.dd-er-pill.is-info{background:rgba(56,189,248,0.16);color:#bae6fd;border:1px solid rgba(56,189,248,0.34);}',
      '.dd-er-pill.is-warn{background:rgba(248,113,113,0.2);color:#fecaca;border:1px solid rgba(248,113,113,0.45);}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderReadiness(customSnap) {
    if (typeof document === 'undefined') return null;
    var btn = document.getElementById('btnQuickLaunch');
    if (!btn || !btn.parentNode) return null;
    ensureStyle();
    var bar = document.getElementById('ddEmbarkReadinessBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddEmbarkReadinessBar';
      bar.className = 'dd-embark-readiness-bar';
      btn.parentNode.insertBefore(bar, btn);
    }
    var r = computeReadiness(customSnap);
    var en = isEn(customSnap);
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', en ? 'Pre-embark squad readiness' : '出征前小队整备状态');
    var pills = [];
    pills.push({
      cls: r.slotsFilled >= 8 ? 'is-ok' : 'is-info',
      txt: en ? ('⚔️ Gear ' + r.slotsFilled + '/' + r.maxSlots) : ('⚔️ 装备 ' + r.slotsFilled + '/' + r.maxSlots + '槽')
    });
    pills.push({
      cls: r.highStress > 0 ? 'is-warn' : 'is-ok',
      txt: r.highStress > 0
        ? (en ? ('⚠️ Stress ' + r.highStress) : ('⚠️ ' + r.highStress + '人高压'))
        : (en ? '🕯️ Stress OK' : '🕯️ 压力良好')
    });
    if (r.wounded > 0) {
      pills.push({
        cls: 'is-warn',
        txt: en ? ('❤️ Wounded ' + r.wounded) : ('❤️ ' + r.wounded + '人残血')
      });
    }
    pills.push({
      cls: r.elemCount >= 2 ? 'is-ok' : 'is-info',
      txt: en ? ('✨ ' + r.elemCount + ' Elems') : ('✨ ' + r.elemCount + '系元素')
    });
    bar.innerHTML = pills.map(function (p) {
      return '<span class="dd-er-pill ' + p.cls + '">' + p.txt + '</span>';
    }).join('');
    return r;
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    renderReadiness();
    if (!global.__ddEmbarkReadinessLangBound) {
      global.__ddEmbarkReadinessLangBound = true;
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet, #btnLangStage, [data-sec="secExpedition"]') : null;
        if (t) setTimeout(function () { renderReadiness(); }, 30);
      }, true);
      if (typeof global.addEventListener === 'function') {
        global.addEventListener('dd:lang-changed', function () { renderReadiness(); });
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r78_v1',
    computeReadiness: computeReadiness,
    renderReadiness: renderReadiness
  };
  global.DDEmbarkReadinessBanner = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
