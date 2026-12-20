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
  var VOLUME_STORAGE_KEY = 'overload_dd_sfx_vol_v1';
  var ctx = null;
  var masterBus = null;
  var masterGain = null;
  var cachedVolume = null;
  var lastPlayTs = Object.create(null);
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

  function getVolume() {
    if (cachedVolume !== null) return cachedVolume;
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(VOLUME_STORAGE_KEY);
        if (raw !== null && raw !== '') {
          var n = Number(raw);
          if (Number.isFinite(n)) {
            cachedVolume = Math.max(0, Math.min(1, n));
            return cachedVolume;
          }
        }
      }
    } catch (_) {}
    cachedVolume = 1;
    return cachedVolume;
  }

  function setVolume(vol) {
    var n = Number(vol);
    if (!Number.isFinite(n)) return getVolume();
    cachedVolume = Math.max(0, Math.min(1, Number(n.toFixed(2))));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(VOLUME_STORAGE_KEY, String(cachedVolume));
      }
      if (masterGain && ctx && ctx.state !== 'closed') {
        masterGain.gain.setValueAtTime(MAX_PEAK_GAIN * cachedVolume, ctx.currentTime);
      }
    } catch (_) {}
    return cachedVolume;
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
      masterGain = gain;
      gain.gain.setValueAtTime(MAX_PEAK_GAIN * getVolume(), ctx.currentTime);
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

  var _activeGainScale = 1.0;
  var _activePitchMul = 1.0;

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
      var pMul = _activePitchMul;
      var gScale = _activeGainScale;
      var safeStart = Math.min(12000, Math.max(40, (Number.isFinite(freqStart) ? freqStart : 220) * pMul));
      var safeEnd = Number.isFinite(freqEnd) ? Math.min(12000, Math.max(40, freqEnd * pMul)) : 0;
      var now = ctx.currentTime + safeDelay;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      var safeVol = Math.min(0.42, Math.max(0.01, (Number.isFinite(vol) ? vol : 0.16) * gScale));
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
    hit:             function () { tone(190, 72, 0.11, 'sawtooth', 0.18, 0); tone(110, 52, 0.09, 'triangle', 0.16, 0.01); playImpactNoiseSynth(1.0); },
    crit:            function () { tone(520, 140, 0.18, 'sawtooth', 0.22, 0); tone(880, 440, 0.14, 'square', 0.14, 0.02); tone(95, 42, 0.22, 'triangle', 0.24, 0.03); playImpactNoiseSynth(1.4); },
    hit_heavy:       function () { tone(140, 48, 0.18, 'triangle', 0.24, 0); tone(240, 88, 0.13, 'sawtooth', 0.18, 0.01); playImpactNoiseSynth(1.25); },
    crit_spotlight:  function () { tone(88, 34, 0.36, 'triangle', 0.30, 0); tone(165, 62, 0.24, 'sawtooth', 0.18, 0.01); tone(740, 466, 0.28, 'sine', 0.17, 0.02); playImpactNoiseSynth(1.55); },
    kill_execute:    function () { tone(92, 40, 0.42, 'triangle', 0.28, 0); tone(784, 1174.66, 0.28, 'sine', 0.15, 0.18); playImpactNoiseSynth(1.5); },
    heal:            function () { tone(523.25, 659.25, 0.16, 'sine', 0.14, 0); tone(659.25, 783.99, 0.20, 'sine', 0.14, 0.07); },
    stress:          function () { tone(233.08, 220.0, 0.24, 'sawtooth', 0.13, 0); tone(246.94, 210.0, 0.26, 'triangle', 0.12, 0.02); },
    deaths_door:     function () { tone(78, 52, 0.28, 'sine', 0.26, 0); tone(74, 48, 0.30, 'sine', 0.22, 0.22); },
    boss_phase2:     function () { tone(110, 55, 0.34, 'sawtooth', 0.18, 0); tone(82.41, 41.2, 0.38, 'triangle', 0.20, 0.12); },
    reaction:        function () { tone(392, 784, 0.16, 'triangle', 0.18, 0); tone(587.33, 1174.66, 0.18, 'sine', 0.16, 0.05); },
    dodge:           function () { tone(560, 220, 0.11, 'triangle', 0.13, 0); tone(320, 740, 0.10, 'sine', 0.11, 0.02); playImpactNoiseSynth(0.45); },
    forge:           function () { tone(980, 720, 0.18, 'triangle', 0.18, 0); tone(1480, 1120, 0.14, 'sine', 0.12, 0.03); },
    equip:           function () { tone(340, 480, 0.07, 'triangle', 0.11, 0); },
    ui_click:        function () { tone(620, 480, 0.045, 'sine', 0.07, 0); },
    victory:         function () { tone(523.25, 523.25, 0.14, 'triangle', 0.15, 0); tone(659.25, 659.25, 0.14, 'triangle', 0.15, 0.09); tone(783.99, 1046.5, 0.24, 'triangle', 0.17, 0.18); },
    resonance_burst: function () { tone(440, 880, 0.16, 'triangle', 0.18, 0); tone(659.25, 1318.5, 0.18, 'sine', 0.16, 0.04); tone(880, 1760, 0.20, 'sine', 0.14, 0.09); },
    bounty_complete: function () { tone(587.33, 587.33, 0.13, 'triangle', 0.15, 0); tone(783.99, 783.99, 0.14, 'triangle', 0.16, 0.08); tone(1174.66, 1567.98, 0.26, 'sine', 0.17, 0.16); },
    shield_block:    function () { tone(1180, 840, 0.14, 'triangle', 0.17, 0); tone(185, 92, 0.13, 'sawtooth', 0.16, 0.01); tone(1560, 1240, 0.11, 'sine', 0.10, 0.02); playImpactNoiseSynth(0.75); },
    armor_break:     function () { tone(1280, 260, 0.16, 'sawtooth', 0.20, 0); tone(420, 110, 0.18, 'square', 0.14, 0.03); },
    break_shatter:   function () { tone(1560, 420, 0.15, 'triangle', 0.22, 0); tone(2093, 880, 0.12, 'sine', 0.16, 0.02); tone(160, 52, 0.24, 'sawtooth', 0.24, 0.01); playImpactNoiseSynth(1.25); },
    bleed:           function () { tone(260, 130, 0.14, 'sawtooth', 0.13, 0); },
    blight:          function () { tone(340, 560, 0.10, 'triangle', 0.12, 0); tone(520, 210, 0.14, 'sine', 0.12, 0.06); },
    stun:            function () { tone(920, 660, 0.14, 'sine', 0.14, 0); tone(660, 520, 0.12, 'triangle', 0.11, 0.06); },
    telegraph_warn:  function () { tone(196, 146.83, 0.22, 'sawtooth', 0.15, 0); tone(146.83, 110, 0.24, 'triangle', 0.16, 0.09); },
    virtue_chime:    function () { tone(523.25, 659.25, 0.18, 'sine', 0.16, 0); tone(783.99, 1046.5, 0.24, 'triangle', 0.16, 0.08); },
    affliction_toll: function () { tone(155.56, 116.54, 0.28, 'sawtooth', 0.16, 0); tone(110, 82.41, 0.30, 'triangle', 0.17, 0.10); },
    boss_roar:       function () { tone(130.81, 65.41, 0.32, 'sawtooth', 0.18, 0); tone(98.0, 55.0, 0.34, 'triangle', 0.18, 0.08); },
    rx_triple:       function () { tone(440, 880, 0.14, 'triangle', 0.16, 0); tone(659.25, 1318.5, 0.18, 'sine', 0.17, 0.06); tone(880, 1760, 0.22, 'sine', 0.15, 0.12); },
    virtue:          function () { tone(523.25, 659.25, 0.18, 'sine', 0.16, 0); tone(783.99, 1046.5, 0.24, 'triangle', 0.16, 0.08); },
    deaths_door_save: function () { tone(392.0, 523.25, 0.16, 'triangle', 0.16, 0); tone(659.25, 1046.5, 0.24, 'sine', 0.17, 0.08); },
    relic_drop:      function () { tone(659.25, 880.0, 0.14, 'sine', 0.15, 0); tone(987.77, 1318.5, 0.18, 'triangle', 0.16, 0.07); tone(1318.5, 1760.0, 0.24, 'sine', 0.15, 0.15); },
    camp_rest:       function () { tone(293.66, 329.63, 0.22, 'sine', 0.11, 0); tone(440.0, 392.0, 0.26, 'triangle', 0.10, 0.12); },
    tile_zone_deploy:  function () { tone(165, 220, 0.14, 'triangle', 0.14, 0); tone(330, 495, 0.16, 'sine', 0.12, 0.05); },
    tile_zone_trigger: function () { tone(480, 310, 0.11, 'sawtooth', 0.13, 0); tone(720, 960, 0.12, 'triangle', 0.11, 0.04); },
    bomb_detonate:     function () { tone(140, 38, 0.24, 'sawtooth', 0.22, 0); tone(85, 32, 0.26, 'triangle', 0.20, 0.03); playImpactNoiseSynth(1.35); },
    unit_link_bind:    function () { tone(587.33, 440, 0.12, 'triangle', 0.13, 0); tone(880, 1174.66, 0.16, 'sine', 0.12, 0.05); },
    stance_shift:      function () { tone(310, 620, 0.10, 'sine', 0.12, 0); tone(620, 780, 0.09, 'triangle', 0.10, 0.04); },
    stage2_awaken:     function () { tone(392.0, 523.25, 0.14, 'triangle', 0.16, 0); tone(659.25, 783.99, 0.16, 'sine', 0.16, 0.06); tone(1046.5, 1318.5, 0.26, 'sine', 0.18, 0.12); },
    boss_unique_mech:  function () { tone(98.0, 55.0, 0.30, 'sawtooth', 0.18, 0); tone(220.0, 146.83, 0.24, 'square', 0.12, 0.07); playImpactNoiseSynth(1.1); },
    reaction_thermal:  function () { tone(330, 880, 0.16, 'sawtooth', 0.17, 0); tone(659.25, 1318.5, 0.18, 'triangle', 0.16, 0.04); tone(140, 62, 0.20, 'triangle', 0.18, 0.02); playImpactNoiseSynth(1.15); },
    reaction_arcane:   function () { tone(293.66, 587.33, 0.18, 'sine', 0.16, 0); tone(440.0, 880.0, 0.20, 'triangle', 0.15, 0.05); tone(110.0, 73.42, 0.24, 'sine', 0.18, 0.02); },
    boss_charge_warn:  function () { tone(146.83, 293.66, 0.26, 'sawtooth', 0.20, 0); tone(155.56, 311.13, 0.26, 'square', 0.13, 0.05); tone(73.42, 55.0, 0.32, 'triangle', 0.22, 0.10); },
    lethal_execute:    function () { tone(784.0, 220.0, 0.18, 'sawtooth', 0.22, 0); tone(1046.5, 1567.98, 0.22, 'triangle', 0.16, 0.05); tone(82.41, 41.2, 0.28, 'triangle', 0.24, 0.02); playImpactNoiseSynth(1.5); },
    break_chip:        function () { tone(1280.0, 740.0, 0.08, 'triangle', 0.16, 0); tone(1920.0, 1480.0, 0.06, 'sine', 0.10, 0.02); playImpactNoiseSynth(0.8); },
    set_proc_2:        function () { tone(523.25, 523.25, 0.11, 'triangle', 0.13, 0); tone(783.99, 783.99, 0.16, 'sine', 0.14, 0.05); },
    set_proc_4:        function () { tone(587.33, 587.33, 0.10, 'triangle', 0.13, 0); tone(880.0, 880.0, 0.12, 'sine', 0.14, 0.045); tone(1174.66, 1174.66, 0.18, 'sine', 0.15, 0.09); },
    set_proc_6:        function () { tone(659.25, 659.25, 0.10, 'triangle', 0.14, 0); tone(987.77, 987.77, 0.11, 'sine', 0.14, 0.04); tone(1318.51, 1318.51, 0.14, 'sine', 0.15, 0.08); tone(1975.53, 1975.53, 0.22, 'sine', 0.16, 0.12); }
  };

  function resolveAudioCueForLog(msg) {
    var m = msg ? String(msg) : '';
    if (!m) return null;
    if (/蓄力|预告|Telegraph|意图/i.test(m)) return 'telegraph_warn';
    if (/共鸣爆发|元素反应|Resonance|Reaction/i.test(m)) return 'resonance_burst';
    if (/悬赏完成|Bounty Complete/i.test(m)) return 'bounty_complete';
    if (/破防|BREAK!/i.test(m)) return 'break_shatter';
    if (/破甲|易伤|护盾破碎|Armor Break|Vuln/i.test(m)) return 'armor_break';
    if (/流血|Bleed/i.test(m)) return 'bleed';
    if (/瘟疫|中毒|腐蚀|Blight/i.test(m)) return 'blight';
    if (/眩晕|Stun/i.test(m)) return 'stun';
    if (/格挡|护盾|Guard|Shield|Block/i.test(m)) return 'shield_block';
    if (/心智清明|折磨状态已彻底解除|Affliction Cleared/i.test(m)) return 'virtue_chime';
    if (/持续治疗|持续减压|Regen|Calm \(SoT\)/i.test(m)) return 'heal';
    if (/死门生还|抵抗死亡|Death's Door Resist|Resisted Death/i.test(m)) return 'deaths_door_save';
    if (/神话|圣物|Relic|Mythic Drop|Boss Drop/i.test(m)) return 'relic_drop';
    if (/扎营|营火|Campfire|Respite/i.test(m)) return 'camp_rest';
    return null;
  }


  function playImpactNoiseSynth(intensity) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var now = ctx.currentTime;
      var amp = intensity >= 1.3 ? 1.4 : (intensity || 1.0);
      var dur = amp >= 1.3 ? 0.11 : 0.07;
      var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(amp >= 1.3 ? 1150 : 780, now);
      flt.Q.setValueAtTime(1.1, now);
      var g = ctx.createGain();
      var peak = Math.min(0.28, 0.14 * amp * getVolume());
      g.gain.setValueAtTime(Math.max(0.002, peak), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(bus);
      src.start(now); src.stop(now + dur);
      return true;
    } catch (_) {
      return false;
    }
  }

  var SFX_ALIASES = {
    buff: 'virtue_chime',
    virtue: 'virtue_chime',
    telegraph: 'telegraph_warn',
    sig_burst: 'stage2_awaken',
    block: 'shield_block',
    kill: 'crit',
    charge: 'resonance_burst',
    reaction_triple: 'rx_triple',
    reaction_dual: 'reaction',
    mythic_drop: 'relic_drop',
    loot_epic: 'relic_drop',
    affliction: 'affliction_toll',
    stress_heal: 'camp_rest'
  };
  function resolveSfxKey(name) {
    if (typeof name !== 'string' || !name) return '';
    if (Object.prototype.hasOwnProperty.call(SFX_LIBRARY, name)) return name;
    if (SFX_ALIASES[name]) return SFX_ALIASES[name];
    if (name.indexOf('boss_unique_') === 0) return 'boss_unique_mech';
    if (name.indexOf('stage2_') === 0) return 'stage2_awaken';
    if (name.indexOf('zone_') === 0 || name.indexOf('tile_') === 0) return 'tile_zone_trigger';
    if (name.indexOf('stance_') === 0) return 'stance_shift';
    if (name.indexOf('link_') === 0) return 'unit_link_bind';
    if (name.indexOf('bomb_') === 0) return 'bomb_detonate';
    return name;
  }
  function playSfx(name, opts) {
    name = resolveSfxKey(name);
    if (isMuted()) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    var key = (typeof name === 'string') ? name : '';
    if (!key || !Object.prototype.hasOwnProperty.call(SFX_LIBRARY, key)) return false;
    var fn = SFX_LIBRARY[key];
    if (typeof fn !== 'function') return false;
    var nowMs = Date.now();
    // Gate 6: Per-category cooldown throttling (>= 60ms) to prevent stacking buzz
    if (lastPlayTs[name] && (nowMs - lastPlayTs[name]) < CATEGORY_COOLDOWN_MS) return false;
    if (activeVoices >= MAX_CONCURRENT_VOICES) return false;
    lastPlayTs[name] = nowMs;
    var prevGain = _activeGainScale;
    var prevPitch = _activePitchMul;
    if (opts && typeof opts === 'object') {
      if (Number.isFinite(opts.gainScale)) _activeGainScale = Math.min(1.35, Math.max(0.25, opts.gainScale));
      if (Number.isFinite(opts.pitchMul)) _activePitchMul = Math.min(1.55, Math.max(0.65, opts.pitchMul));
    }
    try {
      fn();
      return true;
    } catch (_) {
      return false;
    } finally {
      _activeGainScale = prevGain;
      _activePitchMul = prevPitch;
    }
  }

  function init() {
    if (global.__ddAudioSfxInit) return;
    global.__ddAudioSfxInit = true;
    if (!hasDoc) return;
    try {
      // Gate 6: First-user-gesture AudioContext.resume() unlock for iOS/Safari
      var unlockOpts = { once: true, capture: true, passive: true };
      var _onGestureUnlock = function () {
        unlockAudio();
        if (global.DDEvents && typeof global.DDEvents.emit === 'function') {
          global.DDEvents.emit('audio:unlock', {});
          global.DDEvents.emit('audio:status', { onResult: function (st) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).audioStatus = st; } });
        }
      };
      document.addEventListener('pointerdown', _onGestureUnlock, unlockOpts);
      document.addEventListener('touchstart', _onGestureUnlock, unlockOpts);
      document.addEventListener('keydown', _onGestureUnlock, unlockOpts);
      document.addEventListener('click', _onGestureUnlock, unlockOpts);
      var _pauseBgAudio = function () {
        if (ctx && ctx.state === 'running' && typeof ctx.suspend === 'function') {
          try { ctx.suspend().catch(function () {}); } catch (_) {}
        }
      };
      var _resumeBgAudio = function () {
        if (!document.hidden && !isMuted() && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted') && typeof ctx.resume === 'function') {
          try { ctx.resume().catch(function () {}); } catch (_) {}
        }
      };
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) _pauseBgAudio(); else _resumeBgAudio();
      });
      if (global && typeof global.addEventListener === 'function') {
        global.addEventListener('blur', _pauseBgAudio);
        global.addEventListener('focus', _resumeBgAudio);
      }

      // Sync mute & volume toggle changes
      document.addEventListener('change', function (ev) {
        if (ev && ev.target && ev.target.id === 'setSfxMuted') {
          setMuted(!!ev.target.checked);
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('audio:status', { onResult: function (st) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).audioStatus = st; } });
        } else if (ev && ev.target && ev.target.id === 'setSfxVolume') {
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('audio:set_volume', { volume: Number(ev.target.value) });
        }
      }, true);

      // UI / Town / Forge / Equip tactile SFX
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!t || t.disabled) return;
        if (t.hasAttribute('data-forge') || /锻造|淬炼|洗练|重铸|强化|Forge|Enhance|Reforge/i.test(t.textContent || '')) {
          playSfx('forge');
        } else if (t.hasAttribute('data-equip') || /穿戴|卸下|Equip|Unequip/i.test(t.textContent || '')) {
          playSfx('equip');
        } else {
          playSfx('ui_click');
        }
      }, true);

      // Combat event SFX via explicit DDEvents bus (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:hit', function (ev) {
          if (ev && (ev.isCrit || ev.isUlt || ev.isBossSkill)) playSfx('crit_spotlight');
          else if (ev && ev.blocked) playSfx('shield_block', { gainScale: 0.90 });
          else if (ev && ev.isHeavy) playSfx('hit_heavy');
          else playSfx('hit');
        });
        global.DDEvents.on('combat:kill', function () { playSfx('kill_execute'); });
        global.DDEvents.on('combat:dodge', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:reaction', function (ev) {
          if (ev && ev.tier === 'triple') { playSfx('rx_triple'); return; }
          var reqStr = (ev && Array.isArray(ev.req)) ? ev.req.join(',') : String((ev && ev.name) || '');
          if (/burn|fire|frost|ice|shock|lightning|熔|超载|超导|感电|蒸|冻结/i.test(reqStr)) {
            playSfx('reaction_thermal');
          } else if (/shadow|void|holy|blight|bleed|blood|暗|圣|蚀|毒|血/i.test(reqStr)) {
            playSfx('reaction_arcane');
          } else {
            var _sel = selectCombatAudioCue('reaction_dual', ev);
            playSfx(_sel.cueKey);
          }
        });
        global.DDEvents.on('combat:boss_charge_warn', function () { playSfx('boss_charge_warn'); });
        global.DDEvents.on('combat:break_chip', function (ev) {
          if (ev && ev.broken) playSfx('break_shatter', { gainScale: 1.05 });
          else playSfx('break_chip', { gainScale: 0.90 });
        });
        global.DDEvents.on('combat:set_proc', function (ev) {
          var tier = Number((ev && (ev.tier || ev.pieceCount || ev.pieces)) || 2);
          if (tier >= 6) playSfx('set_proc_6', { gainScale: 0.92 });
          else if (tier >= 4) playSfx('set_proc_4', { gainScale: 0.85 });
          else playSfx('set_proc_2', { gainScale: 0.78 });
        });
        global.DDEvents.on('combat:lethal_kill', function () { playSfx('lethal_execute'); });
        global.DDEvents.on('combat:reaction:triple', function (ev) {
          var _sel = selectCombatAudioCue('reaction_triple', ev);
          playSfx(_sel.cueKey);
        });
        global.DDEvents.on('combat:mythic_drop', function (ev) { playSfx(selectCombatAudioCue('mythic_drop', ev).cueKey); });
        global.DDEvents.on('combat:defeat', function () { playSfx(Object.prototype.hasOwnProperty.call(SFX_LIBRARY, 'defeat') ? 'defeat' : 'affliction_toll'); });
        global.DDEvents.on('combat:hot_tick', function (ev) { playSfx(selectCombatAudioCue('hot_tick', ev).cueKey); });
        global.DDEvents.on('combat:sot_tick', function (ev) { playSfx(selectCombatAudioCue('sot_tick', ev).cueKey); });
        global.DDEvents.on('combat:deaths_door_save', function () { playSfx('deaths_door_save'); });
        global.DDEvents.on('combat:heal', function () { playSfx('heal'); });
        global.DDEvents.on('combat:crit_heal', function () { playSfx('virtue_chime', { gainScale: 0.95, pitchMul: 1.08 }); });
        global.DDEvents.on('combat:stress', function () { playSfx('stress'); });
        global.DDEvents.on('combat:deaths_door', function () { playSfx('deaths_door'); });
        global.DDEvents.on('combat:boss_phase2', function () { playSfx('boss_phase2'); });
        global.DDEvents.on('combat:support', function (ev) { playSfx(ev && ev.isBuff ? 'shield_block' : 'heal'); });
        global.DDEvents.on('combat:resolve', function (ev) { playSfx(ev && ev.isVirtue ? 'virtue_chime' : 'affliction_toll'); });
        global.DDEvents.on('combat:victory', function () { playSfx('victory'); });
        global.DDEvents.on('combat:boss_telegraph_broken', function () { playSfx('rx_triple', { gainScale: 1.05 }); });
        global.DDEvents.on('combat:unit_displaced', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:virtue_rally', function () { playSfx('virtue_chime'); });
        global.DDEvents.on('combat:encounter_surprise', function (ev) { playSfx(ev && ev.ambushed ? 'affliction_toll' : 'virtue_chime'); });
        global.DDEvents.on('combat:trinket_proc', function () { playSfx('virtue_chime', { gainScale: 0.72 }); });
    global.DDEvents.on('combat:bomb_detonated', function () { playSfx('bomb_detonate'); });
    global.DDEvents.on('combat:boss_unique_mech', function () { playSfx('boss_unique_mech'); });
    global.DDEvents.on('combat:stage2_awaken', function () { playSfx('stage2_awaken'); });
    global.DDEvents.on('combat:tile_zone_triggered', function () { playSfx('tile_zone_trigger'); });
    global.DDEvents.on('combat:stance_changed', function () { playSfx('unit_link_bind', { gainScale: 0.88 }); });
        global.DDEvents.on('log:add', function (ev) {
          var cue = resolveAudioCueForLog(ev && ev.msg);
          if (cue) playSfx(cue);
        });
      }
    } catch (_) {}
  }


  var HERO_SIG_AUDIO_CUES = Object.freeze({
    ds_whale:         { cueKey: 'shield_block',    burstKey: 'heal',            pitchMul: 0.78, label: '蓄潮共鸣' },
    gpt_dragon:       { cueKey: 'crit',            burstKey: 'boss_roar',       pitchMul: 1.12, label: '过热爆燃' },
    claude_flame:     { cueKey: 'virtue',          burstKey: 'rx_triple',       pitchMul: 1.24, label: '圣焰钟鸣' },
    gemini_cat:       { cueKey: 'rx_triple',       burstKey: 'reaction',        pitchMul: 1.32, label: '昼夜星闪' },
    grok_vamp:        { cueKey: 'bleed',           burstKey: 'crit',            pitchMul: 0.92, label: '血杯沸腾' },
    qwen_summon:      { cueKey: 'reaction',        burstKey: 'resonance_burst', pitchMul: 1.18, label: '蜂哨生态' },
    llama_alpaca:     { cueKey: 'stress',          burstKey: 'virtue_chime',    pitchMul: 0.96, label: '咒契代价' },
    minimax_conch:    { cueKey: 'camp_rest',       burstKey: 'heal',            pitchMul: 1.14, label: '双拍变奏' },
    kimi_moon:        { cueKey: 'bounty_complete', burstKey: 'crit',            pitchMul: 1.22, label: '赏金锁定' },
    glm_fox:          { cueKey: 'dodge',           burstKey: 'relic_drop',      pitchMul: 1.16, label: '九尾狐火' },
    mistral_baguette: { cueKey: 'equip',           burstKey: 'crit',            pitchMul: 1.26, label: '剑舞连拍' },
    mimo_jester:      { cueKey: 'virtue',          burstKey: 'resonance_burst', pitchMul: 1.28, label: '谢幕安可' }
  });

  var SIG_BURST_KINDS = Object.freeze({ burst: 1, discharge: 1, detonate: 1, snipe: 1, steal: 1, execute: 1, pierce: 1, finale: 1, peak: 1, infuse: 1, release: 1, crescendo: 1, ignite: 1, save: 1 });

  function selectHeroSignatureAudioCue(heroId, kind) {
    var entry = (typeof heroId === 'string' && Object.prototype.hasOwnProperty.call(HERO_SIG_AUDIO_CUES, heroId))
      ? HERO_SIG_AUDIO_CUES[heroId] : null;
    if (!entry) return { heroId: String(heroId || ''), cueKey: 'buff', pitchMul: 1.0, ok: false };
    var want = (typeof kind === 'string' && Object.prototype.hasOwnProperty.call(SIG_BURST_KINDS, kind)) ? entry.burstKey : entry.cueKey;
    var resolved = resolveSfxKey(want);
    var chosen = Object.prototype.hasOwnProperty.call(SFX_LIBRARY, resolved) ? resolved : 'virtue_chime';
    return { heroId: heroId, cueKey: chosen, pitchMul: entry.pitchMul, label: entry.label, ok: true };
  }

  var COMBAT_EVENT_CUE_MAP = {
    boss_phase2: ['boss_phase2', 'boss_roar', 'crit', 'hit'],
    hit_heavy: ['hit_heavy', 'hit'],
    crit_spotlight: ['crit_spotlight', 'crit', 'hit'],
    kill_execute: ['kill_execute', 'crit_spotlight', 'crit', 'hit'],
    deaths_door_save: ['deaths_door_save', 'virtue', 'heal', 'buff'],
    reaction_triple: ['rx_triple', 'reaction_triple', 'reaction', 'crit'],
    reaction_dual: ['rx_dual', 'reaction_dual', 'reaction', 'hit'],
    crit_kill: ['crit', 'kill', 'hit'],
    virtue: ['virtue_chime', 'virtue', 'buff', 'heal'],
    affliction: ['affliction_toll', 'affliction', 'stress', 'debuff'],
    mythic_drop: ['mythic_drop', 'loot_epic', 'loot', 'victory'],
    hot_tick: ['hot_tick', 'heal', 'buff'],
    sot_tick: ['sot_tick', 'stress_heal', 'heal'],
    guard_block: ['shield_block', 'guard', 'block', 'shield', 'buff']
  };

  function selectCombatAudioCue(eventType, ctx) {
    var ev = (typeof eventType === 'string' && Object.prototype.hasOwnProperty.call(COMBAT_EVENT_CUE_MAP, eventType))
      ? eventType : '';
    var cands = ev ? COMBAT_EVENT_CUE_MAP[ev] : ['hit'];
    var chosen = null;
    for (var i = 0; i < cands.length; i++) {
      if (Object.prototype.hasOwnProperty.call(SFX_LIBRARY, cands[i])) {
        chosen = cands[i];
        break;
      }
    }
    if (!chosen) {
      var allKeys = Object.keys(SFX_LIBRARY);
      chosen = allKeys.length ? allKeys[0] : 'hit';
    }
    var intensity = (ctx && ctx.isBoss) ? 1.0 : ((ctx && ctx.isCrit) ? 0.92 : 0.8);
    return { eventType: ev || 'generic', cueKey: chosen, gainScale: Math.min(1.0, Math.max(0.2, intensity)) };
  }

  var api = {
    MAX_PEAK_GAIN: MAX_PEAK_GAIN,
    CATEGORY_COOLDOWN_MS: CATEGORY_COOLDOWN_MS,
    MAX_CONCURRENT_VOICES: MAX_CONCURRENT_VOICES,
    SFX_KEYS: Object.keys(SFX_LIBRARY),
    playSfx: playSfx,
    resolveSfxKey: resolveSfxKey,
    play: playSfx,
    resolveAudioCueForLog: resolveAudioCueForLog,
    isMuted: isMuted,
    setMuted: setMuted,
    getVolume: getVolume,
    setVolume: setVolume,
    unlockAudio: unlockAudio,
    isGestureUnlocked: function () { return gestureUnlocked; },
    getActiveVoices: function () { return activeVoices; },
    getAudioDiagnostics: function () {
      return {
        muted: isMuted(),
        volume: getVolume(),
        cueCount: Object.keys(SFX_LIBRARY).length,
        activeVoices: activeVoices,
        maxVoices: MAX_CONCURRENT_VOICES,
        peakGainCap: MAX_PEAK_GAIN,
        cooldownMs: CATEGORY_COOLDOWN_MS,
        gestureUnlocked: gestureUnlocked
      };
    },
    selectCombatAudioCue: selectCombatAudioCue,
    HERO_SIG_AUDIO_CUES: HERO_SIG_AUDIO_CUES,
    selectHeroSignatureAudioCue: selectHeroSignatureAudioCue
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) { global.DDAudioSfx = api; global.DDAudioSFX = api; }
  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('audio:set_volume', function (ev) {
      try { api.setVolume(ev && ev.volume); } catch (_e) {}
    });
    global.DDEvents.on('audio:unlock', function () {
      try {
        if (!api.isGestureUnlocked()) api.unlockAudio();
      } catch (_e) {}
    });
    global.DDEvents.on('combat:sig_mechanic', function (ev) {
      try {
        if (!ev || !ev.heroId) return;
        var cue = selectHeroSignatureAudioCue(ev.heroId, ev.kind);
        if (cue && cue.ok) playSfx(cue.cueKey, { gainScale: (ev.kind && Object.prototype.hasOwnProperty.call(SIG_BURST_KINDS, ev.kind)) ? 0.92 : 0.72, pitchMul: cue.pitchMul });
      } catch (_e) {}
    });
    global.DDEvents.on('audio:status', function (ev) {
      try {
        var statusObj = { unlocked: api.isGestureUnlocked(), voices: api.getActiveVoices() };
        if (ev && typeof ev.onResult === 'function') ev.onResult(statusObj);
      } catch (err) {
        if (typeof console !== 'undefined' && console && console.error) console.error('[DDAudioSfx] audio:status failed:', err);
      }
    });
  }

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
