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
          if (parsed && typeof parsed === 'object' && !parsed._integrity) {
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
    if (ctx && ctx.state === 'closed') {
      ctx = null;
      masterBus = null;
    }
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
      var safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
      var safeDur = Math.max(0.025, Number.isFinite(dur) ? dur : 0.08);
      var safeStart = Math.max(40, Number.isFinite(freqStart) ? freqStart : 220);
      var safeEnd = Number.isFinite(freqEnd) ? Math.max(40, freqEnd) : 0;
      var now = ctx.currentTime + safeDelay;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      var safeVol = Math.min(0.42, Math.max(0.01, Number.isFinite(vol) ? vol : 0.16));
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(safeStart, now);
      if (safeEnd && safeEnd !== safeStart) {
        osc.frequency.exponentialRampToValueAtTime(safeEnd, now + safeDur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(safeVol, now + Math.min(0.01, safeDur * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);
      osc.connect(g);
      g.connect(bus);
      if ('onended' in osc) osc.onended = releaseVoice;
      setTimeout(releaseVoice, Math.ceil((safeDelay + safeDur + 0.06) * 1000));
      osc.start(now);
      osc.stop(now + safeDur + 0.02);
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
    bounty_complete: function () { tone(587.33, 587.33, 0.13, 'triangle', 0.15, 0); tone(783.99, 783.99, 0.14, 'triangle', 0.16, 0.08); tone(1174.66, 1567.98, 0.26, 'sine', 0.17, 0.16); },
    shield_block:    function () { tone(640, 960, 0.10, 'triangle', 0.15, 0); tone(320, 240, 0.12, 'sine', 0.14, 0.02); },
    armor_break:     function () { tone(1280, 260, 0.16, 'sawtooth', 0.20, 0); tone(420, 110, 0.18, 'square', 0.14, 0.03); },
    bleed:           function () { tone(260, 130, 0.14, 'sawtooth', 0.13, 0); },
    blight:          function () { tone(340, 560, 0.10, 'triangle', 0.12, 0); tone(520, 210, 0.14, 'sine', 0.12, 0.06); },
    stun:            function () { tone(920, 660, 0.14, 'sine', 0.14, 0); tone(660, 520, 0.12, 'triangle', 0.11, 0.06); },
    telegraph_warn:  function () { tone(196, 146.83, 0.22, 'sawtooth', 0.15, 0); tone(146.83, 110, 0.24, 'triangle', 0.16, 0.09); },
    virtue_chime:    function () { tone(523.25, 659.25, 0.18, 'sine', 0.16, 0); tone(783.99, 1046.5, 0.24, 'triangle', 0.16, 0.08); },
    affliction_toll: function () { tone(155.56, 116.54, 0.28, 'sawtooth', 0.16, 0); tone(110, 82.41, 0.30, 'triangle', 0.17, 0.10); }
  };

  function resolveAudioCueForLog(msg) {
    var m = msg ? String(msg) : '';
    if (!m) return null;
    if (/蓄力|预告|Telegraph|意图/i.test(m)) return 'telegraph_warn';
    if (/共鸣爆发|元素反应|Resonance|Reaction/i.test(m)) return 'resonance_burst';
    if (/悬赏完成|Bounty Complete/i.test(m)) return 'bounty_complete';
    if (/破甲|易伤|护盾破碎|Armor Break|Vuln/i.test(m)) return 'armor_break';
    if (/流血|Bleed/i.test(m)) return 'bleed';
    if (/瘟疫|中毒|腐蚀|Blight/i.test(m)) return 'blight';
    if (/眩晕|Stun/i.test(m)) return 'stun';
    if (/格挡|护盾|Guard|Shield|Block/i.test(m)) return 'shield_block';
    if (/心智清明|折磨状态已彻底解除|Affliction Cleared/i.test(m)) return 'virtue_chime';
    if (/持续治疗|持续减压|Regen|Calm \(SoT\)/i.test(m)) return 'heal';
    return null;
  }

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

      // Combat event SFX via explicit DDEvents bus (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:hit', function (ev) { playSfx(ev && ev.isCrit ? 'crit' : 'hit'); });
        global.DDEvents.on('combat:dodge', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:reaction', function () { playSfx('reaction'); });
        global.DDEvents.on('combat:heal', function () { playSfx('heal'); });
        global.DDEvents.on('combat:stress', function () { playSfx('stress'); });
        global.DDEvents.on('combat:deaths_door', function () { playSfx('deaths_door'); });
        global.DDEvents.on('combat:boss_phase2', function () { playSfx('boss_phase2'); });
        global.DDEvents.on('combat:support', function (ev) { playSfx(ev && ev.isBuff ? 'shield_block' : 'heal'); });
        global.DDEvents.on('combat:resolve', function (ev) { playSfx(ev && ev.isVirtue ? 'virtue_chime' : 'affliction_toll'); });
        global.DDEvents.on('combat:victory', function () { playSfx('victory'); });
        global.DDEvents.on('log:add', function (ev) {
          var cue = resolveAudioCueForLog(ev && ev.msg);
          if (cue) playSfx(cue);
        });
      }
    } catch (_) {}
  }

  var api = {
    MAX_PEAK_GAIN: MAX_PEAK_GAIN,
    CATEGORY_COOLDOWN_MS: CATEGORY_COOLDOWN_MS,
    MAX_CONCURRENT_VOICES: MAX_CONCURRENT_VOICES,
    SFX_KEYS: Object.keys(SFX_LIBRARY),
    playSfx: playSfx,
    resolveAudioCueForLog: resolveAudioCueForLog,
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
