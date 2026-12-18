/* M5_R69: Interactive 4-Tab Codex Browser (Terms / Equipment Sets / Class Relics / Boss Compendium)
 * Upgrades #glossaryModal (#tabCodex / #btnGlossaryHamlet) with:
 *   - 4x 44px category tabs: Terms, Equipment Sets (all DD_SETS), Class Relics (15), Boss Compendium (all bosses)
 *   - Live keyword search (#ddCodexSearch) with instant result counter & clear button
 *   - 44px mobile touch controls (#btnCloseGlossary, tabs, search input)
 * Zero backdrop-filter, zero MutationObserver, defer-safe, 100% pure-function unit-testable.
 */
(function (root) {
  'use strict';

  var _activeTab = 'terms';
  var _query = '';
  var _cachedTerms = [];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normStr(s) {
    return String(s == null ? '' : s).toLowerCase().trim();
  }

  function collectCodexData(src) {
    var s = src || root || {};
    var regionMap = {};
    var regions = Array.isArray(s.DD_REGIONS) ? s.DD_REGIONS : [];
    for (var r = 0; r < regions.length; r++) {
      if (regions[r] && regions[r].id) {
        regionMap[regions[r].id] = regions[r].zh_name || regions[r].en_name || regions[r].id;
      }
    }

    var terms = Array.isArray(s.terms) ? s.terms.map(function (pair) {
      return {
        title: String((pair && pair[0]) || ''),
        desc: String((pair && pair[1]) || ''),
        tags: [],
      };
    }) : [];

    var enMode = Boolean(s.isEn || (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')));
    var rawSets = Array.isArray(s.DD_SETS) ? s.DD_SETS : [];
    var sets = rawSets.filter(Boolean).map(function (it) {
      var tags = [];
      if (enMode) {
        if (it.regionEn || it.region) tags.push(it.regionEn || String(it.region).replace(/_/g, ' '));
        else if (it.isClassSet) tags.push('Class Exclusive');
      } else {
        if (it.regionZh) tags.push(it.regionZh);
        else if (it.isClassSet) tags.push('职业专属');
      }
      if (it.elem) tags.push(String(it.elem).toUpperCase());
      return {
        id: it.id || '',
        title: enMode ? (it.en || it.zh || it.id || 'Set') : (it.zh || it.en || it.id || '套装'),
        desc: enMode ? (it.enDesc || it.descEn || it.desc || '') : (it.desc || ''),
        tags: tags,
      };
    });

    var relicObj = (s.DD_CLASS_RELIC_BY_HERO && typeof s.DD_CLASS_RELIC_BY_HERO === 'object') ? s.DD_CLASS_RELIC_BY_HERO : {};
    var relicKeys = Object.keys(relicObj);
    var relics = relicKeys.map(function (k) {
      var it = relicObj[k] || {};
      var pieces = [];
      if (it.amuletName) pieces.push((enMode ? 'Amulet: ' : '护符：') + (enMode ? (it.amuletNameEn || it.amuletName) : it.amuletName));
      if (it.sigName) pieces.push((enMode ? 'Signet: ' : '信物：') + (enMode ? (it.sigNameEn || it.sigName) : it.sigName));
      var desc = (pieces.length ? (pieces.join(' · ') + ' — ') : '') + (enMode ? (it.enDesc || it.descEn || it.desc || '2pc activates hero signature mechanic.') : (it.desc || '2件套激活英雄专属质变机制。'));
      var tags = [];
      if (enMode ? (it.heroEn || it.heroZh) : it.heroZh) tags.push(enMode ? (it.heroEn || it.heroZh) : it.heroZh);
      if (it.elem) tags.push(String(it.elem).toUpperCase());
      return {
        id: it.setId || k,
        title: enMode ? (it.en || it.zh || k) : (it.zh || k),
        desc: desc,
        tags: tags,
      };
    });

    var rawMonsters = Array.isArray(s.DD_MONSTERS) ? s.DD_MONSTERS : [];
    var bosses = rawMonsters.filter(function (m) {
      return m && (m.tier === 'boss' || m.isBoss || m.archetype === 'apex_boss');
    }).map(function (m) {
      var regName = enMode
        ? (m.regionEn || (m.region ? String(m.region).replace(/_/g, ' ') : ''))
        : (regionMap[m.region] || m.factionZh || m.region || '');
      var tags = [];
      if (regName) tags.push(regName);
      if (enMode ? (m.archetypeEn || m.archetype) : m.archetypeZh) tags.push(enMode ? (m.archetypeEn || m.archetype) : m.archetypeZh);
      if (m.actionsPerTurn && m.actionsPerTurn > 1) tags.push(m.actionsPerTurn + (enMode ? ' Act/T' : '动/回合'));
      var skNames = Array.isArray(m.skills)
        ? m.skills.slice(0, 3).map(function (sk) { return sk && (enMode ? (sk.en || sk.nameEn || sk.name || sk.id) : (sk.zh || sk.name || sk.id)); }).filter(Boolean)
        : [];
      var desc = enMode
        ? (skNames.length ? ('Signature Skills: ' + skNames.join(' / ')) : (m.factionEn || 'Regional Boss'))
        : ((m.en_name ? (m.en_name + ' · ') : '') + (skNames.length ? ('代表技能：' + skNames.join(' / ')) : (m.factionZh || '区域首领')));
      return {
        id: m.id || '',
        title: enMode ? (m.en_name || m.zh_name || m.id || 'Boss') : (m.zh_name || m.en_name || m.id || 'Boss'),
        desc: desc,
        tags: tags,
      };
    });

    return {
      terms: terms,
      sets: sets,
      relics: relics,
      bosses: bosses,
    };
  }

  function filterCodexItems(items, query, limit) {
    var arr = Array.isArray(items) ? items : [];
    var q = normStr(query);
    var matched = !q ? arr : arr.filter(function (it) {
      var hay = normStr(it.title + ' ' + it.desc + ' ' + (Array.isArray(it.tags) ? it.tags.join(' ') : ''));
      return hay.indexOf(q) !== -1;
    });
    var cap = (typeof limit === 'number' && limit > 0) ? limit : matched.length;
    return {
      total: arr.length,
      matchedCount: matched.length,
      items: matched.slice(0, cap),
      truncated: matched.length > cap,
    };
  }

  function buildCodexListHtml(filtered, lang) {
    var en = lang === 'en';
    if (!filtered.items.length) {
      return '<div class="dd-cdx-empty">' + (en ? 'No matching entries found.' : '未检索到匹配词条，请尝试更短的关键词。') + '</div>';
    }
    var rows = filtered.items.map(function (it) {
      var tagsHtml = (it.tags && it.tags.length)
        ? ('<div class="dd-cdx-tags">' + it.tags.map(function (t) { return '<span class="dd-cdx-tag">' + escHtml(t) + '</span>'; }).join('') + '</div>')
        : '';
      return (
        '<div class="term-item dd-cdx-card">' +
          '<div class="dd-cdx-card-head"><b>' + escHtml(it.title) + '</b>' + tagsHtml + '</div>' +
          '<div class="dd-cdx-desc">' + escHtml(it.desc) + '</div>' +
        '</div>'
      );
    }).join('');
    if (filtered.truncated) {
      rows += '<div class="dd-cdx-more">' +
        (en
          ? ('Showing ' + filtered.items.length + ' of ' + filtered.matchedCount + ' — type in search to narrow down.')
          : ('当前展示前 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项，输入关键词可精准筛选。')) +
      '</div>';
    }
    return rows;
  }

  function buildCodexShellHtml(data, activeTab, query, lang) {
    var en = lang === 'en';
    var tabs = [
      { id: 'terms', label: (en ? '📚 Terms' : '📚 术语') + ' (' + data.terms.length + ')' },
      { id: 'sets', label: (en ? '🛡️ Sets' : '🛡️ 套装') + ' (' + data.sets.length + ')' },
      { id: 'relics', label: (en ? '👑 Relics' : '👑 圣物') + ' (' + data.relics.length + ')' },
      { id: 'bosses', label: (en ? '👹 Bosses' : '👹 首领') + ' (' + data.bosses.length + ')' },
    ];
    var list = data[activeTab] || data.terms || [];
    var limit = (activeTab === 'bosses' && !normStr(query)) ? 30 : 80;
    var filtered = filterCodexItems(list, query, limit);
    var countTxt = en
      ? ('Showing ' + filtered.items.length + ' / ' + filtered.matchedCount)
      : ('显示 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项');

    return (
      '<div id="ddCodexBrowser" class="dd-cdx-wrap">' +
        '<div class="dd-cdx-tabs" role="tablist">' +
          tabs.map(function (t) {
            var active = t.id === activeTab ? ' active' : '';
            return '<button type="button" class="dd-cdx-tab' + active + '" data-cdx-tab="' + t.id + '">' + escHtml(t.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="dd-cdx-search-row">' +
          '<input id="ddCodexSearch" class="dd-cdx-input" type="search" value="' + escHtml(query) + '" placeholder="' + (en ? 'Search terms, sets, relics, bosses...' : '搜索术语、套装名、圣物或首领...') + '">' +
          '<span id="ddCodexCount" class="dd-cdx-count">' + countTxt + '</span>' +
        '</div>' +
        '<div id="ddCodexList" class="dd-cdx-list">' + buildCodexListHtml(filtered, lang) + '</div>' +
      '</div>'
    );
  }

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ddCodexBrowserStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddCodexBrowserStyles';
    st.textContent = [
      '#btnCloseGlossary{min-height:44px !important;min-width:44px !important;}',
      '.dd-cdx-wrap{display:flex;flex-direction:column;gap:8px;}',
      '.dd-cdx-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
      '@media(min-width:600px){.dd-cdx-tabs{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '.dd-cdx-tab{min-height:44px;padding:6px 8px;border-radius:10px;border:1px solid rgba(154,132,190,0.45);background:rgba(34,26,58,0.92);color:#e4daf8;font-size:12px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center;}',
      '.dd-cdx-tab.active{background:linear-gradient(180deg,#d99a2b,#a86d14);border-color:rgba(255,224,130,0.85);color:#1a0f04;}',
      '.dd-cdx-search-row{display:flex;gap:6px;align-items:center;}',
      '.dd-cdx-input{flex:1;min-width:0;min-height:44px;padding:8px 11px;border-radius:10px;border:1px solid rgba(154,132,190,0.52);background:rgba(18,14,32,0.95);color:#f5f0ff;font-size:13px;font-weight:700;outline:none;}',
      '.dd-cdx-input:focus{border-color:#f5c556;}',
      '.dd-cdx-count{flex-shrink:0;padding:4px 8px;border-radius:999px;background:rgba(44,36,70,0.9);border:1px solid rgba(154,132,190,0.4);color:#d7cee9;font-size:11px;font-weight:800;}',
      '.dd-cdx-list{display:flex;flex-direction:column;gap:7px;}',
      '.dd-cdx-card{padding:9px 10px !important;border-radius:10px;background:rgba(24,18,44,0.92);border:1px solid rgba(146,126,184,0.38);}',
      '.dd-cdx-card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px;margin-bottom:4px;}',
      '.dd-cdx-tags{display:flex;flex-wrap:wrap;gap:4px;}',
      '.dd-cdx-tag{padding:1px 6px;border-radius:999px;background:rgba(66,50,104,0.92);border:1px solid rgba(176,154,218,0.48);color:#ffe89c;font-size:10.5px;font-weight:800;}',
      '.dd-cdx-desc{font-size:12px;line-height:1.45;color:#dfd6f5;}',
      '.dd-cdx-empty,.dd-cdx-more{padding:10px;border-radius:10px;text-align:center;font-size:12px;font-weight:700;color:#c7bee6;background:rgba(28,22,48,0.85);}',
    ].join('');
    document.head.appendChild(st);
  }

  function extractExistingTermsFromDom(bodyEl) {
    if (!bodyEl) return [];
    var nodes = bodyEl.querySelectorAll('.term-item');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var b = nodes[i].querySelector('b');
      var d = nodes[i].querySelector('div');
      if (b) {
        out.push([b.textContent || '', d ? (d.textContent || '') : '']);
      }
    }
    return out;
  }

  function mountCodex(termsPairs, lang) {
    if (typeof document === 'undefined') return null;
    var bodyEl = document.getElementById('glossaryBody');
    if (!bodyEl) return null;
    injectStyles();

    if (Array.isArray(termsPairs) && termsPairs.length > 0) {
      _cachedTerms = termsPairs.slice();
    } else if (_cachedTerms.length === 0 && !bodyEl.querySelector('#ddCodexBrowser')) {
      _cachedTerms = extractExistingTermsFromDom(bodyEl);
    }

    var resolvedLang = lang === 'en' ? 'en' : 'zh';
    var data = collectCodexData({
      terms: _cachedTerms,
      DD_SETS: root.DD_SETS,
      DD_CLASS_RELIC_BY_HERO: root.DD_CLASS_RELIC_BY_HERO,
      DD_MONSTERS: root.DD_MONSTERS,
      DD_REGIONS: root.DD_REGIONS,
    });

    bodyEl.innerHTML = buildCodexShellHtml(data, _activeTab, _query, resolvedLang);

    function rerenderListOnly() {
      var listEl = document.getElementById('ddCodexList');
      var cntEl = document.getElementById('ddCodexCount');
      if (!listEl) return;
      var list = data[_activeTab] || data.terms || [];
      var limit = (_activeTab === 'bosses' && !normStr(_query)) ? 30 : 80;
      var filtered = filterCodexItems(list, _query, limit);
      listEl.innerHTML = buildCodexListHtml(filtered, resolvedLang);
      if (cntEl) {
        cntEl.textContent = resolvedLang === 'en'
          ? ('Showing ' + filtered.items.length + ' / ' + filtered.matchedCount)
          : ('显示 ' + filtered.items.length + ' / ' + filtered.matchedCount + ' 项');
      }
    }

    var tabBtns = bodyEl.querySelectorAll('[data-cdx-tab]');
    for (var i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.onclick = function () {
          _activeTab = btn.getAttribute('data-cdx-tab') || 'terms';
          for (var j = 0; j < tabBtns.length; j++) {
            tabBtns[j].classList.toggle('active', tabBtns[j] === btn);
          }
          rerenderListOnly();
        };
      })(tabBtns[i]);
    }

    var modalEl = document.getElementById('glossaryModal');
    var outerInp = modalEl ? modalEl.querySelector('input:not(#ddCodexSearch)') : null;
    var innerRow = bodyEl.querySelector('.dd-cdx-search-row');
    var inp = document.getElementById('ddCodexSearch');
    if (outerInp && innerRow) {
      // Reuse the single outer glossary search bar to avoid duplicate search boxes on mobile
      if (inp) inp.style.display = 'none';
      innerRow.style.justifyContent = 'flex-end';
      _query = outerInp.value || '';
      rerenderListOnly();
      if (!outerInp._ddCdxBound) {
        outerInp._ddCdxBound = true;
        outerInp.addEventListener('input', function () {
          _query = outerInp.value || '';
          rerenderListOnly();
        });
        var clearBtn = outerInp.parentNode ? outerInp.parentNode.querySelector('button') : null;
        if (clearBtn) {
          clearBtn.addEventListener('click', function () {
            setTimeout(function () {
              _query = outerInp.value || '';
              rerenderListOnly();
            }, 0);
          });
        }
      }
    } else if (inp) {
      inp.oninput = function () {
        _query = inp.value || '';
        rerenderListOnly();
      };
    }

    return data;
  }

  var api = {
    collectCodexData: collectCodexData,
    filterCodexItems: filterCodexItems,
    buildCodexListHtml: buildCodexListHtml,
    buildCodexShellHtml: buildCodexShellHtml,
    mountCodex: mountCodex,
  };

  root.DDCodexBrowser = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  // Defer-safe self-bootstrap when loaded after applyLanguageUI()
  if (typeof document !== 'undefined') {
    var boot = function () {
      var bodyEl = document.getElementById('glossaryBody');
      if (bodyEl && !bodyEl.querySelector('#ddCodexBrowser')) {
        mountCodex(null, 'zh');
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      setTimeout(boot, 0);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
