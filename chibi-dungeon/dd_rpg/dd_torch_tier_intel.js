/* M5_R79: Dungeon Torch Light-Tier Real-Time Modifiers & Threshold Popover (Standalone Additive Module) */
(function (global) {
  'use strict';
  if (global.__DD_TORCH_TIER_INTEL_V1__) return;
  global.__DD_TORCH_TIER_INTEL_V1__ = true;

  var TIERS = [
    {
      id: 'radiant',
      min: 75,
      max: 100,
      zh: '炽耀',
      en: 'Radiant',
      color: '#fde68a',
      border: 'rgba(251,191,36,0.55)',
      buffZh: '侦查 +15% · 英雄闪避 +4 · 奇袭敌方↑',
      buffEn: 'Scout +15% · Hero Dodge +4 · Surprise ↑',
      riskZh: '受压正常（1.0×）· 常规掉落',
      riskEn: 'Normal Stress (1.0x) · Base Loot',
      nextThreshold: 74,
      nextZh: '微光'
    },
    {
      id: 'dim',
      min: 50,
      max: 74,
      zh: '微光',
      en: 'Dim',
      color: '#fdba74',
      border: 'rgba(251,146,60,0.55)',
      buffZh: '战利品 +10% · 英雄暴击 +2%',
      buffEn: 'Loot +10% · Hero Crit +2%',
      riskZh: '受压 +10% · 敌方精准 +4',
      riskEn: 'Stress +10% · Enemy ACC +4',
      nextThreshold: 49,
      nextZh: '昏暗'
    },
    {
      id: 'shadowy',
      min: 25,
      max: 49,
      zh: '昏暗',
      en: 'Shadowy',
      color: '#c4b5fd',
      border: 'rgba(167,139,250,0.58)',
      buffZh: '战利品 +25% · 英雄暴击 +5%',
      buffEn: 'Loot +25% · Hero Crit +5%',
      riskZh: '受压 +20% · 敌方伤害 +12%',
      riskEn: 'Stress +20% · Enemy DMG +12%',
      nextThreshold: 24,
      nextZh: '漆黑'
    },
    {
      id: 'pitch_black',
      min: 0,
      max: 24,
      zh: '漆黑',
      en: 'Pitch Black',
      color: '#fda4af',
      border: 'rgba(244,63,94,0.62)',
      buffZh: '战利品 +50% · 英雄暴击 +8%',
      buffEn: 'Loot +50% · Hero Crit +8%',
      riskZh: '高危：受压 +40% · 敌方伤害 +25%',
      riskEn: 'Danger: Stress +40% · Enemy DMG +25%',
      nextThreshold: null,
      nextZh: null
    }
  ];

  function isEn() {
    try {
      if (typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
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

  function readLiveTorch() {
    if (global.__DD_LIVE_COMBAT__ && global.__DD_LIVE_COMBAT__.status === 'ongoing' && typeof global.__DD_LIVE_COMBAT__.torch === 'number') {
      return Math.max(0, Math.min(100, Math.round(global.__DD_LIVE_COMBAT__.torch)));
    }
    if (typeof global.__DD_GET_SAVE_SNAPSHOT__ === 'function') {
      try {
        var snap = global.__DD_GET_SAVE_SNAPSHOT__();
        if (snap && snap.exp && typeof snap.exp.torch === 'number') {
          return Math.max(0, Math.min(100, Math.round(snap.exp.torch)));
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    if (typeof document !== 'undefined') {
      var pill = document.getElementById('btnStageTorch');
      if (pill) {
        var m = /(\d{1,3})/.exec(pill.textContent || '');
        if (m) return Math.max(0, Math.min(100, parseInt(m[1], 10)));
      }
      var fill = document.getElementById('stageTorchFill');
      if (fill && fill.style && fill.style.width) {
        var w = parseFloat(fill.style.width);
        if (!isNaN(w)) return Math.max(0, Math.min(100, Math.round(w)));
      }
    }
    return 100;
  }

  function getTorchTierInfo(torchVal, en) {
    var v = (typeof torchVal === 'number' && !isNaN(torchVal))
      ? Math.max(0, Math.min(100, Math.round(torchVal)))
      : readLiveTorch();
    var tier = TIERS[TIERS.length - 1];
    for (var i = 0; i < TIERS.length; i++) {
      if (v >= TIERS[i].min && v <= TIERS[i].max) {
        tier = TIERS[i];
        break;
      }
    }
    var deltaToNext = (tier.nextThreshold != null) ? Math.max(1, v - tier.nextThreshold) : 0;
    return {
      torch: v,
      id: tier.id,
      label: en ? tier.en : tier.zh,
      color: tier.color,
      border: tier.border,
      buff: en ? tier.buffEn : tier.buffZh,
      risk: en ? tier.riskEn : tier.riskZh,
      deltaToNext: deltaToNext,
      nextLabel: tier.nextZh
    };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('ddM5R79TorchIntelStyle')) return;
    var st = document.createElement('style');
    st.id = 'ddM5R79TorchIntelStyle';
    st.textContent = [
      '.dd-torch-intel-pop{position:fixed;top:98px;right:8px;width:min(252px,calc(100vw - 16px));padding:8px 10px;border-radius:10px;background:rgba(16,12,32,0.95);border:1px solid rgba(251,191,36,0.5);box-shadow:0 8px 24px rgba(0,0,0,0.65);z-index:960;font-size:11px;line-height:1.4;color:#f3eeff;box-sizing:border-box;display:none;}',
      '.dd-torch-intel-pop.is-open{display:block;}',
      '.dd-ti-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;font-weight:900;font-size:12px;}',
      '.dd-ti-close{background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#e2dcf8;border-radius:6px;padding:1px 6px;font-size:11px;cursor:pointer;}',
      '.dd-ti-row{margin:2px 0;}',
      '.dd-ti-buff{color:#a7f3d0;font-weight:700;}',
      '.dd-ti-risk{color:#fecaca;}',
      '.dd-ti-next{margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.12);color:#cbd5e1;font-size:10.5px;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensurePop() {
    if (typeof document === 'undefined') return null;
    ensureStyle();
    var pop = document.getElementById('ddTorchTierIntelPop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'ddTorchTierIntelPop';
      pop.className = 'dd-torch-intel-pop';
      document.body.appendChild(pop);
    }
    return pop;
  }

  function showIntel(customTorch) {
    var pop = ensurePop();
    if (!pop) return null;
    var en = isEn();
    var info = getTorchTierInfo(customTorch, en);
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', en ? 'Torch light-tier modifiers' : '火把光阶效果说明');
    pop.style.borderColor = info.border;
    pop.innerHTML =
      '<div class="dd-ti-head">' +
        '<span style="color:' + info.color + ';">🔥 ' + info.torch + ' · ' + info.label + '</span>' +
        '<button type="button" class="dd-ti-close" id="btnCloseTorchIntel" aria-label="' + (en ? 'Close torch light-tier info' : '关闭火把光阶说明') + '" title="' + (en ? 'Close' : '关闭') + '"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
      '</div>' +
      '<div class="dd-ti-row dd-ti-buff">★ ' + info.buff + '</div>' +
      '<div class="dd-ti-row dd-ti-risk">⚠ ' + info.risk + '</div>' +
      (info.deltaToNext > 0
        ? ('<div class="dd-ti-next">' + (en ? ('Next tier in -' + info.deltaToNext + ' torch') : ('再降 ' + info.deltaToNext + ' 点火把 → 进入「' + info.nextLabel + '」')) + '</div>')
        : ('<div class="dd-ti-next">' + (en ? 'Minimum light tier (max loot / max danger)' : '已达最低光阶（战利品最高 / 高危状态）') + '</div>'));
    pop.classList.add('is-open');
    var clsBtn = document.getElementById('btnCloseTorchIntel');
    if (clsBtn) clsBtn.onclick = function () {
      try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { gainScale: 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      hideIntel();
    };
    return info;
  }

  function hideIntel() {
    var pop = (typeof document !== 'undefined') ? document.getElementById('ddTorchTierIntelPop') : null;
    if (pop) pop.classList.remove('is-open');
  }

  function toggleIntel(customTorch) {
    var pop = ensurePop();
    if (!pop) return null;
    if (pop.classList.contains('is-open')) {
      hideIntel();
      return null;
    }
    return showIntel(customTorch);
  }

  function boot() {
    if (typeof document === 'undefined') return;
    ensureStyle();
    var pill = document.getElementById('btnStageTorch');
    if (pill && !pill.__ddTorchIntelBound) {
      pill.__ddTorchIntelBound = true;
      pill.addEventListener('mouseenter', function () { showIntel(); });
      pill.addEventListener('mouseleave', function () { hideIntel(); });
      pill.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
        toggleIntel();
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }

  var api = {
    version: 'm5_r79_v1',
    getTorchTierInfo: getTorchTierInfo,
    showIntel: showIntel,
    hideIntel: hideIntel,
    toggleIntel: toggleIntel
  };
  global.DDTorchTierIntel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
