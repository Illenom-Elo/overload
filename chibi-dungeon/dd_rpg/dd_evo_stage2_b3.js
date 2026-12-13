/* ============================================================================
 * dd_evo_stage2_b3.js — M4_R85 Full 5x5=25 Evolution Restoration (B3: 5 Heroes)
 * Heroes: longcat_hunter, llama_alpaca, mimo_jester, mistral_baguette, qwen_summon
 * Completes the FULL 15 x 5 x 5 = 375 Zero-Homogenization Skill Evolution Matrix:
 *   75 Unique Stage-1 Structural Mutations x 75 Unique Hero-Exclusive Stage-2
 *   Ultimate Awakenings = 375/375 Distinct Mechanism Combos!
 * HARD INVARIANTS:
 *   - ZERO shared cross-hero Stage-2 templates (75/75 unique Stage-2 across 15 heroes)
 *   - ZERO dmgMul, ZERO critAdd, ZERO cdRed, ZERO dmgPct pure stat pads
 * ============================================================================ */
(function (global) {
  'use strict';

  const HERO_STAGE2_AWAKENINGS_B3 = {
    longcat_hunter: [
      {
        idx: 0, id: 'lct_s2_iron_snare_network', zh: '寒铁连环捕兽网', icon: '🪤',
        primitive: 'tile_zone',
        rule: { bearTrapReplantsOnSnap: 1, trapRootBlocksBossMove: true },
        desc: '【二阶觉醒】捕兽夹触发咬合后在原地自动复位1次，且定身效果可阻断精英与Boss的换位指令。',
        synergyHook: '与一阶结构突变联动：近身猎刀把目标推入捕兽夹触发双倍流血时，立刻免费刷新1次手弩标记。'
      },
      {
        idx: 1, id: 'lct_s2_execution_crossbow', zh: '猎首破甲重弩阵', icon: '🏹',
        primitive: 'range_rewrite',
        rule: { crossbowPiercesMarkedTargets: true, ignoreGuardAndStealth: true },
        desc: '【二阶觉醒】重弩瞄准改写为无视护卫与潜行，并自动额外贯穿场上所有带标记或被定身的敌人。',
        synergyHook: '与一阶结构突变联动：贯穿命中带倒计时陷阱的目标时，直接引爆目标身上的全部流血层数。'
      },
      {
        idx: 2, id: 'lct_s2_sentinel_overwatch', zh: '守夜铁壁反击链', icon: '🛡️',
        primitive: 'unit_link',
        rule: { coverLinkTriggersCounterCrossbow: true, redirectStunToHunter: true },
        desc: '【二阶觉醒】固守掩护链存在期间，每当后排受护队友成为攻击目标，龙猫立刻提前打出一发反击弩。',
        synergyHook: '与一阶结构突变联动：反击弩命中后自动在攻击者脚下丢下一枚1回合微型捕兽夹。'
      },
      {
        idx: 3, id: 'lct_s2_flaying_push_chain', zh: '剥皮强推踏雷阵', icon: '🔪',
        primitive: 'rank_disrupt',
        rule: { pushTriggersEveryIntermediateTile: true, shatterProtOnWallHit: true },
        desc: '【二阶觉醒】近身猎刀强推2格时依次结算沿途每一格的地形陷阱，将敌人撞至4号位底墙时护甲清零。',
        synergyHook: '与一阶结构突变联动：撞墙碎甲瞬间引爆目标身上全部延迟雷与流血持续伤害。'
      },
      {
        idx: 4, id: 'lct_s2_bloodhound_tripwire', zh: '血猎绊索定时雷', icon: '💣',
        primitive: 'delayed_bomb',
        rule: { plantTripwireBombOnMark: true, detonateOnEnemyAction: true },
        desc: '【二阶觉醒】龙猫为敌人附加标记时同步埋设1回合绊索雷，敌方下次行动前提前引爆并施加流血。',
        synergyHook: '与一阶结构突变联动：绊索雷引爆后自动将目标向后击退1格，使其踩入后方捕兽夹。'
      },
    ],
    llama_alpaca: [
      {
        idx: 0, id: 'lla_s2_karmic_reflection_web', zh: '业力反噬双生链', icon: '🦙',
        primitive: 'unit_link',
        rule: { transferChainMirrorsStunAndStress: true, linkTwoEnemies: true },
        desc: '【二阶觉醒】宿命转嫁链可同时绑定2名敌人，我方承受的流血/剧毒/压力与眩晕同步反写给链上敌军。',
        synergyHook: '与一阶结构突变联动：草泥马吐口水附加异常时，双链敌人同步吃双倍持续回合。'
      },
      {
        idx: 1, id: 'lla_s2_chaos_roulette_board', zh: '命运轮盘全阵洗牌', icon: '🎲',
        primitive: 'rank_disrupt',
        rule: { shuffleEnemyTriggersRandomTile: true, invertEnemyBuffsToDots: true },
        desc: '【二阶觉醒】混沌洗牌把敌方全队打乱站位的同时，将敌方身上1项增益直接翻转为2回合剧毒。',
        synergyHook: '与一阶结构突变联动：洗牌落地瞬间，所有带厄运延时咒的敌人倒计时-1并互换站位。'
      },
      {
        idx: 2, id: 'lla_s2_doomsday_backlash', zh: '厄运反冲延时核', icon: '💣',
        primitive: 'delayed_bomb',
        rule: { doomFuseScalesWithTeamStress: true, relieveTeamStressOnDetonate: 12 },
        desc: '【二阶觉醒】厄运延时咒引爆时吸收我方全队12点压力转化为真实打击，并强制清除目标护盾。',
        synergyHook: '与一阶结构突变联动：我方每有1名队友压力≥50，厄运延时咒引爆时额外向相邻格溅射剧毒。'
      },
      {
        idx: 3, id: 'lla_s2_spit_miasma_tile', zh: '诅咒泥沼毒雾格', icon: '🟢',
        primitive: 'tile_zone',
        rule: { deployMiasmaTileOnSpit: true, miasmaBlocksEnemyHeal: true },
        desc: '【二阶觉醒】吐口水与诅咒在目标脚下生成2回合诅咒泥沼格，站立其中的敌人无法接受任何治疗与护盾。',
        synergyHook: '与一阶结构突变联动：宿命转嫁链将异常反弹至泥沼格敌人时，泥沼格持续时间刷新为2回合。'
      },
      {
        idx: 4, id: 'lla_s2_martyr_miracle_swap', zh: '羊驼替命奇点阵', icon: '✨',
        primitive: 'range_rewrite',
        rule: { swapHpPctWithLowestAlly: true, grantDeathDoorImmunity1T: true },
        desc: '【二阶觉醒】救场祈祷改写为与濒死队友均摊生命并赋予1回合死门免疫，同时把溢出压力倾泻给敌方4号位。',
        synergyHook: '与一阶结构突变联动：均摊触发瞬间在敌方4号位脚下自动埋设1回合厄运延时咒。'
      },
    ],
    mimo_jester: [
      {
        idx: 0, id: 'mim_s2_grand_puppet_theater', zh: '提线木偶大剧场', icon: '🐰',
        primitive: 'unit_link',
        rule: { puppetLinkForcesFriendlyStrike: true, linkClearsEnemyGuard: true },
        desc: '【二阶觉醒】魅惑牵丝链直接清除双方护卫，被牵丝的敌方单位每次出手强制对另一连结敌人挥出友伤。',
        synergyHook: '与一阶结构突变联动：友伤命中香雾格内敌人时，额外触发1回合混乱并刷新谢幕礼花雷。'
      },
      {
        idx: 1, id: 'mim_s2_spotlight_encore', zh: '聚光灯永续安可', icon: '🎭',
        primitive: 'stance_shift',
        rule: { encoreGrantsFreeRankDance: true, danceTriggersAllyStressHeal: 10 },
        desc: '【二阶觉醒】安可舞台态下兔娘每次换位均为全队减压10点，并使本回合下一技能获得无视站位释放权。',
        synergyHook: '与一阶结构突变联动：安可态切入瞬间，在兔娘原先站立格留下1回合魅惑香雾格。'
      },
      {
        idx: 2, id: 'mim_s2_velvet_perfume_stage', zh: '丝绒香雾迷魂阵', icon: '🌸',
        primitive: 'tile_zone',
        rule: { perfumeTileSpreadsCharmMark: true, enemyMissGrantsTeamCritBuf: false, enemyMissTriggersCounter: true },
        desc: '【二阶觉醒】香雾格升级为迷魂舞台，身处其中的敌人出手附加破绽且落空时立刻遭到我方1号位免费反击。',
        synergyHook: '与一阶结构突变联动：敌人被推拉踏入香雾格瞬间，自动与相邻敌人建立1回合魅惑牵丝链。'
      },
      {
        idx: 3, id: 'mim_s2_finale_pyrotechnics', zh: '谢幕烟火连环爆', icon: '🎆',
        primitive: 'delayed_bomb',
        rule: { fireworkDetonatesAllMarksAndTiles: true, blindBacklineOnDetonate: true },
        desc: '【二阶觉醒】谢幕礼花雷引爆时同步点燃敌方所有香雾格并使敌方后排双格致盲1回合。',
        synergyHook: '与一阶结构突变联动：安可舞台态下任意换位技命中带礼花雷敌人时，直接提前引爆并续埋1枚。'
      },
      {
        idx: 4, id: 'mim_s2_curtain_call_swap', zh: '谢幕换位乱阵舞', icon: '🎪',
        primitive: 'rank_disrupt',
        rule: { curtainCallSwapsFrontAndBack: true, stealEnemyStealth: true },
        desc: '【二阶觉醒】舞步突袭直接把敌方1号位与4号位互换并窃取敌方潜行状态，自身顺势滑步至安全后排。',
        synergyHook: '与一阶结构突变联动：互换落地后自动在敌方新1号位埋下1回合谢幕礼花雷。'
      },
    ],
    mistral_baguette: [
      {
        idx: 0, id: 'mis_s2_fencing_sanctum', zh: '决斗剑域反制阵', icon: '🤺',
        primitive: 'tile_zone',
        rule: { parryTileCountersTwice: true, parryAppliesBleedAndMark: true },
        desc: '【二阶觉醒】剑域格在回合内最多触发2次无视护甲的剑术反击，每次反击必叠流血与决斗标记。',
        synergyHook: '与一阶结构突变联动：剑域反击命中带断头台预告的目标时，预告倒计时立刻归零引爆。'
      },
      {
        idx: 1, id: 'mis_s2_guillotine_verdict_law', zh: '断头台终审法典', icon: '🪓',
        primitive: 'delayed_bomb',
        rule: { guillotineExecutesMarkedBelow35Pct: true, bleedDetonateOnVerdict: true },
        desc: '【二阶觉醒】断头台预告对带标记目标的斩杀线升至35%生命，引爆瞬间结算目标身上全部剩余流血。',
        synergyHook: '与一阶结构突变联动：任何一阶前冲或退步刺击命中预告目标，均无视护盾直接补叠流血。'
      },
      {
        idx: 2, id: 'mis_s2_lunge_feint_step', zh: '突刺虚步贯阵舞', icon: '🥖',
        primitive: 'rank_disrupt',
        rule: { lungeMovesForwardAndPullsTarget: true, ignoreFrontGuard: true },
        desc: '【二阶觉醒】法棍突刺改写为突进至1号位并把敌方中后排目标拽至前排，且全程无视敌方护卫。',
        synergyHook: '与一阶结构突变联动：突进落地1号位瞬间，自动在脚下铺设2回合决斗剑域格。'
      },
      {
        idx: 3, id: 'mis_s2_duelist_honor_tether', zh: '决斗骑士契约链', icon: '⚔️',
        primitive: 'unit_link',
        rule: { duelLinkForces1v1Focus: true, counterIfLinkedAttacksAlly: true },
        desc: '【二阶觉醒】与主目标结成决斗契约链，对方若胆敢攻击法棍以外的任何队友，法棍立刻发动免费斩击打断。',
        synergyHook: '与一阶结构突变联动：决斗契约链持续期间，法棍对连结目标施放的断头台预告必定提前1回合引爆。'
      },
      {
        idx: 4, id: 'mis_s2_riposte_pierce_stance', zh: '破锋穿刺架势', icon: '🗡️',
        primitive: 'range_rewrite',
        rule: { riposteHitsFrontTwoRanks: true, stripEnemyCounterAndProt: true },
        desc: '【二阶觉醒】法棍所有反击与突刺改写为同时贯穿敌方前排双格，并剥除敌方反击姿态与护甲。',
        synergyHook: '与一阶结构突变联动：剥除敌方反击姿态后，立刻为目标挂上1回合断头台预告。'
      },
    ],
    qwen_summon: [
      {
        idx: 0, id: 'qwn_s2_overclock_hive_grid', zh: '超频感电蜂巢网', icon: '🐝',
        primitive: 'tile_zone',
        rule: { hiveTileSpawnsAdjOnProc: true, shockStripsEnemyShield: true },
        desc: '【二阶觉醒】感电蜂巢格每次触发感电自动向相邻空位增殖1格蜂巢，且感电直接清空目标护盾。',
        synergyHook: '与一阶结构突变联动：蜂群延时核引爆时同步激活全场所有感电蜂巢格追加一次集火。'
      },
      {
        idx: 1, id: 'qwn_s2_swarm_singularity_core', zh: '蜂群奇点自爆核', icon: '💣',
        primitive: 'delayed_bomb',
        rule: { swarmCoreChainsShockToAllEnemies: true, detonateOnAllySummonAct: true },
        desc: '【二阶觉醒】蜂群延时核在我方召唤物/蜂巢触发时提前引爆，并将感电连锁传导至敌方全体。',
        synergyHook: '与一阶结构突变联动：引爆后在目标脚下直接留存2回合感电蜂巢格。'
      },
      {
        idx: 2, id: 'qwn_s2_hive_mind_neural_link', zh: '蜂巢神经同步链', icon: '🧠',
        primitive: 'unit_link',
        rule: { neuralLinkSharesShieldAndShock: true, echoSummonHitToLinked: true },
        desc: '【二阶觉醒】千问与队友建立神经同步链，队友每次行动均触发蜂巢协同电击并同步获得护盾。',
        synergyHook: '与一阶结构突变联动：神经同步链存在期间，敌方踩中感电蜂巢格时链上队友同步减压。'
      },
      {
        idx: 3, id: 'qwn_s2_magnetic_swarm_pull', zh: '磁暴蜂群聚怪阵', icon: '🧲',
        primitive: 'rank_disrupt',
        rule: { swarmPullsBacklineIntoHive: true, rootPulledTarget1T: true },
        desc: '【二阶觉醒】磁暴指令将敌方后排单位强行拖入我方布设的感电蜂巢格，并定身1回合防止逃逸。',
        synergyHook: '与一阶结构突变联动：拖入蜂巢格瞬间立刻为该目标埋下1回合蜂群延时核。'
      },
      {
        idx: 4, id: 'qwn_s2_omni_protocol_override', zh: '全频协议覆写阵', icon: '📡',
        primitive: 'range_rewrite',
        rule: { protocolHitsAllShockedEnemies: true, interruptShockedTelegraph: true },
        desc: '【二阶觉醒】千问核心指令改写为同步打击全场所有处于感电状态或站在蜂巢格内的敌人，并打断其蓄力预告。',
        synergyHook: '与一阶结构突变联动：成功打断预告后全场感电蜂巢格持续时间+1回合。'
      },
    ],
  };

  function getHeroStage2List(heroId) {
    if (!heroId || !Object.prototype.hasOwnProperty.call(HERO_STAGE2_AWAKENINGS_B3, heroId)) return [];
    return HERO_STAGE2_AWAKENINGS_B3[heroId];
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
    VERSION: 'm4_r85_stage2_b3_125combos',
    HERO_STAGE2_AWAKENINGS_B3,
    getHeroStage2List,
    resolveComboSynergy,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDEvoStage2B3 = api;
})(typeof window !== 'undefined' ? window : globalThis);
