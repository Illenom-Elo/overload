/* ============================================================================
 * dd_chibi_svg.js — 4K Q-Chibi Layered 2D Puppet Rig (15 Heroes)
 * ============================================================================
 * Renders each hero's REAL 4K hand-drawn Q-chibi WebP sprite as a seamless
 * 3-layer CSS-articulated 2D puppet (upper body + independent left/right legs)
 * with ground shadow and combat VFX overlay (slash arc, shield, cast ring, dust).
 * Preserves 100% of the original 4K Q-chibi artwork with Darkest Dungeon-style
 * steady-torso / feet-only corridor walking and dynamic combat choreography.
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

  function resolveHeroSprite(hero) {
    if (hero && hero.sprite && typeof hero.sprite === 'string') return hero.sprite;
    const id = (hero && (hero.id || hero.heroId)) || 'gpt_dragon';
    if (id === 'ds_whale') return 'assets/dd_heroes/4k/ds_whale_v1.webp';
    return `assets/dd_heroes/4k/${id}.webp`;
  }

  function escapeAttr(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /**
   * Renders the real 4K Q-chibi hero sprite as an articulated 3-layer 2D puppet.
   * Keeps the exact same public API (DDChibiSvg.renderHeroSvg) so battlefield,
   * equip pedestal, and skill preview all display the authentic 4K Q-chibi art.
   */
  function renderHeroSvg(heroOrId) {
    const hero = (heroOrId && typeof heroOrId === 'object') ? heroOrId : { id: heroOrId || 'gpt_dragon' };
    const id = hero.id || hero.heroId || 'gpt_dragon';
    const name = escapeAttr(hero.zh_name || hero.name || id);
    const sprite = escapeAttr(resolveHeroSprite(hero));
    const acc = HERO_ACCENTS[id] || HERO_ACCENTS.gpt_dragon;

    return `
<div class="unit-sprite chibi4k-puppet" data-hero-id="${escapeAttr(id)}">
  <div class="chibi4k-shadow"></div>
  <div class="chibi4k-rig">
    <img src="${sprite}" class="chibi4k-layer chibi4k-leg-l" alt="" draggable="false">
    <img src="${sprite}" class="chibi4k-layer chibi4k-leg-r" alt="" draggable="false">
    <img src="${sprite}" class="chibi4k-layer chibi4k-upper" alt="${name}" draggable="false">
  </div>
  <svg class="chibi4k-fx-overlay" viewBox="0 0 200 220" aria-hidden="true">
    <g class="chibi-dust" opacity="0">
      <circle cx="52" cy="196" r="6" fill="rgba(235,235,248,0.68)"/>
      <circle cx="38" cy="201" r="4.5" fill="rgba(220,225,245,0.52)"/>
    </g>
    <g class="chibi-fx-layer">
      <path class="chibi-slash-arc" d="M 118 42 Q 194 106 130 176 Q 162 112 118 42 Z"
            fill="${acc.slash}" stroke="${acc.glow}" stroke-width="3" opacity="0"/>
      <g class="chibi-shield-fx" opacity="0">
        <path d="M 134 62 Q 178 112 134 166 Q 156 114 134 62 Z"
              fill="rgba(56,189,248,0.34)" stroke="#7dd3fc" stroke-width="4" stroke-linejoin="round"/>
      </g>
      <g class="chibi-cast-ring" opacity="0">
        <ellipse cx="100" cy="196" rx="64" ry="15" fill="none" stroke="${acc.ring}" stroke-width="4" stroke-dasharray="10 6"/>
        <ellipse cx="100" cy="196" rx="46" ry="10" fill="none" stroke="${acc.slash}" stroke-width="2.5"/>
      </g>
      <g class="chibi-ranged-flash" opacity="0">
        <polygon points="154,104 168,94 163,108 186,112 163,116 168,130 154,120 144,112"
                 fill="${acc.slash}" stroke="${acc.glow}" stroke-width="2"/>
      </g>
    </g>
  </svg>
</div>`.trim();
  }

  global.DDChibiSvg = {
    renderHeroSvg,
    HERO_ACCENTS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
