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

  function playTone(freqStart, freqEnd, durSec, gainPeak) {
    const ac = ensureAudioCtx();
    if (!ac || ac.state === 'suspended') return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + durSec);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + durSec + 0.01);
    } catch (_) {}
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
        } else if (sfxOn && !isPaused && ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
      }

      if (!sfxOn || isPaused || st.ecoMode) return;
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
      if (!window.__svGraze) return;
      const g = window.__svGraze.getStats();
      const nowMs = Date.now();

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
    getFusionChimeCount() { return fusionChimeCount; },
    isMutedOrPaused() {
      const st = getState();
      return Boolean(!st || st.paused || (st.settings && st.settings.sfxOn === false));
    },
  };
})();
