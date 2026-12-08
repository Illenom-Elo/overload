/* ============================================================================
 * Overload Darkest-Dungeon Mode — Articulated Animated SVG Q-Chibi Hero Rig
 * All 15 Heroes with bespoke gothic-chibi silhouettes, articulated skeletal
 * joints (head, torso, front/back legs, front/back arms, weapon, cape/wings,
 * expressions) and built-in SVG action FX (slash arc, cast ring, muzzle flash,
 * guard barrier, footstep dust).
 * ============================================================================ */
(function (global) {
  'use strict';

  const HERO_PALETTES = {
    ds_whale: {
      skin: '#fde7dc', blush: '#f8a5b5',
      hair: '#1e3a5f', hairHi: '#3b82f6',
      eye: '#38bdf8', fx: '#38bdf8', fx2: '#bae6fd',
      outfit: '#172554', outfitTrim: '#f8fafc', outfitAccent: '#0284c7',
      cape: '#0c4a6e', boot: '#0f172a',
      headgear: 'whale_maid', backAcc: 'whale_tail', weapon: 'whale_cleaver', offhand: 'teacup',
      weaponStyle: 'cleaver'
    },
    gpt_dragon: {
      skin: '#fef0e4', blush: '#fca5a5',
      hair: '#f1f5f9', hairHi: '#ffffff',
      eye: '#f59e0b', fx: '#fb923c', fx2: '#fef08a',
      outfit: '#7f1d1d', outfitTrim: '#fbbf24', outfitAccent: '#dc2626',
      cape: '#450a0a', boot: '#292524',
      headgear: 'dragon_horns', backAcc: 'dragon_wings', weapon: 'dragon_halberd', offhand: 'dragon_shield',
      weaponStyle: 'polearm'
    },
    claude_flame: {
      skin: '#fde8d8', blush: '#f9a88c',
      hair: '#c2410c', hairHi: '#fb923c',
      eye: '#facc15', fx: '#facc15', fx2: '#fed7aa',
      outfit: '#9a3412', outfitTrim: '#fde047', outfitAccent: '#d97706',
      cape: '#7c2d12', boot: '#431407',
      headgear: 'sunflower_crown', backAcc: 'scholar_cape', weapon: 'ember_staff', offhand: 'grimoire',
      weaponStyle: 'staff'
    },
    gemini_cat: {
      skin: '#fce8f3', blush: '#f472b6',
      hair: '#312e81', hairHi: '#818cf8',
      eye: '#f472b6', fx: '#f472b6', fx2: '#67e8f9',
      outfit: '#1e1b4b', outfitTrim: '#67e8f9', outfitAccent: '#db2777',
      cape: '#4c1d95', boot: '#1e1b4b',
      headgear: 'cat_ears_star', backAcc: 'star_cape', weapon: 'star_dagger', offhand: 'star_dagger_off',
      weaponStyle: 'dagger'
    },
    grok_vamp: {
      skin: '#f5e9ee', blush: '#fb7185',
      hair: '#1f1218', hairHi: '#881337',
      eye: '#f43f5e', fx: '#f43f5e', fx2: '#fda4af',
      outfit: '#4c0519', outfitTrim: '#fda4af', outfitAccent: '#be123c',
      cape: '#2a0612', boot: '#18050b',
      headgear: 'vamp_crown', backAcc: 'bat_wings', weapon: 'blood_rapier', offhand: 'blood_chalice',
      weaponStyle: 'rapier'
    },
    sd_seed: {
      skin: '#fef0e1', blush: '#fca5a5',
      hair: '#15803d', hairHi: '#4ade80',
      eye: '#4ade80', fx: '#4ade80', fx2: '#fde047',
      outfit: '#14532d', outfitTrim: '#bef264', outfitAccent: '#16a34a',
      cape: '#064e3b', boot: '#3f2e21',
      headgear: 'alchemist_goggles', backAcc: 'leaf_cape', weapon: 'alchemy_bomb', offhand: 'toxin_vial',
      weaponStyle: 'throw'
    },
    minimax_conch: {
      skin: '#fef1ec', blush: '#f9a8d4',
      hair: '#f28b66', hairHi: '#fed7aa',
      eye: '#fb7185', fx: '#5eead4', fx2: '#fbcfe8',
      outfit: '#f472b6', outfitTrim: '#fff7ed', outfitAccent: '#14b8a6',
      cape: '#0f766e', boot: '#78350f',
      headgear: 'conch_crown', backAcc: 'wave_ribbons', weapon: 'conch_horn', offhand: 'pearl_orb',
      weaponStyle: 'staff'
    },
    kimi_moon: {
      skin: '#f6ecf9', blush: '#d8b4fe',
      hair: '#3b0764', hairHi: '#c084fc',
      eye: '#e9d5ff', fx: '#c084fc', fx2: '#f3e8ff',
      outfit: '#2e1065', outfitTrim: '#f8fafc', outfitAccent: '#9333ea',
      cape: '#1e1b4b', boot: '#1a0c38',
      headgear: 'moon_maid', backAcc: 'moon_ribbons', weapon: 'moon_chakram', offhand: 'silver_grapple',
      weaponStyle: 'ranged'
    },
    glm_fox: {
      skin: '#fdeae0', blush: '#fca5a5',
      hair: '#1e1b2e', hairHi: '#4f46e5',
      eye: '#fb923c', fx: '#fb923c', fx2: '#7dd3fc',
      outfit: '#18181b', outfitTrim: '#f8fafc', outfitAccent: '#6366f1',
      cape: '#312e81', boot: '#18181b',
      headgear: 'fox_ears_glasses', backAcc: 'fox_tails', weapon: 'foxfire_scroll', offhand: 'foxfire_lantern',
      weaponStyle: 'staff'
    },
    qwen_summon: {
      skin: '#eef2ff', blush: '#a5b4fc',
      hair: '#312e81', hairHi: '#6366f1',
      eye: '#818cf8', fx: '#818cf8', fx2: '#67e8f9',
      outfit: '#1e1b4b', outfitTrim: '#a5b4fc', outfitAccent: '#4f46e5',
      cape: '#1e1b4b', boot: '#0f172a',
      headgear: 'astral_halo', backAcc: 'rune_drones', weapon: 'astral_baton', offhand: 'matrix_orb',
      weaponStyle: 'staff'
    },
    wenxin_antique: {
      skin: '#fdf0e2', blush: '#fca5a5',
      hair: '#3730a3', hairHi: '#60a5fa',
      eye: '#3b82f6', fx: '#fbbf24', fx2: '#93c5fd',
      outfit: '#1d4ed8', outfitTrim: '#f8fafc', outfitAccent: '#ef4444',
      cape: '#1e3a8a', boot: '#1e3a8a',
      headgear: 'porcelain_buns', backAcc: 'silk_ribbons', weapon: 'porcelain_bomb', offhand: 'talisman_fan',
      weaponStyle: 'throw'
    },
    mistral_baguette: {
      skin: '#fef0e0', blush: '#fca5a5',
      hair: '#b45309', hairHi: '#fbbf24',
      eye: '#f59e0b', fx: '#fde047', fx2: '#fef9c3',
      outfit: '#1e3a8a', outfitTrim: '#fde047', outfitAccent: '#dc2626',
      cape: '#7f1d1d', boot: '#451a03',
      headgear: 'french_beret_cat', backAcc: 'knight_cape', weapon: 'baguette_rapier', offhand: 'gold_buckler',
      weaponStyle: 'rapier'
    },
    llama_alpaca: {
      skin: '#fef2e8', blush: '#f9a8d4',
      hair: '#e7e5e4', hairHi: '#ffffff',
      eye: '#a3e635', fx: '#bef264', fx2: '#c084fc',
      outfit: '#365314', outfitTrim: '#f5f5f4', outfitAccent: '#84cc16',
      cape: '#3b0764', boot: '#292524',
      headgear: 'alpaca_ears', backAcc: 'rune_chains', weapon: 'curse_staff', offhand: 'wool_talisman',
      weaponStyle: 'staff'
    },
    longcat_hunter: {
      skin: '#f7ece1', blush: '#f8a5a5',
      hair: '#f1f5f9', hairHi: '#4ade80',
      eye: '#22c55e', fx: '#34d399', fx2: '#fde047',
      outfit: '#facc15', outfitTrim: '#ffffff', outfitAccent: '#16a34a',
      cape: '#14532d', boot: '#27272a',
      headgear: 'hunter_hood_ears', backAcc: 'hunter_cloak', weapon: 'dragon_crossbow', offhand: 'hunting_knife',
      weaponStyle: 'ranged'
    },
    mimo_jester: {
      skin: '#fef0f5', blush: '#fb7185',
      hair: '#4c0519', hairHi: '#fb7185',
      eye: '#fb7185', fx: '#fb7185', fx2: '#fde047',
      outfit: '#881337', outfitTrim: '#ffffff', outfitAccent: '#e11d48',
      cape: '#3b0764', boot: '#18181b',
      headgear: 'bunny_jester', backAcc: 'jester_ribbons', weapon: 'jester_scepter', offhand: 'throwing_knives',
      weaponStyle: 'dagger'
    }
  };

  function renderBackAcc(type, p) {
    switch (type) {
      case 'whale_tail':
        return `
          <path d="M84,148 C54,154 34,136 28,116 C38,122 48,122 54,114 C46,104 42,92 52,86 C58,100 62,118 88,136 Z"
            fill="${p.cape}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M54,114 C64,126 76,134 86,142" fill="none" stroke="${p.fx}" stroke-width="2.4" stroke-linecap="round"/>`;
      case 'dragon_wings':
        return `
          <path d="M82,124 C50,92 22,86 16,112 C28,112 36,118 32,130 C44,126 52,130 50,142 C64,138 74,138 84,142 Z"
            fill="#f8fafc" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M80,126 C56,102 36,100 26,112" fill="none" stroke="${p.outfitTrim}" stroke-width="2.4"/>
          <path d="M82,152 C56,166 34,162 24,148 L36,142 C46,152 62,150 84,142 Z"
            fill="${p.outfit}" stroke="#19111c" stroke-width="3"/>
          <polygon points="24,148 14,138 28,138" fill="${p.fx}" stroke="#19111c" stroke-width="2"/>`;
      case 'bat_wings':
        return `
          <path d="M84,122 C54,88 22,84 14,114 C26,110 34,118 30,132 C42,126 52,132 52,144 C64,138 74,140 86,142 Z"
            fill="${p.cape}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M84,124 L30,104 M84,128 L38,124 M84,134 L56,138" stroke="${p.outfitAccent}" stroke-width="2.2" stroke-linecap="round"/>`;
      case 'fox_tails':
        return `
          <path d="M84,146 C46,144 22,122 24,96 C38,100 50,112 62,126" fill="${p.hairHi}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M84,150 C42,160 18,144 18,122 C34,124 48,134 68,140" fill="${p.hair}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M86,154 C52,172 28,166 24,148 C40,148 56,152 74,150" fill="${p.hairHi}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <circle cx="24" cy="96" r="6" fill="#fef3c7" stroke="#19111c" stroke-width="2"/>
          <circle cx="18" cy="122" r="6" fill="#fef3c7" stroke="#19111c" stroke-width="2"/>`;
      case 'rune_drones':
        return `
          <path d="M84,122 L42,158 L64,168 L88,150 Z" fill="${p.cape}" stroke="#19111c" stroke-width="3"/>
          <g class="chibi-drone-float">
            <polygon points="36,92 48,84 56,96 44,104" fill="#312e81" stroke="${p.fx2}" stroke-width="2.2"/>
            <circle cx="46" cy="94" r="4" fill="${p.fx2}"/>
            <polygon points="28,128 38,122 44,132 34,138" fill="#312e81" stroke="${p.fx}" stroke-width="2.2"/>
            <circle cx="36" cy="130" r="3.5" fill="${p.fx}"/>
          </g>`;
      case 'rune_chains':
        return `
          <path d="M84,120 L48,164 L78,172 L94,152 Z" fill="${p.cape}" stroke="#19111c" stroke-width="3"/>
          <path d="M74,130 C52,126 36,112 28,96" fill="none" stroke="${p.fx2}" stroke-width="3.5" stroke-dasharray="7 5" stroke-linecap="round"/>
          <circle cx="28" cy="96" r="6" fill="${p.fx}" stroke="#19111c" stroke-width="2.2"/>`;
      case 'wave_ribbons':
      case 'moon_ribbons':
      case 'silk_ribbons':
      case 'jester_ribbons':
        return `
          <path d="M84,122 C54,114 34,128 24,152 C42,148 56,144 74,156 Z" fill="${p.cape}" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          <path d="M86,130 C56,136 38,154 32,174 C48,168 62,162 82,164 Z" fill="${p.outfitAccent}" stroke="#19111c" stroke-width="2.8" stroke-linejoin="round"/>`;
      default:
        return `
          <path d="M86,120 C60,126 42,146 36,174 C54,174 70,170 90,164 Z"
            fill="${p.cape}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M40,170 C56,168 70,165 86,160" fill="none" stroke="${p.outfitTrim}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
  }

  function renderHeadgear(type, p) {
    switch (type) {
      case 'whale_maid':
        return `
          <path d="M64,54 Q82,36 100,40 Q118,36 136,54 L130,62 Q100,52 70,62 Z" fill="#ffffff" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          <path d="M94,38 C88,24 76,22 72,30 C80,32 88,36 94,42 C100,36 108,32 116,30 C112,22 100,24 94,38 Z" fill="${p.fx}" stroke="#19111c" stroke-width="2.6" stroke-linejoin="round"/>`;
      case 'dragon_horns':
        return `
          <path d="M72,52 C56,36 52,18 66,14 C64,28 70,38 82,46 Z" fill="#fef3c7" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          <path d="M128,52 C144,36 148,18 134,14 C136,28 130,38 118,46 Z" fill="#fef3c7" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          <polygon points="100,36 106,46 100,54 94,46" fill="${p.fx}" stroke="#19111c" stroke-width="2.2"/>`;
      case 'sunflower_crown':
        return `
          <g transform="translate(100,44)">
            <circle cx="-26" cy="4" r="9" fill="#facc15" stroke="#19111c" stroke-width="2.4"/>
            <circle cx="-14" cy="-6" r="10" fill="#fde047" stroke="#19111c" stroke-width="2.4"/>
            <circle cx="0" cy="-10" r="11" fill="#facc15" stroke="#19111c" stroke-width="2.4"/>
            <circle cx="14" cy="-6" r="10" fill="#fde047" stroke="#19111c" stroke-width="2.4"/>
            <circle cx="26" cy="4" r="9" fill="#facc15" stroke="#19111c" stroke-width="2.4"/>
            <circle cx="0" cy="-4" r="8" fill="#78350f" stroke="#19111c" stroke-width="2.4"/>
          </g>`;
      case 'cat_ears_star':
        return `
          <polygon points="66,54 58,22 86,44" fill="${p.hair}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <polygon points="68,49 63,31 80,44" fill="${p.fx}" />
          <polygon points="134,54 142,22 114,44" fill="${p.hair}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <polygon points="132,49 137,31 120,44" fill="${p.fx2}" />
          <polygon points="100,36 103,43 110,45 103,47 100,54 97,47 90,45 97,43" fill="#fef08a" stroke="#19111c" stroke-width="1.6"/>`;
      case 'vamp_crown':
        return `
          <path d="M74,46 L80,26 L92,38 L100,20 L108,38 L120,26 L126,46 Z" fill="#be123c" stroke="#19111c" stroke-width="2.8" stroke-linejoin="round"/>
          <circle cx="100" cy="36" r="4.5" fill="#fda4af" stroke="#19111c" stroke-width="1.8"/>`;
      case 'alchemist_goggles':
        return `
          <path d="M64,52 Q100,28 136,52 L134,60 Q100,46 66,60 Z" fill="${p.outfit}" stroke="#19111c" stroke-width="3"/>
          <circle cx="84" cy="48" r="10" fill="#fde047" stroke="#78350f" stroke-width="3.5"/>
          <circle cx="116" cy="48" r="10" fill="#4ade80" stroke="#78350f" stroke-width="3.5"/>
          <line x1="94" y1="48" x2="106" y2="48" stroke="#78350f" stroke-width="3.5"/>`;
      case 'conch_crown':
        return `
          <path d="M84,44 C82,22 104,16 118,28 C126,36 122,48 110,50 Z" fill="#fbcfe8" stroke="#19111c" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M94,38 C98,28 110,28 112,38" fill="none" stroke="#0d9488" stroke-width="2.4"/>
          <circle cx="76" cy="48" r="5" fill="#ffffff" stroke="#19111c" stroke-width="2"/>`;
      case 'moon_maid':
        return `
          <path d="M64,54 Q100,36 136,54 L130,61 Q100,49 70,61 Z" fill="#f8fafc" stroke="#19111c" stroke-width="3"/>
          <path d="M104,24 A13,13 0 1,0 104,46 A9.5,9.5 0 1,1 104,24 Z" fill="#fde047" stroke="#19111c" stroke-width="2.4"/>`;
      case 'fox_ears_glasses':
        return `
          <polygon points="66,54 54,18 88,42" fill="${p.hairHi}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <polygon points="68,49 60,28 82,42" fill="#fef3c7"/>
          <polygon points="134,54 146,18 112,42" fill="${p.hairHi}" stroke="#19111c" stroke-width="3.2" stroke-linejoin="round"/>
          <polygon points="132,49 140,28 118,42" fill="#fef3c7"/>
          <circle cx="86" cy="82" r="10.5" fill="none" stroke="#fde68a" stroke-width="2.4"/>
          <circle cx="115" cy="82" r="10.5" fill="none" stroke="#fde68a" stroke-width="2.4"/>
          <line x1="96.5" y1="82" x2="104.5" y2="82" stroke="#fde68a" stroke-width="2.4"/>`;
      case 'astral_halo':
        return `
          <ellipse cx="100" cy="30" rx="28" ry="7" fill="none" stroke="${p.fx2}" stroke-width="3.6"/>
          <ellipse cx="100" cy="30" rx="28" ry="7" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-dasharray="8 6"/>
          <polygon points="100,20 104,30 100,38 96,30" fill="${p.fx}" stroke="#19111c" stroke-width="1.8"/>`;
      case 'porcelain_buns':
        return `
          <circle cx="64" cy="48" r="13" fill="${p.hair}" stroke="#19111c" stroke-width="3"/>
          <circle cx="136" cy="48" r="13" fill="${p.hair}" stroke="#19111c" stroke-width="3"/>
          <circle cx="64" cy="48" r="6" fill="#eff6ff" stroke="#2563eb" stroke-width="2.2"/>
          <circle cx="136" cy="48" r="6" fill="#eff6ff" stroke="#2563eb" stroke-width="2.2"/>
          <line x1="50" y1="38" x2="76" y2="56" stroke="#fbbf24" stroke-width="2.8" stroke-linecap="round"/>
          <line x1="150" y1="38" x2="124" y2="56" stroke="#fbbf24" stroke-width="2.8" stroke-linecap="round"/>`;
      case 'french_beret_cat':
        return `
          <polygon points="68,52 62,28 86,44" fill="${p.hairHi}" stroke="#19111c" stroke-width="2.8"/>
          <polygon points="132,52 138,28 114,44" fill="${p.hairHi}" stroke="#19111c" stroke-width="2.8"/>
          <ellipse cx="96" cy="40" rx="34" ry="12" transform="rotate(-10 96 40)" fill="#1e3a8a" stroke="#19111c" stroke-width="3"/>
          <line x1="94" y1="28" x2="98" y2="20" stroke="#19111c" stroke-width="3.2" stroke-linecap="round"/>`;
      case 'alpaca_ears':
        return `
          <ellipse cx="72" cy="36" rx="9" ry="18" transform="rotate(-18 72 36)" fill="#f5f5f4" stroke="#19111c" stroke-width="3"/>
          <ellipse cx="72" cy="37" rx="4" ry="10" transform="rotate(-18 72 37)" fill="#fbcfe8"/>
          <ellipse cx="128" cy="36" rx="9" ry="18" transform="rotate(18 128 36)" fill="#f5f5f4" stroke="#19111c" stroke-width="3"/>
          <ellipse cx="128" cy="37" rx="4" ry="10" transform="rotate(18 128 37)" fill="#fbcfe8"/>`;
      case 'hunter_hood_ears':
        return `
          <path d="M56,74 C54,42 74,28 100,28 C126,28 146,42 144,74 C138,52 122,44 100,44 C78,44 62,52 56,74 Z" fill="${p.outfit}" stroke="#19111c" stroke-width="3.2"/>
          <polygon points="72,38 66,14 88,32" fill="#52525b" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          <polygon points="128,38 134,14 112,32" fill="#52525b" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>`;
      case 'bunny_jester':
        return `
          <ellipse cx="78" cy="24" rx="9" ry="24" transform="rotate(-16 78 24)" fill="#ffffff" stroke="#19111c" stroke-width="3"/>
          <ellipse cx="78" cy="25" rx="4.5" ry="15" transform="rotate(-16 78 25)" fill="#fb7185"/>
          <ellipse cx="122" cy="24" rx="9" ry="24" transform="rotate(16 122 24)" fill="#ffffff" stroke="#19111c" stroke-width="3"/>
          <ellipse cx="122" cy="25" rx="4.5" ry="15" transform="rotate(16 122 25)" fill="#fb7185"/>
          <circle cx="64" cy="48" r="5" fill="#fde047" stroke="#19111c" stroke-width="2"/>
          <circle cx="136" cy="48" r="5" fill="#fde047" stroke="#19111c" stroke-width="2"/>`;
      default:
        return '';
    }
  }

  function renderWeapon(type, p) {
    switch (type) {
      case 'whale_cleaver':
        return `
          <line x1="126" y1="142" x2="162" y2="86" stroke="#475569" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M138,124 L172,72 C184,82 184,104 166,120 L146,132 Z" fill="#0ea5e9" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          <path d="M144,120 L170,80" stroke="#e0f2fe" stroke-width="3" stroke-linecap="round"/>`;
      case 'dragon_halberd':
        return `
          <line x1="120" y1="160" x2="166" y2="66" stroke="#78350f" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M158,82 L176,54 L182,88 L166,100 Z" fill="#fbbf24" stroke="#19111c" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M156,84 C172,82 182,94 176,110 C166,104 158,98 152,92 Z" fill="#ef4444" stroke="#19111c" stroke-width="2.6"/>`;
      case 'ember_staff':
        return `
          <line x1="122" y1="166" x2="158" y2="78" stroke="#78350f" stroke-width="5.5" stroke-linecap="round"/>
          <circle cx="160" cy="72" r="13" fill="#facc15" stroke="#19111c" stroke-width="2.8"/>
          <circle cx="160" cy="72" r="6" fill="#fef9c3"/>`;
      case 'star_dagger':
        return `
          <polygon points="128,132 174,108 164,124 134,140" fill="${p.fx2}" stroke="#19111c" stroke-width="2.6" stroke-linejoin="round"/>
          <line x1="124" y1="138" x2="136" y2="128" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>`;
      case 'blood_rapier':
        return `
          <line x1="128" y1="134" x2="184" y2="96" stroke="#fda4af" stroke-width="4" stroke-linecap="round"/>
          <line x1="128" y1="134" x2="184" y2="96" stroke="#be123c" stroke-width="2" stroke-linecap="round"/>
          <circle cx="132" cy="132" r="7" fill="#fbbf24" stroke="#19111c" stroke-width="2.4"/>`;
      case 'alchemy_bomb':
        return `
          <circle cx="144" cy="122" r="15" fill="#4ade80" stroke="#19111c" stroke-width="3"/>
          <rect x="139" y="102" width="10" height="8" rx="2" fill="#78350f" stroke="#19111c" stroke-width="2.2"/>
          <path d="M144,102 Q150,90 158,92" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <circle cx="160" cy="92" r="4.5" fill="#fb923c"/>`;
      case 'conch_horn':
        return `
          <path d="M126,136 C138,112 164,102 176,116 C182,126 168,144 146,144 Z" fill="#fbcfe8" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          <path d="M144,132 C152,120 164,118 168,126" fill="none" stroke="#14b8a6" stroke-width="2.8" stroke-linecap="round"/>`;
      case 'moon_chakram':
        return `
          <path d="M156,96 A24,24 0 1,0 156,144 A17,17 0 1,1 156,96 Z" fill="#e9d5ff" stroke="#19111c" stroke-width="2.8" stroke-linejoin="round"/>
          <circle cx="138" cy="120" r="4.5" fill="#fde047" stroke="#19111c" stroke-width="2"/>`;
      case 'foxfire_scroll':
        return `
          <line x1="122" y1="160" x2="156" y2="84" stroke="#7c2d12" stroke-width="5" stroke-linecap="round"/>
          <rect x="144" y="76" width="24" height="30" rx="3" transform="rotate(18 156 91)" fill="#fef3c7" stroke="#19111c" stroke-width="2.6"/>
          <circle cx="162" cy="70" r="8" fill="#7dd3fc" stroke="#19111c" stroke-width="2"/>`;
      case 'astral_baton':
        return `
          <line x1="124" y1="146" x2="164" y2="86" stroke="#312e81" stroke-width="4.5" stroke-linecap="round"/>
          <polygon points="166,72 172,84 184,86 172,92 166,104 160,92 148,86 160,84" fill="#67e8f9" stroke="#19111c" stroke-width="2.2"/>`;
      case 'porcelain_bomb':
        return `
          <ellipse cx="146" cy="124" rx="14" ry="17" fill="#eff6ff" stroke="#19111c" stroke-width="3"/>
          <path d="M134,122 Q146,114 158,122 Q146,134 134,122 Z" fill="#2563eb"/>
          <path d="M146,106 Q152,94 162,94" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
          <circle cx="164" cy="94" r="4.5" fill="#ef4444"/>`;
      case 'baguette_rapier':
        return `
          <path d="M128,136 L178,86 C186,82 190,90 184,98 L136,144 Z" fill="#f59e0b" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          <line x1="146" y1="122" x2="152" y2="112" stroke="#fef3c7" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="158" y1="110" x2="164" y2="100" stroke="#fef3c7" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="170" y1="98" x2="176" y2="88" stroke="#fef3c7" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M124,126 C132,126 142,136 142,146" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>`;
      case 'curse_staff':
        return `
          <line x1="122" y1="164" x2="158" y2="78" stroke="#44403c" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M148,80 C144,64 168,58 172,74 C174,82 166,88 158,84" fill="none" stroke="#c084fc" stroke-width="4" stroke-linecap="round"/>
          <circle cx="160" cy="74" r="7" fill="#bef264" stroke="#19111c" stroke-width="2.2"/>`;
      case 'dragon_crossbow':
        return `
          <rect x="122" y="122" width="46" height="10" rx="3" fill="#57534e" stroke="#19111c" stroke-width="2.6"/>
          <path d="M156,102 C172,114 172,140 156,152" fill="none" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
          <line x1="156" y1="104" x2="132" y2="127" stroke="#e2e8f0" stroke-width="2"/>
          <line x1="156" y1="150" x2="132" y2="127" stroke="#e2e8f0" stroke-width="2"/>
          <line x1="138" y1="127" x2="180" y2="127" stroke="#34d399" stroke-width="3.5" stroke-linecap="round"/>`;
      case 'jester_scepter':
        return `
          <line x1="124" y1="154" x2="162" y2="86" stroke="#881337" stroke-width="5" stroke-linecap="round"/>
          <circle cx="164" cy="82" r="10" fill="#fb7185" stroke="#19111c" stroke-width="2.6"/>
          <circle cx="154" cy="74" r="4.5" fill="#fde047" stroke="#19111c" stroke-width="2"/>
          <circle cx="174" cy="74" r="4.5" fill="#fde047" stroke="#19111c" stroke-width="2"/>`;
      default:
        return `<line x1="126" y1="136" x2="174" y2="96" stroke="#e2e8f0" stroke-width="5" stroke-linecap="round"/>`;
    }
  }

  function renderOffhand(type, p) {
    switch (type) {
      case 'dragon_shield':
      case 'gold_buckler':
        return `<path d="M58,120 L78,118 L76,144 L66,152 L56,142 Z" fill="${p.outfitTrim}" stroke="#19111c" stroke-width="2.8" stroke-linejoin="round"/>`;
      case 'grimoire':
        return `<rect x="56" y="122" width="20" height="24" rx="3" transform="rotate(-14 66 134)" fill="#78350f" stroke="#19111c" stroke-width="2.6"/>
                <circle cx="66" cy="134" r="4.5" fill="#facc15"/>`;
      case 'star_dagger_off':
        return `<polygon points="74,132 42,118 52,134 72,140" fill="${p.fx}" stroke="#19111c" stroke-width="2.4"/>`;
      case 'blood_chalice':
        return `<path d="M58,122 L74,122 L70,136 L62,136 Z" fill="#fbbf24" stroke="#19111c" stroke-width="2.4"/>
                <line x1="66" y1="136" x2="66" y2="144" stroke="#fbbf24" stroke-width="3"/>`;
      case 'foxfire_lantern':
        return `<circle cx="64" cy="136" r="10" fill="${p.fx2}" stroke="#19111c" stroke-width="2.4"/>
                <circle cx="64" cy="136" r="4.5" fill="#ffffff"/>`;
      case 'throwing_knives':
        return `<polygon points="72,130 46,118 56,130" fill="#e2e8f0" stroke="#19111c" stroke-width="2"/>
                <polygon points="72,136 44,136 56,142" fill="#fb7185" stroke="#19111c" stroke-width="2"/>`;
      default:
        return `<circle cx="66" cy="134" r="7.5" fill="${p.fx}" stroke="#19111c" stroke-width="2.4"/>`;
    }
  }

  function renderHeroSvg(hero) {
    const hid = (hero && hero.id) || 'gpt_dragon';
    const p = HERO_PALETTES[hid] || HERO_PALETTES.gpt_dragon;
    const label = (hero && (hero.zh_name || hero.name)) || hid;

    return `
      <svg class="unit-sprite chibi-svg chibi-w-${p.weaponStyle}" data-hero-id="${hid}" viewBox="0 0 200 220" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}" style="--hero-fx:${p.fx};--hero-fx2:${p.fx2};overflow:visible;">
        <!-- Ground Shadow -->
        <g class="chibi-shadow">
          <ellipse cx="100" cy="202" rx="44" ry="9" fill="rgba(8,5,16,0.62)"/>
        </g>

        <!-- Footstep / Impact Dust FX -->
        <g class="chibi-dust">
          <circle cx="62" cy="196" r="9" fill="rgba(226,216,198,0.72)"/>
          <circle cx="48" cy="192" r="6" fill="rgba(226,216,198,0.55)"/>
          <circle cx="74" cy="200" r="6" fill="rgba(226,216,198,0.60)"/>
        </g>

        <!-- Articulated Character Rig -->
        <g class="chibi-rig">
          <!-- Back Cape / Wings / Tails -->
          <g class="chibi-back-acc">
            ${renderBackAcc(p.backAcc, p)}
          </g>

          <!-- Rear Arm + Offhand -->
          <g class="chibi-arm-back">
            <path d="M84,124 C74,130 70,136 68,142" fill="none" stroke="${p.outfit}" stroke-width="11" stroke-linecap="round"/>
            <path d="M84,124 C74,130 70,136 68,142" fill="none" stroke="#19111c" stroke-width="3" stroke-linecap="round"/>
            <circle cx="68" cy="142" r="6" fill="${p.skin}" stroke="#19111c" stroke-width="2.6"/>
            ${renderOffhand(p.offhand, p)}
          </g>

          <!-- Rear Leg -->
          <g class="chibi-leg-back">
            <rect x="82" y="160" width="13" height="24" rx="6" fill="${p.outfit}" stroke="#19111c" stroke-width="3"/>
            <path d="M80,180 L98,180 L102,196 C102,200 96,201 88,201 L80,200 Z" fill="${p.boot}" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          </g>

          <!-- Front Leg -->
          <g class="chibi-leg-front">
            <rect x="103" y="160" width="13" height="24" rx="6" fill="${p.outfit}" stroke="#19111c" stroke-width="3"/>
            <path d="M101,180 L119,180 L124,196 C124,200 118,201 110,201 L101,200 Z" fill="${p.boot}" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
          </g>

          <!-- Torso / Dress / Armor -->
          <g class="chibi-torso">
            <path d="M80,118 L120,118 L128,166 Q100,174 72,166 Z" fill="${p.outfit}" stroke="#19111c" stroke-width="3.4" stroke-linejoin="round"/>
            <!-- Apron / Center Panel -->
            <path d="M90,120 L110,120 L114,164 Q100,168 86,164 Z" fill="${p.outfitTrim}" stroke="#19111c" stroke-width="2.2"/>
            <!-- Waist Sash & Emblem -->
            <rect x="78" y="140" width="44" height="8" rx="3" fill="${p.outfitAccent}" stroke="#19111c" stroke-width="2.4"/>
            <polygon points="100,136 107,144 100,152 93,144" fill="${p.fx}" stroke="#19111c" stroke-width="2.2"/>
            <!-- Collar -->
            <path d="M84,118 L100,130 L116,118" fill="none" stroke="${p.outfitTrim}" stroke-width="3.2" stroke-linejoin="round"/>
          </g>

          <!-- Oversized Expressive Q-Chibi Head -->
          <g class="chibi-head">
            <!-- Back Hair Silhouette -->
            <ellipse cx="100" cy="80" rx="44" ry="40" fill="${p.hair}" stroke="#19111c" stroke-width="3.4"/>
            <!-- Face Base -->
            <ellipse cx="102" cy="83" rx="35" ry="32" fill="${p.skin}" stroke="#19111c" stroke-width="3.2"/>
            <!-- Rosy Cheeks -->
            <ellipse cx="81" cy="92" rx="5.5" ry="3.2" fill="${p.blush}" opacity="0.65"/>
            <ellipse cx="123" cy="92" rx="5.5" ry="3.2" fill="${p.blush}" opacity="0.65"/>

            <!-- Normal / Combat Eyes -->
            <g class="chibi-eyes">
              <ellipse cx="89" cy="83" rx="6.2" ry="7.8" fill="#19111c"/>
              <ellipse cx="89" cy="85" rx="4.2" ry="4.6" fill="${p.eye}"/>
              <circle cx="87" cy="80" r="2.4" fill="#ffffff"/>
              <ellipse cx="116" cy="83" rx="6.2" ry="7.8" fill="#19111c"/>
              <ellipse cx="116" cy="85" rx="4.2" ry="4.6" fill="${p.eye}"/>
              <circle cx="114" cy="80" r="2.4" fill="#ffffff"/>
              <!-- Determined Brows -->
              <path d="M81,73 L95,75" stroke="#19111c" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M124,73 L110,75" stroke="#19111c" stroke-width="2.6" stroke-linecap="round"/>
            </g>

            <!-- Hurt / Recoil Wince Eyes (> <) -->
            <g class="chibi-eyes-hurt">
              <path d="M82,78 L94,83 L82,88" fill="none" stroke="#19111c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M123,78 L111,83 L123,88" fill="none" stroke="#19111c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            </g>

            <!-- Mouth -->
            <path class="chibi-mouth" d="M97,97 Q103,102 109,97" fill="none" stroke="#19111c" stroke-width="2.6" stroke-linecap="round"/>

            <!-- Front Bangs & Side Hair Locks -->
            <path d="M62,76 C64,46 136,46 138,76 C132,62 124,58 118,68 C114,58 106,56 100,68 C94,56 84,58 78,68 C72,60 66,64 62,76 Z"
              fill="${p.hair}" stroke="#19111c" stroke-width="3" stroke-linejoin="round"/>
            <!-- Hair Shine Highlight -->
            <path d="M78,56 Q100,48 122,56" fill="none" stroke="${p.hairHi}" stroke-width="3.2" stroke-linecap="round" opacity="0.8"/>

            <!-- Hero-Specific Headgear / Ears / Horns -->
            <g class="chibi-headgear">
              ${renderHeadgear(p.headgear, p)}
            </g>
          </g>

          <!-- Front Weapon Arm + Signature Weapon -->
          <g class="chibi-arm-front">
            <path d="M114,124 C122,128 126,134 128,140" fill="none" stroke="${p.outfit}" stroke-width="11" stroke-linecap="round"/>
            <path d="M114,124 C122,128 126,134 128,140" fill="none" stroke="#19111c" stroke-width="3" stroke-linecap="round"/>
            <g class="chibi-weapon">
              ${renderWeapon(p.weapon, p)}
            </g>
            <circle cx="128" cy="140" r="6.2" fill="${p.skin}" stroke="#19111c" stroke-width="2.6"/>
          </g>
        </g>

        <!-- Built-in SVG Action FX Layer (activated by action state classes) -->
        <g class="chibi-fx-layer" pointer-events="none">
          <!-- Melee / Slam Crescent Slash Smear -->
          <path class="chibi-slash-arc" d="M126,44 C186,62 204,132 146,184 C174,136 168,84 126,44 Z"
            fill="${p.fx}" stroke="${p.fx2}" stroke-width="3" opacity="0"/>
          <!-- Ranged Muzzle / Throw Star Flash -->
          <polygon class="chibi-ranged-flash" points="184,116 190,124 202,127 190,130 184,138 178,130 166,127 178,124"
            fill="${p.fx2}" stroke="${p.fx}" stroke-width="2.4" opacity="0"/>
          <!-- Cast / Support Arcane Rune Ring -->
          <g class="chibi-cast-ring" opacity="0">
            <ellipse cx="100" cy="186" rx="54" ry="15" fill="none" stroke="${p.fx}" stroke-width="4"/>
            <ellipse cx="100" cy="186" rx="40" ry="10" fill="none" stroke="${p.fx2}" stroke-width="2.2" stroke-dasharray="10 6"/>
          </g>
          <!-- Guard / Parry Energy Barrier -->
          <path class="chibi-shield-fx" d="M138,76 L168,88 L164,162 L138,182 L132,128 Z"
            fill="${p.fx}" fill-opacity="0.32" stroke="${p.fx2}" stroke-width="4" stroke-linejoin="round" opacity="0"/>
        </g>
      </svg>`;
  }

  global.DDChibiSvg = {
    HERO_PALETTES: HERO_PALETTES,
    renderHeroSvg: renderHeroSvg
  };
})(window);
