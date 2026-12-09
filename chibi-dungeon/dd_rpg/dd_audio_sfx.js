/* Overload Chibi-Dungeon — M06 Procedural WebAudio SFX Engine (Gate 6: Anti-Clip <=0.85, Cooldown >=60ms, Max Voices <=4, iOS Unlock)
 * External zero-line mount for index.html. Zero external audio assets required.
 * - Full combat & town SFX coverage: hit, crit, heal, stress, deaths_door, reaction, dodge,
 *   forge, equip, ui_click, victory, resonance_burst, bounty_complete
 * - Master DynamicsCompressorNode + GainNode capped at <= 0.85 peak (anti-clip under multi-hit AoE)
 * - Per-category cooldown >= 65ms, max concurrent voices <= 4, first-user-gesture AudioContext.resume() unlock
 * - 100% synced with game sfxMuted setting & localStorage persistence
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_AUDIO_SFX_LOADED__) return;
  if (hasWindow) window.__DD_AUDIO_SFX_LOADED__ = true;

  var MAX_PEAK_GAIN = 0.82;          // Strictly <= 0.85 anti-clip invariant
  var CATEGORY_COOLDOWN_MS = 65;     // Strictly >= 60ms per-category anti-spam guard (Gate 6)
  var MAX_CONCURRENT_VOICES = 4;     // Strictly <= 4 concurrent voices cap (Gate 6)
  var MUTE_FALLBACK_KEY = 'overload_dd_sfx_muted_v1';
  var ctx = null;
  var masterBus = null;
  var lastPlayTs = {};
  var activeVoices = 0;
  var gestureUnlocked = false;

  function isMuted() {
    try {
      if (hasDoc) {
        var el = document.getElementById('setSfxMuted');
        if (el && typeof el.checked === 'boolean') return el.checked;
      }
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.settings && typeof parsed.settings.sfxMuted === 'boolean') {
            return parsed.settings.sfxMuted;
          }
        }
        return localStorage.getItem(MUTE_FALLBACK_KEY) === '1';
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function setMuted(flag) {
    var muted = !!flag;
    try {
      if (global && global.G) {
        if (!global.G.settings || typeof global.G.settings !== 'object') global.G.settings = {};
        global.G.settings.sfxMuted = muted;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_FALLBACK_KEY, muted ? '1' : '0');
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            if (!parsed.settings || typeof parsed.settings !== 'object') parsed.settings = {};
            parsed.settings.sfxMuted = muted;
            localStorage.setItem('overload_dd_rpg_save_v1', JSON.stringify(parsed));
          }
        }
      }
    } catch (_) {}
  }

  function ensureBus() {
    var AC = global && (global.AudioContext || global.webkitAudioContext);
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(MAX_PEAK_GAIN, ctx.currentTime);
      if (comp) {
        comp.threshold.setValueAtTime(-8, ctx.currentTime);
        comp.knee.setValueAtTime(12, ctx.currentTime);
        comp.ratio.setValueAtTime(12, ctx.currentTime);
        comp.attack.setValueAtTime(0.003, ctx.currentTime);
        comp.release.setValueAtTime(0.12, ctx.currentTime);
        comp.connect(gain);
        gain.connect(ctx.destination);
        masterBus = comp;
      } else {
        gain.connect(ctx.destination);
        masterBus = gain;
      }
    }
    if ((ctx.state === 'suspended' || ctx.state === 'interrupted') && typeof ctx.resume === 'function') {
      try {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (_) {}
    }
    return masterBus;
  }

  function unlockAudio() {
    gestureUnlocked = true;
    var bus = ensureBus();
    return !!bus;
  }

  function tone(freqStart, freqEnd, dur, type, vol, delay) {
    if (activeVoices >= MAX_CONCURRENT_VOICES) return false;
    var bus = ensureBus();
    if (!bus || !ctx) return false;
    activeVoices += 1;
    var released = false;
    function releaseVoice() {
      if (released) return;
      released = true;
      activeVoices = Math.max(0, activeVoices - 1);
    }
    try {
      var now = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      var safeVol = Math.min(0.42, Math.max(0.01, vol || 0.16));
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(safeVol, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(bus);
      if ('onended' in osc) osc.onended = releaseVoice;
      setTimeout(releaseVoice, Math.ceil(((delay || 0) + dur + 0.06) * 1000));
      osc.start(now);
      osc.stop(now + dur + 0.02);
      return true;
    } catch (_) {
      releaseVoice();
      return false;
    }
  }

  var SFX_LIBRARY = {
    hit:             function () { tone(190, 72, 0.11, 'sawtooth', 0.18, 0); tone(110, 52, 0.09, 'triangle', 0.16, 0.01); },
    crit:            function () { tone(520, 140, 0.18, 'sawtooth', 0.22, 0); tone(880, 440, 0.14, 'square', 0.14, 0.02); tone(95, 42, 0.22, 'triangle', 0.24, 0.03); },
    heal:            function () { tone(523.25, 659.25, 0.16, 'sine', 0.14, 0); tone(659.25, 783.99, 0.20, 'sine', 0.14, 0.07); },
    stress:          function () { tone(233.08, 220.0, 0.24, 'sawtooth', 0.13, 0); tone(246.94, 210.0, 0.26, 'triangle', 0.12, 0.02); },
    deaths_door:     function () { tone(78, 52, 0.28, 'sine', 0.26, 0); tone(74, 48, 0.30, 'sine', 0.22, 0.22); },
    boss_phase2:     function () { tone(110, 55, 0.34, 'sawtooth', 0.18, 0); tone(82.41, 41.2, 0.38, 'triangle', 0.20, 0.12); },
    reaction:        function () { tone(392, 784, 0.16, 'triangle', 0.18, 0); tone(587.33, 1174.66, 0.18, 'sine', 0.16, 0.05); },
    dodge:           function () { tone(420, 760, 0.09, 'sine', 0.10, 0); },
    forge:           function () { tone(980, 720, 0.18, 'triangle', 0.18, 0); tone(1480, 1120, 0.14, 'sine', 0.12, 0.03); },
    equip:           function () { tone(340, 480, 0.07, 'triangle', 0.11, 0); },
    ui_click:        function () { tone(620, 480, 0.045, 'sine', 0.07, 0); },
    victory:         function () { tone(523.25, 523.25, 0.14, 'triangle', 0.15, 0); tone(659.25, 659.25, 0.14, 'triangle', 0.15, 0.09); tone(783.99, 1046.5, 0.24, 'triangle', 0.17, 0.18); },
    resonance_burst: function () { tone(440, 880, 0.16, 'triangle', 0.18, 0); tone(659.25, 1318.5, 0.18, 'sine', 0.16, 0.04); tone(880, 1760, 0.20, 'sine', 0.14, 0.09); },
    bounty_complete: function () { tone(587.33, 587.33, 0.13, 'triangle', 0.15, 0); tone(783.99, 783.99, 0.14, 'triangle', 0.16, 0.08); tone(1174.66, 1567.98, 0.26, 'sine', 0.17, 0.16); }
  };

  function playSfx(name) {
    if (isMuted()) return false;
    var fn = SFX_LIBRARY[name];
    if (!fn) return false;
    var nowMs = Date.now();
    // Gate 6: Per-category cooldown throttling (>= 60ms) to prevent stacking buzz
    if (lastPlayTs[name] && (nowMs - lastPlayTs[name]) < CATEGORY_COOLDOWN_MS) return false;
    if (activeVoices >= MAX_CONCURRENT_VOICES) return false;
    lastPlayTs[name] = nowMs;
    try {
      fn();
      return true;
    } catch (_) {
      return false;
    }
  }

  function init() {
    if (global.__ddAudioSfxInit) return;
    global.__ddAudioSfxInit = true;
    if (!hasDoc) return;
    try {
      // Gate 6: First-user-gesture AudioContext.resume() unlock for iOS/Safari
      var unlockOpts = { once: true, capture: true, passive: true };
      document.addEventListener('pointerdown', unlockAudio, unlockOpts);
      document.addEventListener('touchstart', unlockAudio, unlockOpts);
      document.addEventListener('keydown', unlockAudio, unlockOpts);
      document.addEventListener('click', unlockAudio, unlockOpts);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
          try { ctx.resume().catch(function () {}); } catch (_) {}
        }
      });

      // Sync mute toggle changes
      document.addEventListener('change', function (ev) {
        if (ev && ev.target && ev.target.id === 'setSfxMuted') {
          setMuted(!!ev.target.checked);
        }
      }, true);

      // UI / Town / Forge / Equip tactile SFX
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!t || t.disabled) return;
        if (t.hasAttribute('data-forge') || /锻造|淬炼|洗练|Forge|Enhance/i.test(t.textContent || '')) {
          playSfx('forge');
        } else if (t.hasAttribute('data-equip') || /穿戴|卸下|Equip/i.test(t.textContent || '')) {
          playSfx('equip');
        } else {
          playSfx('ui_click');
        }
      }, true);

      // Combat event SFX via lightweight MutationObserver
      if (typeof MutationObserver !== 'undefined') {
        var _audObsBusy = false;
        var obs = new MutationObserver(function (mutations) {
          if (_audObsBusy) return;
          _audObsBusy = true;
          try {
          for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            if (m.type === 'attributes' && m.attributeName === 'class' && m.target && m.target.classList) {
              var cl = m.target.classList;
              if (cl.contains('hit-recoil-crit')) playSfx('crit');
              else if (cl.contains('hit-recoil')) playSfx('hit');
              else if (cl.contains('act-dodge')) playSfx('dodge');
            } else if (m.type === 'childList' && m.addedNodes) {
              for (var j = 0; j < m.addedNodes.length; j++) {
                var n = m.addedNodes[j];
                if (!n || n.nodeType !== 1 || !n.classList) continue;
                var isCallout = n.classList.contains('float-callout') || n.classList.contains('callout') || n.classList.contains('dd-callout');
                if (isCallout && n.classList.contains('rx')) playSfx('reaction');
                else if (isCallout && n.classList.contains('heal')) playSfx('heal');
                else if (isCallout && n.classList.contains('stress')) playSfx('stress');
                else if (n.src && /deaths_door/.test(n.src)) playSfx('deaths_door');
              }
            }
          }
          } finally { _audObsBusy = false; }
        });
        obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      }
    } catch (_) {}
  }

  var api = {
    MAX_PEAK_GAIN: MAX_PEAK_GAIN,
    CATEGORY_COOLDOWN_MS: CATEGORY_COOLDOWN_MS,
    MAX_CONCURRENT_VOICES: MAX_CONCURRENT_VOICES,
    SFX_KEYS: Object.keys(SFX_LIBRARY),
    playSfx: playSfx,
    isMuted: isMuted,
    setMuted: setMuted,
    unlockAudio: unlockAudio,
    isGestureUnlocked: function () { return gestureUnlocked; },
    getActiveVoices: function () { return activeVoices; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDAudioSfx = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
