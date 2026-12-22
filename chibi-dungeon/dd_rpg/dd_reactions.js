// Overload Chibi-Dungeon — Strict Attachment-Order 48 Elemental Reactions (8 Anchors x [3 Dual + 3 Triple])
// 3-Regular Directed Dual Graph (out=3, in=3 for all 8 elements), all 24 triples bridgeable.
(function (global) {
  'use strict';

  const DD_ELEMENTS = {
    burn:   { id: 'burn',   zh: '灼烧', en: 'Burn',   color: '#ff7b38', icon: '🔥', kind: 'dot',    stackDesc: '持续火焰伤害' },
    shock:  { id: 'shock',  zh: '感电', en: 'Shock',  color: '#5ce1e6', icon: '⚡', kind: 'nondot', stackDesc: '每层基准：闪避-8 / 受暴击+6%（递减叠加）' },
    freeze: { id: 'freeze', zh: '冻结', en: 'Freeze', color: '#7dd3fc', icon: '❄️', kind: 'nondot', stackDesc: '每层基准：速度-2（≥6层触发眩晕判定并消耗2层）' },
    sunder: { id: 'sunder', zh: '破甲', en: 'Sunder', color: '#ffd166', icon: '🛡️', kind: 'nondot', stackDesc: '每层基准：护甲-10%（递减叠加）' },
    poison: { id: 'poison', zh: '剧毒', en: 'Poison', color: '#8be87a', icon: '☠️', kind: 'dot',    stackDesc: '持续毒素伤害' },
    bleed:  { id: 'bleed',  zh: '流血', en: 'Bleed',  color: '#ff4d6d', icon: '🩸', kind: 'dot',    stackDesc: '持续流血伤害' },
    void:   { id: 'void',   zh: '虚空', en: 'Void',   color: '#c77dff', icon: '🌀', kind: 'nondot', stackDesc: '每层基准：全抗性-10%（递减叠加）' },
    curse:  { id: 'curse',  zh: '衰变', en: 'Curse',  color: '#ff8ec6', icon: '👁️', kind: 'nondot', stackDesc: '每层基准：伤害-8% / 受疗-16%（递减叠加）' }
  };

  const DD_REACTIONS = [
    // ==================== 1. burn 先手 (3 Dual + 3 Triple) ====================
    { id: 'rx2_burn_freeze',   anchor: 'burn', triggers: ['freeze'],            req: ['burn','freeze'],            name: '极温融爆',     kind: 'crit',    mult: 2.45, rad: 175, color: '#ff9666', addSt: 'burn',   addN: 2, tactical: 'executeLowHp', desc: '必暴重创+残血斩杀，叠灼烧×2', en: 'Thermal Melt', descEn: 'Guaranteed Crit + low-HP execute, applies Burn ×2' },
    { id: 'rx2_burn_shock',    anchor: 'burn', triggers: ['shock'],             req: ['burn','shock'],             name: '超载电爆',   kind: 'blast',   mult: 2.30, rad: 240, color: '#ff9f1c', addSt: 'sunder', addN: 2, tactical: 'shieldBreak', desc: '邻格震波+破护盾，叠破甲×2', en: 'Overload Blast', descEn: 'Adjacent shockwave + shield break, applies Sunder ×2' },
    { id: 'rx2_burn_poison',   anchor: 'burn', triggers: ['poison'],            req: ['burn','poison'],            name: '毒气轰燃',       kind: 'blast',   mult: 2.45, rad: 250, color: '#8be87a', addSt: 'burn',   addN: 2, tactical: 'executeLowHp', desc: '邻格烈焰+残血斩杀，叠灼烧×2', en: 'Toxic Flashover', descEn: 'Adjacent inferno + low-HP execute, applies Burn ×2' },
    { id: 'rx3_plasma_overload',  anchor: 'burn', triggers: ['sunder','shock'], req: ['burn','sunder','shock'],    name: '等离子爆', kind: 'blast',   mult: 3.50, rad: 280, color: '#ff9666', addSt: 'sunder', addN: 3, tactical: 'shieldBreak', desc: '三元核爆+破盾，叠破甲×3', en: 'Plasma Detonation', descEn: 'Tri-element nuke + heavy shield break, applies Sunder ×3' },
    { id: 'rx3_toxic_starfall',   anchor: 'burn', triggers: ['void','poison'],  req: ['burn','void','poison'],     name: '毒星轰燃',   kind: 'pull',    mult: 3.4, rad: 285, color: '#ff9666', addSt: 'burn',   addN: 3, tactical: 'forcedSwap', desc: '拉拽易位+星火轰燃，叠灼烧×3', en: 'Venom Starfall', descEn: 'Pulls & repositions + starfire blast, applies Burn ×3' },
    { id: 'rx3_blood_hellfire',   anchor: 'burn', triggers: ['curse','bleed'],  req: ['burn','curse','bleed'],     name: '业火血爆',   kind: 'vamp',    mult: 3.70, rad: 265, color: '#ff6b98', addSt: 'bleed',  addN: 3, tactical: 'partyStressHeal', desc: '血爆回血8%+减压，叠流血×3', en: 'Hellfire Hemorrhage', descEn: 'Blood blast heals 8% HP & relieves Stress, applies Bleed ×3' },

    // ==================== 2. shock 先手 (3 Dual + 3 Triple) ====================
    { id: 'rx2_shock_freeze',  anchor: 'shock', triggers: ['freeze'],           req: ['shock','freeze'],           name: '极寒超导',       kind: 'stun_ch', mult: 2.15, rad: 220, color: '#7dd3fc', addSt: 'sunder', addN: 3, tactical: 'spdSlow', desc: '冰雷链+减速2回合，叠破甲×3', en: 'Cryo Superconduct', descEn: 'Frost-lightning chain + 2T Slow, applies Sunder ×3' },
    { id: 'rx2_shock_sunder',  anchor: 'shock', triggers: ['sunder'],           req: ['shock','sunder'],           name: '电磁穿甲',     kind: 'chain',   mult: 2.20, rad: 215, color: '#ffd166', addSt: 'sunder', addN: 2, tactical: 'shieldBreak', desc: '弹射链雷+破护盾，叠破甲×2', en: 'Railgun Pierce', descEn: 'Ricochet chain lightning + shield break, applies Sunder ×2' },
    { id: 'rx2_shock_bleed',   anchor: 'shock', triggers: ['bleed'],            req: ['shock','bleed'],            name: '猩红电刑',       kind: 'crit',    mult: 2.35, rad: 155, color: '#ff4d6d', addSt: 'bleed',  addN: 2, tactical: 'executeLowHp', desc: '必暴电刑+残血斩杀，叠流血×2', en: 'Crimson Electrocute', descEn: 'Guaranteed Crit shock + low-HP execute, applies Bleed ×2' },
    { id: 'rx3_tri_element_nova', anchor: 'shock', triggers: ['burn','freeze'], req: ['shock','burn','freeze'],    name: '三相新星', kind: 'blast',   mult: 3.60, rad: 290, color: '#ff9f1c', addSt: 'burn',   addN: 3, tactical: 'partyStressHeal', desc: '三元新星+团队减压，叠灼烧×3', en: 'Tri-Phase Nova', descEn: 'Tri-element nova + party Stress relief, applies Burn ×3' },
    { id: 'rx3_crimson_singularity', anchor: 'shock', triggers: ['void','bleed'], req: ['shock','void','bleed'],   name: '猩红磁涡',   kind: 'pull',    mult: 3.3, rad: 270, color: '#ff4d6d', addSt: 'bleed',  addN: 3, tactical: 'forcedSwap', desc: '磁涡拉拽易位+震荡，叠流血×3', en: 'Crimson Vortex', descEn: 'Magnetic pull & reposition + shockwave, applies Bleed ×3' },
    { id: 'rx3_emp_armor_break',  anchor: 'shock', triggers: ['curse','sunder'], req: ['shock','curse','sunder'],  name: '电磁破防',   kind: 'chain',   mult: 3.40, rad: 255, color: '#ffe66d', addSt: 'sunder', addN: 3, tactical: 'purgeBuff', desc: '弹射链雷+清敌增益，叠破甲×3', en: 'EMP Armor Shatter', descEn: 'Ricochet chain lightning + dispels enemy buffs, applies Sunder ×3' },

    // ==================== 3. freeze 先手 (3 Dual + 3 Triple) ====================
    { id: 'rx2_freeze_sunder', anchor: 'freeze', triggers: ['sunder'],          req: ['freeze','sunder'],          name: '脆裂碎甲',       kind: 'shatter', mult: 2.25, rad: 200, color: '#9ef5ff', addSt: 'sunder', addN: 3, tactical: 'shieldBreak', desc: '深寒碎冰+破护盾，叠破甲×3', en: 'Brittle Shatter', descEn: 'Deep-freeze ice shatter + shield break, applies Sunder ×3' },
    { id: 'rx2_freeze_poison', anchor: 'freeze', triggers: ['poison'],          req: ['freeze','poison'],          name: '冻瘴瘟疫',       kind: 'cloud',   mult: 1.95, rad: 245, color: '#5ce1e6', addSt: 'poison', addN: 3, tactical: 'spdSlow', desc: '极寒毒雾+减速2回合，叠剧毒×3', en: 'Frostbite Miasma', descEn: 'Frigid toxic mist + 2T Slow, applies Poison ×3' },
    { id: 'rx2_freeze_void',   anchor: 'freeze', triggers: ['void'],            req: ['freeze','void'],            name: '绝对零域',       kind: 'shatter', mult: 2.35, rad: 235, color: '#9ef5ff', addSt: 'freeze', addN: 3, tactical: 'spdSlow', desc: '空间碎冰+减速2回合，叠冻结×3', en: 'Absolute Zero Field', descEn: 'Spatial ice shatter + 2T Slow, applies Freeze ×3' },
    { id: 'rx3_thermal_shatter',  anchor: 'freeze', triggers: ['burn','sunder'], req: ['freeze','burn','sunder'],  name: '热震碎甲',   kind: 'crit',    mult: 3.65, rad: 230, color: '#ff9f1c', addSt: 'sunder', addN: 3, tactical: 'shieldBreak', desc: '必暴热震+破盾，叠破甲×3', en: 'Thermal Shockwave', descEn: 'Guaranteed Crit thermal shock + heavy shield break, applies Sunder ×3' },
    { id: 'rx3_cryo_singularity_arc', anchor: 'freeze', triggers: ['shock','void'], req: ['freeze','shock','void'], name: '零度雷暴',  kind: 'pull',    mult: 3.3, rad: 280, color: '#7ce8ff', addSt: 'freeze', addN: 3, tactical: 'forcedSwap', desc: '引力易位+零度链雷，叠冻结×3', en: 'Subzero Tempest', descEn: 'Gravity reposition + subzero chain lightning, applies Freeze ×3' },
    { id: 'rx3_storm_entropy',    anchor: 'freeze', triggers: ['curse','shock'], req: ['freeze','curse','shock'],  name: '熵增雷狱',   kind: 'shatter', mult: 3.40, rad: 275, color: '#4deeea', addSt: 'curse',  addN: 2, tactical: 'spdSlow', desc: '碎冰雷狱+减速2回合，叠衰变×2', en: 'Entropy Storm Prison', descEn: 'Shattering thunder jail + 2T Slow, applies Curse ×2' },

    // ==================== 4. sunder 先手 (3 Dual + 3 Triple) ====================
    { id: 'rx2_sunder_burn',   anchor: 'sunder', triggers: ['burn'],            req: ['sunder','burn'],            name: '熔甲穿刺',       kind: 'sunder',  mult: 2.05, rad: 190, color: '#ffd166', addSt: 'sunder', addN: 3, tactical: 'shieldBreak', desc: '高温熔甲+破护盾，叠破甲×3', en: 'Molten Pierce', descEn: 'Superheated armor melt + shield break, applies Sunder ×3' },
    { id: 'rx2_sunder_bleed',  anchor: 'sunder', triggers: ['bleed'],           req: ['sunder','bleed'],           name: '断骨重创',       kind: 'crit',    mult: 2.40, rad: 160, color: '#ffd166', addSt: 'bleed',  addN: 3, tactical: 'executeLowHp', desc: '必暴直击+残血斩杀，叠流血×3', en: 'Bonebreaker Strike', descEn: 'Guaranteed Crit direct hit + low-HP execute, applies Bleed ×3' },
    { id: 'rx2_sunder_void',   anchor: 'sunder', triggers: ['void'],            req: ['sunder','void'],            name: '重力崩甲',       kind: 'pull',    mult: 2.05, rad: 225, color: '#c495ff', addSt: 'sunder', addN: 3, tactical: 'forcedSwap', desc: '引力易位+碾碎护甲，叠破甲×3', en: 'Gravity Crush', descEn: 'Gravity reposition + crushes armor, applies Sunder ×3' },
    { id: 'rx3_superconduct_shatter', anchor: 'sunder', triggers: ['freeze','shock'], req: ['sunder','freeze','shock'], name: '超导崩甲', kind: 'stun_ch', mult: 3.35, rad: 265, color: '#7dd3fc', addSt: 'sunder', addN: 3, tactical: 'spdSlow', desc: '超导定身+减速2回合，叠破甲×3', en: 'Superconduct Crush', descEn: 'Superconduct lock + 2T Slow, applies Sunder ×3' },
    { id: 'rx3_dimensional_shatter',  anchor: 'sunder', triggers: ['freeze','void'],  req: ['sunder','freeze','void'],  name: '维度碎甲', kind: 'crit',    mult: 3.70, rad: 220, color: '#c495ff', addSt: 'sunder', addN: 3, tactical: 'shieldBreak', desc: '必暴穿刺+破盾，叠破甲×3', en: 'Dimensional Fracture', descEn: 'Guaranteed Crit pierce + heavy shield break, applies Sunder ×3' },
    { id: 'rx3_thorns_counter',       anchor: 'sunder', triggers: ['shock','bleed'],  req: ['sunder','shock','bleed'],  name: '荆棘反震', kind: 'push',    mult: 3.15, rad: 260, color: '#6ef3c5', addSt: 'bleed',  addN: 3, tactical: 'forcedSwap', desc: '击退易位+电刑，叠流血×3', en: 'Thornback Surge', descEn: 'Heavy knockback reposition + electrocution, applies Bleed ×3' },

    // ==================== 5. poison 先手 (3 Dual + 3 Triple) ====================
    { id: 'rx2_poison_bleed',  anchor: 'poison', triggers: ['bleed'],           req: ['poison','bleed'],           name: '剧毒坏疽',       kind: 'corrupt', mult: 2.15, rad: 215, color: '#80ed99', addSt: 'poison', addN: 3, tactical: 'executeLowHp', desc: '毒蚀伤口+残血斩杀，叠剧毒×3', en: 'Septic Gangrene', descEn: 'Venomous wound rot + low-HP execute, applies Poison ×3' },
    { id: 'rx2_poison_void',   anchor: 'poison', triggers: ['void'],            req: ['poison','void'],            name: '深渊毒巢',       kind: 'pull',    mult: 1.95, rad: 240, color: '#8be87a', addSt: 'poison', addN: 3, tactical: 'forcedSwap', desc: '引力拉拽易位+毒爆，叠剧毒×3', en: 'Abyssal Venom Nest', descEn: 'Gravity pull & reposition + toxic burst, applies Poison ×3' },
    { id: 'rx2_poison_curse',  anchor: 'poison', triggers: ['curse'],           req: ['poison','curse'],           name: '瘟疫蚀魂',       kind: 'corrupt', mult: 2.25, rad: 225, color: '#8be87a', addSt: 'curse',  addN: 3, tactical: 'purgeBuff', desc: '蚀魂瘟疫+清敌增益，叠衰变×3', en: 'Soulrot Plague', descEn: 'Soul-eating plague + dispels enemy buffs, applies Curse ×3' },
    { id: 'rx3_blight_hellfire',  anchor: 'poison', triggers: ['burn','curse'],   req: ['poison','burn','curse'],   name: '凋零毒爆',   kind: 'blast',   mult: 3.65, rad: 285, color: '#8be87a', addSt: 'curse',  addN: 3, tactical: 'executeLowHp', desc: '三连殉爆+残血斩杀，叠衰变×3', en: 'Blight Chain-Blast', descEn: 'Triple chain detonation + low-HP execute, applies Curse ×3' },
    { id: 'rx3_cryo_acid_chain',  anchor: 'poison', triggers: ['shock','freeze'], req: ['poison','shock','freeze'], name: '冰酸链爆',   kind: 'chain',   mult: 3.35, rad: 260, color: '#5ce1e6', addSt: 'poison', addN: 3, tactical: 'spdSlow', desc: '弹射酸雷+减速2回合，叠剧毒×3', en: 'Cryo-Acid Arc', descEn: 'Ricochet acid-lightning + 2T Slow, applies Poison ×3' },
    { id: 'rx3_corrosive_fracture', anchor: 'poison', triggers: ['sunder','bleed'], req: ['poison','sunder','bleed'], name: '腐骨崩裂', kind: 'corrupt', mult: 3.45, rad: 255, color: '#80ed99', addSt: 'poison', addN: 3, tactical: 'shieldBreak', desc: '腐骨毒蚀+破护盾，叠剧毒×3', en: 'Corrosive Fracture', descEn: 'Bone-melting venom + shield break, applies Poison ×3' },

    // ==================== 6. bleed 先手 (3 Dual + 3 Triple) ====================
    { id: 'rx2_bleed_burn',    anchor: 'bleed', triggers: ['burn'],             req: ['bleed','burn'],             name: '焦血沸腾',       kind: 'blast',   mult: 2.25, rad: 215, color: '#ff9666', addSt: 'bleed',  addN: 2, tactical: 'executeLowHp', desc: '沸血炎爆+残血斩杀，叠流血×2', en: 'Boiling Blood', descEn: 'Scalding blood eruption + low-HP execute, applies Bleed ×2' },
    { id: 'rx2_bleed_freeze',  anchor: 'bleed', triggers: ['freeze'],           req: ['bleed','freeze'],           name: '血晶穿刺',       kind: 'crit',    mult: 2.30, rad: 165, color: '#7ce8ff', addSt: 'bleed',  addN: 2, tactical: 'spdSlow', desc: '必暴冰刺+减速2回合，叠流血×2', en: 'Bloodcrystal Spike', descEn: 'Guaranteed Crit ice spike + 2T Slow, applies Bleed ×2' },
    { id: 'rx2_bleed_curse',   anchor: 'bleed', triggers: ['curse'],            req: ['bleed','curse'],            name: '鲜血献祭',       kind: 'vamp',    mult: 2.45, rad: 215, color: '#ff8ec6', addSt: 'bleed',  addN: 3, tactical: 'partyStressHeal', desc: '血爆回血8%+减压，叠流血×3', en: 'Sanguine Offering', descEn: 'Blood blast heals 8% HP & relieves Stress, applies Bleed ×3' },
    { id: 'rx3_execution_ritual', anchor: 'bleed', triggers: ['sunder','curse'], req: ['bleed','sunder','curse'],  name: '断骨处决',   kind: 'crit',    mult: 3.85, rad: 210, color: '#ff6b98', addSt: 'bleed',  addN: 3, tactical: 'executeLowHp', desc: '必暴血祭+残血斩杀，叠流血×3', en: 'Execution Ritual', descEn: 'Guaranteed Crit blood rite + low-HP execute, applies Bleed ×3' },
    { id: 'rx3_overcrit_barrage', anchor: 'bleed', triggers: ['shock','burn'],   req: ['bleed','shock','burn'],    name: '炽血连斩',   kind: 'crit',    mult: 3.60, rad: 225, color: '#ff7ab6', addSt: 'bleed',  addN: 2, tactical: 'executeLowHp', desc: '必暴连斩+残血斩杀，叠流血×2', en: 'Crimson Flurry', descEn: 'Guaranteed Crit flurry + low-HP execute, applies Bleed ×2' },
    { id: 'rx3_abyssal_necrosis', anchor: 'bleed', triggers: ['poison','void'],  req: ['bleed','poison','void'],   name: '深渊腐血',   kind: 'pull',    mult: 3.3, rad: 270, color: '#80ed99', addSt: 'poison', addN: 3, tactical: 'forcedSwap', desc: '拉拽易位+坏疽吞噬，叠剧毒×3', en: 'Abyssal Necrosis', descEn: 'Pulls & repositions + necrotic devour, applies Poison ×3' },

    // ==================== 7. void 先手 (3 Dual + 3 Triple) ====================
    { id: 'rx2_void_burn',     anchor: 'void', triggers: ['burn'],              req: ['void','burn'],              name: '恒星坍缩',       kind: 'pull',    mult: 2.2, rad: 250, color: '#ff9666', addSt: 'burn',   addN: 3, tactical: 'forcedSwap', desc: '引力易位+星环火爆，叠灼烧×3', en: 'Stellar Collapse', descEn: 'Gravity reposition + solar flare blast, applies Burn ×3' },
    { id: 'rx2_void_shock',    anchor: 'void', triggers: ['shock'],             req: ['void','shock'],             name: '奇点磁暴',       kind: 'pull',    mult: 2.1, rad: 245, color: '#7dd3fc', addSt: 'shock',  addN: 2, tactical: 'forcedSwap', desc: '引力易位+高压链雷，叠感电×2', en: 'Singularity Magstorm', descEn: 'Gravity reposition + high-voltage chain, applies Shock ×2' },
    { id: 'rx2_void_curse',    anchor: 'void', triggers: ['curse'],             req: ['void','curse'],             name: '终焉坍缩',       kind: 'pull',    mult: 2.70, rad: 260, color: '#ff6b98', addSt: 'sunder', addN: 3, tactical: 'purgeBuff', desc: '坍缩重创+清敌增益，叠破甲×3', en: 'Oblivion Collapse', descEn: 'Gravitational crush + dispels enemy buffs, applies Sunder ×3' },
    { id: 'rx3_orbital_meltdown', anchor: 'void', triggers: ['sunder','burn'],   req: ['void','sunder','burn'],    name: '轨道熔甲',   kind: 'sunder',  mult: 3.65, rad: 275, color: '#ffd166', addSt: 'sunder', addN: 4, tactical: 'shieldBreak', desc: '引力穿刺+破盾，叠破甲×4', en: 'Orbital Meltdown', descEn: 'Gravity pierce + heavy shield break, applies Sunder ×4' },
    { id: 'rx3_zero_dimension',   anchor: 'void', triggers: ['freeze','curse'],  req: ['void','freeze','curse'],   name: '零维冻结',   kind: 'shatter', mult: 3.60, rad: 285, color: '#9ef5ff', addSt: 'curse',  addN: 3, tactical: 'spdSlow', desc: '空间碎冰+减速2回合，叠衰变×3', en: 'Zero-Dimension Freeze', descEn: 'Spatial ice shatter + 2T Slow, applies Curse ×3' },
    { id: 'rx3_aegis_null_field', anchor: 'void', triggers: ['sunder','curse'],  req: ['void','sunder','curse'],   name: '虚空净域',   kind: 'clear',   mult: 3.45, rad: 310, color: '#7bf2e3', addSt: 'sunder', addN: 3, tactical: 'purgeBuff', desc: '清敌增益与反击，叠破甲×3', en: 'Void Null Field', descEn: 'Dispels enemy buffs & riposte, applies Sunder ×3' },

    // ==================== 8. curse 先手 (3 Dual + 3 Triple) ====================
    { id: 'rx2_curse_shock',   anchor: 'curse', triggers: ['shock'],            req: ['curse','shock'],            name: '相位破魔',     kind: 'clear',   mult: 2.05, rad: 260, color: '#c77dff', addSt: 'shock',  addN: 2, tactical: 'purgeBuff', desc: '清敌增益与反击，叠感电×2', en: 'Phase Dispel', descEn: 'Dispels enemy buffs & riposte, applies Shock ×2' },
    { id: 'rx2_curse_sunder',  anchor: 'curse', triggers: ['sunder'],           req: ['curse','sunder'],           name: '蚀甲咒爆',       kind: 'sunder',  mult: 2.30, rad: 220, color: '#ff8ec6', addSt: 'sunder', addN: 3, tactical: 'shieldBreak', desc: '咒印蚀甲+破护盾，叠破甲×3', en: 'Hex Armor Burst', descEn: 'Cursed armor rot + shield break, applies Sunder ×3' },
    { id: 'rx2_curse_poison',  anchor: 'curse', triggers: ['poison'],           req: ['curse','poison'],           name: '腐魂毒咒',       kind: 'corrupt', mult: 2.35, rad: 230, color: '#8be87a', addSt: 'poison', addN: 3, tactical: 'purgeBuff', desc: '毒咒腐魂+清敌增益，叠剧毒×3', en: 'Venomous Hex', descEn: 'Soul-rotting venom hex + dispels enemy buffs, applies Poison ×3' },
    { id: 'rx3_supernova_collapse', anchor: 'curse', triggers: ['void','burn'],   req: ['curse','void','burn'],    name: '寂灭新星',     kind: 'pull',    mult: 3.75, rad: 295, color: '#ff8ec6', addSt: 'burn',   addN: 3, tactical: 'partyStressHeal', desc: '终极星爆+团队减压，叠灼烧×3', en: 'Supernova Collapse', descEn: 'Ultimate star burst + party Stress relief, applies Burn ×3' },
    { id: 'rx3_phase_annihilation', anchor: 'curse', triggers: ['void','shock'],  req: ['curse','void','shock'],   name: '相位寂灭',   kind: 'clear',   mult: 3.50, rad: 330, color: '#c77dff', addSt: 'void',   addN: 3, tactical: 'purgeBuff', desc: '驱散敌方增益+磁暴，叠虚空×3', en: 'Phase Annihilation', descEn: 'Dispels enemy buffs + magnetic storm, applies Void ×3' },
    { id: 'rx3_plague_sacrifice',   anchor: 'curse', triggers: ['bleed','poison'], req: ['curse','bleed','poison'], name: '瘟疫大祭', kind: 'vamp',    mult: 3.55, rad: 275, color: '#8be87a', addSt: 'poison', addN: 3, tactical: 'partyStressHeal', desc: '血祭回血8%+减压，叠剧毒×3', en: 'Plague Rite', descEn: 'Blood rite heals 8% HP & relieves Stress, applies Poison ×3' }
  ];

  const DD_RX_BY_ORDER_KEY = Object.create(null);
  const DD_RX_BY_ANCHOR = Object.create(null);
  const DD_RX_BY_KEY = Object.create(null);

  for (let k = 0; k < DD_REACTIONS.length; k++) {
    const rx = DD_REACTIONS[k];
    const trigSorted = rx.triggers.slice().sort().join('+');
    if (!rx.zh) rx.zh = rx.name;
    if (!rx.nameEn) rx.nameEn = rx.en || rx.name;
    rx.orderKey = rx.anchor + '>' + trigSorted;
    DD_RX_BY_ORDER_KEY[rx.orderKey] = rx;
    if (!DD_RX_BY_ANCHOR[rx.anchor]) DD_RX_BY_ANCHOR[rx.anchor] = [];
    DD_RX_BY_ANCHOR[rx.anchor].push(rx);
    const legacyKey = rx.req.slice().sort().join('+');
    if (!DD_RX_BY_KEY[legacyKey]) DD_RX_BY_KEY[legacyKey] = rx;
  }

  function resolveOrderedReaction(elemOrder) {
    if (!Array.isArray(elemOrder) || elemOrder.length < 2) return null;
    const seen = [];
    for (let i = 0; i < elemOrder.length; i++) {
      const e = elemOrder[i];
      if (typeof e === 'string' && Object.prototype.hasOwnProperty.call(DD_ELEMENTS, e) && seen.indexOf(e) === -1) seen.push(e);
    }
    if (seen.length < 2) return null;
    const anchor = seen[0];
    const rest = seen.slice(1);
    // Triple-over-dual priority strictly keyed by anchor
    if (rest.length >= 2) {
      for (let i = 0; i < rest.length; i++) {
        for (let j = i + 1; j < rest.length; j++) {
          const k3 = anchor + '>' + [rest[i], rest[j]].sort().join('+');
          if (DD_RX_BY_ORDER_KEY[k3]) return DD_RX_BY_ORDER_KEY[k3];
        }
      }
    }
    for (let i = 0; i < rest.length; i++) {
      const k2 = anchor + '>' + rest[i];
      if (DD_RX_BY_ORDER_KEY[k2]) return DD_RX_BY_ORDER_KEY[k2];
    }
    return null;
  }

  function getAnchorTriggerHints(anchorElem) {
    if (typeof anchorElem !== 'string' || !Object.prototype.hasOwnProperty.call(DD_ELEMENTS, anchorElem)) return null;
    const list = DD_RX_BY_ANCHOR[anchorElem] || [];
    const dual = [];
    const triple = [];
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (!r || !Array.isArray(r.triggers)) continue;
      if (r.triggers.length === 1) {
        dual.push({ trigger: r.triggers[0], id: r.id, name: r.name, mult: r.mult, kind: r.kind });
      } else if (r.triggers.length === 2) {
        triple.push({ triggers: r.triggers.slice(), id: r.id, name: r.name, mult: r.mult, kind: r.kind });
      }
    }
    return { anchor: anchorElem, elem: DD_ELEMENTS[anchorElem], dual, triple };
  }

  const _ELEM_ALIAS = { fire: 'burn', ice: 'freeze', thunder: 'shock', blight: 'poison', armor_break: 'sunder', stun: 'shock', mark: 'curse', slow: 'freeze', blind: 'void' };

  function _canonElem(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    const k = raw.toLowerCase().trim();
    const mapped = Object.prototype.hasOwnProperty.call(_ELEM_ALIAS, k) ? _ELEM_ALIAS[k] : k;
    return Object.prototype.hasOwnProperty.call(DD_ELEMENTS, mapped) ? mapped : null;
  }

  function planPartyReactionCombos(partyHeroes, maxResults) {
    const heroes = Array.isArray(partyHeroes) ? partyHeroes.filter(Boolean) : [];
    const cap = (typeof maxResults === 'number' && Number.isFinite(maxResults)) ? Math.max(1, Math.min(12, Math.floor(maxResults))) : 4;
    if (!heroes.length) return [];

    // Map each available element -> best hero+skill provider (prefer higher-SPD hero as anchor)
    const providers = Object.create(null);
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const spd = Number((h.stats && h.stats.spd) != null ? h.stats.spd : (h.spd || 5)) || 5;
      const hName = h.zh_name || h.name || h.id || ('英雄' + (i + 1));
      const skills = Array.isArray(h.skills) ? h.skills : [];
      for (let s = 0; s < skills.length; s++) {
        const sk = skills[s];
        if (!sk) continue;
        const foundElems = [];
        const directEl = _canonElem(sk.element || sk.elem);
        if (directEl) foundElems.push(directEl);
        if (Array.isArray(sk.effects)) {
          for (let ei = 0; ei < sk.effects.length; ei++) {
            const ef = sk.effects[ei];
            const efEl = ef && _canonElem(ef.type || ef.elem || ef.element);
            if (efEl && foundElems.indexOf(efEl) === -1) foundElems.push(efEl);
          }
        }
        for (let fe = 0; fe < foundElems.length; fe++) {
          const el = foundElems[fe];
          if (!providers[el]) providers[el] = [];
          providers[el].push({
            heroId: h.id || ('h_' + i),
            heroName: hName,
            skillId: sk.id || ('sk_' + s),
            skillName: sk.zh_name || sk.name || sk.id || el,
            elem: el,
            spd
          });
        }
      }
    }
    const elemKeys = Object.keys(providers);
    for (let i = 0; i < elemKeys.length; i++) {
      providers[elemKeys[i]].sort((a, b) => b.spd - a.spd);
    }

    const combos = [];
    const seenRx = Object.create(null);
    for (let r = 0; r < DD_REACTIONS.length; r++) {
      const rx = DD_REACTIONS[r];
      if (!rx || !Array.isArray(rx.req) || rx.req.length < 2 || seenRx[rx.id]) continue;
      let ok = true;
      const steps = [];
      for (let q = 0; q < rx.req.length; q++) {
        const reqEl = rx.req[q];
        const list = providers[reqEl];
        if (!list || !list.length) { ok = false; break; }
        // Prefer distinct hero from previous step when possible
        let pick = list[0];
        if (steps.length > 0 && list.length > 1) {
          const alt = list.find(p => p.heroId !== steps[steps.length - 1].heroId);
          if (alt) pick = alt;
        }
        steps.push(pick);
      }
      if (!ok) continue;
      seenRx[rx.id] = true;
      const tier = rx.req.length === 3 ? 'triple' : 'dual';
      const mult = Number(rx.mult || 1);
      const chainTextZh = steps.map(st => `${st.heroName}[${st.skillName}]`).join(' → ') + ` ⇒ ${rx.name}(${mult.toFixed(2)}×)`;
      combos.push({
        rxId: rx.id,
        rxName: rx.name,
        rxNameEn: rx.en || rx.nameEn || rx.name,
        tier,
        mult,
        req: rx.req.slice(),
        steps,
        chainTextZh
      });
    }

    combos.sort((a, b) => {
      if (a.req.length !== b.req.length) return b.req.length - a.req.length;
      return b.mult - a.mult;
    });
    return combos.slice(0, cap);
  }

  function computeCodexMasteryStats(party, discoveredIds, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const discSet = Object.create(null);
    if (Array.isArray(discoveredIds)) {
      for (let i = 0; i < discoveredIds.length; i++) {
        if (typeof discoveredIds[i] === 'string' && discoveredIds[i]) discSet[discoveredIds[i]] = true;
      }
    } else if (discoveredIds && typeof discoveredIds === 'object') {
      const ks = Object.keys(discoveredIds);
      for (let i = 0; i < ks.length; i++) {
        if (discoveredIds[ks[i]]) discSet[ks[i]] = true;
      }
    }
    let totalDual = 0, totalTriple = 0, discDual = 0, discTriple = 0;
    for (let i = 0; i < DD_REACTIONS.length; i++) {
      const rx = DD_REACTIONS[i];
      if (!rx || !Array.isArray(rx.req)) continue;
      const isTri = rx.req.length === 3;
      if (isTri) totalTriple++; else totalDual++;
      if (discSet[rx.id] || discSet[rx.name]) {
        if (isTri) discTriple++; else discDual++;
      }
    }
    const total = totalDual + totalTriple;
    const discovered = discDual + discTriple;
    const pct = total > 0 ? Math.round((discovered / total) * 100) : 0;
    let rankZh = '反应新兵', rankEn = 'Novice';
    if (pct >= 100) { rankZh = '元素反应宗师'; rankEn = 'Grand Alchemist'; }
    else if (pct >= 75) { rankZh = '大炼金师'; rankEn = 'Master Alchemist'; }
    else if (pct >= 50) { rankZh = '高阶元素师'; rankEn = 'Elementalist'; }
    else if (pct >= 25) { rankZh = '秘法学徒'; rankEn = 'Apprentice'; }

    const reachable = Array.isArray(party) && party.length ? planPartyReactionCombos(party, 48) : [];
    const nextUnlockableByParty = reachable
      .filter(c => !discSet[c.rxId] && !discSet[c.rxName])
      .slice(0, 3)
      .map(c => ({
        rxId: c.rxId,
        rxName: c.rxName,
        rxNameEn: c.rxNameEn || c.rxName,
        tier: c.tier,
        mult: c.mult,
        req: c.req,
        chainTextZh: c.chainTextZh
      }));

    const nextHintZh = nextUnlockableByParty.length
      ? ('下局可直接解锁：' + nextUnlockableByParty.map(x => '【' + x.rxName + '】').join('、'))
      : (discovered >= total ? '已集齐全部 48 种元素反应！' : '可微调出征阵容补齐未探索元素');
    const nextHintEn = nextUnlockableByParty.length
      ? ('Unlockable next run: ' + nextUnlockableByParty.map(x => '[' + (x.rxNameEn || x.rxName) + ']').join(', '))
      : (discovered >= total ? 'All 48 reactions discovered!' : 'Swap a hero to reach new reactions');

    return {
      totalReactions: total,
      discoveredTotal: discovered,
      totalDual,
      discoveredDual: discDual,
      totalTriple,
      discoveredTriple: discTriple,
      pct,
      rankZh,
      rankEn,
      nextUnlockableByParty,
      summaryZh: `📖 图鉴掌控 ${discovered}/${total} (${pct}% · ${rankZh}) · 双元素 ${discDual}/${totalDual} · 三元素 ${discTriple}/${totalTriple} · ${nextHintZh}`,
      summaryEn: `📖 Codex Mastery ${discovered}/${total} (${pct}% · ${rankEn}) · Dual ${discDual}/${totalDual} · Triple ${discTriple}/${totalTriple} · ${nextHintEn}`,
      summaryText: isEn
        ? `📖 Codex Mastery ${discovered}/${total} (${pct}% · ${rankEn}) · Dual ${discDual}/${totalDual} · Triple ${discTriple}/${totalTriple} · ${nextHintEn}`
        : `📖 图鉴掌控 ${discovered}/${total} (${pct}% · ${rankZh}) · 双元素 ${discDual}/${totalDual} · 三元素 ${discTriple}/${totalTriple} · ${nextHintZh}`
    };
  }

  function suggestMissingElementForReaction(partyElements, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const haveSet = Object.create(null);
    const baseList = Array.isArray(partyElements) ? partyElements : [];
    for (let i = 0; i < baseList.length; i++) {
      const k = typeof baseList[i] === 'string' ? baseList[i].trim() : '';
      if (k && Object.prototype.hasOwnProperty.call(DD_ELEMENTS, k)) haveSet[k] = true;
    }
    const baseKeys = Object.keys(haveSet);
    const countReachable = (elSet) => {
      let dual = 0, triple = 0;
      for (let i = 0; i < DD_REACTIONS.length; i++) {
        const rx = DD_REACTIONS[i];
        const req = Array.isArray(rx.req) ? rx.req : [];
        if (req.length && req.every(e => elSet[e])) {
          if (req.length >= 3) triple++;
          else dual++;
        }
      }
      return { total: dual + triple, dual, triple };
    };
    const baseReach = countReachable(haveSet);
    const allElems = Object.keys(DD_ELEMENTS);
    const candidates = [];

    for (let i = 0; i < allElems.length; i++) {
      const ek = allElems[i];
      if (haveSet[ek]) continue;
      const nextSet = Object.assign(Object.create(null), haveSet);
      nextSet[ek] = true;
      const nextReach = countReachable(nextSet);
      const gainTotal = nextReach.total - baseReach.total;
      const gainTriple = nextReach.triple - baseReach.triple;
      const gainDual = nextReach.dual - baseReach.dual;
      const meta = DD_ELEMENTS[ek] || {};
      candidates.push({
        element: ek,
        nameZh: meta.name || ek,
        icon: meta.icon || '',
        gainTotal,
        gainTriple,
        gainDual,
        score: gainTriple * 3 + gainDual * 2
      });
    }

    candidates.sort((a, b) => b.score - a.score || b.gainTriple - a.gainTriple || b.gainTotal - a.gainTotal);
    const best = candidates[0] || null;
    const summaryZh = best
      ? `⚗️ 补位推荐：加入【${best.icon}${best.nameZh}】可新解锁 +${best.gainTotal} 种反应（含 +${best.gainTriple} 种三元素爆发）`
      : '⚗️ 当前队伍已覆盖全部 8 种元素，可触发全 48 种元素反应';
    const summaryEn = best
      ? `⚗️ Element Fill: Add [${best.icon}${best.element}] to unlock +${best.gainTotal} reactions (+${best.gainTriple} Triples)`
      : '⚗️ All 8 elements covered — all 48 reactions reachable';

    return {
      currentElements: baseKeys,
      currentReachable: baseReach.total,
      bestElement: best,
      candidates: candidates.slice(0, 4),
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function auditReactionMatrixIntegrity() {
    const issues = [];
    const seenIds = Object.create(null);
    let dualCount = 0, tripleCount = 0, roundtripOk = 0;
    for (let i = 0; i < DD_REACTIONS.length; i++) {
      const rx = DD_REACTIONS[i];
      if (!rx || typeof rx.id !== 'string' || !rx.id) { issues.push('missing_rx_id:' + i); continue; }
      if (seenIds[rx.id]) issues.push('duplicate_rx_id:' + rx.id);
      seenIds[rx.id] = true;
      const req = Array.isArray(rx.req) ? rx.req : [];
      if (req.length === 2) dualCount++;
      else if (req.length === 3) tripleCount++;
      else issues.push('invalid_req_len:' + rx.id);
      for (let j = 0; j < req.length; j++) {
        if (!Object.prototype.hasOwnProperty.call(DD_ELEMENTS, req[j])) {
          issues.push('unknown_elem:' + rx.id + ':' + req[j]);
        }
      }
      if (!Number.isFinite(Number(rx.mult)) || Number(rx.mult) <= 1) {
        issues.push('invalid_mult:' + rx.id);
      }
      const resolved = resolveOrderedReaction(req);
      if (resolved && resolved.id === rx.id) roundtripOk++;
      else issues.push('roundtrip_mismatch:' + rx.id);
    }
    if (DD_REACTIONS.length !== 48 || dualCount !== 24 || tripleCount !== 24) {
      issues.push('matrix_shape_mismatch:' + DD_REACTIONS.length + ':' + dualCount + ':' + tripleCount);
    }
    return {
      ok: issues.length === 0,
      total: DD_REACTIONS.length,
      dualCount,
      tripleCount,
      roundtripOk,
      issues
    };
  }

  function computeReactionCounterTable(enemyResists, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const res = (enemyResists && typeof enemyResists === 'object') ? enemyResists : {};
    const limit = Math.max(1, Math.min(8, (opts && opts.limit != null && Number.isFinite(Number(opts.limit))) ? Math.floor(Number(opts.limit)) : 3));
    const scored = DD_REACTIONS.map(r => {
      const req = Array.isArray(r.req) ? r.req : [];
      let avgRes = 0;
      for (let i = 0; i < req.length; i++) {
        const k = req[i];
        const v = Object.prototype.hasOwnProperty.call(res, k) ? Number(res[k]) : 20;
        avgRes += Number.isFinite(v) ? Math.max(-50, Math.min(120, v)) : 20;
      }
      avgRes = req.length ? (avgRes / req.length) : 20;
      const mult = Number.isFinite(Number(r.mult)) ? Number(r.mult) : 1.5;
      const effScore = Math.round((mult * 100) * (1 - avgRes / 160) * (req.length === 3 ? 1.15 : 1.0));
      return {
        id: r.id,
        tier: req.length === 3 ? 'triple' : 'dual',
        req,
        mult,
        avgEnemyRes: Math.round(avgRes),
        effScore,
        nameZh: r.zh || r.name || r.id,
        nameEn: r.en || r.name || r.id
      };
    });
    scored.sort((a, b) => b.effScore - a.effScore);
    const topDual = scored.filter(x => x.tier === 'dual').slice(0, limit);
    const topTriple = scored.filter(x => x.tier === 'triple').slice(0, limit);
    const lead = topTriple[0] || topDual[0];
    const summaryZh = lead
      ? `🧪 抗性克制最优解：三重【${lead.nameZh}】(${lead.req.join('→')}) · 双重首选【${topDual[0].nameZh}】`
      : '🧪 暂无反应克制表';
    const summaryEn = lead
      ? `🧪 Best Counter Reactions: Triple [${lead.nameEn}] (${lead.req.join('->')}) · Top Dual [${topDual[0].nameEn}]`
      : '🧪 No reaction counter table';
    return {
      topDual,
      topTriple,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function recommendBestTripleReactionChain(partyElements, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const have = Object.create(null);
    const list = Array.isArray(partyElements) ? partyElements : [];
    for (let i = 0; i < list.length; i++) {
      const k = typeof list[i] === 'string' ? _canonElem(list[i]) : null;
      if (k && Object.prototype.hasOwnProperty.call(DD_ELEMENTS, k)) have[k] = true;
    }
    const triples = DD_REACTIONS.filter(r => r && Array.isArray(r.req) && r.req.length >= 3);
    const ready = [];
    const oneAway = [];
    for (let i = 0; i < triples.length; i++) {
      const rx = triples[i];
      const missing = rx.req.filter(e => !have[e]);
      const mult = Number.isFinite(Number(rx.mult)) ? Number(rx.mult) : 2.5;
      if (missing.length === 0) ready.push({ rx, missing: [], mult });
      else if (missing.length === 1) oneAway.push({ rx, missing, mult });
    }
    ready.sort((a, b) => b.mult - a.mult);
    oneAway.sort((a, b) => b.mult - a.mult);
    const pick = ready[0] || oneAway[0] || (triples[0] ? { rx: triples[0], missing: triples[0].req.slice(), mult: Number(triples[0].mult) || 2.5 } : null);
    if (!pick) return { ok: false, readyCount: 0, best: null, summaryText: '' };
    const seq = pick.rx.req.slice();
    const seqZh = seq.map(e => (DD_ELEMENTS[e] ? ((DD_ELEMENTS[e].icon || "") + (DD_ELEMENTS[e].zh || DD_ELEMENTS[e].label || DD_ELEMENTS[e].name || e)) : e)).join(' → ');
    const isReadyNow = pick.missing.length === 0;
    const summaryText = isReadyNow
      ? (isEn ? `💥 Ready 3-Elem Chain: [${pick.rx.name}] (${seq.join(' -> ')}, ${pick.mult}x)` : `💥 现成三元素爆发：【${pick.rx.name}】(${seqZh}，${pick.mult}×)`)
      : (isEn ? `⚗️ Add [${pick.missing.join(',')}] to unlock 3-Elem [${pick.rx.name}] (${seq.join(' -> ')})` : `⚗️ 补齐【${pick.missing.join('、')}】即可解锁三元素【${pick.rx.name}】(${seqZh})`);
    return {
      ok: true,
      readyNow: isReadyNow,
      readyCount: ready.length,
      best: { id: pick.rx.id, name: pick.rx.name, mult: pick.mult, sequence: seq, missing: pick.missing },
      summaryText
    };
  }


  // H14-9: Fast O(1) lookup of the exact 3 Dual + 3 Triple reactions anchored by an element
  function getReactionsByAnchorElement(anchorElem, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const empty = { ok: false, anchor: null, dualCount: 0, tripleCount: 0, totalCount: 0, dual: [], triple: [], summaryText: '' };
    if (typeof anchorElem !== 'string' || !anchorElem || anchorElem === '__proto__' || anchorElem === 'constructor' || anchorElem === 'prototype') {
      return empty;
    }
    const canon = (typeof _canonElem === 'function') ? _canonElem(anchorElem) : anchorElem.toLowerCase();
    if (!canon || !Object.prototype.hasOwnProperty.call(DD_ELEMENTS, canon)) return empty;
    const pool = (DD_RX_BY_ANCHOR && Object.prototype.hasOwnProperty.call(DD_RX_BY_ANCHOR, canon) && Array.isArray(DD_RX_BY_ANCHOR[canon]))
      ? DD_RX_BY_ANCHOR[canon]
      : DD_REACTIONS.filter((r) => r && Array.isArray(r.req) && r.req[0] === canon);
    const dual = [];
    const triple = [];
    for (let i = 0; i < pool.length; i++) {
      const r = pool[i];
      if (!r || !Array.isArray(r.req)) continue;
      const entry = {
        id: r.id,
        name: r.name,
        enName: r.enName || r.name,
        req: r.req.slice(),
        mult: Number(r.mult || 1),
        kind: r.kind || '',
        icon: r.icon || '⚡'
      };
      if (r.req.length === 2) dual.push(entry);
      else if (r.req.length >= 3) triple.push(entry);
    }
    dual.sort((a, b) => b.mult - a.mult);
    triple.sort((a, b) => b.mult - a.mult);
    const meta = DD_ELEMENTS[canon] || {};
    const label = (meta.icon || '') + (isEn ? canon : (meta.zh || meta.label || canon));
    const summaryText = isEn
      ? `${label} Anchor: ${dual.length} Dual + ${triple.length} Triple reactions`
      : `${label} 锚点：可衍生 ${dual.length} 双元素 + ${triple.length} 三元素反应`;
    return {
      ok: true,
      anchor: canon,
      dualCount: dual.length,
      tripleCount: triple.length,
      totalCount: dual.length + triple.length,
      dual,
      triple,
      summaryText
    };
  }

  const api = {
    DD_ELEMENTS,
    DD_REACTIONS,
    DD_RX_BY_ORDER_KEY,
    DD_RX_BY_ANCHOR,
    DD_RX_BY_KEY,
    resolveOrderedReaction,
    getAnchorTriggerHints,
    planPartyReactionCombos,
    computeCodexMasteryStats,
    suggestMissingElementForReaction,
    auditReactionMatrixIntegrity,
    computeReactionCounterTable,
    recommendBestTripleReactionChain,
    getReactionsByAnchorElement
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) Object.assign(global, api);
  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('combat:turn_start', function (ev) {
      try {
        var anchor = (ev && ev.anchorElem) || 'burn';
        var hints = getAnchorTriggerHints(anchor);
        var byAnchor = getReactionsByAnchorElement(anchor);
        var missing = suggestMissingElementForReaction((ev && ev.partyElems) || [anchor]);
        var counterTbl = computeReactionCounterTable((ev && ev.enemyRes) || {});
        var bestChain = recommendBestTripleReactionChain((ev && ev.partyElems) || ['burn', 'shock', 'freeze']);
        global._ddLastReactionAdvisor = { hints: hints, byAnchor: byAnchor, missing: missing, counterTbl: counterTbl, bestChain: bestChain };
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
