/**
 * Overload: Chibi-Dungeon — M5_R56 Codex Quick Search & Multi-Tab Filter Bar
 * Mounts #ddCodexSearchBar inside #glossaryModal to filter Combat Glossary terms,
 * 48 Elemental Reactions, and M5 Tactics / 7 Apex Boss subrules in real time.
 * Zero MutationObserver, zero backdrop-filter, >=44px mobile touch targets.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddCodexQuickSearchStyles';
  var BAR_ID = 'ddCodexSearchBar';
  var INPUT_ID = 'ddCodexSearchInput';
  var CLEAR_ID = 'btnCodexSearchClear';
  var COUNT_ID = 'ddCodexSearchCount';
  var EMPTY_ID = 'ddCodexSearchEmpty';

  var _state = {
    query: '',
    lastStats: { tab: 'glossary', visible: 0, total: 0, query: '' }
  };

  function isEnglish() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined') {
        if (document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
        var bh = document.getElementById('btnLangHamlet');
        if (bh && /中文/.test(bh.textContent || '')) return true;
        var bs = document.getElementById('btnLangStage');
        if (bs && /中/.test(bs.textContent || '')) return true;
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function tokenizeQuery(query) {
    var raw = String(query == null ? '' : query).trim().toLowerCase();
    if (!raw) return [];
    return raw.split(/\s+/).filter(Boolean);
  }

  function filterTextMatch(text, query) {
    var tokens = tokenizeQuery(query);
    if (!tokens.length) return true;
    var hay = String(text == null ? '' : text).toLowerCase();
    for (var i = 0; i < tokens.length; i++) {
      if (hay.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + BAR_ID + '{display:flex;flex-direction:column;gap:6px;padding:8px 14px;background:rgba(15,23,42,0.92);border-bottom:1px solid rgba(250,204,21,0.22);box-sizing:border-box;max-width:100%;}',
      '.dd-codex-search-row{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;}',
      '#' + INPUT_ID + '{flex:1 1 160px;min-width:0;min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid rgba(250,204,21,0.38);background:rgba(9,13,24,0.94);color:#f8fafc;font-size:13px;line-height:1.3;box-sizing:border-box;outline:none;}',
      '#' + INPUT_ID + ':focus{border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,0.22);}',
      '#' + INPUT_ID + '::placeholder{color:#94a3b8;}',
      '#' + CLEAR_ID + '{flex:0 0 auto;min-height:44px;min-width:68px;padding:0 12px;border-radius:10px;border:1px solid rgba(248,113,113,0.45);background:rgba(127,29,29,0.55);color:#fecaca;font-size:12.5px;font-weight:700;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '#' + CLEAR_ID + ':hover{background:rgba(153,27,27,0.78);color:#fff;}',
      '#' + CLEAR_ID + '[data-empty="1"]{opacity:0.55;}',
      '.dd-codex-search-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;color:#cbd5e1;}',
      '#' + COUNT_ID + '{color:#fde68a;font-weight:700;}',
      '#' + EMPTY_ID + '{display:none;padding:8px 10px;border-radius:8px;background:rgba(127,29,29,0.28);border:1px dashed rgba(248,113,113,0.48);color:#fecaca;font-size:12px;line-height:1.4;}',
      '#' + EMPTY_ID + '.visible{display:block;}'
    ].join('');
    document.head.appendChild(st);
  }

  function getActiveTab() {
    if (typeof document === 'undefined') return 'glossary';
    var activeBtn = document.querySelector('#ddGlossaryTabs .dd-glossary-tab.active');
    if (activeBtn && activeBtn.getAttribute) {
      var t = activeBtn.getAttribute('data-glossary-tab');
      if (t) return t;
    }
    var panel = document.getElementById('ddRxCodexPanel');
    if (panel && panel.classList && panel.classList.contains('active')) {
      return panel.querySelector('.dd-rx-card') ? 'reactions' : 'm5_mechs';
    }
    return 'glossary';
  }

  function getTargetCards(tab) {
    if (typeof document === 'undefined') return [];
    var nodeList = null;
    if (tab === 'reactions') {
      nodeList = document.querySelectorAll('#ddRxCodexPanel .dd-rx-card');
    } else if (tab === 'm5_mechs') {
      nodeList = document.querySelectorAll('#ddRxCodexPanel .dd-m5-codex-card');
    } else {
      nodeList = document.querySelectorAll('#glossaryBody .term-item');
    }
    return nodeList ? Array.prototype.slice.call(nodeList) : [];
  }

  function updateCopyLabels() {
    if (typeof document === 'undefined') return;
    var en = isEnglish();
    var input = document.getElementById(INPUT_ID);
    var clearBtn = document.getElementById(CLEAR_ID);
    if (input) {
      input.setAttribute('placeholder', en
        ? '🔍 Search terms, reactions, bosses...'
        : '🔍 搜索术语 / 反应 / 首领...');
      input.setAttribute('aria-label', en ? 'Search Codex entries' : '搜索图鉴条目');
    }
    if (clearBtn) {
      clearBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ' + (en ? 'Clear' : '清空');
    }
  }

  function mount() {
    if (typeof document === 'undefined') return false;
    var modal = document.getElementById('glossaryModal');
    var body = document.getElementById('glossaryBody');
    if (!modal || !body || !body.parentNode) return false;
    injectStyles();
    var sheet = body.parentNode;
    var bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.setAttribute('role', 'search');

      var row = document.createElement('div');
      row.className = 'dd-codex-search-row';

      var input = document.createElement('input');
      input.id = INPUT_ID;
      input.type = 'search';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.value = _state.query;

      var clearBtn = document.createElement('button');
      clearBtn.id = CLEAR_ID;
      clearBtn.type = 'button';

      row.appendChild(input);
      row.appendChild(clearBtn);

      var meta = document.createElement('div');
      meta.className = 'dd-codex-search-meta';
      var countEl = document.createElement('span');
      countEl.id = COUNT_ID;
      meta.appendChild(countEl);

      var emptyEl = document.createElement('div');
      emptyEl.id = EMPTY_ID;

      bar.appendChild(row);
      bar.appendChild(meta);
      bar.appendChild(emptyEl);

      var tabs = document.getElementById('ddGlossaryTabs');
      if (tabs && tabs.parentNode === sheet && tabs.nextSibling) {
        sheet.insertBefore(bar, tabs.nextSibling);
      } else {
        sheet.insertBefore(bar, body);
      }

      input.addEventListener('input', function () {
        _state.query = input.value || '';
        applyFilter();
      });

      input.addEventListener('keydown', function (ev) {
        if (!ev || ev.key !== 'Escape') return;
        ev.preventDefault();
        ev.stopPropagation();
        if (input.value) {
          clearQuery();
        } else {
          input.blur();
          var gm = document.getElementById('glossaryModal');
          if (gm && !gm.classList.contains('hidden')) gm.classList.add('hidden');
        }
      });

      clearBtn.addEventListener('click', function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        clearQuery();
      });
    } else {
      // Ensure search bar stays right below #ddGlossaryTabs if tabs were mounted later
      var tabsNow = document.getElementById('ddGlossaryTabs');
      if (tabsNow && tabsNow.parentNode === sheet && bar.previousSibling !== tabsNow) {
        sheet.insertBefore(bar, tabsNow.nextSibling);
      }
    }
    updateCopyLabels();
    if (body.children && body.children.length > 0) applyFilter();
    return true;
  }

  function applyFilter() {
    if (typeof document === 'undefined') return _state.lastStats;
    var en = isEnglish();
    var tab = getActiveTab();
    var cards = getTargetCards(tab);
    var q = String(_state.query || '').trim();
    var visible = 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var hit = !q || filterTextMatch(card.textContent || '', q);
      card.style.display = hit ? '' : 'none';
      if (hit) visible++;
    }
    var stats = { tab: tab, visible: visible, total: cards.length, query: q };
    _state.lastStats = stats;

    var countEl = document.getElementById(COUNT_ID);
    var emptyEl = document.getElementById(EMPTY_ID);
    var clearBtn = document.getElementById(CLEAR_ID);
    var tabLabel = tab === 'reactions'
      ? (en ? 'Elemental Reactions' : '元素反应')
      : (tab === 'm5_mechs'
        ? (en ? 'Tactics & Apex Bosses' : '战术原语与关底首领')
        : (en ? 'Combat Glossary' : '基础术语'));

    if (countEl) {
      if (q) {
        countEl.textContent = en
          ? (tabLabel + ': ' + visible + ' / ' + cards.length + ' matches')
          : (tabLabel + '：匹配 ' + visible + ' / ' + cards.length + ' 项');
      } else {
        countEl.textContent = en
          ? (tabLabel + ': ' + cards.length + ' entries')
          : (tabLabel + '：共 ' + cards.length + ' 项');
      }
    }
    if (clearBtn) {
      clearBtn.setAttribute('data-empty', q ? '0' : '1');
    }
    if (emptyEl) {
      if (q && cards.length > 0 && visible === 0) {
        emptyEl.textContent = en
          ? ('No matches for "' + q + '" in ' + tabLabel + '. Try clearing the filter or switching tabs above.')
          : ('当前「' + tabLabel + '」未找到包含「' + q + '」的条目，可点「清空」或切换上方其他图鉴标签继续查找。');
        emptyEl.classList.add('visible');
      } else {
        emptyEl.textContent = '';
        emptyEl.classList.remove('visible');
      }
    }
    return stats;
  }

  function setQuery(q) {
    _state.query = String(q == null ? '' : q);
    if (typeof document !== 'undefined') {
      var input = document.getElementById(INPUT_ID);
      if (input && input.value !== _state.query) input.value = _state.query;
    }
    return applyFilter();
  }

  function clearQuery() {
    return setQuery('');
  }

  function getQuery() {
    return _state.query;
  }

  function getStats() {
    return Object.assign({}, _state.lastStats);
  }

  function sync() {
    if (!mount()) return _state.lastStats;
    return applyFilter();
  }

  function initBindings() {
    if (typeof document === 'undefined') return;
    if (global.DDEvents && typeof global.DDEvents.on === 'function') {
      global.DDEvents.on('sanctuary:lang_change', function () { sync(); });
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('dd:lang-changed', function () { sync(); });
    }
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest
        ? ev.target.closest('#btnGlossaryHamlet, #btnGlossaryStage, #btnGlossaryDungeon, #tabCodex, .dd-glossary-tab, [data-codex-tab]')
        : null;
      if (t) {
        setTimeout(sync, 40);
        setTimeout(sync, 180);
      }
    }, true);
    document.addEventListener('keydown', function (ev) {
      if (!ev || ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key !== '/' || ev.shiftKey) return;
      var gm = document.getElementById('glossaryModal');
      if (!gm || gm.classList.contains('hidden')) return;
      var tgt = ev.target;
      var tag = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tgt && tgt.isContentEditable)) return;
      var inp = document.getElementById(INPUT_ID);
      if (inp && inp.offsetParent !== null) {
        ev.preventDefault();
        inp.focus();
        if (typeof inp.select === 'function') inp.select();
      }
    });
    var runInit = function () {
      sync();
      setTimeout(sync, 150);
      setTimeout(sync, 450);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', runInit, { once: true });
    } else {
      runInit();
    }
  }

  global.DDCodexQuickSearch = {
    version: 'm5_r56',
    tokenizeQuery: tokenizeQuery,
    filterTextMatch: filterTextMatch,
    mount: mount,
    sync: sync,
    applyFilter: applyFilter,
    setQuery: setQuery,
    clearQuery: clearQuery,
    getQuery: getQuery,
    getStats: getStats
  };

  initBindings();
})(typeof window !== 'undefined' ? window : globalThis);
