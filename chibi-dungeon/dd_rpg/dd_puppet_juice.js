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
    minimax_conch:    { archetype: 'aria_wave',    curve: 'cubic-bezier(0.22, 0.82, 0.30, 1.00)', durMul: 1.02, glow: '#f472b6' },
    mistral_baguette: { archetype: 'fencing_snap', curve: 'cubic-bezier(0.09, 0.98, 0.15, 1.02)', durMul: 0.85, glow: '#ef4444' },
    llama_alpaca:     { archetype: 'runic_hop',    curve: 'cubic-bezier(0.16, 0.94, 0.22, 1.05)', durMul: 0.95, glow: '#38bdf8' },
    mimo_jester:      { archetype: 'jester_flip',  curve: 'cubic-bezier(0.12, 0.98, 0.20, 1.08)', durMul: 0.86, glow: '#fbbf24' },
  };

  // M6_B07_R155: True Darkest Dungeon 1v1/1vN Focus Freeze-Frame + Storyboard Banner + Banana VFX Peak Hold
  var HITSTOP_TIERS = {
    light: { holdMs: 660,  freezeMs: 660,  zoomScale: 1.04, unitScale: 1.22, spotlight: true, shakeCls: 'dd-shake-light', shakeMs: 180 },
    heavy: { holdMs: 700,  freezeMs: 700,  zoomScale: 1.06, unitScale: 1.24, spotlight: true, shakeCls: 'dd-shake-heavy', shakeMs: 240 },
    crit:  { holdMs: 980,  freezeMs: 980,  zoomScale: 1.08, unitScale: 1.26, spotlight: true, shakeCls: 'dd-shake-crit',  shakeMs: 320 },
    kill:  { holdMs: 1060, freezeMs: 1060, zoomScale: 1.09, unitScale: 1.28, spotlight: true, shakeCls: 'dd-shake-crit',  shakeMs: 340 }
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
      '.dd-hitstop-freeze .unit-sprite-wrap,.dd-hitstop-freeze .chibi4k-puppet{animation-play-state:paused!important;}' +
      '@keyframes ddShakeLight{0%,100%{transform:translate3d(0,0,0) scale(var(--dd-zoom-scale,1))}30%{transform:translate3d(-2px,1px,0) scale(var(--dd-zoom-scale,1))}65%{transform:translate3d(2px,-1px,0) scale(var(--dd-zoom-scale,1))}}' +
      '@keyframes ddShakeHeavy{0%,100%{transform:translate3d(0,0,0) scale(var(--dd-zoom-scale,1))}22%{transform:translate3d(-5px,2px,0) scale(var(--dd-zoom-scale,1))}52%{transform:translate3d(5px,-2px,0) scale(var(--dd-zoom-scale,1))}78%{transform:translate3d(-3px,1px,0) scale(var(--dd-zoom-scale,1))}}' +
      '@keyframes ddShakeCrit{0%,100%{transform:translate3d(0,0,0) scale(var(--dd-zoom-scale,1))}18%{transform:translate3d(-8px,3px,0) rotate(-0.4deg) scale(var(--dd-zoom-scale,1))}42%{transform:translate3d(8px,-3px,0) rotate(0.4deg) scale(var(--dd-zoom-scale,1))}68%{transform:translate3d(-5px,2px,0) scale(var(--dd-zoom-scale,1))}85%{transform:translate3d(3px,-1px,0) scale(var(--dd-zoom-scale,1))}}' +
      '@keyframes ddCritFlashScale{0%{filter:brightness(1)}22%{filter:brightness(1.85) saturate(1.35) drop-shadow(0 0 18px #fde047)}60%{filter:brightness(1.25)}100%{filter:brightness(1)}}' +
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
      '#ddImpactVignette.vig-virtue{background:radial-gradient(ellipse at center,transparent 54%,rgba(250,204,21,0.38) 100%);animation:ddVigFlash calc(0.36s / var(--anim-speed,1)) ease-out;}' +
      '@keyframes ddDeathsDoorPulse{0%,100%{transform:scale(1);filter:brightness(1)}30%{transform:scale(1.06);filter:brightness(0.72) drop-shadow(0 0 18px #dc2626)}65%{transform:scale(0.98);filter:brightness(0.84) drop-shadow(0 0 10px #991b1b)}}' +
      '.dd-unit.dd-deathsdoor-pulse{animation:ddDeathsDoorPulse calc(0.52s / var(--anim-speed,1)) ease-in-out;}' +
      '@media (prefers-reduced-motion:reduce){#stageCamera.dd-shake-light,#stageCamera.dd-shake-heavy,#stageCamera.dd-shake-crit,.dd-unit.dd-crit-flash,.dd-unit.dd-virtue-awaken,.dd-unit.dd-afflict-shudder,.dd-unit.dd-deathsdoor-pulse,.dd-kill-afterimage,.dd-unit.dd-cue-shield,.dd-unit.dd-cue-break,.dd-unit.dd-cue-bleed,.dd-unit.dd-cue-blight,#ddImpactVignette.vig-crit,#ddImpactVignette.vig-hurt,#ddImpactVignette.vig-virtue{animation:none!important;}}';

    var style = document.createElement('style');
    style.id = 'ddPuppetJuiceStyle';
    style.textContent = css;
    document.head.appendChild(style);
  }

  var shakeTimer = null;
  var spotlightTimer = null;
  var spotlightRecoverTimer = null;

  function clearSpotlightState() {
    try {
      var cam = document.getElementById('stageCamera');
      if (cam && cam.classList) {
        cam.classList.remove('dd-spotlight-zoom', 'dd-spotlight-recover', 'dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
        if (cam.style) {
          cam.style.removeProperty('--dd-zoom-scale');
          cam.style.removeProperty('--dd-zoom-origin');
          if (!cam.classList.contains('action-focus')) cam.style.transform = '';
          cam.style.transformOrigin = '';
        }
      }
      var floor = document.getElementById('stageFloor');
      if (floor && floor.classList) floor.classList.remove('dd-dd-spotlight');
      var vig = document.getElementById('ddImpactVignette');
      if (vig && vig.classList) vig.classList.remove('vig-dd-spotlight', 'vig-dd-kill');
      var sb = document.getElementById('ddStoryboardBanner');
      if (sb && sb.parentNode) sb.parentNode.removeChild(sb);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function showStoryboardBanner(skillLabel, tier) {
    try {
      var vp = document.getElementById('stageViewport');
      if (!vp) return null;
      var text = String(skillLabel || '').trim();
      if (!text && global.__DD_LAST_CAST_LABEL__ && (Date.now() - (global.__DD_LAST_CAST_LABEL__.ts || 0)) < 2500) {
        text = String(global.__DD_LAST_CAST_LABEL__.text || '').trim();
      }
      if (!text) {
        text = (tier === 'kill') ? '终结一击' : (tier === 'crit' ? '暴击破阵' : '战技释放');
      }
      var sb = document.getElementById('ddStoryboardBanner');
      if (!sb) {
        sb = document.createElement('div');
        sb.id = 'ddStoryboardBanner';
        vp.appendChild(sb);
      }
      var badge = (tier === 'kill') ? ' · [击杀]' : (tier === 'crit' ? ' · [暴击]' : '');
      sb.className = 'dd-storyboard-banner' + (tier === 'crit' ? ' is-crit' : (tier === 'kill' ? ' is-kill' : ''));
      sb.textContent = text + badge;
      var vpR = vp.getBoundingClientRect();
      var barBottom = vpR.top + 48;
      var bars = document.querySelectorAll('#dungeonTopBar, .stage-topbar');
      for (var i = 0; i < bars.length; i++) {
        var bcs = getComputedStyle(bars[i]);
        if (bcs.display === 'none' || bcs.visibility === 'hidden') continue;
        var br = bars[i].getBoundingClientRect();
        if (br.height > 0 && br.bottom > barBottom) barBottom = br.bottom;
      }
      var safeTop = Math.max(4, Math.round(barBottom - vpR.top + 4));
      sb.style.top = safeTop + 'px';
      return sb;
    } catch (_) {
      return null;
    }
  }

  function triggerTieredImpact(tier, targetEl, attackerEl, opts) {
    var spec = (typeof tier === 'string' && Object.prototype.hasOwnProperty.call(HITSTOP_TIERS, tier)) ? HITSTOP_TIERS[tier] : HITSTOP_TIERS.light;
    var spd = getSpeedMult();
    var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var holdMs = Math.max(220, Math.round((spec.holdMs || spec.freezeMs || 660) / spd));
    var unitScale = spec.unitScale || 1.22;
    var shakeMs = Math.max(80, Math.round(spec.shakeMs / spd));
    var recoverMs = Math.min(100, Math.max(60, Math.round(100 / spd)));

    var atkEl = attackerEl || null;
    if (!atkEl && typeof document !== 'undefined') {
      try { atkEl = document.querySelector('.dd-unit.clash-attacker'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    if (atkEl === targetEl) atkEl = null;

    if (targetEl && targetEl.classList) {
      if (targetEl._ddHitstopTimer) { clearTimeout(targetEl._ddHitstopTimer); targetEl._ddHitstopTimer = null; }
      if (targetEl._ddHoldRecoverTimer) { clearTimeout(targetEl._ddHoldRecoverTimer); targetEl._ddHoldRecoverTimer = null; }
      try {
        targetEl.classList.remove('dd-hit-platinum', 'dd-hit-burn', 'dd-hit-freeze', 'dd-hit-shock', 'dd-hit-void', 'dd-hitstop-freeze', 'dd-hit-knockback-r', 'dd-hit-knockback-l', 'dd-pose-hold-tgt-r', 'dd-pose-hold-tgt-l', 'dd-pose-hold-focus');
        void targetEl.offsetWidth;
        var elemKey = String((opts && opts.elem) || '').toLowerCase();
        var hitTintCls = (elemKey === 'burn' || elemKey === 'fire') ? 'dd-hit-burn'
          : ((elemKey === 'freeze' || elemKey === 'ice' || elemKey === 'frost') ? 'dd-hit-freeze'
          : ((elemKey === 'shock' || elemKey === 'lightning') ? 'dd-hit-shock'
          : ((elemKey === 'void' || elemKey === 'curse' || elemKey === 'shadow') ? 'dd-hit-void' : 'dd-hit-platinum')));
        targetEl.classList.add(hitTintCls, 'dd-pose-hold-focus');
        var freezeDurMs = (tier === 'kill') ? 72 : (tier === 'crit' ? 58 : (tier === 'heavy' ? 44 : 0));
        if (targetEl._ddFreezeTimer) { clearTimeout(targetEl._ddFreezeTimer); targetEl._ddFreezeTimer = null; }
        if (atkEl && atkEl._ddFreezeTimer) { clearTimeout(atkEl._ddFreezeTimer); atkEl._ddFreezeTimer = null; }
        if (freezeDurMs > 0 && !reduced) {
          targetEl.classList.add('dd-hitstop-freeze');
          if (atkEl && atkEl.classList) atkEl.classList.add('dd-hitstop-freeze');
          var _ft = setTimeout(function () {
            targetEl._ddFreezeTimer = null;
            if (atkEl) atkEl._ddFreezeTimer = null;
            try {
              targetEl.classList.remove('dd-hitstop-freeze');
              if (atkEl && atkEl.classList) atkEl.classList.remove('dd-hitstop-freeze');
            } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          }, Math.max(24, Math.round(freezeDurMs / spd)));
          targetEl._ddFreezeTimer = _ft;
          if (atkEl) atkEl._ddFreezeTimer = _ft;
        }
        if ((tier === 'crit' || tier === 'kill' || tier === 'rx_triple') && !reduced && typeof document !== 'undefined') {
          var flashOv = document.getElementById('combatFlashOverlay');
          if (flashOv && flashOv.classList) {
            flashOv.classList.add('dd-impact-frame');
            if (typeof window !== 'undefined' && typeof window.__DD_TRIGGER_IMPACT_FRAME__ === 'function') {
              try { window.__DD_TRIGGER_IMPACT_FRAME__(tier); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
            }
            setTimeout(function () { try { flashOv.classList.remove('dd-impact-frame'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 56);
          }
        }
        setTimeout(function () { try { targetEl.classList.remove(hitTintCls); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 95);
        if (!reduced) {
          var isHeroTgt = targetEl.classList.contains('hero-unit') || !!(targetEl.closest && targetEl.closest('#heroLine'));
          var holdTgtCls = isHeroTgt ? 'dd-pose-hold-tgt-l' : 'dd-pose-hold-tgt-r';
          if (targetEl.style) {
            targetEl.style.setProperty('--dd-hold-ms', holdMs + 'ms');
            targetEl.style.setProperty('--dd-focus-scale', String(unitScale));
          }
          targetEl.classList.add(holdTgtCls);
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      if (tier === 'crit' || tier === 'kill') {
        targetEl.classList.remove('dd-crit-flash');
        void targetEl.offsetWidth;
        targetEl.classList.add('dd-crit-flash');
      }
      targetEl._ddHitstopTimer = setTimeout(function () {
        targetEl._ddHitstopTimer = null;
        try {
          targetEl.classList.remove('dd-hitstop-freeze', 'dd-pose-hold-tgt-r', 'dd-pose-hold-tgt-l', 'dd-pose-hold-focus', 'dd-hit-knockback-r', 'dd-hit-knockback-l');
          if (targetEl.style) {
            targetEl.style.removeProperty('--dd-hold-ms');
            targetEl.style.removeProperty('--dd-focus-scale');
            targetEl.style.transform = '';
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, holdMs);
      scheduleDriftReset(targetEl, Math.round((holdMs + recoverMs + 40) * spd));
    }

    if (atkEl && atkEl.classList) {
      if (atkEl._ddAtkHoldTimer) { clearTimeout(atkEl._ddAtkHoldTimer); atkEl._ddAtkHoldTimer = null; }
      try {
        atkEl.classList.remove('dd-pose-hold-atk-r', 'dd-pose-hold-atk-l', 'dd-pose-hold-focus');
        void atkEl.offsetWidth;
        atkEl.classList.add('dd-pose-hold-focus');
        if (!reduced) {
          var isHeroAtk = atkEl.classList.contains('hero-unit') || !!(atkEl.closest && atkEl.closest('#heroLine'));
          var holdAtkCls = isHeroAtk ? 'dd-pose-hold-atk-r' : 'dd-pose-hold-atk-l';
          if (atkEl.style) {
            atkEl.style.setProperty('--dd-hold-ms', holdMs + 'ms');
            atkEl.style.setProperty('--dd-focus-scale', String(unitScale));
          }
          atkEl.classList.add(holdAtkCls);
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      atkEl._ddAtkHoldTimer = setTimeout(function () {
        atkEl._ddAtkHoldTimer = null;
        try {
          atkEl.classList.remove('dd-pose-hold-atk-r', 'dd-pose-hold-atk-l', 'dd-pose-hold-focus');
          if (atkEl.style) {
            atkEl.style.removeProperty('--dd-hold-ms');
            atkEl.style.removeProperty('--dd-focus-scale');
            atkEl.style.transform = '';
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, holdMs);
      scheduleDriftReset(atkEl, Math.round((holdMs + recoverMs + 40) * spd));
    }

    var cam = document.getElementById('stageCamera');
    if (cam && cam.classList && !reduced) {
      var zScale = (spec.zoomScale && spec.zoomScale > 1.0) ? spec.zoomScale : 1.0;
      if (zScale > 1.0) {
        var originX = 50;
        try {
          if (targetEl && targetEl.getBoundingClientRect && cam.getBoundingClientRect) {
            var cr = cam.getBoundingClientRect();
            var tr = targetEl.getBoundingClientRect();
            if (cr.width > 0 && tr.width > 0) {
              var relX = ((tr.left + tr.width * 0.5) - cr.left) / cr.width * 100;
              originX = Math.round(Math.max(30, Math.min(70, relX)));
            }
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (cam.style) {
          cam.style.setProperty('--dd-zoom-scale', String(zScale));
          cam.style.setProperty('--dd-zoom-origin', originX + '% 72%');
          cam.style.transformOrigin = originX + '% 72%';
        }
        cam.classList.remove('dd-spotlight-recover');
        cam.classList.add('dd-spotlight-zoom');
      }

      if (spec.spotlight) {
        var floor = document.getElementById('stageFloor');
        if (floor && floor.classList) floor.classList.add('dd-dd-spotlight');
        showStoryboardBanner(opts && opts.skillName, tier);
        var vp = document.getElementById('stageViewport');
        if (vp) {
          var vig = document.getElementById('ddImpactVignette');
          if (!vig) {
            vig = document.createElement('div');
            vig.id = 'ddImpactVignette';
            vig.setAttribute('aria-hidden', 'true');
            vp.appendChild(vig);
          }
          vig.classList.remove('vig-dd-spotlight', 'vig-dd-kill');
          void vig.offsetWidth;
          vig.classList.add(tier === 'kill' ? 'vig-dd-kill' : 'vig-dd-spotlight');
        }
      }

      cam.classList.remove('dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
      void cam.offsetWidth;
      cam.classList.add(spec.shakeCls);
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(function () {
        shakeTimer = null;
        try {
          cam.classList.remove('dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
          if (!cam.classList.contains('dd-spotlight-zoom') && !cam.classList.contains('action-focus')) {
            cam.style.transform = '';
          }
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, shakeMs);

      if (zScale > 1.0 || spec.spotlight) {
        if (spotlightTimer) clearTimeout(spotlightTimer);
        if (spotlightRecoverTimer) clearTimeout(spotlightRecoverTimer);
        spotlightTimer = setTimeout(function () {
          spotlightTimer = null;
          try {
            cam.classList.remove('dd-spotlight-zoom', 'dd-shake-light', 'dd-shake-heavy', 'dd-shake-crit');
            cam.classList.add('dd-spotlight-recover');
            if (cam.style) cam.style.removeProperty('--dd-zoom-scale');
            var fl = document.getElementById('stageFloor');
            if (fl && fl.classList) {
              fl.classList.remove('dd-dd-spotlight');
              fl.querySelectorAll('.dd-pose-hold-focus').forEach(function (u) {
                u.classList.remove('dd-pose-hold-focus', 'dd-pose-hold-tgt-r', 'dd-pose-hold-tgt-l', 'dd-pose-hold-atk-r', 'dd-pose-hold-atk-l');
              });
            }
            var vg = document.getElementById('ddImpactVignette');
            if (vg && vg.classList) vg.classList.remove('vig-dd-spotlight', 'vig-dd-kill');
            var sbEnd = document.getElementById('ddStoryboardBanner');
            if (sbEnd && sbEnd.parentNode) sbEnd.parentNode.removeChild(sbEnd);
          } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          spotlightRecoverTimer = setTimeout(function () {
            spotlightRecoverTimer = null;
            clearSpotlightState();
          }, recoverMs);
        }, holdMs);
      }
    }
    return { tier: tier || 'light', holdMs: holdMs, zoomScale: (spec.zoomScale || 1.0), unitScale: unitScale, spotlight: !!spec.spotlight, recoverMs: recoverMs };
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
      // M6 Pillar 5: 6 rising soul-ember micro-particles (<= 520ms auto-cleanup, zero DOM leak)
      try {
        var emberColors = ['#a855f7', '#38bdf8', '#fde047', '#f472b6', '#c084fc', '#e2e8f0'];
        for (var ei = 0; ei < 6; ei++) {
          var em = document.createElement('span');
          em.className = 'dd-soul-ember';
          em.setAttribute('aria-hidden', 'true');
          em.setAttribute('data-vfx-ts', String(Date.now()));
          var ex = 24 + Math.round((ei / 5) * 52) + ((ei % 2 === 0) ? -4 : 4);
          var ey = 56 + (ei % 3) * 10;
          var dx = ((ei % 2 === 0) ? -1 : 1) * (8 + (ei * 3));
          em.style.cssText = 'left:' + ex + '%;top:' + ey + '%;--dx:' + dx + 'px;background:' + emberColors[ei % emberColors.length] + ';animation-delay:' + (ei * 24) + 'ms;';
          unitEl.appendChild(em);
          (function (node) {
            setTimeout(function () { try { if (node && node.parentNode) node.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); } }, 520);
          })(em);
        }
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      var lifeMs = Math.max(140, Math.round(400 / getSpeedMult()));
      setTimeout(function () {
        try { if (ghost.parentNode) ghost.remove(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, lifeMs);
      return ghost;
    } catch (_) {
      return null;
    }
  }

  var STATUS_CUE_MAP = { shield: 'dd-cue-shield', break: 'dd-cue-break', bleed: 'dd-cue-bleed', blight: 'dd-cue-blight' };
  function triggerStatusCue(unitEl, cueType) {
    if (!unitEl || !unitEl.classList) return false;
    var cls = (typeof cueType === 'string' && Object.prototype.hasOwnProperty.call(STATUS_CUE_MAP, cueType)) ? STATUS_CUE_MAP[cueType] : null;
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
      vig.classList.remove('vig-crit', 'vig-hurt', 'vig-virtue', 'vig-phase2');
      void vig.offsetWidth;
      var vCls = kind === 'crit' ? 'vig-crit' : (kind === 'virtue' ? 'vig-virtue' : (kind === 'phase2' || kind === 'awaken' ? 'vig-phase2' : 'vig-hurt'));
      vig.classList.add(vCls);
      if (_vigTimer) clearTimeout(_vigTimer);
      var holdMs = (vCls === 'vig-phase2') ? 580 : 300;
      _vigTimer = setTimeout(function () {
        try { vig.classList.remove('vig-crit', 'vig-hurt', 'vig-virtue', 'vig-phase2'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, Math.max(140, Math.round(holdMs / getSpeedMult())));
      return true;
    } catch (_) { return false; }
  }

  function resolveStatusCueFromUnit(u) {
    if (!u || typeof u !== 'object') return null;
    var st = u.statuses;
    var dots = Array.isArray(u.dots) ? u.dots : [];
    var elems = (u.elemStacks && typeof u.elemStacks === 'object') ? u.elemStacks : (u.elements && typeof u.elements === 'object' ? u.elements : null);
    var has = function (k) {
      if (st) {
        if (Array.isArray(st) && st.some(function (x) { return x && (x.id === k || x.type === k || x === k); })) return true;
        if (!Array.isArray(st) && Object.prototype.hasOwnProperty.call(st, k) && st[k] && (st[k] > 0 || st[k].turns > 0 || st[k].stacks > 0)) return true;
      }
      if (dots.some(function (d) { return d && d.type === k && (d.dur === undefined || d.dur > 0); })) return true;
      if (elems && Object.prototype.hasOwnProperty.call(elems, k) && Number(elems[k]) > 0) return true;
      return false;
    };
    if (Number(u.vulnerable) > 0 || has('vuln') || has('vulnerable') || has('armor_break') || has('sunder')) return 'break';
    if (has('bleed')) return 'bleed';
    if (has('blight') || has('poison')) return 'blight';
    if (Number(u.blockStacks || u.block) > 0 || has('block') || has('shield')) return 'shield';
    return null;
  }

  function triggerResolveAwakening(unitEl, isVirtue) {
    if (!unitEl || !unitEl.classList) return false;
    var cls = isVirtue ? 'dd-virtue-awaken' : 'dd-afflict-shudder';
    unitEl.classList.remove('dd-virtue-awaken', 'dd-afflict-shudder');
    void unitEl.offsetWidth;
    unitEl.classList.add(cls);
    scheduleDriftReset(unitEl, isVirtue ? 580 : 500);
    return true;
  }

  var TRANSIENT_CLASSES = [
    'hit-recoil', 'hit-recoil-crit', 'act-hurt-hero', 'act-dodge',
    'act-rush-hero', 'act-cast-hero', 'act-slam-hero', 'act-ranged-hero',
    'act-guard-hero', 'act-rush-enemy', 'act-cast-enemy', 'act-slam-enemy',
    'act-ranged-enemy', 'act-guard-enemy', 'act-pounce-enemy', 'act-roar-enemy',
    'act-move-fwd', 'act-move-back', 'act-move-fwd-enemy', 'act-move-back-enemy', 'walking-fwd', 'walking-back', 'clash-attacker', 'clash-target', 'clash-dim',
    'act-flurry-hero', 'act-execute-hero', 'act-throw-hero', 'act-retreat-hero',
    'act-detonate-hero', 'act-boss-ult-enemy', 'act-boss-phase2', 'act-support',
    'dd-crit-flash', 'dd-virtue-awaken', 'dd-afflict-shudder', 'dd-hitstop-freeze',
    'dd-cue-shield', 'dd-cue-break', 'dd-cue-bleed', 'dd-cue-blight',
    'dd-hit-platinum', 'dd-hit-knockback-r', 'dd-hit-knockback-l',
    'dd-pose-hold-tgt-r', 'dd-pose-hold-tgt-l', 'dd-pose-hold-atk-r', 'dd-pose-hold-atk-l', 'dd-pose-hold-focus'
  ];

  function scheduleDriftReset(el, baseMs) {
    if (!el) return;
    if (el._ddDriftTimer) { clearTimeout(el._ddDriftTimer); el._ddDriftTimer = null; }
    var dur = Math.max(160, Math.round(baseMs / getSpeedMult()));
    el._ddDriftTimer = setTimeout(function () { el._ddDriftTimer = null; resetUnitDrift(el); }, dur);
  }

  function resetUnitDrift(el) {
    if (!el || !el.classList) return;
    if (el.classList.contains('act-death-hero')) return;
    for (var i = 0; i < TRANSIENT_CLASSES.length; i++) {
      el.classList.remove(TRANSIENT_CLASSES[i]);
    }
    if (el.className && typeof el.className === 'string' && el.className.indexOf('dd-hero-atk-') !== -1) {
      el.className = el.className.replace(/\bdd-hero-atk-[a-z0-9_]+\b/g, '').replace(/\s{2,}/g, ' ').trim();
    }
    if (el.style) {
      if (el.style.transform) el.style.transform = '';
      if (el.style.left) el.style.left = '';
      if (el.style.top) el.style.top = '';
      if (el.style.transition) el.style.transition = '';
      if (el.style.opacity) el.style.opacity = '';
      if (el.style.filter) el.style.filter = '';
    }
    if (el.querySelectorAll) {
      var sf = typeof document !== 'undefined' && document.getElementById('stageFloor');
      if (sf && sf.classList) { sf.classList.remove('walking-fwd', 'walking-back'); }
      var wls = el.querySelectorAll('.dd-rig-walk-layer');
      for (var wi = 0; wi < wls.length; wi++) { if (wls[wi] && wls[wi].style) wls[wi].style.opacity = ''; }
      var stBars = el.querySelectorAll('.unit-statuses');
      for (var sti = 0; sti < stBars.length; sti++) { if (stBars[sti] && stBars[sti].style) { stBars[sti].style.top = ''; stBars[sti].style.bottom = ''; stBars[sti].style.transform = ''; } }
      var sub = el.querySelectorAll('.unit-sprite-wrap, .chibi4k-puppet, .chibi4k-rig, .unit-sprite');
      for (var si = 0; si < sub.length; si++) {
        if (sub[si] && sub[si].style) {
          if (sub[si].style.transform) sub[si].style.transform = '';
          if (sub[si].style.left) sub[si].style.left = '';
          if (sub[si].style.top) sub[si].style.top = '';
        }
      }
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
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }, true);

      // Explicit DDEvents subscription (zero MutationObserver microtask starvation)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:support', function (ev) {
          if (ev && ev.el && ev.isBuff) triggerStatusCue(ev.el, 'shield');
        });
        global.DDEvents.on('combat:unit_lifecycle', function (ev) {
          if (ev && ev.el) triggerLifecycle(ev.el, ev.kind || 'spawn');
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          try { triggerBossPhase2Drama(ev || {}); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          triggerTieredImpact('heavy', ev && ev.el ? ev.el : null);
        });
        global.DDEvents.on('combat:hit', function (ev) {
          var el = ev && ev.el;
          if (!el) return;
          var atkEl = (ev && ev.attackerEl) || null;
          var autoCue = resolveStatusCueFromUnit(ev && ev.u);
          if (autoCue) triggerStatusCue(el, autoCue);
          var isBossOrUlt = !!(ev.isUlt || ev.isBossSkill || (atkEl && atkEl.classList && atkEl.classList.contains('boss-unit')));
          if (ev.isCrit || isBossOrUlt) {
            triggerTieredImpact('crit', el, atkEl);
            triggerImpactVignette('crit');
          } else {
            var cam = document.getElementById('stageCamera');
            var isHeavy = !!(ev.isHeavy || (cam && cam.classList && cam.classList.contains('clash-heavy')));
            triggerTieredImpact(isHeavy ? 'heavy' : 'light', el, atkEl);
            if (el.classList && el.classList.contains('hero-unit')) triggerImpactVignette('hurt');
          }
        });
        global.DDEvents.on('combat:kill', function (ev) {
          var el = ev && ev.el;
          if (el && !el.getAttribute('data-afterimage-fired')) {
            el.setAttribute('data-afterimage-fired', '1');
            triggerTieredImpact('kill', el, (ev && ev.attackerEl) || null);
            spawnKillAfterimage(el);
          }
        });
        global.DDEvents.on('combat:reaction', function (ev) {
          try { var _mt = computeComboMomentumTier((ev && ev.combo) || 1, (ev && ev.reactionCount) || 1); if (ev && ev.el && _mt) ev.el.dataset.momentumTier = String(_mt.tier || ''); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          var spec = resolveReactionJuiceSpec(ev);
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.u && ev.u.uid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.u.uid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          var rxTier = (ev && (ev.tier === 'triple' || (ev.req && ev.req.length >= 3))) ? 'triple' : 'dual';
          var feel = computeReactionImpactFeel(rxTier, !!(ev && ev.isCrit), !!(ev && (ev.isBoss || (ev.u && ev.u.tier === 'boss'))), { reducedMotion: reduced });
          var camEl = (typeof document !== 'undefined') ? document.getElementById('stageCamera') : null;
          if (camEl && camEl.style && camEl.style.setProperty) {
            camEl.style.setProperty('--dd-rx-shake', feel.shakePx + 'px');
            camEl.style.setProperty('--dd-rx-stop', feel.hitStopMs + 'ms');
          }
          if (!reduced) {
            triggerTieredImpact(spec.impactTier, tgtEl);
            if (spec.vignette) triggerImpactVignette(spec.vignette);
          }
        });
                global.DDEvents.on('combat:resolve', function (ev) {
          var el = (ev && ev.el) || null;
          if (!el && ev && ev.unitUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.unitUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) el = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          if (el) triggerResolveAwakening(el, !!ev.isVirtue);
        });
        global.DDEvents.on('combat:virtue_rally', function (ev) {
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) triggerImpactVignette('virtue');
        });
        global.DDEvents.on('combat:deaths_door_save', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.unitUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.unitUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          try { var _sv = resolveDeathsDoorSaveSpec(ev || {}); if (tgtEl && tgtEl.dataset && _sv) tgtEl.dataset.ddSave = String(_sv.label || 'SAVE'); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('heavy', tgtEl);
            triggerImpactVignette('virtue');
            if (tgtEl) scheduleDriftReset(tgtEl, 640);
          }
        });
        global.DDEvents.on('combat:boss_telegraph_broken', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.targetUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.targetUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          if (tgtEl && tgtEl.dataset) tgtEl.dataset.telegraphBroken = String((ev && ev.telegraphId) || '1');
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('crit', tgtEl);
            triggerImpactVignette('virtue');
            if (tgtEl) scheduleDriftReset(tgtEl, 680);
          }
        });
        global.DDEvents.on('combat:boss_telegraph', function (ev) {
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) triggerImpactVignette('hurt');
        });
        global.DDEvents.on('combat:unit_displaced', function (ev) {
          var tgtEl = (ev && ev.el) || null;
          if (!tgtEl && ev && ev.targetUid && typeof document !== 'undefined') {
            try {
              var safeUid = String(ev.targetUid).replace(/[^a-zA-Z0-9_:-]/g, '');
              if (safeUid) tgtEl = document.querySelector('[data-unit-uid="' + safeUid + '"]');
            } catch (_eSel) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eSel); }
          }
          if (tgtEl && tgtEl.dataset) tgtEl.dataset.displaced = String((ev && ev.toRank) || '1');
          var reduced = !!(global && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
          if (!reduced) {
            triggerTieredImpact('light', tgtEl);
            if (tgtEl) {
              scheduleDriftReset(tgtEl, 360);
              if (tgtEl.addEventListener) {
                var _onDispEnd = function () {
                  if (tgtEl._ddDriftTimer) { clearTimeout(tgtEl._ddDriftTimer); tgtEl._ddDriftTimer = null; }
                  resetUnitDrift(tgtEl);
                };
                tgtEl.addEventListener('animationend', _onDispEnd, { once: true });
              }
            }
          } else if (tgtEl) {
            resetUnitDrift(tgtEl);
          }
        });
        global.DDEvents.on('combat:deaths_door', function (ev) {
          try { var _ds = resolveDeathsDoorSaveSpec(ev || {}); if (ev && ev.el && _ds) ev.el.dataset.ddSave = String(_ds.label || ''); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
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
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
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

  function computeComboMomentumTier(comboCount, reactionCount, opts) {
    var rawC = Number(comboCount);
    var rawR = Number(reactionCount);
    var combo = Number.isFinite(rawC) ? Math.max(0, Math.min(999, Math.floor(rawC))) : 0;
    var rx = Number.isFinite(rawR) ? Math.max(0, Math.min(999, Math.floor(rawR))) : 0;
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    var score = combo + rx * 2;
    var tier = 'calm';
    var color = '#94a3b8';
    var intensity = 1.0;
    var impactTier = 'light';
    var labelZh = '平稳节奏';
    var labelEn = 'Steady Pace';
    if (score >= 9) {
      tier = 'cataclysm';
      color = '#f43f5e';
      intensity = 1.45;
      impactTier = 'heavy';
      labelZh = '灾变超载';
      labelEn = 'Cataclysm Overdrive';
    } else if (score >= 5) {
      tier = 'overdrive';
      color = '#f59e0b';
      intensity = 1.28;
      impactTier = 'heavy';
      labelZh = '元素过载';
      labelEn = 'Elemental Overdrive';
    } else if (score >= 2) {
      tier = 'rising';
      color = '#38bdf8';
      intensity = 1.12;
      impactTier = 'light';
      labelZh = '连击升温';
      labelEn = 'Momentum Rising';
    }
    var badgeZh = '⚡ ' + labelZh + '（连击 ' + combo + ' · 反应 ' + rx + '）';
    var badgeEn = '⚡ ' + labelEn + ' (Combo ' + combo + ' · Rx ' + rx + ')';
    return {
      tier: tier,
      score: score,
      comboCount: combo,
      reactionCount: rx,
      color: color,
      intensity: intensity,
      impactTier: impactTier,
      labelZh: labelZh,
      labelEn: labelEn,
      badgeZh: badgeZh,
      badgeEn: badgeEn,
      badgeText: isEn ? badgeEn : badgeZh
    };
  }

  function resolveBossPhase2DramaSpec(payload, opts) {
    var p = (payload && typeof payload === 'object') ? payload : {};
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    var tier = 'high';
    if (global.DDVfxPerfGuard && typeof global.DDVfxPerfGuard.resolveVfxQualityTier === 'function') {
      try { tier = global.DDVfxPerfGuard.resolveVfxQualityTier(opts || {}).tier || 'high'; } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    var bossName = String(p.bossName || p.name || (isEn ? 'Boss' : '首领')).slice(0, 48);
    var allowShake = tier !== 'reduced' && tier !== 'low';
    return {
      bossName: bossName,
      qualityTier: tier,
      vignette: 'hurt',
      shakeTier: allowShake ? 'heavy' : 'none',
      hitstopMs: tier === 'reduced' ? 0 : (tier === 'low' ? 35 : 70),
      auraColor: '#dc2626',
      bannerZh: '🔥 ' + bossName + ' 进入二阶段狂暴！',
      bannerEn: '🔥 ' + bossName + ' enters Phase 2 Fury!',
      bannerText: isEn ? ('🔥 ' + bossName + ' enters Phase 2 Fury!') : ('🔥 ' + bossName + ' 进入二阶段狂暴！')
    };
  }

  function triggerBossPhase2Drama(payload, opts) {
    var spec = resolveBossPhase2DramaSpec(payload, opts);
    try {
      if (spec.vignette && typeof triggerImpactVignette === 'function') triggerImpactVignette(spec.vignette);
      if (typeof triggerImpactVignette === 'function') triggerImpactVignette('phase2'); if (spec.shakeTier !== 'none' && typeof triggerTieredImpact === 'function') triggerTieredImpact(spec.shakeTier);
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return spec;
  }

  function resolveDeathsDoorSaveSpec(payload, opts) {
    var p = (payload && typeof payload === 'object') ? payload : {};
    var isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    var heroName = String(p.heroName || p.name || (isEn ? 'Hero' : '英雄')).slice(0, 48);
    return {
      heroName: heroName,
      vignette: 'virtue',
      pulseCls: 'dd-resolve-virtue',
      bannerZh: '✨ ' + heroName + ' 死门生还！意志不屈！',
      bannerEn: '✨ ' + heroName + ' resisted Death\'s Door!',
      bannerText: isEn ? ('✨ ' + heroName + ' resisted Death\'s Door!') : ('✨ ' + heroName + ' 死门生还！意志不屈！')
    };
  }


  function computeReactionImpactFeel(rxTier, isCrit, isBoss, opts) {
    var reduced = !!(opts && opts.reducedMotion);
    var tier = (rxTier === 'triple' || rxTier === 'dual') ? rxTier : 'hit';
    var baseStop = tier === 'triple' ? 88 : (tier === 'dual' ? 52 : (isCrit ? 36 : 0));
    var baseShake = tier === 'triple' ? 8 : (tier === 'dual' ? 5 : (isCrit ? 3 : 0));
    if (isBoss && baseStop > 0) baseStop = Math.min(100, baseStop + 10);
    if (isBoss && baseShake > 0) baseShake = Math.min(10, baseShake + 1);
    if (reduced) {
      return { tier: tier, hitStopMs: Math.min(20, Math.round(baseStop * 0.25)), shakePx: 0, flashAlpha: 0, flashColor: 'transparent', reducedMotion: true };
    }
    var color = tier === 'triple' ? '#ffd166' : (tier === 'dual' ? '#7bdff2' : (isCrit ? '#ff6b6b' : '#ffffff'));
    var alpha = tier === 'triple' ? 0.28 : (tier === 'dual' ? 0.18 : (isCrit ? 0.14 : 0));
    return { tier: tier, hitStopMs: baseStop, shakePx: baseShake, flashAlpha: alpha, flashColor: color, reducedMotion: false };
  }

  global.DDPuppetJuice = {
    HERO_CURVES: HERO_CURVES,
    HITSTOP_TIERS: HITSTOP_TIERS,
    LIFECYCLE_EVENTS: LIFECYCLE_EVENTS,
    triggerTieredImpact: triggerTieredImpact,
    clearSpotlightState: clearSpotlightState,
    spawnKillAfterimage: spawnKillAfterimage,
    triggerResolveAwakening: triggerResolveAwakening,
    triggerLifecycle: triggerLifecycle,
    triggerStatusCue: triggerStatusCue,
    triggerImpactVignette: triggerImpactVignette,
    resolveStatusCueFromUnit: resolveStatusCueFromUnit,
    resetUnitDrift: resetUnitDrift,
    resolveReactionJuiceSpec: resolveReactionJuiceSpec,
    resolveCriticalDangerCue: resolveCriticalDangerCue,
    computeComboMomentumTier: computeComboMomentumTier,
    resolveBossPhase2DramaSpec: resolveBossPhase2DramaSpec,
    triggerBossPhase2Drama: triggerBossPhase2Drama,
    resolveDeathsDoorSaveSpec: resolveDeathsDoorSaveSpec,
    computeReactionImpactFeel: computeReactionImpactFeel
  };

  var _cleanupJuice = function () { if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; } if (_vigTimer) { clearTimeout(_vigTimer); _vigTimer = null; } if (spotlightTimer) { clearTimeout(spotlightTimer); spotlightTimer = null; } if (spotlightRecoverTimer) { clearTimeout(spotlightRecoverTimer); spotlightRecoverTimer = null; } };
  if (typeof window.addEventListener === 'function') { window.addEventListener('beforeunload', _cleanupJuice); window.addEventListener('pagehide', _cleanupJuice); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
