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
        desc: '【二阶觉醒】任意敌人触发元素反应时，敌方全场超导地表同步放电并延长1回合持续时间。',
        synergyHook: '与一阶结构突变联动：极性换位弹调换1/4号位瞬间，双格超导地表直接二次连锁引爆。'
      },
      {
        idx: 1, id: 'sd_s2_neuro_quarantine', zh: '神经隔离封锁域', icon: '🕸️',
        primitive: 'tile_zone',
        rule: { webBlocksBossMoveAndBuff: true, spreadBlightOnBlockedMove: true },
        desc: '【二阶觉醒】封锁毒网升级为隔离域，敌方试图换位或上增益失败时立即向相邻格溅射剧毒。',
        synergyHook: '与一阶结构突变联动：毒网封锁格与超导格并存时，站立其中的敌人回合末必吃麻痹。'
      },
      {
        idx: 2, id: 'sd_s2_pandemic_reactor', zh: '瘟疫反应堆核心', icon: '🧪',
        primitive: 'delayed_bomb',
        rule: { plagueBombCopiesAllDotsAndBombs: true, detonateOnReaction: true },
        desc: '【二阶觉醒】瘟疫延时罐在目标触发元素反应时提前引爆，并将目标全部持续异常复制给左右邻格。',
        synergyHook: '与一阶结构突变联动：过载导电链传导反应瞬间，直接连环引爆链上所有瘟疫延时罐。'
      },
      {
        idx: 3, id: 'sd_s2_magnetic_inversion', zh: '磁极逆转全排换', icon: '🧲',
        primitive: 'rank_disrupt',
        rule: { polarityInvertFullLineup: true, triggerAllTileZonesOnSwap: true },
        desc: '【二阶觉醒】相位极性反转弹改写为将敌方1–4号位整体倒序翻转，并强制结算所有格位地表。',
        synergyHook: '与一阶结构突变联动：翻转站位后自动在敌方新1号与4号位各补铺1回合超导地表。'
      },
      {
        idx: 4, id: 'sd_s2_arc_conduit_web', zh: '电弧全域导电网', icon: '🔋',
        primitive: 'unit_link',
        rule: { conductorLinksUpToThree: true, mirrorStatusDurationPlus1: true },
        desc: '【二阶觉醒】过载导电链可扩展至串联3名敌人，链上任意元素反应自动沿电网向两端传导。',
        synergyHook: '与一阶结构突变联动：链上任意目标被瘟疫罐或超导格命中时，其余连结敌人同步吃同元素。'
      },
    ],
    minimax_conch: [
      {
        idx: 0, id: 'mmx_s2_grand_amphitheater', zh: '深海剧场全阵音域', icon: '🐚',
        primitive: 'tile_zone',
        rule: { resonanceStageCoversTwoRanks: true, allyActEchoesHeal: true },
        desc: '【二阶觉醒】共鸣音域格扩展覆盖相邻双格，站在音域内的队友每次出手自动触发群体减压回响。',
        synergyHook: '与一阶结构突变联动：强弱拍切换瞬间，音域格内全体队友同步获得1回合反击或护盾。'
      },
      {
        idx: 1, id: 'mmx_s2_symphony_tempo', zh: '交响强弱双拍律', icon: '🎵',
        primitive: 'stance_shift',
        rule: { forteStripsEnemyShield: true, pianoCleansesAllDots: true },
        desc: '【二阶觉醒】强拍形态出手直接震碎敌方护盾与护卫，弱拍形态出手清除全队1层流血/剧毒/灼烧。',
        synergyHook: '与一阶结构突变联动：每次强弱拍交替切换时，敌方身上延迟和弦倒计时-1并立即回响。'
      },
      {
        idx: 2, id: 'mmx_s2_siren_undertow', zh: '海妖暗流双拽阵', icon: '🌊',
        primitive: 'rank_disrupt',
        rule: { sirenPullsBack2ToFront: true, stunIfPulledIntoZone: true },
        desc: '【二阶觉醒】海妖寒潮回响将敌方后排双格强拽至前排，若拉入任意敌方地形格则附加1回合眩晕。',
        synergyHook: '与一阶结构突变联动：诱潮拉阵后自动在敌方新前排脚下埋设1回合延迟和弦。'
      },
      {
        idx: 3, id: 'mmx_s2_eternal_encore_bell', zh: '永续安可和弦钟', icon: '🔔',
        primitive: 'delayed_bomb',
        rule: { chordBombTriggersTwice: true, echoHealsLinkedAlly: true },
        desc: '【二阶觉醒】延迟和弦引爆时自动回放两次海螺元素技效果，并同步为和声链队友回血减压。',
        synergyHook: '与一阶结构突变联动：音域格内队友触发元素反应时，直接引爆敌方全部延迟和弦。'
      },
      {
        idx: 4, id: 'mmx_s2_chorus_soul_link', zh: '潮汐合唱共鸣链', icon: '🎼',
        primitive: 'unit_link',
        rule: { harmonyLinkSharesFreeAction: true, preventStressCrit: true },
        desc: '【二阶觉醒】和声共鸣链使连结队友免疫压力暴击，且海螺切换强弱拍时队友同步获得护盾与净化。',
        synergyHook: '与一阶结构突变联动：连结队友站入音域格时，双方共享全部增益持续时间+1回合。'
      },
    ],
    kimi_moon: [
      {
        idx: 0, id: 'kim_s2_eclipse_sniper_eye', zh: '月蚀全图锁喉眼', icon: '🌙',
        primitive: 'range_rewrite',
        rule: { snipeIgnoresStealthGuardAndProt: true, resetCooldownOnKill: true },
        desc: '【二阶觉醒】月轮狙杀完全无视护卫、潜行与格挡，击杀带悬赏印目标立即刷新本回合再狙一次。',
        synergyHook: '与一阶结构突变联动：撤步钩锁换位至4号位后，下一发月轮狙杀自动变为贯穿双目标。'
      },
      {
        idx: 1, id: 'kim_s2_death_warrant_clock', zh: '银月死刑倒计时', icon: '🎯',
        primitive: 'delayed_bomb',
        rule: { bountyBombExecutesBelow30Pct: true, transferBountyOnKill: true },
        desc: '【二阶觉醒】悬赏定时印斩杀线扩展至目标30%血量，斩杀成功后自动将定时印转移给敌方最高血单位。',
        synergyHook: '与一阶结构突变联动：月光聚光格内的敌人每回合末悬赏定时印倒计时额外-1。'
      },
      {
        idx: 2, id: 'kim_s2_moonbeam_spotlight', zh: '皓月全域探照阵', icon: '🔦',
        primitive: 'torch_trade',
        rule: { spotlightRevealsAllAndStripsDodge: true, torchGainOnMarkedHit: 10 },
        desc: '【二阶觉醒】月光信号照明弹令敌方全体闪避归零并破除潜行，我方命中聚光格敌人回复10点全局火把。',
        synergyHook: '与一阶结构突变联动：高火把≥75时，新月弹幕封锁区覆盖范围扩大至敌方2–4号三格。'
      },
      {
        idx: 3, id: 'kim_s2_grapple_ambush', zh: '女仆钩锁背刺阵', icon: '🪝',
        primitive: 'rank_disrupt',
        rule: { grapplePullTriggersKillzone: true, grantStealthAtRank4: true },
        desc: '【二阶觉醒】撤步钩锁撤至4号位自动进入1回合潜行，被拖前的敌人必触发沿途月轮封锁区补射。',
        synergyHook: '与一阶结构突变联动：钩锁拖拽命中带悬赏定时印的目标时，直接提前引爆定时印。'
      },
      {
        idx: 4, id: 'kim_s2_crescent_crossfire', zh: '新月交叉火力网', icon: '🌠',
        primitive: 'tile_zone',
        rule: { killzoneTriggersOnAllyPush: true, applyBleedAndMarkOnSnap: true },
        desc: '【二阶觉醒】月轮封锁区在敌方被任何队友推拉进出时均自动补射，命中附加流血与悬赏标记。',
        synergyHook: '与一阶结构突变联动：封锁区补射触发斩杀时，立即在原地免费续铺2回合月轮封锁区。'
      },
    ],
    glm_fox: [
      {
        idx: 0, id: 'fox_s2_blackout_thesis', zh: '绝暗熄灯终章域', icon: '🦊',
        primitive: 'torch_trade',
        rule: { darkLectureSilencesTwoTurns: true, stealthPersistsOnAttack: true },
        desc: '【二阶觉醒】熄灯学术讲座压暗火把后，狐娘在低光≤35环境下出手不破潜行，且后排双格沉默延至2回合。',
        synergyHook: '与一阶结构突变联动：低光潜行状态下埋设的狐火延时咒引爆时额外附加全场致盲。'
      },
      {
        idx: 1, id: 'fox_s2_nine_tail_inferno', zh: '九尾狐火连环咒', icon: '🔥',
        primitive: 'delayed_bomb',
        rule: { foxfireSpreadsOnDetonate: true, drainTorchOnDetonate: -10 },
        desc: '【二阶觉醒】狐火延时咒引爆时压暗10点火把并向相邻敌人传染一枚1回合次生狐火咒。',
        synergyHook: '与一阶结构突变联动：点穴错位步将带咒目标推至队尾时，立刻引爆狐火咒并冻结队尾。'
      },
      {
        idx: 2, id: 'fox_s2_soul_archive_link', zh: '九尾秘典夺魂链', icon: '⛓️',
        primitive: 'unit_link',
        rule: { soulLinkStealsShieldAndCounter: true, mirrorStressToLinked: true },
        desc: '【二阶觉醒】九尾窃魂链除窃取敌方增益外，同步夺取敌方护盾与反击姿态并转嫁我方压力。',
        synergyHook: '与一阶结构突变联动：窃魂链存在期间，迷雾格反击冻结命中目标时同步吸干其全部护盾。'
      },
      {
        idx: 3, id: 'fox_s2_phantom_mist_domain', zh: '幽影迷雾冰封域', icon: '🌫️',
        primitive: 'tile_zone',
        rule: { foxMistCoversBackTwoRanks: true, counterFreezePiercesRes: true },
        desc: '【二阶觉醒】幽影迷雾格覆盖我方3–4号双格，敌方攻击落空触发的反手冻结无视异常抗性。',
        synergyHook: '与一阶结构突变联动：反手冻结触发瞬间，狐娘自动向攻击者补埋一枚狐火延时咒。'
      },
      {
        idx: 4, id: 'fox_s2_frost_meridian_break', zh: '寒霜封脉错位掌', icon: '❄️',
        primitive: 'rank_disrupt',
        rule: { acupointBlocksEnemyTelegraph: true, pushTriggersAllTraps: true },
        desc: '【二阶觉醒】寒霜狐尾点穴命中蓄力敌人直接打断预告并封脉1回合，击退路径必触发全部格位陷阱。',
        synergyHook: '与一阶结构突变联动：成功打断预告后立刻为狐娘刷新潜行与1回合迷雾格。'
      },
    ],
    wenxin_antique: [
      {
        idx: 0, id: 'wnx_s2_blue_white_cataclysm', zh: '青花碎玉破釜阵', icon: '💥',
        primitive: 'stance_shift',
        rule: { shatteredAllSkillsIgnoreProt: true, shatterDeploysThreeCaltrops: true },
        desc: '【二阶觉醒】碎瓷破釜态下文心全技能无视护甲与护盾，且切入碎瓷态瞬间在敌方1–3号位铺满碎瓷尖刺格。',
        synergyHook: '与一阶结构突变联动：碎瓷态下镇窑重击埋设的闷烧雷引爆时同步触发全部碎瓷尖刺格。'
      },
      {
        idx: 1, id: 'wnx_s2_imperial_glaze_bastion', zh: '官窑金缮不破阵', icon: '🏺',
        primitive: 'stance_shift',
        rule: { intactGlazeGrantsTeamShield: true, cleanseConvertsToGuard: true },
        desc: '【二阶觉醒】切回完好釉面态时，每清除1层自身异常即为全队提供护盾，并强制护卫2名脆皮队友。',
        synergyHook: '与一阶结构突变联动：完好态下鉴宝贯阵镖剥除的敌方增益直接转化为文心釉面护盾。'
      },
      {
        idx: 2, id: 'wnx_s2_porcelain_minefield', zh: '碎瓷剑冢尖刺阵', icon: '💠',
        primitive: 'tile_zone',
        rule: { caltropsRootAndBleedStack: true, persistTwoTriggers: true },
        desc: '【二阶觉醒】碎瓷尖刺格可连续触发2次而不消散，敌人每次移入或被推拉踩踏均叠流血并定身。',
        synergyHook: '与一阶结构突变联动：敌方在碎瓷尖刺格内承受闷烧雷引爆时，额外承受双倍流血结算。'
      },
      {
        idx: 3, id: 'wnx_s2_dragon_kiln_detonator', zh: '龙窑千度闷烧核', icon: '🔥',
        primitive: 'delayed_bomb',
        rule: { kilnBombShattersAllShields: true, stunAdjOnDetonate: true },
        desc: '【二阶觉醒】镇窑闷烧雷引爆时直接清空目标及相邻格全部护盾，并使主目标与相邻敌人双双眩晕。',
        synergyHook: '与一阶结构突变联动：文心从完好态切入碎瓷态瞬间，立即手动引爆场上全部镇窑闷烧雷。'
      },
      {
        idx: 4, id: 'wnx_s2_collector_pierce_seal', zh: '鉴宝封脉贯阵术', icon: '🎯',
        primitive: 'range_rewrite',
        rule: { appraiseStripsAllPositives: true, pierceAllMarkedEnemies: true },
        desc: '【二阶觉醒】鉴宝贯阵镖改写为额外穿透场上所有带标记或站在碎瓷格内的敌人，并清空其护卫与反击。',
        synergyHook: '与一阶结构突变联动：每剥离1个敌方增益，文心立即在目标脚下补撒1回合碎瓷尖刺格。'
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
