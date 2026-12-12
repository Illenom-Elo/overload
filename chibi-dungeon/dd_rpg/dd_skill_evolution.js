// dd_skill_evolution.js — 2-Stage Skill-Frequency Style Evolution System
// 15 Heroes × 5 Stage-1 Styles × 5 Stage-2 Ultimate Awakenings = 25 Unique Full-Kit + Passive Styles per Hero (375 Total)
(function (global) {
  'use strict';

  const STAGE1_REQUIRED_USES = 6;
  const STAGE2_REQUIRED_USES = 14;
  const STAGE1_COST = { gold: 180, heirlooms: 2, guildLv: 1 };
  const STAGE2_COST = { gold: 360, heirlooms: 5, guildLv: 2 };

  // 5 handcrafted Stage-1 style archetypes per hero (indexed 0..4 matching hero.skills[0..4])
  // Each archetype defines: name, icon, color, elem, tag, skillPrefix, skillMod, passive
  const HERO_STAGE1_STYLES = {
    ds_whale: [
      { id: 'tidebreaker', zh: '断浪鲸皇', icon: '🌊', color: '#38bdf8', elem: 'freeze', tag: '破浪重斩', prefix: '断浪·', dmgMul: 1.18, critAdd: 5, addEff: { type: 'tideSurgeEvo', bank: 5 }, passive: { zh: '鲸涛重压', desc: '全技能伤害+14%，暴击+5%，攻击附带冻结(寒霜)', mods: { dmgPct: 14, crit: 5, onHitElem: 'freeze' } } },
      { id: 'ascetic',     zh: '苦修圣女', icon: '🕯️', color: '#a7f3d0', elem: 'light',  tag: '献祭祝祷', prefix: '苦修·', dmgMul: 1.06, critAdd: 3, addEff: { type: 'tideShieldEvo', shieldAdd: 4 }, passive: { zh: '苦行明镜', desc: '治疗与护盾+20%，抗压+18%，护甲+6%，攻击附带减压', mods: { healPct: 20, stressResist: 18, prot: 6 } } },
      { id: 'martyr',      zh: '深渊承难者', icon: '🛡️', color: '#60a5fa', elem: 'freeze', tag: '铁壁反击', prefix: '承难·', dmgMul: 1.08, critAdd: 2, addEff: { type: 'tideMartyrEvo', protVal: 6 }, passive: { zh: '深海殉道', desc: '护甲+12%，最大生命+18，反击伤害+28%，死门抗性+10%', mods: { prot: 12, maxHp: 18, riposteBonus: 28, deathblowResist: 10 } } },
      { id: 'teahouse',    zh: '净心潮茶师', icon: '🍵', color: '#5eead4', elem: 'heal',   tag: '群体净化', prefix: '净潮·', dmgMul: 1.04, critAdd: 4, addEff: { type: 'tideTeaEvo', stressHeal: 4 }, passive: { zh: '茗潮回春', desc: '治疗量+28%，抗压/毒抗/血抗+15%，攻击附带净化异常', mods: { healPct: 28, stressResist: 15, res_blight: 15, res_bleed: 15 } } },
      { id: 'glacier',     zh: '极寒鲸歌者', icon: '❄️', color: '#bae6fd', elem: 'freeze', tag: '冻裂群攻', prefix: '极寒·', dmgMul: 1.15, critAdd: 6, addEff: { type: 'tideGlacierEvo', bank: 4 }, passive: { zh: '冰渊共鸣', desc: '元素反应伤害+26%，速度+2，攻击必定叠加冻结(寒霜)', mods: { reactDmgPct: 26, spd: 2, onHitElem: 'freeze' } } },
    ],
    gpt_dragon: [
      { id: 'inferno_lord', zh: '焚天龙尊', icon: '🔥', color: '#fb923c', elem: 'burn',   tag: '烈焰吐息', prefix: '焚天·', dmgMul: 1.20, critAdd: 6, addEff: { type: 'heatFlareEvo', dmgAdd: 4 }, passive: { zh: '赤龙吐息', desc: '全技能伤害+16%，元素反应+20%，攻击附带灼烧', mods: { dmgPct: 16, reactDmgPct: 20, onHitElem: 'burn' } } },
      { id: 'aegis_wing',   zh: '铁翼龙卫', icon: '🛡️', color: '#fde047', elem: 'sunder', tag: '绝对守护', prefix: '铁翼·', dmgMul: 1.05, critAdd: 2, addEff: { type: 'heatScaleEvo', protVal: 8 }, passive: { zh: '逆鳞壁垒', desc: '护甲+16%，生命+22，死门抗性+12%，反击伤害+20%', mods: { prot: 16, maxHp: 22, deathblowResist: 12, riposteBonus: 20 } } },
      { id: 'earthshaker',  zh: '裂地龙霸', icon: '🪓', color: '#f59e0b', elem: 'sunder', tag: '破甲横扫', prefix: '裂地·', dmgMul: 1.18, critAdd: 5, addEff: { type: 'heatQuakeEvo', pushAmt: 1 }, passive: { zh: '震岳龙威', desc: '伤害+14%，精准+10，暴击+5%，攻击附带破甲', mods: { dmgPct: 14, acc: 10, crit: 5, onHitElem: 'sunder' } } },
      { id: 'sovereign',    zh: '苍穹龙皇', icon: '👑', color: '#fcd34d', elem: 'shock',  tag: '龙威统帅', prefix: '龙皇·', dmgMul: 1.12, critAdd: 4, addEff: { type: 'heatCrownEvo', stressHeal: 4 }, passive: { zh: '王霸龙吼', desc: '速度+3，美德率+10%，压力抗性+20%，精准+8', mods: { spd: 3, virtueBonus: 10, stressResist: 20, acc: 8 } } },
      { id: 'obsidian',     zh: '黑曜不灭龙', icon: '💎', color: '#f97316', elem: 'burn',   tag: '吸血再生', prefix: '黑曜·', dmgMul: 1.10, critAdd: 4, addEff: { type: 'heatObsidianEvo', healRatio: 0.14 }, passive: { zh: '龙血再生', desc: '吸血+12%，生命+20，治疗效果+22%', mods: { lifesteal: 0.12, maxHp: 20, healPct: 22 } } },
    ],
    claude_flame: [
      { id: 'pyre_scribe',  zh: '焚典秘火使', icon: '📖', color: '#fb923c', elem: 'burn',   tag: '高燃爆发', prefix: '焚典·', dmgMul: 1.20, critAdd: 6, addEff: { type: 'vowPyreEvo', burnAdd: 3 }, passive: { zh: '灰烬笔录', desc: '伤害+15%，精准+10，攻击附带高额灼烧', mods: { dmgPct: 15, acc: 10, onHitElem: 'burn' } } },
      { id: 'cinder_choir', zh: '灰烬齐燃师', icon: '🔥', color: '#f97316', elem: 'burn',   tag: '群燃扩散', prefix: '齐燃·', dmgMul: 1.15, critAdd: 5, addEff: { type: 'vowChoirEvo', torchAdd: 5 }, passive: { zh: '连城火海', desc: '元素反应+30%，速度+2，火抗+25%', mods: { reactDmgPct: 30, spd: 2, res_burn: 25 } } },
      { id: 'solar_altar',  zh: '烈阳向日祭司', icon: '🌻', color: '#fde047', elem: 'light',  tag: '圣光日耀', prefix: '烈阳·', dmgMul: 1.12, critAdd: 8, addEff: { type: 'vowSolarEvo', stressHeal: 5 }, passive: { zh: '向阳圣辉', desc: '暴击+9%，美德率+12%，治疗与抗压+16%', mods: { crit: 9, virtueBonus: 12, stressResist: 16, healPct: 16 } } },
      { id: 'detonator',    zh: '禁书爆燃核', icon: '💥', color: '#ef4444', elem: 'burn',   tag: '反应引爆', prefix: '爆燃·', dmgMul: 1.24, critAdd: 7, addEff: { type: 'vowNovaEvo', splashDmg: 4 }, passive: { zh: '超载临界', desc: '伤害+18%，元素反应+32%，暴击+6%', mods: { dmgPct: 18, reactDmgPct: 32, crit: 6 } } },
      { id: 'hearthkeeper', zh: '壁炉圣焰守', icon: '🏮', color: '#fdba74', elem: 'burn',   tag: '庇护回温', prefix: '余烬·', dmgMul: 1.06, critAdd: 4, addEff: { type: 'vowHearthEvo', shieldAdd: 4 }, passive: { zh: '暖炉结界', desc: '护甲+12%，治疗+24%，压力抗性+22%', mods: { prot: 12, healPct: 24, stressResist: 22 } } },
    ],
    gemini_cat: [
      { id: 'twin_phantom', zh: '双子星影猫', icon: '🔮', color: '#f472b6', elem: 'void',   tag: '分身连击', prefix: '双影·', dmgMul: 1.16, critAdd: 8, addEff: { type: 'twinMirageEvo', dodgeAdd: 6 }, passive: { zh: '双星镜像', desc: '闪避+14，速度+3，暴击+8%', mods: { dodge: 14, spd: 3, crit: 8 } } },
      { id: 'void_blade',   zh: '虚空暗杀猫', icon: '🗡️', color: '#c084fc', elem: 'void',   tag: '隐匿背刺', prefix: '虚刃·', dmgMul: 1.24, critAdd: 10, addEff: { type: 'twinVoidEvo', penBonus: 0.25 }, passive: { zh: '星渊背刺', desc: '伤害+18%，暴击+10%，攻击附带虚空并穿透护甲', mods: { dmgPct: 18, crit: 10, armorPierce: 0.35, onHitElem: 'void' } } },
      { id: 'star_thief',   zh: '星光怪盗猫', icon: '💎', color: '#67e8f9', elem: 'shock',  tag: '妙手暴富', prefix: '星盗·', dmgMul: 1.12, critAdd: 6, addEff: { type: 'twinHeistEvo', goldBonus: 20 }, passive: { zh: '璀璨窃取', desc: '金币+35%，速度+3，精准+10，闪避+10', mods: { goldBonus: 35, spd: 3, acc: 10, dodge: 10 } } },
      { id: 'constellation',zh: '星座疾闪客', icon: '⚡', color: '#38bdf8', elem: 'shock',  tag: '高速穿梭', prefix: '瞬星·', dmgMul: 1.15, critAdd: 7, addEff: { type: 'twinFlashEvo', spdAdd: 2 }, passive: { zh: '光年游走', desc: '速度+5，闪避+16，反击+22%', mods: { spd: 5, dodge: 16, riposteBonus: 22 } } },
      { id: 'prism_weaver', zh: '维度星索师', icon: '🌌', color: '#a855f7', elem: 'void',   tag: '控制陷阱', prefix: '星索·', dmgMul: 1.14, critAdd: 5, addEff: { type: 'twinWebEvo', dodgeDebuff: -10 }, passive: { zh: '星网牵引', desc: '元素反应+28%，对标记增伤+28%，精准+10', mods: { reactDmgPct: 28, bonusVsMarked: 28, acc: 10 } } },
    ],
    grok_vamp: [
      { id: 'venom_tongue', zh: '毒舌咒魇姬', icon: '🗣️', color: '#f43f5e', elem: 'curse',  tag: '衰变诅咒', prefix: '恶咒·', dmgMul: 1.16, critAdd: 6, addEff: { type: 'chaliceVenomEvo', debuffVal: -8 }, passive: { zh: '尖酸蚀魂', desc: '元素反应+28%，精准+10，攻击附带衰变诅咒', mods: { reactDmgPct: 28, acc: 10, onHitElem: 'curse' } } },
      { id: 'crimson_fang', zh: '猩红血牙姬', icon: '🩸', color: '#e11d48', elem: 'bleed',  tag: '高额吸血', prefix: '血牙·', dmgMul: 1.18, critAdd: 6, addEff: { type: 'chaliceFangEvo', healRatio: 0.20 }, passive: { zh: '鲜血契约', desc: '吸血+18%，流血抗性+25%，攻击附带流血', mods: { lifesteal: 0.18, res_bleed: 25, onHitElem: 'bleed' } } },
      { id: 'bat_monarch',  zh: '血幕蝠群主', icon: '🦇', color: '#be123c', elem: 'bleed',  tag: '群攻吸血', prefix: '蝠宴·', dmgMul: 1.15, critAdd: 5, addEff: { type: 'chaliceBatEvo', bleedAdd: 3 }, passive: { zh: '夜幕蝠潮', desc: '闪避+12，速度+3，吸血+12%', mods: { dodge: 12, spd: 3, lifesteal: 0.12 } } },
      { id: 'blood_frenzy', zh: '狂渴真祖形态', icon: '🌙', color: '#9f1239', elem: 'bleed',  tag: '狂暴嗜血', prefix: '真祖·', dmgMul: 1.24, critAdd: 9, addEff: { type: 'chaliceLordEvo', dmgAdd: 10 }, passive: { zh: '猩红狂潮', desc: '伤害+22%，暴击+9%，低光照伤害+20%', mods: { dmgPct: 22, crit: 9, lowLightDmg: 20 } } },
      { id: 'executioner',  zh: '绯红处决女王', icon: '⚔️', color: '#fda4af', elem: 'bleed',  tag: '斩杀收割', prefix: '虐杀·', dmgMul: 1.22, critAdd: 10, addEff: { type: 'chaliceReapEvo', bleedDet: 0.4 }, passive: { zh: '终末血宴', desc: '暴击+12%，伤害+16%，无视护甲', mods: { crit: 12, dmgPct: 16, armorPierce: 0.35 } } },
    ],
    sd_seed: [
      { id: 'tri_alchemist',zh: '三元催化师', icon: '⚗️', color: '#4ade80', elem: 'poison', tag: '多元素轰炸', prefix: '三元·', dmgMul: 1.16, critAdd: 5, addEff: { type: 'blight', dmg: 4, dur: 2 }, passive: { zh: '万物催化', desc: '元素反应+34%，攻击附带剧毒，精准+8', mods: { reactDmgPct: 34, acc: 8, onHitElem: 'poison' } } },
      { id: 'neuro_weaver', zh: '神经麻痹师', icon: '🕸️', color: '#22c55e', elem: 'shock',  tag: '强控瘫痪', prefix: '麻痹·', dmgMul: 1.12, critAdd: 4, addEff: { type: 'shock', chance: 100 }, passive: { zh: '毒素神经网', desc: '速度+3，精准+12，闪避+10，攻击附带感电', mods: { spd: 3, acc: 12, dodge: 10, onHitElem: 'shock' } } },
      { id: 'plague_bloom', zh: '世界树疫花', icon: '🌿', color: '#86efac', elem: 'poison', tag: '瘟疫蔓延', prefix: '疫花·', dmgMul: 1.14, critAdd: 5, addEff: { type: 'blight', dmg: 5, dur: 3 }, passive: { zh: '孢子增殖', desc: '元素反应+26%，毒抗+30%，治疗+15%', mods: { reactDmgPct: 26, res_blight: 30, healPct: 15 } } },
      { id: 'phase_chaos',  zh: '相位混沌魔', icon: '🌀', color: '#38bdf8', elem: 'void',   tag: '乱序控场', prefix: '相位·', dmgMul: 1.15, critAdd: 7, addEff: { type: 'void', chance: 95 }, passive: { zh: '维度错乱', desc: '闪避+14，暴击+7%，攻击附带虚空', mods: { dodge: 14, crit: 7, onHitElem: 'void' } } },
      { id: 'overload_core',zh: '超载引爆核', icon: '💥', color: '#f472b6', elem: 'shock',  tag: '元素核爆', prefix: '超载·', dmgMul: 1.22, critAdd: 8, addEff: { type: 'sunder', chance: 90 }, passive: { zh: '链式超载', desc: '伤害+18%，元素反应+38%，暴击+7%', mods: { dmgPct: 18, reactDmgPct: 38, crit: 7 } } },
    ],
    minimax_conch: [
      { id: 'lullaby_saint',zh: '安魂潮音圣女', icon: '🐚', color: '#2dd4bf', elem: 'heal',   tag: '极致减压', prefix: '安魂·', dmgMul: 1.06, critAdd: 4, addEff: { type: 'stressHeal', val: 8 }, passive: { zh: '深海摇篮', desc: '压力抗性+28%，美德率+14%，治疗+18%', mods: { stressResist: 28, virtueBonus: 14, healPct: 18 } } },
      { id: 'pearl_spring', zh: '珍珠圣泉使', icon: '🫧', color: '#5eead4', elem: 'heal',   tag: '群体涌疗', prefix: '圣泉·', dmgMul: 1.05, critAdd: 4, addEff: { type: 'cureDots' }, passive: { zh: '珠光涌泉', desc: '治疗效果+32%，生命+16，死门抗性+10%', mods: { healPct: 32, maxHp: 16, deathblowResist: 10 } } },
      { id: 'tempo_maestro',zh: '深海交响指挥', icon: '🎵', color: '#38bdf8', elem: 'shock',  tag: '全队加速', prefix: '和声·', dmgMul: 1.12, critAdd: 6, addEff: { type: 'buff', stat: 'spd', val: 2, dur: 2 }, passive: { zh: '潮汐节拍', desc: '速度+5，闪避+12，精准+10', mods: { spd: 5, dodge: 12, acc: 10 } } },
      { id: 'siren_tide',   zh: '海妖寒潮咏者', icon: '🌊', color: '#0ea5e9', elem: 'freeze', tag: '音波输出', prefix: '海妖·', dmgMul: 1.22, critAdd: 7, addEff: { type: 'freeze', chance: 100 }, passive: { zh: '寒潮魔音', desc: '伤害+18%，元素反应+28%，攻击附带冻结(寒霜)', mods: { dmgPct: 18, reactDmgPct: 28, onHitElem: 'freeze' } } },
      { id: 'shell_bastion',zh: '回声贝壳壁垒', icon: '🛡️', color: '#99f6e4', elem: 'buff',   tag: '群体护盾', prefix: '贝壁·', dmgMul: 1.08, critAdd: 3, addEff: { type: 'buff', stat: 'prot', val: 8, dur: 2 }, passive: { zh: '珊瑚穹顶', desc: '护甲+15%，生命+18，抗压+18%', mods: { prot: 15, maxHp: 18, stressResist: 18 } } },
    ],
    kimi_moon: [
      { id: 'lunar_sniper', zh: '银月狙杀手', icon: '🌙', color: '#d8b4fe', elem: 'sunder', tag: '一击必杀', prefix: '月狙·', dmgMul: 1.24, critAdd: 10, addEff: { type: 'armorPierce', ratio: 0.35 }, passive: { zh: '满月瞄准', desc: '伤害+18%，暴击+11%，无视护甲', mods: { dmgPct: 18, crit: 11, armorPierce: 0.35 } } },
      { id: 'bounty_warden',zh: '悬赏印记官', icon: '🎯', color: '#c084fc', elem: 'sunder', tag: '标记处决', prefix: '悬赏·', dmgMul: 1.16, critAdd: 7, addEff: { type: 'mark', dur: 3 }, passive: { zh: '血契赏金', desc: '对标记增伤+42%，金币+25%，精准+12', mods: { bonusVsMarked: 42, goldBonus: 25, acc: 12 } } },
      { id: 'crescent_rain',zh: '新月弹幕姬', icon: '🏹', color: '#e9d5ff', elem: 'bleed',  tag: '高频齐射', prefix: '月雨·', dmgMul: 1.18, critAdd: 6, addEff: { type: 'bleed', dmg: 4, dur: 2 }, passive: { zh: '银弧连发', desc: '速度+4，伤害+14%，攻击附带流血', mods: { spd: 4, dmgPct: 14, onHitElem: 'bleed' } } },
      { id: 'flare_scout',  zh: '月辉照明侦察', icon: '✨', color: '#fef08a', elem: 'light',  tag: '破隐照明', prefix: '月辉·', dmgMul: 1.12, critAdd: 6, addEff: { type: 'deStealth' }, passive: { zh: '破雾月光', desc: '精准+16，暴击+8%，压力抗性+16%', mods: { acc: 16, crit: 8, stressResist: 16 } } },
      { id: 'grapple_maid', zh: '钩锁游击女仆', icon: '🪝', color: '#a855f7', elem: 'sunder', tag: '拉扯反击', prefix: '游击·', dmgMul: 1.15, critAdd: 6, addEff: { type: 'riposte', dur: 1 }, passive: { zh: '月步钩锁', desc: '闪避+16，速度+3，反击+25%', mods: { dodge: 16, spd: 3, riposteBonus: 25 } } },
    ],
    glm_fox: [
      { id: 'foxfire_sage', zh: '狐火秘典宗师', icon: '🦊', color: '#fb923c', elem: 'burn',   tag: '暗夜狐火', prefix: '狐炎·', dmgMul: 1.20, critAdd: 7, addEff: { type: 'burn', dmg: 5, dur: 2 }, passive: { zh: '九尾真火', desc: '伤害+16%，元素反应+26%，攻击附带灼烧', mods: { dmgPct: 16, reactDmgPct: 26, onHitElem: 'burn' } } },
      { id: 'blackout_prof',zh: '熄灯暗学教授', icon: '🌑', color: '#c084fc', elem: 'void',   tag: '极暗爆发', prefix: '熄灯·', dmgMul: 1.18, critAdd: 8, addEff: { type: 'void', chance: 95 }, passive: { zh: '暗夜讲坛', desc: '低光照伤害+38%，抗压+20%，暴击+7%', mods: { lowLightDmg: 38, stressResist: 20, crit: 7 } } },
      { id: 'soul_scholar', zh: '九尾窃魂学者', icon: '📜', color: '#f472b6', elem: 'curse',  tag: '吸血窃魂', prefix: '窃魂·', dmgMul: 1.15, critAdd: 6, addEff: { type: 'lifesteal', ratio: 0.16 }, passive: { zh: '秘典汲取', desc: '吸血+14%，精准+10，攻击附带衰变(诅咒)', mods: { lifesteal: 0.14, acc: 10, onHitElem: 'curse' } } },
      { id: 'mist_illusion',zh: '幽影狐雾幻师', icon: '🏮', color: '#fdba74', elem: 'void',   tag: '高闪幻境', prefix: '狐雾·', dmgMul: 1.10, critAdd: 5, addEff: { type: 'stealth', dur: 1 }, passive: { zh: '灯影迷踪', desc: '闪避+20，速度+3，压力抗性+18%', mods: { dodge: 20, spd: 3, stressResist: 18 } } },
      { id: 'frost_tail',   zh: '寒霜九尾剑狐', icon: '❄️', color: '#7dd3fc', elem: 'freeze', tag: '冰火双修', prefix: '霜尾·', dmgMul: 1.18, critAdd: 6, addEff: { type: 'freeze', chance: 95 }, passive: { zh: '冰狐双尾', desc: '元素反应+30%，伤害+12%，攻击附带冻结(寒霜)', mods: { reactDmgPct: 30, dmgPct: 12, onHitElem: 'freeze' } } },
    ],
    qwen_summon: [
      { id: 'astral_lord',  zh: '千问星阵主宰', icon: '✨', color: '#818cf8', elem: 'shock',  tag: '蜂群扩张', prefix: '星阵·', dmgMul: 1.16, critAdd: 5, addEff: { type: 'shock', chance: 95 }, passive: { zh: '无限灵阵', desc: '元素反应+28%，精准+10，速度+2', mods: { reactDmgPct: 28, acc: 10, spd: 2 } } },
      { id: 'swarm_cmdr',   zh: '机群集火司令', icon: '🎯', color: '#38bdf8', elem: 'sunder', tag: '齐射集火', prefix: '集火·', dmgMul: 1.22, critAdd: 8, addEff: { type: 'mark', dur: 2 }, passive: { zh: '蜂群锁定', desc: '伤害+18%，对标记增伤+32%，暴击+7%', mods: { dmgPct: 18, bonusVsMarked: 32, crit: 7 } } },
      { id: 'frostfire_ai', zh: '冰火哨兵架构师', icon: '⚙️', color: '#a5b4fc', elem: 'freeze', tag: '双元哨兵', prefix: '双元·', dmgMul: 1.15, critAdd: 6, addEff: { type: 'freeze', chance: 90 }, passive: { zh: '冷热协同', desc: '元素反应+36%，攻击附带冻结(寒霜)，抗压+14%', mods: { reactDmgPct: 36, stressResist: 14, onHitElem: 'freeze' } } },
      { id: 'overclock_shd',zh: '灵阵超频盾师', icon: '🛡️', color: '#60a5fa', elem: 'buff',   tag: '超频护盾', prefix: '超频·', dmgMul: 1.08, critAdd: 4, addEff: { type: 'buff', stat: 'prot', val: 10, dur: 2 }, passive: { zh: '矩阵穹壁', desc: '护甲+15%，生命+18，治疗与护盾+20%', mods: { prot: 15, maxHp: 18, healPct: 20 } } },
      { id: 'nova_swarm',   zh: '蜂群核爆奇点', icon: '💥', color: '#c084fc', elem: 'shock',  tag: '终极核爆', prefix: '奇点·', dmgMul: 1.26, critAdd: 9, addEff: { type: 'sunder', chance: 100 }, passive: { zh: '过载坍缩', desc: '伤害+22%，暴击+9%，元素反应+25%', mods: { dmgPct: 22, crit: 9, reactDmgPct: 25 } } },
    ],
    wenxin_antique: [
      { id: 'porcelain_god',zh: '青花玉碎尊者', icon: '🏺', color: '#60a5fa', elem: 'burn',   tag: '玉碎核爆', prefix: '玉碎·', dmgMul: 1.26, critAdd: 9, addEff: { type: 'sunder', chance: 105 }, passive: { zh: '宁为玉碎', desc: '伤害+22%，死门抗性+16%，暴击+8%', mods: { dmgPct: 22, deathblowResist: 16, crit: 8 } } },
      { id: 'shard_master', zh: '飞瓷暗器宗师', icon: '💠', color: '#93c5fd', elem: 'bleed',  tag: '瓷片割裂', prefix: '飞瓷·', dmgMul: 1.18, critAdd: 8, addEff: { type: 'bleed', dmg: 5, dur: 2 }, passive: { zh: '碎釉飞刃', desc: '暴击+10%，精准+12，攻击附带流血', mods: { crit: 10, acc: 12, onHitElem: 'bleed' } } },
      { id: 'smoke_curator',zh: '藏宝烟雾馆长', icon: '💨', color: '#fde68a', elem: 'void',   tag: '隐匿淘金', prefix: '藏烟·', dmgMul: 1.10, critAdd: 5, addEff: { type: 'stealth', dur: 1 }, passive: { zh: '鉴宝奇行', desc: '闪避+18，金币+40%，抗压+16%', mods: { dodge: 18, goldBonus: 40, stressResist: 16 } } },
      { id: 'pyro_talisman',zh: '火药符箓道人', icon: '🧨', color: '#fb923c', elem: 'burn',   tag: '爆破雷阵', prefix: '符爆·', dmgMul: 1.20, critAdd: 6, addEff: { type: 'burn', dmg: 5, dur: 2 }, passive: { zh: '连环雷符', desc: '元素反应+34%，伤害+15%，攻击附带灼烧', mods: { reactDmgPct: 34, dmgPct: 15, onHitElem: 'burn' } } },
      { id: 'gilded_medic', zh: '秘宝金疮圣手', icon: '🏮', color: '#fbbf24', elem: 'heal',   tag: '古方续命', prefix: '金疮·', dmgMul: 1.08, critAdd: 4, addEff: { type: 'cureDots' }, passive: { zh: '御赐金丹', desc: '治疗+30%，生命+20，死门抗性+12%', mods: { healPct: 30, maxHp: 20, deathblowResist: 12 } } },
    ],
    mistral_baguette: [
      { id: 'en_garde',     zh: '突刺剑圣·恩加德', icon: '🥖', color: '#fde047', elem: 'sunder', tag: '破甲突刺', prefix: '恩加德·', dmgMul: 1.20, critAdd: 8, addEff: { type: 'armorPierce', ratio: 0.35 }, passive: { zh: '骑士穿刺', desc: '伤害+16%，暴击+8%，无视护甲', mods: { dmgPct: 16, crit: 8, armorPierce: 0.35 } } },
      { id: 'waltz_duelist',zh: '华尔兹三连剑豪', icon: '⚔️', color: '#f59e0b', elem: 'bleed',  tag: '疾风连斩', prefix: '华尔兹·', dmgMul: 1.18, critAdd: 9, addEff: { type: 'bleed', dmg: 4, dur: 2 }, passive: { zh: '圆舞剑步', desc: '速度+4，闪避+14，暴击+9%', mods: { spd: 4, dodge: 14, crit: 9 } } },
      { id: 'guillotine',   zh: '断头台裁决骑士', icon: '🪓', color: '#ef4444', elem: 'bleed',  tag: '终结处决', prefix: '断头·', dmgMul: 1.26, critAdd: 11, addEff: { type: 'sunder', chance: 100 }, passive: { zh: '王庭行刑', desc: '伤害+22%，暴击+12%，精准+8', mods: { dmgPct: 22, crit: 12, acc: 8 } } },
      { id: 'parry_master', zh: '优雅反击大师', icon: '🛡️', color: '#fef08a', elem: 'sunder', tag: '格挡反杀', prefix: '格反·', dmgMul: 1.12, critAdd: 6, addEff: { type: 'riposte', dur: 2 }, passive: { zh: '完美招架', desc: '反击伤害+40%，闪避+14，护甲+10%', mods: { riposteBonus: 40, dodge: 14, prot: 10 } } },
      { id: 'sword_zen',    zh: '剑意明镜宗师', icon: '✨', color: '#fcd34d', elem: 'light',  tag: '凝神必暴', prefix: '剑意·', dmgMul: 1.16, critAdd: 12, addEff: { type: 'stressHeal', val: 5 }, passive: { zh: '一心剑境', desc: '暴击+14%，精准+12，美德率+12%', mods: { crit: 14, acc: 12, virtueBonus: 12 } } },
    ],
    llama_alpaca: [
      { id: 'fate_chains',  zh: '宿命咒缚巫女', icon: '⛓️', color: '#a3e635', elem: 'curse',  tag: '强力咒缚', prefix: '宿命·', dmgMul: 1.15, critAdd: 5, addEff: { type: 'curse', chance: 105 }, passive: { zh: '因果锁链', desc: '元素反应+28%，精准+12，攻击附带衰变(诅咒)', mods: { reactDmgPct: 28, acc: 12, onHitElem: 'curse' } } },
      { id: 'hex_breaker',  zh: '破抗符文祭司', icon: '🌿', color: '#4ade80', elem: 'sunder', tag: '抗性剥离', prefix: '剥抗·', dmgMul: 1.16, critAdd: 6, addEff: { type: 'sunder', chance: 110 }, passive: { zh: '符文瓦解', desc: '元素反应+34%，攻击附带破甲，速度+2', mods: { reactDmgPct: 34, spd: 2, onHitElem: 'sunder' } } },
      { id: 'fleece_healer',zh: '秘术羊绒圣医', icon: '🦙', color: '#86efac', elem: 'heal',   tag: '温柔疗愈', prefix: '羊绒·', dmgMul: 1.06, critAdd: 4, addEff: { type: 'cureDots' }, passive: { zh: '高原圣泉', desc: '治疗+32%，抗压+22%，生命+16', mods: { healPct: 32, stressResist: 22, maxHp: 16 } } },
      { id: 'pact_weaver',  zh: '咒力契约吟游', icon: '🎵', color: '#bef264', elem: 'poison', tag: '全队增幅', prefix: '契约·', dmgMul: 1.12, critAdd: 6, addEff: { type: 'stressHeal', val: 6 }, passive: { zh: '荒野共鸣', desc: '速度+4，美德率+14%，抗压+20%', mods: { spd: 4, virtueBonus: 14, stressResist: 20 } } },
      { id: 'bone_hex',     zh: '蚀骨咒怨灾星', icon: '☠️', color: '#65a30d', elem: 'poison', tag: '剧毒爆发', prefix: '蚀骨·', dmgMul: 1.22, critAdd: 8, addEff: { type: 'blight', dmg: 5, dur: 2 }, passive: { zh: '深林诅咒', desc: '伤害+18%，暴击+8%，攻击附带剧毒', mods: { dmgPct: 18, crit: 8, onHitElem: 'poison' } } },
    ],
    longcat_hunter: [
      { id: 'dragon_slayer',zh: '猎龙重弩宗师', icon: '🏹', color: '#34d399', elem: 'sunder', tag: '巨兽贯杀', prefix: '猎龙·', dmgMul: 1.24, critAdd: 9, addEff: { type: 'armorPierce', ratio: 0.35 }, passive: { zh: '穿甲重矢', desc: '伤害+20%，暴击+9%，无视护甲', mods: { dmgPct: 20, crit: 9, armorPierce: 0.35 } } },
      { id: 'iron_vanguard',zh: '钢铁意志壁垒', icon: '🛡️', color: '#10b981', elem: 'sunder', tag: '嘲讽硬扛', prefix: '钢志·', dmgMul: 1.08, critAdd: 4, addEff: { type: 'riposte', dur: 1 }, passive: { zh: '不动如山', desc: '护甲+16%，生命+24，抗压+24%，死门抗性+12%', mods: { prot: 16, maxHp: 24, stressResist: 24, deathblowResist: 12 } } },
      { id: 'frost_trapper',zh: '寒铁捕兽猎王', icon: '⚙️', color: '#6ee7b7', elem: 'freeze', tag: '陷阱控杀', prefix: '捕兽·', dmgMul: 1.16, critAdd: 7, addEff: { type: 'mark', dur: 3 }, passive: { zh: '血月陷阱', desc: '对标记增伤+36%，精准+10，攻击附带冻结(寒霜)', mods: { bonusVsMarked: 36, acc: 10, onHitElem: 'freeze' } } },
      { id: 'hearth_watch', zh: '篝火守夜队长', icon: '🔥', color: '#fde047', elem: 'heal',   tag: '守夜稳心', prefix: '守夜·', dmgMul: 1.10, critAdd: 5, addEff: { type: 'stressHeal', val: 7 }, passive: { zh: '长夜明灯', desc: '压力抗性+30%，治疗+22%，美德率+14%', mods: { stressResist: 30, healPct: 22, virtueBonus: 14 } } },
      { id: 'feral_skinner',zh: '月影剥皮狂猎', icon: '🗡️', color: '#059669', elem: 'bleed',  tag: '近身割裂', prefix: '剥皮·', dmgMul: 1.22, critAdd: 10, addEff: { type: 'bleed', dmg: 5, dur: 2 }, passive: { zh: '血爪撕裂', desc: '暴击+11%，吸血+12%，攻击附带流血', mods: { crit: 11, lifesteal: 0.12, onHitElem: 'bleed' } } },
    ],
    mimo_jester: [
      { id: 'velvet_siren', zh: '绯红魅影名伶', icon: '💋', color: '#fb7185', elem: 'curse',  tag: '魅惑控场', prefix: '魅吻·', dmgMul: 1.16, critAdd: 7, addEff: { type: 'curse', chance: 105 }, passive: { zh: '倾城帷幕', desc: '闪避+16，元素反应+26%，攻击附带衰变(诅咒)', mods: { dodge: 16, reactDmgPct: 26, onHitElem: 'curse' } } },
      { id: 'encore_waltz', zh: '安可华尔兹丑角', icon: '🎭', color: '#f472b6', elem: 'light',  tag: '极速叠层', prefix: '安可·', dmgMul: 1.14, critAdd: 8, addEff: { type: 'stressHeal', val: 6 }, passive: { zh: '永不落幕', desc: '速度+5，闪避+14，抗压+22%', mods: { spd: 5, dodge: 14, stressResist: 22 } } },
      { id: 'knife_juggler',zh: '飞刀杂耍怪杰', icon: '🔪', color: '#e11d48', elem: 'bleed',  tag: '高频飞刃', prefix: '飞刀·', dmgMul: 1.20, critAdd: 10, addEff: { type: 'bleed', dmg: 5, dur: 2 }, passive: { zh: '猩红杂耍', desc: '暴击+12%，速度+3，攻击附带流血', mods: { crit: 12, spd: 3, onHitElem: 'bleed' } } },
      { id: 'perfume_mist', zh: '迷情香氛幻术师', icon: '🌸', color: '#fda4af', elem: 'poison', tag: '群体致幻', prefix: '香氛·', dmgMul: 1.15, critAdd: 6, addEff: { type: 'blight', dmg: 4, dur: 2 }, passive: { zh: '醉梦迷香', desc: '元素反应+32%，精准+10，闪避+12', mods: { reactDmgPct: 32, acc: 10, dodge: 12 } } },
      { id: 'grand_finale', zh: '终曲谢幕巨星', icon: '💥', color: '#fde047', elem: 'burn',   tag: '终幕核爆', prefix: '终曲·', dmgMul: 1.28, critAdd: 12, addEff: { type: 'armorPierce', ratio: 0.35 }, passive: { zh: '谢幕礼炮', desc: '伤害+24%，暴击+12%，无视护甲', mods: { dmgPct: 24, crit: 12, armorPierce: 0.35 } } },
    ],
  };

  // 10 Full-Kit Structural Doctrines (Stage-1) — each reshapes targetScope, ranks, cooldowns & mechanical combos across the hero's 5-skill kit
  const KIT_DOCTRINES = {
    cleave_vanguard: {
      id: 'cleave_vanguard', zh: '破阵横扫流', summary: '单攻扩展前排双目标横扫 · 前排全位压制 · 附加破甲/击退',
    },
    sniper_pierce: {
      id: 'sniper_pierce', zh: '贯甲狙杀流', summary: '射程贯通敌方1-4全位 · 附加穿甲与标记增伤 · 辅助技附带标记/破隐',
    },
    dot_catalyst: {
      id: 'dot_catalyst', zh: '异变引爆流', summary: '技能扩散双目标挂异常 · 终结技获得引爆/扩散异常 · 形成叠层-引爆闭环',
    },
    guardian_riposte: {
      id: 'guardian_riposte', zh: '铁壁反击流', summary: '防守技附加护卫+反击+护甲 · 攻技前中排全位可放并触发反击姿态',
    },
    medic_sanctuary: {
      id: 'medic_sanctuary', zh: '圣域群疗流', summary: '单体治疗升级为全队群疗并净化异常 · 攻击技附带全队减压且全位可施放',
    },
    assassin_shadow: {
      id: 'assassin_shadow', zh: '暗影奇袭流', summary: '核心输出全1-4位自由切入 · 战术技获得隐匿与分身追击 · 攻技穿甲破隐',
    },
    tempo_commander: {
      id: 'tempo_commander', zh: '极速统帅流', summary: '全套技能冷却-1 · 增益技升级为全队加速/减压 · 战位全解并带拉扯控场',
    },
    vamp_drain: {
      id: 'vamp_drain', zh: '猩红汲取流', summary: '全攻技获得吸血+流血 · 主攻扩展前排双目标血扫 · 辅助技附加狂暴增伤',
    },
    aoe_cataclysm: {
      id: 'aoe_cataclysm', zh: '全域核爆流', summary: '单体技升级双目标轰炸 · 终结技升格敌方全体4目标AOE · 全套元素统一共振',
    },
    control_disrupt: {
      id: 'control_disrupt', zh: '控场扰阵流', summary: '攻技射程扩展1-4全位 · 附加拉扯/打乱/驱散增益/衰变 · 彻底瓦解敌方阵型',
    },
    thorns_bulwark: {
      id: 'thorns_bulwark', zh: '荆棘反震流', summary: '攻防同步叠格挡盾与荆棘反伤 · 前排承压触发强化反震 · 越打越硬',
    },
    blind_mirage: {
      id: 'blind_mirage', zh: '致盲幻影流', summary: '攻技附加致盲与缓速压制敌方命中 · 针对致盲/缓速目标额外增伤减压',
    },
    grievous_reaper: {
      id: 'grievous_reaper', zh: '重伤禁疗流', summary: '全攻技挂重伤禁疗克制回血怪 · 攻击重伤目标穿透护甲并转化真伤',
    },
    haste_echo: {
      id: 'haste_echo', zh: '疾风回响流', summary: '核心技冷却-1并赋予自身迅捷提速 · 迅捷态暴击缩减冷却并触发回响连击',
    },
    vuln_executioner: {
      id: 'vuln_executioner', zh: '易伤处决流', summary: '主攻挂2回合易伤放大全队输出 · 击杀易伤目标刷新冷却并连环斩杀',
    },
  };

  // V3 Deep Branch Mechanics: Active Combat Loop + Build-Defining Trade-Off per Doctrine
  const DOCTRINE_MECHANICS = {
    cleave_vanguard: {
      loopZh: '【破阵势】打前排/破甲目标暴击+10%；击杀前排全队减压-4且自身提速+3',
      tradeoffZh: '代价：后排(3-4位)释放近战技伤害-15%',
      tradeoffMods: {},
    },
    sniper_pierce: {
      loopZh: '【弱点锁定】暴击标记目标缩减冷却(全队每回合限1次)并追加18%真伤，暴伤+25%且穿透护甲',
      tradeoffZh: '代价：被拉至前排1位时闪避-10',
      tradeoffMods: {},
    },
    dot_catalyst: {
      loopZh: '【灾厄链爆】异常与持续状态层数+1；目标每有1种持续伤害受击+12%(最高+48%)；引爆异常自疗10%并减压-4',
      tradeoffZh: '代价：基础直伤-8%（逼迫叠层引爆）',
      tradeoffMods: { effectStackBonus: 1 },
    },
    guardian_riposte: {
      loopZh: '【逆鳞反震】每10%护甲转化为+4%技能伤；反击自疗8%、获+8%护甲并破甲攻击者',
      tradeoffZh: '代价：基础速度-1',
      tradeoffMods: { spd: -1 },
    },
    medic_sanctuary: {
      loopZh: '【圣泉溢流】持续治疗与增益回合+1；治疗同时叠加1层格挡盾并净化1个异常，过量治疗转为减压',
      tradeoffZh: '代价：输出技基础伤害-10%',
      tradeoffMods: { effectDurBonus: 1 },
    },
    assassin_shadow: {
      loopZh: '【影袭收割】隐匿或目标≥85%血时暴击+25%/暴伤+30%；击杀立刻重入隐匿',
      tradeoffZh: '代价：最大生命-8%',
      tradeoffMods: { maxHpPct: -8 },
    },
    tempo_commander: {
      loopZh: '【疾风号令】加速与护佑回合+1；首回合速度+4/暴击+12%；每2次出手为最高压队友减压-5并提速+2',
      tradeoffZh: '代价：单次基础伤害-6%',
      tradeoffMods: { effectDurBonus: 1 },
    },
    vamp_drain: {
      loopZh: '【血契狂涌】每损10%血增伤+6%/吸血+3%；击杀流血目标回血18%并减压-6',
      tradeoffZh: '代价：受他人治疗效果-20%',
      tradeoffMods: {},
    },
    aoe_cataclysm: {
      loopZh: '【过载蓄能】每命中1敌叠1层核能(上限4)；终结技耗尽核能每层+12%伤并扩散元素',
      tradeoffZh: '代价：释放群攻技自身压力+3',
      tradeoffMods: {},
    },
    control_disrupt: {
      loopZh: '【失衡处决】位移或驱散敌人增益时，立刻造成12%当前生命真伤并附加2回合缓速；控场与减益回合+1',
      tradeoffZh: '代价：纯木桩伤害-6%',
      tradeoffMods: { effectDurBonus: 1 },
    },
    thorns_bulwark: {
      loopZh: '【荆棘壁垒】施放防/辅技叠1层格挡与2回合荆棘；受击反伤威力+35%并自提+4%护甲',
      tradeoffZh: '代价：基础速度-1',
      tradeoffMods: { spd: -1 },
    },
    blind_mirage: {
      loopZh: '【迷雾致盲】核心技附带2回合致盲/缓速；攻击致盲或缓速目标增伤+18%并自减压-3',
      tradeoffZh: '代价：最大生命-6%',
      tradeoffMods: { maxHpPct: -6 },
    },
    grievous_reaper: {
      loopZh: '【断疗收割】攻技附加2回合重伤(-45%受疗)；攻击重伤目标无视25%护甲并附12%真伤',
      tradeoffZh: '代价：自身受治疗量-15%',
      tradeoffMods: {},
    },
    haste_echo: {
      loopZh: '【迅捷连动】出手赋予自身2回合迅捷(+4速)；迅捷态暴击+10%且30%概率随机冷却-1',
      tradeoffZh: '代价：单次基础伤害-5%',
      tradeoffMods: {},
    },
    vuln_executioner: {
      loopZh: '【破绽处决】主攻挂2回合易伤(+25%承伤)；打易伤目标暴伤+20%，击杀冷却-1(全队每回合限1次)',
      tradeoffZh: '代价：被集火时闪避-8',
      tradeoffMods: { dodge: -8 },
    },
  };

  const DOCTRINE_BADGES = Object.freeze({
    cleave_vanguard:  { roleTag: '破阵横扫', roleColor: '#f97316', statuses: ['vulnerable'] },
    sniper_pierce:    { roleTag: '贯甲狙杀', roleColor: '#eab308', statuses: ['vulnerable'] },
    dot_catalyst:     { roleTag: '灾厄引爆', roleColor: '#ec4899', statuses: ['grievous'] },
    guardian_riposte: { roleTag: '铁壁反击', roleColor: '#60a5fa', statuses: ['block'] },
    medic_sanctuary:  { roleTag: '圣域护盾', roleColor: '#4ade80', statuses: ['block'] },
    assassin_shadow:  { roleTag: '暗影奇袭', roleColor: '#c084fc', statuses: ['vulnerable'] },
    tempo_commander:  { roleTag: '极速统帅', roleColor: '#22d3ee', statuses: ['haste'] },
    vamp_drain:       { roleTag: '猩红汲取', roleColor: '#f43f5e', statuses: ['grievous'] },
    aoe_cataclysm:    { roleTag: '全域核爆', roleColor: '#fb923c', statuses: ['vulnerable'] },
    control_disrupt:  { roleTag: '控场扰阵', roleColor: '#818cf8', statuses: ['slow'] },
    thorns_bulwark:   { roleTag: '荆棘反震', roleColor: '#34d399', statuses: ['thorns', 'block'] },
    blind_mirage:     { roleTag: '致盲控场', roleColor: '#a78bfa', statuses: ['blind', 'slow'] },
    grievous_reaper:  { roleTag: '重伤禁疗', roleColor: '#fb7185', statuses: ['grievous'] },
    haste_echo:       { roleTag: '疾风回响', roleColor: '#38bdf8', statuses: ['haste'] },
    vuln_executioner: { roleTag: '易伤处决', roleColor: '#f59e0b', statuses: ['vulnerable'] },
  });

  const STAGE2_SYNERGY_BY_KEYSTONE = [
    (b) => `破晓联动【${b.roleTag}】：对首领/精英触发本流派核心状态时，额外造成+15%处决暴伤`,
    (b) => `共鸣联动【${b.roleTag}】：元素反应同时刷新本流派战术状态(+1回合)并溅射真伤`,
    (b) => `疾风联动【${b.roleTag}】：追击回响同步继承本流派战术状态，连动压缩核心技冷却`,
    (b) => `不朽联动【${b.roleTag}】：不朽壁垒触发时额外叠2层格挡盾与2回合荆棘护体`,
    (b) => `深渊联动【${b.roleTag}】：对≤45%血敌人必挂重伤禁疗，击杀冷却-1（全队每回合限1次）`,
  ];

  // V3 Stage-2 Awakening Keystones (Active Synergy Triggers)
  const STAGE2_KEYSTONES = [
    { idx: 0, zh: '破晓斩首', desc: '对Boss/精英暴伤+30%；击杀任意敌人冷却-1(全队每回合限1次)且全队减压-5' },
    { idx: 1, zh: '极意元素链', desc: '触发元素反应时向另一名敌人溅射15%真伤并自减压-3' },
    { idx: 2, zh: '疾风连携', desc: '暴击时50%概率触发免费35%威力追击回响（附带25%穿甲）' },
    { idx: 3, zh: '圣域不朽', desc: '每战首次血量<35%自动触发不朽壁垒(回25%血+2回合反击+15%护甲)' },
    { idx: 4, zh: '深渊终章', desc: '对≤45%血目标额外+35%处决伤，击杀获+25%狂潮(代价:每动压力+4)' },
  ];

  function resolveKitDoctrine(s1) {
    if (!s1) return 'cleave_vanguard';
    const effType = s1.addEff && s1.addEff.type;
    const tag = String(s1.tag || '');
    const id = String(s1.id || '');
    if (effType === 'cureDots' || s1.elem === 'heal' || /疗|医|奶|净化|圣泉|续命/.test(tag)) return 'medic_sanctuary';
    if (effType === 'riposte' || (effType === 'buff' && s1.addEff.stat === 'prot') || /反击|壁垒|守护|铁壁|护盾|嘲讽/.test(tag)) return 'guardian_riposte';
    if (effType === 'lifesteal' || /吸血|再生|真祖|割裂/.test(tag)) return 'vamp_drain';
    if (effType === 'stealth' || effType === 'cloneEcho' || /隐匿|分身|暗杀|淘金|幻境|游击/.test(tag)) return 'assassin_shadow';
    if (effType === 'armorPierce' || /狙|穿甲|破甲突刺|巨兽|终结|处决|斩杀/.test(tag)) return 'sniper_pierce';
    if (effType === 'stressHeal' || (effType === 'buff' && s1.addEff.stat === 'spd') || /加速|统帅|叠层|守夜|全队|连斩|指挥/.test(tag)) return 'tempo_commander';
    if (/核爆|群攻|群燃|齐射|蜂群|弹幕|奇点|爆破|吐息/.test(tag) || /detonator|overload_core|grand_finale|nova_swarm|glacier/.test(id)) return 'aoe_cataclysm';
    if (effType === 'burn' || effType === 'blight' || effType === 'bleed' || /催化|瘟疫|剧毒|引爆|蔓延|爆发|狐火/.test(tag)) return 'dot_catalyst';
    if (effType === 'curse' || effType === 'mark' || effType === 'shock' || effType === 'void' || effType === 'deStealth' || effType === 'purgeBuffs' || /控|咒|乱序|瘫痪|魅惑|标记|破隐|拉扯/.test(tag)) return 'control_disrupt';
    return 'cleave_vanguard';
  }

  const _HERO_DOCTRINE_CACHE = Object.create(null);
  const _FALLBACK_POOL_BY_DOC = {
    medic_sanctuary:  ['thorns_bulwark', 'tempo_commander', 'blind_mirage', 'guardian_riposte', 'haste_echo'],
    guardian_riposte: ['thorns_bulwark', 'cleave_vanguard', 'vuln_executioner', 'blind_mirage', 'control_disrupt'],
    sniper_pierce:    ['vuln_executioner', 'haste_echo', 'blind_mirage', 'grievous_reaper', 'assassin_shadow'],
    vamp_drain:       ['grievous_reaper', 'vuln_executioner', 'dot_catalyst', 'cleave_vanguard', 'haste_echo'],
    dot_catalyst:     ['grievous_reaper', 'blind_mirage', 'aoe_cataclysm', 'vuln_executioner', 'control_disrupt'],
    aoe_cataclysm:    ['vuln_executioner', 'haste_echo', 'blind_mirage', 'dot_catalyst', 'grievous_reaper'],
    assassin_shadow:  ['haste_echo', 'blind_mirage', 'vuln_executioner', 'grievous_reaper', 'sniper_pierce'],
    tempo_commander:  ['haste_echo', 'blind_mirage', 'thorns_bulwark', 'vuln_executioner', 'medic_sanctuary'],
    control_disrupt:  ['blind_mirage', 'grievous_reaper', 'thorns_bulwark', 'haste_echo', 'vuln_executioner'],
    cleave_vanguard:  ['vuln_executioner', 'thorns_bulwark', 'grievous_reaper', 'haste_echo', 'blind_mirage'],
  };
  const _ALL_15_DOCTRINES = [
    'vuln_executioner', 'thorns_bulwark', 'blind_mirage', 'grievous_reaper', 'haste_echo',
    'cleave_vanguard', 'sniper_pierce', 'dot_catalyst', 'guardian_riposte', 'medic_sanctuary',
    'assassin_shadow', 'tempo_commander', 'vamp_drain', 'aoe_cataclysm', 'control_disrupt'
  ];

  function resolveHeroStage1Doctrines(heroId) {
    const key = (typeof heroId === 'string' && heroId && heroId !== '__proto__' && heroId !== 'constructor' && heroId !== 'prototype') ? heroId : 'gpt_dragon';
    if (_HERO_DOCTRINE_CACHE[key]) return _HERO_DOCTRINE_CACHE[key];
    const list = getHeroStage1List(heroId);
    const used = new Set();
    const assigned = [];
    for (let i = 0; i < list.length; i++) {
      const baseDoc = resolveKitDoctrine(list[i]);
      let chosen = baseDoc;
      if (used.has(chosen)) {
        const pool = (_FALLBACK_POOL_BY_DOC[baseDoc] || []).concat(_ALL_15_DOCTRINES);
        chosen = pool.find(d => !used.has(d)) || _ALL_15_DOCTRINES[i % _ALL_15_DOCTRINES.length];
      }
      used.add(chosen);
      assigned.push(chosen);
    }
    _HERO_DOCTRINE_CACHE[key] = assigned;
    return assigned;
  }

  // Stage-2 Ultimate Catalysts (5 per hero, combined with any of the 5 Stage-1 Styles = 5x5 = 25 unique Full-Kit Ultimate Builds!)
  const STAGE2_CATALYSTS = [
    {
      idx: 0, suffix: '·破晓真解', tag: '破阵斩首体系', dmgMul: 1.15, critAdd: 5, cdRed: 0,
      kitTag: '全套攻技穿甲+对Boss增伤 · 第1技无视站位 · 主攻扩展前排横扫',
      extraMods: { dmgPct: 12, crit: 5, armorPierce: 0.35 },
    },
    {
      idx: 1, suffix: '·极意共鸣', tag: '全域元素共振体系', dmgMul: 1.11, critAdd: 4, cdRed: 0,
      kitTag: '全套元素共振 · 第5技升格敌方全体AOE · 核心技附加扩散与引爆异常',
      extraMods: { reactDmgPct: 24, acc: 8 },
    },
    {
      idx: 2, suffix: '·疾风连舞', tag: '零滞全位连携体系', dmgMul: 1.09, critAdd: 4, cdRed: 1,
      kitTag: '全套技能冷却-1 · 3+技能全1-4位自由施放 · 核心技附加分身连击',
      extraMods: { spd: 3, dodge: 10 },
    },
    {
      idx: 3, suffix: '·圣域不朽', tag: '铁壁群护反击体系', dmgMul: 1.07, critAdd: 3, cdRed: 0,
      kitTag: '防御/辅助技升格全队群护+净化减压 · 攻技附加反击姿态与吸血续航',
      extraMods: { maxHp: 16, prot: 8, stressResist: 14 },
    },
    {
      idx: 4, suffix: '·深渊终章', tag: '禁断斩杀收割体系', dmgMul: 1.17, critAdd: 5, cdRed: 0,
      kitTag: '单攻扩展后排双杀 · 攻技穿甲+标记+引爆 · 终结技获得标记/首领斩杀',
      extraMods: { dmgPct: 12, armorPen: 30, executeBonus: 25, deathblowResist: 10, stressResist: -10 },
    },
  ];

  const SCOPE_ZH = {
    single: '单体',
    front2: '前排双敌',
    back2: '后排双敌',
    all: '敌方全体',
    self: '自身',
    ally: '单友方',
    all_allies: '全队友方',
  };

  const EFF_ZH = {
    armorPierce: '无视护甲',
    sunder: '破甲',
    mark: '标记',
    deStealth: '破隐',
    purgeBuffs: '驱散增益',
    detonateDot: '引爆异常',
    spreadElements: '元素扩散',
    riposte: '反击姿态',
    guard: '护卫队友',
    stealth: '隐匿',
    cloneEcho: '分身追击',
    cureDots: '净化异常',
    stressHeal: '减压',
    lifesteal: '吸血',
    bonusVsMarked: '对标记增伤',
    bonusVsBoss: '对首领增伤',
    burn: '灼烧',
    blight: '剧毒',
    bleed: '流血',
    freeze: '寒霜',
    shock: '感电',
    curse: '衰变',
    void: '虚空',
    pull: '拉扯',
    push: '击退',
    shuffle: '扰乱阵型',
    buff: '属性增幅',
    heal: '治疗',
    vulnerable: '易伤(+25%承伤)',
    thorns: '荆棘反伤',
    blind: '致盲(-25精准)',
    grievous: '重伤禁疗',
    haste: '迅捷(+4速)',
    slow: '缓速(-3速)',
    block: '格挡盾(-45%伤)',
  };

  function ensureEvolutionFields(hero) {
    if (!hero) return hero;
    if (!hero.skillUseCounts || typeof hero.skillUseCounts !== 'object') hero.skillUseCounts = {};
    if (!hero.skillEvolution || typeof hero.skillEvolution !== 'object') {
      hero.skillEvolution = { stage: 0, s1Idx: null, s2Idx: null };
    }
    return hero;
  }

  function getHeroStage1List(heroId) {
    return (typeof heroId === 'string' && Object.prototype.hasOwnProperty.call(HERO_STAGE1_STYLES, heroId))
      ? HERO_STAGE1_STYLES[heroId]
      : HERO_STAGE1_STYLES.gpt_dragon;
  }

  function getStyleSpec(heroId, s1Idx, s2Idx) {
    const list = getHeroStage1List(heroId);
    const n1 = (s1Idx === null || s1Idx === undefined || s1Idx === '') ? NaN : Number(s1Idx);
    if (!Number.isInteger(n1) || n1 < 0 || n1 >= list.length) return null;
    s1Idx = n1;
    const s1 = list[s1Idx];
    const heroDocs = resolveHeroStage1Doctrines(heroId);
    const doctrineId = heroDocs[s1Idx] || resolveKitDoctrine(s1);
    const doctrine = KIT_DOCTRINES[doctrineId] || KIT_DOCTRINES.cleave_vanguard;
    const mech = DOCTRINE_MECHANICS[doctrineId] || DOCTRINE_MECHANICS.cleave_vanguard;
    const badge = DOCTRINE_BADGES[doctrineId] || DOCTRINE_BADGES.cleave_vanguard;
    const makeHook = (kIdx) => ({
      id: doctrineId,
      roleTag: badge.roleTag,
      roleColor: badge.roleColor,
      tacticalStatuses: badge.statuses.slice(),
      loopShort: mech.loopZh,
      tradeoffShort: mech.tradeoffZh,
      s2Synergy: (kIdx != null && STAGE2_SYNERGY_BY_KEYSTONE[kIdx]) ? STAGE2_SYNERGY_BY_KEYSTONE[kIdx](badge) : '',
    });
    const n2 = (s2Idx === null || s2Idx === undefined || s2Idx === '') ? NaN : Number(s2Idx);
    const validS2 = Number.isInteger(n2) && n2 >= 0 && n2 < STAGE2_CATALYSTS.length;
    if (validS2) s2Idx = n2;
    if (!validS2) {
      const s1Mods = Object.assign({}, s1.passive.mods);
      Object.entries(mech.tradeoffMods || {}).forEach(([k, v]) => { s1Mods[k] = (s1Mods[k] || 0) + v; });
      return {
        stage: 1,
        s1Idx,
        s2Idx: null,
        id: `${heroId}_s1_${s1.id}`,
        zh: s1.zh,
        icon: s1.icon,
        color: s1.color,
        elem: s1.elem,
        tag: s1.tag,
        doctrineId,
        doctrineZh: doctrine.zh,
        doctrineSummary: `${doctrine.summary} ｜ ${mech.loopZh}（${mech.tradeoffZh}）`,
        doctrineMechanic: mech,
        branchHook: makeHook(null),
        keystone: null,
        prefix: s1.prefix,
        dmgMul: s1.dmgMul,
        critAdd: s1.critAdd,
        cdRed: 0,
        addEff: s1.addEff,
        passive: { zh: s1.passive.zh, desc: `${s1.passive.desc} ｜ ${mech.loopZh}（${mech.tradeoffZh}）`, mods: s1Mods },
      };
    }
    const s2 = STAGE2_CATALYSTS[s2Idx];
    const s2Focus = list[s2Idx] || s1;
    const keystone = STAGE2_KEYSTONES[s2.idx] || STAGE2_KEYSTONES[0];
    const mergedMods = Object.assign({}, s1.passive.mods);
    Object.entries(mech.tradeoffMods || {}).forEach(([k, v]) => { mergedMods[k] = (mergedMods[k] || 0) + v; });
    Object.entries(s2.extraMods || {}).forEach(([k, v]) => {
      if (typeof v === 'boolean') mergedMods[k] = mergedMods[k] || v;
      else if (typeof v === 'number') mergedMods[k] = (mergedMods[k] || 0) + v;
    });
    const comboPrefix = (s1Idx === s2Idx) ? s1.prefix : `${s1.prefix.replace('·', '')}${s2Focus.prefix}`;
    return {
      stage: 2,
      s1Idx,
      s2Idx,
      id: `${heroId}_s2_${s1.id}_${s2Focus.id}`,
      zh: `${s1.zh}${s2.suffix}`,
      icon: s1.icon,
      color: s2Focus.color || s1.color,
      elem: s2Focus.elem || s1.elem,
      tag: `${s1.tag}×${s2.tag}`,
      doctrineId,
      doctrineZh: `${doctrine.zh}×${s2.tag}`,
      doctrineSummary: `${doctrine.summary} ｜ ${mech.loopZh}（${mech.tradeoffZh}） ｜ 终极核心【${keystone.zh}】：${keystone.desc}`,
      doctrineMechanic: mech,
      branchHook: makeHook(s2.idx),
      keystone,
      s2CatalystIdx: s2Idx,
      prefix: comboPrefix,
      dmgMul: Number((s1.dmgMul * s2.dmgMul).toFixed(2)),
      critAdd: s1.critAdd + s2.critAdd,
      cdRed: s2.cdRed,
      addEff: s1.addEff,
      addEff2: s2Focus.addEff,
      passive: {
        zh: `${s1.passive.zh}·极`,
        desc: `${s1.passive.desc} ｜ ${mech.loopZh}（${mech.tradeoffZh}） ｜ 终极核心【${keystone.zh}】：${keystone.desc}`,
        mods: mergedMods,
      },
    };
  }

  function _isSupportSkill(sk) {
    if (!sk) return false;
    return sk.type === 'heal' || sk.type === 'buff' || sk.targetScope === 'self' || sk.targetScope === 'ally' || sk.targetScope === 'all_allies';
  }

  function _pushUniqueEff(effList, eff, addedLabels) {
    if (!eff || !eff.type) return false;
    const exists = effList.find(e => e && e.type === eff.type && (!eff.stat || e.stat === eff.stat));
    if (exists) return false;
    effList.push(Object.assign({}, eff));
    if (addedLabels) addedLabels.push(EFF_ZH[eff.type] || eff.type);
    return true;
  }

  function _sameRanks(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function _scaleDamage(sk, mul) {
    if (sk.dmgMax > 0) {
      sk.dmgMin = Math.max(1, Math.round((sk.dmgMin || 1) * mul));
      sk.dmgMax = Math.max(sk.dmgMin, Math.round(sk.dmgMax * mul));
    }
  }

  function transformHeroSkills(baseSkills, spec) {
    if (!spec || !Array.isArray(baseSkills)) return baseSkills;
    const _specStage = spec.stage || (spec.idx != null && spec.suffix ? 2 : 1);
    const _specId = spec.id || spec.name || (spec.idx != null ? ('s2_' + spec.idx) : (spec.tag || spec.suffix || 'evo'));
    const _specLabel = spec.zh || spec.name || spec.tag || (spec.suffix ? String(spec.suffix).replace(/^·/, '') : '真解进化');
    const _specTag = `${_specStage}:${_specId}:v2kit`;
    if (baseSkills.some(s => s && s._evoApplied === _specTag)) {
      return baseSkills.map(s => Object.assign({}, s, {
        effects: (s.effects || []).map(e => Object.assign({}, e)),
        fromRanks: Array.isArray(s.fromRanks) ? s.fromRanks.slice() : [1, 2, 3, 4],
        targetRanks: Array.isArray(s.targetRanks) ? s.targetRanks.slice() : [1, 2, 3, 4],
        evoChanges: Array.isArray(s.evoChanges) ? s.evoChanges.slice() : [],
      }));
    }

    const total = baseSkills.length;
    const doctrine = spec.doctrineId || 'cleave_vanguard';
    let s1WidenedOnce = false;
    let s2WidenedOnce = false;

    return baseSkills.map((sk, idx) => {
      const orig = (sk && sk._rawBase) ? sk._rawBase : sk;
      const cloned = Object.assign({}, orig, {
        fromRanks: Array.isArray(orig.fromRanks) ? orig.fromRanks.slice() : [1, 2, 3, 4],
        targetRanks: Array.isArray(orig.targetRanks) ? orig.targetRanks.slice() : [1, 2, 3, 4],
        effects: Array.isArray(orig.effects) ? orig.effects.map(e => Object.assign({}, e)) : [],
        _rawBase: Object.assign({}, orig, {
          fromRanks: Array.isArray(orig.fromRanks) ? orig.fromRanks.slice() : [1, 2, 3, 4],
          targetRanks: Array.isArray(orig.targetRanks) ? orig.targetRanks.slice() : [1, 2, 3, 4],
          effects: Array.isArray(orig.effects) ? orig.effects.map(e => Object.assign({}, e)) : [],
        }),
      });

      const origScope = orig.targetScope || 'single';
      const origFrom = Array.isArray(orig.fromRanks) ? orig.fromRanks.slice() : [1, 2, 3, 4];
      const origTargets = Array.isArray(orig.targetRanks) ? orig.targetRanks.slice() : [1, 2, 3, 4];
      const origCd = orig.cooldown || 0;
      const origElem = orig.element || null;
      const isSup = _isSupportSkill(orig);
      const isOff = !isSup && (orig.dmgMax > 0 || orig.type === 'melee' || orig.type === 'ranged');
      const isLast = idx === total - 1;
      const addedEffLabels = [];

      const cleanName = String(orig.name || '').replace(/^【[^】]+】/, '');
      cloned.baseName = orig.name;
      cloned.name = `${spec.prefix}${cleanName}`;

      // Base damage / crit scaling
      if (cloned.dmgMax > 0) _scaleDamage(cloned, spec.dmgMul);
      if (typeof cloned.crit === 'number' || cloned.dmgMax > 0) {
        cloned.crit = (cloned.crit || 0) + spec.critAdd;
      }

      // Apply Stage-1 Full-Kit Structural Doctrine
      if (doctrine === 'cleave_vanguard') {
        if (isOff && origScope === 'single' && !s1WidenedOnce) {
          cloned.targetScope = 'front2';
          cloned.targetRanks = [1, 2];
          _scaleDamage(cloned, 0.88);
          s1WidenedOnce = true;
        }
        if (isOff && idx <= 2) {
          cloned.fromRanks = [1, 2, 3];
          _pushUniqueEff(cloned.effects, { type: 'sunder', chance: 100 }, addedEffLabels);
        }
        if (isOff && isLast) {
          _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'push', dist: 1, chance: 95 }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 16, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'sniper_pierce') {
        if (isOff) {
          cloned.targetRanks = [1, 2, 3, 4];
          if (idx <= 1) cloned.fromRanks = [1, 2, 3, 4];
          if (idx === 0 || isLast) _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
          if (idx === 1 || idx === 2) _pushUniqueEff(cloned.effects, { type: 'bonusVsMarked', pct: 35 }, addedEffLabels);
          cloned.acc = (cloned.acc || 90) + 6;
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'crit', val: 14, dur: 2 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'acc', val: 12, dur: 2 }, addedEffLabels);
        } else if (idx === 2) {
          _pushUniqueEff(cloned.effects, { type: 'mark', dur: 3 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'deStealth' }, addedEffLabels);
        }
      } else if (doctrine === 'dot_catalyst') {
        const dotType = (spec.elem === 'burn' || spec.elem === 'bleed') ? spec.elem : 'blight';
        if (isOff && origScope === 'single' && !s1WidenedOnce && idx >= 1) {
          cloned.targetScope = (idx % 2 === 1) ? 'front2' : 'back2';
          cloned.targetRanks = cloned.targetScope === 'front2' ? [1, 2] : [3, 4];
          _scaleDamage(cloned, 0.88);
          s1WidenedOnce = true;
        }
        if (isOff && idx <= 2) {
          _pushUniqueEff(cloned.effects, { type: dotType, dmg: 4, dur: 3, chance: 110 }, addedEffLabels);
        }
        if (isOff && (idx === 3 || isLast)) {
          _pushUniqueEff(cloned.effects, { type: 'detonateDot', ratio: 0.75 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'spreadElements' }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'acc', val: 10, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'guardian_riposte') {
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          if (origScope === 'self') cloned.targetScope = 'all_allies';
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'prot', val: 12, dur: 2 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'riposte', dur: 2 }, addedEffLabels);
        }
        if (isOff) {
          if (idx <= 2) cloned.fromRanks = [1, 2, 3];
          if (idx === 0 || idx === 2) _pushUniqueEff(cloned.effects, { type: 'riposte', dur: 2 }, addedEffLabels);
          if (idx === 1 && origScope === 'single' && !s1WidenedOnce) {
            cloned.targetScope = 'front2';
            cloned.targetRanks = [1, 2];
            _scaleDamage(cloned, 0.90);
            s1WidenedOnce = true;
          }
        }
      } else if (doctrine === 'medic_sanctuary') {
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          if (origScope === 'ally' || origScope === 'self') {
            cloned.targetScope = 'all_allies';
            cloned.targetRanks = [1, 2, 3, 4];
          }
          _pushUniqueEff(cloned.effects, { type: 'cureDots' }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 7 }, addedEffLabels);
        }
        if (isOff) {
          cloned.fromRanks = [1, 2, 3, 4];
          if (idx <= 2) _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 5 }, addedEffLabels);
          if (isLast) _pushUniqueEff(cloned.effects, { type: 'cureDots' }, addedEffLabels);
        }
      } else if (doctrine === 'assassin_shadow') {
        if (isOff) {
          if (idx <= 2) cloned.fromRanks = [1, 2, 3, 4];
          if (idx === 0 || isLast) _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
          if (idx === 1) _pushUniqueEff(cloned.effects, { type: 'cloneEcho', ratio: 0.38 }, addedEffLabels);
          if (idx === 2) _pushUniqueEff(cloned.effects, { type: 'deStealth' }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'stealth', dur: 1 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'crit', val: 14, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'tempo_commander') {
        if (cloned.cooldown && cloned.cooldown > 0) cloned.cooldown = Math.max(0, cloned.cooldown - 1);
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          if (origScope === 'self' || origScope === 'ally') {
            cloned.targetScope = 'all_allies';
            cloned.targetRanks = [1, 2, 3, 4];
          }
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'spd', val: 3, dur: 2 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 6 }, addedEffLabels);
        }
        if (isOff) {
          if (idx <= 2) cloned.fromRanks = [1, 2, 3, 4];
          if (idx === 1) _pushUniqueEff(cloned.effects, { type: 'pull', dist: 1, chance: 95 }, addedEffLabels);
          if (isLast) _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 6 }, addedEffLabels);
        }
      } else if (doctrine === 'vamp_drain') {
        if (isOff) {
          if (origScope === 'single' && !s1WidenedOnce && idx >= 1) {
            cloned.targetScope = 'front2';
            cloned.targetRanks = [1, 2];
            _scaleDamage(cloned, 0.89);
            s1WidenedOnce = true;
          }
          if (idx <= 2 || isLast) _pushUniqueEff(cloned.effects, { type: 'lifesteal', ratio: 0.22 }, addedEffLabels);
          if (idx === 0 || idx === 2) _pushUniqueEff(cloned.effects, { type: 'bleed', dmg: 4, dur: 2, chance: 105 }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 20, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'aoe_cataclysm') {
        if (isOff) {
          if (isLast && origScope !== 'all') {
            cloned.targetScope = 'all';
            cloned.targetRanks = [1, 2, 3, 4];
            _scaleDamage(cloned, 0.78);
          } else if (origScope === 'single' && !s1WidenedOnce) {
            cloned.targetScope = (idx % 2 === 0) ? 'front2' : 'back2';
            cloned.targetRanks = cloned.targetScope === 'front2' ? [1, 2] : [3, 4];
            _scaleDamage(cloned, 0.88);
            s1WidenedOnce = true;
          }
          if (idx >= 2) _pushUniqueEff(cloned.effects, { type: 'sunder', chance: 95 }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 18, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'control_disrupt') {
        if (isOff) {
          cloned.targetRanks = [1, 2, 3, 4];
          if (idx === 0) _pushUniqueEff(cloned.effects, { type: 'mark', dur: 3 }, addedEffLabels);
          if (idx === 1) _pushUniqueEff(cloned.effects, { type: 'pull', dist: 1, chance: 100 }, addedEffLabels);
          if (idx === 2) _pushUniqueEff(cloned.effects, { type: 'purgeBuffs' }, addedEffLabels);
          if (isLast) _pushUniqueEff(cloned.effects, { type: 'shuffle', chance: 100 }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'acc', val: 12, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'thorns_bulwark') {
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'block', stacks: 1, chance: 100 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'thorns', dur: 2, chance: 100 }, addedEffLabels);
        } else if (isOff) {
          cloned.fromRanks = [1, 2, 3];
          if (idx === 0 || isLast) _pushUniqueEff(cloned.effects, { type: 'thorns', dur: 2, chance: 100 }, addedEffLabels);
          else _pushUniqueEff(cloned.effects, { type: 'block', stacks: 1, chance: 100 }, addedEffLabels);
        }
      } else if (doctrine === 'blind_mirage') {
        if (isOff) {
          cloned.targetRanks = [1, 2, 3, 4];
          if (idx % 2 === 0) _pushUniqueEff(cloned.effects, { type: 'blind', dur: 2, chance: 120 }, addedEffLabels);
          else _pushUniqueEff(cloned.effects, { type: 'slow', dur: 2, chance: 120 }, addedEffLabels);
        } else {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dodge', val: 12, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'grievous_reaper') {
        if (isOff) {
          _pushUniqueEff(cloned.effects, { type: 'grievous', dur: 2, chance: 125 }, addedEffLabels);
          if (idx === 0 || isLast) _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.25 }, addedEffLabels);
        } else {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 15, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'haste_echo') {
        if (cloned.cooldown && cloned.cooldown > 0) cloned.cooldown = Math.max(0, cloned.cooldown - 1);
        if (isSup || idx === 0) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'haste', dur: 2, chance: 100 }, addedEffLabels);
        } else if (isOff && isLast) {
          _pushUniqueEff(cloned.effects, { type: 'cloneEcho', dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'vuln_executioner') {
        if (isOff) {
          if (idx === 0 || idx === 1) _pushUniqueEff(cloned.effects, { type: 'vulnerable', dur: 2, chance: 125 }, addedEffLabels);
          if (isLast) _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.30 }, addedEffLabels);
          cloned.crit = (cloned.crit || 0) + 6;
        } else {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'crit', val: 10, dur: 2 }, addedEffLabels);
        }
      }

      // Unified element conversion on offensive skills
      if (spec.elem && spec.elem !== 'heal' && spec.elem !== 'buff' && cloned.dmgMax > 0) {
        if (spec.elem === 'light') {
          cloned.crit = (cloned.crit || 0) + 5;
        } else if (!cloned.element || spec.stage === 2) {
          cloned.element = spec.elem;
        }
      }

      // Inject Stage-1 signature effect
      const _supEffTypes = ['stressHeal', 'cureDots', 'buff', 'riposte', 'stealth', 'cloneEcho', 'guard'];
      if (spec.addEff && (cloned.dmgMax > 0 || _supEffTypes.includes(spec.addEff.type))) {
        _pushUniqueEff(cloned.effects, spec.addEff, addedEffLabels);
      }

      // Apply Stage-2 Ultimate Full-Kit Doctrinal Overhaul
      if (spec.stage === 2) {
        const cat = spec.s2CatalystIdx != null ? spec.s2CatalystIdx : 0;
        if (cat === 0) {
          // 破晓真解: 破阵斩首体系
          if (idx === 0) cloned.fromRanks = [1, 2, 3, 4];
          if (isOff && cloned.targetScope === 'single' && !s2WidenedOnce) {
            cloned.targetScope = 'front2';
            cloned.targetRanks = [1, 2];
            _scaleDamage(cloned, 0.90);
            s2WidenedOnce = true;
          }
          if (isOff) {
            _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
            if (isLast || idx === 0) _pushUniqueEff(cloned.effects, { type: 'bonusVsBoss', pct: 30 }, addedEffLabels);
          }
        } else if (cat === 1) {
          // 极意共鸣: 全域元素共振体系
          if (isOff && isLast && cloned.targetScope !== 'all') {
            cloned.targetScope = 'all';
            cloned.targetRanks = [1, 2, 3, 4];
            _scaleDamage(cloned, 0.80);
          }
          if (isOff && idx <= 2) _pushUniqueEff(cloned.effects, { type: 'spreadElements' }, addedEffLabels);
          if (isOff && (idx === 3 || isLast)) _pushUniqueEff(cloned.effects, { type: 'detonateDot', ratio: 0.85 }, addedEffLabels);
        } else if (cat === 2) {
          // 疾风连舞: 零滞全位连携体系
          if (cloned.cooldown && cloned.cooldown > 0) cloned.cooldown = Math.max(0, cloned.cooldown - 1);
          if (idx <= 3) cloned.fromRanks = [1, 2, 3, 4];
          if (isOff && (idx === 0 || idx === spec.s2Idx)) {
            _pushUniqueEff(cloned.effects, { type: 'cloneEcho', ratio: 0.35 }, addedEffLabels);
          }
          if (isSup) _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'spd', val: 3, dur: 2 }, addedEffLabels);
        } else if (cat === 3) {
          // 圣域不朽: 铁壁群护反击体系
          if (isSup) {
            cloned.fromRanks = [1, 2, 3, 4];
            cloned.targetScope = 'all_allies';
            cloned.targetRanks = [1, 2, 3, 4];
            _pushUniqueEff(cloned.effects, { type: 'cureDots' }, addedEffLabels);
            _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 8 }, addedEffLabels);
          }
          if (isOff && idx <= 1) _pushUniqueEff(cloned.effects, { type: 'riposte', dur: 2 }, addedEffLabels);
          if (isOff && idx >= 2) _pushUniqueEff(cloned.effects, { type: 'lifesteal', ratio: 0.18 }, addedEffLabels);
        } else if (cat === 4) {
          // 深渊终章: 禁断斩杀收割体系
          if (isOff && cloned.targetScope === 'single' && !s2WidenedOnce) {
            cloned.targetScope = 'back2';
            cloned.targetRanks = [3, 4];
            _scaleDamage(cloned, 0.90);
            s2WidenedOnce = true;
          }
          if (isOff && idx <= 1) _pushUniqueEff(cloned.effects, { type: 'mark', dur: 3 }, addedEffLabels);
          if (isOff && (idx === 2 || isLast)) {
            _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
            _pushUniqueEff(cloned.effects, { type: 'bonusVsMarked', pct: 45 }, addedEffLabels);
          }
        }

        // Secondary focus signature boost on focus slot
        if (spec.addEff2 && idx === spec.s2Idx) {
          const _supOnlyEff = _supEffTypes.includes(spec.addEff2.type);
          if (cloned.dmgMax > 0 || _supOnlyEff) {
            const added = _pushUniqueEff(cloned.effects, spec.addEff2, addedEffLabels);
            if (!added) {
              const _existing = cloned.effects.find(e => e && e.type === spec.addEff2.type);
              if (_existing) {
                if (typeof _existing.dmg === 'number') _existing.dmg += 2;
                if (typeof _existing.dur === 'number') _existing.dur += 1;
                if (typeof _existing.chance === 'number') _existing.chance = Math.min(180, _existing.chance + 25);
                if (typeof _existing.val === 'number') _existing.val += (_existing.val >= 0 ? Math.max(2, Math.round(Math.abs(_existing.val) * 0.25)) : -Math.max(2, Math.round(Math.abs(_existing.val) * 0.25)));
                if (typeof _existing.ratio === 'number') _existing.ratio = Math.min(0.85, +(_existing.ratio + 0.08).toFixed(2));
              }
              if (cloned.dmgMax > 0) {
                cloned.dmgMax = Math.max(cloned.dmgMax + 2, Math.round(cloned.dmgMax * 1.10));
                cloned.crit = (cloned.crit || 0) + 6;
              }
            }
          } else {
            _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 18, dur: 2 }, addedEffLabels);
          }
        }
      }

      // Compute concise structural diff tags for this skill
      const evoChanges = [];
      const newScope = cloned.targetScope || 'single';
      if (newScope !== origScope) {
        evoChanges.push(`目标:${SCOPE_ZH[origScope] || origScope}→${SCOPE_ZH[newScope] || newScope}`);
      }
      if (!_sameRanks(cloned.fromRanks, origFrom)) {
        evoChanges.push(cloned.fromRanks.length === 4 ? '站位:全1-4位可放' : `站位:位${cloned.fromRanks.join('')}`);
      }
      if (newScope === origScope && !_sameRanks(cloned.targetRanks, origTargets)) {
        evoChanges.push(cloned.targetRanks.length === 4 ? '射程:全1-4位' : `射程:位${cloned.targetRanks.join('')}`);
      }
      if ((cloned.cooldown || 0) !== origCd) {
        evoChanges.push(`冷却:${origCd}→${cloned.cooldown || 0}`);
      }
      if (cloned.element && cloned.element !== origElem) {
        const _ELEM_ZH = { burn: '灼烧', fire: '灼烧', sunder: '破甲', curse: '诅咒', bleed: '流血', void: '虚空', blight: '剧毒', poison: '剧毒', shock: '感电', thunder: '感电', freeze: '冰冻', ice: '冰冻' };
        evoChanges.push(`元素:${_ELEM_ZH[cloned.element] || cloned.element}`);
      }
      if (addedEffLabels.length) {
        const uniq = Array.from(new Set(addedEffLabels)).slice(0, 3);
        evoChanges.push(`新增:${uniq.join('·')}`);
      }

      cloned.evoChanges = evoChanges;
      cloned.evoStage = _specStage;
      cloned.evoColor = spec.color || '#f0c040';
      const _cleanOrigDesc = String(orig.desc || '').replace(/^\[[^\]]+\]\s*/, '').replace(/^[^｜]+｜\s*/, '');
      cloned.desc = evoChanges.length
        ? `[${_specLabel}] ${evoChanges.join(' / ')} ｜ ${_cleanOrigDesc}`
        : `[${_specLabel}] ${_cleanOrigDesc}`;
      cloned._evoApplied = _specTag;
      return cloned;
    });
  }

  function previewKitTransformation(hero, spec) {
    if (!hero || typeof hero !== 'object' || !spec) return { changedCount: 0, totalCount: 0, summaryText: '', items: [] };
    const tpl = (typeof DD_HEROES !== 'undefined' && DD_HEROES.find(x => x && x.id === hero.id)) || hero;
    const _rawBase = (tpl && tpl.skills) || hero.skills || [];
    const baseSkills = Array.isArray(_rawBase) ? _rawBase.filter(sk => sk && typeof sk === 'object') : [];
    const transformed = transformHeroSkills(baseSkills, spec);
    const items = transformed.map((sk, idx) => ({
      idx,
      baseName: sk.baseName || (baseSkills[idx] && baseSkills[idx].name) || sk.name,
      newName: sk.name,
      changes: Array.isArray(sk.evoChanges) ? sk.evoChanges : [],
    }));
    const changedCount = items.filter(it => it.changes.length > 0).length;
    const totalCount = items.length;
    const summaryText = `${changedCount}/${totalCount} 技结构重构（${spec.doctrineZh || spec.tag}）`;
    return { changedCount, totalCount, summaryText, items };
  }

  function resolveHeroKit(hero) {
    if (!hero || typeof hero !== 'object') {
      return { stage: 0, spec: null, skills: [], passive: null, mods: {}, kitSummary: '', kitChanges: [] };
    }
    ensureEvolutionFields(hero);
    const tpl = (typeof DD_HEROES !== 'undefined' && DD_HEROES.find(x => x && x.id === hero.id)) || hero;
    if (hero && hero.isDegraded) {
      const _rawD = (Array.isArray(hero.skills) && hero.skills.length)
        ? hero.skills
        : ((tpl && tpl.degradedSkills) || []);
      const dSk = Array.isArray(_rawD) ? _rawD.filter(sk => sk && typeof sk === 'object') : [];
      return { stage: 0, spec: null, skills: dSk, passive: null, mods: {}, kitSummary: '', kitChanges: [] };
    }
    const _rawBase = (hero && hero._skillsScaled && Array.isArray(hero.skills) && hero.skills.length)
      ? hero.skills
      : ((tpl && tpl.skills) || (hero && hero.skills) || []);
    const baseSkills = Array.isArray(_rawBase) ? _rawBase.filter(sk => sk && typeof sk === 'object') : [];
    const evo = hero.skillEvolution || { stage: 0, s1Idx: null, s2Idx: null };
    const spec = evo.stage >= 1 ? getStyleSpec(hero.id, evo.s1Idx, evo.stage >= 2 ? evo.s2Idx : null) : null;
    const skills = transformHeroSkills(baseSkills, spec);
    const kitChanges = spec ? skills.map((sk, idx) => ({
      idx,
      baseName: sk.baseName || sk.name,
      newName: sk.name,
      changes: Array.isArray(sk.evoChanges) ? sk.evoChanges : [],
    })) : [];
    const changedCount = kitChanges.filter(x => x.changes.length > 0).length;
    const kitSummary = spec ? `${changedCount}/${skills.length} 技结构重构 · ${spec.doctrineZh || spec.tag}` : '';
    return {
      stage: spec ? spec.stage : 0,
      spec,
      skills,
      passive: spec ? spec.passive : null,
      mods: (spec && spec.passive && spec.passive.mods) || {},
      kitSummary,
      kitChanges,
    };
  }

  function getAvailableEvolutions(hero, guildLv) {
    if (!hero || typeof hero !== 'object') return [];
    ensureEvolutionFields(hero);
    if (hero && hero.isDegraded) return [];
    const tpl = (typeof DD_HEROES !== 'undefined' && DD_HEROES.find(x => x && x.id === hero.id)) || hero;
    const _rawBase = (tpl && tpl.skills) || hero.skills || [];
    const baseSkills = Array.isArray(_rawBase) ? _rawBase.filter(sk => sk && typeof sk === 'object') : [];
    const evo = hero.skillEvolution;
    const list = getHeroStage1List(hero.id);
    const gLv = guildLv || 1;
    const nextStage = evo.stage === 0 ? 1 : (evo.stage === 1 ? 2 : 0);
    const reqUses = nextStage === 1 ? STAGE1_REQUIRED_USES : STAGE2_REQUIRED_USES;
    const cost = nextStage === 1 ? STAGE1_COST : STAGE2_COST;
    return baseSkills.map((sk, idx) => {
      const _rawUses = Number((hero.skillUseCounts && hero.skillUseCounts[sk.id]) || 0); const uses = (Number.isFinite(_rawUses) && _rawUses > 0) ? Math.floor(_rawUses) : 0;
      const previewSpec = nextStage === 1
        ? getStyleSpec(hero.id, idx, null)
        : (nextStage === 2 ? getStyleSpec(hero.id, evo.s1Idx, idx) : getStyleSpec(hero.id, evo.s1Idx, evo.s2Idx));
      const ready = nextStage > 0 && uses >= reqUses && gLv >= cost.guildLv;
      const kitPreview = previewSpec ? previewKitTransformation(hero, previewSpec) : null;
      return {
        idx,
        skillId: sk.id,
        skillName: sk.name,
        uses,
        reqUses,
        pct: Math.min(100, Math.round((uses / reqUses) * 100)),
        nextStage,
        cost,
        guildOk: gLv >= cost.guildLv,
        ready,
        previewSpec,
        kitPreview,
        s1Style: list[idx],
      };
    });
  }


  function recommendNextEvolutionTarget(hero, guildLv) {
    const evos = getAvailableEvolutions(hero, guildLv);
    if (!Array.isArray(evos) || !evos.length) return null;
    const candidates = evos.filter(e => e && e.nextStage > 0);
    if (!candidates.length) return null;
    candidates.sort((a, b) => {
      if (a.ready !== b.ready) return a.ready ? -1 : 1;
      if (b.pct !== a.pct) return b.pct - a.pct;
      return b.uses - a.uses;
    });
    const best = candidates[0];
    const remainingUses = Math.max(0, best.reqUses - best.uses);
    const stageLbl = best.nextStage === 1 ? '一阶流派' : '二阶终极';
    const specZh = (best.previewSpec && best.previewSpec.zh) ? best.previewSpec.zh : best.skillName;
    const summaryZh = best.ready
      ? `✨ 可立即觉醒${stageLbl}【${specZh}】（熟练度 ${best.uses}/${best.reqUses}）`
      : (best.guildOk
        ? `📈 距${stageLbl}【${specZh}】还差 ${remainingUses} 次「${best.skillName}」（${best.pct}%）`
        : `🏛️ 熟练度已达 ${best.pct}%，需升级公会至 Lv.${best.cost.guildLv} 解锁${stageLbl}`);
    return {
      idx: best.idx,
      skillId: best.skillId,
      skillName: best.skillName,
      nextStage: best.nextStage,
      uses: best.uses,
      reqUses: best.reqUses,
      remainingUses,
      pct: best.pct,
      ready: best.ready,
      specZh,
      summaryZh,
    };
  }

  function recommendBestDoctrineForHero(heroId, party, opts) {
    if (typeof heroId !== 'string' || !heroId) return null;
    const styles = getHeroStage1List(heroId);
    const docs = resolveHeroStage1Doctrines(heroId);
    if (!Array.isArray(styles) || !styles.length || !Array.isArray(docs) || !docs.length) return null;
    const isEn = !!(opts && opts.forceEn);
    const difficulty = (opts && opts.difficulty) || 'apprentice';
    const heroes = Array.isArray(party) ? party.filter(Boolean) : [];

    // Diagnose party needs from teammates
    let hasHeal = false, hasStressHeal = false, hasGuard = false, dotSkillCount = 0;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const sks = Array.isArray(h.skills) ? h.skills : [];
      for (let j = 0; j < sks.length; j++) {
        const sk = sks[j];
        if (!sk) continue;
        if (sk.type === 'heal' || sk.type === 'healAll') hasHeal = true;
        if (sk.type === 'guard') hasGuard = true;
        const effs = Array.isArray(sk.effects) ? sk.effects : [];
        for (let k = 0; k < effs.length; k++) {
          const t = effs[k] && effs[k].type;
          if (t === 'heal' || t === 'healAll' || t === 'hot') hasHeal = true;
          if (t === 'stressHeal' || t === 'sot') hasStressHeal = true;
          if (t === 'guard') hasGuard = true;
          if (t === 'bleed' || t === 'blight' || t === 'poison' || t === 'burn') dotSkillCount++;
        }
      }
    }

    const highTier = difficulty === 'champion' || difficulty === 'darkest';
    const ranked = [];
    for (let idx = 0; idx < styles.length; idx++) {
      const st = styles[idx];
      const docId = docs[idx] || 'cleave_vanguard';
      const mech = Object.prototype.hasOwnProperty.call(DOCTRINE_MECHANICS, docId) ? DOCTRINE_MECHANICS[docId] : null;
      const badge = Object.prototype.hasOwnProperty.call(DOCTRINE_BADGES, docId) ? DOCTRINE_BADGES[docId] : null;
      let score = 50;
      let reasonZh = '均衡泛用，适合常规推进';
      let reasonEn = 'Balanced pick for general progression';

      if (!hasHeal && docId === 'medic_sanctuary') {
        score += 45;
        reasonZh = '队伍缺乏稳定续航，圣泉溢流可显著稳住血线并净化异常';
        reasonEn = 'Party lacks sustain — Medic Sanctuary stabilizes HP & cleanses';
      } else if (!hasStressHeal && (docId === 'tempo_commander' || docId === 'medic_sanctuary')) {
        score += 36;
        reasonZh = '队伍缺少减压手段，该流派可有效缓解高压崩溃风险';
        reasonEn = 'Party lacks stress relief — keeps sanity stable in long runs';
      } else if ((!hasGuard || highTier) && (docId === 'guardian_riposte' || docId === 'thorns_bulwark' || docId === 'control_disrupt')) {
        score += 32;
        reasonZh = highTier ? '高难度/冠军 Boss 爆发高，护卫反击与控场容错最高' : '补足前排护卫与反制能力，降低全队承伤';
        reasonEn = highTier ? 'High survivability vs Champion/Darkest Boss bursts' : 'Adds frontline guard & counter pressure';
      } else if (dotSkillCount >= 3 && (docId === 'dot_catalyst' || docId === 'vamp_drain' || docId === 'grievous_reaper')) {
        score += 34;
        reasonZh = '队内持续伤害技能密集，可高频叠层并触发异常链爆收益';
        reasonEn = 'Strong synergy with party DoT stack & catalyst triggers';
      } else if (docId === 'sniper_pierce' || docId === 'vuln_executioner' || docId === 'assassin_shadow' || docId === 'cleave_vanguard') {
        score += 18;
        reasonZh = '强化直伤破甲与点杀效率，加速清场压缩回合数';
        reasonEn = 'Accelerates burst & armor pierce to shorten combat TTK';
      } else if (docId === 'haste_echo' || docId === 'aoe_cataclysm' || docId === 'blind_mirage') {
        score += 16;
        reasonZh = '强化出手节奏与群控/元素扩散覆盖率';
        reasonEn = 'Improves turn tempo and AoE/elemental coverage';
      }

      ranked.push({
        idx,
        doctrineId: docId,
        styleZh: st.zh || st.name || docId,
        styleEn: st.en || st.zh || docId,
        roleTag: badge ? badge.roleTag : docId,
        loopZh: mech ? mech.loopZh : '',
        tradeoffZh: mech ? mech.tradeoffZh : '',
        score,
        reasonZh,
        reasonEn,
        reasonText: isEn ? reasonEn : reasonZh
      });
    }

    ranked.sort((a, b) => b.score - a.score);
    const best = ranked[0];
    return {
      heroId,
      best,
      ranked,
      summaryZh: `🧭 推荐流派：【${best.styleZh}】(${best.roleTag}) — ${best.reasonZh}`,
      summaryEn: `🧭 Recommended Doctrine: [${best.styleEn}] — ${best.reasonEn}`,
      summaryText: isEn ? `🧭 Recommended Doctrine: [${best.styleEn}] — ${best.reasonEn}` : `🧭 推荐流派：【${best.styleZh}】(${best.roleTag}) — ${best.reasonZh}`
    };
  }

  function evaluateDoctrineEquipmentSynergy(hero, equipList, opts) {
    if (!hero || typeof hero !== 'object') return null;
    const isEn = !!(opts && opts.forceEn);
    const heroId = hero.id || hero.templateId || '';
    const doctrines = getHeroStage1List(heroId);
    const chosenIdx = (hero.evo && Number.isFinite(Number(hero.evo.stage1Choice))) ? Number(hero.evo.stage1Choice) : 0;
    const activeStyle = (doctrines && doctrines[chosenIdx]) || (doctrines && doctrines[0]) || null;
    const docId = (opts && opts.doctrineId) || (activeStyle && (activeStyle.doctrine || activeStyle.id)) || resolveKitDoctrine(hero);

    const WANT_MAP = {
      guardian_riposte: ['prot', 'maxHp', 'dodge', 'dmgPct'],
      thorns_bulwark: ['prot', 'maxHp', 'dodge'],
      medic_sanctuary: ['healPct', 'maxHp', 'spd', 'dodge'],
      tempo_commander: ['spd', 'acc', 'dodge', 'crit'],
      dot_catalyst: ['acc', 'spd', 'dmgPct', 'crit'],
      vamp_drain: ['dmgPct', 'maxHp', 'crit', 'acc'],
      grievous_reaper: ['dmgPct', 'crit', 'acc', 'spd'],
      sniper_pierce: ['crit', 'dmgPct', 'acc', 'spd'],
      vuln_executioner: ['crit', 'dmgPct', 'spd', 'acc'],
      assassin_shadow: ['crit', 'spd', 'dodge', 'dmgPct'],
      cleave_vanguard: ['dmgPct', 'maxHp', 'prot', 'crit'],
      haste_echo: ['spd', 'crit', 'acc', 'dmgPct'],
      aoe_cataclysm: ['dmgPct', 'crit', 'acc', 'spd'],
      blind_mirage: ['dodge', 'spd', 'acc'],
      control_disrupt: ['acc', 'spd', 'prot', 'maxHp']
    };
    const STAT_LABELS_ZH = {
      prot: '护甲', maxHp: '生命', dodge: '闪避', dmgPct: '伤害', crit: '暴击',
      acc: '命中', spd: '速度', healPct: '治疗'
    };
    const desired = (typeof docId === 'string' && Object.prototype.hasOwnProperty.call(WANT_MAP, docId)) ? WANT_MAP[docId] : ['dmgPct', 'crit', 'spd', 'maxHp'];
    const items = Array.isArray(equipList) ? equipList.filter(Boolean) : [];
    const totals = Object.create(null);
    let implicitCount = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const st = (it && it.stats && typeof it.stats === 'object') ? it.stats : {};
      const keys = Object.keys(st);
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        const v = Number(st[key]);
        if (Number.isFinite(v) && v > 0) totals[key] = (totals[key] || 0) + v;
      }
      if (it && (it.bossImplicit || it.implicitId || it.rarity === 'mythic')) implicitCount++;
    }

    const matched = [];
    const missing = [];
    for (let i = 0; i < desired.length; i++) {
      const statKey = desired[i];
      if ((totals[statKey] || 0) > 0) matched.push(statKey);
      else missing.push(statKey);
    }

    const matchRatio = desired.length ? (matched.length / desired.length) : 0;
    const score = Math.min(100, Math.round(matchRatio * 75 + Math.min(25, items.length * 5 + implicitCount * 5)));
    const grade = score >= 85 ? 'S' : score >= 68 ? 'A' : score >= 45 ? 'B' : 'C';
    const missZh = missing.slice(0, 2).map(k => (Object.prototype.hasOwnProperty.call(STAT_LABELS_ZH, k) ? STAT_LABELS_ZH[k] : k)).join('/');
    const missEn = missing.slice(0, 2).join('/');
    const styleNameZh = (activeStyle && (activeStyle.zh || activeStyle.name)) || docId;
    const styleNameEn = (activeStyle && (activeStyle.en || activeStyle.zh)) || docId;
    const summaryZh = missing.length
      ? `⚙️ 构筑契合 ${grade}(${score}分) · 流派「${styleNameZh}」建议补足：${missZh}`
      : `⚙️ 构筑契合 ${grade}(${score}分) · 流派「${styleNameZh}」核心词条全覆盖`;
    const summaryEn = missing.length
      ? `⚙️ Build Synergy ${grade} (${score}/100) · [${styleNameEn}] needs: ${missEn}`
      : `⚙️ Build Synergy ${grade} (${score}/100) · [${styleNameEn}] core affixes covered`;

    return {
      heroId,
      doctrineId: docId,
      score,
      grade,
      equippedCount: items.length,
      implicitCount,
      matchedStats: matched,
      missingStats: missing,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computePartyDoctrineSynergyMatrix(partyHeroes, opts) {
    const isEn = !!(opts && opts.forceEn);
    const list = Array.isArray(partyHeroes) ? partyHeroes.filter(h => h && typeof h === 'object') : [];
    if (!list.length) {
      return {
        partySize: 0,
        score: 0,
        grade: 'C',
        distinctDoctrines: 0,
        distinctElements: 0,
        hooksZh: [],
        hooksEn: [],
        tipsZh: ['请先编入至少 2 名英雄以评估流派联动'],
        tipsEn: ['Assign at least 2 heroes to evaluate doctrine synergy'],
        summaryZh: '🧬 小队流派联动：未编队',
        summaryEn: '🧬 Squad Doctrine Synergy: Empty Party',
        summaryText: isEn ? '🧬 Squad Doctrine Synergy: Empty Party' : '🧬 小队流派联动：未编队'
      };
    }

    const docSet = Object.create(null);
    const elemSet = Object.create(null);
    let hasSustain = false;
    let hasTankOrGuard = false;
    let hasBurstOrCrit = false;
    let hasReactionPrimer = false;

    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const doc = String(h.doctrineId || h.stage1Style || h.archetype || h.role || 'balanced').toLowerCase();
      docSet[doc] = (docSet[doc] || 0) + 1;
      if (/heal|sustain|support|holy|calm|spirit/.test(doc)) hasSustain = true;
      if (/guard|tank|riposte|bulwark|bastion|shield/.test(doc)) hasTankOrGuard = true;
      if (/crit|burst|assassin|execute|strike|direct/.test(doc)) hasBurstOrCrit = true;
      if (/elem|react|dot|bleed|blight|pyro|frost|shock|burn|void/.test(doc)) hasReactionPrimer = true;

      const skills = Array.isArray(h.skills) ? h.skills : [];
      for (let s = 0; s < skills.length; s++) {
        const sk = skills[s];
        if (!sk) continue;
        const ek = sk.elem || sk.element;
        if (ek && typeof ek === 'string') { elemSet[ek] = true; hasReactionPrimer = true; }
        if (sk.heal || sk.stressHeal || sk.hot || sk.sot) hasSustain = true;
        if (sk.guard || sk.riposte || sk.taunt) hasTankOrGuard = true;
      }
    }

    const distinctDoctrines = Object.keys(docSet).length;
    const distinctElements = Object.keys(elemSet).length;
    const hooksZh = [];
    const hooksEn = [];
    let score = 35;

    if (distinctElements >= 3) {
      score += 22;
      hooksZh.push('🌟 三重元素反应链路完备（' + distinctElements + ' 种元素）');
      hooksEn.push('🌟 Triple-element reaction chain ready (' + distinctElements + ' elements)');
    } else if (distinctElements === 2) {
      score += 12;
      hooksZh.push('⚡ 双重元素反应就绪');
      hooksEn.push('⚡ Dual-element reaction ready');
    }
    if (hasSustain) { score += 16; hooksZh.push('💚 具备治疗/减压续航'); hooksEn.push('💚 Sustain / stress relief online'); }
    if (hasTankOrGuard) { score += 14; hooksZh.push('🛡️ 具备前排守护/反击承伤'); hooksEn.push('🛡️ Frontline guard/riposte coverage'); }
    if (hasBurstOrCrit) { score += 8; hooksZh.push('⚔️ 具备高爆发收割点'); hooksEn.push('⚔️ High-burst finisher present'); }
    if (distinctDoctrines >= Math.min(3, list.length)) score += 5;

    score = Math.max(0, Math.min(100, score));
    const grade = score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 52 ? 'B' : 'C';

    const tipsZh = [];
    const tipsEn = [];
    if (!hasSustain) { tipsZh.push('建议补入 1 名带治疗或减压技能的辅助位'); tipsEn.push('Add 1 hero with HP/Stress sustain'); }
    if (!hasTankOrGuard) { tipsZh.push('前排缺乏护卫/反击，高层 Boss 压力较大'); tipsEn.push('Frontline lacks Guard/Riposte for Champion+ Bosses'); }
    if (distinctElements < 2) { tipsZh.push('队伍元素种类不足 2 种，难以触发元素反应'); tipsEn.push('Fewer than 2 elements; add a primer/detonator pair'); }

    const summaryZh = `🧬 小队流派联动 ${grade}（${score}分 · ${distinctDoctrines}流派 · ${distinctElements}元素）` + (hooksZh.length ? ` · ${hooksZh[0]}` : '');
    const summaryEn = `🧬 Squad Doctrine Synergy ${grade} (${score}/100 · ${distinctDoctrines} doctrines · ${distinctElements} elems)` + (hooksEn.length ? ` · ${hooksEn[0]}` : '');
    return {
      partySize: list.length,
      score,
      grade,
      distinctDoctrines,
      distinctElements,
      hasSustain,
      hasTankOrGuard,
      hasBurstOrCrit,
      hasReactionPrimer,
      hooksZh,
      hooksEn,
      tipsZh,
      tipsEn,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function getDoctrineBuildCard(heroId, s1Idx, s2Idx, opts) {
    const isEn = !!(opts && opts.forceEn);
    if (typeof heroId !== 'string' || !heroId || heroId === '__proto__' || heroId === 'constructor') {
      return { ok: false, heroId: '', title: '', coreLoop: '', summaryText: '' };
    }
    const idx1 = Number.isFinite(Number(s1Idx)) ? Math.max(0, Math.min(4, Math.floor(Number(s1Idx)))) : 0;
    const idx2 = (s2Idx != null && Number.isFinite(Number(s2Idx))) ? Math.max(0, Math.min(4, Math.floor(Number(s2Idx)))) : null;
    const spec = getStyleSpec(heroId, idx1, idx2);
    if (!spec) return { ok: false, heroId, title: '', coreLoop: '', summaryText: '' };
    const docId = spec.doctrineId || '';
    const mech = (DOCTRINE_MECHANICS && Object.prototype.hasOwnProperty.call(DOCTRINE_MECHANICS, docId)) ? DOCTRINE_MECHANICS[docId] : null;
    const title = isEn ? (spec.en || spec.zh || spec.tag || docId) : (spec.zh || spec.doctrineZh || spec.tag || docId);
    const coreLoop = isEn
      ? ((mech && (mech.en || mech.desc)) || spec.desc || 'Core doctrine combat loop')
      : ((mech && (mech.zh || mech.desc)) || spec.desc || '核心流派连招循环');
    const stageTag = idx2 != null ? (isEn ? 'Stage-2 Ultimate' : '二阶终极流派') : (isEn ? 'Stage-1 Doctrine' : '一阶流派');
    const summaryText = `📘 [${stageTag}] ${title} — ${coreLoop}`;
    return {
      ok: true,
      heroId,
      s1Idx: idx1,
      s2Idx: idx2,
      doctrineId: docId,
      title,
      coreLoop,
      stage: idx2 != null ? 2 : 1,
      summaryText
    };
  }


  // H14-10: Compute exact cast/gold/heirloom/guildLv deficits to unlock the hero's next Stage-1 or Stage-2 evolution
  function computeEvolutionUnlockRoadmap(hero, guildLv, resources, opts) {
    const isEn = !!(opts && opts.forceEn);
    const gLv = Math.max(1, Math.floor(Number(guildLv) || 1));
    const res = (resources && typeof resources === 'object') ? resources : {};
    const gold = Math.max(0, Number(res.gold || 0));
    const heirlooms = Math.max(0, Number(res.heirlooms || 0));
    if (!hero || typeof hero !== 'object') {
      return { ok: false, stage: 0, nextStage: 0, readyNow: false, closestBranch: null, deficits: null, summaryText: '' };
    }
    const stage = (hero.evoStage2Idx != null) ? 2 : ((hero.evoStage1Idx != null) ? 1 : 0);
    if (stage >= 2) {
      return {
        ok: true,
        stage: 2,
        nextStage: 0,
        readyNow: false,
        mastered: true,
        closestBranch: null,
        deficits: { casts: 0, gold: 0, heirlooms: 0, guildLv: 0 },
        summaryText: isEn ? '👑 Stage-2 Ultimate Mastered' : '👑 已达成二阶完全体终极流派'
      };
    }
    const nextStage = stage + 1;
    const costCfg = (nextStage === 1) ? STAGE1_COST : STAGE2_COST;
    const reqUses = (nextStage === 1) ? STAGE1_REQUIRED_USES : STAGE2_REQUIRED_USES;
    const reqGuildLv = Number((costCfg && costCfg.guildLv) || (nextStage === 1 ? 1 : 3));
    const reqGold = Number((costCfg && costCfg.gold) || 0);
    const reqHl = Number((costCfg && costCfg.heirlooms) || 0);

    const usesArr = Array.isArray(hero.skillUses) ? hero.skillUses : [0, 0, 0, 0, 0];
    let bestIdx = 0;
    let bestUses = -1;
    for (let i = 0; i < 5; i++) {
      const u = Math.max(0, Math.floor(Number(usesArr[i] || 0)));
      if (u > bestUses) { bestUses = u; bestIdx = i; }
    }
    const castsNeeded = Math.max(0, reqUses - bestUses);
    const goldNeeded = Math.max(0, reqGold - gold);
    const hlNeeded = Math.max(0, reqHl - heirlooms);
    const guildLvNeeded = Math.max(0, reqGuildLv - gLv);
    const readyNow = (castsNeeded === 0 && goldNeeded === 0 && hlNeeded === 0 && guildLvNeeded === 0);

    const spec = getStyleSpec(
      hero.id || hero.heroId || '',
      nextStage === 1 ? bestIdx : Number(hero.evoStage1Idx || 0),
      nextStage === 2 ? bestIdx : null
    );
    const branchName = spec ? (isEn ? (spec.en || spec.zh || spec.tag) : (spec.zh || spec.tag)) : ('#' + (bestIdx + 1));

    const gaps = [];
    if (guildLvNeeded > 0) gaps.push(isEn ? `Guild Lv.${reqGuildLv}` : `公会Lv.${reqGuildLv}`);
    if (castsNeeded > 0) gaps.push(isEn ? `${castsNeeded} casts` : `差${castsNeeded}次施放`);
    if (goldNeeded > 0) gaps.push(isEn ? `${goldNeeded}G` : `差${goldNeeded}🪙`);
    if (hlNeeded > 0) gaps.push(isEn ? `${hlNeeded} Heirlooms` : `差${hlNeeded}🏺`);

    const summaryText = readyNow
      ? (isEn
          ? `✨ Ready to unlock S${nextStage} [${branchName}]!`
          : `✨ 可立即解锁${nextStage === 1 ? '一阶' : '二阶'}【${branchName}】！`)
      : (isEn
          ? `📈 Next S${nextStage} [${branchName}] (${bestUses}/${reqUses}): need ${gaps.join(', ')}`
          : `📈 距${nextStage === 1 ? '一阶' : '二阶'}【${branchName}】(${bestUses}/${reqUses})：${gaps.join(' · ')}`);

    return {
      ok: true,
      stage,
      nextStage,
      readyNow,
      mastered: false,
      closestBranch: { skillIdx: bestIdx, name: branchName, uses: bestUses, reqUses },
      deficits: { casts: castsNeeded, gold: goldNeeded, heirlooms: hlNeeded, guildLv: guildLvNeeded },
      summaryText
    };
  }

  const api = {
    STAGE1_REQUIRED_USES,
    STAGE2_REQUIRED_USES,
    STAGE1_COST,
    STAGE2_COST,
    KIT_DOCTRINES,
    DOCTRINE_MECHANICS,
    STAGE2_KEYSTONES,
    HERO_STAGE1_STYLES,
    STAGE2_CATALYSTS,
    resolveKitDoctrine,
    ensureEvolutionFields,
    getHeroStage1List, resolveHeroStage1Doctrines, DOCTRINE_BADGES,
    getStyleSpec,
    transformHeroSkills,
    previewKitTransformation,
    resolveHeroKit,
    getAvailableEvolutions,
    recommendNextEvolutionTarget,
    recommendBestDoctrineForHero,
    evaluateDoctrineEquipmentSynergy,
    computePartyDoctrineSynergyMatrix,
    getDoctrineBuildCard,
    computeEvolutionUnlockRoadmap,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDSkillEvolution = api;
  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('sanctuary:refresh', function (ev) {
      try {
        var st = (ev && ev.state) || (global && global.DDState) || {};
        var hero = (ev && ev.hero) || (Array.isArray(st.roster) && st.roster[0]) || null;
        if (!hero) return;
        var bestDoc = recommendBestDoctrineForHero(hero, st);
        var syn = evaluateDoctrineEquipmentSynergy(hero, bestDoc && bestDoc.doctrineId);
        var roadmap = computeEvolutionUnlockRoadmap(hero, st);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ bestDoc: bestDoc, syn: syn, roadmap: roadmap });
      } catch (_e) {}
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
