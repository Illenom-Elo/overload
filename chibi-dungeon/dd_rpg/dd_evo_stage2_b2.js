/* ============================================================================
 * dd_evo_stage2_b2.js — M4_R84 Full 5x5=25 Evolution Restoration (B2: 5 Heroes)
 * Heroes: sd_seed, minimax_conch, kimi_moon, glm_fox, wenxin_antique
 * 5 Heroes x 5 Exclusive Stage-1 Structural Mutations x 5 Hero-Exclusive
 * Stage-2 Ultimate Awakenings = 125/125 Zero-Homogenization Combos!
 * HARD INVARIANTS:
 *   - ZERO shared cross-hero Stage-2 templates (25/25 unique Stage-2 IDs & names)
 *   - ZERO dmgMul, ZERO critAdd, ZERO cdRed, ZERO dmgPct pure stat pads
 * ============================================================================ */
(function (global) {
  'use strict';

  const HERO_STAGE2_AWAKENINGS_B2 = {
    sd_seed: [
      {
        idx: 0, id: 'sd_s2_supergrid_cascade', zh: '超导格网级联', icon: '⚡',
        primitive: 'tile_zone',
        rule: { superconductChainAllEnemyTiles: true, refreshTileOnReaction: true },
        desc: '任意敌触发元素反应时，全场超导地表放电且持续+1。',
        synergyHook: '极性弹换1/4号位瞬间，双超导地表二次连爆。'
      },
      {
        idx: 1, id: 'sd_s2_neuro_quarantine', zh: '神经隔离封锁域', icon: '🕸️',
        primitive: 'tile_zone',
        rule: { webBlocksBossMoveAndBuff: true, spreadBlightOnBlockedMove: true },
        desc: '毒网升为隔离域，敌换位或上增益失败向邻格溅剧毒。',
        synergyHook: '毒网与超导格并存时，站立敌回合末必吃麻痹。'
      },
      {
        idx: 2, id: 'sd_s2_pandemic_reactor', zh: '瘟疫反应堆核心', icon: '🧪',
        primitive: 'delayed_bomb',
        rule: { plagueBombCopiesAllDotsAndBombs: true, detonateOnReaction: true },
        desc: '目标触发反应时提前爆瘟疫罐，全持续异常复至邻格。',
        synergyHook: '导电链传导反应瞬间，连环引爆链上全部瘟疫罐。'
      },
      {
        idx: 3, id: 'sd_s2_magnetic_inversion', zh: '磁极逆转全排换', icon: '🧲',
        primitive: 'rank_disrupt',
        rule: { polarityInvertFullLineup: true, triggerAllTileZonesOnSwap: true },
        desc: '极性反转弹将敌1–4号位整体倒序翻转，结算全部地表。',
        synergyHook: '翻转后在敌新1号与4号位各补1回合超导地表。'
      },
      {
        idx: 4, id: 'sd_s2_arc_conduit_web', zh: '电弧全域导电网', icon: '🔋',
        primitive: 'unit_link',
        rule: { conductorLinksUpToThree: true, mirrorStatusDurationPlus1: true },
        desc: '导电链扩至串联3敌，链上元素反应沿电网向两端传导。',
        synergyHook: '链上目标吃瘟疫罐或超导格时，其余连结敌同吃。'
      },
    ],
    minimax_conch: [
      {
        idx: 0, id: 'mmx_s2_grand_amphitheater', zh: '深海剧场全阵音域', icon: '🐚',
        primitive: 'tile_zone',
        rule: { resonanceStageCoversTwoRanks: true, allyActEchoesHeal: true },
        desc: '共鸣音域扩至相邻双格，格内队友出手触发群体减压。',
        synergyHook: '强弱拍切换瞬间，音域内队友获1回合反击或盾。'
      },
      {
        idx: 1, id: 'mmx_s2_symphony_tempo', zh: '交响强弱双拍律', icon: '🎵',
        primitive: 'stance_shift',
        rule: { forteStripsEnemyShield: true, pianoCleansesAllDots: true },
        desc: '强拍震碎敌盾与护卫；弱拍清全队1层流血/剧毒/灼烧。',
        synergyHook: '每次强弱拍切换，敌延迟和弦倒计时-1并回响。'
      },
      {
        idx: 2, id: 'mmx_s2_siren_undertow', zh: '海妖暗流双拽阵', icon: '🌊',
        primitive: 'rank_disrupt',
        rule: { sirenPullsBack2ToFront: true, stunIfPulledIntoZone: true },
        desc: '海妖寒潮将敌后排双格拽至前排，入地形格眩晕1回合。',
        synergyHook: '诱潮拉阵后在敌新前排脚下埋1回合延迟和弦。'
      },
      {
        idx: 3, id: 'mmx_s2_eternal_encore_bell', zh: '永续安可和弦钟', icon: '🔔',
        primitive: 'delayed_bomb',
        rule: { chordBombTriggersTwice: true, echoHealsLinkedAlly: true },
        desc: '延迟和弦引爆回放2次元素技，并为和声链回血减压。',
        synergyHook: '音域内队友触发元素反应，直接引爆全延迟和弦。'
      },
      {
        idx: 4, id: 'mmx_s2_chorus_soul_link', zh: '潮汐合唱共鸣链', icon: '🎼',
        primitive: 'unit_link',
        rule: { harmonyLinkSharesFreeAction: true, preventStressCrit: true },
        desc: '和声链队友免疫压力暴击，切换强弱拍同步获盾净化。',
        synergyHook: '连结队友站入音域格时，双方全增益持续+1回合。'
      },
    ],
    kimi_moon: [
      {
        idx: 0, id: 'kim_s2_eclipse_sniper_eye', zh: '月蚀全图锁喉眼', icon: '🌙',
        primitive: 'range_rewrite',
        rule: { snipeIgnoresStealthGuardAndProt: true, resetCooldownOnKill: true },
        desc: '月轮狙杀无视护卫潜行格挡，击杀悬赏目标再狙1次。',
        synergyHook: '撤步钩锁至4号位后，下发月轮狙变贯穿双目标。'
      },
      {
        idx: 1, id: 'kim_s2_death_warrant_clock', zh: '银月死刑倒计时', icon: '🎯',
        primitive: 'delayed_bomb',
        rule: { bountyBombExecutesBelow30Pct: true, transferBountyOnKill: true },
        desc: '悬赏定时印斩杀线升至30%血，斩杀转给最高血敌人。',
        synergyHook: '聚光格内敌人每回合末悬赏印倒计时额外-1。'
      },
      {
        idx: 2, id: 'kim_s2_moonbeam_spotlight', zh: '皓月全域探照阵', icon: '🔦',
        primitive: 'torch_trade',
        rule: { spotlightRevealsAllAndStripsDodge: true, torchGainOnMarkedHit: 10 },
        desc: '月光照明弹令敌全闪避归0破潜，命中聚光格回10火把。',
        synergyHook: '火把≥75时，新月封锁区扩至敌2–4号三格。'
      },
      {
        idx: 3, id: 'kim_s2_grapple_ambush', zh: '女仆钩锁背刺阵', icon: '🪝',
        primitive: 'rank_disrupt',
        rule: { grapplePullTriggersKillzone: true, grantStealthAtRank4: true },
        desc: '钩锁撤至4号位潜行1回合，被拖敌必吃沿途封锁补射。',
        synergyHook: '钩锁拖拽命中带悬赏定时印目标，立即提前引爆。'
      },
      {
        idx: 4, id: 'kim_s2_crescent_crossfire', zh: '新月交叉火力网', icon: '🌠',
        primitive: 'tile_zone',
        rule: { killzoneTriggersOnAllyPush: true, applyBleedAndMarkOnSnap: true },
        desc: '月轮封锁区在敌被推拉进出时补射，附流血与悬赏标。',
        synergyHook: '封锁区补射触发斩杀时，原地免费续铺2回合。'
      },
    ],
    glm_fox: [
      {
        idx: 0, id: 'fox_s2_blackout_thesis', zh: '绝暗熄灯终章域', icon: '🦊',
        primitive: 'torch_trade',
        rule: { darkLectureSilencesTwoTurns: true, stealthPersistsOnAttack: true },
        desc: '低光≤35出手不破潜行，后排双格沉默延长至2回合。',
        synergyHook: '低光潜行埋设的狐火咒引爆时额外附加全场致盲。'
      },
      {
        idx: 1, id: 'fox_s2_nine_tail_inferno', zh: '九尾狐火连环咒', icon: '🔥',
        primitive: 'delayed_bomb',
        rule: { foxfireSpreadsOnDetonate: true, drainTorchOnDetonate: -10 },
        desc: '狐火咒引爆压暗10火把，向邻敌传染1回合次生狐火。',
        synergyHook: '点穴步将带咒目标推至队尾，立刻引爆并冻结。'
      },
      {
        idx: 2, id: 'fox_s2_soul_archive_link', zh: '九尾秘典夺魂链', icon: '⛓️',
        primitive: 'unit_link',
        rule: { soulLinkStealsShieldAndCounter: true, mirrorStressToLinked: true },
        desc: '窃魂链除窃增益外，同步夺取敌盾/反击并转嫁压力。',
        synergyHook: '窃魂链期间迷雾反击冻结命中，吸干其全部护盾。'
      },
      {
        idx: 3, id: 'fox_s2_phantom_mist_domain', zh: '幽影迷雾冰封域', icon: '🌫️',
        primitive: 'tile_zone',
        rule: { foxMistCoversBackTwoRanks: true, counterFreezePiercesRes: true },
        desc: '幽影迷雾格覆我方3–4号双格，落空反手冻结无视抗性。',
        synergyHook: '反手冻结触发瞬间，自动向攻击者补埋狐火咒。'
      },
      {
        idx: 4, id: 'fox_s2_frost_meridian_break', zh: '寒霜封脉错位掌', icon: '❄️',
        primitive: 'rank_disrupt',
        rule: { acupointBlocksEnemyTelegraph: true, pushTriggersAllTraps: true },
        desc: '寒霜点穴打断蓄力预告并封脉1回合，击退触发全陷阱。',
        synergyHook: '打断预告后立刻刷新狐娘潜行与1回合迷雾格。'
      },
    ],
    wenxin_antique: [
      {
        idx: 0, id: 'wnx_s2_blue_white_cataclysm', zh: '青花碎玉破釜阵', icon: '💥',
        primitive: 'stance_shift',
        rule: { shatteredAllSkillsIgnoreProt: true, shatterDeploysThreeCaltrops: true },
        desc: '碎瓷态全技无视甲与盾，切入瞬间敌1–3号铺碎瓷尖刺。',
        synergyHook: '碎瓷态闷烧雷引爆时同步触发全部碎瓷尖刺格。'
      },
      {
        idx: 1, id: 'wnx_s2_imperial_glaze_bastion', zh: '官窑金缮不破阵', icon: '🏺',
        primitive: 'stance_shift',
        rule: { intactGlazeGrantsTeamShield: true, cleanseConvertsToGuard: true },
        desc: '切回完好态每清1层异常赐全队盾，并护卫2脆皮队友。',
        synergyHook: '完好态鉴宝镖剥除的敌方增益直接转为釉面盾。'
      },
      {
        idx: 2, id: 'wnx_s2_porcelain_minefield', zh: '碎瓷剑冢尖刺阵', icon: '💠',
        primitive: 'tile_zone',
        rule: { caltropsRootAndBleedStack: true, persistTwoTriggers: true },
        desc: '碎瓷尖刺格可连触2次不消散，踩踏叠流血并定身。',
        synergyHook: '敌在碎瓷格内吃闷烧雷引爆，触发双倍流血结算。'
      },
      {
        idx: 3, id: 'wnx_s2_dragon_kiln_detonator', zh: '龙窑千度闷烧核', icon: '🔥',
        primitive: 'delayed_bomb',
        rule: { kilnBombShattersAllShields: true, stunAdjOnDetonate: true },
        desc: '闷烧雷引爆清空目标及邻格全盾，并令主目标与邻敌晕。',
        synergyHook: '文心切入碎瓷态瞬间，立即手动引爆全闷烧雷。'
      },
      {
        idx: 4, id: 'wnx_s2_collector_pierce_seal', zh: '鉴宝封脉贯阵术', icon: '🎯',
        primitive: 'range_rewrite',
        rule: { appraiseStripsAllPositives: true, pierceAllMarkedEnemies: true },
        desc: '鉴宝镖额外穿透全带标或碎瓷格敌，清空护卫与反击。',
        synergyHook: '每剥离1个敌方增益，脚下补撒1回合碎瓷尖刺。'
      },
    ],
  };

  function getHeroStage2List(heroId) {
    if (!heroId || !Object.prototype.hasOwnProperty.call(HERO_STAGE2_AWAKENINGS_B2, heroId)) return [];
    return HERO_STAGE2_AWAKENINGS_B2[heroId];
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
    VERSION: 'm4_r84_stage2_b2_125combos',
    HERO_STAGE2_AWAKENINGS_B2,
    getHeroStage2List,
    resolveComboSynergy,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDEvoStage2B2 = api;
})(typeof window !== 'undefined' ? window : globalThis);
