/* Overload Survivor Mode — Read-only & ?qa=1 Automated QA Observability Hook */
(function () {
  if (typeof window === 'undefined' || window.__SV_QA_HOOK_INIT__) return;
  window.__SV_QA_HOOK_INIT__ = true;

  const isQaMode = (function () {
    try {
      return new URLSearchParams(window.location.search).get('qa') === '1';
    } catch (_) {
      return false;
    }
  })();

  function getSnapshot() {
    const snap = {
      qaMode: isQaMode,
      hasState: false,
      running: false,
      paused: false,
      stage: null,
      wave: null,
      enemyCount: 0,
      bulletCount: 0,
      enemyBulletCount: 0,
      vaultGearCount: 0,
      equippedSlotCount: 0,
      ecoMode: false,
      hasFeedbackBtn: Boolean(document.getElementById('svFeedbackBtn')),
      overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
    };
    try {
      if (typeof state !== 'undefined' && state) {
        snap.hasState = true;
        snap.running = Boolean(state.running);
        snap.paused = Boolean(state.paused);
        snap.stage = typeof state.stage === 'number' ? state.stage : null;
        snap.wave = typeof state.stage === 'number' ? state.stage : (typeof state.wave === 'number' ? state.wave : null);
        snap.enemyCount = Array.isArray(state.enemies) ? state.enemies.length : 0;
        snap.bulletCount = (Array.isArray(state.projectiles) ? state.projectiles.length : 0) + (Array.isArray(state.enemyBullets) ? state.enemyBullets.length : 0);
        snap.enemyBulletCount = Array.isArray(state.enemyBullets) ? state.enemyBullets.length : 0;
        snap.ecoMode = Boolean(state.ecoMode);
        if (state.meta && Array.isArray(state.meta.vaultGears)) {
          snap.vaultGearCount = state.meta.vaultGears.length;
        }
        if (state.meta && state.meta.equipped && typeof state.meta.equipped === 'object') {
          snap.equippedSlotCount = Object.values(state.meta.equipped).filter(Boolean).length;
        }
      }
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_qa_hook", _); }
    return snap;
  }

  function benchmarkTick(steps) {
    if (!isQaMode) return { ok: false, reason: 'qa_mode_required' };
    const n = Math.max(1, Math.min(120, Number(steps) || 30));
    if (typeof updateEnemies !== 'function' || typeof updateProjectiles !== 'function') {
      return { ok: false, reason: 'core_update_fns_missing' };
    }
    const dt = 1 / 60;
    const times = [];
    for (let i = 0; i < n; i++) {
      const t0 = performance.now();
      try {
        if (typeof updatePlayer === 'function') updatePlayer(dt);
        if (typeof updateWeapons === 'function') updateWeapons(dt);
        updateEnemies(dt);
        updateProjectiles(dt);
        if (typeof updateZonesAndPickups === 'function') updateZonesAndPickups(dt);
      } catch (e) {
        return { ok: false, error: String(e && e.message || e) };
      }
      times.push(performance.now() - t0);
    }
    times.sort(function (a, b) { return a - b; });
    const avg = times.reduce(function (a, b) { return a + b; }, 0) / times.length;
    const p95 = times[Math.min(times.length - 1, Math.floor(times.length * 0.95))];
    return {
      ok: true,
      steps: n,
      avgMs: Number(avg.toFixed(3)),
      p95Ms: Number(p95.toFixed(3)),
      maxMs: Number(times[times.length - 1].toFixed(3))
    };
  }

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.qa = {
    getSnapshot: getSnapshot,
    benchmarkTick: benchmarkTick
  };
  if (isQaMode) {
    window.__SV_QA__ = window.SurvivorModules.qa;
  }
})();
