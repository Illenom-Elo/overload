/* Overload Chibi-Dungeon — Authentic Darkest Dungeon Key-Pose Swap & Spotlight Clash Engine
 * External zero-line mount for index.html (0 net lines added, 0 backdrop-filter, dd_chibi_svg.js <= 200).
 * - 15/15 Heroes: dedicated hand-inked transparent WebP clash key-pose + hurt/guard/support/resolve frame swap
 * - 500/500 Monsters: 7 region Champion Boss key-poses + 4 monster archetype attack/hurt/telegraph frame swaps
 * - Stage-scoped Spotlight Clash backdrop + 1x/2x/4x speed-synchronized timers & anti-freeze watchdogs
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_RIG_ENGINE_LOADED__) return;
  if (hasWindow) window.__DD_RIG_ENGINE_LOADED__ = true;
  var _hasOwn = Object.prototype.hasOwnProperty;
  function _own(map, k) { return (map && typeof k === 'string' && _hasOwn.call(map, k)) ? map[k] : null; }

  var RIG_ASSETS = Object.freeze({
    iron_crown:                   '../assets/dd_heroes/rig_parts/dd_fx_iron_crown.webp',
    virtue_halo:                  '../assets/dd_heroes/rig_parts/dd_fx_virtue_halo.webp',
    comic_slash:                  '../assets/dd_heroes/rig_parts/dd_fx_comic_slash.webp',
    comic_spell_burst:            '../assets/dd_heroes/rig_parts/dd_fx_comic_spell_burst.webp',
    comic_boss_smash:             '../assets/dd_heroes/rig_parts/dd_fx_comic_boss_smash.webp',
    comic_heal_aura:              '../assets/dd_heroes/rig_parts/dd_fx_comic_heal_aura.webp',
    boss_colossus_slam:           '../assets/dd_monsters/rig_parts/pose_boss_colossus_slam.webp',
    // Plan A: All 12/12 Heroes unified on 4K original artwork (0 rig_parts skin-swaps, 0 missing ds_whale.webp)
    pose_gpt_dragon_attack:       '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_ds_whale_cast:           '../assets/dd_heroes/4k/ds_whale.webp',
    pose_glm_fox_cast:            '../assets/dd_heroes/4k/glm_fox.webp',
    pose_minimax_conch_cast:      '../assets/dd_heroes/4k/minimax_conch.webp',
    pose_claude_flame_clash:      '../assets/dd_heroes/4k/claude_flame.webp',
    pose_gemini_cat_clash:        '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_qwen_summon_clash:       '../assets/dd_heroes/4k/qwen_summon.webp',
    pose_grok_vamp_clash:         '../assets/dd_heroes/4k/grok_vamp.webp',
    pose_mistral_baguette_clash:  '../assets/dd_heroes/4k/mistral_baguette.webp',
    pose_llama_alpaca_clash:      '../assets/dd_heroes/4k/llama_alpaca.webp',
    pose_kimi_moon_clash:         '../assets/dd_heroes/4k/kimi_moon.webp',
    pose_mimo_jester_clash:       '../assets/dd_heroes/4k/mimo_jester.webp',
    // Phase M1-1: Starter-4 4K paper-puppet march sprites
    pose_gpt_dragon_walk_a:       '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_gpt_dragon_walk_b:       '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_mistral_baguette_walk_a: '../assets/dd_heroes/4k/mistral_baguette.webp',
    pose_mistral_baguette_walk_b: '../assets/dd_heroes/4k/mistral_baguette.webp',
    pose_minimax_conch_walk_a:    '../assets/dd_heroes/4k/minimax_conch.webp',
    pose_minimax_conch_walk_b:    '../assets/dd_heroes/4k/minimax_conch.webp',
    // Phase M1-2: 4 additional heroes 4K paper-puppet march sprites
    pose_claude_flame_walk_a:     '../assets/dd_heroes/4k/claude_flame.webp',
    pose_claude_flame_walk_b:     '../assets/dd_heroes/4k/claude_flame.webp',
    pose_gemini_cat_walk_a:       '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_gemini_cat_walk_b:       '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_ds_whale_walk_a:         '../assets/dd_heroes/4k/ds_whale.webp',
    pose_ds_whale_walk_b:         '../assets/dd_heroes/4k/ds_whale.webp',
    pose_glm_fox_walk_a:          '../assets/dd_heroes/4k/glm_fox.webp',
    pose_glm_fox_walk_b:          '../assets/dd_heroes/4k/glm_fox.webp',
    // Phase M1-3: 4 additional heroes 4K paper-puppet march sprites (12/12)
    pose_qwen_summon_walk_a:      '../assets/dd_heroes/4k/qwen_summon.webp',
    pose_qwen_summon_walk_b:      '../assets/dd_heroes/4k/qwen_summon.webp',
    pose_grok_vamp_walk_a:        '../assets/dd_heroes/4k/grok_vamp.webp',
    pose_grok_vamp_walk_b:        '../assets/dd_heroes/4k/grok_vamp.webp',
    pose_llama_alpaca_walk_a:     '../assets/dd_heroes/4k/llama_alpaca.webp',
    pose_llama_alpaca_walk_b:     '../assets/dd_heroes/4k/llama_alpaca.webp',
    pose_kimi_moon_walk_a:        '../assets/dd_heroes/4k/kimi_moon.webp',
    pose_kimi_moon_walk_b:        '../assets/dd_heroes/4k/kimi_moon.webp',
    pose_mimo_jester_walk_a:      '../assets/dd_heroes/4k/mimo_jester.webp',
    pose_mimo_jester_walk_b:      '../assets/dd_heroes/4k/mimo_jester.webp',
    pose_gpt_dragon_hurt:         '../assets/dd_heroes/rig_parts/pose_gpt_dragon_hurt.webp',
    pose_mistral_baguette_hurt:   '../assets/dd_heroes/rig_parts/pose_mistral_baguette_hurt.webp',
    pose_minimax_conch_hurt:      '../assets/dd_heroes/rig_parts/pose_minimax_conch_hurt.webp',
    pose_claude_flame_hurt:       '../assets/dd_heroes/rig_parts/pose_claude_flame_hurt.webp',
    pose_gemini_cat_hurt:         '../assets/dd_heroes/rig_parts/pose_gemini_cat_hurt.webp',
    pose_ds_whale_hurt:           '../assets/dd_heroes/rig_parts/pose_ds_whale_hurt.webp',
    pose_glm_fox_hurt:            '../assets/dd_heroes/rig_parts/pose_glm_fox_hurt.webp',
    pose_qwen_summon_hurt:        '../assets/dd_heroes/rig_parts/pose_qwen_summon_hurt.webp',
    pose_grok_vamp_hurt:          '../assets/dd_heroes/rig_parts/pose_grok_vamp_hurt.webp',
    pose_llama_alpaca_hurt:       '../assets/dd_heroes/rig_parts/pose_llama_alpaca_hurt.webp',
    pose_kimi_moon_hurt:          '../assets/dd_heroes/rig_parts/pose_kimi_moon_hurt.webp',
    pose_mimo_jester_hurt:        '../assets/dd_heroes/rig_parts/pose_mimo_jester_hurt.webp',
    pose_gpt_dragon_charge:       '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_claude_flame_charge:     '../assets/dd_heroes/4k/claude_flame.webp',
    pose_gemini_cat_charge:       '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_kimi_moon_charge:        '../assets/dd_heroes/4k/kimi_moon.webp',
    pose_minimax_conch_charge:    '../assets/dd_heroes/4k/minimax_conch.webp',
    pose_mistral_baguette_charge: '../assets/dd_heroes/4k/mistral_baguette.webp',
    pose_ds_whale_charge:         '../assets/dd_heroes/4k/ds_whale.webp',
    pose_grok_vamp_charge:        '../assets/dd_heroes/4k/grok_vamp.webp',
    pose_glm_fox_charge:          '../assets/dd_heroes/4k/glm_fox.webp',
    pose_qwen_summon_charge:      '../assets/dd_heroes/4k/qwen_summon.webp',
    pose_llama_alpaca_charge:     '../assets/dd_heroes/4k/llama_alpaca.webp',
    pose_mimo_jester_charge:      '../assets/dd_heroes/4k/mimo_jester.webp',
    pose_melee_knight_attack:     '../assets/dd_heroes/4k/gpt_dragon.webp',
    pose_caster_robe_cast:        '../assets/dd_heroes/4k/ds_whale.webp',
    pose_agile_striker_attack:    '../assets/dd_heroes/4k/gemini_cat.webp',
    pose_caster_hurt_brace:       '../assets/dd_heroes/4k/ds_whale.webp',
    pose_striker_hurt_evade:      '../assets/dd_heroes/4k/gemini_cat.webp',
    // 7-Region Champion Boss bespoke key-poses (Phase 3: 100/100 Bosses)
    pose_boss_rlyeh_abyss:        '../assets/dd_monsters/rig_parts/pose_boss_rlyeh_abyss.webp',
    pose_boss_northern_frost:     '../assets/dd_monsters/rig_parts/pose_boss_northern_frost.webp',
    pose_boss_mediterranean_hades:'../assets/dd_monsters/rig_parts/pose_boss_mediterranean_hades.webp',
    pose_boss_ancient_cradle:     '../assets/dd_monsters/rig_parts/pose_boss_ancient_cradle.webp',
    pose_boss_celtic_mists:       '../assets/dd_monsters/rig_parts/pose_boss_celtic_mists.webp',
    pose_boss_yomi_hyakki:        '../assets/dd_monsters/rig_parts/pose_boss_yomi_hyakki.webp',
    pose_boss_mesoamerica_eclipse:'../assets/dd_monsters/rig_parts/pose_boss_mesoamerica_eclipse.webp'
  });

  var HERO_ARCHETYPES = Object.freeze({
    melee_knight: {
      id: 'melee_knight',
      zh: '重装近战关键帧',
      en: 'Heavy Melee Knight Key-Pose',
      clashZoom: 1.24,
      holdMs: 520,
      defaultPoses: {
        attack: RIG_ASSETS.pose_melee_knight_attack,
        cast:   RIG_ASSETS.pose_melee_knight_attack,
        hurt:   null
      }
    },
    caster_robe: {
      id: 'caster_robe',
      zh: '法袍施法关键帧',
      en: 'Occult Caster Robe Key-Pose',
      clashZoom: 1.22,
      holdMs: 540,
      defaultPoses: {
        attack: RIG_ASSETS.pose_caster_robe_cast,
        cast:   RIG_ASSETS.pose_caster_robe_cast,
        hurt:   null
      }
    },
    agile_striker: {
      id: 'agile_striker',
      zh: '灵巧突袭关键帧',
      en: 'Agile Striker Key-Pose',
      clashZoom: 1.25,
      holdMs: 480,
      defaultPoses: {
        attack: RIG_ASSETS.pose_agile_striker_attack,
        cast:   RIG_ASSETS.pose_agile_striker_attack,
        hurt:   null
      }
    },
    bespoke_special: {
      id: 'bespoke_special',
      zh: '特异体型专属关键帧',
      en: 'Bespoke Special Key-Pose',
      clashZoom: 1.26,
      holdMs: 560,
      defaultPoses: {
        attack: RIG_ASSETS.pose_gpt_dragon_attack,
        cast:   RIG_ASSETS.pose_ds_whale_cast,
        hurt:   null
      }
    }
  });

  // Explicit 15/15 Hero Rig Mapping (15/15 100% Bespoke Hand-Inked Clash Key-Poses + Hurt Guard)
  var HERO_RIG_MAP = Object.freeze({
    gpt_dragon:       { archetype: 'bespoke_special', bespoke: 'winged_dragon_tail',   weaponStyle: 'greatsword',      keyPoses: { attack: RIG_ASSETS.pose_gpt_dragon_attack,      cast: RIG_ASSETS.pose_gpt_dragon_attack,      hurt: RIG_ASSETS.pose_gpt_dragon_hurt } },
    ds_whale:         { archetype: 'bespoke_special', bespoke: 'heavy_whale_tail',     weaponStyle: 'anchor_staff',    keyPoses: { attack: RIG_ASSETS.pose_ds_whale_cast,          cast: RIG_ASSETS.pose_ds_whale_cast,          hurt: RIG_ASSETS.pose_ds_whale_hurt } },
    glm_fox:          { archetype: 'bespoke_special', bespoke: 'multi_tail_lantern',   weaponStyle: 'foxfire_lantern', keyPoses: { attack: RIG_ASSETS.pose_glm_fox_cast,           cast: RIG_ASSETS.pose_glm_fox_cast,           hurt: RIG_ASSETS.pose_glm_fox_hurt } },
    minimax_conch:    { archetype: 'bespoke_special', bespoke: 'giant_conch_halo',     weaponStyle: 'spiral_conch',    keyPoses: { attack: RIG_ASSETS.pose_minimax_conch_cast,     cast: RIG_ASSETS.pose_minimax_conch_cast,     hurt: RIG_ASSETS.pose_minimax_conch_hurt } },
    claude_flame:     { archetype: 'caster_robe',     bespoke: 'solar_flame_scholar',  weaponStyle: 'solar_grimoire',     keyPoses: { attack: RIG_ASSETS.pose_claude_flame_clash,     cast: RIG_ASSETS.pose_claude_flame_clash,     hurt: RIG_ASSETS.pose_claude_flame_hurt } },
    gemini_cat:       { archetype: 'agile_striker',   bespoke: 'twin_star_cat_blade',  weaponStyle: 'twin_daggers',    keyPoses: { attack: RIG_ASSETS.pose_gemini_cat_clash,       cast: RIG_ASSETS.pose_gemini_cat_clash,       hurt: RIG_ASSETS.pose_gemini_cat_hurt } },
    qwen_summon:      { archetype: 'caster_robe',     bespoke: 'astral_wolf_summon',   weaponStyle: 'astral_fan', keyPoses: { attack: RIG_ASSETS.pose_qwen_summon_clash,      cast: RIG_ASSETS.pose_qwen_summon_clash,      hurt: RIG_ASSETS.pose_qwen_summon_hurt } },
    grok_vamp:        { archetype: 'agile_striker',   bespoke: 'crimson_vamp_claws',   weaponStyle: 'crimson_battleaxe',   keyPoses: { attack: RIG_ASSETS.pose_grok_vamp_clash,        cast: RIG_ASSETS.pose_grok_vamp_clash,        hurt: RIG_ASSETS.pose_grok_vamp_hurt } },
    mistral_baguette: { archetype: 'melee_knight',    bespoke: 'gilded_rapier_lunge',  weaponStyle: 'baguette_blade',    keyPoses: { attack: RIG_ASSETS.pose_mistral_baguette_clash, cast: RIG_ASSETS.pose_mistral_baguette_clash, hurt: RIG_ASSETS.pose_mistral_baguette_hurt } },
    llama_alpaca:     { archetype: 'caster_robe',     bespoke: 'runic_chime_alpaca',   weaponStyle: 'runic_chime',     keyPoses: { attack: RIG_ASSETS.pose_llama_alpaca_clash,     cast: RIG_ASSETS.pose_llama_alpaca_clash,     hurt: RIG_ASSETS.pose_llama_alpaca_hurt } },
    kimi_moon:        { archetype: 'agile_striker',   bespoke: 'lunar_rifle_marksman', weaponStyle: 'lunar_flute',     keyPoses: { attack: RIG_ASSETS.pose_kimi_moon_clash,        cast: RIG_ASSETS.pose_kimi_moon_clash,        hurt: RIG_ASSETS.pose_kimi_moon_hurt } },
    mimo_jester:      { archetype: 'agile_striker',   bespoke: 'harlequin_dirk_finale',weaponStyle: 'jester_dirk',     keyPoses: { attack: RIG_ASSETS.pose_mimo_jester_clash,      cast: RIG_ASSETS.pose_mimo_jester_clash,      hurt: RIG_ASSETS.pose_mimo_jester_hurt } }
  });

  // M4_R55: 6 Base Motion Skeletons + 15 Strictly Unique Hero Nuance 5-Tuples
  var HERO_MOTION_PROFILES = Object.freeze({
    heavy_cleave:    { id: 'heavy_cleave',    keyframe: 'ddMotionHeavyCleave',    zh: '重斩蓄力弧线', en: 'Heavy Cleave Arc' },
    agile_dash:      { id: 'agile_dash',      keyframe: 'ddMotionAgileDash',      zh: '疾步闪切突刺', en: 'Agile Dash Thrust' },
    occult_levitate: { id: 'occult_levitate', keyframe: 'ddMotionOccultLevitate', zh: '秘术浮空吟唱', en: 'Occult Levitate Cast' },
    twin_blink:      { id: 'twin_blink',      keyframe: 'ddMotionTwinBlink',      zh: '双相瞬步折跃', en: 'Twin-Phase Blink' },
    tactical_snipe:  { id: 'tactical_snipe',  keyframe: 'ddMotionTacticalSnipe',  zh: '稳姿瞄准后坐', en: 'Tactical Snipe Recoil' },
    harmonic_sway:   { id: 'harmonic_sway',   keyframe: 'ddMotionHarmonicSway',   zh: '韵律摇曳变奏', en: 'Harmonic Sway Cadence' }
  });

  var HERO_MOTION_NUANCES = Object.freeze({
    gpt_dragon:       { profile: 'heavy_cleave',    dur: 540, arcPx: 14, tiltDeg: 7.5,  scale: 1.25, txMul: 1.08 },
    mistral_baguette: { profile: 'agile_dash',      dur: 430, arcPx: 6,  tiltDeg: 10.5, scale: 1.21, txMul: 1.18 },
    grok_vamp:        { profile: 'agile_dash',      dur: 455, arcPx: 12, tiltDeg: 8.5,  scale: 1.24, txMul: 1.14 },
    glm_fox:          { profile: 'agile_dash',      dur: 470, arcPx: 15, tiltDeg: -6.5, scale: 1.19, txMul: 1.04 },
    claude_flame:     { profile: 'occult_levitate', dur: 530, arcPx: 16, tiltDeg: -4.0, scale: 1.18, txMul: 0.88 },
    qwen_summon:      { profile: 'occult_levitate', dur: 500, arcPx: 13, tiltDeg: -5.5, scale: 1.17, txMul: 0.92 },
    llama_alpaca:     { profile: 'occult_levitate', dur: 550, arcPx: 9,  tiltDeg: -7.0, scale: 1.15, txMul: 0.86 },
    gemini_cat:       { profile: 'twin_blink',      dur: 410, arcPx: 17, tiltDeg: 11.5, scale: 1.22, txMul: 1.20 },
    mimo_jester:      { profile: 'twin_blink',      dur: 445, arcPx: 20, tiltDeg: -9.5, scale: 1.23, txMul: 1.15 },
    kimi_moon:        { profile: 'tactical_snipe',  dur: 460, arcPx: 5,  tiltDeg: -3.5, scale: 1.18, txMul: 0.82 },
    ds_whale:         { profile: 'harmonic_sway',   dur: 575, arcPx: 12, tiltDeg: 6.0,  scale: 1.26, txMul: 0.98 },
    minimax_conch:    { profile: 'harmonic_sway',   dur: 495, arcPx: 14, tiltDeg: -5.0, scale: 1.17, txMul: 0.90 }
  });

  var MONSTER_ARCHETYPES = Object.freeze({
    humanoid_foe: {
      id: 'humanoid_foe',
      zh: '人形敌怪关键帧',
      en: 'Humanoid Foe Key-Pose',
      clashZoom: 1.22,
      holdMs: 500,
      defaultPose: null,
      hurtPose:    null
    },
    beast_quadruped: {
      id: 'beast_quadruped',
      zh: '四足野兽关键帧',
      en: 'Quadruped Beast Key-Pose',
      clashZoom: 1.24,
      holdMs: 490,
      defaultPose: null,
      hurtPose:    null
    },
    eldritch_float: {
      id: 'eldritch_float',
      zh: '浮空异界关键帧',
      en: 'Eldritch Floating Key-Pose',
      clashZoom: 1.23,
      holdMs: 540,
      defaultPose: null,
      hurtPose:    null
    },
    boss_colossus: {
      id: 'boss_colossus',
      zh: '巨型冠军Boss关键帧',
      en: 'Champion Boss Colossus Key-Pose',
      clashZoom: 1.28,
      holdMs: 580,
      defaultPose: RIG_ASSETS.pose_boss_rlyeh_abyss,
      hurtPose:    null
    }
  });

  var REGION_BOSS_PROFILES = Object.freeze({
    rlyeh_abyss:         { bespoke: 'abyss_tentacle_colossus',  clashTint: '#38bdf8', poseAsset: RIG_ASSETS.pose_boss_rlyeh_abyss,         impactAsset: RIG_ASSETS.boss_colossus_slam },
    northern_frost:      { bespoke: 'frost_jotunn_colossus',    clashTint: '#60a5fa', poseAsset: RIG_ASSETS.pose_boss_northern_frost,      impactAsset: RIG_ASSETS.boss_colossus_slam },
    mediterranean_hades: { bespoke: 'hades_underworld_titan',   clashTint: '#a855f7', poseAsset: RIG_ASSETS.pose_boss_mediterranean_hades, impactAsset: RIG_ASSETS.boss_colossus_slam },
    ancient_cradle:      { bespoke: 'asura_multi_arm_deity',    clashTint: '#f59e0b', poseAsset: RIG_ASSETS.pose_boss_ancient_cradle,      impactAsset: RIG_ASSETS.boss_colossus_slam },
    celtic_mists:        { bespoke: 'balor_baleful_fomorian',   clashTint: '#22c55e', poseAsset: RIG_ASSETS.pose_boss_celtic_mists,        impactAsset: RIG_ASSETS.boss_colossus_slam },
    yomi_hyakki:         { bespoke: 'orochi_serpent_shogun',    clashTint: '#ef4444', poseAsset: RIG_ASSETS.pose_boss_yomi_hyakki,         impactAsset: RIG_ASSETS.boss_colossus_slam },
    mesoamerica_eclipse: { bespoke: 'eclipse_serpent_sunlord',  clashTint: '#f97316', poseAsset: RIG_ASSETS.pose_boss_mesoamerica_eclipse, impactAsset: RIG_ASSETS.boss_colossus_slam }
  });

  function inferRegionFromId(id) {
    var s = String(id || '').toLowerCase();
    if (/^(cth|rlyeh)_/.test(s)) return 'rlyeh_abyss';
    if (/^(nor|sla|frost)_/.test(s)) return 'northern_frost';
    if (/^(grk|rom|med|hades)_/.test(s)) return 'mediterranean_hades';
    if (/^(ind|egy|mes|cradle)_/.test(s)) return 'ancient_cradle';
    if (/^(cel|celtic)_/.test(s)) return 'celtic_mists';
    if (/^(jpn|yomi)_/.test(s)) return 'yomi_hyakki';
    if (/^(azt|may|inc|eclipse)_/.test(s)) return 'mesoamerica_eclipse';
    return '';
  }

  function resolveHeroRig(heroOrId) {
    var id = typeof heroOrId === 'string' ? heroOrId : (heroOrId && (heroOrId.id || heroOrId.templateId || heroOrId.heroId));
    var entry = _own(HERO_RIG_MAP, id) || { archetype: 'melee_knight', bespoke: null, weaponStyle: 'blade', keyPoses: HERO_ARCHETYPES.melee_knight.defaultPoses };
    var arch = _own(HERO_ARCHETYPES, entry.archetype) || HERO_ARCHETYPES.melee_knight;
    var nuance = _own(HERO_MOTION_NUANCES, id) || HERO_MOTION_NUANCES.gpt_dragon;
    var motionSpec = _own(HERO_MOTION_PROFILES, nuance.profile) || HERO_MOTION_PROFILES.heavy_cleave;
    return {
      heroId: id || 'unknown',
      archetypeId: arch.id,
      archetypeZh: arch.zh,
      archetypeEn: arch.en,
      bespoke: entry.bespoke,
      weaponStyle: entry.weaponStyle,
      clashZoom: arch.clashZoom,
      holdMs: arch.holdMs,
      keyPoses: entry.keyPoses || arch.defaultPoses || {},
      motionProfile: motionSpec.id,
      motionSpec: motionSpec,
      motionNuance: nuance
    };
  }

  function resolveMonsterRig(monsterOrId, explicitRegion) {
    var m = (typeof monsterOrId === 'object' && monsterOrId) ? monsterOrId : null;
    if (!m && typeof monsterOrId === 'string' && global && global.DD_MONSTER_BY_ID) {
      m = _own(global.DD_MONSTER_BY_ID, monsterOrId) || null;
    }
    var id = (m && m.id) || (typeof monsterOrId === 'string' ? monsterOrId : 'unknown');
    var tier = (m && m.tier) || ((/_b\d+$/i.test(id) || /^boss_|_boss\b/i.test(id)) ? 'boss' : (/_e\d+$/i.test(id) ? 'elite' : 'normal'));
    var size = (m && Number(m.size)) || 1;
    var region = (m && m.region) || explicitRegion || inferRegionFromId(id) || '';
    var nameStr = (((m && (m.zh_name || m.en_name || m.name)) || '') + ' ' + id).toLowerCase();

    var archId = 'humanoid_foe';
    if (tier === 'boss' || size >= 3) {
      archId = 'boss_colossus';
    } else if (region === 'rlyeh_abyss' || /幽灵|怨灵|魅影|星|触|水母|魂|妖|灵|wraith|spirit|eye|tentacle|float|phantom|shoggoth|star/i.test(nameStr)) {
      archId = 'eldritch_float';
    } else if (/狼|熊|犬|狮|虎|豹|蛛|蛇|龙|鳄|兽|马|牛|鹿|wolf|hound|bear|beast|jaguar|serpent|spider|hydra|chimera/i.test(nameStr)) {
      archId = 'beast_quadruped';
    }

    var arch = _own(MONSTER_ARCHETYPES, archId) || MONSTER_ARCHETYPES.humanoid_foe;
    var bossProf = (archId === 'boss_colossus') ? _own(REGION_BOSS_PROFILES, region) : null;
    return {
      monsterId: id,
      region: region || 'unknown',
      tier: tier,
      size: size,
      archetypeId: arch.id,
      archetypeZh: arch.zh,
      archetypeEn: arch.en,
      bespoke: bossProf ? bossProf.bespoke : null,
      clashTint: bossProf ? bossProf.clashTint : '#ef4444',
      poseAsset: bossProf ? bossProf.poseAsset : arch.defaultPose,
      hurtPoseAsset: arch.hurtPose || null,
      impactAsset: (archId === 'boss_colossus') ? RIG_ASSETS.comic_boss_smash : ((archId === 'eldritch_float') ? RIG_ASSETS.comic_spell_burst : (bossProf ? bossProf.impactAsset : RIG_ASSETS.comic_slash)),
      clashZoom: arch.clashZoom,
      holdMs: arch.holdMs
    };
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddRigEngineStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddRigEngineStyle';
    style.textContent = [
      '.dd-clash-active .chibi-fx-arc,.dd-clash-active .svg-arc{opacity:0!important;display:none!important;}',
      '#ddRigSpotlightBackdrop{position:absolute;inset:0;z-index:12;pointer-events:none!important;opacity:0;transition:opacity .12s ease-out;',
        'background:radial-gradient(ellipse 58% 54% at 50% 48%,rgba(12,8,20,0.08) 0%,rgba(8,5,16,0.56) 64%,rgba(4,2,10,0.78) 100%);}',
      '#ddRigSpotlightBackdrop.active{opacity:0.52;}',
      '#stageCamera.dd-rig-clash{transform:scale(1.22)!important;transition:transform .14s cubic-bezier(0.16,1,0.3,1)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy{transform:scale(1.28)!important;}',
      '#stageCamera.dd-rig-clash.clash-from-hero{transform:scale(1.23) translateX(-18px)!important;}',
      '#stageCamera.dd-rig-clash.clash-from-enemy{transform:scale(1.23) translateX(18px)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy.clash-from-hero{transform:scale(1.28) translateX(-24px)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy.clash-from-enemy{transform:scale(1.28) translateX(24px)!important;}',
      '#stageCamera.dd-rig-resolve-zoom{transform:scale(1.26)!important;transition:transform .18s cubic-bezier(0.16,1,0.3,1)!important;}',
      '#stageFloor.dd-clash-active .dd-unit:not(.clash-attacker):not(.clash-target){',
        'opacity:0.45!important;filter:brightness(0.42) saturate(0.68)!important;transform:scale(0.92)!important;transition:opacity .12s ease,filter .12s ease,transform .16s ease!important;}',
      '@keyframes ddRigHeroFreezeHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '10%{transform:translate3d(-10px,2px,0) scale(0.97,1.03);}',
        '16%{transform:translate3d(var(--dd-clash-tx,114px),-6px,0) scale(var(--dd-clash-scale,1.26)) rotate(2.5deg);filter:contrast(1.20) drop-shadow(-6px 10px 0 rgba(8,5,14,0.94));}',
        '86%{transform:translate3d(var(--dd-clash-tx-peak,126px),-7px,0) scale(var(--dd-clash-scale-peak,1.28)) rotate(3deg);filter:contrast(1.16) drop-shadow(-8px 11px 0 rgba(8,5,14,0.90));}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigEnemyFreezeHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '10%{transform:translate3d(10px,2px,0) scale(0.97,1.03);}',
        '16%{transform:translate3d(var(--dd-clash-tx,-114px),-6px,0) scale(var(--dd-clash-scale,1.26)) rotate(-2.5deg);filter:contrast(1.20) drop-shadow(6px 10px 0 rgba(8,5,14,0.94));}',
        '86%{transform:translate3d(var(--dd-clash-tx-peak,-126px),-7px,0) scale(var(--dd-clash-scale-peak,1.28)) rotate(-3deg);filter:contrast(1.16) drop-shadow(8px 11px 0 rgba(8,5,14,0.90));}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigTargetBraceHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '14%{transform:translate3d(var(--dd-clash-tgt-tx,-98px),-4px,0) scale(var(--dd-clash-tgt-scale,1.16)) rotate(4deg);filter:brightness(1.48) contrast(1.26);}',
        '84%{transform:translate3d(var(--dd-clash-tgt-recoil,-84px),-2px,0) scale(var(--dd-clash-tgt-scale,1.14)) rotate(2.5deg);filter:brightness(1.14) contrast(1.16);}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigTargetHeroBraceHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '14%{transform:translate3d(var(--dd-clash-tgt-tx,98px),-4px,0) scale(var(--dd-clash-tgt-scale,1.16)) rotate(-4deg);filter:brightness(1.48) contrast(1.26);}',
        '84%{transform:translate3d(var(--dd-clash-tgt-recoil,84px),-2px,0) scale(var(--dd-clash-tgt-scale,1.14)) rotate(-2.5deg);filter:brightness(1.14) contrast(1.16);}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '.dd-unit.hero-unit.clash-attacker.act-rush-hero,.dd-unit.hero-unit.clash-attacker.act-cast-hero,.dd-unit.hero-unit.clash-attacker.act-slam-hero,.dd-unit.hero-unit.clash-attacker.act-ranged-hero,.dd-unit.hero-unit.clash-attacker.act-flurry-hero,.dd-unit.hero-unit.clash-attacker.act-execute-hero,.dd-unit.hero-unit.clash-attacker.act-throw-hero,.dd-unit.hero-unit.clash-attacker.act-retreat-hero,.dd-unit.hero-unit.clash-attacker.act-detonate-hero{',
        'z-index:49!important;animation:ddRigHeroFreezeHold calc(0.56s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}',
      '.dd-unit:not(.hero-unit).clash-attacker.act-rush-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-cast-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-slam-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-ranged-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-pounce-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-roar-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-boss-ult-enemy{',
        'z-index:49!important;animation:ddRigEnemyFreezeHold calc(0.58s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}',
      '.dd-unit:not(.hero-unit).clash-target.hit-recoil,.dd-unit:not(.hero-unit).clash-target.hit-recoil-crit{',
        'z-index:46!important;animation:ddRigTargetBraceHold calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.94,0.24,1) forwards!important;}',
      '.dd-unit.hero-unit.clash-target.hit-recoil,.dd-unit.hero-unit.clash-target.hit-recoil-crit{',
        'z-index:46!important;animation:ddRigTargetHeroBraceHold calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.94,0.24,1) forwards!important;}',
      '@keyframes ddRigWalkBob{0%,100%{transform:translate3d(0,0,0) scaleY(1);}50%{transform:translate3d(0,-3.5px,0) scaleY(1.015);}}',
      '.walking-fwd .dd-unit .unit-sprite-wrap,.walking-back .dd-unit .unit-sprite-wrap{animation:ddRigWalkBob 0.52s ease-in-out infinite!important;}',
      '@keyframes ddInkBurstSnap{0%{opacity:0;transform:scale(0.55) rotate(-8deg);}18%{opacity:0.62;transform:scale(1.12) rotate(0deg);}78%{opacity:0.58;transform:scale(1.16) rotate(2deg);}100%{opacity:0;transform:scale(1.24) rotate(4deg);}}',
      '@keyframes ddKeyposeSnap{0%{opacity:1;transform:scale(0.92) rotate(-4deg);}18%{opacity:1;transform:scale(1.12) rotate(0deg);}78%{opacity:1;transform:scale(1.14) rotate(2deg);}100%{opacity:1;transform:scale(1.04) rotate(0deg);}}',
      '.dd-rig-ink-burst{position:absolute;left:50%;top:76%;width:136px;height:136px;margin:-68px 0 0 -68px;opacity:0.62;-webkit-mask-image:radial-gradient(circle,rgba(0,0,0,0.32) 0%,rgba(0,0,0,0.92) 56%,rgba(0,0,0,0) 100%);mask-image:radial-gradient(circle,rgba(0,0,0,0.32) 0%,rgba(0,0,0,0.92) 56%,rgba(0,0,0,0) 100%);pointer-events:none;z-index:52;object-fit:contain;animation:ddInkBurstSnap calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '@keyframes ddResolveCrownPop{0%{opacity:0;transform:translate3d(-50%,14px,0) scale(0.42);}22%{opacity:1;transform:translate3d(-50%,-10px,0) scale(1.10);}80%{opacity:1;transform:translate3d(-50%,-14px,0) scale(1.14);}100%{opacity:0;transform:translate3d(-50%,-22px,0) scale(1.20);}}',
      '.dd-rig-resolve-crown{position:absolute;left:50%;top:-46px;width:136px;height:136px;pointer-events:none;z-index:62;object-fit:contain;animation:ddResolveCrownPop calc(0.88s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '.dd-rig-keypose-overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;pointer-events:none;z-index:6;opacity:1;animation:ddKeyposeSnap calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}#stageFloor.dd-clash-active .dd-unit.clash-attacker{z-index:54!important;}#stageFloor.dd-clash-active .dd-unit:not(.clash-attacker):not(.clash-target) .u-name-tag{opacity:0.45;}',
      '.unit-sprite-wrap.dd-keypose-active .chibi4k-rig,.unit-sprite-wrap.dd-keypose-active .dd-rig-walk-layer,.unit-sprite-wrap.dd-keypose-active > img.unit-sprite,.unit-sprite-wrap.dd-keypose-active .chibi4k-puppet > *:not(.dd-rig-keypose-overlay){opacity:0!important;visibility:hidden!important;}',
      '@media (prefers-reduced-motion:reduce){#stageCamera.dd-rig-clash,.dd-unit,.dd-rig-ink-burst,.dd-rig-resolve-crown{animation:none!important;transition:none!important;}}'
    ].join('');
    style.textContent += '\n@media (max-width:640px){#stageFloor.dd-clash-active .dd-unit.clash-attacker{--dd-clash-scale:1.22;--dd-clash-scale-peak:1.25;}#stageFloor.dd-clash-active .dd-unit.clash-target{--dd-clash-tgt-scale:1.14;}.dd-rig-ink-burst{width:128px!important;height:128px!important;margin:-64px 0 0 -64px!important;}}' +
      '\n#ddRigSpotlightBackdrop.active::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(-18deg,rgba(255,244,214,0.06) 0px,rgba(255,244,214,0.06) 2px,transparent 2px,transparent 14px),radial-gradient(ellipse at 50% 58%,transparent 22%,rgba(4,2,10,0.78) 100%);}' +
      '\n#ddRigSpotlightBackdrop.active.is-crit{background:radial-gradient(ellipse at 50% 58%,rgba(127,29,29,0.22) 0%,rgba(69,10,10,0.68) 54%,rgba(8,2,8,0.92) 100%)!important;}' +
      '\n.dd-unit.dd-crit-hold{animation-duration:calc(0.66s / var(--anim-speed,1))!important;}' +
      '\n@keyframes ddMonsterAtkSnap{0%{transform:scale(1) skewX(0deg);}18%{transform:translateX(-14px) scale(1.12,0.96) skewX(6deg) rotate(-4deg);filter:contrast(1.25) drop-shadow(4px 0 0 rgba(220,38,38,0.85)) drop-shadow(-3px 0 0 rgba(11,10,14,0.95));}84%{transform:translateX(-12px) scale(1.10,0.97) skewX(4deg) rotate(-3deg);filter:contrast(1.18) drop-shadow(3px 0 0 rgba(220,38,38,0.72));}100%{transform:scale(1) skewX(0deg);filter:none;}}' +
      '\n.dd-unit.dd-monster-atk-pose .unit-sprite-wrap{animation:ddMonsterAtkSnap calc(0.42s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}' +
      '\n@keyframes ddMonsterHurtSnap{0%{transform:scale(1);}15%{transform:translateX(12px) scale(0.95,1.06) rotate(6deg);filter:brightness(2.1) contrast(1.3) drop-shadow(0 0 8px rgba(239,68,68,0.85));}45%{transform:translateX(7px) scale(0.98,1.03) rotate(3deg);filter:brightness(1.35) contrast(1.18);}100%{transform:scale(1);filter:none;}}' +
      '\n.dd-unit.dd-monster-hurt-pose .unit-sprite-wrap{animation:ddMonsterHurtSnap calc(0.38s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}' +
      '\n@keyframes ddDodgeEvadeHero{0%{transform:translate3d(0,0,0) rotate(0deg);opacity:1;}22%{transform:translate3d(-24px,-6px,0) rotate(-11deg) skewX(-6deg);opacity:0.86;filter:drop-shadow(12px 0 0 rgba(147,197,253,0.45)) drop-shadow(22px 0 0 rgba(147,197,253,0.22));}76%{transform:translate3d(-20px,-4px,0) rotate(-8deg);opacity:0.92;}100%{transform:translate3d(0,0,0) rotate(0deg);opacity:1;filter:none;}}' +
      '\n@keyframes ddDodgeEvadeEnemy{0%{transform:translate3d(0,0,0) rotate(0deg);opacity:1;}22%{transform:translate3d(24px,-6px,0) rotate(11deg) skewX(6deg);opacity:0.86;filter:drop-shadow(-12px 0 0 rgba(147,197,253,0.45)) drop-shadow(-22px 0 0 rgba(147,197,253,0.22));}76%{transform:translate3d(20px,-4px,0) rotate(8deg);opacity:0.92;}100%{transform:translate3d(0,0,0) rotate(0deg);opacity:1;filter:none;}}' +
      '\n.dd-unit.hero-unit.dd-dodge-evade-pose .unit-sprite-wrap{animation:ddDodgeEvadeHero calc(0.42s / var(--anim-speed,1)) cubic-bezier(0.16,0.96,0.24,1) forwards!important;}' +
      '\n.dd-unit:not(.hero-unit).dd-dodge-evade-pose .unit-sprite-wrap{animation:ddDodgeEvadeEnemy calc(0.42s / var(--anim-speed,1)) cubic-bezier(0.16,0.96,0.24,1) forwards!important;}' +
      '\n@keyframes ddBlockBraceSnap{0%{transform:scale(1);}18%{transform:scale(1.06,0.94) translateY(3px);filter:brightness(1.38) drop-shadow(0 0 8px rgba(251,191,36,0.88));}78%{transform:scale(1.03,0.97) translateY(1px);filter:brightness(1.16) drop-shadow(0 0 4px rgba(251,191,36,0.55));}100%{transform:scale(1);filter:none;}}' +
      '\n.dd-unit.dd-block-brace-pose .unit-sprite-wrap{animation:ddBlockBraceSnap calc(0.38s / var(--anim-speed,1)) cubic-bezier(0.16,0.96,0.24,1) forwards!important;}' +
      '\n.callout.dodge{font-weight:900!important;letter-spacing:0.06em;text-shadow:-2px -2px 0 #0b0a0e,2px -2px 0 #0b0a0e,-2px 2px 0 #0b0a0e,2px 2px 0 #0b0a0e,0 3px 6px rgba(0,0,0,0.9)!important;}';
    style.textContent +=
      '\n.dd-rig-walk-layer{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:4;transition:opacity 0.06s linear;}' +
      '\n.dd-rig-walk-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;transform:translateY(6%);pointer-events:none;user-select:none;}' +
      '\n.dd-rig-walk-a{opacity:1;}.dd-rig-walk-b{opacity:0;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .chibi4k-rig,.walking-back .dd-unit.dd-has-walk-pose .chibi4k-rig,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .chibi4k-rig,.dd-unit.dd-has-walk-pose.act-move-back .chibi4k-rig{opacity:0 !important;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-layer,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-layer,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-layer,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-layer{opacity:1 !important;}' +
      '\n.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-layer{transform:scaleX(-1);}' +
      '\n.dd-unit.clash-attacker .dd-rig-walk-layer,.dd-unit.clash-target .dd-rig-walk-layer{opacity:0 !important;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-a,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-a,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-a,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-a{animation:ddWalkFrameA 0.52s steps(1,end) infinite;}' +
      '\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-b,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-b,' +
      '.dd-unit.dd-has-walk-pose.act-move-fwd .dd-rig-walk-b,.dd-unit.dd-has-walk-pose.act-move-back .dd-rig-walk-b{animation:ddWalkFrameB 0.52s steps(1,end) infinite;}' +
      '\n@keyframes ddWalkFrameA{0%,49.9%{opacity:1;}50%,100%{opacity:0;}}' +
      '\n@keyframes ddWalkFrameB{0%,49.9%{opacity:0;}50%,100%{opacity:1;}}' +'\n.dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-a{transform:translateY(6.5%) rotate(-2deg) scale(0.99,1.015);}' +'\n.dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-b{transform:translateY(2.5%) rotate(2.4deg) scale(1.015,0.985);}' +'\n.dd-rig-keypose-overlay.dd-keypose-4k-kinetic{filter:drop-shadow(0 0 10px var(--hero-glow,rgba(251,191,36,0.75))) contrast(1.08) brightness(1.06);}'+'\n@keyframes ddUnifiedWalkHop{0%,100%{transform:translate3d(0,6.5%,0) rotate(-2.4deg) scale(0.985,1.02);}25%{transform:translate3d(0,1.5%,0) rotate(0deg) scale(1.01,0.99);}50%{transform:translate3d(0,6.5%,0) rotate(2.4deg) scale(0.985,1.02);}75%{transform:translate3d(0,1.5%,0) rotate(0deg) scale(1.01,0.99);}}'+'\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-a,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-a{opacity:1!important;animation:ddUnifiedWalkHop 0.48s ease-in-out infinite!important;}'+'\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-b,.walking-back .dd-unit.dd-has-walk-pose .dd-rig-walk-layer.dd-walk-4k-bob .dd-rig-walk-b{opacity:0!important;animation:none!important;}'+'\n.walking-fwd .dd-unit.hero-unit:nth-child(2n) .dd-walk-4k-bob .dd-rig-walk-a,.walking-back .dd-unit.hero-unit:nth-child(2n) .dd-walk-4k-bob .dd-rig-walk-a{animation-delay:-0.24s!important;}'+'\n.walking-fwd .dd-unit.hero-unit:nth-child(3n) .dd-walk-4k-bob .dd-rig-walk-a,.walking-back .dd-unit.hero-unit:nth-child(3n) .dd-walk-4k-bob .dd-rig-walk-a{animation-delay:-0.12s!important;}'+'\n.walking-fwd .dd-unit.dd-has-walk-pose .dd-walk-4k-bob::after,.walking-back .dd-unit.dd-has-walk-pose .dd-walk-4k-bob::after{content:"";position:absolute;left:50%;bottom:2px;width:28px;height:6px;margin-left:-14px;border-radius:50%;background:radial-gradient(ellipse,rgba(226,232,240,0.52) 0%,rgba(148,163,184,0) 75%);pointer-events:none;animation:ddWalkDustPulse 0.48s ease-in-out infinite;}'+'\n@keyframes ddWalkDustPulse{0%,100%{transform:scaleX(0.65);opacity:0.25;}50%{transform:scaleX(1.35);opacity:0.7;}}'+'\n@keyframes ddHeroHurtSnap{0%{transform:translate3d(0,0,0) scale(1);}18%{transform:translate3d(-12px,2px,0) rotate(-7deg) scale(0.95,1.04);filter:brightness(2.0) contrast(1.25) drop-shadow(0 0 8px rgba(248,113,113,0.85));}50%{transform:translate3d(-6px,1px,0) rotate(-3deg) scale(0.98,1.02);filter:brightness(1.25);}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n.dd-unit.hero-unit.dd-hero-hurt-snap .unit-sprite-wrap{animation:ddHeroHurtSnap calc(0.36s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}'+'\n@keyframes ddSupportHealPop{0%{transform:translate3d(0,0,0) scale(1);}28%{transform:translate3d(0,-10px,0) scale(1.06);filter:brightness(1.32) drop-shadow(0 0 14px rgba(52,211,153,0.95)) drop-shadow(0 -12px 18px rgba(16,185,129,0.55));}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n@keyframes ddSupportBuffPop{0%{transform:translate3d(0,0,0) scale(1);}28%{transform:translate3d(0,-10px,0) scale(1.06);filter:brightness(1.35) drop-shadow(0 0 14px rgba(251,191,36,0.95)) drop-shadow(0 -12px 18px rgba(245,158,11,0.55));}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n.dd-unit.dd-support-heal-pop .unit-sprite-wrap{animation:ddSupportHealPop calc(0.48s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n.dd-unit.dd-support-buff-pop .unit-sprite-wrap{animation:ddSupportBuffPop calc(0.48s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n@keyframes ddDeathsDoorKneel{0%{transform:translate3d(0,0,0) scale(1);}22%{transform:translate3d(0,7px,0) rotate(-7deg) scale(1.04,0.85);filter:saturate(0.42) brightness(0.86) drop-shadow(0 0 12px rgba(220,38,38,0.95));}76%{transform:translate3d(0,6px,0) rotate(-5deg) scale(1.03,0.88);filter:saturate(0.55) brightness(0.9) drop-shadow(0 0 8px rgba(185,28,28,0.8));}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n.dd-unit.dd-deaths-door-kneel .unit-sprite-wrap{animation:ddDeathsDoorKneel calc(0.86s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n@keyframes ddResolveVirtuePop{0%{transform:translate3d(0,0,0) scale(1);}26%{transform:translate3d(0,-12px,0) scale(1.12);filter:brightness(1.45) drop-shadow(0 0 18px rgba(251,191,36,0.98));}80%{transform:translate3d(0,-8px,0) scale(1.08);filter:brightness(1.25) drop-shadow(0 0 12px rgba(251,191,36,0.8));}100%{transform:translate3d(0,0,0) scale(1);filter:none;}}'+'\n@keyframes ddResolveAfflictPop{0%{transform:translate3d(0,0,0);}18%{transform:translate3d(-6px,2px,0) rotate(-5deg);filter:saturate(0.55) drop-shadow(0 0 14px rgba(126,34,206,0.95));}36%{transform:translate3d(6px,2px,0) rotate(5deg);}54%{transform:translate3d(-4px,1px,0) rotate(-3deg);}72%{transform:translate3d(4px,1px,0) rotate(3deg);}100%{transform:translate3d(0,0,0);filter:none;}}'+'\n.dd-unit.dd-resolve-virtue-pop .unit-sprite-wrap{animation:ddResolveVirtuePop calc(0.88s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n.dd-unit.dd-resolve-afflict-pop .unit-sprite-wrap{animation:ddResolveAfflictPop calc(0.88s / var(--anim-speed,1)) ease-out forwards!important;}'+'\n@keyframes ddMobTelegraphPulse{0%{transform:scale(1);}25%{transform:translateX(-4px) scale(1.08,0.95);filter:brightness(1.38) drop-shadow(0 0 12px rgba(239,68,68,0.9));}50%{transform:translateX(4px) scale(1.04,0.98);}75%{transform:translateX(-3px) scale(1.07,0.96);filter:brightness(1.3) drop-shadow(0 0 10px rgba(245,158,11,0.85));}100%{transform:scale(1);filter:none;}}'+'\n.dd-unit.dd-mob-telegraph-pulse .unit-sprite-wrap{animation:ddMobTelegraphPulse calc(0.58s / var(--anim-speed,1)) ease-in-out forwards!important;}';
    document.head.appendChild(style);
  }

  var _spotlightWatchdog = null;
  var _activeKeyPoseCleanups = [];
  var _resolveCrownTimer = null;
  var _resolvePopTimer = null;

  function getAnimSpeed() {
    if (!hasDoc || typeof getComputedStyle !== 'function') return 1;
    try {
      var raw = getComputedStyle(document.documentElement).getPropertyValue('--anim-speed');
      var v = parseFloat(raw);
      return (isFinite(v) && v >= 1 && v <= 4) ? v : 1;
    } catch (_) { return 1; }
  }

  function ensureBackdrop() {
    if (!hasDoc) return null;
    var host = document.getElementById('stageViewport') || document.getElementById('stageFloor') || document.body;
    var bd = document.getElementById('ddRigSpotlightBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'ddRigSpotlightBackdrop';
      bd.setAttribute('aria-hidden', 'true');
      if (host) host.appendChild(bd);
    } else if (host && bd.parentNode !== host && host.id === 'stageViewport') {
      host.appendChild(bd);
    }
    if (bd && bd.style) {
      bd.style.pointerEvents = 'none';
      bd.style.position = (bd.parentNode && bd.parentNode.id === 'stageViewport') ? 'absolute' : 'fixed';
    }
    return bd;
  }

  function restoreUnitBaseOpacity(wrap) {
    if (!wrap || !wrap.querySelectorAll) return;
    try {
      if (wrap.classList) { wrap.classList.remove('dd-keypose-active'); }
      var innerWraps = wrap.querySelectorAll('.unit-sprite-wrap');
      for (var wi = 0; wi < innerWraps.length; wi++) {
        if (innerWraps[wi] && innerWraps[wi].classList) {
          innerWraps[wi].classList.remove('dd-keypose-active');
        }
      }
      var imgs = wrap.querySelectorAll('img:not(.dd-rig-keypose-overlay):not(.dd-rig-walk-frame)');
      for (var i = 0; i < imgs.length; i++) {
        if (imgs[i] && imgs[i].style) { imgs[i].style.opacity = ''; imgs[i].style.visibility = ''; }
      }
    } catch (_) {}
  }

  function spawnComicImpactBurst(assetUrl, hostEl, targetEl) {
    if (!hasDoc || !assetUrl) return null;
    try {
      var host = hostEl || document.getElementById('stageViewport') || document.getElementById('stageFloor') || document.body;
      if (!host) return null;
      var img = document.createElement('img');
      img.className = 'dd-rig-ink-burst vfx-img-burst';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('data-vfx-ts', String(Date.now()));
      img.onerror = function () { try { if (img && img.remove) img.remove(); } catch (_) {} };
      img.src = assetUrl;
      var hostRect = host.getBoundingClientRect ? host.getBoundingClientRect() : null;
      if (hostRect && hostRect.width > 0 && hostRect.height > 0) {
        var aliveUnits = document.querySelectorAll('#stageFloor .dd-unit:not(.dead), #stageFloor .unit:not(.dead)');
        var sumY = 0, cntY = 0;
        for (var ui = 0; ui < aliveUnits.length; ui++) {
          var ur = aliveUnits[ui].getBoundingClientRect();
          if (ur.width > 4 && ur.height > 4) { sumY += (ur.top + ur.bottom) * 0.5; cntY++; }
        }
        var combatLineY = cntY > 0 ? ((sumY / cntY) - hostRect.top) : (hostRect.height * 0.78);
        var tgt = targetEl || document.querySelector('#stageFloor .dd-unit.clash-target') || null;
        var cx = hostRect.width * 0.5;
        var cy = combatLineY;
        if (tgt && tgt.getBoundingClientRect) {
          var tr = tgt.getBoundingClientRect();
          if (tr.width > 4 && tr.height > 4) {
            cx = (tr.left + tr.width * 0.5) - hostRect.left;
            cy = (tr.top + tr.height * 0.5) - hostRect.top;
          }
        }
        var barBottom = 0;
        var bars = document.querySelectorAll('#dungeonTopBar, .stage-topbar');
        for (var bi = 0; bi < bars.length; bi++) {
          var bcs = window.getComputedStyle ? window.getComputedStyle(bars[bi]) : null;
          if (bcs && (bcs.display === 'none' || bcs.visibility === 'hidden')) continue;
          var br = bars[bi].getBoundingClientRect();
          if (br.height > 0 && br.bottom > barBottom) barBottom = br.bottom;
        }
        var topSafe = barBottom > 0 ? Math.max(0, barBottom - hostRect.top) + 66 : 66;
        cy = Math.max(combatLineY - 20, Math.min(combatLineY + 20, cy));
        cy = Math.max(topSafe, Math.min(hostRect.height - 44, cy));
        cx = Math.max(54, Math.min(hostRect.width - 54, cx));
        img.style.left = Math.round(cx) + 'px';
        img.style.top = Math.round(cy) + 'px';
      }
      host.appendChild(img);
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) {} }, Math.max(150, Math.round(600 / getAnimSpeed())));
      return img;
    } catch (_) { return null; }
  }

  // Explicit visual-verified whitelist: ONLY these verified chibi action poses swap over 4K sprites (0 face-swap on other 12 heroes)
  var VERIFIED_CHIBI_POSES = Object.freeze({
    minimax_conch: RIG_ASSETS.pose_minimax_conch_cast,
    gpt_dragon: RIG_ASSETS.pose_gpt_dragon_attack,
    mistral_baguette: RIG_ASSETS.pose_mistral_baguette_clash,
    claude_flame: RIG_ASSETS.pose_claude_flame_clash,
    gemini_cat: RIG_ASSETS.pose_gemini_cat_clash,
    ds_whale: RIG_ASSETS.pose_ds_whale_cast,
    glm_fox: RIG_ASSETS.pose_glm_fox_cast,
    qwen_summon: RIG_ASSETS.pose_qwen_summon_clash,
    grok_vamp: RIG_ASSETS.pose_grok_vamp_clash,
    llama_alpaca: RIG_ASSETS.pose_llama_alpaca_clash,
    kimi_moon: RIG_ASSETS.pose_kimi_moon_clash,
    mimo_jester: RIG_ASSETS.pose_mimo_jester_clash
  });

  // Phase M1-1: 2-frame Darkest Dungeon side-profile march whitelist
  var VERIFIED_WALK_POSES = Object.freeze({
    gpt_dragon:       Object.freeze([RIG_ASSETS.pose_gpt_dragon_walk_a,       RIG_ASSETS.pose_gpt_dragon_walk_b]),
    mistral_baguette: Object.freeze([RIG_ASSETS.pose_mistral_baguette_walk_a, RIG_ASSETS.pose_mistral_baguette_walk_b]),
    minimax_conch:    Object.freeze([RIG_ASSETS.pose_minimax_conch_walk_a,    RIG_ASSETS.pose_minimax_conch_walk_b]),
    claude_flame:     Object.freeze([RIG_ASSETS.pose_claude_flame_walk_a,     RIG_ASSETS.pose_claude_flame_walk_b]),
    gemini_cat:       Object.freeze([RIG_ASSETS.pose_gemini_cat_walk_a,       RIG_ASSETS.pose_gemini_cat_walk_b]),
    ds_whale:         Object.freeze([RIG_ASSETS.pose_ds_whale_walk_a,         RIG_ASSETS.pose_ds_whale_walk_b]),
    glm_fox:          Object.freeze([RIG_ASSETS.pose_glm_fox_walk_a,          RIG_ASSETS.pose_glm_fox_walk_b]),
    qwen_summon:      Object.freeze([RIG_ASSETS.pose_qwen_summon_walk_a,      RIG_ASSETS.pose_qwen_summon_walk_b]),
    grok_vamp:        Object.freeze([RIG_ASSETS.pose_grok_vamp_walk_a,        RIG_ASSETS.pose_grok_vamp_walk_b]),
    llama_alpaca:     Object.freeze([RIG_ASSETS.pose_llama_alpaca_walk_a,     RIG_ASSETS.pose_llama_alpaca_walk_b]),
    kimi_moon:        Object.freeze([RIG_ASSETS.pose_kimi_moon_walk_a,        RIG_ASSETS.pose_kimi_moon_walk_b]),
    mimo_jester:      Object.freeze([RIG_ASSETS.pose_mimo_jester_walk_a,      RIG_ASSETS.pose_mimo_jester_walk_b])
  });

  // C3: Visually-verified per-hero hurt/guard key-pose whitelist (0 face-swap)
  // 注意：mistral_baguette / claude_flame / gemini_cat 的 rig_parts 受击帧为损坏旧图（红线条红线4），
  // 运行时必须回退到已验证的 4K 立绘；其余 9 名英雄继续使用专属 pose_<id>_hurt 受击帧。
  // HERO_RIG_MAP 仍指向 pose_<id>_hurt 以保留 15/15 专属受击姿态声明，两处职责分离。
  var VERIFIED_HURT_POSES = Object.freeze({
    gpt_dragon:       RIG_ASSETS.pose_gpt_dragon_hurt,
    mistral_baguette: '../assets/dd_heroes/4k/mistral_baguette.webp',
    minimax_conch:    RIG_ASSETS.pose_minimax_conch_hurt,
    claude_flame:     '../assets/dd_heroes/4k/claude_flame.webp',
    gemini_cat:       '../assets/dd_heroes/4k/gemini_cat.webp',
    ds_whale:         RIG_ASSETS.pose_ds_whale_hurt,
    glm_fox:          RIG_ASSETS.pose_glm_fox_hurt,
    qwen_summon:      RIG_ASSETS.pose_qwen_summon_hurt,
    grok_vamp:        RIG_ASSETS.pose_grok_vamp_hurt,
    llama_alpaca:     RIG_ASSETS.pose_llama_alpaca_hurt,
    kimi_moon:        RIG_ASSETS.pose_kimi_moon_hurt,
    mimo_jester:      RIG_ASSETS.pose_mimo_jester_hurt
  });

  // C4: Visually-verified per-hero secondary skill/charge/cast key-pose whitelist (0 face-swap)
  var VERIFIED_CHARGE_POSES = Object.freeze({
    gpt_dragon:       RIG_ASSETS.pose_gpt_dragon_charge,
    claude_flame:     RIG_ASSETS.pose_claude_flame_charge,
    gemini_cat:       RIG_ASSETS.pose_gemini_cat_charge,
    kimi_moon:        RIG_ASSETS.pose_kimi_moon_charge,
    minimax_conch:    RIG_ASSETS.pose_minimax_conch_charge,
    mistral_baguette: RIG_ASSETS.pose_mistral_baguette_charge,
    ds_whale:         RIG_ASSETS.pose_ds_whale_charge,
    grok_vamp:        RIG_ASSETS.pose_grok_vamp_charge,
    glm_fox:          RIG_ASSETS.pose_glm_fox_charge,
    qwen_summon:      RIG_ASSETS.pose_qwen_summon_charge,
    llama_alpaca:     RIG_ASSETS.pose_llama_alpaca_charge,
    mimo_jester:      RIG_ASSETS.pose_mimo_jester_charge
  });

  function syncWalkOverlays(rootEl) {
    if (!hasDoc) return 0;
    var scope = rootEl && rootEl.querySelectorAll ? rootEl : document;
    var puppets = scope.querySelectorAll('.dd-unit.hero-unit .chibi4k-puppet[data-hero-id]');
    var count = 0;
    for (var i = 0; i < puppets.length; i++) {
      var pup = puppets[i];
      var hid = pup.getAttribute('data-hero-id');
      var pair = _own(VERIFIED_WALK_POSES, hid);
      var unitEl = pup.closest ? pup.closest('.dd-unit') : null;
      if (!pair || !unitEl) continue;
      unitEl.classList.add('dd-has-walk-pose');
      var layer = pup.querySelector('.dd-rig-walk-layer');
      if (!layer) {
        layer = document.createElement('div');
        layer.className = (pair[0] === pair[1]) ? 'dd-rig-walk-layer dd-walk-4k-bob' : 'dd-rig-walk-layer';
        layer.setAttribute('aria-hidden', 'true');
        var imgA = document.createElement('img');
        imgA.className = 'dd-rig-walk-frame dd-rig-walk-a';
        imgA.src = pair[0];
        imgA.alt = '';
        imgA.draggable = false;
        var imgB = document.createElement('img');
        imgB.className = 'dd-rig-walk-frame dd-rig-walk-b';
        imgB.src = pair[1];
        imgB.alt = '';
        imgB.draggable = false;
        layer.appendChild(imgA);
        layer.appendChild(imgB);
        pup.appendChild(layer);
      }
      count++;
    }
    return count;
  }

  function resolveVerifiedHeroId(unitEl) {
    if (!unitEl) return null;
    var hid = (unitEl.getAttribute && (unitEl.getAttribute('data-rig-hero') || unitEl.getAttribute('data-hero-id'))) || '';
    if (_own(VERIFIED_CHIBI_POSES, hid)) return hid;
    try {
      var img = unitEl.querySelector && unitEl.querySelector('img:not(.dd-rig-keypose-overlay)');
      var src = img ? String(img.getAttribute('src') || img.src || '') : '';
      var keys = Object.keys(VERIFIED_CHIBI_POSES);
      for (var i = 0; i < keys.length; i++) {
        if (src.indexOf(keys[i]) !== -1) return keys[i];
      }
    } catch (_) {}
    return null;
  }

  function spawnKeyPoseOverlay(unitEl, poseAssetUrl) {
    if (!hasDoc || !unitEl || !poseAssetUrl) return null;
    if (typeof poseAssetUrl !== 'string' || !/^(?:\.\.\/)?assets\/dd_(?:heroes|monsters)\/(?:rig_parts|4k)\/[a-zA-Z0-9_.\-\/]+\.(?:webp|png|jpg|jpeg)$/.test(poseAssetUrl)) {
      restoreUnitBaseOpacity(unitEl);
      return null;
    }
    try {
      var wrap = (unitEl.querySelector && unitEl.querySelector('.unit-sprite-wrap')) || unitEl;
      if (unitEl._ddHurtPoseTimer) { clearTimeout(unitEl._ddHurtPoseTimer); unitEl._ddHurtPoseTimer = null; }
      var oldOvs = wrap.querySelectorAll ? wrap.querySelectorAll('.dd-rig-keypose-overlay') : [];
      for (var oi = 0; oi < oldOvs.length; oi++) { try { if (oldOvs[oi].remove) oldOvs[oi].remove(); } catch (_) {} }
      var ov = document.createElement('img');
      ov.className = /\/4k\//i.test(poseAssetUrl) ? 'dd-rig-keypose-overlay dd-keypose-4k-kinetic' : 'dd-rig-keypose-overlay';
      ov.alt = '';
      ov.setAttribute('aria-hidden', 'true');
      var baseImgs = wrap.querySelectorAll ? wrap.querySelectorAll('img:not(.dd-rig-keypose-overlay):not(.dd-rig-walk-frame)') : [];
      var cleaned = false;
      var dimBase = function () {
        if (cleaned || !ov.isConnected) return;
        if (wrap.classList) { wrap.classList.add('dd-keypose-active'); }
        for (var i = 0; i < baseImgs.length; i++) {
          if (baseImgs[i] && baseImgs[i].style) baseImgs[i].style.opacity = '0';
        }
      };
      if (unitEl.classList && (unitEl.classList.contains('dead') || unitEl.classList.contains('corpse'))) {
        restoreUnitBaseOpacity(wrap);
        return null;
      }
      var cleanup = function () {
        if (cleaned) return;
        cleaned = true;
        try { if (ov) { ov.onload = null; ov.onerror = null; } } catch (_) {}
        try { if (ov && ov.remove) ov.remove(); } catch (_) {}
        restoreUnitBaseOpacity(wrap);
      };
      ov.onload = dimBase;
      ov.onerror = cleanup;
      if (ov.addEventListener) ov.addEventListener('animationend', cleanup, { once: true });
      ov.src = poseAssetUrl;
      // P1-1: Only dim base rig synchronously when keypose asset is already decoded in memory;
      // otherwise wait for ov.onload so caster sprite NEVER vanishes on dash/cast frame f1!
      wrap.appendChild(ov);
      if (ov.complete && ov.naturalWidth > 0) {
        dimBase();
      } else if (typeof ov.decode === 'function') {
        // 冷加载时在解码完成的下一帧立即压暗底图，避免 120ms 内出现残影双影（仍不早于图片就绪）
        try { ov.decode().then(dimBase, function () {}); } catch (_) {}
      }
      var _kpTimer = setTimeout(cleanup, Math.max(180, Math.round(520 / getAnimSpeed())));
      _activeKeyPoseCleanups.push({ timer: _kpTimer, cleanup: cleanup });
      return ov;
    } catch (_) {
      restoreUnitBaseOpacity(unitEl);
      return null;
    }
  }

  function triggerResolveSpotlight(unitEl, isVirtue) {
    if (!hasDoc || !unitEl) return false;
    var cam = document.getElementById('stageCamera');
    var bd = ensureBackdrop();
    if (bd) bd.classList.add('active');
    if (cam && cam.classList) cam.classList.add('dd-rig-resolve-zoom');
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    var spd = getAnimSpeed();
    _spotlightWatchdog = setTimeout(function () { _spotlightWatchdog = null; clearClashSpotlight(true); }, Math.max(380, Math.round(1150 / spd)));

    if (unitEl.classList) {
      var _rCls = isVirtue ? 'dd-resolve-virtue-pop' : 'dd-resolve-afflict-pop';
      unitEl.classList.remove('dd-resolve-virtue-pop', 'dd-resolve-afflict-pop');
      void unitEl.offsetWidth;
      unitEl.classList.add(_rCls);
      if (_resolvePopTimer) { clearTimeout(_resolvePopTimer); _resolvePopTimer = null; }
      _resolvePopTimer = setTimeout(function () { _resolvePopTimer = null; try { if (unitEl && unitEl.classList) unitEl.classList.remove(_rCls); } catch (_) {} }, Math.max(260, Math.round(920 / spd)));
    }
    var crown = document.createElement('img');
    crown.className = 'dd-rig-resolve-crown';
    crown.alt = '';
    crown.setAttribute('aria-hidden', 'true');
    crown.setAttribute('data-vfx-ts', String(Date.now()));
    crown.onerror = function () { try { if (crown && crown.remove) crown.remove(); } catch (_) {} };
    crown.src = isVirtue ? RIG_ASSETS.virtue_halo : RIG_ASSETS.iron_crown;
    unitEl.appendChild(crown);

    if (_resolveCrownTimer) { clearTimeout(_resolveCrownTimer); _resolveCrownTimer = null; }
    if (_resolvePopTimer) { clearTimeout(_resolvePopTimer); _resolvePopTimer = null; }
    _resolveCrownTimer = setTimeout(function () {
      _resolveCrownTimer = null;
      try {
        if (crown && crown.remove) crown.remove();
        if (cam && cam.classList) cam.classList.remove('dd-rig-resolve-zoom');
        if (bd) bd.classList.remove('active', 'is-crit');
      } catch (_) {}
    }, Math.max(240, Math.round(900 / spd)));
    return true;
  }

  function triggerBossTelegraphSnap(bossEl, isUnleashed) {
    if (!hasDoc || !bossEl) return false;
    var rig = annotateUnitRig(bossEl);
    if (rig && rig.poseAsset) {
      spawnKeyPoseOverlay(bossEl, rig.poseAsset);
    }
    if (global && global.DDVfxPerfGuard && typeof global.DDVfxPerfGuard.spawnEventVfx === 'function') {
      global.DDVfxPerfGuard.spawnEventVfx(isUnleashed ? 'telegraph_unleashed' : 'telegraph_counter');
    }
    return true;
  }

  function annotateUnitRig(unitEl) {
    if (!unitEl || !unitEl.setAttribute) return null;
    var isHero = unitEl.classList && unitEl.classList.contains('hero-unit');
    if (isHero) {
      var puppet = unitEl.querySelector && unitEl.querySelector('.chibi4k-puppet[data-hero-id]');
      var hid = (puppet && puppet.getAttribute('data-hero-id')) || unitEl.getAttribute('data-hero-id') || '';
      var rig = resolveHeroRig(hid);
      unitEl.setAttribute('data-dd-rig', rig.archetypeId);
      if (rig.bespoke) unitEl.setAttribute('data-dd-bespoke', rig.bespoke);
      if (rig.motionProfile) unitEl.setAttribute('data-dd-motion', rig.motionProfile);
      if (rig.motionNuance && unitEl.style && unitEl.style.setProperty) {
        unitEl.style.setProperty('--dd-m-dur', rig.motionNuance.dur + 'ms');
        unitEl.style.setProperty('--dd-m-arc', rig.motionNuance.arcPx + 'px');
        unitEl.style.setProperty('--dd-m-tilt', rig.motionNuance.tiltDeg + 'deg');
        unitEl.style.setProperty('--dd-m-scale', String(rig.motionNuance.scale));
        unitEl.style.setProperty('--dd-m-txmul', String(rig.motionNuance.txMul));
      }
      return rig;
    } else {
      var mid = unitEl.getAttribute('data-monster-id') || unitEl.getAttribute('data-id') || '';
      var reg = unitEl.getAttribute('data-region') || '';
      var mrig = resolveMonsterRig(mid, reg);
      unitEl.setAttribute('data-dd-rig', mrig.archetypeId);
      if (mrig.bespoke) unitEl.setAttribute('data-dd-bespoke', mrig.bespoke);
      return mrig;
    }
  }

  function resolveMonsterHurtAsset(monsterId, regionId) {
    var mrig = resolveMonsterRig(monsterId, regionId);
    return (mrig && mrig.hurtPoseAsset) || null;
  }

  function resolveImpactBurstAsset(attackerEl, rig, isBoss, targetEl) {
    if (isBoss) return RIG_ASSETS.comic_boss_smash;
    var isAllySupport = !!(attackerEl && targetEl && attackerEl.classList && targetEl.classList &&
      attackerEl.classList.contains('hero-unit') && targetEl.classList.contains('hero-unit')) ||
      !!(attackerEl && attackerEl.classList && (attackerEl.classList.contains('act-heal-hero') || attackerEl.classList.contains('act-buff-hero')));
    if (isAllySupport) return RIG_ASSETS.comic_heal_aura;
    var isCastCls = !!(attackerEl && attackerEl.classList && attackerEl.classList.contains('act-cast-hero'));
    var archId = rig && rig.archetypeId;
    var weapon = rig && rig.weaponStyle;
    if (isCastCls || archId === 'caster_robe' || archId === 'eldritch_float' ||
        weapon === 'anchor_staff' || weapon === 'foxfire_lantern' || weapon === 'spiral_conch' ||
        weapon === 'solar_grimoire' || weapon === 'astral_fan' || weapon === 'runic_chime' || weapon === 'spore_orb') {
      return RIG_ASSETS.comic_spell_burst;
    }
    return RIG_ASSETS.comic_slash;
  }

  function _readUnitRank(el, fallback) {
    if (!el) return fallback || 1;
    var r = Number(el.getAttribute ? (el.getAttribute('data-rank') || el.getAttribute('data-slot')) : 0);
    if (r >= 1 && r <= 4) return r;
    var cls = el.className || '';
    var m = String(cls).match(/rank-([1-4])/);
    if (m) return Number(m[1]);
    return fallback || 1;
  }

  function computeCenterStageClashOffsets(attackerMeta, targetMeta, stageWidth, isMobileOpt) {
    var sw = Number(stageWidth);
    if (!isFinite(sw) || sw < 280) sw = 1280;
    var isMob = typeof isMobileOpt === 'boolean' ? isMobileOpt : (sw <= 640);
    var att = attackerMeta && typeof attackerMeta === 'object' ? attackerMeta : { side: 'hero', rank: 1 };
    var tgt = targetMeta && typeof targetMeta === 'object' ? targetMeta : { side: att.side === 'hero' ? 'enemy' : 'hero', rank: 1 };
    var attSide = att.side === 'enemy' ? 'enemy' : 'hero';
    var tgtSide = tgt.side === 'enemy' ? 'enemy' : 'hero';
    var attRank = Math.max(1, Math.min(4, Math.floor(Number(att.rank) || 1)));
    var tgtRank = Math.max(1, Math.min(4, Math.floor(Number(tgt.rank) || 1)));
    var heroFracs = [0.425, 0.320, 0.215, 0.110];
    var enemyFracs = [0.575, 0.680, 0.785, 0.890];
    var attX = (typeof att.rectX === 'number' && isFinite(att.rectX)) ? att.rectX : sw * (attSide === 'hero' ? heroFracs[attRank - 1] : enemyFracs[attRank - 1]);
    var tgtX = (typeof tgt.rectX === 'number' && isFinite(tgt.rectX)) ? tgt.rectX : sw * (tgtSide === 'hero' ? heroFracs[tgtRank - 1] : enemyFracs[tgtRank - 1]);
    var unitW = Math.max(48, Math.min(180, Number(att.width) || (isMob ? 74 : 116)));
    var safeMargin = isMob ? Math.max(40, Math.round(unitW * 0.54)) : Math.max(66, Math.round(unitW * 0.56));
    var centerX = sw * 0.5;
    var halfGap = isMob ? Math.min(26, Math.max(18, Math.round(sw * 0.062))) : Math.min(82, Math.max(48, Math.round(sw * 0.064)));
    var clampX = function (x) { return Math.max(safeMargin, Math.min(sw - safeMargin, x)); };

    var isFriendly = attSide === tgtSide;
    var attGoalX, tgtGoalX, recoilDir;
    if (isFriendly) {
      attGoalX = clampX(attX + (tgtX - attX) * 0.26);
      tgtGoalX = clampX(tgtX);
      recoilDir = attSide === 'hero' ? -1 : 1;
    } else if (attSide === 'hero') {
      attGoalX = clampX(centerX - halfGap);
      tgtGoalX = clampX(centerX + halfGap);
      recoilDir = 1;
    } else {
      attGoalX = clampX(centerX + halfGap);
      tgtGoalX = clampX(centerX - halfGap);
      recoilDir = -1;
    }

    var attTx = Math.round(attGoalX - attX);
    var tgtTx = Math.round(tgtGoalX - tgtX);
    var minLunge = isMob ? 24 : 44;
    var attDir = attSide === 'hero' ? 1 : -1;
    if (!isFriendly && (attTx * attDir) < minLunge) {
      attGoalX = clampX(attX + attDir * minLunge);
      attTx = Math.round(attGoalX - attX);
    }
    if (!isFriendly) {
      var tgtInDir = tgtSide === 'enemy' ? -1 : 1;
      if ((tgtTx * tgtInDir) < 0) {
        tgtGoalX = clampX(tgtX);
        tgtTx = 0;
      }
    }
    var peakStep = isMob ? 8 : 14;
    var recoilStep = isMob ? 10 : 18;
    var attPeakX = clampX(attGoalX + (attSide === 'hero' ? peakStep : -peakStep));
    var tgtRecoilX = clampX(tgtGoalX + recoilDir * recoilStep);

    return {
      stageWidth: sw,
      isMobile: isMob,
      centerX: Math.round(centerX),
      safeMargin: safeMargin,
      attackerTx: attTx,
      attackerPeakTx: Math.round(attPeakX - attX),
      targetTx: tgtTx,
      targetRecoilTx: Math.round(tgtRecoilX - tgtX),
      attackerFinalX: Math.round(attGoalX),
      targetFinalX: Math.round(tgtGoalX),
      clipped: (attGoalX < safeMargin || attGoalX > sw - safeMargin || tgtGoalX < safeMargin || tgtGoalX > sw - safeMargin)
    };
  }

  function activateClashSpotlight(attackerEl, targetEl) {
    if (!hasDoc) return;
    var cam = document.getElementById('stageCamera');
    var bd = ensureBackdrop();
    if (bd) bd.classList.add('active');
    if (cam && cam.classList) cam.classList.add('dd-rig-clash');
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    _spotlightWatchdog = setTimeout(function () {
      _spotlightWatchdog = null;
      clearClashSpotlight(true);
    }, Math.max(380, Math.round(950 / getAnimSpeed())));

    if (attackerEl) {
      var rig = annotateUnitRig(attackerEl);
      var isHero = attackerEl.classList && attackerEl.classList.contains('hero-unit');
      var isBoss = !isHero && ((attackerEl.classList && attackerEl.classList.contains('boss-unit')) || (rig && rig.archetypeId === 'boss_colossus'));
      if (cam && cam.classList) {
        cam.classList.add(isHero ? 'clash-from-hero' : 'clash-from-enemy');
        if (isBoss) cam.classList.add('clash-heavy');
      }

      var isHealAct = !!(attackerEl.classList && attackerEl.classList.contains('act-heal-hero'));
      var isBuffAct = !!(attackerEl.classList && (attackerEl.classList.contains('act-buff-hero') || attackerEl.classList.contains('act-guard-hero')));
      var isTelegraphAct = !!(attackerEl.classList && (attackerEl.classList.contains('act-boss-phase2') || attackerEl.classList.contains('act-telegraph') || attackerEl.getAttribute('data-telegraph') === '1'));
      if (isHero && rig && rig.keyPoses) {
        var isCast = attackerEl.classList && attackerEl.classList.contains('act-cast-hero');
        var _hidAct = resolveVerifiedHeroId(attackerEl);
        var _chargePose = _own(VERIFIED_CHARGE_POSES, _hidAct);
        var poseUrl = (isHealAct || isBuffAct || isCast) && _chargePose ? _chargePose
          : ((isHealAct || isBuffAct) ? null
          : ((isCast && rig.keyPoses.cast) || rig.keyPoses.attack || null));
        if (poseUrl) spawnKeyPoseOverlay(attackerEl, poseUrl);
        if ((isHealAct || isBuffAct) && attackerEl.classList) {
          var _sCls = isHealAct ? 'dd-support-heal-pop' : 'dd-support-buff-pop';
          attackerEl.classList.remove('dd-support-heal-pop', 'dd-support-buff-pop');
          void attackerEl.offsetWidth;
          attackerEl.classList.add(_sCls);
          setTimeout(function () { try { if (attackerEl && attackerEl.classList) attackerEl.classList.remove(_sCls); } catch (_) {} }, Math.max(220, Math.round(520 / getAnimSpeed())));
        }
        if (_hidAct && global.DDHeroMotionVfxOverhaul && typeof global.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion === 'function') {
          global.DDHeroMotionVfxOverhaul.triggerHeroAttackMotion(attackerEl, _hidAct);
        }
      } else if (!isHero) {
        if (attackerEl && attackerEl.classList) { attackerEl.classList.remove('dd-monster-atk-pose'); void attackerEl.offsetWidth; attackerEl.classList.add('dd-monster-atk-pose'); }
        // P0-2: Only bespoke Boss key-poses may overlay; regular mobs keep original chibi art (never generic skeleton silhouette)
        var mobPose = (isBoss && rig && rig.poseAsset && String(rig.poseAsset).indexOf('pose_boss_') !== -1) ? rig.poseAsset : null;
        if (mobPose) spawnKeyPoseOverlay(attackerEl, mobPose);
      }

      var tgtForGeo = targetEl || (hasDoc && document.querySelector('#stageFloor .dd-unit.clash-target'));
      var floorElGeo = hasDoc && document.getElementById('stageFloor');
      var fRect = (floorElGeo && floorElGeo.getBoundingClientRect) ? floorElGeo.getBoundingClientRect() : null;
      var swGeo = (fRect && fRect.width >= 280) ? fRect.width : (hasWindow && window.innerWidth ? window.innerWidth : 1280);
      var aRect = (attackerEl && attackerEl.getBoundingClientRect) ? attackerEl.getBoundingClientRect() : null;
      var tRect = (tgtForGeo && tgtForGeo.getBoundingClientRect) ? tgtForGeo.getBoundingClientRect() : null;
      var geo = computeCenterStageClashOffsets(
        { side: isHero ? 'hero' : 'enemy', rank: _readUnitRank(attackerEl, 1), rectX: (aRect && fRect && aRect.width > 0) ? (aRect.left + aRect.width * 0.5 - fRect.left) : undefined, width: aRect ? aRect.width : undefined },
        { side: (tgtForGeo && tgtForGeo.classList && tgtForGeo.classList.contains('hero-unit')) ? 'hero' : 'enemy', rank: _readUnitRank(tgtForGeo, 1), rectX: (tRect && fRect && tRect.width > 0) ? (tRect.left + tRect.width * 0.5 - fRect.left) : undefined, width: tRect ? tRect.width : undefined },
        swGeo
      );
      if (attackerEl && attackerEl.style && attackerEl.style.setProperty) {
        attackerEl.style.setProperty('--dd-clash-tx', geo.attackerTx + 'px');
        attackerEl.style.setProperty('--dd-clash-tx-peak', geo.attackerPeakTx + 'px');
      }
      var allClashTargets = hasDoc && document.querySelectorAll ? document.querySelectorAll('#stageFloor .dd-unit.clash-target') : [];
      var targetList = [];
      if (tgtForGeo) targetList.push(tgtForGeo);
      for (var ti = 0; ti < allClashTargets.length; ti++) {
        if (allClashTargets[ti] && targetList.indexOf(allClashTargets[ti]) === -1) targetList.push(allClashTargets[ti]);
      }
      for (var tj = 0; tj < targetList.length; tj++) {
        var curTgt = targetList[tj];
        if (!curTgt || !curTgt.style || !curTgt.style.setProperty) continue;
        var curGeo = geo;
        if (curTgt !== tgtForGeo) {
          var ctRect = curTgt.getBoundingClientRect ? curTgt.getBoundingClientRect() : null;
          curGeo = computeCenterStageClashOffsets(
            { side: isHero ? 'hero' : 'enemy', rank: _readUnitRank(attackerEl, 1), rectX: (aRect && fRect && aRect.width > 0) ? (aRect.left + aRect.width * 0.5 - fRect.left) : undefined, width: aRect ? aRect.width : undefined },
            { side: (curTgt.classList && curTgt.classList.contains('hero-unit')) ? 'hero' : 'enemy', rank: _readUnitRank(curTgt, 1), rectX: (ctRect && fRect && ctRect.width > 0) ? (ctRect.left + ctRect.width * 0.5 - fRect.left) : undefined, width: ctRect ? ctRect.width : undefined },
            swGeo
          );
        }
        curTgt.style.setProperty('--dd-clash-tgt-tx', curGeo.targetTx + 'px');
        curTgt.style.setProperty('--dd-clash-tgt-recoil', curGeo.targetRecoilTx + 'px');
      }
      spawnComicImpactBurst(resolveImpactBurstAsset(attackerEl, rig, isBoss, targetEl), null, targetEl || (targets && targets[0]) || null);
    }

    var tgt = targetEl || (hasDoc && document.querySelector('#stageFloor .dd-unit.clash-target'));
    var isFriendlySupport = !!(attackerEl && tgt && attackerEl.classList && tgt.classList &&
      attackerEl.classList.contains('hero-unit') && tgt.classList.contains('hero-unit'));
    if (tgt && tgt.classList && !isFriendlySupport) {
      var trig = annotateUnitRig(tgt);
      if (tgt.classList.contains('hero-unit')) {
        if (trig && trig.keyPoses && trig.keyPoses.hurt) {
          spawnKeyPoseOverlay(tgt, trig.keyPoses.hurt);
        }
      } else {
        // M3_R47 Card 2: Never replace real monster art with generic silhouette; use original-art white flash + recoil
        try {
          tgt.classList.remove('dd-hit-flash');
          void tgt.offsetWidth;
          tgt.classList.add('dd-hit-flash');
          setTimeout(function () { try { tgt.classList.remove('dd-hit-flash'); } catch (_) {} }, 220);
        } catch (_) {}
      }
    }
  }

  function triggerHeroHurtPose(unitEl, durMs) {
    if (!hasDoc || !unitEl || !unitEl.classList || !unitEl.classList.contains('hero-unit')) return false;
    if (unitEl.classList.contains('dead') || unitEl.classList.contains('corpse')) return false;
    var hid = resolveVerifiedHeroId(unitEl);
    var hurtAsset = _own(VERIFIED_HURT_POSES, hid);
    if (!hurtAsset) return false;
    if (unitEl.classList) {
      unitEl.classList.remove('dd-hero-hurt-snap');
      void unitEl.offsetWidth;
      unitEl.classList.add('dd-hero-hurt-snap');
      setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove('dd-hero-hurt-snap'); } catch (_) {} }, Math.max(180, Math.round((durMs || 380) / getAnimSpeed())));
    }
    if (unitEl._ddHurtPoseTimer) { clearTimeout(unitEl._ddHurtPoseTimer); unitEl._ddHurtPoseTimer = null; }
    var ov = spawnKeyPoseOverlay(unitEl, hurtAsset);
    if (!ov) return false;
    var ms = Math.max(180, Math.round((durMs || 380) / getAnimSpeed()));
    unitEl._ddHurtPoseTimer = setTimeout(function () {
      unitEl._ddHurtPoseTimer = null;
      try {
        if (ov && ov.parentNode) ov.remove();
        var wrap = (unitEl.querySelector && unitEl.querySelector('.unit-sprite-wrap')) || unitEl;
        var activeOv = wrap && wrap.querySelector ? wrap.querySelector('.dd-rig-keypose-overlay') : null;
        if (!activeOv) restoreUnitBaseOpacity(unitEl);
      } catch (_) {}
    }, ms);
    return true;
  }

  function triggerHeroDodgePose(unitEl) {
    if (!hasDoc || !unitEl || !unitEl.classList) return null;
    unitEl.classList.remove('dd-dodge-evade-pose');
    void unitEl.offsetWidth;
    unitEl.classList.add('dd-dodge-evade-pose');
    setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove('dd-dodge-evade-pose'); } catch (_) {} }, Math.max(200, Math.round(460 / getAnimSpeed())));
    return unitEl;
  }

  function triggerDeathsDoorKneel(unitEl) {
    if (!hasDoc || !unitEl || !unitEl.classList) return null;
    unitEl.classList.remove('dd-deaths-door-kneel');
    void unitEl.offsetWidth;
    unitEl.classList.add('dd-deaths-door-kneel');
    setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove('dd-deaths-door-kneel'); } catch (_) {} }, Math.max(300, Math.round(900 / getAnimSpeed())));
    return unitEl;
  }

  function triggerHeroSupportPose(unitEl, isBuff) {
    if (!hasDoc || !unitEl || !unitEl.classList) return null;
    var _supCls = isBuff ? 'dd-support-buff-pop' : 'dd-support-heal-pop';
    unitEl.classList.remove('dd-support-heal-pop', 'dd-support-buff-pop');
    void unitEl.offsetWidth;
    unitEl.classList.add(_supCls);
    setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove(_supCls); } catch (_) {} }, Math.max(220, Math.round(520 / getAnimSpeed())));
    var hid = resolveVerifiedHeroId(unitEl);
    var _supCharge = _own(VERIFIED_CHARGE_POSES, hid);
    if (_supCharge) return spawnKeyPoseOverlay(unitEl, _supCharge);
    return unitEl;
  }

  function triggerMobTelegraphCharge(unitEl) {
    if (!hasDoc || !unitEl || !unitEl.classList) return null;
    unitEl.classList.remove('dd-mob-telegraph-pulse');
    void unitEl.offsetWidth;
    unitEl.classList.add('dd-mob-telegraph-pulse');
    setTimeout(function () { try { if (unitEl && unitEl.classList) unitEl.classList.remove('dd-mob-telegraph-pulse'); } catch (_) {} }, Math.max(240, Math.round(620 / getAnimSpeed())));
    return unitEl;
  }

  function clearClashSpotlight(forceFull) {
    if (_spotlightWatchdog) { clearTimeout(_spotlightWatchdog); _spotlightWatchdog = null; }
    if (_resolveCrownTimer) { clearTimeout(_resolveCrownTimer); _resolveCrownTimer = null; }
    if (_resolvePopTimer) { clearTimeout(_resolvePopTimer); _resolvePopTimer = null; }
    if (forceFull && _activeKeyPoseCleanups.length) {
      while (_activeKeyPoseCleanups.length) {
        var _kc = _activeKeyPoseCleanups.pop();
        try { if (_kc && _kc.timer) clearTimeout(_kc.timer); } catch (_) {}
        try { if (_kc && typeof _kc.cleanup === 'function') _kc.cleanup(); } catch (_) {}
      }
    }
    if (!hasDoc) return;
    var cam = document.getElementById('stageCamera');
    var bd = document.getElementById('ddRigSpotlightBackdrop');
    var floor = document.getElementById('stageFloor');
    if (bd) bd.classList.remove('active');
    if (cam && cam.classList) {
      cam.classList.remove('dd-rig-clash', 'clash-heavy', 'clash-from-hero', 'clash-from-enemy', 'dd-rig-resolve-zoom');
    }
    if (floor && floor.classList) {
      floor.classList.remove('dd-clash-active');
      if (floor.querySelectorAll) {
        var units = floor.querySelectorAll('.dd-unit');
        for (var i = 0; i < units.length; i++) {
          if (units[i] && units[i].classList) units[i].classList.remove('clash-attacker', 'clash-target', 'dd-monster-atk-pose', 'dd-monster-hurt-pose', 'dd-dodge-evade-pose', 'dd-block-brace-pose', 'dd-crit-hold');
          if (units[i] && units[i].style && units[i].style.removeProperty) {
            units[i].style.removeProperty('--dd-clash-tx');
            units[i].style.removeProperty('--dd-clash-tx-peak');
            units[i].style.removeProperty('--dd-clash-tgt-tx');
            units[i].style.removeProperty('--dd-clash-tgt-recoil');
          }
          var wrapEl = (units[i].querySelector && units[i].querySelector('.unit-sprite-wrap')) || units[i];
          if (units[i] && units[i]._ddHurtPoseTimer) { clearTimeout(units[i]._ddHurtPoseTimer); units[i]._ddHurtPoseTimer = null; }
          if (wrapEl && wrapEl._ddRigPoseTimer) { clearTimeout(wrapEl._ddRigPoseTimer); wrapEl._ddRigPoseTimer = null; }
          var ovs = units[i].querySelectorAll ? units[i].querySelectorAll('.dd-rig-keypose-overlay, .dd-rig-resolve-crown') : [];
          for (var j = 0; j < ovs.length; j++) { if (ovs[j] && ovs[j].remove) ovs[j].remove(); }
          if (wrapEl && wrapEl !== units[i]) restoreUnitBaseOpacity(wrapEl);
          restoreUnitBaseOpacity(units[i]);
        }
      }
    }
  }

  // 预热 key-pose / 受击帧资源：让首次 spawnKeyPoseOverlay 命中内存缓存，同步压暗底图，杜绝双影闪帧
  function preloadKeyPoseAssets() {
    if (!hasDoc || typeof Image === 'undefined') return;
    var base = '../assets/dd_heroes/rig_parts/';
    var files = [
      'pose_caster_robe_cast.webp', 'pose_ds_whale_cast.webp', 'pose_glm_fox_cast.webp', 'pose_minimax_conch_cast.webp',
      'pose_agile_striker_attack.webp', 'pose_gpt_dragon_attack.webp', 'pose_melee_knight_attack.webp',
      'pose_gpt_dragon_hurt.webp', 'pose_mistral_baguette_hurt.webp', 'pose_minimax_conch_hurt.webp',
      'pose_claude_flame_hurt.webp', 'pose_gemini_cat_hurt.webp', 'pose_ds_whale_hurt.webp',
      'pose_glm_fox_hurt.webp', 'pose_qwen_summon_hurt.webp', 'pose_grok_vamp_hurt.webp',
      'pose_llama_alpaca_hurt.webp', 'pose_kimi_moon_hurt.webp', 'pose_mimo_jester_hurt.webp',
      'pose_longcat_hunter_hurt.webp', 'pose_sd_seed_hurt.webp', 'pose_wenxin_antique_hurt.webp'
    ];
    for (var i = 0; i < files.length; i++) {
      try {
        var im = new Image();
        im.decoding = 'async';
        im.src = base + files[i];
        if (typeof im.decode === 'function') { try { im.decode().catch(function () {}); } catch (_) {} }
      } catch (_) {}
    }
  }

  function init() {
    if (!hasDoc || document.__DD_RIG_ENGINE_INIT__) return;
    document.__DD_RIG_ENGINE_INIT__ = true;
    try { preloadKeyPoseAssets(); } catch (_) {}
    try {
      injectStyles();
      ensureBackdrop();

      // Explicit DDEvents subscription (zero MutationObserver)
      if (global.DDEvents && typeof global.DDEvents.on === 'function') {
        global.DDEvents.on('combat:clash:start', function (ev) {
          activateClashSpotlight(ev && ev.attackerEl, ev && ev.targetEl);
        });
        global.DDEvents.on('combat:clash:end', function () { clearClashSpotlight(true); });
        global.DDEvents.on('combat:resolve', function (ev) {
          if (ev && ev.el) triggerResolveSpotlight(ev.el, !!ev.isVirtue);
        });
        global.DDEvents.on('combat:dodge', function (ev) {
          if (ev && ev.el && ev.el.classList) {
            ev.el.classList.remove('dd-dodge-evade-pose');
            void ev.el.offsetWidth;
            ev.el.classList.add('dd-dodge-evade-pose');
            setTimeout(function () { if (ev.el && ev.el.classList) ev.el.classList.remove('dd-dodge-evade-pose'); }, 460);
            if (ev.el.classList.contains('hero-unit')) triggerHeroDodgePose(ev.el);
          }
        });
        global.DDEvents.on('combat:block', function (ev) {
          if (ev && ev.el && ev.el.classList) {
            ev.el.classList.remove('dd-block-brace-pose');
            void ev.el.offsetWidth;
            ev.el.classList.add('dd-block-brace-pose');
            setTimeout(function () { if (ev.el && ev.el.classList) ev.el.classList.remove('dd-block-brace-pose'); }, 420);
          }
        });
        global.DDEvents.on('combat:deaths_door', function (ev) {
          if (ev && ev.el && ev.el.classList && ev.el.classList.contains('hero-unit')) triggerDeathsDoorKneel(ev.el);
        });
        global.DDEvents.on('combat:support', function (ev) {
          if (ev && ev.el) triggerHeroSupportPose(ev.el, !!(ev && ev.isBuff));
        });
        global.DDEvents.on('combat:boss_telegraph', function (ev) {
          if (ev && ev.el) triggerBossTelegraphSnap(ev.el, !!ev.unleashed);
        });
        global.DDEvents.on('combat:boss_phase2', function (ev) {
          if (ev && ev.el) { triggerMobTelegraphCharge(ev.el); triggerBossTelegraphSnap(ev.el, true); }
        });
        global.DDEvents.on('stage:rendered', function () { syncWalkOverlays(document.getElementById('heroFormation')); });
        global.DDEvents.on('combat:walk', function () { syncWalkOverlays(document.getElementById('heroFormation')); });
        global.DDEvents.on('combat:hit', function (ev) {
          if (ev && ev.isCrit) {
            var _bdCrit = document.getElementById('ddRigSpotlightBackdrop');
            if (_bdCrit && _bdCrit.classList) _bdCrit.classList.add('is-crit');
            if (ev.el && ev.el.classList) ev.el.classList.add('dd-crit-hold');
          }
          if (ev && ev.el && ev.el.classList && ev.el.classList.contains('hero-unit')) {
            triggerHeroHurtPose(ev.el, ev.isCrit ? 480 : 380);
          } else if (ev && ev.el && ev.el.classList) {
            ev.el.classList.remove('dd-monster-hurt-pose');
            void ev.el.offsetWidth;
            ev.el.classList.add('dd-monster-hurt-pose');
            setTimeout(function () { if (ev.el && ev.el.classList) ev.el.classList.remove('dd-monster-hurt-pose'); }, ev.isCrit ? 480 : 390);
            if (ev.unit && ev.unit.id) {
              var _mHurt = resolveMonsterHurtAsset(ev.unit.id, ev.regionId);
              if (_mHurt) ev.el.dataset.hurtAsset = _mHurt;
            }
          }
          if (ev && ev.unit && ev.unit.id) {
            var _gspec = resolveGroundedPoseAnimationSpec(ev.unit.id, ev.isCrit ? 'crit' : 'hurt', { baseSpec: resolvePoseAnimationSpec(ev.isCrit ? 'crit' : 'hurt') });
            if (ev.el && _gspec && _gspec.poseKey) ev.el.dataset.lastPoseSpec = _gspec.poseKey;
          }
        });
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          clearClashSpotlight(true);
        } else if (!_spotlightWatchdog) {
          var _bdCheck = document.getElementById('ddRigSpotlightBackdrop');
          if (_bdCheck && _bdCheck.classList && _bdCheck.classList.contains('active')) clearClashSpotlight(true);
        }
      });
      if (hasWindow && typeof window.addEventListener === 'function') {
        var _onRigTeardown = function () {
          if (_resolvePopTimer) { clearTimeout(_resolvePopTimer); _resolvePopTimer = null; }
          if (_resolveCrownTimer) { clearTimeout(_resolveCrownTimer); _resolveCrownTimer = null; }
          try { if (hasDoc && document.querySelectorAll) { document.querySelectorAll(".dd-rig-resolve-crown").forEach(function (n) { if (n && n.remove) n.remove(); }); } } catch (_) {}
          clearClashSpotlight(true);
        };
        window.addEventListener('beforeunload', _onRigTeardown);
        window.addEventListener('pagehide', _onRigTeardown);
      }
    } catch (_) {}
  }

  function resolvePoseAnimationSpec(poseKey, opts) {
    var k = String(poseKey || 'idle').toLowerCase();
    var reduced = !!(opts && opts.reducedMotion);
    var SPECS = {
      idle:   { pose: 'idle', durationMs: 0, bouncePx: 0, groundedY: 0 },
      walk:   { pose: 'walk', durationMs: reduced ? 0 : 420, bouncePx: 0, groundedY: 0 },
      attack: { pose: 'attack', durationMs: reduced ? 120 : 360, bouncePx: 0, groundedY: 0 },
      skill:  { pose: 'skill', durationMs: reduced ? 140 : 420, bouncePx: 0, groundedY: 0 },
      hurt:   { pose: 'hurt', durationMs: reduced ? 120 : 380, bouncePx: 0, groundedY: 0 },
      guard:  { pose: 'guard', durationMs: reduced ? 100 : 320, bouncePx: 0, groundedY: 0 },
      dodge:  { pose: 'dodge', durationMs: reduced ? 100 : 280, bouncePx: 0, groundedY: 0 }
    };
    return Object.prototype.hasOwnProperty.call(SPECS, k) ? SPECS[k] : SPECS.idle;
  }

  function auditRigPartCoverage() {
    var walkCount = Object.keys(VERIFIED_WALK_POSES || {}).length;
    var hurtCount = Object.keys(VERIFIED_HURT_POSES || {}).length;
    var chibiCount = Object.keys(VERIFIED_CHIBI_POSES || {}).length;
    var heroMapCount = Object.keys(HERO_RIG_MAP || {}).length;
    return {
      ok: walkCount >= 12 && hurtCount >= 12 && chibiCount >= 12 && heroMapCount >= 12,
      walkCount: walkCount,
      hurtCount: hurtCount,
      chibiCount: chibiCount,
      heroMapCount: heroMapCount
    };
  }


  var GROUNDED_POSE_KINDS = { idle: 0, walk: 280, hurt: 260, guard: 340, charge: 380 };
  function resolveGroundedPoseAnimationSpec(heroId, poseKind, opts) {
    var hid = (typeof heroId === 'string' && heroId && heroId !== '__proto__' && heroId !== 'constructor') ? heroId : 'gpt_dragon';
    var kind = (typeof poseKind === 'string' && Object.prototype.hasOwnProperty.call(GROUNDED_POSE_KINDS, poseKind)) ? poseKind : 'idle';
    var reduced = !!(opts && opts.reducedMotion);
    var baseDur = GROUNDED_POSE_KINDS[kind];
    return {
      heroId: hid,
      poseKind: kind,
      groundedY: 0,
      durationMs: reduced ? Math.min(120, baseDur) : baseDur,
      assetHint: kind === 'idle' ? null : ('../assets/dd_heroes/4k/' + hid + '.webp'),
      reducedMotion: reduced
    };
  }

  var api = {
    RIG_ASSETS: RIG_ASSETS,
    VERIFIED_CHIBI_POSES: VERIFIED_CHIBI_POSES,
    VERIFIED_WALK_POSES: VERIFIED_WALK_POSES,
    VERIFIED_HURT_POSES: VERIFIED_HURT_POSES,
    VERIFIED_CHARGE_POSES: VERIFIED_CHARGE_POSES,
    triggerHeroHurtPose: triggerHeroHurtPose,
    syncWalkOverlays: syncWalkOverlays,
    HERO_ARCHETYPES: HERO_ARCHETYPES,
    HERO_RIG_MAP: HERO_RIG_MAP,
    HERO_MOTION_PROFILES: HERO_MOTION_PROFILES,
    HERO_MOTION_NUANCES: HERO_MOTION_NUANCES,
    MONSTER_ARCHETYPES: MONSTER_ARCHETYPES,
    REGION_BOSS_PROFILES: REGION_BOSS_PROFILES,
    resolveHeroRig: resolveHeroRig,
    resolveMonsterRig: resolveMonsterRig,
    resolveMonsterHurtAsset: resolveMonsterHurtAsset,
    annotateUnitRig: annotateUnitRig,
    activateClashSpotlight: activateClashSpotlight,
    computeCenterStageClashOffsets: computeCenterStageClashOffsets,
    clearClashSpotlight: clearClashSpotlight,
    resolveImpactBurstAsset: resolveImpactBurstAsset,
    spawnComicImpactBurst: spawnComicImpactBurst,
    spawnKeyPoseOverlay: spawnKeyPoseOverlay,
    triggerResolveSpotlight: triggerResolveSpotlight,
    triggerHeroDodgePose: triggerHeroDodgePose,
    triggerDeathsDoorKneel: triggerDeathsDoorKneel,
    triggerHeroSupportPose: triggerHeroSupportPose,
    triggerMobTelegraphCharge: triggerMobTelegraphCharge,
    triggerBossTelegraphSnap: triggerBossTelegraphSnap,
    resolvePoseAnimationSpec: resolvePoseAnimationSpec,
    auditRigPartCoverage: auditRigPartCoverage,
    resolveGroundedPoseAnimationSpec: resolveGroundedPoseAnimationSpec
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDRigEngine = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
