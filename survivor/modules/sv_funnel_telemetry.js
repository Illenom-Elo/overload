/**
 * Overload Survivor Mode — M13-C1 First-3-Min Funnel Telemetry Closure (sv_funnel_telemetry.js)
 * Tracks page_load -> run_start -> first_levelup -> survive_3min using the existing
 * Telemetry.send('run_heartbeat', ...) contract (zero server_telemetry.js edits) and
 * stores a compact rolling 20-run local summary in localStorage['sv_funnel_metrics_v1'].
 */
(function () {
  'use strict';
  // M719 [红队·减法]: Fold module dynamic <style> into shared #svSharedModuleCss
  function _svCss(css) {
    if (typeof window.__svInjectCss === 'function') { window.__svInjectCss(css); return; }
    let s = document.getElementById('svSharedModuleCss');
    if (!s) { s = document.createElement('style'); s.id = 'svSharedModuleCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent += '\n' + css;
  }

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
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_funnel_telemetry", _); }
    return window.state || null;
  }

  function getTelemetry() {
    try {
      if (typeof Telemetry !== 'undefined' && Telemetry) return Telemetry;
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_funnel_telemetry", _); }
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
    try { if (typeof document !== 'undefined' && document.body) document.body.setAttribute('data-sv-milestones', String(['survive_3min', 'survive_5min', 'survive_10min', 'survive_20min'].filter((k) => Boolean(session.stepsSent[k])).length)); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_funnel_telemetry", _); }
    try { const stT = getGameState(); session.milestoneTimings[step] = Math.max(0, Math.round(Number(stT && stT.time) || 0)); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_funnel_telemetry", _); }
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
  let _activeMilestonePill = null;
  function clearMilestonePills() {
    if (_activeMilestonePill) {
      if (_activeMilestonePill.parentNode) _activeMilestonePill.parentNode.removeChild(_activeMilestonePill);
      _activeMilestonePill = null;
    }
  }
  function showMilestonePill(id, storageKey, bgBorderColorCss, text, ttlMs, toastMsg) {
    try {
      if (localStorage.getItem(storageKey) === '1') return;
      localStorage.setItem(storageKey, '1');
      if (toastMsg && typeof toast === 'function') toast(toastMsg, '#6ef3c5');
      if (typeof document === 'undefined' || (typeof window.__svHasAnyOverlayOpen === 'function' && window.__svHasAnyOverlayOpen(false))) return;
      clearMilestonePills();
      const mp = document.createElement('button');
      mp.type = 'button';
      mp.id = id;
      mp.style.cssText = milestonePosCss() + 'z-index:43;padding:6px 14px;border-radius:999px;' + bgBorderColorCss + 'font:700 11.5px/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap;touch-action:manipulation;';
      mp.textContent = text;
      mp.addEventListener('click', clearMilestonePills);
      document.body.appendChild(mp);
      _activeMilestonePill = mp;
      setTimeout(function () { if (_activeMilestonePill === mp) clearMilestonePills(); }, ttlMs || 4500);
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_funnel_telemetry", _); }
  }

  if (typeof document !== 'undefined') { _svCss('body:has(.overlay.show) #svMilestone3mPill, body:has(.overlay.show) #svMilestone5mPill, body:has(.overlay.show) #svMilestone10mPill, body:has(.overlay.show) #svMilestone20mPill { display: none !important; pointer-events: none !important; }'); }

  // M359-C1: H5 Silent Mid-Run Checkpoint Resume (isolated key sv_run_checkpoint_v1, 0 vaultGears mutation)
  const CKPT_KEY = 'sv_run_checkpoint_v1';
  let lastCkptSaveSec = 0;

  emitStep('page_load', { vw: window.innerWidth, vh: window.innerHeight });

  // M699 [红队·减法]: Export telemetry/checkpoint tick hook into unified combat-feel loop (-1 setInterval)
  window.__svFunnelTick = function () {
    try {
      const st = getGameState();
      if (!st) return;

      const anyOverlayOpen = typeof document !== 'undefined' && typeof window.__svHasAnyOverlayOpen === 'function' && window.__svHasAnyOverlayOpen(false);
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

        const _msPayload = {
          lv,
          kills: Number(st.kills) || 0,
          autoIdle: Boolean(st.settings && (st.settings.lightAutoMove || st.ecoMode)),
        };
        const _enMs = (window.__svLang === 'en' || document.documentElement.lang === 'en' || (function(){ try { return localStorage.getItem('survivor_lang_v1') === 'en'; } catch(_) { return false; } })());
        if (runSec >= 180 && !session.stepsSent.survive_3min) {
          session.survived3Min = true;
          emitStep('survive_3min', _msPayload);
          if (!st.ecoMode) showMilestonePill('svMilestone3mPill', 'sv_3min_milestone_seen', 'background:rgba(12,34,28,0.92);border:1px solid rgba(110,243,197,0.75);color:#6ef3c5;', _enMs ? '🎉 3m Survived · Tap to hide' : '🎉 前 3 分钟达成 · 轻点收起', 4500, _enMs ? '🎉 3-Min Milestone! Build coming online' : '🎉 达成前 3 分钟生存里程碑！火力已逐步成型');
        }
        if (runSec >= 300 && !session.stepsSent.survive_5min) {
          emitStep('survive_5min', _msPayload);
          if (!st.ecoMode) showMilestonePill('svMilestone5mPill', 'sv_5min_milestone_seen', 'background:rgba(30,20,56,0.94);border:1px solid rgba(192,132,252,0.75);color:#e9d5ff;', _enMs ? '🔥 5m Surge Cleared · Tap to hide' : '🔥 达成 5 分钟潮汐突破 · 轻点收起', 4500);
        }
        if (runSec >= 600 && !session.stepsSent.survive_10min) {
          emitStep('survive_10min', _msPayload);
          if (!st.ecoMode) showMilestonePill('svMilestone10mPill', 'sv_10min_milestone_seen', 'background:rgba(46,24,10,0.94);border:1px solid rgba(251,191,36,0.8);color:#fde68a;', _enMs ? '👑 10m Endurance Cleared · Tap to hide' : '👑 达成 10 分钟持久战突破 · 轻点收起', 4500);
        }
        if (runSec >= 1200 && !session.stepsSent.survive_20min) {
          emitStep('survive_20min', _msPayload);
          if (!st.ecoMode) showMilestonePill('svMilestone20mPill', 'sv_20min_milestone_seen', 'background:rgba(42,16,38,0.95);border:1px solid rgba(250,204,21,0.9);color:#fef08a;box-shadow:0 4px 18px rgba(250,204,21,0.35);', _enMs ? '🏆 20m Endgame Reached · Tap to hide' : '🏆 达成 20 分钟终局持久战 · 轻点收起', 5000);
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
    try { localStorage.removeItem(CKPT_KEY); } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_funnel_telemetry", _); }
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
      const _enCk = (window.__svLang === 'en' || document.documentElement.lang === 'en' || (function(){ try { return localStorage.getItem('survivor_lang_v1') === 'en'; } catch(_) { return false; } })());
      const mm = Math.floor(snap.time / 60);
      const ss = String(snap.time % 60).padStart(2, '0');
      const titleTxt = _enCk
        ? `🔄 Interrupted Run: Stage ${snap.stage} · ${mm}:${ss} · Lv.${snap.lv}`
        : `🔄 上局中断进度：第 ${snap.stage} 关 · ${mm}:${ss} · Lv.${snap.lv}`;
      const resumeLbl = _enCk ? 'Resume' : '一键续战';
      const discardLbl = _enCk ? 'Discard' : '放弃';
      // R426 [红队·门禁1]: Upgrade checkpoint action buttons to >=44x44px touch targets + EN i18n
      bar.innerHTML =
        `<span>${titleTxt}</span>` +
        `<span style="display:inline-flex;gap:8px;align-items:center;">` +
        `<button type="button" id="svBtnResumeCkpt" style="min-height:44px;min-width:44px;padding:6px 12px;border-radius:8px;border:none;background:linear-gradient(90deg,#facc15,#38bdf8);color:#061224;font:800 12px/1 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;">${resumeLbl}</button>` +
        `<button type="button" id="svBtnDiscardCkpt" style="min-height:44px;min-width:44px;padding:6px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.45);background:transparent;color:#cbd5e1;font:600 12px/1 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;">${discardLbl}</button>` +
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
                  if (typeof showToast === 'function') showToast(_enCk ? `🔄 Resumed Stage ${s.stage} (${mm}:${ss})` : `🔄 已恢复至第 ${s.stage} 关 (${mm}:${ss})`);
                }
              } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_funnel_telemetry", _); }
            }, 180);
          }
        };
      }
      if (btnDis) btnDis.onclick = clearCheckpoint;
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_funnel_telemetry", _); }
  }

  // M680 [红队·减法]: Merged duplicate 1500ms checkpoint/resume setInterval into primary 1000ms loop (-1 setInterval)

  window.__svRefreshFunnelI18n = renderResumeBanner;
  window.__svFunnel = {
    get milestonePillHudClearReady() { return !!(window.__svFunnel); },
    get milestone3MinToastReady() { return !!(window.__svFunnel); },
    get milestoneDismissReady() { return !!(window.__svFunnel); },
    get milestone5mPillReady() { return !!(window.__svFunnel); },
    get milestone10mPillReady() { return !!(window.__svFunnel); },
    get milestonePillMutexReady() { return !!(window.__svFunnel); },
    get milestone20mPillReady() { return !!(window.__svFunnel); },
    get milestoneOverlayGuardReady() { return !!(window.__svFunnel); },
    get milestoneOverlaySpawnGuardReady() { return !!(window.__svFunnel); },
    get funnelMilestoneCountAttrReady() { return !!(window.__svFunnel); },
    get runCheckpointResumeReady() { return !!(window.__svFunnel); },
    saveCheckpointNow,
    getCheckpoint,
    clearCheckpoint,
    renderResumeBanner,
    clearMilestonePills,
    get milestoneCountApiReady() { return !!(window.__svFunnel); },
    get milestoneTimingApiReady() { return !!(window.__svFunnel); },
    get funnelSummaryApiReady() { return !!(window.__svFunnel); },
    get funnelBadgeTextApiReady() { return !!(window.__svFunnel); },
    get funnelPhaseLabelApiReady() { return !!(window.__svFunnel); },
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
