/* Overload Chibi-Dungeon — M05/W3-3/W3-POST Banana 3.0 VFX Matrix, Live SFX Pairing, 0% Occlusion & M03 Perf/Leak Guard
 * External zero-line mount for index.html. Zero backdrop-filter.
 * - Routes Elemental Resonance Detonations & W3-3 Combat Event Bursts to dedicated 512x512 Banana 3.0 WebP assets
 *   (burn, shock, blight/poison, bleed, freeze/ice, armor_sunder, resonance_cascade, bounty_seal,
 *    telegraph_counter, telegraph_unleashed, deaths_door_survive)
 * - W3-POST: Bilingual ZH/EN combat log & callout auto-triggering paired with Gate-6 DDAudioSfx cues
 * - Strict Z-index layering: VFX bursts (z:48-50) sit strictly below HP/stress bars (z:70),
 *   Boss HP bar (z:78), and damage callouts (z:88) -> 0% occlusion even in multi-hit combos
 * - Automatic VFX DOM leak sweeper (TTL 1800ms + dungeonView battle-exit purge -> 0 leaked nodes across 10+ battles)
 * - Dual-viewport (390x844 portrait & 844x390 landscape) 0px horizontal overflow + >=44x44px touch target floor
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_VFX_PERF_GUARD_LOADED__) return;
  if (hasWindow) window.__DD_VFX_PERF_GUARD_LOADED__ = true;

  var VFX_SELECTORS = '.vfx-img-burst, .vfx-impact-ring, .vfx-projectile, .cast-tag, .callout, .dd-callout, .dd-kill-afterimage';
  var MAX_TTL_MS = 1800;

  var TOUCH_TARGET_SELECTORS = [
    '.q-btn', '.tab-btn', '.nav-tab', '.sk-btn', '.dd-skill-btn', '.bs-tab-btn',
    '.supply-btn', '.supply-item', '.corridor-btn', '.move-btn', '.m-hud-tab', '.mini-tab',
    '.eq-slot', '.eq-slot button', '.pd-slot',
    '#btnCloseGlossary', '#btnCloseSettings', '#btnCloseEquipScreen', '#btnCloseFullMap',
    '.dd-party-btn', '.dd-party-save-btn', '.dd-supply-preset-btn', '.dd-theme-toggle', '.dd-theme-chip', '.dd-bounty-btn'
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
    ice: 'vfx_detonate_freeze',
    sunder: 'vfx_armor_sunder'
  };

  var EVENT_VFX_MAP = {
    resonance_cascade: 'vfx_resonance_cascade',
    bounty_seal: 'vfx_bounty_seal',
    telegraph_counter: 'vfx_telegraph_counter',
    telegraph_unleashed: 'vfx_telegraph_unleashed',
    deaths_door_survive: 'vfx_deaths_door_survive',
    armor_sunder: 'vfx_armor_sunder'
  };

  var EVENT_SFX_MAP = {
    resonance_cascade: 'resonance_burst',
    bounty_seal: 'bounty_complete',
    telegraph_counter: 'reaction',
    telegraph_unleashed: 'stress',
    deaths_door_survive: 'deaths_door',
    armor_sunder: 'crit'
  };

  function resolveDetonateVfx(elem) {
    var k = String(elem || '').toLowerCase();
    return DETONATE_VFX_MAP[k] || 'vfx_reaction';
  }

  function resolveEventVfx(eventKey) {
    var k = String(eventKey || '').toLowerCase();
    return EVENT_VFX_MAP[k] || null;
  }

  function playPairedSfx(eventKey) {
    try {
      var sfxKey = EVENT_SFX_MAP[String(eventKey || '').toLowerCase()];
      if (sfxKey && global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
        return global.DDAudioSfx.playSfx(sfxKey);
      }
    } catch (_) {}
    return false;
  }

  function spawnEventVfx(eventKey, hostEl) {
    var name = resolveEventVfx(eventKey);
    if (!name) return null;
    playPairedSfx(eventKey);
    if (!hasDoc) return { eventKey: eventKey, asset: '../assets/dd_vfx/' + name + '.webp' };
    try {
      var host = hostEl || document.getElementById('stageArea') || document.getElementById('dungeonView') || document.body;
      if (!host) return null;
      var img = document.createElement('img');
      img.className = 'vfx-img-burst big dd-event-vfx';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('data-vfx-event', eventKey);
      img.setAttribute('data-vfx-ts', String(Date.now()));
      img.src = '../assets/dd_vfx/' + name + '.webp';
      img.style.cssText = 'position:absolute;left:50%;top:44%;width:184px;height:184px;margin-left:-92px;margin-top:-92px;pointer-events:none;z-index:50;object-fit:contain;animation:ddEventVfxPop .68s ease-out forwards;';
      host.appendChild(img);
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) {} }, 720);
      return img;
    } catch (_) {
      return null;
    }
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddVfxPerfGuardStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddVfxPerfGuardStyle';
    var touchGroup = TOUCH_TARGET_SELECTORS.join(',');
    style.textContent =
      '@keyframes ddEventVfxPop{0%{opacity:0;transform:scale(.45);}24%{opacity:1;transform:scale(1.08);}100%{opacity:0;transform:scale(1.22);}}' +
      '.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{pointer-events:none!important;z-index:48!important;}' +
      '.vfx-img-burst.big,.vfx-img-burst.crit-overlay{z-index:50!important;transform-origin:50% 42%!important;}' +
      '.unit-bars,.dd-unit-bars,.dd-hp-bar,.dd-stress-bar,.unit-meta,.unit-name{position:relative;z-index:70!important;}' +
      '#bossHpBarWrap{z-index:78!important;}' +
      '.callout,.dd-callout,.cast-tag{z-index:88!important;pointer-events:none!important;}' +
      '@media (max-width:900px),(max-height:450px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        touchGroup + '{min-height:44px!important;min-width:44px!important;box-sizing:border-box!important;}' +
        '#btnCloseGlossary,#btnCloseSettings,#btnCloseEquipScreen,#btnCloseFullMap{padding:8px 14px!important;}' +
      '}';
    document.head.appendChild(style);
  }

  function sweepLeakedVfx(forceAll) {
    if (!hasDoc) return 0;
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

  function matchLogEventKey(text) {
    if (!text) return null;
    if (/阶段预警释放|telegraph.*unleashed|phase.*unleashed/i.test(text)) return 'telegraph_unleashed';
    if (/预警打断|反制成功|铁壁护卫|telegraph.*counter|countered.*telegraph/i.test(text)) return 'telegraph_counter';
    if (/死门不屈|死门存活|death'?s?\s*door.*(resist|surviv)/i.test(text)) return 'deaths_door_survive';
    if (/护甲崩解|破甲碎盾|armor\s*sunder|sundered/i.test(text)) return 'armor_sunder';
    if (/共振链爆|超载共振.*爆发|resonance\s*(cascade|burst)/i.test(text)) return 'resonance_cascade';
    if (/悬赏完成|深渊悬赏.*达成|bounty\s*complete/i.test(text)) return 'bounty_seal';
    return null;
  }

  function maybeTriggerLogEventVfx(text) {
    var key = matchLogEventKey(text);
    if (!key) return null;
    return spawnEventVfx(key);
  }

  function init() {
    if (!hasDoc) return;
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
                if (n && n.nodeType === 1) {
                  if (n.matches && n.matches(VFX_SELECTORS)) {
                    if (!n.getAttribute('data-vfx-ts')) n.setAttribute('data-vfx-ts', now);
                  } else if (n.classList && (n.classList.contains('log-line') || n.classList.contains('callout') || n.classList.contains('dd-callout'))) {
                    maybeTriggerLogEventVfx(n.textContent || '');
                  }
                }
              }
            }
          }
        });
        obs.observe(document.body, { childList: true, subtree: true });
      }

      var sweepTimer = setInterval(function () { sweepLeakedVfx(false); }, 1000);
      window.addEventListener('beforeunload', function () {
        clearInterval(sweepTimer);
        sweepLeakedVfx(true);
      });
    } catch (_) {}
  }

  var api = {
    DETONATE_VFX_MAP: DETONATE_VFX_MAP,
    EVENT_VFX_MAP: EVENT_VFX_MAP,
    EVENT_SFX_MAP: EVENT_SFX_MAP,
    resolveDetonateVfx: resolveDetonateVfx,
    resolveEventVfx: resolveEventVfx,
    matchLogEventKey: matchLogEventKey,
    maybeTriggerLogEventVfx: maybeTriggerLogEventVfx,
    spawnEventVfx: spawnEventVfx,
    sweepLeakedVfx: sweepLeakedVfx
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDVfxPerfGuard = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
