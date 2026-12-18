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
  const CELL_SIZE = 56;
  const NUM_RE = /^(\d+(?:\.\d+)?)([kKmM]?)(!*)$/;
  let totalMerged = 0;
  let peakMerged = 0;
  let mergePasses = 0;

  function getState() {
    try {
      if (typeof state !== 'undefined' && state) return state;
    } catch (_) {}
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
    if (!Array.isArray(texts) || texts.length <= TEXT_CAP_TRIGGER) {
      return { merged: 0, before: texts ? texts.length : 0, after: texts ? texts.length : 0 };
    }
    const before = texts.length;
    const kept = [];
    const buckets = new Map();

    for (let i = 0; i < texts.length; i++) {
      const it = texts[i];
      const parsed = it ? parseDamage(String(it.txt ?? '')) : null;
      if (!parsed || !Number.isFinite(it.x) || !Number.isFinite(it.y)) {
        kept.push(it);
        continue;
      }
      const key = `${Math.floor(it.x / CELL_SIZE)}:${Math.floor(it.y / CELL_SIZE)}`;
      let b = buckets.get(key);
      if (!b) {
        b = {
          item: Object.assign({}, it),
          sum: parsed.val,
          bangs: parsed.bangs,
          count: 1,
        };
        buckets.set(key, b);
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

    buckets.forEach((b) => {
      b.item.txt = formatDamage(b.sum, b.bangs);
      if (b.count > 1) {
        b.item.size = Math.min(20, (b.item.size || 12) + 1.5);
        if (b.bangs && b.bangs.length > 0) {
          b.item.color = b.item.color || '#fde047';
          b.item.mergedCrit = true;
        }
      }
      kept.push(b.item);
    });

    const merged = before - kept.length;
    if (merged > 0) {
      texts.length = 0;
      for (let i = 0; i < kept.length; i++) texts.push(kept[i]);
      totalMerged += merged;
      mergePasses += 1;
      if (merged > peakMerged) peakMerged = merged;
    }
    return { merged, before, after: texts.length };
  }

  // M695 [红队·减法]: Export tick hook into unified combat-feel loop (-1 setInterval)
  window.__svDamageTextTick = function () {
    try {
      const st = getState();
      if (st && st.mode === 'play' && !st.paused && Array.isArray(st.texts)) {
        compactDamageTexts(st.texts);
      }
    } catch (_) {}
  };

  window.__svDamageTextOpt = {
    ready: true,
    critMergeHighlightReady: true,
    dmgTextOptStatsReady: true,
    compactDamageTexts,
    getTotalMerged() { return totalMerged; },
    getStats() { return { totalMerged, peakMerged, mergePasses }; },
  };
})();
