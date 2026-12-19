/* ============================================================================
 * dd_skill_icons.js — Darkest Dungeon Gothic-Etched SVG Skill, Stance & Action Icons
 * Covers all 12 Heroes x 5 Skills (60 bespoke weapon/action silhouettes),
 * stance/mechanic pills (grounded/airborne/tide/solar/lunar/etc.), and
 * the 4 base combat action buttons (move_fwd, move_back, pass, flee).
 * Zero raw system emojis; crisp vector rendering on 3x mobile retina & desktop.
 * ============================================================================ */
(function (global) {
  'use strict';

  var HERO_PALETTES = {
    gpt_dragon:       { bg: '#221210', glow: '#f97316', accent: '#fb923c', hi: '#fde68a', rim: '#b45309' },
    ds_whale:         { bg: '#0e1926', glow: '#38bdf8', accent: '#60a5fa', hi: '#e0f2fe', rim: '#2563eb' },
    claude_flame:     { bg: '#23160c', glow: '#f59e0b', accent: '#fbbf24', hi: '#fef3c7', rim: '#b45309' },
    gemini_cat:       { bg: '#161229', glow: '#a78bfa', accent: '#c4b5fd', hi: '#f5f3ff', rim: '#6d28d9' },
    grok_vamp:        { bg: '#240c14', glow: '#e11d48', accent: '#fb7185', hi: '#ffe4e6', rim: '#9f1239' },
    minimax_conch:    { bg: '#0c1e24', glow: '#2dd4bf', accent: '#5eead4', hi: '#ccfbf1', rim: '#0f766e' },
    kimi_moon:        { bg: '#131628', glow: '#93c5fd', accent: '#cbd5e1', hi: '#f8fafc', rim: '#475569' },
    glm_fox:          { bg: '#1f1224', glow: '#f472b6', accent: '#f59e0b', hi: '#fef08a', rim: '#9d174d' },
    qwen_summon:      { bg: '#1e190c', glow: '#eab308', accent: '#facc15', hi: '#fef9c3', rim: '#a16207' },
    mistral_baguette: { bg: '#201318', glow: '#fb7185', accent: '#e2e8f0', hi: '#fff1f2', rim: '#be123c' },
    llama_alpaca:     { bg: '#112014', glow: '#4ade80', accent: '#86efac', hi: '#dcfce7', rim: '#15803d' },
    mimo_jester:      { bg: '#231024', glow: '#ec4899', accent: '#f472b6', hi: '#fce7f3', rim: '#a21caf' },
    _default:         { bg: '#181420', glow: '#d4a359', accent: '#e6c280', hi: '#fef3c7', rim: '#8b6532' }
  };

  function getPalette(heroOrId, skillId) {
    var hid = typeof heroOrId === 'string' ? heroOrId : (heroOrId && heroOrId.id) || '';
    if (!hid && skillId) {
      var pfx = String(skillId).split('_')[0];
      var map = {
        gpt: 'gpt_dragon', ds: 'ds_whale', cla: 'claude_flame', gem: 'gemini_cat',
        grk: 'grok_vamp', mmx: 'minimax_conch', kim: 'kimi_moon', glm: 'glm_fox',
        qwn: 'qwen_summon', mis: 'mistral_baguette', lla: 'llama_alpaca', mim: 'mimo_jester'
      };
      hid = map[pfx] || '';
    }
    return HERO_PALETTES[hid] || HERO_PALETTES._default;
  }

  // Shared gothic obsidian-bronze beveled frame (44x44)
  function wrapFrame(inner, pal, sizePx, cls, extraAttr) {
    var sz = Number(sizePx) || 32;
    var c = cls || 'dd-gothic-ico-svg';
    var attr = extraAttr ? (' ' + extraAttr) : '';
    return (
      '<svg class="' + c + '" viewBox="0 0 44 44" width="' + sz + '" height="' + sz + '" aria-hidden="true" focusable="false"' + attr + '>' +
        '<rect x="1.5" y="1.5" width="41" height="41" rx="5" fill="' + pal.bg + '" stroke="#0b0a0e" stroke-width="2.4"/>' +
        '<rect x="3" y="3" width="38" height="38" rx="3.5" fill="none" stroke="' + pal.rim + '" stroke-width="1.35" opacity="0.92"/>' +
        '<path d="M3 9V3h6M35 3h6v6M41 35v6h-6M9 41H3v-6" fill="none" stroke="' + pal.hi + '" stroke-width="1.4" opacity="0.72"/>' +
        '<circle cx="22" cy="22" r="14" fill="' + pal.glow + '" opacity="0.16"/>' +
        inner +
      '</svg>'
    );
  }

  // 60 Bespoke Darkest Dungeon Ink-Etched Skill Silhouettes (44x44)
  function buildSkillGlyph(skId, pal) {
    var a = pal.accent, h = pal.hi, g = pal.glow, ink = '#0b0a0e';
    switch (skId) {
      // === 1. GPT 龙娘 (gpt_dragon) ===
      case 'gpt_1': // 炽焰龙息 — Dragon maw exhaling blazing flame cone
        return '<path d="M8 29c4-11 9-17 17-19-2 6 0 9 5 8-2 5 1 7 5 6-5 8-14 11-27 5z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M13 27c3-6 7-10 12-11-1 4 1 6 5 6-4 5-10 7-17 5z" fill="' + h + '" stroke="' + ink + '" stroke-width="1.4"/>' +
               '<path d="M8 14l6 3-4 4" fill="none" stroke="' + a + '" stroke-width="2" stroke-linecap="round"/>';
      case 'gpt_2': // 龙鳞壁垒 — Interlocked gothic dragon-scale tower shield
        return '<path d="M22 7l12 4v11c0 8-5 13-12 16-7-3-12-8-12-16V11l12-4z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.2" stroke-linejoin="round"/>' +
               '<path d="M14 16l4 3 4-3 4 3 4-3M14 23l4 3 4-3 4 3 4-3M17 30l5 3 5-3" fill="none" stroke="' + ink + '" stroke-width="1.8" stroke-linecap="round"/>' +
               '<path d="M22 10v24" stroke="' + h + '" stroke-width="1.3" opacity="0.7"/>';
      case 'gpt_3': // 陨翼坠击 — Plunging meteor dragon-wing dive impact
        return '<path d="M34 9L17 26l-5-3 3 11 11-3-3-5 13-15z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M10 34h24M14 37h16" stroke="' + h + '" stroke-width="2" stroke-linecap="round"/>' +
               '<path d="M9 17l7-5 3 5" fill="none" stroke="' + a + '" stroke-width="2" stroke-linecap="round"/>';
      case 'gpt_4': // 震狱龙啸 — Roaring dragon jaws with jagged shockwave rings
        return '<path d="M9 18l9-5 5 5-6 3 6 4-5 6-9-4z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M26 14c4 4 4 12 0 16M31 10c6 6 6 18 0 24" fill="none" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<circle cx="15" cy="18" r="1.6" fill="' + ink + '"/>';
      case 'gpt_5': // 破阵龙冲 — Horned dragon spearhead breaching ground
        return '<path d="M8 27l18-12 10-4-4 10-14 13-4-4-6 3z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M24 15l8-3-3 8" fill="' + h + '" stroke="' + ink + '" stroke-width="1.6"/>' +
               '<path d="M8 15l7 2M11 35l10-3" stroke="' + a + '" stroke-width="2" stroke-linecap="round"/>';

      // === 2. DS 鲸鱼女仆 (ds_whale) ===
      case 'ds_1': // 沧澜尾击 — Heavy whale fluke cleaving a tidal arc
        return '<path d="M10 30c6-12 15-16 25-14-5 4-6 8-3 12-7-1-12 2-15 7-3-3-5-4-7-5z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M11 16c5-5 13-7 21-4" fill="none" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>';
      case 'ds_2': // 渊潮壁垒 — Towering abyssal wave cresting over rampart
        return '<path d="M8 34V18c4-7 12-9 18-6-3 3-3 6 1 8 3 1 6 0 9-3v17H8z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M12 26h20M12 30h20" stroke="' + h + '" stroke-width="1.6" stroke-linecap="round"/>';
      case 'ds_3': // 铁锚护誓 — Heavy iron ship anchor with oath chain
        return '<path d="M22 10v24M16 15h12M11 24c0 6 5 10 11 10s11-4 11-10" fill="none" stroke="' + ink + '" stroke-width="4.4" stroke-linecap="round"/>' +
               '<path d="M22 10v24M16 15h12M11 24c0 6 5 10 11 10s11-4 11-10" fill="none" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<circle cx="22" cy="10" r="3" fill="' + a + '" stroke="' + ink + '" stroke-width="1.6"/>';
      case 'ds_4': // 海盐静茶 — Steaming porcelain teacup with soothing cross
        return '<path d="M11 20h18v7c0 5-4 8-9 8s-9-3-9-8v-7z" fill="' + h + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M29 22h4c2 0 3 1.5 3 3.5S35 29 33 29h-4" fill="none" stroke="' + a + '" stroke-width="2.2"/>' +
               '<path d="M16 15c0-3 2-3 2-6M22 15c0-3 2-3 2-6" fill="none" stroke="' + g + '" stroke-width="1.9" stroke-linecap="round"/>';
      case 'ds_5': // 深渊寒潮 — Jagged abyssal frost crystal & whirlpool
        return '<path d="M22 8l3 9 9-3-6 8 7 6-9 1-4 8-4-8-9-1 7-6-6-8 9 3z" fill="' + a + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>' +
               '<circle cx="22" cy="22" r="4" fill="' + h + '" stroke="' + ink + '" stroke-width="1.6"/>';

      // === 3. Claude 克劳德 (claude_flame) ===
      case 'cla_1': // 日冕裁决 — Blazing solar greatsword & halo judgment
        return '<circle cx="22" cy="15" r="7" fill="none" stroke="' + g + '" stroke-width="2.2"/>' +
               '<path d="M22 7l3 19h-6l3-19zM15 26h14v3H15zM20 29h4v8h-4z" fill="' + h + '" stroke="' + ink + '" stroke-width="1.9" stroke-linejoin="round"/>';
      case 'cla_2': // 阳炎花雨 — Falling solar flame petals
        return '<path d="M14 11c4 1 6 5 5 9-4-1-6-5-5-9zM29 10c1 4-2 8-6 9-1-4 2-8 6-9zM22 20c5 2 7 7 5 12-5-2-7-7-5-12z" fill="' + a + '" stroke="' + ink + '" stroke-width="1.9" stroke-linejoin="round"/>' +
               '<path d="M12 29l4 4M32 27l-4 5" stroke="' + h + '" stroke-width="2" stroke-linecap="round"/>';
      case 'cla_3': // 燃血圣灯 — Sacred gothic lantern burning crimson-gold
        return '<path d="M16 14h12l2 14-8 6-8-6 2-14z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M22 18c2 3 3 5 0 9-3-4-2-6 0-9z" fill="' + h + '" stroke="' + ink + '" stroke-width="1.4"/>' +
               '<path d="M18 14c0-4 8-4 8 0" fill="none" stroke="' + h + '" stroke-width="2"/>';
      case 'cla_4': // 耀斑焚狱 — Exploding sunburst flare with 8 spikes
        return '<path d="M22 6l3 9 9-5-5 9 9 3-9 3 5 9-9-5-3 9-3-9-9 5 5-9-9-3 9-3-5-9 9 5z" fill="' + g + '" stroke="' + ink + '" stroke-width="1.9" stroke-linejoin="round"/>' +
               '<circle cx="22" cy="22" r="5" fill="' + h + '" stroke="' + ink + '" stroke-width="1.6"/>';
      case 'cla_5': // 炽阳心盾 — Radiant gothic heart-crested aegis
        return '<path d="M22 8l12 5v10c0 7-5 12-12 15-7-3-12-8-12-15V13l12-5z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M22 16l2.5 5 5.5.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.5-.8z" fill="' + h + '" stroke="' + ink + '" stroke-width="1.4"/>';

      // === 4. Gemini 星辰猫娘 (gemini_cat) ===
      case 'gem_1': // 幻影分身 — Twin mirrored crescent-cat silhouettes
        return '<path d="M10 31l4-16 4 4 4-4 3 16z" fill="' + g + '" stroke="' + ink + '" stroke-width="1.9" stroke-linejoin="round" opacity="0.65"/>' +
               '<path d="M19 33l4-18 4 4 4-4 3 18z" fill="' + h + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>';
      case 'gem_2': // 破晓利爪 — Triple diagonal crimson-starlight claw slashes
        return '<path d="M10 14L30 34M16 10L35 29M9 21L24 36" stroke="' + ink + '" stroke-width="4.5" stroke-linecap="round"/>' +
               '<path d="M10 14L30 34M16 10L35 29M9 21L24 36" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>';
      case 'gem_3': // 暗夜星雷 — Spiked starry proximity mine
        return '<circle cx="22" cy="22" r="9" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1"/>' +
               '<path d="M22 7v5M22 32v5M7 22h5M32 22h5M11 11l4 4M29 29l4 4M33 11l-4 4M15 29l-4 4" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<circle cx="22" cy="22" r="3.5" fill="' + g + '" stroke="' + ink + '" stroke-width="1.5"/>';
      case 'gem_4': // 影步连斩 — Crossed shadow assassin daggers
        return '<path d="M10 11l22 22M34 11L12 33" stroke="' + ink + '" stroke-width="4.8" stroke-linecap="round"/>' +
               '<path d="M10 11l22 22M34 11L12 33" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<path d="M13 27l4 4M31 27l-4 4" stroke="' + g + '" stroke-width="2.6" stroke-linecap="round"/>';
      case 'gem_5': // 双星锁链 — Linked twin star-nodes with tether chain
        return '<path d="M13 31L31 13" stroke="' + a + '" stroke-width="2.6" stroke-dasharray="3 2.5" stroke-linecap="round"/>' +
               '<path d="M13 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="' + h + '" stroke="' + ink + '" stroke-width="1.6"/>' +
               '<path d="M31 7l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="' + g + '" stroke="' + ink + '" stroke-width="1.6"/>';

      // === 5. Grok 吸血鬼 (grok_vamp) ===
      case 'grk_1': // 蚀骨恶咒 — Cursed gothic skull-sigil with barbed aura
        return '<path d="M14 19c0-5 3.5-9 8-9s8 4 8 9c0 3-1.5 5-3 6v4H17v-4c-1.5-1-3-3-3-6z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1"/>' +
               '<circle cx="19" cy="19" r="2" fill="' + ink + '"/><circle cx="25" cy="19" r="2" fill="' + ink + '"/>' +
               '<path d="M19 29v4M22 29v4M25 29v4" stroke="' + h + '" stroke-width="1.8"/>';
      case 'grk_2': // 猩红噬咬 — Twin vampire fangs dripping crimson
        return '<path d="M10 13h24l-3 15-4-11-5 15-5-15-4 11z" fill="' + h + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M22 33c2 2 2 4 0 5-2-1-2-3 0-5z" fill="' + g + '" stroke="' + ink + '" stroke-width="1.4"/>';
      case 'grk_3': // 血宴幕帘 — Draped crimson bat-wing cloak curtain
        return '<path d="M8 12c5 2 9 2 14 0 5 2 9 2 14 0l-3 22c-4-3-7-3-11 0-4-3-7-3-11 0L8 12z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M15 14v18M22 13v20M29 14v18" stroke="' + h + '" stroke-width="1.4" opacity="0.7"/>';
      case 'grk_4': // 沸血反击 — Crossed riposte rapier & blood-spark parry
        return '<path d="M10 32L32 10M13 13l18 18" stroke="' + ink + '" stroke-width="4.4" stroke-linecap="round"/>' +
               '<path d="M10 32L32 10" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<path d="M13 13l18 18" stroke="' + g + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<circle cx="22" cy="21" r="4" fill="' + h + '" stroke="' + ink + '" stroke-width="1.6"/>';
      case 'grk_5': // 血杯爆裂 — Shattering gothic crimson chalice
        return '<path d="M13 11h18l-2 11c-1 4-4 6-7 6s-6-2-7-6l-2-11z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M22 28v7M16 35h12" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<path d="M17 15l5 5 5-4" fill="none" stroke="' + h + '" stroke-width="1.8"/>';

      // === 6. MiniMax 海螺娘 (minimax_conch) ===
      case 'mmx_1': // 螺音穿刺 — Spiraling conch lance piercing forward
        return '<path d="M9 32l12-18 14-5-5 14-18 12z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M16 25l8-8M21 20l5-5" stroke="' + h + '" stroke-width="1.8" stroke-linecap="round"/>';
      case 'mmx_2': // 潮汐愈曲 — Resonant musical clef & healing ripple
        return '<path d="M18 30V13l13-3v15" fill="none" stroke="' + h + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
               '<circle cx="15" cy="30" r="3.5" fill="' + a + '" stroke="' + ink + '" stroke-width="1.6"/>' +
               '<circle cx="28" cy="25" r="3.5" fill="' + a + '" stroke="' + ink + '" stroke-width="1.6"/>' +
               '<path d="M10 36c6-2 18-2 24 0" fill="none" stroke="' + g + '" stroke-width="2" stroke-linecap="round"/>';
      case 'mmx_3': // 珊瑚双斩 — Twin curved coral scimitars
        return '<path d="M11 32c2-11 9-19 20-21-5 7-8 14-9 21z" fill="' + a + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>' +
               '<path d="M33 32c-2-11-9-19-20-21 5 7 8 14 9 21z" fill="' + h + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round" opacity="0.88"/>';
      case 'mmx_4': // 塞壬寒歌 — Jagged freezing soundwave arcs
        return '<path d="M9 22l5-6 4 12 4-14 4 14 4-10 5 4" fill="none" stroke="' + ink + '" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>' +
               '<path d="M9 22l5-6 4 12 4-14 4 14 4-10 5 4" fill="none" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
      case 'mmx_5': // 螺壳共鸣 — Fortified spiral nautilus shell
        return '<path d="M22 9c8 0 13 6 13 13s-6 13-13 13c-6 0-11-4-11-10 0-5 4-9 9-9 4 0 7 3 7 6 0 3-2 5-5 5-2 0-3-1.5-3-3" fill="none" stroke="' + ink + '" stroke-width="4.6" stroke-linecap="round"/>' +
               '<path d="M22 9c8 0 13 6 13 13s-6 13-13 13c-6 0-11-4-11-10 0-5 4-9 9-9 4 0 7 3 7 6 0 3-2 5-5 5-2 0-3-1.5-3-3" fill="none" stroke="' + a + '" stroke-width="2.4" stroke-linecap="round"/>';

      // === 7. Kimi 月亮女仆 (kimi_moon) ===
      case 'kim_1': // 月轮狙杀 — Crescent sniper crosshair reticle
        return '<circle cx="22" cy="22" r="11" fill="none" stroke="' + a + '" stroke-width="2.2"/>' +
               '<path d="M22 7v8M22 29v8M7 22h8M29 22h8" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<circle cx="22" cy="22" r="3" fill="' + g + '" stroke="' + ink + '" stroke-width="1.4"/>';
      case 'kim_2': // 银月悬赏 — Marked silver bounty tag & target eye
        return '<path d="M12 10h20v24l-10-5-10 5V10z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<circle cx="22" cy="20" r="4.5" fill="' + h + '" stroke="' + ink + '" stroke-width="1.6"/>' +
               '<circle cx="22" cy="20" r="1.6" fill="' + ink + '"/>';
      case 'kim_3': // 新月齐射 — Triple fanned crescent bolts
        return '<path d="M10 15l20-4-15 11M11 23l22-1-17 9M13 31l19 3-13 4" fill="none" stroke="' + ink + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
               '<path d="M10 15l20-4M11 23l22-1M13 31l19 3" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round"/>';
      case 'kim_4': // 月辉照明 — Luminous crescent moon flare
        return '<path d="M27 11c-7 1-12 6-12 12s5 11 12 11c-4-2-6-6-6-11s2-9 6-12z" fill="' + h + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>' +
               '<path d="M29 14l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="' + g + '" stroke="' + ink + '" stroke-width="1.3"/>';
      case 'kim_5': // 银钩撤步 — Silver grappling hook & retreat chain
        return '<path d="M11 33L27 17M20 12h12v12" fill="none" stroke="' + ink + '" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>' +
               '<path d="M11 33L27 17M20 12h12v12" fill="none" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';

      // === 8. GLM 狐狸 (glm_fox) ===
      case 'glm_1': // 狐火暗卷 — Unrolled ancient scroll with foxfire wisp
        return '<rect x="11" y="10" width="22" height="24" rx="2" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1"/>' +
               '<path d="M22 14c3 4 4 7 0 11-4-4-3-7 0-11z" fill="' + h + '" stroke="' + ink + '" stroke-width="1.5"/>' +
               '<path d="M15 29h14" stroke="' + ink + '" stroke-width="1.8"/>';
      case 'glm_2': // 熄灯匿影 — Snuffed candle wisp & shadow veil
        return '<rect x="18" y="21" width="8" height="14" rx="1.5" fill="' + h + '" stroke="' + ink + '" stroke-width="2"/>' +
               '<path d="M22 21v-4c0-3 4-4 4-7" fill="none" stroke="' + g + '" stroke-width="2.2" stroke-linecap="round"/>' +
               '<path d="M11 12l22 22" stroke="' + a + '" stroke-width="2.2" stroke-linecap="round"/>';
      case 'glm_3': // 九尾窃财 — Gilded coin pouch & cunning foxtail
        return '<circle cx="22" cy="24" r="10" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1"/>' +
               '<path d="M16 14l6-4 6 4" fill="' + h + '" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>' +
               '<rect x="19" y="21" width="6" height="6" fill="' + ink + '"/>';
      case 'glm_4': // 妖雾迷踪 — Swirling kitsune illusion mist
        return '<path d="M10 17c4-4 10-4 14 0s10 4 10-1M10 25c4-4 10-4 14 0s10 4 10-1M13 32c5-3 13-3 18 0" fill="none" stroke="' + ink + '" stroke-width="4.4" stroke-linecap="round"/>' +
               '<path d="M10 17c4-4 10-4 14 0s10 4 10-1M10 25c4-4 10-4 14 0s10 4 10-1M13 32c5-3 13-3 18 0" fill="none" stroke="' + g + '" stroke-width="2.2" stroke-linecap="round"/>';
      case 'glm_5': // 霜尾点穴 — Frost palm strike with ice meridian rings
        return '<path d="M16 33v-12l-3-7 3-2 3 6V10h3v8l3-6 3 2-3 8v11z" fill="' + h + '" stroke="' + ink + '" stroke-width="1.9" stroke-linejoin="round"/>' +
               '<circle cx="22" cy="24" r="3" fill="' + g + '" stroke="' + ink + '" stroke-width="1.4"/>';

      // === 9. qwen 千问大小姐 (qwen_summon) ===
      case 'qwn_1': // 电蜂出巢 — Clockwork volt-bee drone with wings
        return '<ellipse cx="22" cy="24" rx="7" ry="9" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1"/>' +
               '<path d="M16 22h12M16 26h12" stroke="' + ink + '" stroke-width="1.8"/>' +
               '<path d="M15 18c-6-4-7-9-2-9 3 0 6 3 7 7M29 18c6-4 7-9 2-9-3 0-6 3-7 7" fill="' + h + '" stroke="' + ink + '" stroke-width="1.7"/>';
      case 'qwn_2': // 机群集火 — Swarm target-lock chevron reticle
        return '<path d="M10 15V10h5M29 10h5v5M34 29v5h-5M15 34h-5v-5" fill="none" stroke="' + h + '" stroke-width="2.4" stroke-linecap="round"/>' +
               '<path d="M22 14l7 14h-14z" fill="' + g + '" stroke="' + ink + '" stroke-width="1.9" stroke-linejoin="round"/>';
      case 'qwn_3': // 烈焰炮塔 — Clockwork flame sentry turret
        return '<rect x="13" y="16" width="16" height="12" rx="2" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1"/>' +
               '<path d="M29 19h8v6h-8zM15 28l-3 7M27 28l3 7" fill="' + h + '" stroke="' + ink + '" stroke-width="2" stroke-linecap="round"/>';
      case 'qwn_4': // 拆机急救 — Gear wrench & electric repair spark
        return '<path d="M12 31l14-14c-1-3 1-6 4-7l-3 4 3 3 4-3c-1 3-4 5-7 4L15 34z" fill="' + h + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>' +
               '<path d="M12 12h6M15 9v6" stroke="' + g + '" stroke-width="2.4" stroke-linecap="round"/>';
      case 'qwn_5': // 蜂群殉爆 — Detonating swarm core blast
        return '<path d="M22 8l4 8 9-2-5 8 7 6-9 1-2 9-6-7-8 4 2-9-8-4 8-4-2-9 8 4z" fill="' + g + '" stroke="' + ink + '" stroke-width="1.9" stroke-linejoin="round"/>' +
               '<circle cx="22" cy="22" r="4.5" fill="' + h + '" stroke="' + ink + '" stroke-width="1.6"/>';

      // === 10. Mistral 法棍猫猫 (mistral_baguette) ===
      case 'mis_1': // 剑锋突刺 — Thrusting duelist rapier lunge
        return '<path d="M9 34L35 9" stroke="' + ink + '" stroke-width="5" stroke-linecap="round"/>' +
               '<path d="M9 34L35 9" stroke="' + h + '" stroke-width="2.3" stroke-linecap="round"/>' +
               '<path d="M13 24l7 7" stroke="' + g + '" stroke-width="3" stroke-linecap="round"/>';
      case 'mis_2': // 细剑连击 — Triple parallel rapier thrust streaks
        return '<path d="M9 17l24-7M9 24l26-2M11 31l23 3" stroke="' + ink + '" stroke-width="4.4" stroke-linecap="round"/>' +
               '<path d="M9 17l24-7M9 24l26-2M11 31l23 3" stroke="' + h + '" stroke-width="2.1" stroke-linecap="round"/>';
      case 'mis_3': // 凌空断首 — Heavy descending guillotine cleave
        return '<path d="M13 9h18v15L13 33V9z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M11 35l22-10" stroke="' + g + '" stroke-width="2.6" stroke-linecap="round"/>';
      case 'mis_4': // 轻步回撤 — Graceful feathered retreat parry
        return '<path d="M32 13c-9 2-17 9-20 19 8-2 15-7 19-14" fill="' + a + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>' +
               '<path d="M12 18l-4 4 4 4" fill="none" stroke="' + h + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
      case 'mis_5': // 调息换步 — Poised duelist balance scales / stance
        return '<path d="M22 10v24M12 16h20M12 16l-3 8h6l-3-8zM32 16l-3 8h6l-3-8zM16 34h12" fill="none" stroke="' + h + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';

      // === 11. Muse 羊驼娘 (llama_alpaca) ===
      case 'lla_1': // 衰变锁链 — Corroded venom-forged chain links
        return '<rect x="10" y="18" width="12" height="8" rx="4" fill="none" stroke="' + a + '" stroke-width="2.6"/>' +
               '<rect x="22" y="18" width="12" height="8" rx="4" fill="none" stroke="' + h + '" stroke-width="2.6"/>' +
               '<path d="M19 22h6" stroke="' + g + '" stroke-width="2.6" stroke-linecap="round"/>';
      case 'lla_2': // 割血破抗 — Curved ritual blood-hex dagger
        return '<path d="M32 10c-9 3-15 9-19 19l5 5c9-4 14-12 14-24z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M11 33l5-5" stroke="' + h + '" stroke-width="2.6" stroke-linecap="round"/>';
      case 'lla_3': // 噬毒疗伤 — Swirling venom-siphon alchemy flask
        return '<path d="M18 10h8v6l7 12c1 3-1 6-4 6H15c-3 0-5-3-4-6l7-12v-6z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M19 25h6M22 22v6" stroke="' + ink + '" stroke-width="2" stroke-linecap="round"/>';
      case 'lla_4': // 血咒增幅 — Arcane crimson-emerald blood oath sigil
        return '<polygon points="22,8 34,30 10,30" fill="none" stroke="' + a + '" stroke-width="2.2" stroke-linejoin="round"/>' +
               '<polygon points="22,36 34,14 10,14" fill="none" stroke="' + h + '" stroke-width="1.8" stroke-linejoin="round"/>' +
               '<circle cx="22" cy="22" r="3" fill="' + g + '"/>';
      case 'lla_5': // 剧毒反噬 — Bursting plague-venom skull droplet
        return '<path d="M22 9c7 8 11 14 11 19a11 11 0 1 1-22 0c0-5 4-11 11-19z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<circle cx="18.5" cy="26" r="2" fill="' + ink + '"/><circle cx="25.5" cy="26" r="2" fill="' + ink + '"/>';

      // === 12. MiMo 女仆兔娘 (mimo_jester) ===
      case 'mim_1': // 魅惑飞吻 — Gothic heart-dart & charm ring
        return '<path d="M22 33C13 26 9 21 9 16a6.5 6.5 0 0 1 13-1 6.5 6.5 0 0 1 13 1c0 5-4 10-13 17z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<path d="M15 16c1-2 3-2 4-1" fill="none" stroke="' + h + '" stroke-width="1.8" stroke-linecap="round"/>';
      case 'mim_2': // 谐星安可 — Jester mask & stage spotlight star
        return '<path d="M10 26l4-13 8 7 8-7 4 13c-4 5-20 5-24 0z" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<circle cx="14" cy="12" r="2.2" fill="' + h + '"/><circle cx="30" cy="12" r="2.2" fill="' + h + '"/><circle cx="22" cy="18" r="2.2" fill="' + g + '"/>';
      case 'mim_3': // 连环飞刀 — Fanned trio of throwing knives
        return '<path d="M12 31l7-19 3 19zM22 32l4-21 4 21zM31 31l4-17-10 13z" fill="' + h + '" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>';
      case 'mim_4': // 迷魂香雾 — Enchanted perfume atomizer & trance mist
        return '<circle cx="22" cy="26" r="9" fill="' + a + '" stroke="' + ink + '" stroke-width="2.1"/>' +
               '<rect x="19" y="12" width="6" height="6" fill="' + h + '" stroke="' + ink + '" stroke-width="1.8"/>' +
               '<path d="M26 14l8-4M26 16l8 1" stroke="' + g + '" stroke-width="2" stroke-linecap="round"/>';
      case 'mim_5': // 谢幕终爆 — Grand finale diamond-star burst
        return '<path d="M22 7l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="' + g + '" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round"/>' +
               '<circle cx="22" cy="22" r="3.8" fill="' + h + '" stroke="' + ink + '" stroke-width="1.5"/>';

      default: // Fallback gothic crossed blades
        return '<path d="M12 32L32 12M12 12l20 20" stroke="' + h + '" stroke-width="2.6" stroke-linecap="round"/>' +
               '<circle cx="22" cy="22" r="4" fill="' + a + '" stroke="' + ink + '" stroke-width="1.6"/>';
    }
  }

  var ALL_60_SKILL_IDS = [
    'gpt_1','gpt_2','gpt_3','gpt_4','gpt_5',
    'ds_1','ds_2','ds_3','ds_4','ds_5',
    'cla_1','cla_2','cla_3','cla_4','cla_5',
    'gem_1','gem_2','gem_3','gem_4','gem_5',
    'grk_1','grk_2','grk_3','grk_4','grk_5',
    'mmx_1','mmx_2','mmx_3','mmx_4','mmx_5',
    'kim_1','kim_2','kim_3','kim_4','kim_5',
    'glm_1','glm_2','glm_3','glm_4','glm_5',
    'qwn_1','qwn_2','qwn_3','qwn_4','qwn_5',
    'mis_1','mis_2','mis_3','mis_4','mis_5',
    'lla_1','lla_2','lla_3','lla_4','lla_5',
    'mim_1','mim_2','mim_3','mim_4','mim_5'
  ];

  function renderSkillIcon(sk, heroOrId, _fallbackIco, sizePx) {
    var skId = typeof sk === 'string' ? sk : (sk && sk.id) || '';
    var pal = getPalette(heroOrId, skId);
    var glyph = buildSkillGlyph(skId, pal);
    return wrapFrame(glyph, pal, sizePx || 32, 'dd-gothic-ico-svg', 'data-skill-icon="' + skId + '"');
  }

  function renderActionIcon(actionKey, sizePx) {
    var sz = Number(sizePx) || 18;
    var k = String(actionKey || '');
    var inner = '';
    var stroke = '#e6c280';
    if (k === 'move_fwd') {
      stroke = '#fde68a';
      inner = '<path d="M8 22h22M22 12l10 10-10 10M13 15l7 7-7 7" fill="none" stroke="#0b0a0e" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>' +
              '<path d="M8 22h22M22 12l10 10-10 10M13 15l7 7-7 7" fill="none" stroke="' + stroke + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (k === 'move_back') {
      stroke = '#cbd5e1';
      inner = '<path d="M36 22H14M22 12L12 22l10 10M31 15l-7 7 7 7" fill="none" stroke="#0b0a0e" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>' +
              '<path d="M36 22H14M22 12L12 22l10 10M31 15l-7 7 7 7" fill="none" stroke="' + stroke + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (k === 'pass') {
      stroke = '#fbbf24';
      inner = '<path d="M13 9h18M13 35h18M15 9l7 13-7 13M29 9l-7 13 7 13" fill="none" stroke="#0b0a0e" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>' +
              '<path d="M13 9h18M13 35h18M15 9l7 13-7 13M29 9l-7 13 7 13" fill="none" stroke="' + stroke + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    } else { // flee
      stroke = '#fb7185';
      inner = '<path d="M27 11a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM14 21l8-4 7 4 5-2M20 22l-6 12M25 23l6 11" fill="none" stroke="#0b0a0e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
              '<path d="M27 11a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM14 21l8-4 7 4 5-2M20 22l-6 12M25 23l6 11" fill="none" stroke="' + stroke + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    return '<svg class="dd-gothic-action-svg" viewBox="0 0 44 44" width="' + sz + '" height="' + sz + '" aria-hidden="true" focusable="false" data-action-icon="' + k + '">' + inner + '</svg>';
  }

  function renderStanceIcon(stanceKey, sizePx) {
    var sz = Number(sizePx) || 16;
    var k = String(stanceKey || 'grounded').toLowerCase();
    var c = '#fbbf24', inner = '';
    if (k.indexOf('airborne') !== -1 || k === 'dragon_airborne') {
      c = '#fb923c';
      inner = '<path d="M6 26c6-12 13-15 16-9 3-6 10-3 16 9-6-4-11-3-16 2-5-5-10-6-16-2z" fill="' + c + '" stroke="#0b0a0e" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (k.indexOf('ground') !== -1 || k === 'dragonflightstance') {
      c = '#f59e0b';
      inner = '<path d="M22 9l10 13-10 6-10-6L22 9zM10 34h24" fill="' + c + '" stroke="#0b0a0e" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
    } else if (k.indexOf('tide') !== -1 || k.indexOf('whale') !== -1) {
      c = '#38bdf8';
      inner = '<path d="M8 31V17c5-6 13-7 19-3-3 3-2 6 2 7 3 1 5 0 7-2v12H8z" fill="' + c + '" stroke="#0b0a0e" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (k.indexOf('solar') !== -1 || k.indexOf('day') !== -1 || k.indexOf('flame') !== -1) {
      c = '#facc15';
      inner = '<circle cx="22" cy="22" r="7" fill="' + c + '" stroke="#0b0a0e" stroke-width="2"/><path d="M22 7v5M22 32v5M7 22h5M32 22h5M11 11l4 4M29 29l4 4M33 11l-4 4M15 29l-4 4" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (k.indexOf('lunar') !== -1 || k.indexOf('night') !== -1) {
      c = '#a78bfa';
      inner = '<path d="M28 10c-8 1-14 7-14 14s6 12 14 12c-5-2-7-7-7-12s2-10 7-14z" fill="' + c + '" stroke="#0b0a0e" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (k.indexOf('bat') !== -1 || k.indexOf('vamp') !== -1) {
      c = '#fb7185';
      inner = '<path d="M6 22c5-7 10-7 16-2 6-5 11-5 16 2-5 1-8 4-10 8-3-3-9-3-12 0-2-4-5-7-10-8z" fill="' + c + '" stroke="#0b0a0e" stroke-width="2.1" stroke-linejoin="round"/>';
    } else {
      c = '#e6c280';
      inner = '<path d="M22 8l12 14-12 14L10 22 22 8z" fill="' + c + '" stroke="#0b0a0e" stroke-width="2.2" stroke-linejoin="round"/>';
    }
    return '<svg class="dd-gothic-stance-svg" viewBox="0 0 44 44" width="' + sz + '" height="' + sz + '" aria-hidden="true" focusable="false" data-stance-icon="' + k + '">' + inner + '</svg>';
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('dd-skill-icons-style')) return;
    var st = document.createElement('style');
    st.id = 'dd-skill-icons-style';
    st.textContent =
      '.dd-skill-btn .sk-ico{display:inline-flex;align-items:center;justify-content:center;line-height:1;}' +
      '.dd-gothic-ico-svg{display:block;width:30px;height:30px;flex-shrink:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.85));}' +
      '.dd-skill-btn.selected .dd-gothic-ico-svg{filter:drop-shadow(0 0 6px rgba(251,191,36,0.75));}' +
      '.dd-gothic-action-svg{display:inline-block;width:18px;height:18px;vertical-align:middle;flex-shrink:0;}' +
      '.dd-gothic-stance-svg{display:inline-block;width:15px;height:15px;vertical-align:-2px;margin-right:3px;flex-shrink:0;}' +
      '.detail-skill-head .dd-gothic-ico-svg{width:24px;height:24px;margin-right:6px;vertical-align:middle;}' +
      '@media (max-width:640px){.dd-gothic-ico-svg{width:28px;height:28px;}.dd-gothic-action-svg{width:17px;height:17px;}}';
    document.head.appendChild(st);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectStyles, { once: true });
    else injectStyles();
  }

  global.DDSkillIcons = {
    VERSION: 'm6_r242_gothic_svg_icons',
    ALL_60_SKILL_IDS: ALL_60_SKILL_IDS,
    getSkillIconKeys: function () { return ALL_60_SKILL_IDS.slice(); },
    renderSkillIcon: renderSkillIcon,
    renderActionIcon: renderActionIcon,
    renderStanceIcon: renderStanceIcon,
    injectStyles: injectStyles
  };
})(typeof window !== 'undefined' ? window : globalThis);
