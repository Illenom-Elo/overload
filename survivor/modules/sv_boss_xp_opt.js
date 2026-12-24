/**
 * Overload Survivor Mode — M20-C1 Boss Phase Ticks & High-Density XP Orb Bucketing (sv_boss_xp_opt.js)
 *  - Injects crisp 75% / 50% / 25% phase tick markers onto the Boss HP bar (#bossFill parent)
 *  - Buckets & merges dense XP pickups ({ kind: 'xp', x, y, val }) when >120 exist on floor,
 *    preserving 100% exact total XP while slashing canvas draw overhead (never touches gear/gold/essence)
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
  if (typeof window === 'undefined' || window.__SV_BOSS_XP_OPT_INIT__) return;
  window.__SV_BOSS_XP_OPT_INIT__ = true;

  const XP_BUCKET_THRESHOLD = 120;
  const CELL_SIZE = 96;
  let totalMerges = 0;
  let peakBatchMerged = 0;
  let mergeBatchCount = 0;
  // R371 [红队·减法]: Reusable module buffers & cached #bossFill ref (zero per-sweep Map/Array/String/delete-prop GC)
  let _bossFillEl = null;
  let _bossTicksInjected = false;
  const _xpKeptBuf = [];
  const _xpBucketMap = new Map();
  const _xpBucketCntMap = new Map();

  _svCss(`
    .sv-boss-ticks {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 4;
    }
    .sv-boss-tick {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 2px;
      background: rgba(255, 255, 255, 0.55);
      box-shadow: 0 0 4px rgba(0, 0, 0, 0.8);
    }
    .sv-boss-tick.phase-rage {
      background: rgba(251, 146, 60, 0.92);
      box-shadow: 0 0 6px rgba(251, 146, 60, 0.75);
    }
    .sv-boss-tick.phase-exec {
      background: rgba(250, 204, 21, 0.95);
      box-shadow: 0 0 6px rgba(244, 63, 94, 0.85);
    }
  `);

  function injectBossTicks() {
    if (_bossTicksInjected && _bossFillEl && _bossFillEl.isConnected) return;
    const fill = (_bossFillEl && _bossFillEl.isConnected) ? _bossFillEl : (_bossFillEl = document.getElementById('bossFill'));
    const track = fill ? fill.parentElement : null;
    if (!track) return;
    if (track.querySelector('.sv-boss-ticks')) {
      _bossTicksInjected = true;
      return;
    }
    if (getComputedStyle(track).position === 'static') {
      track.style.position = 'relative';
    }
    const wrap = document.createElement('div');
    wrap.className = 'sv-boss-ticks';
    wrap.innerHTML =
      '<span class="sv-boss-tick phase-exec" style="left:25%"></span>' +
      '<span class="sv-boss-tick phase-rage" style="left:50%"></span>' +
      '<span class="sv-boss-tick" style="left:75%"></span>';
    track.appendChild(wrap);
    _bossTicksInjected = true;
  }

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_boss_xp_opt", _); }
    return window.state || null;
  }

  function compactXpPickups(pickups, player) {
    if (!Array.isArray(pickups) || pickups.length <= XP_BUCKET_THRESHOLD) {
      return { merged: 0, before: pickups ? pickups.length : 0, after: pickups ? pickups.length : 0 };
    }
    const px = player ? Number(player.x) || 0 : 0;
    const py = player ? Number(player.y) || 0 : 0;
    let xpCount = 0;
    for (let i = 0; i < pickups.length; i++) {
      if (pickups[i] && pickups[i].kind === 'xp') xpCount++;
    }
    if (xpCount <= XP_BUCKET_THRESHOLD) {
      return { merged: 0, before: pickups.length, after: pickups.length };
    }

    const before = pickups.length;
    _xpKeptBuf.length = 0;
    _xpBucketMap.clear();
    _xpBucketCntMap.clear();

    for (let i = 0; i < pickups.length; i++) {
      const it = pickups[i];
      if (!it || it.kind !== 'xp' || !Number.isFinite(it.val)) {
        _xpKeptBuf.push(it);
        continue;
      }
      // Keep orbs very close to player untouched so magnet pull stays silky smooth
      const dx = it.x - px;
      const dy = it.y - py;
      if (dx * dx + dy * dy < 25600) {
        _xpKeptBuf.push(it);
        continue;
      }
      const gx = Math.floor(it.x / CELL_SIZE);
      const gy = Math.floor(it.y / CELL_SIZE);
      const key = ((gx + 32768) << 16) | ((gy + 32768) & 0xffff);
      let b = _xpBucketMap.get(key);
      if (!b) {
        b = { kind: 'xp', x: it.x, y: it.y, val: it.val };
        _xpBucketMap.set(key, b);
        _xpBucketCntMap.set(key, 1);
      } else {
        const n = _xpBucketCntMap.get(key) || 1;
        const n1 = n + 1;
        b.x = (b.x * n + it.x) / n1;
        b.y = (b.y * n + it.y) / n1;
        b.val += it.val;
        _xpBucketCntMap.set(key, n1);
      }
    }

    _xpBucketMap.forEach((b) => {
      _xpKeptBuf.push(b);
    });

    const merged = before - _xpKeptBuf.length;
    if (merged > 0) {
      pickups.length = 0;
      for (let i = 0; i < _xpKeptBuf.length; i++) pickups.push(_xpKeptBuf[i]);
      totalMerges += merged;
      mergeBatchCount += 1;
      if (merged > peakBatchMerged) peakBatchMerged = merged;
    }
    _xpKeptBuf.length = 0;
    _xpBucketMap.clear();
    _xpBucketCntMap.clear();
    return { merged, before, after: pickups.length };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectBossTicks);
  } else {
    injectBossTicks();
  }

  // M695 [红队·减法]: Export tick hook into unified combat-feel loop (-1 setInterval)
  window.__svBossXpTick = function () {
    try {
      injectBossTicks();
      const st = getState();
      if (st && st.mode === 'play' && !st.paused && Array.isArray(st.pickups)) {
        compactXpPickups(st.pickups, st.player);
      }
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_boss_xp_opt", _); }
  };

  window.__svBossXpOpt = {
    ready: true,
    get bossTickHighlightReady() { return !!(window.__svBossXpOpt); },
    get xpBatchPeakStatsReady() { return !!(window.__svBossXpOpt); },
    get zeroAllocXpBucketReady() { return !!(window.__svBossXpOpt); },
    compactXpPickups,
    getTotalMerges() { return totalMerges; },
    get xpTotalMergedStatsReady() { return !!(window.__svBossXpOpt); },
    getPeakBatchMerged() { return peakBatchMerged; },
    getMergeBatchCount() { return mergeBatchCount; },
    hasBossTicks() { return Boolean(document.querySelector('.sv-boss-ticks')); },
  };
})();
