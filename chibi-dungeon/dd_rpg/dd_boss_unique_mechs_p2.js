(function (global) {
  'use strict';

  // M4_R88: Boss Exclusive Differentiated AI Mechanisms — Part 2 (50 Bosses: Yomi/Japan, Sumerian, Egyptian, Aztec/Maya, Slavic)
  // Completes 100/100 unique Boss AI mechanisms wired to the 4 visible battlefield primitives (0 shared templates).

  const BOSS_UNIQUE_MECHS_P2 = {
    // === 6. JAPANESE / YOMI MYTHOLOGY (jpn_b01 - jpn_b10) ===
    jpn_b01: {
      mechId: 'orochi_eight_heads_zone', nameZh: '八岐毒雷双域格', icon: '🐍',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'orochi_dual_zone', label: '八岐毒雷格', icon: '🐍', dur: 3, effect: { blightTick: 5, shockTick: 4 } },
      telegraphZh: '在1号位交织3回合八岐毒雷格（剧毒5+感电4双重侵蚀）',
      counterplayZh: '前排移出1号位并以净化解除元素叠加',
      signature: 'tileZone:hero:r1:blight5+shock4:orochi',
    },
    jpn_b02: {
      mechId: 'shuten_sake_frenzy_stance', nameZh: '酒吞童子鬼酒狂态', icon: '🍶',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '鬼酒狂醉态', dmgBonus: 26, selfBurn: 3 },
      telegraphZh: '痛饮鬼酒切入狂醉态（高伤猛击但自身易受控）',
      counterplayZh: '趁狂醉态高易伤窗口上眩晕与集火爆发',
      signature: 'stance:airborne:dmg26+vuln:shuten',
    },
    jpn_b03: {
      mechId: 'tamamo_killing_stone_bomb', nameZh: '杀生石九尾瘴雷', icon: '🦊',
      primitive: 'delayedBomb',
      primSpec: { id: 'tamamo_stone_bomb', label: '杀生石瘴雷', icon: '🦊', baseDmg: 15, turns: 2, elem: 'blight', detonateOnPush: true },
      telegraphZh: '在后排埋下2回合杀生石瘴雷（爆裂附剧毒与增压）',
      counterplayZh: '2回合内净化或高抗毒硬吃，勿误推引爆',
      signature: 'delayedBomb:backHero:blight15:t2:tamamo',
    },
    jpn_b04: {
      mechId: 'sutoku_tengu_curse_link', nameZh: '大怨灵天狗怨念链', icon: '👺',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '大怨灵诅咒链', icon: '👺', ratio: 0.40, dur: 3, targetRule: 'lowestStressHero' },
      telegraphZh: '锁定最低压英雄结3回合怨念链，将其承受伤害转为全队压力',
      counterplayZh: '对被链英雄套盾减少实际掉血并带减压位',
      signature: 'unitLink:lowestStress:dmgToStress40:sutoku',
    },
    jpn_b05: {
      mechId: 'izanami_yomi_defile_zone', nameZh: '黄泉污秽腐朽格', icon: '☠️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'izanami_yomi_zone', label: '黄泉污秽格', icon: '☠️', dur: 3, effect: { grievous: true, blightTick: 6 } },
      telegraphZh: '在3号位蔓延3回合黄泉污秽格（重伤-45%受疗+重剧毒）',
      counterplayZh: '移出3号位再施放群体治疗，备好净化',
      signature: 'tileZone:hero:r3:grievous+blight6:izanami',
    },
    jpn_b06: {
      mechId: 'susanoo_storm_blade_stance', nameZh: '须佐之男天丛云态', icon: '🌪️',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '天丛云风暴态', riposte: true, shockOnHit: 4 },
      telegraphZh: '拔出天丛云切入风暴态（受击反斩并附加感电）',
      counterplayZh: '用远程/控制破除反击姿态，避免低伤近战硬撞',
      signature: 'stance:airborne:riposte+shock4:susanoo',
    },
    jpn_b07: {
      mechId: 'amaterasu_black_eclipse_bomb', nameZh: '黑日蚀天岩户雷', icon: '🌑',
      primitive: 'delayedBomb',
      primSpec: { id: 'amaterasu_eclipse_bomb', label: '黑日蚀灼雷', icon: '🌑', baseDmg: 17, turns: 2, elem: 'burn', scalesWithTorch: true },
      telegraphZh: '在英雄全体挂2回合黑日蚀灼雷（随火把波动触发高爆）',
      counterplayZh: '控制火把亮度并在引爆回合拉满全体护盾',
      signature: 'delayedBomb:burn17:t2:torchScale:amaterasu',
    },
    jpn_b08: {
      mechId: 'raijin_sky_drum_zone', nameZh: '天鼓雷神落雷格', icon: '🥁',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'raijin_drum_zone', label: '天鼓落雷格', icon: '🥁', dur: 2, effect: { shockTick: 7, stunChance: 40 } },
      telegraphZh: '敲响天鼓在2号位布2回合落雷格（高感电+强眩晕）',
      counterplayZh: '立刻位移避开2号位或开启免控',
      signature: 'tileZone:hero:r2:shock7+stun40:raijin',
    },
    jpn_b09: {
      mechId: 'fujin_black_gale_zone', nameZh: '黑风袋乱阵飓风格', icon: '💨',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'fujin_gale_zone', label: '黑风乱阵格', icon: '💨', dur: 3, effect: { shuffleTeam: true, dodgeDown: 15 } },
      telegraphZh: '在4号位掀起3回合黑风乱阵格（打乱站位并降闪避）',
      counterplayZh: '配置多站位兼容技能，防止后排被吹至前排卡手',
      signature: 'tileZone:hero:r4:shuffle+dodgeDown15:fujin',
    },
    jpn_b10: {
      mechId: 'otakemaru_three_swords_link', nameZh: '大岳丸三明剑锁链', icon: '⚔️',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '三明剑锁链', icon: '⚔️', ratio: 0.38, dur: 2, targetRule: 'highestDmgHero' },
      telegraphZh: '以三明剑锁定主C结2回合剑链（分摊38%伤害+破甲）',
      counterplayZh: '主C暂转辅助或套高盾，由副手击破Boss护势',
      signature: 'unitLink:highestDmg:share38+shred:otakemaru',
    },

    // === 7. SUMERIAN / BABYLONIAN MYTHOLOGY (sum_b01 - sum_b10) ===
    sum_b01: {
      mechId: 'tiamat_primordial_sea_zone', nameZh: '提亚马特混沌母海格', icon: '🌊',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'tiamat_sea_zone', label: '混沌母海格', icon: '🌊', dur: 3, effect: { dmgOnStay: 8, stressTick: 6 } },
      telegraphZh: '在1号位涌出3回合混沌母海格（每回合蚀血8+增压6）',
      counterplayZh: '前排轮换抗海潮并用护盾抵消滞留蚀血',
      signature: 'tileZone:hero:r1:dmg8+stress6:tiamat',
    },
    sum_b02: {
      mechId: 'kingu_tablet_destiny_link', nameZh: '天命石板篡权链', icon: '📜',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '天命篡权链', icon: '📜', ratio: 0.40, dur: 2, targetRule: 'highestHpHero' },
      telegraphZh: '以天命石板与高血英雄结2回合链，窃取增益并共伤40%',
      counterplayZh: '2回合内避免对被链者叠加护盾增益，先清链',
      signature: 'unitLink:highestHp:stealBuff+share40:kingu',
    },
    sum_b03: {
      mechId: 'ereshkigal_kur_cage_bomb', nameZh: '库尔冥府七门雷', icon: '🚪',
      primitive: 'delayedBomb',
      primSpec: { id: 'kur_seven_gates_bomb', label: '库尔七门咒', icon: '🚪', baseDmg: 16, turns: 2, elem: 'void', detonateOnPush: false },
      telegraphZh: '在英雄身上刻下2回合库尔七门咒（爆裂剥离护甲与增益）',
      counterplayZh: '引爆前先净化咒印，避免全队护甲被一键清零',
      signature: 'delayedBomb:void16:t2:stripBuff:ereshkigal',
    },
    sum_b04: {
      mechId: 'nergal_plague_war_zone', nameZh: '内尔伽勒瘟疫战格', icon: '☣️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'nergal_plague_zone', label: '冥战瘟疫格', icon: '☣️', dur: 3, effect: { blightTick: 7, dmgDown: 15 } },
      telegraphZh: '在2号位扩散3回合冥战瘟疫格（重剧毒7+降攻15%）',
      counterplayZh: '及时位移出2号位并携带解毒净化',
      signature: 'tileZone:hero:r2:blight7+dmgDown15:nergal',
    },
    sum_b05: {
      mechId: 'marduk_imhullu_wind_bomb', nameZh: '马尔杜克七恶风雷', icon: '🌪️',
      primitive: 'delayedBomb',
      primSpec: { id: 'marduk_wind_bomb', label: '七恶风压雷', icon: '🌪️', baseDmg: 15, turns: 1, elem: 'shock', detonateOnPush: true },
      telegraphZh: '在前排埋下1回合七恶风压雷（推拉即刻引爆并吹乱阵型）',
      counterplayZh: '1回合内稳住前排站位并套上格挡硬吃',
      signature: 'delayedBomb:frontHero:shock15:t1:pushDet:marduk',
    },
    sum_b06: {
      mechId: 'ishtar_venus_barrage_stance', nameZh: '伊什塔尔金星战态', icon: '⭐',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '金星战神态', critBonus: 20, bleedOnHit: 5 },
      telegraphZh: '升空切入金星战神态（暴击+20%且普攻附重流血）',
      counterplayZh: '以致盲/降暴与远程防空技能打落金星态',
      signature: 'stance:airborne:crit20+bleed5:ishtar',
    },
    sum_b07: {
      mechId: 'enlil_deluge_decree_zone', nameZh: '恩利尔灭世洪水格', icon: '🌧️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'enlil_deluge_zone', label: '灭世洪水格', icon: '🌧️', dur: 3, effect: { pushBack: 1, freezeTick: 5 } },
      telegraphZh: '在3号位倾泻3回合灭世洪水格（冲退站位+霜蚀5）',
      counterplayZh: '移出3号位并保持中后排机动性',
      signature: 'tileZone:hero:r3:push1+freeze5:enlil',
    },
    sum_b08: {
      mechId: 'gugalanna_star_bull_stance', nameZh: '天之公牛星角冲态', icon: '🐂',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '星角铁壁态', protBonus: 32, pushOnHit: 2 },
      telegraphZh: '低下星角切入铁壁态（高护甲+冲撞击退2格）',
      counterplayZh: '穿甲/持续伤害破防并做好全队位移复位准备',
      signature: 'stance:bulwark:prot32+push2:gugalanna',
    },
    sum_b09: {
      mechId: 'apsu_abyss_slumber_link', nameZh: '阿普苏原初深水链', icon: '💧',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '原初深水链', icon: '💧', ratio: 0.35, dur: 3, targetRule: 'backHero' },
      telegraphZh: '与后排英雄结3回合深水链（强行拖慢速度并共担压力）',
      counterplayZh: '加速/净化后排并优先打破深水连线',
      signature: 'unitLink:backHero:slow+stressShare35:apsu',
    },
    sum_b10: {
      mechId: 'humbaba_cedar_roar_bomb', nameZh: '胡姆巴巴杉林嚎雷', icon: '🌲',
      primitive: 'delayedBomb',
      primSpec: { id: 'humbaba_roar_bomb', label: '杉林恐嚎雷', icon: '🌲', baseDmg: 14, turns: 2, elem: 'burn', detonateOnPush: true },
      telegraphZh: '在前排挂2回合杉林恐嚎雷（引爆附全队增压+破甲）',
      counterplayZh: '2回合内净化印记并备好全体稳压',
      signature: 'delayedBomb:frontHero:burn14+stress:humbaba',
    },

    // === 8. EGYPTIAN MYTHOLOGY (egy_b01 - egy_b10) ===
    egy_b01: {
      mechId: 'apophis_sun_devour_stance', nameZh: '阿波菲斯吞日暗态', icon: '🐍',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '吞日暗蛇态', torchDelta: -22, dmgBonus: 20 },
      telegraphZh: '吞噬圣船切入暗蛇态（火把-22并在低光下暴增攻击）',
      counterplayZh: '立刻连点圣火把拉回高光破除暗蛇增伤',
      signature: 'stance:night_veil:torch-22+dmg20:apophis',
    },
    egy_b02: {
      mechId: 'set_desert_sandstorm_zone', nameZh: '赛特红沙风暴格', icon: '🏜️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'set_sandstorm_zone', label: '红沙风暴格', icon: '🏜️', dur: 3, effect: { blindChance: 55, bleedTick: 5 } },
      telegraphZh: '在2号位卷起3回合红沙风暴格（高频致盲55%+沙蚀流血）',
      counterplayZh: '移出2号位或以必中技能无视沙暴致盲',
      signature: 'tileZone:hero:r2:blind55+bleed5:set',
    },
    egy_b03: {
      mechId: 'anubis_feather_scale_link', nameZh: '阿努比斯灵魂天平链', icon: '⚖️',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '灵魂天平链', icon: '⚖️', ratio: 0.45, dur: 2, targetRule: 'highestDmgHero' },
      telegraphZh: '以真理之羽锁定高攻英雄结2回合天平链，超额输出反噬自身',
      counterplayZh: '2回合内由辅助破盾/上持续伤害，主C避免单次溢伤反噬',
      signature: 'unitLink:highestDmg:scaleReflect45:anubis',
    },
    egy_b04: {
      mechId: 'osiris_duat_rebirth_zone', nameZh: '奥西里斯冥土复生格', icon: '🌿',
      primitive: 'tileZone',
      primSpec: { side: 'enemy', rank: 1, kind: 'osiris_rebirth_zone', label: '冥土复生格', icon: '🌿', dur: 3, effect: { enemyHot: 12, cleanseDot: true } },
      telegraphZh: '在自身脚下展开3回合冥土复生格（持续回血+清持续伤害）',
      counterplayZh: '用推拉把奥西里斯拖离复生格并挂重伤',
      signature: 'tileZone:enemy:r1:hot12+cleanse:osiris',
    },
    egy_b05: {
      mechId: 'ra_solar_corona_bomb', nameZh: '黑日蚀拉神日冕雷', icon: '☀️',
      primitive: 'delayedBomb',
      primSpec: { id: 'ra_corona_bomb', label: '黑日日冕雷', icon: '☀️', baseDmg: 18, turns: 2, elem: 'burn', detonateOnPush: false },
      telegraphZh: '在英雄中排悬置2回合黑日日冕雷（超高灼烧AOE爆裂）',
      counterplayZh: '2回合内叠满群体格挡/火抗并在爆前抬血',
      signature: 'delayedBomb:midHero:burn18:t2:ra',
    },
    egy_b06: {
      mechId: 'sekhmet_crimson_lion_stance', nameZh: '塞赫麦特屠戮狮态', icon: '🦁',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '屠戮炎狮态', lifesteal: 0.40, bleedOnHit: 6 },
      telegraphZh: '嗜血暴走切入炎狮态（重流血6+40%吸血续航）',
      counterplayZh: '必挂「重伤」砍半吸血并优先控场降压',
      signature: 'stance:airborne:steal40+bleed6:sekhmet',
    },
    egy_b07: {
      mechId: 'sobek_nile_deathroll_link', nameZh: '索贝克尼罗死亡翻滚链', icon: '🐊',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '死亡翻滚链', icon: '🐊', ratio: 0.40, dur: 2, targetRule: 'frontHero' },
      telegraphZh: '咬住前排结2回合死亡翻滚链（持续流血+强制锁位）',
      counterplayZh: '给被咬前排套高护卫盾并迅速集火破口',
      signature: 'unitLink:frontHero:lock+bleed+siphon40:sobek',
    },
    egy_b08: {
      mechId: 'horus_sky_dive_stance', nameZh: '荷鲁斯苍穹鹰击态', icon: '🦅',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '苍穹滞空态', meleeImmune: true, accBonus: 25 },
      telegraphZh: '展翼升空切入滞空态（免疫近战+高命中俯冲点杀）',
      counterplayZh: '全队改用远程/法术集火打落滞空态',
      signature: 'stance:airborne:meleeImmune+acc25:horus',
    },
    egy_b09: {
      mechId: 'ammit_heart_devour_bomb', nameZh: '阿米特噬心秤砣雷', icon: '🐊',
      primitive: 'delayedBomb',
      primSpec: { id: 'ammit_heart_bomb', label: '噬心审判雷', icon: '🐊', baseDmg: 17, turns: 1, elem: 'void', detonateAllBleed: true },
      telegraphZh: '对残血英雄埋下1回合噬心审判雷（连同流血一并吞噬）',
      counterplayZh: '当回合止血并抬高低血目标血线',
      signature: 'delayedBomb:lowestHp:void17:t1:detBleed:ammit',
    },
    egy_b10: {
      mechId: 'thoth_forbidden_scroll_zone', nameZh: '托特禁典月蚀格', icon: '🌙',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'thoth_scroll_zone', label: '禁典月蚀格', icon: '🌙', dur: 3, effect: { cdDelay: 1, stressTick: 7 } },
      telegraphZh: '在4号位摊开3回合禁典月蚀格（延长技能冷却+月蚀增压）',
      counterplayZh: '辅助/奶妈避开4号位，防止关键急救被卡CD',
      signature: 'tileZone:hero:r4:cdDelay1+stress7:thoth',
    },

    // === 9. AZTEC / MAYA MYTHOLOGY (azt_b01 - azt_b10) ===
    azt_b01: {
      mechId: 'quetzal_sun_calendar_zone', nameZh: '羽蛇神太阳历法格', icon: '🪶',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'quetzal_sun_zone', label: '太阳历法格', icon: '🪶', dur: 3, effect: { burnTick: 6, bleedTick: 4 } },
      telegraphZh: '在1号位刻下3回合太阳历法格（日灼6+羽刃流血4）',
      counterplayZh: '前排移出1号位并备好净化',
      signature: 'tileZone:hero:r1:burn6+bleed4:quetzal',
    },
    azt_b02: {
      mechId: 'tezcat_obsidian_mirror_link', nameZh: '烟雾黑曜镜影链', icon: '🪞',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '黑曜镜影链', icon: '🪞', ratio: 0.45, dur: 2, targetRule: 'highestDmgHero' },
      telegraphZh: '张开黑曜烟雾镜与主C结2回合镜链，折射45%爆发伤害',
      counterplayZh: '用破镜控制或持续伤害消耗替代直接核爆',
      signature: 'unitLink:highestDmg:mirrorReflect45:tezcat',
    },
    azt_b03: {
      mechId: 'mictlan_bone_altar_bomb', nameZh: '米克特兰白骨祭雷', icon: '💀',
      primitive: 'delayedBomb',
      primSpec: { id: 'mictlan_bone_bomb', label: '白骨冥祭雷', icon: '💀', baseDmg: 16, turns: 2, elem: 'void', detonateOnPush: true },
      telegraphZh: '在后排埋下2回合白骨冥祭雷（爆裂附重伤与暗伤）',
      counterplayZh: '2回合内净化或套盾，切忌推拉提前引爆',
      signature: 'delayedBomb:backHero:void16+grievous:mictlan',
    },
    azt_b04: {
      mechId: 'huitzil_blood_sun_stance', nameZh: '血阳战神蜂鸟狂态', icon: '🦅',
      primitive: 'stance',
      primSpec: { stanceKey: 'dragon_airborne', label: '血阳蜂鸟态', spdBonus: 6, burnOnHit: 5 },
      telegraphZh: '燃血切入蜂鸟战态（极速连击+血阳灼烧）',
      counterplayZh: '以缓速/眩晕压制先手节奏，防止连续收割',
      signature: 'stance:airborne:spd6+burn5:huitzil',
    },
    azt_b05: {
      mechId: 'coatlicue_serpent_skirt_zone', nameZh: '蛇裙大地母神噬格', icon: '🐍',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'coatlicue_skirt_zone', label: '蛇裙噬地格', icon: '🐍', dur: 3, effect: { blightTick: 6, bleedTick: 5 } },
      telegraphZh: '在2号位展开3回合蛇裙噬地格（剧毒6+流血5双持续伤害）',
      counterplayZh: '迅速移出2号位并用群体解毒止血',
      signature: 'tileZone:hero:r2:blight6+bleed5:coatlicue',
    },
    azt_b06: {
      mechId: 'camazotz_xibalba_bat_link', nameZh: '西巴尔巴血蝠汲链', icon: '🦇',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '血蝠吸血链', icon: '🦇', ratio: 0.45, dur: 2, targetRule: 'lowestHpHero' },
      telegraphZh: '倒挂锁定残血英雄结2回合血蝠链，吸血45%并压暗火把',
      counterplayZh: '挂重伤+补火把并立即护卫残血单位',
      signature: 'unitLink:lowestHp:siphon45+torch-:camazotz',
    },
    azt_b07: {
      mechId: 'kukulkan_pyramid_gale_bomb', nameZh: '库库尔坎阶梯风雷', icon: '🌪️',
      primitive: 'delayedBomb',
      primSpec: { id: 'kukulkan_gale_bomb', label: '阶梯飓风雷', icon: '🌪️', baseDmg: 14, turns: 1, elem: 'shock', detonateOnPush: true },
      telegraphZh: '在前排卷起1回合阶梯飓风雷（次轮爆发并击退2格）',
      counterplayZh: '稳住阵型并备好前排突进复位技能',
      signature: 'delayedBomb:frontHero:shock14+push2:kukulkan',
    },
    azt_b08: {
      mechId: 'ahpuch_bell_rot_zone', nameZh: '阿普奇腐铃死疫格', icon: '🔔',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'ahpuch_bell_zone', label: '腐铃死疫格', icon: '🔔', dur: 3, effect: { blightTick: 6, stressTick: 7 } },
      telegraphZh: '在3号位摇响3回合腐铃死疫格（剧毒6+丧钟增压7）',
      counterplayZh: '移出3号位并及时解毒减压',
      signature: 'tileZone:hero:r3:blight6+stress7:ahpuch',
    },
    azt_b09: {
      mechId: 'tlaloc_jade_storm_zone', nameZh: '特拉洛克玉雨雷暴格', icon: '⛈️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 4, kind: 'tlaloc_storm_zone', label: '玉雨雷暴格', icon: '⛈️', dur: 2, effect: { shockTick: 6, freezeTick: 4 } },
      telegraphZh: '在4号位倾下2回合玉雨雷暴格（感电6+冻雨4触发超导）',
      counterplayZh: '后排前移避开双元素叠加，防被超导连控',
      signature: 'tileZone:hero:r4:shock6+freeze4:tlaloc',
    },
    azt_b10: {
      mechId: 'xipe_flayed_seed_bomb', nameZh: '剥皮之主蜕皮血雷', icon: '🩸',
      primitive: 'delayedBomb',
      primSpec: { id: 'xipe_flayed_bomb', label: '蜕皮血种雷', icon: '🩸', baseDmg: 16, turns: 2, elem: 'bleed', detonateAllBleed: true },
      telegraphZh: '植入2回合蜕皮血种雷（引爆时按全队流血总层数翻倍）',
      counterplayZh: '引爆前清空全队流血状态可降低爆破伤害',
      signature: 'delayedBomb:bleed16:t2:teamBleedScale:xipe',
    },

    // === 10. SLAVIC MYTHOLOGY (sla_b01 - sla_b10) ===
    sla_b01: {
      mechId: 'chernobog_black_frost_stance', nameZh: '黑神永冬暗幕态', icon: '🌑',
      primitive: 'stance',
      primSpec: { stanceKey: 'twin_night_veil', label: '永冬暗幕态', torchDelta: -18, freezeAll: 4 },
      telegraphZh: '降下黑神暗幕（火把-18+全队霜蚀+近战偏斜）',
      counterplayZh: '拉高火把并以火系远程技迅速打破暗幕态',
      signature: 'stance:night_veil:torch-18+freeze4:chernobog',
    },
    sla_b02: {
      mechId: 'koschei_needle_phylactery_link', nameZh: '科什切伊命针护心链', icon: '🪡',
      primitive: 'unitLink',
      primSpec: { kind: 'curse_link', label: '命针护心链', icon: '🪡', ratio: 0.45, dur: 3, targetRule: 'highestHpHero' },
      telegraphZh: '将不死命针与高血英雄结3回合链，转移45%致命伤',
      counterplayZh: '先用净化/控场破除命针链再交处决大招',
      signature: 'unitLink:highestHp:phylactery45:koschei',
    },
    sla_b03: {
      mechId: 'babayaga_mortar_cauldron_bomb', nameZh: '芭芭雅嘎铁臼毒锅雷', icon: '🧙‍♀️',
      primitive: 'delayedBomb',
      primSpec: { id: 'babayaga_cauldron_bomb', label: '铁臼沸锅雷', icon: '🧙‍♀️', baseDmg: 15, turns: 2, elem: 'blight', detonateOnPush: true },
      telegraphZh: '掷出2回合铁臼沸锅雷（推拉早爆并泼洒剧毒与致盲）',
      counterplayZh: '2回合内净化或稳定站位，备好解毒解盲',
      signature: 'delayedBomb:blight15+blind:t2:babayaga',
    },
    sla_b04: {
      mechId: 'perun_oak_thunder_zone', nameZh: '佩伦圣橡雷斧格', icon: '🪓',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 1, kind: 'perun_thunder_zone', label: '圣橡雷斧格', icon: '🪓', dur: 2, effect: { shockTick: 7, protShred: 20 } },
      telegraphZh: '雷斧劈裂1号位形成2回合圣橡雷斧格（感电7+碎甲20）',
      counterplayZh: '前排迅速换位避开碎甲感电格',
      signature: 'tileZone:hero:r1:shock7+shred20:perun',
    },
    sla_b05: {
      mechId: 'veles_underworld_serpent_link', nameZh: '维列斯冥蛇牧魂链', icon: '🐍',
      primitive: 'unitLink',
      primSpec: { kind: 'blood_siphon_transfer', label: '冥蛇牧魂链', icon: '🐍', ratio: 0.38, dur: 3, targetRule: 'backHero' },
      telegraphZh: '与后排结3回合冥蛇牧魂链，汲取治疗并反向增压',
      counterplayZh: '先解连线再大奶，避免治疗量被维列斯白嫖',
      signature: 'unitLink:backHero:healSiphon38:veles',
    },
    sla_b06: {
      mechId: 'zmey_trihead_magma_zone', nameZh: '三首火龙熔岩吐息格', icon: '🐲',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 2, kind: 'zmey_magma_zone', label: '三首熔岩格', icon: '🐲', dur: 3, effect: { burnTick: 7, dmgOnStay: 5 } },
      telegraphZh: '在2号位倾吐3回合三首熔岩格（重灼烧7+持续熔伤）',
      counterplayZh: '及时位移出2号位并叠火抗/护盾',
      signature: 'tileZone:hero:r2:burn7+dmg5:zmey',
    },
    sla_b07: {
      mechId: 'viy_iron_eyelid_bomb', nameZh: '维伊铁睑死视雷', icon: '👁️',
      primitive: 'delayedBomb',
      primSpec: { id: 'viy_gaze_bomb', label: '铁睑死视印', icon: '👁️', baseDmg: 20, turns: 2, elem: 'void', detonateOnPush: false },
      telegraphZh: '撑开铁睑锁定单体挂2回合死视印（超高单体秒杀爆裂）',
      counterplayZh: '2回合内务必对被锁者上护卫+高盾或致盲维伊',
      signature: 'delayedBomb:void20:t2:heavySingle:viy',
    },
    sla_b08: {
      mechId: 'morana_winter_shroud_zone', nameZh: '莫拉娜寒冬尸布格', icon: '❄️',
      primitive: 'tileZone',
      primSpec: { side: 'hero', rank: 3, kind: 'morana_shroud_zone', label: '寒冬尸布格', icon: '❄️', dur: 3, effect: { freezeTick: 6, slowSpd: 4 } },
      telegraphZh: '在3号位铺开3回合寒冬尸布格（重霜蚀6+极寒减速-4）',
      counterplayZh: '移出3号位并以火系技能融化寒冬压制',
      signature: 'tileZone:hero:r3:freeze6+slow4:morana',
    },
    sla_b09: {
      mechId: 'triglav_three_realms_stance', nameZh: '特里格拉夫三界态', icon: '👑',
      primitive: 'stance',
      primSpec: { stanceKey: 'whale_bulwark_form', label: '三界轮转态', protBonus: 25, resistAll: 30 },
      telegraphZh: '切入三界轮转态（全抗性+30%与护甲+25%）',
      counterplayZh: '使用无视抗性的真伤/穿甲与破甲连击击穿',
      signature: 'stance:bulwark:prot25+res30:triglav',
    },
    sla_b10: {
      mechId: 'svarog_sky_forge_bomb', nameZh: '斯瓦罗格天火铁砧雷', icon: '🔨',
      primitive: 'delayedBomb',
      primSpec: { id: 'svarog_anvil_bomb', label: '天火铁砧雷', icon: '🔨', baseDmg: 17, turns: 2, elem: 'burn', detonateOnPush: true },
      telegraphZh: '在前排砸下2回合天火铁砧雷（爆裂灼烧并熔毁护甲）',
      counterplayZh: '2回合内拉高护盾并避免推拉提前引爆',
      signature: 'delayedBomb:frontHero:burn17+shred:svarog',
    },
  };

  function pickHeroTarget(state, rule) {
    const heroes = (state && state.heroes || []).filter(h => h && !h.dead && h.hp > 0);
    if (!heroes.length) return null;
    if (rule === 'highestHpHero') return heroes.slice().sort((a, b) => (b.hp || 0) - (a.hp || 0))[0];
    if (rule === 'lowestHpHero') return heroes.slice().sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
    if (rule === 'lowestStressHero') return heroes.slice().sort((a, b) => (a.stress || 0) - (b.stress || 0))[0];
    if (rule === 'highestDmgHero') return heroes.slice().sort((a, b) => (b.atk || b.dmgMax || 0) - (a.atk || a.dmgMax || 0))[0];
    if (rule === 'backHero') return heroes[heroes.length - 1];
    if (rule === 'midHero') return heroes[Math.min(1, heroes.length - 1)];
    return heroes[0];
  }

  function _isBossP2En() {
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

  function getBossUniqueMechP2(bossId) {
    const raw = (bossId && BOSS_UNIQUE_MECHS_P2[bossId]) || null;
    if (!raw) return null;
    if (!_isBossP2En()) return raw;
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

  Object.keys(BOSS_UNIQUE_MECHS_P2).forEach((k) => _attachBossMechEn(BOSS_UNIQUE_MECHS_P2[k]));

  function executeBossUniqueMechP2(state, boss) {
    if (!state || !boss || !BOSS_UNIQUE_MECHS_P2[boss.id]) return null;
    const spec = getBossUniqueMechP2(boss.id);
    const bp = global && global.DDBattlefieldPrimitives;
    let primResult = null;

    if (bp) {
      if (spec.primitive === 'tileZone') {
        const _tzSpec = Object.assign({ ownerUid: boss.uid || boss.id }, spec.primSpec, _isBossP2En() ? { label: spec.nameEn || spec.primSpec.label } : {});
        primResult = (typeof bp.deployTileZone === 'function' && bp.deployTileZone.length >= 3)
          ? bp.deployTileZone(state, _tzSpec.side || 'hero', _tzSpec.rank || 1, _tzSpec)
          : bp.deployTileZone(state, _tzSpec);
      } else if (spec.primitive === 'delayedBomb') {
        const tgt = pickHeroTarget(state, spec.primSpec.targetRule || 'frontHero');
        if (tgt) primResult = bp.plantDelayedBomb(state, tgt, Object.assign({ ownerUid: boss.uid || boss.id }, spec.primSpec, _isBossP2En() ? { label: spec.nameEn || spec.primSpec.label } : {}));
      } else if (spec.primitive === 'unitLink') {
        const tgt = pickHeroTarget(state, spec.primSpec.targetRule || 'frontHero');
        if (tgt) primResult = bp.createUnitLink(state, boss, tgt, Object.assign({}, spec.primSpec, _isBossP2En() ? { label: spec.nameEn || spec.primSpec.label } : {}));
      } else if (spec.primitive === 'stance') {
        primResult = bp.setUnitStance(state, boss, spec.primSpec.stanceKey || 'whale_bulwark_form');
      }
    }

    if (Array.isArray(state.log)) {
      if (_isBossP2En()) {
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
    BOSS_UNIQUE_MECHS_P2,
    getBossUniqueMechP2,
    executeBossUniqueMechP2,
  };

  global.DDBossUniqueMechsP2 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
