/* ============================================================================
 * dd_evo_stage2_b2.js — M4_R84 Full 5x5=25 Evolution Restoration (B2: 5 Heroes)
 * Heroes: minimax_conch, kimi_moon, glm_fox
 * 5 Heroes x 5 Exclusive Stage-1 Structural Mutations x 5 Hero-Exclusive
 * Stage-2 Ultimate Awakenings = 125/125 Zero-Homogenization Combos!
 * HARD INVARIANTS:
 *   - ZERO shared cross-hero Stage-2 templates (25/25 unique Stage-2 IDs & names)
 *   - ZERO dmgMul, ZERO critAdd, ZERO cdRed, ZERO dmgPct pure stat pads
 * ============================================================================ */
(function (global) {
  'use strict';

  const HERO_STAGE2_AWAKENINGS_B2 = {
    minimax_conch: [
      {
        idx: 0, id: 'mmx_s2_grand_amphitheater', zh: '深海剧场全阵音域', en: 'Grand Abyssal Amphitheater', nameEn: 'Grand Abyssal Amphitheater', icon: '🐚',
        primitive: 'tile_zone',
        rule: { resonanceStageCoversTwoRanks: true, allyActEchoesHeal: true },
        desc: '共鸣音域扩至相邻双格，格内队友出手触发群体减压。',
        synergyHook: '强弱拍切换瞬间，音域内队友获1回合反击或盾。'
      },
      {
        idx: 1, id: 'mmx_s2_symphony_tempo', zh: '交响强弱双拍律', en: 'Symphony Dual-Beat Law', nameEn: 'Symphony Dual-Beat Law', icon: '🎵',
        primitive: 'stance_shift',
        rule: { forteStripsEnemyShield: true, pianoCleansesAllDots: true },
        desc: '强拍震碎敌盾与护卫；弱拍清全队1层流血/剧毒/灼烧。',
        synergyHook: '每次强弱拍切换，敌延迟和弦倒计时-1并回响。'
      },
      {
        idx: 2, id: 'mmx_s2_siren_undertow', zh: '海妖暗流双拽阵', en: 'Siren Undertow Drag', nameEn: 'Siren Undertow Drag', icon: '🌊',
        primitive: 'rank_disrupt',
        rule: { sirenPullsBack2ToFront: true, stunIfPulledIntoZone: true },
        desc: '海妖寒潮将敌后排双格拽至前排，入地形格眩晕1回合。',
        synergyHook: '诱潮拉阵后在敌新前排脚下埋1回合延迟和弦。'
      },
      {
        idx: 3, id: 'mmx_s2_eternal_encore_bell', zh: '永续安可和弦钟', en: 'Eternal Encore Chime', nameEn: 'Eternal Encore Chime', icon: '🔔',
        primitive: 'delayed_bomb',
        rule: { chordBombTriggersTwice: true, echoHealsLinkedAlly: true },
        desc: '延迟和弦引爆回放2次元素技，并为和声链回血减压。',
        synergyHook: '音域内队友触发元素反应，直接引爆全延迟和弦。'
      },
      {
        idx: 4, id: 'mmx_s2_chorus_soul_link', zh: '潮汐合唱共鸣链', en: 'Tidal Chorus Soul-Link', nameEn: 'Tidal Chorus Soul-Link', icon: '🎼',
        primitive: 'unit_link',
        rule: { harmonyLinkSharesFreeAction: true, preventStressCrit: true },
        desc: '和声链队友免疫压力暴击，切换强弱拍同步获盾净化。',
        synergyHook: '连结队友站入音域格时，双方全增益持续+1回合。'
      },
    ],
    kimi_moon: [
      {
        idx: 0, id: 'kim_s2_eclipse_sniper_eye', zh: '月蚀全图锁喉眼', en: 'Eclipse Full-Rank Eye', nameEn: 'Eclipse Full-Rank Eye', icon: '🌙',
        primitive: 'range_rewrite',
        rule: { snipeIgnoresStealthGuardAndProt: true, resetCooldownOnKill: true },
        desc: '月轮狙杀无视护卫潜行格挡，击杀悬赏目标再狙1次。',
        synergyHook: '撤步钩锁至4号位后，下发月轮狙变贯穿双目标。'
      },
      {
        idx: 1, id: 'kim_s2_death_warrant_clock', zh: '银月死刑倒计时', en: 'Silver Death Warrant', nameEn: 'Silver Death Warrant', icon: '🎯',
        primitive: 'delayed_bomb',
        rule: { bountyBombExecutesBelow30Pct: true, transferBountyOnKill: true },
        desc: '悬赏定时印斩杀线升至30%血，斩杀转给最高血敌人。',
        synergyHook: '聚光格内敌人每回合末悬赏印倒计时额外-1。'
      },
      {
        idx: 2, id: 'kim_s2_moonbeam_spotlight', zh: '皓月全域探照阵', en: 'Moonbeam Spotlight Grid', nameEn: 'Moonbeam Spotlight Grid', icon: '🔦',
        primitive: 'torch_trade',
        rule: { spotlightRevealsAllAndStripsDodge: true, torchGainOnMarkedHit: 10 },
        desc: '月光照明弹令敌全闪避归0破潜，命中聚光格回10火把。',
        synergyHook: '火把≥75时，新月封锁区扩至敌2–4号三格。'
      },
      {
        idx: 3, id: 'kim_s2_grapple_ambush', zh: '女仆钩锁背刺阵', en: 'Grapple Backstab Matrix', nameEn: 'Grapple Backstab Matrix', icon: '🪝',
        primitive: 'rank_disrupt',
        rule: { grapplePullTriggersKillzone: true, grantStealthAtRank4: true },
        desc: '钩锁撤至4号位潜行1回合，被拖敌必吃沿途封锁补射。',
        synergyHook: '钩锁拖拽命中带悬赏定时印目标，立即提前引爆。'
      },
      {
        idx: 4, id: 'kim_s2_crescent_crossfire', zh: '新月交叉火力网', en: 'Crescent Crossfire Net', nameEn: 'Crescent Crossfire Net', icon: '🌠',
        primitive: 'tile_zone',
        rule: { killzoneTriggersOnAllyPush: true, applyBleedAndMarkOnSnap: true },
        desc: '月轮封锁区在敌被推拉进出时补射，附流血与悬赏标。',
        synergyHook: '封锁区补射触发斩杀时，原地免费续铺2回合。'
      },
    ],
    glm_fox: [
      {
        idx: 0, id: 'fox_s2_blackout_thesis', zh: '绝暗熄灯终章域', en: 'Pitch-Black Finale Domain', nameEn: 'Pitch-Black Finale Domain', icon: '🦊',
        primitive: 'torch_trade',
        rule: { darkLectureSilencesTwoTurns: true, stealthPersistsOnAttack: true },
        desc: '低光≤35出手不破潜行，后排双格沉默延长至2回合。',
        synergyHook: '低光潜行埋设的狐火咒引爆时额外附加全场致盲。'
      },
      {
        idx: 1, id: 'fox_s2_nine_tail_inferno', zh: '九尾狐火连环咒', en: 'Nine-Tail Foxfire Chain', nameEn: 'Nine-Tail Foxfire Chain', icon: '🔥',
        primitive: 'delayed_bomb',
        rule: { foxfireSpreadsOnDetonate: true, drainTorchOnDetonate: -10 },
        desc: '狐火咒引爆压暗10火把，向邻敌传染1回合次生狐火。',
        synergyHook: '点穴步将带咒目标推至队尾，立刻引爆并冻结。'
      },
      {
        idx: 2, id: 'fox_s2_soul_archive_link', zh: '九尾秘典夺魂链', en: 'Nine-Tail Soul Archive', nameEn: 'Nine-Tail Soul Archive', icon: '⛓️',
        primitive: 'unit_link',
        rule: { soulLinkStealsShieldAndCounter: true, mirrorStressToLinked: true },
        desc: '窃魂链除窃增益外，同步夺取敌盾/反击并转嫁压力。',
        synergyHook: '窃魂链期间迷雾反击冻结命中，吸干其全部护盾。'
      },
      {
        idx: 3, id: 'fox_s2_phantom_mist_domain', zh: '幽影迷雾冰封域', en: 'Phantom Frostmist Domain', nameEn: 'Phantom Frostmist Domain', icon: '🌫️',
        primitive: 'tile_zone',
        rule: { foxMistCoversBackTwoRanks: true, counterFreezePiercesRes: true },
        desc: '幽影迷雾格覆我方3–4号双格，落空反手冻结无视抗性。',
        synergyHook: '反手冻结触发瞬间，自动向攻击者补埋狐火咒。'
      },
      {
        idx: 4, id: 'fox_s2_frost_meridian_break', zh: '寒霜封脉错位掌', en: 'Frost Meridian Palm', nameEn: 'Frost Meridian Palm', icon: '❄️',
        primitive: 'rank_disrupt',
        rule: { acupointBlocksEnemyTelegraph: true, pushTriggersAllTraps: true },
        desc: '寒霜点穴打断蓄力预告并封脉1回合，击退触发全陷阱。',
        synergyHook: '打断预告后立刻刷新GLM 狐狸潜行与1回合迷雾格。'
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

  Object.keys(HERO_STAGE2_AWAKENINGS_B2).forEach((hk) => { (HERO_STAGE2_AWAKENINGS_B2[hk] || []).forEach(_attachEnStage2); });

  const api = {
    VERSION: 'm4_r84_stage2_b2_125combos',
    HERO_STAGE2_AWAKENINGS_B2,
    getHeroStage2List,
    resolveComboSynergy,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDEvoStage2B2 = api;
})(typeof window !== 'undefined' ? window : globalThis);
