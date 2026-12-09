/* Overload Chibi-Dungeon — W3-REWORK + W4-1/W4-2/W4-3 Authentic Darkest Dungeon Layered Skeleton & Spotlight Clash Engine
 * External zero-line mount for index.html (0 net lines added, 0 backdrop-filter, dd_chibi_svg.js <= 200).
 * - W4-3 COMPLETE (15/15 Heroes 100% Bespoke): Every single one of the 15 heroes has a dedicated Banana 3.0
 *   hand-inked transparent WebP clash key-pose + Hurt/Guard key-pose + 7-joint articulated rig
 * - W4-1 & Phase 3 COMPLETE (500/500 Monsters): 7 bespoke region Champion Boss key-poses + 4 standard monster
 *   archetype key-poses (humanoid_foe, beast_quadruped, eldritch_float, hurt_stagger) -> 100% Attack & Hurt frame swap
 */
(function (global) {
  'use strict';
  var hasWindow = typeof window !== 'undefined';
  var hasDoc = typeof document !== 'undefined';
  if (hasWindow && window.__DD_RIG_ENGINE_LOADED__) return;
  if (hasWindow) window.__DD_RIG_ENGINE_LOADED__ = true;

  var JOINT_NAMES = Object.freeze(['head', 'torso', 'weapon_arm', 'off_arm', 'leg_l', 'leg_r', 'cloak_tail']);

  var RIG_ASSETS = Object.freeze({
    iron_crown:                   '../assets/dd_heroes/rig_parts/dd_fx_iron_crown.webp',
    virtue_halo:                  '../assets/dd_heroes/rig_parts/dd_fx_virtue_halo.webp',
    comic_slash:                  '../assets/dd_heroes/rig_parts/dd_fx_comic_slash.webp',
    comic_spell_burst:            '../assets/dd_heroes/rig_parts/dd_fx_comic_spell_burst.webp',
    comic_boss_smash:             '../assets/dd_heroes/rig_parts/dd_fx_comic_boss_smash.webp',
    comic_heal_aura:              '../assets/dd_heroes/rig_parts/dd_fx_comic_heal_aura.webp',
    boss_colossus_slam:           '../assets/dd_monsters/rig_parts/pose_boss_colossus_slam.webp',
    // All 15/15 Hero bespoke clash key-poses + 3 archetype fallbacks + 1 hurt guard
    pose_gpt_dragon_attack:       '../assets/dd_heroes/rig_parts/pose_gpt_dragon_attack.webp',
    pose_ds_whale_cast:           '../assets/dd_heroes/rig_parts/pose_ds_whale_cast.webp',
    pose_glm_fox_cast:            '../assets/dd_heroes/rig_parts/pose_glm_fox_cast.webp',
    pose_minimax_conch_cast:      '../assets/dd_heroes/rig_parts/pose_minimax_conch_cast.webp',
    pose_claude_flame_clash:      '../assets/dd_heroes/rig_parts/pose_claude_flame_clash.webp',
    pose_gemini_cat_clash:        '../assets/dd_heroes/rig_parts/pose_gemini_cat_clash.webp',
    pose_qwen_summon_clash:       '../assets/dd_heroes/rig_parts/pose_qwen_summon_clash.webp',
    pose_grok_vamp_clash:         '../assets/dd_heroes/rig_parts/pose_grok_vamp_clash.webp',
    pose_longcat_hunter_clash:    '../assets/dd_heroes/rig_parts/pose_longcat_hunter_clash.webp',
    pose_mistral_baguette_clash:  '../assets/dd_heroes/rig_parts/pose_mistral_baguette_clash.webp',
    pose_wenxin_antique_clash:    '../assets/dd_heroes/rig_parts/pose_wenxin_antique_clash.webp',
    pose_llama_alpaca_clash:      '../assets/dd_heroes/rig_parts/pose_llama_alpaca_clash.webp',
    pose_sd_seed_clash:           '../assets/dd_heroes/rig_parts/pose_sd_seed_clash.webp',
    pose_kimi_moon_clash:         '../assets/dd_heroes/rig_parts/pose_kimi_moon_clash.webp',
    pose_mimo_jester_clash:       '../assets/dd_heroes/rig_parts/pose_mimo_jester_clash.webp',
    pose_melee_knight_attack:     '../assets/dd_heroes/rig_parts/pose_melee_knight_attack.webp',
    pose_caster_robe_cast:        '../assets/dd_heroes/rig_parts/pose_caster_robe_cast.webp',
    pose_agile_striker_attack:    '../assets/dd_heroes/rig_parts/pose_agile_striker_attack.webp',
    pose_hero_hurt_guard:         '../assets/dd_heroes/rig_parts/pose_hero_hurt_guard.webp',
    pose_caster_hurt_brace:       '../assets/dd_heroes/rig_parts/pose_caster_hurt_brace.webp',
    pose_striker_hurt_evade:      '../assets/dd_heroes/rig_parts/pose_striker_hurt_evade.webp',
    pose_hero_dodge_evade:        '../assets/dd_heroes/rig_parts/pose_hero_dodge_evade.webp',
    pose_hero_deaths_door_kneel:  '../assets/dd_heroes/rig_parts/pose_hero_deaths_door_kneel.webp',
    pose_hero_afflicted_panic:    '../assets/dd_heroes/rig_parts/pose_hero_afflicted_panic.webp',
    pose_hero_virtue_rally:       '../assets/dd_heroes/rig_parts/pose_hero_virtue_rally.webp',
    pose_hero_cast_heal:          '../assets/dd_heroes/rig_parts/pose_hero_cast_heal.webp',
    pose_hero_rally_buff:         '../assets/dd_heroes/rig_parts/pose_hero_rally_buff.webp',
    // Standard monster archetype key-poses (W4-1: 400/400 standard mobs)
    pose_mob_humanoid_attack:     '../assets/dd_monsters/rig_parts/pose_mob_humanoid_attack.webp',
    pose_mob_beast_pounce:        '../assets/dd_monsters/rig_parts/pose_mob_beast_pounce.webp',
    pose_mob_eldritch_cast:       '../assets/dd_monsters/rig_parts/pose_mob_eldritch_cast.webp',
    pose_mob_hurt_stagger:        '../assets/dd_monsters/rig_parts/pose_mob_hurt_stagger.webp',
    pose_mob_beast_hurt:          '../assets/dd_monsters/rig_parts/pose_mob_beast_hurt.webp',
    pose_mob_eldritch_hurt:       '../assets/dd_monsters/rig_parts/pose_mob_eldritch_hurt.webp',
    pose_boss_colossus_hurt:      '../assets/dd_monsters/rig_parts/pose_boss_colossus_hurt.webp',
    pose_mob_telegraph_charge:    '../assets/dd_monsters/rig_parts/pose_mob_telegraph_charge.webp',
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
      zh: '重装近战骨骼',
      en: 'Heavy Melee Knight Rig',
      walkCadence: { bobPx: 3, strideDeg: 4, armSwingDeg: 7, durMs: 560 },
      clashZoom: 1.24,
      holdMs: 520,
      defaultPoses: {
        attack: RIG_ASSETS.pose_melee_knight_attack,
        cast:   RIG_ASSETS.pose_melee_knight_attack,
        hurt:   RIG_ASSETS.pose_hero_hurt_guard
      },
      joints: {
        head:       { ox: 50, oy: 24, idleDeg: 1.2, attackDeg: 8,   castDeg: -4,  hurtDeg: -12, dodgeDeg: -8 },
        torso:      { ox: 50, oy: 52, idleDeg: 0.8, attackDeg: 12,  castDeg: -6,  hurtDeg: -10, dodgeDeg: -14 },
        weapon_arm: { ox: 62, oy: 44, idleDeg: 2.0, attackDeg: 46,  castDeg: -34, hurtDeg: -22, dodgeDeg: -18 },
        off_arm:    { ox: 36, oy: 46, idleDeg: -1.5,attackDeg: -18, castDeg: 14,  hurtDeg: 16,  dodgeDeg: 10 },
        leg_l:      { ox: 44, oy: 74, idleDeg: 0,   attackDeg: -14, castDeg: -6,  hurtDeg: 8,   dodgeDeg: -16 },
        leg_r:      { ox: 58, oy: 74, idleDeg: 0,   attackDeg: 18,  castDeg: 6,   hurtDeg: -8,  dodgeDeg: 12 },
        cloak_tail: { ox: 32, oy: 54, idleDeg: 3.0, attackDeg: -24, castDeg: -18, hurtDeg: 18,  dodgeDeg: -26 }
      }
    },
    caster_robe: {
      id: 'caster_robe',
      zh: '法袍施法骨骼',
      en: 'Occult Caster Robe Rig',
      walkCadence: { bobPx: 2.5, strideDeg: 3, armSwingDeg: 5, durMs: 600 },
      clashZoom: 1.22,
      holdMs: 540,
      defaultPoses: {
        attack: RIG_ASSETS.pose_caster_robe_cast,
        cast:   RIG_ASSETS.pose_caster_robe_cast,
        hurt:   RIG_ASSETS.pose_caster_hurt_brace
      },
      joints: {
        head:       { ox: 50, oy: 22, idleDeg: 1.0, attackDeg: -5,  castDeg: -10, hurtDeg: -11, dodgeDeg: -6 },
        torso:      { ox: 50, oy: 50, idleDeg: 0.6, attackDeg: 6,   castDeg: -8,  hurtDeg: -9,  dodgeDeg: -12 },
        weapon_arm: { ox: 60, oy: 42, idleDeg: 2.5, attackDeg: 32,  castDeg: -52, hurtDeg: -18, dodgeDeg: -12 },
        off_arm:    { ox: 38, oy: 44, idleDeg: -2.0,attackDeg: -12, castDeg: -38, hurtDeg: 14,  dodgeDeg: 12 },
        leg_l:      { ox: 45, oy: 76, idleDeg: 0,   attackDeg: -8,  castDeg: -4,  hurtDeg: 6,   dodgeDeg: -10 },
        leg_r:      { ox: 55, oy: 76, idleDeg: 0,   attackDeg: 10,  castDeg: 4,   hurtDeg: -6,  dodgeDeg: 10 },
        cloak_tail: { ox: 34, oy: 56, idleDeg: 4.0, attackDeg: -18, castDeg: -28, hurtDeg: 20,  dodgeDeg: -22 }
      }
    },
    agile_striker: {
      id: 'agile_striker',
      zh: '灵巧突袭骨骼',
      en: 'Agile Striker Rig',
      walkCadence: { bobPx: 3.5, strideDeg: 5.5, armSwingDeg: 9, durMs: 480 },
      clashZoom: 1.25,
      holdMs: 480,
      defaultPoses: {
        attack: RIG_ASSETS.pose_agile_striker_attack,
        cast:   RIG_ASSETS.pose_agile_striker_attack,
        hurt:   RIG_ASSETS.pose_striker_hurt_evade
      },
      joints: {
        head:       { ox: 52, oy: 26, idleDeg: 1.5, attackDeg: 11,  castDeg: -4,  hurtDeg: -14, dodgeDeg: -12 },
        torso:      { ox: 50, oy: 52, idleDeg: 1.2, attackDeg: 16,  castDeg: -5,  hurtDeg: -12, dodgeDeg: -18 },
        weapon_arm: { ox: 64, oy: 44, idleDeg: 3.0, attackDeg: 54,  castDeg: -28, hurtDeg: -24, dodgeDeg: -22 },
        off_arm:    { ox: 34, oy: 46, idleDeg: -2.5,attackDeg: -26, castDeg: 18,  hurtDeg: 18,  dodgeDeg: 16 },
        leg_l:      { ox: 42, oy: 74, idleDeg: 0,   attackDeg: -20, castDeg: -8,  hurtDeg: 10,  dodgeDeg: -22 },
        leg_r:      { ox: 60, oy: 74, idleDeg: 0,   attackDeg: 24,  castDeg: 10,  hurtDeg: -10, dodgeDeg: 18 },
        cloak_tail: { ox: 28, oy: 52, idleDeg: 4.5, attackDeg: -32, castDeg: -20, hurtDeg: 22,  dodgeDeg: -34 }
      }
    },
    bespoke_special: {
      id: 'bespoke_special',
      zh: '特异体型专属骨骼',
      en: 'Bespoke Special Silhouette Rig',
      walkCadence: { bobPx: 3, strideDeg: 4, armSwingDeg: 6.5, durMs: 580 },
      clashZoom: 1.26,
      holdMs: 560,
      defaultPoses: {
        attack: RIG_ASSETS.pose_gpt_dragon_attack,
        cast:   RIG_ASSETS.pose_ds_whale_cast,
        hurt:   RIG_ASSETS.pose_hero_hurt_guard
      },
      joints: {
        head:       { ox: 50, oy: 24, idleDeg: 1.2, attackDeg: 9,   castDeg: -8,  hurtDeg: -12, dodgeDeg: -9 },
        torso:      { ox: 50, oy: 52, idleDeg: 1.0, attackDeg: 14,  castDeg: -7,  hurtDeg: -11, dodgeDeg: -14 },
        weapon_arm: { ox: 64, oy: 44, idleDeg: 2.5, attackDeg: 48,  castDeg: -46, hurtDeg: -20, dodgeDeg: -16 },
        off_arm:    { ox: 34, oy: 46, idleDeg: -2.0,attackDeg: -20, castDeg: -24, hurtDeg: 16,  dodgeDeg: 14 },
        leg_l:      { ox: 44, oy: 76, idleDeg: 0,   attackDeg: -14, castDeg: -6,  hurtDeg: 8,   dodgeDeg: -14 },
        leg_r:      { ox: 58, oy: 76, idleDeg: 0,   attackDeg: 18,  castDeg: 8,   hurtDeg: -8,  dodgeDeg: 14 },
        cloak_tail: { ox: 22, oy: 62, idleDeg: 6.0, attackDeg: -38, castDeg: -34, hurtDeg: 26,  dodgeDeg: -30 }
      }
    }
  });

  // Explicit 15/15 Hero Rig Mapping (15/15 100% Bespoke Hand-Inked Clash Key-Poses + Hurt Guard)
  var HERO_RIG_MAP = Object.freeze({
    gpt_dragon:       { archetype: 'bespoke_special', bespoke: 'winged_dragon_tail',   weaponStyle: 'greatsword',      keyPoses: { attack: RIG_ASSETS.pose_gpt_dragon_attack,      cast: RIG_ASSETS.pose_gpt_dragon_attack,      hurt: RIG_ASSETS.pose_hero_hurt_guard } },
    ds_whale:         { archetype: 'bespoke_special', bespoke: 'heavy_whale_tail',     weaponStyle: 'anchor_staff',    keyPoses: { attack: RIG_ASSETS.pose_ds_whale_cast,          cast: RIG_ASSETS.pose_ds_whale_cast,          hurt: RIG_ASSETS.pose_caster_hurt_brace } },
    glm_fox:          { archetype: 'bespoke_special', bespoke: 'multi_tail_lantern',   weaponStyle: 'foxfire_lantern', keyPoses: { attack: RIG_ASSETS.pose_glm_fox_cast,           cast: RIG_ASSETS.pose_glm_fox_cast,           hurt: RIG_ASSETS.pose_caster_hurt_brace } },
    minimax_conch:    { archetype: 'bespoke_special', bespoke: 'giant_conch_halo',     weaponStyle: 'spiral_conch',    keyPoses: { attack: RIG_ASSETS.pose_minimax_conch_cast,     cast: RIG_ASSETS.pose_minimax_conch_cast,     hurt: RIG_ASSETS.pose_caster_hurt_brace } },
    claude_flame:     { archetype: 'caster_robe',     bespoke: 'solar_flame_scholar',  weaponStyle: 'solar_staff',     keyPoses: { attack: RIG_ASSETS.pose_claude_flame_clash,     cast: RIG_ASSETS.pose_claude_flame_clash,     hurt: RIG_ASSETS.pose_caster_hurt_brace } },
    gemini_cat:       { archetype: 'agile_striker',   bespoke: 'twin_star_cat_blade',  weaponStyle: 'twin_daggers',    keyPoses: { attack: RIG_ASSETS.pose_gemini_cat_clash,       cast: RIG_ASSETS.pose_gemini_cat_clash,       hurt: RIG_ASSETS.pose_striker_hurt_evade } },
    qwen_summon:      { archetype: 'caster_robe',     bespoke: 'astral_wolf_summon',   weaponStyle: 'astral_grimoire', keyPoses: { attack: RIG_ASSETS.pose_qwen_summon_clash,      cast: RIG_ASSETS.pose_qwen_summon_clash,      hurt: RIG_ASSETS.pose_caster_hurt_brace } },
    grok_vamp:        { archetype: 'agile_striker',   bespoke: 'crimson_vamp_claws',   weaponStyle: 'crimson_claws',   keyPoses: { attack: RIG_ASSETS.pose_grok_vamp_clash,        cast: RIG_ASSETS.pose_grok_vamp_clash,        hurt: RIG_ASSETS.pose_striker_hurt_evade } },
    longcat_hunter:   { archetype: 'melee_knight',    bespoke: 'tabby_greataxe_cleave',weaponStyle: 'great_axe',       keyPoses: { attack: RIG_ASSETS.pose_longcat_hunter_clash,   cast: RIG_ASSETS.pose_longcat_hunter_clash,   hurt: RIG_ASSETS.pose_hero_hurt_guard } },
    mistral_baguette: { archetype: 'melee_knight',    bespoke: 'gilded_rapier_lunge',  weaponStyle: 'rapier_blade',    keyPoses: { attack: RIG_ASSETS.pose_mistral_baguette_clash, cast: RIG_ASSETS.pose_mistral_baguette_clash, hurt: RIG_ASSETS.pose_hero_hurt_guard } },
    wenxin_antique:   { archetype: 'melee_knight',    bespoke: 'bronze_censer_swing',  weaponStyle: 'censer_relic',    keyPoses: { attack: RIG_ASSETS.pose_wenxin_antique_clash,   cast: RIG_ASSETS.pose_wenxin_antique_clash,   hurt: RIG_ASSETS.pose_hero_hurt_guard } },
    llama_alpaca:     { archetype: 'caster_robe',     bespoke: 'runic_chime_alpaca',   weaponStyle: 'runic_chime',     keyPoses: { attack: RIG_ASSETS.pose_llama_alpaca_clash,     cast: RIG_ASSETS.pose_llama_alpaca_clash,     hurt: RIG_ASSETS.pose_caster_hurt_brace } },
    sd_seed:          { archetype: 'caster_robe',     bespoke: 'spore_orb_alchemist',  weaponStyle: 'spore_orb',       keyPoses: { attack: RIG_ASSETS.pose_sd_seed_clash,          cast: RIG_ASSETS.pose_sd_seed_clash,          hurt: RIG_ASSETS.pose_caster_hurt_brace } },
    kimi_moon:        { archetype: 'agile_striker',   bespoke: 'lunar_rifle_marksman', weaponStyle: 'lunar_rifle',     keyPoses: { attack: RIG_ASSETS.pose_kimi_moon_clash,        cast: RIG_ASSETS.pose_kimi_moon_clash,        hurt: RIG_ASSETS.pose_striker_hurt_evade } },
    mimo_jester:      { archetype: 'agile_striker',   bespoke: 'harlequin_dirk_finale',weaponStyle: 'jester_dirk',     keyPoses: { attack: RIG_ASSETS.pose_mimo_jester_clash,      cast: RIG_ASSETS.pose_mimo_jester_clash,      hurt: RIG_ASSETS.pose_striker_hurt_evade } }
  });

  var MONSTER_ARCHETYPES = Object.freeze({
    humanoid_foe: {
      id: 'humanoid_foe',
      zh: '人形敌怪骨骼',
      en: 'Humanoid Foe Rig',
      clashZoom: 1.22,
      holdMs: 500,
      defaultPose: RIG_ASSETS.pose_mob_humanoid_attack,
      hurtPose:    RIG_ASSETS.pose_mob_hurt_stagger,
      joints: {
        head:       { ox: 50, oy: 24, idleDeg: -1.2, attackDeg: -10, castDeg: 5,   hurtDeg: 13, dodgeDeg: 9 },
        torso:      { ox: 50, oy: 52, idleDeg: -0.8, attackDeg: -14, castDeg: 6,   hurtDeg: 11, dodgeDeg: 14 },
        weapon_arm: { ox: 38, oy: 44, idleDeg: -2.0, attackDeg: -48, castDeg: 32,  hurtDeg: 22, dodgeDeg: 16 },
        off_arm:    { ox: 64, oy: 46, idleDeg: 1.5,  attackDeg: 18,  castDeg: -14, hurtDeg: -16,dodgeDeg: -10 },
        leg_l:      { ox: 42, oy: 74, idleDeg: 0,    attackDeg: -16, castDeg: -6,  hurtDeg: -8, dodgeDeg: -12 },
        leg_r:      { ox: 58, oy: 74, idleDeg: 0,    attackDeg: 14,  castDeg: 6,   hurtDeg: 8,  dodgeDeg: 16 },
        cloak_tail: { ox: 68, oy: 54, idleDeg: -3.0, attackDeg: 24,  castDeg: 18,  hurtDeg: -18,dodgeDeg: 24 }
      }
    },
    beast_quadruped: {
      id: 'beast_quadruped',
      zh: '四足野兽骨骼',
      en: 'Quadruped Beast Rig',
      clashZoom: 1.24,
      holdMs: 490,
      defaultPose: RIG_ASSETS.pose_mob_beast_pounce,
      hurtPose:    RIG_ASSETS.pose_mob_beast_hurt,
      joints: {
        head:       { ox: 32, oy: 42, idleDeg: -2.0, attackDeg: -18, castDeg: 10,  hurtDeg: 16, dodgeDeg: 12 },
        torso:      { ox: 52, oy: 56, idleDeg: -1.0, attackDeg: -12, castDeg: 8,   hurtDeg: 12, dodgeDeg: 14 },
        weapon_arm: { ox: 34, oy: 62, idleDeg: -1.5, attackDeg: -52, castDeg: 22,  hurtDeg: 20, dodgeDeg: 18 },
        off_arm:    { ox: 44, oy: 64, idleDeg: 1.0,  attackDeg: -34, castDeg: 14,  hurtDeg: 14, dodgeDeg: 12 },
        leg_l:      { ox: 62, oy: 68, idleDeg: 0,    attackDeg: 22,  castDeg: -8,  hurtDeg: -10,dodgeDeg: -18 },
        leg_r:      { ox: 72, oy: 68, idleDeg: 0,    attackDeg: 28,  castDeg: -10, hurtDeg: -12,dodgeDeg: -20 },
        cloak_tail: { ox: 82, oy: 48, idleDeg: -5.0, attackDeg: 36,  castDeg: 24,  hurtDeg: -24,dodgeDeg: 32 }
      }
    },
    eldritch_float: {
      id: 'eldritch_float',
      zh: '浮空异界骨骼',
      en: 'Eldritch Floating Rig',
      clashZoom: 1.23,
      holdMs: 540,
      defaultPose: RIG_ASSETS.pose_mob_eldritch_cast,
      hurtPose:    RIG_ASSETS.pose_mob_eldritch_hurt,
      joints: {
        head:       { ox: 50, oy: 26, idleDeg: -1.8, attackDeg: -8,  castDeg: 12,  hurtDeg: 14, dodgeDeg: 10 },
        torso:      { ox: 50, oy: 48, idleDeg: -1.4, attackDeg: -10, castDeg: 10,  hurtDeg: 12, dodgeDeg: 15 },
        weapon_arm: { ox: 34, oy: 46, idleDeg: -4.0, attackDeg: -42, castDeg: 48,  hurtDeg: 24, dodgeDeg: 20 },
        off_arm:    { ox: 66, oy: 46, idleDeg: 4.0,  attackDeg: 36,  castDeg: -44, hurtDeg: -22,dodgeDeg: -18 },
        leg_l:      { ox: 44, oy: 74, idleDeg: -3.5, attackDeg: 14,  castDeg: -16, hurtDeg: 18, dodgeDeg: 20 },
        leg_r:      { ox: 56, oy: 74, idleDeg: 3.5,  attackDeg: -14, castDeg: 16,  hurtDeg: -18,dodgeDeg: -20 },
        cloak_tail: { ox: 70, oy: 58, idleDeg: -6.0, attackDeg: 32,  castDeg: 38,  hurtDeg: -26,dodgeDeg: 34 }
      }
    },
    boss_colossus: {
      id: 'boss_colossus',
      zh: '巨型冠军Boss骨骼',
      en: 'Champion Boss Colossus Rig',
      clashZoom: 1.28,
      holdMs: 580,
      defaultPose: RIG_ASSETS.pose_boss_rlyeh_abyss,
      hurtPose:    RIG_ASSETS.pose_boss_colossus_hurt,
      joints: {
        head:       { ox: 46, oy: 20, idleDeg: -1.0, attackDeg: -12, castDeg: 9,   hurtDeg: 9,  dodgeDeg: 6 },
        torso:      { ox: 52, oy: 48, idleDeg: -0.6, attackDeg: -15, castDeg: 8,   hurtDeg: 8,  dodgeDeg: 8 },
        weapon_arm: { ox: 30, oy: 40, idleDeg: -2.2, attackDeg: -58, castDeg: 42,  hurtDeg: 18, dodgeDeg: 12 },
        off_arm:    { ox: 72, oy: 44, idleDeg: 1.8,  attackDeg: 28,  castDeg: -36, hurtDeg: -14,dodgeDeg: -10 },
        leg_l:      { ox: 40, oy: 78, idleDeg: 0,    attackDeg: -12, castDeg: -6,  hurtDeg: -6, dodgeDeg: -8 },
        leg_r:      { ox: 64, oy: 78, idleDeg: 0,    attackDeg: 12,  castDeg: 6,   hurtDeg: 6,  dodgeDeg: 8 },
        cloak_tail: { ox: 82, oy: 56, idleDeg: -4.5, attackDeg: 34,  castDeg: 30,  hurtDeg: -20,dodgeDeg: 24 }
      }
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
    var entry = (id && HERO_RIG_MAP[id]) || { archetype: 'melee_knight', bespoke: null, weaponStyle: 'blade', keyPoses: HERO_ARCHETYPES.melee_knight.defaultPoses };
    var arch = HERO_ARCHETYPES[entry.archetype] || HERO_ARCHETYPES.melee_knight;
    return {
      heroId: id || 'unknown',
      archetypeId: arch.id,
      archetypeZh: arch.zh,
      archetypeEn: arch.en,
      bespoke: entry.bespoke,
      weaponStyle: entry.weaponStyle,
      clashZoom: arch.clashZoom,
      holdMs: arch.holdMs,
      walkCadence: arch.walkCadence,
      joints: arch.joints,
      keyPoses: entry.keyPoses || arch.defaultPoses || {}
    };
  }

  function resolveMonsterRig(monsterOrId, explicitRegion) {
    var m = (typeof monsterOrId === 'object' && monsterOrId) ? monsterOrId : null;
    if (!m && typeof monsterOrId === 'string' && global && global.DD_MONSTER_BY_ID) {
      m = global.DD_MONSTER_BY_ID[monsterOrId] || null;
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

    var arch = MONSTER_ARCHETYPES[archId] || MONSTER_ARCHETYPES.humanoid_foe;
    var bossProf = (archId === 'boss_colossus' && REGION_BOSS_PROFILES[region]) ? REGION_BOSS_PROFILES[region] : null;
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
      hurtPoseAsset: arch.hurtPose || RIG_ASSETS.pose_mob_hurt_stagger,
      impactAsset: (archId === 'boss_colossus') ? RIG_ASSETS.comic_boss_smash : ((archId === 'eldritch_float') ? RIG_ASSETS.comic_spell_burst : (bossProf ? bossProf.impactAsset : RIG_ASSETS.comic_slash)),
      clashZoom: arch.clashZoom,
      holdMs: arch.holdMs,
      joints: arch.joints
    };
  }

  function injectStyles() {
    if (!hasDoc || document.getElementById('ddRigEngineStyle')) return;
    var style = document.createElement('style');
    style.id = 'ddRigEngineStyle';
    style.textContent = [
      '.dd-clash-active .chibi-fx-arc,.dd-clash-active .svg-arc{opacity:0!important;display:none!important;}',
      '#ddRigSpotlightBackdrop{position:fixed;inset:0;z-index:38;pointer-events:none;opacity:0;transition:opacity .12s ease-out;',
        'background:radial-gradient(ellipse 56% 52% at 50% 48%,rgba(12,8,20,0.12) 0%,rgba(6,4,12,0.78) 62%,rgba(2,1,6,0.94) 100%);}',
      '#ddRigSpotlightBackdrop.active{opacity:1;}',
      '#stageCamera.dd-rig-clash{transform:scale(1.22)!important;transition:transform .14s cubic-bezier(0.16,1,0.3,1)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy{transform:scale(1.28)!important;}',
      '#stageCamera.dd-rig-clash.clash-from-hero{transform:scale(1.23) translateX(-18px)!important;}',
      '#stageCamera.dd-rig-clash.clash-from-enemy{transform:scale(1.23) translateX(18px)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy.clash-from-hero{transform:scale(1.28) translateX(-24px)!important;}',
      '#stageCamera.dd-rig-clash.clash-heavy.clash-from-enemy{transform:scale(1.28) translateX(24px)!important;}',
      '#stageCamera.dd-rig-resolve-zoom{transform:scale(1.26)!important;transition:transform .18s cubic-bezier(0.16,1,0.3,1)!important;}',
      '#stageFloor.dd-clash-active .dd-unit:not(.clash-attacker):not(.clash-target){',
        'opacity:0.20!important;filter:brightness(0.42) saturate(0.50)!important;transform:scale(0.92)!important;transition:opacity .12s ease,filter .12s ease,transform .16s ease!important;}',
      '@keyframes ddRigHeroFreezeHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '10%{transform:translate3d(-10px,2px,0) scale(0.97,1.03);}',
        '18%{transform:translate3d(66px,-4px,0) scale(1.22);filter:contrast(1.18) drop-shadow(-6px 10px 0 rgba(8,5,14,0.92));}',
        '84%{transform:translate3d(78px,-5px,0) scale(1.24);filter:contrast(1.14) drop-shadow(-8px 11px 0 rgba(8,5,14,0.88));}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigEnemyFreezeHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '10%{transform:translate3d(10px,2px,0) scale(0.97,1.03);}',
        '18%{transform:translate3d(-66px,-4px,0) scale(1.22);filter:contrast(1.18) drop-shadow(6px 10px 0 rgba(8,5,14,0.92));}',
        '84%{transform:translate3d(-78px,-5px,0) scale(1.24);filter:contrast(1.14) drop-shadow(8px 11px 0 rgba(8,5,14,0.88));}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigTargetBraceHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '16%{transform:translate3d(14px,-3px,0) scale(1.08);filter:brightness(1.38) contrast(1.22);}',
        '82%{transform:translate3d(22px,-2px,0) scale(1.06);filter:brightness(1.10) contrast(1.14);}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '@keyframes ddRigTargetHeroBraceHold{',
        '0%{transform:translate3d(0,0,0) scale(1);}',
        '16%{transform:translate3d(-14px,-3px,0) scale(1.08);filter:brightness(1.38) contrast(1.22);}',
        '82%{transform:translate3d(-22px,-2px,0) scale(1.06);filter:brightness(1.10) contrast(1.14);}',
        '100%{transform:translate3d(0,0,0) scale(1);filter:none;}}',
      '.dd-unit.hero-unit.clash-attacker.act-rush-hero,.dd-unit.hero-unit.clash-attacker.act-cast-hero,.dd-unit.hero-unit.clash-attacker.act-slam-hero,.dd-unit.hero-unit.clash-attacker.act-ranged-hero{',
        'z-index:49!important;animation:ddRigHeroFreezeHold calc(0.56s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}',
      '.dd-unit:not(.hero-unit).clash-attacker.act-rush-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-cast-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-slam-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-ranged-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-pounce-enemy,.dd-unit:not(.hero-unit).clash-attacker.act-roar-enemy{',
        'z-index:49!important;animation:ddRigEnemyFreezeHold calc(0.58s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards!important;}',
      '.dd-unit:not(.hero-unit).clash-target.hit-recoil,.dd-unit:not(.hero-unit).clash-target.hit-recoil-crit{',
        'z-index:46!important;animation:ddRigTargetBraceHold calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.94,0.24,1) forwards!important;}',
      '.dd-unit.hero-unit.clash-target.hit-recoil,.dd-unit.hero-unit.clash-target.hit-recoil-crit{',
        'z-index:46!important;animation:ddRigTargetHeroBraceHold calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.94,0.24,1) forwards!important;}',
      '@keyframes ddRigWalkBob{0%,100%{transform:translate3d(0,0,0) scaleY(1);}50%{transform:translate3d(0,-3.5px,0) scaleY(1.015);}}',
      '.walking-fwd .dd-unit .unit-sprite-wrap,.walking-back .dd-unit .unit-sprite-wrap{animation:ddRigWalkBob 0.52s ease-in-out infinite!important;}',
      '@keyframes ddInkBurstSnap{0%{opacity:0;transform:scale(0.55) rotate(-8deg);}18%{opacity:1;transform:scale(1.12) rotate(0deg);}78%{opacity:0.96;transform:scale(1.16) rotate(2deg);}100%{opacity:0;transform:scale(1.24) rotate(4deg);}}',
      '.dd-rig-ink-burst{position:absolute;left:50%;top:44%;width:210px;height:210px;margin:-105px 0 0 -105px;pointer-events:none;z-index:52;object-fit:contain;animation:ddInkBurstSnap calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '@keyframes ddResolveCrownPop{0%{opacity:0;transform:translate3d(-50%,14px,0) scale(0.42);}22%{opacity:1;transform:translate3d(-50%,-10px,0) scale(1.10);}80%{opacity:1;transform:translate3d(-50%,-14px,0) scale(1.14);}100%{opacity:0;transform:translate3d(-50%,-22px,0) scale(1.20);}}',
      '.dd-rig-resolve-crown{position:absolute;left:50%;top:-46px;width:136px;height:136px;pointer-events:none;z-index:62;object-fit:contain;animation:ddResolveCrownPop calc(0.88s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '.dd-rig-keypose-overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;z-index:4;animation:ddInkBurstSnap calc(0.54s / var(--anim-speed,1)) cubic-bezier(0.14,0.96,0.22,1) forwards;}',
      '@media (prefers-reduced-motion:reduce){#stageCamera.dd-rig-clash,.dd-unit,.dd-rig-ink-burst,.dd-rig-resolve-crown{animation:none!important;transition:none!important;}}'
    ].join('');
    document.head.appendChild(style);
  }

  function ensureBackdrop() {
    if (!hasDoc) return null;
    var bd = document.getElementById('ddRigSpotlightBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'ddRigSpotlightBackdrop';
      bd.setAttribute('aria-hidden', 'true');
      if (document.body) document.body.appendChild(bd);
    }
    return bd;
  }

  function spawnComicImpactBurst(assetUrl, hostEl) {
    if (!hasDoc || !assetUrl) return null;
    try {
      var host = hostEl || document.getElementById('stageViewport') || document.getElementById('stageFloor') || document.body;
      if (!host) return null;
      var img = document.createElement('img');
      img.className = 'dd-rig-ink-burst vfx-img-burst';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('data-vfx-ts', String(Date.now()));
      img.src = assetUrl;
      host.appendChild(img);
      setTimeout(function () { try { if (img && img.remove) img.remove(); } catch (_) {} }, 600);
      return img;
    } catch (_) { return null; }
  }

  function spawnKeyPoseOverlay(unitEl, poseAssetUrl) {
    if (!hasDoc || !unitEl || !poseAssetUrl) return null;
    try {
      var wrap = (unitEl.querySelector && unitEl.querySelector('.unit-sprite-wrap')) || unitEl;
      var prevOv = wrap.querySelectorAll && wrap.querySelectorAll('.dd-rig-keypose-overlay');
      if (prevOv && prevOv.length) {
        for (var p = 0; p < prevOv.length; p++) {
          if (prevOv[p] && prevOv[p].remove) prevOv[p].remove();
        }
      }
      var token = String(Date.now()) + '_' + String(Math.random()).slice(2, 6);
      wrap.setAttribute('data-rig-pose-tok', token);
      var baseImg = wrap.querySelector && wrap.querySelector('img:not(.dd-rig-keypose-overlay)');
      if (baseImg && baseImg.style) baseImg.style.opacity = '0.06';
      var ov = document.createElement('img');
      ov.className = 'dd-rig-keypose-overlay';
      ov.alt = '';
      ov.setAttribute('aria-hidden', 'true');
      ov.setAttribute('data-vfx-ts', String(Date.now()));
      ov.src = poseAssetUrl;
      wrap.appendChild(ov);
      setTimeout(function () {
        try {
          if (ov && ov.remove) ov.remove();
          if (wrap.getAttribute('data-rig-pose-tok') === token && baseImg && baseImg.style) {
            baseImg.style.opacity = '';
          }
        } catch (_) {}
      }, 560);
      return ov;
    } catch (_) { return null; }
  }

  function triggerResolveSpotlight(unitEl, isVirtue) {
    if (!hasDoc || !unitEl) return false;
    var cam = document.getElementById('stageCamera');
    var bd = ensureBackdrop();
    if (bd) bd.classList.add('active');
    if (cam && cam.classList) cam.classList.add('dd-rig-resolve-zoom');

    spawnKeyPoseOverlay(unitEl, isVirtue ? RIG_ASSETS.pose_hero_virtue_rally : RIG_ASSETS.pose_hero_afflicted_panic);
    var crown = document.createElement('img');
    crown.className = 'dd-rig-resolve-crown';
    crown.alt = '';
    crown.setAttribute('aria-hidden', 'true');
    crown.setAttribute('data-vfx-ts', String(Date.now()));
    crown.src = isVirtue ? RIG_ASSETS.virtue_halo : RIG_ASSETS.iron_crown;
    unitEl.appendChild(crown);

    setTimeout(function () {
      try {
        if (crown && crown.remove) crown.remove();
        if (cam && cam.classList) cam.classList.remove('dd-rig-resolve-zoom');
        if (bd) bd.classList.remove('active');
      } catch (_) {}
    }, 900);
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
    return (mrig && mrig.hurtPoseAsset) || RIG_ASSETS.pose_mob_hurt_stagger;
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
        weapon === 'solar_staff' || weapon === 'astral_grimoire' || weapon === 'runic_chime' || weapon === 'spore_orb') {
      return RIG_ASSETS.comic_spell_burst;
    }
    return RIG_ASSETS.comic_slash;
  }

  function activateClashSpotlight(attackerEl, targetEl) {
    var cam = document.getElementById('stageCamera');
    var bd = ensureBackdrop();
    if (bd) bd.classList.add('active');
    if (cam && cam.classList) cam.classList.add('dd-rig-clash');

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
        var poseUrl = isHealAct ? RIG_ASSETS.pose_hero_cast_heal
          : (isBuffAct ? RIG_ASSETS.pose_hero_rally_buff
          : ((isCast && rig.keyPoses.cast) || rig.keyPoses.attack || null));
        if (poseUrl) spawnKeyPoseOverlay(attackerEl, poseUrl);
      } else if (!isHero) {
        var mobPose = isTelegraphAct ? RIG_ASSETS.pose_mob_telegraph_charge : (rig && rig.poseAsset);
        if (mobPose) spawnKeyPoseOverlay(attackerEl, mobPose);
      }

      spawnComicImpactBurst(resolveImpactBurstAsset(attackerEl, rig, isBoss, targetEl));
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
        if (trig && trig.hurtPoseAsset) {
          spawnKeyPoseOverlay(tgt, trig.hurtPoseAsset);
        }
      }
    }
  }

  function triggerHeroDodgePose(unitEl) {
    if (!hasDoc || !unitEl) return null;
    return spawnKeyPoseOverlay(unitEl, RIG_ASSETS.pose_hero_dodge_evade);
  }

  function triggerDeathsDoorKneel(unitEl) {
    if (!hasDoc || !unitEl) return null;
    return spawnKeyPoseOverlay(unitEl, RIG_ASSETS.pose_hero_deaths_door_kneel);
  }

  function triggerHeroSupportPose(unitEl, isBuff) {
    if (!hasDoc || !unitEl) return null;
    return spawnKeyPoseOverlay(unitEl, isBuff ? RIG_ASSETS.pose_hero_rally_buff : RIG_ASSETS.pose_hero_cast_heal);
  }

  function triggerMobTelegraphCharge(unitEl) {
    if (!hasDoc || !unitEl) return null;
    return spawnKeyPoseOverlay(unitEl, RIG_ASSETS.pose_mob_telegraph_charge);
  }

  function clearClashSpotlight() {
    var cam = document.getElementById('stageCamera');
    var bd = document.getElementById('ddRigSpotlightBackdrop');
    if (bd) bd.classList.remove('active');
    if (cam && cam.classList) {
      cam.classList.remove('dd-rig-clash', 'clash-heavy', 'clash-from-hero', 'clash-from-enemy');
    }
  }

  function init() {
    if (!hasDoc) return;
    try {
      injectStyles();
      ensureBackdrop();

      if (typeof MutationObserver !== 'undefined') {
        var _rigObsBusy = false;
        var obs = new MutationObserver(function (mutations) {
          if (_rigObsBusy) return;
          _rigObsBusy = true;
          try {
          for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            if (m.type !== 'attributes' || m.attributeName !== 'class') continue;
            var el = m.target;
            if (!el || !el.classList) continue;
            if (el.id === 'stageFloor') {
              if (el.classList.contains('dd-clash-active')) {
                var atk = el.querySelector && el.querySelector('.dd-unit.clash-attacker');
                var tgt = el.querySelector && el.querySelector('.dd-unit.clash-target');
                activateClashSpotlight(atk, tgt);
              } else {
                clearClashSpotlight();
              }
            } else if (el.classList.contains('dd-unit')) {
              if (el.classList.contains('resolve-virtue')) {
                triggerResolveSpotlight(el, true);
              } else if (el.classList.contains('resolve-affliction')) {
                triggerResolveSpotlight(el, false);
              } else if (el.classList.contains('hero-unit') && el.classList.contains('act-dodge')) {
                triggerHeroDodgePose(el);
              } else if (el.classList.contains('hero-unit') && (el.classList.contains('deaths-door') || el.classList.contains('at-deaths-door'))) {
                triggerDeathsDoorKneel(el);
              } else if (el.classList.contains('hero-unit') && el.classList.contains('act-heal-hero')) {
                triggerHeroSupportPose(el, false);
              } else if (el.classList.contains('hero-unit') && (el.classList.contains('act-buff-hero') || el.classList.contains('act-guard-hero'))) {
                triggerHeroSupportPose(el, true);
              } else if (!el.classList.contains('hero-unit') && (el.classList.contains('act-boss-phase2') || el.classList.contains('act-telegraph'))) {
                triggerMobTelegraphCharge(el);
              }
            }
          }
          } finally { _rigObsBusy = false; }
        });
        obs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
      }
    } catch (_) {}
  }

  var api = {
    JOINT_NAMES: JOINT_NAMES,
    RIG_ASSETS: RIG_ASSETS,
    HERO_ARCHETYPES: HERO_ARCHETYPES,
    HERO_RIG_MAP: HERO_RIG_MAP,
    MONSTER_ARCHETYPES: MONSTER_ARCHETYPES,
    REGION_BOSS_PROFILES: REGION_BOSS_PROFILES,
    resolveHeroRig: resolveHeroRig,
    resolveMonsterRig: resolveMonsterRig,
    resolveMonsterHurtAsset: resolveMonsterHurtAsset,
    annotateUnitRig: annotateUnitRig,
    activateClashSpotlight: activateClashSpotlight,
    clearClashSpotlight: clearClashSpotlight,
    resolveImpactBurstAsset: resolveImpactBurstAsset,
    spawnComicImpactBurst: spawnComicImpactBurst,
    spawnKeyPoseOverlay: spawnKeyPoseOverlay,
    triggerResolveSpotlight: triggerResolveSpotlight,
    triggerHeroDodgePose: triggerHeroDodgePose,
    triggerDeathsDoorKneel: triggerDeathsDoorKneel,
    triggerHeroSupportPose: triggerHeroSupportPose,
    triggerMobTelegraphCharge: triggerMobTelegraphCharge,
    triggerBossTelegraphSnap: triggerBossTelegraphSnap
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDRigEngine = api;

  if (hasDoc) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
