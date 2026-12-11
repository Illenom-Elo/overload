/* ============================================================================
 * Overload Darkest-Dungeon Mode — Cel-Shaded Q-Chibi Equipment SVG Icon Engine
 * Matches the bright, crisp Japanese anime Q-chibi hero art style (bold dark
 * ink outline #1b1429, luminous cel highlights, gem sparkles) across:
 *   - All 15 Hero Class Relic Sets (separate icons for Amulet & Signature piece)
 *   - All 10 Body Slots x 7 Regional Elemental Themes (70+ distinct silhouettes)
 * ============================================================================ */
(function (global) {
  'use strict';

  const ELEM_PALETTE = {
    freeze: { bg1: '#1d4ed8', bg2: '#0f172a', main: '#7dd3fc', hi: '#e0f2fe', accent: '#38bdf8', rim: '#bae6fd' },
    burn:   { bg1: '#c2410c', bg2: '#431407', main: '#fb923c', hi: '#fef08a', accent: '#ef4444', rim: '#fde047' },
    bleed:  { bg1: '#9f1239', bg2: '#2a0612', main: '#fb7185', hi: '#ffe4e6', accent: '#e11d48', rim: '#fda4af' },
    poison: { bg1: '#15803d', bg2: '#052e16', main: '#4ade80', hi: '#dcfce7', accent: '#a3e635', rim: '#86efac' },
    shock:  { bg1: '#4338ca', bg2: '#1e1b4b', main: '#a5b4fc', hi: '#fef9c3', accent: '#facc15', rim: '#c7d2fe' },
    sunder: { bg1: '#b45309', bg2: '#3f2208', main: '#fbbf24', hi: '#fef3c7', accent: '#f59e0b', rim: '#fde68a' },
    curse:  { bg1: '#6b21a8', bg2: '#24073d', main: '#d8b4fe', hi: '#f5d0fe', accent: '#c084fc', rim: '#e9d5ff' },
    void:   { bg1: '#312e81', bg2: '#0c0a24', main: '#f472b6', hi: '#a5f3fc', accent: '#818cf8', rim: '#fbcfe8' },
    holy:   { bg1: '#ca8a04', bg2: '#422006', main: '#fde047', hi: '#fef9c3', accent: '#f59e0b', rim: '#fef08a' },
  };

  const RARITY_FRAME = {
    mythic:    { stroke: '#fde047', glow: '#f59e0b', star: '#fef08a' },
    legendary: { stroke: '#fb923c', glow: '#ea580c', star: '#fed7aa' },
    epic:      { stroke: '#c084fc', glow: '#9333ea', star: '#f3e8ff' },
    rare:      { stroke: '#38bdf8', glow: '#0284c7', star: '#e0f2fe' },
    uncommon:  { stroke: '#4ade80', glow: '#16a34a', star: '#dcfce7' },
  };

  const HERO_RELIC_PAL = {
    ds_whale:         { bg1: '#0369a1', bg2: '#082f49', main: '#7dd3fc', hi: '#ffffff', accent: '#0ea5e9', rim: '#bae6fd', motif: 'whale' },
    gpt_dragon:       { bg1: '#b91c1c', bg2: '#450a0a', main: '#fde047', hi: '#fffbeb', accent: '#ef4444', rim: '#fbbf24', motif: 'dragon' },
    claude_flame:     { bg1: '#d97706', bg2: '#451a03', main: '#facc15', hi: '#fef9c3', accent: '#ea580c', rim: '#fde047', motif: 'sunflower' },
    gemini_cat:       { bg1: '#9d174d', bg2: '#1e1b4b', main: '#f9a8d4', hi: '#67e8f9', accent: '#db2777', rim: '#fbcfe8', motif: 'catstar' },
    grok_vamp:        { bg1: '#881337', bg2: '#1f050d', main: '#fda4af', hi: '#fff1f2', accent: '#e11d48', rim: '#fb7185', motif: 'bat' },
    sd_seed:          { bg1: '#15803d', bg2: '#052e16', main: '#86efac', hi: '#fef08a', accent: '#22c55e', rim: '#bbf7d0', motif: 'flask' },
    minimax_conch:    { bg1: '#0f766e', bg2: '#042f2e', main: '#fbcfe8', hi: '#ffffff', accent: '#2dd4bf', rim: '#99f6e4', motif: 'conch' },
    kimi_moon:        { bg1: '#6d28d9', bg2: '#1e103d', main: '#fde047', hi: '#f5f3ff', accent: '#a855f7', rim: '#e9d5ff', motif: 'moon' },
    glm_fox:          { bg1: '#4338ca', bg2: '#18181b', main: '#fdba74', hi: '#ffffff', accent: '#7dd3fc', rim: '#fed7aa', motif: 'fox' },
    qwen_summon:      { bg1: '#3730a3', bg2: '#0f172a', main: '#67e8f9', hi: '#ffffff', accent: '#818cf8', rim: '#a5b4fc', motif: 'drone' },
    wenxin_antique:   { bg1: '#1d4ed8', bg2: '#172554', main: '#eff6ff', hi: '#fde68a', accent: '#2563eb', rim: '#93c5fd', motif: 'porcelain' },
    mistral_baguette: { bg1: '#b45309', bg2: '#1e3a8a', main: '#fbbf24', hi: '#fef9c3', accent: '#dc2626', rim: '#fde047', motif: 'baguette' },
    llama_alpaca:     { bg1: '#4d7c0f', bg2: '#2e1065', main: '#f5f5f4', hi: '#bef264', accent: '#a855f7', rim: '#d9f99d', motif: 'bell' },
    longcat_hunter:   { bg1: '#15803d', bg2: '#14532d', main: '#facc15', hi: '#ecfdf5', accent: '#34d399', rim: '#fde047', motif: 'crossbow' },
    mimo_jester:      { bg1: '#be123c', bg2: '#2e1065', main: '#fb7185', hi: '#ffffff', accent: '#fde047', rim: '#fda4af', motif: 'bunny' },
  };

  function svgToDataUri(svg) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.replace(/\s+/g, ' ').trim());
  }

  function renderSlotShape(slot, p) {
    switch (slot) {
      case 'weapon_l':
        return `
          <path d="M22,74 L30,66 L36,72 L28,80 Z" fill="#78350f" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M26,56 L44,74 L48,70 L30,52 Z" fill="${p.rim}" stroke="#1b1429" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M36,58 L76,18 L82,24 L42,64 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
          <line x1="42" y1="54" x2="74" y2="22" stroke="${p.hi}" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="37" cy="63" r="4.5" fill="${p.accent}" stroke="#1b1429" stroke-width="2.2"/>`;
      case 'weapon_r':
        return `
          <path d="M26,24 L52,18 L78,24 L74,60 C70,74 58,82 52,84 C46,82 34,74 30,60 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.6" stroke-linejoin="round"/>
          <path d="M35,30 L52,25 L69,30 L66,57 C63,67 56,73 52,75 C48,73 41,67 38,57 Z" fill="${p.accent}" stroke="#1b1429" stroke-width="2.6"/>
          <polygon points="52,36 58,48 52,60 46,48" fill="${p.hi}" stroke="#1b1429" stroke-width="2.2"/>`;
      case 'hat':
        return `
          <ellipse cx="50" cy="68" rx="34" ry="11" fill="${p.accent}" stroke="#1b1429" stroke-width="3.5"/>
          <path d="M26,64 C28,36 42,20 56,18 C64,26 70,40 74,64 Q50,72 26,64 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M30,58 Q50,65 70,58" fill="none" stroke="${p.hi}" stroke-width="4" stroke-linecap="round"/>
          <polygon points="50,36 54,44 62,46 54,49 50,56 46,49 38,46 46,44" fill="${p.hi}" stroke="#1b1429" stroke-width="2"/>`;
      case 'clothes':
        return `
          <path d="M32,24 L42,20 Q50,28 58,20 L68,24 L82,42 L70,50 L66,44 L72,80 Q50,86 28,80 L34,44 L30,50 L18,42 Z"
            fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M40,26 L50,38 L60,26 L62,78 Q50,81 38,78 Z" fill="${p.hi}" stroke="#1b1429" stroke-width="2.4"/>
          <rect x="31" y="54" width="38" height="8" rx="3" fill="${p.accent}" stroke="#1b1429" stroke-width="2.4"/>
          <circle cx="50" cy="58" r="5" fill="${p.rim}" stroke="#1b1429" stroke-width="2.2"/>`;
      case 'pants':
        return `
          <path d="M30,22 L70,22 L76,80 L56,80 L50,48 L44,80 L24,80 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
          <rect x="28" y="22" width="44" height="9" rx="3" fill="${p.accent}" stroke="#1b1429" stroke-width="2.6"/>
          <path d="M34,38 L42,74 M66,38 L58,74" stroke="${p.hi}" stroke-width="3" stroke-linecap="round"/>`;
      case 'shoes':
        return `
          <path d="M30,24 L54,24 L56,56 L78,62 C82,64 82,76 74,78 L28,78 L26,56 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M26,70 L80,70 L78,78 L28,78 Z" fill="${p.accent}" stroke="#1b1429" stroke-width="2.6"/>
          <path d="M28,32 L55,32" stroke="${p.hi}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="58" cy="58" r="4.5" fill="${p.hi}" stroke="#1b1429" stroke-width="2"/>`;
      case 'bracer':
        return `
          <path d="M28,28 C40,20 60,20 72,28 L76,72 C62,80 38,80 24,72 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M28,44 Q50,52 72,44 M26,58 Q50,66 74,58" fill="none" stroke="${p.accent}" stroke-width="4"/>
          <polygon points="50,30 58,48 50,66 42,48" fill="${p.hi}" stroke="#1b1429" stroke-width="2.4"/>`;
      case 'acc_l':
        return `
          <circle cx="50" cy="56" r="24" fill="none" stroke="${p.rim}" stroke-width="9"/>
          <circle cx="50" cy="56" r="24" fill="none" stroke="#1b1429" stroke-width="3.2"/>
          <polygon points="50,18 62,32 50,44 38,32" fill="${p.main}" stroke="#1b1429" stroke-width="3" stroke-linejoin="round"/>
          <polygon points="50,23 56,31 50,38 44,31" fill="${p.hi}"/>`;
      case 'acc_r':
        return `
          <path d="M28,22 Q50,44 72,22" fill="none" stroke="${p.rim}" stroke-width="4" stroke-linecap="round"/>
          <polygon points="50,34 72,56 50,82 28,56" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
          <polygon points="50,42 63,56 50,72 37,56" fill="${p.hi}" stroke="#1b1429" stroke-width="2.2"/>`;
      case 'acc_c':
      default:
        return `
          <circle cx="50" cy="52" r="28" fill="${p.accent}" stroke="#1b1429" stroke-width="3.5"/>
          <circle cx="50" cy="52" r="20" fill="${p.main}" stroke="#1b1429" stroke-width="2.5"/>
          <polygon points="50,28 56,44 72,52 56,60 50,76 44,60 28,52 44,44" fill="${p.hi}" stroke="#1b1429" stroke-width="2.4" stroke-linejoin="round"/>`;
    }
  }

  function renderHeroRelicArt(heroId, isAmulet, p) {
    if (!isAmulet) {
      // Distinct signature piece per hero in crisp cel-shaded Q-chibi style
      switch (heroId) {
        case 'ds_whale':
          return `<path d="M20,76 L58,28 C74,20 84,36 74,54 L36,80 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
                  <path d="M58,28 C66,16 78,14 84,22 C74,24 70,30 68,36" fill="${p.accent}" stroke="#1b1429" stroke-width="3"/>
                  <line x1="30" y1="68" x2="66" y2="34" stroke="${p.hi}" stroke-width="3.5" stroke-linecap="round"/>`;
        case 'gpt_dragon':
          return `<line x1="22" y1="80" x2="72" y2="20" stroke="#78350f" stroke-width="6" stroke-linecap="round"/>
                  <path d="M58,34 L80,14 L84,42 L66,52 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.2" stroke-linejoin="round"/>
                  <path d="M56,36 C74,36 82,48 74,62 C64,56 58,48 52,44 Z" fill="${p.accent}" stroke="#1b1429" stroke-width="3"/>`;
        case 'claude_flame':
          return `<rect x="24" y="22" width="52" height="58" rx="7" fill="#9a3412" stroke="#1b1429" stroke-width="3.5"/>
                  <circle cx="52" cy="51" r="17" fill="${p.main}" stroke="#1b1429" stroke-width="3"/>
                  <circle cx="52" cy="51" r="8" fill="#78350f" stroke="#1b1429" stroke-width="2.4"/>`;
        case 'gemini_cat':
          return `<polygon points="22,72 74,18 64,40 34,76" fill="${p.hi}" stroke="#1b1429" stroke-width="3.2" stroke-linejoin="round"/>
                  <polygon points="78,72 26,18 36,40 66,76" fill="${p.main}" stroke="#1b1429" stroke-width="3.2" stroke-linejoin="round"/>
                  <polygon points="50,36 54,46 64,50 54,54 50,64 46,54 36,50 46,46" fill="#fef08a" stroke="#1b1429" stroke-width="2"/>`;
        case 'grok_vamp':
          return `<line x1="22" y1="78" x2="80" y2="20" stroke="${p.main}" stroke-width="5" stroke-linecap="round"/>
                  <line x1="22" y1="78" x2="80" y2="20" stroke="${p.accent}" stroke-width="2.4" stroke-linecap="round"/>
                  <path d="M24,62 C32,58 44,68 40,78" fill="none" stroke="#fde047" stroke-width="4.5" stroke-linecap="round"/>
                  <circle cx="32" cy="68" r="6" fill="${p.accent}" stroke="#1b1429" stroke-width="2.5"/>`;
        case 'sd_seed':
          return `<circle cx="50" cy="58" r="24" fill="${p.main}" stroke="#1b1429" stroke-width="3.5"/>
                  <rect x="42" y="24" width="16" height="12" rx="3" fill="#78350f" stroke="#1b1429" stroke-width="3"/>
                  <circle cx="44" cy="54" r="6" fill="${p.hi}"/>
                  <path d="M50,24 Q60,12 72,16" fill="none" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/>`;
        case 'minimax_conch':
          return `<path d="M22,64 C32,30 66,18 80,36 C86,52 68,78 40,78 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
                  <path d="M40,62 C48,44 64,40 70,52" fill="none" stroke="${p.accent}" stroke-width="4" stroke-linecap="round"/>
                  <circle cx="44" cy="54" r="5" fill="${p.hi}"/>`;
        case 'kimi_moon':
          return `<path d="M64,20 A32,32 0 1,0 64,80 A23,23 0 1,1 64,20 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
                  <polygon points="68,40 72,48 80,50 72,53 68,61 64,53 56,50 64,48" fill="${p.hi}" stroke="#1b1429" stroke-width="2"/>`;
        case 'glm_fox':
          return `<rect x="30" y="26" width="40" height="48" rx="14" fill="${p.accent}" stroke="#1b1429" stroke-width="3.5"/>
                  <circle cx="50" cy="50" r="12" fill="${p.hi}"/>
                  <rect x="38" y="18" width="24" height="8" rx="3" fill="#18181b" stroke="#1b1429" stroke-width="2.5"/>
                  <rect x="38" y="74" width="24" height="8" rx="3" fill="#18181b" stroke="#1b1429" stroke-width="2.5"/>`;
        case 'qwen_summon':
          return `<polygon points="50,16 80,50 50,84 20,50" fill="${p.accent}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
                  <circle cx="50" cy="50" r="14" fill="${p.main}" stroke="#1b1429" stroke-width="3"/>
                  <circle cx="50" cy="50" r="6" fill="${p.hi}"/>`;
        case 'wenxin_antique':
          return `<ellipse cx="50" cy="56" rx="22" ry="26" fill="${p.main}" stroke="#1b1429" stroke-width="3.5"/>
                  <path d="M30,52 Q50,40 70,52 Q50,68 30,52 Z" fill="${p.accent}"/>
                  <rect x="40" y="22" width="20" height="10" rx="3" fill="${p.main}" stroke="#1b1429" stroke-width="3"/>`;
        case 'mistral_baguette':
          return `<path d="M22,74 L72,22 C80,18 86,26 80,34 L32,82 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
                  <line x1="40" y1="58" x2="48" y2="48" stroke="${p.hi}" stroke-width="3.2" stroke-linecap="round"/>
                  <line x1="54" y1="44" x2="62" y2="34" stroke="${p.hi}" stroke-width="3.2" stroke-linecap="round"/>
                  <path d="M22,60 C32,60 44,72 44,82" fill="none" stroke="${p.rim}" stroke-width="5" stroke-linecap="round"/>`;
        case 'llama_alpaca':
          return `<path d="M30,66 C30,36 70,36 70,66 L76,74 L24,74 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5" stroke-linejoin="round"/>
                  <circle cx="50" cy="76" r="7" fill="${p.hi}" stroke="#1b1429" stroke-width="2.6"/>
                  <circle cx="50" cy="24" r="6" fill="${p.accent}" stroke="#1b1429" stroke-width="2.6"/>`;
        case 'longcat_hunter':
          return `<rect x="20" y="44" width="56" height="12" rx="4" fill="#57534e" stroke="#1b1429" stroke-width="3.2"/>
                  <path d="M56,20 C76,34 76,66 56,80" fill="none" stroke="${p.main}" stroke-width="6" stroke-linecap="round"/>
                  <line x1="36" y1="50" x2="84" y2="50" stroke="${p.accent}" stroke-width="4.5" stroke-linecap="round"/>`;
        case 'mimo_jester':
          return `<ellipse cx="38" cy="30" rx="8" ry="20" transform="rotate(-16 38 30)" fill="${p.hi}" stroke="#1b1429" stroke-width="3"/>
                  <ellipse cx="62" cy="30" rx="8" ry="20" transform="rotate(16 62 30)" fill="${p.hi}" stroke="#1b1429" stroke-width="3"/>
                  <path d="M24,48 Q50,36 76,48 Q72,78 50,82 Q28,78 24,48 Z" fill="${p.main}" stroke="#1b1429" stroke-width="3.5"/>
                  <circle cx="40" cy="58" r="5" fill="#1b1429"/><circle cx="60" cy="58" r="5" fill="#1b1429"/>`;
        default:
          return renderSlotShape('weapon_l', p);
      }
    }
    // Amulet / Relic Charm variant — distinct chibi medallion + hero motif
    return `
      <path d="M30,18 Q50,34 70,18" fill="none" stroke="${p.rim}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="50" cy="54" r="28" fill="${p.accent}" stroke="#1b1429" stroke-width="3.6"/>
      <circle cx="50" cy="54" r="21" fill="${p.main}" stroke="#1b1429" stroke-width="2.6"/>
      <polygon points="50,36 56,48 68,54 56,60 50,72 44,60 32,54 44,48" fill="${p.hi}" stroke="#1b1429" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="50" cy="54" r="5" fill="${p.accent}"/>`;
  }

  const _cache = Object.create(null);
  const _hasOwn = Object.prototype.hasOwnProperty;
  const _VALID_SLOTS = { weapon_l:1, weapon_r:1, hat:1, clothes:1, pants:1, shoes:1, bracer:1, acc_l:1, acc_r:1, acc_c:1 };
  function _own(map, k) { return (typeof k === 'string' && _hasOwn.call(map, k)) ? map[k] : null; }

  function getEquipIconUri(item) {
    if (!item || typeof item !== 'object') return '';
    const safeHero = _own(HERO_RELIC_PAL, item.heroRestrict) ? item.heroRestrict : '';
    const isRelic = !!item.isClassRelic && !!safeHero;
    const safeSlot = _own(_VALID_SLOTS, item.slot) ? item.slot : 'acc_c';
    const safeElem = _own(ELEM_PALETTE, item.elem) ? item.elem : 'void';
    const safeRarity = _own(RARITY_FRAME, item.rarity) ? item.rarity : (isRelic ? 'mythic' : 'rare');
    const isAmulet = safeSlot === 'acc_c';
    const key = isRelic
      ? `relic:${safeHero}:${isAmulet ? 'am' : 'sig'}:${safeRarity}`
      : `slot:${safeSlot}:${safeElem}:${safeRarity}`;
    if (_cache[key]) return _cache[key];

    const p = isRelic ? HERO_RELIC_PAL[safeHero] : ELEM_PALETTE[safeElem];
    const rf = RARITY_FRAME[safeRarity];
    const art = isRelic ? renderHeroRelicArt(safeHero, isAmulet, p) : renderSlotShape(safeSlot, p);

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g" cx="35%" cy="28%" r="75%">
          <stop offset="0%" stop-color="${p.bg1}"/>
          <stop offset="100%" stop-color="${p.bg2}"/>
        </radialGradient>
      </defs>
      <rect x="4" y="4" width="92" height="92" rx="18" fill="url(#g)" stroke="${rf.stroke}" stroke-width="4.5"/>
      <rect x="9" y="9" width="82" height="82" rx="14" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
      ${art}
      <polygon points="82,16 84,21 89,23 84,25 82,30 80,25 75,23 80,21" fill="${rf.star}"/>
      <circle cx="19" cy="20" r="3" fill="rgba(255,255,255,0.75)"/>
    </svg>`;
    const uri = svgToDataUri(svg);
    _cache[key] = uri;
    return uri;
  }

  function resolveEquipRarityFrameSpec(rarity, hasImplicit, rollPct) {
    const safeRarity = _own(RARITY_FRAME, rarity) ? rarity : 'rare';
    const rf = RARITY_FRAME[safeRarity];
    const pct = Number.isFinite(Number(rollPct)) ? Math.max(0, Math.min(100, Math.round(Number(rollPct)))) : 0;
    const isPerfectRoll = pct >= 95;
    const isHighRoll = pct >= 80 && pct < 95;
    return {
      rarity: safeRarity,
      stroke: rf.stroke,
      star: rf.star,
      hasImplicit: !!hasImplicit,
      rollPct: pct,
      rollTier: isPerfectRoll ? 'perfect' : (isHighRoll ? 'high' : 'standard'),
      badgeColor: isPerfectRoll ? '#fbbf24' : (isHighRoll ? '#c084fc' : '#94a3b8'),
      glowStyle: hasImplicit ? ('0 0 8px ' + rf.stroke) : 'none'
    };
  }


  function renderEquipTierFrameBadge(rarity, rollPct, opts) {
    var hasImplicit = !!(opts && opts.hasImplicit);
    var spec = resolveEquipRarityFrameSpec(rarity, hasImplicit, rollPct);
    var safeRarity = String(spec.rarity || 'common').replace(/[^a-z0-9_-]/gi, '');
    var safeTier = String(spec.rollTier || 'standard').replace(/[^a-z0-9_-]/gi, '');
    var safeColor = String(spec.badgeColor || '#94a3b8').replace(/[^#a-z0-9(),.\s-]/gi, '');
    var pctText = Number.isFinite(Number(spec.rollPct)) ? (Math.round(Number(spec.rollPct)) + '%') : '0%';
    var impDot = spec.hasImplicit ? ' ★' : '';
    return '<span class="eq-tier-badge rarity-' + safeRarity + ' tier-' + safeTier + '" style="border-color:' + safeColor + ';color:' + safeColor + '">' + pctText + impDot + '</span>';
  }

  global.DDEquipSvg = {
    getEquipIconUri: getEquipIconUri,
    ELEM_PALETTE: ELEM_PALETTE,
    HERO_RELIC_PAL: HERO_RELIC_PAL,
    resolveEquipRarityFrameSpec: resolveEquipRarityFrameSpec,
    renderEquipTierFrameBadge: renderEquipTierFrameBadge
  };
})(typeof window !== 'undefined' ? window : globalThis);
