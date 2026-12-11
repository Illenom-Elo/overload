/* ============================================================================
 * dd_chibi_svg.js — 4K Q-Chibi Layered 2D Puppet Rig (15 Heroes, Per-Hero Calibrated)
 * ============================================================================
 * Renders each hero's REAL 4K hand-drawn Q-chibi WebP sprite as a seamless
 * CSS-articulated 2D puppet calibrated from per-hero alpha-channel measurements:
 *  - Bipedal heroes (clean visible left/right boots): exact per-hero {l, m, r, t}
 *    so tails, capes, and right feet are NEVER clipped or split at x=50%.
 *  - Flowing-gown / wide-cloak heroes (continuous hem at y=80..95%): seamless
 *    'gown' mode (no artificial vertical tear across robes/dresses; crisp DD
 *    upright footstep cadence + lower-hem glide).
 */
(function (global) {
  'use strict';

  const HERO_ACCENTS = {
    gpt_dragon:       { slash: '#fde047', glow: '#f97316', ring: '#fb923c' },
    claude_flame:     { slash: '#fb923c', glow: '#f59e0b', ring: '#fde047' },
    gemini_cat:       { slash: '#60a5fa', glow: '#818cf8', ring: '#38bdf8' },
    kimi_moon:        { slash: '#67e8f9', glow: '#22d3ee', ring: '#a5f3fc' },
    ds_whale:         { slash: '#38bdf8', glow: '#0284c7', ring: '#7dd3fc' },
    qwen_summon:      { slash: '#c084fc', glow: '#a855f7', ring: '#e879f9' },
    grok_vamp:        { slash: '#f43f5e', glow: '#be123c', ring: '#fb7185' },
    glm_fox:          { slash: '#a78bfa', glow: '#38bdf8', ring: '#c4b5fd' },
    wenxin_antique:   { slash: '#fcd34d', glow: '#f59e0b', ring: '#fef08a' },
    sd_seed:          { slash: '#4ade80', glow: '#22c55e', ring: '#86efac' },
    minimax_conch:    { slash: '#f472b6', glow: '#38bdf8', ring: '#fbcfe8' },
    mistral_baguette: { slash: '#fbbf24', glow: '#ef4444', ring: '#fde68a' },
    llama_alpaca:     { slash: '#c4b5fd', glow: '#38bdf8', ring: '#e9d5ff' },
    mimo_jester:      { slash: '#fb7185', glow: '#fbbf24', ring: '#fda4af' },
    longcat_hunter:   { slash: '#fcd34d', glow: '#f59e0b', ring: '#fde047' },
  };

  // Exact alpha-measured rig profiles for all 15 heroes (zero foot-splitting / zero tail-tearing)
  const HERO_RIG_PROFILES = {
    // Bipedal heroes with cleanly separated left/right boots (exact measured mid-seam & bounds)
    mimo_jester:      { mode: 'biped', l: 38, m: 50,   r: 62, t: 81 },
    longcat_hunter:   { mode: 'biped', l: 35, m: 45.8, r: 57, t: 81 },
    sd_seed:          { mode: 'biped', l: 38, m: 47.8, r: 58, t: 81 },
    llama_alpaca:     { mode: 'biped', l: 35, m: 47.5, r: 60, t: 82 },
    glm_fox:          { mode: 'gown' },
    gemini_cat:       { mode: 'biped', l: 36, m: 50,   r: 64, t: 85 },
    minimax_conch:    { mode: 'gown' },
    mistral_baguette: { mode: 'biped', l: 41.5, m: 50, r: 61, t: 85 },
    // Long-robe / flowing-dress / wide-cloak heroes: seamless gown-step mode (zero vertical tear)
    gpt_dragon:       { mode: 'gown' },
    grok_vamp:        { mode: 'gown' },
    kimi_moon:        { mode: 'gown' },
    claude_flame:     { mode: 'gown' },
    wenxin_antique:   { mode: 'gown' },
    qwen_summon:      { mode: 'gown' },
    ds_whale:         { mode: 'gown' },
  };

  function normalizeAssetPath(p) {
    return (typeof p === 'string' && /^assets\//.test(p)) ? '../' + p : p;
  }

  function migrateSavedAssetPaths(st) {
    if (!st || typeof st !== 'object') return false;
    let changed = false;
    const fix = (o, k) => { if (o && typeof o[k] === 'string' && /^assets\//.test(o[k])) { o[k] = '../' + o[k]; changed = true; } };
    const fixU = u => { fix(u, 'sprite'); fix(u, 'degradedSprite'); fix(u, 'origSprite'); };
    (st.roster || []).forEach(fixU);
    (st.stagecoach || []).forEach(fixU);
    (st.graveyard || []).forEach(fixU);
    if (st.pendingResurrection && Array.isArray(st.pendingResurrection.candidates)) st.pendingResurrection.candidates.forEach(fixU);
    (st.craftedItems || []).forEach(c => fix(c, 'icon'));
    if (st.exp) {
      if (st.exp.activeCombat) { (st.exp.activeCombat.heroes || []).forEach(fixU); (st.exp.activeCombat.enemies || []).forEach(fixU); }
      if (Array.isArray(st.exp.map)) st.exp.map.forEach(rm => { if (rm && Array.isArray(rm.enemies)) rm.enemies.forEach(fixU); });
    }
    return changed;
  }

  const _hasOwn = Object.prototype.hasOwnProperty;
  function _own(map, k) { return (typeof k === 'string' && _hasOwn.call(map, k)) ? map[k] : null; }

  function resolveHeroSprite(hero) {
    const rawId = (hero && (hero.id || hero.heroId));
    const id = (typeof rawId === 'string' && _own(HERO_ACCENTS, rawId)) ? rawId : 'gpt_dragon';
    const defPath = id === 'ds_whale' ? '../assets/dd_heroes/4k/ds_whale_v1.webp' : `../assets/dd_heroes/4k/${id}.webp`;
    if (hero && hero.sprite && typeof hero.sprite === 'string') {
      const p = normalizeAssetPath(hero.sprite.trim());
      if (!/^(\.\.\/)?assets\/|^(data:image\/)/i.test(p)) return defPath;
      const m = p.match(/assets\/dd_heroes\/4k\/([^/?#]+)$/);
      if (m && global.DDSaveGuard && global.DDSaveGuard.VALID_4K_SPRITES && !_own(global.DDSaveGuard.VALID_4K_SPRITES, m[1])) return defPath;
      return p;
    }
    return defPath;
  }

  function escapeAttr(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderHeroSvg(heroOrId) {
    const hero = (heroOrId && typeof heroOrId === 'object') ? heroOrId : { id: heroOrId || 'gpt_dragon' };
    const rawId = hero.id || hero.heroId;
    const id = (typeof rawId === 'string' && _own(HERO_ACCENTS, rawId)) ? rawId : 'gpt_dragon';
    const name = escapeAttr(hero.zh_name || hero.name || id);
    const sprite = escapeAttr(resolveHeroSprite(hero));
    const acc = _own(HERO_ACCENTS, id) || HERO_ACCENTS.gpt_dragon;
    const prof = (hero.isDegraded ? { mode: 'gown' } : (_own(HERO_RIG_PROFILES, id) || { mode: 'gown' }));

    let rigInner = '';
    if (prof.mode === 'biped') {
      const l = prof.l, m = prof.m, r = prof.r, t = prof.t;
      const tLeg = Math.max(70, t - 3);
      const rRem = +(100 - r).toFixed(1);
      const mRem = +(100 - m).toFixed(1);
      const pivL = +((l + m) / 2).toFixed(1);
      const pivR = +((m + r) / 2).toFixed(1);
      const upperClip = `polygon(0% 0%, 100% 0%, 100% 100%, ${r}% 100%, ${r}% ${t}%, ${l}% ${t}%, ${l}% 100%, 0% 100%)`;
      const legLClip = `inset(${tLeg}% ${mRem}% 0% ${l}%)`;
      const legRClip = `inset(${tLeg}% ${rRem}% 0% ${m}%)`;
      rigInner = `
    <img src="${sprite}" class="chibi4k-layer chibi4k-leg-l" style="clip-path:${legLClip};transform-origin:${pivL}% ${tLeg + 1}%;" alt="" draggable="false">
    <img src="${sprite}" class="chibi4k-layer chibi4k-leg-r" style="clip-path:${legRClip};transform-origin:${pivR}% ${tLeg + 1}%;" alt="" draggable="false">
    <img src="${sprite}" class="chibi4k-layer chibi4k-upper" style="clip-path:${upperClip};" alt="${name}" draggable="false">`;
    } else {
      // Seamless gown/cloak mode: full intact 4K silhouette with zero vertical split-seam
      rigInner = `
    <img src="${sprite}" class="chibi4k-layer chibi4k-gown-full" alt="${name}" draggable="false">`;
    }

    return `
<div class="unit-sprite chibi4k-puppet" data-hero-id="${escapeAttr(id)}" data-rig-mode="${prof.mode}" style="--hero-slash:${acc.slash};--hero-glow:${acc.glow};--hero-ring:${acc.ring};">
  <div class="chibi4k-shadow"></div>
  <div class="chibi4k-rig">${rigInner}
  </div>
  <svg class="chibi4k-fx-overlay" viewBox="0 0 200 220" style="filter:drop-shadow(0 0 7px ${acc.glow});" aria-hidden="true">
    <g class="chibi-dust" opacity="0">
      <circle cx="52" cy="196" r="6" fill="${acc.ring}" fill-opacity="0.62"/>
      <circle cx="38" cy="201" r="4.5" fill="${acc.slash}" fill-opacity="0.48"/>
    </g>
    <g class="chibi-fx-layer">
      <path class="chibi-slash-arc" d="M 118 42 Q 194 106 130 176 Q 162 112 118 42 Z"
            fill="${acc.slash}" stroke="${acc.glow}" stroke-width="3" opacity="0"/>
      <g class="chibi-shield-fx" opacity="0">
        <path d="M 134 62 Q 178 112 134 166 Q 156 114 134 62 Z"
              fill="${acc.glow}" fill-opacity="0.28" stroke="${acc.ring}" stroke-width="4" stroke-linejoin="round"/>
      </g>
      <g class="chibi-cast-ring" opacity="0">
        <ellipse cx="100" cy="196" rx="64" ry="15" fill="none" stroke="${acc.ring}" stroke-width="4" stroke-dasharray="10 6"/>
        <ellipse cx="100" cy="196" rx="46" ry="10" fill="none" stroke="${acc.slash}" stroke-width="2.5"/>
      </g>
      <g class="chibi-ranged-flash" opacity="0">
        <polygon points="154,104 168,94 163,108 186,112 163,116 168,130 154,120 144,112"
                 fill="${acc.slash}" stroke="${acc.glow}" stroke-width="2"/>
      </g>
      <g class="chibi-flurry-arcs" opacity="0">
        <path d="M 116 56 Q 186 82 140 128" fill="none" stroke="${acc.slash}" stroke-width="6" stroke-linecap="round"/>
        <path d="M 122 104 Q 194 128 136 168" fill="none" stroke="${acc.glow}" stroke-width="5" stroke-linecap="round"/>
        <path d="M 106 80 Q 178 106 148 150" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      </g>
      <g class="chibi-execute-cleave" opacity="0">
        <path d="M 92 22 Q 198 92 144 196 Q 162 114 92 22 Z" fill="${acc.glow}" stroke="#ffffff" stroke-width="3"/>
      </g>
      <g class="chibi-throw-arc" opacity="0">
        <path d="M 118 86 Q 160 44 190 96" fill="none" stroke="${acc.ring}" stroke-width="4" stroke-dasharray="7 5" stroke-linecap="round"/>
        <circle cx="186" cy="94" r="9" fill="${acc.slash}" stroke="${acc.glow}" stroke-width="2.5"/>
      </g>
      <g class="chibi-detonate-ring" opacity="0">
        <circle cx="100" cy="116" r="56" fill="none" stroke="${acc.glow}" stroke-width="7"/>
        <circle cx="100" cy="116" r="38" fill="none" stroke="${acc.slash}" stroke-width="4" stroke-dasharray="10 6"/>
      </g>
    </g>
  </svg>
</div>`.trim();
  }

  global.DDChibiSvg = {
    renderHeroSvg,
    normalizeAssetPath,
    migrateSavedAssetPaths,
    HERO_ACCENTS,
    HERO_RIG_PROFILES,
  };
})(typeof window !== 'undefined' ? window : globalThis);
