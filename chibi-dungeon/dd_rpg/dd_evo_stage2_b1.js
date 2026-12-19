/* ============================================================================
 * dd_evo_stage2_b1.js — M4_R83 Full 5x5=25 Evolution Restoration (B1: 5 Heroes)
 * Heroes: ds_whale, gpt_dragon, claude_flame, gemini_cat, grok_vamp
 * 5 Heroes x 5 Exclusive Stage-1 Structural Mutations x 5 Hero-Exclusive
 * Stage-2 Ultimate Awakenings = 125/125 Zero-Homogenization Combos!
 * HARD INVARIANTS:
 *   - ZERO shared cross-hero Stage-2 templates (25/25 unique Stage-2 IDs & names)
 *   - ZERO dmgMul, ZERO critAdd, ZERO cdRed, ZERO dmgPct pure stat pads
 *   - Every Stage-2 awakening rewrites battlefield primitives (tileZones, stance,
 *     delayedBombs, unitLinks, torchTrade, rankDisrupt) AND produces an explicit
 *     Stage-1 x Stage-2 synergy rule (125/125 distinct combos).
 * ============================================================================ */
(function (global) {
  'use strict';

  const HERO_STAGE2_AWAKENINGS_B1 = {
    ds_whale: [
      {
        idx: 0, id: 'whale_s2_abyssal_fortress', zh: '深渊潮堡觉醒', en: 'Abyssal Tide Fortress', nameEn: 'Abyssal Tide Fortress', icon: '🏰',
        primitive: 'tile_zone',
        rule: { expandTileZoneAdj: 'tide_wall', durBonus: 1 },
        desc: '潮墙格向左右相邻我方格扩散，持续+1回合。',
        synergyHook: '潮墙反震击退时，引爆潜冰雷或刷新同潮护链。'
      },
      {
        idx: 1, id: 'whale_s2_maelstrom_anchor', zh: '海眼锚定觉醒', en: 'Maelstrom Anchor', nameEn: 'Maelstrom Anchor', icon: '⚓',
        primitive: 'rank_disrupt',
        rule: { pullTriggersTileZoneTwice: true, rootOnPull: 1 },
        desc: '拖拽/击退强制触发沿途全部陷阱，并定身1回合。',
        synergyHook: '拖推入潮墙或陷阱时立即触发双次结算。'
      },
      {
        idx: 2, id: 'whale_s2_glacier_chain_detonate', zh: '永冻连环引爆', en: 'Glacier Chain Detonation', nameEn: 'Glacier Chain Detonation', icon: '❄️',
        primitive: 'delayed_bomb',
        rule: { bombSpreadFreezeAdj: true, detonateOnGuardStrike: true },
        desc: '受护队友挨打时提前引爆潜冰雷，冻结扩散至邻格。',
        synergyHook: '一阶技命中带引信敌，倒计时-1并叠1层寒霜。'
      },
      {
        idx: 3, id: 'whale_s2_martyr_tideshare', zh: '沧海共命圣契', en: 'Martyr Tideshare Pact', nameEn: 'Martyr Tideshare Pact', icon: '⛓️',
        primitive: 'unit_link',
        rule: { linkCleanseToEnemy: true, maxLinks: 2 },
        desc: '同潮链可绑2名队友，代承异常自动反弹给攻击者。',
        synergyHook: '净潮域或潮墙触发时，为连结队友刷1回合护盾。'
      },
      {
        idx: 4, id: 'whale_s2_leviathan_vanguard', zh: '利维坦换阵压制', en: 'Leviathan Vanguard', nameEn: 'Leviathan Vanguard', icon: '🐋',
        primitive: 'range_rewrite',
        rule: { freeShiftToRank1: true, ignoreEnemyGuard: true },
        desc: '任意技后可切回1号位，1号位出手无视护卫反击。',
        synergyHook: '换位至1号位瞬间脚下补种1回合微型潮墙。'
      },
    ],
    gpt_dragon: [
      {
        idx: 0, id: 'dragon_s2_stratosphere_reign', zh: '平流层制空权', en: 'Stratosphere Reign', nameEn: 'Stratosphere Reign', icon: '🦅',
        primitive: 'stance_shift',
        rule: { airborneExtendTurns: 1, airborneAllSkillsRanged: true },
        desc: '滞空态全技无视前排格挡，额外免疫1次远程集火。',
        synergyHook: '滞空期每次炽翼龙息焰将熔岩格蔓延至相邻空位。'
      },
      {
        idx: 1, id: 'dragon_s2_cataclysm_touchdown', zh: '陨星贯地俯冲', en: 'Cataclysm Touchdown', nameEn: 'Cataclysm Touchdown', icon: '☄️',
        primitive: 'stance_shift',
        rule: { diveDetonatesAllEnemyTiles: true, diveShuffleEnemies: true },
        desc: '滞空俯冲落地时引爆全场熔岩格并洗牌敌方站位。',
        synergyHook: '落地眩晕命中余烬核敌，推入邻格连锁爆燃。'
      },
      {
        idx: 2, id: 'dragon_s2_caldera_sea', zh: '火山口焦土阵', en: 'Caldera Scorch Field', nameEn: 'Caldera Scorch Field', icon: '🌋',
        primitive: 'tile_zone',
        rule: { magmaPersistOnDetonate: true, meltEnemyProt: 15 },
        desc: '熔岩/熔壳引爆后留1回合余烬地表，站立敌护甲归0。',
        synergyHook: '震狱龙啸洗牌敌阵时，踩过熔岩格敌额外吃1灼烧。'
      },
      {
        idx: 3, id: 'dragon_s2_supernova_fuse', zh: '超新星连环核', en: 'Supernova Chain Fuse', nameEn: 'Supernova Chain Fuse', icon: '💣',
        primitive: 'delayed_bomb',
        rule: { bombChainReplantOnKill: true, detonateOnStanceSwap: true },
        desc: '切换滞空/落地即引爆全场余烬核，击杀向邻敌续埋。',
        synergyHook: '一阶技触发推拉/洗牌时，引爆路径上全部核。'
      },
      {
        idx: 4, id: 'dragon_s2_sovereign_roar_break', zh: '龙皇威压破警', en: 'Sovereign Roar Break', nameEn: 'Sovereign Roar Break', icon: '👑',
        primitive: 'rank_disrupt',
        rule: { roarInterruptsBossTelegraph: true, forceEnemyBacklineFront: true },
        desc: '震狱龙啸/俯冲打断Boss预告，将敌4号位拖至1号位。',
        synergyHook: '打断预告后龙娘立刻免费升空进入滞空态。'
      },
    ],
    claude_flame: [
      {
        idx: 0, id: 'flame_s2_solar_arbitrage', zh: '日曜火把套利', en: 'Solar Torch Arbitrage', nameEn: 'Solar Torch Arbitrage', icon: '☀️',
        primitive: 'torch_trade',
        rule: { torchBurnRefundOnKill: 20, ignoreProtAlwaysAtHighTorch: true },
        desc: '燃炬击杀返还20火把；火把≥70时全队无视护卫。',
        synergyHook: '燃炬罚或圣火葬引爆后，目标格留日冕灼烧格。'
      },
      {
        idx: 1, id: 'flame_s2_martyr_lighthouse', zh: '燃血灯塔觉醒', en: 'Martyr Lighthouse', nameEn: 'Martyr Lighthouse', icon: '🗼',
        primitive: 'torch_trade',
        rule: { bloodIgniteGrantsTeamShield: true, cleanseStealthAndMark: true },
        desc: '燃血点灯将耗血等额转全队护盾，并标记破潜敌。',
        synergyHook: '暖炉链每次转火把，为最脆队友解1层异常。'
      },
      {
        idx: 2, id: 'flame_s2_corona_sanctum', zh: '日冕圣域格网', en: 'Corona Sanctum Grid', nameEn: 'Corona Sanctum Grid', icon: '🌻',
        primitive: 'tile_zone',
        rule: { solarTileSpreadsOnTurnEnd: true, blindInSolarTile: true },
        desc: '日冕格回合末向邻空位蔓延1格，格内敌人必致盲。',
        synergyHook: '焚典日冕罚/向阳齐燃火命中日冕格目标，火把+10并引爆灼烧。'
      },
      {
        idx: 3, id: 'flame_s2_pyre_judgement', zh: '圣火审判引信', en: 'Pyre Judgement Fuse', nameEn: 'Pyre Judgement Fuse', icon: '⏳',
        primitive: 'delayed_bomb',
        rule: { pyreDetonateAtTorchThreshold: 85, splashAllAtHighTorch: true },
        desc: '火把升至≥85瞬间，全场圣火引信提前引爆波及全体。',
        synergyHook: '燃血明炬照拉高火把可直接手动引爆上回合圣火葬。'
      },
      {
        idx: 4, id: 'flame_s2_hearth_covenant', zh: '炉火共明血契', en: 'Hearth Blood Covenant', nameEn: 'Hearth Blood Covenant', icon: '🕯️',
        primitive: 'unit_link',
        rule: { linkSharesTorchHeal: true, preventAfflictionOnce: true },
        desc: '链队友压满时耗30火把免崩溃，压力反倾敌方前排。',
        synergyHook: '共明链期间每次烧火把同步为连结队友回血减压。'
      },
    ],
    gemini_cat: [
      {
        idx: 0, id: 'cat_s2_eclipse_paradox', zh: '日月蚀瞬切觉醒', en: 'Eclipse Paradox Shift', nameEn: 'Eclipse Paradox Shift', icon: '🌗',
        primitive: 'stance_shift',
        rule: { dualStanceFreeFollowup: true, alternateStanceBonusEffect: 'strip_buffs' },
        desc: '昼阳/夜幕交替当回合剥除目标全增益并可再移1格。',
        synergyHook: '昼阳破晓刺后切夜幕隐匿瞬间，原格留星影替身格。'
      },
      {
        idx: 1, id: 'cat_s2_astral_decoy_maze', zh: '星影替身迷宫', en: 'Astral Decoy Maze', nameEn: 'Astral Decoy Maze', icon: '✨',
        primitive: 'tile_zone',
        rule: { decoyAbsorbsAndCounters: true, swapEnemyOnDecoyBreak: true },
        desc: '星影替身格被击碎时，攻击者与敌4号位互换站位。',
        synergyHook: '替身格破碎瞬间在攻击者脚下埋1回合折叠雷。'
      },
      {
        idx: 2, id: 'cat_s2_singularity_fold', zh: '奇点折叠延时核', en: 'Singularity Fold Core', nameEn: 'Singularity Fold Core', icon: '🌌',
        primitive: 'delayed_bomb',
        rule: { foldBombPullsAllToCenter: true, detonateTriggersEchoLink: true },
        desc: '折叠雷引爆将敌1/4号位拉向中排，触发星索链共鸣。',
        synergyHook: '昼阳破晓刺命中折叠雷目标，引信转双目标穿透爆。'
      },
      {
        idx: 3, id: 'cat_s2_twin_constellation', zh: '双子星图共鸣链', en: 'Twin Constellation Link', nameEn: 'Twin Constellation Link', icon: '🔗',
        primitive: 'unit_link',
        rule: { linkMirrorsStunAndMark: true, linkDurationBonus: 1 },
        desc: '星索链除传导反应外，双方共享标记、破甲与推拉。',
        synergyHook: '对星索链任一目标埋折叠雷，另一目标同步获雷。'
      },
      {
        idx: 4, id: 'cat_s2_horizon_piercer', zh: '视界全图贯刺', en: 'Horizon Line Piercer', nameEn: 'Horizon Line Piercer', icon: '☄️',
        primitive: 'range_rewrite',
        rule: { allSkillsIgnoreStealthAndGuard: true, nightBacklineExecute: true },
        desc: '夜幕态无视潜行护卫；昼阳态贯刺穿透1+2+3号位。',
        synergyHook: '全图贯刺命中≥2名敌人后自动切至另一形态。'
      },
    ],
    grok_vamp: [
      {
        idx: 0, id: 'vamp_s2_crimson_pact_lord', zh: '猩红血契领主', en: 'Crimson Pact Lord', nameEn: 'Crimson Pact Lord', icon: '🩸',
        primitive: 'unit_link',
        rule: { allowDualBloodLinks: true, redirectFatalToLinkedEnemy: true },
        desc: '血链上限升至2敌；触发死门伤害由血链目标代承1次。',
        synergyHook: '燃血利牙咬拖拽或血池跳字时，双血链同步回血。'
      },
      {
        idx: 1, id: 'vamp_s2_sanguine_lake', zh: '永夜血湖领域', en: 'Sanguine Lake Domain', nameEn: 'Sanguine Lake Domain', icon: '🦇',
        primitive: 'tile_zone',
        rule: { bloodPoolSpreadsOnBleed: true, healTeamFromBloodPool: true },
        desc: '血池格每结算流血向邻格扩张，并为最低血队友回血。',
        synergyHook: '噬喉牙将敌人拖入血池格时，触发免费血链虹吸。'
      },
      {
        idx: 2, id: 'vamp_s2_hemorrhage_clock', zh: '凝血丧钟引爆', en: 'Hemorrhage Toll Clock', nameEn: 'Hemorrhage Toll Clock', icon: '💢',
        primitive: 'delayed_bomb',
        rule: { clotBombSpreadsBleedToAll: true, detonateWhenVampLowHp: true },
        desc: '自身血跌破40%瞬间，提前引爆全场凝血咒并泼流血。',
        synergyHook: '主动透支血线即可精准掌控凝血丧钟引爆时机。'
      },
      {
        idx: 3, id: 'vamp_s2_nosferatu_swarm', zh: '夜蝠化身全排袭', en: 'Nosferatu Swarm Raid', nameEn: 'Nosferatu Swarm Raid', icon: '🌑',
        primitive: 'stance_shift',
        rule: { batSwarmDodgeMelee: true, swarmBiteHitsAllLinked: true },
        desc: '蝠群虚化态咬击命中全部血链敌人，且无视站位限制。',
        synergyHook: '蝠群后撤至4号位时，原1号位留2回合血池格。'
      },
      {
        idx: 4, id: 'vamp_s2_execution_overdraft', zh: '死境透支处决', en: 'Death\'s Door Overdraft', nameEn: 'Death\'s Door Overdraft', icon: '⚰️',
        primitive: 'range_rewrite',
        rule: { overdraftExecuteIgnoreShield: true, refundHpOnKillPct: 30 },
        desc: '低血透支改写为无视盾斩杀，击杀回30%血并续血链。',
        synergyHook: '斩杀后原目标凝血定时咒转移给剩余最高血敌。'
      },
    ],
  };

  const _PRIM_EN_DESC = {
    tile_zone: 'Upgrades battlefield tile zones with wider reach and extended duration.',
    rank_disrupt: 'Turns forced push/pull movement into multi-trigger hazard & root combos.',
    delayed_bomb: 'Accelerates delayed explosive fuses and chains splash status effects.',
    unit_link: 'Expands tactical unit tethers to mirror buffs, cleanses, or damage.',
    stance: 'Unlocks an upgraded combat stance that rewrites core skill behavior.',
    torch_trade: 'Converts Torch light swings into high-impact tactical tempo advantages.',
  };

  function _enTitleFromS2Id(id) {
    const clean = String(id || '').replace(/^[a-z0-9]+_s2_/, '');
    return clean.split('_').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  function _attachEnStage2(node) {
    if (!node || typeof node !== 'object') return node;
    if (!node.en) node.en = _enTitleFromS2Id(node.id);
    if (!node.enDesc) {
      const ruleKeys = node.rule ? Object.keys(node.rule).slice(0, 2).map((k) => k.replace(/([A-Z])/g, ' $1').trim()).join(', ') : '';
      node.enDesc = (_PRIM_EN_DESC[node.primitive] || 'Awakens an exclusive Stage-2 battlefield mechanic.') + (ruleKeys ? (' [' + ruleKeys + ']') : '');
    }
    if (!node.enSynergyHook) {
      node.enSynergyHook = 'Synergizes with Stage-1 mutation to trigger ' + node.en + ' battlefield combos.';
    }
    return node;
  }

  function getHeroStage2List(heroId) {
    if (!heroId || !Object.prototype.hasOwnProperty.call(HERO_STAGE2_AWAKENINGS_B1, heroId)) return [];
    return HERO_STAGE2_AWAKENINGS_B1[heroId];
  }

  function resolveComboSynergy(heroId, s1Spec, s2Idx) {
    const s2List = getHeroStage2List(heroId);
    const s2 = s2List[Number(s2Idx) || 0] || null;
    if (!s1Spec || !s2) return null;
    return {
      comboId: s1Spec.id + '__x__' + s2.id,
      heroId,
      stage1Id: s1Spec.id,
      stage1Zh: s1Spec.zh,
      stage2Id: s2.id,
      stage2Zh: s2.zh,
      title: s1Spec.zh + ' × ' + s2.zh,
      combinedDesc: s1Spec.desc + ' ｜ ' + s2.desc + ' ｜ ' + s2.synergyHook,
      primitives: [s1Spec.structKind, s2.primitive],
      rule: Object.assign({}, s1Spec.mutation || {}, s2.rule || {}),
    };
  }

  Object.keys(HERO_STAGE2_AWAKENINGS_B1).forEach((hk) => { (HERO_STAGE2_AWAKENINGS_B1[hk] || []).forEach(_attachEnStage2); });

  const api = {
    VERSION: 'm4_r83_stage2_b1_125combos',
    HERO_STAGE2_AWAKENINGS_B1,
    getHeroStage2List,
    resolveComboSynergy,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDEvoStage2B1 = api;
})(typeof window !== 'undefined' ? window : globalThis);
