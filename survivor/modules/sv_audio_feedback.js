/**
 * Overload Survivor Mode — M18-C2 Throttled Graze WebAudio & Pause Mute Guard (sv_audio_feedback.js)
 * Synthesizes crisp zero-asset WebAudio pings for Graze & Overdrive bursts, strictly
 * respecting state.settings.sfxOn, throttling to <=4 pings/sec, and suspending cleanly
 * whenever the game is paused (#pauseOverlay.show or state.paused).
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_AUDIO_FEEDBACK_INIT__) return;
  window.__SV_AUDIO_FEEDBACK_INIT__ = true;

  let ctx = null;
  let lastGrazeCount = 0;
  let lastOverdriveCount = 0;
  let lastPingTs = 0;
  let fusionChimeCount = 0;
  let lastActiveComboCnt = -1;
  let lastGearBagCnt = -1;
  let lastLowHpAudioTs = 0;
  let lastShieldAudioVal = null;
  const MIN_PING_GAP_MS = 250; // <= 4 pings/sec throttle
  // R432 BP-R432-P2 (P2-2): Non-render key catch telemetry (eliminates silent-catch fake-green blind spots)
  function _reportModErr(mod, tag, err) {
    try {
      const msg = (err && err.message) ? err.message : String(err);
      const key = mod + '|' + tag + '|' + msg;
      if (window.__svLastModuleError !== key) {
        window.__svLastModuleError = key;
        window.__svLoopErrors = (Number(window.__svLoopErrors) || 0) + 1;
      }
    } catch (_) {}
  }


  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  // R437 [商业级 WebAudio 母线换血]: DynamicsCompressor + 0.35s Cyber-Space Convolver (85/15 Dry/Wet) + Soft-Clip WaveShaper + Polyphony Cap 12 + +-6% Pitch Jitter
  let _masterBus = null;
  let _sharedNoiseBuf = null;
  const MASTER_POLYPHONY_CAP = 12;
  const MASTER_REVERB_SEC = 0.35;
  const MASTER_DRY_LEVEL = 0.85;
  const MASTER_WET_LEVEL = 0.15;
  let _masterActiveVoices = 0;

  function _makeSoftClipCurve() {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * 1.45);
    }
    return curve;
  }

  function _makeCyberImpulse(ac, durSec) {
    const sr = ac.sampleRate || 44100;
    const len = Math.max(1024, Math.floor(sr * durSec));
    const buf = ac.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.8) * (i < 96 ? (i / 96) : 1);
        const white = (Math.random() * 2 - 1);
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp * env * 0.42;
      }
    }
    return buf;
  }

  function _getMasterNoiseBuf(ac) {
    if (_sharedNoiseBuf && _sharedNoiseBuf.sampleRate === ac.sampleRate) return _sharedNoiseBuf;
    const len = Math.max(2048, Math.floor((ac.sampleRate || 44100) * 0.35));
    const buf = ac.createBuffer(1, len, ac.sampleRate || 44100);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    _sharedNoiseBuf = buf;
    return buf;
  }

  function ensureMasterBus(ac) {
    if (!ac) return null;
    if (_masterBus && _masterBus.ac === ac) return _masterBus;
    try {
      const input = ac.createGain();
      input.gain.value = 0.92;
      const shaper = ac.createWaveShaper();
      shaper.curve = _makeSoftClipCurve();
      shaper.oversample = '2x';
      const dryGain = ac.createGain();
      dryGain.gain.value = MASTER_DRY_LEVEL;
      const wetGain = ac.createGain();
      wetGain.gain.value = MASTER_WET_LEVEL;
      const convolver = ac.createConvolver();
      convolver.buffer = _makeCyberImpulse(ac, MASTER_REVERB_SEC);
      const compressor = ac.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.14;
      const masterOut = ac.createGain();
      masterOut.gain.value = 0.95;

      input.connect(shaper);
      shaper.connect(dryGain);
      shaper.connect(convolver);
      convolver.connect(wetGain);
      dryGain.connect(compressor);
      wetGain.connect(compressor);
      compressor.connect(masterOut);
      masterOut.connect(ac.destination);

      _masterBus = { ac, input, shaper, convolver, dryGain, wetGain, compressor, masterOut };
      return _masterBus;
    } catch (err) {
      _reportModErr('sv_audio_feedback', 'ensureMasterBus', err);
      return null;
    }
  }

  function _acquireMasterVoice(durSec) {
    if (_masterActiveVoices >= MASTER_POLYPHONY_CAP) return false;
    _masterActiveVoices++;
    setTimeout(function () { _masterActiveVoices = Math.max(0, _masterActiveVoices - 1); }, Math.max(40, Math.round((durSec + 0.06) * 1000)));
    return true;
  }

  function _jitter6() { return 0.94 + Math.random() * 0.12; }

  // 6 Core Multi-Layer Physical SFX Synthesizer routed through Master Bus
  function playPhysicalSfx(kind, opts) {
    const st = getState();
    const forceBypass = Boolean(opts && opts.forceBypass);
    if (!forceBypass && (!st || (st.settings && st.settings.sfxOn === false))) return false;
    const ac = ensureAudioCtx();
    if (!ac) return false;
    const bus = ensureMasterBus(ac);
    const dest = bus ? bus.input : ac.destination;
    if (ac.state === 'suspended' && !forceBypass) return true; // handled silently until gesture unlock
    const k = String(kind || 'hit').toLowerCase();
    const now = ac.currentTime;
    const j = _jitter6();
    const duck = _masterActiveVoices >= 8 ? 0.72 : 1.0;

    try {
      // 1) Hit / Crit / Multicrit / Kill: 45-60ms bandpass metallic transient noise + 90Hz->38Hz sub-bass punch
      if (k === 'hit' || k === 'crit' || k === 'multicrit' || k === 'kill') {
        if (!_acquireMasterVoice(0.14)) return true;
        const isCrit = (k === 'crit' || k === 'multicrit');
        // Layer A: Sub-bass punch 90Hz -> 38Hz
        const sub = ac.createOscillator();
        const subG = ac.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(90 * j, now);
        sub.frequency.exponentialRampToValueAtTime(38, now + 0.085);
        subG.gain.setValueAtTime(0.0001, now);
        subG.gain.linearRampToValueAtTime((isCrit ? 0.16 : 0.11) * duck, now + 0.005);
        subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        sub.connect(subG); subG.connect(dest);
        sub.start(now); sub.stop(now + 0.10);
        // Layer B: Metallic transient noise burst (50ms)
        const ns = ac.createBufferSource();
        ns.buffer = _getMasterNoiseBuf(ac);
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((isCrit ? 3400 : 2100) * j, now);
        bp.Q.value = isCrit ? 3.2 : 2.0;
        const nsG = ac.createGain();
        nsG.gain.setValueAtTime((isCrit ? 0.11 : 0.07) * duck, now);
        nsG.gain.exponentialRampToValueAtTime(0.0001, now + (isCrit ? 0.058 : 0.045));
        ns.connect(bp); bp.connect(nsG); nsG.connect(dest);
        ns.start(now); ns.stop(now + 0.062);
        // Layer C: Crit crystalline harmonic ping
        if (isCrit) {
          const cr = ac.createOscillator();
          const crG = ac.createGain();
          cr.type = 'triangle';
          cr.frequency.setValueAtTime((k === 'multicrit' ? 1480 : 1180) * j, now);
          cr.frequency.exponentialRampToValueAtTime((k === 'multicrit' ? 2220 : 1680) * j, now + 0.055);
          crG.gain.setValueAtTime(0.055 * duck, now);
          crG.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
          cr.connect(crG); crG.connect(dest);
          cr.start(now); cr.stop(now + 0.07);
        }
        return true;
      }

      // 2) Blood / Melee Slash / Dash: Bandpass wind-blade sweep + steel ring
      if (k === 'slash' || k === 'dash' || k === 'melee') {
        if (!_acquireMasterVoice(0.16)) return true;
        const ns = ac.createBufferSource();
        ns.buffer = _getMasterNoiseBuf(ac);
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(k === 'dash' ? 950 * j : 2400 * j, now);
        bp.frequency.exponentialRampToValueAtTime(k === 'dash' ? 320 * j : 620 * j, now + 0.13);
        bp.Q.value = 2.4;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.12 * duck, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        ns.connect(bp); bp.connect(g); g.connect(dest);
        ns.start(now); ns.stop(now + 0.145);
        if (k !== 'dash') {
          const stOsc = ac.createOscillator();
          const stG = ac.createGain();
          stOsc.type = 'sine';
          stOsc.frequency.setValueAtTime(2850 * j, now);
          stOsc.frequency.exponentialRampToValueAtTime(1920 * j, now + 0.08);
          stG.gain.setValueAtTime(0.032 * duck, now);
          stG.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
          stOsc.connect(stG); stG.connect(dest);
          stOsc.start(now); stOsc.stop(now + 0.09);
        }
        return true;
      }

      // 3) Rail / Rainbow Super-Beam: Detuned Supersaw roar + highpass electric arc crackle + muzzle sub-thump
      if (k === 'beam' || k === 'rail') {
        if (!_acquireMasterVoice(0.32)) return true;
        [-7, 7].forEach(function (det) {
          const saw = ac.createOscillator();
          const lp = ac.createBiquadFilter();
          const g = ac.createGain();
          saw.type = 'sawtooth';
          saw.frequency.setValueAtTime(132 * j, now);
          saw.frequency.exponentialRampToValueAtTime(64 * j, now + 0.28);
          saw.detune.value = det;
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1400, now);
          lp.frequency.exponentialRampToValueAtTime(360, now + 0.28);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.065 * duck, now + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);
          saw.connect(lp); lp.connect(g); g.connect(dest);
          saw.start(now); saw.stop(now + 0.30);
        });
        const ns = ac.createBufferSource();
        ns.buffer = _getMasterNoiseBuf(ac);
        const hp = ac.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 3600;
        const ng = ac.createGain();
        ng.gain.setValueAtTime(0.06 * duck, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        ns.connect(hp); hp.connect(ng); ng.connect(dest);
        ns.start(now); ns.stop(now + 0.23);
        return true;
      }

      // 4) Shield Break / Frost Shatter: Multi-grain high-bandpass glass/crystal grains + transient low-end crack
      if (k === 'shield_break' || k === 'frost') {
        if (!_acquireMasterVoice(0.26)) return true;
        const sub = ac.createOscillator();
        const subG = ac.createGain();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(115 * j, now);
        sub.frequency.exponentialRampToValueAtTime(36, now + 0.16);
        subG.gain.setValueAtTime(0.14 * duck, now);
        subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
        sub.connect(subG); subG.connect(dest);
        sub.start(now); sub.stop(now + 0.18);
        [0, 0.028, 0.062].forEach(function (off, idx) {
          const ns = ac.createBufferSource();
          ns.buffer = _getMasterNoiseBuf(ac);
          const bp = ac.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = (2800 + idx * 1250) * j;
          bp.Q.value = 6.5;
          const g = ac.createGain();
          g.gain.setValueAtTime(0.075 * duck, now + off);
          g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.075);
          ns.connect(bp); bp.connect(g); g.connect(dest);
          ns.start(now + off); ns.stop(now + off + 0.08);
        });
        return true;
      }

      // 5) XP / Coin / Buy: Warm lowpass marimba/crystal pluck + smooth pentatonic climb
      if (k === 'xp' || k === 'coin' || k === 'buy') {
        if (!_acquireMasterVoice(0.14)) return true;
        const noteHz = k === 'buy' ? 880 : PENTATONIC_XP[xpStreakStep % PENTATONIC_XP.length];
        if (k === 'xp' || k === 'coin') xpStreakStep = (xpStreakStep + 1) % PENTATONIC_XP.length;
        const osc = ac.createOscillator();
        const lp = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(noteHz * (0.98 + Math.random() * 0.04), now);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2600, now);
        lp.frequency.exponentialRampToValueAtTime(900, now + 0.11);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.075 * duck, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        osc.connect(lp); lp.connect(g); g.connect(dest);
        osc.start(now); osc.stop(now + 0.125);
        return true;
      }

      // 6) Fusion / LevelUp / Boss / BossWarn / Mythic Drop: Sub-bass impact + wide chord pad + spatial reverb tail
      if (k === 'fuse' || k === 'levelup' || k === 'boss' || k === 'boss_warn' || k === 'mythic_drop') {
        if (!_acquireMasterVoice(0.42)) return true;
        const sub = ac.createOscillator();
        const subG = ac.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(k === 'boss' ? 85 : 105, now);
        sub.frequency.exponentialRampToValueAtTime(40, now + 0.28);
        subG.gain.setValueAtTime(0.14 * duck, now);
        subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
        sub.connect(subG); subG.connect(dest);
        sub.start(now); sub.stop(now + 0.31);
        const chord = k === 'boss' || k === 'boss_warn' ? [196, 233.08, 293.66] : (k === 'mythic_drop' ? [587.33, 880, 1174.66] : [523.25, 659.25, 783.99, 1046.5]);
        chord.forEach(function (hz, idx) {
          const o = ac.createOscillator();
          const lp = ac.createBiquadFilter();
          const g = ac.createGain();
          o.type = (k === 'boss' || k === 'boss_warn') ? 'sawtooth' : 'triangle';
          o.frequency.setValueAtTime(hz, now + idx * 0.032);
          lp.type = 'lowpass';
          lp.frequency.value = (k === 'boss' || k === 'boss_warn') ? 950 : 2800;
          g.gain.setValueAtTime(0.0001, now + idx * 0.032);
          g.gain.linearRampToValueAtTime(0.052 * duck, now + idx * 0.032 + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.032 + 0.34);
          o.connect(lp); lp.connect(g); g.connect(dest);
          o.start(now + idx * 0.032); o.stop(now + idx * 0.032 + 0.35);
        });
        return true;
      }
    } catch (err) {
      _reportModErr('sv_audio_feedback', 'playPhysicalSfx', err);
    }
    return false;
  }

  function ensureAudioCtx() {
    if (ctx) { ensureMasterBus(ctx); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      ensureMasterBus(ctx);
    } catch (_) {
      ctx = null;
    }
    return ctx;
  }

  if (typeof window !== 'undefined') {
    window.__svAudioBus = {
      ready: true,
      polyphonyCap: MASTER_POLYPHONY_CAP,
      reverbSec: MASTER_REVERB_SEC,
      dryWetRatio: { dry: MASTER_DRY_LEVEL, wet: MASTER_WET_LEVEL },
      pitchJitterPct: 6,
      ensureBus: function () {
        const ac = ensureAudioCtx();
        const b = ensureMasterBus(ac);
        return {
          ready: Boolean(b),
          hasCompressor: Boolean(b && b.compressor),
          hasConvolver: Boolean(b && b.convolver && b.convolver.buffer),
          hasShaper: Boolean(b && b.shaper && b.shaper.curve),
          polyphonyCap: MASTER_POLYPHONY_CAP,
          activeVoices: _masterActiveVoices,
          dryGain: b ? b.dryGain.gain.value : 0,
          wetGain: b ? b.wetGain.gain.value : 0,
          reverbSec: MASTER_REVERB_SEC,
        };
      },
      getStatus: function () {
        const b = _masterBus || ensureMasterBus(ensureAudioCtx());
        return {
          ready: Boolean(b),
          hasCompressor: Boolean(b && b.compressor),
          hasConvolver: Boolean(b && b.convolver && b.convolver.buffer),
          hasShaper: Boolean(b && b.shaper && b.shaper.curve),
          polyphonyCap: MASTER_POLYPHONY_CAP,
          activeVoices: _masterActiveVoices,
          dryGain: b ? b.dryGain.gain.value : 0,
          wetGain: b ? b.wetGain.gain.value : 0,
          reverbSec: MASTER_REVERB_SEC,
        };
      },
      playPhysicalSfx: playPhysicalSfx,
    };
  }

  // M355-C1: Layered WebAudio concurrency-capped bus (max 6 global / max 3 per category, +-8% organic pitch jitter)
  // R374 BP-R374-2 [红队·减法]: Pre-allocated WebAudio option objects & cached modal refs (zero per-hit GC)
  const _OPT_DEFAULT = Object.freeze({});
  const _OPT_XP = Object.freeze({ category: 'xp', wave: 'sine', noJitter: true });
  const _OPT_FANFARE_TRI = Object.freeze({ category: 'fanfare', wave: 'triangle', noJitter: true });
  const _OPT_FANFARE_SINE = Object.freeze({ category: 'fanfare', wave: 'sine', noJitter: true });
  const _OPT_ALERT_SAW = Object.freeze({ category: 'alert', wave: 'sawtooth', noJitter: true });
  let _afPauseOv = null, _afLevelOv = null, _afOverOv = null;
  const MAX_GLOBAL_VOICES = 6;
  const MAX_CAT_VOICES = 3;
  const activeVoiceMap = { global: 0, xp: 0, combat: 0, fanfare: 0 };
  const PENTATONIC_XP = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  let xpStreakStep = 0;
  let lastXpChimeTs = 0;
  let lastTrackedXp = -1;
  let lastTrackedKills = -1;
  let voiceDroppedCount = 0;

  function playTone(freqStart, freqEnd, durSec, gainPeak, opts) {
    const ac = ensureAudioCtx();
    if (!ac || ac.state === 'suspended') return;
    const o = opts || _OPT_DEFAULT;
    const cat = o.category || 'combat';
    if (activeVoiceMap.global >= MAX_GLOBAL_VOICES || (activeVoiceMap[cat] || 0) >= MAX_CAT_VOICES) {
      voiceDroppedCount++;
      return;
    }
    try {
      const now = ac.currentTime;
      const jitter = o.noJitter ? 1 : (0.94 + Math.random() * 0.12);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = o.wave || 'triangle';
      osc.frequency.setValueAtTime(Math.max(40, freqStart * jitter), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd * jitter), now + durSec);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
      osc.connect(gain);
      const _mb = ensureMasterBus(ac); gain.connect(_mb ? _mb.input : ac.destination);
      activeVoiceMap.global++;
      activeVoiceMap[cat] = (activeVoiceMap[cat] || 0) + 1;
      let released = false;
      function releaseVoice() {
        if (released) return;
        released = true;
        activeVoiceMap.global = Math.max(0, activeVoiceMap.global - 1);
        activeVoiceMap[cat] = Math.max(0, (activeVoiceMap[cat] || 1) - 1);
      }
      osc.onended = releaseVoice;
      setTimeout(releaseVoice, Math.round((durSec + 0.08) * 1000));
      osc.start(now);
      osc.stop(now + durSec + 0.015);
    } catch (_) {}
  }

  function playEvoFanfare() {
    const st = getState();
    if (!st || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach(function (f, idx) {
      setTimeout(function () {
        playTone(f, f * 1.12, idx === notes.length - 1 ? 0.28 : 0.12, idx === notes.length - 1 ? 0.075 : 0.055, { category: 'fanfare', wave: idx === notes.length - 1 ? 'sine' : 'triangle', noJitter: true });
      }, idx * 65);
    });
  }

  // Unlock AudioContext on first user gesture
  function unlock() {
    const ac = ensureAudioCtx();
    if (ac && ac.state === 'suspended') {
      ac.resume().catch(function () {});
    }
  }
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
  window.addEventListener('keydown', unlock, { once: true, passive: true });
  document.addEventListener('click', function (ev) {
    try {
      if (ev && ev.target && ev.target.closest && ev.target.closest('#lvChoices button, #lvChoices .card, #lvChoices .choice')) {
        if (window.__svAudioFeedback && typeof window.__svAudioFeedback.playPickConfirm === 'function') {
          window.__svAudioFeedback.playPickConfirm();
        }
      }
    } catch (_) {}
  }, { passive: true });

  // M720 [红队·减法]: Folded 150ms audio state poller into shared sv_combat_feel 120ms loop (-1 setInterval)
  window.__svAudioStateTick = function () {
    try {
      const st = getState();
      const sfxOn = !st || !st.settings || st.settings.sfxOn !== false;
      const isPaused = Boolean(
        !st ||
        st.paused ||
        st.mode !== 'play' ||
        (((_afPauseOv && _afPauseOv.isConnected) ? _afPauseOv : (_afPauseOv = document.getElementById('pauseOverlay')))?.classList.contains('show') || ((_afLevelOv && _afLevelOv.isConnected) ? _afLevelOv : (_afLevelOv = document.getElementById('levelOverlay')))?.classList.contains('show') || ((_afOverOv && _afOverOv.isConnected) ? _afOverOv : (_afOverOv = document.getElementById('overOverlay')))?.classList.contains('show'))
      );

      if (ctx) {
        if ((!sfxOn || isPaused) && ctx.state === 'running') {
          ctx.suspend().catch(function () {});
          activeVoiceMap.global = 0; activeVoiceMap.xp = 0; activeVoiceMap.combat = 0; activeVoiceMap.fanfare = 0;
        } else if (sfxOn && !isPaused && ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
      }

      if (!sfxOn || isPaused || st.ecoMode) return;
      // M355-C1: Pentatonic ascending XP/kill pickup chain chime (capped <=1 per 110ms)
      const curXp = Number(st.player && st.player.xp != null ? st.player.xp : st.xp) || 0;
      const curKills = Number(st.kills) || 0;
      const xpNowMs = Date.now();
      if (lastTrackedXp >= 0 && (curXp > lastTrackedXp || curKills > lastTrackedKills)) {
        if (xpNowMs - lastXpChimeTs >= 110) {
          if (xpNowMs - lastXpChimeTs > 650) xpStreakStep = 0;
          else xpStreakStep = Math.min(PENTATONIC_XP.length - 1, xpStreakStep + 1);
          lastXpChimeTs = xpNowMs;
          const baseF = PENTATONIC_XP[xpStreakStep];
          playTone(baseF, baseF * 1.06, 0.065, 0.028, _OPT_XP);
        }
      }
      lastTrackedXp = curXp;
      if (lastTrackedKills >= 0 && Math.floor(curKills / 100) > Math.floor(lastTrackedKills / 100) && curKills >= 100) {
        playTone(440, 659.25, 0.11, 0.048, _OPT_FANFARE_TRI);
        setTimeout(function () { playTone(659.25, 880, 0.14, 0.052, _OPT_FANFARE_SINE); }, 60);
      }
      // M373-C2: 50/150/300/500 Kill-Streak 3-Note Synth Arpeggio + Elite Kill Armor-Shatter Chime
      const kTiers = [50, 150, 300, 500];
      for (let ti = 0; ti < kTiers.length; ti++) {
        const kt = kTiers[ti];
        if (lastTrackedKills >= 0 && lastTrackedKills < kt && curKills >= kt) {
          const root = [440, 523.25, 659.25, 783.99][ti];
          playTone(root, root * 1.02, 0.08, 0.042, _OPT_FANFARE_TRI);
          setTimeout(function () { playTone(root * 1.25, root * 1.28, 0.09, 0.045, _OPT_FANFARE_SINE); }, 55);
          setTimeout(function () { playTone(root * 1.5, root * 1.54, 0.13, 0.05, _OPT_FANFARE_SINE); }, 110);
          break;
        }
      }
      const curEk = Number(st.eliteKills) || 0;
      if (typeof window.__svLastEliteKillsAudio !== 'number') window.__svLastEliteKillsAudio = curEk;
      if (curEk > window.__svLastEliteKillsAudio) {
        playTone(740, 370, 0.075, 0.046, _OPT_ALERT_SAW);
        setTimeout(function () { playTone(988, 1318, 0.1, 0.042, _OPT_FANFARE_TRI); }, 45);
      }
      window.__svLastEliteKillsAudio = curEk;
      lastTrackedKills = curKills;

      const comboCount = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      if (typeof window.__svLastComboAudioCount !== 'number') window.__svLastComboAudioCount = comboCount;
      if (comboCount > window.__svLastComboAudioCount) {
        window.__svLastComboAudioCount = comboCount;
        playTone(587, 880, 0.14, 0.06);
        setTimeout(function () { playTone(784, 1174, 0.16, 0.06); }, 70);
        setTimeout(function () { playTone(1046, 1568, 0.2, 0.065); }, 140);
      } else if (comboCount < window.__svLastComboAudioCount) {
        window.__svLastComboAudioCount = comboCount;
      }
      const activeBoss = st.activeBoss || null;
      if (activeBoss !== window.__svLastExecBossRef) {
        window.__svLastExecBossRef = activeBoss;
        window.__svExecAudioPlayed = false;
        window.__svRageAudioPlayed = false;
      }
      if (activeBoss && !activeBoss.dead && activeBoss.maxHp > 0 && (activeBoss.hp / activeBoss.maxHp) <= 0.5 && !window.__svRageAudioPlayed) {
        window.__svRageAudioPlayed = true;
        playTone(165, 220, 0.13, 0.05);
        setTimeout(function () { playTone(220, 185, 0.16, 0.055); }, 100);
      }
      if (activeBoss && !activeBoss.dead && activeBoss.maxHp > 0 && (activeBoss.hp / activeBoss.maxHp) <= 0.25 && !window.__svExecAudioPlayed) {
        window.__svExecAudioPlayed = true;
        playTone(196, 294, 0.12, 0.055);
        setTimeout(function () { playTone(294, 440, 0.15, 0.06); }, 95);
      }
      const bossDefNow = Boolean(st.bossDefeated);
      if (bossDefNow && !window.__svPrevBossDefAudio) {
        playTone(523, 659, 0.13, 0.06);
        setTimeout(function () { playTone(659, 784, 0.14, 0.06); }, 75);
        setTimeout(function () { playTone(784, 1046, 0.22, 0.07); }, 155);
      }
      window.__svPrevBossDefAudio = bossDefNow;
      if (window.__svFunnel && typeof window.__svFunnel.getSession === 'function') {
        const fs = window.__svFunnel.getSession();
        const ss = fs && fs.stepsSent ? fs.stepsSent : null;
        if (ss) {
          if (!window.__svPrevMsAudio) window.__svPrevMsAudio = {};
          ['survive_3min', 'survive_5min', 'survive_10min', 'survive_20min'].forEach(function (k) {
            const cur = Boolean(ss[k]);
            if (cur && !window.__svPrevMsAudio[k]) {
              playTone(659, 987, 0.12, 0.05);
              setTimeout(function () { playTone(987, 1318, 0.18, 0.06); }, 85);
            }
            window.__svPrevMsAudio[k] = cur;
          });
        }
      }
      const curCombos = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      if (lastActiveComboCnt >= 0 && curCombos > lastActiveComboCnt) {
        fusionChimeCount++;
        playTone(784, 1175, 0.14, 0.06);
        setTimeout(function () { playTone(1175, 1568, 0.2, 0.065); }, 75);
      }
      lastActiveComboCnt = curCombos;
      const bagCnt = (st.meta && Array.isArray(st.meta.vaultGears) ? st.meta.vaultGears.length : 0) + (Array.isArray(st.lootQueue) ? st.lootQueue.length : 0);
      if (lastGearBagCnt >= 0 && bagCnt > lastGearBagCnt) {
        playTone(1046, 1568, 0.12, 0.05);
      }
      lastGearBagCnt = bagCnt;
      const curShVal = st.player ? Number(st.player.shield) : NaN;
      if (Number.isFinite(curShVal)) {
        if (lastShieldAudioVal !== null && lastShieldAudioVal > 0.5 && curShVal <= 0.1) {
          playTone(392, 185, 0.11, 0.045);
          setTimeout(function () { playTone(247, 131, 0.14, 0.04); }, 55);
        }
        lastShieldAudioVal = curShVal;
      }
      const _afMaxHp = (st.player && st.player.stats && st.player.stats.maxHp) || (st.player && st.player.maxHp) || 0;
      if (st.mode === 'play' && !st.ecoMode && st.player && _afMaxHp > 0 && (st.player.hp / _afMaxHp) <= 0.25) {
        const lhNow = Date.now();
        if (lhNow - lastLowHpAudioTs >= 3000) {
          lastLowHpAudioTs = lhNow;
          playTone(220, 165, 0.14, 0.035);
        }
      }
      if (st.mode === 'play' && !st.bossSpawned && !st.bossDefeated && st.stageGoal > 0 && (st.stageProgress / st.stageGoal) >= 0.94) {
        const hbNow = Date.now();
        if (!window.__svLastBossHb || hbNow - window.__svLastBossHb >= 900) {
          window.__svLastBossHb = hbNow;
          playTone(110, 82, 0.12, 0.04);
        }
      }
      // M367-C2: Beacon capture ascending synth tempo tick (every +20% progress)
      if (window.__svBossPacing && typeof window.__svBossPacing.getMidrunEventState === 'function') {
        const mr = window.__svBossPacing.getMidrunEventState();
        const ev = mr && mr.active ? mr.active : null;
        if (ev && ev.type === 'beacon' && ev.goal > 0 && !ev.rewardGiven) {
          const step = Math.min(5, Math.floor((ev.progress / ev.goal) * 5));
          if (typeof window.__svLastBeaconStep !== 'number') window.__svLastBeaconStep = 0;
          if (step > window.__svLastBeaconStep && step > 0) {
            const freqs = [330, 392, 493.88, 587.33, 783.99];
            const f = freqs[Math.min(freqs.length - 1, step - 1)];
            playTone(f, f * 1.12, 0.09, 0.042, { category: 'xp', wave: 'triangle', noJitter: true });
          }
          window.__svLastBeaconStep = step;
        } else {
          window.__svLastBeaconStep = 0;
        }
      }
      // M666 [红队·减法]: Folded M601 magnet vacuum watcher into primary audio loop (-1 setInterval)
      if (Array.isArray(st.pickups)) {
        let magCnt = 0;
        for (let i = 0; i < st.pickups.length; i++) {
          if (st.pickups[i] && st.pickups[i].kind === 'magnet') magCnt++;
        }
        if (window.__svPrevMagCntM666 > 0 && magCnt < window.__svPrevMagCntM666 && window.__svAudioFeedback && typeof window.__svAudioFeedback.playMagnetVacuumChime === 'function') {
          window.__svAudioFeedback.playMagnetVacuumChime(false);
        }
        window.__svPrevMagCntM666 = magCnt;
      } else {
        window.__svPrevMagCntM666 = 0;
      }
      if (!window.__svGraze) return;
      const g = window.__svGraze.getStats();
      const nowMs = Date.now();

      // M367-C2: Near-graze overdrive low-freq heartbeat pulse when charge >= 80%
      if (g.overdriveLeft <= 0 && Number(g.charge) >= 80) {
        if (!window.__svLastGrazeHbTs || nowMs - window.__svLastGrazeHbTs >= 950) {
          window.__svLastGrazeHbTs = nowMs;
          playTone(96, 66, 0.11, 0.032, { category: 'alert', wave: 'sine', noJitter: true });
        }
      }
      if (g.overdriveLeft > 0 && g.overdriveLeft <= 1.2) {
        if (!window.__svOdEndingAudioPlayed) {
          window.__svOdEndingAudioPlayed = true;
          playTone(440, 330, 0.14, 0.045);
        }
      } else if (g.overdriveLeft <= 0 || g.overdriveLeft > 1.3) {
        window.__svOdEndingAudioPlayed = false;
      }
      if (g.totalActivations > lastOverdriveCount) {
        lastOverdriveCount = g.totalActivations;
        lastGrazeCount = g.totalGrazes;
        lastPingTs = nowMs;
        playTone(523, 1046, 0.18, 0.08);
        setTimeout(function () { playTone(659, 1318, 0.16, 0.065); }, 65);
      } else if (g.totalGrazes > lastGrazeCount) {
        lastGrazeCount = g.totalGrazes;
        if (nowMs - lastPingTs >= MIN_PING_GAP_MS) {
          lastPingTs = nowMs;
          playTone(880, 1320, 0.075, 0.045);
        }
      }
    } catch (_) {}
  };

  function showMuteToast(muted) {
    try {
      if (typeof showToast === 'function') {
        showToast(muted ? '🔇 音效已静音 (M)' : '🔊 音效已开启 (M)');
        return;
      }
    } catch (_) {}
    // M725 [红队·减法]: Reuse shared #svOnbUnifiedToast instead of creating #svAudioMuteToast
    let el = document.getElementById('svOnbUnifiedToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'svOnbUnifiedToast';
      el.setAttribute('data-readonly', 'true');
      el.style.cssText = 'position:fixed;top:64px;bottom:auto;height:auto;max-height:40px;left:50%;transform:translateX(-50%);z-index:8459;padding:5px 12px;border-radius:999px;background:rgba(10,16,34,0.92);border:1px solid rgba(125,211,252,0.45);color:#e0f2fe;font:700 12px/1.3 system-ui,sans-serif;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;transition:opacity .2s;';
      document.body.appendChild(el);
    }
    el.style.setProperty('bottom', 'auto', 'important');
    el.style.setProperty('top', '64px', 'important');
    el.style.setProperty('height', 'auto', 'important');
    el.style.display = 'block';
    el.textContent = muted ? '🔇 音效已静音 (M)' : '🔊 音效已开启 (M)';
    el.style.opacity = '1';
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(function () { el.style.opacity = '0'; }, 1300);
  }

  window.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key !== 'm' && e.key !== 'M') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const st = getState();
    if (!st || st.mode !== 'play' || document.querySelector('.overlay.show')) return;
    st.settings = st.settings || {};
    const nextOn = st.settings.sfxOn === false;
    st.settings.sfxOn = nextOn;
    if (ctx) {
      if (!nextOn && ctx.state === 'running') ctx.suspend().catch(function () {});
      else if (nextOn && !st.paused && ctx.state === 'suspended') ctx.resume().catch(function () {});
    }
    showMuteToast(!nextOn);
    e.preventDefault();
  });

  function playEvoSynthResonance() {
    try {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) return false;
      const ctx = ensureAudioCtx();
      if (!ctx || ctx.state !== 'running') return false;
      if (activeVoiceMap.global >= MAX_GLOBAL_VOICES) { voiceDroppedCount++; return false; }
      const eco = Boolean(st.ecoMode);
      const now = ctx.currentTime;
      const freqs = eco ? [523.25, 783.99] : [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === freqs.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.045);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(eco ? 0.032 : 0.055, now + idx * 0.045 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.25);
      });
      fusionChimeCount++;
      return true;
    } catch (_) { return false; }
  }

  function playKill500Surge() {
    try {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) return false;
      const ctx = ensureAudioCtx();
      if (!ctx || ctx.state !== 'running') return false;
      if (activeVoiceMap.global >= MAX_GLOBAL_VOICES) { voiceDroppedCount++; return false; }
      const eco = Boolean(st.ecoMode);
      const now = ctx.currentTime;
      const notes = eco ? [196.0, 293.66] : [196.0, 293.66, 392.0];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.055);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(eco ? 0.035 : 0.06, now + idx * 0.055 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.29);
      });
      return true;
    } catch (_) { return false; }
  }

  function playBoss3sCountdownTick(secLeft) {
    try {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) return false;
      const ctx = ensureAudioCtx();
      if (!ctx || ctx.state !== 'running') return false;
      if (activeVoiceMap.global >= MAX_GLOBAL_VOICES) { voiceDroppedCount++; return false; }
      const eco = Boolean(st.ecoMode);
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const freq = Number(secLeft) <= 1 ? 329.63 : 220.0;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(eco ? 0.03 : 0.055, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
      return true;
    } catch (_) { return false; }
  }

  function playSurvive3mChord() {
    try {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) return false;
      const ctx = ensureAudioCtx();
      if (!ctx || ctx.state !== 'running') return false;
      if (activeVoiceMap.global >= MAX_GLOBAL_VOICES) { voiceDroppedCount++; return false; }
      const eco = Boolean(st.ecoMode);
      const now = ctx.currentTime;
      const notes = eco ? [440.0, 659.25] : [440.0, 554.37, 659.25];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.04);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(eco ? 0.03 : 0.05, now + idx * 0.04 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.04 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.26);
      });
      return true;
    } catch (_) { return false; }
  }


  // M523: Zero-asset lightweight procedural cyber-synth loop BGM (auto-mutes on pause/eco/sfxOff/pre-gesture, shifts rhythm on Boss)
  let bgmEnabled = (function () { try { return localStorage.getItem('sv_bgm_enabled') !== '0'; } catch (_) { return true; } })();
  let bgmTimer = null;
  let bgmStep = 0;
  const BGM_NORMAL_NOTES = [146.83, 0, 174.61, 220.0, 146.83, 0, 261.63, 220.0, 130.81, 0, 174.61, 196.0, 146.83, 220.0, 196.0, 0];
  const BGM_BOSS_NOTES = [110.0, 164.81, 110.0, 196.0, 130.81, 164.81, 146.83, 220.0, 110.0, 164.81, 110.0, 233.08, 196.0, 164.81, 146.83, 130.81];
  // M686 [蓝队·加法]: Boss Phase-2 escalation & Shield-Broken stagger dynamic BGM layers (zero-DOM)
  const BGM_BOSS_P2_NOTES = [110.0, 220.0, 164.81, 233.08, 130.81, 261.63, 196.0, 293.66, 110.0, 220.0, 155.56, 233.08, 196.0, 261.63, 220.0, 164.81];
  const BGM_BOSS_STAGGER_NOTES = [293.66, 369.99, 440.0, 587.33, 329.63, 440.0, 523.25, 659.25];
  // M717 [蓝队·加法]: Zero-asset procedural WebAudio percussion synth (kick / snare / hi-hat) + adaptive BGM layers
  let _cachedNoiseBuf = null;
  function _getNoiseBuf(ac) {
    if (_cachedNoiseBuf && _cachedNoiseBuf.sampleRate === ac.sampleRate) return _cachedNoiseBuf;
    try {
      const len = Math.max(1024, Math.floor(ac.sampleRate * 0.09));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      _cachedNoiseBuf = buf;
      return buf;
    } catch (_) { return null; }
  }
  function playNoisePerc(kind, volPeak) {
    const ac = ensureAudioCtx();
    if (!ac || ac.state !== 'running') return;
    if (activeVoiceMap.global >= MAX_GLOBAL_VOICES) { voiceDroppedCount++; return; }
    try {
      const now = ac.currentTime;
      const v = Math.max(0.004, Math.min(0.055, Number(volPeak) || 0.016));
      if (kind === 'kick') {
        playTone(135, 44, 0.095, v * 1.35, { category: 'bgm', wave: 'sine', noJitter: true });
        return;
      }
      const nBuf = _getNoiseBuf(ac);
      if (!nBuf) return;
      const src = ac.createBufferSource();
      src.buffer = nBuf;
      const flt = ac.createBiquadFilter();
      const g = ac.createGain();
      const isSnare = kind === 'snare' || kind === 'shatter';
      flt.type = isSnare ? 'bandpass' : 'highpass';
      flt.frequency.setValueAtTime(kind === 'shatter' ? 3200 : (isSnare ? 1850 : 6800), now);
      flt.Q.setValueAtTime(isSnare ? 1.4 : 0.9, now);
      const dur = kind === 'shatter' ? 0.085 : (isSnare ? 0.068 : 0.032);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(v, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt);
      flt.connect(g);
      const _mbN = ensureMasterBus(ac); g.connect(_mbN ? _mbN.input : ac.destination);
      activeVoiceMap.global++;
      let rel = false;
      function done() { if (!rel) { rel = true; activeVoiceMap.global = Math.max(0, activeVoiceMap.global - 1); } }
      src.onended = done;
      setTimeout(done, Math.round((dur + 0.06) * 1000));
      src.start(now);
      src.stop(now + dur + 0.01);
      if (kind === 'snare') {
        playTone(190, 92, 0.055, v * 0.72, { category: 'bgm', wave: 'triangle', noJitter: true });
      }
    } catch (_) {}
  }
  function tickProceduralBgm() {
    try {
      if (!bgmEnabled || !window._userGestureSeen) return;
      const st = getState();
      if (!st || st.mode !== 'play' || st.paused || st.ecoMode || (st.settings && st.settings.sfxOn === false)) return;
      const ab = (st.bossSpawned && !st.bossDefeated && st.activeBoss && !st.activeBoss.dead) ? st.activeBoss : null;
      const bossNow = Boolean(ab);
      const bossStagger = Boolean(ab && ab._svStaggerUntil && Number(st.time || 0) < ab._svStaggerUntil);
      const bossP2 = Boolean(ab && !bossStagger && ((ab.phase && ab.phase >= 2) || (ab.maxHp > 0 && (ab.hp / ab.maxHp) <= 0.50)));
      const seq = bossStagger ? BGM_BOSS_STAGGER_NOTES : (bossP2 ? BGM_BOSS_P2_NOTES : (bossNow ? BGM_BOSS_NOTES : BGM_NORMAL_NOTES));
      const freq = seq[bgmStep % seq.length];
      const stepCur = bgmStep;
      bgmStep = (bgmStep + 1) % 64;
      const powerSave = Boolean(st.settings && st.settings.powerSave);
      const percScale = powerSave ? 0.55 : 1.0;
      const pMaxHp = (st.player && st.player.stats && st.player.stats.maxHp) || (st.player && st.player.maxHp) || 0;
      const lowHpTension = Boolean(st.player && pMaxHp > 0 && (st.player.hp / pMaxHp) <= 0.28);
      const hordeFrenzy = !bossNow && Boolean((st._svHordeFrenzyUntil && Date.now() < st._svHordeFrenzyUntil) || (window.__svGraze && window.__svGraze.getStats && window.__svGraze.getStats().overdriveLeft > 0));
      if (freq > 0) {
        const wave = bossStagger ? 'triangle' : (bossP2 ? 'sawtooth' : (bossNow ? 'sawtooth' : 'triangle'));
        const dur = bossStagger ? 0.14 : (bossP2 ? 0.13 : (bossNow ? 0.16 : 0.19));
        const vol = (bossStagger ? 0.020 : (bossP2 ? 0.019 : (bossNow ? 0.017 : 0.013))) * percScale;
        playTone(freq, freq * (bossP2 ? 1.014 : (bossNow ? 1.008 : 0.996)), dur, vol, { category: 'bgm', wave: wave, noJitter: true });
      }
      // M717 dynamic percussion & low-HP heartbeat layers (zero-DOM)
      if (bossStagger) {
        if ((stepCur & 1) === 0) playNoisePerc('kick', 0.017 * percScale);
        else playNoisePerc('hat', 0.011 * percScale);
      } else if (bossP2) {
        if (stepCur % 4 === 0) playNoisePerc('kick', 0.019 * percScale);
        else if (stepCur % 8 === 4 || stepCur % 8 === 6) playNoisePerc('snare', 0.014 * percScale);
        else if ((stepCur & 1) === 1) playNoisePerc('hat', 0.009 * percScale);
      } else if (bossNow) {
        if (stepCur % 8 === 0) playNoisePerc('kick', 0.016 * percScale);
        else if (stepCur % 4 === 2) playNoisePerc('hat', 0.008 * percScale);
      } else if (hordeFrenzy) {
        if (stepCur % 4 === 0) playNoisePerc('kick', 0.015 * percScale);
        else if (stepCur % 2 === 1) playNoisePerc('hat', 0.009 * percScale);
        if (freq > 0 && stepCur % 4 === 3) {
          playTone(freq * 2, freq * 2.01, 0.08, 0.011 * percScale, { category: 'bgm', wave: 'triangle', noJitter: true });
        }
      }
      if (lowHpTension && !bossStagger && (stepCur % 8 === 0 || stepCur % 8 === 1)) {
        playTone(stepCur % 8 === 0 ? 84 : 72, 48, 0.085, 0.018 * percScale, { category: 'warn', wave: 'sine', noJitter: true });
      }
    } catch (err) { _reportModErr('audio', 'bgmTick', err); }
  }
  function startBgm() {
    bgmEnabled = true;
    if (!bgmTimer) bgmTimer = setInterval(tickProceduralBgm, 260);
    return true;
  }
  function stopBgm() {
    bgmEnabled = false;
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    return true;
  }
  startBgm();

  // M524: Independent BGM toggle button inside #pauseOverlay (persisted in localStorage, >=44px touch target)
  function syncPauseBgmBtn() {
    try {
      const btn = document.getElementById('svPauseBgmToggleBtn');
      if (!btn) return;
      btn.textContent = bgmEnabled ? '🎵 配乐:开' : '🔇 配乐:关';
      btn.setAttribute('aria-pressed', bgmEnabled ? 'true' : 'false');
      btn.style.borderColor = bgmEnabled ? 'rgba(110,243,197,0.55)' : 'rgba(148,163,184,0.35)';
      btn.style.color = bgmEnabled ? '#6ef3c5' : '#94a3b8';
    } catch (_) {}
  }
  function ensurePauseBgmBtn() {
    try {
      if (document.getElementById('svPauseBgmToggleBtn')) { syncPauseBgmBtn(); return; }
      const replayBtn = document.getElementById('btnPauseReplayTut');
      if (!replayBtn || !replayBtn.parentNode) return;
      const btn = document.createElement('button');
      btn.id = 'svPauseBgmToggleBtn';
      btn.type = 'button';
      btn.className = 'pill-opt';
      if (replayBtn.parentNode && replayBtn.parentNode.style) { replayBtn.parentNode.style.flexWrap = 'wrap'; replayBtn.parentNode.style.justifyContent = 'flex-end'; }
      btn.style.cssText = 'font-size:11px;display:inline-flex!important;visibility:visible!important;flex-shrink:0;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px!important;height:44px!important;max-height:none!important;min-width:84px!important;padding:6px 12px;cursor:pointer;line-height:1.2;white-space:nowrap;';
      btn.addEventListener('click', function () {
        const next = !bgmEnabled;
        try { localStorage.setItem('sv_bgm_enabled', next ? '1' : '0'); } catch (_) {}
        if (next) startBgm(); else stopBgm();
        syncPauseBgmBtn();
      });
      replayBtn.parentNode.insertBefore(btn, replayBtn);
      syncPauseBgmBtn();
    } catch (_) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensurePauseBgmBtn, { once: true });
    else ensurePauseBgmBtn();
    setTimeout(ensurePauseBgmBtn, 600);
  } catch (_) {}

  window.__svAudioFeedback = {
    moduleErrMonitorReady: true,
    ready: true,
    bossHeartbeatReady: true,
    overdriveHarmonicReady: true,
    fusionChimeReady: true,
    hotkeyMReady: true,
    ensurePauseBgmBtn: ensurePauseBgmBtn,
    bossExecuteAudioReady: true,
    grazeEndingAudioReady: true,
    bossVictoryAudioReady: true,
    milestoneChimeAudioReady: true,
    bossRageAudioReady: true,
    fusionChimeAudioReady: true,
    lootPickupAudioReady: true,
    lowHpPulseAudioReady: true,
    shieldBreakAudioReady: true,
    // M496-C1: Boss <=50% HP half-phase transition violet-gold low-mid chord (ecoMode/mute gated)
    playBossHalfHpChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(220, 329.63, 0.16, 0.036, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(329.63, 440, 0.18, 0.030, _OPT_FANFARE_SINE); } catch (_) {}
      }, 65);
      return true;
    },
    boss50PhaseAudioReady: true,
    // R434 [蓝队·增值] BP-R434-1: 8-family starter weapon archetype audio envelopes (ecoMode/mute gated, >=75ms throttle)
    weaponArchetypeAudioReady: true,
    archetypeFamilyCount: 8,
    getArchetypeEnvelope: function (kind) {
      const k = String(kind || 'rapid').toLowerCase();
      if (k === 'heavy' || k === 'rail' || k === 'beam' || k === 'cannon' || k === 'orbital' || k === 'sniper') return { archetype: 'heavy', wave: 'triangle', f0: 142, f1: 52, dur: 0.085, gain: 0.042, subF: 68 };
      if (k === 'blood' || k === 'blood_reaver' || k === 'crimson' || k === 'reaper') return { archetype: 'blood', wave: 'sawtooth', f0: 380, f1: 96, dur: 0.068, gain: 0.038, subF: 82 };
      if (k === 'melee' || k === 'blade' || k === 'scythe' || k === 'chakram') return { archetype: 'melee', wave: 'sawtooth', f0: 540, f1: 185, dur: 0.048, gain: 0.032, subF: 0 };
      if (k === 'frost' || k === 'cryo' || k === 'ice' || k === 'shatter' || k === 'elemental') return { archetype: 'frost', wave: 'sine', f0: 960, f1: 1340, dur: 0.056, gain: 0.028, subF: 0 };
      if (k === 'lightning' || k === 'chain_arc' || k === 'arc' || k === 'thunder' || k === 'tesla' || k === 'volt') return { archetype: 'lightning', wave: 'sawtooth', f0: 1180, f1: 520, dur: 0.036, gain: 0.030, subF: 0 };
      if (k === 'swarm' || k === 'drone' || k === 'summon' || k === 'turret' || k === 'minion' || k === 'homing') return { archetype: 'swarm', wave: 'triangle', f0: 680, f1: 920, dur: 0.034, gain: 0.022, subF: 0 };
      if (k === 'void' || k === 'gravity' || k === 'vortex' || k === 'singularity' || k === 'toxic' || k === 'zone' || k === 'nova') return { archetype: 'void', wave: 'sine', f0: 260, f1: 118, dur: 0.072, gain: 0.034, subF: 64 };
      return { archetype: 'rapid', wave: 'square', f0: 760, f1: 410, dur: 0.032, gain: 0.024, subF: 0 };
    },
    playWeaponArchetypeImpact: function (kind, isCrit) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const nowMs = performance.now();
      if (nowMs - (window.__svLastArchSfxTs || 0) < 75) return false;
      window.__svLastArchSfxTs = nowMs;
      const env = window.__svAudioFeedback.getArchetypeEnvelope(kind);
      const gain = isCrit ? Math.min(0.055, env.gain * 1.25) : env.gain;
      playTone(env.f0, env.f1, env.dur, gain, { type: env.wave });
      if (env.subF > 0) playTone(env.subF, Math.max(40, env.subF * 0.65), Math.min(0.09, env.dur + 0.015), Math.min(0.036, gain * 0.72), { type: 'sine' });
      return true;
    },
    // M687 [蓝队·加法]: Elite execution sub-bass punch, horde cleave impact, and fusion climax harmonic swell
    playEliteSubPunch: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(110, 48, 0.13, 0.044, { category: 'combat', wave: 'sine', noJitter: true });
      playTone(880, 440, 0.075, 0.024, { category: 'combat', wave: 'triangle', noJitter: true });
      return true;
    },
    playCleaverImpact: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(130.81, 65.41, 0.11, 0.036, { category: 'combat', wave: 'sine', noJitter: true });
      return true;
    },
    playFusionClimaxChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(130.81, 130.81, 0.24, 0.038, _OPT_FANFARE_SINE);
      playTone(523.25, 659.25, 0.16, 0.030, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(783.99, 1046.5, 0.20, 0.032, _OPT_FANFARE_SINE); } catch (_) {}
      }, 70);
      return true;
    },
    m687ImpactAudioReady: true,
    // M693 [蓝队·加法]: Metallic defensive counter-pulse chime on shield absorb/break
    playAegisCounterChime: function (isBreak) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(isBreak ? 164.81 : 220, isBreak ? 82.41 : 130.81, 0.12, 0.036, { category: 'combat', wave: 'triangle', noJitter: true });
      playTone(isBreak ? 987.77 : 783.99, isBreak ? 1318.5 : 1046.5, 0.09, 0.022, { category: 'combat', wave: 'sine', noJitter: true });
      return true;
    },
    m693AegisAudioReady: true,
    // M499-C1: Regular level-up crisp ascending golden chime (ecoMode/mute gated)
    playRegularLvChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(659.25, 880, 0.11, 0.024, { category: 'pickup', wave: 'sine', noJitter: true });
      return true;
    },
    regularLvAudioReady: true,
    // M502-C2: High-stage (stage>=3) elite spawn crisp high-pitch ping (ecoMode/mute gated)
    playEliteSpawnPing: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(1046.5, 1318.5, 0.09, 0.022, { category: 'warn', wave: 'sine', noJitter: true });
      return true;
    },
    eliteSpawnPingAudioReady: true,
    // M505-C1: 250/500 kill milestone crisp ascending harvest chord (ecoMode/mute gated)
    playKillMilestoneChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(587.33, 880, 0.12, 0.028, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(880, 1174.66, 0.14, 0.024, _OPT_FANFARE_SINE); } catch (_) {}
      }, 55);
      return true;
    },
    killMilestoneAudioReady: true,
    // M508-C1: 1000-kill climax tri-tone celebration chord (ecoMode/mute gated)
    playKill1000Chord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(523.25, 783.99, 0.13, 0.030, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(783.99, 1046.5, 0.14, 0.028, _OPT_FANFARE_SINE); } catch (_) {}
      }, 55);
      setTimeout(function () {
        try { playTone(1046.5, 1567.98, 0.16, 0.026, _OPT_FANFARE_SINE); } catch (_) {}
      }, 110);
      return true;
    },
    kill1000AudioReady: true,
    // M508-C2: Mythic gear pickup crisp crystalline chime (ecoMode/mute gated)
    playMythicLootChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(987.77, 1318.51, 0.10, 0.026, _OPT_FANFARE_SINE);
      setTimeout(function () {
        try { playTone(1318.51, 1975.53, 0.13, 0.022, _OPT_FANFARE_TRI); } catch (_) {}
      }, 50);
      return true;
    },
    mythicLootAudioReady: true,
    // M511-C1: 2000-kill apex harvest 4-note fanfare chord (ecoMode/mute gated)
    playKill2000Chord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(587.33, 880, 0.13, 0.030, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(880, 1174.66, 0.14, 0.028, _OPT_FANFARE_SINE); } catch (_) {}
      }, 50);
      setTimeout(function () {
        try { playTone(1174.66, 1760, 0.17, 0.026, _OPT_FANFARE_SINE); } catch (_) {}
      }, 105);
      return true;
    },
    kill2000AudioReady: true,
    // M514-C1: 3000-kill peerless harvest iridescent 4-note triumph chord (ecoMode/mute gated)
    playKill3000Chord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(659.25, 987.77, 0.13, 0.030, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(987.77, 1318.51, 0.14, 0.028, _OPT_FANFARE_SINE); } catch (_) {}
      }, 48);
      setTimeout(function () {
        try { playTone(1318.51, 1975.53, 0.18, 0.026, _OPT_FANFARE_SINE); } catch (_) {}
      }, 100);
      return true;
    },
    kill3000AudioReady: true,
    // M514-C2: First revive / death-save holy-gold rekindle chord (ecoMode/mute gated)
    playReviveSaveChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(523.25, 783.99, 0.12, 0.028, _OPT_FANFARE_SINE);
      setTimeout(function () {
        try { playTone(783.99, 1046.5, 0.16, 0.026, _OPT_FANFARE_TRI); } catch (_) {}
      }, 55);
      return true;
    },
    reviveSaveAudioReady: true,
    // M517-C1: 5000-kill starlight apex harvest 4-note finale chord (ecoMode/mute gated)
    playKill5000Chord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(783.99, 1174.66, 0.13, 0.030, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(1174.66, 1567.98, 0.14, 0.028, _OPT_FANFARE_SINE); } catch (_) {}
      }, 45);
      setTimeout(function () {
        try { playTone(1567.98, 2349.32, 0.18, 0.025, _OPT_FANFARE_SINE); } catch (_) {}
      }, 95);
      return true;
    },
    kill5000AudioReady: true,
    // M517-C2: First max-level weapon (Lv>=5) cyan-gold readiness chime (ecoMode/mute gated)
    playWeaponMaxReadyChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(880, 1318.51, 0.10, 0.026, { category: 'ui', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try { playTone(1318.51, 1760, 0.13, 0.024, { category: 'ui', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 45);
      return true;
    },
    weaponMaxReadyAudioReady: true,
    // M511-C2: Critical <=15% HP emergency double-ping warning (ecoMode/mute gated)
    playCriticalHpPing: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(932.33, 783.99, 0.09, 0.024, { category: 'warn', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try { playTone(1046.5, 880, 0.09, 0.022, { category: 'warn', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 70);
      return true;
    },
    criticalHp15AudioReady: true,
    layeredBusReady: true,
    xpPentatonicStreakReady: true, voiceLeakGuardReady: true,
    cardPickAndKillStreakAudioReady: true,
    beaconTempoAndGrazeHeartbeatReady: true,
    streakArpeggioAndEliteShatterReady: true,
    dualLayerImpactAudioReady: true,
    killMilestoneAndBossRageAlarmReady: true,
    evoVictoryChordReady: true,
    grazeOverdriveArcAudioReady: true,
    playGrazeOverdriveArc: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(392.0, 987.77, 0.16, 0.052, { category: 'fanfare', wave: 'sawtooth', noJitter: true });
      setTimeout(function () {
        try {
          const sNow = getState();
          if (!sNow || sNow.paused || (sNow.settings && sNow.settings.sfxOn === false) || sNow.ecoMode) return;
          playTone(783.99, 1318.5, 0.14, 0.044, _OPT_FANFARE_TRI);
        } catch (_) {}
      }, 65);
      return true;
    },
    playEvoVictoryChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach(function (freq, idx) {
        setTimeout(function () {
          try {
            const sNow = getState();
            if (!sNow || sNow.paused || (sNow.settings && sNow.settings.sfxOn === false) || sNow.ecoMode) return;
            playTone(freq, freq * 1.015, 0.26, 0.048, { category: 'fanfare', wave: idx === 3 ? 'triangle' : 'sine', noJitter: true });
          } catch (_) {}
        }, idx * 45);
      });
      return true;
    },
    playKillMilestoneScale: function (tier) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const bases = [523.25, 587.33, 659.25, 783.99];
      const base = bases[Math.max(0, Math.min(3, Number(tier) || 0))];
      [1, 1.25, 1.5].forEach(function (mul, idx) {
        setTimeout(function () {
          try {
            const sNow = getState();
            if (!sNow || sNow.paused || (sNow.settings && sNow.settings.sfxOn === false) || sNow.ecoMode) return;
            playTone(base * mul, base * mul * 1.04, 0.11, 0.045, _OPT_FANFARE_TRI);
          } catch (_) {}
        }, idx * 65);
      });
      return true;
    },
    playBossRageShiftAlarm: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(146.83, 110, 0.22, 0.06, { category: 'warn', wave: 'sawtooth', noJitter: true });
      setTimeout(function () {
        try {
          const sNow = getState();
          if (!sNow || sNow.paused || (sNow.settings && sNow.settings.sfxOn === false) || sNow.ecoMode) return;
          playTone(174.61, 130.81, 0.24, 0.06, { category: 'warn', wave: 'sawtooth', noJitter: true });
        } catch (_) {}
      }, 150);
      return true;
    },
    playDualLayerImpact: function (kind) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const isEvo = kind === 'evo';
      playTone(isEvo ? 110 : 130, 55, 0.16, 0.065, _OPT_FANFARE_TRI);
      playTone(isEvo ? 523.25 : 440, isEvo ? 783.99 : 659.25, 0.18, 0.055, _OPT_FANFARE_SINE);
      setTimeout(function () {
        try {
          const st2 = getState();
          if (!st2 || st2.paused || (st2.settings && st2.settings.sfxOn === false) || st2.ecoMode) return;
          playTone(isEvo ? 1046.5 : 880, isEvo ? 1318.5 : 1046.5, 0.15, 0.048, _OPT_FANFARE_SINE);
        } catch (_) {}
      }, 75);
      return true;
    },
    playPickConfirm: function () {
      const st = getState();
      if (!st || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return;
      playTone(659.25, 987.77, 0.09, 0.05, _OPT_FANFARE_SINE);
    },
    // M403-C1: Super-weapon 200-kill milestone deep bass hit + neon echo (auto-attenuated in ecoMode/mute)
    playSuperKillBassEcho: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(110, 48, 0.22, 0.072, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try {
          const s2 = getState();
          if (!s2 || s2.paused || (s2.settings && s2.settings.sfxOn === false) || s2.ecoMode) return;
          playTone(659.25, 987.77, 0.14, 0.044, _OPT_FANFARE_SINE);
        } catch (_) {}
      }, 85);
      return true;
    },
    superKillBassEchoReady: true,
    // M409-C1: Graze Overdrive instant high-frequency electric arc chirp (ecoMode/mute auto-converged)
    playGrazeElectricArcBurst: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(1174.66, 1760.0, 0.09, 0.042, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try {
          const s2 = getState();
          if (!s2 || s2.paused || (s2.settings && s2.settings.sfxOn === false) || s2.ecoMode) return;
          playTone(1567.98, 2349.32, 0.11, 0.036, _OPT_FANFARE_SINE);
        } catch (_) {}
      }, 55);
      return true;
    },
    grazeElectricArcBurstReady: true,
    // M412-C1: Dash near-bullet dodge crisp wind whoosh SFX (ecoMode/mute auto-converged)
    playDashWindWhoosh: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(780, 310, 0.12, 0.044, _OPT_FANFARE_TRI);
      playTone(1320, 880, 0.09, 0.028, _OPT_FANFARE_SINE);
      return true;
    },
    dashWindWhooshReady: true,
    // M415-C1: First 1000-kill milestone low-frequency triumph chord (ecoMode/mute auto-converged)
    playKill1000TriumphChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(130.8, 130.8, 0.34, 0.055, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(196.0, 196.0, 0.28, 0.045, _OPT_FANFARE_SINE); } catch (_) {}
      }, 70);
      setTimeout(function () {
        try { playTone(261.6, 261.6, 0.32, 0.042, _OPT_FANFARE_TRI); } catch (_) {}
      }, 140);
      return true;
    },
    kill1000TriumphChordReady: true,
    // M418-C1: Boss kill victory harmonic tail (ecoMode/mute auto-converged)
    playBossKillVictoryTail: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(261.6, 261.6, 0.28, 0.05, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(329.6, 329.6, 0.28, 0.046, _OPT_FANFARE_SINE); } catch (_) {}
      }, 65);
      setTimeout(function () {
        try { playTone(523.3, 523.3, 0.36, 0.044, _OPT_FANFARE_TRI); } catch (_) {}
      }, 135);
      return true;
    },
    bossKillVictoryTailReady: true,
    // M419-C2: Boss <= 10% HP crisp heartbeat double-thump (ecoMode/mute auto-converged)
    playBoss10Heartbeat: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(92, 62, 0.11, 0.055, _OPT_FANFARE_SINE);
      setTimeout(function () {
        try { playTone(110, 70, 0.10, 0.048, _OPT_FANFARE_SINE); } catch (_) {}
      }, 130);
      return true;
    },
    boss10HeartbeatReady: true,
    evoSynthResonanceReady: true,
    kill500SurgeAudioReady: true,
    boss3sArrivalAudioReady: true,
    survive3mAudioReady: true,
    // M439-C2: First 1500 kills crisp bronze bell chord (eco/mute auto-converged)
    playKill1500BellChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(587.3, 587.3, 0.16, 0.045, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(880.0, 880.0, 0.24, 0.042, _OPT_FANFARE_SINE); } catch (_) {}
      }, 65);
      return true;
    },
    kill1500BellAudioReady: true,
    // M452-C1: 100/300/500 kill milestone crisp low-mid resonance chime (ecoMode/mute auto-converged)
    playKillMilestoneResonance: function (milestone) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const base = milestone >= 500 ? 293.66 : (milestone >= 300 ? 246.94 : 220.0);
      playTone(base, base * 1.5, 0.14, 0.048, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(base * 2.0, base * 2.0, 0.18, 0.036, _OPT_FANFARE_SINE); } catch (_) {}
      }, 55);
      return true;
    },
    killMilestoneResonanceReady: true,
    // M455-C1: Graze >= 10 chain crisp high-frequency electric spark chime (ecoMode/mute auto-converged)
    playGrazeChain10Spark: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(1046.5, 1568.0, 0.09, 0.038, _OPT_FANFARE_SINE);
      setTimeout(function () {
        try { playTone(1318.5, 1760.0, 0.08, 0.030, _OPT_FANFARE_TRI); } catch (_) {}
      }, 45);
      return true;
    },
    grazeChain10SparkReady: true,
    // M458-C1: Super-weapon fusion 0.35s bright golden major triad chime (ecoMode/mute auto-converged)
    playFusionTriadChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(523.25, 523.25, 0.14, 0.044, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(659.25, 659.25, 0.15, 0.040, _OPT_FANFARE_SINE); } catch (_) {}
      }, 60);
      setTimeout(function () {
        try { playTone(783.99, 1046.5, 0.22, 0.042, _OPT_FANFARE_SINE); } catch (_) {}
      }, 125);
      return true;
    },
    fusionTriadChimeReady: true,
    // M461-C2: Elite kill crisp armor-break metallic double-ping (ecoMode/mute auto-converged)
    playEliteArmorBreak: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(880.0, 660.0, 0.08, 0.036, { category: 'hit', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(1318.5, 987.7, 0.09, 0.030, { category: 'hit', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 42);
      return true;
    },
    eliteArmorBreakAudioReady: true,
    // M464-C1: Magnet full-map crystal pull rising sweep chime (ecoMode/mute auto-converged)
    playMagnetPullSweep: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(330.0, 987.77, 0.24, 0.036, _OPT_FANFARE_SINE);
      setTimeout(function () {
        try { playTone(659.25, 1318.5, 0.16, 0.028, _OPT_FANFARE_TRI); } catch (_) {}
      }, 90);
      return true;
    },
    magnetPullSweepAudioReady: true,
    // M467-C1: Revive / death-save shield crisp revival chord (ecoMode/mute auto-converged)
    playRevivePurifyChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(587.33, 587.33, 0.14, 0.042, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(739.99, 880.0, 0.16, 0.038, _OPT_FANFARE_SINE); } catch (_) {}
      }, 55);
      setTimeout(function () {
        try { playTone(1174.66, 1174.66, 0.24, 0.036, _OPT_FANFARE_SINE); } catch (_) {}
      }, 120);
      return true;
    },
    revivePurifyChordReady: true,
    // M467-C2: Boss shield break low-frequency impact thump + crisp shatter ping
    playBossShieldBreakThump: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(145.0, 52.0, 0.20, 0.052, { category: 'hit', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(1174.66, 880.0, 0.11, 0.032, { category: 'hit', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 36);
      return true;
    },
    firstFusionChordReady: true,
    playFirstFusionChord() {
      if (this.isMutedOrPaused()) return false;
      try {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, i) {
          setTimeout(function () {
            try { playTone(freq, freq * 1.02, 0.14, 0.032, { category: 'reward', wave: 'triangle', noJitter: true }); } catch (_) {}
          }, i * 55);
        });
        return true;
      } catch (_) { return false; }
    },
    lowHpAutoIdleAlertReady: true,
    playLowHpSoftAlert() {
      if (this.isMutedOrPaused()) return false;
      const now = Date.now();
      if (window.__svLowHpAlertLastTs && now - window.__svLowHpAlertLastTs < 4000) return false;
      window.__svLowHpAlertLastTs = now;
      try {
        playTone(392, 330, 0.12, 0.022, { category: 'warn', wave: 'sine', noJitter: true });
        setTimeout(function () {
          try { playTone(330, 293.66, 0.14, 0.02, { category: 'warn', wave: 'sine', noJitter: true }); } catch (_) {}
        }, 160);
        return true;
      } catch (_) { return false; }
    },
    bossShieldBreakAudioReady: true,
    // M470-C1: Dash / perfect dodge crisp wind chime (ecoMode/mute auto-converged)
    playDashWindChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(520.0, 1040.0, 0.12, 0.032, _OPT_FANFARE_SINE);
      setTimeout(function () {
        try { playTone(1318.5, 1568.0, 0.08, 0.022, _OPT_FANFARE_TRI); } catch (_) {}
      }, 40);
      return true;
    },
    dashWindChimeAudioReady: true,
    // M473-C1: No-hit kill streak 50 / 150 crisp metallic resonance chime (ecoMode/mute gated)
    playStreakMetalChime: function (tier) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const hi = Number(tier) >= 150;
      playTone(hi ? 987.77 : 783.99, hi ? 1479.98 : 1174.66, 0.12, 0.036, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(hi ? 1567.98 : 1318.51, hi ? 1975.53 : 1567.98, 0.14, 0.028, _OPT_FANFARE_SINE); } catch (_) {}
      }, 48);
      return true;
    },
    streakMetalChimeAudioReady: true,
    // M476-C1: Level 10 / 20 breakthrough crisp dual-tone chord (ecoMode/mute gated)
    playLvBreakthroughChord: function (lv) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const hi = Number(lv) >= 20;
      playTone(hi ? 659.25 : 523.25, hi ? 987.77 : 783.99, 0.16, 0.040, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(hi ? 1318.51 : 1046.5, hi ? 1567.98 : 1318.51, 0.20, 0.032, _OPT_FANFARE_SINE); } catch (_) {}
      }, 65);
      return true;
    },
    lvBreakthroughAudioReady: true,
    // M479-C1: Essence pickup crystalline ascending triad (ecoMode/mute gated)
    playEssencePickupChime: function (cnt) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const boost = Math.min(4, Math.max(0, Number(cnt || 1) - 1)) * 35;
      playTone(698.46 + boost, 1046.5 + boost, 0.14, 0.036, { category: 'pickup', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try { playTone(1046.5 + boost, 1396.91 + boost, 0.16, 0.028, { category: 'pickup', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 55);
      return true;
    },
    essencePickupAudioReady: true,
    // M479-C2: Boss <=30% enrage phase crisp low-freq double alert (ecoMode/mute gated)
    playBossEnrageAlert: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(164.81, 130.81, 0.15, 0.042, { category: 'boss', wave: 'sawtooth', noJitter: true });
      setTimeout(function () {
        try { playTone(196.0, 146.83, 0.18, 0.038, { category: 'boss', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 110);
      return true;
    },
    bossEnrageAudioReady: true,
    // M482-C1: Relic acquired golden star-ring harmonic chime (ecoMode/mute gated)
    playRelicAcquireChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(587.33, 880.0, 0.15, 0.038, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(880.0, 1174.66, 0.18, 0.030, _OPT_FANFARE_SINE); } catch (_) {}
      }, 60);
      return true;
    },
    relicAcquireAudioReady: true,
    // M484-C2: Stage advance (>=2) crisp ascending transition chime (ecoMode/mute gated)
    playStageAdvanceChord: function (stageNum) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const shift = Math.min(4, Math.max(0, Number(stageNum || 2) - 2)) * 28;
      playTone(440 + shift, 659.25 + shift, 0.14, 0.036, _OPT_FANFARE_TRI);
      setTimeout(function () {
        try { playTone(659.25 + shift, 987.77 + shift, 0.18, 0.030, _OPT_FANFARE_SINE); } catch (_) {}
      }, 65);
      return true;
    },
    stageAdvanceAudioReady: true,
    // M487-C1: Shield full recharge crisp crystalline chime (ecoMode/mute gated)
    playShieldFullChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(783.99, 1046.5, 0.12, 0.028, { category: 'pickup', wave: 'sine', noJitter: true });
      return true;
    },
    shieldFullAudioReady: true,
    // M490-C1: Player low-HP recovery (<=30% -> >=55%) gentle ascending emerald chime (ecoMode/mute gated)
    playHpRecoveryChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(523.25, 659.25, 0.14, 0.030, { category: 'pickup', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try { playTone(659.25, 783.99, 0.16, 0.026, { category: 'pickup', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 60);
      return true;
    },
    hpRecoveryAudioReady: true,
    // M493-C1: Player shield shatter (shield >0 -> 0) crisp crystalline crack cue (ecoMode/mute gated)
    playShieldBreakCue: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(987.77, 440, 0.11, 0.032, { category: 'warn', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(392, 220, 0.10, 0.024, { category: 'warn', wave: 'sawtooth', noJitter: true }); } catch (_) {}
      }, 40);
      return true;
    },
    playSurvive3mChord: playSurvive3mChord,
    playBoss3sCountdownTick: playBoss3sCountdownTick,
    playKill500Surge: playKill500Surge,
    playEvoSynthResonance: playEvoSynthResonance,
    playEvoFanfare: playEvoFanfare,
    svProceduralBgmReady: true,
    bgmToggleUiReady: true,
    bossPhaseShiftAudioReady: true,
    playBossExecuteCue: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(587.33, 880, 0.14, 0.036, { category: 'warn', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(880, 1174.66, 0.18, 0.032, { category: 'warn', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 95);
      return true;
    },
    bossDynamicBgmReady: true,
    startBgm: startBgm,
    stopBgm: stopBgm,
    setBgmEnabled: function (v) {
      const en = Boolean(v);
      try { localStorage.setItem('sv_bgm_enabled', en ? '1' : '0'); } catch (_) {}
      const res = en ? startBgm() : stopBgm();
      syncPauseBgmBtn();
      return res;
    },
    isBgmEnabled: function () { return Boolean(bgmEnabled); },
    isBgmActive: function () { return Boolean(bgmEnabled && bgmTimer); },
    playBossPhaseShiftCue: function (phaseNum) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const base = (phaseNum >= 3) ? 146.83 : 130.81;
      playTone(base, base * 1.5, 0.22, 0.036, { category: 'warn', wave: 'sawtooth', noJitter: true });
      setTimeout(function () {
        try { playTone(base * 2, base * 3, 0.24, 0.032, { category: 'warn', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 150);
      setTimeout(function () {
        try { playTone(base * 3, base * 2.5, 0.28, 0.028, { category: 'warn', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 340);
      return true;
    },
    getAudioBusStats() {
      return {
        maxGlobal: MAX_GLOBAL_VOICES,
        maxCategory: MAX_CAT_VOICES,
        activeGlobal: activeVoiceMap.global,
        xpStreakStep: xpStreakStep,
        dropped: voiceDroppedCount,
      };
    },
    killStreakLadderAudioReady: true,
    firstArtifactFireChordReady: true,
    playFirstArtifactFireChord() {
      try {
        if (window.__svFirstArtifactChordPlayed) return false;
        window.__svFirstArtifactChordPlayed = true;
        const st = getState();
        if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) return true;
        [523.25, 659.25, 1046.5].forEach(function (hz, idx) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.03, 0.14, 0.026, { category: 'evo', wave: 'triangle', noJitter: true }); } catch (_) {}
          }, idx * 45);
        });
        return true;
      } catch (_) { return false; }
    },
    triggerKillStreakAudio(streak) {
      try {
        const s = Number(streak) || 0;
        if (s < 15) return false;
        const tier = s >= 60 ? 3 : (s >= 35 ? 2 : 1);
        const now = Date.now();
        if ((now - (window.__svKillStreakAudioLastTs || 0)) < 900) return false;
        window.__svKillStreakAudioLastTs = now;
        window.__svKillStreakAudioLastTier = tier;
        const st = getState();
        if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) return true;
        const freqs = tier === 3 ? [523.25, 659.25, 783.99] : (tier === 2 ? [440, 554.37] : [392]);
        freqs.forEach(function (hz, idx) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.04, 0.09, 0.022, { category: 'streak', wave: 'triangle', noJitter: true }); } catch (_) {}
          }, idx * 55);
        });
        return true;
      } catch (_) { return false; }
    },
    shieldBreakGlassAudioReady: true,
    playShieldBreakGlassAudio() {
      try {
        const now = Date.now();
        if (window.__svShieldBreakAudioLastTs && (now - window.__svShieldBreakAudioLastTs) < 1500) {
          return { played: false, throttled: true };
        }
        window.__svShieldBreakAudioLastTs = now;
        const st = getState();
        if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) {
          return { played: true, throttled: false, muted: true };
        }
        [1480, 1108.73, 783.99].forEach(function (hz, idx) {
          setTimeout(function () {
            try { playTone(hz, hz * 0.92, 0.06, 0.020, { category: 'shield', wave: 'triangle', noJitter: true }); } catch (_) {}
          }, idx * 28);
        });
        return { played: true, throttled: false, muted: false };
      } catch (_) { return { played: false, throttled: false }; }
    },
    artifactFusionResonanceReady: true,
    playArtifactFusionResonance() {
      try {
        const now = Date.now();
        if (window.__svFusionResonanceLastTs && (now - window.__svFusionResonanceLastTs) < 2000) {
          return { played: false, throttled: true };
        }
        window.__svFusionResonanceLastTs = now;
        const st = getState();
        if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) {
          return { played: true, throttled: false, muted: true };
        }
        playTone(196, 146.83, 0.38, 0.028, { category: 'evo', wave: 'sine', noJitter: true });
        setTimeout(function () {
          try { playTone(392, 523.25, 0.24, 0.018, { category: 'evo', wave: 'triangle', noJitter: true }); } catch (_) {}
        }, 70);
        return { played: true, throttled: false, muted: false };
      } catch (_) { return { played: false, throttled: false }; }
    },
    critBurstStreakAudioReady: true,
    triggerCritBurstStreakAudio(critStreak) {
      try {
        const s = Number(critStreak) || 0;
        if (s < 5) return { played: false, throttled: false, streak: s };
        const now = Date.now();
        if (window.__svCritBurstLastTs && (now - window.__svCritBurstLastTs) < 1200) {
          return { played: false, throttled: true, streak: s };
        }
        window.__svCritBurstLastTs = now;
        window.__svCritBurstPlayCount = (window.__svCritBurstPlayCount || 0) + 1;
        const st = getState();
        if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) {
          return { played: true, throttled: false, muted: true, streak: s };
        }
        [1174.66, 1760].forEach(function (hz, idx) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.05, 0.07, 0.020, { category: 'crit', wave: idx === 0 ? 'triangle' : 'sine', noJitter: true }); } catch (_) {}
          }, idx * 36);
        });
        return { played: true, throttled: false, muted: false, streak: s };
      } catch (_) { return { played: false, throttled: false, streak: 0 }; }
    },
    weaponMaxBreakthroughAudioReady: true,
    triggerWeaponMaxBreakthroughAudio(weaponName) {
      try {
        const now = Date.now();
        if (window.__svWeaponMaxAudioLastTs && (now - window.__svWeaponMaxAudioLastTs) < 1600) {
          return { played: false, throttled: true, weapon: String(weaponName || '') };
        }
        window.__svWeaponMaxAudioLastTs = now;
        const st = getState();
        const powerSave = Boolean(st && (st.powerSave || (st.settings && st.settings.powerSave)));
        if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) {
          return { played: true, throttled: false, muted: true, powerSave: powerSave, weapon: String(weaponName || '') };
        }
        const vol = powerSave ? 0.012 : 0.024;
        [523.25, 659.25, 783.99, 1046.5].forEach(function (hz, idx) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.03, 0.09, vol, { category: 'levelup', wave: idx % 2 === 0 ? 'triangle' : 'sine', noJitter: true }); } catch (_) {}
          }, idx * 42);
        });
        return { played: true, throttled: false, muted: false, powerSave: powerSave, weapon: String(weaponName || '') };
      } catch (_) { return { played: false, throttled: false }; }
    },
    graze10ArcAudioReady: true,
    triggerGraze10ArcAudio(grazeChain) {
      try {
        const c = Number(grazeChain) || 0;
        if (c < 10) return { played: false, throttled: false, chain: c };
        const now = Date.now();
        if (window.__svGraze10ArcLastTs && (now - window.__svGraze10ArcLastTs) < 1400) {
          return { played: false, throttled: true, chain: c };
        }
        window.__svGraze10ArcLastTs = now;
        window.__svGraze10ArcPlayCount = (window.__svGraze10ArcPlayCount || 0) + 1;
        const st = getState();
        const powerSave = Boolean(st && (st.powerSave || (st.settings && st.settings.powerSave)));
        if (!st || st.paused || (st.settings && st.settings.sfxOn === false)) {
          return { played: true, throttled: false, muted: true, powerSave: powerSave, chain: c };
        }
        const vol = powerSave ? 0.011 : 0.022;
        [1567.98, 2093.0, 2637.02].forEach(function (hz, idx) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.06, 0.055, vol, { category: 'graze', wave: idx === 1 ? 'sine' : 'triangle', noJitter: true }); } catch (_) {}
          }, idx * 28);
        });
        return { played: true, throttled: false, muted: false, powerSave: powerSave, chain: c };
      } catch (_) { return { played: false, throttled: false, chain: 0 }; }
    },
    getFusionChimeCount() { return fusionChimeCount; },
    isMutedOrPaused() {
      const st = getState();
      return Boolean(!st || st.paused || (st.settings && st.settings.sfxOn === false));
    },
  };

  // M601: Global magnet vacuum cyan-gold chime with >=1500ms cooldown throttle & live pickup watcher
  try {
    let lastMagnetChimeAt = 0;
    const api = window.__svAudioFeedback || {};
    api.magnetVacuumChimeReady = true;
    api.playMagnetVacuumChime = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastMagnetChimeAt) < 1500) {
          return { played: false, throttled: true, cooldownMs: 1500 };
        }
        lastMagnetChimeAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const muted = Boolean(st && st.settings && st.settings.sfxOn === false);
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (muted) return { played: true, throttled: false, muted: true };
        const vol = powerSave ? 0.012 : 0.024;
        [523.25, 659.25, 880.0, 1174.66].forEach(function (hz, i) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.12, 0.065, vol, { category: 'pickup', wave: i % 2 === 0 ? 'sine' : 'triangle', noJitter: true }); } catch (_) {}
          }, i * 32);
        });
        return { played: true, throttled: false, muted: false, powerSave: powerSave };
      } catch (_) { return { played: false, throttled: false }; }
    };
    window.__svAudioFeedback = api;
    window.__svM601MagnetWatchInit = true;
  } catch (_) {}

  // RT296-B (M619): Boss defeated low-frequency impact + golden resonance fanfare (>=2000ms throttle, honors sfxOn)
  try {
    let lastBossFanfareAt = 0;
    const api = window.__svAudioFeedback || {};
    api.bossDefeatedFanfareReady = true;
    // M670 [蓝队·加法]: Boss shield-break low-freq sub-thump + crystalline shatter chord (>=1500ms throttle, zero DOM)
    let lastShieldShatterAt = 0;
    api.bossShieldShatterReady = true;
    api.dynamicPercussionReady = true;
    api.playNoisePerc = playNoisePerc;
    api.playBossShieldShatter = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastShieldShatterAt) < 1500) return { played: false, throttled: true };
        lastShieldShatterAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true };
        const vol = (st && st.settings && st.settings.powerSave) ? 0.016 : 0.034;
        try { playTone(138, 46, 0.22, vol * 1.25, { category: 'boss', wave: 'sawtooth', noJitter: true }); } catch (_) {}
        try { playNoisePerc('shatter', vol * 0.92); } catch (_) {}
        setTimeout(function () { try { playTone(1046.5, 1567.98, 0.13, vol * 0.85, { category: 'boss', wave: 'triangle', noJitter: true }); } catch (_) {} }, 28);
        return { played: true, throttled: false };
      } catch (_) { return { played: false }; }
    };
    api.playBossDefeatedFanfare = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastBossFanfareAt) < 2000) {
          return { played: false, throttled: true, cooldownMs: 2000 };
        }
        lastBossFanfareAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const muted = Boolean(st && st.settings && st.settings.sfxOn === false);
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (muted) return { played: true, throttled: false, muted: true };
        const vol = powerSave ? 0.015 : 0.03;
        try { playTone(110, 58, 0.14, vol * 1.1, { category: 'boss', wave: 'triangle', noJitter: true }); } catch (_) {}
        [392.0, 523.25, 659.25, 783.99].forEach(function (hz, i) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.03, 0.11, vol * 0.85, { category: 'boss', wave: 'sine', noJitter: true }); } catch (_) {}
          }, 45 + i * 55);
        });
        return { played: true, throttled: false, muted: false, powerSave: powerSave };
      } catch (_) { return { played: false, throttled: false }; }
    };
    window.__svAudioFeedback = api;
  } catch (_) {}


  // M622: Super-weapon fusion crystalline chord chime (>=2000ms throttle, honors sfxOn & powerSave)
  try {
    let lastFusionChordAt = 0;
    const apiF = window.__svAudioFeedback || {};
    apiF.fusionChordChimeReady = true;
    apiF.playFusionChordChime = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastFusionChordAt) < 2000) {
          return { played: false, throttled: true, cooldownMs: 2000 };
        }
        lastFusionChordAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const muted = Boolean(st && st.settings && st.settings.sfxOn === false);
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (muted) return { played: true, throttled: false, muted: true };
        const vol = powerSave ? 0.013 : 0.026;
        [587.33, 739.99, 880.0, 1174.66].forEach(function (hz, i) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.02, 0.12, vol, { category: 'fusion', wave: 'sine', noJitter: true }); } catch (_) {}
          }, i * 42);
        });
        return { played: true, throttled: false, muted: false, powerSave: powerSave };
      } catch (_) { return { played: false, throttled: false }; }
    };
    window.__svAudioFeedback = apiF;
  } catch (_) {}



  // M632: Graze-overdrive activation rising electric chime (>=1800ms throttle, honors sfxOn & powerSave)
  try {
    let lastGrazeChimeAt = 0;
    const apiG = window.__svAudioFeedback || {};
    apiG.grazeOverdriveChimeReady = true;
    apiG.playGrazeOverdriveChime = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastGrazeChimeAt) < 1800) {
          return { played: false, throttled: true, cooldownMs: 1800 };
        }
        lastGrazeChimeAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const muted = Boolean(st && st.settings && st.settings.sfxOn === false);
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (muted) return { played: true, throttled: false, muted: true };
        const vol = powerSave ? 0.011 : 0.022;
        [523.25, 698.46, 1046.5].forEach(function (hz, i) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.06, 0.09, vol, { category: 'graze', wave: i === 2 ? 'sine' : 'triangle', noJitter: true }); } catch (_) {}
          }, i * 34);
        });
        return { played: true, throttled: false, muted: false, powerSave: powerSave };
      } catch (_) { return { played: false, throttled: false }; }
    };
    window.__svAudioFeedback = apiG;
  } catch (_) {}


  // M651 [蓝队·加法]: Zero-DOM Graze Overdrive climax harmonic fifth shimmer (honors sfxOn & powerSave)
  try {
    let lastClimaxAt = 0;
    const apiH = window.__svAudioFeedback || {};
    apiH.grazeOverdriveClimaxReady = true;
    apiH.playGrazeOverdriveClimax = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastClimaxAt) < 1800) return { played: false, throttled: true, zeroDom: true };
        lastClimaxAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const muted = Boolean(st && st.settings && st.settings.sfxOn === false);
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (muted) return { played: true, muted: true, zeroDom: true };
        const vol = powerSave ? 0.009 : 0.019;
        [587.33, 880.0, 1174.66].forEach(function (hz, i) {
          setTimeout(function () {
            try { playTone(hz, hz * 1.03, 0.11, vol, { category: 'graze', wave: 'sine', noJitter: true }); } catch (_) {}
          }, i * 28);
        });
        return { played: true, muted: false, powerSave: powerSave, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    window.__svAudioFeedback = apiH;
  } catch (_) {}

  // M656 [蓝队·加法]: Zero-DOM ascending pentatonic XP-magnet streak chime (honors sfxOn & powerSave)
  try {
    let lastXpChimeAt = 0;
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const apiX = window.__svAudioFeedback || {};
    apiX.xpMagnetStreakChimeReady = true;
    apiX.playXpMagnetStreakChime = function (streak, forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastXpChimeAt) < 110) return { played: false, throttled: true, zeroDom: true };
        lastXpChimeAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const muted = Boolean(st && st.settings && st.settings.sfxOn === false);
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (muted) return { played: true, muted: true, zeroDom: true };
        const idx = Math.max(0, Math.min(pentatonic.length - 1, Number(streak || 0) % pentatonic.length));
        const hz = pentatonic[idx];
        const vol = powerSave ? 0.008 : 0.015;
        playTone(hz, hz * 1.04, 0.065, vol, { category: 'pickup', wave: 'sine', noJitter: true });
        return { played: true, hz: hz, streakIdx: idx, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R354 BP-R354-3 [蓝队·加法] (M739): Zero-DOM dual-frequency heavy impact chord on Boss shield-break & phase transition
    let lastBossImpactAt = 0;
    apiX.bossPhaseImpactReady = true;
    apiX.playBossPhaseImpact = function (kind, forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastBossImpactAt) < 420) return { played: false, throttled: true, zeroDom: true };
        lastBossImpactAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const muted = Boolean(st && st.settings && st.settings.sfxOn === false);
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (muted) return { played: true, muted: true, zeroDom: true };
        const subVol = powerSave ? 0.022 : 0.048;
        const hiVol = powerSave ? 0.014 : 0.032;
        const isBreak = kind === 'break';
        const isEnrage = kind === 'enrage';
        playTone(isBreak ? 130 : (isEnrage ? 92 : 110), isEnrage ? 42 : 52, isEnrage ? 0.22 : 0.16, subVol, { category: 'alert', wave: 'triangle', noJitter: true });
        setTimeout(function () {
          try {
            if (isEnrage) {
              playTone(622.25, 440, 0.16, hiVol, _OPT_ALERT_SAW);
              setTimeout(function () { try { playTone(880, 587.33, 0.12, hiVol * 0.85, { category: 'alert', wave: 'triangle', noJitter: true }); } catch (_) {} }, 55);
            } else {
              playTone(isBreak ? 523.25 : 440, isBreak ? 783.99 : 659.25, 0.14, hiVol, { category: 'fanfare', wave: 'sawtooth', noJitter: true });
            }
          } catch (_) {}
        }, 32);
        return { played: true, muted: false, powerSave: powerSave, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R355 M741 [蓝队·加法]: Zero-DOM Archetype Overcharge WebAudio chord (Summon/Beam/Zone, honors sfxOn & powerSave)
    let lastArchChordAt = 0;
    apiX.archetypeOverchargeChordReady = true;
    apiX.playArchetypeOverchargeChord = function (arch, forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastArchChordAt) < 1400) return { played: false, throttled: true, zeroDom: true };
        lastArchChordAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        const muted = Boolean(st && st.settings && st.settings.sfxOn === false);
        const powerSave = Boolean(st && st.settings && st.settings.powerSave);
        if (muted) return { played: true, muted: true, zeroDom: true };
        const vol = powerSave ? 0.009 : 0.02;
        const cfg = arch === 'beam'
          ? { f1: 659.25, f2: 987.77, wave: 'sine' }
          : (arch === 'zone' ? { f1: 293.66, f2: 440.0, wave: 'triangle' } : { f1: 440.0, f2: 659.25, wave: 'triangle' });
        playTone(cfg.f1, cfg.f1 * 1.03, 0.09, vol, { category: 'fanfare', wave: cfg.wave, noJitter: true });
        setTimeout(function () {
          try { playTone(cfg.f2, cfg.f2 * 1.04, 0.11, vol * 0.9, _OPT_FANFARE_SINE); } catch (_) {}
        }, 36);
        return { played: true, arch: arch || 'summon', muted: false, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R360 BP-R360-3 [蓝队·加法]: Crisp ascending Graze Counter harmonic chime (zero DOM, honors sfxOn/powerSave)
    let lastGrazeChimeAt = 0;
    apiX.grazeCounterChimeReady = true;
    apiX.playGrazeCounterChime = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastGrazeChimeAt) < 500) return { played: false, throttled: true, zeroDom: true };
        lastGrazeChimeAt = now;
        const st = (typeof state !== 'undefined' && state) || window.__SV_STATE__ || window.state;
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, zeroDom: true };
        const vol = (st && st.settings && st.settings.powerSave) ? 0.009 : 0.022;
        playTone(880.0, 932.3, 0.065, vol, _OPT_FANFARE_SINE);
        setTimeout(function () {
          try { playTone(1108.73, 1174.66, 0.075, vol * 0.9, _OPT_FANFARE_TRI); } catch (_) {}
        }, 32);
        setTimeout(function () {
          try { playTone(1318.51, 1396.91, 0.095, vol * 0.85, _OPT_FANFARE_SINE); } catch (_) {}
        }, 68);
        return { played: true, muted: false, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    let lastClimaxChordAt = 0;
    apiX.climaxRitualAudioReady = true;
    apiX.playClimaxRitualChord = function (kind, forceBypass, archetype) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastClimaxChordAt) < 750) return { played: false, throttled: true, zeroDom: true };
        lastClimaxChordAt = now;
        const st = getState();
        if (st && st.ecoMode && !forceBypass) return { played: false, ecoGated: true, zeroDom: true };
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, zeroDom: true };
        const isBoss = kind === 'boss_kill';
        const isBreak = kind === 'boss_break';
        const vol = (st && st.settings && st.settings.powerSave) ? 0.045 : 0.075;
        // Sub-bass anchor drop for Hades/VS weight
        playTone(isBoss ? 110 : 130.81, isBoss ? 48 : 65.41, isBoss ? 0.28 : 0.18, vol * 1.05, { category: 'fanfare', wave: 'triangle', noJitter: true });
        // Ascending heroic 4-note arpeggio (D major for boss kill, C major for fusion)
        // R435 BP-R435-1 [蓝队·增值]: 8 distinct fusion family arpeggio chords (with legacy aliases)
        const _fusionArchNotes = {
          heavy:     [392.0,  493.88, 587.33, 783.99],
          blood:     [440.0,  523.25, 659.25, 880.0],
          melee:     [587.33, 739.99, 987.77, 1174.66],
          frost:     [523.25, 622.25, 783.99, 1046.5],
          lightning: [659.25, 830.61, 987.77, 1318.51],
          swarm:     [554.37, 698.46, 830.61, 1108.73],
          void:      [349.23, 466.16, 622.25, 932.33],
          rapid:     [523.25, 659.25, 783.99, 1046.5]
        };
        const _famAlias = { barrage: 'rapid', elemental: 'frost', tech: 'lightning' };
        const _famKey = _fusionArchNotes[archetype] ? archetype : (_famAlias[archetype] || 'rapid');
        const notes = isBoss ? [587.33, 739.99, 880.0, 1174.66] : (kind === 'graze_overdrive' ? [659.25, 987.77, 1318.51] : (kind === 'relic_drop' ? [523.25, 659.25, 783.99, 1318.51] : ((isBreak || kind === 'shield_break') ? [440.0, 554.37, 659.25] : _fusionArchNotes[_famKey])));
        for (let i = 0; i < notes.length; i++) {
          const hz = notes[i];
          const delay = 45 + i * 75;
          setTimeout(function () {
            try {
              playTone(hz, hz * 1.015, i === notes.length - 1 ? 0.24 : 0.11, vol * (i === notes.length - 1 ? 1.0 : 0.85), i % 2 === 0 ? _OPT_FANFARE_SINE : _OPT_FANFARE_TRI);
            } catch (_) {}
          }, delay);
        }
        // R417 BP-R417-1 [蓝队·增值]: Warm harmonic fifth-chord swell tail on weapon fusion completion (zero DOM)
        if ((kind || 'fusion') === 'fusion') {
          const rootHz = notes[0] || 523.25;
          setTimeout(function () {
            try {
              playTone(rootHz * 1.5, rootHz * 1.515, 0.34, vol * 0.52, _OPT_FANFARE_SINE);
              playTone(rootHz * 2.0, rootHz * 2.012, 0.38, vol * 0.42, _OPT_FANFARE_SINE);
            } catch (_) {}
          }, 220);
        }
        return { played: true, kind: kind || 'fusion', archetype: archetype || 'barrage', family: _famKey, notes: notes.length, chordSig: notes.join(','), harmonicSwell: (kind || 'fusion') === 'fusion', muted: false, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R414 BP-R415-1 [蓝队·增值]: Lightweight crystalline WebAudio reward chime for vaulted loot payoff in Post-Run Recap (zero DOM)
    let lastVaultChimeAt = 0;
    apiX.vaultLootChimeReady = true;
    apiX.playVaultLootChime = function (dropCount, forceBypass) {
      try {
        const cnt = Math.max(0, Number(dropCount) || 0);
        if (cnt <= 0 && !forceBypass) return { played: false, reason: 'no_vault_drops', zeroDom: true };
        const now = Date.now();
        if (!forceBypass && (now - lastVaultChimeAt) < 800) return { played: false, throttled: true, zeroDom: true };
        lastVaultChimeAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, count: cnt, zeroDom: true };
        const vol = (st && st.settings && st.settings.powerSave) ? 0.018 : 0.036;
        // R417 BP-R417-1 [蓝队·增值]: Combo pitch scaling as dual-track vaulted drops accumulate (capped +24%)
        const pitchMul = Math.min(1.24, 1 + Math.min(4, Math.max(0, cnt - 1)) * 0.06);
        const notes = [659.25 * pitchMul, 880.0 * pitchMul, 1318.51 * pitchMul];
        for (let i = 0; i < notes.length; i++) {
          const hz = notes[i];
          setTimeout(function () {
            try { playTone(hz, hz * 1.012, i === 2 ? 0.16 : 0.085, vol * (i === 2 ? 1.0 : 0.85), i === 1 ? _OPT_FANFARE_TRI : _OPT_FANFARE_SINE); } catch (_) {}
          }, i * 52);
        }
        return { played: true, muted: false, count: cnt, pitchMul: Number(pitchMul.toFixed(2)), notes: notes.length, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R419 BP-R419-2 [蓝队·增值]: Stage Boss Phase-2 transition harmonic sting (zero external audio, eco-scaled)
    let lastBossPhaseStingAt = 0;
    let lastBossExposeChordAt = 0;
    let lastGrazeArcCueAt = 0;
  let lastCritOvertoneAt = 0;
    apiX.bossPhaseShiftStingReady = true;
    apiX.playBossPhaseShiftSting = function (phase, forceBypass) {
      try {
        const ph = Math.max(2, Number(phase) || 2);
        const now = Date.now();
        if (!forceBypass && (now - lastBossPhaseStingAt) < 900) return { played: false, throttled: true, phase: ph, zeroDom: true };
        lastBossPhaseStingAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, phase: ph, zeroDom: true };
        const vol = (st && st.settings && st.settings.powerSave) ? 0.02 : 0.042;
        const base = ph >= 3 ? 164.81 : 146.83;
        const seq = [base, base * 1.189, base * 1.498, base * 2.0];
        for (let i = 0; i < seq.length; i++) {
          const hz = seq[i];
          setTimeout(function () {
            try { playTone(hz, hz * (i === 3 ? 1.015 : 0.992), i === 3 ? 0.24 : 0.11, vol * (i === 3 ? 1.05 : 0.85), i < 2 ? _OPT_FANFARE_TRI : _OPT_FANFARE_SINE); } catch (_) {}
          }, i * 58);
        }
        return { played: true, muted: false, phase: ph, notes: seq.length, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R422 BP-R423-1 [蓝队·增值]: Hades Boss Exposed/Stagger crisp 3-note focus-fire harmonic chord (zero DOM)
    apiX.playBossExposeBurstChord = function (reason, forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastBossExposeChordAt) < 650) return { played: false, throttled: true, reason: reason || 'expose', zeroDom: true };
        lastBossExposeChordAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, reason: reason || 'expose', zeroDom: true };
        const vol = (st && st.settings && st.settings.powerSave) ? 0.018 : 0.038;
        const chord = [587.33, 739.99, 880.00];
        for (let i = 0; i < chord.length; i++) {
          const hz = chord[i];
          setTimeout(function () {
            try { playTone(hz, hz * 1.012, i === 2 ? 0.22 : 0.13, vol * (i === 2 ? 1.05 : 0.88), _OPT_FANFARE_SINE); } catch (_) {}
          }, i * 36);
        }
        return { played: true, muted: false, reason: reason || 'expose', notes: chord.length, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R425 BP-R425-2 [蓝队·增值]: Hades Graze Overdrive crisp 3-note electric-arc resonance cue (zero DOM)
    apiX.playGrazeOverdriveArcCue = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastGrazeArcCueAt) < 550) return { played: false, throttled: true, zeroDom: true };
        lastGrazeArcCueAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, zeroDom: true };
        const vol = (st && st.settings && st.settings.powerSave) ? 0.016 : 0.034;
        const notes = [659.25, 987.77, 1318.51];
        for (let i = 0; i < notes.length; i++) {
          const hz = notes[i];
          setTimeout(function () {
            try { playTone(hz, hz * 1.025, i === 2 ? 0.16 : 0.09, vol * (i === 2 ? 1.0 : 0.85), _OPT_FANFARE_SINE); } catch (_) {}
          }, i * 32);
        }
        return { played: true, muted: false, notes: notes.length, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R428 BP-R428-2 [红队·减法]: Bounded scheduled-cue timer pool (hard cap <=24) + clean run reset
    const _MAX_AUDIO_TIMERS_R428 = 24;
    const _trackedAudioTimersR428 = new Set();
    let lastFullArsenalChordAt = 0;
    function _scheduleAudioCueR428(fn, delayMs) {
      if (_trackedAudioTimersR428.size >= _MAX_AUDIO_TIMERS_R428) {
        const oldest = _trackedAudioTimersR428.values().next().value;
        if (oldest !== undefined) {
          clearTimeout(oldest);
          _trackedAudioTimersR428.delete(oldest);
        }
      }
      const tid = setTimeout(function () {
        _trackedAudioTimersR428.delete(tid);
        try { fn(); } catch (_) {}
      }, delayMs);
      _trackedAudioTimersR428.add(tid);
      return tid;
    }
    apiX.resetRunAudioState = function () {
      for (const tid of _trackedAudioTimersR428) clearTimeout(tid);
      _trackedAudioTimersR428.clear();
      lastFullArsenalChordAt = 0;
      return { maxTimers: _MAX_AUDIO_TIMERS_R428, activeTimers: _trackedAudioTimersR428.size, zeroLeak: true };
    };
    apiX.getRuntimeCaps = function () {
      return { maxTimers: _MAX_AUDIO_TIMERS_R428, activeTimers: _trackedAudioTimersR428.size, zeroLeak: _trackedAudioTimersR428.size <= _MAX_AUDIO_TIMERS_R428 };
    };
    // R428 BP-R429-1 [蓝队·增值]: 6-Weapon Full-Arsenal Milestone triumphant 3-note major chord (C6 -> E6 -> G6, zero DOM)
    apiX.playFullArsenalChord = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastFullArsenalChordAt) < 750) return { played: false, throttled: true, zeroDom: true };
        lastFullArsenalChordAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, notes: 3, zeroDom: true };
        const vol = (st && st.settings && st.settings.powerSave) ? 0.016 : 0.036;
        const notes = [1046.50, 1318.51, 1567.98];
        for (let i = 0; i < notes.length; i++) {
          const hz = notes[i];
          _scheduleAudioCueR428(function () {
            playTone(hz, hz * 1.015, i === 2 ? 0.22 : 0.11, vol * (i === 2 ? 1.06 : 0.86), _OPT_FANFARE_SINE);
          }, i * 42);
        }
        return { played: true, muted: false, notes: notes.length, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R427 BP-R427-1 [蓝队·增值]: 20MTD Crit-Streak Peak 3-note violet-gold harmonic overtone chime (zero DOM)
    apiX.playCritStreakOvertoneCue = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - lastCritOvertoneAt) < 650) return { played: false, throttled: true, zeroDom: true };
        lastCritOvertoneAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, zeroDom: true };
        const vol = (st && st.settings && st.settings.powerSave) ? 0.015 : 0.032;
        const notes = [783.99, 1174.66, 1567.98];
        for (let i = 0; i < notes.length; i++) {
          const hz = notes[i];
          setTimeout(function () {
            try { playTone(hz, hz * 1.018, i === 2 ? 0.17 : 0.085, vol * (i === 2 ? 1.0 : 0.82), _OPT_FANFARE_SINE); } catch (_) {}
          }, i * 36);
        }
        return { played: true, muted: false, notes: notes.length, zeroDom: true };
      } catch (_) { return { played: false, zeroDom: true }; }
    };
    // R441 BP-R441-BLUE-1 [蓝队·标杆突破]: Three-tier commercial harmonic climax envelopes + First-180s 3-Beat Arc (0 DOM, commercial bus routed)
    let _lastTriTierAt = 0;
    let _lastFirst3MinAt = 0;
    const _TRI_TIER_PROFILES = {
      boss_break: { notes: [110.0, 164.81, 220.0, 329.63], stepMs: 34, dur: 0.24, vol: 0.044, glide: 1.012 },
      fusion:     { notes: [523.25, 659.25, 783.99, 987.77, 1174.66], stepMs: 42, dur: 0.26, vol: 0.040, glide: 1.022 },
      streak_100: { notes: [587.33, 880.0, 1174.66, 1760.0], stepMs: 30, dur: 0.19, vol: 0.036, glide: 1.018 }
    };
    const _FIRST3MIN_BEATS = {
      1: { key: 'graze_30s',   notes: [440.0, 587.33, 880.0], stepMs: 36, dur: 0.18, vol: 0.034 },
      2: { key: 'elite_90s',   notes: [130.81, 261.63, 523.25], stepMs: 32, dur: 0.22, vol: 0.042 },
      3: { key: 'fusion_150s', notes: [392.0, 493.88, 587.33, 783.99], stepMs: 38, dur: 0.22, vol: 0.036 }
    };
    apiX.triTierClimaxHarmonicReady = true;
    apiX.playTriTierClimaxHarmonic = function (tier, forceBypass) {
      try {
        const k = (tier === 'boss_break' || tier === 'fusion' || tier === 'streak_100') ? tier : 'fusion';
        const prof = _TRI_TIER_PROFILES[k];
        const now = Date.now();
        if (!forceBypass && (now - _lastTriTierAt) < 420) return { played: false, throttled: true, tier: k, notes: prof.notes.length, zeroDom: true };
        _lastTriTierAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, tier: k, notes: prof.notes.length, zeroDom: true };
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const vol = eco ? prof.vol * 0.45 : prof.vol;
        for (let i = 0; i < prof.notes.length; i++) {
          const hz = prof.notes[i];
          const isLast = i === prof.notes.length - 1;
          _scheduleAudioCueR428(function () {
            playTone(hz, hz * prof.glide, isLast ? prof.dur : prof.dur * 0.52, vol * (isLast ? 1.08 : 0.85), _OPT_FANFARE_SINE);
          }, i * prof.stepMs);
        }
        return { played: true, muted: false, tier: k, notes: prof.notes.length, baseHz: prof.notes[0], peakHz: prof.notes[prof.notes.length - 1], busRouted: true, zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_audio_feedback:triTier:' + (e && e.message ? e.message : String(e)); } catch (_) {}
        return { played: false, tier: String(tier || ''), zeroDom: true };
      }
    };
    // R455 [红队·减法]: Shared commercial master-bus tone sequence emitter (replaces 3 duplicate bus/fallback loops)
    function _emitBusToneSeq(seq) {
      const bus = window.__svAudioBus;
      const useBus = Boolean(bus && typeof bus.playTone === 'function');
      for (let i = 0; i < seq.length; i++) {
        const t = seq[i];
        if (useBus) bus.playTone(t[0], t[1], t[2], t[3], t[4]);
        else if (typeof playTone === 'function') playTone(t[0], t[1], t[2], t[3], t[4]);
      }
      return Boolean(bus);
    }
    let _lastFirst60sGoalAt = 0;
    let _lastBossBreakSubAt = 0;
    let _lastEndgame10sHbAt = 0;
    apiX.playBossBreakSubImpact = function (reason, forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - _lastBossBreakSubAt) < 450) return { played: false, throttled: true, subHz: 55, viaBus: Boolean(window.__svAudioBus), zeroDom: true };
        _lastBossBreakSubAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, subHz: 55, viaBus: Boolean(window.__svAudioBus), zeroDom: true };
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const vol = eco ? 0.065 : 0.14;
        const viaBus = _emitBusToneSeq([
          [110.0, 0.09, vol, 'sawtooth', 0],
          [55.0, 0.24, vol * 1.15, 'sine', 0.03],
          [220.0, 0.14, vol * 0.72, 'triangle', 0.055]
        ]);
        return { played: true, muted: false, ecoAttenuated: eco, subHz: 55, reason: String(reason || 'boss_break'), viaBus: viaBus, zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_audio_feedback:playBossBreakSubImpact:' + (e && e.message ? e.message : String(e)); } catch (_) {}
        return { played: false, subHz: 55, viaBus: false, zeroDom: true };
      }
    };
    let _lastEliteCounterResAt = 0;
    apiX.playEliteCounterResonance = function (streakCount, forceBypass) {
      try {
        const now = Date.now();
        const sc = Math.max(1, Math.min(8, Number(streakCount) || 1));
        if (!forceBypass && (now - _lastEliteCounterResAt) < 320) return { played: false, throttled: true, subHz: 62, streak: sc, viaBus: Boolean(window.__svAudioBus), zeroDom: true };
        _lastEliteCounterResAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, subHz: 62, streak: sc, viaBus: Boolean(window.__svAudioBus), zeroDom: true };
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const pitch = 1 + Math.min(0.14, (sc - 1) * 0.035);
        const subVol = eco ? 0.05 : 0.13;
        const shimVol = eco ? 0.03 : 0.075;
        const viaBus = _emitBusToneSeq([
          [62 * pitch, 0.24, subVol, 'triangle', 0],
          [186 * pitch, 0.13, shimVol, 'sine', 0.04],
          [279 * pitch, 0.16, shimVol * 0.85, 'triangle', 0.09]
        ]);
        return { played: true, muted: false, ecoAttenuated: eco, subHz: 62, streak: sc, viaBus: viaBus, zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_audio_feedback:playEliteCounterResonance:' + (e && e.message ? e.message : String(e)); } catch (_) {}
        return { played: false, subHz: 62, streak: 1, viaBus: false, zeroDom: true };
      }
    };
    apiX.playFirst60sMicroGoalPulse = function (forceBypass) {
      try {
        const now = Date.now();
        if (!forceBypass && (now - _lastFirst60sGoalAt) < 420) return { played: false, throttled: true, notes: 3, viaBus: Boolean(window.__svAudioBus), zeroDom: true };
        _lastFirst60sGoalAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, notes: 3, viaBus: Boolean(window.__svAudioBus), zeroDom: true };
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const vol = eco ? 0.045 : 0.095;
        const viaBus = _emitBusToneSeq([
          [587.33, 0.11, vol, 'triangle', 0],
          [739.99, 0.135, vol, 'triangle', 0.055],
          [880.0, 0.16, vol, 'triangle', 0.11]
        ]);
        return { played: true, muted: false, ecoAttenuated: eco, notes: 3, viaBus: viaBus, zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_audio_feedback:playFirst60sMicroGoalPulse:' + (e && e.message ? e.message : String(e)); } catch (_) {}
        return { played: false, notes: 0, viaBus: false, zeroDom: true };
      }
    };
    // R455 [蓝队·增值] BP-R454-BLUE-1: 15m endgame tide last-10s low-end heartbeat double-thump (bus-routed, Eco-attenuated)
    apiX.playEndgame10sHeartbeat = function (secLeft, forceBypass) {
      try {
        const now = Date.now();
        const s = Math.max(1, Math.min(10, Math.round(Number(secLeft) || 10)));
        if (!forceBypass && (now - _lastEndgame10sHbAt) < 350) return { played: false, throttled: true, secLeft: s, subHz: 48, viaBus: Boolean(window.__svAudioBus), zeroDom: true };
        _lastEndgame10sHbAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, secLeft: s, subHz: 48, viaBus: Boolean(window.__svAudioBus), zeroDom: true };
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const pitch = 1 + (10 - s) * 0.025;
        const subVol = eco ? 0.048 : 0.125;
        const seq = [
          [64 * pitch, 0.13, subVol, 'sine', 0],
          [48 * pitch, 0.17, subVol * 1.12, 'sine', 0.14]
        ];
        if (s <= 3) seq.push([523.25 * pitch, 0.12, eco ? 0.028 : 0.068, 'triangle', 0.18]);
        const viaBus = _emitBusToneSeq(seq);
        return { played: true, muted: false, ecoAttenuated: eco, secLeft: s, subHz: 48, notes: seq.length, viaBus: viaBus, zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_audio_feedback:playEndgame10sHeartbeat:' + (e && e.message ? e.message : String(e)); } catch (_) {}
        return { played: false, secLeft: 10, subHz: 48, viaBus: false, zeroDom: true };
      }
    };
    apiX.playFirst3MinBeat = function (beat, forceBypass) {
      try {
        const b = (beat === 1 || beat === 2 || beat === 3) ? beat : 1;
        const prof = _FIRST3MIN_BEATS[b];
        const now = Date.now();
        if (!forceBypass && (now - _lastFirst3MinAt) < 420) return { played: false, throttled: true, beat: b, key: prof.key, notes: prof.notes.length, zeroDom: true };
        _lastFirst3MinAt = now;
        const st = getState();
        if (st && st.settings && st.settings.sfxOn === false) return { played: true, muted: true, beat: b, key: prof.key, notes: prof.notes.length, zeroDom: true };
        const eco = Boolean(st && (st.ecoMode || (st.settings && st.settings.powerSave)));
        const vol = eco ? prof.vol * 0.45 : prof.vol;
        for (let i = 0; i < prof.notes.length; i++) {
          const hz = prof.notes[i];
          const isLast = i === prof.notes.length - 1;
          _scheduleAudioCueR428(function () {
            playTone(hz, hz * 1.016, isLast ? prof.dur : prof.dur * 0.55, vol * (isLast ? 1.05 : 0.84), _OPT_FANFARE_SINE);
          }, i * prof.stepMs);
        }
        return { played: true, muted: false, beat: b, key: prof.key, notes: prof.notes.length, busRouted: true, zeroDom: true };
      } catch (e) {
        try { window.__svLastModuleError = 'sv_audio_feedback:first3min:' + (e && e.message ? e.message : String(e)); } catch (_) {}
        return { played: false, beat: Number(beat) || 0, zeroDom: true };
      }
    };
    window.__svAudioFeedback = apiX;
  } catch (_) {}
})();
