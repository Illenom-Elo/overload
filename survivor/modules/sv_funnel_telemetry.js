/**
 * Overload Survivor Mode — M13-C1 First-3-Min Funnel Telemetry Closure (sv_funnel_telemetry.js)
 * Tracks page_load -> run_start -> first_levelup -> survive_3min using the existing
 * Telemetry.send('run_heartbeat', ...) contract (zero server_telemetry.js edits) and
 * stores a compact rolling 20-run local summary in localStorage['sv_funnel_metrics_v1'].
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'sv_funnel_metrics_v1';
  const MAX_HISTORY = 20;

  const session = {
    sessionStartTs: Date.now(),
    runStarted: false,
    runStartWallTs: 0,
    firstLevelUpSec: null,
    survived3Min: false,
    milestoneTimings: {},
    stepsSent: {
      page_load: false,
      run_start: false,
      first_levelup: false,
      survive_3min: false,
      survive_5min: false,
      survive_10min: false,
      survive_20min: false,
    },
  };

  function getGameState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
    return window.state || null;
  }

  function getTelemetry() {
    try {
      if (typeof Telemetry !== 'undefined' && Telemetry) return Telemetry;
    } catch (_) {}
    return window.Telemetry || null;
  }

  function recordLocal(step, extra) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : { totals: {}, recent: [] };
      if (!data.totals || typeof data.totals !== 'object') data.totals = {};
      data.totals[step] = (Number(data.totals[step]) || 0) + 1;
      if (!Array.isArray(data.recent)) data.recent = [];
      data.recent.push({
        ts: new Date().toISOString(),
        step,
        ...(extra || {}),
      });
      if (data.recent.length > MAX_HISTORY) {
        data.recent = data.recent.slice(-MAX_HISTORY);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota / private mode errors
    }
  }

  function emitStep(step, extra) {
    if (session.stepsSent[step]) return;
    session.stepsSent[step] = true;
    try { if (typeof document !== 'undefined' && document.body) document.body.setAttribute('data-sv-milestones', String(['survive_3min', 'survive_5min', 'survive_10min', 'survive_20min'].filter((k) => Boolean(session.stepsSent[k])).length)); } catch (_) {}
    try { const stT = getGameState(); session.milestoneTimings[step] = Math.max(0, Math.round(Number(stT && stT.time) || 0)); } catch (_) {}
    recordLocal(step, extra);
    try {
      const tel = getTelemetry();
      if (tel && typeof tel.send === 'function') {
        tel.send('run_heartbeat', {
          svFunnelStep: step,
          ...(extra || {}),
        });
      }
    } catch (_) {
      // Never throw on telemetry failure
    }
  }

  function milestonePosCss() {
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    if (h > 0 && h <= 500 && w <= 960) {
      return 'position:fixed;top:86px;right:12px;left:auto;transform:none;min-height:36px;';
    }
    if (w <= 560) {
      return 'position:fixed;left:50%;bottom:calc(134px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);min-height:40px;';
    }
    return 'position:fixed;left:50%;top:96px;transform:translateX(-50%);';
  }
  function clearMilestonePills() {
    ['svMilestone3mPill', 'svMilestone5mPill', 'svMilestone10mPill', 'svMilestone20mPill'].forEach(function (id) {
      const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
  }

  if (typeof document !== 'undefined' && !document.getElementById('svMilestoneOverlayGuard')) {
    const mgStyle = document.createElement('style');
    mgStyle.id = 'svMilestoneOverlayGuard';
    mgStyle.textContent = 'body:has(.overlay.show) #svMilestone3mPill, body:has(.overlay.show) #svMilestone5mPill, body:has(.overlay.show) #svMilestone10mPill, body:has(.overlay.show) #svMilestone20mPill { display: none !important; pointer-events: none !important; }';
    (document.head || document.documentElement).appendChild(mgStyle);
  }

  // M359-C1: H5 Silent Mid-Run Checkpoint Resume (isolated key sv_run_checkpoint_v1, 0 vaultGears mutation)
  const CKPT_KEY = 'sv_run_checkpoint_v1';
  let lastCkptSaveSec = 0;

  emitStep('page_load', { vw: window.innerWidth, vh: window.innerHeight });

  // M699 [红队·减法]: Export telemetry/checkpoint tick hook into unified combat-feel loop (-1 setInterval)
  window.__svFunnelTick = function () {
    try {
      const st = getGameState();
      if (!st) return;

      const anyOverlayOpen = typeof document !== 'undefined' && Boolean(document.querySelector('.overlay.show'));
      if (st.mode !== 'play' || anyOverlayOpen) clearMilestonePills();
      if (st.mode === 'play') {
        if (!session.runStarted) {
          session.runStarted = true;
          session.runStartWallTs = Date.now();
          emitStep('run_start', {
            diff: st.selectedDiffId || 'n1',
            stage: st.stage || 1,
          });
        }

        const lv = Number(st.player && st.player.lv) || 1;
        const runSec = Number(st.time) || Math.round((Date.now() - session.runStartWallTs) / 1000);

        if (lv >= 2 && !session.stepsSent.first_levelup) {
          session.firstLevelUpSec = Number(runSec.toFixed(1));
          emitStep('first_levelup', {
            sec: session.firstLevelUpSec,
            within30s: session.firstLevelUpSec <= 30,
          });
        }

        if (runSec >= 180 && !session.stepsSent.survive_3min) {
          session.survived3Min = true;
          emitStep('survive_3min', {
            lv,
            kills: Number(st.kills) || 0,
            autoIdle: Boolean(st.settings && (st.settings.lightAutoMove || st.ecoMode)),
          });
          try {
            if (!st.ecoMode && localStorage.getItem('sv_3min_milestone_seen') !== '1') {
              localStorage.setItem('sv_3min_milestone_seen', '1');
              if (typeof toast === 'function') {
                toast('🎉 达成前 3 分钟生存里程碑！火力已逐步成型', '#6ef3c5');
              }
              if (!anyOverlayOpen && typeof document !== 'undefined' && !document.getElementById('svMilestone3mPill')) {
                clearMilestonePills();
                const mp = document.createElement('button');
                mp.type = 'button';
                mp.id = 'svMilestone3mPill';
                mp.style.cssText = milestonePosCss() + 'z-index:43;padding:6px 14px;border-radius:999px;background:rgba(12,34,28,0.92);border:1px solid rgba(110,243,197,0.75);color:#6ef3c5;font:700 11.5px/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap;touch-action:manipulation;';
                mp.textContent = '🎉 前 3 分钟达成 · 轻点收起';
                mp.addEventListener('click', function () { mp.remove(); });
                document.body.appendChild(mp);
                setTimeout(function () { if (mp.parentNode) mp.remove(); }, 4500);
              }
            }
          } catch (_) {}
        }

        if (runSec >= 300 && !session.stepsSent.survive_5min) {
          emitStep('survive_5min', {
            lv,
            kills: Number(st.kills) || 0,
            autoIdle: Boolean(st.settings && (st.settings.lightAutoMove || st.ecoMode)),
          });
          try {
            if (!st.ecoMode && localStorage.getItem('sv_5min_milestone_seen') !== '1') {
              localStorage.setItem('sv_5min_milestone_seen', '1');
              if (!anyOverlayOpen && typeof document !== 'undefined' && !document.getElementById('svMilestone5mPill')) {
                clearMilestonePills();
                const mp5 = document.createElement('button');
                mp5.type = 'button';
                mp5.id = 'svMilestone5mPill';
                mp5.style.cssText = milestonePosCss() + 'z-index:43;padding:6px 14px;border-radius:999px;background:rgba(30,20,56,0.94);border:1px solid rgba(192,132,252,0.75);color:#e9d5ff;font:700 11.5px/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap;touch-action:manipulation;';
                mp5.textContent = '🔥 达成 5 分钟潮汐突破 · 轻点收起';
                mp5.addEventListener('click', function () { mp5.remove(); });
                document.body.appendChild(mp5);
                setTimeout(function () { if (mp5.parentNode) mp5.remove(); }, 4500);
              }
            }
          } catch (_) {}
        }
        if (runSec >= 600 && !session.stepsSent.survive_10min) {
          emitStep('survive_10min', {
            lv,
            kills: Number(st.kills) || 0,
            autoIdle: Boolean(st.settings && (st.settings.lightAutoMove || st.ecoMode)),
          });
          try {
            if (!st.ecoMode && localStorage.getItem('sv_10min_milestone_seen') !== '1') {
              localStorage.setItem('sv_10min_milestone_seen', '1');
              if (!anyOverlayOpen && typeof document !== 'undefined' && !document.getElementById('svMilestone10mPill')) {
                clearMilestonePills();
                const mp10 = document.createElement('button');
                mp10.type = 'button';
                mp10.id = 'svMilestone10mPill';
                mp10.style.cssText = milestonePosCss() + 'z-index:43;padding:6px 14px;border-radius:999px;background:rgba(46,24,10,0.94);border:1px solid rgba(251,191,36,0.8);color:#fde68a;font:700 11.5px/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap;touch-action:manipulation;';
                mp10.textContent = '👑 达成 10 分钟持久战突破 · 轻点收起';
                mp10.addEventListener('click', function () { mp10.remove(); });
                document.body.appendChild(mp10);
                setTimeout(function () { if (mp10.parentNode) mp10.remove(); }, 4500);
              }
            }
          } catch (_) {}
        }
        if (runSec >= 1200 && !session.stepsSent.survive_20min) {
          emitStep('survive_20min', {
            lv,
            kills: Number(st.kills) || 0,
            autoIdle: Boolean(st.settings && (st.settings.lightAutoMove || st.ecoMode)),
          });
          try {
            if (!st.ecoMode && localStorage.getItem('sv_20min_milestone_seen') !== '1') {
              localStorage.setItem('sv_20min_milestone_seen', '1');
              if (!anyOverlayOpen && typeof document !== 'undefined' && !document.getElementById('svMilestone20mPill')) {
                clearMilestonePills();
                const mp20 = document.createElement('button');
                mp20.type = 'button';
                mp20.id = 'svMilestone20mPill';
                mp20.style.cssText = milestonePosCss() + 'z-index:43;padding:6px 14px;border-radius:999px;background:rgba(42,16,38,0.95);border:1px solid rgba(250,204,21,0.9);color:#fef08a;font:800 11.5px/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap;touch-action:manipulation;box-shadow:0 4px 18px rgba(250,204,21,0.35);';
                mp20.textContent = '🏆 达成 20 分钟终局持久战 · 轻点收起';
                mp20.addEventListener('click', function () { mp20.remove(); });
                document.body.appendChild(mp20);
                setTimeout(function () { if (mp20.parentNode) mp20.remove(); }, 5000);
              }
            }
          } catch (_) {}
        }
      } else if ((st.mode === 'start' || st.mode === 'menu') && session.runStarted) {
        clearMilestonePills();
        session.runStarted = false;
        session.firstLevelUpSec = null;
        session.survived3Min = false;
        session.stepsSent.run_start = false;
        session.stepsSent.first_levelup = false;
        session.stepsSent.survive_3min = false;
        session.stepsSent.survive_5min = false;
        session.stepsSent.survive_10min = false;
        session.stepsSent.survive_20min = false;
      }
      // M680 [红队·减法]: Folded checkpoint save & resume banner tick into primary 1000ms loop (-1 setInterval)
      if (st.mode === 'play' && !st.paused && (Number(st.time) || 0) >= 30) {
        const curSecCk = Math.floor(Number(st.time) || 0);
        if (curSecCk - lastCkptSaveSec >= 15) {
          lastCkptSaveSec = curSecCk;
          saveCheckpointNow();
        }
      }
      const ovCk = document.getElementById('overOverlay');
      if (ovCk && ovCk.classList.contains('show')) clearCheckpoint();
      renderResumeBanner();
    } catch (_) {
      // Fail-safe
    }
  };

  // M359-C1: H5 Silent Mid-Run Checkpoint Resume (constants hoisted above primary loop by M680)

  function saveCheckpointNow() {
    try {
      const st = getGameState();
      if (!st || st.mode !== 'play' || (Number(st.time) || 0) < 30) return null;
      const snap = {
        time: Math.round(Number(st.time) || 0),
        stage: Number(st.stage) || 1,
        kills: Number(st.kills) || 0,
        gold: Math.round(Number(st.gold) || 0),
        lv: Number(st.player && st.player.lv) || Number(st.lv) || 1,
        diffId: String(st.diffId || st.selectedDiffId || 'N1'),
        savedAt: Date.now(),
      };
      localStorage.setItem(CKPT_KEY, JSON.stringify(snap));
      return snap;
    } catch (_) { return null; }
  }

  function getCheckpoint() {
    try {
      const raw = localStorage.getItem(CKPT_KEY);
      if (!raw) return null;
      const snap = JSON.parse(raw);
      if (!snap || !snap.savedAt || (Date.now() - snap.savedAt) > 86400000) return null;
      return snap;
    } catch (_) { return null; }
  }

  function clearCheckpoint() {
    try { localStorage.removeItem(CKPT_KEY); } catch (_) {}
    const bar = document.getElementById('svResumeCkptBar');
    if (bar) bar.remove();
  }

  function renderResumeBanner() {
    try {
      const stOv = document.getElementById('startOverlay');
      if (!stOv || !stOv.classList.contains('show')) return;
      const snap = getCheckpoint();
      let bar = document.getElementById('svResumeCkptBar');
      if (!snap) {
        if (bar) bar.remove();
        return;
      }
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'svResumeCkptBar';
        bar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 8px;padding:7px 11px;border-radius:10px;background:rgba(24,33,66,0.92);border:1px solid rgba(250,204,21,0.6);color:#fef9c3;font:700 12px/1.3 system-ui,-apple-system,sans-serif;max-width:100%;box-sizing:border-box;';
        const anchor = document.querySelector('.sv-starter-wrap') || document.getElementById('startWeaponGrid');
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor);
        else return;
      }
      const mm = Math.floor(snap.time / 60);
      const ss = String(snap.time % 60).padStart(2, '0');
      bar.innerHTML =
        `<span>🔄 上局中断进度：第 ${snap.stage} 关 · ${mm}:${ss} · Lv.${snap.lv}</span>` +
        `<span style="display:inline-flex;gap:6px;">` +
        `<button type="button" id="svBtnResumeCkpt" style="min-height:32px;padding:4px 10px;border-radius:8px;border:none;background:linear-gradient(90deg,#facc15,#38bdf8);color:#061224;font:800 11.5px/1 system-ui,sans-serif;cursor:pointer;">一键续战</button>` +
        `<button type="button" id="svBtnDiscardCkpt" style="min-height:32px;padding:4px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.45);background:transparent;color:#cbd5e1;font:600 11.5px/1 system-ui,sans-serif;cursor:pointer;">放弃</button>` +
        `</span>`;
      const btnRes = bar.querySelector('#svBtnResumeCkpt');
      const btnDis = bar.querySelector('#svBtnDiscardCkpt');
      if (btnRes) {
        btnRes.onclick = function () {
          const s = getCheckpoint();
          clearCheckpoint();
          const nativeStart = document.getElementById('btnStartGame');
          if (nativeStart) nativeStart.click();
          else if (typeof startGame === 'function') startGame(false);
          if (s) {
            setTimeout(function () {
              try {
                const st = getGameState();
                if (st && st.mode === 'play') {
                  st.time = Math.max(Number(st.time) || 0, s.time);
                  st.stage = Math.max(Number(st.stage) || 1, s.stage);
                  st.gold = (Number(st.gold) || 0) + s.gold;
                  if (typeof showToast === 'function') showToast(`🔄 已恢复至第 ${s.stage} 关 (${mm}:${ss})`);
                }
              } catch (_) {}
            }, 180);
          }
        };
      }
      if (btnDis) btnDis.onclick = clearCheckpoint;
    } catch (_) {}
  }

  // M680 [红队·减法]: Merged duplicate 1500ms checkpoint/resume setInterval into primary 1000ms loop (-1 setInterval)

  window.__svFunnel = {
    milestonePillHudClearReady: true,
    milestone3MinToastReady: true,
    milestoneDismissReady: true,
    milestone5mPillReady: true,
    milestone10mPillReady: true,
    milestonePillMutexReady: true,
    milestone20mPillReady: true,
    milestoneOverlayGuardReady: true,
    milestoneOverlaySpawnGuardReady: true,
    funnelMilestoneCountAttrReady: true,
    runCheckpointResumeReady: true,
    saveCheckpointNow,
    getCheckpoint,
    clearCheckpoint,
    renderResumeBanner,
    clearMilestonePills,
    milestoneCountApiReady: true,
    milestoneTimingApiReady: true,
    funnelSummaryApiReady: true,
    funnelBadgeTextApiReady: true,
    funnelPhaseLabelApiReady: true,
    getMilestoneTimings() { return { ...session.milestoneTimings }; },
    getFunnelBadgeText() {
      if (session.stepsSent.survive_20min) return '🏅20分生存宗师';
      if (session.stepsSent.survive_10min) return '🏅10分持久战';
      if (session.stepsSent.survive_5min) return '🏅5分稳健';
      if (session.stepsSent.survive_3min || session.survived3Min) return '🏅3分破冰';
      return '';
    },
    getRunPhaseLabel() {
      const stP = getGameState();
      const sec = Math.max(0, Number(stP && stP.time) || 0);
      if (sec >= 600 || session.stepsSent.survive_10min) return '后期';
      if (sec >= 180 || session.stepsSent.survive_3min || session.survived3Min) return '成长期';
      return '开局期';
    },
    getFunnelSummary() {
      return {
        runStarted: session.runStarted,
        firstLevelUpSec: session.firstLevelUpSec,
        survived3Min: session.survived3Min,
        reachedMilestones: ['survive_3min', 'survive_5min', 'survive_10min', 'survive_20min'].filter((k) => Boolean(session.stepsSent[k])).length,
        stepsSent: { ...session.stepsSent },
        milestoneTimings: { ...session.milestoneTimings },
      };
    },
    getReachedMilestonesCount() {
      const ks = ['survive_3min', 'survive_5min', 'survive_10min', 'survive_20min'];
      let c = 0;
      for (let i = 0; i < ks.length; i++) if (session.stepsSent[ks[i]]) c++;
      return c;
    },
    getSession() {
      return { ...session, stepsSent: { ...session.stepsSent } };
    },
    getStoredSummary() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      } catch (_) {
        return {};
      }
    },
  };
})();
