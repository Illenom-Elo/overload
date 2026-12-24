// Darkest Dungeon Core Systems + Community Mod Progression (A-E)
// Quirks & Diseases, Hero Paths (DD2), Hamlet Facilities & Heirlooms (DD1/BR),
// Hero Memories (DD2), Party Affiliations & Bonds (BR/DD2), Camping Skills (DD1), Curio Provisioning
(function (global) {
  'use strict';

  // =========================================================================
  // A. QUIRKS (Positive & Negative) & DISEASES (DD1 + More Quirks Mod)
  // =========================================================================
  const DD_POS_QUIRKS = [
    { id: 'q_slugger',      zh: '重拳出击', en: 'Slugger',        desc: '1-2号位伤害+12%',         descEn: 'Rank 1-2 DMG +12%',                 mods: { frontDmgPct: 12 } },
    { id: 'q_eagle_eye',    zh: '鹰眼射手', en: 'Eagle Eye',      desc: '3-4号位暴击+6%/命中+6',   descEn: 'Rank 3-4 CRIT +6%, ACC +6',         mods: { backCrit: 6, backAcc: 6 } },
    { id: 'q_quickdraw',    zh: '拔刀先机', en: 'Quickdraw',      desc: '首回合速度+4/暴击+5%',     descEn: 'Round 1 SPD +4, CRIT +5%',          mods: { round1Spd: 4, round1Crit: 5 } },
    { id: 'q_luminous',     zh: '光辉体质', en: 'Luminous',       desc: '速度+2/闪避+5',            descEn: 'SPD +2, DODGE +5',                  mods: { spd: 2, dodge: 5 } },
    { id: 'q_tough',        zh: '铜皮铁骨', en: 'Tough',          desc: '最大生命+12%',             descEn: 'Max HP +12%',                       mods: { maxHpPct: 12 } },
    { id: 'q_hard_skinned', zh: '硬化护甲', en: 'Hard Skinned',   desc: '护甲+10%',                 descEn: 'PROT +10%',                         mods: { prot: 10 } },
    { id: 'q_deadly',       zh: '致命直觉', en: 'Deadly',         desc: '暴击+5%',                  descEn: 'CRIT +5%',                          mods: { crit: 5 } },
    { id: 'q_unyielding',   zh: '死门不屈', en: 'Unyielding',     desc: '抗死门率+12%',             descEn: 'Deathblow Resist +12%',             mods: { deathblowResist: 12 } },
    { id: 'q_steadfast',    zh: '磐石意志', en: 'Steadfast',      desc: '受压-15%/美德率+8%',       descEn: 'Stress -15%, Virtue +8%',           mods: { stressResist: 15, virtueBonus: 8 } },
    { id: 'q_night_owl',    zh: '夜枭之瞳', en: 'Night Owl',      desc: '火把<50时伤害+15%/速度+2', descEn: 'Torch <50: DMG +15%, SPD +2',       mods: { lowLightDmg: 15, lowLightSpd: 2 } },
    { id: 'q_photomania',   zh: '逐光狂热', en: 'Photomania',     desc: '火把≥75时受压-20%/命中+6', descEn: 'Torch ≥75: Stress -20%, ACC +6',    mods: { highLightStressRes: 20, highLightAcc: 6 } },
    { id: 'q_elem_savant',  zh: '超载学者', en: 'Overload Savant',desc: '元素反应伤害+22%',         descEn: 'Elemental Reaction DMG +22%',       mods: { reactDmgPct: 22 } },
    { id: 'q_gifted_healer',zh: '妙手仁心', en: 'Gifted Healer',  desc: '治疗与减压效果+18%',       descEn: 'Healing & Stress Relief +18%',      mods: { healPct: 18 } },
    { id: 'q_scrounger',    zh: '寻宝猎手', en: 'Scrounger',      desc: '金币与战利品+18%',         descEn: 'Gold & Loot +18%',                  mods: { goldBonus: 18 } },
    { id: 'q_riposte_pro',  zh: '反击大师', en: 'Riposte Master', desc: '反击伤害+20%/闪避+4',      descEn: 'Riposte DMG +20%, DODGE +4',        mods: { riposteBonus: 20, dodge: 4 } },
    { id: 'q_mark_hunter',  zh: '猎印专家', en: 'Mark Hunter',    desc: '对标记目标伤害+18%',       descEn: 'DMG vs Marked +18%',                mods: { bonusVsMarked: 18 } },
  ];

  const DD_NEG_QUIRKS = [
    { id: 'nq_glass_jaw',   zh: '脆弱体魄', en: 'Glass Jaw',      desc: '最大生命-10%',             descEn: 'Max HP -10%',                       mods: { maxHpPct: -10 } },
    { id: 'nq_slow_reflex', zh: '反应迟钝', en: 'Slow Reflexes',  desc: '速度-2',                   descEn: 'SPD -2',                            mods: { spd: -2 } },
    { id: 'nq_fear_dark',   zh: '恐暗症',   en: 'Nyctophobia',    desc: '火把<50时受压+25%',        descEn: 'Torch <50: Stress +25%',            mods: { lowLightStressVuln: 25 } },
    { id: 'nq_nervous',     zh: '神经过敏', en: 'Nervous',        desc: '全场景受压+15%',           descEn: 'Stress Taken +15%',                 mods: { stressResist: -15 } },
    { id: 'nq_clumsy',      zh: '手滑失准', en: 'Clumsy',         desc: '命中-6/闪避-4',            descEn: 'ACC -6, DODGE -4',                  mods: { acc: -6, dodge: -4 } },
    { id: 'nq_frail',       zh: '虚弱易碎', en: 'Frail',          desc: '护甲-8%/流血抗性-15%',     descEn: 'PROT -8%, Bleed Resist -15%',       mods: { prot: -8, res_bleed: -15 } },
    { id: 'nq_klepto',      zh: '贪婪手癖', en: 'Kleptomaniac',   desc: '战利品金币-12%',           descEn: 'Loot Gold -12%',                    mods: { goldBonus: -12 } },
    { id: 'nq_lazy',        zh: '怠惰拖延', en: 'Sluggish',       desc: '首回合速度-3',             descEn: 'Round 1 SPD -3',                    mods: { round1Spd: -3 } },
    { id: 'nq_sore_eyes',   zh: '视力模糊', en: 'Blurred Vision', desc: '暴击-4%',                  descEn: 'CRIT -4%',                          mods: { crit: -4 } },
    { id: 'nq_antipathic',  zh: '孤僻厌世', en: 'Antipathic',     desc: '受治疗量-12%',             descEn: 'Healing Received -12%',             mods: { healInPct: -12 } },
  ];

  const DD_DISEASES = [
    { id: 'dis_blight_rot', zh: '腐毒热',     en: 'Blight Rot',      desc: '最大生命-12%/毒抗-25%',       descEn: 'Max HP -12%, Blight Resist -25%',               mods: { maxHpPct: -12, res_blight: -25 } },
    { id: 'dis_crimson',    zh: '猩红诅咒',   en: 'Crimson Curse',   desc: '速度+2但每回合受压+4/生命-10%',descEn: 'SPD +2, but +4 Stress/turn & Max HP -10%',     mods: { spd: 2, maxHpPct: -10, stressPerTurn: 4 } },
    { id: 'dis_vertigo',    zh: '眩晕症',     en: 'Vertigo',         desc: '闪避-10/命中-8',              descEn: 'DODGE -10, ACC -8',                             mods: { dodge: -10, acc: -8 } },
    { id: 'dis_tetanus',    zh: '破伤风',     en: 'Tetanus',         desc: '伤害-12%/流血抗性-20%',       descEn: 'DMG -12%, Bleed Resist -20%',                   mods: { dmgPct: -12, res_bleed: -20 } },
    { id: 'dis_whisper',    zh: '深渊低语',   en: 'Abyssal Whisper', desc: '受压+20%/美德率-10%',         descEn: 'Stress Taken +20%, Virtue -10%',                mods: { stressResist: -20, virtueBonus: -10 } },
    { id: 'dis_ague',       zh: '寒颤疟疾',   en: 'Shivering Ague',  desc: '速度-3/伤害-8%',              descEn: 'SPD -3, DMG -8%',                               mods: { spd: -3, dmgPct: -8 } },
  ];

  const DD_QUIRK_BY_ID = {};
  DD_POS_QUIRKS.forEach(q => { DD_QUIRK_BY_ID[q.id] = q; });
  DD_NEG_QUIRKS.forEach(q => { DD_QUIRK_BY_ID[q.id] = q; });
  DD_DISEASES.forEach(d => { DD_QUIRK_BY_ID[d.id] = d; });

  // =========================================================================
  // B. HERO PATHS (DD2-style 3 Build-Defining Paths + Wanderer per Hero)
  // =========================================================================
  const DD_HERO_PATHS = [
    {
      id: 'wanderer',
      zh: '流浪者（均衡）',
      en: 'Wanderer (Balanced)',
      icon: '🧭',
      costGold: 0,
      desc: '无额外惩罚，全能均衡成长，远征结算金币+8%。',
      descEn: 'No drawbacks; balanced growth with +8% expedition Gold.',
      mods: { goldBonus: 8 },
    },
    {
      id: 'vanguard',
      zh: '破阵狂战道途',
      en: 'Vanguard (Berserker)',
      icon: '⚔️',
      costGold: 220,
      desc: '直伤+24%、暴击+7%、前排伤害+10%；代价：闪避-8、流血抗-15%。',
      descEn: 'DMG +24%, CRIT +7%, Frontline DMG +10%; Tradeoff: DODGE -8, Bleed Resist -15%.',
      mods: { dmgPct: 24, crit: 7, frontDmgPct: 10, dodge: -8, res_bleed: -15 },
    },
    {
      id: 'arcanist',
      zh: '超载元素道途',
      en: 'Arcanist (Elemental)',
      icon: '⚡',
      costGold: 220,
      desc: '元素反应伤害+40%、命中+8、速度+2；代价：最大生命-12%。',
      descEn: 'Reaction DMG +40%, ACC +8, SPD +2; Tradeoff: Max HP -12%.',
      mods: { reactDmgPct: 40, acc: 8, spd: 2, maxHpPct: -12 },
    },
    {
      id: 'warden',
      zh: '圣域守护道途',
      en: 'Warden (Bastion)',
      icon: '🛡️',
      costGold: 220,
      desc: '最大生命+20%、护甲+12%、治疗/减压+25%、美德率+10%；代价：直伤-14%。',
      descEn: 'Max HP +20%, PROT +12%, Heal/Stress Relief +25%, Virtue +10%; Tradeoff: DMG -14%.',
      mods: { maxHpPct: 20, prot: 12, healPct: 25, virtueBonus: 10, dmgPct: -14 },
    },
  ];
  const DD_PATH_BY_ID = {};
  DD_HERO_PATHS.forEach(p => { DD_PATH_BY_ID[p.id] = p; });

  // M4_R52 Card-3: 15-Hero Signature Specialized Paths (2 per hero + wanderer; <=1 sigHook/path)
  const DD_HERO_SPECIALIZED_PATHS = {
    ds_whale: [
      { id: 'ds_abyss_tide', heroId: 'ds_whale', zh: '深海潮涌', en: 'Abyss Tide', icon: '🌊', costGold: 0,
        desc: '元素反应+26%、速度+2；代价：护甲-6%。签名联动：潮汐破浪反应增幅。',
        descEn: 'Reaction DMG +26%, SPD +2; Tradeoff: PROT -6%. Signature Hook: Tidal Wave Reaction Amp.',
        mods: { reactDmgPct: 26, spd: 2, prot: -6 },
        sigHook: { type: 'rx_amp', delta: 12, label: '潮汐反应+12%', labelEn: 'Tidal Reaction +12%' } },
      { id: 'ds_frost_bastion', heroId: 'ds_whale', zh: '玄冰壁垒', en: 'Frost Bastion', icon: '🧊', costGold: 0,
        desc: '最大生命+16%、护甲+12%、抗压+12%；代价：直伤-10%。签名联动：深海护盾减压。',
        descEn: 'Max HP +16%, PROT +12%, Stress Resist +12%; Tradeoff: DMG -10%. Signature Hook: Deep Ward Relief.',
        mods: { maxHpPct: 16, prot: 12, stressResist: 12, dmgPct: -10 },
        sigHook: { type: 'heal_ward', delta: 12, label: '治疗/减压+12%', labelEn: 'Heal/Stress Relief +12%' } },
    ],
    gpt_dragon: [
      { id: 'gpt_radiant_lance', heroId: 'gpt_dragon', zh: '圣枪破阵', en: 'Radiant Lance', icon: '🐉', costGold: 0,
        desc: '前排伤害+14%、直伤+14%、暴击+5%；代价：闪避-8。签名联动：开局龙威蓄势+1。',
        descEn: 'Frontline DMG +14%, DMG +14%, CRIT +5%; Tradeoff: DODGE -8. Signature Hook: Opening Burst Charge +1.',
        mods: { frontDmgPct: 14, dmgPct: 14, crit: 5, dodge: -8 },
        sigHook: { type: 'burst_charge', delta: 1, label: '开局爆发蓄能+1', labelEn: 'Start Burst Charge +1' } },
      { id: 'gpt_aegis_sovereign', heroId: 'gpt_dragon', zh: '龙鳞圣盾', en: 'Aegis Sovereign', icon: '🛡️', costGold: 0,
        desc: '最大生命+18%、护甲+14%、反击+18%；代价：速度-2。签名联动：龙鳞反击强化。',
        descEn: 'Max HP +18%, PROT +14%, Riposte +18%; Tradeoff: SPD -2. Signature Hook: Dragonscale Riposte Edge.',
        mods: { maxHpPct: 18, prot: 14, riposteBonus: 18, spd: -2 },
        sigHook: { type: 'riposte_edge', delta: 18, label: '反击伤害+18%', labelEn: 'Riposte DMG +18%' } },
    ],
    claude_flame: [
      { id: 'claude_cinder_oath', heroId: 'claude_flame', zh: '余烬圣约', en: 'Cinder Oath', icon: '🔥', costGold: 0,
        desc: '元素反应+28%、命中+6；代价：最大生命-10%。签名联动：灼焰超载反应增幅。',
        descEn: 'Reaction DMG +28%, ACC +6; Tradeoff: Max HP -10%. Signature Hook: Scorching Overload Amp.',
        mods: { reactDmgPct: 28, acc: 6, maxHpPct: -10 },
        sigHook: { type: 'rx_amp', delta: 14, label: '灼焰反应+14%', labelEn: 'Flame Reaction +14%' } },
      { id: 'claude_hearth_keeper', heroId: 'claude_flame', zh: '炉火守望', en: 'Hearth Keeper', icon: '🕯️', costGold: 0,
        desc: '治疗/减压+22%、美德+10%、抗压+14%；代价：直伤-12%。签名联动：圣火疗愈强化。',
        descEn: 'Heal/Stress Relief +22%, Virtue +10%, Stress Resist +14%; Tradeoff: DMG -12%. Signature Hook: Sacred Flame Mending.',
        mods: { healPct: 22, virtueBonus: 10, stressResist: 14, dmgPct: -12 },
        sigHook: { type: 'heal_ward', delta: 15, label: '疗愈减压+15%', labelEn: 'Heal/Stress Relief +15%' } },
    ],
    gemini_cat: [
      { id: 'gemini_prism_twin', heroId: 'gemini_cat', zh: '双相棱镜', en: 'Prism Twin', icon: '🔮', costGold: 0,
        desc: '元素反应+24%、速度+3、首回合暴击+6%；代价：最大生命-12%。签名联动：双相先攻节拍。',
        descEn: 'Reaction DMG +24%, SPD +3, Round-1 CRIT +6%; Tradeoff: Max HP -12%. Signature Hook: Twin-Phase First Strike.',
        mods: { reactDmgPct: 24, spd: 3, round1Crit: 6, maxHpPct: -12 },
        sigHook: { type: 'stance_tempo', delta: 2, label: '首回合双相先手', labelEn: 'Round-1 Twin Tempo' } },
      { id: 'gemini_shadow_paw', heroId: 'gemini_cat', zh: '幽影猫步', en: 'Shadow Paw', icon: '🐾', costGold: 0,
        desc: '闪避+12、暴击+6%、反击+16%；代价：护甲-8%。签名联动：灵巧反击强化。',
        descEn: 'DODGE +12, CRIT +6%, Riposte +16%; Tradeoff: PROT -8%. Signature Hook: Nimble Counter Edge.',
        mods: { dodge: 12, crit: 6, riposteBonus: 16, prot: -8 },
        sigHook: { type: 'riposte_edge', delta: 16, label: '猫步反击+16%', labelEn: 'Shadow Riposte +16%' } },
    ],
    grok_vamp: [
      { id: 'grok_crimson_feast', heroId: 'grok_vamp', zh: '猩红盛宴', en: 'Crimson Feast', icon: '🩸', costGold: 0,
        desc: '直伤+18%、暴击+6%、穿甲+18%；代价：抗压-12%。签名联动：开局血怒蓄能+1。',
        descEn: 'DMG +18%, CRIT +6%, Armor Pierce +18%; Tradeoff: Stress Resist -12%. Signature Hook: Opening Bloodrage +1.',
        mods: { dmgPct: 18, crit: 6, armorPierce: 0.18, stressResist: -12 },
        sigHook: { type: 'burst_charge', delta: 1, label: '开局血怒+1', labelEn: 'Start Bloodrage +1' } },
      { id: 'grok_nocturne_stalker', heroId: 'grok_vamp', zh: '暗夜猎手', en: 'Nocturne Stalker', icon: '🦇', costGold: 0,
        desc: '低光伤害+22%、闪避+10、速度+2；代价：最大生命-10%。签名联动：暗夜追猎标记。',
        descEn: 'Low-Light DMG +22%, DODGE +10, SPD +2; Tradeoff: Max HP -10%. Signature Hook: Nocturne Mark Hunt.',
        mods: { lowLightDmg: 22, dodge: 10, spd: 2, maxHpPct: -10 },
        sigHook: { type: 'mark_hunt', delta: 15, label: '对标记增伤+15%', labelEn: 'vs Marked DMG +15%' } },
    ],
    minimax_conch: [
      { id: 'minimax_aria_resonance', heroId: 'minimax_conch', zh: '海螺共鸣', en: 'Aria Resonance', icon: '🐚', costGold: 0,
        desc: '治疗/减压+24%、美德+12%、速度+2；代价：直伤-12%。签名联动：回响安抚强化。',
        descEn: 'Heal/Stress Relief +24%, Virtue +12%, SPD +2; Tradeoff: DMG -12%. Signature Hook: Echoing Soothing.',
        mods: { healPct: 24, virtueBonus: 12, spd: 2, dmgPct: -12 },
        sigHook: { type: 'heal_ward', delta: 16, label: '海螺安抚+16%', labelEn: 'Conch Soothing +16%' } },
      { id: 'minimax_sonic_breaker', heroId: 'minimax_conch', zh: '声波震荡', en: 'Sonic Breaker', icon: '🔊', costGold: 0,
        desc: '元素反应+22%、后排暴击+7%、命中+6%；代价：护甲-6%。签名联动：音浪反应增幅。',
        descEn: 'Reaction DMG +22%, Backline CRIT +7%, ACC +6; Tradeoff: PROT -6%. Signature Hook: Sonic Wave Amp.',
        mods: { reactDmgPct: 22, backCrit: 7, acc: 6, prot: -6 },
        sigHook: { type: 'rx_amp', delta: 12, label: '声波反应+12%', labelEn: 'Sonic Reaction +12%' } },
    ],
    kimi_moon: [
      { id: 'kimi_eclipse_sniper', heroId: 'kimi_moon', zh: '月蚀狙击', en: 'Eclipse Sniper', icon: '🌙', costGold: 0,
        desc: '后排暴击+8%、对标记增伤+18%、穿甲+16%；代价：最大生命-12%。签名联动：月蚀猎印。',
        descEn: 'Backline CRIT +8%, vs Marked +18%, Armor Pierce +16%; Tradeoff: Max HP -12%. Signature Hook: Eclipse Mark.',
        mods: { backCrit: 8, bonusVsMarked: 18, armorPierce: 0.16, maxHpPct: -12 },
        sigHook: { type: 'mark_hunt', delta: 18, label: '月蚀猎印+18%', labelEn: 'Eclipse Mark +18%' } },
      { id: 'kimi_silver_veil', heroId: 'kimi_moon', zh: '银辉幕纱', en: 'Silver Veil', icon: '✨', costGold: 0,
        desc: '闪避+12、抗压+16%、速度+2；代价：直伤-8%。签名联动：开局月华蓄能+1。',
        descEn: 'DODGE +12, Stress Resist +16%, SPD +2; Tradeoff: DMG -8%. Signature Hook: Opening Moonlight +1.',
        mods: { dodge: 12, stressResist: 16, spd: 2, dmgPct: -8 },
        sigHook: { type: 'burst_charge', delta: 1, label: '开局月华+1', labelEn: 'Start Moonlight +1' } },
    ],
    glm_fox: [
      { id: 'glm_spirit_hex', heroId: 'glm_fox', zh: '九尾秘咒', en: 'Spirit Hex', icon: '🦊', costGold: 0,
        desc: '元素反应+26%、命中+8、速度+2；代价：最大生命-10%。签名联动：狐火反应增幅。',
        descEn: 'Reaction DMG +26%, ACC +8, SPD +2; Tradeoff: Max HP -10%. Signature Hook: Foxfire Reaction Amp.',
        mods: { reactDmgPct: 26, acc: 8, spd: 2, maxHpPct: -10 },
        sigHook: { type: 'rx_amp', delta: 14, label: '狐火反应+14%', labelEn: 'Foxfire Reaction +14%' } },
      { id: 'glm_mirage_dancer', heroId: 'glm_fox', zh: '幻影狐步', en: 'Mirage Dancer', icon: '🏮', costGold: 0,
        desc: '闪避+14、首回合速度+3、金币+10%；代价：护甲-8%。签名联动：幻步先攻节拍。',
        descEn: 'DODGE +14, Round-1 SPD +3, Gold +10%; Tradeoff: PROT -8%. Signature Hook: Mirage Opener Tempo.',
        mods: { dodge: 14, round1Spd: 3, goldBonus: 10, prot: -8 },
        sigHook: { type: 'stance_tempo', delta: 3, label: '首回合幻步提速', labelEn: 'Round-1 Mirage Tempo' } },
    ],
    qwen_summon: [
      { id: 'qwen_swarm_architect', heroId: 'qwen_summon', zh: '机蜂矩阵', en: 'Swarm Architect', icon: '🐝', costGold: 0,
        desc: '元素反应+24%、后排命中+8、暴击+5%；代价：护甲-8%。签名联动：开局机蜂蓄能+1。',
        descEn: 'Reaction DMG +24%, Backline ACC +8, CRIT +5%; Tradeoff: PROT -8%. Signature Hook: Opening Swarm Charge +1.',
        mods: { reactDmgPct: 24, backAcc: 8, crit: 5, prot: -8 },
        sigHook: { type: 'burst_charge', delta: 1, label: '开局机蜂+1', labelEn: 'Start Swarm +1' } },
      { id: 'qwen_bulwark_drone', heroId: 'qwen_summon', zh: '护航阵列', en: 'Bulwark Drone', icon: '🛸', costGold: 0,
        desc: '最大生命+16%、护甲+10%、抗压+14%；代价：直伤-10%。签名联动：阵列支援疗愈。',
        descEn: 'Max HP +16%, PROT +10%, Stress Resist +14%; Tradeoff: DMG -10%. Signature Hook: Array Support Mending.',
        mods: { maxHpPct: 16, prot: 10, stressResist: 14, dmgPct: -10 },
        sigHook: { type: 'heal_ward', delta: 12, label: '阵列支援+12%', labelEn: 'Array Support +12%' } },
    ],
    mistral_baguette: [
      { id: 'mistral_duelist_foil', heroId: 'mistral_baguette', zh: '决斗剑客', en: 'Duelist Foil', icon: '🥖', costGold: 0,
        desc: '反击+22%、闪避+10、暴击+6%；代价：最大生命-10%。签名联动：风刃反击强化。',
        descEn: 'Riposte +22%, DODGE +10, CRIT +6%; Tradeoff: Max HP -10%. Signature Hook: Windblade Riposte Edge.',
        mods: { riposteBonus: 22, dodge: 10, crit: 6, maxHpPct: -10 },
        sigHook: { type: 'riposte_edge', delta: 22, label: '决斗反击+22%', labelEn: 'Duelist Riposte +22%' } },
      { id: 'mistral_gale_vanguard', heroId: 'mistral_baguette', zh: '疾风突袭', en: 'Gale Vanguard', icon: '💨', costGold: 0,
        desc: '首回合速度+4、直伤+14%、穿甲+15%；代价：护甲-8%。签名联动：疾风先攻节拍。',
        descEn: 'Round-1 SPD +4, DMG +14%, Armor Pierce +15%; Tradeoff: PROT -8%. Signature Hook: Gale First Strike.',
        mods: { round1Spd: 4, dmgPct: 14, armorPierce: 0.15, prot: -8 },
        sigHook: { type: 'stance_tempo', delta: 4, label: '首回合疾风突袭', labelEn: 'Round-1 Gale Rush' } },
    ],
    llama_alpaca: [
      { id: 'llama_wool_fortress', heroId: 'llama_alpaca', zh: '羊驼堡垒', en: 'Wool Fortress', icon: '🦙', costGold: 0,
        desc: '最大生命+22%、护甲+14%、流血抗+20%；代价：速度-2。签名联动：厚毛反震强化。',
        descEn: 'Max HP +22%, PROT +14%, Bleed Resist +20%; Tradeoff: SPD -2. Signature Hook: Fleece Counter Shock.',
        mods: { maxHpPct: 22, prot: 14, res_bleed: 20, spd: -2 },
        sigHook: { type: 'riposte_edge', delta: 16, label: '堡垒反震+16%', labelEn: 'Fortress Counter +16%' } },
      { id: 'llama_stampede', heroId: 'llama_alpaca', zh: '高原冲锋', en: 'Highland Stampede', icon: '⚡', costGold: 0,
        desc: '前排伤害+16%、直伤+12%、速度+2；代价：闪避-8。签名联动：开局冲锋蓄能+1。',
        descEn: 'Frontline DMG +16%, DMG +12%, SPD +2; Tradeoff: DODGE -8. Signature Hook: Opening Stampede +1.',
        mods: { frontDmgPct: 16, dmgPct: 12, spd: 2, dodge: -8 },
        sigHook: { type: 'burst_charge', delta: 1, label: '开局冲锋+1', labelEn: 'Start Stampede +1' } },
    ],
    mimo_jester: [
      { id: 'mimo_finale_virtuoso', heroId: 'mimo_jester', zh: '终曲大师', en: 'Finale Virtuoso', icon: '🎭', costGold: 0,
        desc: '直伤+16%、暴击+8%、首回合速度+3；代价：最大生命-12%。签名联动：开局终曲蓄能+1。',
        descEn: 'DMG +16%, CRIT +8%, Round-1 SPD +3; Tradeoff: Max HP -12%. Signature Hook: Opening Finale Charge +1.',
        mods: { dmgPct: 16, crit: 8, round1Spd: 3, maxHpPct: -12 },
        sigHook: { type: 'burst_charge', delta: 1, label: '开局终曲+1', labelEn: 'Start Finale +1' } },
      { id: 'mimo_ballad_soother', heroId: 'mimo_jester', zh: '夜曲抚慰', en: 'Ballad Soother', icon: '🎻', costGold: 0,
        desc: '治疗/减压+26%、抗压+16%、美德+10%；代价：直伤-14%。签名联动：乐章安抚强化。',
        descEn: 'Heal/Stress Relief +26%, Stress Resist +16%, Virtue +10%; Tradeoff: DMG -14%. Signature Hook: Nocturne Relief.',
        mods: { healPct: 26, stressResist: 16, virtueBonus: 10, dmgPct: -14 },
        sigHook: { type: 'heal_ward', delta: 18, label: '乐章减压+18%', labelEn: 'Ballad Relief +18%' } },
    ]
  };

  Object.keys(DD_HERO_SPECIALIZED_PATHS).forEach(hid => {
    DD_HERO_SPECIALIZED_PATHS[hid].forEach(p => { DD_PATH_BY_ID[p.id] = p; });
  });

  function getHeroPathsForHero(heroId) {
    const baseWanderer = DD_PATH_BY_ID.wanderer;
    const _has = Object.prototype.hasOwnProperty;
    const spec = (typeof heroId === 'string' && _has.call(DD_HERO_SPECIALIZED_PATHS, heroId))
      ? DD_HERO_SPECIALIZED_PATHS[heroId]
      : [];
    return [baseWanderer].concat(spec);
  }

  function isValidHeroPath(heroId, pathId) {
    if (typeof pathId !== 'string' || !pathId) return false;
    const _has = Object.prototype.hasOwnProperty;
    if (!_has.call(DD_PATH_BY_ID, pathId)) return false;
    const p = DD_PATH_BY_ID[pathId];
    if (!p) return false;
    return !p.heroId || p.heroId === heroId;
  }

  function resolveHeroPath(heroId, pathId) {
    if (isValidHeroPath(heroId, pathId)) return DD_PATH_BY_ID[pathId];
    return DD_PATH_BY_ID.wanderer;
  }


  // =========================================================================
  // C. HAMLET FACILITIES (DD1 / Black Reliquary Upgradeable Buildings Lv.1-5)
  // =========================================================================
  const DD_FACILITIES = [
    {
      id: 'blacksmith',
      zh: '铁匠铺（Q版镇锻）',
      en: 'Blacksmith (Town Forge)',
      icon: '⚒️',
      maxLv: 5,
      descByLv: (lv) => `强化上限 +${Math.min(5, lv)} · 镇锻Q版装备属性 +${(lv - 1) * 7}%`,
      descByLvEn: (lv) => `Enhance Cap +${Math.min(5, lv)} · Town-Crafted Gear Stats +${(lv - 1) * 7}%`,
      cost: (lv) => ({ gold: [0, 420, 1040, 2200, 4000][lv] || 4000, heirlooms: [0, 12, 28, 52, 85][lv] || 85 }),
    },
    {
      id: 'guild',
      zh: '英雄公会',
      en: 'Adventurer Guild',
      icon: '📜',
      maxLv: 5,
      descByLv: (lv) => `技能最高可升 Lv.${lv} · 升级费用 -${(lv - 1) * 10}%`,
      descByLvEn: (lv) => `Max Skill Tier Lv.${lv} · Upgrade Cost -${(lv - 1) * 10}%`,
      cost: (lv) => ({ gold: [0, 390, 940, 2000, 3640][lv] || 3640, heirlooms: [0, 12, 26, 48, 80][lv] || 80 }),
    },
    {
      id: 'sanitarium',
      zh: '疗养院 & 酒馆',
      en: 'Sanitarium & Tavern',
      icon: '🏥',
      maxLv: 5,
      descByLv: (lv) => `周目休养槽位 ${lv + 1} 个 · 怪癖/疾病/减压费用 -${(lv - 1) * 12}%`,
      descByLvEn: (lv) => `Rest Slots: ${lv + 1} · Quirk / Disease / Stress Relief Cost -${(lv - 1) * 12}%`,
      cost: (lv) => ({ gold: [0, 220, 620, 1300, 2400][lv] || 2400, heirlooms: [0, 6, 18, 34, 56][lv] || 56 }),
    },
    {
      id: 'stagecoach',
      zh: '驿站马车',
      en: 'Stagecoach',
      icon: '🐴',
      maxLv: 5,
      descByLv: (lv) => `招募英雄自带决心 Lv.${lv} · 初始正面怪癖 ${Math.min(3, 1 + Math.floor(lv / 2))} 条`,
      descByLvEn: (lv) => `Recruits Start at Resolve Lv.${lv} · ${Math.min(3, 1 + Math.floor(lv / 2))} Starting Positive Quirk(s)`,
      cost: (lv) => ({ gold: [0, 200, 580, 1220, 2250][lv] || 2250, heirlooms: [0, 6, 16, 32, 52][lv] || 52 }),
    },
  ];

  // =========================================================================
  // D. HERO MEMORIES (DD2 Altar of Hope — Permanent until Death, max 5 slots)
  // =========================================================================
  const DD_MEMORIES = [
    { id: 'mem_titan',    zh: '不灭之躯记忆', en: 'Memory of the Titan',    desc: '最大生命+14%',       descEn: 'Max HP +14%',                        mods: { maxHpPct: 14 } },
    { id: 'mem_tempest',  zh: '疾风斩影记忆', en: 'Memory of the Tempest',  desc: '速度+2/闪避+6',      descEn: 'SPD +2, DODGE +6',                   mods: { spd: 2, dodge: 6 } },
    { id: 'mem_overload', zh: '元素共鸣记忆', en: 'Memory of Overload',     desc: '元素反应伤害+25%',   descEn: 'Elemental Reaction DMG +25%',        mods: { reactDmgPct: 25 } },
    { id: 'mem_resolve',  zh: '圣光不屈记忆', en: 'Memory of Resolve',      desc: '抗死门+12%/美德+8%', descEn: 'Deathblow Resist +12%, Virtue +8%',  mods: { deathblowResist: 12, virtueBonus: 8 } },
    { id: 'mem_carnage',  zh: '屠龙凯歌记忆', en: 'Memory of Carnage',      desc: '伤害+12%/暴击+5%',   descEn: 'DMG +12%, CRIT +5%',                 mods: { dmgPct: 12, crit: 5 } },
    { id: 'mem_calm',     zh: '静心止水记忆', en: 'Memory of Still Water',  desc: '受压-18%/治疗+12%',  descEn: 'Stress -18%, Healing +12%',          mods: { stressResist: 18, healPct: 12 } },
  ];
  const DD_MEMORY_BY_ID = {};
  DD_MEMORIES.forEach(m => { DD_MEMORY_BY_ID[m.id] = m; });

  // =========================================================================
  // E. AFFILIATIONS (Black Reliquary) & PARTY BONDS (DD2 Relationships)
  // =========================================================================
  const DD_AFFILIATIONS = {
    order:  { id: 'order',  zh: '圣辉秩序', en: 'Radiant Order', icon: '', svg: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="#f5b83d" stroke="#160f0d" stroke-width="1.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/></svg>', color: '#f5b83d', auraDesc: '同阵营≥2人：全队受压-10%、美德率+6%', auraDescEn: '2+ same faction: Party Stress -10%, Virtue +6%' },
    chaos:  { id: 'chaos',  zh: '深渊异端', en: 'Abyssal Heresy', icon: '', svg: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3l7.5 9L12 21 4.5 12 12 3z" fill="#9b5de5" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="#f5d0fe"/></svg>', color: '#c48aff', auraDesc: '同阵营≥2人：全队元素反应+18%、暴击+4%', auraDescEn: '2+ same faction: Party Reaction +18%, Crit +4%' },
    wild:   { id: 'wild',   zh: '秘境自然', en: 'Wild Nature', icon: '', svg: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19C6 10.5 11.5 5 19.5 4.5 18.5 12.5 13 18 5 19z" fill="#4ad295" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/><path d="M5 19l8.5-8.5" stroke="#134e3a" stroke-width="1.6" stroke-linecap="round"/></svg>', color: '#4ad295', auraDesc: '同阵营≥2人：全队速度+1、抗性+12%', auraDescEn: '2+ same faction: Party SPD +1, Resist +12%' },
  };

  function getHeroAffiliation(heroId) {
    const orderSet = new Set(['gpt_dragon', 'claude_flame', 'kimi_moon', 'mistral_baguette']);
    const chaosSet = new Set(['ds_whale', 'grok_vamp', 'mimo_jester', 'qwen_summon', 'glm_fox']);
    if (orderSet.has(heroId)) return DD_AFFILIATIONS.order;
    if (chaosSet.has(heroId)) return DD_AFFILIATIONS.chaos;
    return DD_AFFILIATIONS.wild;
  }

  function computePartyAffiliationAura(heroes) {
    const counts = { order: 0, chaos: 0, wild: 0 };
    const list = Array.isArray(heroes) ? heroes : [];
    list.forEach(h => {
      if (!h || typeof h !== 'object') return;
      const af = getHeroAffiliation(h.id);
      counts[af.id] = (counts[af.id] || 0) + 1;
    });
    const active = [];
    const mods = { stressResist: 0, virtueBonus: 0, reactDmgPct: 0, crit: 0, spd: 0, resAll: 0 };
    if (counts.order >= 2) {
      active.push(DD_AFFILIATIONS.order);
      mods.stressResist += 10; mods.virtueBonus += 6;
    }
    if (counts.chaos >= 2) {
      active.push(DD_AFFILIATIONS.chaos);
      mods.reactDmgPct += 18; mods.crit += 4;
    }
    if (counts.wild >= 2) {
      active.push(DD_AFFILIATIONS.wild);
      mods.spd += 1; mods.resAll += 12;
    }
    return { active, mods, counts };
  }

  function bondKey(uidA, uidB) {
    return uidA < uidB ? `${uidA}__${uidB}` : `${uidB}__${uidA}`;
  }

  function getBondLevel(bondsMap, uidA, uidB) {
    if (!bondsMap || typeof bondsMap !== 'object' || !uidA || !uidB || uidA === uidB) return 0;
    const k = bondKey(String(uidA), String(uidB));
    if (!Object.prototype.hasOwnProperty.call(bondsMap, k)) return 0;
    const v = Number(bondsMap[k]);
    return Number.isFinite(v) ? Math.max(-10, Math.min(10, v)) : 0;
  }

  function adjustBond(bondsMap, uidA, uidB, delta) {
    if (!bondsMap || typeof bondsMap !== 'object' || !uidA || !uidB || uidA === uidB) return 0;
    const k = bondKey(String(uidA), String(uidB));
    const cur = getBondLevel(bondsMap, uidA, uidB);
    const d = Number(delta);
    const next = Math.max(-10, Math.min(10, cur + (Number.isFinite(d) ? d : 0)));
    bondsMap[k] = next;
    return next;
  }

  // =========================================================================
  // CAMPING SKILLS (12-Point Respite + Night Ambush Prevention)
  // =========================================================================
  const DD_CAMP_SKILLS = [
    { id: 'camp_watch',   zh: '守夜警戒', en: 'Night Watch', icon: '👁️', cost: 4, desc: '彻底防止本次扎营触发「夜间伏击战」，全队先攻+2（下4战）', descEn: 'Prevents Night Ambush during this camp; party SPD +2 (next 4 battles)', preventAmbush: true, buff: { spd: 2, battles: 4 } },
    { id: 'camp_feast',   zh: '战地炊事', en: 'Field Feast', icon: '🍖', cost: 3, desc: '全队恢复 35% 最大生命，并清除重伤减益', descEn: 'Party heals 35% Max HP and clears Severe Injury', healPct: 0.35, cureInjury: true },
    { id: 'camp_song',    zh: '篝火歌谣', en: 'Hearth Ballad', icon: '🎵', cost: 3, desc: '全队压力 -28，并增进队友羁绊 +1', descEn: 'Party Stress -28 and increases party Bond +1', stressHeal: 28, bondDelta: 1 },
    { id: 'camp_sharpen', zh: '磨刃祝圣', en: 'Whet & Bless', icon: '⚔️', cost: 4, desc: '全队下 4 场战斗伤害 +18%、暴击 +8%', descEn: 'Party DMG +18% and CRIT +8% for next 4 battles', buff: { dmgPct: 18, crit: 8, battles: 4 } },
    { id: 'camp_elem',    zh: '炉火冥想', en: 'Ember Meditation', icon: '⚡', cost: 3, desc: '全队下 4 场战斗元素反应伤害 +30%、火把 +25', descEn: 'Party Reaction DMG +30% (next 4 battles) and Torch +25', torch: 25, buff: { reactDmgPct: 30, battles: 4 } },
    { id: 'camp_clinic',  zh: '战地驱疫', en: 'Field Triage', icon: '🧪', cost: 3, desc: '治愈全队所有疾病，并额外回复 15% 生命', descEn: 'Cures all party Diseases and restores 15% Max HP', cureDisease: true, healPct: 0.15 },
  ];

  // =========================================================================
  // CURIO x PROVISIONING INTERACTIONS (DD1 / Black Reliquary)
  // =========================================================================
  const DD_CURIO_SUPPLY_INTERACTIONS = {
    holy_water: {
      zh: '💧 圣水净化',
      en: '💧 Purify (Holy Water)',
      effectDesc: '净化奇物邪气：全队减压 16，并有 65% 概率赋予 1 条正面怪癖 + 传家宝×2 + 金币 45',
      effectDescEn: 'Purify taint: Party -16 Stress, 65% chance for +1 Positive Quirk, +2 Heirlooms & 45G',
      apply: (ctx) => ({ stressDelta: -16, grantPosQuirk: 0.65, heirlooms: 2, gold: 45, msg: '💧 圣水净化了奇物！全队减压 16，获得传家宝×2、金币 45。', msgEn: '💧 Holy Water purified the curio! Party -16 Stress, +2 Heirlooms & 45G.' }),
    },
    skeleton_key: {
      zh: '🔑 钥匙启封',
      en: '🔑 Unlock (Skeleton Key)',
      effectDesc: '安全开启秘锁：必得高阶装备×1 + 金币 95 + 传家宝×2，零陷阱风险',
      effectDescEn: 'Unlock safely: Guaranteed Elite Gear ×1, 95G & +2 Heirlooms with zero trap risk',
      apply: (ctx) => ({ guaranteedLoot: true, gold: 95, heirlooms: 2, msg: '🔑 万能钥匙无损开启暗格！获得高阶装备与 95 金币、传家宝×2。', msgEn: '🔑 Skeleton Key cleanly unlocked the cache! Elite Gear, 95G & +2 Heirlooms.' }),
    },
    herb: {
      zh: '🌿 草药驱腐',
      en: '🌿 Cleanse (Herbs)',
      effectDesc: '中和奇物毒素：全队回复 24% 生命并治愈疾病，获金币 40',
      effectDescEn: 'Neutralize rot: Party restores 24% Max HP, cures Diseases & gains 40G',
      apply: (ctx) => ({ healPct: 0.24, cureDisease: true, gold: 40, msg: '🌿 草药中和了腐败气息！全队回血 24% 并驱散疾病。', msgEn: '🌿 Herbs neutralized the rot! Party restored 24% HP and cured Diseases.' }),
    },
    torch: {
      zh: '🔥 火把焚净',
      en: '🔥 Burn Clean (Torch)',
      effectDesc: '焚烧污秽残骸：火把+15、全队减压 14，清除随机 1 条负面怪癖（50%）+ 金币 35',
      effectDescEn: 'Incinerate filth: Torch +15, Party -14 Stress, 50% remove 1 Negative Quirk & 35G',
      apply: (ctx) => ({ torchDelta: 15, stressDelta: -14, removeNegQuirk: 0.5, gold: 35, msg: '🔥 烈焰焚尽污秽！火把+15、全队减压 14，获得金币 35。', msgEn: '🔥 Flame burned away the filth! Torch +15, Party -14 Stress & 35G.' }),
    },
    bandage: {
      zh: '🩹 绷带防护',
      en: '🩹 Wrap Hands (Bandage)',
      effectDesc: '安全搜刮带刺遗骸：无流血伤害，获得金币 75 + 矿石×2 + 传家宝×1',
      effectDescEn: 'Loot barbed remains safely: Zero Bleed, +75G, +2 Ore & +1 Heirloom',
      apply: (ctx) => ({ gold: 75, ore: 2, heirlooms: 1, msg: '🩹 绷带隔绝了利刺！安全搜刮 75 金币、矿石×2、传家宝×1。', msgEn: '🩹 Bandage shielded your hands! Safely looted 75G, +2 Ore & +1 Heirloom.' }),
    },
  };

  // =========================================================================
  // AGGREGATE HERO PROGRESSION MODIFIERS (Quirks + Diseases + Path + Memories)
  // =========================================================================
  function computeHeroProgressionMods(hero) {
    const out = {
      maxHpPct: 0, dmgPct: 0, frontDmgPct: 0, backCrit: 0, backAcc: 0,
      crit: 0, acc: 0, dodge: 0, prot: 0, spd: 0,
      round1Spd: 0, round1Crit: 0,
      reactDmgPct: 0, stressResist: 0, virtueBonus: 0, deathblowResist: 0,
      healPct: 0, healInPct: 0, goldBonus: 0, riposteBonus: 0, bonusVsMarked: 0,
      lowLightDmg: 0, lowLightSpd: 0, lowLightStressVuln: 0,
      highLightStressRes: 0, highLightAcc: 0,
      res_bleed: 0, res_blight: 0, stressPerTurn: 0,
      armorPierce: 0, sigHook: null,
    };
    const _has = Object.prototype.hasOwnProperty;
    const _own = (map, k) => (map && typeof k === 'string' && _has.call(map, k)) ? map[k] : null;
    const addMods = (m) => {
      if (!m || typeof m !== 'object') return;
      Object.entries(m).forEach(([k, v]) => {
        if (typeof v === 'number' && Number.isFinite(v) && _has.call(out, k)) out[k] += v;
      });
    };
    // Path (hero-scoped specialized paths + legacy generic fallback)
    const pathKey = (hero && typeof hero.heroPath === 'string') ? hero.heroPath : 'wanderer';
    const heroId = (hero && typeof hero.id === 'string') ? hero.id : '';
    const pathObj = resolveHeroPath(heroId, pathKey);
    if (pathObj) {
      addMods(pathObj.mods);
      if (pathObj.sigHook && typeof pathObj.sigHook === 'object') {
        out.sigHook = Object.assign({}, pathObj.sigHook);
      }
    }
    // Pos Quirks
    (Array.isArray(hero && hero.posQuirks) ? hero.posQuirks : []).forEach(q => {
      if (!q) return;
      const def = _own(DD_QUIRK_BY_ID, typeof q === 'string' ? q : q.id);
      if (def) addMods(def.mods);
    });
    // Neg Quirks
    (Array.isArray(hero && hero.negQuirks) ? hero.negQuirks : []).forEach(q => {
      if (!q) return;
      const def = _own(DD_QUIRK_BY_ID, typeof q === 'string' ? q : q.id);
      if (def) addMods(def.mods);
    });
    // Diseases
    (Array.isArray(hero && hero.diseases) ? hero.diseases : []).forEach(d => {
      if (!d) return;
      const def = _own(DD_QUIRK_BY_ID, typeof d === 'string' ? d : d.id);
      if (def) addMods(def.mods);
    });
    // Memories
    (Array.isArray(hero && hero.memories) ? hero.memories : []).forEach(mid => {
      const def = _own(DD_MEMORY_BY_ID, mid);
      if (def) addMods(def.mods);
    });
    return out;
  }

  function rollRandomQuirk(list, existingIds, rng) {
    if (!Array.isArray(list) || !list.length) return null;
    const r = typeof rng === 'function' ? rng : Math.random;
    const ex = Array.isArray(existingIds) ? existingIds : [];
    const pool = list.filter(x => x && x.id && !ex.includes(x.id));
    if (!pool.length) return null;
    return pool[Math.floor(r() * pool.length)];
  }

  const DD_CURIO_PREFERRED_MAP = {
    runestone_altar: ['holy_water', 'torch'],
    yaga_cauldron: ['herb', 'bandage'],
    frozen_longship: ['skeleton_key', 'torch'],
    standing_stones: ['holy_water', 'torch'],
    fairy_ring: ['herb', 'holy_water'],
    peat_cairn: ['holy_water', 'torch'],
    bronze_oracle: ['torch', 'holy_water'],
    canopic_shrine: ['skeleton_key', 'bandage'],
    styx_basin: ['holy_water', 'herb'],
    clay_tablet_pedestal: ['torch', 'holy_water'],
    asura_brazier: ['torch', 'holy_water'],
    naga_treasury: ['skeleton_key', 'bandage'],
    torii_shrine: ['holy_water', 'torch'],
    paper_lantern: ['torch', 'holy_water'],
    katana_rack: ['bandage', 'holy_water'],
    obsidian_altar: ['holy_water', 'torch'],
    jade_cenote: ['holy_water', 'herb'],
    sun_calendar: ['skeleton_key', 'torch'],
    necronomicon_lectern: ['torch', 'holy_water'],
    star_idol: ['holy_water', 'torch'],
    abyssal_prism: ['skeleton_key', 'holy_water'],
  };

  function getCurioPreferredSupplies(curioObj) {
    if (curioObj && curioObj.id && Object.prototype.hasOwnProperty.call(DD_CURIO_PREFERRED_MAP, curioObj.id)) {
      return DD_CURIO_PREFERRED_MAP[curioObj.id].slice();
    }
    const name = String((curioObj && (curioObj.zh_name || curioObj.name || '')) || '');
    const desc = String((curioObj && curioObj.desc) || '');
    const text = name + ' ' + desc;
    if (/祭坛|神像|石碑|圣坛|神龛|圣泉|圣杯|雕像|法阵|方尖碑|碑|altar|shrine|statue|idol|obelisk|basin|stones|cairn/i.test(text)) return ['holy_water', 'torch'];
    if (/宝箱|箱|棺|匣|宝库|遗物|锁|罐|骨灰|瓮|盒|chest|coffin|vault|treasury|urn|canopic|longship|prism/i.test(text)) return ['skeleton_key', 'bandage'];
    if (/釜|锅|尸|腐|毒|网|菇|血|肉|巢|藤|沼|骸|cauldron|corpse|rot|blight|mushroom|fairy|cenote|nest/i.test(text)) return ['herb', 'bandage'];
    if (/书|卷|典|籍|架|烛|灯|火|炉|炭|壁画|book|scroll|tome|lectern|lantern|brazier|tablet|oracle/i.test(text)) return ['torch', 'holy_water'];
    return ['holy_water', 'skeleton_key'];
  }

  const DD_SUPPLY_LABELS = {
    holy_water:   { zh: '圣水',     en: 'Holy Water' },
    skeleton_key: { zh: '万能钥匙', en: 'Skeleton Key' },
    bandage:      { zh: '绷带',     en: 'Bandage' },
    herb:         { zh: '草药',     en: 'Medicinal Herbs' },
    torch:        { zh: '火把',     en: 'Torch' },
  };

  function _isCurioEn(forceEn) {
    if (typeof forceEn === 'boolean') return forceEn;
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (typeof localStorage !== 'undefined') {
        const st = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (st) return /^en/i.test(st);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function resolveCurioSupplyOutcome(curioObj, supplyKey, curioMemory, forceEn) {
    const _en = _isCurioEn(forceEn);
    const cid = (curioObj && curioObj.id) ? String(curioObj.id) : '';
    const sk = String(supplyKey || '');
    const prefs = getCurioPreferredSupplies(curioObj);
    const isMatched = prefs.includes(sk);
    const matrix = (global && global.DD_CURIO_SUPPLY_MATRIX) || {};
    const entry = (cid && Object.prototype.hasOwnProperty.call(matrix, cid)) ? matrix[cid] : null;
    const _safeCid = cid && cid !== '__proto__' && cid !== 'constructor' && cid !== 'prototype' && !(cid in Object.prototype);
    const _safeSk = sk && sk !== '__proto__' && sk !== 'constructor' && sk !== 'prototype' && !(sk in Object.prototype);
    if (curioMemory && typeof curioMemory === 'object' && _safeCid) {
      if (!Object.prototype.hasOwnProperty.call(curioMemory, cid) || !curioMemory[cid] || typeof curioMemory[cid] !== 'object') {
        curioMemory[cid] = { optimal: null, wrongTried: [] };
      }
      if (isMatched && _safeSk) {
        curioMemory[cid].optimal = sk;
      } else if (_safeSk) {
        if (!Array.isArray(curioMemory[cid].wrongTried)) curioMemory[cid].wrongTried = [];
        if (!curioMemory[cid].wrongTried.includes(sk)) curioMemory[cid].wrongTried.push(sk);
      }
    }
    if (isMatched) {
      const _inter = (_safeSk && Object.prototype.hasOwnProperty.call(DD_CURIO_SUPPLY_INTERACTIONS, sk)) ? DD_CURIO_SUPPLY_INTERACTIONS[sk] : null;
      const base = (_inter && typeof _inter.apply === 'function')
        ? _inter.apply({})
        : {};
      const opt = (entry && entry.optimalSupplyRewards) ? entry.optimalSupplyRewards : {};
      return {
        matched: true,
        backlash: false,
        gold: Math.max(Number(base.gold) || 0, Number(opt.gold) || 0),
        ore: Math.max(Number(base.ore) || 0, Number(opt.ore) || 0),
        heirlooms: Math.max(Number(base.heirlooms) || 0, Number(opt.heirlooms) || 0),
        stressDelta: (typeof opt.stressDelta === 'number') ? opt.stressDelta : (Number(base.stressDelta) || -10),
        healPct: Math.max(Number(base.healPct) || 0, Number(opt.healPct) || 0),
        hpPct: 0,
        torchDelta: Math.max(Number(base.torchDelta) || 0, Number(opt.torchDelta) || 0),
        cureDisease: Boolean(base.cureDisease || opt.cureDisease),
        guaranteedLoot: Boolean(base.guaranteedLoot || opt.guaranteedLoot),
        grantPosQuirk: Number(base.grantPosQuirk) || 0,
        removeNegQuirk: Number(base.removeNegQuirk) || 0,
        msgZh: opt.msgZh || base.msg || '✨ 对口补给触发奇物最佳回报！',
        msgEn: opt.msgEn || base.msgEn || '✨ Optimal supply yielded high curio rewards!',
        msg: _en ? (opt.msgEn || base.msgEn || '✨ Optimal supply yielded high curio rewards!') : (opt.msgZh || base.msg || '✨ 对口补给触发奇物最佳回报！'),
      };
    }
    const wrong = (entry && entry.wrongSupplyEffects)
      ? entry.wrongSupplyEffects
      : { stressDelta: 14, hpPct: -0.08, torchDelta: -10, msgZh: '⚠️ 错配补给触发奇物反噬！全队受惊失血！', msgEn: 'Wrong supply triggered a curio backlash! Party wounded and shaken!' };
    return {
      matched: false,
      backlash: true,
      gold: 0,
      ore: 0,
      heirlooms: 0,
      stressDelta: Math.max(8, Number(wrong.stressDelta) || 14),
      healPct: 0,
      hpPct: Math.min(-0.05, Number(wrong.hpPct) || -0.08),
      torchDelta: Math.min(0, Number(wrong.torchDelta) || 0),
      cureDisease: false,
      guaranteedLoot: false,
      grantPosQuirk: 0,
      removeNegQuirk: 0,
      msgZh: '⚠️ [错配反噬] ' + (wrong.msgZh || '补给错配触发奇物反噬！'),
      msgEn: '⚠️ [Backlash] ' + (wrong.msgEn || 'Wrong supply triggered a curio backlash!'),
      msg: _en ? ('⚠️ [Backlash] ' + (wrong.msgEn || 'Wrong supply triggered a curio backlash!')) : ('⚠️ [错配反噬] ' + (wrong.msgZh || '补给错配触发奇物反噬！')),
    };
  }

  function recommendCurioInteraction(curioObj, supplies, forceEn) {
    const preferred = getCurioPreferredSupplies(curioObj);
    const bag = (supplies && typeof supplies === 'object') ? supplies : {};
    let availableMatch = null;
    for (let i = 0; i < preferred.length; i++) {
      const key = preferred[i];
      const cnt = Number(Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : 0);
      if (Number.isFinite(cnt) && cnt > 0) { availableMatch = key; break; }
    }
    const primary = preferred[0] || 'holy_water';
    const hasPreferred = Boolean(availableMatch);
    const riskLevel = hasPreferred ? 'safe' : 'risky';
    const info = DD_SUPPLY_LABELS[availableMatch || primary] || { zh: primary, en: primary };
    const tipZh = hasPreferred ? `推荐使用「${info.zh}」安全净化/开启奇物` : `背包缺少「${info.zh}」，徒手触碰存在风险`;
    const tipEn = hasPreferred ? `Use ${info.en} for a safe curio interaction` : `Missing ${info.en}; bare-handed interaction is risky`;
    return { preferredSupply: primary, preferredList: preferred, hasPreferred, availableMatch, riskLevel, tipZh, tipEn, tip: forceEn ? tipEn : tipZh };
  }


  const DD_VIRTUES_EXP = [
    { id: 'stalwart',   zh: '坚毅', en: 'Stalwart',   desc: '抗压+20%，护甲+8%，速度+1',         descEn: 'Stress Res +20%, PROT +8%, SPD +1',                   stressMod: -20, prot: 8, spd: 1 },
    { id: 'courageous', zh: '无畏', en: 'Courageous', desc: '伤害+8%，速度+2，抗压+20%，全队减压', descEn: 'DMG +8%, SPD +2, Stress Res +20%, Party Stress Heal', stressMod: -20, spd: 2, dmgPct: 8 },
    { id: 'focused',    zh: '专注', en: 'Focused',    desc: '暴击+10%，伤害+10%，抗压+10%',       descEn: 'CRIT +10%, DMG +10%, Stress Res +10%',                crit: 10, dmgPct: 10, stressMod: -10 },
    { id: 'powerful',   zh: '强力', en: 'Powerful',   desc: '伤害+14%，暴击+5%，抗压+10%',        descEn: 'DMG +14%, CRIT +5%, Stress Res +10%',                 dmgPct: 14, crit: 5, stressMod: -10 },
    { id: 'vigorous',   zh: '活力', en: 'Vigorous',   desc: '伤害+8%，护甲+4%，速度+2，抗压+15%',  descEn: 'DMG +8%, PROT +4%, SPD +2, Stress Res +15%',          dmgPct: 8, prot: 4, spd: 2, stressMod: -15 },
  ];
  const DD_AFFLICTIONS_EXP = [
    { id: 'paranoid',  zh: '偏执', en: 'Paranoid',  desc: '伤害-10%，暴击-3%，闪避-5，受压+20%',            descEn: 'DMG -10%, CRIT -3%, DODGE -5, Stress +20%',                dodge: -5, dmgPct: -10, crit: -3, stressMod: 20 },
    { id: 'fearful',   zh: '恐惧', en: 'Fearful',   desc: '伤害-15%，暴击-3%，速度-2，受压+20%',            descEn: 'DMG -15%, CRIT -3%, SPD -2, Stress +20%',                  dmgPct: -15, crit: -3, spd: -2, dodge: -4, stressMod: 20 },
    { id: 'abusive',   zh: '暴躁', en: 'Abusive',   desc: '伤害+12%，闪避-10，受压+25%，易向队友施压',        descEn: 'DMG +12%, DODGE -10, Stress +25%, Barks at Allies',        dmgPct: 12, dodge: -10, stressMod: 25 },
    { id: 'hopeless',  zh: '绝望', en: 'Hopeless',  desc: '伤害-15%，暴击-5%，闪避-5，速度-2，受压+25%',      descEn: 'DMG -15%, CRIT -5%, DODGE -5, SPD -2, Stress +25%',        dmgPct: -15, crit: -5, dodge: -5, spd: -2, stressMod: 25 },
    { id: 'masochist', zh: '受虐', en: 'Masochist', desc: '伤害-12%，暴击-3%，闪避-6，速度-1，受压+24%',      descEn: 'DMG -12%, CRIT -3%, DODGE -6, SPD -1, Stress +24%',        dmgPct: -12, crit: -3, dodge: -6, spd: -1, stressMod: 24 },
  ];

  function rollResolveCheck(hero, virtueChance, rng) {
    const r = typeof rng === 'function' ? rng : Math.random;
    const rawVc = Number(virtueChance != null ? virtueChance : 25);
    const vc = Math.max(5, Math.min(75, Number.isFinite(rawVc) ? rawVc : 25));
    const safeU = () => { const v = Number(r()); return Number.isFinite(v) ? Math.max(0, Math.min(0.999999, v)) : 0.5; };
    const isVirtue = (safeU() * 100) < vc;
    const pool = isVirtue ? DD_VIRTUES_EXP : DD_AFFLICTIONS_EXP;
    const picked = pool[Math.floor(safeU() * pool.length)] || pool[0];
    const state = Object.assign({
      type: isVirtue ? 'virtue' : 'affliction',
    }, picked);
    if (hero) {
      hero.resolveState = state;
      if (isVirtue) {
        const curS = (typeof hero.stress === 'number' && Number.isFinite(hero.stress)) ? Math.max(0, hero.stress) : 45;
        hero.stress = Math.min(curS, 45);
      }
    }
    return state;
  }

  global.DDSystems = {
    DD_POS_QUIRKS,
    DD_NEG_QUIRKS,
    DD_DISEASES,
    DD_QUIRK_BY_ID,
    DD_HERO_PATHS,
    DD_HERO_SPECIALIZED_PATHS,
    DD_PATH_BY_ID,
    getHeroPathsForHero,
    isValidHeroPath,
    resolveHeroPath,
    DD_FACILITIES,
    computeMaterialGoldOffset: function computeMaterialGoldOffset(goldCost, reqHeirlooms, reqOre, state) {
      const gCost = Math.max(0, Math.round(Number(goldCost) || 0));
      const hReq = Math.max(0, Math.round(Number(reqHeirlooms) || 0));
      const oReq = Math.max(0, Math.round(Number(reqOre) || 0));
      const curGold = Math.max(0, Math.floor(Number(state && state.gold) || 0));
      const curHl = Math.max(0, Math.floor(Number(state && state.heirlooms) || 0));
      const curOre = Math.max(0, Math.floor(Number(state && state.forgeOre) || 0));
      const hasBaseMats = curHl >= hReq && curOre >= oReq;
      if (curGold >= gCost) {
        return { affordable: hasBaseMats, goldPay: gCost, extraHeirlooms: 0, extraOre: 0, offsetGold: 0, shortfallGold: 0, totalHeirlooms: hReq, totalOre: oReq };
      }
      const shortfall = gCost - curGold;
      const maxOffset = Math.floor(gCost * 0.50);
      const targetOffset = Math.min(shortfall, maxOffset);
      let hlUsed = 0, oreUsed = 0, covered = 0;
      if (hasBaseMats && targetOffset > 0) {
        const surplusHl = Math.max(0, curHl - hReq);
        const surplusOre = Math.max(0, curOre - oReq);
        const needHlFloor = Math.min(surplusHl, Math.floor(targetOffset / 70));
        hlUsed = needHlFloor;
        covered = hlUsed * 70;
        let rem = Math.max(0, targetOffset - covered);
        if (rem > 0 && surplusOre > 0) {
          oreUsed = Math.min(surplusOre, Math.ceil(rem / 20));
          covered += oreUsed * 20;
          rem = Math.max(0, targetOffset - covered);
        }
        if (rem > 0 && hlUsed < surplusHl) {
          hlUsed += 1;
          covered += 70;
        }
      }
      const offsetGold = Math.min(targetOffset, covered);
      const goldPay = Math.max(0, gCost - offsetGold);
      const affordable = hasBaseMats && curGold >= goldPay && curHl >= (hReq + hlUsed) && curOre >= (oReq + oreUsed);
      return {
        affordable,
        goldPay,
        extraHeirlooms: hlUsed,
        extraOre: oreUsed,
        offsetGold,
        shortfallGold: Math.max(0, goldPay - curGold),
        totalHeirlooms: hReq + hlUsed,
        totalOre: oReq + oreUsed,
      };
    },
    DD_MEMORIES,
    DD_MEMORY_BY_ID,
    DD_AFFILIATIONS,
    DD_VIRTUES_EXP,
    DD_AFFLICTIONS_EXP,
    DD_CAMP_SKILLS,
    DD_CURIO_SUPPLY_INTERACTIONS,
    getHeroAffiliation,
    computePartyAffiliationAura,
    bondKey,
    getBondLevel,
    adjustBond,
    computeHeroProgressionMods,
    rollRandomQuirk,
    rollResolveCheck,
    getCurioPreferredSupplies,
    recommendCurioInteraction,
    playTaskCompleteSfx,
  };
  let _ddSfxCtx = null;
  function playTaskCompleteSfx(isMuted) {
    if (isMuted || typeof global === 'undefined') return false;
    try {
      const engine = global.DDAudioSfx || global.DDAudioSFX;
      if (engine && typeof engine.playSfx === 'function') {
        engine.playSfx('bounty_complete');
      } else {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) {
          if (!_ddSfxCtx || _ddSfxCtx.state === 'closed') _ddSfxCtx = new AC();
          if (_ddSfxCtx.state === 'suspended' && typeof _ddSfxCtx.resume === 'function') _ddSfxCtx.resume().catch(() => {});
        }
      }
      global.__DD_LAST_SFX__ = { type: 'task_complete', ts: Date.now() };
      return true;
    } catch (_) {
      return false;
    }
  }
  global.playTaskCompleteSfx = playTaskCompleteSfx;

  const _EQ_FILTER_STORAGE_KEY = 'dd_equip_filters_v1';
  const _EQ_FILTER_DEFAULTS = { cat: 'all', region: 'all', source: 'all', sort: 'rarity', q: '', vRegion: 'all', vSlot: 'all', vSource: 'all' };
  let _eqFilterCache = null;
  function loadSessionEquipFilters() {
    if (!_eqFilterCache) {
      let saved = null;
      try { saved = JSON.parse((global.sessionStorage && global.sessionStorage.getItem(_EQ_FILTER_STORAGE_KEY)) || 'null'); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      _eqFilterCache = Object.assign({}, _EQ_FILTER_DEFAULTS, (saved && typeof saved === 'object') ? saved : {});
    }
    return Object.assign({}, _eqFilterCache);
  }
  function saveSessionEquipFilters(patch) {
    _eqFilterCache = Object.assign(loadSessionEquipFilters(), (patch && typeof patch === 'object') ? patch : {});
    try { if (global.sessionStorage) global.sessionStorage.setItem(_EQ_FILTER_STORAGE_KEY, JSON.stringify(_eqFilterCache)); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return _eqFilterCache;
  }
  global.loadSessionEquipFilters = loadSessionEquipFilters;
  global.saveSessionEquipFilters = saveSessionEquipFilters;

  let _stageRectCache = null;
  let _stageRectRaf = 0;
  function invalidateStageRectSnap() { _stageRectCache = null; }
  function getStageRectSnap(doc) {
    if (_stageRectCache) return _stageRectCache;
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d) return null;
    const vp = d.getElementById('stageViewport');
    const layer = d.getElementById('stageCalloutLayer');
    if (!vp || !layer) return null;
    const vRect = vp.getBoundingClientRect();
    const units = Object.create(null);
    const nodes = d.querySelectorAll('[data-unit-uid]');
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const uid = n.dataset && n.dataset.unitUid;
      if (uid) units[uid] = { el: n, rect: n.getBoundingClientRect() };
    }
    _stageRectCache = { vp, layer, vRect, units };
    if (!_stageRectRaf) {
      const clear = () => { _stageRectCache = null; _stageRectRaf = 0; };
      if (typeof global.requestAnimationFrame === 'function') _stageRectRaf = global.requestAnimationFrame(clear);
      else _stageRectRaf = setTimeout(clear, 16);
    }
    return _stageRectCache;
  }
  global.getStageRectSnap = getStageRectSnap;
  global.invalidateStageRectSnap = invalidateStageRectSnap;

  function computeCampAndBondReadiness(party, bondsMap, opts) {
    const isEn = !!(opts && opts.forceEn);
    const heroes = Array.isArray(party) ? party.filter(Boolean) : [];
    const auraRes = (typeof computePartyAffiliationAura === 'function') ? computePartyAffiliationAura(heroes) : { active: [] };
    const activeAuras = Array.isArray(auraRes && auraRes.active) ? auraRes.active : [];

    let topBondPair = null;
    for (let i = 0; i < heroes.length; i++) {
      for (let j = i + 1; j < heroes.length; j++) {
        const a = heroes[i], b = heroes[j];
        const aId = a.id || a.templateId || a.uid || '';
        const bId = b.id || b.templateId || b.uid || '';
        if (!aId || !bId) continue;
        const lv = (typeof getBondLevel === 'function') ? getBondLevel(bondsMap || {}, aId, bId) : 0;
        if (!topBondPair || lv > topBondPair.level) {
          topBondPair = {
            aId, bId,
            aName: String(a.zh_name || a.name || aId),
            bName: String(b.zh_name || b.name || bId),
            level: lv
          };
        }
      }
    }

    let totalStress = 0, maxStress = 0, totalHpPct = 0, minHpPct = 1;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const _rawSt = Number(h.stress);
      const st = Number.isFinite(_rawSt) ? Math.max(0, Math.min(200, _rawSt)) : 0;
      const _rawMhp = Number(h.maxHp || (h.stats && h.stats.maxHp));
      const mhp = (Number.isFinite(_rawMhp) && _rawMhp > 0) ? _rawMhp : 1;
      const _rawHp = (h.hp != null) ? Number(h.hp) : mhp;
      const hp = Number.isFinite(_rawHp) ? Math.max(0, Math.min(mhp, _rawHp)) : mhp;
      const pct = Math.min(1, hp / mhp);
      totalStress += st;
      if (st > maxStress) maxStress = st;
      totalHpPct += pct;
      if (pct < minHpPct) minHpPct = pct;
    }
    const n = Math.max(1, heroes.length);
    const avgStress = Math.round(totalStress / n);
    const avgHpPct = Math.round((totalHpPct / n) * 100);

    let campPriority = 'buff_camp';
    let campZh = '🔥 营火建议：全队健康，优先开启暴击/加速进攻增益与防夜袭';
    let campEn = '🔥 Camp Advice: Party healthy — prioritize Crit/Speed buffs & Ambush Prevention';
    if (maxStress >= 110 || avgStress >= 65) {
      campPriority = 'stress_camp';
      campZh = `🧠 营火建议：最高压力 ${maxStress}，优先释放全队减压技稳定理智`;
      campEn = `🧠 Camp Advice: Peak Stress ${maxStress} — prioritize party Stress Relief skills`;
    } else if (minHpPct <= 0.35 || avgHpPct <= 65) {
      campPriority = 'heal_camp';
      campZh = `💚 营火建议：队均血量 ${avgHpPct}%，优先包扎回血并吃满干粮`;
      campEn = `💚 Camp Advice: Avg HP ${avgHpPct}% — prioritize Camp Heals & Feast`;
    }

    const bondTxtZh = (topBondPair && topBondPair.level > 0)
      ? `💞 最高羁绊：${topBondPair.aName}×${topBondPair.bName}(Lv.${topBondPair.level})`
      : '💞 羁绊培养中（同队出征可解锁连携增益）';
    const bondTxtEn = (topBondPair && topBondPair.level > 0)
      ? `💞 Top Bond: ${topBondPair.aName}×${topBondPair.bName} (Lv.${topBondPair.level})`
      : '💞 Bonds building (embark together to unlock synergies)';

    return {
      activeAuras,
      auraCount: activeAuras.length,
      topBondPair,
      avgStress,
      maxStress,
      avgHpPct,
      campPriority,
      campZh,
      campEn,
      summaryZh: `${campZh} · ${bondTxtZh}`,
      summaryEn: `${campEn} · ${bondTxtEn}`,
      summaryText: isEn ? `${campEn} · ${bondTxtEn}` : `${campZh} · ${bondTxtZh}`
    };
  }
  global.computeCampAndBondReadiness = computeCampAndBondReadiness;
  function computeSanitariumTreatmentPlan(roster, gold, opts) {
    const isEn = !!(opts && opts.forceEn);
    const list = Array.isArray(roster) ? roster.filter(Boolean) : [];
    const rawGold = Number(gold);
    const budget = Number.isFinite(rawGold) ? Math.max(0, Math.min(1e9, Math.floor(rawGold))) : 0;
    const rawSlots = Number(opts && opts.maxSlots);
    const maxSlots = Number.isFinite(rawSlots) ? Math.max(1, Math.min(4, Math.floor(rawSlots))) : 3;
    const costs = { disease: 180, locked_neg: 200, neg_quirk: 140, lock_pos: 260 };
    const tasks = [];

    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const uid = String(h.uid || h.id || ('hero_' + i));
      const name = String(h.zh_name || h.name || h.id || uid);
      const diseases = Array.isArray(h.diseases) ? h.diseases.filter(Boolean) : [];
      const negs = Array.isArray(h.negQuirks) ? h.negQuirks.filter(Boolean) : [];
      const pos = Array.isArray(h.posQuirks) ? h.posQuirks.filter(Boolean) : [];

      for (let di = 0; di < diseases.length; di++) {
        const d = diseases[di];
        const dName = typeof d === 'string' ? d : String(d.zh || d.name || d.id || 'Disease');
        tasks.push({
          uid, heroName: name, kind: 'disease', targetName: dName,
          priority: 100, cost: costs.disease,
          labelZh: `🩺 治愈疾病「${dName}」`,
          labelEn: `🩺 Cure Disease [${dName}]`
        });
      }
      for (let ni = 0; ni < negs.length; ni++) {
        const nq = negs[ni];
        const locked = !!(nq && typeof nq === 'object' && nq.locked);
        const qName = typeof nq === 'string' ? nq : String(nq.zh || nq.name || nq.id || 'Quirk');
        tasks.push({
          uid, heroName: name, kind: locked ? 'locked_neg' : 'neg_quirk', targetName: qName,
          priority: locked ? 82 : 64, cost: locked ? costs.locked_neg : costs.neg_quirk,
          labelZh: `${locked ? '🔒 清除固化负癖' : '🧹 清除负面怪癖'}「${qName}」`,
          labelEn: `${locked ? '🔒 Purge Locked Quirk' : '🧹 Remove Neg Quirk'} [${qName}]`
        });
      }
      for (let pi = 0; pi < pos.length; pi++) {
        const pq = pos[pi];
        if (pq && typeof pq === 'object' && pq.locked) continue;
        const qName = typeof pq === 'string' ? pq : String(pq.zh || pq.name || pq.id || 'Positive Quirk');
        tasks.push({
          uid, heroName: name, kind: 'lock_pos', targetName: qName,
          priority: 45, cost: costs.lock_pos,
          labelZh: `✨ 锁定优质怪癖「${qName}」`,
          labelEn: `✨ Lock Positive Quirk [${qName}]`
        });
      }
    }

    tasks.sort((a, b) => b.priority - a.priority || a.cost - b.cost);
    const plan = [];
    const seenHero = Object.create(null);
    let remGold = budget;
    let totalCost = 0;
    let affordableCount = 0;
    for (let i = 0; i < tasks.length && plan.length < maxSlots; i++) {
      const t = tasks[i];
      if (seenHero[t.uid]) continue;
      seenHero[t.uid] = true;
      const affordable = remGold >= t.cost;
      if (affordable) {
        remGold -= t.cost;
        totalCost += t.cost;
        affordableCount++;
      }
      plan.push(Object.assign({}, t, { affordable }));
    }

    const summaryZh = !plan.length
      ? '🏥 疗养院体检：全员无疾病/高危负癖，暂无需净诊'
      : `🏥 疗养院排诊 ${affordableCount}/${plan.length} 席（${totalCost}G）：首推 ${plan[0].heroName} · ${plan[0].labelZh}`;
    const summaryEn = !plan.length
      ? '🏥 Sanitarium: No diseases or urgent quirks detected'
      : `🏥 Sanitarium Plan ${affordableCount}/${plan.length} (${totalCost}G): First ${plan[0].heroName} · ${plan[0].labelEn}`;

    return {
      needsTreatment: plan.length > 0,
      totalCost,
      remainingGold: remGold,
      affordableCount,
      plan,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }
  global.computeSanitariumTreatmentPlan = computeSanitariumTreatmentPlan;
  if (global.DDSystems) global.DDSystems.computeSanitariumTreatmentPlan = computeSanitariumTreatmentPlan;


  function computeOptimalCampPlan(partyUnits, respitePoints, opts) {
    const isEn = !!(opts && opts.forceEn);
    const rawPts = Number(respitePoints != null ? respitePoints : 12);
    const totalPts = Number.isFinite(rawPts) ? Math.max(0, Math.min(24, Math.floor(rawPts))) : 12;
    const party = Array.isArray(partyUnits) ? partyUnits.filter(h => h && typeof h === 'object' && !h.dead) : [];
    if (!party.length) {
      return {
        totalPoints: totalPts,
        spentPoints: 0,
        remainingPoints: totalPts,
        actions: [],
        ambushPrevented: false,
        projectedAvgHpPct: 0,
        projectedMaxStress: 0,
        summaryZh: '🏕️ 营火规划：无存活英雄',
        summaryEn: '🏕️ Camp Plan: No living heroes',
        summaryText: isEn ? '🏕️ Camp Plan: No living heroes' : '🏕️ 营火规划：无存活英雄'
      };
    }

    const sim = party.map((h, i) => {
      const mhp = Math.max(1, Number.isFinite(Number(h.maxHp)) ? Number(h.maxHp) : 100);
      const hp = Math.max(0, Math.min(mhp, Number.isFinite(Number(h.hp)) ? Number(h.hp) : mhp));
      const st = Math.max(0, Math.min(200, Number.isFinite(Number(h.stress)) ? Number(h.stress) : 0));
      return { uid: String(h.uid || h.id || ('h_' + i)), name: String(h.zh_name || h.name || h.id || ('Hero ' + (i + 1))), hp, maxHp: mhp, stress: st };
    });

    let rem = totalPts;
    const actions = [];
    let ambushPrevented = false;

    // 1. Prevent nighttime ambush first (cost 4) if budget >= 4
    if (rem >= 4 && !(opts && opts.skipAmbushGuard)) {
      rem -= 4;
      ambushPrevented = true;
      actions.push({ id: 'night_watch', cost: 4, target: 'party', labelZh: '🛡️ 夜间警戒（防夜袭）', labelEn: '🛡️ Night Watch (Prevent Ambush)' });
    }

    // 2. Prioritize high-stress heroes (cost 3 -> -25 stress)
    sim.sort((a, b) => b.stress - a.stress);
    for (let i = 0; i < sim.length && rem >= 3; i++) {
      if (sim[i].stress >= 45) {
        rem -= 3;
        sim[i].stress = Math.max(0, sim[i].stress - 25);
        actions.push({ id: 'encourage', cost: 3, target: sim[i].uid, targetName: sim[i].name, labelZh: `🎵 鼓舞 ${sim[i].name}（压力 -25）`, labelEn: `🎵 Encourage ${sim[i].name} (-25 Stress)` });
      }
    }

    // 3. Heal injured heroes below 75% HP (cost 2 -> +30% maxHp)
    sim.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
    for (let i = 0; i < sim.length && rem >= 2; i++) {
      if ((sim[i].hp / sim[i].maxHp) < 0.75) {
        rem -= 2;
        sim[i].hp = Math.min(sim[i].maxHp, Math.round(sim[i].hp + sim[i].maxHp * 0.30));
        actions.push({ id: 'wound_care', cost: 2, target: sim[i].uid, targetName: sim[i].name, labelZh: `🩹 包扎 ${sim[i].name}（回血 +30%）`, labelEn: `🩹 Wound Care ${sim[i].name} (+30% HP)` });
      }
    }

    // 4. Spend remaining >= 3 on Party Battle Buff
    if (rem >= 3) {
      rem -= 3;
      actions.push({ id: 'tactical_brief', cost: 3, target: 'party', labelZh: '⚔️ 战前演练（全队暴击+8% / 速度+2）', labelEn: '⚔️ Tactical Brief (Party +8% Crit / +2 SPD)' });
    }

    const avgHpPct = Math.round(sim.reduce((acc, u) => acc + (u.hp / u.maxHp) * 100, 0) / sim.length);
    const maxStress = Math.max.apply(null, sim.map(u => u.stress));
    const spent = totalPts - rem;
    const summaryZh = `🏕️ 营火规划（耗 ${spent}/${totalPts} 点）：${actions.map(a => a.labelZh).slice(0, 3).join(' → ')}（预估均血 ${avgHpPct}% · 最高压力 ${maxStress}）`;
    const summaryEn = `🏕️ Camp Plan (${spent}/${totalPts} pts): ${actions.map(a => a.labelEn).slice(0, 3).join(' -> ')} (Est HP ${avgHpPct}% · Peak Stress ${maxStress})`;

    return {
      totalPoints: totalPts,
      spentPoints: spent,
      remainingPoints: rem,
      ambushPrevented,
      actions,
      projectedAvgHpPct: avgHpPct,
      projectedMaxStress: maxStress,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }
  global.computeOptimalCampPlan = computeOptimalCampPlan;
  if (global.DDSystems) global.DDSystems.computeOptimalCampPlan = computeOptimalCampPlan;


  const CURIO_SAFE_ITEM_MAP = {
    altar:     { item: 'holy_water', zh: '圣水', en: 'Holy Water', rewardZh: '净化赐福（全队减压+增益）', rewardEn: 'Purify Blessing (stress heal + buff)' },
    chest:     { item: 'key',        zh: '万能钥匙', en: 'Skeleton Key', rewardZh: '无伤开启珍宝（双倍金币+装备）', rewardEn: 'Safe Treasure Unlock (2x gold + gear)' },
    relic:     { item: 'holy_water', zh: '圣水', en: 'Holy Water', rewardZh: '圣遗物共鸣（高品质掉落）', rewardEn: 'Relic Resonance (high-tier loot)' },
    corpse:    { item: 'herbs',      zh: '草药', en: 'Medicinal Herbs', rewardZh: '安全搜刮（免疫瘟疫与流血）', rewardEn: 'Safe Loot (avoids blight/bleed)' },
    rubble:    { item: 'shovel',     zh: '铲子', en: 'Shovel', rewardZh: '无伤清理障碍（免HP与压力惩罚）', rewardEn: 'Clear Obstruction (no HP/stress loss)' },
    bookshelf: { item: 'torch',      zh: '火把', en: 'Torch', rewardZh: '照亮密卷（安全侦察与经验）', rewardEn: 'Illuminate Scrolls (safe scout + XP)' },
    trap:      { item: 'bandage',    zh: '绷带', en: 'Bandage', rewardZh: '稳妥止血拆除（防流血重创）', rewardEn: 'Safe Disarm (prevents bleed)' }
  };

  function evaluateCurioInteraction(curioType, bagSupplies, opts) {
    const isEn = !!(opts && opts.forceEn);
    const key = (typeof curioType === 'string' && Object.prototype.hasOwnProperty.call(CURIO_SAFE_ITEM_MAP, curioType))
      ? curioType : '';
    const bag = (bagSupplies && typeof bagSupplies === 'object') ? bagSupplies : {};
    if (!key) {
      return {
        known: false,
        recommendedItem: null,
        hasRecommended: false,
        riskLevel: 'medium',
        adviceText: isEn ? 'Unknown curio — interact cautiously or skip if party is stressed.' : '未知奇物：若队伍压力偏高建议跳过，状态健康可尝试探索。'
      };
    }
    const spec = CURIO_SAFE_ITEM_MAP[key];
    const owned = Number.isFinite(Number(bag[spec.item])) ? Math.max(0, Math.floor(Number(bag[spec.item]))) : 0;
    const hasRec = owned > 0;
    const adviceText = hasRec
      ? (isEn ? `✅ Use ${spec.en} (${owned} in bag) → ${spec.rewardEn}` : `✅ 使用【${spec.zh}】（背包余 ${owned}）→ ${spec.rewardZh}`)
      : (isEn ? `⚠️ Missing ${spec.en} — bare-hand gamble carries trap/stress risk` : `⚠️ 缺少【${spec.zh}】，徒手触碰有陷阱与增压风险`);
    return {
      known: true,
      curioType: key,
      recommendedItem: spec.item,
      hasRecommended: hasRec,
      ownedCount: owned,
      riskLevel: hasRec ? 'safe' : 'high',
      adviceText
    };
  }

  function computeDungeonRetreatAdvisor(expState, party, opts) {
    const isEn = !!(opts && opts.forceEn);
    const list = Array.isArray(party) ? party.filter(h => h && typeof h === 'object' && !h.dead) : [];
    const exp = (expState && typeof expState === 'object') ? expState : {};
    if (!list.length) {
      return { action: 'EXTRACT_NOW', dangerScore: 100, summaryText: isEn ? '🚨 No active heroes — extract immediately!' : '🚨 无可战英雄，请立即撤退！' };
    }
    let hpPctSum = 0, maxStress = 0, deathsDoorCnt = 0;
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const mhp = (Number.isFinite(Number(h.maxHp)) && Number(h.maxHp) > 0) ? Number(h.maxHp) : 40;
      const hp = Number.isFinite(Number(h.hp)) ? Math.max(0, Number(h.hp)) : mhp;
      hpPctSum += (hp / mhp) * 100;
      const st = Number.isFinite(Number(h.stress)) ? Math.max(0, Number(h.stress)) : 0;
      if (st > maxStress) maxStress = st;
      if (h.deathsDoor || hp <= 0) deathsDoorCnt++;
    }
    const avgHpPct = Math.round(hpPctSum / list.length);
    const campLeft = Number.isFinite(Number(exp.campfiresLeft)) ? Math.max(0, Math.floor(Number(exp.campfiresLeft))) : 0;
    const torch = Number.isFinite(Number(exp.torch)) ? Math.max(0, Math.min(100, Number(exp.torch))) : 75;
    let danger = 0;
    if (deathsDoorCnt > 0) danger += 45;
    if (avgHpPct < 45) danger += 30;
    else if (avgHpPct < 65) danger += 15;
    if (maxStress >= 140) danger += 35;
    else if (maxStress >= 95) danger += 20;
    if (torch < 25) danger += 12;
    danger = Math.min(100, danger);

    let action = 'PUSH_BOSS';
    if (danger >= 65 || deathsDoorCnt >= 2 || list.length <= 2) {
      action = 'EXTRACT_NOW';
    } else if (danger >= 35 && campLeft > 0) {
      action = 'CAMP_FIRST';
    } else if (danger >= 50) {
      action = 'EXTRACT_NOW';
    }
    const summaryText = action === 'EXTRACT_NOW'
      ? (isEn ? `🚨 Extract Now (avg HP ${avgHpPct}%, peak stress ${Math.round(maxStress)}) — secure your loot!` : `🚨 建议携宝撤退（均血 ${avgHpPct}% · 峰值压力 ${Math.round(maxStress)}），避免团灭！`)
      : (action === 'CAMP_FIRST'
        ? (isEn ? `🏕️ Camp First (${campLeft} firewood left) before engaging Boss` : `🏕️ 建议先扎营恢复（余 ${campLeft} 堆篝火）再挑战首领`)
        : (isEn ? `⚔️ Push to Boss (avg HP ${avgHpPct}%, peak stress ${Math.round(maxStress)})` : `⚔️ 状态稳健（均血 ${avgHpPct}% · 峰值压力 ${Math.round(maxStress)}），可继续推进打首领`));
    return { action, dangerScore: danger, avgHpPct, maxStress: Math.round(maxStress), deathsDoorCnt, campLeft, summaryText };
  }
  global.evaluateCurioInteraction = evaluateCurioInteraction;
  global.computeDungeonRetreatAdvisor = computeDungeonRetreatAdvisor;
  if (global.DDSystems) {
    global.DDSystems.evaluateCurioInteraction = evaluateCurioInteraction;
    global.DDSystems.computeDungeonRetreatAdvisor = computeDungeonRetreatAdvisor;
  }


  // H14-8: Recommend optimal campfire respite sequence within 12-point budget
  function planOptimalCampActions(party, expState, opts) {
    const isEn = !!(opts && opts.forceEn);
    const budget = Math.max(0, Math.min(24, Number((opts && opts.budget != null) ? opts.budget : 12)));
    const heroes = Array.isArray(party) ? party.filter((h) => h && !h.dead) : [];
    const exp = (expState && typeof expState === 'object') ? expState : {};
    const byId = Object.create(null);
    for (let i = 0; i < DD_CAMP_SKILLS.length; i++) byId[DD_CAMP_SKILLS[i].id] = DD_CAMP_SKILLS[i];

    let hpPctSum = 0;
    let stressSum = 0;
    let maxStress = 0;
    let hasDisease = false;
    let hasInjury = false;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const maxHp = Math.max(1, Number(h.maxHp || (h.stats && h.stats.maxHp) || 100));
      const hp = Math.max(0, Number(h.hp != null ? h.hp : maxHp));
      hpPctSum += (hp / maxHp) * 100;
      const st = Math.max(0, Number(h.stress || 0));
      stressSum += st;
      if (st > maxStress) maxStress = st;
      if (Array.isArray(h.diseases) && h.diseases.length > 0) hasDisease = true;
      if (h.grievous > 0 || h.injured) hasInjury = true;
    }
    const cnt = Math.max(1, heroes.length);
    const avgHpPct = heroes.length ? Math.round(hpPctSum / cnt) : 100;
    const avgStress = heroes.length ? Math.round(stressSum / cnt) : 0;
    const torch = Number.isFinite(Number(exp.torch)) ? Math.max(0, Math.min(100, Number(exp.torch))) : 75;
    const needWatch = !exp.ambushPrevented;

    const chosen = [];
    const picked = Object.create(null);
    let spent = 0;
    const tryPick = (id, reasonZh, reasonEn) => {
      const sk = byId[id];
      if (!sk || picked[id]) return false;
      const cost = Number(sk.cost || 0);
      if (spent + cost > budget) return false;
      picked[id] = true;
      spent += cost;
      chosen.push({
        id: sk.id,
        zh: sk.zh,
        icon: sk.icon || '🔥',
        cost,
        reason: isEn ? reasonEn : reasonZh
      });
      return true;
    };

    if (needWatch) tryPick('camp_watch', '防夜间伏击+全队先攻', 'Prevent night ambush + SPD');
    if (hasDisease) tryPick('camp_clinic', '驱散全队疾病+回血', 'Cure diseases + heal');
    if (maxStress >= 45 || avgStress >= 30) tryPick('camp_song', '全队减压28+羁绊', 'Party stress -28 + bond');
    if (avgHpPct < 82 || hasInjury) tryPick('camp_feast', '全队回血35%+清重伤', 'Party heal 35% + cure injury');
    if (torch < 65) tryPick('camp_elem', '补火把+元素反应增伤30%', 'Restore torch +30% reaction DMG');
    tryPick('camp_sharpen', '下4战伤害+18%暴击+8%', '+18% DMG & +8% CRIT (4 battles)');
    tryPick('camp_elem', '下4战元素反应增伤30%', '+30% reaction DMG (4 battles)');
    if (avgStress > 0) tryPick('camp_song', '巩固士气减压', 'Top off stress recovery');
    if (avgHpPct < 100) tryPick('camp_feast', '补满全队生命', 'Top off party HP');

    const names = chosen.map((a) => `${a.icon}${a.zh}(${a.cost})`).join(' → ');
    const summaryText = chosen.length
      ? (isEn
          ? `⛺ Optimal Camp Plan (${spent}/${budget} pts): ${chosen.map((a) => `${a.id}(${a.cost})`).join(' -> ')}`
          : `⛺ 最优扎营方案（${spent}/${budget}点）：${names}`)
      : (isEn ? '⛺ No camp actions fit current budget' : '⛺ 当前扎营点数不足');

    return {
      ok: true,
      budget,
      totalCost: spent,
      remainingPoints: budget - spent,
      ambushPrevented: !!picked.camp_watch || !!exp.ambushPrevented,
      avgHpPct,
      maxStress,
      actions: chosen,
      summaryText
    };
  }

  global.planOptimalCampActions = planOptimalCampActions;
  if (global.DDSystems) global.DDSystems.planOptimalCampActions = planOptimalCampActions;
  if (global.DDSystems) global.DDSystems.computeCampAndBondReadiness = computeCampAndBondReadiness;
  if (global.DDSystems) global.DDSystems.resolveCurioSupplyOutcome = resolveCurioSupplyOutcome;
  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('explore:curio_inspect', function (ev) {
      try {
        var curioObj = ev && ev.curio;
        var supplies = (ev && ev.supplies) || (global && global.G && global.G.supplies) || {};
        var rec = recommendCurioInteraction(curioObj, supplies);
        var curioType = (curioObj && (curioObj.type || curioObj.id)) || curioObj;
        var evalRes = evaluateCurioInteraction(curioType, supplies);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ rec: rec, evalRes: evalRes });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
    global.DDEvents.on('sanctuary:refresh', function (ev) {
      try {
        var st = (ev && ev.state) || (global && global.G) || {};
        var sanPlan = computeSanitariumTreatmentPlan(st && st.roster, st && st.gold);
        var campPlan = planOptimalCampActions(st && st.party, st);
        var readiness = computeCampAndBondReadiness(st && st.party, st && st.bonds);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ sanPlan: sanPlan, campPlan: campPlan, readiness: readiness });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
