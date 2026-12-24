/* Overload Chibi-Dungeon — M6 Hybrid Foley + 3-Layer Physical SFX & Dynamic Dual-Track Gothic BGM Engine
 * Acoustic architecture:
 * - Hybrid Real-Sample Foley Engine: 18 physically modeled MP3 samples (assets/dd_audio/*.mp3, iOS Safari compatible)
 *   lazy-loaded & decoded into AudioBuffer cache on first user gesture; plays with +/-6% playbackRate jitter
 *   into dry/wet stone-crypt reverb bus, with 0-error instant fallback to 3-layer physical synthesis.
 * - Procedural stereo stone-crypt ConvolverNode reverb bus (12–35ms early reflections + damped 0.85s dark tail)
 *   with dry/wet routing (22%–35% wet for combat/dungeon/altars/bells; 100% dry for ui_click).
 * - Warm WaveShaperNode soft-clip saturation -> DynamicsCompressorNode -> masterGain (MAX_PEAK_GAIN = 0.82 <= 0.85).
 * - Anti-fatigue humanization (+/-6%–9% pitch & filter cutoff jitter) & MAX_CONCURRENT_VOICES = 10.
 * - Dynamic Dual-Track Gothic Orchestral BGM (bgm_explore.mp3 <-> bgm_combat.mp3, default gain 0.28):
 *   1.2s equal-power crossfade into combat, 1.5s crossfade back to explore/town, visibilitychange auto-pause,
 *   full mute & volume sync with localStorage.
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_AUDIO_SFX_LOADED__) return;
  if (hasWindow) window.__DD_AUDIO_SFX_LOADED__ = true;

  var MAX_PEAK_GAIN = 0.82;          // Strictly <= 0.85 anti-clip invariant
  var CATEGORY_COOLDOWN_MS = 65;     // Strictly >= 60ms per-category anti-spam guard
  var MAX_CONCURRENT_VOICES = 4;     // Strictly <= 4 Gate 6 anti-clipping concurrent voice cap
  var DEFAULT_BGM_GAIN = 0.24;       // Restrained atmospheric level so BGM never masks SFX
  var DEFAULT_SFX_VOL = 0.72;        // Clean balanced default SFX level
  var DEFAULT_BGM_VOL = 0.85;        // Gentle default BGM multiplier (~0.20 effective)
  var MUTE_FALLBACK_KEY = 'overload_dd_sfx_muted_v1';
  var MASTER_VOLUME_STORAGE_KEY = 'overload_dd_master_vol_v1';
  var VOLUME_STORAGE_KEY = 'overload_dd_sfx_vol_v1';
  var BGM_VOLUME_STORAGE_KEY = 'overload_dd_bgm_vol_v1';
  // Measured RMS normalization multipliers (target ~ -15.5 dB RMS across all 18 MP3 samples)
  var SAMPLE_GAIN_NORM = Object.freeze({
    hit_light: 1.36,
    break_shield: 1.36,
    block: 1.32,
    crit: 1.26,
    hit_heavy: 1.24,
    trap_snap: 1.15,
    lightning_cast: 1.12,
    chest_coin: 1.04,
    torch_ignite: 1.02,
    hurt: 1.00,
    ice_cast: 0.96,
    fire_cast: 0.92,
    buff: 0.86,
    victory_horn: 0.80,
    death_door: 0.80,
    curse_cast: 0.78,
    heal: 0.78,
    door_open: 0.76
  });
  var BGM_TRACK_NORM = Object.freeze({ explore: 1.0, combat: 0.82 });
  var SAMPLE_BASE_PATH = 'assets/dd_audio/';

  var ctx = null;
  var masterBus = null;              // Dry entry point (WaveShaper -> Compressor -> masterGain, or Compressor/masterGain in mock)
  var masterGain = null;
  var softClipNode = null;
  var convolverNode = null;
  var wetBus = null;                 // Wet send entry point -> ConvolverNode -> dark LPF -> masterBus
  var reverbEnabled = false;
  var softClipEnabled = false;

  var cachedMasterVolume = null;
  var cachedVolume = null;
  var cachedBgmVolume = null;
  var lastPlayTs = Object.create(null);
  var activeVoices = 0;
  var gestureUnlocked = false;

  // 18 physically-modeled foley MP3 samples (all iOS Safari / Chrome / Firefox compatible)
  var FOLEY_SAMPLES = [
    'hit_light', 'hit_heavy', 'crit', 'break_shield', 'block', 'hurt',
    'death_door', 'fire_cast', 'ice_cast', 'lightning_cast', 'curse_cast',
    'heal', 'buff', 'door_open', 'chest_coin', 'trap_snap', 'torch_ignite', 'victory_horn'
  ];

  // Map ALL combat, exploration & UI cues -> 18 foley MP3 samples (0 createOscillator in production)
  var CUE_SAMPLE_MAP = {
    ui_click: 'hit_light',
    hit: 'hit_light',
    hit_light: 'hit_light',
    break_chip: 'hit_light',
    dodge: 'hit_light',
    equip: 'hit_light',
    stance_shift: 'hit_light',

    hit_heavy: 'hit_heavy',
    kill_execute: 'hit_heavy',
    lethal_execute: 'hit_heavy',
    forge: 'hit_heavy',
    bomb_detonate: 'hit_heavy',

    crit: 'crit',
    crit_spotlight: 'crit',

    break_shatter: 'break_shield',
    armor_break: 'break_shield',

    shield_block: 'block',

    hurt: 'hurt',
    bleed: 'hurt',
    stun: 'hurt',

    deaths_door: 'death_door',
    boss_phase2: 'death_door',
    boss_roar: 'death_door',
    boss_unique_mech: 'death_door',
    affliction_toll: 'death_door',

    fire_cast: 'fire_cast',
    reaction_thermal: 'fire_cast',
    boss_charge_warn: 'fire_cast',

    ice_cast: 'ice_cast',
    tile_zone_deploy: 'ice_cast',
    tile_zone_trigger: 'ice_cast',

    lightning_cast: 'lightning_cast',
    reaction: 'lightning_cast',
    rx_triple: 'lightning_cast',
    resonance_burst: 'lightning_cast',
    stage2_awaken: 'lightning_cast',

    curse_cast: 'curse_cast',
    reaction_arcane: 'curse_cast',
    stress: 'curse_cast',
    blight: 'curse_cast',
    telegraph_warn: 'curse_cast',
    unit_link_bind: 'curse_cast',

    heal: 'heal',
    camp_rest: 'heal',

    virtue_chime: 'buff',
    virtue: 'buff',
    deaths_door_save: 'buff',
    set_proc_2: 'buff',
    set_proc_4: 'buff',
    set_proc_6: 'buff',

    door_open: 'door_open',
    chest_coin: 'chest_coin',
    relic_drop: 'chest_coin',
    bounty_complete: 'chest_coin',
    trap_snap: 'trap_snap',
    torch_ignite: 'torch_ignite',
    victory: 'victory_horn'
  };

  // Hybrid real-sample AudioBuffer cache (sampleId -> AudioBuffer) + early raw ArrayBuffer prefetch
  var sampleCache = Object.create(null);
  var sampleRawCache = Object.create(null);
  var sampleFailed = Object.create(null);
  var sampleInflight = Object.create(null);

  // Gentle network queue: cap concurrent audio fetches at 2 so mobile Safari / dev servers
  // never get hit by a 20-request connection storm on first gesture (avoids Failed to fetch).
  var _audioNetActive = 0;
  var _audioNetQueue = [];
  var AUDIO_NET_MAX_CONCURRENCY = 2;
  function _drainAudioNetQueue() {
    while (_audioNetActive < AUDIO_NET_MAX_CONCURRENCY && _audioNetQueue.length) {
      var job = _audioNetQueue.shift();
      job();
    }
  }
  function _limitedFetch(url) {
    return new Promise(function (resolve, reject) {
      _audioNetQueue.push(function () {
        _audioNetActive += 1;
        var done = function () { _audioNetActive = Math.max(0, _audioNetActive - 1); _drainAudioNetQueue(); };
        var p;
        try { p = fetch(url); } catch (err) { done(); reject(err); return; }
        p.then(function (resp) { done(); resolve(resp); }, function (err) { done(); reject(err); });
      });
      _drainAudioNetQueue();
    });
  }

  // Dynamic dual-track Gothic BGM state (explore <-> combat)
  var bgmMasterGain = null;
  var bgmBuffers = { explore: null, combat: null };
  var bgmLoading = { explore: null, combat: null };
  var bgmFailed = { explore: false, combat: false };
  var bgmActive = { explore: null, combat: null }; // { source, gain }
  var bgmMode = 'explore';
  var bgmStarted = false;

  function isFileProtocol() {
    try {
      return typeof location !== 'undefined' && location && location.protocol === 'file:';
    } catch (_) {
      return false;
    }
  }

  function isMuted() {
    try {
      if (hasDoc) {
        var el = document.getElementById('setSfxMuted');
        if (el && typeof el.checked === 'boolean') return el.checked;
      }
      if (typeof localStorage !== 'undefined') {
        var fb = localStorage.getItem(MUTE_FALLBACK_KEY);
        if (fb === '1' || fb === '0') return fb === '1';
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.settings && typeof parsed.settings.sfxMuted === 'boolean') {
            return parsed.settings.sfxMuted;
          }
        }
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function syncQuickMuteButtons() {
    if (!hasDoc) return;
    try {
      var muted = isMuted();
      var isEn = (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__)
        ? /^en/i.test(global.__DD_LANG__)
        : ((document.documentElement && /^en/i.test(document.documentElement.lang || '')) ||
           (global && global.G && /^en/i.test(String(global.G.lang || ''))));
      var icon = muted ? (isEn ? 'MUTE' : '静音') : (isEn ? 'SFX' : '音效');
      var tip = muted
        ? (isEn ? 'Unmute Audio (SFX & BGM) [M]' : '恢复音效与原声音乐 (M)')
        : (isEn ? 'Mute Audio (SFX & BGM) [M]' : '一键静音音效与原声音乐 (M)');
      var ids = ['btnQuickMuteHamlet', 'btnQuickMuteStage'];
      for (var i = 0; i < ids.length; i++) {
        var b = document.getElementById(ids[i]);
        if (!b) continue;
        b.textContent = icon;
        b.title = tip;
        b.setAttribute('aria-label', tip);
        b.setAttribute('aria-pressed', muted ? 'true' : 'false');
        if (b.classList) b.classList.toggle('is-muted', muted);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function syncBusGains() {
    if (!ctx || ctx.state === 'closed') return;
    var now = ctx.currentTime;
    var muted = isMuted();
    try {
      var mVol = getMasterVolume();
      if (masterGain && masterGain.gain) {
        var targetSfx = muted ? 0 : (MAX_PEAK_GAIN * getVolume() * mVol);
        if (typeof masterGain.gain.setTargetAtTime === 'function') {
          masterGain.gain.setTargetAtTime(targetSfx, now, 0.03);
        } else {
          masterGain.gain.setValueAtTime(targetSfx, now);
        }
      }
      if (bgmMasterGain && bgmMasterGain.gain) {
        var modeNorm = BGM_TRACK_NORM[bgmMode] || 1.0;
        var targetBgm = muted ? 0 : (DEFAULT_BGM_GAIN * getBgmVolume() * mVol * modeNorm);
        if (typeof bgmMasterGain.gain.setTargetAtTime === 'function') {
          bgmMasterGain.gain.setTargetAtTime(targetBgm, now, 0.06);
        } else {
          bgmMasterGain.gain.setValueAtTime(targetBgm, now);
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function setMuted(flag) {
    var muted = !!flag;
    try {
      if (hasDoc) {
        var el = document.getElementById('setSfxMuted');
        if (el && typeof el.checked === 'boolean') el.checked = muted;
      }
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
      syncBusGains();
      syncQuickMuteButtons();
      if (global.DDEvents && typeof global.DDEvents.emit === 'function') {
        global.DDEvents.emit('audio:mute_changed', { muted: muted });
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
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
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    cachedVolume = DEFAULT_SFX_VOL;
    return cachedVolume;
  }

  function getMasterVolume() {
    if (cachedMasterVolume !== null) return cachedMasterVolume;
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(MASTER_VOLUME_STORAGE_KEY);
        if (raw !== null && raw !== '') {
          var n = Number(raw);
          if (Number.isFinite(n)) {
            cachedMasterVolume = Math.max(0, Math.min(1, n));
            return cachedMasterVolume;
          }
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    cachedMasterVolume = 1.0;
    return cachedMasterVolume;
  }

  function setMasterVolume(vol) {
    var n = Number(vol);
    if (!Number.isFinite(n)) return getMasterVolume();
    cachedMasterVolume = Math.max(0, Math.min(1, Number(n.toFixed(2))));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MASTER_VOLUME_STORAGE_KEY, String(cachedMasterVolume));
      }
      syncBusGains();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return cachedMasterVolume;
  }

  function setVolume(vol) {
    var n = Number(vol);
    if (!Number.isFinite(n)) return getVolume();
    cachedVolume = Math.max(0, Math.min(1, Number(n.toFixed(2))));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(VOLUME_STORAGE_KEY, String(cachedVolume));
      }
      syncBusGains();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return cachedVolume;
  }

  function getBgmVolume() {
    if (cachedBgmVolume !== null) return cachedBgmVolume;
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(BGM_VOLUME_STORAGE_KEY);
        if (raw !== null && raw !== '') {
          var n = Number(raw);
          if (Number.isFinite(n)) {
            cachedBgmVolume = Math.max(0, Math.min(1, n));
            return cachedBgmVolume;
          }
        }
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    cachedBgmVolume = DEFAULT_BGM_VOL;
    return cachedBgmVolume;
  }

  function setBgmVolume(vol) {
    var n = Number(vol);
    if (!Number.isFinite(n)) return getBgmVolume();
    cachedBgmVolume = Math.max(0, Math.min(1, Number(n.toFixed(2))));
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(BGM_VOLUME_STORAGE_KEY, String(cachedBgmVolume));
      }
      syncBusGains();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return cachedBgmVolume;
  }

  function makeSoftClipCurve(drive) {
    var samples = 1024;
    var curve = new Float32Array(samples);
    var k = Number.isFinite(drive) ? drive : 1.45;
    var norm = Math.tanh ? Math.tanh(k) : 1;
    for (var i = 0; i < samples; i++) {
      var x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh ? (Math.tanh(x * k) / norm) : Math.max(-1, Math.min(1, x));
    }
    return curve;
  }

  function buildStoneCryptIR(audioCtx) {
    var sr = audioCtx.sampleRate || 44100;
    var dur = 0.36;
    var len = Math.max(1, Math.floor(sr * dur));
    var ir = audioCtx.createBuffer(2, len, sr);
    var left = ir.getChannelData(0);
    var right = ir.getChannelData(1);

    var seed = 0x51A7E01;
    function nextRand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed / 4294967296) * 2 - 1;
    }

    var earlyL = [
      [0.011, 0.16], [0.018, -0.11], [0.027, 0.08]
    ];
    var earlyR = [
      [0.013, 0.15], [0.021, -0.10], [0.029, 0.07]
    ];
    var i, idx;
    for (i = 0; i < earlyL.length; i++) {
      idx = Math.min(len - 1, Math.floor(earlyL[i][0] * sr));
      left[idx] += earlyL[i][1];
    }
    for (i = 0; i < earlyR.length; i++) {
      idx = Math.min(len - 1, Math.floor(earlyR[i][0] * sr));
      right[idx] += earlyR[i][1];
    }

    var startLate = Math.min(len, Math.floor(0.032 * sr));
    var lpL = 0;
    var lpR = 0;
    for (i = startLate; i < len; i++) {
      var progress = (i - startLate) / Math.max(1, len - startLate);
      var env = Math.pow(1 - progress, 3.4) * 0.16;
      var alpha = 0.20 - progress * 0.12;
      lpL = lpL + alpha * (nextRand() - lpL);
      lpR = lpR + alpha * (nextRand() - lpR);
      left[i] += lpL * env;
      right[i] += lpR * env;
    }
    return ir;
  }

  function ensureBus() {
    var AC = global && (global.AudioContext || global.webkitAudioContext);
    if (!AC) return null;
    if (ctx && ctx.state === 'closed') {
      ctx = null;
      masterBus = null;
      masterGain = null;
      bgmMasterGain = null;
      softClipNode = null;
      convolverNode = null;
      wetBus = null;
      reverbEnabled = false;
      softClipEnabled = false;
      bgmActive.explore = null;
      bgmActive.combat = null;
      bgmStarted = false;
    }
    if (!ctx) {
      ctx = new AC();
      var comp = (typeof ctx.createDynamicsCompressor === 'function') ? ctx.createDynamicsCompressor() : null;
      var gain = ctx.createGain();
      masterGain = gain;
      gain.gain.setValueAtTime(isMuted() ? 0 : (MAX_PEAK_GAIN * getVolume() * getMasterVolume()), ctx.currentTime);

      var compEntry = gain;
      if (comp) {
        comp.threshold.setValueAtTime(-8, ctx.currentTime);
        comp.knee.setValueAtTime(18, ctx.currentTime);
        comp.ratio.setValueAtTime(4, ctx.currentTime);
        comp.attack.setValueAtTime(0.005, ctx.currentTime);
        comp.release.setValueAtTime(0.16, ctx.currentTime);
        comp.connect(gain);
        gain.connect(ctx.destination);
        compEntry = comp;
      } else {
        gain.connect(ctx.destination);
      }

      // Separate BGM master gain straight to destination so SFX compressor never pumps the music
      bgmMasterGain = ctx.createGain();
      bgmMasterGain.gain.setValueAtTime(isMuted() ? 0 : (DEFAULT_BGM_GAIN * getBgmVolume() * getMasterVolume() * (BGM_TRACK_NORM[bgmMode] || 1.0)), ctx.currentTime);
      bgmMasterGain.connect(ctx.destination);

      // Warm WaveShaperNode soft-clip saturation ahead of compressor (guarded for mock AudioContexts)
      if (typeof ctx.createWaveShaper === 'function') {
        try {
          var shaper = ctx.createWaveShaper();
          shaper.curve = makeSoftClipCurve(1.04);
          shaper.oversample = '2x';
          shaper.connect(compEntry);
          softClipNode = shaper;
          softClipEnabled = true;
          masterBus = shaper;
        } catch (_) {
          softClipEnabled = false;
          masterBus = compEntry;
        }
      } else {
        softClipEnabled = false;
        masterBus = compEntry;
      }

      // Stereo Stone-Crypt ConvolverNode Reverb Bus (guarded for mock AudioContexts)
      if (typeof ctx.createConvolver === 'function' && typeof ctx.createBuffer === 'function') {
        try {
          var conv = ctx.createConvolver();
          conv.buffer = buildStoneCryptIR(ctx);
          var wetIn = ctx.createGain();
          wetIn.gain.setValueAtTime(1.0, ctx.currentTime);
          var damp = (typeof ctx.createBiquadFilter === 'function') ? ctx.createBiquadFilter() : null;
          var wetReturn = ctx.createGain();
          wetReturn.gain.setValueAtTime(0.18, ctx.currentTime);
          if (damp) {
            damp.type = 'lowpass';
            damp.frequency.setValueAtTime(1850, ctx.currentTime);
            damp.Q.setValueAtTime(0.7, ctx.currentTime);
            wetIn.connect(conv);
            conv.connect(damp);
            damp.connect(wetReturn);
          } else {
            wetIn.connect(conv);
            conv.connect(wetReturn);
          }
          wetReturn.connect(masterBus);
          convolverNode = conv;
          wetBus = wetIn;
          reverbEnabled = true;
        } catch (_) {
          convolverNode = null;
          wetBus = null;
          reverbEnabled = false;
        }
      }
    }
    if ((ctx.state === 'suspended' || ctx.state === 'interrupted') && typeof ctx.resume === 'function') {
      try {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); });
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    return masterBus;
  }

  function decodeAudioCompat(audioCtx, arrayBuf) {
    return new Promise(function (resolve, reject) {
      try {
        var maybePromise = audioCtx.decodeAudioData(
          arrayBuf,
          function (decoded) { resolve(decoded); },
          function (err) { reject(err || new Error('decode_failed')); }
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(resolve, reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  // ── Hybrid Real-Sample Loader (assets/dd_audio/<sample>.mp3) ──
  function resolveSampleId(cueKey) {
    var key = resolveSfxKey(cueKey);
    if (!key) return '';
    if (Object.prototype.hasOwnProperty.call(CUE_SAMPLE_MAP, key)) return CUE_SAMPLE_MAP[key];
    if (FOLEY_SAMPLES.indexOf(key) !== -1) return key;
    return '';
  }

  function loadSample(cueOrSample, urlOverride) {
    var sampleId = (FOLEY_SAMPLES.indexOf(cueOrSample) !== -1) ? cueOrSample : resolveSampleId(cueOrSample);
    if (!sampleId) return Promise.resolve(null);
    if (sampleCache[sampleId]) return Promise.resolve(sampleCache[sampleId]);
    if (sampleFailed[sampleId]) return Promise.resolve(null);
    if (sampleInflight[sampleId]) return sampleInflight[sampleId];
    if (typeof fetch !== 'function' || isFileProtocol()) {
      sampleFailed[sampleId] = true;
      return Promise.resolve(null);
    }
    var url = urlOverride || (SAMPLE_BASE_PATH + encodeURIComponent(sampleId) + '.mp3');
    var rawProm = (!urlOverride && sampleRawCache[sampleId])
      ? Promise.resolve(sampleRawCache[sampleId].slice(0))
      : _limitedFetch(url).then(function (resp) {
          if (!resp || !resp.ok) throw new Error('missing');
          return resp.arrayBuffer();
        });
    var prom = rawProm.then(function (arrBuf) {
      var bus = ensureBus();
      if (!bus || !ctx || typeof ctx.decodeAudioData !== 'function') throw new Error('no_ctx');
      return decodeAudioCompat(ctx, arrBuf);
    }).then(function (decoded) {
      if (decoded) sampleCache[sampleId] = decoded;
      delete sampleInflight[sampleId];
      return decoded || null;
    }).catch(function () {
      sampleFailed[sampleId] = true;
      delete sampleInflight[sampleId];
      return null;
    });
    sampleInflight[sampleId] = prom;
    return prom;
  }

  function preloadSample(cueKey, urlOverride) {
    return loadSample(cueKey, urlOverride);
  }

  function preloadSamples(cueKeys) {
    var list = Array.isArray(cueKeys) ? cueKeys : FOLEY_SAMPLES;
    return Promise.all(list.map(function (k) { return loadSample(k); }));
  }

  function registerSampleBuffer(cueOrSample, audioBuffer) {
    var sampleId = (FOLEY_SAMPLES.indexOf(cueOrSample) !== -1) ? cueOrSample : resolveSampleId(cueOrSample);
    if (!sampleId || !audioBuffer) return false;
    sampleCache[sampleId] = audioBuffer;
    delete sampleFailed[sampleId];
    return true;
  }

  // ── Dynamic Dual-Track Gothic Orchestral BGM Controller (bgm_explore <-> bgm_combat) ──
  function loadBgmTrack(mode) {
    var m = (mode === 'combat') ? 'combat' : 'explore';
    if (bgmBuffers[m]) return Promise.resolve(bgmBuffers[m]);
    if (bgmFailed[m]) return Promise.resolve(null);
    if (bgmLoading[m]) return bgmLoading[m];
    if (typeof fetch !== 'function' || isFileProtocol()) {
      bgmFailed[m] = true;
      return Promise.resolve(null);
    }
    var url = SAMPLE_BASE_PATH + (m === 'combat' ? 'bgm_combat.mp3' : 'bgm_explore.mp3');
    var prom = _limitedFetch(url).then(function (resp) {
      if (!resp || !resp.ok) throw new Error('bgm_missing');
      return resp.arrayBuffer();
    }).then(function (arrBuf) {
      var bus = ensureBus();
      if (!bus || !ctx || typeof ctx.decodeAudioData !== 'function') throw new Error('no_ctx');
      return decodeAudioCompat(ctx, arrBuf);
    }).then(function (decoded) {
      if (decoded) bgmBuffers[m] = decoded;
      bgmLoading[m] = null;
      return decoded || null;
    }).catch(function () {
      bgmFailed[m] = true;
      bgmLoading[m] = null;
      return null;
    });
    bgmLoading[m] = prom;
    return prom;
  }

  function ensureBgmTrackPlaying(mode, fadeInSec) {
    var m = (mode === 'combat') ? 'combat' : 'explore';
    var buf = bgmBuffers[m];
    if (!buf || !ctx || !bgmMasterGain) return false;
    if (bgmActive[m] && bgmActive[m].source) {
      try {
        var now = ctx.currentTime;
        var g = bgmActive[m].gain.gain;
        if (typeof g.cancelScheduledValues === 'function') g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(1.0, now + Math.max(0.05, fadeInSec || 1.0));
        return true;
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
    try {
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      var trackGain = ctx.createGain();
      var t0 = ctx.currentTime;
      trackGain.gain.setValueAtTime(0.0001, t0);
      trackGain.gain.linearRampToValueAtTime(1.0, t0 + Math.max(0.05, fadeInSec || 1.0));
      src.connect(trackGain);
      trackGain.connect(bgmMasterGain);
      src.start(t0);
      bgmActive[m] = { source: src, gain: trackGain };
      bgmStarted = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  function fadeOutBgmTrack(mode, fadeOutSec) {
    var m = (mode === 'combat') ? 'combat' : 'explore';
    var entry = bgmActive[m];
    if (!entry || !ctx) return;
    bgmActive[m] = null;
    try {
      var now = ctx.currentTime;
      var dur = Math.max(0.08, fadeOutSec || 1.2);
      var g = entry.gain.gain;
      if (typeof g.cancelScheduledValues === 'function') g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.linearRampToValueAtTime(0.0001, now + dur);
      var _stopFade = function () {
        try { entry.source.stop(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        try { entry.source.disconnect(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        try { entry.gain.disconnect(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      };
      if (typeof setTimeout === 'function') setTimeout(_stopFade, Math.ceil((dur + 0.12) * 1000));
      else _stopFade();
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
  }

  function setBgmMode(mode, crossfadeSec) {
    var target = (mode === 'combat') ? 'combat' : 'explore';
    var fadeSec = Number.isFinite(crossfadeSec) ? crossfadeSec : (target === 'combat' ? 1.2 : 1.5);
    var prevMode = bgmMode;
    bgmMode = target;
    syncBusGains();
    if (!gestureUnlocked || !ensureBus()) return false;
    if (prevMode === target && bgmActive[target]) return true;
    var other = (target === 'combat') ? 'explore' : 'combat';
    loadBgmTrack(target).then(function (decoded) {
      if (!decoded || bgmMode !== target) return;
      ensureBgmTrackPlaying(target, fadeSec);
      if (bgmActive[other]) fadeOutBgmTrack(other, fadeSec);
    });
    return true;
  }

  function stopBgm(fadeSec) {
    fadeOutBgmTrack('explore', fadeSec || 0.4);
    fadeOutBgmTrack('combat', fadeSec || 0.4);
    bgmStarted = false;
  }

  function unlockAudio() {
    gestureUnlocked = true;
    var bus = ensureBus();
    if (bus && !isFileProtocol()) {
      // Asynchronously warm core foley samples & start gothic explore BGM after first gesture
      preloadSamples(FOLEY_SAMPLES);
      loadBgmTrack('explore').then(function (decoded) {
        if (decoded && !bgmStarted && bgmMode === 'explore') {
          ensureBgmTrackPlaying('explore', 1.2);
        }
      });
      loadBgmTrack('combat');
    }
    return !!bus;
  }

  // Per-cue modulation state (humanization + caller opts)
  var _activeGainScale = 1.0;
  var _activePitchMul = 1.0;
  var _jitterPitch = 1.0;
  var _jitterFilter = 1.0;
  var _activeWet = 0.25;

  function routeNode(node, wetOverride) {
    if (!node || !masterBus || !ctx) return;
    node.connect(masterBus);
    var wetAmt = Number.isFinite(wetOverride) ? wetOverride : _activeWet;
    if (wetBus && wetAmt > 0.005) {
      try {
        var send = ctx.createGain();
        send.gain.setValueAtTime(Math.min(0.45, Math.max(0, wetAmt)), ctx.currentTime);
        node.connect(send);
        send.connect(wetBus);
      } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }

  // Layer (a): 8–18ms sharp transient crack / impact snap (HPF/BPF noise burst)
  function playTransientCrack(cutoffHz, dur, vol, delay, filterType, qVal, wetOverride) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
      var safeDur = Math.max(0.008, Math.min(0.06, Number.isFinite(dur) ? dur : 0.014));
      var now = ctx.currentTime + safeDelay;
      var len = Math.max(1, Math.floor((ctx.sampleRate || 44100) * safeDur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var env = Math.exp(-i / (len * 0.28));
        data[i] = (Math.random() * 2 - 1) * env;
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = filterType || 'highpass';
      var hz = Math.min(11000, Math.max(180, (Number.isFinite(cutoffHz) ? cutoffHz : 1850) * _jitterFilter));
      flt.frequency.setValueAtTime(hz, now);
      flt.Q.setValueAtTime(Number.isFinite(qVal) ? qVal : 1.0, now);
      var g = ctx.createGain();
      var peak = Math.min(0.32, Math.max(0.002, (Number.isFinite(vol) ? vol : 0.16) * _activeGainScale));
      g.gain.setValueAtTime(peak, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + safeDur);
      src.connect(flt);
      flt.connect(g);
      routeNode(g, wetOverride);
      src.start(now);
      src.stop(now + safeDur + 0.005);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Preserved & upgraded filtered impact noise burst (keeps static contract bufferSource -> biquadFilter -> gain -> bus)
  function playImpactNoiseSynth(intensity, opts) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var o = opts || {};
      var safeDelay = Math.max(0, Number.isFinite(o.delay) ? o.delay : 0);
      var now = ctx.currentTime + safeDelay;
      var amp = intensity >= 1.3 ? 1.4 : (intensity || 1.0);
      var dur = Number.isFinite(o.dur) ? o.dur : (amp >= 1.3 ? 0.095 : 0.055);
      var len = Math.max(1, Math.floor((ctx.sampleRate || 44100) * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.30));
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = o.filterType || 'bandpass';
      var baseFreq = Number.isFinite(o.freq) ? o.freq : (amp >= 1.3 ? 1320 : 880);
      flt.frequency.setValueAtTime(Math.min(10000, Math.max(160, baseFreq * _jitterFilter)), now);
      flt.Q.setValueAtTime(Number.isFinite(o.q) ? o.q : 1.15, now);
      var g = ctx.createGain();
      var peak = Math.min(0.28, 0.14 * amp * _activeGainScale);
      g.gain.setValueAtTime(Math.max(0.002, peak), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(bus);
      if (wetBus && _activeWet > 0.005) {
        try {
          var ws = ctx.createGain();
          ws.gain.setValueAtTime(Math.min(0.42, _activeWet), now);
          g.connect(ws);
          ws.connect(wetBus);
        } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      }
      src.start(now);
      src.stop(now + dur);
      return true;
    } catch (_) {
      return false;
    }
  }

  var _fallbackBodyBuf = null;
  var _fallbackThumpBuf = null;
  function getFallbackPercBuffer(audioCtx, isSub) {
    if (isSub && _fallbackThumpBuf) return _fallbackThumpBuf;
    if (!isSub && _fallbackBodyBuf) return _fallbackBodyBuf;
    if (!audioCtx || typeof audioCtx.createBuffer !== 'function') return null;
    var sr = audioCtx.sampleRate || 44100;
    var dur = isSub ? 0.18 : 0.16;
    var len = Math.max(1, Math.floor(sr * dur));
    var buf = audioCtx.createBuffer(1, len, sr);
    var ch = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      var t = i / sr;
      var env = Math.exp(-t * (isSub ? 22 : 28));
      if (isSub) {
        var freq = 72 * Math.exp(-t * 4.5);
        ch[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.85;
      } else {
        var n = (Math.random() * 2 - 1) * 0.45 + Math.sin(2 * Math.PI * 240 * t) * 0.55;
        ch[i] = n * env * 0.7;
      }
    }
    if (isSub) _fallbackThumpBuf = buf;
    else _fallbackBodyBuf = buf;
    return buf;
  }

  // Layer (b): Zero-oscillator filtered percussive body fallback (used only while MP3 sample is still decoding)
  function playInharmonicBody(carrierStart, carrierEnd, modRatio, modIndex, dur, vol, delay, filterHz, wetOverride) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var buf = getFallbackPercBuffer(ctx, false);
      if (!buf) return false;
      var safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
      var safeDur = Math.max(0.025, Math.min(0.24, Number.isFinite(dur) ? dur : 0.14));
      var now = ctx.currentTime + safeDelay;
      var cStart = Math.min(9000, Math.max(45, (Number.isFinite(carrierStart) ? carrierStart : 260) * _activePitchMul * _jitterPitch));

      var src = ctx.createBufferSource();
      src.buffer = buf;
      if (src.playbackRate && typeof src.playbackRate.setValueAtTime === 'function') {
        src.playbackRate.setValueAtTime(Math.max(0.45, Math.min(2.2, cStart / 260)), now);
      }

      var flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      var fStart = Math.min(1650, Math.max(220, (Number.isFinite(filterHz) ? filterHz : (cStart * 2.4)) * _jitterFilter));
      var fEnd = Math.max(160, fStart * 0.36);
      flt.frequency.setValueAtTime(fStart, now);
      flt.frequency.exponentialRampToValueAtTime(fEnd, now + safeDur);
      flt.Q.setValueAtTime(0.75, now);

      var env = ctx.createGain();
      var peak = Math.min(0.18, Math.max(0.006, (Number.isFinite(vol) ? vol : 0.14) * 0.42 * _activeGainScale));
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + Math.min(0.006, safeDur * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      src.connect(flt);
      flt.connect(env);
      routeNode(env, wetOverride);

      src.start(now);
      src.stop(now + safeDur + 0.015);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Layer (c): Zero-oscillator chest-thump sub-bass punch via AudioBufferSourceNode
  function playSubThump(startHz, endHz, dur, vol, delay) {
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var buf = getFallbackPercBuffer(ctx, true);
      if (!buf) return false;
      var safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
      var safeDur = Math.max(0.04, Math.min(0.22, Number.isFinite(dur) ? dur : 0.14));
      var now = ctx.currentTime + safeDelay;
      var sHz = Math.min(115, Math.max(45, (Number.isFinite(startHz) ? startHz : 76) * (1 + (_jitterPitch - 1) * 0.5)));

      var src = ctx.createBufferSource();
      src.buffer = buf;
      if (src.playbackRate && typeof src.playbackRate.setValueAtTime === 'function') {
        src.playbackRate.setValueAtTime(Math.max(0.55, Math.min(1.65, sHz / 72)), now);
      }

      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(175, now);
      lp.Q.setValueAtTime(0.7, now);

      var g = ctx.createGain();
      var peak = Math.min(0.32, Math.max(0.01, (Number.isFinite(vol) ? vol : 0.20) * _activeGainScale));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      src.connect(lp);
      lp.connect(g);
      routeNode(g, 0.08);

      src.start(now);
      src.stop(now + safeDur + 0.015);
      return true;
    } catch (_) {
      return false;
    }
  }

  function playDarkBell(baseHz, dur, vol, delay, modRatio, wetOverride) {
    playInharmonicBody(baseHz, baseHz * 0.992, modRatio || 2.756, 2.2, dur, vol, delay, baseHz * 4.2, wetOverride);
    playInharmonicBody(baseHz * 2.008, baseHz * 1.996, 1.414, 0.8, dur * 0.68, vol * 0.42, (delay || 0) + 0.004, baseHz * 5.2, wetOverride);
  }

  // Hybrid real-sample playback with +/-6% playbackRate jitter + stone-crypt reverb bus
  function playCachedSample(sampleId, cueKey) {
    var buf = sampleCache[sampleId];
    if (!buf) return false;
    try {
      var bus = ensureBus();
      if (!bus || !ctx || isMuted()) return false;
      var now = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var isUiClick = (cueKey === 'ui_click');
      var rateJitter = 1 + (Math.random() * 2 - 1) * (isUiClick ? 0.02 : 0.06);
      if (src.playbackRate && typeof src.playbackRate.setValueAtTime === 'function') {
        var baseRate = isUiClick ? 1.65 : _activePitchMul;
        src.playbackRate.setValueAtTime(Math.max(0.55, Math.min(1.95, baseRate * rateJitter)), now);
      }
      var g = ctx.createGain();
      var normMul = Object.prototype.hasOwnProperty.call(SAMPLE_GAIN_NORM, sampleId) ? SAMPLE_GAIN_NORM[sampleId] : 1.0;
      var gainVal = isUiClick
        ? Math.min(0.28, Math.max(0.04, 0.22 * _activeGainScale))
        : Math.min(0.72, Math.max(0.08, 0.52 * normMul * _activeGainScale));
      g.gain.setValueAtTime(gainVal, now);
      if (isUiClick) {
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      }
      if (typeof ctx.createBiquadFilter === 'function') {
        var warmth = ctx.createBiquadFilter();
        warmth.type = 'lowpass';
        warmth.frequency.setValueAtTime(isUiClick ? 3200 : 5600, now);
        warmth.Q.setValueAtTime(0.7, now);
        src.connect(warmth);
        warmth.connect(g);
      } else {
        src.connect(g);
      }
      routeNode(g, isUiClick ? 0.0 : Math.min(0.18, _activeWet * 0.5));
      src.start(now);
      if (isUiClick) src.stop(now + 0.06);
      return true;
    } catch (_) {
      return false;
    }
  }

  var CUE_WET_LEVELS = {
    ui_click: 0.0,
    equip: 0.14,
    dodge: 0.18,
    hit: 0.24,
    hit_heavy: 0.28,
    crit: 0.30,
    crit_spotlight: 0.34,
    kill_execute: 0.34,
    lethal_execute: 0.35,
    shield_block: 0.28,
    armor_break: 0.30,
    break_shatter: 0.34,
    break_chip: 0.24,
    hurt: 0.24,
    bleed: 0.22,
    blight: 0.25,
    stun: 0.28,
    heal: 0.30,
    stress: 0.30,
    deaths_door: 0.35,
    deaths_door_save: 0.33,
    boss_phase2: 0.35,
    boss_roar: 0.35,
    boss_charge_warn: 0.32,
    boss_unique_mech: 0.34,
    telegraph_warn: 0.28,
    fire_cast: 0.30,
    ice_cast: 0.30,
    lightning_cast: 0.32,
    curse_cast: 0.34,
    reaction: 0.30,
    reaction_thermal: 0.30,
    reaction_arcane: 0.34,
    rx_triple: 0.35,
    resonance_burst: 0.34,
    virtue_chime: 0.35,
    virtue: 0.35,
    affliction_toll: 0.35,
    relic_drop: 0.34,
    chest_coin: 0.30,
    bounty_complete: 0.32,
    victory: 0.35,
    camp_rest: 0.28,
    forge: 0.32,
    door_open: 0.32,
    trap_snap: 0.26,
    torch_ignite: 0.28,
    tile_zone_deploy: 0.26,
    tile_zone_trigger: 0.26,
    bomb_detonate: 0.34,
    unit_link_bind: 0.28,
    stance_shift: 0.22,
    stage2_awaken: 0.34,
    set_proc_2: 0.26,
    set_proc_4: 0.30,
    set_proc_6: 0.34
  };

  // All 56 cues with 3-layer physical synthesis fallback (used instantly before sample cache warms or on decode error)
  var SFX_LIBRARY = {
    hit: function () {
      playImpactNoiseSynth(1.0, { freq: 1150, dur: 0.048, q: 1.0 });
      playInharmonicBody(185, 76, 1.732, 1.7, 0.11, 0.18, 0, 1350);
      playSubThump(76, 40, 0.10, 0.20, 0);
    },
    hit_heavy: function () {
      playImpactNoiseSynth(1.28, { freq: 920, dur: 0.072, q: 0.9 });
      playTransientCrack(2400, 0.015, 0.17, 0, 'highpass', 0.9);
      playInharmonicBody(155, 58, 2.13, 2.3, 0.17, 0.22, 0.005, 1180);
      playSubThump(82, 34, 0.17, 0.28, 0);
    },
    crit: function () {
      playImpactNoiseSynth(1.42, { freq: 1480, dur: 0.082, q: 1.1 });
      playTransientCrack(3400, 0.016, 0.20, 0, 'highpass', 1.1);
      playInharmonicBody(480, 165, 1.414, 3.1, 0.19, 0.22, 0.004, 2800);
      playInharmonicBody(860, 420, 2.37, 1.6, 0.14, 0.13, 0.015, 3600);
      playSubThump(85, 34, 0.21, 0.29, 0.008);
    },
    crit_spotlight: function () {
      playImpactNoiseSynth(1.55, { freq: 1380, dur: 0.10, q: 1.0 });
      playTransientCrack(3800, 0.018, 0.22, 0, 'highpass', 1.0);
      playInharmonicBody(220, 74, 1.414, 3.4, 0.26, 0.24, 0.005, 2200);
      playDarkBell(660, 0.30, 0.15, 0.02, 2.756);
      playSubThump(84, 30, 0.32, 0.33, 0);
    },
    kill_execute: function () {
      playImpactNoiseSynth(1.5, { freq: 1240, dur: 0.095, q: 0.95 });
      playTransientCrack(3100, 0.018, 0.20, 0, 'highpass', 1.0);
      playInharmonicBody(190, 62, 2.37, 2.8, 0.28, 0.22, 0, 1800);
      playSubThump(82, 32, 0.34, 0.32, 0);
      playDarkBell(587.33, 0.34, 0.14, 0.14, 2.756);
    },
    lethal_execute: function () {
      playImpactNoiseSynth(1.52, { freq: 1520, dur: 0.095, q: 1.05 });
      playTransientCrack(4200, 0.016, 0.22, 0, 'highpass', 1.1);
      playInharmonicBody(640, 190, 1.414, 3.2, 0.20, 0.22, 0, 3200);
      playDarkBell(880, 0.28, 0.15, 0.06, 2.37);
      playSubThump(80, 32, 0.28, 0.30, 0.01);
    },
    shield_block: function () {
      playImpactNoiseSynth(0.8, { freq: 1750, dur: 0.045, q: 1.6 });
      playTransientCrack(3200, 0.012, 0.18, 0, 'bandpass', 1.8);
      playInharmonicBody(720, 540, 2.37, 2.9, 0.18, 0.18, 0.003, 3400);
      playSubThump(72, 46, 0.09, 0.16, 0);
    },
    armor_break: function () {
      playImpactNoiseSynth(1.2, { freq: 1650, dur: 0.075, q: 1.2 });
      playTransientCrack(3600, 0.016, 0.21, 0, 'highpass', 1.0);
      playInharmonicBody(940, 240, 2.618, 3.0, 0.18, 0.20, 0, 3200);
      playInharmonicBody(340, 110, 1.732, 2.1, 0.18, 0.16, 0.025, 1600);
      playSubThump(78, 36, 0.16, 0.22, 0.01);
    },
    break_shatter: function () {
      playImpactNoiseSynth(1.35, { freq: 2100, dur: 0.095, q: 1.1 });
      playTransientCrack(4400, 0.018, 0.22, 0, 'highpass', 0.9);
      playInharmonicBody(1480, 520, 3.141, 2.8, 0.22, 0.20, 0, 4800);
      playInharmonicBody(960, 340, 2.37, 2.4, 0.20, 0.16, 0.022, 3600);
      playSubThump(84, 34, 0.24, 0.28, 0.008);
    },
    break_chip: function () {
      playImpactNoiseSynth(0.85, { freq: 1950, dur: 0.04, q: 1.5 });
      playTransientCrack(3900, 0.010, 0.16, 0, 'highpass', 1.2);
      playInharmonicBody(1240, 760, 2.756, 2.2, 0.09, 0.15, 0, 3800);
    },
    dodge: function () {
      playImpactNoiseSynth(0.5, { freq: 960, dur: 0.065, filterType: 'bandpass', q: 1.4 });
      playTransientCrack(1400, 0.018, 0.10, 0.01, 'bandpass', 1.6);
      playInharmonicBody(420, 210, 1.5, 0.7, 0.10, 0.10, 0, 1400);
    },
    hurt: function () {
      playTransientCrack(1800, 0.014, 0.15, 0, 'bandpass', 1.3);
      playInharmonicBody(195, 92, 1.732, 1.8, 0.12, 0.16, 0, 1100);
      playSubThump(72, 38, 0.11, 0.18, 0);
    },
    bleed: function () {
      playTransientCrack(2800, 0.014, 0.14, 0, 'bandpass', 1.5);
      playInharmonicBody(240, 118, 1.732, 1.9, 0.14, 0.14, 0.005, 1300);
      playSubThump(64, 38, 0.09, 0.13, 0);
    },
    blight: function () {
      playTransientCrack(1600, 0.018, 0.11, 0, 'bandpass', 2.2);
      playInharmonicBody(310, 480, 1.618, 1.6, 0.12, 0.12, 0, 1450);
      playInharmonicBody(440, 195, 2.13, 1.4, 0.15, 0.12, 0.055, 1100);
    },
    stun: function () {
      playTransientCrack(2200, 0.014, 0.15, 0, 'highpass', 1.0);
      playDarkBell(780, 0.22, 0.14, 0, 2.756);
      playInharmonicBody(520, 380, 1.414, 1.8, 0.16, 0.11, 0.05, 1900);
      playSubThump(68, 42, 0.10, 0.15, 0);
    },
    heal: function () {
      playTransientCrack(2600, 0.012, 0.06, 0, 'bandpass', 2.0);
      playInharmonicBody(392.0, 440.0, 2.0, 0.45, 0.22, 0.13, 0, 2100);
      playInharmonicBody(587.33, 659.25, 2.0, 0.40, 0.26, 0.13, 0.065, 2600);
    },
    stress: function () {
      playTransientCrack(1200, 0.018, 0.12, 0, 'bandpass', 1.4);
      playInharmonicBody(228, 206, 1.414, 2.4, 0.26, 0.14, 0, 1100);
      playInharmonicBody(241, 198, 2.13, 2.0, 0.28, 0.12, 0.025, 950);
      playSubThump(58, 38, 0.20, 0.16, 0);
    },
    deaths_door: function () {
      playSubThump(68, 36, 0.22, 0.30, 0);
      playSubThump(62, 32, 0.26, 0.26, 0.22);
      playDarkBell(110, 0.52, 0.15, 0.02, 2.756);
      playTransientCrack(900, 0.016, 0.09, 0, 'bandpass', 1.2);
    },
    deaths_door_save: function () {
      playTransientCrack(2800, 0.012, 0.10, 0, 'highpass', 1.2);
      playDarkBell(392.0, 0.26, 0.15, 0, 2.0);
      playDarkBell(587.33, 0.34, 0.16, 0.08, 2.0);
      playSubThump(72, 48, 0.16, 0.16, 0);
    },
    virtue_chime: function () {
      playTransientCrack(3400, 0.012, 0.08, 0, 'highpass', 1.4);
      playDarkBell(523.25, 0.28, 0.15, 0, 2.0);
      playDarkBell(783.99, 0.36, 0.16, 0.08, 2.0);
    },
    virtue: function () {
      playTransientCrack(3400, 0.012, 0.08, 0, 'highpass', 1.4);
      playDarkBell(523.25, 0.28, 0.15, 0, 2.0);
      playDarkBell(783.99, 0.36, 0.16, 0.08, 2.0);
    },
    affliction_toll: function () {
      playTransientCrack(1100, 0.018, 0.13, 0, 'bandpass', 1.2);
      playDarkBell(146.83, 0.42, 0.18, 0, 2.756);
      playDarkBell(103.83, 0.48, 0.18, 0.11, 2.756);
      playSubThump(64, 34, 0.30, 0.24, 0);
    },
    boss_phase2: function () {
      playImpactNoiseSynth(1.3, { freq: 680, dur: 0.12, q: 0.8 });
      playInharmonicBody(118, 52, 1.5, 2.6, 0.38, 0.20, 0, 920);
      playInharmonicBody(88, 41.2, 2.37, 2.2, 0.42, 0.20, 0.10, 760);
      playSubThump(76, 30, 0.40, 0.30, 0);
    },
    boss_roar: function () {
      playImpactNoiseSynth(1.25, { freq: 560, dur: 0.14, q: 0.75 });
      playInharmonicBody(132, 62, 1.618, 2.8, 0.36, 0.20, 0, 880);
      playInharmonicBody(96, 48, 1.414, 2.2, 0.38, 0.18, 0.08, 720);
      playSubThump(72, 32, 0.36, 0.28, 0);
    },
    boss_charge_warn: function () {
      playTransientCrack(1600, 0.016, 0.14, 0, 'bandpass', 1.4);
      playInharmonicBody(146.83, 277.18, 1.5, 2.5, 0.28, 0.19, 0, 1300);
      playInharmonicBody(155.56, 293.66, 2.37, 2.0, 0.28, 0.14, 0.05, 1600);
      playSubThump(74, 48, 0.32, 0.24, 0.08);
    },
    boss_unique_mech: function () {
      playImpactNoiseSynth(1.15, { freq: 980, dur: 0.09, q: 1.0 });
      playInharmonicBody(104, 54, 2.37, 2.8, 0.32, 0.19, 0, 1200);
      playDarkBell(220, 0.30, 0.14, 0.06, 2.756);
      playSubThump(74, 34, 0.28, 0.24, 0);
    },
    telegraph_warn: function () {
      playTransientCrack(1450, 0.014, 0.11, 0, 'bandpass', 1.5);
      playInharmonicBody(196, 146.83, 1.5, 1.9, 0.22, 0.15, 0, 1150);
      playInharmonicBody(146.83, 110, 2.37, 1.6, 0.24, 0.15, 0.09, 980);
      playSubThump(66, 42, 0.18, 0.16, 0);
    },
    fire_cast: function () {
      playImpactNoiseSynth(1.2, { freq: 900, dur: 0.11, q: 0.8 });
      playInharmonicBody(260, 520, 1.732, 2.2, 0.22, 0.17, 0, 2200);
      playSubThump(80, 38, 0.18, 0.22, 0);
    },
    ice_cast: function () {
      playTransientCrack(4200, 0.016, 0.16, 0, 'highpass', 1.2);
      playDarkBell(1180, 0.24, 0.15, 0, 3.141);
      playDarkBell(1640, 0.20, 0.12, 0.03, 2.756);
    },
    lightning_cast: function () {
      playImpactNoiseSynth(1.3, { freq: 2400, dur: 0.08, q: 1.0 });
      playTransientCrack(4600, 0.014, 0.20, 0, 'highpass', 1.0);
      playInharmonicBody(720, 280, 1.414, 3.0, 0.16, 0.18, 0, 4200);
      playSubThump(84, 36, 0.14, 0.20, 0.01);
    },
    curse_cast: function () {
      playTransientCrack(1300, 0.018, 0.12, 0, 'bandpass', 1.5);
      playDarkBell(185, 0.34, 0.16, 0, 2.756);
      playInharmonicBody(140, 96, 1.618, 2.2, 0.30, 0.15, 0.04, 1000);
      playSubThump(62, 34, 0.26, 0.20, 0);
    },
    reaction: function () {
      playTransientCrack(3200, 0.015, 0.15, 0, 'highpass', 1.0);
      playInharmonicBody(392, 740, 1.414, 1.8, 0.18, 0.17, 0, 2800);
      playDarkBell(587.33, 0.24, 0.15, 0.05, 2.0);
      playSubThump(76, 42, 0.14, 0.18, 0);
    },
    reaction_thermal: function () {
      playImpactNoiseSynth(1.2, { freq: 1450, dur: 0.085, q: 0.95 });
      playTransientCrack(3600, 0.016, 0.18, 0, 'highpass', 1.0);
      playInharmonicBody(320, 780, 1.732, 2.5, 0.18, 0.18, 0, 2600);
      playInharmonicBody(620, 1180, 1.414, 1.6, 0.18, 0.14, 0.04, 3400);
      playSubThump(82, 36, 0.20, 0.24, 0.015);
    },
    reaction_arcane: function () {
      playTransientCrack(2800, 0.016, 0.12, 0, 'bandpass', 1.6);
      playDarkBell(293.66, 0.26, 0.16, 0, 2.756);
      playDarkBell(440.0, 0.28, 0.15, 0.055, 2.37);
      playSubThump(72, 38, 0.24, 0.20, 0.015);
    },
    rx_triple: function () {
      playImpactNoiseSynth(1.3, { freq: 1750, dur: 0.09, q: 1.0 });
      playInharmonicBody(440, 880, 1.414, 2.1, 0.18, 0.17, 0, 3200);
      playDarkBell(659.25, 0.26, 0.16, 0.055, 2.37);
      playDarkBell(880, 0.30, 0.15, 0.11, 2.0);
      playSubThump(84, 36, 0.22, 0.24, 0.01);
    },
    resonance_burst: function () {
      playTransientCrack(3500, 0.015, 0.15, 0, 'highpass', 1.1);
      playDarkBell(440, 0.22, 0.16, 0, 2.0);
      playDarkBell(659.25, 0.24, 0.15, 0.045, 2.37);
      playDarkBell(880, 0.28, 0.14, 0.095, 2.0);
      playSubThump(78, 40, 0.18, 0.20, 0);
    },
    forge: function () {
      playTransientCrack(4200, 0.012, 0.20, 0, 'highpass', 1.1);
      playInharmonicBody(920, 885, 2.37, 3.0, 0.28, 0.19, 0, 4800);
      playInharmonicBody(1840, 1790, 1.414, 1.5, 0.20, 0.11, 0.008, 5400);
      playSubThump(78, 44, 0.11, 0.18, 0);
    },
    equip: function () {
      playTransientCrack(2400, 0.012, 0.14, 0, 'bandpass', 1.6);
      playInharmonicBody(360, 510, 2.37, 1.4, 0.075, 0.12, 0.006, 2200);
    },
    ui_click: function () {
      playTransientCrack(920, 0.014, 0.055, 0, 'bandpass', 0.9, 0.0);
      playSubThump(165, 95, 0.024, 0.045, 0);
    },
    victory: function () {
      playTransientCrack(2600, 0.014, 0.10, 0, 'highpass', 1.0);
      playDarkBell(523.25, 0.22, 0.15, 0, 2.0);
      playDarkBell(659.25, 0.22, 0.15, 0.09, 2.0);
      playDarkBell(783.99, 0.34, 0.17, 0.18, 2.0);
      playSubThump(74, 48, 0.24, 0.18, 0.18);
    },
    bounty_complete: function () {
      playTransientCrack(3200, 0.012, 0.11, 0, 'highpass', 1.2);
      playDarkBell(587.33, 0.20, 0.15, 0, 2.37);
      playDarkBell(783.99, 0.22, 0.16, 0.08, 2.0);
      playDarkBell(1174.66, 0.34, 0.16, 0.16, 2.0);
    },
    relic_drop: function () {
      playTransientCrack(3800, 0.014, 0.12, 0, 'highpass', 1.3);
      playDarkBell(659.25, 0.24, 0.15, 0, 2.756);
      playDarkBell(987.77, 0.28, 0.16, 0.075, 2.37);
      playDarkBell(1318.5, 0.36, 0.15, 0.15, 2.0);
    },
    chest_coin: function () {
      playTransientCrack(4200, 0.012, 0.14, 0, 'highpass', 1.4);
      playDarkBell(1318.5, 0.18, 0.14, 0, 2.37);
      playDarkBell(1760.0, 0.24, 0.14, 0.055, 2.756);
    },
    door_open: function () {
      playImpactNoiseSynth(1.0, { freq: 420, dur: 0.14, q: 0.8 });
      playInharmonicBody(125, 72, 1.732, 2.2, 0.26, 0.18, 0, 760);
      playSubThump(68, 36, 0.24, 0.22, 0);
    },
    trap_snap: function () {
      playImpactNoiseSynth(1.25, { freq: 1850, dur: 0.06, q: 1.3 });
      playTransientCrack(3800, 0.012, 0.22, 0, 'highpass', 1.1);
      playInharmonicBody(820, 260, 2.37, 2.8, 0.12, 0.20, 0, 3200);
      playSubThump(76, 40, 0.10, 0.20, 0);
    },
    torch_ignite: function () {
      playImpactNoiseSynth(1.1, { freq: 760, dur: 0.13, q: 0.7 });
      playTransientCrack(2400, 0.018, 0.12, 0, 'bandpass', 1.2);
      playSubThump(72, 42, 0.15, 0.16, 0);
    },
    camp_rest: function () {
      playTransientCrack(1600, 0.016, 0.07, 0, 'bandpass', 1.4);
      playInharmonicBody(293.66, 329.63, 2.0, 0.45, 0.28, 0.11, 0, 1400);
      playInharmonicBody(440.0, 392.0, 2.0, 0.40, 0.32, 0.10, 0.12, 1600);
    },
    tile_zone_deploy: function () {
      playTransientCrack(1800, 0.014, 0.13, 0, 'bandpass', 1.3);
      playInharmonicBody(180, 240, 1.732, 1.8, 0.16, 0.15, 0, 1500);
      playSubThump(68, 44, 0.12, 0.16, 0);
    },
    tile_zone_trigger: function () {
      playTransientCrack(2800, 0.014, 0.15, 0, 'highpass', 1.1);
      playInharmonicBody(460, 290, 2.13, 2.0, 0.13, 0.14, 0, 2200);
      playInharmonicBody(680, 880, 1.414, 1.2, 0.12, 0.11, 0.035, 2600);
    },
    bomb_detonate: function () {
      playImpactNoiseSynth(1.42, { freq: 720, dur: 0.13, q: 0.75 });
      playTransientCrack(2900, 0.018, 0.22, 0, 'highpass', 0.85);
      playInharmonicBody(148, 38, 1.732, 3.0, 0.26, 0.22, 0, 1100);
      playSubThump(84, 28, 0.30, 0.32, 0);
    },
    unit_link_bind: function () {
      playTransientCrack(3100, 0.012, 0.12, 0, 'bandpass', 1.8);
      playInharmonicBody(540, 420, 2.37, 1.8, 0.14, 0.13, 0, 2600);
      playDarkBell(820, 0.20, 0.12, 0.045, 2.37);
    },
    stance_shift: function () {
      playTransientCrack(2200, 0.012, 0.12, 0, 'bandpass', 1.6);
      playInharmonicBody(320, 580, 1.414, 1.5, 0.11, 0.12, 0, 2100);
      playSubThump(64, 48, 0.07, 0.12, 0);
    },
    stage2_awaken: function () {
      playTransientCrack(3400, 0.015, 0.14, 0, 'highpass', 1.1);
      playDarkBell(392.0, 0.24, 0.16, 0, 2.0);
      playDarkBell(659.25, 0.26, 0.16, 0.065, 2.37);
      playDarkBell(1046.5, 0.34, 0.17, 0.13, 2.0);
      playSubThump(78, 42, 0.22, 0.22, 0.02);
    },
    set_proc_2: function () {
      playTransientCrack(3000, 0.010, 0.09, 0, 'highpass', 1.3);
      playDarkBell(523.25, 0.16, 0.13, 0, 2.0);
      playDarkBell(783.99, 0.22, 0.14, 0.05, 2.0);
    },
    set_proc_4: function () {
      playTransientCrack(3300, 0.012, 0.10, 0, 'highpass', 1.3);
      playDarkBell(587.33, 0.16, 0.13, 0, 2.0);
      playDarkBell(880.0, 0.20, 0.14, 0.045, 2.37);
      playDarkBell(1174.66, 0.26, 0.15, 0.09, 2.0);
    },
    set_proc_6: function () {
      playTransientCrack(3600, 0.014, 0.12, 0, 'highpass', 1.2);
      playDarkBell(659.25, 0.18, 0.14, 0, 2.0);
      playDarkBell(987.77, 0.20, 0.14, 0.04, 2.37);
      playDarkBell(1318.51, 0.24, 0.15, 0.08, 2.0);
      playDarkBell(1975.53, 0.30, 0.15, 0.12, 2.0);
      playSubThump(76, 46, 0.18, 0.16, 0.04);
    }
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
    stress_heal: 'camp_rest',
    boss_phase: 'boss_phase2',
    corridor_step: 'door_open',
    room_enter: 'door_open',
    trap: 'trap_snap',
    torch: 'torch_ignite',
    chest: 'chest_coin'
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
    if (lastPlayTs[key] && (nowMs - lastPlayTs[key]) < CATEGORY_COOLDOWN_MS) return false;
    if (activeVoices >= MAX_CONCURRENT_VOICES) return false;
    lastPlayTs[key] = nowMs;

    activeVoices += 1;
    var voiceReleased = false;
    function releaseCueVoice() {
      if (voiceReleased) return;
      voiceReleased = true;
      activeVoices = Math.max(0, activeVoices - 1);
    }
    var holdMs = (key === 'ui_click' || key === 'equip') ? 75 : 260;
    if (typeof setTimeout === 'function') setTimeout(releaseCueVoice, holdMs);
    else releaseCueVoice();

    var prevGain = _activeGainScale;
    var prevPitch = _activePitchMul;
    var prevJitP = _jitterPitch;
    var prevJitF = _jitterFilter;
    var prevWet = _activeWet;

    if (opts && typeof opts === 'object') {
      if (Number.isFinite(opts.gainScale)) _activeGainScale = Math.min(1.35, Math.max(0.25, opts.gainScale));
      if (Number.isFinite(opts.pitchMul)) _activePitchMul = Math.min(1.55, Math.max(0.65, opts.pitchMul));
    }

    if (key === 'ui_click') {
      _jitterPitch = 1 + (Math.random() * 2 - 1) * 0.02;
      _jitterFilter = 1 + (Math.random() * 2 - 1) * 0.03;
    } else {
      _jitterPitch = 1 + (Math.random() * 2 - 1) * 0.075;
      _jitterFilter = 1 + (Math.random() * 2 - 1) * 0.08;
    }
    _activeWet = Object.prototype.hasOwnProperty.call(CUE_WET_LEVELS, key) ? CUE_WET_LEVELS[key] : 0.26;

    try {
      // Hybrid real-sample foley playback (assets/dd_audio/<sample>.mp3) when decoded; else 3-layer synth
      var sampleId = resolveSampleId(key);
      if (sampleId) {
        if (sampleCache[sampleId] && playCachedSample(sampleId, key)) {
          return true;
        }
        // Kick off lazy background decode for future plays (0-error silent fallback to synth right now)
        if (gestureUnlocked && !sampleFailed[sampleId] && !sampleInflight[sampleId]) {
          loadSample(sampleId);
        }
      }
      fn();
      return true;
    } catch (_) {
      releaseCueVoice();
      return false;
    } finally {
      _activeGainScale = prevGain;
      _activePitchMul = prevPitch;
      _jitterPitch = prevJitP;
      _jitterFilter = prevJitF;
      _activeWet = prevWet;
    }
  }

  function init() {
    if (global.__ddAudioSfxInit) return;
    global.__ddAudioSfxInit = true;
    if (!hasDoc) return;
    try {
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
          try { ctx.suspend().catch(function (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      };
      var _resumeBgAudio = function () {
        if (!document.hidden && !isMuted() && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted') && typeof ctx.resume === 'function') {
          try { ctx.resume().catch(function (_ddErr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_ddErr); }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
      };
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) _pauseBgAudio(); else _resumeBgAudio();
      });
      if (global && typeof global.addEventListener === 'function') {
        global.addEventListener('blur', _pauseBgAudio);
        global.addEventListener('focus', _resumeBgAudio);
      }

      document.addEventListener('change', function (ev) {
        if (ev && ev.target && ev.target.id === 'setSfxMuted') {
          setMuted(!!ev.target.checked);
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('audio:status', { onResult: function (st) { if (global) (global.__ddLiveBusCache = global.__ddLiveBusCache || {}).audioStatus = st; } });
        } else if (ev && ev.target && ev.target.id === 'setSfxVolume') {
          if (global.DDEvents && typeof global.DDEvents.emit === 'function') global.DDEvents.emit('audio:set_volume', { volume: Number(ev.target.value) });
        } else if (ev && ev.target && ev.target.id === 'setBgmVolume') {
          setBgmVolume(Number(ev.target.value));
        }
      }, true);

      // Prefetch core MP3 raw bytes before first gesture so unlockAudio decodes instantly with zero synth fallback
      if (typeof fetch === 'function' && !isFileProtocol()) {
        ['hit_light', 'hit_heavy', 'crit', 'hurt', 'block', 'fire_cast', 'heal', 'door_open', 'chest_coin'].forEach(function (sid) {
          if (sampleRawCache[sid]) return;
          _limitedFetch(SAMPLE_BASE_PATH + encodeURIComponent(sid) + '.mp3').then(function (r) {
            return (r && r.ok) ? r.arrayBuffer() : null;
          }).then(function (ab) {
            if (ab) sampleRawCache[sid] = ab;
          }).catch(function () {});
        });
      }
      // Sync quick-mute buttons on startup and language toggle
      syncQuickMuteButtons();
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('dd:lang-changed', syncQuickMuteButtons);
      }
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('sanctuary:lang_change', syncQuickMuteButtons);
      }
      document.addEventListener('keydown', function (ev) {
        if (!ev || ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        if (ev.key !== 'm' && ev.key !== 'M') return;
        var tgt = ev.target;
        var tag = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tgt && tgt.isContentEditable)) return;
        setMuted(!isMuted());
        if (!isMuted()) playSfx('ui_click');
      });

      // UI / Town / Forge / Equip / Torch / Quick-Mute tactile SFX
      document.addEventListener('click', function (ev) {
        var t = ev && ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!t || t.disabled) return;
        if (t.id === 'btnQuickMuteHamlet' || t.id === 'btnQuickMuteStage') {
          var nextMuted = !isMuted();
          setMuted(nextMuted);
          if (!nextMuted) playSfx('ui_click');
          return;
        }
        if (t.id === 'btnLangHamlet' || t.id === 'btnLangStage' || t.id === 'btnLangEquip') {
          if (typeof setTimeout === 'function') setTimeout(syncQuickMuteButtons, 50);
        }
        var _tid = t.id || '';
        var _isNavOrToggle = (t.classList && (t.classList.contains('nav-pill') || t.classList.contains('tab-btn'))) || /^tab[A-Z]/.test(_tid) || _tid === 'btnStairEquip' || _tid === 'btnStageTorch' || t.hasAttribute('data-prov') || t.hasAttribute('data-prov-add') || t.hasAttribute('data-prov-sub') || t.hasAttribute('data-sup');
        if (_isNavOrToggle) {
          playSfx('ui_click');
        } else if (t.hasAttribute('data-forge') || /锻造|淬炼|洗练|重铸|强化|Forge|Enhance|Reforge/i.test(t.textContent || '')) {
          playSfx('forge');
        } else if (t.hasAttribute('data-equip') || /穿戴|卸下|Equip|Unequip/i.test(t.textContent || '')) {
          playSfx('equip');
        } else if (_tid === 'btnUseTorch') {
          playSfx('torch_ignite');
        } else {
          playSfx('ui_click');
        }
      }, true);

      // Combat & Exploration SFX + Dynamic BGM transitions via DDEvents
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:turn_start', function () { setBgmMode('combat', 1.2); });
        global.DDEvents.on('combat:clash:start', function () { setBgmMode('combat', 1.2); });
        global.DDEvents.on('combat:hit', function (ev) {
          setBgmMode('combat', 1.2);
          var _targetUnit = ev && (ev.unit || ev.u);
          var _isHeroHit = !!(_targetUnit && _targetUnit.side === 'hero');
          if (ev && (ev.isCrit || ev.isUlt || ev.isBossSkill)) playSfx('crit_spotlight');
          else if (ev && ev.blocked) playSfx('shield_block', { gainScale: 0.90 });
          else if (ev && ev.isHeavy) playSfx(_isHeroHit ? 'hurt' : 'hit_heavy', _isHeroHit ? { gainScale: 1.08 } : undefined);
          else playSfx(_isHeroHit ? 'hurt' : 'hit');
        });
        global.DDEvents.on('combat:kill', function () { playSfx('kill_execute'); });
        global.DDEvents.on('combat:dodge', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:reaction', function (ev) {
          if (ev && ev.tier === 'triple') { playSfx('rx_triple'); return; }
          var reqStr = (ev && Array.isArray(ev.req)) ? ev.req.join(',') : String((ev && ev.name) || '');
          if (/frost|ice|冻结|超导/i.test(reqStr)) {
            playSfx('ice_cast');
          } else if (/shock|lightning|感电|超载/i.test(reqStr)) {
            playSfx('lightning_cast');
          } else if (/burn|fire|熔|蒸/i.test(reqStr)) {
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
        global.DDEvents.on('combat:defeat', function () {
          setBgmMode('explore', 1.5);
          playSfx(Object.prototype.hasOwnProperty.call(SFX_LIBRARY, 'defeat') ? 'defeat' : 'affliction_toll');
        });
        global.DDEvents.on('combat:hot_tick', function (ev) { playSfx(selectCombatAudioCue('hot_tick', ev).cueKey); });
        global.DDEvents.on('combat:sot_tick', function (ev) { playSfx(selectCombatAudioCue('sot_tick', ev).cueKey); });
        global.DDEvents.on('combat:deaths_door_save', function () { playSfx('deaths_door_save'); });
        global.DDEvents.on('combat:heal', function () { playSfx('heal'); });
        global.DDEvents.on('combat:crit_heal', function () { playSfx('virtue_chime', { gainScale: 0.95, pitchMul: 1.08 }); });
        global.DDEvents.on('combat:stress', function () { playSfx('stress'); });
        global.DDEvents.on('combat:deaths_door', function () { playSfx('deaths_door'); });
        global.DDEvents.on('combat:boss_phase2', function () { setBgmMode('combat', 1.2); playSfx('boss_phase2'); });
        global.DDEvents.on('combat:support', function (ev) { playSfx(ev && ev.isBuff ? 'shield_block' : 'heal'); });
        global.DDEvents.on('combat:resolve', function (ev) { playSfx(ev && ev.isVirtue ? 'virtue_chime' : 'affliction_toll'); });
        global.DDEvents.on('combat:victory', function () { setBgmMode('explore', 1.5); playSfx('victory'); });
        global.DDEvents.on('combat:walk', function () { setBgmMode('explore', 1.5); playSfx('corridor_step', { gainScale: 0.45 }); });
        global.DDEvents.on('explore:curio_inspect', function () { setBgmMode('explore', 1.5); playSfx('curio_inspect', { gainScale: 0.68 }); });
        global.DDEvents.on('combat:boss_telegraph_broken', function () { playSfx('rx_triple', { gainScale: 1.05 }); });
        global.DDEvents.on('combat:unit_displaced', function () { playSfx('dodge'); });
        global.DDEvents.on('combat:virtue_rally', function () { playSfx('virtue_chime'); });
        global.DDEvents.on('combat:encounter_surprise', function (ev) {
          setBgmMode('combat', 1.2);
          playSfx(ev && ev.ambushed ? 'affliction_toll' : 'virtue_chime');
        });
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
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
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

  function selectCombatAudioCue(eventType, ctxArg) {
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
    var intensity = (ctxArg && ctxArg.isBoss) ? 1.0 : ((ctxArg && ctxArg.isCrit) ? 0.92 : 0.8);
    return { eventType: ev || 'generic', cueKey: chosen, gainScale: Math.min(1.0, Math.max(0.2, intensity)) };
  }

  var api = {
    MAX_PEAK_GAIN: MAX_PEAK_GAIN,
    CATEGORY_COOLDOWN_MS: CATEGORY_COOLDOWN_MS,
    MAX_CONCURRENT_VOICES: MAX_CONCURRENT_VOICES,
    DEFAULT_BGM_GAIN: DEFAULT_BGM_GAIN,
    SAMPLE_BASE_PATH: SAMPLE_BASE_PATH,
    FOLEY_SAMPLES: FOLEY_SAMPLES.slice(),
    CUE_SAMPLE_MAP: CUE_SAMPLE_MAP,
    SFX_KEYS: Object.keys(SFX_LIBRARY),
    playSfx: playSfx,
    resolveSfxKey: resolveSfxKey,
    resolveSampleId: resolveSampleId,
    play: playSfx,
    resolveAudioCueForLog: resolveAudioCueForLog,
    isMuted: isMuted,
    setMuted: setMuted,
    getMasterVolume: getMasterVolume,
    setMasterVolume: setMasterVolume,
    getVolume: getVolume,
    setVolume: setVolume,
    getBgmVolume: getBgmVolume,
    setBgmVolume: setBgmVolume,
    SAMPLE_GAIN_NORM: SAMPLE_GAIN_NORM,
    setBgmMode: setBgmMode,
    unlockAudio: unlockAudio,
    isGestureUnlocked: function () { return gestureUnlocked; },
    getActiveVoices: function () { return activeVoices; },
    loadSample: loadSample,
    preloadSamples: preloadSamples,
    getAudioDiagnostics: function () {
      return {
        muted: isMuted(),
        masterVolume: getMasterVolume(),
        volume: getVolume(),
        bgmVolume: getBgmVolume(),
        bgmMode: bgmMode,
        bgmStarted: bgmStarted,
        bgmLoaded: { explore: !!bgmBuffers.explore, combat: !!bgmBuffers.combat },
        cueCount: Object.keys(SFX_LIBRARY).length,
        foleySampleCount: FOLEY_SAMPLES.length,
        activeVoices: activeVoices,
        maxVoices: MAX_CONCURRENT_VOICES,
        peakGainCap: MAX_PEAK_GAIN,
        cooldownMs: CATEGORY_COOLDOWN_MS,
        gestureUnlocked: gestureUnlocked,
        reverbEnabled: reverbEnabled,
        softClipEnabled: softClipEnabled,
        sampleCacheSize: Object.keys(sampleCache).length,
        engineVersion: 'dark_crypt_hybrid_foley_bgm_v2'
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
      try { api.setVolume(ev && ev.volume); } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('audio:unlock', function () {
      try {
        if (!api.isGestureUnlocked()) api.unlockAudio();
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('combat:sig_mechanic', function (ev) {
      try {
        if (!ev || !ev.heroId) return;
        var cue = selectHeroSignatureAudioCue(ev.heroId, ev.kind);
        if (cue && cue.ok) playSfx(cue.cueKey, { gainScale: (ev.kind && Object.prototype.hasOwnProperty.call(SIG_BURST_KINDS, ev.kind)) ? 0.92 : 0.72, pitchMul: cue.pitchMul });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('audio:status', function (ev) {
      try {
        var statusObj = {
          unlocked: api.isGestureUnlocked(),
          voices: api.getActiveVoices(),
          reverbEnabled: reverbEnabled,
          softClipEnabled: softClipEnabled,
          bgmMode: bgmMode,
          sampleCacheSize: Object.keys(sampleCache).length
        };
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
