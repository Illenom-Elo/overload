/* M5_R80: Sanctuary Evolution Progress & Squad Unspent-Evo Advisor (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_SANCTUARY_EVO_ADVISOR_V1__) return;
  global.__DD_SANCTUARY_EVO_ADVISOR_V1__ = true;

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

  function hasHeroEvolution(u) {
    if (!u || typeof u !== 'object') return false;
    if (u.evoBranch) return true;
    if (u.evoBranches && typeof u.evoBranches === 'object' && Object.keys(u.evoBranches).length > 0) return true;
    if (u.skillEvolution && typeof u.skillEvolution === 'object') {
      var vals = Object.values(u.skillEvolution);
      for (var i = 0; i < vals.length; i++) {
        if (vals[i] && (typeof vals[i] === 'string' || (typeof vals[i] === 'object' && Object.keys(vals[i]).length > 0))) {
          return true;
        }
      }
    }
    return false;
  }

  function analyzeSquadEvo(saveSnap) {
    var snap = saveSnap;
    if (!snap && typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try { snap = global.__DD_GET_SAVE_SNAPSHOT__(); } catch (_) { snap = null; }
    }
    var pids = (snap && Array.isArray(snap.partyUids)) ? snap.partyUids : ((snap && Array.isArray(snap.party)) ? snap.party : []);
    var roster = (snap && Array.isArray(snap.roster)) ? snap.roster : [];
    var party = [];
    for (var i = 0; i < pids.length; i++) {
      var pid = pids[i];
      var found = roster.find(function (u) { return u && (u.uid === pid || u.id === pid); });
      if (found) party.push(found);
    }
    var evolved = 0;
    var pending = [];
    for (var j = 0; j < party.length; j++) {
      var h = party[j];
      if (hasHeroEvolution(h)) {
        evolved++;
      } else {
        pending.push({
          uid: h.uid || h.id,
          name: h.zh_name || h.name || h.id || ('Hero#' + (j + 1)),
          nameEn: h.en_name || h.enName || h.name || h.id || ('Hero#' + (j + 1)),
          level: Math.max(1, Number(h.level) || 1)
        });
      }
    }
    pending.sort(function (a, b) { return b.level - a.level; });
    return {
      total: party.length,
      evolved: evolved,
      pendingCount: pending.length,
      topPending: pending.length ? pending[0] : null
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R80SanctuaryEvoStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R80SanctuaryEvoStyle';
    st.textContent = [
      '#tabPrepHub{position:relative;}',
      '.dd-evo-tab-dot{position:absolute;top:2px;right:4px;min-width:14px;height:14px;padding:0 3px;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;font-size:9px;font-weight:900;line-height:14px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,0.5);pointer-events:none;}',
      '.dd-sanctuary-evo-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin:4px 8px 6px;padding:6px 10px;border-radius:10px;background:rgba(20,14,42,0.9);border:1px solid rgba(251,191,36,0.4);font-size:11px;line-height:1.3;color:#f3eeff;box-sizing:border-box;max-width:calc(100% - 16px);}',
      '.dd-sanctuary-evo-bar.is-hidden{display:none;}',
      '.dd-se-badge{display:inline-flex;align-items:center;padding:2px 6px;border-radius:6px;font-weight:800;white-space:nowrap;}',
      '.dd-se-badge.is-prog{background:rgba(251,191,36,0.18);color:#fde68a;border:1px solid rgba(251,191,36,0.45);}',
      '.dd-se-badge.is-done{background:rgba(52,211,153,0.18);color:#a7f3d0;border:1px solid rgba(52,211,153,0.45);}',
      '.dd-se-hint{color:#ddd6fe;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 140px;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderAdvisor(customSnap) {
    if (typeof document === 'undefined') return null;
    ensureStyle();
    var info = analyzeSquadEvo(customSnap);
    var en = isEn();

    var tab = document.getElementById('tabPrepHub');
    if (tab) {
      var dot = tab.querySelector('.dd-evo-tab-dot');
      if (info.pendingCount > 0) {
        if (!dot) {
          dot = document.createElement('span');
          dot.className = 'dd-evo-tab-dot';
          dot.setAttribute('aria-hidden', 'true');
          tab.appendChild(dot);
        }
        dot.textContent = String(info.pendingCount);
      } else if (dot) {
        dot.remove();
      }
    }

    var subnav = document.getElementById('hamletPrepSubnav');
    if (subnav && subnav.parentNode) {
      var bar = document.getElementById('ddSanctuaryEvoAdvisorBar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'ddSanctuaryEvoAdvisorBar';
        bar.className = 'dd-sanctuary-evo-bar';
        subnav.parentNode.insertBefore(bar, subnav.nextSibling);
      }
      bar.setAttribute('role', 'status');
      bar.setAttribute('aria-live', 'polite');
      bar.setAttribute('aria-label', en ? 'Squad sanctuary evolution progress advisor' : '出战小队圣殿进化进度建议');
      var hidden = subnav.classList.contains('hidden');
      bar.className = 'dd-sanctuary-evo-bar' + (hidden ? ' is-hidden' : '');
      if (!hidden) {
        var progCls = info.pendingCount === 0 && info.total > 0 ? 'is-done' : 'is-prog';
        var progTxt = en
          ? ('✨ Evo ' + info.evolved + '/' + info.total)
          : ('✨ 队伍进化 ' + info.evolved + '/' + info.total);
        var hintTxt = info.topPending
          ? (en
            ? ('Priority: ' + (info.topPending.nameEn || info.topPending.name) + ' (Lv.' + info.topPending.level + ')')
            : ('优先圣殿进化：' + info.topPending.name + '（Lv.' + info.topPending.level + '）'))
          : (en ? 'All squad heroes evolved!' : '当前小队全员已激活圣殿进化！');
        bar.innerHTML =
          '<span class="dd-se-badge ' + progCls + '">' + progTxt + '</span>' +
          '<span class="dd-se-hint">' + hintTxt + '</span>';
      }
    }
    return info;
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    renderAdvisor();
    if (typeof window !== 'undefined' && window.addEventListener && !global.__ddSanctuaryEvoLangBound) {
      global.__ddSanctuaryEvoLangBound = true;
      window.addEventListener('dd:lang-changed', function () { renderAdvisor(); });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r80_v1',
    hasHeroEvolution: hasHeroEvolution,
    analyzeSquadEvo: analyzeSquadEvo,
    renderAdvisor: renderAdvisor
  };
  global.DDSanctuaryEvoAdvisor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
