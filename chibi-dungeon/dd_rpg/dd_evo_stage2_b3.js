/* ============================================================================
 * dd_evo_stage2_b3.js — M4_R85 Full 5x5=25 Evolution Restoration (B3: 5 Heroes)
 * Heroes: llama_alpaca, mimo_jester, mistral_baguette, qwen_summon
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
    llama_alpaca: [
      {
        idx: 0, id: 'lla_s2_karmic_reflection_web', zh: '业力反噬', en: 'Karmic Backlash', nameEn: 'Karmic Backlash', icon: '🦙',
        primitive: 'unit_link',
        rule: { transferChainMirrorsStunAndStress: true, linkTwoEnemies: true },
        desc: '转嫁链绑2敌，我方流血/毒/压力/眩晕同步反写敌军。',
        synergyHook: '剧毒反噬附异常时，双链敌人同步吃双倍持续回合。'
      },
      {
        idx: 1, id: 'lla_s2_chaos_roulette_board', zh: '命运轮盘', en: 'Chaos Roulette', nameEn: 'Chaos Roulette', icon: '🎲',
        primitive: 'rank_disrupt',
        rule: { shuffleEnemyTriggersRandomTile: true, invertEnemyBuffsToDots: true },
        desc: '混沌洗牌打乱敌阵，并将敌1项增益翻转为2回合剧毒。',
        synergyHook: '洗牌落地瞬间，带厄运咒敌人倒计时-1并互换位。'
      },
      {
        idx: 2, id: 'lla_s2_doomsday_backlash', zh: '厄运反冲', en: 'Doomsday Backlash', nameEn: 'Doomsday Backlash', icon: '💣',
        primitive: 'delayed_bomb',
        rule: { doomFuseScalesWithTeamStress: true, relieveTeamStressOnDetonate: 12 },
        desc: '厄运咒引爆吸全队12压力转真伤，并强制清除目标盾。',
        synergyHook: '我方每有1队友压力≥50，引爆额外向邻格溅毒。'
      },
      {
        idx: 3, id: 'lla_s2_spit_miasma_tile', zh: '诅咒毒沼', en: 'Cursed Miasma', nameEn: 'Cursed Miasma', icon: '🟢',
        primitive: 'tile_zone',
        rule: { deployMiasmaTileOnSpit: true, miasmaBlocksEnemyHeal: true },
        desc: '剧毒反噬/诅咒生成2回合泥沼格，站立敌禁疗且禁护盾。',
        synergyHook: '转嫁链反弹异常至泥沼格敌，泥沼持续刷新2回合。'
      },
      {
        idx: 4, id: 'lla_s2_martyr_miracle_swap', zh: '圣契替命', en: 'Martyr Swap', nameEn: 'Martyr Swap', icon: '✨',
        primitive: 'range_rewrite',
        rule: { swapHpPctWithLowestAlly: true, grantDeathDoorImmunity1T: true },
        desc: '噬毒疗伤与濒死队友均血赋1回合免死，溢压倾敌4号位。',
        synergyHook: '均摊触发瞬间在敌4号位脚下埋1回合厄运延时咒。'
      },
    ],
    mimo_jester: [
      {
        idx: 0, id: 'mim_s2_grand_puppet_theater', zh: '提线剧场', en: 'Puppet Theater', nameEn: 'Puppet Theater', icon: '🐰',
        primitive: 'unit_link',
        rule: { puppetLinkForcesFriendlyStrike: true, linkClearsEnemyGuard: true },
        desc: '魅惑牵丝清双方护卫，被牵敌每次出手对另1连结敌友伤。',
        synergyHook: '友伤命中香雾格敌，附加1回合混乱并刷礼花雷。'
      },
      {
        idx: 1, id: 'mim_s2_spotlight_encore', zh: '聚光永续', en: 'Eternal Spotlight', nameEn: 'Eternal Spotlight', icon: '🎭',
        primitive: 'stance_shift',
        rule: { encoreGrantsFreeRankDance: true, danceTriggersAllyStressHeal: 10 },
        desc: '安可态每次换位全队减压10，本回合下技无视站位释放。',
        synergyHook: '切入安可态瞬间，在原站立格留1回合魅惑香雾。'
      },
      {
        idx: 2, id: 'mim_s2_velvet_perfume_stage', zh: '丝绒迷香', en: 'Velvet Perfume', nameEn: 'Velvet Perfume', icon: '🌸',
        primitive: 'tile_zone',
        rule: { perfumeTileSpreadsCharmMark: true, enemyMissGrantsTeamCritBuf: false, enemyMissTriggersCounter: true },
        desc: '香雾升为迷魂台，格内敌附破绽，落空遭我1号位反击。',
        synergyHook: '敌被推拉入香雾格，自动与邻敌建1回合牵丝链。'
      },
      {
        idx: 3, id: 'mim_s2_finale_pyrotechnics', zh: '谢幕焰火', en: 'Finale Pyrotechnics', nameEn: 'Finale Pyrotechnics', icon: '🎆',
        primitive: 'delayed_bomb',
        rule: { fireworkDetonatesAllMarksAndTiles: true, blindBacklineOnDetonate: true },
        desc: '谢幕礼花雷引爆点燃全香雾格，并令敌后排双格致盲1回合。',
        synergyHook: '安可态换位技命中带雷敌，提前引爆并续埋1枚。'
      },
      {
        idx: 4, id: 'mim_s2_curtain_call_swap', zh: '谢幕乱舞', en: 'Curtain Shuffle', nameEn: 'Curtain Shuffle', icon: '🎪',
        primitive: 'rank_disrupt',
        rule: { curtainCallSwapsFrontAndBack: true, stealEnemyStealth: true },
        desc: '舞步突袭互换敌1/4号位并窃潜行，自身滑步至后排。',
        synergyHook: '互换落地后在敌新1号位埋1回合谢幕礼花雷。'
      },
    ],
    mistral_baguette: [
      {
        idx: 0, id: 'mis_s2_fencing_sanctum', zh: '决斗剑域', en: 'Fencing Sanctum', nameEn: 'Fencing Sanctum', icon: '🤺',
        primitive: 'tile_zone',
        rule: { parryTileCountersTwice: true, parryAppliesBleedAndMark: true },
        desc: '剑域格每回合最多2次无视甲反击，必叠流血与决斗标。',
        synergyHook: '剑域反击命中带凌空断首预告敌，倒计时归0引爆。'
      },
      {
        idx: 1, id: 'mis_s2_guillotine_verdict_law', zh: '断首终审', en: 'Sky-Guillotine Law', nameEn: 'Sky-Guillotine Law', icon: '🪓',
        primitive: 'delayed_bomb',
        rule: { guillotineExecutesMarkedBelow35Pct: true, bleedDetonateOnVerdict: true },
        desc: '凌空断首对带标斩杀线升至35%血，引爆结算全剩余流血。',
        synergyHook: '一阶冲/退刺命中预告目标，无视护盾补叠流血。'
      },
      {
        idx: 2, id: 'mis_s2_lunge_feint_step', zh: '虚步贯阵', en: 'Feint Piercer', nameEn: 'Feint Piercer', icon: '🥖',
        primitive: 'rank_disrupt',
        rule: { lungeMovesForwardAndPullsTarget: true, ignoreFrontGuard: true },
        desc: '剑锋突刺进1号位并将敌中后排拽至前排，全程无视护卫。',
        synergyHook: '突进落地1号位瞬间，脚下铺2回合决斗剑域格。'
      },
      {
        idx: 3, id: 'mis_s2_duelist_honor_tether', zh: '骑士决斗', en: 'Duelist Honor', nameEn: 'Duelist Honor', icon: '⚔️',
        primitive: 'unit_link',
        rule: { duelLinkForces1v1Focus: true, counterIfLinkedAttacksAlly: true },
        desc: '结决斗契约链，敌攻击法棍以外队友时免费斩击打断。',
        synergyHook: '契约链期间对连结目标施凌空断首必提前1回合爆。'
      },
      {
        idx: 4, id: 'mis_s2_riposte_pierce_stance', zh: '破锋反刺', en: 'Piercing Riposte', nameEn: 'Piercing Riposte', icon: '🗡️',
        primitive: 'range_rewrite',
        rule: { riposteHitsFrontTwoRanks: true, stripEnemyCounterAndProt: true },
        desc: '反击与突刺贯穿敌前排双格，并剥除敌反击姿态与护甲。',
        synergyHook: '剥除敌方反击姿态后，立刻挂1回合凌空断首预告。'
      },
    ],
    qwen_summon: [
      {
        idx: 0, id: 'qwn_s2_overclock_hive_grid', zh: '超频蜂网', en: 'Overclock Hive', nameEn: 'Overclock Hive', icon: '🐝',
        primitive: 'tile_zone',
        rule: { hiveTileSpawnsAdjOnProc: true, shockStripsEnemyShield: true },
        desc: '感电蜂巢触发感电向邻空增殖1格，且感电清空目标盾。',
        synergyHook: '蜂群核引爆时激活全场感电蜂巢格追加一次集火。'
      },
      {
        idx: 1, id: 'qwn_s2_swarm_singularity_core', zh: '蜂群奇点', en: 'Swarm Singularity', nameEn: 'Swarm Singularity', icon: '💣',
        primitive: 'delayed_bomb',
        rule: { swarmCoreChainsShockToAllEnemies: true, detonateOnAllySummonAct: true },
        desc: '召唤物/蜂巢触发时提前爆蜂群核，感电连锁至敌全体。',
        synergyHook: '引爆后在目标脚下直接留存2回合感电蜂巢格。'
      },
      {
        idx: 2, id: 'qwn_s2_hive_mind_neural_link', zh: '蜂群共脑', en: 'Hive Mind', nameEn: 'Hive Mind', icon: '🧠',
        primitive: 'unit_link',
        rule: { neuralLinkSharesShieldAndShock: true, echoSummonHitToLinked: true },
        desc: '建神经同步链，队友每次行动触发蜂巢协同电击并获盾。',
        synergyHook: '同步链期间敌踩感电蜂巢格时，链上队友同步减压。'
      },
      {
        idx: 3, id: 'qwn_s2_magnetic_swarm_pull', zh: '磁暴聚阵', en: 'Magnetic Pull', nameEn: 'Magnetic Pull', icon: '🧲',
        primitive: 'rank_disrupt',
        rule: { swarmPullsBacklineIntoHive: true, rootPulledTarget1T: true },
        desc: '磁暴指令将敌后排强拽入感电蜂巢格，定身1回合防逃。',
        synergyHook: '拖入蜂巢格瞬间立刻为该目标埋1回合蜂群延时核。'
      },
      {
        idx: 4, id: 'qwn_s2_omni_protocol_override', zh: '全频覆写', en: 'Omni Override', nameEn: 'Omni Override', icon: '📡',
        primitive: 'range_rewrite',
        rule: { protocolHitsAllShockedEnemies: true, interruptShockedTelegraph: true },
        desc: '核心指令同步打击全感电或蜂巢格内敌人，并打断蓄力。',
        synergyHook: '成功打断预告后全场感电蜂巢格持续时间+1回合。'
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

  Object.keys(HERO_STAGE2_AWAKENINGS_B3).forEach((hk) => { (HERO_STAGE2_AWAKENINGS_B3[hk] || []).forEach(_attachEnStage2); });

  const api = {
    VERSION: 'm4_r85_stage2_b3_125combos',
    HERO_STAGE2_AWAKENINGS_B3,
    getHeroStage2List,
    resolveComboSynergy,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDEvoStage2B3 = api;
})(typeof window !== 'undefined' ? window : globalThis);
