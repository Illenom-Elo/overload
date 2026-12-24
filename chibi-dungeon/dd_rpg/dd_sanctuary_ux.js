/* Overload Chibi-Dungeon — M11/W3-2 6 Zero-Flicker Sanctuary Themes, Bilingual Parity & Accessible <=2-Tap Mobile UX
 * External zero-line mount for index.html. Zero backdrop-filter. Zero blocking modals.
 * - 6 Sanctuary Themes applied synchronously via CSS variables (0 flicker, localStorage persisted)
 * - Compact 1-tap theme switcher pill bar (<=2 taps, >=44px touch targets, safe-area thumb-zone)
 * - Full ZH/EN live toggle parity + keyboard focus-visible/Escape/ARIA accessibility
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_SANCTUARY_UX_LOADED__) return;
  window.__DD_SANCTUARY_UX_LOADED__ = true;

  var THEME_KEY = 'overload_dd_sanctuary_theme_v1';
  var SAVE_KEY = 'overload_dd_rpg_save_v1';

  var SANCTUARY_THEMES = [
    { id: 'crypt',     zh: '暗黑墓穴', en: 'Crypt',     icon: '🕯️', bg: '#0f0c1d', card: '#1a152e', gold: '#facc15', accent: '#a78bfa' },
    { id: 'cathedral', zh: '绯红圣堂', en: 'Cathedral', icon: '🩸', bg: '#190b14', card: '#291220', gold: '#fda4af', accent: '#f43f5e' },
    { id: 'astral',    zh: '星穹秘殿', en: 'Astral',    icon: '✨', bg: '#091124', card: '#111d3a', gold: '#7dd3fc', accent: '#38bdf8' },
    { id: 'weald',     zh: '幽翠密林', en: 'Weald',     icon: '🌿', bg: '#0b1914', card: '#132820', gold: '#86efac', accent: '#22c55e' },
    { id: 'cove',      zh: '深渊海窟', en: 'Cove',      icon: '🌊', bg: '#081822', card: '#102736', gold: '#67e8f9', accent: '#06b6d4' },
    { id: 'sunspire',  zh: '辉金日塔', en: 'Sunspire',  icon: '☀️', bg: '#1b1409', card: '#2b200f', gold: '#fde047', accent: '#f59e0b' }
  ];

  function getSavedThemeId() {
    try {
      var id = localStorage.getItem(THEME_KEY);
      for (var i = 0; i < SANCTUARY_THEMES.length; i++) {
        if (SANCTUARY_THEMES[i].id === id) return id;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return 'crypt';
  }

  function applyTheme(themeId) {
    var chosen = SANCTUARY_THEMES[0];
    for (var i = 0; i < SANCTUARY_THEMES.length; i++) {
      if (SANCTUARY_THEMES[i].id === themeId) {
        chosen = SANCTUARY_THEMES[i];
        break;
      }
    }
    try {
      var root = document.documentElement;
      if (root && root.style) {
        root.setAttribute('data-sanctuary-theme', chosen.id);
        root.style.setProperty('--dd-sanctuary-bg', chosen.bg);
        root.style.setProperty('--dd-sanctuary-card', chosen.card);
        root.style.setProperty('--dd-sanctuary-gold', chosen.gold);
        root.style.setProperty('--dd-sanctuary-accent', chosen.accent);
      }
      localStorage.setItem(THEME_KEY, chosen.id);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return chosen;
  }

  // Apply synchronously before paint to guarantee 0 flicker
  var currentTheme = applyTheme(getSavedThemeId());

  function isEnglish() {
    try {
      if (typeof localStorage !== 'undefined') {
        var _lsLang = localStorage.getItem('overload_dd_lang') || localStorage.getItem('dd_lang');
        if (_lsLang === 'en') return true;
        if (_lsLang === 'zh') return false;
      }
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en') return true;
      if (global && global.G && typeof global.G.lang === 'string') {
        return global.G.lang === 'en';
      }
      var ids = ['btnLangHamlet', 'btnLangEquip', 'btnLangStage'];
      for (var i = 0; i < ids.length; i++) {
        var btn = document.getElementById(ids[i]);
        if (btn && btn.textContent) {
          if (/(中文|中\s*$)/.test(btn.textContent.trim())) return true;
          if (/EN\s*$/i.test(btn.textContent.trim())) return false;
        }
      }
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.lang === 'string') return parsed.lang === 'en';
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function injectStyles() {
    if (document.getElementById('ddSanctuaryUxStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddSanctuaryUxStyle';
    style.textContent =
      'html[data-sanctuary-theme]:not([data-sanctuary-theme="crypt"]) body{background-color:var(--dd-sanctuary-bg)!important;}' +
      'html[data-sanctuary-theme]:not([data-sanctuary-theme="crypt"]) .facility-card,' +
      'html[data-sanctuary-theme]:not([data-sanctuary-theme="crypt"]) .q-card{background-color:var(--dd-sanctuary-card)!important;border-color:color-mix(in srgb,var(--dd-sanctuary-accent) 42%,transparent)!important;}' +
      '#ddThemeDock{position:relative;z-index:8896;display:inline-flex;align-items:center;gap:4px;}' +
      '#ddThemeToggle{min-width:40px;min-height:36px;padding:0 11px;border-radius:999px;border:1px solid var(--dd-sanctuary-accent,#a78bfa);' +
      'background:#171327;color:var(--dd-sanctuary-gold,#fde047);font:700 12px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;}' +
      '#ddThemeTray{display:none;position:static;flex-wrap:wrap;gap:4px;padding:6px;margin-top:4px;border-radius:10px;background:#141024;border:1px solid rgba(255,255,255,0.22);width:100%;box-sizing:border-box;}' +
      '.dd-set-preview-card{margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(20,15,38,0.86);border:1px solid rgba(253,224,71,0.34);font-size:11.5px;line-height:1.45;color:#e9e2ff;}' +
      '.dd-set-preview-head{display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:800;color:#fde68a;margin-bottom:4px;}' +
      '.dd-set-tier-row{padding:2px 0;color:#d6cef2;}.dd-set-tier-row.active{color:#86efac;font-weight:700;}.dd-set-tier-row.dim{color:#8f85b0;opacity:0.8;}' +
      '#ddPaperdollSetStrip{margin:8px 0 6px;display:flex;flex-direction:column;gap:6px;}' +
      '#btnStageToolsMore{display:none;}' +
      '@media (max-width:600px){.hamlet-header{padding:5px 8px !important;gap:4px !important;}.hamlet-header .brand-title,.hamlet-header h1,#txtAppTitle{font-size:14px !important;line-height:1.2 !important;}.hamlet-header .res-pill{padding:2px 7px !important;font-size:11px !important;}.hamlet-header .q-btn:not(#btnHamletToolsMenu){min-height:32px !important;padding:4px 8px !important;font-size:11px !important;}.hamlet-footer{padding:6px 8px max(6px,env(safe-area-inset-bottom)) !important;gap:5px !important;}.party-dock{gap:4px !important;}.dock-slot{padding:4px !important;min-height:0 !important;}.recruit-card,.roster-card{padding:8px 10px !important;gap:6px !important;}.stage-topbar{padding:4px 6px !important;gap:4px !important;flex-wrap:wrap !important;}.stage-tools{gap:4px !important;flex-wrap:wrap !important;}.stage-tools .q-btn{min-height:32px !important;padding:4px 7px !important;font-size:11px !important;}#btnStageToolsMore{display:inline-flex !important;align-items:center;justify-content:center;}.stage-tools:not(.dd-tools-expanded) #btnGlossaryStage,.stage-tools:not(.dd-tools-expanded) #btnLangStage,.stage-tools:not(.dd-tools-expanded) #btnDungeonEquip{display:none !important;}}' +
      '#ddThemeTray.open{display:flex;}' +
      '.dd-theme-chip{min-width:44px;min-height:44px;padding:0 10px;border-radius:9px;border:1px solid rgba(255,255,255,0.15);background:#221c38;color:#eee8ff;font:700 11.5px/1 system-ui,sans-serif;cursor:pointer;}' +
      '.dd-theme-chip.active{border-color:#fde047;background:#332854;color:#fde047;}' +
      '#ddThemeToggle:focus-visible,.dd-theme-chip:focus-visible,.dd-supply-preset-btn:focus-visible,.dd-party-btn:focus-visible,.dd-party-save-btn:focus-visible{outline:2px solid #fde047;outline-offset:2px;}' +
      '.dd-supply-preset-bar,.dd-party-preset-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0;padding:7px 10px;background:rgba(15,12,29,0.75);border:1px solid rgba(167,139,250,0.28);border-radius:10px;box-sizing:border-box;max-width:100%;}' +
      '.dd-supply-preset-btn,.dd-party-btn{min-height:38px;padding:5px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.16);background:rgba(30,24,52,0.9);color:#e2dcf7;font-size:11.5px;font-weight:700;cursor:pointer;transition:transform .12s,border-color .12s;}' +
      '.dd-supply-preset-btn.active,.dd-party-btn.has-data{border-color:var(--gold,#facc15);background:rgba(250,204,21,0.16);color:#fef08a;}' +
      '.dd-supply-preset-hint{font-size:11px;color:#c7bee6;margin-left:4px;}.dd-party-slot-wrap{display:inline-flex;align-items:center;gap:3px;}' +
      '.dd-party-save-btn{min-height:38px;min-width:38px;padding:5px 8px;border-radius:8px;border:1px solid rgba(125,211,252,0.35);background:rgba(14,32,56,0.88);color:#7dd3fc;font-size:11.5px;cursor:pointer;}' +
      '.dd-party-msg{font-size:11px;color:#86efac;margin-left:4px;}' +
      'button:disabled,.q-btn:disabled,.dd-supply-preset-btn:disabled,.dd-party-btn:disabled{opacity:.86;filter:grayscale(.18);cursor:not-allowed;}' +
      '#ddGuildGlobalGuide{margin:0 0 10px;padding:8px 12px;border-radius:10px;background:rgba(46,31,18,0.72);border:1px solid rgba(250,204,21,0.34);color:#fde68a;font-size:12px;line-height:1.5;}' +
      '#ddGuildGlobalGuide summary{cursor:pointer;font-weight:800;list-style:none;}' +
      '#ddGuildGlobalGuide[open] summary{margin-bottom:6px;}' +
      '.guild-evo-card .facility-head{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px 10px!important;}' +
      '.guild-evo-card .facility-head>div{flex:1 1 165px!important;min-width:155px!important;word-break:keep-all!important;overflow-wrap:break-word!important;}' +
      '.guild-evo-card .facility-head>button{flex:0 0 auto!important;white-space:nowrap!important;margin-left:auto!important;}' +
      'details.guild-kit-diff{margin-top:4px;padding:4px 8px;border-radius:8px;background:rgba(15,12,30,0.65);border:1px solid rgba(255,255,255,0.08);}' +
      'details.guild-kit-diff summary{outline:none;user-select:none;font-size:10.5px;}' +
      '@media (max-width:768px){.dd-supply-preset-btn,.dd-party-btn,.dd-party-save-btn{min-height:44px;min-width:44px;padding:8px 10px;}}';
    style.textContent += '#guildGrid.guild-wb-host{display:block !important;}' +
      '.guild-hero-strip{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;padding:8px 10px;border-radius:12px;background:rgba(16,12,30,0.88);border:1px solid rgba(139,92,246,0.35);}' +
      '.guild-hero-tab{display:inline-flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;background:rgba(32,24,54,0.85);border:1px solid rgba(167,139,250,0.28);color:#e9e3ff;cursor:pointer;transition:border-color .15s,background .15s;text-align:left;}' +
      '.guild-hero-tab:hover{border-color:#fde047;background:rgba(48,36,80,0.95);}' +
      '.guild-hero-tab.active{border-color:#facc15;background:linear-gradient(135deg,rgba(76,48,118,0.95),rgba(42,26,74,0.95));box-shadow:0 0 0 1px rgba(250,204,21,0.45);}' +
      '.guild-hero-tab img{width:34px;height:34px;border-radius:8px;object-fit:contain;background:rgba(10,8,20,0.7);flex-shrink:0;}' +
      '.guild-hero-tab .ght-name{font-size:12.5px;font-weight:800;color:#fff4d6;white-space:nowrap;}' +
      '.guild-hero-tab .ght-meta{font-size:10.5px;color:#b8add9;white-space:nowrap;}' +
      '.guild-wb-main{background:rgba(20,14,36,0.94);border:1px solid rgba(167,139,250,0.4);border-radius:14px;padding:14px 16px;}' +
      '.guild-hero-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid rgba(167,139,250,0.25);}' +
      '.guild-hero-banner img{width:62px;height:62px;border-radius:12px;object-fit:contain;background:rgba(12,8,24,0.85);border:1px solid rgba(250,204,21,0.4);flex-shrink:0;}' +
      '.guild-hero-banner .ghb-info{flex:1;min-width:220px;}' +
      '.guild-hero-banner .ghb-title{font-size:16px;font-weight:900;color:#fde68a;display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
      '.guild-hero-banner .ghb-sub{font-size:12px;color:#cfc5ec;margin-top:3px;}' +
      '.guild-hero-banner .ghb-cur{margin-top:6px;padding:6px 10px;border-radius:8px;background:rgba(46,31,78,0.75);border-left:3px solid #facc15;font-size:11.5px;color:#ede9fe;line-height:1.45;}' +
      '.guild-branch-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-top:14px;}' +
      '.guild-branch-card{display:flex;flex-direction:column;gap:8px;padding:12px 13px;border-radius:12px;background:rgba(28,20,48,0.92);border:1px solid rgba(167,139,250,0.28);}' +
      '.guild-branch-card.ready{border-color:rgba(74,222,128,0.65);box-shadow:0 0 12px rgba(74,222,128,0.12);}' +
      '.guild-bc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;}' +
      '.guild-bc-title{font-size:13.5px;font-weight:900;color:#fff4d6;line-height:1.3;}' +
      '.guild-role-pill{display:inline-block;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:800;color:#0e0918;margin-left:6px;vertical-align:middle;}' +
      '.guild-mech-loop{font-size:11.5px;color:#fef08a;background:rgba(250,204,21,0.08);border-left:2px solid #facc15;padding:5px 8px;border-radius:6px;line-height:1.4;}' +
      '.guild-status-row{display:flex;gap:5px;flex-wrap:wrap;align-items:center;}' +
      '.guild-st-chip{font-size:10.5px;padding:2px 7px;border-radius:999px;background:rgba(99,102,241,0.22);border:1px solid rgba(165,180,252,0.4);color:#e0e7ff;font-weight:700;}' +
      '.guild-mech-tradeoff{font-size:11px;color:#fca5a5;line-height:1.35;}' +
      '.guild-mech-synergy{font-size:11px;color:#67e8f9;background:rgba(34,211,238,0.08);padding:4px 8px;border-radius:6px;line-height:1.35;}' +
      '.guild-wb-foot{margin-top:10px;font-size:11.5px;color:#a89ec9;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;}' + '@media (max-width:640px){.guild-hero-strip{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:10px;}.guild-branch-grid,.facility-grid{grid-template-columns:1fr !important;}}';
    document.head.appendChild(style);
  }

  var _refreshCallbacks = [];
  function registerRefresh(fn) {
    if (typeof fn === 'function') _refreshCallbacks.push(fn);
  }
  function refreshLanguage() {
    for (var i = 0; i < _refreshCallbacks.length; i++) {
      try { _refreshCallbacks[i](); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }

  function ensureTopUtilBar() {
    var bar = document.getElementById('ddSettingsUtilBar');
    if (bar) return bar;
    if (!document.getElementById('ddSettingsUtilBarStyle')) {
      var st = document.createElement('style');
      st.id = 'ddSettingsUtilBarStyle';
      st.textContent =
        '#ddSettingsUtilBar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 14px;background:rgba(15,11,26,0.88);border-bottom:1px solid rgba(167,139,250,0.25);box-sizing:border-box;width:100%;}';
      document.head.appendChild(st);
    }
    bar = document.createElement('div');
    bar.id = 'ddSettingsUtilBar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Quick Tools');
    var sBody = document.getElementById('settingsBody');
    if (sBody && sBody.parentNode) sBody.parentNode.insertBefore(bar, sBody);
    else document.body.appendChild(bar);
    return bar;
  }

  function init() {
    if (global.__ddSanctuaryUxInit) return;
    global.__ddSanctuaryUxInit = true;
    try {
      injectStyles();
      var dock = document.createElement('div');
      dock.id = 'ddThemeDock';

      var toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.id = 'ddThemeToggle';
      toggle.setAttribute('aria-expanded', 'false');

      var tray = document.createElement('div');
      tray.id = 'ddThemeTray';
      tray.setAttribute('role', 'group');

      dock.appendChild(toggle);
      dock.appendChild(tray);
      ensureTopUtilBar().appendChild(dock);

      function renderDock() {
        var en = isEnglish();
        toggle.textContent = currentTheme.icon + ' ' + (en ? 'Theme' : '圣殿');
        toggle.setAttribute('aria-label', en ? 'Switch Sanctuary Theme' : '切换圣殿主题');
        tray.setAttribute('aria-label', en ? 'Sanctuary Themes' : '圣殿主题列表');
        var _dockSig = (en ? 'en' : 'zh') + '|' + currentTheme.id;
        if (tray.getAttribute('data-dock-sig') === _dockSig) return;
        tray.setAttribute('data-dock-sig', _dockSig);
        tray.innerHTML = '';
        for (var i = 0; i < SANCTUARY_THEMES.length; i++) {
          (function (t) {
            var b = document.createElement('button');
            b.type = 'button';
            var isAct = t.id === currentTheme.id;
            b.className = 'dd-theme-chip' + (isAct ? ' active' : '');
            b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
            b.textContent = (isAct ? '✓ ' : '') + t.icon + ' ' + (en ? t.en : t.zh);
            b.onclick = function () {
              currentTheme = applyTheme(t.id);
              tray.classList.remove('open');
              toggle.setAttribute('aria-expanded', 'false');
              renderDock();
            };
            tray.appendChild(b);
          })(SANCTUARY_THEMES[i]);
        }
      }

      toggle.onclick = function () {
        var open = tray.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      };

      document.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Escape' && tray.classList.contains('open')) {
          tray.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          try { toggle.focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      });

      document.addEventListener('click', function (ev) {
        var tgt = ev && ev.target && ev.target.closest ? ev.target.closest('#btnLangHamlet,#btnLangEquip,#btnLangStage') : null;
        if (tgt) setTimeout(refreshLanguage, 30);
      }, true);

      registerRefresh(renderDock);
      renderDock();
      (function initGuildGlobalGuide() {
        var sec = document.getElementById('secGuild');
        var grid = document.getElementById('guildGrid');
        if (!sec || !grid || document.getElementById('ddGuildGlobalGuide')) return;
        var det = document.createElement('details');
        det.id = 'ddGuildGlobalGuide';
        function renderGuide() {
          var en = isEnglish();
          var sig = en ? 'en' : 'zh';
          if (det.getAttribute('data-guide-sig') === sig) return;
          det.setAttribute('data-guide-sig', sig);
          det.innerHTML = en
            ? '<summary>📜 Skill Mastery & 2-Tier Doctrine Evolution Guide (Click to expand)</summary><div>Cast core skills in battle to build mastery. Unlock Tier-1 (5 full-kit branches) and Tier-2 (25 ultimate doctrines + signature passives) right here.</div>'
            : '<summary>📜 冒险者公会 · 技能熟练度与二阶流派进阶说明（点击展开）</summary><div>在战斗中施放核心技能累积熟练度，达成条件后即可解锁 <b>一阶（5分支全套重构）→ 二阶（5×5=25种终极流派+专属被动）</b>。下方各分支默认收起5技明细，点击即可展开核对。</div>';
        }
        renderGuide();
        sec.insertBefore(det, grid);
        registerRefresh(renderGuide);
      })();
      initSupplyPresets();
      initPartyPresets();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  var SUPPLY_PRESET_KEY = 'overload_dd_supply_preset_v1';
  var SUPPLY_PRESETS = [
    {
      id: 'balanced',
      icon: '⚖️',
      zh: '均衡标准',
      en: 'Balanced',
      hintZh: '全能均衡配给（常规推图）',
      hintEn: 'Balanced standard kit for general runs',
      deltas: {}
    },
    {
      id: 'dark_loot',
      icon: '🌑',
      zh: '暗火高爆',
      en: 'Dark Loot',
      hintZh: '火把-4 · 钥匙+2 · 圣水+2 · 绷带+1（低光高爆高掉率）',
      hintEn: 'Torch-4 · Key+2 · HolyWater+2 · Bandage+1 (high-crit loot rush)',
      deltas: { torch: -4, key: 2, holywater: 2, bandage: 1 }
    },
    {
      id: 'sustain',
      icon: '🛡️',
      zh: '长途续航',
      en: 'Endurance',
      hintZh: '食物+4 · 药草+2 · 绷带+2 · 柴火+1 · 钥匙-1（稳血稳压）',
      hintEn: 'Food+4 · Herbs+2 · Bandage+2 · Firewood+1 · Key-1 (safe sustain)',
      deltas: { food: 4, herbs: 2, bandage: 2, firewood: 1, key: -1 }
    }
  ];

  function getSavedSupplyPresetId() {
    try {
      var id = localStorage.getItem(SUPPLY_PRESET_KEY);
      for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
        if (SUPPLY_PRESETS[i].id === id) return id;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return 'balanced';
  }

  function setSavedSupplyPresetId(id) {
    for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
      if (SUPPLY_PRESETS[i].id === id) {
        try { localStorage.setItem(SUPPLY_PRESET_KEY, id); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        return SUPPLY_PRESETS[i];
      }
    }
    return SUPPLY_PRESETS[0];
  }

  function applySupplyPresetToSupplies(supplies, presetId) {
    if (!supplies || typeof supplies !== 'object') return supplies;
    var preset = SUPPLY_PRESETS[0];
    for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
      if (SUPPLY_PRESETS[i].id === presetId) { preset = SUPPLY_PRESETS[i]; break; }
    }
    var deltas = preset.deltas || {};
    var out = Object.assign({}, supplies);
    var keys = Object.keys(deltas);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      var baseVal = typeof out[key] === 'number' ? out[key] : 0;
      out[key] = Math.max(0, baseVal + deltas[key]);
    }
    return out;
  }

  function initSupplyPresets() {
    try {
      var sec = document.getElementById('secExpedition');
      if (!sec || document.getElementById('ddSupplyPresetBar')) return;

      var bar = document.createElement('div');
      bar.id = 'ddSupplyPresetBar';
      bar.className = 'dd-supply-preset-bar';
      var currentPresetId = getSavedSupplyPresetId();

      function renderPresetBar() {
        var en = isEnglish();
        var lenSel = document.getElementById('mapLengthSelect');
        var fl = lenSel ? Math.max(1, Math.min(3, parseInt(lenSel.value, 10) || 1)) : 1;
        var base = { torch: 9 * fl, food: 8 * fl, bandage: 3 * fl, antivenom: 3 * fl, holywater: 3 * fl, shovel: 3 * fl, herbs: 3 * fl, key: 2 * fl, firewood: fl };
        var adj = applySupplyPresetToSupplies(base, currentPresetId);
        var activeObj = SUPPLY_PRESETS[0];
        var _preSig = (en ? 'en' : 'zh') + '|' + fl + '|' + currentPresetId;
        if (bar.getAttribute('data-preset-sig') === _preSig) return;
        bar.setAttribute('data-preset-sig', _preSig);
        bar.innerHTML = '';
        var lbl = document.createElement('span');
        lbl.style.cssText = 'font-size:11.5px;font-weight:800;color:#fde047;';
        lbl.textContent = en ? '🎒 Supply Preset:' : '🎒 出征补给预设：';
        bar.appendChild(lbl);

        for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
          (function (pr) {
            var isAct = pr.id === currentPresetId;
            if (isAct) activeObj = pr;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dd-supply-preset-btn' + (isAct ? ' active' : '');
            btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
            btn.textContent = (isAct ? '✓ ' : '') + pr.icon + ' ' + (en ? pr.en : pr.zh);
            btn.onclick = function () {
              var _now = Date.now();
              if (Number(bar.getAttribute('data-dd-preset-lock') || 0) > _now) return;
              bar.setAttribute('data-dd-preset-lock', String(_now + 260));
              currentPresetId = pr.id;
              setSavedSupplyPresetId(pr.id);
              if (typeof window.DDApplyProvisionPreset === 'function') { try { window.DDApplyProvisionPreset(pr.id === 'basic' ? 'basic' : 'standard'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }
              renderPresetBar();
            };
            bar.appendChild(btn);
          })(SUPPLY_PRESETS[i]);
        }

        var hint = document.createElement('span');
        hint.className = 'dd-supply-preset-hint';
        hint.textContent = en ? activeObj.hintEn : activeObj.hintZh;
        bar.appendChild(hint);

        var sub = document.getElementById('txtExpSub');
        if (sub) {
          sub.textContent = en
            ? (fl + '-Floor (' + activeObj.en + '): Torch×' + adj.torch + ' · Food×' + adj.food + ' · Bandage×' + adj.bandage + ' · HolyWater×' + adj.holywater + ' · Herbs×' + adj.herbs + ' · Key×' + adj.key + ' · Firewood×' + adj.firewood)
            : ('出征按 ' + fl + ' 层【' + activeObj.zh + '】配发：火把×' + adj.torch + ' · 食物×' + adj.food + ' · 绷带×' + adj.bandage + ' · 圣水×' + adj.holywater + ' · 药草×' + adj.herbs + ' · 钥匙×' + adj.key + ' · 柴火×' + adj.firewood);
        }
      }

      var secBar = sec.querySelector('.section-bar');
      if (secBar && secBar.parentNode) {
        secBar.parentNode.insertBefore(bar, secBar.nextSibling);
      } else {
        sec.insertBefore(bar, sec.firstChild);
      }
      var lenSel = document.getElementById('mapLengthSelect');
      if (lenSel && (!lenSel.dataset || !lenSel.dataset.ddPresetBound)) { if (lenSel.dataset) lenSel.dataset.ddPresetBound = '1'; lenSel.addEventListener('change', renderPresetBar); }
      registerRefresh(renderPresetBar);
      renderPresetBar();

    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  var PARTY_PRESET_KEY = 'overload_dd_party_presets_v1';
  var PARTY_SLOT_META = [
    { idx: 0, icon: '⚔️', zh: '编队 1', en: 'Squad 1' },
    { idx: 1, icon: '🛡️', zh: '编队 2', en: 'Squad 2' },
    { idx: 2, icon: '🔥', zh: '编队 3', en: 'Squad 3' }
  ];

  function getPartyPresets() {
    try {
      var raw = localStorage.getItem(PARTY_PRESET_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return [parsed[0] || null, parsed[1] || null, parsed[2] || null];
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return [null, null, null];
  }

  function savePartyPreset(slotIdx, uids, names) {
    if (slotIdx < 0 || slotIdx > 2 || !Array.isArray(uids) || uids.length === 0) return null;
    var list = getPartyPresets();
    list[slotIdx] = {
      uids: uids.slice(0, 4),
      names: Array.isArray(names) ? names.slice(0, 4) : [],
      savedAt: Date.now()
    };
    try { localStorage.setItem(PARTY_PRESET_KEY, JSON.stringify(list)); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return list[slotIdx];
  }

  function resolveValidPartyUids(savedUids, roster, restingUids) {
    if (!Array.isArray(savedUids) || !Array.isArray(roster)) return [];
    var restSet = {};
    if (Array.isArray(restingUids)) {
      for (var r = 0; r < restingUids.length; r++) restSet[restingUids[r]] = true;
    }
    var validMap = {};
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && roster[i].uid && !restSet[roster[i].uid]) validMap[roster[i].uid] = true;
    }
    var out = [];
    for (var j = 0; j < savedUids.length && out.length < 4; j++) {
      var u = savedUids[j];
      if (validMap[u] && out.indexOf(u) === -1) out.push(u);
    }
    return out;
  }

  function loadPartyPreset(slotIdx, api) {
    var list = getPartyPresets();
    var preset = list[slotIdx];
    if (!preset || !Array.isArray(preset.uids) || !preset.uids.length) return { ok: false, reason: 'empty' };
    var bridge = api || window.__DD_PARTY_API__;
    if (!bridge || typeof bridge.applyPartyUids !== 'function') return { ok: false, reason: 'no_bridge' };
    var valid = resolveValidPartyUids(preset.uids, bridge.getRoster ? bridge.getRoster() : [], bridge.getRestingUids ? bridge.getRestingUids() : []);
    if (!valid.length) return { ok: false, reason: 'no_valid_heroes' };
    bridge.applyPartyUids(valid);
    return { ok: true, uids: valid, dropped: preset.uids.length - valid.length };
  }

  function initPartyPresets() {
    try {
      var rosterGrid = document.getElementById('rosterGrid');
      if (!rosterGrid || document.getElementById('ddPartyPresetBar')) return;

      var bar = document.createElement('div');
      bar.id = 'ddPartyPresetBar';
      bar.className = 'dd-party-preset-bar';
      var statusText = '';

      function renderPartyBar() {
        var en = isEnglish();
        var presets = getPartyPresets();
        var _ptySig = (en ? 'en' : 'zh') + '|' + JSON.stringify(presets) + '|' + statusText;
        if (bar.getAttribute('data-party-sig') === _ptySig) return;
        bar.setAttribute('data-party-sig', _ptySig);
        bar.innerHTML = '';
        var lbl = document.createElement('span');
        lbl.style.cssText = 'font-size:11.5px;font-weight:800;color:#fde047;';
        lbl.textContent = en ? '⚡ Party Presets (1-Tap):' : '⚡ 快捷编队预设（1步切换）：';
        bar.appendChild(lbl);

        for (var i = 0; i < PARTY_SLOT_META.length; i++) {
          (function (meta) {
            var wrap = document.createElement('span');
            wrap.className = 'dd-party-slot-wrap';
            var pr = presets[meta.idx];
            var loadBtn = document.createElement('button');
            loadBtn.type = 'button';
            loadBtn.className = 'dd-party-btn' + (pr ? ' has-data' : '');
            var countLabel = pr
              ? (en ? (' (' + pr.uids.length + ')') : (' (' + pr.uids.length + '人)'))
              : (en ? ' (Empty)' : ' (空)');
            loadBtn.textContent = meta.icon + ' ' + (en ? meta.en : meta.zh) + countLabel;
            loadBtn.title = pr && pr.names && pr.names.length ? pr.names.join(' / ') : (en ? 'Tap to save current squad' : '点击载入或保存当前编队');
            loadBtn.onclick = function () {
              var _now = Date.now();
              if (Number(loadBtn.getAttribute('data-dd-party-lock') || 0) > _now) return;
              loadBtn.setAttribute('data-dd-party-lock', String(_now + 260));
              var bridge = window.__DD_PARTY_API__;
              if (!pr) {
                if (bridge) {
                  var cur = bridge.getPartyUids();
                  var ros = bridge.getRoster();
                  var nms = cur.map(function (u) { var h = ros.find(function (x) { return x && x.uid === u; }); return h ? (h.zh_name || h.name || u) : u; });
                  savePartyPreset(meta.idx, cur, nms);
                  statusText = en ? ('Saved ' + meta.en) : ('已保存 ' + meta.zh);
                  renderPartyBar();
                }
                return;
              }
              var res = loadPartyPreset(meta.idx, bridge);
              statusText = res.ok
                ? (en ? ('Loaded ' + meta.en + ' (' + res.uids.length + ')') : ('已切换 ' + meta.zh + '（' + res.uids.length + '人）'))
                : (en ? 'No available heroes in preset' : '预设中无可用上阵英雄');
              renderPartyBar();
            };

            var saveBtn = document.createElement('button');
            saveBtn.type = 'button';
            saveBtn.className = 'dd-party-save-btn';
            saveBtn.textContent = '💾';
            saveBtn.setAttribute('aria-label', en ? ('Save current party to ' + meta.en) : ('保存当前出征编队至' + meta.zh));
            saveBtn.title = en ? ('Save current party to ' + meta.en) : ('保存当前出征编队至' + meta.zh);
            saveBtn.onclick = function () {
              var bridge = window.__DD_PARTY_API__;
              if (!bridge) return;
              var cur = bridge.getPartyUids();
              if (!cur.length) return;
              var ros = bridge.getRoster();
              var nms = cur.map(function (u) { var h = ros.find(function (x) { return x && x.uid === u; }); return h ? (h.zh_name || h.name || u) : u; });
              savePartyPreset(meta.idx, cur, nms);
              statusText = en ? ('Saved to ' + meta.en) : ('已存入' + meta.zh);
              renderPartyBar();
            };

            wrap.appendChild(loadBtn);
            wrap.appendChild(saveBtn);
            bar.appendChild(wrap);
          })(PARTY_SLOT_META[i]);
        }

        if (statusText) {
          var msg = document.createElement('span');
          msg.className = 'dd-party-msg';
          msg.setAttribute('role', 'status');
          msg.setAttribute('aria-live', 'polite');
          msg.textContent = statusText;
          bar.appendChild(msg);
        }
      }

      rosterGrid.parentNode.insertBefore(bar, rosterGrid);
      registerRefresh(renderPartyBar);
      renderPartyBar();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  
  var _selectedGuildHeroUid = null;
  var _lastGuildCtx = null;
  var _guildRefreshBound = false;
  var _STATUS_CHIP_MAP = {
    vulnerable: '🎯 易伤 +25%承伤',
    thorns:     '🌵 荆棘 25%反伤',
    blind:      '🙈 致盲 -25精准',
    grievous:   '💔 重伤 -45%受疗',
    haste:      '⚡ 迅捷 +4速度',
    slow:       '🐌 缓速 -3速度',
    block:      '🛡️ 格挡 -45%伤'
  };
  var _STATUS_CHIP_MAP_EN = {
    vulnerable: '🎯 Vulnerable +25% Taken',
    thorns:     '🌵 Thorns 25% Reflect',
    blind:      '🙈 Blind -25 ACC',
    grievous:   '💔 Grievous -45% Heal',
    haste:      '⚡ Haste +4 SPD',
    slow:       '🐌 Slow -3 SPD',
    block:      '🛡️ Block -45% DMG'
  };

  function renderGuildWorkbench(grid, G, helpers) {
    if (!grid || !G || !Array.isArray(G.roster) || !G.roster.length) return false;
    _lastGuildCtx = { grid: grid, G: G, helpers: helpers };
    if (!_guildRefreshBound) {
      _guildRefreshBound = true;
      registerRefresh(function () {
        if (_lastGuildCtx && _lastGuildCtx.grid && _lastGuildCtx.grid.isConnected !== false) {
          if (_lastGuildCtx.helpers && typeof _lastGuildCtx.helpers.onReselect === 'function') {
            _lastGuildCtx.helpers.onReselect();
          } else {
            renderGuildWorkbench(_lastGuildCtx.grid, _lastGuildCtx.G, _lastGuildCtx.helpers);
          }
        }
      });
    }
    grid.classList.add('guild-wb-host');
    var en = isEnglish();
    var chipMap = en ? _STATUS_CHIP_MAP_EN : _STATUS_CHIP_MAP;
    var esc = (helpers && helpers.escapeHtml) || function (s) { return String(s || ''); };
    var ensureRpg = (helpers && helpers.ensureHeroRpgFields) || function () {};
    var getTitle = (helpers && helpers.getResolveTitle) || function (lv) { return 'Lv.' + (lv || 1); };
    var guildLv = (G.facilities && G.facilities.guild) || 1;
    var guildDisc = Math.max(0.5, 1 - (guildLv - 1) * 0.10);
    var partyList = (Array.isArray(G.partyUids) && G.partyUids.length)
      ? G.partyUids
      : (Array.isArray(G.party) && G.party.length ? G.party : []);
    var partySet = {};
    for (var pi = 0; pi < partyList.length; pi++) {
      if (partyList[pi]) partySet[partyList[pi]] = true;
    }

    var selected = G.roster.find(function (x) { return x && x.uid === _selectedGuildHeroUid; });
    if (!selected) {
      var partyFirst = partyList.length ? G.roster.find(function (x) { return x && x.uid === partyList[0]; }) : null;
      selected = partyFirst || G.roster[0];
      _selectedGuildHeroUid = selected ? selected.uid : null;
    }

    var stripHtml = '<div class="guild-hero-strip">' + G.roster.map(function (h) {
      ensureRpg(h);
      var evoKit = (global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit) ? global.DDSkillEvolution.resolveHeroKit(h) : null;
      var st = evoKit ? evoKit.stage : 0;
      var stTag = en
        ? (st === 2 ? '👑S2' : (st === 1 ? '🌟S1' : '⚔️Base'))
        : (st === 2 ? '👑二阶' : (st === 1 ? '🌟一阶' : '⚔️基础'));
      var hEvos = (global.DDSkillEvolution && global.DDSkillEvolution.getAvailableEvolutions) ? global.DDSkillEvolution.getAvailableEvolutions(h, guildLv) : [];
      var hasReady = hEvos.some(function (ev) { return ev.nextStage > 0 && ev.ready && G.gold >= ev.cost.gold && (G.heirlooms || 0) >= ev.cost.heirlooms; });
      var isAct = selected && h.uid === selected.uid;
      var inParty = !!partySet[h.uid];
      var readyBadge = hasReady ? (' <span style="color:#4ade80;font-size:10px;">' + (en ? '●Ready' : '●可进阶') + '</span>') : '';
      var partyBadge = inParty ? (' <span style="color:#38bdf8;font-size:10px;">' + (en ? '🛡️Party' : '🛡️出战') + '</span>') : '';
      return '<button type="button" class="guild-hero-tab' + (isAct ? ' active' : '') + '" data-guild-select="' + esc(h.uid) + '">' +
        '<img src="' + esc(h.sprite) + '" alt="' + esc((en ? (h.en_name || h.zh_name) : h.zh_name)) + '">' +
        '<div><div class="ght-name">' + esc((en ? (h.en_name || h.zh_name) : h.zh_name)) + partyBadge + readyBadge + '</div><div class="ght-meta">' + stTag + ' · Lv.' + (h.skillLv || 1) + '</div></div>' +
      '</button>';
    }).join('') + '</div>';

    var h = selected;
    ensureRpg(h);
    var cost = Math.round((150 + ((h.skillLv || 1) - 1) * 90) * guildDisc);
    var maxed = (h.skillLv || 1) >= guildLv;
    var evoKit = (global.DDSkillEvolution && global.DDSkillEvolution.resolveHeroKit) ? global.DDSkillEvolution.resolveHeroKit(h) : null;
    var evos = (global.DDSkillEvolution && global.DDSkillEvolution.getAvailableEvolutions) ? global.DDSkillEvolution.getAvailableEvolutions(h, guildLv) : [];
    var stage = evoKit ? evoKit.stage : 0;
    var spec = evoKit ? evoKit.spec : null;
    var passive = evoKit ? evoKit.passive : null;
    var nextStageLabel = en
      ? (stage === 0 ? 'Stage 1 Doctrine (5 Distinct Branches)' : (stage === 1 ? 'Stage 2 Mastery (Doctrine Synergy)' : 'Stage 2 Mastery Complete'))
      : (stage === 0 ? '一阶流派进阶（5大独立分支）' : (stage === 1 ? '二阶终极蜕变（流派联动觉醒）' : '已达二阶终极流派'));

    var stagePillTxt = en
      ? (stage === 2 ? '👑 Stage 2 Master' : (stage === 1 ? '🌟 Stage 1 Spec' : '⚔️ Base Form'))
      : (stage === 2 ? '👑 二阶大师' : (stage === 1 ? '🌟 一阶流派' : '⚔️ 基础形态'));
    var subStatsTxt = en
      ? (esc(getTitle(h.level)) + ' · Skill Tier Lv.' + (h.skillLv || 1) + '/5 · DMG +' + (((h.skillLv || 1) - 1) * 10) + '% · ACC +' + (((h.skillLv || 1) - 1) * 3))
      : (esc(getTitle(h.level)) + ' · 技能阶位 Lv.' + (h.skillLv || 1) + '/5 · 伤害+' + (((h.skillLv || 1) - 1) * 10) + '% · 精准+' + (((h.skillLv || 1) - 1) * 3));
    var curSpecHtml = spec
      ? (en
          ? '<div class="ghb-cur"><b>Active Spec: [' + esc(spec.en || spec.tagEn || spec.zh) + ']</b> · Passive "' + esc(passive ? (passive.en || passive.zh) : '') + '": ' + esc(passive ? (passive.descEn || passive.desc) : '') + '</div>'
          : '<div class="ghb-cur"><b>当前流派：【' + esc(spec.zh) + '】</b> · 被动「' + esc(passive ? passive.zh : '') + '」：' + esc(passive ? passive.desc : '') + '</div>')
      : '';
    var upBtnTxt = en
      ? ((h.skillLv || 1) >= 5 ? '✅ Max Tier' : (maxed ? '🔒 Req. Guild Lv.' + ((h.skillLv || 1) + 1) : '⬆️ Upgrade Skill Tier (' + cost + '🪙)'))
      : ((h.skillLv || 1) >= 5 ? '✅ 阶位已满' : (maxed ? '🔒 需公会 Lv.' + ((h.skillLv || 1) + 1) : '⬆️ 升级技能阶位 (' + cost + '🪙)'));

    var bannerHtml = '<div class="guild-hero-banner">' +
      '<img src="' + esc(h.sprite) + '" alt="' + esc(en ? (h.en_name || (en ? (h.en_name || h.zh_name) : h.zh_name)) : (en ? (h.en_name || h.zh_name) : h.zh_name)) + '">' +
      '<div class="ghb-info">' +
        '<div class="ghb-title"><span>' + esc(en ? (h.en_name || (en ? (h.en_name || h.zh_name) : h.zh_name)) : (en ? (h.en_name || h.zh_name) : h.zh_name)) + '</span>' +
        '<span class="guild-role-pill" style="background:' + (stage === 2 ? '#facc15' : (stage === 1 ? '#38bdf8' : '#cbd5e1')) + ';">' + stagePillTxt + '</span></div>' +
        '<div class="ghb-sub">' + subStatsTxt + '</div>' +
        curSpecHtml +
      '</div>' +
      '<button class="q-btn q-btn-gold" style="padding:7px 13px;font-size:12px;white-space:nowrap;" data-guild-up="' + esc(h.uid) + '"' + ((maxed || G.gold < cost) ? ' disabled' : '') + '>' +
        upBtnTxt +
      '</button>' +
    '</div>';

    var cardsHtml = '';
    if (stage === 2 && evos.length && evos[0].previewSpec) {
      var mSpec = evos[0].previewSpec;
      var mHook = mSpec.branchHook || null;
      var mRoleTxt = mHook ? (en ? (mHook.roleTagEn || mHook.roleTag) : mHook.roleTag) : '';
      var mRole = mHook ? '<span class="guild-role-pill" style="background:' + esc(mHook.roleColor || '#facc15') + ';">' + esc(mRoleTxt) + '</span>' : '';
      var mStArr = mHook ? (en && Array.isArray(mHook.tacticalStatusesEn) && mHook.tacticalStatusesEn.length ? mHook.tacticalStatusesEn : mHook.tacticalStatuses) : [];
      var mChips = (Array.isArray(mStArr) && mStArr.length)
        ? '<div class="guild-status-row">' + mStArr.map(function (stKey) { return '<span class="guild-st-chip">' + esc(chipMap[stKey] || stKey) + '</span>'; }).join('') + '</div>'
        : '';
      var mLoopTxt = mHook ? (en ? (mHook.loopShortEn || mHook.loopShort) : mHook.loopShort) : '';
      var mTradeTxt = mHook ? (en ? (mHook.tradeoffShortEn || mHook.tradeoffShort) : mHook.tradeoffShort) : '';
      var mLoop = mLoopTxt ? '<div class="guild-mech-loop">' + esc(mLoopTxt) + '</div>' : '';
      var mSyn = mHook && mHook.s2Synergy ? '<div class="guild-mech-synergy">✨ ' + esc(mHook.s2Synergy) + '</div>' : '';
      var mTrade = mTradeTxt ? '<div class="guild-mech-tradeoff">⚠️ ' + esc(mTradeTxt) + '</div>' : '';
      var mKitSum = evos[0].kitPreview ? (en ? (evos[0].kitPreview.summaryEn || 'Stage 2 Full 5-Skill Overhaul') : (evos[0].kitPreview.summaryText || '二阶完全体5技重构总览')) : '';
      var mKit = (evos[0].kitPreview && evos[0].kitPreview.items && evos[0].kitPreview.items.length)
        ? '<details class="guild-kit-diff" open><summary style="color:#fde68a;font-weight:800;cursor:pointer;">👑 ' + esc(mKitSum) + '</summary>' +
          evos[0].kitPreview.items.filter(function (it) { return it.changes && it.changes.length; }).slice(0, 5).map(function (it) {
            var _skIco = (global.DDSkillIcons && typeof global.DDSkillIcons.renderSkillIcon === 'function' && (it.skillId || it.id))
              ? global.DDSkillIcons.renderSkillIcon(it.skillId || it.id, h, '', 18)
              : '• ';
            return '<div class="guild-kit-diff-item"><span style="color:#a5f3fc;display:inline-flex;align-items:center;gap:4px;">' + _skIco + esc(en ? (it.baseNameEn || it.baseName) : it.baseName) + '</span><span>→ ' + esc(it.changes.join(' · ')) + '</span></div>';
          }).join('') + '</details>'
        : '';
      cardsHtml = '<div class="guild-branch-card ready" style="border-color:rgba(250,204,21,0.55);">' +
        '<div class="guild-bc-head"><div class="guild-bc-title">👑 ' + esc(en ? (mSpec.en || mSpec.zh) : mSpec.zh) + mRole + '</div><span class="guild-role-pill" style="background:#facc15;color:#140e24;">' + (en ? '✅ Stage 2 Mastered' : '✅ 已达二阶完全体') + '</span></div>' +
        mLoop + mChips + mSyn + mTrade + mKit + '</div>';
    } else cardsHtml = '<div class="guild-branch-grid">' + evos.map(function (ev) {
      var pSpec = ev.previewSpec;
      var hook = pSpec && pSpec.branchHook ? pSpec.branchHook : null;
      var cGold = ev.cost.gold, cHl = ev.cost.heirlooms;
      var canAfford = G.gold >= cGold && (G.heirlooms || 0) >= cHl;
      var canLearn = ev.nextStage > 0 && ev.ready && canAfford;
      var btnTxt = en ? '✅ Mastered' : '✅ 已终极进阶';
      if (ev.nextStage > 0) {
        if (!ev.guildOk) btnTxt = (en ? '🔒 Req. Guild Lv.' : '🔒 需公会 Lv.') + ev.cost.guildLv;
        else if (ev.uses < ev.reqUses) btnTxt = (en ? 'Casts ' : '施放 ') + ev.uses + '/' + ev.reqUses;
        else btnTxt = (en ? ('✨ Unlock S' + ev.nextStage) : ('✨ 习得' + (ev.nextStage === 1 ? '一阶' : '二阶'))) + ' (' + cGold + '🪙+' + cHl + '🏺)';
      }
      var roleTagTxt = hook ? (en ? (hook.roleTagEn || hook.roleTag) : hook.roleTag) : '';
      var rolePill = hook ? '<span class="guild-role-pill" style="background:' + esc(hook.roleColor || '#fde047') + ';">' + esc(roleTagTxt) + '</span>' : '';
      var stArr = hook ? (en && Array.isArray(hook.tacticalStatusesEn) && hook.tacticalStatusesEn.length ? hook.tacticalStatusesEn : hook.tacticalStatuses) : [];
      var statusChips = (Array.isArray(stArr) && stArr.length)
        ? '<div class="guild-status-row">' + stArr.map(function (stKey) {
            return '<span class="guild-st-chip">' + esc(chipMap[stKey] || stKey) + '</span>';
          }).join('') + '</div>'
        : '';
      var buildCard = (ev.nextStage > 0 && global.DDSkillEvolution && typeof global.DDSkillEvolution.getDoctrineBuildCard === 'function')
        ? global.DDSkillEvolution.getDoctrineBuildCard(
            h.id || h.heroId || '',
            ev.nextStage === 1 ? ev.idx : (h.evoStage1Idx != null ? h.evoStage1Idx : 0),
            ev.nextStage === 2 ? ev.idx : null,
            { forceEn: en }
          )
        : null;
      var buildTipHtml = (buildCard && buildCard.ok && buildCard.summaryText)
        ? '<div class="guild-build-tip" style="font-size:11px;color:#cbd5e1;margin:3px 0 4px;line-height:1.4;">' + esc(buildCard.summaryText) + '</div>'
        : '';
      var loopTxt = hook ? (en ? (hook.loopShortEn || hook.loopShort) : hook.loopShort) : '';
      var tradeTxt = hook ? (en ? (hook.tradeoffShortEn || hook.tradeoffShort) : hook.tradeoffShort) : '';
      var loopHtml = loopTxt ? '<div class="guild-mech-loop">' + esc(loopTxt) + '</div>' : '';
      var synHtml = hook && hook.s2Synergy ? '<div class="guild-mech-synergy">✨ ' + esc(hook.s2Synergy) + '</div>' : '';
      var tradeHtml = tradeTxt ? '<div class="guild-mech-tradeoff">⚠️ ' + esc(tradeTxt) + '</div>' : '';
      var diffClosed = en ? ' (Click to expand 5-skill diff)' : '（点击展开5技重构明细）';
      var diffOpen = en ? ' (Click to collapse)' : '（点击收起）';
      var diffHtml = (ev.nextStage > 0 && ev.kitPreview && ev.kitPreview.items && ev.kitPreview.items.length)
        ? '<details class="guild-kit-diff"><summary style="color:#fde68a;font-weight:800;cursor:pointer;">🔄 ' + esc(en ? (ev.kitPreview.summaryEn || ev.kitPreview.summaryText) : ev.kitPreview.summaryText) + '<span class="gk-hint-closed">' + diffClosed + '</span><span class="gk-hint-open">' + diffOpen + '</span></summary>' +
          ev.kitPreview.items.filter(function (it) { return it.changes && it.changes.length; }).slice(0, 5).map(function (it) {
            var _skIco = (global.DDSkillIcons && typeof global.DDSkillIcons.renderSkillIcon === 'function' && (it.skillId || it.id))
              ? global.DDSkillIcons.renderSkillIcon(it.skillId || it.id, h, '', 18)
              : '• ';
            return '<div class="guild-kit-diff-item"><span style="color:#a5f3fc;display:inline-flex;align-items:center;gap:4px;">' + _skIco + esc(en ? (it.baseNameEn || it.baseName) : it.baseName) + '</span><span>→ ' + esc(it.changes.join(' · ')) + '</span></div>';
          }).join('') + '</details>'
        : '';

      return '<div class="guild-branch-card' + (canLearn ? ' ready' : '') + '">' +
        '<div class="guild-bc-head">' +
          '<div><div class="guild-bc-title">' + esc(ev.nextStage > 0 && pSpec ? (en ? (pSpec.en || pSpec.zh) : pSpec.zh) : ev.skillName) + rolePill + '</div>' +
          '<div style="font-size:11px;color:#93c5fd;margin-top:2px;display:inline-flex;align-items:center;gap:4px;">' + ((global.DDSkillIcons && typeof global.DDSkillIcons.renderSkillIcon === 'function' && h.skills && h.skills[ev.idx] && h.skills[ev.idx].id) ? global.DDSkillIcons.renderSkillIcon(h.skills[ev.idx].id, h, '', 16) : '') + (en ? 'Trigger Skill: ' : '触发技：') + esc(en && h.skills && h.skills[ev.idx] && h.skills[ev.idx].en_name ? h.skills[ev.idx].en_name : ev.skillName) + ' (' + ev.uses + '/' + ev.reqUses + ')</div></div>' +
          '<button class="q-btn ' + (canLearn ? 'q-btn-mint' : '') + '" style="min-height:44px;padding:6px 12px;font-size:12px;white-space:nowrap;" data-guild-evo="' + esc(h.uid) + ':' + ev.idx + ':' + ev.nextStage + '"' + (canLearn ? '' : ' disabled') + '>' + btnTxt + '</button>' +
        '</div>' +
        buildTipHtml + loopHtml + statusChips + synHtml + tradeHtml +
        '<div class="pd-sk-bar"><i style="width:' + ev.pct + '%"></i></div>' +
        diffHtml +
      '</div>';
    }).join('') + '</div>';

    var footHtml = en
      ? '<div class="guild-wb-foot"><span>Current Tier: ' + nextStageLabel + '</span><span>Heirlooms ' + (G.heirlooms || 0) + '🏺 · Guild Lv.' + guildLv + '/5</span></div>'
      : '<div class="guild-wb-foot"><span>当前阶段：' + nextStageLabel + '</span><span>传家宝 ' + (G.heirlooms || 0) + '🏺 · 公会 Lv.' + guildLv + '/5</span></div>';
    var evoRec = (global.DDSkillEvolution && typeof global.DDSkillEvolution.recommendNextEvolutionTarget === 'function')
      ? global.DDSkillEvolution.recommendNextEvolutionTarget(h, guildLv)
      : null;
    var evoRecHtml = (evoRec && evoRec.summaryZh)
      ? '<div id="guildEvoNextHint" style="margin:0 0 8px 0;padding:6px 10px;border-radius:8px;background:rgba(30,24,52,0.85);border:1px solid ' + (evoRec.ready ? '#4ade80' : 'rgba(250,204,21,0.35)') + ';font-size:11.5px;color:' + (evoRec.ready ? '#86efac' : '#fde68a') + ';font-weight:700;">' + esc(en ? (evoRec.summaryEn || evoRec.summaryZh) : evoRec.summaryZh) + '</div>'
      : '';
    var evoMatrixHtml = (global.DDMechUiBridge && typeof global.DDMechUiBridge.renderHeroEvoMatrixPanelHtml === 'function')
      ? ('<div class="dd-guild-evo-matrix-section" style="margin:8px 0;">' +
           '<div style="font-size:12px;font-weight:800;color:#fde68a;margin-bottom:4px;">' + (en ? '⚡ Hero Mechanic Evolution Matrix (Select Active Branch)' : '⚡ 英雄机制进化矩阵（二选一非数值规则改写）') + '</div>' +
           global.DDMechUiBridge.renderHeroEvoMatrixPanelHtml(h) +
         '</div>')
      : '';
    grid.innerHTML = stripHtml + '<div class="guild-wb-main">' + bannerHtml + evoRecHtml + evoMatrixHtml + cardsHtml + footHtml + '</div>';
    if (helpers && typeof helpers.onSelectEvoBranch === 'function') {
      grid.querySelectorAll('[data-evo-branch]').forEach(function (eb) {
        eb.onclick = function () { helpers.onSelectEvoBranch(eb.getAttribute('data-evo-branch')); };
      });
    }

    grid.querySelectorAll('[data-guild-select]').forEach(function (btn) {
      btn.onclick = function () {
        _selectedGuildHeroUid = btn.getAttribute('data-guild-select');
        if (helpers && typeof helpers.onReselect === 'function') helpers.onReselect();
      };
    });
    return true;
  }

  function getSelectedGuildHeroUid() {
    return _selectedGuildHeroUid;
  }


  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseSetTiers(s) {
    if (!s) return [];
    var raw = String(s.desc || '').trim();
    if (!raw) return [];
    var segs = raw.split(/[·|；;]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var out = [];
    for (var i = 0; i < segs.length; i++) {
      var m = segs[i].match(/^(\d+)\s*件[：:]?\s*(.*)$/);
      if (m) out.push({ count: parseInt(m[1], 10), text: segs[i] });
      else out.push({ count: i === 0 ? 2 : (i === 1 ? 4 : 6), text: segs[i] });
    }
    return out;
  }

  function formatSetPreviewHtml(setId, equippedCount) {
    var db = (typeof window !== 'undefined' && window.DD_SET_BY_ID) ? window.DD_SET_BY_ID : null;
    if (!db || !setId || setId === 'auto' || !db[setId]) return '';
    var s = db[setId];
    var tiers = parseSetTiers(s);
    var cnt = typeof equippedCount === 'number' ? equippedCount : -1;
    var maxTier = tiers.length ? tiers[tiers.length - 1].count : 2;
    var rows = tiers.map(function (t) {
      var cls = cnt >= 0 ? (cnt >= t.count ? 'active' : 'dim') : '';
      var mark = cnt >= 0 ? (cnt >= t.count ? '✓ ' : '○ ') : '★ ';
      var rowTxt = (global.DDM5TooltipHighlightPolish && typeof global.DDM5TooltipHighlightPolish.highlightKeywordsHtml === 'function')
        ? global.DDM5TooltipHighlightPolish.highlightKeywordsHtml(t.text)
        : escHtml(t.text);
      return '<div class="dd-set-tier-row ' + cls + '">' + mark + rowTxt + '</div>';
    }).join('');
    var badge = cnt >= 0 ? ('<span>' + cnt + '/' + maxTier + '</span>') : (s.regionZh ? ('<span>' + escHtml(s.regionZh) + '</span>') : '');
    var r11SetHtml = (global.DDM5TooltipHighlightPolish)
      ? (s.heroId && typeof global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml === 'function'
          ? global.DDM5TooltipHighlightPolish.renderConciseRelicSummaryHtml(s)
          : (typeof global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml === 'function'
              ? global.DDM5TooltipHighlightPolish.renderConciseSetSummaryHtml(s)
              : ''))
      : '';
    return '<div class="dd-set-preview-card" data-set-id="' + escHtml(s.id) + '">' +
      '<div class="dd-set-preview-head"><span>🛡️ ' + escHtml(s.zh || s.id) + '</span>' + badge + '</div>' +
      (rows || r11SetHtml || ('<div class="dd-set-tier-row">' + escHtml(s.desc || '') + '</div>')) +
      ((global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function')
        ? global.DDMechUiBridge.renderSetOrRelicMechHtml(s.id, cnt >= 0 ? cnt : null)
        : '') +
      '</div>';
  }

  function renderSetPreviewCard(setId, hostEl, equippedCount) {
    if (!hostEl) return false;
    var html = formatSetPreviewHtml(setId, equippedCount);
    hostEl.innerHTML = html;
    hostEl.style.display = html ? 'block' : 'none';
    return !!html;
  }

  function syncBlacksmithSetPreviews() {
    var pairs = [
      ['bsCraftSetSelect', 'ddBsCraftSetPreview'],
      ['bsInfuseSetSelect', 'ddBsInfuseSetPreview']
    ];
    for (var i = 0; i < pairs.length; i++) {
      var sel = document.getElementById(pairs[i][0]);
      if (!sel || !sel.parentNode) continue;
      var box = document.getElementById(pairs[i][1]);
      if (!box) {
        box = document.createElement('div');
        box.id = pairs[i][1];
        sel.parentNode.insertBefore(box, sel.nextSibling);
      }
      renderSetPreviewCard(sel.value, box);
    }
  }

  function syncPaperdollSetProgress() {
    var eqView = document.getElementById('equipScreenView');
    if (!eqView || eqView.classList.contains('hidden')) return;
    var anchor = document.getElementById('pdHeroResGrid');
    if (!anchor || !anchor.parentNode) return;
    var strip = document.getElementById('ddPaperdollSetStrip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'ddPaperdollSetStrip';
      anchor.parentNode.insertBefore(strip, anchor.nextSibling);
    }
    var counts = {};
    var badges = eqView.querySelectorAll('#pdLeftSlots [data-set-id], #pdRightSlots [data-set-id]');
    for (var i = 0; i < badges.length; i++) {
      var sid = badges[i].getAttribute('data-set-id');
      if (typeof sid === 'string' && sid && window.DD_SET_BY_ID && Object.prototype.hasOwnProperty.call(window.DD_SET_BY_ID, sid) && window.DD_SET_BY_ID[sid]) {
        counts[sid] = (counts[sid] || 0) + 1;
      }
    }
    var sids = Object.keys(counts);
    if (!sids.length) { strip.innerHTML = ''; strip.style.display = 'none'; return; }
    strip.style.display = 'flex';
    strip.innerHTML = sids.map(function (sid) {
      return formatSetPreviewHtml(sid, counts[sid]);
    }).join('');
  }

  function mountStageToolsMoreButton() {
    var tools = document.querySelector('#dungeonView .stage-tools');
    if (!tools || document.getElementById('btnStageToolsMore')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnStageToolsMore';
    btn.className = 'q-btn q-btn-dark';
    btn.textContent = '⋯';
    var _moreLbl = isEnglish() ? 'More Dungeon Tools' : '更多地牢工具';
    btn.title = _moreLbl;
    btn.setAttribute('aria-label', _moreLbl);
    btn.setAttribute('aria-expanded', 'false');
    btn.onclick = function () {
      var open = tools.classList.toggle('dd-tools-expanded');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.innerHTML = open ? '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>' : '...';
    };
    var retreat = document.getElementById('btnRetreatHamlet');
    if (retreat && retreat.parentNode === tools) tools.insertBefore(btn, retreat);
    else tools.appendChild(btn);
  }


  /* ==================== C9-RX: 48 Elemental Reactions Codex & Multi-Element Rules Card ==================== */
  var _rxCodexState = { tab: 'glossary', tier: 'all', anchor: 'all', elements: [], query: '' };

  var RX_ELEM_EN = {
    burn: 'Burn',
    shock: 'Shock',
    freeze: 'Freeze',
    sunder: 'Sunder',
    poison: 'Poison',
    bleed: 'Bleed',
    void: 'Void',
    curse: 'Curse'
  };

  function _escRx(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectRxCodexStyles() {
    if (typeof document === 'undefined' || document.getElementById('ddRxCodexStyles')) return;
    var st = document.createElement('style');
    st.id = 'ddRxCodexStyles';
    st.textContent = [
      '.dd-glossary-tabs{display:flex;gap:8px;padding:8px 14px 0;border-bottom:1px solid rgba(198,162,92,0.22);background:rgba(16,13,18,0.85);flex-wrap:wrap;}',
      '.dd-glossary-tab{border:1px solid rgba(198,162,92,0.34);border-bottom:none;border-radius:8px 8px 0 0;background:rgba(30,24,34,0.88);color:#c7b99e;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;transition:background .15s,color .15s;}',
      '.dd-glossary-tab.active{background:linear-gradient(180deg,rgba(198,162,92,0.26),rgba(42,32,22,0.94));color:#fff2cc;border-color:#e5b963;}',
      '.dd-rx-panel{padding:12px 14px 16px;overflow-y:auto;max-height:72vh;display:none;flex-direction:column;gap:10px;}',
      '.dd-rx-panel.active{display:flex;}',
      '.dd-rx-rules-card{border:1px solid rgba(229,185,99,0.42);border-radius:10px;background:linear-gradient(135deg,rgba(36,27,40,0.94),rgba(20,16,24,0.96));padding:10px 12px;color:#eee3cf;font-size:12px;line-height:1.55;}',
      '.dd-rx-rules-title{font-size:13px;font-weight:800;color:#f6d483;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.dd-rx-rules-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px 12px;}',
      '.dd-rx-rule-item{background:rgba(0,0,0,0.26);border-left:3px solid #e5b963;padding:5px 8px;border-radius:4px;}',
      '.dd-rx-filter-bar{display:flex;flex-direction:column;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(18,15,22,0.84);border:1px solid rgba(255,255,255,0.09);}',
      '.dd-rx-tier-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.dd-rx-tier-group{display:flex;gap:6px;flex-wrap:wrap;}',
      '.dd-rx-elem-row{display:flex;gap:6px;flex-wrap:wrap;}',
      '.dd-rx-pill{border:1px solid rgba(255,255,255,0.16);border-radius:999px;background:rgba(32,28,40,0.9);color:#d7ccb8;padding:4px 9px;font-size:11.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px;}',
      '.dd-rx-pill.active{border-color:#f6d483;background:rgba(229,185,99,0.24);color:#fff7dc;}',
      '.dd-rx-count{font-size:12px;font-weight:800;color:#f6d483;}',
      '.dd-rx-grid{display:grid;grid-template-columns:1fr;gap:8px;}',
      '@media(min-width:680px){.dd-rx-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}',
      '.dd-rx-card{border:1px solid rgba(255,255,255,0.12);border-left:4px solid var(--rx-col,#f59e0b);border-radius:8px;background:rgba(24,20,30,0.92);padding:8px 10px;display:flex;flex-direction:column;gap:5px;}',
      '.dd-rx-card-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}',
      '.dd-rx-disc-tag{font-size:10px;padding:1px 5px;border-radius:999px;background:rgba(148,163,184,0.16);color:#94a3b8;font-weight:700;margin-left:4px;}',
      '.dd-rx-disc-tag.ok{background:rgba(34,197,94,0.2);color:#86efac;border:1px solid rgba(74,222,128,0.45);}',
      '.dd-rx-name{font-size:13px;font-weight:800;color:#fff6df;}',
      '.dd-rx-tier-badge{font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(255,255,255,0.1);color:#fde68a;}',
      '.dd-rx-tier-badge.triple{background:rgba(168,85,247,0.28);color:#f3d5ff;border:1px solid rgba(192,132,252,0.45);}',
      '.dd-rx-formula{display:flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:11px;}',
      '.dd-rx-echip{padding:2px 6px;border-radius:5px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:#f4ead5;font-weight:700;}',
      '.dd-rx-desc{font-size:11.5px;color:#cfc4b2;line-height:1.45;}',
      '.dd-rx-meta{font-size:10.5px;color:#9ea3b8;display:flex;gap:8px;flex-wrap:wrap;}'
    ].join('');
    document.head.appendChild(st);
  }

  function filterReactions(opts) {
    var list = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    var o = opts || {};
    var tier = o.tier || 'all';
    var elems = Array.isArray(o.elements) ? o.elements.filter(Boolean) : [];
    var q = String(o.query || '').trim().toLowerCase();
    var elemMap = (global && global.DD_ELEMENTS) || {};
    var discMode = o.discovery || 'all';
    var discArr = Array.isArray(o.discoveredList)
      ? o.discoveredList
      : ((global && global.G && Array.isArray(global.G.discoveredReactions)) ? global.G.discoveredReactions : []);
    var discMap = {};
    for (var di = 0; di < discArr.length; di++) { if (discArr[di]) discMap[String(discArr[di])] = 1; }
    return list.filter(function (rx) {
      if (!rx || !Array.isArray(rx.req)) return false;
      if (discMode === 'discovered' && !(discMap[rx.id] || discMap[rx.name])) return false;
      if (discMode === 'undiscovered' && (discMap[rx.id] || discMap[rx.name])) return false;
      if (o.anchor && o.anchor !== 'all' && rx.anchor !== o.anchor) return false;
      if (tier === 'dual' && rx.req.length !== 2) return false;
      if (tier === 'triple' && rx.req.length !== 3) return false;
      for (var i = 0; i < elems.length; i++) {
        if (rx.req.indexOf(elems[i]) === -1) return false;
      }
      if (q) {
        var hay = (rx.name || '') + ' ' + (rx.en || '') + ' ' + (rx.desc || '') + ' ' + (rx.descEn || '') + ' ' + (rx.id || '') + ' ' + rx.req.map(function (k) {
          var meta = elemMap[k];
          return k + ' ' + (meta ? meta.name : '') + ' ' + (RX_ELEM_EN[k] || '');
        }).join(' ');
        if (hay.toLowerCase().indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function computePartyReachableReactions(partyHeroes, opts) {
    var o = opts || {};
    var allRx = Array.isArray(o.reactions) ? o.reactions : ((global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : []);
    var heroes = Array.isArray(partyHeroes) ? partyHeroes : [];
    var elemSet = Object.create(null);
    var partyElements = [];
    var addEl = function (e) {
      if (typeof e === 'string' && e && !elemSet[e]) { elemSet[e] = 1; partyElements.push(e); }
    };
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      if (!h) continue;
      var _rxAlias = { burn: 'burn', bleed: 'bleed', blight: 'poison', poison: 'poison', stun: 'shock', shock: 'shock', mark: 'curse', curse: 'curse', sunder: 'sunder', slow: 'freeze', freeze: 'freeze', blind: 'void', void: 'void', stress: 'curse' };
      if (Array.isArray(h.skills)) {
        for (var si = 0; si < h.skills.length; si++) {
          var sk = h.skills[si];
          if (!sk) continue;
          if (sk.element) addEl(_rxAlias[String(sk.element).toLowerCase()] || sk.element);
          if (sk.elem) addEl(_rxAlias[String(sk.elem).toLowerCase()] || sk.elem);
          if (Array.isArray(sk.elements)) sk.elements.forEach(function (x) { addEl(_rxAlias[String(x || '').toLowerCase()] || x); });
          if (Array.isArray(sk.effects)) {
            for (var ei = 0; ei < sk.effects.length; ei++) {
              var et = sk.effects[ei] && String(sk.effects[ei].type || '').toLowerCase();
              if (et && _rxAlias[et]) addEl(_rxAlias[et]);
            }
          }
        }
      }
      if (h.eqBonus && Array.isArray(h.eqBonus.onHitElems)) h.eqBonus.onHitElems.forEach(addEl);
      if (Array.isArray(h.onHitElems)) h.onHitElems.forEach(addEl);
    }
    var dualReachable = [];
    var tripleReachable = [];
    var missingForNextTriple = [];
    for (var ri = 0; ri < allRx.length; ri++) {
      var rx = allRx[ri];
      if (!rx || !Array.isArray(rx.req) || rx.req.length < 2) continue;
      var missing = [];
      for (var k = 0; k < rx.req.length; k++) {
        if (!elemSet[rx.req[k]]) missing.push(rx.req[k]);
      }
      if (missing.length === 0) {
        if (rx.req.length === 2) dualReachable.push(rx);
        else if (rx.req.length === 3) tripleReachable.push(rx);
      } else if (rx.req.length === 3 && missing.length === 1 && missingForNextTriple.length < 3) {
        missingForNextTriple.push({ reaction: rx, missingElement: missing[0] });
      }
    }
    return {
      partyElements: partyElements,
      dualReachable: dualReachable,
      tripleReachable: tripleReachable,
      missingForNextTriple: missingForNextTriple
    };
  }

  function renderReactionCodexHtml(state) {
    var st = state || _rxCodexState;
    var en = isEnglish();
    var allRx = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    var elemMap = (global && global.DD_ELEMENTS) || {};
    var elemKeys = Object.keys(elemMap);
    var filtered = filterReactions(st);
    var dualCount = allRx.filter(function (r) { return r && r.req && r.req.length === 2; }).length;
    var tripleCount = allRx.filter(function (r) { return r && r.req && r.req.length === 3; }).length;
    var _discList = (global && global.G && Array.isArray(global.G.discoveredReactions)) ? global.G.discoveredReactions : [];
    var _discSet = {};
    for (var _di = 0; _di < _discList.length; _di++) { if (_discList[_di]) _discSet[String(_discList[_di])] = 1; }
    var discCount = allRx.filter(function (r) { return r && (_discSet[r.id] || _discSet[r.name]); }).length;

    var rulesHtml = '<div class="dd-rx-rules-card">' +
      '<div class="dd-rx-rules-title">' +
        '<span>' + (en ? '⚗️ Multi-Element Reaction Rules (8 Elements · 48 Combos)' : '⚗️ 多元素反应核心规则（8 元素 · 48 种反应）') + '</span>' +
        '<span class="dd-rx-disc-counter" style="font-size:11px;color:#86efac;font-weight:800;">' + (en ? ('Discovered ' + discCount + '/' + allRx.length + ' · ' + dualCount + ' Dual + ' + tripleCount + ' Triple') : ('已探索 ' + discCount + '/' + allRx.length + ' · ' + dualCount + ' 双元素 + ' + tripleCount + ' 三元素终极')) + '</span>' +
      '</div>' +
      '<div class="dd-rx-rules-grid">' +
        '<div class="dd-rx-rule-item">' + (en
          ? '<strong>1. Strict Attachment Order (8×6=48):</strong> First element is the Anchor (3 Dual + 3 Triple per anchor). Single-hit order: Skill Effects → Skill Element → Gear On-Hit.'
          : '<strong>1. 严格先手顺序（8先手×6=48）：</strong>首个附着元素为先手锚点（各含3双+3三元素）；单次命中顺序：技能效果→技能元素→装备附魔。') + '</div>' +
        '<div class="dd-rx-rule-item">' + (en
          ? '<strong>2. Non-DoT Diminishing Stacks (Cap 8 / 10T):</strong> Stack 1=100%, Stacks 2–4=+50%/st, Stacks 5–8=+25%/st (Sunder PROT-10%, Freeze SPD-2/6st Stun, Shock DODGE-8, Void Res-10%, Curse DMG-8%).'
          : '<strong>2. 非DoT递减叠层（上限8层/10回合）：</strong>1层100%｜2–4层每层+50%｜5–8层每层+25%（破甲甲-10%、冻结速-2/6层眩晕、感电闪-8、虚空全抗-10%、衰变伤-8%）。') + '</div>' +
        '<div class="dd-rx-rule-item">' + (en
          ? '<strong>3. Fixed 4/5 Consumption (4→0, 5→1):</strong> Always keep floor(val/5) for both stacks & duration. Consumed DoT adds 50% remaining dmg; consumed non-DoT scales up to +72%.'
          : '<strong>3. 固定4/5消耗（4→0、5→1）：</strong>层数与回合均固定保留 floor(值/5)；消耗DoT转化50%残余伤害，消耗非DoT层数/回合最高增幅+72%。') + '</div>' +
      '</div>' +
    '</div>';

    var _partyList = [];
    if (global && global.G && Array.isArray(global.G.roster) && Array.isArray(global.G.partyUids)) {
      _partyList = global.G.partyUids.map(function (uid) {
        return global.G.roster.find(function (h) { return h && h.uid === uid; });
      }).filter(Boolean);
    }
    var _pm = computePartyReachableReactions(_partyList);
    if (_pm.partyElements.length > 0) {
      var _nextTip = '';
      if (_pm.missingForNextTriple.length > 0) {
        var _m0 = _pm.missingForNextTriple[0];
        var _mElName = en ? (RX_ELEM_EN[_m0.missingElement] || _m0.missingElement) : ((elemMap[_m0.missingElement] && elemMap[_m0.missingElement].name) || _m0.missingElement);
        _nextTip = en
          ? (' · Add <strong>' + _escRx(_mElName) + '</strong> to unlock Triple <strong>' + _escRx(_m0.reaction.en || _m0.reaction.name) + '</strong>')
          : (' · 再补 <strong>' + _escRx(_mElName) + '</strong> 可解锁三元素终极「<strong>' + _escRx(_m0.reaction.name) + '</strong>」');
      }
      rulesHtml += '<div class="dd-rx-party-match" style="margin-top:8px;padding:7px 10px;border-radius:8px;background:rgba(56,189,248,0.10);border:1px solid rgba(56,189,248,0.28);font-size:11.5px;color:#e0f2fe;">' +
        (en
          ? ('⚔️ Current Party Reachable: <strong>' + _pm.dualReachable.length + ' Dual</strong> + <strong>' + _pm.tripleReachable.length + ' Triple</strong>' + _nextTip)
          : ('⚔️ 当前小队可触发：<strong>' + _pm.dualReachable.length + ' 种双元素</strong> + <strong>' + _pm.tripleReachable.length + ' 种三元素</strong>' + _nextTip)) +
      '</div>';
    }
    if (typeof global.computeCodexMasteryStats === 'function') {
      var _mast = global.computeCodexMasteryStats(_partyList, _discSet, { forceEn: en });
      if (_mast && _mast.summaryText) {
        rulesHtml += '<div class="dd-rx-mastery-bar" style="margin-top:6px;padding:6px 10px;border-radius:8px;background:rgba(168,85,247,0.12);border:1px solid rgba(192,132,252,0.32);font-size:11.5px;color:#f3e8ff;">' + _escRx(_mast.summaryText) + '</div>';
      }
    }

    var tierBtns = [
      { id: 'all', label: en ? ('All (' + allRx.length + ')') : ('全部 (' + allRx.length + ')') },
      { id: 'dual', label: en ? ('Dual 2-Elem (' + dualCount + ')') : ('双元素 (' + dualCount + ')') },
      { id: 'triple', label: en ? ('Triple Ultimate (' + tripleCount + ')') : ('三元素终极 (' + tripleCount + ')') }
    ].map(function (t) {
      return '<button type="button" class="dd-rx-pill' + (st.tier === t.id ? ' active' : '') + '" data-rx-tier="' + t.id + '">' + _escRx(t.label) + '</button>';
    }).join('');

    var curAnchor = st.anchor || 'all';
    var elemBtns = '<button type="button" class="dd-rx-pill' + (curAnchor === 'all' ? ' active' : '') + '" data-rx-anchor="all">' + (en ? 'All Anchors (8)' : '全部先手 (8)') + '</button>' + elemKeys.map(function (k) {
      var m = elemMap[k] || {};
      var active = curAnchor === k;
      var lbl = (m.icon || '') + (en ? ((RX_ELEM_EN[k] || k) + ' Anchor') : ((m.zh || m.name || k) + '先手'));
      return '<button type="button" class="dd-rx-pill' + (active ? ' active' : '') + '" data-rx-anchor="' + _escRx(k) + '" style="border-color:' + _escRx(active ? '#f6d483' : (m.color || 'rgba(255,255,255,0.2)')) + ';">' + _escRx(lbl) + '</button>';
    }).join('');

    var curDisc = st.discovery || 'all';
    var discBtns = [
      { id: 'all', label: en ? 'All Status' : '全部状态' },
      { id: 'discovered', label: en ? ('✅ Discovered (' + discCount + ')') : ('✅ 已探索 (' + discCount + ')') },
      { id: 'undiscovered', label: en ? ('○ Unseen (' + (allRx.length - discCount) + ')') : ('○ 未探索 (' + (allRx.length - discCount) + ')') }
    ].map(function (d) {
      return '<button type="button" class="dd-rx-pill' + (curDisc === d.id ? ' active' : '') + '" data-rx-disc="' + d.id + '">' + _escRx(d.label) + '</button>';
    }).join('');
    var clearBtn = (st.tier !== 'all' || curDisc !== 'all' || (st.anchor && st.anchor !== 'all') || (st.elements && st.elements.length))
      ? '<button type="button" class="dd-rx-pill" data-rx-reset="1">' + (en ? 'Reset' : '重置筛选') + '</button>'
      : '';

    var filterHtml = '<div class="dd-rx-filter-bar">' +
      '<div class="dd-rx-tier-row">' +
        '<div class="dd-rx-tier-group">' + tierBtns + discBtns + clearBtn + '</div>' +
        '<span class="dd-rx-count">' + (en ? ('Showing ' + filtered.length + ' / ' + allRx.length) : ('当前显示 ' + filtered.length + ' / ' + allRx.length)) + '</span>' +
      '</div>' +
      '<div class="dd-rx-elem-row">' + elemBtns + '</div>' +
    '</div>';

    var cardsHtml = filtered.length ? filtered.map(function (rx) {
      var isTriple = rx.req.length === 3;
      var formula = rx.req.map(function (k) {
        var m = elemMap[k] || {};
        var lbl = (m.icon || '') + (en ? (RX_ELEM_EN[k] || k) : (m.zh || m.name || k));
        return '<span class="dd-rx-echip" style="border-color:' + _escRx(m.color || 'rgba(255,255,255,0.2)') + ';">' + _escRx(lbl) + '</span>';
      }).join('<span style="color:#94a3b8;font-weight:800;">+</span>');
      var multStr = Number(rx.mult || 1).toFixed(2) + '×';
      var tierLabel = isTriple ? (en ? ('Triple ' + multStr) : ('三元素 ' + multStr)) : (en ? ('Dual ' + multStr) : ('双元素 ' + multStr));
      var addMeta = rx.addSt ? ((elemMap[rx.addSt] ? ((elemMap[rx.addSt].icon || '') + (en ? (RX_ELEM_EN[rx.addSt] || rx.addSt) : elemMap[rx.addSt].name)) : rx.addSt) + ' ×' + (rx.addN || 1)) : '';
      var metaParts = [];
      if (rx.rad && rx.rad > 0) metaParts.push((en ? 'AoE R' : '溅射半径 ') + rx.rad);
      if (addMeta) metaParts.push((en ? 'Inflicts: ' : '附加: ') + addMeta);
      var isDisc = Boolean(_discSet[rx.id] || _discSet[rx.name]);
      var discBadge = isDisc
        ? '<span class="dd-rx-disc-tag ok">' + (en ? '✅ Discovered' : '✅ 已探索') + '</span>'
        : '<span class="dd-rx-disc-tag">' + (en ? '○ Unseen' : '○ 未探索') + '</span>';
      return '<div class="dd-rx-card' + (isDisc ? ' discovered' : '') + '" style="--rx-col:' + _escRx(rx.color || '#f59e0b') + ';">' +
        '<div class="dd-rx-card-head">' +
          '<span class="dd-rx-name">' + _escRx(en ? (rx.en || rx.name) : rx.name) + ' ' + discBadge + '</span>' +
          '<span class="dd-rx-tier-badge' + (isTriple ? ' triple' : '') + '">' + _escRx(tierLabel) + '</span>' +
        '</div>' +
        '<div class="dd-rx-formula">' + formula + '</div>' +
        '<div class="dd-rx-desc">' + _escRx(en ? (rx.descEn || rx.desc || '') : (rx.desc || '')) + '</div>' +
        (metaParts.length ? '<div class="dd-rx-meta">' + metaParts.map(function (p) { return '<span>• ' + _escRx(p) + '</span>'; }).join('') + '</div>' : '') +
      '</div>';
    }).join('') : '<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12.5px;">' + (en ? 'No matching reactions for selected elements (max 3 elements).' : '当前元素组合无对应反应（最多同时选择 3 种元素）。') + '</div>';

    return rulesHtml + filterHtml + '<div class="dd-rx-grid">' + cardsHtml + '</div>';
  }

  function renderM5TacticsCodexHtml(en) {
    var parts = [];
    // 1. Live Coverage Strip from DDMechUiBridge
    var cov = (global && global.DDMechUiBridge && typeof global.DDMechUiBridge.getCoverageSummary === 'function')
      ? global.DDMechUiBridge.getCoverageSummary() : null;
    if (cov) {
      parts.push(
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding:8px 10px;border-radius:8px;background:rgba(15,23,42,0.86);border:1px solid rgba(250,204,21,0.34);font-size:11.5px;color:#fde68a;">' +
          '<span>⚔️ ' + (en ? 'Unique Gear' : '区域专属装备') + ' <b>' + escHtml(cov.gears || 140) + '</b></span>' +
          '<span>· 🏺 ' + (en ? 'Class Relics' : '职业圣契') + ' <b>' + escHtml(cov.relics || 15) + '</b></span>' +
          '<span>· 🛡️ ' + (en ? 'Set Mechs' : '套装机制') + ' <b>' + escHtml(cov.sets || 42) + '</b></span>' +
          '<span>· 👑 ' + (en ? 'Boss Archetypes' : '首领原型') + ' <b>' + escHtml(cov.bosses || 28) + '</b></span>' +
        '</div>'
      );
    }

    // 2. 6 Core M5 Tactical Primitives from DDCombatTooltip.KEYWORD_GLOSSARY
    var kwList = (global && global.DDCombatTooltip && Array.isArray(global.DDCombatTooltip.KEYWORD_GLOSSARY))
      ? global.DDCombatTooltip.KEYWORD_GLOSSARY : [];
    var m5Targets = ['滞空姿态', '战场格区', '延迟雷 / 延时炸弹', '双单位连携', '战斗姿态', '二阶段质变觉醒'];
    var m5Cards = [];
    for (var i = 0; i < m5Targets.length; i++) {
      var targetZh = m5Targets[i];
      var found = kwList.find(function (x) { return x && x.zh === targetZh; });
      if (found) {
        m5Cards.push(
          '<div class="dd-m5-codex-card" style="padding:7px 9px;border-radius:7px;background:rgba(20,27,45,0.88);border:1px solid rgba(56,189,248,0.34);">' +
            '<div style="font-weight:800;color:#7dd3fc;font-size:12px;margin-bottom:2px;">★ ' + escHtml(en ? found.en : found.zh) + '</div>' +
            '<div style="font-size:11.5px;color:#e2e8f0;line-height:1.4;">' + escHtml(en ? found.descEn : found.descZh) + '</div>' +
          '</div>'
        );
      }
    }
    if (m5Cards.length) {
      parts.push(
        '<div style="font-weight:800;color:#fde047;font-size:13px;margin:4px 0 6px;">' + (en ? '⚡ Battlefield Primitives & Stage-2 Awakening' : '⚡ 六大核心战场原语与二阶质变') + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:7px;margin-bottom:12px;">' + m5Cards.join('') + '</div>'
      );
    }

    // 3. 7 Apex Boss Independent Subrules from DDM5ApexBossSubrules.APEX_BOSS_SUBRULES
    var apexMap = (global && global.DDM5ApexBossSubrules && global.DDM5ApexBossSubrules.APEX_BOSS_SUBRULES) || null;
    if (apexMap) {
      var regionZh = Object.assign({
        rlyeh_abyss: '拉莱耶深渊',
        northern_frost: '极北霜林',
        mediterranean_hades: '冥府地中海',
        ancient_cradle: '古文明摇篮',
        celtic_mists: '凯尔特迷雾',
        yomi_hyakki: '黄泉百鬼',
        mesoamerica_eclipse: '中美洲日蚀'
      }, (global && global.DDMechUiBridge && global.DDMechUiBridge.REGION_ZH) || {});
      var regionEn = {
        rlyeh_abyss: "R'lyeh Abyss",
        northern_frost: 'Northern Frost',
        mediterranean_hades: 'Mediterranean Hades',
        ancient_cradle: 'Ancient Cradle',
        celtic_mists: 'Celtic Mists',
        yomi_hyakki: 'Yomi Hyakki',
        mesoamerica_eclipse: 'Mesoamerica Eclipse'
      };
      var apexIds = Object.keys(apexMap);
      var apexCards = apexIds.map(function (bid) {
        var sp = apexMap[bid];
        var regLabel = en ? (regionEn[sp.region] || sp.region || '') : (regionZh[sp.region] || sp.region || '');
        var titleTxt = en ? (sp.titleEn || sp.titleZh) : sp.titleZh;
        var ruleTxt = en ? (sp.ruleEn || sp.ruleZh) : sp.ruleZh;
        var counterTxt = en ? (sp.counterEn || sp.counterZh) : sp.counterZh;
        return (
          '<div class="dd-m5-codex-card" style="padding:7px 9px;border-radius:7px;background:rgba(30,14,24,0.9);border:1px solid rgba(248,113,113,0.4);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px;">' +
              '<strong style="color:#fde68a;font-size:12px;">👑 ' + escHtml(titleTxt) + '</strong>' +
              '<span style="font-size:10.5px;color:#fca5a5;">' + escHtml(regLabel) + '</span>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#f1f5f9;line-height:1.38;">' + escHtml(ruleTxt) + '</div>' +
            '<div style="font-size:11px;color:#86efac;margin-top:2px;">' + (en ? '💡 Counter: ' : '💡 反制：') + escHtml(counterTxt) + '</div>' +
          '</div>'
        );
      });
      parts.push(
        '<div style="font-weight:800;color:#fca5a5;font-size:13px;margin:4px 0 6px;">' + (en ? '👑 7 Apex Boss Independent Subrules' : '👑 七大区域关底首领独立子规则速查') + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' + apexCards.join('') + '</div>'
      );
    }

    return '<div class="dd-m5-tactics-codex" data-m5-tactics-codex="1" style="padding:10px 14px 14px;">' + parts.join('') + '</div>';
  }

  function mountReactionCodex(defaultTab) {
    if (typeof document === 'undefined') return false;
    injectRxCodexStyles();
    var modal = document.getElementById('glossaryModal');
    var body = document.getElementById('glossaryBody');
    if (!modal || !body || !body.parentNode) return false;
    var sheet = body.parentNode;
    var tabs = document.getElementById('ddGlossaryTabs');
    var panel = document.getElementById('ddRxCodexPanel');
    var en = isEnglish();
    if (!tabs) {
      tabs = document.createElement('div');
      tabs.id = 'ddGlossaryTabs';
      tabs.className = 'dd-glossary-tabs';
      sheet.insertBefore(tabs, body);
      tabs.addEventListener('click', function (ev) {
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('[data-glossary-tab]') : null;
        if (!btn) return;
        _rxCodexState.tab = btn.getAttribute('data-glossary-tab') || 'glossary';
        mountReactionCodex(_rxCodexState.tab);
      });
    }
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'ddRxCodexPanel';
      panel.className = 'dd-rx-panel';
      sheet.appendChild(panel);
      panel.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('[data-rx-tier],[data-rx-disc],[data-rx-anchor],[data-rx-elem],[data-rx-reset]') : null;
        if (!t) return;
        if (t.hasAttribute('data-rx-reset')) {
          _rxCodexState.tier = 'all'; _rxCodexState.discovery = 'all';
          _rxCodexState.anchor = 'all';
          _rxCodexState.elements = [];
        } else if (t.hasAttribute('data-rx-anchor')) {
          _rxCodexState.anchor = t.getAttribute('data-rx-anchor') || 'all';
        } else if (t.hasAttribute('data-rx-disc')) {
          _rxCodexState.discovery = t.getAttribute('data-rx-disc') || 'all';
        } else if (t.hasAttribute('data-rx-tier')) {
          _rxCodexState.tier = t.getAttribute('data-rx-tier') || 'all';
        } else if (t.hasAttribute('data-rx-elem')) {
          var ek = t.getAttribute('data-rx-elem');
          var idx = _rxCodexState.elements.indexOf(ek);
          if (idx !== -1) _rxCodexState.elements.splice(idx, 1);
          else {
            if (_rxCodexState.elements.length >= 3) _rxCodexState.elements.shift();
            _rxCodexState.elements.push(ek);
          }
        }
        panel.innerHTML = renderReactionCodexHtml(_rxCodexState);
      });
    }
    if (defaultTab === 'glossary' || defaultTab === 'reactions' || defaultTab === 'm5_mechs') _rxCodexState.tab = defaultTab;
    var curTab = _rxCodexState.tab;
    var isRx = curTab === 'reactions';
    var isM5 = curTab === 'm5_mechs';
    tabs.innerHTML =
      '<button type="button" class="dd-glossary-tab' + (!isRx && !isM5 ? ' active' : '') + '" data-glossary-tab="glossary">' + (en ? '📖 Combat Glossary' : '📖 基础术语说明') + '</button>' +
      '<button type="button" class="dd-glossary-tab' + (isRx ? ' active' : '') + '" data-glossary-tab="reactions">' + (en ? '⚗️ 48 Elemental Reactions' : '⚗️ 48 元素反应图鉴') + '</button>' +
      '<button type="button" class="dd-glossary-tab' + (isM5 ? ' active' : '') + '" data-glossary-tab="m5_mechs">' + (en ? '⚔️ Tactics & Apex Bosses' : '⚔️ 战术原语与关底律') + '</button>';
    body.style.display = (isRx || isM5) ? 'none' : '';
    if (isRx) {
      panel.classList.add('active');
      panel.innerHTML = renderReactionCodexHtml(_rxCodexState);
    } else if (isM5) {
      panel.classList.add('active');
      panel.innerHTML = renderM5TacticsCodexHtml(en);
    } else {
      panel.classList.remove('active');
    }
    return true;
  }


  /* ==================== C9-1: Expedition Pre-Flight Readiness Strip ==================== */
  function computeExpeditionReadiness(gameState) {
    var g = gameState || (global && global.DDAppState && global.DDAppState.G) || (global && global.G) || null;
    var roster = (g && Array.isArray(g.roster)) ? g.roster : [];
    var partyUids = (g && Array.isArray(g.partyUids) && g.partyUids.length) ? g.partyUids : ((g && Array.isArray(g.party)) ? g.party : []);
    var active = [];
    for (var i = 0; i < partyUids.length; i++) {
      for (var j = 0; j < roster.length; j++) {
        if (roster[j] && roster[j].uid === partyUids[i]) { active.push(roster[j]); break; }
      }
    }
    var lowHp = 0, highStress = 0;
    for (var k = 0; k < active.length; k++) {
      var h = active[k];
      var maxHp = Math.max(1, Number((h.stats && h.stats.maxHp) || h.maxHp || 40));
      var hp = Number(h.hp != null ? h.hp : maxHp);
      var stress = Number(h.stress || 0);
      if ((hp / maxHp) < 0.65) lowHp++;
      if (stress >= 60) highStress++;
    }
    var sup = (g && g.supplies && typeof g.supplies === 'object') ? g.supplies : {};
    var food = Number(sup.food != null ? sup.food : ((g && g.exp && g.exp.food != null) ? g.exp.food : ((g && g.food != null) ? g.food : 6)));
    var torch = Number(sup.torch != null ? sup.torch : ((g && g.torches != null) ? g.torches : ((g && g.exp && g.exp.torches != null) ? g.exp.torches : 0)));
    var warnings = [];
    if (active.length < 4) warnings.push('party_incomplete');
    if (lowHp > 0) warnings.push('low_hp');
    if (highStress > 0) warnings.push('high_stress');
    if (food <= 0 || torch <= 0) warnings.push('low_supplies');
    return {
      ready: warnings.length === 0,
      partyCount: active.length,
      lowHpCount: lowHp,
      highStressCount: highStress,
      food: food,
      torch: torch,
      warnings: warnings
    };
  }

  function renderReadinessStripHtml(readiness, forceEn) {
    var r = readiness || computeExpeditionReadiness();
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var pills = [];
    pills.push('<span class="dd-ready-pill ' + (r.partyCount >= 4 ? 'ok' : 'warn') + '">' +
      (en ? ('👥 Squad ' + r.partyCount + '/4') : ('👥 编队 ' + r.partyCount + '/4')) + '</span>');
    if (r.lowHpCount > 0) {
      pills.push('<span class="dd-ready-pill warn">' + (en ? ('❤️ ' + r.lowHpCount + ' Low HP') : ('❤️ ' + r.lowHpCount + ' 名残血')) + '</span>');
    }
    if (r.highStressCount > 0) {
      pills.push('<span class="dd-ready-pill warn">' + (en ? ('🧠 ' + r.highStressCount + ' High Stress') : ('🧠 ' + r.highStressCount + ' 名高压')) + '</span>');
    }
    if (r.food <= 0 || r.torch <= 0) {
      pills.push('<span class="dd-ready-pill warn">' + (en ? ('🎒 Supplies: 🍖' + r.food + ' 🔥' + r.torch) : ('🎒 补给不足: 🍖' + r.food + ' 🔥' + r.torch)) + '</span>');
    }
    if (r.ready) {
      pills.push('<span class="dd-ready-pill ok">' + (en ? '✅ Ready to Embark' : '✅ 状态完备可出征') + '</span>');
    }
    return '<div class="dd-ready-strip">' + pills.join('') + '</div>';
  }

  function syncExpeditionReadinessStrip() {
    if (typeof document === 'undefined') return false;
    if (!document.getElementById('ddReadyStripStyle')) {
      var st = document.createElement('style');
      st.id = 'ddReadyStripStyle';
      st.textContent = '.dd-ready-strip{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;margin:6px 0;border-radius:8px;background:rgba(18,15,24,0.86);border:1px solid rgba(198,162,92,0.28);font-size:11.5px;font-weight:700;}.dd-ready-pill{padding:2px 8px;border-radius:999px;border:1px solid rgba(255,255,255,0.14);}.dd-ready-pill.ok{background:rgba(34,197,94,0.18);border-color:rgba(74,222,128,0.45);color:#bbf7d0;}.dd-ready-pill.warn{background:rgba(245,158,11,0.2);border-color:rgba(251,191,36,0.55);color:#fde68a;}.dd-synergy-strip,.dd-meta-codex,.dd-respite-plan{display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:4px 8px;margin:4px 0 0;border-radius:7px;background:rgba(16,13,24,0.84);border:1px solid rgba(167,139,250,0.28);font-size:10.5px;line-height:1.3;color:#e4ddf5;}.dd-syn-tier,.dd-mc-rank,.dd-rp-title{font-weight:900;color:#fde68a;white-space:nowrap;}.dd-synergy-strip.tier-S .dd-syn-tier{color:#86efac;}.dd-mc-pill{padding:1px 6px;border-radius:999px;background:rgba(255,255,255,0.07);color:#cbd5e1;font-weight:700;}.dd-respite-plan.warn{border-color:rgba(251,191,36,0.5);background:rgba(36,22,14,0.88);}';
      document.head.appendChild(st);
    }
    var sec = document.getElementById('secExpedition');
    if (!sec) return false;
    var host = document.getElementById('ddExpeditionReadinessHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'ddExpeditionReadinessHost';
      sec.insertBefore(host, sec.firstChild);
    }
    var _gNow = global.G || {};
    var _pUids = Array.isArray(_gNow.partyUids) ? _gNow.partyUids : (Array.isArray(_gNow.party) ? _gNow.party : []);
    var _pHeroes = _pUids.map(function (uid) { return (_gNow.roster || []).find(function (h) { return h && h.uid === uid; }); }).filter(Boolean);
    var _synHtml = (_pHeroes.length ? renderSquadSynergyHtml(computeSquadSynergySummary(_pHeroes)) : '') +
      (_pHeroes.length && global.DDBuildSynergyRadar && typeof global.DDBuildSynergyRadar.renderSquadSynergyRadarHtml === 'function'
        ? global.DDBuildSynergyRadar.renderSquadSynergyRadarHtml(_pHeroes)
        : '');
    var _metaHtml = renderMetaCollectionHtml(computeMetaCollectionProgress(_gNow));
    var _selReg = (global.G && (global.G.selectedRegion || (global.G.exp && global.G.exp.regionId))) || '';
    var _mAdvice = _selReg ? computeRegionMatchupAdvice(_pHeroes, _selReg) : null;
    var _matchupHtml = _mAdvice ? renderRegionMatchupHtml(_mAdvice) : '';
    var _swapAdv = (_pHeroes.length && Array.isArray(_gNow.roster)) ? suggestRosterSwapForRegion(_pHeroes, _gNow.roster, _selReg) : null;
    var _swapHtml = (_swapAdv && _swapAdv.shouldSwap && _swapAdv.summaryText)
      ? '<div class="dd-swap-tip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(16,32,24,0.84);border:1px solid rgba(74,222,128,0.34);font-size:10.5px;color:#bbf7d0;">' + escHtml(_swapAdv.summaryText) + '</div>'
      : '';
    var _supLoad = _selReg ? computeSmartSupplyLoadout(_selReg, (_gNow.selectedDifficulty || 'apprentice'), (_gNow.selectedLength || 'short'), (_gNow.gold != null ? _gNow.gold : 9999)) : null;
    var _supHtml = (_supLoad && _supLoad.summaryText)
      ? '<div class="dd-smart-supply-tip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(20,24,36,0.84);border:1px solid rgba(56,189,248,0.30);font-size:10.5px;color:#bae6fd;">' + escHtml(_supLoad.summaryText) + '</div>'
      : '';
    var _nudge = (global.DDRetention && typeof global.DDRetention.computeNextMilestoneNudge === 'function')
      ? global.DDRetention.computeNextMilestoneNudge({
          discoveredReactions: _gNow.discoveredReactions || [],
          maxAbyssDepth: _gNow.maxAbyssDepth || _gNow.abyssDepth || 0,
          bountiesCompletedTotal: _gNow.bountiesCompletedTotal || 0,
          maxedHeroesCount: (_gNow.roster || []).filter(function (h) { return h && Number(h.level || 1) >= 5; }).length
        })
      : null;
    var _nudgeHtml = (_nudge && _nudge.nudgeText)
      ? '<div class="dd-milestone-nudge" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(30,20,42,0.84);border:1px solid rgba(192,132,252,0.30);font-size:10.5px;color:#e9d5ff;">' + escHtml(_nudge.nudgeText) + '</div>'
      : '';
    var _formAdv = (_pHeroes.length >= 2 && typeof global.computeOptimalFormationOrder === 'function')
      ? global.computeOptimalFormationOrder(_pHeroes)
      : null;
    var _formHtml = (_formAdv && _formAdv.shouldReorder && _formAdv.summaryText)
      ? '<div class="dd-formation-tip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(40,26,14,0.88);border:1px solid rgba(251,191,36,0.45);font-size:10.5px;color:#fde68a;">' + escHtml(_formAdv.summaryText) + '</div>'
      : '';
    var _scorecard = (_pHeroes.length && typeof computePreEmbarkScorecard === 'function')
      ? computePreEmbarkScorecard(_pHeroes, _gNow, _selReg)
      : null;
    var _scoreHtml = (_scorecard && _scorecard.summaryText)
      ? '<div class="dd-embark-scorecard" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(24,20,38,0.88);border:1px solid rgba(129,140,248,0.42);font-size:10.5px;color:#c7d2fe;">' + escHtml(_scorecard.summaryText) + '</div>'
      : '';
    var _scout = (_selReg && typeof global.scoutRegionBestiaryProfile === 'function' && Array.isArray(global.DD_MONSTERS))
      ? global.scoutRegionBestiaryProfile(_selReg, global.DD_MONSTERS)
      : null;
    var _scoutHtml = (_scout && _scout.summaryText)
      ? '<div class="dd-region-scout-tip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(16,28,36,0.88);border:1px solid rgba(56,189,248,0.38);font-size:10.5px;color:#bae6fd;">' + escHtml(_scout.summaryText) + '</div>'
      : '';
    var _elemCov = (_pHeroes.length && global.DDCombat && typeof global.DDCombat.computePartyElementCoverageMatrix === 'function')
      ? global.DDCombat.computePartyElementCoverageMatrix(_pHeroes)
      : null;
    var _elemCovHtml = (_elemCov && _elemCov.summaryText)
      ? '<div class="dd-elem-cov-strip" style="margin:4px 0 0;padding:4px 8px;border-radius:7px;background:rgba(22,18,38,0.88);border:1px solid rgba(56,189,248,0.34);font-size:10.5px;color:#bae6fd;">' + escHtml(_elemCov.summaryText) + '</div>'
      : '';
    var _bossEn = isEnglish();
    var _bossDossier = (_selReg && typeof global.getRegionBossDossier === 'function') ? global.getRegionBossDossier(_selReg, { forceEn: _bossEn }) : null;
    var _bossCard = (_bossDossier && typeof renderBossDossierHtml === 'function') ? renderBossDossierHtml(_bossDossier, { forceEn: _bossEn }) : '';
    var _bossWrapHtml = _bossCard
      ? '<details class="dd-boss-dossier-wrap" style="margin:4px 0 0;font-size:10.5px;color:#fde68a;"><summary style="cursor:pointer;font-weight:800;">' + (isEnglish() ? '💀 Regional Boss Dossier & Exclusive Implicits' : '💀 区域首领档案与专属底材（点击展开）') + '</summary>' + _bossCard + '</details>'
      : '';
    var _weeklyCard = (typeof renderWeeklyDigestAndMilestonesHtml === 'function') ? renderWeeklyDigestAndMilestonesHtml(_gNow) : '';
    var _weeklyWrapHtml = _weeklyCard
      ? '<details class="dd-weekly-wrap" style="margin:4px 0 0;font-size:10.5px;color:#86efac;"><summary style="cursor:pointer;font-weight:800;">' + (isEnglish() ? '🗓️ Weekly Progress & Mastery Milestones' : '🗓️ 每周征程与里程碑总览（点击展开）') + '</summary>' + _weeklyCard + '</details>'
      : '';
    host.innerHTML = renderReadinessStripHtml(computeExpeditionReadiness()) + _scoreHtml + _elemCovHtml + _scoutHtml + _synHtml + _matchupHtml + _formHtml + _swapHtml + _supHtml + _nudgeHtml + _metaHtml + _bossWrapHtml + _weeklyWrapHtml;
    if (!document.getElementById('ddC9MobileStyle')) {
      var mst = document.createElement('style');
      mst.id = 'ddC9MobileStyle';
      mst.textContent = '.dd-ob-strip{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;margin:4px 0 6px;border-radius:8px;background:rgba(16,14,26,0.88);border:1px solid rgba(125,211,252,0.34);font-size:11px;}.dd-ob-title{font-weight:900;color:#7dd3fc;white-space:nowrap;}.dd-ob-steps{display:flex;flex-wrap:wrap;gap:5px;flex:1;}.dd-ob-step{padding:2px 7px;border-radius:999px;background:rgba(255,255,255,0.06);color:#e2dcf2;}.dd-ob-step.done{background:rgba(34,197,94,0.18);color:#86efac;}.dd-ob-close{background:transparent;border:1px solid rgba(255,255,255,0.2);color:#cbd5e1;border-radius:6px;padding:2px 7px;font-size:10.5px;cursor:pointer;}@media(max-width:900px){.dd-ob-close,.eq-equip-btns button,.curio-sup-btn{min-height:44px;}}';
      document.head.appendChild(mst);
    }
    var obHost = document.getElementById('ddOnboardingHost');
    if (!obHost && sec) {
      obHost = document.createElement('div');
      obHost.id = 'ddOnboardingHost';
      sec.insertBefore(obHost, host.nextSibling);
    }
    if (obHost) {
      var obHtml = renderOnboardingStripHtml(getOnboardingChecklist());
      obHost.innerHTML = obHtml;
      obHost.style.display = obHtml ? '' : 'none';
      var dBtn = obHost.querySelector ? obHost.querySelector('[data-ob-dismiss]') : null;
      if (dBtn) dBtn.onclick = dismissOnboarding;
    }
    return true;
  }


  // ===== C7-1: TORCHLIGHT TENSION & CURIO RISK-REWARD HELPER =====
  var TORCH_TENSION_TIERS = [
    { id: 'radiant', min: 76, zh: '炽明火光', en: 'Radiant Light', lootBonusPct: 0, enemyCritPct: 0, stressPct: 0, level: 'calm', color: '#fde68a',
      zhDesc: '侦察提升 · 常规战利品 · 压力平稳', enDesc: 'High Scout · Standard Loot · Calm Stress' },
    { id: 'dim', min: 51, zh: '微暗余晖', en: 'Dim Glow', lootBonusPct: 10, enemyCritPct: 3, stressPct: 10, level: 'watchful', color: '#fcd34d',
      zhDesc: '战利品+10% · 敌暴击+3% · 压力+10%', enDesc: 'Loot +10% · Enemy Crit +3% · Stress +10%' },
    { id: 'shadowy', min: 26, zh: '幽影逼近', en: 'Shadowy Dread', lootBonusPct: 25, enemyCritPct: 6, stressPct: 22, level: 'tense', color: '#fb923c',
      zhDesc: '战利品+25% · 敌暴击+6% · 压力+22%', enDesc: 'Loot +25% · Enemy Crit +6% · Stress +22%' },
    { id: 'dark', min: 1, zh: '深渊暗夜', en: 'Pitch Dark', lootBonusPct: 45, enemyCritPct: 10, stressPct: 35, level: 'critical', color: '#f87171',
      zhDesc: '战利品+45% · 敌暴击+10% · 压力+35%', enDesc: 'Loot +45% · Enemy Crit +10% · Stress +35%' },
    { id: 'blackout', min: -999, zh: '熄火绝境', en: 'Blackout Abyss', lootBonusPct: 65, enemyCritPct: 15, stressPct: 50, level: 'critical', color: '#ef4444',
      zhDesc: '极高掉落+65% · 敌暴击+15% · 压力+50%', enDesc: 'Max Loot +65% · Enemy Crit +15% · Stress +50%' }
  ];

  var SUPPLY_KEY_TO_BAG = {
    holy_water: { bagKey: 'holywater', zh: '圣水', en: 'Holy Water' },
    skeleton_key: { bagKey: 'key', zh: '万能钥匙', en: 'Skeleton Key' },
    herb: { bagKey: 'herbs', zh: '药草', en: 'Medicinal Herbs' },
    torch: { bagKey: 'torch', zh: '火把', en: 'Torch' },
    bandage: { bagKey: 'bandage', zh: '绷带', en: 'Bandage' }
  };

  function getTorchTensionSpec(torch, avgStress, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var t = Math.max(0, Math.min(100, Number(torch == null ? 100 : torch)));
    var st = Math.max(0, Math.min(200, Number(avgStress || 0)));
    var tier = TORCH_TENSION_TIERS[TORCH_TENSION_TIERS.length - 1];
    for (var i = 0; i < TORCH_TENSION_TIERS.length; i++) {
      if (t >= TORCH_TENSION_TIERS[i].min) { tier = TORCH_TENSION_TIERS[i]; break; }
    }
    var stressAlert = st >= 75 ? 'critical' : (st >= 45 ? 'tense' : 'calm');
    var combinedLevel = (tier.level === 'critical' || stressAlert === 'critical')
      ? 'critical'
      : ((tier.level === 'tense' || stressAlert === 'tense') ? 'tense' : tier.level);
    return {
      torch: Math.round(t),
      avgStress: Math.round(st),
      tierId: tier.id,
      label: en ? tier.en : tier.zh,
      desc: en ? tier.enDesc : tier.zhDesc,
      lootBonusPct: tier.lootBonusPct,
      enemyCritPct: tier.enemyCritPct,
      stressPct: tier.stressPct,
      tensionLevel: combinedLevel,
      color: tier.color,
      recommendTorch: t <= 50
    };
  }

  function renderTorchTensionPillHtml(torch, avgStress, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var spec = getTorchTensionSpec(torch, avgStress, en);
    var icon = spec.tensionLevel === 'critical' ? '🔥⚠️' : (spec.tensionLevel === 'tense' ? '🕯️' : '🔆');
    var tip = spec.recommendTorch
      ? (en ? ' · Consider lighting a Torch or embrace high-loot risk' : ' · 可点燃火把稳压或搏高掉落')
      : '';
    return '<div class="dd-tension-pill lvl-' + spec.tensionLevel + '" data-torch-tier="' + spec.tierId + '" title="' + escHtml(spec.desc + tip) + '">' +
      '<span class="dd-tp-head" style="color:' + spec.color + '">' + icon + ' ' + escHtml(spec.label) + ' (' + spec.torch + ')</span>' +
      '<span class="dd-tp-meta">' + escHtml(spec.desc) + '</span>' +
      '</div>';
  }

  function getCurioRiskHint(curio, supplies, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var bag = (supplies && typeof supplies === 'object') ? supplies : {};
    var prefs = [];
    if (global.DDSystems && typeof global.DDSystems.getCurioPreferredSupplies === 'function' && curio) {
      prefs = global.DDSystems.getCurioPreferredSupplies(curio) || [];
    } else if (curio && Array.isArray(curio.preferredSupplies)) {
      prefs = curio.preferredSupplies.slice();
    }
    var owned = [];
    var missing = [];
    for (var i = 0; i < prefs.length; i++) {
      var p = prefs[i];
      var meta = SUPPLY_KEY_TO_BAG[p] || { bagKey: p, zh: p, en: p };
      var cnt = Number(bag[meta.bagKey] || bag[p] || 0);
      var entry = { id: p, bagKey: meta.bagKey, label: en ? meta.en : meta.zh, count: cnt };
      if (cnt > 0) owned.push(entry);
      else missing.push(entry);
    }
    var riskLevel = owned.length > 0 ? 'safe_match' : (prefs.length > 0 ? 'missing_supply' : 'unknown');
    var summary = '';
    if (riskLevel === 'safe_match') {
      var names = owned.map(function (x) { return x.label + '(' + x.count + ')'; }).join(' / ');
      summary = en
        ? ('Safe Match Ready: Use ' + names + ' for guaranteed reward; bare-handed touch risks traps or stress.')
        : ('稳妥化解就绪：使用【' + names + '】可保底获益；徒手触碰存在暗伤/增压风险。');
    } else if (riskLevel === 'missing_supply') {
      var mNames = missing.map(function (x) { return x.label; }).join(' / ');
      summary = en
        ? ('High Risk Bare-Handed: Best countered with ' + mNames + ' (not in bag). Skip safely or gamble.')
        : ('徒手高风险：此类奇物克制补给为【' + mNames + '】（当前缺货），可绕过保稳或搏概率收益。');
    } else {
      summary = en
        ? 'Uncertain Curio: Bare-handed touch has mixed odds of loot or stress.'
        : '未知奇物：徒手调查收益与风险并存，可结合队伍压力决定是否绕过。';
    }
    var badgeHtml = '<div class="dd-curio-risk-banner risk-' + riskLevel + '">' +
      '<span class="dd-cr-tag">' + (riskLevel === 'safe_match' ? (en ? '✅ Safe Supply Match' : '✅ 补给稳妥化解') : (en ? '⚠️ Risk-Reward Alert' : '⚠️ 风险收益提示')) + '</span>' +
      '<span class="dd-cr-msg">' + escHtml(summary) + '</span></div>';
    return {
      riskLevel: riskLevel,
      preferredIds: prefs,
      matchedOwned: owned,
      missingRecommended: missing,
      summary: summary,
      badgeHtml: badgeHtml
    };
  }

  function syncDungeonTensionHud() {
    if (typeof document === 'undefined') return false;
    if (!document.getElementById('ddC7TensionStyle')) {
      var st = document.createElement('style');
      st.id = 'ddC7TensionStyle';
      st.textContent = '.dd-tension-pill{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;background:rgba(16,12,24,0.88);border:1px solid rgba(198,162,92,0.34);font-size:11px;line-height:1.25;margin-left:6px;}.dd-tension-pill.lvl-tense{border-color:rgba(251,146,60,0.65);}.dd-tension-pill.lvl-critical{border-color:rgba(248,113,113,0.85);background:rgba(48,12,18,0.9);}.dd-tp-head{font-weight:800;}.dd-tp-meta{color:#d7cee8;font-size:10.5px;}.dd-torch-tension-sub{font-size:11px;line-height:1.15;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px;opacity:0.95;}@media(max-width:900px){.dd-torch-tension-sub{max-width:128px;font-size:8.5px;}}.dd-curio-risk-banner{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 8px;padding:6px 9px;border-radius:8px;font-size:11px;line-height:1.35;background:rgba(22,16,32,0.86);border:1px solid rgba(251,191,36,0.45);color:#fde68a;}.dd-curio-risk-banner.risk-safe_match{border-color:rgba(74,222,128,0.55);color:#bbf7d0;background:rgba(14,34,26,0.84);}.dd-cr-tag{font-weight:900;white-space:nowrap;}.dd-cr-msg{color:#e7e1f4;}';
      document.head.appendChild(st);
    }
    var g = global.G;
    if (!g || !g.exp) return false;
    var active = (g.partyUids || []).map(function (uid) {
      return (g.roster || []).find(function (h) { return h && h.uid === uid; });
    }).filter(Boolean);
    var avgStress = active.length
      ? active.reduce(function (s, h) { return s + Number(h.stress || 0); }, 0) / active.length
      : 0;
    var torchAnchor = document.getElementById('btnStageTorch') || document.getElementById('stageTorchBag') || document.querySelector('.torch-pill');
    if (torchAnchor) {
      var tSpec = getTorchTensionSpec(g.exp.torch, avgStress);
      if (torchAnchor.setAttribute) {
        torchAnchor.setAttribute('data-torch-tension', tSpec.tensionLevel);
        torchAnchor.setAttribute('title', tSpec.label + ' (' + tSpec.torch + ') · ' + tSpec.desc);
      }
      var torchHost = document.getElementById('ddTorchTensionHost');
      if (!torchHost) {
        torchHost = document.createElement('div');
        torchHost.id = 'ddTorchTensionHost';
        torchHost.className = 'dd-torch-tension-sub';
        torchAnchor.appendChild(torchHost);
      }
      var _retAdv = (global.DDSystems && typeof global.DDSystems.computeDungeonRetreatAdvisor === 'function')
        ? global.DDSystems.computeDungeonRetreatAdvisor(g.exp, active)
        : null;
      var _retTag = (_retAdv && _retAdv.action)
        ? (' · <span class="dd-retreat-tag act-' + escHtml(_retAdv.action) + '">' + escHtml(_retAdv.action === 'EXTRACT_NOW' ? (isEnglish() ? '🏃Extract' : '🏃建议撤退') : (_retAdv.action === 'CAMP_FIRST' ? (isEnglish() ? '⛺Camp' : '⛺先扎营') : (isEnglish() ? '⚔️Push' : '⚔️可推进'))) + '</span>')
        : '';
      if (_retAdv && _retAdv.reason && torchAnchor.setAttribute) {
        torchAnchor.setAttribute('data-retreat-action', _retAdv.action || '');
      }
      torchHost.innerHTML = '<span class="dd-tts-lvl lvl-' + tSpec.tensionLevel + '" style="color:' + tSpec.color + '">' + escHtml(tSpec.desc) + '</span>' + _retTag;
    }
    var propCard = document.querySelector('.corridor-prop-box .prop-card');
    if (propCard && document.getElementById('btnCurioTouch') && !propCard.querySelector('.dd-curio-risk-banner')) {
      var map = g.exp.map;
      var corr = map && map.corridors ? map.corridors.find(function (c) { return c.id === map.corridorId; }) : null;
      var tile = corr && corr.tiles ? corr.tiles[map.tileIdx] : null;
      if (tile && tile.curio) {
        var hint = getCurioRiskHint(tile.curio, g.exp.supplies);
        var descEl = propCard.querySelector('.prop-desc');
        if (descEl) {
          var _bHtml = String(hint.badgeHtml || '').replace(/(\d+%\s*[^·，,、<>]{1,10})/g, '<span class="dd-curio-prob-badge">$1</span>');
          descEl.insertAdjacentHTML('afterend', _bHtml);
        }
      }
    }
    if (propCard && !propCard.querySelector('.dd-respite-plan')) {
      var rPlan = computeRespiteRecoveryPlan(active, g.exp.supplies, g.exp.torch);
      if (rPlan.needsRespite) {
        propCard.insertAdjacentHTML('beforeend', renderRespitePlanHtml(rPlan));
      }
    }
    return true;
  }


  // ===== C8-1: GEAR COMPARISON DELTA PILLS =====
  var EQUIP_LOWER_IS_BETTER = {
    stressTakenPct: 1,
    critTakenPct: 1,
    rxSelfStress: 1,
    actSelfHpPct: 1
  };

  var EQUIP_STAT_LABELS = {
    atk: ['攻击', 'ATK'],
    def: ['护甲', 'DEF'],
    hp: ['生命', 'HP'],
    maxHp: ['生命上限', 'MaxHP'],
    spd: ['速度', 'SPD'],
    crit: ['暴击', 'CRIT'],
    dodge: ['闪避', 'DODGE'],
    acc: ['命中', 'ACC'],
    healPower: ['治疗强度', 'HEAL'],
    stressResist: ['抗压', 'STR-RES'],
    stressTakenPct: ['受压', 'STR-IN'],
    critTakenPct: ['被暴击', 'CRIT-IN'],
    effectDurBonus: ['效果回合', 'EFF-DUR'],
    effectStackBonus: ['叠层上限', 'MAX-STK'],
    hotBonusPct: ['持续治疗', 'HoT%'],
    shieldBonusPct: ['护盾效能', 'SHD%'],
    prot: ['减伤', 'PROT'],
    dmgPct: ['伤害%', 'DMG%'],
    statusPotency: ['异常效能', 'POTENCY'],
    critDmg: ['暴击伤害', 'CRIT-DMG'],
    armorPen: ['护甲穿透', 'ARMOR-PEN'],
    lifesteal: ['生命偷取', 'LIFESTEAL'],
    skillHaste: ['技能极速', 'HASTE'],
    procRate: ['触发率', 'PROC%'],
    res_bleed: ['流血抗性', 'BLEED-RES'],
    res_blight: ['瘟疫抗性', 'BLIGHT-RES'],
    res_burn: ['灼烧抗性', 'BURN-RES'],
    res_stun: ['眩晕抗性', 'STUN-RES'],
    res_debuff: ['减益抗性', 'DEBUFF-RES'],
    res_move: ['位移抗性', 'MOVE-RES'],
    res_death: ['死门抗性', 'DD-RES'],
    deathblowResist: ['死门抗性', 'DD-RES'],
    executeBonus: ['斩杀增伤', 'EXEC%'],
    bonusVsMarked: ['对标记增伤', 'MARKED%'],
    armorPierce: ['破甲穿透', 'PIERCE'],
    goldBonus: ['金币加成', 'GOLD%'],
    healPct: ['治疗效果', 'HEAL%'],
    lowLightCrit: ['低亮暴击', 'DARK-CRIT'],
    lowLightDmg: ['低亮增伤', 'DARK-DMG'],
    reactDmgPct: ['反应伤害', 'REACT%'],
    riposteBonus: ['反击增伤', 'RIPOSTE%'],
    virtueBonus: ['美德率', 'VIRTUE%'],
    onHitElem: ['命中附魔', 'IMBUE']
  };

  function ensureEquipDeltaStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddC8EquipDeltaStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddC8EquipDeltaStyle';
    st.textContent = '.dd-eq-cmp{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:3px;font-size:10px;line-height:1.3;}.dd-eq-verdict{padding:1px 6px;border-radius:999px;font-weight:800;border:1px solid rgba(255,255,255,0.16);}.dd-eq-verdict.v-upgrade{background:rgba(34,197,94,0.18);border-color:rgba(74,222,128,0.5);color:#86efac;}.dd-eq-verdict.v-tradeoff{background:rgba(245,158,11,0.18);border-color:rgba(251,191,36,0.5);color:#fde68a;}.dd-eq-verdict.v-downgrade{background:rgba(239,68,68,0.18);border-color:rgba(248,113,113,0.5);color:#fca5a5;}.dd-eq-verdict.v-equal{background:rgba(148,163,184,0.15);border-color:rgba(148,163,184,0.35);color:#cbd5e1;}.dd-eq-dpill{padding:1px 5px;border-radius:6px;font-weight:700;white-space:nowrap;}.dd-eq-dpill.good{background:rgba(20,83,45,0.52);color:#86efac;border:1px solid rgba(74,222,128,0.38);}.dd-eq-dpill.bad{background:rgba(127,29,29,0.52);color:#fca5a5;border:1px solid rgba(248,113,113,0.38);}';
    document.head.appendChild(st);
  }

  function computeEquipComparisonDeltas(candidateStats, currentStats, opts) {
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var statZh = (opts && opts.statZhMap) || global.STAT_ZH || {};
    var effNew = (candidateStats && typeof candidateStats === 'object') ? candidateStats : {};
    var effCur = (currentStats && typeof currentStats === 'object') ? currentStats : {};
    var keySet = {};
    Object.keys(effNew).forEach(function (k) { keySet[k] = 1; });
    Object.keys(effCur).forEach(function (k) { keySet[k] = 1; });
    var deltas = [];
    var gainCount = 0;
    var lossCount = 0;
    Object.keys(keySet).forEach(function (k) {
      var rawNew = effNew[k];
      var rawCur = effCur[k];
      if (typeof rawNew === 'boolean' || typeof rawCur === 'boolean') return;
      var nv = (rawNew == null || rawNew === '') ? 0 : Number(rawNew);
      var cv = (rawCur == null || rawCur === '') ? 0 : Number(rawCur);
      if (!Number.isFinite(nv) || !Number.isFinite(cv)) return;
      var d = Math.round((nv - cv) * 100) / 100;
      if (!d) return;
      var isGood = EQUIP_LOWER_IS_BETTER[k] ? (d < 0) : (d > 0);
      if (isGood) gainCount++; else lossCount++;
      var lblPair = EQUIP_STAT_LABELS[k];
      var label = en ? (lblPair ? lblPair[1] : k) : (lblPair ? lblPair[0] : (statZh[k] || k));
      var arrow = d > 0 ? ('▲+' + d) : ('▼-' + Math.abs(d));
      deltas.push({ key: k, label: label, delta: d, isGood: isGood, text: label + ' ' + arrow });
    });
    var verdict = 'equal';
    if (gainCount > 0 && lossCount === 0) verdict = 'upgrade';
    else if (lossCount > 0 && gainCount === 0) verdict = 'downgrade';
    else if (gainCount > 0 && lossCount > 0) verdict = 'tradeoff';
    return {
      verdict: verdict,
      gainCount: gainCount,
      lossCount: lossCount,
      deltas: deltas
    };
  }

  var GEAR_SCORE_WEIGHTS = {
    atk: 1.5, dmgPct: 0.6, crit: 1.2, spd: 2.0, acc: 0.8,
    def: 1.4, prot: 1.3, dodge: 1.1, hp: 0.35, maxHp: 0.35,
    healPower: 1.4, stressResist: 0.9,
    effectDurBonus: 6.0, effectStackBonus: 8.0, hotBonusPct: 0.5, shieldBonusPct: 0.5,
    stressTakenPct: 0.8, critTakenPct: 1.0
  };

  function scoreGearUpgradeForHero(candidateStats, currentStats, completesSetTier) {
    var cmp = computeEquipComparisonDeltas(candidateStats, currentStats);
    var score = completesSetTier ? 12 : 0;
    for (var i = 0; i < cmp.deltas.length; i++) {
      var d = cmp.deltas[i];
      var w = GEAR_SCORE_WEIGHTS[d.key] || 1.0;
      score += (d.isGood ? 1 : -1) * Math.abs(d.delta) * w;
    }
    score = Math.round(score * 10) / 10;
    return {
      score: score,
      recommended: score >= 5,
      tagZh: score >= 5 ? '★ 推荐换装' : '',
      tagEn: score >= 5 ? '★ Recommended' : ''
    };
  }

  function renderEquipDeltaPillsHtml(candidateStats, currentStats, slotLabel, setHintHtml, forceEn) {
    ensureEquipDeltaStyle();
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var cmp = computeEquipComparisonDeltas(candidateStats, currentStats, { forceEn: en });
    var _completesSet = Boolean(setHintHtml && String(setHintHtml).indexOf('凑齐') !== -1);
    var _rec = scoreGearUpgradeForHero(candidateStats, currentStats, _completesSet);
    var _recBadge = _rec.recommended ? '<span class="dd-eq-verdict v-upgrade">' + (en ? _rec.tagEn : _rec.tagZh) + '</span>' : '';
    var vLabels = en
      ? { upgrade: '⬆ Upgrade', tradeoff: '⚖ Tradeoff', downgrade: '⬇ Weaker', equal: '＝ Even' }
      : { upgrade: '⬆ 明显提升', tradeoff: '⚖ 词条取舍', downgrade: '⬇ 综合偏弱', equal: '＝ 属性持平' };
    var slotPrefix = slotLabel ? (en ? ('vs ' + escHtml(slotLabel) + ': ') : ('对比已穿(' + escHtml(slotLabel) + ')')) : '';
    var pills = cmp.deltas.map(function (d) {
      return '<span class="dd-eq-dpill ' + (d.isGood ? 'good' : 'bad') + '">' + escHtml(d.text) + '</span>';
    }).join('');
    return '<div class="dd-eq-cmp">' +
      (slotPrefix ? '<span style="color:#c2b8e0;">' + slotPrefix + '</span>' : '') +
      '<span class="dd-eq-verdict v-' + cmp.verdict + '">' + vLabels[cmp.verdict] + '</span>' +
      _recBadge +
      pills + (setHintHtml || '') +
      '</div>';
  }


  // ===== C9-2: FIRST-3-MINUTE ONBOARDING & ONE-HANDED MOBILE ERGONOMICS =====
  var ONBOARDING_DISMISS_KEY = 'dd_c9_onboarding_dismissed_v1';

  function isOnboardingDismissed() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(ONBOARDING_DISMISS_KEY) === '1';
    } catch (e) { return false; }
  }

  function dismissOnboarding() {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(ONBOARDING_DISMISS_KEY, '1');
    } catch (e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(e); }
    if (typeof document !== 'undefined') {
      var host = document.getElementById('ddOnboardingHost');
      if (host) host.style.display = 'none';
    }
    return true;
  }

  function getOnboardingChecklist(state, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var g = state || (global.DDAppState && global.DDAppState.G) || global.G || {};
    var party = Array.isArray(g.partyUids) ? g.partyUids : (Array.isArray(g.party) ? g.party : []);
    var sup = (g.supplies && typeof g.supplies === 'object') ? g.supplies : {};
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var hasEquip = roster.some(function (h) {
      return h && h.equipment && Object.keys(h.equipment).some(function (k) { return Boolean(h.equipment[k]); });
    });
    var clearedRuns = Number(g.totalClears || (g.stats && g.stats.runsCleared) || 0);
    var inExp = Boolean(g.exp);
    var steps = [
      { id: 'squad_4', done: party.length >= 4, label: en ? 'Form 4-Hero Squad' : '编齐 4 人小队', tip: en ? 'Pick 4 heroes in Barracks' : '在兵营选满 4 名英雄' },
      { id: 'supplies_stocked', done: Number(sup.food != null ? sup.food : ((g.exp && g.exp.food != null) ? g.exp.food : 6)) >= 2 && Number(sup.torch != null ? sup.torch : (g.torches || 0)) >= 2, label: en ? 'Stock Food & Torches' : '备齐干粮与火把', tip: en ? 'Use 1-tap Supply Preset' : '一键应用补给预设' },
      { id: 'first_equip', done: hasEquip, label: en ? 'Equip or Forge Gear' : '穿戴或锻造装备', tip: en ? 'Check green ▲+ delta badges' : '查看绿色 ▲+ 提升徽章' },
      { id: 'first_expedition', done: inExp || clearedRuns > 0, label: en ? 'Embark on First Run' : '开启首次地牢远征', tip: en ? 'Trigger 48 elemental reactions' : '在战斗中触发 48 种元素反应' }
    ];
    var completedCount = steps.filter(function (s) { return s.done; }).length;
    return {
      completedCount: completedCount,
      totalCount: steps.length,
      allDone: completedCount === steps.length,
      dismissed: isOnboardingDismissed(),
      steps: steps
    };
  }

  function renderOnboardingStripHtml(checklist, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var cl = checklist || getOnboardingChecklist(null, en);
    if (cl.allDone || cl.dismissed) return '';
    var items = cl.steps.map(function (s) {
      return '<span class="dd-ob-step ' + (s.done ? 'done' : 'todo') + '" title="' + escHtml(s.tip) + '">' +
        (s.done ? '✅ ' : '○ ') + escHtml(s.label) + '</span>';
    }).join('');
    return '<div class="dd-ob-strip" data-ob-progress="' + cl.completedCount + '/' + cl.totalCount + '">' +
      '<span class="dd-ob-title">' + (en ? ('🧭 Quick Start ' + cl.completedCount + '/' + cl.totalCount) : ('🧭 新手启程 ' + cl.completedCount + '/' + cl.totalCount)) + '</span>' +
      '<div class="dd-ob-steps">' + items + '</div>' +
      '<button type="button" class="dd-ob-close" data-ob-dismiss="1" aria-label="dismiss">' + (en ? 'Hide' : '隐藏') + '</button>' +
      '</div>';
  }


  // ===== C10-1: ENDLESS / ABYSS ENDGAME CHALLENGE TIER TELEMETRY =====
  var ABYSS_CHALLENGE_TIERS = [
    { id: 'abyss_1', minDepth: 1, zh: '深渊入口', en: 'Abyss Threshold', rewardMul: 1.15, enemyHpMul: 1.1, enemyDmgMul: 1.05, stressPressurePct: 10,
      zhMod: '掉落×1.15 · 敌生命×1.10 · 压力+10%', enMod: 'Loot ×1.15 · Enemy HP ×1.10 · Stress +10%' },
    { id: 'abyss_2', minDepth: 3, zh: '裂隙深潜', en: 'Rift Descent', rewardMul: 1.35, enemyHpMul: 1.25, enemyDmgMul: 1.15, stressPressurePct: 20,
      zhMod: '掉落×1.35 · 敌生命×1.25 · 精英增援', enMod: 'Loot ×1.35 · Enemy HP ×1.25 · Elite Surge' },
    { id: 'abyss_3', minDepth: 6, zh: '虚空回响', en: 'Void Resonance', rewardMul: 1.65, enemyHpMul: 1.45, enemyDmgMul: 1.28, stressPressurePct: 30,
      zhMod: '掉落×1.65 · 双元素词缀敌群 · 压力+30%', enMod: 'Loot ×1.65 · Dual-Elem Foes · Stress +30%' },
    { id: 'abyss_4', minDepth: 10, zh: '灾厄无尽', en: 'Calamity Endless', rewardMul: 2.0, enemyHpMul: 1.7, enemyDmgMul: 1.42, stressPressurePct: 42,
      zhMod: '掉落×2.00 · 首领二阶段强化 · 传奇掉率飙升', enMod: 'Loot ×2.00 · Empowered Boss P2 · Mythic Surge' },
    { id: 'abyss_5', minDepth: 15, zh: '终焉神殿', en: 'Apex Sanctum', rewardMul: 2.5, enemyHpMul: 2.0, enemyDmgMul: 1.6, stressPressurePct: 55,
      zhMod: '掉落×2.50 · 终焉无尽试炼 · 满阶遗物保底', enMod: 'Loot ×2.50 · Apex Endless Trial · Relic Pity' }
  ];

  function getAbyssChallengeTier(depth, clears, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var d = Math.max(0, Math.floor(Number(depth) || 0));
    var c = Math.max(0, Math.floor(Number(clears) || 0));
    var effectiveDepth = Math.max(d, c > 0 ? 1 : 0);
    var active = ABYSS_CHALLENGE_TIERS[0];
    var nextTier = null;
    for (var i = 0; i < ABYSS_CHALLENGE_TIERS.length; i++) {
      if (effectiveDepth >= ABYSS_CHALLENGE_TIERS[i].minDepth) {
        active = ABYSS_CHALLENGE_TIERS[i];
        nextTier = ABYSS_CHALLENGE_TIERS[i + 1] || null;
      }
    }
    return {
      depth: d,
      clears: c,
      unlocked: effectiveDepth >= 1,
      tierId: active.id,
      label: en ? active.en : active.zh,
      modText: en ? active.enMod : active.zhMod,
      rewardMul: active.rewardMul,
      enemyHpMul: active.enemyHpMul,
      enemyDmgMul: active.enemyDmgMul,
      stressPressurePct: active.stressPressurePct,
      nextDepth: nextTier ? nextTier.minDepth : null,
      nextLabel: nextTier ? (en ? nextTier.en : nextTier.zh) : null
    };
  }

  function renderAbyssMilestoneBadgeHtml(depth, clears, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var info = getAbyssChallengeTier(depth, clears, en);
    var nextTxt = info.nextDepth
      ? (en ? (' · Next: Depth ' + info.nextDepth + ' (' + info.nextLabel + ')') : (' · 下一阶: 第' + info.nextDepth + '层(' + info.nextLabel + ')'))
      : (en ? ' · MAX APEX TIER' : ' · 已达终焉满阶');
    return '<div class="dd-abyss-badge" data-abyss-tier="' + info.tierId + '">' +
      '<span class="dd-ab-name">🌀 ' + escHtml(info.label) + ' (D' + info.depth + ')</span>' +
      '<span class="dd-ab-mod">' + escHtml(info.modText + nextTxt) + '</span>' +
      '</div>';
  }


  // ===== C7-2: RESPITE / CAMPFIRE RECOVERY PLANNER =====
  function computeRespiteRecoveryPlan(partyHeroes, supplies, torch, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    var bag = (supplies && typeof supplies === 'object') ? supplies : {};
    var curTorch = Math.max(0, Math.min(100, Number(torch == null ? 100 : torch)));
    var food = Math.max(0, Math.floor(Number(bag.food || 0)));
    var torches = Math.max(0, Math.floor(Number(bag.torch || 0)));
    var herbs = Math.max(0, Math.floor(Number(bag.herbs || 0)));
    var lowHpHeroes = 0;
    var highStressHeroes = 0;
    var diseasedHeroes = 0;
    var totalStress = 0;
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var maxHp = Math.max(1, Number((h.stats && h.stats.maxHp) || h.maxHp || 50));
      var hp = Number(h.hp == null ? maxHp : h.hp);
      var st = Number(h.stress || 0);
      totalStress += st;
      if ((hp / maxHp) < 0.7) lowHpHeroes++;
      if (st >= 55) highStressHeroes++;
      if (Array.isArray(h.diseases) && h.diseases.length > 0) diseasedHeroes++;
    }
    var avgStress = heroes.length ? Math.round(totalStress / heroes.length) : 0;
    var recFood = (lowHpHeroes > 0 || highStressHeroes > 0) ? Math.min(food, Math.max(2, heroes.length)) : 0;
    var recTorch = (curTorch <= 50 && torches > 0) ? Math.min(torches, curTorch <= 25 ? 2 : 1) : 0;
    var recHerbs = (diseasedHeroes > 0 && herbs > 0) ? Math.min(herbs, diseasedHeroes) : 0;
    var projectedTorch = Math.min(100, curTorch + recTorch * 25);
    var projectedStressDrop = recFood >= heroes.length && heroes.length > 0 ? 12 : (recFood > 0 ? 6 : 0);
    var actions = [];
    if (recFood > 0) actions.push(en ? ('Spend ' + recFood + ' Food (+HP & -' + projectedStressDrop + ' Stress)') : ('消耗 ' + recFood + ' 份干粮（回血并降压 -' + projectedStressDrop + '）'));
    if (recTorch > 0) actions.push(en ? ('Light ' + recTorch + ' Torch (' + curTorch + '→' + projectedTorch + ')') : ('点燃 ' + recTorch + ' 支火把（亮度 ' + curTorch + '→' + projectedTorch + '）'));
    if (recHerbs > 0) actions.push(en ? ('Use ' + recHerbs + ' Herbs (Cleanse Disease)') : ('使用 ' + recHerbs + ' 份药草（净化疾病）'));
    if (!actions.length) actions.push(en ? 'Party stable — conserve supplies for deeper rooms' : '队伍状态稳健，建议保留补给应对深层房间');
    return {
      lowHpHeroes: lowHpHeroes,
      highStressHeroes: highStressHeroes,
      diseasedHeroes: diseasedHeroes,
      avgStress: avgStress,
      recommendedFood: recFood,
      recommendedTorch: recTorch,
      recommendedHerbs: recHerbs,
      projectedTorch: projectedTorch,
      projectedStressDrop: projectedStressDrop,
      needsRespite: (lowHpHeroes > 0 || highStressHeroes > 0 || curTorch <= 50 || diseasedHeroes > 0),
      actions: actions
    };
  }

  function renderRespitePlanHtml(plan, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var p = (plan && typeof plan === 'object') ? plan : computeRespiteRecoveryPlan([], {}, 100, en);
    var cls = p.needsRespite ? 'warn' : 'ok';
    var acts = Array.isArray(p.actions) ? p.actions : [];
    return '<div class="dd-respite-plan ' + cls + '">' +
      '<span class="dd-rp-title">' + (en ? '🏕️ Respite Advice: ' : '🏕️ 扎营休整建议：') + '</span>' +
      '<span class="dd-rp-body">' + escHtml(acts.join(' · ')) + '</span>' +
      '</div>';
  }


  // ===== C8-2: SQUAD ELEMENTAL SYNERGY & 48-REACTION COVERAGE ADVISOR =====
  var VALID_ELEM_SET = { burn: 1, shock: 1, freeze: 1, sunder: 1, poison: 1, bleed: 1, void: 1, curse: 1 };

  function computeSquadSynergySummary(partyHeroes, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    var elemMap = {};
    var hasHealer = false;
    var hasStressRelief = false;
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var skills = Array.isArray(h.skills) ? h.skills : [];
      if (!skills.length && global.DD_HERO_BY_ID && typeof h.id === 'string' && h.id && Object.prototype.hasOwnProperty.call(global.DD_HERO_BY_ID, h.id) && global.DD_HERO_BY_ID[h.id]) {
        skills = global.DD_HERO_BY_ID[h.id].skills || [];
      }
      for (var j = 0; j < skills.length; j++) {
        var sk = skills[j];
        if (!sk) continue;
        if (sk.element && VALID_ELEM_SET[sk.element]) elemMap[sk.element] = 1;
        if (sk.type === 'heal' || sk.healMin > 0 || sk.healMax > 0) hasHealer = true;
        if (sk.stressHeal > 0) hasStressRelief = true;
        var efs = Array.isArray(sk.effects) ? sk.effects : [];
        for (var k = 0; k < efs.length; k++) {
          var ef = efs[k];
          if (!ef) continue;
          var _efAlias = { burn: 'burn', bleed: 'bleed', blight: 'poison', poison: 'poison', stun: 'shock', shock: 'shock', mark: 'curse', curse: 'curse', sunder: 'sunder', slow: 'freeze', freeze: 'freeze', blind: 'void', void: 'void', stress: 'curse' };
          var _efEl = ef.element ? (_efAlias[String(ef.element).toLowerCase()] || ef.element) : '';
          var _efTy = ef.type ? String(ef.type).toLowerCase() : '';
          var _efMapped = _efTy && _efAlias[_efTy] ? _efAlias[_efTy] : _efTy;
          if (_efEl && VALID_ELEM_SET[_efEl]) elemMap[_efEl] = 1;
          if (_efMapped && VALID_ELEM_SET[_efMapped]) elemMap[_efMapped] = 1;
          if (_efTy === 'hot' || _efTy === 'heal' || _efTy === 'healall') hasHealer = true;
          if (_efTy === 'sot' || _efTy === 'stress_heal' || _efTy === 'stressheal' || (_efTy === 'stress' && Number(ef.val) < 0)) hasStressRelief = true;
        }
      }
    }
    var elements = Object.keys(elemMap);
    var rxList = Array.isArray(global.DD_REACTIONS) ? global.DD_REACTIONS : [];
    var duals = [];
    var triples = [];
    for (var r = 0; r < rxList.length; r++) {
      var rx = rxList[r];
      var reqs = Array.isArray(rx && rx.req) ? rx.req : (Array.isArray(rx && rx.elems) ? rx.elems : []);
      if (reqs.length < 2) continue;
      var ok = reqs.every(function (e) { return Boolean(elemMap[e]); });
      if (!ok) continue;
      if (reqs.length === 2) duals.push(rx);
      else if (reqs.length >= 3) triples.push(rx);
    }
    var score = duals.length * 2 + triples.length * 4 + (hasHealer ? 4 : 0) + (hasStressRelief ? 3 : 0);
    var synergyTier = score >= 16 ? 'S' : (score >= 10 ? 'A' : (score >= 5 ? 'B' : 'C'));
    var topReactions = triples.slice(0, 2).concat(duals.slice(0, 3)).map(function (x) { return en ? (x.en || x.name) : x.name; });
    var advice = '';
    if (elements.length < 2) {
      advice = en ? 'Add a second elemental hero to unlock Dual/Triple reactions' : '建议补入第二种元素英雄以激活双/三元素反应连携';
    } else if (!hasHealer) {
      advice = en ? 'Strong elemental core — consider a HoT/Healer hero for sustain' : '元素连携良好，建议搭配持续治疗/奶妈提升续航';
    } else if (!hasStressRelief) {
      advice = en ? 'Balanced squad — pack extra Torches/Herbs or a SoT hero for stress' : '攻防均衡，深层建议搭配持续减压英雄或备足火把';
    } else {
      advice = en ? ('Synergy Ready: ' + duals.length + ' Dual + ' + triples.length + ' Triple reactions online') : ('连携完备：已激活 ' + duals.length + ' 种双元素 + ' + triples.length + ' 种三元素反应');
    }
    return {
      elements: elements,
      dualCount: duals.length,
      tripleCount: triples.length,
      topReactions: topReactions,
      hasHealer: hasHealer,
      hasStressRelief: hasStressRelief,
      synergyTier: synergyTier,
      advice: advice
    };
  }

  function renderSquadSynergyHtml(summary, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var s = (summary && typeof summary === 'object') ? summary : computeSquadSynergySummary([], en);
    var topRx = Array.isArray(s.topReactions) ? s.topReactions : [];
    var rxPreview = topRx.length ? (' · ⚡ ' + topRx.join(' / ')) : '';
    var comboHint = '';
    try {
      var planner = global && typeof global.planPartyReactionCombos === 'function' ? global.planPartyReactionCombos : null;
      var pHeroes = (global.G && Array.isArray(global.G.party) && Array.isArray(global.G.roster))
        ? global.G.party.map(function (uid) { return global.G.roster.find(function (h) { return h && (h.uid === uid || h.id === uid); }); }).filter(Boolean)
        : [];
      var planned = (planner && pHeroes.length >= 2) ? planner(pHeroes, 1) : [];
      if (planned && planned.length && planned[0].chainTextZh) {
        comboHint = '<div class="dd-syn-combo" style="width:100%;margin-top:3px;font-size:10.5px;color:#fde68a;">🧭 ' + escHtml((en ? 'Top Combo: ' : '推荐连招：') + planned[0].chainTextZh) + '</div>';
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    var safeTier = escHtml(String(s.synergyTier || 'C'));
    return '<div class="dd-synergy-strip tier-' + safeTier + '">' +
      '<span class="dd-syn-tier">' + (en ? ('Synergy ' + safeTier) : ('连携评级 ' + safeTier)) + '</span>' +
      '<span class="dd-syn-meta">' + escHtml(String(s.advice || '') + rxPreview) + '</span>' +
      comboHint +
      '</div>';
  }


  // ===== C9-3: SAFE QUICK-ACTION KEYBINDING & ERGONOMICS =====
  function resolveQuickActionKeybinding(key, ctx) {
    var c = ctx || {};
    if (c.isTyping || c.ctrlKey || c.metaKey || c.altKey) return null;
    var k = String(key || '').toLowerCase();
    if (k === '1' || k === '2' || k === '3' || k === '4') {
      return { action: 'skill_slot', index: Number(k) - 1 };
    }
    if (k === 't') return { action: 'light_torch' };
    if (k === 'c') return { action: 'toggle_rx_codex' };
    if (k === 'escape') return { action: 'close_modal' };
    return null;
  }

  function bindQuickActionShortcuts() {
    if (typeof document === 'undefined' || global.__ddC9ShortcutsBound) return false;
    global.__ddC9ShortcutsBound = true;
    document.addEventListener('keydown', function (ev) {
      var tag = ev && ev.target && ev.target.tagName ? String(ev.target.tagName).toUpperCase() : '';
      var isTyping = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(ev && ev.target && ev.target.isContentEditable));
      var act = resolveQuickActionKeybinding(ev && ev.key, {
        isTyping: isTyping,
        ctrlKey: Boolean(ev && ev.ctrlKey),
        metaKey: Boolean(ev && ev.metaKey),
        altKey: Boolean(ev && ev.altKey)
      });
      if (!act) return;
      var _hasOpenModal = function (excludeId) {
        var mids = ['confirmActionModal', 'ddHotkeyOverlay', 'ddChangelogFunnelModal', 'ddShareCardModal', 'ddFeedbackModal', 'unitDetailModal', 'glossaryModal', 'settingsModal', 'fullMapModal', 'equipScreenView', 'battleReportModal'];
        for (var i = 0; i < mids.length; i++) {
          if (excludeId && mids[i] === excludeId) continue;
          var el = document.getElementById(mids[i]);
          if (!el || !el.classList) continue;
          if (mids[i] === 'ddFeedbackModal') { if (el.classList.contains('open')) return true; }
          else if (!el.classList.contains('hidden') && el.style.display !== 'none') return true;
        }
        return false;
      };
      if (act.action === 'light_torch') {
        if ((ev && ev.defaultPrevented) || _hasOpenModal()) return;
        var tb = document.getElementById('btnStageTorch');
        if (tb && tb.offsetParent !== null) { tb.click(); if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); }
      } else if (act.action === 'toggle_rx_codex') {
        var gm = document.getElementById('glossaryModal');
        if (gm && !gm.classList.contains('hidden')) {
          gm.classList.add('hidden');
          if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
        } else if (!_hasOpenModal('glossaryModal')) {
          var _gStage = document.getElementById('btnGlossaryStage');
          var _gHamlet = document.getElementById('btnGlossaryHamlet');
          var btn = (_gStage && _gStage.offsetParent !== null) ? _gStage : (_gHamlet && _gHamlet.offsetParent !== null ? _gHamlet : null);
          if (btn) { btn.click(); if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); }
        }
      } else if (act.action === 'skill_slot') {
        if ((ev && ev.defaultPrevented) || _hasOpenModal()) return;
        var skBtns = document.querySelectorAll('#hudSkillRow [data-sk]');
        var skBtn = skBtns && skBtns[act.index];
        if (skBtn && !skBtn.disabled && skBtn.dataset.usable !== '0') { skBtn.click(); if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); }
      } else if (act.action === 'close_modal') {
        if (ev && ev.defaultPrevented) return;
        var _cm = document.getElementById('confirmActionModal');
        if (_cm && !_cm.classList.contains('hidden')) {
          if (typeof window.closeConfirmModal === 'function') window.closeConfirmModal();
          else _cm.classList.add('hidden');
          if (ev) { ev.preventDefault(); ev.stopImmediatePropagation(); }
          return;
        }
        var modalIds = ['unitDetailModal', 'glossaryModal', 'settingsModal', 'fullMapModal'];
        for (var mi = 0; mi < modalIds.length; mi++) {
          var mEl = document.getElementById(modalIds[mi]);
          if (mEl && mEl.classList && !mEl.classList.contains('hidden')) {
            mEl.classList.add('hidden');
            break;
          }
        }
      }
    });
    return true;
  }


  // ===== C10-2: META-COLLECTION CODEX PROGRESS =====
  function computeMetaCollectionProgress(state, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var g = state || global.G || {};
    var roster = Array.isArray(g.roster) ? g.roster : [];
    var heroIds = {};
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && roster[i].id) heroIds[roster[i].id] = 1;
    }
    var heroesUnlocked = Math.min(15, Object.keys(heroIds).length);
    var setIds = {};
    var vault = Array.isArray(g.vault) ? g.vault : [];
    var equipDb = global.DD_EQUIP_BY_ID || {};
    for (var v = 0; v < vault.length; v++) {
      var it = typeof vault[v] === 'string' ? equipDb[vault[v]] : vault[v];
      if (it && it.setId) setIds[it.setId] = 1;
    }
    for (var r = 0; r < roster.length; r++) {
      var eq = roster[r] && roster[r].equipment;
      if (!eq) continue;
      Object.keys(eq).forEach(function (sl) {
        var eItem = typeof eq[sl] === 'string' ? equipDb[eq[sl]] : eq[sl];
        if (eItem && eItem.setId) setIds[eItem.setId] = 1;
      });
    }
    if (Array.isArray(g.discoveredSets)) {
      g.discoveredSets.forEach(function (sid) { if (sid) setIds[sid] = 1; });
    }
    var setsCollected = Math.min(36, Object.keys(setIds).length);
    function _sInt(v, defV, minV, maxV) {
      if (v === null || v === undefined || v === '') return defV;
      var n = Number(v);
      if (!Number.isFinite(n)) return defV;
      var i = Math.floor(n);
      if (i < minV) return minV;
      if (maxV !== undefined && i > maxV) return maxV;
      return i;
    }
    var rxDiscovered = Array.isArray(g.discoveredReactions)
      ? Math.min(48, new Set(g.discoveredReactions).size)
      : _sInt(g.reactionsDiscoveredCount, 0, 0, 48);
    var abyssDepth = _sInt((g.abyssMaxDepth !== undefined && g.abyssMaxDepth !== null) ? g.abyssMaxDepth : (g.stats && g.stats.abyssMaxDepth), 0, 0, 15);
    var pct = Math.round(((heroesUnlocked / 15) + (setsCollected / 36) + (rxDiscovered / 48) + (abyssDepth / 15)) / 4 * 100);
    var rankLabel = en
      ? (pct >= 90 ? 'Apex Grandmaster' : (pct >= 65 ? 'Abyss Conqueror' : (pct >= 40 ? 'Elemental Savant' : (pct >= 15 ? 'Dungeon Veteran' : 'Apprentice Delver'))))
      : (pct >= 90 ? '终焉宗师' : (pct >= 65 ? '深渊征服者' : (pct >= 40 ? '元素秘术师' : (pct >= 15 ? '地牢老兵' : '见习探险家'))));
    return {
      heroes: { current: heroesUnlocked, total: 15 },
      sets: { current: setsCollected, total: 36 },
      reactions: { current: rxDiscovered, total: 48 },
      abyssDepth: { current: abyssDepth, total: 15 },
      completionPct: pct,
      rankLabel: rankLabel
    };
  }

  function renderMetaCollectionHtml(progress, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var p = progress || computeMetaCollectionProgress(null, en);
    return '<div class="dd-meta-codex" data-meta-pct="' + p.completionPct + '">' +
      '<span class="dd-mc-rank">🏆 ' + escHtml(p.rankLabel) + ' (' + p.completionPct + '%)</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Heroes ' : '英雄 ') + p.heroes.current + '/15</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Sets ' : '套装 ') + p.sets.current + '/' + ((global.DDSetMechs && global.DDSetMechs.REGION_SET_MECHS) ? (Object.keys(global.DDSetMechs.REGION_SET_MECHS).length * 2) : 42) + '</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Reactions ' : '反应 ') + p.reactions.current + '/48</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Abyss D' : '深渊 D') + p.abyssDepth.current + '/15</span>' +
      '</div>';
  }


  // ===== C10-3: EXPEDITION AFTER-ACTION SUMMARY & NEXT-TIER PREVIEW =====
  function _safeBoundedInt(val, defVal, minVal, maxVal) {
    if (val === null || val === undefined || val === '') return defVal;
    var n = Number(val);
    if (!Number.isFinite(n)) return defVal;
    var i = Math.floor(n);
    if (i < minVal) return minVal;
    if (maxVal !== undefined && i > maxVal) return maxVal;
    return i;
  }

  function recordAbyssDepthProgress(depth) {
    var g = global.G;
    if (!g || typeof g !== 'object') return 0;
    var d = _safeBoundedInt(depth, 0, 0, 99);
    var prev = _safeBoundedInt(g.abyssMaxDepth, 0, 0, 99);
    if (d > prev) g.abyssMaxDepth = d;
    return Math.max(prev, d);
  }

  function buildExpeditionAfterActionSummary(runStats, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var r = (runStats && typeof runStats === 'object') ? runStats : {};
    var victory = Boolean(r.victory);
    var gold = _safeBoundedInt(r.gold, 0, 0, 9999999);
    var ore = _safeBoundedInt(r.ore, 0, 0, 9999999);
    var heirlooms = _safeBoundedInt(r.heirlooms, 0, 0, 9999999);
    var reactions = _safeBoundedInt(r.reactionsTriggered, 0, 0, 9999);
    var deaths = _safeBoundedInt(r.deaths, 0, 0, 4);
    var depth = _safeBoundedInt(r.abyssDepth, 0, 0, 99);
    var clears = _safeBoundedInt(r.clears, victory ? 1 : 0, 0, 9999);
    var abyss = getAbyssChallengeTier(depth, clears, en);
    var score = (victory ? 50 : 15) + Math.min(25, reactions * 3) + Math.min(20, depth * 2) - deaths * 18;
    var grade = score >= 80 ? 'S' : (score >= 60 ? 'A' : (score >= 40 ? 'B' : 'C'));
    var headline = victory
      ? (en ? ('🏆 Expedition Cleared · Grade ' + grade) : ('🏆 远征凯旋 · 战绩评级 ' + grade))
      : (en ? ('🛡️ Tactical Retreat · Grade ' + grade) : ('🛡️ 战略撤退 · 战绩评级 ' + grade));
    return {
      victory: victory,
      grade: grade,
      headline: headline,
      gold: gold,
      ore: ore,
      heirlooms: heirlooms,
      reactionsTriggered: reactions,
      deaths: deaths,
      abyssTier: abyss
    };
  }

  function renderAfterActionSummaryHtml(summary, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var s = (summary && typeof summary === 'object') ? summary : buildExpeditionAfterActionSummary({}, en);
    var ab = (s.abyssTier && typeof s.abyssTier === 'object') ? s.abyssTier : { depth: 0, clears: 0 };
    var safeGrade = escHtml(String(s.grade || 'B'));
    var gVal = Number.isFinite(Number(s.gold)) ? Math.round(Number(s.gold)) : 0;
    var oVal = Number.isFinite(Number(s.ore)) ? Math.round(Number(s.ore)) : 0;
    var hVal = Number.isFinite(Number(s.heirlooms)) ? Math.round(Number(s.heirlooms)) : 0;
    var rxVal = Number.isFinite(Number(s.reactionsTriggered)) ? Math.round(Number(s.reactionsTriggered)) : 0;
    return '<div class="dd-after-action" data-grade="' + safeGrade + '">' +
      '<div class="dd-aa-head">' + escHtml(String(s.headline || '')) + '</div>' +
      '<div class="dd-aa-stats">' +
        '<span>💰 ' + gVal + 'G</span>' +
        '<span>⚒️ ' + oVal + '</span>' +
        '<span>🏛️ ' + hVal + '</span>' +
        '<span>⚡ ' + (en ? (rxVal + ' Reactions') : ('触发反应 ' + rxVal + ' 次')) + '</span>' +
      '</div>' +
      renderAbyssMilestoneBadgeHtml(ab.depth || 0, ab.clears || 0, en) +
    '</div>';
  }

  function syncSetPreviews() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    syncBlacksmithSetPreviews();
    syncPaperdollSetProgress();
    mountStageToolsMoreButton();
    mountReactionCodex();
    syncExpeditionReadinessStrip();
    bindQuickActionShortcuts();
  }

  function recordDiscoveredReaction(rxKey) {
    var g = global.G;
    if (!g || typeof g !== 'object') return false;
    var key = rxKey ? String(rxKey).trim() : '';
    if (!key) return false;
    if (!Array.isArray(g.discoveredReactions)) g.discoveredReactions = [];
    if (g.discoveredReactions.indexOf(key) === -1 && g.discoveredReactions.length < 48) {
      g.discoveredReactions.push(key);
      return true;
    }
    return false;
  }

  if (global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('stage:rendered', function () { syncDungeonTensionHud(); });
    global.DDEvents.on('combat:walk', function () { setTimeout(syncDungeonTensionHud, 40); });
    global.DDEvents.on('combat:stress', function () { syncDungeonTensionHud(); });
    global.DDEvents.on('log:add', function () { syncDungeonTensionHud(); });
    global.DDEvents.on('combat:reaction', function (p) { if (p && (p.rxId || p.name || (p.u && p.u.lastReaction))) recordDiscoveredReaction(p.rxId || p.name || p.u.lastReaction); });
    global.DDEvents.on('banner:show', function (p) { if (global.G && global.G.exp && global.G.exp.abyssDepth) recordAbyssDepthProgress(global.G.exp.abyssDepth); });
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('change', function (ev) {
      var t = ev && ev.target;
      if (t && (t.id === 'bsCraftSetSelect' || t.id === 'bsInfuseSetSelect')) syncBlacksmithSetPreviews();
    }, true);
    document.addEventListener('click', function (ev) {
      var t = ev && ev.target && ev.target.closest ? ev.target.closest('.nav-pill, .bs-tab-btn, [data-bs-hero], [data-eq-hero], [data-pd-slot], [data-pd-unequip], [data-wear], .eq-equip-btns button, #btnBsOpenEquip, #btnAutoEquipSet, #btnEqUnequipAll, #btnBsCraft, #btnBsInfuse, #btnDungeonEquip, #btnQuickLaunch, #btnGlossaryHamlet, #btnGlossaryStage') : null;
      if (t) setTimeout(syncSetPreviews, 30);
    }, true);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(syncSetPreviews, 80); });
    else setTimeout(syncSetPreviews, 80);
  }

  function computeSupplyRunwayForecast(expState, forceEn) {
    var s = (expState && typeof expState === 'object') ? expState : {};
    var rem = _safeBoundedInt(s.remainingRooms, 0, 0, 999);
    var food = _safeBoundedInt(s.food, 0, 0, 999);
    var torches = _safeBoundedInt(s.torches, 0, 0, 999);
    var torch = _safeBoundedInt(s.torch, 75, 0, 100);
    var alive = _safeBoundedInt(s.partyAlive, 4, 1, 4);
    var diff = String(s.difficultyId || 'apprentice');
    var drainPerRoom = diff === 'darkest' ? 16 : (diff === 'champion' ? 14 : 11);
    var totalLight = torch + torches * 25;
    var torchRunwayRooms = Math.floor(totalLight / drainPerRoom);
    var foodRunwayRooms = Math.floor((food / alive) * 3);
    var minRunway = Math.min(torchRunwayRooms, foodRunwayRooms);
    var riskLevel = 'safe';
    if ((torch <= 25 && torches <= 0) || (rem > 0 && minRunway < Math.max(1, Math.ceil(rem * 0.5)))) {
      riskLevel = 'critical';
    } else if (rem > 0 && minRunway < rem) {
      riskLevel = 'tight';
    }
    var recommendRetreat = riskLevel === 'critical' && rem >= 2;
    var summaryZh = riskLevel === 'critical'
      ? ('⚠️ 补给告急：火把续航 ' + torchRunwayRooms + ' 房 / 食物续航 ' + foodRunwayRooms + ' 房（剩余 ' + rem + ' 房），建议优先撤退或扎营！')
      : (riskLevel === 'tight'
        ? ('🕯️ 补给偏紧：火把续航 ' + torchRunwayRooms + ' 房 / 食物续航 ' + foodRunwayRooms + ' 房（剩余 ' + rem + ' 房），注意控光。')
        : ('✅ 补给充裕：火把续航 ' + torchRunwayRooms + ' 房 / 食物续航 ' + foodRunwayRooms + ' 房，可稳步推进。'));
    var summaryEn = riskLevel === 'critical'
      ? ('⚠️ Critical supplies: Torch ' + torchRunwayRooms + ' rm / Food ' + foodRunwayRooms + ' rm (' + rem + ' left). Consider camp or retreat!')
      : (riskLevel === 'tight'
        ? ('🕯️ Tight supplies: Torch ' + torchRunwayRooms + ' rm / Food ' + foodRunwayRooms + ' rm (' + rem + ' left).')
        : ('✅ Supplies healthy: Torch ' + torchRunwayRooms + ' rm / Food ' + foodRunwayRooms + ' rm.'));
    return {
      remainingRooms: rem,
      torchRunwayRooms: torchRunwayRooms,
      foodRunwayRooms: foodRunwayRooms,
      riskLevel: riskLevel,
      recommendRetreat: recommendRetreat,
      summaryZh: summaryZh,
      summaryEn: summaryEn
    };
  }

  function diagnosePartyBuildGaps(partyHeroes, forceEn) {
    var heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    var hasHeal = false, hasStressHeal = false, hasFrontline = false, hasBacklineReach = false;
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var st = h.stats || {};
      if ((Number(st.maxHp) || 0) >= 46 || (Number(st.prot) || 0) >= 10) hasFrontline = true;
      var sks = Array.isArray(h.skills) ? h.skills : [];
      for (var j = 0; j < sks.length; j++) {
        var sk = sks[j];
        if (!sk) continue;
        if (sk.type === 'heal' || (Number(sk.healMin) || 0) > 0 || sk.hot) hasHeal = true;
        if ((Number(sk.stressHeal) || 0) > 0 || sk.sot) hasStressHeal = true;
        if (sk.guard || sk.taunt) hasFrontline = true;
        var isOffense = (sk.type === 'attack' || sk.type === 'melee' || sk.type === 'ranged' || (Number(sk.dmgMax) || 0) > 0);
        if (isOffense && Array.isArray(sk.targetRanks) && (sk.targetRanks.indexOf(3) !== -1 || sk.targetRanks.indexOf(4) !== -1)) {
          hasBacklineReach = true;
        }
        if (Array.isArray(sk.effects)) {
          for (var ei = 0; ei < sk.effects.length; ei++) {
            var ef = sk.effects[ei];
            var et = ef && String(ef.type || '').toLowerCase();
            if (et === 'heal' || et === 'hot' || et === 'healall') hasHeal = true;
            if (et === 'stressheal' || et === 'sot' || et === 'stress_heal' || (et === 'stress' && Number(ef.val) < 0)) hasStressHeal = true;
            if (et === 'guard' || et === 'taunt' || et === 'riposte') hasFrontline = true;
          }
        }
      }
    }
    var covered = [];
    var gaps = [];
    var tipsZh = [];
    var tipsEn = [];
    if (hasHeal) covered.push('heal');
    else { gaps.push('heal'); tipsZh.push('缺少治疗续航（建议编入海螺牧师/种子德鲁伊等回血位）'); tipsEn.push('Missing HP sustain (add a healer or HoT hero)'); }
    if (hasStressHeal) covered.push('stress_heal');
    else { gaps.push('stress_heal'); tipsZh.push('缺少减压手段（高难长图易折磨，建议补入吟游/减压位）'); tipsEn.push('Missing stress heal (high risk of affliction)'); }
    if (hasFrontline) covered.push('frontline');
    else { gaps.push('frontline'); tipsZh.push('前排坦度偏薄（建议配置高血/高甲或守护坦克）'); tipsEn.push('Thin frontline (add a tank or guard hero)'); }
    if (hasBacklineReach) covered.push('backline_reach');
    else { gaps.push('backline_reach'); tipsZh.push('缺乏 3/4 号位后排切杀手段（敌方压力怪难以及时清理）'); tipsEn.push('No rank 3-4 reach (enemy backline stress dealers unchecked)'); }
    var score = Math.round((covered.length / 4) * 100);
    return {
      score: score,
      covered: covered,
      gaps: gaps,
      readyForChampion: heroes.length >= 4 && gaps.length === 0,
      tipsZh: tipsZh,
      tipsEn: tipsEn
    };
  }

  var _MATCHUP_RES_META = {
    bleed:  { zh: '🩸流血', en: 'Bleed' },
    blight: { zh: '☠️剧毒', en: 'Blight' },
    burn:   { zh: '🔥灼烧', en: 'Burn' },
    stun:   { zh: '💫眩晕', en: 'Stun' },
    debuff: { zh: '🔮减益', en: 'Debuff' },
    move:   { zh: '💨位移', en: 'Move' }
  };

  function computeRegionMatchupAdvice(partyHeroes, regionId, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var byReg = (typeof global !== 'undefined' && global.DD_MONSTERS_BY_REGION && typeof global.DD_MONSTERS_BY_REGION === 'object')
      ? global.DD_MONSTERS_BY_REGION : null;
    var rid = (typeof regionId === 'string' && byReg && Object.prototype.hasOwnProperty.call(byReg, regionId)) ? regionId : '';
    var mobs = rid ? byReg[rid] : [];
    if (!Array.isArray(mobs) || !mobs.length) return null;

    var keys = ['bleed', 'blight', 'burn', 'stun', 'debuff', 'move'];
    var sums = { bleed: 0, blight: 0, burn: 0, stun: 0, debuff: 0, move: 0 };
    var cnt = 0;
    for (var i = 0; i < mobs.length; i++) {
      var m = mobs[i];
      if (!m || !m.res || typeof m.res !== 'object') continue;
      cnt++;
      for (var k = 0; k < keys.length; k++) {
        var rk = keys[k];
        var v = Number(m.res[rk]);
        sums[rk] += Number.isFinite(v) ? v : 35;
      }
    }
    if (!cnt) return null;
    var avgRes = {};
    var sortedRes = [];
    for (var k2 = 0; k2 < keys.length; k2++) {
      var rk2 = keys[k2];
      avgRes[rk2] = Math.round(sums[rk2] / cnt);
      sortedRes.push({ key: rk2, val: avgRes[rk2] });
    }
    sortedRes.sort(function (a, b) { return a.val - b.val; });
    var regionWeakest = sortedRes.slice(0, 2);

    var partyChannels = Object.create(null);
    var heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    for (var hi = 0; hi < heroes.length; hi++) {
      var sks = Array.isArray(heroes[hi].skills) ? heroes[hi].skills : [];
      for (var si = 0; si < sks.length; si++) {
        var sk = sks[si];
        if (!sk) continue;
        var el = String(sk.element || sk.elem || '').toLowerCase();
        if (el === 'bleed' || sk.bleed) partyChannels.bleed = true;
        if (el === 'poison' || el === 'blight' || sk.blight || sk.poison) partyChannels.blight = true;
        if (el === 'burn' || el === 'fire' || sk.burn) partyChannels.burn = true;
        if (sk.stun || sk.stunChance) partyChannels.stun = true;
        if (el === 'curse' || el === 'sunder' || sk.debuff) partyChannels.debuff = true;
        if (sk.push || sk.pull || sk.shuffle) partyChannels.move = true;
        if (Array.isArray(sk.effects)) {
          for (var ei = 0; ei < sk.effects.length; ei++) {
            var et = sk.effects[ei] && String(sk.effects[ei].type || '').toLowerCase();
            if (et === 'bleed') partyChannels.bleed = true;
            else if (et === 'poison' || et === 'blight') partyChannels.blight = true;
            else if (et === 'burn' || et === 'fire') partyChannels.burn = true;
            else if (et === 'stun') partyChannels.stun = true;
            else if (et === 'curse' || et === 'sunder' || et === 'debuff') partyChannels.debuff = true;
            else if (et === 'push' || et === 'pull' || et === 'shuffle') partyChannels.move = true;
          }
        }
      }
    }

    var exploited = [];
    var resisted = [];
    for (var k3 = 0; k3 < keys.length; k3++) {
      var ch = keys[k3];
      if (!partyChannels[ch]) continue;
      if (avgRes[ch] <= 35) exploited.push({ key: ch, avgRes: avgRes[ch] });
      else if (avgRes[ch] >= 55) resisted.push({ key: ch, avgRes: avgRes[ch] });
    }
    var grade = (resisted.length > 0 && exploited.length === 0) ? 'resisted'
      : (exploited.length > 0 ? 'advantaged' : 'neutral');

    var fmtList = function (arr, isE) {
      return arr.map(function (x) {
        var meta = _MATCHUP_RES_META[x.key] || { zh: x.key, en: x.key };
        return (isE ? meta.en : meta.zh) + '(' + (x.avgRes != null ? x.avgRes : x.val) + '%)';
      }).join(' / ');
    };
    var tipZh = grade === 'advantaged'
      ? ('🎯 区域克制优势：队伍命中弱抗 ' + fmtList(exploited, false) + (resisted.length ? (' · 注意高抗 ' + fmtList(resisted, false)) : ''))
      : (grade === 'resisted'
        ? ('⚠️ 区域高抗预警：队伍主力被抵抗 ' + fmtList(resisted, false) + ' · 建议改带 ' + fmtList(regionWeakest, false))
        : ('🧭 区域抗性参考：本区最弱抗性为 ' + fmtList(regionWeakest, false)));
    var tipEn = grade === 'advantaged'
      ? ('🎯 Matchup Advantage: Exploits ' + fmtList(exploited, true) + (resisted.length ? (' · Watch resisted ' + fmtList(resisted, true)) : ''))
      : (grade === 'resisted'
        ? ('⚠️ High Resistance Warning: Resisted ' + fmtList(resisted, true) + ' · Bring ' + fmtList(regionWeakest, true))
        : ('🧭 Region Intel: Weakest resists are ' + fmtList(regionWeakest, true)));

    return {
      regionId: rid,
      monsterCount: cnt,
      avgRes: avgRes,
      regionWeakest: regionWeakest,
      exploitedWeaknesses: exploited,
      resistedWarnings: resisted,
      grade: grade,
      tipZh: tipZh,
      tipEn: tipEn,
      tip: en ? tipEn : tipZh
    };
  }

  function renderRegionMatchupHtml(matchup, forceEn) {
    if (!matchup || !matchup.tip) return '';
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var color = matchup.grade === 'advantaged' ? '#86efac' : (matchup.grade === 'resisted' ? '#fca5a5' : '#bae6fd');
    var border = matchup.grade === 'advantaged' ? 'rgba(74,222,128,0.42)' : (matchup.grade === 'resisted' ? 'rgba(248,113,113,0.45)' : 'rgba(56,189,248,0.38)');
    return '<div class="dd-region-matchup-strip" data-matchup-grade="' + matchup.grade + '" style="margin-top:4px;padding:4px 8px;border-radius:8px;background:rgba(15,12,30,0.78);border:1px solid ' + border + ';color:' + color + ';font-size:11px;line-height:1.4;">' +
      escHtml(en ? matchup.tipEn : matchup.tipZh) +
      '</div>';
  }

  var _ALL_10_SLOTS = ['weapon_l', 'weapon_r', 'hat', 'clothes', 'pants', 'shoes', 'bracer', 'acc_l', 'acc_r', 'acc_c'];
  var _SLOT_LABELS_ZH = {
    weapon_l: '主手武器', weapon_r: '副手护具', hat: '头饰', clothes: '胸甲', pants: '护腿',
    shoes: '战靴', bracer: '护腕', acc_l: '左戒', acc_r: '右佩', acc_c: '核心护符'
  };

  function recommendNextGearUpgradeStep(hero, vaultItems, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var eqById = (typeof global !== 'undefined' && global.DD_EQUIP_BY_ID) ? global.DD_EQUIP_BY_ID : {};
    var eqMap = (hero && hero.equipment && typeof hero.equipment === 'object') ? hero.equipment : {};
    var enhMap = (hero && hero.enhanceMap && typeof hero.enhanceMap === 'object') ? hero.enhanceMap : {};
    var vault = Array.isArray(vaultItems) ? vaultItems : ((global.G && Array.isArray(global.G.vault)) ? global.G.vault : []);

    var resolveItem = function (raw) {
      if (!raw) return null;
      if (typeof raw === 'string') return Object.prototype.hasOwnProperty.call(eqById, raw) ? eqById[raw] : null;
      return (typeof raw === 'object') ? raw : null;
    };

    var emptySlots = [];
    var impCounts = Object.create(null);
    var dupImpId = null;
    var lowCraft3 = null;
    var lowCraft5 = null;
    var infusedCnt = 0;
    var infusableBoss = null;

    for (var i = 0; i < _ALL_10_SLOTS.length; i++) {
      var sl = _ALL_10_SLOTS[i];
      var it = resolveItem(eqMap[sl]);
      if (!it) {
        emptySlots.push(sl);
        continue;
      }
      if (it.implicitId) {
        impCounts[it.implicitId] = (impCounts[it.implicitId] || 0) + 1;
        if (impCounts[it.implicitId] >= 2 && !dupImpId) dupImpId = it.implicitId;
      }
      if (it.isCrafted) {
        var lv = _safeBoundedInt(it.enhanceLv != null ? it.enhanceLv : enhMap[it.id], 0, 0, 5);
        if (lv < 3 && !lowCraft3) lowCraft3 = { slot: sl, lv: lv };
        else if (lv < 5 && !lowCraft5) lowCraft5 = { slot: sl, lv: lv };
      } else if (!it.isClassRelic) {
        if (it.infusedSetId) infusedCnt++;
        else if ((it.rarity === 'mythic' || it.rarity === 'legendary') && !infusableBoss) infusableBoss = { slot: sl, name: it.zh || it.name || sl };
      }
    }

    if (emptySlots.length > 0) {
      var firstEmpty = emptySlots[0];
      var vaultMatch = null;
      for (var v = 0; v < vault.length; v++) {
        var vit = resolveItem(vault[v]);
        if (vit && vit.slot === firstEmpty && (!vit.heroRestrict || !hero || vit.heroRestrict === hero.id)) {
          vaultMatch = vit;
          break;
        }
      }
      var slZh = _SLOT_LABELS_ZH[firstEmpty] || firstEmpty;
      if (vaultMatch) {
        return {
          action: 'equip_empty',
          slot: firstEmpty,
          textZh: '仓库已有「' + slZh + '」闲置装备，建议立刻穿戴补齐空槽',
          textEn: 'Equip available ' + firstEmpty + ' gear from vault to fill empty slot'
        };
      }
      return {
        action: 'fill_empty',
        slot: firstEmpty,
        textZh: '「' + slZh + '」槽位为空（共缺 ' + emptySlots.length + ' 槽），建议铁匠铺定向镇锻补齐',
        textEn: 'Forge or loot ' + firstEmpty + ' (' + emptySlots.length + ' empty slots)'
      };
    }

    if (dupImpId) {
      return {
        action: 'dedupe_implicit',
        implicitId: dupImpId,
        textZh: '检测到重复 Boss 原生基底（同基底不叠加），建议换装其他区域 Boss 掉落',
        textEn: 'Duplicate regional Boss implicit detected (non-stacking) — swap one for another region'
      };
    }

    if (lowCraft3) {
      var s3 = _SLOT_LABELS_ZH[lowCraft3.slot] || lowCraft3.slot;
      return {
        action: 'enhance_to_3',
        slot: lowCraft3.slot,
        textZh: '优先将镇锻「' + s3 + '」(+' + lowCraft3.lv + ') 强化至 +3 解锁淬火共鸣里程碑',
        textEn: 'Upgrade crafted ' + lowCraft3.slot + ' (+' + lowCraft3.lv + ') to +3 milestone'
      };
    }

    if (infusableBoss && infusedCnt < 2) {
      var sb = _SLOT_LABELS_ZH[infusableBoss.slot] || infusableBoss.slot;
      return {
        action: 'soul_infuse',
        slot: infusableBoss.slot,
        textZh: '可对「' + sb + '」Boss 散件进行 🔮 秘法注魂（已注魂 ' + infusedCnt + '/2）以激活高阶套装',
        textEn: 'Soul-Infuse Boss ' + infusableBoss.slot + ' (' + infusedCnt + '/2 used) to bridge set bonus'
      };
    }

    if (lowCraft5) {
      var s5 = _SLOT_LABELS_ZH[lowCraft5.slot] || lowCraft5.slot;
      return {
        action: 'enhance_to_5',
        slot: lowCraft5.slot,
        textZh: '冲刺将镇锻「' + s5 + '」(+' + lowCraft5.lv + ') 强化至 +5 解锁宗师淬炼天花板',
        textEn: 'Masterwork crafted ' + lowCraft5.slot + ' (+' + lowCraft5.lv + ') to +5 ceiling'
      };
    }

    return {
      action: 'endgame_complete',
      slot: null,
      textZh: '10 槽配装已达毕业水准，可挑战至暗/深渊高阶并追求 95%+ 满roll词条',
      textEn: 'All 10 slots endgame-ready — push Darkest/Abyss for 95%+ top rolls'
    };
  }

  function computeThreeRouteReadiness(hero) {
    var eqById = (typeof global !== 'undefined' && global.DD_EQUIP_BY_ID) ? global.DD_EQUIP_BY_ID : {};
    var eqMap = (hero && hero.equipment && typeof hero.equipment === 'object') ? hero.equipment : {};
    var craftedCount = 0, infusedCount = 0, classRelicCount = 0, mythicCount = 0;
    var uniqueImplicits = Object.create(null);
    var uniqueImpCount = 0;
    for (var sl in eqMap) {
      if (!Object.prototype.hasOwnProperty.call(eqMap, sl)) continue;
      var raw = eqMap[sl];
      var it = (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(eqById, raw)) ? eqById[raw] : raw;
      if (!it || typeof it !== 'object') continue;
      if (it.isClassRelic) classRelicCount++;
      else if (it.isCrafted) craftedCount++;
      else {
        if (it.infusedSetId) infusedCount++;
        if (it.rarity === 'mythic') mythicCount++;
      }
      if (it.implicitId && !uniqueImplicits[it.implicitId]) {
        uniqueImplicits[it.implicitId] = true;
        uniqueImpCount++;
      }
    }
    var purePct = Math.min(100, Math.round((craftedCount / 8) * 100));
    var hybridPct = Math.min(100, Math.round(((Math.min(6, craftedCount) + Math.min(2, infusedCount) + Math.min(2, classRelicCount)) / 10) * 100));
    var rainbowPct = Math.min(100, Math.round(((Math.min(8, mythicCount) + Math.min(4, uniqueImpCount)) / 12) * 100));
    var bestRoute = 'pure_set';
    if (hybridPct >= purePct && hybridPct >= rainbowPct) bestRoute = 'hybrid';
    else if (rainbowPct > purePct && rainbowPct > hybridPct) bestRoute = 'rainbow_mythic';
    var baseTipZh = bestRoute === 'hybrid'
      ? '推荐走「6件镇锻+2秘法注魂+2职业圣物」混搭天花板路线'
      : (bestRoute === 'rainbow_mythic'
        ? '推荐走「多区域神话散件」路线，叠满不同区域原生基底机制'
        : '推荐走「2+4/6件区域混搭套装」路线，稳步强化至+3/+5里程碑');
    var nextStep = recommendNextGearUpgradeStep(hero, global.G && global.G.vault, false);
    var tipZh = baseTipZh + (nextStep && nextStep.textZh ? (' · 下一步：' + nextStep.textZh) : '');
    return {
      craftedCount: craftedCount,
      infusedCount: infusedCount,
      classRelicCount: classRelicCount,
      mythicCount: mythicCount,
      uniqueImplicitCount: uniqueImpCount,
      routes: { pure_set: purePct, hybrid: hybridPct, rainbow_mythic: rainbowPct },
      recommendedRoute: bestRoute,
      nextStep: nextStep,
      tipZh: tipZh
    };
  }

  function suggestRosterSwapForRegion(partyHeroes, benchRoster, regionId, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var party = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    var partyIds = Object.create(null);
    for (var pi = 0; pi < party.length; pi++) {
      var pid = party[pi].uid || party[pi].id;
      if (pid) partyIds[String(pid)] = true;
    }
    var bench = (Array.isArray(benchRoster) ? benchRoster : []).filter(function (b) {
      if (!b || typeof b !== 'object' || b.dead) return false;
      if ((Number(b.stress) || 0) >= 90) return false;
      var bid = b.uid || b.id;
      if (bid && partyIds[String(bid)]) return false;
      return true;
    });
    if (!bench.length) {
      return { shouldSwap: false, deltaScore: 0, summaryText: '' };
    }

    var evalSquad = function (sq) {
      var diag = diagnosePartyBuildGaps(sq, en);
      var mu = regionId ? computeRegionMatchupAdvice(sq, regionId, en) : null;
      var rx = computePartyReachableReactions(sq);
      var muPts = !mu ? 0 : (mu.status === 'advantaged' ? 18 : (mu.status === 'resisted' ? -20 : 0));
      var rxPts = Math.min(36, (rx.tripleReachable ? rx.tripleReachable.length : 0) * 4 + (rx.dualReachable ? rx.dualReachable.length : 0));
      var sizePts = Math.min(4, sq.length) * 15;
      return {
        total: (diag ? diag.score : 0) + muPts + rxPts + sizePts,
        diag: diag,
        mu: mu,
        rx: rx
      };
    };

    var base = evalSquad(party);
    var best = null;
    for (var bi = 0; bi < bench.length; bi++) {
      var cand = bench[bi];
      if (party.length < 4) {
        var nextAdd = party.concat([cand]);
        var evAdd = evalSquad(nextAdd);
        var dAdd = evAdd.total - base.total;
        if (!best || dAdd > best.deltaScore) {
          best = { action: 'add', cand: cand, rep: null, deltaScore: dAdd, ev: evAdd };
        }
      } else {
        for (var si = 0; si < party.length; si++) {
          var nextSw = party.slice();
          nextSw[si] = cand;
          var evSw = evalSquad(nextSw);
          var dSw = evSw.total - base.total;
          if (!best || dSw > best.deltaScore) {
            best = { action: 'swap', cand: cand, rep: party[si], deltaScore: dSw, ev: evSw };
          }
        }
      }
    }

    if (!best || best.deltaScore < 12) {
      return { shouldSwap: false, deltaScore: best ? best.deltaScore : 0, summaryText: '' };
    }
    var cName = best.cand.zh || best.cand.name || best.cand.id || '英雄';
    var rName = best.rep ? (best.rep.zh || best.rep.name || best.rep.id || '英雄') : null;
    var reasonsZh = [], reasonsEn = [];
    if (best.ev.diag && base.diag && best.ev.diag.score > base.diag.score) {
      reasonsZh.push('补齐队伍职能短板');
      reasonsEn.push('fills party role gap');
    }
    if (best.ev.mu && base.mu && best.ev.mu.status !== base.mu.status && best.ev.mu.status === 'advantaged') {
      reasonsZh.push('强化区域抗性克制');
      reasonsEn.push('exploits region weakness');
    }
    if (best.ev.rx && base.rx && best.ev.rx.tripleReachable.length > base.rx.tripleReachable.length) {
      reasonsZh.push('新增' + (best.ev.rx.tripleReachable.length - base.rx.tripleReachable.length) + '组三元素终极反应');
      reasonsEn.push('unlocks +' + (best.ev.rx.tripleReachable.length - base.rx.tripleReachable.length) + ' triple reactions');
    }
    if (!reasonsZh.length) {
      reasonsZh.push('综合战力评分 +' + best.deltaScore);
      reasonsEn.push('squad synergy +' + best.deltaScore);
    }
    var reasonZh = reasonsZh.join(' · ');
    var reasonEn = reasonsEn.join(' · ');
    var sumZh = best.action === 'add'
      ? ('💡 编队建议：补入「' + cName + '」（' + reasonZh + '）')
      : ('💡 换人建议：用「' + cName + '」替换「' + rName + '」（' + reasonZh + '）');
    var sumEn = best.action === 'add'
      ? ('💡 Squad Tip: Add ' + cName + ' (' + reasonEn + ')')
      : ('💡 Swap Tip: ' + cName + ' for ' + rName + ' (' + reasonEn + ')');
    return {
      shouldSwap: true,
      action: best.action,
      benchHeroId: best.cand.uid || best.cand.id || null,
      benchHeroName: cName,
      replaceHeroId: best.rep ? (best.rep.uid || best.rep.id || null) : null,
      replaceHeroName: rName,
      deltaScore: best.deltaScore,
      reasonZh: reasonZh,
      reasonEn: reasonEn,
      summaryText: en ? sumEn : sumZh
    };
  }

  var SUPPLY_UNIT_PRICES = Object.freeze({
    food: 75,
    torch: 75,
    bandage: 150,
    antivenom: 150,
    holy_water: 150,
    laudanum: 100,
    shovel: 250,
    key: 200
  });

  var REGION_SUPPLY_BIAS = Object.freeze({
    rlyeh_abyss: {
      extras: { holy_water: 2, laudanum: 2 },
      zh: '拉莱耶深渊高压力+异界古物，建议多带圣水与镇静剂',
      en: "R'lyeh Abyss has high stress & eldritch curios — pack Holy Water & Laudanum"
    },
    northern_frost: {
      extras: { food: 4, torch: 2, shovel: 1 },
      zh: '北境寒霜饥饿与暗度消耗快，建议多带干粮与火把',
      en: 'Northern Frost drains hunger & light faster — pack extra Food & Torches'
    },
    mediterranean_hades: {
      extras: { holy_water: 2, key: 2 },
      zh: '冥界神殿诅咒与秘藏多，建议多带圣水与万能钥匙',
      en: 'Hades Sanctum has curses & locked relics — pack Holy Water & Skeleton Keys'
    },
    ancient_cradle: {
      extras: { antivenom: 2, shovel: 2 },
      zh: '古文明遗迹流沙塌方与毒雾多，建议多带解毒剂与铁铲',
      en: 'Ancient Cradle has cave-ins & venom — pack Antivenom & Shovels'
    },
    celtic_mists: {
      extras: { antivenom: 3, bandage: 1 },
      zh: '凯尔特迷雾腐蚀剧毒密集，建议优先补足解毒剂',
      en: 'Celtic Mists is heavy on Blight — prioritize Antivenom'
    },
    yomi_hyakki: {
      extras: { bandage: 3, laudanum: 1 },
      zh: '黄泉百鬼高频流血与怨念，建议多带绷带与镇静剂',
      en: 'Yomi Hyakki inflicts Bleed & Stress — pack Bandages & Laudanum'
    },
    mesoamerica_eclipse: {
      extras: { torch: 3, bandage: 2 },
      zh: '日蚀祭坛火把衰减与献祭流血高，建议补足火把与绷带',
      en: 'Mesoamerica Eclipse drains light & bleeds — pack Torches & Bandages'
    }
  });

  function computeSmartSupplyLoadout(regionId, difficultyId, lengthId, goldBudget, opts) {
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var len = (lengthId === 'long' || lengthId === 'medium') ? lengthId : 'short';
    var diff = (difficultyId === 'darkest' || difficultyId === 'champion' || difficultyId === 'veteran') ? difficultyId : 'apprentice';
    var baseMap = {
      short:  { food: 8,  torch: 6,  bandage: 1, antivenom: 1, holy_water: 1, laudanum: 0, shovel: 1, key: 1 },
      medium: { food: 12, torch: 10, bandage: 2, antivenom: 2, holy_water: 1, laudanum: 1, shovel: 2, key: 2 },
      long:   { food: 16, torch: 14, bandage: 3, antivenom: 3, holy_water: 2, laudanum: 2, shovel: 3, key: 2 }
    };
    var qty = Object.assign({}, baseMap[len]);
    var diffBoost = diff === 'darkest' ? 2 : (diff === 'champion' ? 1 : 0);
    if (diffBoost > 0) {
      qty.torch += diffBoost * 2;
      qty.food += diffBoost * 2;
      qty.laudanum += diffBoost;
    }
    var regKey = (typeof regionId === 'string' && Object.prototype.hasOwnProperty.call(REGION_SUPPLY_BIAS, regionId)) ? regionId : null;
    var regMeta = regKey ? REGION_SUPPLY_BIAS[regKey] : null;
    if (regMeta && regMeta.extras) {
      var eKeys = Object.keys(regMeta.extras);
      for (var i = 0; i < eKeys.length; i++) {
        var ek = eKeys[i];
        qty[ek] = (qty[ek] || 0) + regMeta.extras[ek];
      }
    }
    function _calcCost(q) {
      var sum = 0;
      var ks = Object.keys(SUPPLY_UNIT_PRICES);
      for (var k = 0; k < ks.length; k++) {
        sum += Math.max(0, Math.floor(Number(q[ks[k]]) || 0)) * SUPPLY_UNIT_PRICES[ks[k]];
      }
      return sum;
    }
    var idealCost = _calcCost(qty);
    var hasBudget = Number.isFinite(Number(goldBudget)) && Number(goldBudget) >= 0;
    var budget = hasBudget ? Math.floor(Number(goldBudget)) : Infinity;
    var trimmed = false;
    // Trim lowest-priority supplies first when over budget
    var trimOrder = ['key', 'laudanum', 'holy_water', 'shovel', 'antivenom', 'bandage', 'torch', 'food'];
    var guard = 0;
    while (_calcCost(qty) > budget && guard < 200) {
      guard++;
      var reduced = false;
      for (var ti = 0; ti < trimOrder.length; ti++) {
        var tk = trimOrder[ti];
        if (qty[tk] > 0) {
          qty[tk]--;
          trimmed = true;
          reduced = true;
          break;
        }
      }
      if (!reduced) break;
    }
    var totalCost = _calcCost(qty);
    var labelsZh = { food: '干粮', torch: '火把', bandage: '绷带', antivenom: '解毒', holy_water: '圣水', laudanum: '镇静', shovel: '铁铲', key: '钥匙' };
    var labelsEn = { food: 'Food', torch: 'Torch', bandage: 'Bandage', antivenom: 'Antivenom', holy_water: 'HolyWater', laudanum: 'Laudanum', shovel: 'Shovel', key: 'Key' };
    var order = ['food', 'torch', 'bandage', 'antivenom', 'holy_water', 'laudanum', 'shovel', 'key'];
    var items = [];
    for (var oi = 0; oi < order.length; oi++) {
      var id = order[oi];
      if (qty[id] > 0) {
        items.push({ id: id, qty: qty[id], unitCost: SUPPLY_UNIT_PRICES[id], cost: qty[id] * SUPPLY_UNIT_PRICES[id], labelZh: labelsZh[id], labelEn: labelsEn[id] });
      }
    }
    var affordability = !trimmed ? 'full' : (totalCost > 0 ? 'budget_trimmed' : 'insufficient');
    var topStrZh = items.slice(0, 4).map(function (it) { return it.labelZh + '×' + it.qty; }).join(' ');
    var topStrEn = items.slice(0, 4).map(function (it) { return it.labelEn + '×' + it.qty; }).join(' ');
    var summaryZh = '🎒 推荐补给(' + totalCost + 'G' + (trimmed ? '/预算精简' : '') + ')：' + (topStrZh || '预算不足');
    var summaryEn = '🎒 Recommended Supplies (' + totalCost + 'G' + (trimmed ? ', trimmed' : '') + '): ' + (topStrEn || 'Low Gold');
    return {
      regionId: regKey || 'generic',
      difficultyId: diff,
      lengthId: len,
      items: items,
      quantities: qty,
      idealCost: idealCost,
      totalCost: totalCost,
      budgetLeft: hasBudget ? Math.max(0, budget - totalCost) : null,
      affordability: affordability,
      regionReasonZh: regMeta ? regMeta.zh : '常规远征配置：优先保障火把与干粮续航',
      regionReasonEn: regMeta ? regMeta.en : 'Standard loadout: prioritize Torch & Food sustain',
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: en ? summaryEn : summaryZh
    };
  }

  function computeBlacksmithCraftAdvisor(party, vault, resources, regionId, opts) {
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var heroes = Array.isArray(party) ? party.filter(Boolean) : [];
    var bag = Array.isArray(vault) ? vault.filter(Boolean) : [];
    var res = resources && typeof resources === 'object' ? resources : {};
    var _rawBsG = Number(res.gold);
    var _rawBsO = Number(res.ore);
    var gold = Number.isFinite(_rawBsG) ? Math.max(0, Math.min(1e9, _rawBsG)) : 0;
    var ore = Number.isFinite(_rawBsO) ? Math.max(0, Math.min(1e6, _rawBsO)) : 0;
    var legacySlots = ['weapon', 'armor', 'trinket1', 'trinket2'];
    var modernSlots = ['weapon_l', 'clothes', 'hat', 'bracer', 'weapon_r', 'pants', 'shoes', 'acc_l', 'acc_r', 'acc_c'];
    var slotLabels = {
      hat: ['头盔', 'Helm'], weapon_l: ['主手武器', 'Main Weapon'], clothes: ['胸甲', 'Armor'],
      bracer: ['护腕', 'Bracer'], acc_l: ['左饰品', 'Left Charm'], weapon_r: ['副手武器', 'Off-Hand'],
      pants: ['护腿', 'Greaves'], shoes: ['战靴', 'Boots'], acc_r: ['右饰品', 'Right Charm'],
      acc_c: ['核心圣物', 'Core Relic'], weapon: ['武器', 'Weapon'], armor: ['护甲', 'Armor'],
      trinket1: ['饰品1', 'Trinket 1'], trinket2: ['饰品2', 'Trinket 2']
    };
    var rarRank = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 };
    var actions = [];

    // 1. Free 0-gold upgrades sitting in vault
    for (var hi = 0; hi < heroes.length; hi++) {
      var h = heroes[hi];
      var hNameZh = String(h.zh_name || h.name || h.id || '英雄');
      var hNameEn = String(h.en_name || h.name || h.zh_name || h.id || 'Hero');
      var hName = en ? hNameEn : hNameZh;
      var eq = (h.equipment && typeof h.equipment === 'object' && Object.keys(h.equipment).length > 0) ? h.equipment : ((h.equip && typeof h.equip === 'object') ? h.equip : (h.equipment || {}));
      for (var bi = 0; bi < bag.length; bi++) {
        var cand = bag[bi];
        if (!cand || !cand.slot) continue;
        var curSlotItem = eq[cand.slot] || null;
        var sc = scoreGearUpgradeForHero(cand.stats || cand, (curSlotItem && (curSlotItem.stats || curSlotItem)) || {}, false);
        if (sc && Number(sc.score) >= 5) {
          actions.push({
            type: 'equip_from_vault',
            heroId: h.id || h.uid || null,
            heroName: hName,
            slot: cand.slot,
            itemName: String(en ? (cand.en || cand.name || cand.zh || cand.id || 'Gear') : (cand.zh || cand.name || cand.id || 'Gear')),
            goldCost: 0,
            oreCost: 0,
            affordable: true,
            roiScore: 1000 + Number(sc.score) * 10,
            reasonZh: '✨ 免费换装：给 ' + hNameZh + ' 换上仓库【' + (cand.zh || cand.name || cand.id) + '】(+战力 ' + Math.round(sc.score) + ')',
            reasonEn: '✨ Free Upgrade: Equip [' + (cand.en || cand.name || cand.id) + '] on ' + hNameEn + ' (+' + Math.round(sc.score) + ' score)'
          });
        }
      }

      // 2. Enhance equipped Legendary/Mythic/Epic gear below +5
      var isLegacyEq = !!(eq.weapon || eq.armor || eq.trinket1 || eq.trinket2) && !eq.weapon_l && !eq.clothes && !eq.hat;
      var slots = isLegacyEq ? legacySlots : modernSlots;
      var enhMap = h.enhanceMap || {};
      for (var si = 0; si < slots.length; si++) {
        var sl = slots[si];
        var slLbl = slotLabels[sl] || [sl, sl];
        var cur = eq[sl];
        if (cur && typeof cur === 'object') {
          var rr = rarRank[String(cur.rarity || 'common').toLowerCase()] || 1;
          var lvl = Math.max(0, Math.min(10, Math.floor(Number(enhMap[sl] || cur.enhance || 0))));
          if (rr >= 4 && lvl < 5) {
            var gCost = 100 * (lvl + 1);
            var oCost = 4 * (lvl + 1);
            var canAfford = gold >= gCost && ore >= oCost;
            var gain = rr * 6;
            actions.push({
              type: 'enhance_gear',
              heroId: h.id || h.uid || null,
              heroName: hName,
              slot: sl,
              itemName: String(en ? (cur.en || cur.name || cur.zh || cur.id || slLbl[1]) : (cur.zh || cur.name || cur.id || slLbl[0])),
              currentLevel: lvl,
              goldCost: gCost,
              oreCost: oCost,
              affordable: canAfford,
              roiScore: (canAfford ? 500 : 120) + Math.round((gain / Math.max(50, gCost)) * 1000),
              reasonZh: '⚒️ 强化主力：' + hNameZh + ' 的【' + (cur.zh || cur.name || slLbl[0]) + '】+' + lvl + '→+' + (lvl + 1) + ' (' + gCost + 'G/' + oCost + '精铁)',
              reasonEn: '⚒️ Enhance: ' + hNameEn + "'s [" + (cur.en || cur.name || slLbl[1]) + '] +' + lvl + '→+' + (lvl + 1) + ' (' + gCost + 'G/' + oCost + ' Ore)'
            });
          }
        } else {
          // 3. Craft to fill empty slot (base 240G + 14 Ore)
          var cGold = 240;
          var cOre = 14;
          var cAfford = gold >= cGold && ore >= cOre;
          actions.push({
            type: 'craft_region_gear',
            heroId: h.id || h.uid || null,
            heroName: hName,
            slot: sl,
            regionId: typeof regionId === 'string' ? regionId : null,
            goldCost: cGold,
            oreCost: cOre,
            affordable: cAfford,
            roiScore: (cAfford ? 650 : 180) + ((sl === 'weapon' || sl === 'weapon_l' || sl === 'weapon_r') ? 80 : 40),
            reasonZh: '🔨 补齐空位：为 ' + hNameZh + ' 打造' + slLbl[0] + '槽位装备 (' + cGold + 'G/' + cOre + '精铁)',
            reasonEn: '🔨 Fill Empty Slot: Craft ' + slLbl[1] + ' for ' + hNameEn + ' (' + cGold + 'G/' + cOre + ' Ore)'
          });
        }
      }
    }

    actions.sort(function (a, b) {
      if (a.affordable !== b.affordable) return a.affordable ? -1 : 1;
      return b.roiScore - a.roiScore;
    });
    var top = actions.slice(0, 5);
    var best = top[0] || null;
    var affordableCount = actions.filter(function (a) { return a.affordable; }).length;
    var sumZh = best ? best.reasonZh : '✅ 当前出征装备已全部齐备，可攒精铁冲击高阶区域基底';
    var sumEn = best ? best.reasonEn : '✅ Party gear is solid — save Ore for high-tier regional implicits';
    return {
      bestAction: best,
      actions: top,
      affordableCount: affordableCount,
      summaryZh: sumZh,
      summaryEn: sumEn,
      summaryText: en ? sumEn : sumZh
    };
  }

  function computePreEmbarkScorecard(party, state, regionId, opts) {
    var en = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var heroes = Array.isArray(party) ? party.filter(Boolean).slice(0, 4) : [];
    var st = (state && typeof state === 'object') ? state : {};
    var reg = typeof regionId === 'string' ? regionId : (st.selectedRegion || '');

    // 1. Party size & HP/Stress health (max 30)
    var hpStressScore = 0;
    var lowHp = 0, hiStress = 0;
    if (heroes.length >= 4) hpStressScore += 14;
    else hpStressScore += heroes.length * 3;
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var hp = Number(h.hp != null ? h.hp : (h.maxHp || 1));
      var mhp = Math.max(1, Number(h.maxHp || (h.stats && h.stats.maxHp) || 1));
      if (hp / mhp < 0.65) lowHp++;
      if (Number(h.stress || 0) >= 80) hiStress++;
    }
    hpStressScore += Math.max(0, 16 - lowHp * 5 - hiStress * 5);

    // 2. Squad elemental synergy (max 25)
    var syn = computeSquadSynergySummary(heroes);
    var synScore = syn && syn.tier === 'S' ? 25 : (syn && syn.tier === 'A' ? 20 : (syn && syn.tier === 'B' ? 14 : 8));

    // 3. Formation usability (max 20)
    var formAdv = (heroes.length >= 2 && typeof global.computeOptimalFormationOrder === 'function')
      ? global.computeOptimalFormationOrder(heroes, { forceEn: en })
      : null;
    var formScore = (!formAdv || !formAdv.shouldReorder) ? 20 : Math.max(6, 20 - (formAdv.mispositioned ? formAdv.mispositioned.length * 6 : 6));

    // 4. Supply readiness (max 15)
    var sup = st.supplies || {};
    var food = Number(sup.food || 0), torch = Number(sup.torch || 0);
    var supScore = (food >= 8 ? 8 : Math.round((food / 8) * 8)) + (torch >= 6 ? 7 : Math.round((torch / 6) * 7));

    // 5. Boss Implicits / Gear polish bonus (max 10)
    var impRes = (global.DDRetention && typeof global.DDRetention.computeBossImplicitSynergyTips === 'function')
      ? global.DDRetention.computeBossImplicitSynergyTips(heroes, { forceEn: en })
      : null;
    var impScore = impRes ? Math.min(10, impRes.syncedCount * 4 + (impRes.activeCount > 0 ? 2 : 0)) : 5;

    var total = Math.max(0, Math.min(100, hpStressScore + synScore + formScore + supScore + impScore));
    var grade = total >= 82 ? 'S' : (total >= 68 ? 'A' : (total >= 50 ? 'B' : 'C'));

    var topActionZh = '✅ 阵容、站位与补给均已就绪，可直接启程';
    var topActionEn = '✅ Squad, formation & supplies are ready — embark!';
    if (heroes.length < 4) {
      topActionZh = '👥 编队未满 4 人，建议先在酒馆补齐阵容';
      topActionEn = '👥 Party under 4 heroes — recruit before embarking';
    } else if (lowHp > 0 || hiStress > 0) {
      topActionZh = '🏥 队内存在残血/高压英雄，建议先休整或轮换替补';
      topActionEn = '🏥 Low HP or High Stress detected — rest or swap heroes';
    } else if (formAdv && formAdv.shouldReorder) {
      topActionZh = formAdv.summaryZh;
      topActionEn = formAdv.summaryEn;
    } else if (supScore < 12) {
      var load = computeSmartSupplyLoadout(reg, st.selectedDifficulty || 'apprentice', st.selectedLength || 'short', st.gold != null ? st.gold : 9999, { forceEn: en });
      topActionZh = load.summaryZh;
      topActionEn = load.summaryEn;
    }

    var summaryZh = '📋 出征综合评级 ' + grade + ' (' + total + '/100) · ' + topActionZh;
    var summaryEn = '📋 Pre-Embark Rating ' + grade + ' (' + total + '/100) · ' + topActionEn;
    return {
      score: total,
      grade: grade,
      breakdown: {
        hpStress: hpStressScore,
        squadSynergy: synScore,
        formationUsability: formScore,
        supplyReadiness: supScore,
        bossImplicits: impScore
      },
      topActionZh: topActionZh,
      topActionEn: topActionEn,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: en ? summaryEn : summaryZh
    };
  }

  function computeTavernRecoverySchedule(roster, partyUids, gold, opts) {
    var list = Array.isArray(roster) ? roster.filter(Boolean) : [];
    var pSet = Object.create(null);
    if (Array.isArray(partyUids)) {
      for (var pi = 0; pi < partyUids.length; pi++) {
        if (partyUids[pi]) pSet[String(partyUids[pi])] = true;
      }
    }
    var _rawGold = Number(gold);
    var budget = Number.isFinite(_rawGold) ? Math.max(0, Math.min(1e9, Math.floor(_rawGold))) : 0;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var _rawSlots = Number(opts && opts.maxSlots);
    var maxSlots = Number.isFinite(_rawSlots) ? Math.max(1, Math.min(4, Math.floor(_rawSlots))) : 3;

    var candidates = [];
    var healthyBench = [];
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      var uid = String(h.uid || h.id || ('hero_' + i));
      var inParty = !!pSet[uid];
      var _rawMhp = Number((h.stats && h.stats.maxHp) || h.maxHp);
      var mhp = (Number.isFinite(_rawMhp) && _rawMhp > 0) ? _rawMhp : 40;
      var _rawHp = (h.hp != null) ? Number(h.hp) : mhp;
      var hp = Number.isFinite(_rawHp) ? Math.max(0, Math.min(mhp, _rawHp)) : mhp;
      var hpPct = Math.round((hp / mhp) * 100);
      var _rawSt = Number(h.stress);
      var stress = Number.isFinite(_rawSt) ? Math.max(0, Math.min(200, Math.round(_rawSt))) : 0;
      var afflicted = !!(h.affliction || (h.resolveState && h.resolveState.type === 'affliction') || stress >= 100);
      var name = String(h.zh_name || h.name || h.id || uid);

      if (!inParty && !afflicted && stress < 45 && hpPct >= 75) {
        healthyBench.push({ uid: uid, name: name, stress: stress, hpPct: hpPct, level: Number(h.level || 1) });
      }
      if (!afflicted && stress < 50 && hpPct >= 70) continue;

      var urgency = 0;
      if (afflicted) urgency += 100;
      else if (stress >= 80) urgency += 70;
      else if (stress >= 50) urgency += 40;
      if (hpPct < 50) urgency += 35;
      else if (hpPct < 70) urgency += 15;
      if (inParty) urgency += 15;

      var facility = (afflicted || stress >= 80)
        ? { id: 'abbey_penance', cost: 220, labelZh: '修道院深层减压', labelEn: 'Abbey Penance' }
        : (stress >= 50)
          ? { id: 'tavern_ale', cost: 120, labelZh: '酒馆舒压小酌', labelEn: 'Tavern Ale' }
          : { id: 'sanitarium_rest', cost: 90, labelZh: '疗养院休整回血', labelEn: 'Sanitarium Rest' };

      candidates.push({
        uid: uid,
        name: name,
        inParty: inParty,
        stress: stress,
        hpPct: hpPct,
        afflicted: afflicted,
        urgency: urgency,
        facilityId: facility.id,
        facilityLabelZh: facility.labelZh,
        facilityLabelEn: facility.labelEn,
        cost: facility.cost
      });
    }

    candidates.sort(function (a, b) { return b.urgency - a.urgency || b.stress - a.stress; });
    healthyBench.sort(function (a, b) { return a.stress - b.stress || b.hpPct - a.hpPct || b.level - a.level; });

    var remGold = budget;
    var schedule = [];
    var totalCost = 0;
    var affordableCount = 0;
    for (var ci = 0; ci < candidates.length && schedule.length < maxSlots; ci++) {
      var c = candidates[ci];
      var canAfford = remGold >= c.cost;
      if (canAfford) {
        remGold -= c.cost;
        totalCost += c.cost;
        affordableCount++;
      }
      schedule.push(Object.assign({}, c, { affordable: canAfford }));
    }

    var swapSuggestions = [];
    var usedBench = Object.create(null);
    for (var si = 0; si < schedule.length; si++) {
      var item = schedule[si];
      if (!item.inParty) continue;
      if (!item.afflicted && item.stress < 75 && item.hpPct >= 50) continue;
      for (var bi = 0; bi < healthyBench.length; bi++) {
        var b = healthyBench[bi];
        if (usedBench[b.uid]) continue;
        usedBench[b.uid] = true;
        swapSuggestions.push({
          outUid: item.uid,
          outName: item.name,
          inUid: b.uid,
          inName: b.name,
          reasonZh: '建议轮换：' + item.name + '（压力' + item.stress + '）→ 替补 ' + b.name + '（压力' + b.stress + '）',
          reasonEn: 'Swap: ' + item.name + ' (Stress ' + item.stress + ') -> Bench ' + b.name + ' (Stress ' + b.stress + ')'
        });
        break;
      }
    }

    var needsRecovery = schedule.length > 0;
    var summaryZh = !needsRecovery
      ? '🍺 酒馆/修道院排班：全员状态良好，无需休整轮换'
      : ('🍺 休整排班 ' + affordableCount + '/' + schedule.length + ' 席（预算 ' + totalCost + 'G）：首推 ' + schedule[0].name + ' → ' + schedule[0].facilityLabelZh + (swapSuggestions.length ? (' · ' + swapSuggestions[0].reasonZh) : ''));
    var summaryEn = !needsRecovery
      ? '🍺 Recovery Schedule: Roster healthy, no downtime needed'
      : ('🍺 Recovery ' + affordableCount + '/' + schedule.length + ' slot(s) (' + totalCost + 'G): First ' + schedule[0].name + ' -> ' + schedule[0].facilityLabelEn + (swapSuggestions.length ? (' · ' + swapSuggestions[0].reasonEn) : ''));

    return {
      needsRecovery: needsRecovery,
      totalCost: totalCost,
      remainingGold: remGold,
      affordableCount: affordableCount,
      schedule: schedule,
      swapSuggestions: swapSuggestions,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function validateSanctuaryUiState(gameState, opts) {
    var g = (gameState && typeof gameState === 'object') ? gameState : null;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!g) {
      return {
        valid: false,
        issues: ['missing_state'],
        deadInParty: [],
        orphanPartyUids: [],
        duplicatePartyUids: [],
        summaryZh: '⚠️ 圣所状态缺失，已回退至安全默认视图',
        summaryEn: '⚠️ Sanctuary state missing — using safe fallback view',
        summaryText: isEn ? '⚠️ Sanctuary state missing — using safe fallback view' : '⚠️ 圣所状态缺失，已回退至安全默认视图'
      };
    }
    var issues = [];
    var roster = Array.isArray(g.roster) ? g.roster.filter(Boolean) : [];
    var byUid = Object.create(null);
    for (var i = 0; i < roster.length; i++) {
      if (roster[i] && typeof roster[i].uid === 'string' && roster[i].uid) {
        byUid[roster[i].uid] = roster[i];
      }
    }
    var rawParty = Array.isArray(g.partyUids) ? g.partyUids : (Array.isArray(g.party) ? g.party : []);
    var seen = Object.create(null);
    var deadInParty = [];
    var orphanPartyUids = [];
    var duplicatePartyUids = [];
    for (var pi = 0; pi < rawParty.length; pi++) {
      var uid = rawParty[pi];
      if (typeof uid !== 'string' || !uid || !byUid[uid]) {
        orphanPartyUids.push(String(uid));
        continue;
      }
      if (seen[uid]) {
        duplicatePartyUids.push(uid);
        continue;
      }
      seen[uid] = true;
      var h = byUid[uid];
      if (h.dead || h.alive === false) deadInParty.push(uid);
    }
    if (orphanPartyUids.length) issues.push('orphan_party_uid');
    if (duplicatePartyUids.length) issues.push('duplicate_party_uid');
    if (deadInParty.length) issues.push('dead_hero_in_party');

    var resChecks = [g.gold, (g.forgeOre !== undefined ? g.forgeOre : g.ore), g.heirlooms];
    for (var ri = 0; ri < resChecks.length; ri++) {
      var rv = resChecks[ri];
      if (rv !== undefined && (!Number.isFinite(Number(rv)) || Number(rv) < 0)) {
        issues.push('invalid_resource_value');
        break;
      }
    }

    var valid = issues.length === 0;
    var summaryZh = valid
      ? '✅ 圣所编队与资源状态校验通过'
      : ('⚠️ 圣所状态异常（' + issues.join(', ') + '），建议自动修正编队与资源');
    var summaryEn = valid
      ? '✅ Sanctuary roster & resource state valid'
      : ('⚠️ Sanctuary state issues (' + issues.join(', ') + ') — auto-repair recommended');
    return {
      valid: valid,
      issues: issues,
      deadInParty: deadInParty,
      orphanPartyUids: orphanPartyUids,
      duplicatePartyUids: duplicatePartyUids,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeEquipSwapDeltaPreview(hero, candidateItem, currentItem, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var h = (hero && typeof hero === 'object') ? hero : {};
    var cand = (candidateItem && typeof candidateItem === 'object') ? candidateItem : null;
    var curr = (currentItem && typeof currentItem === 'object') ? currentItem : null;
    var STAT_KEYS = ['atk', 'dmgPct', 'hp', 'spd', 'crit', 'def', 'res', 'dodge', 'healPct'];
    var deltas = {};
    var netScore = 0;
    var cStats = (cand && cand.stats && typeof cand.stats === 'object') ? cand.stats : {};
    var oStats = (curr && curr.stats && typeof curr.stats === 'object') ? curr.stats : {};
    for (var i = 0; i < STAT_KEYS.length; i++) {
      var k = STAT_KEYS[i];
      var cv = Number(Object.prototype.hasOwnProperty.call(cStats, k) ? cStats[k] : 0);
      var ov = Number(Object.prototype.hasOwnProperty.call(oStats, k) ? oStats[k] : 0);
      var d = (Number.isFinite(cv) ? cv : 0) - (Number.isFinite(ov) ? ov : 0);
      if (d !== 0) {
        deltas[k] = Math.round(d * 100) / 100;
        netScore += d * (k === 'hp' ? 0.35 : (k === 'spd' ? 3.0 : (k === 'crit' ? 2.2 : 1.5)));
      }
    }

    // Collect currently equipped items (excluding the slot being replaced)
    var slotKey = (cand && cand.slot) || (curr && curr.slot) || '';
    var eqObj = (h.equipment && typeof h.equipment === 'object') ? h.equipment : (h.equip && typeof h.equip === 'object' ? h.equip : {});
    var setCountsBefore = Object.create(null);
    var setCountsAfter = Object.create(null);
    var implicitCountsAfter = Object.create(null);
    var infusedAfter = 0;

    var slotKeys = Object.keys(eqObj);
    for (var s = 0; s < slotKeys.length; s++) {
      var sk = slotKeys[s];
      var it = eqObj[sk];
      if (!it || typeof it !== 'object') continue;
      if (it.setId && typeof it.setId === 'string') {
        setCountsBefore[it.setId] = (setCountsBefore[it.setId] || 0) + 1;
      }
      var eff = (sk === slotKey && cand) ? cand : it;
      if (eff.setId && typeof eff.setId === 'string') {
        setCountsAfter[eff.setId] = (setCountsAfter[eff.setId] || 0) + 1;
      }
      var impId = eff.implicitId || (eff.implicit && eff.implicit.id) || null;
      if (impId && typeof impId === 'string') {
        implicitCountsAfter[impId] = (implicitCountsAfter[impId] || 0) + 1;
      }
      if (eff.soulInfused || eff.infused) infusedAfter++;
    }
    if (cand && (!slotKey || !Object.prototype.hasOwnProperty.call(eqObj, slotKey))) {
      if (cand.setId && typeof cand.setId === 'string') {
        setCountsAfter[cand.setId] = (setCountsAfter[cand.setId] || 0) + 1;
      }
      var cImp = cand.implicitId || (cand.implicit && cand.implicit.id) || null;
      if (cImp && typeof cImp === 'string') {
        implicitCountsAfter[cImp] = (implicitCountsAfter[cImp] || 0) + 1;
      }
      if (cand.soulInfused || cand.infused) infusedAfter++;
    }

    var BREAKPOINTS = [2, 4, 6, 8];
    var breakpointsGained = [];
    var breakpointsLost = [];
    var allSets = Object.keys(setCountsBefore).concat(Object.keys(setCountsAfter));
    var seenSets = Object.create(null);
    for (var b = 0; b < allSets.length; b++) {
      var sid = allSets[b];
      if (seenSets[sid]) continue;
      seenSets[sid] = true;
      var bef = setCountsBefore[sid] || 0;
      var aft = setCountsAfter[sid] || 0;
      for (var bp = 0; bp < BREAKPOINTS.length; bp++) {
        var t = BREAKPOINTS[bp];
        if (bef < t && aft >= t) breakpointsGained.push(sid + ':' + t + 'pc');
        if (bef >= t && aft < t) breakpointsLost.push(sid + ':' + t + 'pc');
      }
    }

    var warningsZh = [];
    var warningsEn = [];
    if (breakpointsLost.length) {
      warningsZh.push('⚠️ 将失去套装阈值：' + breakpointsLost.join(', '));
      warningsEn.push('⚠️ Loses set threshold: ' + breakpointsLost.join(', '));
    }
    var candImp = cand && (cand.implicitId || (cand.implicit && cand.implicit.id)) || null;
    if (candImp && (implicitCountsAfter[candImp] || 0) > 1) {
      warningsZh.push('⚠️ 同名首领隐式词条不叠加（' + candImp + '）');
      warningsEn.push('⚠️ Duplicate Boss implicit does not stack (' + candImp + ')');
    }
    if (infusedAfter > 2) {
      warningsZh.push('⚠️ 超出单英雄秘法注魂上限（最多 2 件）');
      warningsEn.push('⚠️ Exceeds Soul Infuse cap (max 2 per hero)');
    }

    var verdict = (warningsZh.length && netScore < 15) ? 'caution' : (netScore > 0 || breakpointsGained.length ? 'upgrade' : (netScore < 0 ? 'downgrade' : 'sidegrade'));
    var vZh = verdict === 'upgrade' ? '推荐换装' : (verdict === 'caution' ? '注意阈值/词条冲突' : (verdict === 'downgrade' ? '战力下降' : '平替'));
    var vEn = verdict === 'upgrade' ? 'Recommended Upgrade' : (verdict === 'caution' ? 'Caution: Threshold/Implicit Conflict' : (verdict === 'downgrade' ? 'Downgrade' : 'Sidegrade'));
    var summaryZh = '⚖️ 换装评估：' + vZh + (breakpointsGained.length ? (' · 激活 ' + breakpointsGained.join(', ')) : '') + (warningsZh.length ? (' · ' + warningsZh[0]) : '');
    var summaryEn = '⚖️ Swap Eval: ' + vEn + (breakpointsGained.length ? (' · Activates ' + breakpointsGained.join(', ')) : '') + (warningsEn.length ? (' · ' + warningsEn[0]) : '');
    return {
      verdict: verdict,
      netScore: Math.round(netScore * 10) / 10,
      deltas: deltas,
      breakpointsGained: breakpointsGained,
      breakpointsLost: breakpointsLost,
      infusedAfter: infusedAfter,
      warningsZh: warningsZh,
      warningsEn: warningsEn,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function buildRecommendedPartyForExpedition(roster, regionId, difficultyId, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var list = Array.isArray(roster) ? roster.filter(function (h) { return h && typeof h === 'object' && !h.dead; }) : [];
    var diff = String(difficultyId || 'veteran').toLowerCase();
    var rid = String(regionId || 'northern_frost');
    if (!list.length) {
      return {
        regionId: rid,
        difficultyId: diff,
        partyUids: [],
        partyNames: [],
        hasSustain: false,
        hasTank: false,
        distinctElements: 0,
        summaryZh: '🧭 一键配队：暂无可用存活英雄',
        summaryEn: '🧭 Auto-Party: No living heroes available',
        summaryText: isEn ? '🧭 Auto-Party: No living heroes available' : '🧭 一键配队：暂无可用存活英雄'
      };
    }

    var analyze = function (h) {
      var skills = Array.isArray(h.skills) ? h.skills : [];
      var hasHeal = false, hasGuard = false, elems = [];
      for (var i = 0; i < skills.length; i++) {
        var sk = skills[i];
        if (!sk) continue;
        if (sk.heal || sk.stressHeal || sk.hot || sk.sot) hasHeal = true;
        if (sk.guard || sk.riposte || sk.taunt) hasGuard = true;
        var ek = sk.elem || sk.element;
        if (ek && elems.indexOf(ek) === -1) elems.push(ek);
      }
      var hp = Number.isFinite(Number(h.hp)) ? Number(h.hp) : 100;
      var mhp = Math.max(1, Number.isFinite(Number(h.maxHp)) ? Number(h.maxHp) : 100);
      var st = Number.isFinite(Number(h.stress)) ? Math.max(0, Number(h.stress)) : 0;
      var lv = Number.isFinite(Number(h.level)) ? Math.max(1, Number(h.level)) : 1;
      var baseScore = lv * 10 + (hp / mhp) * 35 - st * 0.45 + elems.length * 4;
      return { h: h, uid: String(h.uid || h.id), name: String(h.zh_name || h.name || h.id || '英雄'), hasHeal: hasHeal, hasGuard: hasGuard, elems: elems, baseScore: baseScore };
    };

    var pool = list.map(analyze).sort(function (a, b) { return b.baseScore - a.baseScore; });
    var chosen = [];
    var usedUid = Object.create(null);
    var pick = function (pred) {
      for (var i = 0; i < pool.length; i++) {
        if (!usedUid[pool[i].uid] && pred(pool[i])) {
          usedUid[pool[i].uid] = true;
          chosen.push(pool[i]);
          return true;
        }
      }
      return false;
    };

    // 1. Frontline Tank/Guard, 2. Sustain/Stress Healer, 3-4. Maximize element diversity & score
    pick(function (x) { return x.hasGuard; });
    pick(function (x) { return x.hasHeal; });
    while (chosen.length < 4 && chosen.length < pool.length) {
      var curElems = Object.create(null);
      for (var c = 0; c < chosen.length; c++) {
        for (var e = 0; e < chosen[c].elems.length; e++) curElems[chosen[c].elems[e]] = true;
      }
      var bestIdx = -1, bestVal = -1e9;
      for (var i = 0; i < pool.length; i++) {
        if (usedUid[pool[i].uid]) continue;
        var newElemBonus = 0;
        for (var j = 0; j < pool[i].elems.length; j++) {
          if (!curElems[pool[i].elems[j]]) newElemBonus += 14;
        }
        var val = pool[i].baseScore + newElemBonus;
        if (val > bestVal) { bestVal = val; bestIdx = i; }
      }
      if (bestIdx < 0) break;
      usedUid[pool[bestIdx].uid] = true;
      chosen.push(pool[bestIdx]);
    }

    var allE = Object.create(null);
    var hasSustain = false, hasTank = false;
    for (var k = 0; k < chosen.length; k++) {
      if (chosen[k].hasHeal) hasSustain = true;
      if (chosen[k].hasGuard) hasTank = true;
      for (var m = 0; m < chosen[k].elems.length; m++) allE[chosen[k].elems[m]] = true;
    }
    var distinctElements = Object.keys(allE).length;
    var partyUids = chosen.map(function (x) { return x.uid; });
    var partyNames = chosen.map(function (x) { return x.name; });
    var summaryZh = '🧭 一键推荐阵容（' + partyNames.join(' · ') + '）：' + distinctElements + ' 元素' + (hasTank ? ' · 含护卫' : '') + (hasSustain ? ' · 含续航' : '');
    var summaryEn = '🧭 Auto-Party (' + partyNames.join(' · ') + '): ' + distinctElements + ' elems' + (hasTank ? ' · Tank' : '') + (hasSustain ? ' · Sustain' : '');
    return {
      regionId: rid,
      difficultyId: diff,
      partyUids: partyUids,
      partyNames: partyNames,
      hasSustain: hasSustain,
      hasTank: hasTank,
      distinctElements: distinctElements,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeCompleteExpeditionBriefing(party, regionId, difficultyId, opts) {
    var isEn = !!(opts && opts.forceEn) || isEnglish();
    var list = Array.isArray(party) ? party.filter(function (h) { return h && typeof h === 'object' && !h.dead; }) : [];
    var rid = String(regionId || 'northern_frost');
    var diff = String(difficultyId || 'veteran');
    var synergy = (global.DDSkillEvolution && typeof global.DDSkillEvolution.computePartyDoctrineSynergyMatrix === 'function')
      ? global.DDSkillEvolution.computePartyDoctrineSynergyMatrix(list, opts)
      : null;
    var loot = (typeof global.summarizeRegionLootProfile === 'function')
      ? global.summarizeRegionLootProfile(rid, opts)
      : null;
    var camp = (typeof global.computeOptimalCampPlan === 'function')
      ? global.computeOptimalCampPlan(list, 12, opts)
      : null;
    var score = synergy ? synergy.score : (list.length >= 4 ? 70 : 40);
    var grade = score >= 85 ? 'S' : (score >= 70 ? 'A' : (score >= 52 ? 'B' : 'C'));
    var summaryZh = '📋 远征战前简报 [' + grade + ']：' + (synergy ? synergy.summaryZh : ('编队 ' + list.length + ' 人')) + (loot && loot.ok ? (' · ' + loot.summaryZh) : '');
    var summaryEn = '📋 Expedition Briefing [' + grade + ']: ' + (synergy ? synergy.summaryEn : ('Party ' + list.length)) + (loot && loot.ok ? (' · ' + loot.summaryEn) : '');
    return {
      regionId: rid,
      difficultyId: diff,
      partySize: list.length,
      score: score,
      grade: grade,
      synergy: synergy,
      lootProfile: loot,
      campPlan: camp,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function _escH13(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function renderEquipCompareHtml(candidateItem, equippedItem, hero, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!candidateItem || typeof candidateItem !== 'object') return '';
    var cName = _escH13(candidateItem.zh_name || candidateItem.name || candidateItem.id || (isEn ? 'Candidate' : '新装备'));
    var eName = equippedItem && typeof equippedItem === 'object'
      ? _escH13(equippedItem.zh_name || equippedItem.name || equippedItem.id || (isEn ? 'Equipped' : '当前装备'))
      : (isEn ? 'Empty Slot' : '空槽位');
    var cStats = (candidateItem.stats && typeof candidateItem.stats === 'object') ? candidateItem.stats : {};
    var eStats = (equippedItem && equippedItem.stats && typeof equippedItem.stats === 'object') ? equippedItem.stats : {};
    var statLabels = { dmgPct: isEn ? 'DMG%' : '伤害%', crit: isEn ? 'CRIT' : '暴击', acc: isEn ? 'ACC' : '精准', spd: isEn ? 'SPD' : '速度', dodge: isEn ? 'DODGE' : '闪避', prot: isEn ? 'PROT' : '护甲', maxHp: isEn ? 'HP' : '生命', stressResist: isEn ? 'STR-RES' : '抗压' };
    var keys = Object.keys(Object.assign({}, eStats, cStats));
    var deltaHtml = [];
    var netScore = 0;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      var cv = Number(cStats[k]); var ev = Number(eStats[k]);
      cv = Number.isFinite(cv) ? cv : 0;
      ev = Number.isFinite(ev) ? ev : 0;
      var diff = Math.round((cv - ev) * 10) / 10;
      if (diff === 0) continue;
      netScore += diff;
      var lbl = _escH13(statLabels[k] || k);
      var cls = diff > 0 ? 'eq-delta-pos' : 'eq-delta-neg';
      deltaHtml.push('<span class="' + cls + '">' + lbl + ' ' + (diff > 0 ? '+' : '') + diff + '</span>');
    }
    var warnings = [];
    var heroEq = (hero && hero.equipment && typeof hero.equipment === 'object') ? hero.equipment : ((hero && hero.equip && typeof hero.equip === 'object') ? hero.equip : {});
    var candImp = typeof candidateItem.implicitId === 'string' ? candidateItem.implicitId : '';
    if (candImp) {
      var eqSlots = Object.keys(heroEq);
      for (var s = 0; s < eqSlots.length; s++) {
        var sl = eqSlots[s];
        var other = heroEq[sl];
        if (!other || other === equippedItem || sl === candidateItem.slot) continue;
        if (other.implicitId === candImp) {
          warnings.push(isEn ? '⚠️ Duplicate Boss Implicit (non-stacking)' : '⚠️ 同区首领基底重复（不叠加）');
          break;
        }
      }
    }
    var infusedCount = 0;
    var slotsAll = Object.keys(heroEq);
    for (var j = 0; j < slotsAll.length; j++) {
      var it = heroEq[slotsAll[j]];
      if (it && it !== equippedItem && it.soulInfused) infusedCount++;
    }
    if (candidateItem.soulInfused && infusedCount >= 2) {
      warnings.push(isEn ? '⚠️ Exceeds 2/hero Soul Infuse cap' : '⚠️ 超出单英雄 2 件秘法注魂上限');
    }
    var rq = (typeof global.computeEquipRollQuality === 'function') ? global.computeEquipRollQuality(candidateItem) : null;
    var rqBadge = (rq && Number.isFinite(rq.overallPct))
      ? ('<span class="eq-roll-badge tier-' + _escH13(rq.tier || 'muted') + '">' + Math.round(rq.overallPct) + '%</span>')
      : '';
    var verdict = netScore > 0
      ? (isEn ? '▲ Upgrade' : '▲ 推荐换装')
      : (netScore < 0 ? (isEn ? '▼ Downgrade' : '▼ 保留现装') : (isEn ? '＝ Sidegrade' : '＝ 数值持平'));
    var warnHtml = warnings.length
      ? ('<div class="eq-cmp-warn">' + warnings.map(_escH13).join(' · ') + '</div>')
      : '';
    return '<div class="dd-equip-compare-card" data-verdict="' + (netScore > 0 ? 'up' : (netScore < 0 ? 'down' : 'even')) + '">' +
      '<div class="eq-cmp-head"><strong>' + cName + '</strong> ' + rqBadge + ' <span class="eq-cmp-vs">vs ' + eName + '</span> <span class="eq-cmp-verdict">' + _escH13(verdict) + '</span></div>' +
      '<div class="eq-cmp-deltas">' + (deltaHtml.length ? deltaHtml.join(' ') : ('<span>' + (isEn ? 'No stat delta' : '无基础数值差') + '</span>')) + '</div>' +
      ((global.DDMechUiBridge && typeof global.DDMechUiBridge.renderGearMechBadgeHtml === 'function')
        ? global.DDMechUiBridge.renderGearMechBadgeHtml(candidateItem)
        : '') +
      ((candidateItem.setId && global.DDMechUiBridge && typeof global.DDMechUiBridge.renderSetOrRelicMechHtml === 'function')
        ? global.DDMechUiBridge.renderSetOrRelicMechHtml(candidateItem.setId, null)
        : '') +
      ((global.DDM5TooltipHighlightPolish && typeof global.DDM5TooltipHighlightPolish.formatConciseTooltipHtml === 'function' && (candidateItem.specialDesc || candidateItem.desc))
        ? '<div class="eq-cmp-desc">' + global.DDM5TooltipHighlightPolish.formatConciseTooltipHtml(candidateItem.specialDesc || candidateItem.desc, { maxLen: 36 }) + '</div>'
        : '') +
      warnHtml +
      '</div>';
  }

  function evaluateExpeditionReadiness(party, regionId, difficulty, supplies, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    var list = Array.isArray(party) ? party.filter(function (h) { return h && typeof h === 'object'; }) : [];
    var diff = typeof difficulty === 'string' ? difficulty : 'apprentice';
    var sup = (supplies && typeof supplies === 'object') ? supplies : {};
    var issues = [];
    var score = 100;

    if (list.length < 4) {
      score -= 35;
      issues.push({ level: 'danger', code: 'party_short', text: isEn ? ('Party incomplete (' + list.length + '/4)') : ('出征队伍未满编（' + list.length + '/4 人）') });
    }
    var highStress = 0, lowDur = 0, emptySlots = 0, dupImps = 0;
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      var stVal = Number.isFinite(Number(h.stress)) ? Number(h.stress) : 0;
      if (stVal >= 60) highStress++;
      var eq = (h.equipment && typeof h.equipment === 'object') ? h.equipment : ((h.equip && typeof h.equip === 'object') ? h.equip : {});
      var seenImp = Object.create(null);
      if (!eq.weapon_l && !eq.weapon_r && !eq.weapon) emptySlots++;
      if (!eq.clothes && !eq.armor) emptySlots++;
      var eqKeys = Object.keys(eq);
      for (var k = 0; k < eqKeys.length; k++) {
        var it = eq[eqKeys[k]];
        if (!it || typeof it !== 'object') continue;
        if (typeof global.getEquipDurabilityRatio === 'function') {
          var ratio = global.getEquipDurabilityRatio(it);
          if (Number.isFinite(ratio) && ratio <= 0.25) lowDur++;
        }
        if (typeof it.implicitId === 'string' && it.implicitId) {
          if (seenImp[it.implicitId]) dupImps++;
          seenImp[it.implicitId] = true;
        }
      }
    }
    if (highStress > 0) {
      score -= Math.min(30, highStress * 12);
      issues.push({ level: highStress >= 2 ? 'danger' : 'warn', code: 'high_stress', text: isEn ? (highStress + ' hero(es) >=60 stress — visit Tavern') : (highStress + ' 名英雄压力 ≥60，建议先去酒馆减压') });
    }
    if (lowDur > 0) {
      score -= Math.min(20, lowDur * 8);
      issues.push({ level: 'warn', code: 'low_durability', text: isEn ? (lowDur + ' gear piece(s) <=25% durability — repair at Blacksmith') : (lowDur + ' 件装备耐久 ≤25%，建议铁匠铺修理') });
    }
    if (emptySlots > 0) {
      score -= Math.min(20, emptySlots * 6);
      issues.push({ level: 'warn', code: 'empty_core_slots', text: isEn ? (emptySlots + ' empty weapon/armor slot(s)') : ('存在 ' + emptySlots + ' 个武器/护甲空槽位') });
    }
    if (dupImps > 0) {
      score -= Math.min(15, dupImps * 8);
      issues.push({ level: 'warn', code: 'dup_implicit', text: isEn ? (dupImps + ' duplicate Boss implicit(s) wasted') : ('有 ' + dupImps + ' 处同区首领基底重复未叠加') });
    }
    var minTorch = diff === 'apprentice' ? 4 : 6;
    var minFood = diff === 'apprentice' ? 6 : 8;
    var torchCnt = Number.isFinite(Number(sup.torch)) ? Number(sup.torch) : 0;
    var foodCnt = Number.isFinite(Number(sup.food)) ? Number(sup.food) : 0;
    if (torchCnt < minTorch || foodCnt < minFood) {
      score -= 15;
      issues.push({ level: 'warn', code: 'low_supplies', text: isEn ? ('Low supplies (Torch ' + torchCnt + '/' + minTorch + ', Food ' + foodCnt + '/' + minFood + ')') : ('补给偏少（火把 ' + torchCnt + '/' + minTorch + '，食物 ' + foodCnt + '/' + minFood + '）') });
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    var status = score >= 80 ? 'READY' : (score >= 55 ? 'WARN' : 'DANGER');
    var summaryText = status === 'READY'
      ? (isEn ? ('✅ Ready to Embark (' + score + '/100)') : ('✅ 整备就绪（评分 ' + score + '/100）'))
      : ((status === 'DANGER' ? '🚨 ' : '⚠️ ') + (issues[0] ? issues[0].text : ''));
    return { status: status, score: score, regionId: typeof regionId === 'string' ? regionId : '', difficulty: diff, issues: issues, summaryText: summaryText };
  }

  function renderExpeditionReadinessHtml(report, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!report || typeof report !== 'object') return '';
    var st = _escH13(report.status || 'WARN');
    var sc = Number.isFinite(Number(report.score)) ? Math.round(Number(report.score)) : 0;
    var issues = Array.isArray(report.issues) ? report.issues.filter(Boolean) : [];
    var itemsHtml = issues.length
      ? ('<ul class="dd-ready-list">' + issues.slice(0, 4).map(function (it) {
          return '<li class="ready-' + _escH13(it.level || 'warn') + '">' + _escH13(it.text || '') + '</li>';
        }).join('') + '</ul>')
      : ('<div class="dd-ready-ok">' + (isEn ? 'All systems green — safe to embark.' : '全队状态、耐久与补给均达标，可直接出征。') + '</div>');
    return '<div class="dd-readiness-card status-' + st.toLowerCase() + '" data-score="' + sc + '">' +
      '<div class="dd-ready-head"><strong>' + _escH13(report.summaryText || '') + '</strong></div>' +
      itemsHtml +
      '</div>';
  }


  function renderBossDossierHtml(dossier, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : isEnglish();
    if (!dossier || typeof dossier !== 'object' || !dossier.ok) return '';
    var bosses = Array.isArray(dossier.bosses) ? dossier.bosses : [];
    var imps = Array.isArray(dossier.bossImplicits) ? dossier.bossImplicits : [];
    var bossLine = bosses.map(function (b) {
      var nm = _escH13(isEn ? (b.nameEn || b.nameZh || b.id) : (b.nameZh || b.nameEn || b.id));
      var wk = Array.isArray(b.weakestResists) && b.weakestResists.length
        ? (' (' + (isEn ? 'Weak: ' : '弱点：') + b.weakestResists.map(function (w) { return _escH13(w.key) + ' ' + w.val + '%'; }).join(', ') + ')')
        : '';
      return '<span class="dossier-boss-chip">👑 ' + nm + wk + '</span>';
    }).join(' ');
    var impLine = imps.map(function (im) {
      return '<span class="dossier-imp-chip">★ ' + _escH13(isEn ? (im.nameEn || im.nameZh || im.id) : (im.nameZh || im.id)) + '</span>';
    }).join(' ');
    return '<div class="dd-boss-dossier-card" data-region="' + _escH13(dossier.regionId || '') + '">' +
      '<div class="dossier-head"><strong>' + _escH13(dossier.summaryText || '') + '</strong></div>' +
      '<div class="dossier-bosses">' + bossLine + '</div>' +
      '<div class="dossier-implicits">' + impLine + '</div>' +
      '</div>';
  }

  function syncEmbarkReadinessBanner(party, regionId, difficulty, supplies, opts) {
    var rep = evaluateExpeditionReadiness(party, regionId, difficulty, supplies, opts);
    var html = renderExpeditionReadinessHtml(rep, opts);
    if (typeof document !== 'undefined' && document && typeof document.getElementById === 'function') {
      var host = document.getElementById('ddEmbarkReadinessHost');
      if (!host && typeof document.createElement === 'function') {
        var parentBar = document.getElementById('hamletFacilitiesBar');
        if (parentBar && parentBar.appendChild) {
          host = document.createElement('div');
          host.id = 'ddEmbarkReadinessHost';
          host.style.cssText = 'margin-top:6px;';
          parentBar.appendChild(host);
        }
      }
      if (host) host.innerHTML = html;
    }
    return rep;
  }


  function renderWeeklyDigestAndMilestonesHtml(saveState, opts) {
    var o = opts || {};
    var en = (typeof o.forceEn === 'boolean') ? o.forceEn : isEnglish();
    var st = (saveState && typeof saveState === 'object') ? saveState : ((global && global.G) || {});
    var digest = (global && global.DDRetention && typeof global.DDRetention.computeWeeklyExpeditionDigest === 'function')
      ? global.DDRetention.computeWeeklyExpeditionDigest(st, { forceEn: en })
      : null;
    var ms = (global && global.DDOnboardCoach && typeof global.DDOnboardCoach.computeProgressionMilestones === 'function')
      ? global.DDOnboardCoach.computeProgressionMilestones(st, { forceEn: en })
      : null;
    var roster = Array.isArray(st.roster) ? st.roster : [];
    var roleBal = (global && typeof global.evaluateRosterRoleBalance === 'function')
      ? global.evaluateRosterRoleBalance(roster, { forceEn: en })
      : null;

    var weekNum = (digest && Number.isFinite(Number(digest.week))) ? Number(digest.week) : Math.max(1, Number(st.week || 1));
    var pct = (ms && Number.isFinite(Number(ms.pct))) ? Math.max(0, Math.min(100, Math.round(Number(ms.pct)))) : 0;
    var doneCnt = (ms && Number.isFinite(Number(ms.completedCount))) ? Number(ms.completedCount) : 0;
    var totalCnt = (ms && Number.isFinite(Number(ms.totalCount))) ? Number(ms.totalCount) : 6;
    var nextGoal = (ms && ms.nextMilestone && (ms.nextMilestone.title || ms.nextMilestone.label))
      ? String(ms.nextMilestone.title || ms.nextMilestone.label)
      : (en ? 'All Milestones Complete' : '全里程碑已达成');
    var focusLine = (digest && digest.summaryText)
      ? String(digest.summaryText)
      : (en ? ('Week ' + weekNum + ' Sanctuary Active') : ('第 ' + weekNum + ' 周据点整备中'));
    var roleLine = (roleBal && roleBal.summaryText)
      ? '<div class="dd-wdm-role" style="margin-top:4px;font-size:11px;color:#cbd5e1;">' + escHtml(roleBal.summaryText) + '</div>'
      : '';

    return '<div class="dd-weekly-digest-card" data-week="' + escHtml(weekNum) + '" data-milestone-pct="' + escHtml(pct) + '" ' +
      'style="padding:8px 10px;border-radius:10px;background:rgba(18,15,26,0.92);border:1px solid rgba(229,185,99,0.34);color:#f3ead8;font-size:11.5px;line-height:1.45;max-width:100%;box-sizing:border-box;">' +
      '<div class="dd-wdm-head" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
        '<strong style="color:#fde68a;">' + escHtml(en ? ('🗓️ Week ' + weekNum + ' Progress') : ('🗓️ 第 ' + weekNum + ' 周征程总览')) + '</strong>' +
        '<span class="dd-wdm-badge" style="padding:1px 7px;border-radius:999px;background:rgba(74,222,128,0.16);border:1px solid rgba(74,222,128,0.4);color:#86efac;font-weight:800;font-size:10.5px;">' +
          escHtml((en ? 'Mastery ' : '里程碑 ') + doneCnt + '/' + totalCnt + ' (' + pct + '%)') +
        '</span>' +
      '</div>' +
      '<div class="dd-wdm-focus" style="color:#e2d9c5;">' + escHtml(focusLine) + '</div>' +
      '<div class="dd-wdm-bar" style="height:5px;margin:5px 0;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;">' +
        '<div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#f59e0b,#4ade80);"></div>' +
      '</div>' +
      '<div class="dd-wdm-next" style="font-size:11px;color:#93c5fd;">' + escHtml((en ? 'Next Goal: ' : '下阶段目标：') + nextGoal) + '</div>' +
      roleLine +
    '</div>';
  }


  function renderLootUpgradeBannerHtml(droppedItems, roster, opts) {
    var o = opts || {};
    var en = (typeof o.forceEn === 'boolean') ? o.forceEn : isEnglish();
    if (typeof global.detectRosterUpgrades !== 'function') return '';
    var drops = Array.isArray(droppedItems) ? droppedItems : [];
    var up = global.detectRosterUpgrades(drops, Array.isArray(roster) ? roster : [], { forceEn: en });
    if (!up || !Array.isArray(up.upgrades) || !up.upgrades.length) return '';
    var rows = up.upgrades.slice(0, 3).map(function (u) {
      var origItem = drops.find(function (d) { return d && d.id && d.id === u.itemId; }) || {};
      var rollVal = Number.isFinite(Number(origItem.rollPct)) ? Number(origItem.rollPct) : Number(u.rollPct || 0);
      var badge = (global.DDEquipSvg && typeof global.DDEquipSvg.renderEquipTierFrameBadge === 'function')
        ? global.DDEquipSvg.renderEquipTierFrameBadge(origItem.rarity || 'rare', rollVal, { hasImplicit: !!(origItem.implicit || origItem.bossImplicit) })
        : '';
      return '<div class="dd-loot-upg-row" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:3px 0;border-top:1px solid rgba(255,255,255,0.08);">' +
        '<span>⬆️ <b>' + escHtml(u.heroName || u.heroId || '') + '</b> · ' + escHtml(u.itemName || origItem.zh_name || origItem.zh || origItem.name || u.itemId || '') + ' ' + badge + '</span>' +
        '<span style="color:#86efac;font-weight:800;">+' + escHtml(Math.round(Number(u.scoreDelta || 0) * 10) / 10) + '</span>' +
      '</div>';
    }).join('');
    return '<div class="dd-loot-upg-banner" style="margin:6px 0;padding:7px 9px;border-radius:9px;background:rgba(16,32,24,0.92);border:1px solid rgba(74,222,128,0.42);font-size:11.5px;color:#e2f8ec;">' +
      '<div style="font-weight:800;color:#86efac;margin-bottom:3px;">' + escHtml(en ? ('✨ Gear Upgrades Found (' + up.upgrades.length + ')') : ('✨ 发现可提升装备（' + up.upgrades.length + ' 件）')) + '</div>' +
      rows +
    '</div>';
  }

  function renderPostBattleReportHtml(combatState, opts) {
    var o = opts || {};
    var en = (typeof o.forceEn === 'boolean') ? o.forceEn : isEnglish();
    var pm = (combatState && combatState.postmortem && combatState.postmortem.ok)
      ? combatState.postmortem
      : ((global.DDCombat && typeof global.DDCombat.diagnoseBattleOutcome === 'function') ? global.DDCombat.diagnoseBattleOutcome(combatState, { forceEn: en }) : null);
    if (!pm || !pm.ok) return '';
    var col = pm.grade === 'S' ? '#4ade80' : (pm.grade === 'A' ? '#38bdf8' : (pm.grade === 'B' ? '#fde047' : '#f87171'));
    var tips = Array.isArray(pm.recommendations) && pm.recommendations.length
      ? '<div class="dd-pbr-tip" style="margin-top:4px;font-size:11px;color:#fde68a;">💡 ' + escHtml(pm.recommendations[0]) + '</div>'
      : '';
    return '<div class="dd-post-battle-report" data-grade="' + escHtml(pm.grade) + '" style="margin:6px 0;padding:8px 10px;border-radius:9px;background:rgba(18,15,26,0.92);border:1px solid ' + col + ';font-size:11.5px;color:#f3ead8;">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
        '<strong style="color:' + col + ';">' + escHtml((en ? 'Battle Grade ' : '战局评级 ') + pm.grade) + '</strong>' +
        '<span style="font-size:10.5px;color:#cbd5e1;">' + escHtml(pm.rounds + 'R · HP ' + pm.avgHpPct + '% · ⚡' + pm.reactions) + '</span>' +
      '</div>' +
      '<div style="margin-top:3px;">' + escHtml(pm.summaryText || '') + '</div>' +
      tips +
    '</div>';
  }


  // H14-7: XSS-safe mobile-friendly Best-in-Slot upgrade plan card with roll-quality badges
  function renderBestInSlotPlanHtml(plan, opts) {
    var en = !!(opts && opts.forceEn) || isEnglish();
    if (!plan || !plan.ok || !Array.isArray(plan.recommendations) || !plan.recommendations.length) {
      var emptyMsg = (plan && plan.summaryText) || (en ? '✅ Current loadout is already optimal' : '✅ 当前配装已达仓库最优');
      return '<div class="dd-bis-plan dd-bis-empty" style="margin:6px 0;padding:7px 10px;border-radius:8px;background:rgba(15,23,42,0.86);border:1px solid rgba(56,189,248,0.32);font-size:11.5px;color:#cbd5e1;">' +
        escHtml(emptyMsg) + '</div>';
    }
    var rows = plan.recommendations.slice(0, 6).map(function (rec) {
      var badge = (global.DDEquipSvg && typeof global.DDEquipSvg.renderEquipTierFrameBadge === 'function')
        ? global.DDEquipSvg.renderEquipTierFrameBadge(rec.rarity || 'rare', rec.rollPct || 50, { hasImplicit: !!rec.bossImplicit })
        : null;
      var badgeHtml = (badge && badge.html)
        ? badge.html
        : '<span style="padding:1px 5px;border-radius:4px;background:rgba(250,204,21,0.16);color:#fde047;font-size:10px;">' + escHtml(String(rec.rollPct || 50) + '%') + '</span>';
      var infTag = rec.soulInfused
        ? '<span style="padding:1px 5px;border-radius:4px;background:rgba(168,85,247,0.22);color:#d8b4fe;font-size:10px;">' + (en ? 'Soul' : '魂注') + '</span>'
        : '';
      var impTag = rec.bossImplicit
        ? '<span style="padding:1px 5px;border-radius:4px;background:rgba(244,63,94,0.2);color:#fda4af;font-size:10px;">👑</span>'
        : '';
      return '<div class="dd-bis-row" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:4px 0;border-top:1px solid rgba(148,163,184,0.16);">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;min-width:0;">' +
          '<span style="color:#94a3b8;font-size:10.5px;">[' + escHtml(rec.slot || '') + ']</span>' +
          '<strong style="color:#f8fafc;">' + escHtml(rec.recommendedItemName || rec.recommendedItemId || '') + '</strong>' +
          badgeHtml + infTag + impTag +
        '</div>' +
        '<span style="color:#4ade80;font-weight:700;white-space:nowrap;">+' + escHtml(String(rec.scoreDelta || 0)) + '</span>' +
      '</div>';
    }).join('');
    return '<div class="dd-bis-plan" data-upgrades="' + escHtml(String(plan.upgradeCount || plan.recommendations.length)) + '" style="margin:6px 0;padding:8px 10px;border-radius:9px;background:rgba(15,23,42,0.92);border:1px solid rgba(74,222,128,0.42);font-size:11.5px;color:#e2e8f0;">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">' +
        '<strong style="color:#86efac;">' + escHtml(plan.summaryText || '') + '</strong>' +
        '<span style="font-size:10.5px;color:#cbd5e1;">' + escHtml((en ? 'Infused ' : '魂注 ') + (plan.soulInfusedCount || 0) + '/2') + '</span>' +
      '</div>' +
      rows +
    '</div>';
  }


  // H14-11: XSS-safe combined campfire respite plan + party doctrine synergy tactical brief card
  function renderCampPlanAndDoctrineBriefHtml(campPlan, doctrineMatrix, opts) {
    var en = !!(opts && opts.forceEn) || isEnglish();
    var cp = (campPlan && typeof campPlan === 'object') ? campPlan : null;
    var dm = (doctrineMatrix && typeof doctrineMatrix === 'object') ? doctrineMatrix : null;
    if (!cp && !dm) return '';
    var campHtml = '';
    if (cp && cp.summaryText) {
      var actPills = Array.isArray(cp.actions)
        ? cp.actions.slice(0, 5).map(function (a) {
            return '<span style="padding:2px 6px;border-radius:5px;background:rgba(251,191,36,0.15);border:1px solid rgba(251,191,36,0.35);color:#fde68a;font-size:10.5px;">' +
              escHtml((a.icon || '🔥') + (a.zh || a.id || '') + '(' + (a.cost || 0) + ')') + '</span>';
          }).join('')
        : '';
      var ambBadge = cp.ambushPrevented
        ? '<span style="padding:1px 6px;border-radius:4px;background:rgba(74,222,128,0.18);color:#86efac;font-size:10px;">' + (en ? '🛡️ No Ambush' : '🛡️ 防伏击') + '</span>'
        : '<span style="padding:1px 6px;border-radius:4px;background:rgba(248,113,113,0.2);color:#fca5a5;font-size:10px;">' + (en ? '⚠️ Ambush Risk' : '⚠️ 有伏击风险') + '</span>';
      campHtml = '<div class="dd-camp-plan-sec" style="margin-bottom:5px;">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">' +
          '<strong style="color:#fcd34d;">' + escHtml(cp.summaryText) + '</strong>' + ambBadge +
        '</div>' +
        (actPills ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px;">' + actPills + '</div>' : '') +
      '</div>';
    }
    var docHtml = '';
    if (dm && (dm.summaryText || dm.summaryZh)) {
      var docTitle = en ? (dm.summaryEn || dm.summaryText || '') : (dm.summaryZh || dm.summaryText || '');
      var tipsList = en ? (dm.tipsEn || []) : (dm.tipsZh || []);
      var tipRow = (Array.isArray(tipsList) && tipsList.length)
        ? '<div style="margin-top:3px;color:#93c5fd;font-size:10.5px;">💡 ' + escHtml(tipsList[0]) + '</div>'
        : '';
      docHtml = '<div class="dd-doctrine-brief-sec" style="' + (campHtml ? 'padding-top:5px;border-top:1px solid rgba(148,163,184,0.18);' : '') + '">' +
        '<div style="color:#e2e8f0;font-weight:600;">' + escHtml(docTitle) + '</div>' +
        tipRow +
      '</div>';
    }
    return '<div class="dd-camp-doctrine-brief" style="margin:6px 0;padding:8px 10px;border-radius:9px;background:rgba(15,23,42,0.92);border:1px solid rgba(125,211,252,0.34);font-size:11.5px;color:#e2e8f0;">' +
      campHtml + docHtml +
    '</div>';
  }

  global.DDSanctuaryUX = {
    SANCTUARY_THEMES: SANCTUARY_THEMES,
    SUPPLY_PRESETS: SUPPLY_PRESETS,
    PARTY_SLOT_META: PARTY_SLOT_META,
    isEnglish: isEnglish,
    refreshLanguage: refreshLanguage,
    applyTheme: applyTheme,
    getSavedThemeId: getSavedThemeId,
    getSavedSupplyPresetId: getSavedSupplyPresetId,
    setSavedSupplyPresetId: setSavedSupplyPresetId,
    applySupplyPresetToSupplies: applySupplyPresetToSupplies,
    getPartyPresets: getPartyPresets,
    savePartyPreset: savePartyPreset,
    loadPartyPreset: loadPartyPreset,
    resolveValidPartyUids: resolveValidPartyUids,
    renderGuildWorkbench: renderGuildWorkbench,
    getSelectedGuildHeroUid: getSelectedGuildHeroUid,
    formatSetPreviewHtml: formatSetPreviewHtml,
    renderSetPreviewCard: renderSetPreviewCard,
    syncSetPreviews: syncSetPreviews,
    filterReactions: filterReactions,
    renderReactionCodexHtml: renderReactionCodexHtml,
    mountReactionCodex: mountReactionCodex,
    renderM5TacticsCodexHtml: renderM5TacticsCodexHtml,
    computeExpeditionReadiness: computeExpeditionReadiness,
    renderReadinessStripHtml: renderReadinessStripHtml,
    syncExpeditionReadinessStrip: syncExpeditionReadinessStrip,
    getTorchTensionSpec: getTorchTensionSpec,
    renderTorchTensionPillHtml: renderTorchTensionPillHtml,
    getCurioRiskHint: getCurioRiskHint,
    syncDungeonTensionHud: syncDungeonTensionHud,
    computeEquipComparisonDeltas: computeEquipComparisonDeltas,
    renderEquipDeltaPillsHtml: renderEquipDeltaPillsHtml,
    scoreGearUpgradeForHero: scoreGearUpgradeForHero,
    getOnboardingChecklist: getOnboardingChecklist,
    renderOnboardingStripHtml: renderOnboardingStripHtml,
    dismissOnboarding: dismissOnboarding,
    ABYSS_CHALLENGE_TIERS: ABYSS_CHALLENGE_TIERS,
    getAbyssChallengeTier: getAbyssChallengeTier,
    renderAbyssMilestoneBadgeHtml: renderAbyssMilestoneBadgeHtml,
    computeRespiteRecoveryPlan: computeRespiteRecoveryPlan,
    renderRespitePlanHtml: renderRespitePlanHtml,
    computeSquadSynergySummary: computeSquadSynergySummary,
    renderSquadSynergyHtml: renderSquadSynergyHtml,
    resolveQuickActionKeybinding: resolveQuickActionKeybinding,
    bindQuickActionShortcuts: bindQuickActionShortcuts,
    computeMetaCollectionProgress: computeMetaCollectionProgress,
    renderMetaCollectionHtml: renderMetaCollectionHtml,
    recordDiscoveredReaction: recordDiscoveredReaction,
    buildExpeditionAfterActionSummary: buildExpeditionAfterActionSummary,
    renderAfterActionSummaryHtml: renderAfterActionSummaryHtml,
    recordAbyssDepthProgress: recordAbyssDepthProgress,
    computePartyReachableReactions: computePartyReachableReactions,
    computeSupplyRunwayForecast: computeSupplyRunwayForecast,
    diagnosePartyBuildGaps: diagnosePartyBuildGaps,
    computeRegionMatchupAdvice: computeRegionMatchupAdvice,
    renderRegionMatchupHtml: renderRegionMatchupHtml,
    recommendNextGearUpgradeStep: recommendNextGearUpgradeStep,
    computeThreeRouteReadiness: computeThreeRouteReadiness,
    suggestRosterSwapForRegion: suggestRosterSwapForRegion,
    computeSmartSupplyLoadout: computeSmartSupplyLoadout,
    computeBlacksmithCraftAdvisor: computeBlacksmithCraftAdvisor,
    computePreEmbarkScorecard: computePreEmbarkScorecard,
    computeTavernRecoverySchedule: computeTavernRecoverySchedule,
    validateSanctuaryUiState: validateSanctuaryUiState,
    computeEquipSwapDeltaPreview: computeEquipSwapDeltaPreview,
    buildRecommendedPartyForExpedition: buildRecommendedPartyForExpedition,
    computeCompleteExpeditionBriefing: computeCompleteExpeditionBriefing,
    renderEquipCompareHtml: renderEquipCompareHtml,
    evaluateExpeditionReadiness: evaluateExpeditionReadiness,
    renderExpeditionReadinessHtml: renderExpeditionReadinessHtml,
    renderBossDossierHtml: renderBossDossierHtml,
    syncEmbarkReadinessBanner: syncEmbarkReadinessBanner,
    renderWeeklyDigestAndMilestonesHtml: renderWeeklyDigestAndMilestonesHtml,
    renderLootUpgradeBannerHtml: renderLootUpgradeBannerHtml,
    renderPostBattleReportHtml: renderPostBattleReportHtml,
    renderBestInSlotPlanHtml: renderBestInSlotPlanHtml,
    renderCampPlanAndDoctrineBriefHtml: renderCampPlanAndDoctrineBriefHtml
  };

  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('sanctuary:lang_change', function (ev) {
      try {
        refreshLanguage();
        if (ev && ev.dismissOnboarding) dismissOnboarding();
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('sanctuary:refresh', function (ev) {
      try {
        var st = (ev && ev.state) || (global && global.DDState) || {};
        var heroUid = getSelectedGuildHeroUid();
        syncSetPreviews(st, heroUid);
        var uiCheck = validateSanctuaryUiState(st);
        var supply = computeSupplyRunwayForecast(st, ev && ev.regionId);
        var craft = computeBlacksmithCraftAdvisor(st, ev && ev.bsLv);
        var tavern = computeTavernRecoverySchedule(st);
        var recParty = buildRecommendedPartyForExpedition(st, ev && ev.regionId);
        var briefing = computeCompleteExpeditionBriefing(st, ev && ev.regionId, ev && ev.diffId);
        var torchHtml = renderTorchTensionPillHtml(st && st.torch);
        var bisHtml = renderBestInSlotPlanHtml(st, heroUid);
        var campHtml = renderCampPlanAndDoctrineBriefHtml(st, ev && ev.regionId);
        syncEmbarkReadinessBanner(st, ev && ev.regionId, ev && ev.diffId);
        if (ev && typeof ev.onResult === 'function') {
          ev.onResult({
            heroUid: heroUid, uiCheck: uiCheck, supply: supply, craft: craft,
            tavern: tavern, recParty: recParty, briefing: briefing,
            torchHtml: torchHtml, bisHtml: bisHtml, campHtml: campHtml
          });
        }
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('sanctuary:equip_preview', function (ev) {
      try {
        var delta = computeEquipSwapDeltaPreview(ev && ev.hero, ev && ev.nextItem, ev && ev.slot);
        var cmpHtml = renderEquipCompareHtml(ev && ev.curItem, ev && ev.nextItem);
        var lootHtml = renderLootUpgradeBannerHtml(ev && ev.hero, ev && ev.lootItems);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ delta: delta, cmpHtml: cmpHtml, lootHtml: lootHtml });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    var _onBattleDone = function (ev) {
      try {
        var aarHtml = renderAfterActionSummaryHtml(ev && ev.report);
        var postHtml = renderPostBattleReportHtml(ev && ev.report);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ aarHtml: aarHtml, postHtml: postHtml });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    };
    global.DDEvents.on('combat:victory', _onBattleDone);
    global.DDEvents.on('combat:defeat', _onBattleDone);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
