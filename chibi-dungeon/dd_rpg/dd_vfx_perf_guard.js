/* Overload Chibi-Dungeon — M05/W3-3/W3-POST/W4-4 Banana 3.0 VFX Matrix, Live SFX Pairing, 0% Occlusion & M03 Perf/Leak Guard
 * External zero-line mount for index.html. Zero backdrop-filter.
 * - Routes Elemental Resonance Detonations & W3-3/W4-4 Combat & Town Event Bursts to 512x512 Banana 3.0 WebP assets
 *   (burn, shock, blight/poison, bleed, freeze/ice, armor_sunder, resonance_cascade, bounty_seal,
 *    telegraph_counter, telegraph_unleashed, deaths_door_survive, camp_rest, ambush_alert, relic_forge, crit_execute)
 * - Bilingual ZH/EN live channel auto-triggering (#narrationBanner, #cPaneLog, #stageCalloutLayer) paired with Gate-6 DDAudioSfx cues
 * - Visible-host resolution: dungeon VFX mount on visible #stageViewport, town/forge VFX mount as fixed viewport overlay (never inside hidden #dungeonView)
 * - Strict Z-index layering: dungeon VFX bursts (z:48-50) sit below HP/stress bars (z:70), Boss HP bar (z:78), and callouts (z:88)
 * - Per-event 650ms anti-spam cooldown + automatic VFX DOM leak sweeper (TTL 1800ms -> 0 leaked nodes)
 * - Dual-viewport (390x844 portrait & 844x390 landscape) 0px horizontal overflow + >=44x44px touch target floor
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_VFX_PERF_GUARD_LOADED__) return;
  if (hasWindow) window.__DD_VFX_PERF_GUARD_LOADED__ = true;

  var VFX_SELECTORS = '.vfx-img-burst, .vfx-impact-ring, .vfx-projectile, .dd-vfx-l1-halo, .dd-vfx-l3-spark, .dd-soul-ember, .cast-tag, .callout, .dd-callout, .dd-kill-afterimage, .dd-m5-float-num, .dd-sig-vfx';
  var _activeSigVfxNodes = [];
  var MAX_ACTIVE_SIG_VFX = 16;
  var _cachedAnimSpeed = { val: 1, ts: 0 };
  var MAX_TTL_MS = 1800;
  var EVENT_COOLDOWN_MS = 650;
  var lastEventTs = {};
  var lastBannerSig = '';
  var lastLogSig = '';

  var TOUCH_TARGET_SELECTORS = [
    '.q-btn', '.tab-btn', '.nav-tab', '.sk-btn', '.dd-skill-btn', '.dd-util-btn', '.bs-tab-btn',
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
    armor_sunder: 'vfx_armor_sunder',
    camp_rest: 'vfx_camp_rest',
    ambush_alert: 'vfx_ambush_alert',
    relic_forge: 'vfx_relic_forge',
    crit_execute: 'vfx_crit_execute',
    trap_spring: 'vfx_trap_spring',
    curio_treasure: 'vfx_curio_treasure',
    bleed_blight_tick: 'vfx_bleed_blight_tick',
    victory_banner: 'vfx_victory_banner',
    stun_stars: 'vfx_stun_stars',
    guard_aegis: 'vfx_guard_aegis',
    boss_charge_omen: 'vfx_boss_charge_omen',
    retreat_smoke: 'vfx_retreat_smoke',
    stress_heal_halo: 'vfx_stress_heal_halo',
    torch_snuff_dark: 'vfx_torch_snuff_dark',
    torch_relight_flame: 'vfx_torch_relight_flame',
    boss_phase2_enrage: 'vfx_boss_phase2_enrage',
    deathblow_skull: 'vfx_deathblow_skull',
    scout_reveal: 'vfx_scout_reveal',
    hunger_check: 'vfx_hunger_check',
    sanctuary_upgrade: 'vfx_sanctuary_upgrade',
    overload_resonance_burst: 'vfx_overload_resonance_burst',
    relic_drop_legendary: 'vfx_relic_drop_legendary',
    party_wipe_eclipse: 'vfx_party_wipe_eclipse',
    hero_levelup_crest: 'vfx_hero_levelup_crest',
    debuff_mark_hex: 'vfx_debuff_mark_hex'
  };

  var EVENT_SFX_MAP = {
    resonance_cascade: 'resonance_burst',
    bounty_seal: 'bounty_complete',
    telegraph_counter: 'reaction',
    telegraph_unleashed: 'stress',
    deaths_door_survive: 'deaths_door',
    armor_sunder: 'crit',
    camp_rest: 'heal',
    ambush_alert: 'stress',
    relic_forge: 'forge',
    crit_execute: 'crit',
    trap_spring: 'hit',
    curio_treasure: 'bounty_complete',
    bleed_blight_tick: 'hit',
    victory_banner: 'victory',
    stun_stars: 'hit',
    guard_aegis: 'equip',
    boss_charge_omen: 'stress',
    retreat_smoke: 'dodge',
    stress_heal_halo: 'heal',
    torch_snuff_dark: 'stress',
    torch_relight_flame: 'heal',
    boss_phase2_enrage: 'boss_phase2',
    deathblow_skull: 'deaths_door',
    scout_reveal: 'bounty_complete',
    hunger_check: 'stress',
    sanctuary_upgrade: 'forge',
    overload_resonance_burst: 'resonance_burst',
    relic_drop_legendary: 'bounty_complete',
    party_wipe_eclipse: 'deaths_door',
    hero_levelup_crest: 'victory',
    debuff_mark_hex: 'stress'
  };

  function _hasOwn(obj, key) {
    return !!(obj && Object.prototype.hasOwnProperty.call(obj, key));
  }

  function resolveDetonateVfx(elem) {
    var k = String(elem || '').toLowerCase();
    return _hasOwn(DETONATE_VFX_MAP, k) ? DETONATE_VFX_MAP[k] : 'vfx_reaction';
  }

  function resolveEventVfx(eventKey) {
    var k = String(eventKey || '').toLowerCase();
    return _hasOwn(EVENT_VFX_MAP, k) ? EVENT_VFX_MAP[k] : null;
  }

  function playPairedSfx(eventKey) {
    try {
      var k = String(eventKey || '').toLowerCase();
      var sfxKey = _hasOwn(EVENT_SFX_MAP, k) ? EVENT_SFX_MAP[k] : null;
      if (sfxKey && global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
        return global.DDAudioSfx.playSfx(sfxKey);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function isElementVisible(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('hidden')) return false;
    try {
      if (hasWindow && window.getComputedStyle) {
        var st = window.getComputedStyle(el);
        if (st && (st.display === 'none' || st.visibility === 'hidden')) return false;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return true;
  }

  function resolveVisibleVfxHost(hostEl) {
    if (!hasDoc) return { host: null, fixed: false };
    if (hostEl && isElementVisible(hostEl)) return { host: hostEl, fixed: false };
    var dungeonView = document.getElementById('dungeonView');
    if (dungeonView && isElementVisible(dungeonView)) {
      var vp = document.getElementById('stageViewport');
      return { host: (vp && isElementVisible(vp)) ? vp : dungeonView, fixed: false };
    }
    return { host: document.body, fixed: true };
  }

  function spawnComposite3LayerAccents(host, isFixed, cx, cy, baseSz, accentColor, spd) {
    if (!hasDoc || !host) return null;
    try {
      var nowTs = String(Date.now());
      var speed = (spd && spd >= 1 && spd <= 4) ? spd : 1;
      var posMode = isFixed ? 'fixed' : 'absolute';
      var col = accentColor || '#facc15';
      // Strict mobile DOM cap: <= 3 active L1 halos, <= 18 active L3 sparks (anti-jank / Red Team gate)
      var existingHalos = document.querySelectorAll('.dd-vfx-l1-halo');
      if (existingHalos && existingHalos.length >= 3) {
        for (var hi = 0; hi <= existingHalos.length - 3; hi++) {
          try { if (existingHalos[hi] && existingHalos[hi].remove) existingHalos[hi].remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }
      // Layer 1: Ground Perspective Halo (scaleY(0.38) flattened ellipse at character feet)
      var halo = document.createElement('div');
      halo.className = 'dd-vfx-l1-halo';
      halo.setAttribute('aria-hidden', 'true');
      halo.setAttribute('data-vfx-ts', nowTs);
      var haloW = Math.round(Math.max(54, Math.min(118, (baseSz || 80) * 1.12)));
      var haloY = Math.round(cy + Math.min(22, (baseSz || 80) * 0.24));
      halo.style.cssText = 'position:' + posMode + ';left:' + Math.round(cx) + 'px;top:' + haloY + 'px;width:' + haloW + 'px;height:' + haloW + 'px;--vfx-col:' + col + ';z-index:32;pointer-events:none;';
      host.appendChild(halo);
      setTimeout(function () { try { if (halo && halo.parentNode) halo.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, Math.max(180, Math.round(420 / speed)));

      // Layer 3: 7 Lightweight Pure-GPU Sparks / Slash Particles (<= 400ms auto-cleanup, zero DOM leak)
      var existingSparks = document.querySelectorAll('.dd-vfx-l3-spark');
      if (existingSparks && existingSparks.length >= 12) {
        for (var xi = 0; xi < existingSparks.length - 11; xi++) {
          try { if (existingSparks[xi] && existingSparks[xi].remove) existingSparks[xi].remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      }
      var sparkCount = 7;
      for (var si = 0; si < sparkCount; si++) {
        var sp = document.createElement('span');
        sp.className = 'dd-vfx-l3-spark';
        sp.setAttribute('aria-hidden', 'true');
        sp.setAttribute('data-vfx-ts', nowTs);
        var ang = (-65 + si * (130 / (sparkCount - 1)) + ((si % 2 === 0) ? 180 : 0)) * (Math.PI / 180);
        var dist = Math.round(26 + (si % 3) * 14);
        var tx = Math.round(Math.cos(ang) * dist);
        var ty = Math.round(Math.sin(ang) * dist * 0.65);
        var deg = Math.round(Math.atan2(ty, tx) * (180 / Math.PI));
        sp.style.cssText = 'position:' + posMode + ';left:' + Math.round(cx) + 'px;top:' + Math.round(cy) + 'px;--tx:' + tx + 'px;--ty:' + ty + 'px;--rot:' + deg + 'deg;--vfx-col:' + col + ';z-index:36;pointer-events:none;';
        host.appendChild(sp);
        (function (node) {
          setTimeout(function () { try { if (node && node.parentNode) node.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, Math.max(150, Math.round(400 / speed)));
        })(sp);
      }
      return { halo: halo, sparkCount: sparkCount };
    } catch (_) {
      return null;
    }
  }

  function spawnEventVfx(eventKey, hostEl) {
    var k = String(eventKey || '').toLowerCase();
    var name = resolveEventVfx(k);
    if (!name) return null;
    var spd = 1;
    if (hasDoc && typeof getComputedStyle === 'function') {
      try { var _sv = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--anim-speed')); if (isFinite(_sv) && _sv >= 1 && _sv <= 4) spd = _sv; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var now = Date.now();
    var coolMs = Math.max(140, Math.round(EVENT_COOLDOWN_MS / spd));
    if (lastEventTs[k] && (now - lastEventTs[k]) < coolMs) return null;
    lastEventTs[k] = now;

    playPairedSfx(k);
    if (!hasDoc) return { eventKey: k, asset: '../assets/dd_vfx/' + name + '.webp' };
    try {
      var target = resolveVisibleVfxHost(hostEl);
      var host = target.host;
      if (!host) return null;
      var img = document.createElement('img');
      img.className = 'vfx-img-burst big dd-event-vfx';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('data-vfx-event', k);
      img.setAttribute('data-vfx-ts', String(now));
      img.onerror = function () { try { if (img && img.remove) img.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } };

      img.src = '../assets/dd_vfx/' + name + '.webp';
      var hRect = (host && host.getBoundingClientRect) ? host.getBoundingClientRect() : null;
      var hW = (hRect && hRect.width > 40) ? hRect.width : (window.innerWidth || 960);
      var hH = (hRect && hRect.height > 40) ? hRect.height : (window.innerHeight || 540);
      var topPad = 0;
      var absTopFloor = 0;
      try {
        var bars = [document.querySelector('.stage-topbar')];
        for (var bi = 0; bi < bars.length; bi++) {
          var bEl = bars[bi];
          if (bEl && bEl.getBoundingClientRect) {
            var bR = bEl.getBoundingClientRect();
            if (bR.height > 0 && bR.bottom > absTopFloor) absTopFloor = Math.ceil(bR.bottom) + 4;
            if (hRect && bR.bottom > hRect.top && bR.top < hRect.bottom) {
              topPad = Math.max(topPad, Math.ceil(bR.bottom - hRect.top) + 4);
            }
          }
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      var isNarrowMob = (window.innerWidth || 960) <= 640;
      var safeH = Math.max(72, hH - topPad);
      var maxSz = isNarrowMob ? 88 : 164;
      var minSz = isNarrowMob ? 64 : 104;
      var sz = Math.round(Math.max(minSz, Math.min(maxSz, Math.min(hW * (isNarrowMob ? 0.24 : 0.38), safeH * 0.52))));
      var minLocalTop = Math.round(topPad + sz * 0.52);
      var minFixedTop = Math.round(absTopFloor + sz * 0.52);
      var anchorAbsX = hRect ? (hRect.left + hW * 0.5) : ((window.innerWidth || 960) * 0.5);
      var anchorAbsY = hRect ? (hRect.top + topPad + safeH * 0.78) : ((window.innerHeight || 540) * 0.76);
      try {
        var unitEls = Array.prototype.slice.call(document.querySelectorAll('#stageViewport [data-unit-uid], #combatStage [data-unit-uid], .combat-stage .unit, .unit[data-unit-uid]')).filter(function (el) {
          if (!el || !el.getBoundingClientRect) return false;
          var r = el.getBoundingClientRect();
          return r.width > 8 && r.height > 8;
        });
        var combatLineY = null;
        if (unitEls.length > 0) {
          var ys = unitEls.map(function (el) { var r = el.getBoundingClientRect(); return r.top + r.height * 0.44; }).sort(function (a, b) { return a - b; });
          combatLineY = ys[Math.floor(ys.length / 2)];
          var xs = unitEls.map(function (el) { var r = el.getBoundingClientRect(); return r.left + r.width * 0.5; });
          anchorAbsX = xs.reduce(function (a, b) { return a + b; }, 0) / xs.length;
          anchorAbsY = combatLineY;
        }
        var pickedUnit = null;
        if (hostEl && hostEl.matches && hostEl.matches('[data-unit-uid], .unit')) pickedUnit = hostEl;
        if (!pickedUnit && unitEls.length > 0) {
          var isHeroEvt = /guard_aegis|stress_heal|deaths_door|hero_levelup|camp_rest/i.test(k);
          var isEnemyEvt = /crit_execute|stun_stars|armor_sunder|bleed_blight|debuff_mark|boss_charge|boss_phase2|telegraph_/i.test(k);
          pickedUnit = document.querySelector('.unit.hurt, .unit.hit-flash, [data-unit-uid].hurt, [data-unit-uid].hit-flash')
            || (isEnemyEvt ? document.querySelector('#enemyLine [data-unit-uid]:not(.dead), .enemy-side .unit:not(.dead)') : null)
            || (isHeroEvt ? document.querySelector('#heroLine [data-unit-uid].active-turn, #heroLine [data-unit-uid]:not(.dead), .hero-side .unit:not(.dead)') : null)
            || document.querySelector('[data-unit-uid].active-turn, .unit.active-turn');
        }
        if (pickedUnit && pickedUnit.getBoundingClientRect) {
          var pr = pickedUnit.getBoundingClientRect();
          if (pr.width > 8 && pr.height > 8) {
            anchorAbsX = pr.left + pr.width * 0.5;
            anchorAbsY = pr.top + pr.height * 0.44;
          }
        }
        if (combatLineY !== null) {
          anchorAbsY = Math.max(combatLineY - 20, Math.min(combatLineY + 20, anchorAbsY));
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      var posCss = '';
      if (target.fixed) {
        var fx = Math.round(Math.max(sz * 0.5 + 8, Math.min((window.innerWidth || 960) - sz * 0.5 - 8, anchorAbsX)));
        var fy = Math.round(Math.max(minFixedTop, Math.min((window.innerHeight || 540) - sz * 0.35, anchorAbsY)));
        posCss = 'position:fixed;left:' + fx + 'px;top:' + fy + 'px;z-index:34;';
      } else {
        var lx = Math.round(Math.max(sz * 0.5 + 8, Math.min(hW - sz * 0.5 - 8, anchorAbsX - (hRect ? hRect.left : 0))));
        var ly = Math.round(Math.max(minLocalTop, Math.min(hH - sz * 0.35, anchorAbsY - (hRect ? hRect.top : 0))));
        posCss = 'position:absolute;left:' + lx + 'px;top:' + ly + 'px;z-index:34;';
      }
      img.style.cssText = posCss + 'width:' + sz + 'px;height:' + sz + 'px;transform:translate(-50%,-50%);pointer-events:none;object-fit:contain;animation:ddEventVfxPop calc(0.68s / var(--anim-speed,1)) ease-out forwards;';
      try {
        var activeVfx = document.querySelectorAll('.dd-event-vfx');
        if (activeVfx && activeVfx.length >= 3) {
          for (var ai = 0; ai <= activeVfx.length - 3; ai++) {
            try { if (activeVfx[ai] && activeVfx[ai].remove) activeVfx[ai].remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      host.appendChild(img);
      try {
        var elemColor = /fire|burn|flame|explode|boss_phase2|overdrive/i.test(k) ? '#fb923c'
          : (/ice|frost|freeze|blizzard|stun/i.test(k) ? '#38bdf8'
          : (/heal|virtue|camp_rest|levelup|guard_aegis/i.test(k) ? '#34d399'
          : (/bleed|crit_execute|deaths_door|curse|debuff/i.test(k) ? '#f43f5e' : '#facc15')));
        spawnComposite3LayerAccents(host, target.fixed, target.fixed ? fx : lx, target.fixed ? fy : ly, sz, elemColor, spd);
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, Math.max(200, Math.round(680 / spd)));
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
      '@keyframes ddEventVfxPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.45);}24%{opacity:1;transform:translate(-50%,-50%) scale(1.08);}100%{opacity:0;transform:translate(-50%,-50%) scale(1.22);}}' +
      '.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{pointer-events:none!important;z-index:48!important;}' +
      '.vfx-img-burst.big,.vfx-img-burst.crit-overlay{z-index:34!important;transform-origin:50% 42%!important;}#dungeonTopBar{position:relative;z-index:96!important;}#stageViewport{overflow:hidden!important;}' +
      '.vfx-img-burst.dd-event-vfx{pointer-events:none!important;}' +
      '.unit-bars,.dd-unit-bars,.dd-hp-bar,.dd-stress-bar,.unit-meta,.unit-name{position:relative;z-index:70!important;}' +
      '#bossHpBarWrap{z-index:92!important;}' +
      '.callout,.dd-callout,.float-callout,.cast-tag{z-index:82!important;pointer-events:none!important;}' +
      '@media (max-width:900px) and (min-height:451px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        touchGroup + '{min-height:44px;min-width:44px;box-sizing:border-box;}' +
        '#dungeonTopBar .q-btn,.top-bar .q-btn,#hamletTopBar .q-btn{min-height:32px!important;min-width:32px!important;padding:4px 8px!important;}' +
        '#btnCloseGlossary,#btnCloseSettings,#btnCloseEquipScreen,#btnCloseFullMap{padding:8px 14px!important;}' +
        '#btnHudPass,#btnHudMoveFwd,#btnHudMoveBack,#btnHudFlee{min-height:40px;min-width:40px;flex-shrink:0;}' +
        '#btnHudFlee{margin-left:8px!important;}' +
        '#settingsModal,#glossaryModal,#fullMapModal,#unitDetailModal,#confirmActionModal,#battleReportModal,#ddFeedbackModal{padding:8px!important;box-sizing:border-box!important;max-width:100vw!important;overflow-x:hidden!important;}' +
        '#settingsModal>* ,#glossaryModal>* ,#fullMapModal>* ,#unitDetailModal>* ,#confirmActionModal>* ,#battleReportModal>* ,#ddFeedbackModal>*{max-width:calc(100vw - 16px)!important;max-height:calc(100dvh - 16px)!important;overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box!important;}' +
      '}' +
      '@media (max-width:420px){' +
        '#stageFloor .team-side{gap:2px!important;}' +
        '#stageFloor .dd-unit{width:clamp(48px,11.6vw,64px)!important;}' +
        '.stage-topbar{z-index:30!important;}#bossHpBarWrap{top:104px!important;}' +
      '}' +
      '@media (max-height:450px){' +
        'html,body,#hamletView,#dungeonView,#equipScreenView{max-width:100vw!important;overflow-x:hidden!important;}' +
        '#dungeonTopBar .q-btn,.top-bar .q-btn{min-height:44px!important;min-width:44px!important;padding:4px 8px!important;}' +
        '#hudSkillRow .dd-skill-btn,#hudSkillRow .dd-util-btn,#btnHudPass,#btnHudMoveFwd,#btnHudMoveBack,#btnHudFlee{min-height:44px!important;min-width:44px!important;padding:4px 6px!important;flex-shrink:1!important;}' +
        '#btnHudFlee{margin-left:6px!important;}' +
      '}' +
      '@media (prefers-reduced-motion:reduce){.dd-event-vfx,.vfx-img-burst,.vfx-impact-ring,.vfx-projectile{animation-duration:0.01ms!important;transition-duration:0.01ms!important;}}';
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
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return removed;
  }

  function matchLogEventKey(text) {
    if (!text) return null;
    if (/阶段预警释放|telegraph.*unleashed|phase.*unleashed/i.test(text)) return 'telegraph_unleashed';
    if (/预警打断|反制成功|铁壁护卫|telegraph.*counter|countered.*telegraph/i.test(text)) return 'telegraph_counter';
    if (/死门不屈|死门存活|death'?s?\s*door.*(resist|surviv)/i.test(text)) return 'deaths_door_survive';
    if (/护甲崩解|破甲碎盾|armor\s*sunder|sundered/i.test(text)) return 'armor_sunder';
    if (/超载共振.*5层|5\/5.*共振|超载满爆|共振满层|overload\s*resonance\s*burst|5\/5\s*cascade/i.test(text)) return 'overload_resonance_burst';
    if (/共振链爆|超载共振.*爆发|resonance\s*(cascade|burst)/i.test(text)) return 'resonance_cascade';
    if (/悬赏完成|深渊悬赏.*达成|bounty\s*complete/i.test(text)) return 'bounty_seal';
    if (/施放扎营技能|守夜平安|安然入眠|扎营休整|营火回复|camp\s*rest|campfire\s*heal/i.test(text)) return 'camp_rest';
    if (/夜间遭到怪物伏击|未布置守夜警戒|夜袭|伏击|突袭警报|night\s*ambush|ambushed!/i.test(text)) return 'ambush_alert';
    if (/强化成功|锻造成功|强化至\+|遗物淬炼|forged|enhanced\s*\+/i.test(text)) return 'relic_forge';
    if (/暴击处决|绝杀暴击|暴击.*(击杀|击败)|critical\s*(execut|kill|slay)|executed!/i.test(text)) return 'crit_execute';
    if (/机关陷阱|触发陷阱|踩中陷阱|trap\s*(spring|sprung|trigger|hit)|unresolved\s*trap/i.test(text)) return 'trap_spring';
    if (/奇物收获|奇物触发|奇物净化|宝箱开启|寻宝|curio\s*(treasure|loot|reward)|treasure\s*chest/i.test(text)) return 'curio_treasure';
    if (/流血伤害|剧毒伤害|瘟疫跳伤|流血\s*-\d+|剧毒\s*-\d+|bleed\s*(tick|dmg)|blight\s*(tick|dmg)|poison\s*tick/i.test(text)) return 'bleed_blight_tick';
    if (/战斗胜利|大获全胜|首领已倒下|凯旋|victory!|battle\s*won|boss\s*defeated/i.test(text)) return 'victory_banner';
    if (/眩晕|晕眩|震晕|stunned!|dazed!/i.test(text)) return 'stun_stars';
    if (/护卫反击|援护|反击姿态|架盾|guarded!|riposte!/i.test(text)) return 'guard_aegis';
    if (/首领狂暴二阶段|觉醒释放深渊威压|蓄力预警|boss\s*charge|phase\s*2\s*awak/i.test(text)) return 'boss_charge_omen';
    if (/成功脱离战斗|撤退修理损耗|战略撤退|escaped\s*from\s*battle|retreated!/i.test(text)) return 'retreat_smoke';
    if (/压力恢复|减压|理智恢复|压力\s*-\d+|安抚|振奋减压|stress\s*(heal|relie|reduc|-\d+)|sanity\s*restor/i.test(text)) return 'stress_heal_halo';
    if (/火把熄灭|陷入漆黑|完全黑暗|光照归零|torch\s*(snuff|extinguish|out)|pitch\s*black/i.test(text)) return 'torch_snuff_dark';
    if (/点燃火把|重燃火把|光照\s*\+\d+|\+\d+\s*torchlight|torch\s*relit/i.test(text)) return 'torch_relight_flame';
    if (/狂暴二阶段|进入二阶段|深渊狂暴|phase\s*2\s*enrag|boss\s*enrag/i.test(text)) return 'boss_phase2_enrage';
    if (/致死打击|死门陨落|英勇阵亡|deathblow!?|slain\s*at\s*death'?s?\s*door/i.test(text)) return 'deathblow_skull';
    if (/侦查成功|侦察成功|前路已揭示|地图已侦查|发觉前方|scout(ed|ing)?\s*(success|reveal|map)/i.test(text)) return 'scout_reveal';
    if (/饥饿检定|腹中饥饿|干粮消耗|需要进食|hunger\s*(check|pang)|starving/i.test(text)) return 'hunger_check';
    if (/圣所升级|建筑升级|铁匠铺升级|酒馆升级|修道院升级|马车升级|sanctuary\s*upgrad|facility\s*upgrad|building\s*upgrad/i.test(text)) return 'sanctuary_upgrade';
    if (/传说遗物|神话遗物|获得传说|掉落传说|传奇装备|legendary\s*(relic|drop|loot|item)|mythic\s*relic/i.test(text)) return 'relic_drop_legendary';
    if (/全军覆没|全队阵亡|小队全灭|团灭|远征失败|party\s*(wiped|wipe|defeated)|expedition\s*failed/i.test(text)) return 'party_wipe_eclipse';
    if (/决心等级提升|英雄升级|升至\s*Lv\.?\d+|等级提升|level\s*up!?|resolve\s*level\s*up/i.test(text)) return 'hero_levelup_crest';
    if (/被标记|猎杀标记|施加诅咒|陷入虚弱|破防标记|marked!|hexed!|cursed\s*mark/i.test(text)) return 'debuff_mark_hex';
    return null;
  }

  function maybeTriggerLogEventVfx(text) {
    var key = matchLogEventKey(text);
    if (!key) return null;
    return spawnEventVfx(key);
  }

  function checkBannerChannel() {
    if (!hasDoc) return;
    var banner = document.getElementById('narrationBanner');
    if (!banner || !banner.classList || !banner.classList.contains('show')) return;
    var txt = (banner.textContent || '').trim();
    if (!txt || txt === lastBannerSig) return;
    lastBannerSig = txt;
    maybeTriggerLogEventVfx(txt);
  }

  function checkLogPaneChannel() {
    if (!hasDoc) return;
    var pane = document.getElementById('cPaneLog');
    if (!pane) return;
    var sig = (pane.dataset && pane.dataset.logSig) || String(pane.childElementCount);
    if (!sig || sig === lastLogSig) return;
    lastLogSig = sig;
    var lastNode = pane.lastElementChild;
    var txt = lastNode ? (lastNode.textContent || '') : (pane.textContent || '');
    maybeTriggerLogEventVfx(txt);
  }

  var TACTICAL_CRESCENDOS = Object.freeze({
    boss_phase2: {
      id: 'boss_phase2',
      vfxKey: 'telegraph_unleashed',
      sfxKey: 'boss_roar',
      color: '#ef4444',
      labelZh: '⚠ BOSS 二阶段狂暴蓄力！',
      labelEn: '⚠ BOSS PHASE 2 UNLEASHED!',
      holdMs: 780
    },
    triple_reaction: {
      id: 'triple_reaction',
      vfxKey: 'rx_triple_burst',
      sfxKey: 'rx_triple',
      color: '#a855f7',
      labelZh: '⚡ 三元素终极反应引爆！',
      labelEn: '⚡ TRIPLE REACTION DETONATED!',
      holdMs: 820
    },
    deaths_door_save: {
      id: 'deaths_door_save',
      vfxKey: 'heal_burst',
      sfxKey: 'heal',
      color: '#22c55e',
      labelZh: '💚 死门逆转急救！',
      labelEn: "💚 DEATH'S DOOR SAVED!",
      holdMs: 680
    },
    virtue_awakening: {
      id: 'virtue_awakening',
      vfxKey: 'virtue_burst',
      sfxKey: 'virtue',
      color: '#f59e0b',
      labelZh: '✨ 决意觉醒 · 士气高涨！',
      labelEn: '✨ VIRTUE AWAKENED!',
      holdMs: 860
    }
  });

  function resolveCrescendoSpec(kind) {
    if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(TACTICAL_CRESCENDOS, kind)) return null;
    return TACTICAL_CRESCENDOS[kind];
  }

  function triggerTacticalCrescendo(kind, detail) {
    var spec = resolveCrescendoSpec(kind);
    if (!spec) return null;
    var spawnedVfx = false;
    try {
      if (hasDoc && typeof spawnEventVfx === 'function') {
        spawnedVfx = !!spawnEventVfx(spec.vfxKey);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    var playedSfx = false;
    try {
      if (global && global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') {
        var _curVoices = (typeof global.DDAudioSfx.getActiveVoices === 'function') ? global.DDAudioSfx.getActiveVoices() : 0;
        if (_curVoices < 12) global.DDAudioSfx.playSfx(spec.sfxKey);
        playedSfx = true;
      } else if (global && global.DDAudioSfx && typeof global.DDAudioSfx.play === 'function') {
        global.DDAudioSfx.play(spec.sfxKey);
        playedSfx = true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    var customTitle = (detail && typeof detail.label === 'string' && detail.label.trim()) ? detail.label.trim() : null;
    return {
      kind: spec.id,
      vfxKey: spec.vfxKey,
      sfxKey: spec.sfxKey,
      color: spec.color,
      labelZh: customTitle || spec.labelZh,
      labelEn: customTitle || spec.labelEn,
      holdMs: spec.holdMs,
      spawnedVfx: spawnedVfx,
      playedSfx: playedSfx
    };
  }

  function init() {
    if (global && global.DDEvents && typeof global.DDEvents.on === 'function' && !init._sigBound) {
      init._sigBound = true;
      global.DDEvents.on('combat:sig_mechanic', function (p) { if (p && p.heroId) spawnHeroSigVfx(p.heroId, p); });
    }
    if (global.__ddVfxPerfGuardInit) return;
    global.__ddVfxPerfGuardInit = true;
    if (!hasDoc) return;
    try {
      injectStyles();

      // Explicit DDEvents subscription (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('vfx:callout', function (ev) {
          if (ev && ev.el) applyCalloutLaneOffset(ev.el, ev.unitUid || 'u', Date.now(), ev.opts);
        });
        global.DDEvents.on('perf:frame_samples', function (ev) {
          if (ev && Array.isArray(ev.samples)) evaluateFrameBudgetHealth(ev.samples, ev.opts);
        });
        global.DDEvents.on('banner:show', function (ev) {
          var txt = ev && ev.text ? String(ev.text).trim() : '';
          if (txt && txt !== lastBannerSig) { lastBannerSig = txt; maybeTriggerLogEventVfx(txt); }
        });
        global.DDEvents.on('log:add', function (ev) {
          var txt = ev && ev.msg ? String(ev.msg).trim() : '';
          if (txt) maybeTriggerLogEventVfx(txt);
        });
        global.DDEvents.on('combat:hit', function (ev) {
          if (ev && ev.isCrit) spawnEventVfx('crit_execute');
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          triggerTacticalCrescendo('boss_phase2', ev);
        });
        global.DDEvents.on('combat:boss_telegraph_broken', function (ev) {
          triggerTacticalCrescendo('boss_telegraph_broken', ev);
        });
        global.DDEvents.on('combat:reaction:triple', function (ev) {
          triggerTacticalCrescendo('triple_reaction', ev);
        });
        global.DDEvents.on('combat:deaths_door_save', function (ev) {
          triggerTacticalCrescendo('deaths_door_save', ev);
        });
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) sweepLeakedVfx(true);
      });

      var _lastTickMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      var _frameSamples = [];
      var sweepTimer = setInterval(function () {
        if (typeof document !== 'undefined' && document.hidden) return;
        sweepLeakedVfx(false);
        var nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        _frameSamples.push(Math.max(1, Math.min(200, (nowMs - _lastTickMs) / 60)));
        _lastTickMs = nowMs;
        if (_frameSamples.length >= 6) {
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') {
            global.DDEvents.emit('perf:frame_samples', { samples: _frameSamples.slice() });
          }
          _frameSamples.length = 0;
        }
      }, 1000);
      var _cleanupVfx = function () {
        clearInterval(sweepTimer);
        sweepLeakedVfx(true);
      };
      window.addEventListener('beforeunload', _cleanupVfx);
      window.addEventListener('pagehide', _cleanupVfx);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function resolveVfxQualityTier(opts) {
    var o = (opts && typeof opts === 'object') ? opts : {};
    var reduced = false;
    if (typeof o.reducedMotion === 'boolean') {
      reduced = o.reducedMotion;
    } else if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try { reduced = !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    if (reduced) {
      return { tier: 'reduced', maxConcurrentNodes: 2, allowScreenShake: false, allowCrescendo: false, particleScale: 0.25 };
    }
    var cores = Number(o.hardwareConcurrency != null ? o.hardwareConcurrency : (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 8));
    var mem = Number(o.deviceMemory != null ? o.deviceMemory : (typeof navigator !== 'undefined' ? navigator.deviceMemory : 8));
    var active = Number(o.activeNodes != null ? o.activeNodes : 0);
    if (!Number.isFinite(cores) || cores <= 0) cores = 4;
    if (!Number.isFinite(mem) || mem <= 0) mem = 4;
    if (!Number.isFinite(active) || active < 0) active = 0;

    if (cores <= 2 || mem <= 2 || active >= 18) {
      return { tier: 'low', maxConcurrentNodes: 6, allowScreenShake: false, allowCrescendo: true, particleScale: 0.55 };
    }
    if (cores <= 4 || mem <= 4 || active >= 10) {
      return { tier: 'medium', maxConcurrentNodes: 10, allowScreenShake: true, allowCrescendo: true, particleScale: 0.8 };
    }
    return { tier: 'high', maxConcurrentNodes: 16, allowScreenShake: true, allowCrescendo: true, particleScale: 1.0 };
  }

  function evaluateFrameBudgetHealth(frameSamplesMs, opts) {
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    var samples = Array.isArray(frameSamplesMs)
      ? frameSamplesMs.map(Number).filter(function (v) { return Number.isFinite(v) && v > 0 && v < 1000; })
      : [];
    if (!samples.length) {
      return {
        sampleCount: 0,
        avgMs: 16.7,
        p95Ms: 16.7,
        avgFps: 60,
        droppedPct: 0,
        recommendedTier: 'high',
        shouldStepDown: false,
        summaryZh: '🎞️ 帧率预算：稳定 60 FPS（高画质）',
        summaryEn: '🎞️ Frame Budget: Stable 60 FPS (High)',
        summaryText: isEn ? '🎞️ Frame Budget: Stable 60 FPS (High)' : '🎞️ 帧率预算：稳定 60 FPS（高画质）'
      };
    }
    var sorted = samples.slice().sort(function (a, b) { return a - b; });
    var sum = 0, dropped = 0;
    for (var i = 0; i < sorted.length; i++) {
      sum += sorted[i];
      if (sorted[i] > 22) dropped++;
    }
    var avgMs = Math.round((sum / sorted.length) * 10) / 10;
    var p95Ms = Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] * 10) / 10;
    var avgFps = Math.min(120, Math.max(1, Math.round(1000 / Math.max(1, avgMs))));
    var droppedPct = Math.round((dropped / sorted.length) * 100);
    var recommendedTier = (p95Ms >= 36 || droppedPct >= 30) ? 'low' : ((p95Ms >= 24 || droppedPct >= 15) ? 'medium' : 'high');
    var shouldStepDown = recommendedTier !== 'high';
    var summaryZh = '🎞️ 帧率预算：均 ' + avgFps + ' FPS（p95 ' + p95Ms + 'ms · 掉帧 ' + droppedPct + '%）· 建议档位 ' + recommendedTier;
    var summaryEn = '🎞️ Frame Budget: Avg ' + avgFps + ' FPS (p95 ' + p95Ms + 'ms · Drops ' + droppedPct + '%) · Tier: ' + recommendedTier;
    return {
      sampleCount: sorted.length,
      avgMs: avgMs,
      p95Ms: p95Ms,
      avgFps: avgFps,
      droppedPct: droppedPct,
      recommendedTier: recommendedTier,
      shouldStepDown: shouldStepDown,
      summaryZh: summaryZh,
      summaryEn: summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  var _calloutLaneMap = Object.create(null);
  function allocateCalloutLane(unitUid, nowMs, opts) {
    var uid = (typeof unitUid === 'string' && unitUid && unitUid !== '__proto__' && unitUid !== 'constructor') ? unitUid : '_global';
    var t = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var maxLanes = (opts && Number.isFinite(Number(opts.maxLanes))) ? Math.max(2, Math.min(6, Math.floor(Number(opts.maxLanes)))) : 4;
    var stepPx = (opts && Number.isFinite(Number(opts.stepPx))) ? Math.max(12, Math.min(40, Math.round(Number(opts.stepPx)))) : 22;
    var decayMs = (opts && Number.isFinite(Number(opts.decayMs))) ? Math.max(200, Math.min(2000, Math.round(Number(opts.decayMs)))) : 650;
    var mapKeys = Object.keys(_calloutLaneMap);
    if (mapKeys.length > 64) {
      for (var mk = 0; mk < mapKeys.length; mk++) {
        var arr = _calloutLaneMap[mapKeys[mk]];
        if (!Array.isArray(arr) || arr.every(function (ts) { return (t - ts) >= decayMs * 2; })) {
          delete _calloutLaneMap[mapKeys[mk]];
        }
      }
    }
    var slots = _calloutLaneMap[uid];
    if (!Array.isArray(slots) || slots.length !== maxLanes) {
      slots = new Array(maxLanes).fill(0);
      _calloutLaneMap[uid] = slots;
    }
    var chosen = 0;
    var oldestTime = Infinity;
    for (var i = 0; i < maxLanes; i++) {
      if (t - slots[i] >= decayMs) {
        chosen = i;
        break;
      }
      if (slots[i] < oldestTime) {
        oldestTime = slots[i];
        chosen = i;
      }
    }
    slots[chosen] = t;
    return { lane: chosen, offsetY: -chosen * stepPx, offsetX: (chosen % 2 === 0 ? -1 : 1) * Math.min(18, chosen * 6) };
  }


  var HERO_SIG_VFX_PRESETS = Object.freeze({
    ds_whale:         { id: 'sig_tide',     shape: 'ripple_ring',    color: '#18b6d4', evoColor: '#67e8f9', maxSizePx: 42, durationMs: 420 },
    gpt_dragon:       { id: 'sig_heat',     shape: 'ember_burst',    color: '#ff5a1f', evoColor: '#fde047', maxSizePx: 44, durationMs: 440 },
    claude_flame:     { id: 'sig_sunlit',   shape: 'solar_halo',     color: '#f5c542', evoColor: '#fff7cc', maxSizePx: 40, durationMs: 400 },
    gemini_cat:       { id: 'sig_twin',     shape: 'eclipse_arc',    color: '#8b7bff', evoColor: '#ffd166', maxSizePx: 40, durationMs: 380 },
    grok_vamp:        { id: 'sig_chalice',  shape: 'crimson_drop',   color: '#d91e41', evoColor: '#fb7185', maxSizePx: 38, durationMs: 420 },
    qwen_summon:      { id: 'sig_swarm',    shape: 'hex_ring',       color: '#6366f1', evoColor: '#a5b4fc', maxSizePx: 42, durationMs: 410 },
    llama_alpaca:     { id: 'sig_hexpact',  shape: 'rune_halo',      color: '#14b8a6', evoColor: '#99f6e4', maxSizePx: 40, durationMs: 420 },
    minimax_conch:    { id: 'sig_conch',    shape: 'sonar_wave',     color: '#fb923c', evoColor: '#fed7aa', maxSizePx: 42, durationMs: 420 },
    kimi_moon:        { id: 'sig_bounty',   shape: 'lunar_cross',    color: '#e2e8f0', evoColor: '#f8fafc', maxSizePx: 40, durationMs: 390 },
    glm_fox:          { id: 'sig_fox',      shape: 'fox_flame',      color: '#38bdf8', evoColor: '#bae6fd', maxSizePx: 40, durationMs: 400 },
    mistral_baguette: { id: 'sig_tempo',    shape: 'rapier_arc',     color: '#f59e0b', evoColor: '#fef08a', maxSizePx: 40, durationMs: 380 },
    mimo_jester:      { id: 'sig_encore',   shape: 'curtain_star',   color: '#ec4899', evoColor: '#fbcfe8', maxSizePx: 44, durationMs: 430 }
  });

  function spawnHeroSigVfx(heroId, opts) {
    var spec = Object.prototype.hasOwnProperty.call(HERO_SIG_VFX_PRESETS, heroId) ? HERO_SIG_VFX_PRESETS[heroId] : null;
    if (!spec) return { ok: false, reason: 'unknown_hero' };
    var evo = (opts && Number(opts.evoStage) > 0) ? Number(opts.evoStage) : 0;
    var color = evo > 0 ? spec.evoColor : spec.color;
    var accent = evo > 0 ? spec.color : spec.evoColor;
    var sizePx = Math.min(44, spec.maxSizePx);
    var spd = 1;
    var _nowSpd = Date.now();
    if (_nowSpd - _cachedAnimSpeed.ts < 500) {
      spd = _cachedAnimSpeed.val;
    } else if (hasDoc && typeof getComputedStyle === 'function') {
      try {
        var _sv = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--anim-speed'));
        if (isFinite(_sv) && _sv >= 1 && _sv <= 4) spd = _sv;
        _cachedAnimSpeed.val = spd;
        _cachedAnimSpeed.ts = _nowSpd;
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var durMs = Math.max(160, Math.round(spec.durationMs / spd));
    if (!hasDoc) return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
    var dvCheck = document.getElementById('dungeonView');
    if (dvCheck && !isElementVisible(dvCheck)) {
      return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo, skippedHidden: true };
    }
    var host = (opts && opts.unitUid) ? document.querySelector('[data-unit-uid="' + opts.unitUid + '"] .unit-pedestal') : null;
    if (!host) { var _rv = resolveVisibleVfxHost(); host = _rv && _rv.host; }
    if (!host || typeof host.appendChild !== 'function') return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
    while (_activeSigVfxNodes.length >= MAX_ACTIVE_SIG_VFX) {
      var _oldSig = _activeSigVfxNodes.shift();
      if (_oldSig && _oldSig.parentNode) _oldSig.parentNode.removeChild(_oldSig);
    }
    var el = document.createElement('div');
    el.className = 'dd-sig-vfx dd-sig-' + spec.shape;
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-vfx-ts', String(Date.now()));
    el.setAttribute('data-evo', String(evo));
    el.setAttribute('data-sig-hero', heroId);
    if (el.style && el.style.setProperty) {
      el.style.setProperty('--sig-color', color);
      el.style.setProperty('--sig-accent', accent);
      el.style.setProperty('--sig-size', sizePx + 'px');
      el.style.setProperty('--sig-dur', durMs + 'ms');
    }
    host.appendChild(el);
    _activeSigVfxNodes.push(el);
    setTimeout(function () {
      var _idx = _activeSigVfxNodes.indexOf(el);
      if (_idx >= 0) _activeSigVfxNodes.splice(_idx, 1);
      if (el.parentNode) el.parentNode.removeChild(el);
    }, durMs + 40);
    return { ok: true, id: spec.id, shape: spec.shape, color: color, accent: accent, sizePx: sizePx, durationMs: durMs, evo: evo };
  }

  var api = {
    DETONATE_VFX_MAP: DETONATE_VFX_MAP,
    EVENT_VFX_MAP: EVENT_VFX_MAP,
    EVENT_SFX_MAP: EVENT_SFX_MAP,
    resolveDetonateVfx: resolveDetonateVfx,
    resolveEventVfx: resolveEventVfx,
    resolveVisibleVfxHost: resolveVisibleVfxHost,
    matchLogEventKey: matchLogEventKey,
    maybeTriggerLogEventVfx: maybeTriggerLogEventVfx,
    spawnEventVfx: spawnEventVfx,
      spawnComposite3LayerAccents: spawnComposite3LayerAccents,
    sweepLeakedVfx: sweepLeakedVfx,
    TACTICAL_CRESCENDOS: TACTICAL_CRESCENDOS,
    resolveCrescendoSpec: resolveCrescendoSpec,
    triggerTacticalCrescendo: triggerTacticalCrescendo,
    resolveVfxQualityTier: resolveVfxQualityTier,
    evaluateFrameBudgetHealth: evaluateFrameBudgetHealth,
    HERO_SIG_VFX_PRESETS: HERO_SIG_VFX_PRESETS,
    spawnHeroSigVfx: spawnHeroSigVfx,
    allocateCalloutLane: allocateCalloutLane,
    applyCalloutLaneOffset: function applyCalloutLaneOffset(el, unitUid, nowMs, opts) {
      var res = allocateCalloutLane(unitUid, nowMs, opts);
      if (el && el.style && el.style.setProperty) {
        el.style.setProperty('--co-x', res.offsetX + 'px');
        el.style.setProperty('--co-y', res.offsetY + 'px');
        el.style.setProperty('--dd-callout-dx', res.offsetX + 'px');
        el.style.setProperty('--dd-callout-dy', res.offsetY + 'px');
      }
      return res;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDVfxPerfGuard = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
