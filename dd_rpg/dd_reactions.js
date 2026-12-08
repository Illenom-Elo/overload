// Extracted verbatim from Overload index.html — All 48 Elemental Reactions (24 Dual + 24 Triple)
(function(global){
  'use strict';
  const DD_ELEMENTS = {
    burn:   { id: 'burn',   zh: '灼烧', color: '#ff7b38', icon: '🔥' },
    shock:  { id: 'shock',  zh: '感电', color: '#5ce1e6', icon: '⚡' },
    freeze: { id: 'freeze', zh: '冻结', color: '#7dd3fc', icon: '❄️' },
    sunder: { id: 'sunder', zh: '破甲', color: '#ffd166', icon: '🛡️' },
    poison: { id: 'poison', zh: '剧毒', color: '#8be87a', icon: '☠️' },
    bleed:  { id: 'bleed',  zh: '流血', color: '#ff4d6d', icon: '🩸' },
    void:   { id: 'void',   zh: '虚空', color: '#c77dff', icon: '🌀' },
    curse:  { id: 'curse',  zh: '衰变', color: '#ff8ec6', icon: '👁️' }
  };
  const DD_REACTIONS = [
    // === 24 种双异常反应 ===
    { id: 'rx2_burn_shock',    name: '超载等离子爆', req: ['burn','shock'],    kind: 'blast',   mult: 2.30, rad: 240, color: '#ff9f1c', addSt: 'sunder', addN: 2, desc: '电火超载引爆240px等离子震波并叠破甲×2' },
    { id: 'rx2_burn_freeze',   name: '极温融化爆',   req: ['burn','freeze'],   kind: 'crit',    mult: 2.45, rad: 175, color: '#ff9666', addSt: 'burn',   addN: 2, desc: '冰火骤变2.45倍必定暴击重创并溅射灼烧×2' },
    { id: 'rx2_burn_sunder',   name: '熔甲穿刺',     req: ['burn','sunder'],   kind: 'sunder',  mult: 2.05, rad: 190, color: '#ffd166', addSt: 'sunder', addN: 3, desc: '高温熔穿重甲，叠破甲×3并无视正面护甲' },
    { id: 'rx2_burn_poison',   name: '毒气轰燃',     req: ['burn','poison'],   kind: 'blast',   mult: 2.45, rad: 250, color: '#8be87a', addSt: 'burn',   addN: 2, desc: '引爆250px剧毒化学烈焰核爆并扩散灼烧×2' },
    { id: 'rx2_burn_bleed',    name: '焦血沸腾',     req: ['burn','bleed'],    kind: 'blast',   mult: 2.25, rad: 215, color: '#ff9666', addSt: 'bleed',  addN: 2, desc: '沸腾血液引发猩红炎爆并扩散流血×2' },
    { id: 'rx2_burn_void',     name: '恒星坍缩',     req: ['burn','void'],     kind: 'pull',    mult: 2.35, rad: 250, color: '#ff9666', addSt: 'burn',   addN: 3, desc: '引力聚怪后引爆250px超新星火环并叠灼烧×3' },
    { id: 'rx2_burn_curse',    name: '诅咒冥火',     req: ['burn','curse'],    kind: 'blast',   mult: 2.55, rad: 235, color: '#ff8ec6', addSt: 'burn',   addN: 3, desc: '2.55倍冥火爆炸，抑制回血并叠灼烧×3' },
    { id: 'rx2_shock_freeze',  name: '极寒超导',     req: ['shock','freeze'],  kind: 'stun_ch', mult: 2.15, rad: 220, color: '#7dd3fc', addSt: 'sunder', addN: 3, desc: '5弹射超导冰雷链、定身0.9s并叠破甲×3' },
    { id: 'rx2_shock_sunder',  name: '电磁穿甲雷',   req: ['shock','sunder'],  kind: 'chain',   mult: 2.20, rad: 215, color: '#ffd166', addSt: 'sunder', addN: 2, desc: '6弹射穿甲链雷并扩散破甲×2' },
    { id: 'rx2_shock_bleed',   name: '猩红电刑',     req: ['shock','bleed'],   kind: 'crit',    mult: 2.35, rad: 155, color: '#ff4d6d', addSt: 'bleed',  addN: 2, desc: '血液导电必暴电刑处决，回复6%护盾并叠流血×2' },
    { id: 'rx2_shock_void',    name: '奇点磁暴',     req: ['shock','void'],    kind: 'pull',    mult: 2.25, rad: 245, color: '#7dd3fc', addSt: 'shock',  addN: 2, desc: '强力聚怪并触发6弹射奇点高压磁暴链雷' },
    { id: 'rx2_shock_curse',   name: '相位消弹雷',   req: ['shock','curse'],   kind: 'clear',   mult: 2.05, rad: 260, color: '#c77dff', addSt: 'shock',  addN: 2, desc: '清除260px敌方弹幕并释放衰变雷波' },
    { id: 'rx2_freeze_sunder', name: '脆裂碎甲',     req: ['freeze','sunder'], kind: 'shatter', mult: 2.25, rad: 200, color: '#9ef5ff', addSt: 'sunder', addN: 3, desc: '深寒定身1.2s并震碎重甲，叠破甲×3' },
    { id: 'rx2_freeze_poison', name: '冻瘴瘟疫',     req: ['freeze','poison'], kind: 'cloud',   mult: 1.95, rad: 245, color: '#5ce1e6', addSt: 'poison', addN: 3, desc: '爆发245px极寒毒雾环，广域减速并叠剧毒×3' },
    { id: 'rx2_freeze_bleed',  name: '血晶穿刺',     req: ['freeze','bleed'],  kind: 'crit',    mult: 2.30, rad: 165, color: '#7ce8ff', addSt: 'bleed',  addN: 2, desc: '凝固血液化作冰刺必暴穿刺，定身0.8s' },
    { id: 'rx2_freeze_void',   name: '绝对零域',     req: ['freeze','void'],   kind: 'shatter', mult: 2.35, rad: 235, color: '#9ef5ff', addSt: 'freeze', addN: 3, desc: '空间冻结定身1.3s并引发235px空间碎裂' },
    { id: 'rx2_sunder_bleed',  name: '断骨重创',     req: ['sunder','bleed'],  kind: 'crit',    mult: 2.40, rad: 160, color: '#ffd166', addSt: 'bleed',  addN: 3, desc: '直击破甲弱点触发必暴重创并扩散流血×3' },
    { id: 'rx2_sunder_void',   name: '重力崩甲',     req: ['sunder','void'],   kind: 'pull',    mult: 2.20, rad: 225, color: '#c495ff', addSt: 'sunder', addN: 3, desc: '引力碾碎护甲，聚怪并施加破甲×3' },
    { id: 'rx2_poison_bleed',  name: '剧毒坏疽',     req: ['poison','bleed'],  kind: 'corrupt', mult: 2.15, rad: 215, color: '#80ed99', addSt: 'poison', addN: 3, desc: '毒素沿伤口深入脏腑，广域扩散剧毒×3' },
    { id: 'rx2_poison_void',   name: '深渊毒巢',     req: ['poison','void'],   kind: 'pull',    mult: 2.10, rad: 240, color: '#8be87a', addSt: 'poison', addN: 3, desc: '聚怪至毒巢中心引爆深渊剧毒×3' },
    { id: 'rx2_poison_curse',  name: '瘟疫蚀魂',     req: ['poison','curse'],  kind: 'corrupt', mult: 2.25, rad: 225, color: '#8be87a', addSt: 'curse',  addN: 3, desc: '剧毒衰变为灵魂侵蚀瘟疫，广域叠衰变×3' },
    { id: 'rx2_bleed_void',    name: '暗血虹吸',     req: ['bleed','void'],    kind: 'vamp',    mult: 2.20, rad: 210, color: '#ff8ec6', addSt: 'bleed',  addN: 2, desc: '虚空抽取血液爆发血环，回复5%生命与7%护盾' },
    { id: 'rx2_bleed_curse',   name: '鲜血献祭',     req: ['bleed','curse'],   kind: 'vamp',    mult: 2.45, rad: 215, color: '#ff8ec6', addSt: 'bleed',  addN: 3, desc: '血魔法献祭高伤血爆，回复6%生命与7%护盾' },
    { id: 'rx2_void_curse',    name: '终焉坍缩',     req: ['void','curse'],    kind: 'pull',    mult: 2.70, rad: 260, color: '#ff6b98', addSt: 'sunder', addN: 3, desc: '强力聚怪并引爆2.7倍坍缩，叠破甲×3' },
    // === 24 种三异常终极三角反应（每流派3组） ===
    { id: 'rx3_superconduct_shatter', name: '绝对超导崩甲', req: ['freeze','shock','sunder'], kind: 'stun_ch', mult: 3.35, rad: 265, color: '#7dd3fc', addSt: 'sunder', addN: 3, desc: '[三异常·冰雷] 7弹射超导链雷+1.2s深寒定身+破甲×3' },
    { id: 'rx3_cryo_singularity_arc', name: '零度奇点雷暴', req: ['freeze','shock','void'],   kind: 'pull',    mult: 3.45, rad: 280, color: '#7ce8ff', addSt: 'freeze', addN: 3, desc: '[三异常·冰雷] 引力聚怪冻结并释放7弹射零度雷暴' },
    { id: 'rx3_storm_entropy',        name: '极寒熵增雷狱', req: ['freeze','shock','curse'],  kind: 'shatter', mult: 3.40, rad: 275, color: '#4deeea', addSt: 'curse',  addN: 2, desc: '[三异常·冰雷] 冻结雷狱爆发275px碎冰真伤并叠衰变×2' },
    { id: 'rx3_supernova_collapse',   name: '寂灭超新星',   req: ['void','curse','burn'],     kind: 'pull',    mult: 3.75, rad: 295, color: '#ff8ec6', addSt: 'burn',   addN: 3, desc: '[三异常·虚空] 终极聚怪引爆295px超新星冥火核爆' },
    { id: 'rx3_phase_annihilation',   name: '相位寂灭清屏', req: ['void','curse','shock'],    kind: 'clear',   mult: 3.50, rad: 330, color: '#c77dff', addSt: 'void',   addN: 3, desc: '[三异常·虚空] 清空330px内一切敌弹并释放虚空磁暴' },
    { id: 'rx3_zero_dimension',       name: '零维终焉冻结', req: ['void','curse','freeze'],   kind: 'shatter', mult: 3.60, rad: 285, color: '#9ef5ff', addSt: 'curse',  addN: 3, desc: '[三异常·虚空] 空间定身1.5s并引爆零维碎冰坍缩' },
    { id: 'rx3_plague_sacrifice',     name: '猩红瘟疫大祭', req: ['poison','bleed','curse'],  kind: 'vamp',    mult: 3.55, rad: 275, color: '#8be87a', addSt: 'poison', addN: 3, desc: '[三异常·毒血] 瘟疫血祭核爆，回8%生命护盾并叠剧毒×3' },
    { id: 'rx3_abyssal_necrosis',     name: '深渊腐血吞噬', req: ['poison','bleed','void'],   kind: 'pull',    mult: 3.45, rad: 270, color: '#80ed99', addSt: 'poison', addN: 3, desc: '[三异常·毒血] 聚怪引发深渊坏疽吞噬，叠剧毒×3' },
    { id: 'rx3_blight_hellfire',      name: '凋零冥火毒爆', req: ['poison','burn','curse'],   kind: 'blast',   mult: 3.65, rad: 285, color: '#8be87a', addSt: 'curse',  addN: 3, desc: '[三异常·毒血] 毒火衰变三连殉爆并扩散衰变×3' },
    { id: 'rx3_plasma_overload',      name: '等离子穿甲核爆',req: ['burn','shock','sunder'],  kind: 'blast',   mult: 3.50, rad: 280, color: '#ff9666', addSt: 'sunder', addN: 3, desc: '[三异常·烈焰] 280px超载等离子核爆击穿重甲' },
    { id: 'rx3_tri_element_nova',     name: '三相元素超新星',req: ['burn','freeze','shock'],  kind: 'blast',   mult: 3.60, rad: 290, color: '#ff9f1c', addSt: 'burn',   addN: 3, desc: '[三异常·烈焰] 冰火雷三相共鸣引爆290px全元素新星' },
    { id: 'rx3_toxic_starfall',       name: '剧毒恒星轰燃', req: ['burn','poison','void'],    kind: 'pull',    mult: 3.55, rad: 285, color: '#ff9666', addSt: 'burn',   addN: 3, desc: '[三异常·烈焰] 聚怪降下剧毒恒星轰燃并叠灼烧×3' },
    { id: 'rx3_blood_hellfire',       name: '业火血祭狂爆', req: ['bleed','burn','curse'],    kind: 'vamp',    mult: 3.70, rad: 265, color: '#ff6b98', addSt: 'bleed',  addN: 3, desc: '[三异常·爆血] 燃烧猩红之血3.7倍血爆，回8%生命护盾' },
    { id: 'rx3_execution_ritual',     name: '断骨献祭处决', req: ['bleed','sunder','curse'],  kind: 'crit',    mult: 3.85, rad: 210, color: '#ff6b98', addSt: 'bleed',  addN: 3, desc: '[三异常·爆血] 必暴断骨血祭处决并扩散流血×3' },
    { id: 'rx3_crimson_singularity',  name: '猩红磁暴血涡', req: ['bleed','shock','void'],    kind: 'pull',    mult: 3.45, rad: 270, color: '#ff4d6d', addSt: 'bleed',  addN: 3, desc: '[三异常·爆血] 聚怪血涡引爆电刑吸血震荡，回7%护盾' },
    { id: 'rx3_orbital_meltdown',     name: '轨道熔甲坍缩', req: ['sunder','void','burn'],    kind: 'sunder',  mult: 3.65, rad: 275, color: '#ffd166', addSt: 'sunder', addN: 4, desc: '[三异常·重炮] 熔解重甲引发引力穿刺核爆，叠破甲×4' },
    { id: 'rx3_dimensional_shatter',  name: '维度碎甲穿刺', req: ['sunder','freeze','void'],  kind: 'crit',    mult: 3.70, rad: 220, color: '#c495ff', addSt: 'sunder', addN: 3, desc: '[三异常·重炮] 维度定身并触发必暴无视正面重甲穿刺' },
    { id: 'rx3_emp_armor_break',      name: '电磁衰变破防', req: ['sunder','shock','curse'],  kind: 'chain',   mult: 3.40, rad: 255, color: '#ffe66d', addSt: 'sunder', addN: 3, desc: '[三异常·重炮] 7弹射破防电磁链雷彻底压制护盾' },
    { id: 'rx3_thorns_counter',       name: '荆棘电刑反震', req: ['sunder','bleed','shock'],  kind: 'push',    mult: 3.30, rad: 260, color: '#6ef3c5', addSt: 'bleed',  addN: 3, desc: '[三异常·反伤] 强力击退周围敌群并引爆荆棘电刑反震' },
    { id: 'rx3_frost_spike_revenge',  name: '寒刺血晶反冲', req: ['freeze','bleed','sunder'], kind: 'shatter', mult: 3.35, rad: 245, color: '#7ce8ff', addSt: 'sunder', addN: 3, desc: '[三异常·反伤] 冻结击退并爆裂血晶冰刺反冲' },
    { id: 'rx3_aegis_null_field',     name: '圣盾虚空清弹域',req: ['void','sunder','curse'],  kind: 'clear',   mult: 3.45, rad: 310, color: '#7bf2e3', addSt: 'sunder', addN: 3, desc: '[三异常·反伤] 清空310px敌弹并回复10%最大护盾' },
    { id: 'rx3_overcrit_barrage',     name: '炽血雷暴连斩', req: ['burn','bleed','shock'],    kind: 'crit',    mult: 3.60, rad: 225, color: '#ff7ab6', addSt: 'bleed',  addN: 2, desc: '[三异常·极速] 必暴连斩爆发并触发5弹射追击链雷' },
    { id: 'rx3_thermal_shatter',      name: '热震碎甲暴击', req: ['burn','freeze','sunder'],  kind: 'crit',    mult: 3.65, rad: 230, color: '#ff9f1c', addSt: 'sunder', addN: 3, desc: '[三异常·极速] 温差热震必定暴击击穿重甲' },
    { id: 'rx3_cryo_acid_chain',      name: '冰酸高压链爆', req: ['poison','shock','freeze'], kind: 'chain',   mult: 3.35, rad: 260, color: '#5ce1e6', addSt: 'poison', addN: 3, desc: '[三异常·极速] 6弹射冰酸高压链雷扩散减速与剧毒' }
  ];
  const DD_RX_BY_KEY = Object.create(null);
  for (let k = 0; k < DD_REACTIONS.length; k++) {
    const rx = DD_REACTIONS[k];
    const key = rx.req.slice().sort().join('+');
    DD_RX_BY_KEY[key] = rx;
  }
  const api = { DD_ELEMENTS, DD_REACTIONS, DD_RX_BY_KEY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) Object.assign(global, api);
})(typeof window !== 'undefined' ? window : globalThis);
