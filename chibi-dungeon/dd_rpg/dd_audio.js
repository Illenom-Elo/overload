// Overload Chibi Dungeon — Procedural Web Audio SFX Engine (Zero external assets)
(function (global) {
  'use strict';

  const STORAGE_MUTED = 'dd_chibi_audio_muted';
  const STORAGE_VOL = 'dd_chibi_audio_vol';

  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let noiseBuf = null;
  let muted = false;
  let volume = 0.72;
  const lastPlayedAt = Object.create(null);

  try {
    muted = localStorage.getItem(STORAGE_MUTED) === '1';
    const sv = parseFloat(localStorage.getItem(STORAGE_VOL));
    if (!Number.isNaN(sv) && sv >= 0 && sv <= 1) volume = sv;
  } catch (_) {}

  const stats = {
    playedCount: 0,
    byType: Object.create(null),
    lastType: null
  };

  function ensureContext() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.14, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(muted ? 0 : volume, ctx.currentTime);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getNoiseBuffer(ac) {
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    const len = Math.floor(ac.sampleRate * 0.6);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function routeNode(ac, panVal) {
    const out = masterGain;
    if (typeof ac.createStereoPanner === 'function' && panVal) {
      const p = ac.createStereoPanner();
      p.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, panVal)), ac.currentTime);
      p.connect(out);
      return p;
    }
    return out;
  }

  function tone(ac, dest, type, f0, f1, t0, dur, gainPeak, filterFreq) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, f0), t0);
    if (f1 && f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    if (filterFreq) {
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterFreq, t0);
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(ac, dest, t0, dur, gainPeak, filterType, f0, f1, q) {
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);
    const flt = ac.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(f0 || 900, t0);
    if (f1 && f1 !== f0) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t0 + dur);
    }
    if (q) flt.Q.setValueAtTime(q, t0);

    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.018, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  const THROTTLE_MS = {
    ui_click: 45,
    step: 110,
    hit: 45,
    attack: 55,
    heal: 60,
    stress: 70
  };

  function synth(type, opts) {
    const ac = ensureContext();
    if (!ac) return false;
    const t = ac.currentTime;
    const pan = (opts && typeof opts.pan === 'number') ? opts.pan : 0;
    const dest = routeNode(ac, pan);
    const jitter = 0.96 + Math.random() * 0.08;

    switch (type) {
      case 'ui_click':
        tone(ac, dest, 'triangle', 540 * jitter, 320 * jitter, t, 0.045, 0.12, 1800);
        noise(ac, dest, t, 0.025, 0.04, 'highpass', 1800, 2400, 0.8);
        break;

      case 'step':
        noise(ac, dest, t, 0.085, 0.16, 'lowpass', 420 * jitter, 170, 0.9);
        tone(ac, dest, 'sine', 110 * jitter, 62, t, 0.07, 0.12);
        break;

      case 'torch':
        noise(ac, dest, t, 0.34, 0.22, 'bandpass', 380, 1450, 1.4);
        tone(ac, dest, 'triangle', 220, 440, t, 0.18, 0.1, 1100);
        noise(ac, dest, t + 0.09, 0.12, 0.09, 'highpass', 2400, 1800, 1.0);
        break;

      case 'supply':
        tone(ac, dest, 'sine', 440, 554, t, 0.12, 0.14);
        tone(ac, dest, 'triangle', 554, 659, t + 0.08, 0.16, 0.14, 1800);
        break;

      case 'attack':
        noise(ac, dest, t, 0.13, 0.19, 'bandpass', 1600 * jitter, 460, 1.1);
        tone(ac, dest, 'sawtooth', 260 * jitter, 110, t, 0.095, 0.11, 950);
        break;

      case 'hit':
        tone(ac, dest, 'sine', 165 * jitter, 52, t, 0.13, 0.28);
        noise(ac, dest, t, 0.09, 0.2, 'bandpass', 720 * jitter, 240, 1.0);
        break;

      case 'crit':
        tone(ac, dest, 'sine', 190, 46, t, 0.22, 0.34);
        tone(ac, dest, 'triangle', 620, 930, t, 0.14, 0.22, 2600);
        tone(ac, dest, 'triangle', 930, 1245, t + 0.045, 0.2, 0.2, 3000);
        noise(ac, dest, t, 0.15, 0.24, 'bandpass', 1800, 620, 0.9);
        break;

      case 'reaction':
        tone(ac, dest, 'sine', 523, 784, t, 0.16, 0.2);
        tone(ac, dest, 'triangle', 659, 1046, t + 0.05, 0.22, 0.19, 2800);
        noise(ac, dest, t, 0.18, 0.15, 'bandpass', 1400, 2600, 1.6);
        break;

      case 'miss':
        noise(ac, dest, t, 0.14, 0.13, 'bandpass', 1100, 320, 1.5);
        tone(ac, dest, 'sine', 340, 190, t, 0.12, 0.08);
        break;

      case 'heal':
        tone(ac, dest, 'sine', 392, 392, t, 0.18, 0.14);
        tone(ac, dest, 'sine', 494, 494, t + 0.065, 0.2, 0.14);
        tone(ac, dest, 'triangle', 587, 784, t + 0.13, 0.24, 0.13, 2000);
        break;

      case 'stress':
        tone(ac, dest, 'sawtooth', 146, 138, t, 0.28, 0.13, 520);
        tone(ac, dest, 'sawtooth', 207, 196, t + 0.03, 0.28, 0.11, 620);
        break;

      case 'kill':
        tone(ac, dest, 'triangle', 320, 95, t, 0.22, 0.22, 1200);
        tone(ac, dest, 'sine', 640, 480, t + 0.04, 0.18, 0.12);
        noise(ac, dest, t, 0.14, 0.15, 'lowpass', 900, 220, 0.8);
        break;

      case 'deaths_door':
        tone(ac, dest, 'sine', 78, 44, t, 0.16, 0.34);
        tone(ac, dest, 'sine', 72, 40, t + 0.22, 0.22, 0.3);
        break;

      case 'loot':
      case 'curio':
        tone(ac, dest, 'sine', 659, 659, t, 0.1, 0.14);
        tone(ac, dest, 'sine', 880, 880, t + 0.07, 0.12, 0.15);
        tone(ac, dest, 'triangle', 1175, 1175, t + 0.14, 0.18, 0.13, 3000);
        break;

      case 'camp':
        tone(ac, dest, 'triangle', 262, 262, t, 0.28, 0.14, 1200);
        tone(ac, dest, 'sine', 330, 330, t + 0.09, 0.28, 0.13);
        tone(ac, dest, 'sine', 392, 392, t + 0.18, 0.34, 0.14);
        break;

      case 'depart':
        tone(ac, dest, 'triangle', 220, 220, t, 0.16, 0.16, 1100);
        tone(ac, dest, 'triangle', 294, 294, t + 0.1, 0.18, 0.16, 1300);
        tone(ac, dest, 'triangle', 330, 440, t + 0.2, 0.28, 0.18, 1600);
        break;

      case 'victory':
        [392, 494, 587, 784].forEach((freq, idx) => {
          tone(ac, dest, idx === 3 ? 'triangle' : 'sine', freq, freq, t + idx * 0.085, idx === 3 ? 0.42 : 0.2, 0.16, 2400);
        });
        break;

      case 'defeat':
        [294, 262, 220, 175].forEach((freq, idx) => {
          tone(ac, dest, 'triangle', freq, freq * 0.96, t + idx * 0.12, 0.3, 0.15, 900);
        });
        break;

      default:
        tone(ac, dest, 'sine', 440, 380, t, 0.07, 0.1);
        break;
    }
    return true;
  }

  function play(type, opts) {
    if (muted) return false;
    const now = performance.now();
    const minGap = THROTTLE_MS[type] || 35;
    if (lastPlayedAt[type] && now - lastPlayedAt[type] < minGap) return false;
    lastPlayedAt[type] = now;
    const ok = synth(type, opts);
    if (ok) {
      stats.playedCount++;
      stats.byType[type] = (stats.byType[type] || 0) + 1;
      stats.lastType = type;
    }
    return ok;
  }

  function setMuted(next) {
    muted = Boolean(next);
    try { localStorage.setItem(STORAGE_MUTED, muted ? '1' : '0'); } catch (_) {}
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.015);
    }
    return muted;
  }

  function toggleMute() {
    const next = setMuted(!muted);
    if (!next) play('ui_click');
    return next;
  }

  function setVolume(v) {
    const clamped = Math.max(0, Math.min(1, Number(v)));
    if (Number.isNaN(clamped)) return volume;
    volume = clamped;
    try { localStorage.setItem(STORAGE_VOL, String(volume)); } catch (_) {}
    if (masterGain && ctx && !muted) {
      masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.015);
    }
    return volume;
  }

  function unlock() {
    ensureContext();
  }

  global.addEventListener('pointerdown', unlock, { passive: true });
  global.addEventListener('keydown', unlock, { passive: true });

  global.DD_SFX = {
    play,
    isMuted: () => muted,
    setMuted,
    toggleMute,
    getVolume: () => volume,
    setVolume,
    getStats: () => ({
      playedCount: stats.playedCount,
      lastType: stats.lastType,
      byType: Object.assign({}, stats.byType),
      muted,
      volume,
      contextState: ctx ? ctx.state : 'uninitialized'
    })
  };
})(window);
