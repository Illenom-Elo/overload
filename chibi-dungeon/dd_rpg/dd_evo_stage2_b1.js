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
        idx: 0, id: 'whale_s2_abyssal_fortress', zh: '深渊潮堡觉醒', icon: '🏰',
        primitive: 'tile_zone',
        rule: { expandTileZoneAdj: 'tide_wall', durBonus: 1 },
        desc: '【二阶觉醒】布设潮墙格时同步向左右相邻我方格位扩散潮墙，且持续延长1回合。',
        synergyHook: '与一阶结构突变联动：潮墙格触发反震击退时，同时引爆目标脚下潜冰雷或刷新同潮护链。'
      },
      {
        idx: 1, id: 'whale_s2_maelstrom_anchor', zh: '海眼锚定觉醒', icon: '⚓',
        primitive: 'rank_disrupt',
        rule: { pullTriggersTileZoneTwice: true, rootOnPull: 1 },
        desc: '【二阶觉醒】鲸鱼所有拖拽/击退强制触发目标沿途经过的全部格位陷阱，并附加1回合定身。',
        synergyHook: '与一阶结构突变联动：漩涡拖阵或鲸尾推击把敌人送入我方潮墙/敌方陷阱时立即双次结算。'
      },
      {
        idx: 2, id: 'whale_s2_glacier_chain_detonate', zh: '永冻连环引爆', icon: '❄️',
        primitive: 'delayed_bomb',
        rule: { bombSpreadFreezeAdj: true, detonateOnGuardStrike: true },
        desc: '【二阶觉醒】潜冰延迟雷在受护队友挨打时提前共鸣引爆，并将冻结扩散至相邻两格敌人。',
        synergyHook: '与一阶结构突变联动：任何一阶技命中带引信敌人时，引信倒计时-1并附加1层寒霜。'
      },
      {
        idx: 3, id: 'whale_s2_martyr_tideshare', zh: '沧海共命圣契', icon: '⛓️',
        primitive: 'unit_link',
        rule: { linkCleanseToEnemy: true, maxLinks: 2 },
        desc: '【二阶觉醒】同潮承伤链可同时绑定2名队友，鲸鱼代承的异常状态自动反弹给攻击者。',
        synergyHook: '与一阶结构突变联动：全阵净潮域或潮墙触发时，为所有连结队友同步刷新1回合护盾。'
      },
      {
        idx: 4, id: 'whale_s2_leviathan_vanguard', zh: '利维坦换阵压制', icon: '🐋',
        primitive: 'range_rewrite',
        rule: { freeShiftToRank1: true, ignoreEnemyGuard: true },
        desc: '【二阶觉醒】鲸鱼任意技能施放后可自由切回1号位，且在1号位出手无视敌方护卫与反击。',
        synergyHook: '与一阶结构突变联动：换位至1号位瞬间自动在脚下补种1回合微型潮墙格。'
      },
    ],
    gpt_dragon: [
      {
        idx: 0, id: 'dragon_s2_stratosphere_reign', zh: '平流层制空权', icon: '🦅',
        primitive: 'stance_shift',
        rule: { airborneExtendTurns: 1, airborneAllSkillsRanged: true },
        desc: '【二阶觉醒】滞空态下龙娘全部技能改写为无视前排格挡的高空投射，并额外免疫1次远程集火。',
        synergyHook: '与一阶结构突变联动：滞空期间每次龙息自动将熔岩格蔓延至敌方相邻空位。'
      },
      {
        idx: 1, id: 'dragon_s2_cataclysm_touchdown', zh: '陨星贯地俯冲', icon: '☄️',
        primitive: 'stance_shift',
        rule: { diveDetonatesAllEnemyTiles: true, diveShuffleEnemies: true },
        desc: '【二阶觉醒】从滞空态切回俯冲落地时，一次性引爆敌方全场熔岩格并强制洗牌敌方站位。',
        synergyHook: '与一阶结构突变联动：落地眩晕命中带余烬核敌人时，额外将其推入相邻格触发连锁爆燃。'
      },
      {
        idx: 2, id: 'dragon_s2_caldera_sea', zh: '火山口焦土阵', icon: '🌋',
        primitive: 'tile_zone',
        rule: { magmaPersistOnDetonate: true, meltEnemyProt: 15 },
        desc: '【二阶觉醒】熔岩格与熔壳格引爆后保留1回合余烬地表，站立其上的敌人护甲归零。',
        synergyHook: '与一阶结构突变联动：龙威碎阵吼洗牌敌方站位时，每名踩过熔岩格的敌人额外吃1层灼烧。'
      },
      {
        idx: 3, id: 'dragon_s2_supernova_fuse', zh: '超新星连环核', icon: '💣',
        primitive: 'delayed_bomb',
        rule: { bombChainReplantOnKill: true, detonateOnStanceSwap: true },
        desc: '【二阶觉醒】龙娘切换滞空/落地形态瞬间立刻引爆场上全部余烬核，击杀目标后自动向相邻敌续埋新核。',
        synergyHook: '与一阶结构突变联动：任何一阶技触发推拉或洗牌时，同步引爆路径上所有延迟核。'
      },
      {
        idx: 4, id: 'dragon_s2_sovereign_roar_break', zh: '龙皇威压破警', icon: '👑',
        primitive: 'rank_disrupt',
        rule: { roarInterruptsBossTelegraph: true, forceEnemyBacklineFront: true },
        desc: '【二阶觉醒】龙威吼与俯冲命中蓄力中的Boss/精英直接强打断预告，并将敌方4号位拖至1号位。',
        synergyHook: '与一阶结构突变联动：打断敌人预告后龙娘立刻免费升空进入滞空态。'
      },
    ],
    claude_flame: [
      {
        idx: 0, id: 'flame_s2_solar_arbitrage', zh: '日曜火把套利', icon: '☀️',
        primitive: 'torch_trade',
        rule: { torchBurnRefundOnKill: 20, ignoreProtAlwaysAtHighTorch: true },
        desc: '【二阶觉醒】燃烧火把击杀目标时立刻返还20点全局火把，火把≥70时全队攻技无视敌方护卫。',
        synergyHook: '与一阶结构突变联动：燃炬破甲罚或延时圣火葬引爆后自动在目标格留存日冕灼烧格。'
      },
      {
        idx: 1, id: 'flame_s2_martyr_lighthouse', zh: '燃血灯塔觉醒', icon: '🗼',
        primitive: 'torch_trade',
        rule: { bloodIgniteGrantsTeamShield: true, cleanseStealthAndMark: true },
        desc: '【二阶觉醒】燃血点亮火把时，消耗的自身生命等额转化为全队护盾，并标记所有被破除潜行的敌人。',
        synergyHook: '与一阶结构突变联动：暖炉共明链每转化一次火把，同步为最脆队友解除1层异常。'
      },
      {
        idx: 2, id: 'flame_s2_corona_sanctum', zh: '日冕圣域格网', icon: '🌻',
        primitive: 'tile_zone',
        rule: { solarTileSpreadsOnTurnEnd: true, blindInSolarTile: true },
        desc: '【二阶觉醒】敌方脚下的日冕格每回合末向未占用的相邻格蔓延1格，身处其中的敌人必吃致盲。',
        synergyHook: '与一阶结构突变联动：焚书或齐燃命中日冕格内目标时，火把额外+10且引爆灼烧。'
      },
      {
        idx: 3, id: 'flame_s2_pyre_judgement', zh: '圣火审判引信', icon: '⏳',
        primitive: 'delayed_bomb',
        rule: { pyreDetonateAtTorchThreshold: 85, splashAllAtHighTorch: true },
        desc: '【二阶觉醒】当全局火把被拉升至≥85瞬间，全场圣火引信立刻提前引爆并波及敌方全体。',
        synergyHook: '与一阶结构突变联动：燃血照拉高火把可直接手动引爆上一回合埋下的圣火葬。'
      },
      {
        idx: 4, id: 'flame_s2_hearth_covenant', zh: '炉火共明血契', icon: '🕯️',
        primitive: 'unit_link',
        rule: { linkSharesTorchHeal: true, preventAfflictionOnce: true },
        desc: '【二阶觉醒】共明链队友压力触顶时消耗30点火把强行抵消一次崩溃，并将压力反向倾泻给敌方前排。',
        synergyHook: '与一阶结构突变联动：暖炉共明链激活期间，圣焰每次烧火把均同步为连结队友回血减压。'
      },
    ],
    gemini_cat: [
      {
        idx: 0, id: 'cat_s2_eclipse_paradox', zh: '日月蚀瞬切觉醒', icon: '🌗',
        primitive: 'stance_shift',
        rule: { dualStanceFreeFollowup: true, alternateStanceBonusEffect: 'strip_buffs' },
        desc: '【二阶觉醒】昼阳态与夜幕态交替切换的当回合，自动剥除目标全部增益并允许再位移1格。',
        synergyHook: '与一阶结构突变联动：昼阳穿刺后切夜幕隐匿瞬间，在原格自动留下星影替身格。'
      },
      {
        idx: 1, id: 'cat_s2_astral_decoy_maze', zh: '星影替身迷宫', icon: '✨',
        primitive: 'tile_zone',
        rule: { decoyAbsorbsAndCounters: true, swapEnemyOnDecoyBreak: true },
        desc: '【二阶觉醒】双相步留下的星影替身格被敌方击碎时，强制将攻击者与敌方4号位互换站位。',
        synergyHook: '与一阶结构突变联动：替身格破碎瞬间自动在攻击者脚下补埋1回合维度折叠雷。'
      },
      {
        idx: 2, id: 'cat_s2_singularity_fold', zh: '奇点折叠延时核', icon: '🌌',
        primitive: 'delayed_bomb',
        rule: { foldBombPullsAllToCenter: true, detonateTriggersEchoLink: true },
        desc: '【二阶觉醒】维度折叠雷引爆时将敌方1号与4号位同时拉向中排2–3号位，并触发星索链共鸣。',
        synergyHook: '与一阶结构突变联动：昼阳贯刺命中带折叠雷目标时，直接将引信转化为双目标穿透引爆。'
      },
      {
        idx: 3, id: 'cat_s2_twin_constellation', zh: '双子星图共鸣链', icon: '🔗',
        primitive: 'unit_link',
        rule: { linkMirrorsStunAndMark: true, linkDurationBonus: 1 },
        desc: '【二阶觉醒】双子星索链除传导元素反应外，连结双方共享标记、破甲与站位推拉效果。',
        synergyHook: '与一阶结构突变联动：对星索链任一目标施放维度折叠雷，另一目标同步获得同款引信。'
      },
      {
        idx: 4, id: 'cat_s2_horizon_piercer', zh: '视界全图贯刺', icon: '☄️',
        primitive: 'range_rewrite',
        rule: { allSkillsIgnoreStealthAndGuard: true, nightBacklineExecute: true },
        desc: '【二阶觉醒】夜幕态下全技能无视敌方潜行与护卫，昼阳态下贯刺改写为贯穿1+2+3号位三格。',
        synergyHook: '与一阶结构突变联动：每次全图贯刺命中2名以上敌人后自动切换至另一形态备战。'
      },
    ],
    grok_vamp: [
      {
        idx: 0, id: 'vamp_s2_crimson_pact_lord', zh: '猩红血契领主', icon: '🩸',
        primitive: 'unit_link',
        rule: { allowDualBloodLinks: true, redirectFatalToLinkedEnemy: true },
        desc: '【二阶觉醒】鲜血链接上限提升至2名敌人；吸血鬼触发死门伤害时强制由血链目标代承一次。',
        synergyHook: '与一阶结构突变联动：燃血牙拖拽目标或血池格流血跳字时，双血链同步回血。'
      },
      {
        idx: 1, id: 'vamp_s2_sanguine_lake', zh: '永夜血湖领域', icon: '🦇',
        primitive: 'tile_zone',
        rule: { bloodPoolSpreadsOnBleed: true, healTeamFromBloodPool: true },
        desc: '【二阶觉醒】血池格内敌人每承受一次流血结算，血池自动向相邻格扩张并为我方最低血队友回血。',
        synergyHook: '与一阶结构突变联动：噬喉拽杀牙将敌人拖入血池格时，立刻触发一次免费血链虹吸。'
      },
      {
        idx: 2, id: 'vamp_s2_hemorrhage_clock', zh: '凝血丧钟引爆', icon: '💢',
        primitive: 'delayed_bomb',
        rule: { clotBombSpreadsBleedToAll: true, detonateWhenVampLowHp: true },
        desc: '【二阶觉醒】当吸血鬼自身血量跌破40%瞬间，敌方身上全部凝血定时咒立即提前引爆并向全场泼洒流血。',
        synergyHook: '与一阶结构突变联动：主动透支自身生命压血线即可精准掌控凝血丧钟的引爆时机。'
      },
      {
        idx: 3, id: 'vamp_s2_nosferatu_swarm', zh: '夜蝠化身全排袭', icon: '🌑',
        primitive: 'stance_shift',
        rule: { batSwarmDodgeMelee: true, swarmBiteHitsAllLinked: true },
        desc: '【二阶觉醒】蝠群虚化态下咬击自动同步命中所有处于鲜血链接中的敌人，且无视站位限制。',
        synergyHook: '与一阶结构突变联动：蝠群后撤至4号位时，在原地1号位自动留下2回合血池陷落格。'
      },
      {
        idx: 4, id: 'vamp_s2_execution_overdraft', zh: '死境透支处决', icon: '⚰️',
        primitive: 'range_rewrite',
        rule: { overdraftExecuteIgnoreShield: true, refundHpOnKillPct: 30 },
        desc: '【二阶觉醒】吸血鬼低血透支技改写为无视护盾的斩杀咬击，击杀目标立刻回复30%最大生命并续接血链。',
        synergyHook: '与一阶结构突变联动：斩杀触发后自动将原目标的凝血定时咒转移给剩余最高血敌人。'
      },
    ],
  };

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

  const api = {
    VERSION: 'm4_r83_stage2_b1_125combos',
    HERO_STAGE2_AWAKENINGS_B1,
    getHeroStage2List,
    resolveComboSynergy,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDEvoStage2B1 = api;
})(typeof window !== 'undefined' ? window : globalThis);
