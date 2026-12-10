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
    } catch (_) {}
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
    } catch (_) {}
    return chosen;
  }

  // Apply synchronously before paint to guarantee 0 flicker
  var currentTheme = applyTheme(getSavedThemeId());

  function isEnglish() {
    try {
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
    } catch (_) {}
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
      '@media (max-width:600px){.hamlet-header{padding:5px 8px !important;gap:4px !important;}.hamlet-header .brand-title,.hamlet-header h1,#txtAppTitle{font-size:14px !important;line-height:1.2 !important;}.hamlet-header .res-pill{padding:2px 7px !important;font-size:11px !important;}.hamlet-header .q-btn{min-height:32px !important;padding:4px 8px !important;font-size:11px !important;}.hamlet-footer{padding:6px 8px max(6px,env(safe-area-inset-bottom)) !important;gap:5px !important;}.party-dock{gap:4px !important;}.dock-slot{padding:4px !important;min-height:0 !important;}.recruit-card,.roster-card{padding:8px 10px !important;gap:6px !important;}.stage-topbar{padding:4px 6px !important;gap:4px !important;flex-wrap:wrap !important;}.stage-tools{gap:4px !important;flex-wrap:wrap !important;}.stage-tools .q-btn{min-height:32px !important;padding:4px 7px !important;font-size:11px !important;}#btnStageToolsMore{display:inline-flex !important;align-items:center;justify-content:center;}.stage-tools:not(.dd-tools-expanded) #btnGlossaryStage,.stage-tools:not(.dd-tools-expanded) #btnLangStage,.stage-tools:not(.dd-tools-expanded) #btnDungeonEquip{display:none !important;}}' +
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
      'button:disabled,.q-btn:disabled,.dd-supply-preset-btn:disabled,.dd-party-btn:disabled{opacity:.48!important;filter:grayscale(.42);cursor:not-allowed!important;}' +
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
      try { _refreshCallbacks[i](); } catch (_) {}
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
          try { toggle.focus(); } catch (_) {}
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
    } catch (_) {}
  }

  var SUPPLY_PRESET_KEY = 'overload_dd_supply_preset_v1';
  var SUPPLY_PRESETS = [
    {
      id: 'balanced',
      icon: '⚖️',
      zh: '均衡标准',
      en: 'Balanced',
      hintZh: '全能均衡配给（适合常规推图）',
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
    } catch (_) {}
    return 'balanced';
  }

  function setSavedSupplyPresetId(id) {
    for (var i = 0; i < SUPPLY_PRESETS.length; i++) {
      if (SUPPLY_PRESETS[i].id === id) {
        try { localStorage.setItem(SUPPLY_PRESET_KEY, id); } catch (_) {}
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

    } catch (_) {}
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
    } catch (_) {}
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
    try { localStorage.setItem(PARTY_PRESET_KEY, JSON.stringify(list)); } catch (_) {}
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
    } catch (_) {}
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
        '<img src="' + esc(h.sprite) + '" alt="' + esc(h.zh_name) + '">' +
        '<div><div class="ght-name">' + esc(h.zh_name) + partyBadge + readyBadge + '</div><div class="ght-meta">' + stTag + ' · Lv.' + (h.skillLv || 1) + '</div></div>' +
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
          ? '<div class="ghb-cur"><b>Active Spec: [' + esc(spec.zh) + ']</b> · Passive "' + esc(passive ? passive.zh : '') + '": ' + esc(passive ? passive.desc : '') + '</div>'
          : '<div class="ghb-cur"><b>当前流派：【' + esc(spec.zh) + '】</b> · 被动「' + esc(passive ? passive.zh : '') + '」：' + esc(passive ? passive.desc : '') + '</div>')
      : '';
    var upBtnTxt = en
      ? ((h.skillLv || 1) >= 5 ? '✅ Max Tier' : (maxed ? '🔒 Req. Guild Lv.' + ((h.skillLv || 1) + 1) : '⬆️ Upgrade Skill Tier (' + cost + '🪙)'))
      : ((h.skillLv || 1) >= 5 ? '✅ 阶位已满' : (maxed ? '🔒 需公会 Lv.' + ((h.skillLv || 1) + 1) : '⬆️ 升级技能阶位 (' + cost + '🪙)'));

    var bannerHtml = '<div class="guild-hero-banner">' +
      '<img src="' + esc(h.sprite) + '" alt="' + esc(h.zh_name) + '">' +
      '<div class="ghb-info">' +
        '<div class="ghb-title"><span>' + esc(h.zh_name) + '</span>' +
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
      var mRole = mHook ? '<span class="guild-role-pill" style="background:' + esc(mHook.roleColor || '#facc15') + ';">' + esc(mHook.roleTag) + '</span>' : '';
      var mChips = (mHook && Array.isArray(mHook.tacticalStatuses) && mHook.tacticalStatuses.length)
        ? '<div class="guild-status-row">' + mHook.tacticalStatuses.map(function (stKey) { return '<span class="guild-st-chip">' + esc(chipMap[stKey] || stKey) + '</span>'; }).join('') + '</div>'
        : '';
      var mLoop = mHook && mHook.loopShort ? '<div class="guild-mech-loop">' + esc(mHook.loopShort) + '</div>' : '';
      var mSyn = mHook && mHook.s2Synergy ? '<div class="guild-mech-synergy">✨ ' + esc(mHook.s2Synergy) + '</div>' : '';
      var mTrade = mHook && mHook.tradeoffShort ? '<div class="guild-mech-tradeoff">⚠️ ' + esc(mHook.tradeoffShort) + '</div>' : '';
      var mKit = (evos[0].kitPreview && evos[0].kitPreview.items && evos[0].kitPreview.items.length)
        ? '<details class="guild-kit-diff" open><summary style="color:#fde68a;font-weight:800;cursor:pointer;">👑 ' + esc(evos[0].kitPreview.summaryText || (en ? 'Stage 2 Full 5-Skill Overhaul' : '二阶完全体5技重构总览')) + '</summary>' +
          evos[0].kitPreview.items.filter(function (it) { return it.changes && it.changes.length; }).slice(0, 5).map(function (it) {
            return '<div class="guild-kit-diff-item"><span style="color:#a5f3fc;">• ' + esc(it.baseName) + '</span><span>→ ' + esc(it.changes.join(' · ')) + '</span></div>';
          }).join('') + '</details>'
        : '';
      cardsHtml = '<div class="guild-branch-card ready" style="border-color:rgba(250,204,21,0.55);">' +
        '<div class="guild-bc-head"><div class="guild-bc-title">👑 ' + esc(mSpec.zh) + mRole + '</div><span class="guild-role-pill" style="background:#facc15;color:#140e24;">' + (en ? '✅ Stage 2 Mastered' : '✅ 已达二阶完全体') + '</span></div>' +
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
      var rolePill = hook ? '<span class="guild-role-pill" style="background:' + esc(hook.roleColor || '#fde047') + ';">' + esc(hook.roleTag) + '</span>' : '';
      var statusChips = (hook && Array.isArray(hook.tacticalStatuses) && hook.tacticalStatuses.length)
        ? '<div class="guild-status-row">' + hook.tacticalStatuses.map(function (stKey) {
            return '<span class="guild-st-chip">' + esc(chipMap[stKey] || stKey) + '</span>';
          }).join('') + '</div>'
        : '';
      var loopHtml = hook && hook.loopShort ? '<div class="guild-mech-loop">' + esc(hook.loopShort) + '</div>' : '';
      var synHtml = hook && hook.s2Synergy ? '<div class="guild-mech-synergy">✨ ' + esc(hook.s2Synergy) + '</div>' : '';
      var tradeHtml = hook && hook.tradeoffShort ? '<div class="guild-mech-tradeoff">⚠️ ' + esc(hook.tradeoffShort) + '</div>' : '';
      var diffSuffix = en ? ' (Click to expand 5-skill diff)' : '（点击展开5技重构明细）';
      var diffHtml = (ev.nextStage > 0 && ev.kitPreview && ev.kitPreview.items && ev.kitPreview.items.length)
        ? '<details class="guild-kit-diff"><summary style="color:#fde68a;font-weight:800;cursor:pointer;">🔄 ' + esc(ev.kitPreview.summaryText) + diffSuffix + '</summary>' +
          ev.kitPreview.items.filter(function (it) { return it.changes && it.changes.length; }).slice(0, 5).map(function (it) {
            return '<div class="guild-kit-diff-item"><span style="color:#a5f3fc;">• ' + esc(it.baseName) + '</span><span>→ ' + esc(it.changes.join(' · ')) + '</span></div>';
          }).join('') + '</details>'
        : '';

      return '<div class="guild-branch-card' + (canLearn ? ' ready' : '') + '">' +
        '<div class="guild-bc-head">' +
          '<div><div class="guild-bc-title">' + esc(ev.nextStage > 0 && pSpec ? pSpec.zh : ev.skillName) + rolePill + '</div>' +
          '<div style="font-size:11px;color:#93c5fd;margin-top:2px;">' + (en ? 'Trigger Skill: ' : '触发技：') + esc(ev.skillName) + ' (' + ev.uses + '/' + ev.reqUses + ')</div></div>' +
          '<button class="q-btn ' + (canLearn ? 'q-btn-mint' : '') + '" style="padding:4px 9px;font-size:11px;white-space:nowrap;" data-guild-evo="' + esc(h.uid) + ':' + ev.idx + ':' + ev.nextStage + '"' + (canLearn ? '' : ' disabled') + '>' + btnTxt + '</button>' +
        '</div>' +
        loopHtml + statusChips + synHtml + tradeHtml +
        '<div class="pd-sk-bar"><i style="width:' + ev.pct + '%"></i></div>' +
        diffHtml +
      '</div>';
    }).join('') + '</div>';

    var footHtml = en
      ? '<div class="guild-wb-foot"><span>Current Tier: ' + nextStageLabel + '</span><span>Heirlooms ' + (G.heirlooms || 0) + '🏺 · Guild Lv.' + guildLv + '/5</span></div>'
      : '<div class="guild-wb-foot"><span>当前阶段：' + nextStageLabel + '</span><span>传家宝 ' + (G.heirlooms || 0) + '🏺 · 公会 Lv.' + guildLv + '/5</span></div>';
    grid.innerHTML = stripHtml + '<div class="guild-wb-main">' + bannerHtml + cardsHtml + footHtml + '</div>';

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
      var mark = cnt >= 0 ? (cnt >= t.count ? '✓ ' : '○ ') : '✦ ';
      return '<div class="dd-set-tier-row ' + cls + '">' + mark + escHtml(t.text) + '</div>';
    }).join('');
    var badge = cnt >= 0 ? ('<span>' + cnt + '/' + maxTier + '</span>') : (s.regionZh ? ('<span>' + escHtml(s.regionZh) + '</span>') : '');
    return '<div class="dd-set-preview-card" data-set-id="' + escHtml(s.id) + '">' +
      '<div class="dd-set-preview-head"><span>🛡️ ' + escHtml(s.zh || s.id) + '</span>' + badge + '</div>' +
      (rows || ('<div class="dd-set-tier-row">' + escHtml(s.desc || '') + '</div>')) +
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
      if (sid && window.DD_SET_BY_ID && window.DD_SET_BY_ID[sid]) {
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
    btn.title = '更多地牢工具';
    btn.setAttribute('aria-label', '更多地牢工具');
    btn.setAttribute('aria-expanded', 'false');
    btn.onclick = function () {
      var open = tools.classList.toggle('dd-tools-expanded');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '✕' : '⋯';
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
        var hay = (rx.name || '') + ' ' + (rx.desc || '') + ' ' + (rx.id || '') + ' ' + rx.req.map(function (k) {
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
      if (Array.isArray(h.skills)) {
        for (var si = 0; si < h.skills.length; si++) {
          var sk = h.skills[si];
          if (!sk) continue;
          if (sk.element) addEl(sk.element);
          if (Array.isArray(sk.elements)) sk.elements.forEach(addEl);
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
          ? (' · Add <strong>' + _escRx(_mElName) + '</strong> to unlock Triple <strong>' + _escRx(_m0.reaction.name) + '</strong>')
          : (' · 再补 <strong>' + _escRx(_mElName) + '</strong> 可解锁三元素终极「<strong>' + _escRx(_m0.reaction.name) + '</strong>」');
      }
      rulesHtml += '<div class="dd-rx-party-match" style="margin-top:8px;padding:7px 10px;border-radius:8px;background:rgba(56,189,248,0.10);border:1px solid rgba(56,189,248,0.28);font-size:11.5px;color:#e0f2fe;">' +
        (en
          ? ('⚔️ Current Party Reachable: <strong>' + _pm.dualReachable.length + ' Dual</strong> + <strong>' + _pm.tripleReachable.length + ' Triple</strong>' + _nextTip)
          : ('⚔️ 当前小队可触发：<strong>' + _pm.dualReachable.length + ' 种双元素</strong> + <strong>' + _pm.tripleReachable.length + ' 种三元素</strong>' + _nextTip)) +
      '</div>';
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
          '<span class="dd-rx-name">' + _escRx(rx.name) + ' ' + discBadge + '</span>' +
          '<span class="dd-rx-tier-badge' + (isTriple ? ' triple' : '') + '">' + _escRx(tierLabel) + '</span>' +
        '</div>' +
        '<div class="dd-rx-formula">' + formula + '</div>' +
        '<div class="dd-rx-desc">' + _escRx(rx.desc || '') + '</div>' +
        (metaParts.length ? '<div class="dd-rx-meta">' + metaParts.map(function (p) { return '<span>• ' + _escRx(p) + '</span>'; }).join('') + '</div>' : '') +
      '</div>';
    }).join('') : '<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12.5px;">' + (en ? 'No matching reactions for selected elements (max 3 elements).' : '当前元素组合无对应反应（最多同时选择 3 种元素）。') + '</div>';

    return rulesHtml + filterHtml + '<div class="dd-rx-grid">' + cardsHtml + '</div>';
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
    if (defaultTab === 'glossary' || defaultTab === 'reactions') _rxCodexState.tab = defaultTab;
    var isRx = _rxCodexState.tab === 'reactions';
    tabs.innerHTML =
      '<button type="button" class="dd-glossary-tab' + (!isRx ? ' active' : '') + '" data-glossary-tab="glossary">' + (en ? '📖 Combat Glossary' : '📖 基础术语说明') + '</button>' +
      '<button type="button" class="dd-glossary-tab' + (isRx ? ' active' : '') + '" data-glossary-tab="reactions">' + (en ? '⚗️ 48 Elemental Reactions' : '⚗️ 48 元素反应图鉴') + '</button>';
    body.style.display = isRx ? 'none' : '';
    if (isRx) {
      panel.classList.add('active');
      panel.innerHTML = renderReactionCodexHtml(_rxCodexState);
    } else {
      panel.classList.remove('active');
    }
    return true;
  }


  /* ==================== C9-1: Expedition Pre-Flight Readiness Strip ==================== */
  function computeExpeditionReadiness(gameState) {
    var g = gameState || (global && global.G) || null;
    var roster = (g && Array.isArray(g.roster)) ? g.roster : [];
    var partyUids = (g && Array.isArray(g.party)) ? g.party : [];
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
    var food = Number(sup.food || 0);
    var torch = Number(sup.torch || 0);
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
    var _synHtml = _pHeroes.length ? renderSquadSynergyHtml(computeSquadSynergySummary(_pHeroes)) : '';
    var _metaHtml = renderMetaCollectionHtml(computeMetaCollectionProgress(_gNow));
    host.innerHTML = renderReadinessStripHtml(computeExpeditionReadiness()) + _synHtml + _metaHtml;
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
      st.textContent = '.dd-tension-pill{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;background:rgba(16,12,24,0.88);border:1px solid rgba(198,162,92,0.34);font-size:11px;line-height:1.25;margin-left:6px;}.dd-tension-pill.lvl-tense{border-color:rgba(251,146,60,0.65);}.dd-tension-pill.lvl-critical{border-color:rgba(248,113,113,0.85);background:rgba(48,12,18,0.9);}.dd-tp-head{font-weight:800;}.dd-tp-meta{color:#d7cee8;font-size:10.5px;}.dd-torch-tension-sub{font-size:9.5px;line-height:1.15;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px;opacity:0.95;}@media(max-width:900px){.dd-torch-tension-sub{max-width:128px;font-size:8.5px;}}.dd-curio-risk-banner{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 8px;padding:6px 9px;border-radius:8px;font-size:11px;line-height:1.35;background:rgba(22,16,32,0.86);border:1px solid rgba(251,191,36,0.45);color:#fde68a;}.dd-curio-risk-banner.risk-safe_match{border-color:rgba(74,222,128,0.55);color:#bbf7d0;background:rgba(14,34,26,0.84);}.dd-cr-tag{font-weight:900;white-space:nowrap;}.dd-cr-msg{color:#e7e1f4;}';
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
    var torchAnchor = document.getElementById('btnStageTorch') || document.getElementById('torchBar') || document.querySelector('.torch-pill');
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
      torchHost.innerHTML = '<span class="dd-tts-lvl lvl-' + tSpec.tensionLevel + '" style="color:' + tSpec.color + '">' + escHtml(tSpec.desc) + '</span>';
    }
    var propCard = document.querySelector('.corridor-prop-box .prop-card');
    if (propCard && document.getElementById('btnCurioTouch') && !propCard.querySelector('.dd-curio-risk-banner')) {
      var map = g.exp.map;
      var corr = map && map.corridors ? map.corridors.find(function (c) { return c.id === map.corridorId; }) : null;
      var tile = corr && corr.tiles ? corr.tiles[map.tileIdx] : null;
      if (tile && tile.curio) {
        var hint = getCurioRiskHint(tile.curio, g.exp.supplies);
        var descEl = propCard.querySelector('.prop-desc');
        if (descEl) descEl.insertAdjacentHTML('afterend', hint.badgeHtml);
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
    dmgPct: ['伤害%', 'DMG%']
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
    } catch (e) {}
    if (typeof document !== 'undefined') {
      var host = document.getElementById('ddOnboardingHost');
      if (host) host.style.display = 'none';
    }
    return true;
  }

  function getOnboardingChecklist(state, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var g = state || global.G || {};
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
      { id: 'supplies_stocked', done: Number(sup.food || 0) >= 2 && Number(sup.torch || 0) >= 2, label: en ? 'Stock Food & Torches' : '备齐干粮与火把', tip: en ? 'Use 1-tap Supply Preset' : '一键应用补给预设' },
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
    var p = plan || computeRespiteRecoveryPlan([], {}, 100, en);
    var cls = p.needsRespite ? 'warn' : 'ok';
    return '<div class="dd-respite-plan ' + cls + '">' +
      '<span class="dd-rp-title">' + (en ? '🏕️ Respite Advice: ' : '🏕️ 扎营休整建议：') + '</span>' +
      '<span class="dd-rp-body">' + escHtml(p.actions.join(' · ')) + '</span>' +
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
      if (!skills.length && global.DD_HERO_BY_ID && h.id && global.DD_HERO_BY_ID[h.id]) {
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
          if (ef.element && VALID_ELEM_SET[ef.element]) elemMap[ef.element] = 1;
          if (ef.type && VALID_ELEM_SET[ef.type]) elemMap[ef.type] = 1;
          if (ef.type === 'hot' || ef.type === 'heal') hasHealer = true;
          if (ef.type === 'sot' || ef.type === 'stress_heal') hasStressRelief = true;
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
    var s = summary || computeSquadSynergySummary([], en);
    var rxPreview = s.topReactions.length ? (' · ⚡ ' + s.topReactions.join(' / ')) : '';
    return '<div class="dd-synergy-strip tier-' + s.synergyTier + '">' +
      '<span class="dd-syn-tier">' + (en ? ('Synergy ' + s.synergyTier) : ('连携评级 ' + s.synergyTier)) + '</span>' +
      '<span class="dd-syn-meta">' + escHtml(s.advice + rxPreview) + '</span>' +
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
      if (act.action === 'light_torch') {
        var tb = document.getElementById('btnStageTorch');
        if (tb && tb.offsetParent !== null) tb.click();
      } else if (act.action === 'toggle_rx_codex') {
        var btn = document.getElementById('btnGlossaryStage') || document.getElementById('btnGlossaryHamlet');
        if (btn && btn.offsetParent !== null) btn.click();
      } else if (act.action === 'skill_slot') {
        var skBtns = document.querySelectorAll('#hudSkillRow [data-sk]:not([disabled])');
        if (skBtns && skBtns[act.index]) skBtns[act.index].click();
      } else if (act.action === 'close_modal') {
        var modalIds = ['confirmActionModal', 'unitDetailModal', 'glossaryModal', 'settingsModal', 'fullMapModal'];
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
    var rxDiscovered = Array.isArray(g.discoveredReactions)
      ? Math.min(48, new Set(g.discoveredReactions).size)
      : Math.min(48, Math.max(0, Math.floor(Number(g.reactionsDiscoveredCount || 0))));
    var abyssDepth = Math.min(15, Math.max(0, Math.floor(Number(g.abyssMaxDepth || (g.stats && g.stats.abyssMaxDepth) || 0))));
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
      '<span class="dd-mc-pill">' + (en ? 'Sets ' : '套装 ') + p.sets.current + '/36</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Reactions ' : '反应 ') + p.reactions.current + '/48</span>' +
      '<span class="dd-mc-pill">' + (en ? 'Abyss D' : '深渊 D') + p.abyssDepth.current + '/15</span>' +
      '</div>';
  }


  // ===== C10-3: EXPEDITION AFTER-ACTION SUMMARY & NEXT-TIER PREVIEW =====
  function recordAbyssDepthProgress(depth) {
    var g = global.G;
    if (!g || typeof g !== 'object') return 0;
    var d = Math.max(0, Math.min(99, Math.floor(Number(depth) || 0)));
    var prev = Math.max(0, Math.floor(Number(g.abyssMaxDepth || 0)));
    if (d > prev) g.abyssMaxDepth = d;
    return Math.max(prev, d);
  }

  function buildExpeditionAfterActionSummary(runStats, forceEn) {
    var en = (typeof forceEn === 'boolean') ? forceEn : isEnglish();
    var r = (runStats && typeof runStats === 'object') ? runStats : {};
    var victory = Boolean(r.victory);
    var gold = Math.max(0, Math.floor(Number(r.gold || 0)));
    var ore = Math.max(0, Math.floor(Number(r.ore || 0)));
    var heirlooms = Math.max(0, Math.floor(Number(r.heirlooms || 0)));
    var reactions = Math.max(0, Math.floor(Number(r.reactionsTriggered || 0)));
    var deaths = Math.max(0, Math.floor(Number(r.deaths || 0)));
    var depth = Math.max(0, Math.floor(Number(r.abyssDepth || 0)));
    var clears = Math.max(0, Math.floor(Number(r.clears || (victory ? 1 : 0))));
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
    var s = summary || buildExpeditionAfterActionSummary({}, en);
    return '<div class="dd-after-action" data-grade="' + s.grade + '">' +
      '<div class="dd-aa-head">' + escHtml(s.headline) + '</div>' +
      '<div class="dd-aa-stats">' +
        '<span>💰 ' + s.gold + 'G</span>' +
        '<span>⚒️ ' + s.ore + '</span>' +
        '<span>🏛️ ' + s.heirlooms + '</span>' +
        '<span>⚡ ' + (en ? (s.reactionsTriggered + ' Reactions') : ('触发反应 ' + s.reactionsTriggered + ' 次')) + '</span>' +
      '</div>' +
      renderAbyssMilestoneBadgeHtml(s.abyssTier.depth, s.abyssTier.clears, en) +
    '</div>';
  }

  function syncSetPreviews() {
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
    var s = expState || {};
    var rem = Math.max(0, Math.floor(Number(s.remainingRooms) || 0));
    var food = Math.max(0, Math.floor(Number(s.food) || 0));
    var torches = Math.max(0, Math.floor(Number(s.torches) || 0));
    var torch = Math.max(0, Math.min(100, Number.isFinite(Number(s.torch)) ? Number(s.torch) : 75));
    var alive = Math.max(1, Math.min(4, Math.floor(Number(s.partyAlive) || 4)));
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
        if (sk.type === 'attack' && Array.isArray(sk.targetRanks) && (sk.targetRanks.indexOf(3) !== -1 || sk.targetRanks.indexOf(4) !== -1)) {
          hasBacklineReach = true;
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
    diagnosePartyBuildGaps: diagnosePartyBuildGaps
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
