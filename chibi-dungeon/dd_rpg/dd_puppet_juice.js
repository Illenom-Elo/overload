/* Overload Chibi-Dungeon — M04 Full Puppet Lifecycle, Bespoke 15-Hero Curves, Crit Flash/Scale, Kill Afterimage & 0 Drift
 * External zero-line mount for index.html. Zero backdrop-filter.
 * - 15/15 bespoke hero motion curves & timing multipliers (--hero-curve, --hero-dur-mul)
 * - Complete DOM lifecycle: attack / cast / hit / crit (flash + scale) / death (kill afterimage) / virtue & affliction awakening
 * - 3-tier hit-stop & camera shake (Light 32ms / Heavy 64ms / Crit 92ms)
 * - Automatic animationend & failsafe transform/opacity/filter drift guard (0.00px & 0 opacity drift)
 */
(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DD_PUPPET_JUICE_LOADED__) return;
  window.__DD_PUPPET_JUICE_LOADED__ = true;

  var HERO_CURVES = {
    gpt_dragon:       { archetype: 'heavy_slam',   curve: 'cubic-bezier(0.22, 0.88, 0.24, 1.04)', durMul: 1.12, glow: '#f97316' },
    claude_flame:     { archetype: 'solar_arc',    curve: 'cubic-bezier(0.18, 0.90, 0.22, 1.02)', durMul: 1.00, glow: '#f59e0b' },
    gemini_cat:       { archetype: 'twin_pounce',  curve: 'cubic-bezier(0.10, 0.98, 0.18, 1.04)', durMul: 0.86, glow: '#818cf8' },
    kimi_moon:        { archetype: 'lunar_glide',  curve: 'cubic-bezier(0.20, 0.84, 0.28, 1.00)', durMul: 0.94, glow: '#22d3ee' },
    ds_whale:         { archetype: 'tidal_swell',  curve: 'cubic-bezier(0.25, 0.86, 0.26, 1.05)', durMul: 1.14, glow: '#0284c7' },
    qwen_summon:      { archetype: 'astral_pulse', curve: 'cubic-bezier(0.16, 0.88, 0.30, 1.00)', durMul: 0.98, glow: '#a855f7' },
    grok_vamp:        { archetype: 'crimson_dash', curve: 'cubic-bezier(0.08, 0.98, 0.16, 1.02)', durMul: 0.84, glow: '#be123c' },
    glm_fox:          { archetype: 'lantern_step', curve: 'cubic-bezier(0.14, 0.92, 0.26, 1.03)', durMul: 0.92, glow: '#38bdf8' },
    wenxin_antique:   { archetype: 'porcelain_arc',curve: 'cubic-bezier(0.20, 0.88, 0.28, 1.00)', durMul: 1.04, glow: '#f59e0b' },
    sd_seed:          { archetype: 'bloom_spring', curve: 'cubic-bezier(0.18, 0.94, 0.24, 1.06)', durMul: 0.96, glow: '#22c55e' },
    minimax_conch:    { archetype: 'aria_wave',    curve: 'cubic-bezier(0.22, 0.82, 0.30, 1.00)', durMul: 1.02, glow: '#f472b6' },
    mistral_baguette: { archetype: 'fencing_snap', curve: 'cubic-bezier(0.09, 0.98, 0.15, 1.02)', durMul: 0.85, glow: '#ef4444' },
    llama_alpaca:     { archetype: 'runic_hop',    curve: 'cubic-bezier(0.16, 0.94, 0.22, 1.05)', durMul: 0.95, glow: '#38bdf8' },
    mimo_jester:      { archetype: 'jester_flip',  curve: 'cubic-bezier(0.12, 0.98, 0.20, 1.08)', durMul: 0.86, glow: '#fbbf24' },
    longcat_hunter:   { archetype: 'claw_lunge',   curve: 'cubic-bezier(0.10, 0.96, 0.18, 1.03)', durMul: 0.88, glow: '#f59e0b' }
  };

  var HITSTOP_TIERS = {
    light: { freezeMs: 32, shakeCls: 'dd-shake-light', shakeMs: 150 },
    heavy: { freezeMs: 64, shakeCls: 'dd-shake-heavy', shakeMs: 250 },
    crit:  { freezeMs: 92, shakeCls: 'dd-shake-crit',  shakeMs: 340 }
  };

  var LIFECYCLE_EVENTS = ['attack', 'cast', 'hit', 'crit', 'death', 'virtue', 'affliction'];

  function getSpeedMult() {
    try {
      var raw = getComputedStyle(document.documentElement).getPropertyValue('--anim-speed');
      var v = parseFloat(raw);
      return (v && v > 0) ? v : 1;
    } catch (_) {
      return 1;
    }
  }

  function injectStyles() {
    if (document.getElementById('ddPuppetJuiceStyle')) return;
    var heroRules = '';
    var ids = Object.keys(HERO_CURVES);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var p = HERO_CURVES[id];
      heroRules +=
        '.chibi4k-puppet[data-hero-id="' + id + '"]{--hero-curve:' + p.curve + ';--hero-dur-mul:' + p.durMul + ';--hero-glow:' + p.glow + ';}' +
        '.dd-unit:has(.chibi4k-puppet[data-hero-id="' + id + '"]){--hero-curve:' + p.curve + ';--hero-dur-mul:' + p.durMul + ';--hero-glow:' + p.glow + ';}';
    }

    var css =
      heroRules +
      '.dd-unit.act-rush-hero,.dd-unit.act-cast-hero,.dd-unit.act-slam-hero,.dd-unit.act-ranged-hero,.dd-unit.act-guard-hero{' +
        'animation-timing-function:var(--hero-curve,cubic-bezier(0.16,1,0.3,1))!important;' +
        'animation-duration:calc(0.60s * var(--hero-dur-mul,1) / var(--anim-speed,1))!important;' +
      '}' +
      '.dd-hitstop-freeze,.dd-hitstop-freeze *{animation-play-state:paused!important;}' +
      '@keyframes ddShakeLight{0%,100%{transform:translate3d(0,0,0)}30%{transform:translate3d(-2px,1px,0)}65%{transform:translate3d(2px,-1px,0)}}' +
      '@keyframes ddShakeHeavy{0%,100%{transform:translate3d(0,0,0)}22%{transform:translate3d(-5px,2px,0)}52%{transform:translate3d(5px,-2px,0)}78%{transform:translate3d(-3px,1px,0)}}' +
      '@keyframes ddShakeCrit{0%,100%{transform:translate3d(0,0,0)}18%{transform:translate3d(-8px,3px,0) rotate(-0.4deg)}42%{transform:translate3d(8px,-3px,0) rotate(0.4deg)}68%{transform:translate3d(-5px,2px,0)}85%{transform:translate3d(3px,-1px,0)}}' +
      '@keyframes ddCritFlashScale{0%{transform:scale(1);filter:brightness(1)}22%{transform:scale(1.16);filter:brightness(1.85) saturate(1.35) drop-shadow(0 0 18px #fde047)}60%{transform:scale(1.05);filter:brightness(1.25)}100%{transform:scale(1);filter:brightness(1)}}' +
      '@keyframes ddKillAfterimage{0%{opacity:0.72;transform:translate3d(0,0,0) scale(1.04);filter:brightness(1.5) saturate(0.4)}100%{opacity:0;transform:translate3d(26px,-18px,0) scale(1.18);filter:brightness(0.6) saturate(0)}}' +
      '@keyframes ddVirtueAwaken{0%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}35%{transform:translate3d(0,-14px,0) scale(1.12);filter:brightness(1.65) drop-shadow(0 0 22px #facc15)}100%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}}' +
      '@keyframes ddAfflictShudder{0%,100%{transform:translate3d(0,0,0) scale(1);filter:brightness(1)}25%{transform:translate3d(-6px,2px,0) scale(0.96);filter:brightness(0.75) drop-shadow(0 0 16px #f43f5e)}60%{transform:translate3d(6px,-2px,0) scale(0.97);filter:brightness(0.82) drop-shadow(0 0 14px #9f1239)}}' +
      '#stageCamera.dd-shake-light{animation:ddShakeLight calc(0.15s / var(--anim-speed,1)) ease-out;}' +
      '#stageCamera.dd-shake-heavy{animation:ddShakeHeavy calc(0.25s / var(--anim-speed,1)) cubic-bezier(0.36,0.07,0.19,0.97);}' +
      '#stageCamera.dd-shake-crit{animation:ddShakeCrit calc(0.34s / var(--anim-speed,1)) cubic-bezier(0.36,0.07,0.19,0.97);}' +
      '.dd-unit.dd-crit-flash{animation:ddCritFlashScale calc(0.32s / var(--anim-speed,1)) cubic-bezier(0.16,1,0.3,1);}' +
      '.dd-unit.dd-virtue-awaken{animation:ddVirtueAwaken calc(0.56s / var(--anim-speed,1)) cubic-bezier(0.18,0.92,0.24,1.02);}' +
      '.dd-unit.dd-afflict-shudder{animation:ddAfflictShudder calc(0.48s / var(--anim-speed,1)) ease-in-out;}' +
      '.dd-kill-afterimage{position:absolute;inset:0;pointer-events:none;z-index:46;animation:ddKillAfterimage calc(0.38s / var(--anim-speed,1)) ease-out forwards;}' +
      '@keyframes ddCueShield{0%,100%{filter:brightness(1)}40%{filter:brightness(1.45) drop-shadow(0 0 14px #38bdf8)}}' +
      '@keyframes ddCueBreak{0%,100%{transform:translate3d(0,0,0);filter:brightness(1)}30%{transform:translate3d(-4px,0,0);filter:brightness(1.6) drop-shadow(0 0 14px #fb923c)}70%{transform:translate3d(4px,0,0);filter:brightness(1.25)}}' +
      '@keyframes ddCueBleed{0%,100%{filter:brightness(1)}45%{filter:brightness(1.15) drop-shadow(0 0 14px #e11d48)}}' +
      '@keyframes ddCueBlight{0%,100%{filter:brightness(1)}45%{filter:brightness(1.2) drop-shadow(0 0 14px #84cc16)}}' +
      '.dd-unit.dd-cue-shield{animation:ddCueShield calc(0.34s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-break{animation:ddCueBreak calc(0.36s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-bleed{animation:ddCueBleed calc(0.38s / var(--anim-speed,1)) ease-out;}' +
      '.dd-unit.dd-cue-blight{animation:ddCueBlight calc(0.38s / var(--anim-speed,1)) ease-out;}' +
      '@keyframes ddVigFlash{0%{opacity:0}25%{opacity:0.88}100%{opacity:0}}' +
      '#ddImpactVignette{position:absolute;inset:0;pointer-events:none;z-index:26;opacity:0;}' +
      '#ddImpactVignette.vig-crit{background:radial-gradient(ellipse at center,transparent 56%,rgba(250,204,21,0.34) 100%);animation:ddVigFlash calc(0.26s / var(--anim-speed,1)) ease-out;}' +
      '#ddImpactVignette.vig-hurt{background:radial-gradient(ellipse at center,transparent 58%,rgba(225,29,72,0.36) 100%);animation:ddVigFlash calc(0.28s / var(--anim-speed,1)) ease-out;}' +
      '@keyframes ddDeathsDoorPulse{0%,100%{transform:scale(1);filter:brightness(1)}30%{transform:scale(1.06);filter:brightness(0.72) drop-shadow(0 0 18px #dc2626)}65%{transform:scale(0.98);filter:brightness(0.84) drop-shadow(0 0 10px #991b1b)}}' +
      '.dd-unit.dd-deathsdoor-pulse{animation:ddDeathsDoorPulse calc(0.52s / var(--anim-speed,1)) ease-in-out;}' +
      '@media (prefers-reduced-motion:reduce){#stageCamera.dd-shake-light,#stageCamera.dd-shake-heavy,#stageCamera.dd-shake-crit,.dd-unit.dd-crit-flash,.dd-unit.dd-virtue-awaken,.dd-unit.dd-afflict-shudder,.dd-unit.dd-deathsdoor-pulse,.dd-kill-afterimage,.dd-unit.dd-cue-shield,.dd-unit.dd-cue-break,.dd-unit.dd-cue-bleed,.dd-unit.dd-cue-blight,#ddImpactVignette.vig-crit,#ddImpactVignette.vig-hurt{animation:none!important;}}';

    var style = document.createElement('style');
    style.id = 'ddPuppetJuiceStyle';
    style.textContent = css;
    document.head.appendChild(style);
  }

  var shakeTimer = null;
  function triggerTieredImpact(tier, targetEl) {
    var spec = HITSTOP_TIERS[tier] || HITSTOP_TIERS.light;
    var spd = getSpeedMult();
    var freezeMs = Math.max(16, Math.round(spec.freezeMs / spd));
    var shakeMs = Math.max(80, Math.round(spec.shakeMs / spd));

    if (targetEl && targetEl.classList) {
      if (targetEl._ddHitstopTimer) { clearTimeout(targetEl._ddHitstopTimer); targetEl._ddHitstopTimer = null; }
      targetEl.classList.add('dd-hitstop-freeze');
      if (tier === 'crit') {
        targetEl.classList.remove('dd-crit-flash');
        void targetEl.offsetWidth;
        targetEl.classList.add('dd-crit-flash');
        scheduleDriftReset(targetEl, 360);
      }
      targetEl._ddHitstopTimer = setTimeout(function () {
        targetEl._ddHitstopTimer = null;
        try { targetEl.classList.remove('dd-hitstop-freeze'); } catch (_) {}
      }, freezeMs);
    }

    var cam = document.getElementById('stageCamera');
    if (cam && cam.classList) {
      cam.classList.remove('dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
      void cam.offsetWidth;
      cam.classList.add(spec.shakeCls);
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(function () {
        try {
          cam.classList.remove('dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
          if (!cam.classList.contains('action-focus')) cam.style.transform = '';
        } catch (_) {}
      }, shakeMs);
    }
  }

  function spawnKillAfterimage(unitEl) {
    if (!unitEl || !unitEl.parentNode) return null;
    try {
      var ghost = document.createElement('div');
      ghost.className = 'dd-kill-afterimage';
      ghost.setAttribute('data-vfx-ts', String(Date.now()));
      if (unitEl.innerHTML) {
        var img = unitEl.querySelector && unitEl.querySelector('img');
        if (img && img.src) {
          var gImg = document.createElement('img');
          gImg.src = img.src;
          gImg.alt = '';
          gImg.style.cssText = 'width:100%;height:100%;object-fit:contain;pointer-events:none;';
          ghost.appendChild(gImg);
        }
      }
      unitEl.appendChild(ghost);
      var lifeMs = Math.max(140, Math.round(400 / getSpeedMult()));
      setTimeout(function () {
        try { if (ghost.parentNode) ghost.remove(); } catch (_) {}
      }, lifeMs);
      return ghost;
    } catch (_) {
      return null;
    }
  }

  var STATUS_CUE_MAP = { shield: 'dd-cue-shield', break: 'dd-cue-break', bleed: 'dd-cue-bleed', blight: 'dd-cue-blight' };
  function triggerStatusCue(unitEl, cueType) {
    if (!unitEl || !unitEl.classList) return false;
    var cls = STATUS_CUE_MAP[cueType];
    if (!cls) return false;
    unitEl.classList.remove('dd-cue-shield', 'dd-cue-break', 'dd-cue-bleed', 'dd-cue-blight');
    void unitEl.offsetWidth;
    unitEl.classList.add(cls);
    scheduleDriftReset(unitEl, 420);
    return true;
  }

  var _vigTimer = null;
  function triggerImpactVignette(kind) {
    try {
      var vp = document.getElementById('stageViewport');
      if (!vp) return false;
      var vig = document.getElementById('ddImpactVignette');
      if (!vig) {
        vig = document.createElement('div');
        vig.id = 'ddImpactVignette';
        vig.setAttribute('aria-hidden', 'true');
        vp.appendChild(vig);
      }
      vig.classList.remove('vig-crit', 'vig-hurt');
      void vig.offsetWidth;
      vig.classList.add(kind === 'crit' ? 'vig-crit' : 'vig-hurt');
      if (_vigTimer) clearTimeout(_vigTimer);
      _vigTimer = setTimeout(function () {
        try { vig.classList.remove('vig-crit', 'vig-hurt'); } catch (_) {}
      }, Math.max(120, Math.round(300 / getSpeedMult())));
      return true;
    } catch (_) { return false; }
  }

  function resolveStatusCueFromUnit(u) {
    if (!u || !u.statuses) return null;
    var st = u.statuses;
    var has = function (k) {
      if (Array.isArray(st)) return st.some(function (x) { return x && (x.id === k || x.type === k || x === k); });
      return !!(st[k] && (st[k] > 0 || st[k].turns > 0 || st[k].stacks > 0));
    };
    if (has('vuln') || has('armor_break') || has('sunder')) return 'break';
    if (has('bleed')) return 'bleed';
    if (has('blight') || has('poison')) return 'blight';
    return null;
  }

  function triggerResolveAwakening(unitEl, isVirtue) {
    if (!unitEl || !unitEl.classList) return false;
    var cls = isVirtue ? 'dd-virtue-awaken' : 'dd-afflict-shudder';
    unitEl.classList.remove('dd-virtue-awaken', 'dd-afflict-shudder');
    void unitEl.offsetWidth;
    unitEl.classList.add(cls);
    var durMs = Math.max(220, Math.round((isVirtue ? 580 : 500) / getSpeedMult()));
    setTimeout(function () { resetUnitDrift(unitEl); }, durMs);
    return true;
  }

  var TRANSIENT_CLASSES = [
    'hit-recoil', 'hit-recoil-crit', 'act-hurt-hero', 'act-dodge',
    'act-rush-hero', 'act-cast-hero', 'act-slam-hero', 'act-ranged-hero',
    'act-guard-hero', 'act-rush-enemy', 'act-cast-enemy', 'act-slam-enemy',
    'act-ranged-enemy', 'act-guard-enemy', 'act-pounce-enemy', 'act-roar-enemy',
    'dd-crit-flash', 'dd-virtue-awaken', 'dd-afflict-shudder', 'dd-hitstop-freeze',
    'dd-cue-shield', 'dd-cue-break', 'dd-cue-bleed', 'dd-cue-blight'
  ];

  function scheduleDriftReset(el, baseMs) {
    if (!el) return;
    if (el._ddDriftTimer) { clearTimeout(el._ddDriftTimer); el._ddDriftTimer = null; }
    var dur = Math.max(160, Math.round(baseMs / getSpeedMult()));
    el._ddDriftTimer = setTimeout(function () { el._ddDriftTimer = null; resetUnitDrift(el); }, dur);
  }

  function resetUnitDrift(el) {
    if (!el || !el.classList) return;
    if (el.classList.contains('corpse') || el.classList.contains('act-death-hero')) return;
    for (var i = 0; i < TRANSIENT_CLASSES.length; i++) {
      el.classList.remove(TRANSIENT_CLASSES[i]);
    }
    if (el.style) {
      if (el.style.transform) el.style.transform = '';
      if (el.style.opacity) el.style.opacity = '';
      if (el.style.filter) el.style.filter = '';
    }
  }

  function triggerLifecycle(unitEl, kind) {
    if (!unitEl || !unitEl.classList) return false;
    if (kind === 'attack') {
      unitEl.classList.add('act-rush-hero');
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'cast') {
      unitEl.classList.add('act-cast-hero');
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'hit') {
      unitEl.classList.add('hit-recoil');
      triggerTieredImpact('heavy', unitEl);
      scheduleDriftReset(unitEl, 620);
      return true;
    }
    if (kind === 'crit') {
      unitEl.classList.add('hit-recoil-crit');
      triggerTieredImpact('crit', unitEl);
      scheduleDriftReset(unitEl, 720);
      return true;
    }
    if (kind === 'death') {
      spawnKillAfterimage(unitEl);
      return true;
    }
    if (kind === 'virtue') return triggerResolveAwakening(unitEl, true);
    if (kind === 'affliction') return triggerResolveAwakening(unitEl, false);
    return false;
  }

  function resolveReactionJuiceSpec(rxOrUnit) {
    var key = '';
    if (typeof rxOrUnit === 'string') key = rxOrUnit;
    else if (rxOrUnit && typeof rxOrUnit === 'object') {
      key = String(rxOrUnit.rxId || rxOrUnit.id || rxOrUnit.lastReaction || (rxOrUnit.u && rxOrUnit.u.lastReaction) || '');
    }
    var isTriple = key.indexOf('rx3_') === 0;
    return {
      tier: isTriple ? 'triple' : 'dual',
      impactTier: isTriple ? 'crit' : 'heavy',
      vignette: isTriple ? 'crit' : null
    };
  }

  function init() {
    if (typeof window !== 'undefined' && window.__ddPuppetJuiceInit) return;
    if (typeof window !== 'undefined') window.__ddPuppetJuiceInit = true;
    try {
      injectStyles();

      document.addEventListener('animationend', function (ev) {
        try {
          var el = ev && ev.target;
          if (!el || !el.classList) return;
          if (el.classList.contains('dd-unit')) {
            if (
              el.classList.contains('hit-recoil') ||
              el.classList.contains('hit-recoil-crit') ||
              el.classList.contains('act-dodge') ||
              el.classList.contains('dd-crit-flash') ||
              el.classList.contains('dd-virtue-awaken') ||
              el.classList.contains('dd-afflict-shudder') ||
              el.classList.contains('dd-cue-shield') ||
              el.classList.contains('dd-cue-break') ||
              el.classList.contains('dd-cue-bleed') ||
              el.classList.contains('dd-cue-blight')
            ) {
              resetUnitDrift(el);
            }
          }
        } catch (_) {}
      }, true);

      // Explicit DDEvents subscription (zero MutationObserver microtask starvation)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:support', function (ev) {
          if (ev && ev.el && ev.isBuff) triggerStatusCue(ev.el, 'shield');
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          triggerTieredImpact('heavy', ev && ev.el ? ev.el : null);
        });
        global.DDEvents.on('combat:hit', function (ev) {
          var el = ev && ev.el;
          if (!el) return;
          var autoCue = resolveStatusCueFromUnit(ev && ev.u);
          if (autoCue) triggerStatusCue(el, autoCue);
          if (ev.isCrit) {
            triggerTieredImpact('crit', el);
            triggerImpactVignette('crit');
            scheduleDriftReset(el, 720);
          } else {
            var cam = document.getElementById('stageCamera');
            var isHeavy = !!(ev.isHeavy || (cam && cam.classList && cam.classList.contains('clash-heavy')));
            triggerTieredImpact(isHeavy ? 'heavy' : 'light', el);
            if (el.classList && el.classList.contains('hero-unit')) triggerImpactVignette('hurt');
            scheduleDriftReset(el, 620);
          }
        });
        global.DDEvents.on('combat:kill', function (ev) {
          var el = ev && ev.el;
          if (el && !el.getAttribute('data-afterimage-fired')) {
            el.setAttribute('data-afterimage-fired', '1');
            spawnKillAfterimage(el);
          }
        });
        global.DDEvents.on('combat:reaction', function (ev) {
          var spec = resolveReactionJuiceSpec(ev);
          var tgtEl = (ev && ev.el) || (ev && ev.u && ev.u.uid && typeof document !== 'undefined' ? document.querySelector('[data-unit-uid="' + ev.u.uid + '"]') : null);
          triggerTieredImpact(spec.impactTier, tgtEl);
          if (spec.vignette) triggerImpactVignette(spec.vignette);
        });
                global.DDEvents.on('combat:resolve', function (ev) {
          if (ev && ev.el) triggerResolveAwakening(ev.el, !!ev.isVirtue);
        });
        global.DDEvents.on('combat:deaths_door', function (ev) {
          var el = ev && ev.el;
          var cue = resolveCriticalDangerCue((ev && ev.u) || { deathsDoor: true }, ev && ev.torch);
          if (el && el.classList && cue.pulseCls) {
            el.classList.remove('dd-deathsdoor-pulse');
            void el.offsetWidth;
            el.classList.add(cue.pulseCls);
            scheduleDriftReset(el, 620);
          }
          if (cue.shakeTier) triggerTieredImpact(cue.shakeTier, el || null);
          if (cue.vignette) triggerImpactVignette(cue.vignette);
        });
      }
    } catch (_) {}
  }

  function resolveCriticalDangerCue(unit, torch) {
    var u = unit || null;
    if (u && !u.dead && (u.deathsDoor || (typeof u.hp === 'number' && u.hp <= 0))) {
      return { level: 'deaths_door', vignette: 'hurt', pulseCls: 'dd-deathsdoor-pulse', shakeTier: 'heavy' };
    }
    if (u && !u.dead && typeof u.stress === 'number' && u.stress >= 165) {
      return { level: 'heart_attack_risk', vignette: 'hurt', pulseCls: 'dd-afflict-shudder', shakeTier: 'light' };
    }
    if (typeof torch === 'number' && Number.isFinite(torch) && torch <= 25) {
      return { level: 'torch_blackout', vignette: 'hurt', pulseCls: '', shakeTier: 'light' };
    }
    return { level: 'safe', vignette: '', pulseCls: '', shakeTier: '' };
  }

  global.DDPuppetJuice = {
    HERO_CURVES: HERO_CURVES,
    HITSTOP_TIERS: HITSTOP_TIERS,
    LIFECYCLE_EVENTS: LIFECYCLE_EVENTS,
    triggerTieredImpact: triggerTieredImpact,
    spawnKillAfterimage: spawnKillAfterimage,
    triggerResolveAwakening: triggerResolveAwakening,
    triggerLifecycle: triggerLifecycle,
    triggerStatusCue: triggerStatusCue,
    triggerImpactVignette: triggerImpactVignette,
    resolveStatusCueFromUnit: resolveStatusCueFromUnit,
    resetUnitDrift: resetUnitDrift,
    resolveReactionJuiceSpec: resolveReactionJuiceSpec,
    resolveCriticalDangerCue: resolveCriticalDangerCue
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
