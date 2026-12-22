/* M5_R45: Combat Speed Persistence & Combat Log Category Filter Bar */
(function (global) {
  'use strict';

  const LS_SPEED_KEY = 'dd_combat_speed_pref_v1';
  const LS_LOG_FILTER_KEY = 'dd_log_filter_pref_v1';
  const VALID_SPEEDS = [1, 2, 4];
  const LOG_CATS = [
    { id: 'all', labelZh: '全部', labelEn: 'All' },
    { id: 'damage', labelZh: '⚔️ 伤害', labelEn: '⚔️ Dmg' },
    { id: 'reaction', labelZh: '⚡ 反应', labelEn: '⚡ React' },
    { id: 'boss', labelZh: '👑 首领', labelEn: '👑 Boss' },
  ];
  function _isEn() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (global && global.localStorage) {
        const saved = global.localStorage.getItem('overload_dd_lang_v1') || global.localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }


  let _mem = Object.create(null);
  let _activeCat = 'all';

  function safeGet(k) {
    try { if (global.localStorage) return global.localStorage.getItem(k); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return _mem[k] || null;
  }

  function safeSet(k, v) {
    _mem[k] = String(v);
    try { if (global.localStorage) global.localStorage.setItem(k, String(v)); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function loadSavedSpeed() {
    const raw = Number(safeGet(LS_SPEED_KEY));
    return VALID_SPEEDS.includes(raw) ? raw : 1;
  }

  function saveSpeed(mult) {
    const v = VALID_SPEEDS.includes(Number(mult)) ? Number(mult) : 1;
    safeSet(LS_SPEED_KEY, v);
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--anim-speed', String(v));
    }
    return v;
  }

  function loadSavedFilter() {
    const raw = safeGet(LS_LOG_FILTER_KEY);
    if (LOG_CATS.some(function (c) { return c.id === raw; })) {
      _activeCat = raw;
    }
    return _activeCat;
  }

  function setActiveFilter(catId) {
    if (!LOG_CATS.some(function (c) { return c.id === catId; })) catId = 'all';
    _activeCat = catId;
    safeSet(LS_LOG_FILTER_KEY, catId);
    return _activeCat;
  }

  function classifyLogLine(text) {
    const s = String(text || '');
    return {
      damage: /造成|暴击|CRIT|灼烧|流血|枯萎|伤|击杀|阵亡|dmg|Burn|Bleed|Blight/i.test(s),
      reaction: /反应|过载|感电|冻结|蒸发|融化|绽放|超导|扩散|结晶|Reaction|Overload|Melt|Vaporize/i.test(s),
      boss: /首领|Boss|阶段|立场|荣耀|深渊|冠军|暗黑|Phase|Stance/i.test(s),
    };
  }

  function matchesCategory(text, catId) {
    if (!catId || catId === 'all') return true;
    const tags = classifyLogLine(text);
    return Boolean(tags[catId]);
  }

  function enhanceLogPane(logEl) {
    if (typeof document === 'undefined') return null;
    logEl = logEl || document.getElementById('cPaneLog');
    if (!logEl) return null;

    loadSavedFilter();
    const rows = Array.from(logEl.children).filter(function (el) {
      return el.id !== 'ddLogFilterBar';
    });

    const counts = { all: rows.length, damage: 0, reaction: 0, boss: 0 };
    rows.forEach(function (row) {
      const txt = row.textContent || '';
      const tags = classifyLogLine(txt);
      if (tags.damage) counts.damage += 1;
      if (tags.reaction) counts.reaction += 1;
      if (tags.boss) counts.boss += 1;
      const show = matchesCategory(txt, _activeCat);
      row.style.display = show ? '' : 'none';
    });

    const host = logEl.parentElement;
    let bar = document.getElementById('ddLogFilterBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ddLogFilterBar';
    }
    bar.className = 'dd-log-filter-bar' + (logEl.classList.contains('hidden') ? ' hidden' : '');
    bar.removeAttribute('style');
    if (host && (bar.parentElement !== host || bar.nextElementSibling !== logEl)) {
      host.insertBefore(bar, logEl);
    }

    bar.innerHTML = LOG_CATS.map(function (c) {
      const active = _activeCat === c.id;
      return (
        '<button type="button" class="q-btn dd-log-cat-btn ' + (active ? 'q-btn-gold' : '') + '" data-log-cat="' + c.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        (_isEn() ? c.labelEn : c.labelZh) + ' (' + counts[c.id] + ')</button>'
      );
    }).join('');

    bar.querySelectorAll('[data-log-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.58 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        setActiveFilter(btn.getAttribute('data-log-cat'));
        enhanceLogPane(logEl);
      });
    });

    return { activeCat: _activeCat, counts: counts };
  }

  function syncSpeedOnBoot() {
    if (typeof document === 'undefined') return;
    const saved = loadSavedSpeed();
    if (saved > 1) {
      document.documentElement.style.setProperty('--anim-speed', String(saved));
      const sb = document.getElementById('btnSpeedToggle');
      if (sb) {
        sb.textContent = '⏩ ' + saved + '×';
        sb.classList.add('active');
        sb.setAttribute('aria-pressed', 'true');
        sb.dataset.speed = String(saved);
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', syncSpeedOnBoot, { once: true });
    } else {
      syncSpeedOnBoot();
    }
    if (global.DDEvents && typeof global.DDEvents.on === 'function') {
      global.DDEvents.on('log:add', function () {
        var lg = document.getElementById('cPaneLog');
        if (lg && !lg.classList.contains('hidden')) enhanceLogPane(lg);
      });
      global.DDEvents.on('sanctuary:lang_change', function () {
        var lg = document.getElementById('cPaneLog');
        if (lg && !lg.classList.contains('hidden')) enhanceLogPane(lg);
      });
    }
    document.addEventListener('click', function (ev) {
      var t = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangStage, #btnLangHamlet, #btnLangEquip') : null;
      if (!t) return;
      setTimeout(function () {
        var lg = document.getElementById('cPaneLog');
        if (lg && !lg.classList.contains('hidden')) enhanceLogPane(lg);
      }, 30);
    }, true);
  }

  const api = {
    VALID_SPEEDS: VALID_SPEEDS,
    LOG_CATS: LOG_CATS,
    loadSavedSpeed: loadSavedSpeed,
    saveSpeed: saveSpeed,
    loadSavedFilter: loadSavedFilter,
    setActiveFilter: setActiveFilter,
    classifyLogLine: classifyLogLine,
    matchesCategory: matchesCategory,
    enhanceLogPane: enhanceLogPane,
  };

  global.DDCombatUxSpeedLog = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
