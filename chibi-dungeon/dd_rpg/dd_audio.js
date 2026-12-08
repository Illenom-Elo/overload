// Overload Chibi Dungeon — Spatial Web Audio SFX & Dynamic Ambient Engine (Zero external assets)
(function (global) {
  'use strict';

  const STORAGE_MUTED = 'dd_chibi_audio_muted';
  const STORAGE_VOL = 'dd_chibi_audio_vol';
  const STORAGE_BGM_MUTED = 'dd_chibi_audio_bgm_muted';

  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let reverbNode = null;
  let reverbGain = null;
  let ambientGain = null;
  let noiseBuf = null;

  let muted = false;
  let bgmMuted = false;
  let volume = 0.72;
  let currentScene = 'hamlet';
  let currentTorch = 100;

  let ambState = null;
  let ambTimer = null;
  let ambStep = 0;

  const lastPlayedAt = Object.create(null);

  try {
    muted = localStorage.getItem(STORAGE_MUTED) === '1';
    bgmMuted = localStorage.getItem(STORAGE_BGM_MUTED) === '1';
    const sv = parseFloat(localStorage.getItem(STORAGE_VOL));
    if (!Number.isNaN(sv) && sv >= 0 && sv <= 1) volume = sv;
  } catch (_) {}

  const stats = {
    playedCount: 0,
    byType: Object.create(null),
    lastType: null
  };

  function createReverbIR(ac) {
    const dur = 1.15;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.8);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp * env * 0.42;
      }
    }
    return buf;
  }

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

      try {
        reverbNode = ctx.createConvolver();
        reverbNode.buffer = createReverbIR(ctx);
        reverbGain = ctx.createGain();
        reverbGain.gain.setValueAtTime(0.32, ctx.currentTime);
        reverbNode.connect(reverbGain);
        reverbGain.connect(masterGain);
      } catch (_) {
        reverbNode = null;
        reverbGain = null;
      }

      ambientGain = ctx.createGain();
      ambientGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      ambientGain.connect(masterGain);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getNoiseBuffer(ac) {
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    const len = Math.floor(ac.sampleRate * 1.2);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function routeNode(ac, panVal, wetAmt) {
    const wet = typeof wetAmt === 'number' ? wetAmt : 0.24;
    const out = masterGain;
    let node = out;
    if (typeof ac.createStereoPanner === 'function' && (panVal || (reverbNode && wet > 0))) {
      const p = ac.createStereoPanner();
      p.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, panVal || 0)), ac.currentTime);
      p.connect(out);
      if (reverbNode && wet > 0) {
        const send = ac.createGain();
        send.gain.setValueAtTime(Math.max(0, Math.min(0.8, wet)), ac.currentTime);
        p.connect(send);
        send.connect(reverbNode);
      }
      node = p;
    } else if (reverbNode && wet > 0) {
      const g = ac.createGain();
      g.connect(out);
      const send = ac.createGain();
      send.gain.setValueAtTime(Math.max(0, Math.min(0.8, wet)), ac.currentTime);
      g.connect(send);
      send.connect(reverbNode);
      node = g;
    }
    return node;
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

  // ===== LAYERED DYNAMIC AMBIENT ENGINE =====
  const SCENE_PROFILES = {
    hamlet:  { f1: 73.42, f2: 110.0,  filter: 340, airF: 480, airGain: 0.014, droneGain: 0.055, notes: [293.66, 329.63, 392.0, 440.0, 523.25] },
    dungeon: { f1: 65.41, f2: 98.0,   filter: 260, airF: 320, airGain: 0.026, droneGain: 0.062, notes: [261.63, 293.66, 311.13, 392.0] },
    combat:  { f1: 73.42, f2: 87.31,  filter: 310, airF: 260, airGain: 0.018, droneGain: 0.068, notes: [146.83, 174.61, 220.0] },
    boss:    { f1: 65.41, f2: 92.5,   filter: 290, airF: 220, airGain: 0.024, droneGain: 0.078, notes: [130.81, 155.56, 185.0] }
  };

  function getSceneProfile() {
    const base = SCENE_PROFILES[currentScene] || SCENE_PROFILES.hamlet;
    if (currentScene === 'dungeon') {
      const torchRatio = Math.max(0, Math.min(1, Number(currentTorch) / 100));
      return {
        f1: base.f1,
        f2: torchRatio < 0.35 ? 92.5 : base.f2,
        filter: 165 + torchRatio * 155,
        airF: 210 + torchRatio * 190,
        airGain: base.airGain + (1 - torchRatio) * 0.012,
        droneGain: base.droneGain + (1 - torchRatio) * 0.014,
        notes: base.notes
      };
    }
    return base;
  }

  function applyAmbientParams() {
    if (!ctx || !ambState || !ambientGain) return;
    const t = ctx.currentTime;
    const active = !muted && !bgmMuted && !(typeof document !== 'undefined' && document.hidden);
    ambientGain.gain.setTargetAtTime(active ? 1.0 : 0.0001, t, 0.22);
    const prof = getSceneProfile();
    ambState.o1.frequency.setTargetAtTime(prof.f1, t, 0.45);
    ambState.o2.frequency.setTargetAtTime(prof.f2, t, 0.45);
    ambState.flt.frequency.setTargetAtTime(prof.filter, t, 0.4);
    ambState.droneG.gain.setTargetAtTime(prof.droneGain, t, 0.35);
    ambState.airFlt.frequency.setTargetAtTime(prof.airF, t, 0.4);
    ambState.airG.gain.setTargetAtTime(prof.airGain, t, 0.35);
  }

  function tickAmbientAccent() {
    if (!ctx || ctx.state !== 'running' || !ambientGain || muted || bgmMuted) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    ambStep++;
    const t = ctx.currentTime;
    const prof = getSceneProfile();
    const pan = (ambStep % 2 === 0 ? -0.45 : 0.45) * (0.6 + Math.random() * 0.4);
    const dest = routeNode(ctx, pan, 0.55);

    if (currentScene === 'combat' || currentScene === 'boss') {
      // Muffled rhythmic war-drum / tension pulse
      const gap = currentScene === 'boss' ? 0.24 : 0.32;
      tone(ctx, ambientGain, 'sine', currentScene === 'boss' ? 68 : 76, 38, t, 0.19, 0.09);
      tone(ctx, ambientGain, 'sine', currentScene === 'boss' ? 62 : 70, 34, t + gap, 0.22, 0.065);
      if (ambStep % 3 === 0) {
        const f = prof.notes[ambStep % prof.notes.length];
        tone(ctx, dest, 'triangle', f, f * 0.99, t + 0.05, 0.6, 0.032, 650);
      }
    } else if (currentScene === 'dungeon') {
      // Low-light heartbeat undertone when torch <= 45
      if (currentTorch <= 45) {
        tone(ctx, ambientGain, 'sine', 64, 38, t, 0.16, 0.075);
        tone(ctx, ambientGain, 'sine', 58, 34, t + 0.26, 0.18, 0.055);
      }
      // Subtle spatial cavern drip or breeze
      if (ambStep % 2 === 0) {
        const dripF = 680 + Math.random() * 420;
        tone(ctx, dest, 'sine', dripF, dripF * 1.18, t, 0.09, 0.022, 1600);
      } else if (currentTorch >= 50) {
        noise(ctx, dest, t, 0.14, 0.02, 'highpass', 2200, 1400, 1.2);
      }
    } else {
      // Hamlet warm hearth crackle + sparse soft harp/lute note
      if (ambStep % 2 === 1) {
        const f = prof.notes[Math.floor(Math.random() * prof.notes.length)];
        tone(ctx, dest, 'triangle', f, f, t, 0.9, 0.028, 1200);
      } else {
        noise(ctx, dest, t, 0.08, 0.018, 'bandpass', 1800, 900, 1.8);
      }
    }
  }

  function startAmbientIfReady() {
    if (!ctx || !ambientGain || ambState) return;
    const t = ctx.currentTime;
    const prof = getSceneProfile();

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(prof.f1, t);
    o2.frequency.setValueAtTime(prof.f2, t);

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(prof.filter, t);

    const droneG = ctx.createGain();
    droneG.gain.setValueAtTime(prof.droneGain, t);

    o1.connect(flt);
    o2.connect(flt);
    flt.connect(droneG);
    droneG.connect(ambientGain);
    o1.start(t);
    o2.start(t);

    const airSrc = ctx.createBufferSource();
    airSrc.buffer = getNoiseBuffer(ctx);
    airSrc.loop = true;
    const airFlt = ctx.createBiquadFilter();
    airFlt.type = 'bandpass';
    airFlt.frequency.setValueAtTime(prof.airF, t);
    airFlt.Q.setValueAtTime(1.1, t);
    const airG = ctx.createGain();
    airG.gain.setValueAtTime(prof.airGain, t);
    airSrc.connect(airFlt);
    airFlt.connect(airG);
    airG.connect(ambientGain);
    airSrc.start(t);

    ambState = { o1, o2, flt, droneG, airSrc, airFlt, airG };
    applyAmbientParams();
    if (!ambTimer) {
      ambTimer = setInterval(tickAmbientAccent, 2200);
    }
  }

  const THROTTLE_MS = {
    ui_click: 45,
    step: 110,
    hit: 45,
    attack: 55,
    heal: 60,
    stress: 70
  };

  const WET_BY_TYPE = {
    ui_click: 0.06,
    coin: 0.16,
    step: 0.28,
    torch: 0.30,
    supply: 0.18,
    attack: 0.24,
    hit: 0.26,
    crit: 0.36,
    reaction: 0.42,
    miss: 0.22,
    heal: 0.34,
    stress: 0.36,
    kill: 0.34,
    deaths_door: 0.45,
    loot: 0.28,
    curio: 0.32,
    camp: 0.36,
    depart: 0.34,
    victory: 0.36,
    defeat: 0.40,
    obstacle_clear: 0.30,
    trap_disarm: 0.26,
    trap_trigger: 0.34,
    forge: 0.36,
    upgrade: 0.32,
    virtue: 0.48,
    affliction: 0.46
  };

  function synth(type, opts) {
    const ac = ensureContext();
    if (!ac) return false;
    startAmbientIfReady();
    const t = ac.currentTime;
    const pan = (opts && typeof opts.pan === 'number') ? opts.pan : 0;
    const wet = (opts && typeof opts.wet === 'number') ? opts.wet : (WET_BY_TYPE[type] ?? 0.24);
    const dest = routeNode(ac, pan, wet);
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

      case 'obstacle_clear':
        noise(ac, dest, t, 0.16, 0.24, 'bandpass', 620, 190, 0.9);
        tone(ac, dest, 'triangle', 145 * jitter, 58, t, 0.14, 0.22);
        noise(ac, dest, t + 0.09, 0.14, 0.16, 'bandpass', 1100, 380, 1.1);
        break;

      case 'trap_disarm':
        tone(ac, dest, 'triangle', 840, 1120, t, 0.06, 0.14, 2400);
        tone(ac, dest, 'sine', 587, 880, t + 0.07, 0.18, 0.15);
        break;

      case 'trap_trigger':
        noise(ac, dest, t, 0.12, 0.26, 'highpass', 1200, 420, 1.0);
        tone(ac, dest, 'sawtooth', 240, 72, t, 0.18, 0.22, 850);
        tone(ac, dest, 'sine', 120, 44, t + 0.04, 0.2, 0.26);
        break;

      case 'forge':
        tone(ac, dest, 'sine', 160, 62, t, 0.12, 0.26);
        tone(ac, dest, 'triangle', 1180 * jitter, 1160 * jitter, t + 0.01, 0.34, 0.16, 3200);
        tone(ac, dest, 'sine', 1770 * jitter, 1750 * jitter, t + 0.01, 0.28, 0.11);
        noise(ac, dest, t, 0.06, 0.15, 'highpass', 2200, 1400, 1.2);
        break;

      case 'upgrade':
        [330, 440, 554, 659].forEach((freq, idx) => {
          tone(ac, dest, idx === 3 ? 'triangle' : 'sine', freq, freq, t + idx * 0.065, idx === 3 ? 0.32 : 0.16, 0.15, 2400);
        });
        break;

      case 'coin':
        tone(ac, dest, 'sine', 1318 * jitter, 1318 * jitter, t, 0.08, 0.13);
        tone(ac, dest, 'triangle', 1760 * jitter, 1760 * jitter, t + 0.055, 0.14, 0.12, 3400);
        break;

      case 'virtue':
        [293.66, 369.99, 440, 587.33, 659.25].forEach((freq, idx) => {
          tone(ac, dest, 'triangle', freq, freq, t + idx * 0.06, 0.48, 0.14, 2800);
        });
        break;

      case 'affliction':
        tone(ac, dest, 'sawtooth', 185, 130.8, t, 0.42, 0.18, 680);
        tone(ac, dest, 'sawtooth', 261.6, 174.6, t + 0.05, 0.44, 0.15, 760);
        noise(ac, dest, t, 0.28, 0.16, 'lowpass', 700, 180, 0.9);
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

  function setScene(scene, opts) {
    const next = (scene && SCENE_PROFILES[scene]) ? scene : 'hamlet';
    currentScene = next;
    if (opts && typeof opts.torch === 'number') {
      currentTorch = Math.max(0, Math.min(100, opts.torch));
    }
    if (ctx) {
      startAmbientIfReady();
      applyAmbientParams();
    }
    return currentScene;
  }

  function setTorch(torch) {
    const v = Number(torch);
    if (Number.isNaN(v)) return currentTorch;
    currentTorch = Math.max(0, Math.min(100, v));
    if (ctx && ambState) applyAmbientParams();
    return currentTorch;
  }

  function setMuted(next) {
    muted = Boolean(next);
    try { localStorage.setItem(STORAGE_MUTED, muted ? '1' : '0'); } catch (_) {}
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.015);
    }
    applyAmbientParams();
    return muted;
  }

  function toggleMute() {
    const next = setMuted(!muted);
    if (!next) play('ui_click');
    return next;
  }

  function setBgmMuted(next) {
    bgmMuted = Boolean(next);
    try { localStorage.setItem(STORAGE_BGM_MUTED, bgmMuted ? '1' : '0'); } catch (_) {}
    if (ctx) {
      startAmbientIfReady();
      applyAmbientParams();
    }
    return bgmMuted;
  }

  function toggleBgmMute() {
    return setBgmMuted(!bgmMuted);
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
    const ac = ensureContext();
    if (ac) startAmbientIfReady();
  }

  global.addEventListener('pointerdown', unlock, { passive: true });
  global.addEventListener('keydown', unlock, { passive: true });
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (ctx && ambState) applyAmbientParams();
    });
  }

  global.DD_SFX = {
    play,
    setScene,
    setTorch,
    isMuted: () => muted,
    setMuted,
    toggleMute,
    isBgmMuted: () => bgmMuted,
    setBgmMuted,
    toggleBgmMute,
    getVolume: () => volume,
    setVolume,
    getStats: () => ({
      playedCount: stats.playedCount,
      lastType: stats.lastType,
      byType: Object.assign({}, stats.byType),
      muted,
      bgmMuted,
      volume,
      scene: currentScene,
      torch: currentTorch,
      ambientActive: Boolean(ambState && !muted && !bgmMuted && ctx && ctx.state === 'running'),
      reverbEnabled: Boolean(reverbNode),
      contextState: ctx ? ctx.state : 'uninitialized'
    })
  };
})(window);
