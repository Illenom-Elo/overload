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
    return list.filter(function (rx) {
      if (!rx || !Array.isArray(rx.req)) return false;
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

  function renderReactionCodexHtml(state) {
    var st = state || _rxCodexState;
    var en = isEnglish();
    var allRx = (global && Array.isArray(global.DD_REACTIONS)) ? global.DD_REACTIONS : [];
    var elemMap = (global && global.DD_ELEMENTS) || {};
    var elemKeys = Object.keys(elemMap);
    var filtered = filterReactions(st);
    var dualCount = allRx.filter(function (r) { return r && r.req && r.req.length === 2; }).length;
    var tripleCount = allRx.filter(function (r) { return r && r.req && r.req.length === 3; }).length;

    var rulesHtml = '<div class="dd-rx-rules-card">' +
      '<div class="dd-rx-rules-title">' +
        '<span>' + (en ? '⚗️ Multi-Element Reaction Rules (8 Elements · 48 Combos)' : '⚗️ 多元素反应核心规则（8 元素 · 48 种反应）') + '</span>' +
        '<span style="font-size:11px;color:#cbd5e1;">' + (en ? (dualCount + ' Dual + ' + tripleCount + ' Triple') : (dualCount + ' 双元素 + ' + tripleCount + ' 三元素终极')) + '</span>' +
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

    var clearBtn = (st.tier !== 'all' || (st.elements && st.elements.length))
      ? '<button type="button" class="dd-rx-pill" data-rx-reset="1">' + (en ? 'Reset' : '重置筛选') + '</button>'
      : '';

    var filterHtml = '<div class="dd-rx-filter-bar">' +
      '<div class="dd-rx-tier-row">' +
        '<div class="dd-rx-tier-group">' + tierBtns + clearBtn + '</div>' +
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
      return '<div class="dd-rx-card" style="--rx-col:' + _escRx(rx.color || '#f59e0b') + ';">' +
        '<div class="dd-rx-card-head">' +
          '<span class="dd-rx-name">' + _escRx(rx.name) + '</span>' +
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
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('[data-rx-tier],[data-rx-anchor],[data-rx-elem],[data-rx-reset]') : null;
        if (!t) return;
        if (t.hasAttribute('data-rx-reset')) {
          _rxCodexState.tier = 'all';
          _rxCodexState.anchor = 'all';
          _rxCodexState.elements = [];
        } else if (t.hasAttribute('data-rx-anchor')) {
          _rxCodexState.anchor = t.getAttribute('data-rx-anchor') || 'all';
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
      st.textContent = '.dd-ready-strip{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;margin:6px 0;border-radius:8px;background:rgba(18,15,24,0.86);border:1px solid rgba(198,162,92,0.28);font-size:11.5px;font-weight:700;}.dd-ready-pill{padding:2px 8px;border-radius:999px;border:1px solid rgba(255,255,255,0.14);}.dd-ready-pill.ok{background:rgba(34,197,94,0.18);border-color:rgba(74,222,128,0.45);color:#bbf7d0;}.dd-ready-pill.warn{background:rgba(245,158,11,0.2);border-color:rgba(251,191,36,0.55);color:#fde68a;}';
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
    host.innerHTML = renderReadinessStripHtml(computeExpeditionReadiness());
    return true;
  }

  function syncSetPreviews() {
    syncBlacksmithSetPreviews();
    syncPaperdollSetProgress();
    mountStageToolsMoreButton();
    mountReactionCodex();
    syncExpeditionReadinessStrip();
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
    syncExpeditionReadinessStrip: syncExpeditionReadinessStrip
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
