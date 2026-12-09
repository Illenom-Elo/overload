/* Overload Chibi-Dungeon — M05 Banana 3.0 VFX Matrix, 0% Occlusion & M03 Perf/Leak/Dual-Viewport Touch Guard
 * External zero-line mount for index.html. Zero backdrop-filter.
 * - Routes Elemental Resonance Detonations to dedicated 512x512 Banana 3.0 WebP assets
 *   (burn, shock, blight/poison, bleed, freeze/ice)
 * - Strict Z-index layering: VFX bursts (z:48-50) sit strictly below HP/stress bars (z:70),
 *   Boss HP bar (z:78), and damage callouts (z:88) -> 0% occlusion even in multi-hit combos
 * - Automatic VFX DOM leak sweeper (TTL 1800ms + dungeonView battle-exit purge -> 0 leaked nodes across 10+ battles)
 * - Dual-viewport (390x844 portrait & 844x390 landscape) 0px horizontal overflow + >=44x44px touch target floor
 *   across all interactive buttons including equipment slots and modal close buttons
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_VFX_PERF_GUARD_LOADED__) return;
  window.__DD_VFX_PERF_GUARD_LOADED__ = true;

  var VFX_SELECTORS = '.vfx-img-burst, .vfx-impact-ring, .vfx-projectile, .cast-tag, .callout, .dd-callout, .dd-kill-afterimage';
  var MAX_TTL_MS = 1800;

  var TOUCH_TARGET_SELECTORS = [
    '.q-btn', '.tab-btn', '.nav-tab', '.sk-btn', '.dd-skill-btn', '.bs-tab-btn',
    '.supply-btn', '.supply-item', '.corridor-btn', '.move-btn', '.m-hud-tab', '.mini-tab',
    '.eq-slot', '.eq-slot button', '.pd-slot',
    '#btnCloseGlossary', '#btnCloseSettings', '#btnCloseEquipScreen', '#btnCloseFullMap',
    '.dd-party-btn', '.dd-party-save-btn', '.dd-supply-preset-btn', '.dd-theme-toggle', '.dd-theme-chip'
  ];

  var DETONATE_VFX_MAP = {
    burn: 'vfx_detonate_burn',
    fire: 'vfx_detonate_burn',
    shock: 'vfx_detonate_shock',
    thunder: 'vfx_detonate_shock',
    blight: 'vfx_detonate_blight',
    poison: 'vfx_detonate_blight',
    bleed: 'vfx_detonate_bleed',
    freeze: 'vfx_detonate_freeze',
    ice: 'vfx_detonate_freeze'
  };

  function resolveDetonateVfx(elem) {
    var k = String(elem || '').toLowerCase();
    return DETONATE_VFX_MAP[k] || 'vfx_reaction';
  }

  function injectStyles() {
    if (document.getElementById('ddVfxPerfGuardStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddVfxPerfGuardStyle';
    var touchGroup = TOUCH_TARGET_SELECTORS.join(',');
    style.textContent =
      /* M05: 0% HP-bar, stress-bar, Boss-bar & damage-number occlusion in multi-hit combos */
      '.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{pointer-events:none!important;z-index:48!important;}' +
      '.vfx-img-burst.big,.vfx-img-burst.crit-overlay{z-index:50!important;transform-origin:50% 42%!important;}' +
      '.unit-bars,.dd-unit-bars,.dd-hp-bar,.dd-stress-bar,.unit-meta,.unit-name{position:relative;z-index:70!important;}' +
      '#bossHpBarWrap{z-index:78!important;}' +
      '.callout,.dd-callout,.cast-tag{z-index:88!important;pointer-events:none!important;}' +
      /* M03: Dual-viewport (390x844 portrait & 844x390 landscape) 0px overflow & >=44x44px touch targets */
      '@media (max-width:900px),(max-height:450px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        touchGroup + '{min-height:44px!important;min-width:44px!important;box-sizing:border-box!important;}' +
        '#btnCloseGlossary,#btnCloseSettings,#btnCloseEquipScreen,#btnCloseFullMap{padding:8px 14px!important;}' +
      '}';
    document.head.appendChild(style);
  }

  function sweepLeakedVfx(forceAll) {
    var removed = 0;
    try {
      var now = Date.now();
      var nodes = document.querySelectorAll(VFX_SELECTORS);
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var ts = Number(el.getAttribute('data-vfx-ts') || '0');
        if (!ts) {
          el.setAttribute('data-vfx-ts', String(now));
          if (forceAll) {
            el.remove();
            removed++;
          }
        } else if (forceAll || (now - ts) >= MAX_TTL_MS) {
          el.remove();
          removed++;
        }
      }
    } catch (_) {}
    return removed;
  }

  function init() {
    try {
      injectStyles();

      if (typeof MutationObserver !== 'undefined') {
        var obs = new MutationObserver(function (mutations) {
          var now = String(Date.now());
          for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            if (m.type === 'childList' && m.addedNodes) {
              for (var j = 0; j < m.addedNodes.length; j++) {
                var n = m.addedNodes[j];
                if (n && n.nodeType === 1 && n.matches && n.matches(VFX_SELECTORS)) {
                  if (!n.getAttribute('data-vfx-ts')) n.setAttribute('data-vfx-ts', now);
                }
              }
            }
          }
        });
        obs.observe(document.body, { childList: true, subtree: true });
      }

      var wasInDungeon = false;
      var sweepTimer = setInterval(function () {
        try {
          var dung = document.getElementById('dungeonView');
          var inDungeon = !!(dung && !dung.classList.contains('hidden'));
          if (wasInDungeon && !inDungeon) {
            sweepLeakedVfx(true);
          } else {
            sweepLeakedVfx(false);
          }
          wasInDungeon = inDungeon;
        } catch (_) {}
      }, 1200);

      window.addEventListener('beforeunload', function () {
        clearInterval(sweepTimer);
      });
    } catch (_) {}
  }

  global.DDVfxPerfGuard = {
    DETONATE_VFX_MAP: DETONATE_VFX_MAP,
    VFX_SELECTORS: VFX_SELECTORS,
    TOUCH_TARGET_SELECTORS: TOUCH_TARGET_SELECTORS,
    resolveDetonateVfx: resolveDetonateVfx,
    sweepLeakedVfx: sweepLeakedVfx,
    MAX_TTL_MS: MAX_TTL_MS
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
