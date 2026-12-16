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

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function ensureAudioCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch (_) {
      ctx = null;
    }
    return ctx;
  }

  // M355-C1: Layered WebAudio concurrency-capped bus (max 6 global / max 3 per category, +-8% organic pitch jitter)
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
    const o = opts || {};
    const cat = o.category || 'combat';
    if (activeVoiceMap.global >= MAX_GLOBAL_VOICES || (activeVoiceMap[cat] || 0) >= MAX_CAT_VOICES) {
      voiceDroppedCount++;
      return;
    }
    try {
      const now = ac.currentTime;
      const jitter = o.noJitter ? 1 : (0.92 + Math.random() * 0.16);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = o.wave || 'triangle';
      osc.frequency.setValueAtTime(Math.max(40, freqStart * jitter), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd * jitter), now + durSec);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
      osc.connect(gain);
      gain.connect(ac.destination);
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

  setInterval(function () {
    try {
      const st = getState();
      const sfxOn = !st || !st.settings || st.settings.sfxOn !== false;
      const isPaused = Boolean(
        !st ||
        st.paused ||
        st.mode !== 'play' ||
        document.querySelector('#pauseOverlay.show, #levelOverlay.show, #overOverlay.show')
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
          playTone(baseF, baseF * 1.06, 0.065, 0.028, { category: 'xp', wave: 'sine', noJitter: true });
        }
      }
      lastTrackedXp = curXp;
      if (lastTrackedKills >= 0 && Math.floor(curKills / 100) > Math.floor(lastTrackedKills / 100) && curKills >= 100) {
        playTone(440, 659.25, 0.11, 0.048, { category: 'fanfare', wave: 'triangle', noJitter: true });
        setTimeout(function () { playTone(659.25, 880, 0.14, 0.052, { category: 'fanfare', wave: 'sine', noJitter: true }); }, 60);
      }
      // M373-C2: 50/150/300/500 Kill-Streak 3-Note Synth Arpeggio + Elite Kill Armor-Shatter Chime
      const kTiers = [50, 150, 300, 500];
      for (let ti = 0; ti < kTiers.length; ti++) {
        const kt = kTiers[ti];
        if (lastTrackedKills >= 0 && lastTrackedKills < kt && curKills >= kt) {
          const root = [440, 523.25, 659.25, 783.99][ti];
          playTone(root, root * 1.02, 0.08, 0.042, { category: 'fanfare', wave: 'triangle', noJitter: true });
          setTimeout(function () { playTone(root * 1.25, root * 1.28, 0.09, 0.045, { category: 'fanfare', wave: 'sine', noJitter: true }); }, 55);
          setTimeout(function () { playTone(root * 1.5, root * 1.54, 0.13, 0.05, { category: 'fanfare', wave: 'sine', noJitter: true }); }, 110);
          break;
        }
      }
      const curEk = Number(st.eliteKills) || 0;
      if (typeof window.__svLastEliteKillsAudio !== 'number') window.__svLastEliteKillsAudio = curEk;
      if (curEk > window.__svLastEliteKillsAudio) {
        playTone(740, 370, 0.075, 0.046, { category: 'alert', wave: 'sawtooth', noJitter: true });
        setTimeout(function () { playTone(988, 1318, 0.1, 0.042, { category: 'fanfare', wave: 'triangle', noJitter: true }); }, 45);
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
      const bagCnt = (st.player && Array.isArray(st.player.gearBag) ? st.player.gearBag.length : 0) + (Array.isArray(st.vaultGears) ? st.vaultGears.length : 0);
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
      if (st.mode === 'play' && !st.ecoMode && st.player && st.player.maxHp > 0 && (st.player.hp / st.player.maxHp) <= 0.25) {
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
  }, 150);

  function showMuteToast(muted) {
    try {
      if (typeof showToast === 'function') {
        showToast(muted ? '🔇 音效已静音 (M)' : '🔊 音效已开启 (M)');
        return;
      }
    } catch (_) {}
    let el = document.getElementById('svAudioMuteToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'svAudioMuteToast';
      const isNarrow = window.innerWidth <= 900;
      el.style.cssText = 'position:fixed;' + (isNarrow ? 'bottom:108px;' : 'top:64px;') + 'left:50%;transform:translateX(-50%);z-index:9200;padding:5px 12px;border-radius:999px;background:rgba(10,16,34,0.92);border:1px solid rgba(125,211,252,0.45);color:#e0f2fe;font:700 12px/1.2 system-ui,sans-serif;pointer-events:none;transition:opacity .2s;';
      document.body.appendChild(el);
    }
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
      const ctx = ensureAudio();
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
      const ctx = ensureAudio();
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
      const ctx = ensureAudio();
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
      const ctx = ensureAudio();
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

  window.__svAudioFeedback = {
    ready: true,
    bossHeartbeatReady: true,
    overdriveHarmonicReady: true,
    fusionChimeReady: true,
    hotkeyMReady: true,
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
      playTone(220, 329.63, 0.16, 0.036, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(329.63, 440, 0.18, 0.030, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 65);
      return true;
    },
    boss50PhaseAudioReady: true,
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
          playTone(783.99, 1318.5, 0.14, 0.044, { category: 'fanfare', wave: 'triangle', noJitter: true });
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
            playTone(base * mul, base * mul * 1.04, 0.11, 0.045, { category: 'fanfare', wave: 'triangle', noJitter: true });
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
      playTone(isEvo ? 110 : 130, 55, 0.16, 0.065, { category: 'fanfare', wave: 'triangle', noJitter: true });
      playTone(isEvo ? 523.25 : 440, isEvo ? 783.99 : 659.25, 0.18, 0.055, { category: 'fanfare', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try {
          const st2 = getState();
          if (!st2 || st2.paused || (st2.settings && st2.settings.sfxOn === false) || st2.ecoMode) return;
          playTone(isEvo ? 1046.5 : 880, isEvo ? 1318.5 : 1046.5, 0.15, 0.048, { category: 'fanfare', wave: 'sine', noJitter: true });
        } catch (_) {}
      }, 75);
      return true;
    },
    playPickConfirm: function () {
      const st = getState();
      if (!st || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return;
      playTone(659.25, 987.77, 0.09, 0.05, { category: 'fanfare', wave: 'sine', noJitter: true });
    },
    // M403-C1: Super-weapon 200-kill milestone deep bass hit + neon echo (auto-attenuated in ecoMode/mute)
    playSuperKillBassEcho: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(110, 48, 0.22, 0.072, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try {
          const s2 = getState();
          if (!s2 || s2.paused || (s2.settings && s2.settings.sfxOn === false) || s2.ecoMode) return;
          playTone(659.25, 987.77, 0.14, 0.044, { category: 'fanfare', wave: 'sine', noJitter: true });
        } catch (_) {}
      }, 85);
      return true;
    },
    superKillBassEchoReady: true,
    // M409-C1: Graze Overdrive instant high-frequency electric arc chirp (ecoMode/mute auto-converged)
    playGrazeElectricArcBurst: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(1174.66, 1760.0, 0.09, 0.042, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try {
          const s2 = getState();
          if (!s2 || s2.paused || (s2.settings && s2.settings.sfxOn === false) || s2.ecoMode) return;
          playTone(1567.98, 2349.32, 0.11, 0.036, { category: 'fanfare', wave: 'sine', noJitter: true });
        } catch (_) {}
      }, 55);
      return true;
    },
    grazeElectricArcBurstReady: true,
    // M412-C1: Dash near-bullet dodge crisp wind whoosh SFX (ecoMode/mute auto-converged)
    playDashWindWhoosh: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(780, 310, 0.12, 0.044, { category: 'fanfare', wave: 'triangle', noJitter: true });
      playTone(1320, 880, 0.09, 0.028, { category: 'fanfare', wave: 'sine', noJitter: true });
      return true;
    },
    dashWindWhooshReady: true,
    // M415-C1: First 1000-kill milestone low-frequency triumph chord (ecoMode/mute auto-converged)
    playKill1000TriumphChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(130.8, 130.8, 0.34, 0.055, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(196.0, 196.0, 0.28, 0.045, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 70);
      setTimeout(function () {
        try { playTone(261.6, 261.6, 0.32, 0.042, { category: 'fanfare', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 140);
      return true;
    },
    kill1000TriumphChordReady: true,
    // M418-C1: Boss kill victory harmonic tail (ecoMode/mute auto-converged)
    playBossKillVictoryTail: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(261.6, 261.6, 0.28, 0.05, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(329.6, 329.6, 0.28, 0.046, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 65);
      setTimeout(function () {
        try { playTone(523.3, 523.3, 0.36, 0.044, { category: 'fanfare', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 135);
      return true;
    },
    bossKillVictoryTailReady: true,
    // M419-C2: Boss <= 10% HP crisp heartbeat double-thump (ecoMode/mute auto-converged)
    playBoss10Heartbeat: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(92, 62, 0.11, 0.055, { category: 'fanfare', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try { playTone(110, 70, 0.10, 0.048, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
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
      playTone(587.3, 587.3, 0.16, 0.045, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(880.0, 880.0, 0.24, 0.042, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 65);
      return true;
    },
    kill1500BellAudioReady: true,
    // M452-C1: 100/300/500 kill milestone crisp low-mid resonance chime (ecoMode/mute auto-converged)
    playKillMilestoneResonance: function (milestone) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const base = milestone >= 500 ? 293.66 : (milestone >= 300 ? 246.94 : 220.0);
      playTone(base, base * 1.5, 0.14, 0.048, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(base * 2.0, base * 2.0, 0.18, 0.036, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 55);
      return true;
    },
    killMilestoneResonanceReady: true,
    // M455-C1: Graze >= 10 chain crisp high-frequency electric spark chime (ecoMode/mute auto-converged)
    playGrazeChain10Spark: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(1046.5, 1568.0, 0.09, 0.038, { category: 'fanfare', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try { playTone(1318.5, 1760.0, 0.08, 0.030, { category: 'fanfare', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 45);
      return true;
    },
    grazeChain10SparkReady: true,
    // M458-C1: Super-weapon fusion 0.35s bright golden major triad chime (ecoMode/mute auto-converged)
    playFusionTriadChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(523.25, 523.25, 0.14, 0.044, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(659.25, 659.25, 0.15, 0.040, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 60);
      setTimeout(function () {
        try { playTone(783.99, 1046.5, 0.22, 0.042, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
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
      playTone(330.0, 987.77, 0.24, 0.036, { category: 'fanfare', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try { playTone(659.25, 1318.5, 0.16, 0.028, { category: 'fanfare', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 90);
      return true;
    },
    magnetPullSweepAudioReady: true,
    // M467-C1: Revive / death-save shield crisp revival chord (ecoMode/mute auto-converged)
    playRevivePurifyChord: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(587.33, 587.33, 0.14, 0.042, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(739.99, 880.0, 0.16, 0.038, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 55);
      setTimeout(function () {
        try { playTone(1174.66, 1174.66, 0.24, 0.036, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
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
    bossShieldBreakAudioReady: true,
    // M470-C1: Dash / perfect dodge crisp wind chime (ecoMode/mute auto-converged)
    playDashWindChime: function () {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      playTone(520.0, 1040.0, 0.12, 0.032, { category: 'fanfare', wave: 'sine', noJitter: true });
      setTimeout(function () {
        try { playTone(1318.5, 1568.0, 0.08, 0.022, { category: 'fanfare', wave: 'triangle', noJitter: true }); } catch (_) {}
      }, 40);
      return true;
    },
    dashWindChimeAudioReady: true,
    // M473-C1: No-hit kill streak 50 / 150 crisp metallic resonance chime (ecoMode/mute gated)
    playStreakMetalChime: function (tier) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const hi = Number(tier) >= 150;
      playTone(hi ? 987.77 : 783.99, hi ? 1479.98 : 1174.66, 0.12, 0.036, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(hi ? 1567.98 : 1318.51, hi ? 1975.53 : 1567.98, 0.14, 0.028, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 48);
      return true;
    },
    streakMetalChimeAudioReady: true,
    // M476-C1: Level 10 / 20 breakthrough crisp dual-tone chord (ecoMode/mute gated)
    playLvBreakthroughChord: function (lv) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const hi = Number(lv) >= 20;
      playTone(hi ? 659.25 : 523.25, hi ? 987.77 : 783.99, 0.16, 0.040, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(hi ? 1318.51 : 1046.5, hi ? 1567.98 : 1318.51, 0.20, 0.032, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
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
      playTone(587.33, 880.0, 0.15, 0.038, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(880.0, 1174.66, 0.18, 0.030, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
      }, 60);
      return true;
    },
    relicAcquireAudioReady: true,
    // M484-C2: Stage advance (>=2) crisp ascending transition chime (ecoMode/mute gated)
    playStageAdvanceChord: function (stageNum) {
      const st = getState();
      if (!st || st.paused || (st.settings && st.settings.sfxOn === false) || st.ecoMode) return false;
      const shift = Math.min(4, Math.max(0, Number(stageNum || 2) - 2)) * 28;
      playTone(440 + shift, 659.25 + shift, 0.14, 0.036, { category: 'fanfare', wave: 'triangle', noJitter: true });
      setTimeout(function () {
        try { playTone(659.25 + shift, 987.77 + shift, 0.18, 0.030, { category: 'fanfare', wave: 'sine', noJitter: true }); } catch (_) {}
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
    shieldBreakAudioReady: true,

    playSurvive3mChord: playSurvive3mChord,
    playBoss3sCountdownTick: playBoss3sCountdownTick,
    playKill500Surge: playKill500Surge,
    playEvoSynthResonance: playEvoSynthResonance,
    playEvoFanfare: playEvoFanfare,
    getAudioBusStats() {
      return {
        maxGlobal: MAX_GLOBAL_VOICES,
        maxCategory: MAX_CAT_VOICES,
        activeGlobal: activeVoiceMap.global,
        xpStreakStep: xpStreakStep,
        dropped: voiceDroppedCount,
      };
    },
    getFusionChimeCount() { return fusionChimeCount; },
    isMutedOrPaused() {
      const st = getState();
      return Boolean(!st || st.paused || (st.settings && st.settings.sfxOn === false));
    },
  };
})();
