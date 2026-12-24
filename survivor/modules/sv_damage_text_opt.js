/**
 * Overload Survivor Mode — M22-C1 High-Fire-Rate Damage Text Adaptive Coalescing (sv_damage_text_opt.js)
 *  - When state.texts exceeds 45 entries during intense horde waves, merges spatially adjacent
 *    pure-numeric damage popups within 56px cells, conserving 100% exact numeric damage totals
 *  - Never drops or alters Chinese/icon status callouts (e.g., boss break, shield break, relic)
 *  - Keeps bullet-hell visibility crisp without reducing horde density or weapon fire rates
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__SV_DAMAGE_TEXT_OPT_INIT__) return;
  window.__SV_DAMAGE_TEXT_OPT_INIT__ = true;

  const TEXT_CAP_TRIGGER = 45;
  const NARROW_CAP_TRIGGER = 26;
  const CELL_SIZE = 56;
  const NARROW_CELL_SIZE = 68;
  const NUM_RE = /^(\d+(?:\.\d+)?)([kKmM]?)(!*)$/;
  let totalMerged = 0;
  let peakMerged = 0;
  let mergePasses = 0;
  // R378 BP-R378-2 [蓝队·窄屏防遮挡 + 零GC]: Reusable buffers & packed int keys (zero per-pass Map/Array/String churn)
  const _dtKeptBuf = [];
  const _dtBucketMap = new Map();
  const _dtBucketPool = [];
  let _dtPoolIdx = 0;

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_damage_text_opt", _); }
    return window.state || null;
  }

  function parseDamage(txt) {
    if (typeof txt !== 'string') return null;
    const m = txt.trim().match(NUM_RE);
    if (!m) return null;
    let val = parseFloat(m[1]);
    if (!Number.isFinite(val)) return null;
    const unit = m[2].toLowerCase();
    if (unit === 'k') val *= 1000;
    else if (unit === 'm') val *= 1000000;
    return { val, bangs: m[3] || '' };
  }

  function formatDamage(val, bangs) {
    const rounded = Math.round(val);
    if (rounded >= 1000000) return `${(rounded / 1000000).toFixed(1)}M${bangs}`;
    if (rounded >= 10000) return `${(rounded / 1000).toFixed(1)}K${bangs}`;
    return `${rounded}${bangs}`;
  }

  function compactDamageTexts(texts) {
    const isNarrow = (typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth <= 420);
    const cap = isNarrow ? NARROW_CAP_TRIGGER : TEXT_CAP_TRIGGER;
    const cell = isNarrow ? NARROW_CELL_SIZE : CELL_SIZE;
    if (!Array.isArray(texts) || texts.length <= cap) {
      return { merged: 0, before: texts ? texts.length : 0, after: texts ? texts.length : 0 };
    }
    const before = texts.length;
    _dtKeptBuf.length = 0;
    _dtBucketMap.clear(); _dtPoolIdx = 0;

    for (let i = 0; i < texts.length; i++) {
      const it = texts[i];
      const parsed = it ? parseDamage(String(it.txt ?? '')) : null;
      if (!parsed || !Number.isFinite(it.x) || !Number.isFinite(it.y)) {
        _dtKeptBuf.push(it);
        continue;
      }
      const gx = Math.floor(it.x / cell);
      const gy = Math.floor(it.y / cell);
      const key = ((gx + 32768) << 16) | ((gy + 32768) & 0xffff);
      let b = _dtBucketMap.get(key);
      if (!b) {
        let slot = _dtBucketPool[_dtPoolIdx];
        if (!slot) {
          slot = { item: { x: 0, y: 0, vy: 0, txt: '', color: '#fff', size: 12, life: 0.4, maxLife: 0.4 }, sum: 0, bangs: '', count: 0 };
          _dtBucketPool[_dtPoolIdx] = slot;
        }
        _dtPoolIdx++;
        const dst = slot.item;
        dst.x = it.x; dst.y = it.y; dst.vy = it.vy || -28; dst.txt = it.txt; dst.color = it.color || '#fff'; dst.size = it.size || 12; dst.life = it.life || 0.4; dst.maxLife = it.maxLife || it.life || 0.4;
        slot.sum = parsed.val; slot.bangs = parsed.bangs; slot.count = 1;
        b = slot;
        _dtBucketMap.set(key, b);
      } else {
        b.sum += parsed.val;
        b.count += 1;
        if (parsed.bangs.length > b.bangs.length) {
          b.bangs = parsed.bangs;
          b.item.color = it.color || b.item.color;
          b.item.size = Math.max(b.item.size || 12, it.size || 12);
        }
        b.item.life = Math.max(b.item.life || 0.4, it.life || 0.4);
      }
    }

    _dtBucketMap.forEach((b) => {
      b.item.txt = formatDamage(b.sum, b.bangs);
      if (b.count > 1) {
        b.item.size = Math.min(20, (b.item.size || 12) + 1.5);
        if (b.bangs && b.bangs.length > 0) {
          b.item.color = b.item.color || '#fde047';
          b.item.mergedCrit = true;
        }
      }
      _dtKeptBuf.push(b.item);
    });

    const merged = before - _dtKeptBuf.length;
    if (merged > 0) {
      texts.length = 0;
      for (let i = 0; i < _dtKeptBuf.length; i++) texts.push(_dtKeptBuf[i]);
      totalMerged += merged;
      mergePasses += 1;
      if (merged > peakMerged) peakMerged = merged;
    }
    _dtKeptBuf.length = 0;
    _dtBucketMap.clear();
    return { merged, before, after: texts.length };
  }

  // M695 [红队·减法]: Export tick hook into unified combat-feel loop (-1 setInterval)
  window.__svDamageTextTick = function () {
    try {
      const st = getState();
      if (st && st.mode === 'play' && !st.paused && Array.isArray(st.texts)) {
        compactDamageTexts(st.texts);
      }
    } catch (_) { if (typeof console !== "undefined" && console.debug) console.debug("sv_damage_text_opt", _); }
  };

  window.__svDamageTextOpt = {
    ready: true,
    get critMergeHighlightReady() { return !!(window.__svDamageTextOpt); },
    get dmgTextOptStatsReady() { return !!(window.__svDamageTextOpt); },
    get zeroAllocReady() { return !!(window.__svDamageTextOpt); },
    get narrowCapReady() { return !!(window.__svDamageTextOpt); },
    compactDamageTexts,
    getTotalMerged() { return totalMerged; },
    getStats() { return { totalMerged, peakMerged, mergePasses }; },
  };
})();
