(function (global) {
  'use strict';

  // M4_R87: Boss Exclusive Differentiated AI Mechanisms — Part 1 (50 Bosses: Cthulhu, Norse, Greek, Vedic, Celtic)
  // Wired directly into the 4 visible battlefield primitives (tileZone, delayedBomb, unitLink, stance)
  // with unique lore-grounded names, UI telegraphs, counterplay hints, and ZERO shared archetype clones.

  const BOSS_UNIQUE_MECHS_P1 = {
    // === 1. CTHULHU MYTHOS (cth_b01 - cth_b10) ===
    cth_b01: {
      mechId: 'dagon_abyssal_tide_altar', nameZh: '深海献祭潮阵', icon: '🌊',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'dagon_tide_altar', label: '深海潮阵', icon: '🌊', dur: 3, effect: { stressTick: 7, dmgOnStay: 6 } },
      telegraphZh: '在英雄1号位铺设3回合深海潮阵（滞留承压+暗潮蚀血）',
      counterplayZh: '换位离开1号位或以位移技能覆盖格区',
      signature: 'tileZone:hero:r1:stress7+dmg6:dagon',
    },
    cth_b02: {
      mechId: 'hydra_brood_umbilical', nameZh: '母神脐带共痛链', icon: '🦑',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '脐带共痛链', icon: '🦑', ratio: 0.40, dur: 2, targetRule: 'highestHpHero' },
      telegraphZh: '与血量最高英雄缔结2回合脐带链，分摊40%所受伤害',
      counterplayZh: '集火期间对被链英雄套盾或先手净化连线',
      signature: 'unitLink:highestHp:share40:dur2:hydra',
    },
    cth_b03: {
      mechId: 'hastur_yellow_sign_curtain', nameZh: '黄印剧场帷幕', icon: '🎭',
      primitive: 'delayedBomb',
      primSpec: { id: 'yellow_sign_bomb', label: '黄印剧幕咒', icon: '🎭', baseDmg: 13, turns: 2, elem: 'void', detonateOnPush: true },
      telegraphZh: '在后排英雄身上铭刻2回合黄印剧幕咒（推拉即刻引爆）',
      counterplayZh: '2回合内净化/高火把压制，切忌误推触发引爆',
      signature: 'delayedBomb:backHero:void13:t2:pushDet:hastur',
    },
    cth_b04: {
      mechId: 'cthulhu_rlyeh_dream_stance', nameZh: '沉睡梦魇相位', icon: '🐙',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '沉睡梦魇相', torchDelta: -14, stressAll: 6 },
      telegraphZh: '切入沉睡梦魇相位（近战偏斜+压低火把-14）',
      counterplayZh: '补火把至高光并以远程/法术破除梦魇相',
      signature: 'stance:night_veil:torch-14:stress6:cthulhu',
    },
    cth_b05: {
      mechId: 'nyarla_thousand_masks_link', nameZh: '千面混沌拟态链', icon: '🃏',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '千面拟态链', icon: '🃏', ratio: 0.35, dur: 3, targetRule: 'lowestStressHero' },
      telegraphZh: '锁定最低压英雄结3回合千面链，窃取其增益并反哺自身',
      counterplayZh: '控制低压力角色少开长持续增益，优先打断',
      signature: 'unitLink:lowestStress:siphon35:dur3:nyarla',
    },
    cth_b06: {
      mechId: 'shub_black_goat_mire', nameZh: '黑山羊森沼孕格', icon: '🐐',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'shub_mire_zone', label: '森沼孕格', icon: '🐐', dur: 3, effect: { blightTick: 5, healBlock: true } },
      telegraphZh: '在英雄2号位滋生3回合森沼孕格（剧毒5+抑制受疗）',
      counterplayZh: '及时位移出2号位并用净化解除剧毒',
      signature: 'tileZone:hero:r2:blight5+healBlock:shub',
    },
    cth_b07: {
      mechId: 'yog_spacetime_fold_bomb', nameZh: '门扉时空折叠雷', icon: '🌀',
      primitive: 'delayedBomb',
      primSpec: { id: 'yog_fold_bomb', label: '时空折叠雷', icon: '🌀', baseDmg: 15, turns: 2, elem: 'void', scalesWithTorch: true },
      telegraphZh: '埋设2回合时空折叠雷（随暗度增伤并打乱站位）',
      counterplayZh: '拉满火把削弱折叠倍率并提前套减伤',
      signature: 'delayedBomb:void15:t2:torchScale:yog',
    },
    cth_b08: {
      mechId: 'azathoth_nuclear_chaos_zone', nameZh: '盲目核沌音域格', icon: '🌌',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'azathoth_flute_zone', label: '核沌笛域', icon: '🌌', dur: 3, effect: { stressTick: 9, blindChance: 60 } },
      telegraphZh: '在英雄4号位展开3回合核沌笛域（高频增压+致盲）',
      counterplayZh: '后排前移避开4号位并准备解盲/减压',
      signature: 'tileZone:hero:r4:stress9+blind60:azathoth',
    },
    cth_b09: {
      mechId: 'tsathoggua_sloth_gravity_stance', nameZh: '恩凯怠惰重力态', icon: '🐸',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '怠惰重力态', protBonus: 25, slowAll: 3 },
      telegraphZh: '切入怠惰重力态（高护甲+全体减速-3）',
      counterplayZh: '使用穿甲/持续伤害技能绕过高甲趁其低速集火',
      signature: 'stance:bulwark:prot25+slow3:tsathoggua',
    },
    cth_b10: {
      mechId: 'ithaqua_windwalker_frost_bomb', nameZh: '风行者极寒气压雷', icon: '[霜]',
      primitive: 'delayedBomb',
      primSpec: { id: 'ithaqua_frost_bomb', label: '极寒气压雷', icon: '[霜]', baseDmg: 12, turns: 1, elem: 'freeze', detonateOnPush: true },
      telegraphZh: '在前排埋设1回合极寒气压雷（次轮冻结爆裂）',
      counterplayZh: '1回合内拉盾/净化或以推拉提前在护盾期引爆',
      signature: 'delayedBomb:frontHero:freeze12:t1:ithaqua',
    },

    // === 2. NORSE MYTHOLOGY (nor_b01 - nor_b10) ===
    nor_b01: {
      mechId: 'fenrir_gleipnir_shatter_stance', nameZh: '断链吞日狂狼态', icon: '🐺',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '断链狂狼态', dmgBonus: 22, bleedOnHit: 4 },
      telegraphZh: '挣断格莱普尼尔切入狂狼态（扑杀附重流血）',
      counterplayZh: '以眩晕/格挡反制扑杀回合，备好止血',
      signature: 'stance:airborne:dmg22+bleed4:fenrir',
    },
    nor_b02: {
      mechId: 'jormungandr_world_coil_link', nameZh: '尘世巨蟒绞杀链', icon: '🐍',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '巨蟒绞杀链', icon: '🐍', ratio: 0.45, dur: 2, targetRule: 'frontTwoLink' },
      telegraphZh: '将英雄前排两格以2回合巨蟒绞杀链捆绑共伤+剧毒',
      counterplayZh: '使用位移拉开前排站位或净化剧毒连线',
      signature: 'unitLink:frontTwo:share45+blight:jormungandr',
    },
    nor_b03: {
      mechId: 'hel_niflheim_frost_grave', nameZh: '赫尔冥霜墓格', icon: '⚰️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'hel_frost_grave', label: '冥霜墓格', icon: '⚰️', dur: 3, effect: { freezeTick: 4, grievous: true } },
      telegraphZh: '在英雄3号位铺设3回合冥霜墓格（重伤-45%受疗+霜蚀）',
      counterplayZh: '将治疗位或残血英雄移出3号位再抬血',
      signature: 'tileZone:hero:r3:freeze4+grievous:hel',
    },
    nor_b04: {
      mechId: 'surtr_muspel_cinder_bomb', nameZh: '穆斯贝尔余烬定时雷', icon: '🔥',
      primitive: 'delayedBomb',
      primSpec: { id: 'surtr_cinder_bomb', label: '余烬破灭雷', icon: '🔥', baseDmg: 16, turns: 2, elem: 'burn', detonateOnPush: false },
      telegraphZh: '在英雄前排埋设2回合余烬破灭雷（灼烧爆破）',
      counterplayZh: '2回合内叠高火抗/护盾并在引爆前抬满血线',
      signature: 'delayedBomb:frontHero:burn16:t2:surtr',
    },
    nor_b05: {
      mechId: 'nidhogg_yggdrasil_rot_zone', nameZh: '世界树根腐毒格', icon: '🐉',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'nidhogg_rot_zone', label: '树根腐毒格', icon: '🐉', dur: 3, effect: { blightTick: 6, protShred: 15 } },
      telegraphZh: '在1号位腐蚀出3回合树根腐毒格（剧毒6+破甲15）',
      counterplayZh: '前排轮换抗压并用净化清腐毒',
      signature: 'tileZone:hero:r1:blight6+shred15:nidhogg',
    },
    nor_b06: {
      mechId: 'ymir_primordial_glacier_stance', nameZh: '始祖冰川巨躯态', icon: '🧊',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '始祖冰川态', protBonus: 30, thornsDmg: 6 },
      telegraphZh: '凝结始祖冰川态（高护甲+反伤霜刺）',
      counterplayZh: '改用持续伤害与穿甲技能输出，避免低伤多段碰瓷反伤',
      signature: 'stance:bulwark:prot30+thorns6:ymir',
    },
    nor_b07: {
      mechId: 'odin_gungnir_oath_link', nameZh: '冈格尼尔誓约必中链', icon: '🔱',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '神枪必中链', icon: '🔱', ratio: 0.35, dur: 2, targetRule: 'highestDodgeHero' },
      telegraphZh: '锁定最高闪避英雄结2回合神枪链（无视闪避+标记易伤）',
      counterplayZh: '对被锁英雄施加护卫或格挡而非依赖闪避',
      signature: 'unitLink:highestDodge:trueStrike+mark:odin',
    },
    nor_b08: {
      mechId: 'thor_mjolnir_arc_bomb', nameZh: '妙尔尼尔雷锤引信', icon: '⚡',
      primitive: 'delayedBomb',
      primSpec: { id: 'thor_arc_bomb', label: '雷锤过载信', icon: '⚡', baseDmg: 14, turns: 1, elem: 'shock', detonateOnPush: true },
      telegraphZh: '在随机英雄身畔砸下1回合雷锤过载信（感电眩晕爆裂）',
      counterplayZh: '备好抗晕/护盾，避免同回合位移提前引爆',
      signature: 'delayedBomb:shock14:t1:pushDet:thor',
    },
    nor_b09: {
      mechId: 'loki_trickster_swap_link', nameZh: '诡计邪神错位窃链', icon: '🦊',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '错位窃链', icon: '🦊', ratio: 0.30, dur: 2, targetRule: 'backHero' },
      telegraphZh: '与后排结2回合错位窃链，反弹部分减益并扰乱阵型',
      counterplayZh: '先清连线再上重减益，保持全队站位弹性',
      signature: 'unitLink:backHero:reflectDebuff30:loki',
    },
    nor_b10: {
      mechId: 'fafnir_cursed_hoard_zone', nameZh: '贪婪诅咒金窟格', icon: '🪙',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'fafnir_hoard_zone', label: '诅咒金窟格', icon: '🪙', dur: 3, effect: { burnTick: 5, stressTick: 5 } },
      telegraphZh: '在2号位铺满3回合诅咒金窟格（龙焰灼烧+贪婪增压）',
      counterplayZh: '移出2号位并压低队伍压力避免崩溃',
      signature: 'tileZone:hero:r2:burn5+stress5:fafnir',
    },

    // === 3. GREEK MYTHOLOGY (grk_b01 - grk_b10) ===
    grk_b01: {
      mechId: 'hades_styx_ferry_link', nameZh: '冥河双生渡船链', icon: '⛵',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '冥河渡船链', icon: '⛵', ratio: 0.40, dur: 2, targetRule: 'lowestHpHero' },
      telegraphZh: '将残血英雄与冥王结2回合渡船链，持续汲取生命',
      counterplayZh: '立刻护卫残血单位并集火打断汲取回合',
      signature: 'unitLink:lowestHp:siphon40:dur2:hades',
    },
    grk_b02: {
      mechId: 'zeus_olympus_thunder_zone', nameZh: '雷霆王座穹顶格', icon: '🌩️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'zeus_thunder_zone', label: '雷霆王座格', icon: '🌩️', dur: 2, effect: { shockTick: 6, stunChance: 35 } },
      telegraphZh: '在3号位降下2回合雷霆王座格（高感电+落雷眩晕）',
      counterplayZh: '迅速移出3号位或使用电抗/免控护符',
      signature: 'tileZone:hero:r3:shock6+stun35:zeus',
    },
    grk_b03: {
      mechId: 'poseidon_trident_maelstrom_zone', nameZh: '三叉戟漩涡推格', icon: '🔱',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'poseidon_maelstrom', label: '海皇漩涡格', icon: '🔱', dur: 3, effect: { pushBack: 1, dmgOnStay: 5 } },
      telegraphZh: '在1号位掀起3回合海皇漩涡格（回合末冲退阵型）',
      counterplayZh: '安排高位移抗性或突进英雄稳住前排',
      signature: 'tileZone:hero:r1:push1+dmg5:poseidon',
    },
    grk_b04: {
      mechId: 'typhon_storm_caldera_bomb', nameZh: '万妖火山风暴雷', icon: '🌋',
      primitive: 'delayedBomb',
      primSpec: { id: 'typhon_caldera_bomb', label: '火山风暴雷', icon: '🌋', baseDmg: 17, turns: 2, elem: 'burn', detonateOnPush: true },
      telegraphZh: '在英雄前排埋设2回合火山风暴雷（火伤+破甲）',
      counterplayZh: '2回合内拉开护盾并避免误触发推拉早爆',
      signature: 'delayedBomb:burn17:t2:pushDet:typhon',
    },
    grk_b05: {
      mechId: 'kronos_hourglass_rewind_stance', nameZh: '时间沙漏逆流态', icon: '⏳',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '沙漏逆流态', cdDelay: 1, selfHealPct: 0.08 },
      telegraphZh: '切入时间逆流态（回溯部分血量并延迟英雄冷却）',
      counterplayZh: '挂重伤-45%受疗压制回溯，用0CD基础技持续施压',
      signature: 'stance:night_veil:heal8+cdDelay1:kronos',
    },
    grk_b06: {
      mechId: 'medusa_gorgon_petrify_bomb', nameZh: '戈尔工石化凝视雷', icon: '🐍',
      primitive: 'delayedBomb',
      primSpec: { id: 'medusa_petrify_bomb', label: '石化凝视印', icon: '🐍', baseDmg: 11, turns: 1, elem: 'void', detonateOnPush: false },
      telegraphZh: '在单体英雄挂1回合石化凝视印（次轮爆发并强眩晕）',
      counterplayZh: '1回合内净化印记或叠高抗晕/免控',
      signature: 'delayedBomb:void11:t1:stun:medusa',
    },
    grk_b07: {
      mechId: 'cerberus_trihead_gate_stance', nameZh: '冥门三首守卫态', icon: '🐕',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '三首守卫态', riposte: true, bleedOnHit: 3 },
      telegraphZh: '切入三首守卫态（受击触发撕咬反击+流血）',
      counterplayZh: '用远程/控制或破反击技能化解三首反扑',
      signature: 'stance:bulwark:riposte+bleed3:cerberus',
    },
    grk_b08: {
      mechId: 'lerna_hydra_regen_link', nameZh: '九头蛇断首再生链', icon: '🐉',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '断首再生链', icon: '🐉', ratio: 0.35, dur: 3, targetRule: 'frontHero' },
      telegraphZh: '与前排结3回合断首再生链，每回合窃血并叠剧毒',
      counterplayZh: '上灼烧/重伤抑制再生并优先斩断连线',
      signature: 'unitLink:frontHero:siphon35+blight:lerna',
    },
    grk_b09: {
      mechId: 'ares_blood_arena_zone', nameZh: '血战角斗死域格', icon: '⚔️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'ares_blood_arena', label: '血战角斗格', icon: '⚔️', dur: 3, effect: { bleedTick: 6, bothDmgUp: 20 } },
      telegraphZh: '在1号位划出3回合血战角斗格（双方增伤20%+重流血）',
      counterplayZh: '利用高爆发前排借势反打或后撤避开流血',
      signature: 'tileZone:hero:r1:bleed6+dmgUp20:ares',
    },
    grk_b10: {
      mechId: 'thanatos_death_toll_bomb', nameZh: '死神丧钟倒数雷', icon: '💀',
      primitive: 'delayedBomb',
      primSpec: { id: 'thanatos_toll_bomb', label: '死神丧钟印', icon: '💀', baseDmg: 18, turns: 2, elem: 'void', detonateAllBleed: true },
      telegraphZh: '挂2回合死神丧钟印（引爆时额外结算目标全部流血）',
      counterplayZh: '引爆前务必先清干净流血与护盾抬血',
      signature: 'delayedBomb:void18:t2:detBleed:thanatos',
    },

    // === 4. VEDIC / HINDU MYTHOLOGY (ind_b01 - ind_b10) ===
    ind_b01: {
      mechId: 'ravana_ten_heads_stance', nameZh: '十首魔王轮转态', icon: '👹',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '十首轮转态', actionsBonus: 1, burnOnHit: 4 },
      telegraphZh: '切换十首轮转态（高频出手并附魔焰灼烧）',
      counterplayZh: '用缓速/致盲压制十首连击频率',
      signature: 'stance:airborne:burn4+multi:ravana',
    },
    ind_b02: {
      mechId: 'mahisha_iron_bull_zone', nameZh: '水牛魔皇铁蹄震格', icon: '🐃',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'mahisha_trample_zone', label: '铁蹄震裂格', icon: '🐃', dur: 2, effect: { dmgOnStay: 7, stunChance: 30 } },
      telegraphZh: '踏碎2号位形成2回合铁蹄震裂格（滞留震伤+眩晕）',
      counterplayZh: '及时换位离开2号位避开余震',
      signature: 'tileZone:hero:r2:dmg7+stun30:mahisha',
    },
    ind_b03: {
      mechId: 'vritra_drought_thunder_bomb', nameZh: '旱灾雷龙蓄旱雷', icon: '⛈️',
      primitive: 'delayedBomb',
      primSpec: { id: 'vritra_drought_bomb', label: '蓄旱天雷印', icon: '⛈️', baseDmg: 15, turns: 2, elem: 'shock', detonateOnPush: true },
      telegraphZh: '在后排埋下2回合蓄旱天雷印（爆裂同时削减治疗量）',
      counterplayZh: '提前解除重伤并在雷爆前套上群体护盾',
      signature: 'delayedBomb:backHero:shock15:t2:vritra',
    },
    ind_b04: {
      mechId: 'kali_blood_dance_zone', nameZh: '黑母迦梨血舞祭格', icon: '🩸',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'kali_blood_dance', label: '血舞祭坛格', icon: '🩸', dur: 3, effect: { bleedTick: 7, stressTick: 6 } },
      telegraphZh: '在1号位展开3回合血舞祭坛格（重流血7+狂乱增压）',
      counterplayZh: '前排轮换并准备止血与稳压技能',
      signature: 'tileZone:hero:r1:bleed7+stress6:kali',
    },
    ind_b05: {
      mechId: 'yama_karma_noose_link', nameZh: '阎摩业力索魂链', icon: '⛓️',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '业力索魂链', icon: '⛓️', ratio: 0.42, dur: 2, targetRule: 'highestDmgHero' },
      telegraphZh: '锁定最高输出英雄结2回合业力链，反弹42%伤害',
      counterplayZh: '主C暂停满功率轰炸，改由副手破链或先套减伤',
      signature: 'unitLink:highestDmg:reflect42:dur2:yama',
    },
    ind_b06: {
      mechId: 'rahu_eclipse_devour_stance', nameZh: '蚀日魔首吞光态', icon: '🌑',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '蚀日吞光态', torchDelta: -20, lifesteal: 0.35 },
      telegraphZh: '切入蚀日吞光态（火把-20并获得吸血）',
      counterplayZh: '立刻点火把并施加「重伤」切断吞光吸血',
      signature: 'stance:night_veil:torch-20+steal35:rahu',
    },
    ind_b07: {
      mechId: 'ketu_comet_tail_bomb', nameZh: '彗尾暗蛇陨尾雷', icon: '☄️',
      primitive: 'delayedBomb',
      primSpec: { id: 'ketu_comet_bomb', label: '暗蛇陨尾雷', icon: '☄️', baseDmg: 14, turns: 2, elem: 'void', scalesWithTorch: true },
      telegraphZh: '在随机两位英雄间埋设2回合陨尾雷（暗度越高爆伤越重）',
      counterplayZh: '维持高火把并在2回合内净化印记',
      signature: 'delayedBomb:void14:t2:torchScale:ketu',
    },
    ind_b08: {
      mechId: 'hiranya_golden_armor_stance', nameZh: '金床阿修罗金身态', icon: '🛡️',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '阿修罗金身', protBonus: 35, dmgReflect: 0.25 },
      telegraphZh: '开启阿修罗金身态（高护甲+25%反伤）',
      counterplayZh: '使用真伤/穿甲与持续伤害绕过金身反震',
      signature: 'stance:bulwark:prot35+reflect25:hiranya',
    },
    ind_b09: {
      mechId: 'kumbha_slumber_quake_bomb', nameZh: '巨魔醒震延时雷', icon: '🪨',
      primitive: 'delayedBomb',
      primSpec: { id: 'kumbha_quake_bomb', label: '醒震塌方雷', icon: '🪨', baseDmg: 19, turns: 3, elem: 'burn', detonateOnPush: false },
      telegraphZh: '蓄力3回合醒震塌方雷（极高延迟重击，可被眩晕拖延）',
      counterplayZh: '3回合内集火眩晕或拉满全体格挡硬吃',
      signature: 'delayedBomb:burn19:t3:heavyQuake:kumbha',
    },
    ind_b10: {
      mechId: 'vasuki_churning_venom_zone', nameZh: '婆苏吉搅海毒雾格', icon: '🐍',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'vasuki_venom_zone', label: '搅海毒雾格', icon: '🐍', dur: 3, effect: { blightTick: 7, blindChance: 40 } },
      telegraphZh: '在4号位吐出3回合搅海毒雾格（重剧毒7+致盲）',
      counterplayZh: '后排前移换位并用解毒药剂净化',
      signature: 'tileZone:hero:r4:blight7+blind40:vasuki',
    },

    // === 5. CELTIC MYTHOLOGY (cel_b01 - cel_b10) ===
    cel_b01: {
      mechId: 'balor_evil_eye_beam_bomb', nameZh: '巴罗尔魔眼焦灼雷', icon: '👁️',
      primitive: 'delayedBomb',
      primSpec: { id: 'balor_eye_bomb', label: '魔眼焦灼印', icon: '👁️', baseDmg: 18, turns: 2, elem: 'burn', detonateOnPush: false },
      telegraphZh: '睁开魔眼锁定前排挂2回合焦灼印（贯穿爆破）',
      counterplayZh: '致盲巴罗尔或对锁定目标施加格挡盾',
      signature: 'delayedBomb:frontHero:burn18:t2:balor',
    },
    cel_b02: {
      mechId: 'morrigan_crow_omen_link', nameZh: '莫瑞甘鸦群厄运链', icon: '🐦‍⬛',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '鸦群厄运链', icon: '🐦‍⬛', ratio: 0.35, dur: 3, targetRule: 'lowestHpHero' },
      telegraphZh: '与残血英雄结3回合鸦群厄运链（受击增压+放大暴击）',
      counterplayZh: '优先抬高残血英雄血线并清除厄运连线',
      signature: 'unitLink:lowestHp:stress+critAmp:morrigan',
    },
    cel_b03: {
      mechId: 'cernunnos_antler_thorn_zone', nameZh: '鹿角古神荆棘林格', icon: '🦌',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'cernunnos_thorn_zone', label: '古神荆棘格', icon: '🦌', dur: 3, effect: { bleedTick: 5, rootSlow: 3 } },
      telegraphZh: '在2号位生长出3回合古神荆棘格（流血5+缠绕减速）',
      counterplayZh: '移出2号位或以火系技能压制自然荆棘',
      signature: 'tileZone:hero:r2:bleed5+slow3:cernunnos',
    },
    cel_b04: {
      mechId: 'crom_blood_harvest_link', nameZh: '金蛇血祭丰收链', icon: '🐍',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '血祭丰收链', icon: '🐍', ratio: 0.45, dur: 2, targetRule: 'highestHpHero' },
      telegraphZh: '锁定最高血量英雄结2回合血祭链，汲取45%伤害转盾',
      counterplayZh: '上重伤/破盾并在2回合内转移火力打断吸血',
      signature: 'unitLink:highestHp:siphon45+shield:crom',
    },
    cel_b05: {
      mechId: 'arawn_wild_hunt_stance', nameZh: '冥界狂猎追迹态', icon: '🏇',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '冥界狂猎态', spdBonus: 5, markBonus: 35 },
      telegraphZh: '吹响猎号切入冥界狂猎态（高速追击标记目标）',
      counterplayZh: '第一时间清除英雄身上的标记，避免被狂猎秒杀',
      signature: 'stance:airborne:spd5+mark35:arawn',
    },
    cel_b06: {
      mechId: 'cuchulainn_gaebolg_thorn_bomb', nameZh: '穿刺死棘枪定时雷', icon: '🔱',
      primitive: 'delayedBomb',
      primSpec: { id: 'gaebolg_bomb', label: '死棘倒刺雷', icon: '🔱', baseDmg: 15, turns: 1, elem: 'bleed', detonateAllBleed: true },
      telegraphZh: '刺入1回合死棘倒刺雷（次轮爆发并引爆目标全额流血）',
      counterplayZh: '当回合立刻止血并护卫中枪单位',
      signature: 'delayedBomb:bleed15:t1:detBleed:cuchulainn',
    },
    cel_b07: {
      mechId: 'bres_tyrant_tax_zone', nameZh: '暴君重税枯竭格', icon: '👑',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'bres_tax_zone', label: '重税枯竭格', icon: '👑', dur: 3, effect: { stressTick: 7, dmgDown: 20 } },
      telegraphZh: '在3号位施加3回合重税枯竭格（降伤20%+持续增压）',
      counterplayZh: '将主力输出移出3号位避开枯竭惩罚',
      signature: 'tileZone:hero:r3:stress7+dmgDown20:bres',
    },
    cel_b08: {
      mechId: 'cath_palug_shield_eater_stance', nameZh: '噬盾魔猫裂甲态', icon: '🐈‍⬛',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '噬盾裂甲态', shieldBreak: true, dodgeBonus: 18 },
      telegraphZh: '切入噬盾裂甲态（摧毁护盾并提升闪避）',
      counterplayZh: '以高命中/必中技能与持续伤害替代堆盾拖延',
      signature: 'stance:airborne:shieldBreak+dodge18:cath',
    },
    cel_b09: {
      mechId: 'lugh_shadow_spear_zone', nameZh: '暗影魔枪穿阵格', icon: '☄️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'lugh_spear_zone', label: '暗影枪痕格', icon: '☄️', dur: 2, effect: { dmgOnStay: 8, armorPierce: true } },
      telegraphZh: '在4号位留下2回合暗影枪痕格（无视护甲贯穿灼痛）',
      counterplayZh: '后排迅速前移避开枪痕，切勿站桩硬抗',
      signature: 'tileZone:hero:r4:pierceDmg8:lugh',
    },
    cel_b10: {
      mechId: 'olliphast_bog_swallow_bomb', nameZh: '沼泽海龙吞泥雷', icon: '🐊',
      primitive: 'delayedBomb',
      primSpec: { id: 'olliphast_bog_bomb', label: '沼泽吞泥雷', icon: '🐊', baseDmg: 13, turns: 2, elem: 'blight', detonateOnPush: true },
      telegraphZh: '在前排埋设2回合沼泽吞泥雷（推拉即爆并附重剧毒）',
      counterplayZh: '稳住前排阵型不乱位移，备好群体解毒',
      signature: 'delayedBomb:blight13:t2:pushDet:olliphast',
    },
  };

  function pickHeroTarget(state, rule) {
    const heroes = (state && state.heroes || []).filter(h => h && !h.dead && h.hp > 0);
    if (!heroes.length) return null;
    if (rule === 'highestHpHero') return heroes.slice().sort((a, b) => (b.hp || 0) - (a.hp || 0))[0];
    if (rule === 'lowestHpHero') return heroes.slice().sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
    if (rule === 'lowestStressHero') return heroes.slice().sort((a, b) => (a.stress || 0) - (b.stress || 0))[0];
    if (rule === 'highestDodgeHero') return heroes.slice().sort((a, b) => (b.dodge || 0) - (a.dodge || 0))[0];
    if (rule === 'highestDmgHero') return heroes.slice().sort((a, b) => (b.atk || b.dmgMax || 0) - (a.atk || a.dmgMax || 0))[0];
    if (rule === 'backHero') return heroes[heroes.length - 1];
    return heroes[0];
  }

  function _isBossP1En() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl && /^en/i.test(dl)) return true;
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        if (localStorage.getItem('dd_lang') === 'en') return true;
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function _titleFromId(id) {
    return String(id || 'Boss Mechanism')
      .split('_')
      .filter(Boolean)
      .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); })
      .join(' ');
  }

  function _buildEnBossMech(spec) {
    if (!spec) return null;
    var nameEn = _titleFromId(spec.mechId);
    var ps = spec.primSpec || {};
    var teleEn = '';
    var counterEn = '';
    if (spec.primitive === 'tileZone') {
      var side = ps.side === 'enemy' ? 'Enemy' : 'Hero';
      var rank = ps.rank || 1;
      var dur = ps.dur || 2;
      teleEn = 'Deploys a ' + dur + 'T tile hazard on ' + side + ' Rank ' + rank + ' (' + nameEn + ')';
      counterEn = 'Reposition off Rank ' + rank + ' or overwrite the tile zone';
    } else if (spec.primitive === 'unitLink') {
      var pct = Math.round((ps.ratio || 0.35) * 100);
      var ldur = ps.dur || 2;
      teleEn = 'For ' + ldur + 'T, forms a ' + pct + '% fate link (' + nameEn + ')';
      counterEn = 'Shield the linked hero or cleanse the tether before bursting';
    } else if (spec.primitive === 'delayedBomb') {
      var dmg = ps.baseDmg || 12;
      var turns = ps.turns || 2;
      var pushNote = ps.detonateOnPush ? ' — detonates immediately if pushed/pulled' : '';
      teleEn = 'Plants a ' + turns + 'T delayed hex (' + dmg + ' base DMG' + pushNote + ')';
      counterEn = ps.detonateOnPush ? 'Cleanse before detonation and avoid forced movement' : 'Cleanse or shield target before the countdown expires';
    } else {
      var tNote = ps.torchDelta ? ' (Torch ' + (ps.torchDelta > 0 ? '+' : '') + ps.torchDelta + ')' : '';
      teleEn = 'Shifts into ' + nameEn + ' stance' + tNote;
      counterEn = 'Adjust Torch light and counter with ranged/status pressure';
    }
    return {
      nameEn: nameEn,
      telegraphEn: teleEn,
      counterplayEn: counterEn,
      labelEn: nameEn
    };
  }

  function getBossUniqueMechP1(bossId) {
    const raw = (bossId && BOSS_UNIQUE_MECHS_P1[bossId]) || null;
    if (!raw) return null;
    if (!_isBossP1En()) return raw;
    const en = _buildEnBossMech(raw);
    const ps = raw.primSpec ? Object.assign({}, raw.primSpec, { label: en.labelEn }) : raw.primSpec;
    return Object.assign({}, raw, {
      nameZh: en.nameEn,
      nameEn: en.nameEn,
      telegraphZh: en.telegraphEn,
      telegraphEn: en.telegraphEn,
      counterplayZh: en.counterplayEn,
      counterplayEn: en.counterplayEn,
      primSpec: ps
    });
  }

  function _bossMechTitleEn(mechId) {
    return String(mechId || '').split('_').filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  function _attachBossMechEn(entry) {
    if (!entry || typeof entry !== 'object') return entry;
    const ps = entry.primSpec || {};
    if (!entry.nameEn) entry.nameEn = _bossMechTitleEn(entry.mechId);
    if (!entry.telegraphEn) {
      if (entry.primitive === 'tileZone') {
        const rk = ps.rank || 1;
        const dur = ps.dur || 2;
        entry.telegraphEn = `Deploys ${dur}T ${entry.nameEn} on Hero Rank ${rk} (penalizes heroes staying on tile).`;
      } else if (entry.primitive === 'unitLink') {
        const pct = Math.round((ps.ratio || 0.35) * 100);
        const dur = ps.dur || 2;
        entry.telegraphEn = `Binds a ${dur}T ${entry.nameEn} tether transferring ${pct}% damage/pressure.`;
      } else if (entry.primitive === 'delayedBomb') {
        const t = ps.turns || 2;
        const dmg = ps.baseDmg || 10;
        const elem = ps.elem ? (String(ps.elem).toUpperCase() + ' ') : '';
        entry.telegraphEn = `Plants a ${t}T ${elem}${entry.nameEn} (${dmg} base DMG${ps.detonateOnPush ? ', detonates on push/pull' : ''}).`;
      } else {
        entry.telegraphEn = `Shifts into ${entry.nameEn} Boss Stance, altering defense & counter rules.`;
      }
    }
    if (!entry.counterplayEn) {
      if (entry.primitive === 'tileZone') {
        entry.counterplayEn = `Reposition off Rank ${ps.rank || 1} or overwrite with an allied tile zone.`;
      } else if (entry.primitive === 'unitLink') {
        entry.counterplayEn = 'Shield or cleanse the tethered hero before focusing the Boss.';
      } else if (entry.primitive === 'delayedBomb') {
        entry.counterplayEn = ps.detonateOnPush
          ? 'Cleanse or guard before detonation; avoid pushing/pulling the marked hero.'
          : 'Cleanse, guard, or raise Torch before the fuse expires.';
      } else {
        entry.counterplayEn = 'Break stance with Stun, Rank Displacement, or an Elemental Reaction.';
      }
    }
    return entry;
  }

  Object.keys(BOSS_UNIQUE_MECHS_P1).forEach((k) => _attachBossMechEn(BOSS_UNIQUE_MECHS_P1[k]));

  function executeBossUniqueMechP1(state, boss) {
    if (!state || !boss || !BOSS_UNIQUE_MECHS_P1[boss.id]) return null;
    const spec = getBossUniqueMechP1(boss.id);
    const bp = global && global.DDBattlefieldPrimitives;
    let primResult = null;

    if (bp) {
      if (spec.primitive === 'tileZone') {
        const _tzSpec = Object.assign({ ownerUid: boss.uid || boss.id }, spec.primSpec, _isBossP1En() ? { label: spec.nameEn || spec.primSpec.label } : {});
        primResult = (typeof bp.deployTileZone === 'function' && bp.deployTileZone.length >= 3)
          ? bp.deployTileZone(state, _tzSpec.side || 'hero', _tzSpec.rank || 1, _tzSpec)
          : bp.deployTileZone(state, _tzSpec);
      } else if (spec.primitive === 'delayedBomb') {
        const tgt = pickHeroTarget(state, spec.primSpec.targetRule || 'frontHero');
        if (tgt) primResult = bp.plantDelayedBomb(state, tgt, Object.assign({ ownerUid: boss.uid || boss.id }, spec.primSpec, _isBossP1En() ? { label: spec.nameEn || spec.primSpec.label } : {}));
      } else if (spec.primitive === 'unitLink') {
        const tgt = pickHeroTarget(state, spec.primSpec.targetRule || 'frontHero');
        if (tgt) primResult = bp.createUnitLink(state, boss, tgt, Object.assign({}, spec.primSpec, _isBossP1En() ? { label: spec.nameEn || spec.primSpec.label } : {}));
      } else if (spec.primitive === 'stance') {
        primResult = bp.setUnitStance(state, boss, spec.primSpec.stanceKey || 'whale_bulwark_form');
      }
    }

    if (Array.isArray(state.log)) {
      if (_isBossP1En()) {
        state.log.push(`${spec.icon} [Boss Unique · ${spec.nameEn || spec.nameZh}] ${boss.en_name || boss.name || boss.id}: ${spec.telegraphEn || spec.telegraphZh}`);
      } else {
        state.log.push(`${spec.icon} [Boss专属·${spec.nameZh}] ${boss.zh_name || boss.id}：${spec.telegraphZh}`);
      }
    }
    if (global && global.DDEvents && typeof global.DDEvents.emit === 'function') {
      global.DDEvents.emit('combat:boss_unique_mech', {
        bossId: boss.id,
        mechId: spec.mechId,
        nameZh: spec.nameZh,
        primitive: spec.primitive,
        telegraphZh: spec.telegraphZh,
        nameEn: spec.nameEn,
        telegraphEn: spec.telegraphEn,
        counterplayZh: spec.counterplayZh,
        counterplayEn: spec.counterplayEn,
      });
    }
    return { triggered: true, mechId: spec.mechId, nameZh: spec.nameZh, primitive: spec.primitive, primResult };
  }

  const api = {
    BOSS_UNIQUE_MECHS_P1,
    getBossUniqueMechP1,
    executeBossUniqueMechP1,
  };

  global.DDBossUniqueMechsP1 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
