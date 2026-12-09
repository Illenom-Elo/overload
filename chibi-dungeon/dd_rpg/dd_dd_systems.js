// Darkest Dungeon Core Systems + Community Mod Progression (A-E)
// Quirks & Diseases, Hero Paths (DD2), Hamlet Facilities & Heirlooms (DD1/BR),
// Hero Memories (DD2), Party Affiliations & Bonds (BR/DD2), Camping Skills (DD1), Curio Provisioning
(function (global) {
  'use strict';

  // =========================================================================
  // A. QUIRKS (Positive & Negative) & DISEASES (DD1 + More Quirks Mod)
  // =========================================================================
  const DD_POS_QUIRKS = [
    { id: 'q_slugger',      zh: '重拳出击', desc: '1-2号位伤害+12%',         mods: { frontDmgPct: 12 } },
    { id: 'q_eagle_eye',    zh: '鹰眼射手', desc: '3-4号位暴击+6%/命中+6',   mods: { backCrit: 6, backAcc: 6 } },
    { id: 'q_quickdraw',    zh: '拔刀先机', desc: '首回合速度+4/暴击+5%',     mods: { round1Spd: 4, round1Crit: 5 } },
    { id: 'q_luminous',     zh: '光辉体质', desc: '速度+2/闪避+5',            mods: { spd: 2, dodge: 5 } },
    { id: 'q_tough',        zh: '铜皮铁骨', desc: '最大生命+12%',             mods: { maxHpPct: 12 } },
    { id: 'q_hard_skinned', zh: '硬化护甲', desc: '护甲+10%',                 mods: { prot: 10 } },
    { id: 'q_deadly',       zh: '致命直觉', desc: '暴击+5%',                  mods: { crit: 5 } },
    { id: 'q_unyielding',   zh: '死门不屈', desc: '抗死门率+12%',             mods: { deathblowResist: 12 } },
    { id: 'q_steadfast',    zh: '磐石意志', desc: '受压-15%/美德率+8%',       mods: { stressResist: 15, virtueBonus: 8 } },
    { id: 'q_night_owl',    zh: '夜枭之瞳', desc: '火把<50时伤害+15%/速度+2', mods: { lowLightDmg: 15, lowLightSpd: 2 } },
    { id: 'q_photomania',   zh: '逐光狂热', desc: '火把≥75时受压-20%/命中+6', mods: { highLightStressRes: 20, highLightAcc: 6 } },
    { id: 'q_elem_savant',  zh: '超载学者', desc: '元素反应伤害+22%',         mods: { reactDmgPct: 22 } },
    { id: 'q_gifted_healer',zh: '妙手仁心', desc: '治疗与减压效果+18%',       mods: { healPct: 18 } },
    { id: 'q_scrounger',    zh: '寻宝猎手', desc: '金币与战利品+18%',         mods: { goldBonus: 18 } },
    { id: 'q_riposte_pro',  zh: '反击大师', desc: '反击伤害+20%/闪避+4',      mods: { riposteBonus: 20, dodge: 4 } },
    { id: 'q_mark_hunter',  zh: '猎印专家', desc: '对标记目标伤害+18%',       mods: { bonusVsMarked: 18 } },
  ];

  const DD_NEG_QUIRKS = [
    { id: 'nq_glass_jaw',   zh: '脆弱体魄', desc: '最大生命-10%',             mods: { maxHpPct: -10 } },
    { id: 'nq_slow_reflex', zh: '反应迟钝', desc: '速度-2',                   mods: { spd: -2 } },
    { id: 'nq_fear_dark',   zh: '恐暗症',   desc: '火把<50时受压+25%',        mods: { lowLightStressVuln: 25 } },
    { id: 'nq_nervous',     zh: '神经过敏', desc: '全场景受压+15%',           mods: { stressResist: -15 } },
    { id: 'nq_clumsy',      zh: '手滑失准', desc: '命中-6/闪避-4',            mods: { acc: -6, dodge: -4 } },
    { id: 'nq_frail',       zh: '虚弱易碎', desc: '护甲-8%/流血抗性-15%',     mods: { prot: -8, res_bleed: -15 } },
    { id: 'nq_klepto',      zh: '贪婪手癖', desc: '战利品金币-12%',           mods: { goldBonus: -12 } },
    { id: 'nq_lazy',        zh: '怠惰拖延', desc: '首回合速度-3',             mods: { round1Spd: -3 } },
    { id: 'nq_sore_eyes',   zh: '视力模糊', desc: '暴击-4%',                  mods: { crit: -4 } },
    { id: 'nq_antipathic',  zh: '孤僻厌世', desc: '受治疗量-12%',             mods: { healInPct: -12 } },
  ];

  const DD_DISEASES = [
    { id: 'dis_blight_rot', zh: '腐毒热',     desc: '最大生命-12%/毒抗-25%',       mods: { maxHpPct: -12, res_blight: -25 } },
    { id: 'dis_crimson',    zh: '猩红诅咒',   desc: '速度+2但每回合受压+4/生命-10%',mods: { spd: 2, maxHpPct: -10, stressPerTurn: 4 } },
    { id: 'dis_vertigo',    zh: '眩晕症',     desc: '闪避-10/命中-8',              mods: { dodge: -10, acc: -8 } },
    { id: 'dis_tetanus',    zh: '破伤风',     desc: '伤害-12%/流血抗性-20%',       mods: { dmgPct: -12, res_bleed: -20 } },
    { id: 'dis_whisper',    zh: '深渊低语',   desc: '受压+20%/美德率-10%',         mods: { stressResist: -20, virtueBonus: -10 } },
    { id: 'dis_ague',       zh: '寒颤疟疾',   desc: '速度-3/伤害-8%',              mods: { spd: -3, dmgPct: -8 } },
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
      icon: '🧭',
      costGold: 0,
      desc: '无额外惩罚，全能均衡成长，远征结算金币+8%。',
      mods: { goldBonus: 8 },
    },
    {
      id: 'vanguard',
      zh: '破阵狂战道途',
      icon: '⚔️',
      costGold: 220,
      desc: '直伤+24%、暴击+7%、前排伤害+10%；代价：闪避-8、流血抗-15%。',
      mods: { dmgPct: 24, crit: 7, frontDmgPct: 10, dodge: -8, res_bleed: -15 },
    },
    {
      id: 'arcanist',
      zh: '超载元素道途',
      icon: '⚡',
      costGold: 220,
      desc: '元素反应伤害+40%、命中+8、速度+2；代价：最大生命-12%。',
      mods: { reactDmgPct: 40, acc: 8, spd: 2, maxHpPct: -12 },
    },
    {
      id: 'warden',
      zh: '圣域守护道途',
      icon: '🛡️',
      costGold: 220,
      desc: '最大生命+20%、护甲+12%、治疗/减压+25%、美德率+10%；代价：直伤-14%。',
      mods: { maxHpPct: 20, prot: 12, healPct: 25, virtueBonus: 10, dmgPct: -14 },
    },
  ];
  const DD_PATH_BY_ID = {};
  DD_HERO_PATHS.forEach(p => { DD_PATH_BY_ID[p.id] = p; });

  // =========================================================================
  // C. HAMLET FACILITIES (DD1 / Black Reliquary Upgradeable Buildings Lv.1-5)
  // =========================================================================
  const DD_FACILITIES = [
    {
      id: 'blacksmith',
      zh: '铁匠铺（Q版镇锻）',
      icon: '⚒️',
      maxLv: 5,
      descByLv: (lv) => `强化上限 +${Math.min(5, lv)} · 镇锻Q版装备属性 +${(lv - 1) * 7}%`,
      cost: (lv) => ({ gold: [0, 650, 1600, 3400, 6200][lv] || 6200, heirlooms: [0, 12, 28, 52, 85][lv] || 85 }),
    },
    {
      id: 'guild',
      zh: '英雄公会',
      icon: '📜',
      maxLv: 5,
      descByLv: (lv) => `技能最高可升 Lv.${lv} · 升级费用 -${(lv - 1) * 10}%`,
      cost: (lv) => ({ gold: [0, 600, 1450, 3100, 5600][lv] || 5600, heirlooms: [0, 12, 26, 48, 80][lv] || 80 }),
    },
    {
      id: 'sanitarium',
      zh: '疗养院 & 酒馆',
      icon: '🏥',
      maxLv: 5,
      descByLv: (lv) => `周目休养槽位 ${lv + 1} 个 · 怪癖/疾病/减压费用 -${(lv - 1) * 12}%`,
      cost: (lv) => ({ gold: [0, 520, 1300, 2700, 4900][lv] || 4900, heirlooms: [0, 10, 22, 42, 70][lv] || 70 }),
    },
    {
      id: 'stagecoach',
      zh: '驿站马车',
      icon: '🐴',
      maxLv: 5,
      descByLv: (lv) => `招募英雄自带决心 Lv.${lv} · 初始正面怪癖 ${Math.min(3, 1 + Math.floor(lv / 2))} 条`,
      cost: (lv) => ({ gold: [0, 480, 1200, 2500, 4500][lv] || 4500, heirlooms: [0, 10, 20, 38, 64][lv] || 64 }),
    },
  ];

  // =========================================================================
  // D. HERO MEMORIES (DD2 Altar of Hope — Permanent until Death, max 5 slots)
  // =========================================================================
  const DD_MEMORIES = [
    { id: 'mem_titan',    zh: '不灭之躯记忆', desc: '最大生命+14%',       mods: { maxHpPct: 14 } },
    { id: 'mem_tempest',  zh: '疾风斩影记忆', desc: '速度+2/闪避+6',      mods: { spd: 2, dodge: 6 } },
    { id: 'mem_overload', zh: '元素共鸣记忆', desc: '元素反应伤害+25%',   mods: { reactDmgPct: 25 } },
    { id: 'mem_resolve',  zh: '圣光不屈记忆', desc: '抗死门+12%/美德+8%', mods: { deathblowResist: 12, virtueBonus: 8 } },
    { id: 'mem_carnage',  zh: '屠龙凯歌记忆', desc: '伤害+12%/暴击+5%',   mods: { dmgPct: 12, crit: 5 } },
    { id: 'mem_calm',     zh: '静心止水记忆', desc: '受压-18%/治疗+12%',  mods: { stressResist: 18, healPct: 12 } },
  ];
  const DD_MEMORY_BY_ID = {};
  DD_MEMORIES.forEach(m => { DD_MEMORY_BY_ID[m.id] = m; });

  // =========================================================================
  // E. AFFILIATIONS (Black Reliquary) & PARTY BONDS (DD2 Relationships)
  // =========================================================================
  const DD_AFFILIATIONS = {
    order:  { id: 'order',  zh: '圣辉秩序', icon: '☀️', color: '#f5b83d', auraDesc: '同阵营≥2人：全队受压-10%、美德率+6%' },
    chaos:  { id: 'chaos',  zh: '深渊异端', icon: '🔮', color: '#c48aff', auraDesc: '同阵营≥2人：全队元素反应+18%、暴击+4%' },
    wild:   { id: 'wild',   zh: '秘境自然', icon: '🌿', color: '#4ad295', auraDesc: '同阵营≥2人：全队速度+1、抗性+12%' },
  };

  function getHeroAffiliation(heroId) {
    const orderSet = new Set(['gpt_dragon', 'claude_flame', 'kimi_moon', 'wenxin_antique', 'mistral_baguette']);
    const chaosSet = new Set(['ds_whale', 'grok_vamp', 'mimo_jester', 'qwen_summon', 'glm_fox']);
    if (orderSet.has(heroId)) return DD_AFFILIATIONS.order;
    if (chaosSet.has(heroId)) return DD_AFFILIATIONS.chaos;
    return DD_AFFILIATIONS.wild;
  }

  function computePartyAffiliationAura(heroes) {
    const counts = { order: 0, chaos: 0, wild: 0 };
    (heroes || []).forEach(h => {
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
    if (!bondsMap || !uidA || !uidB || uidA === uidB) return 0;
    return Number(bondsMap[bondKey(uidA, uidB)] || 0);
  }

  function adjustBond(bondsMap, uidA, uidB, delta) {
    if (!bondsMap || !uidA || !uidB || uidA === uidB) return 0;
    const k = bondKey(uidA, uidB);
    const next = Math.max(-10, Math.min(10, Number(bondsMap[k] || 0) + delta));
    bondsMap[k] = next;
    return next;
  }

  // =========================================================================
  // CAMPING SKILLS (12-Point Respite + Night Ambush Prevention)
  // =========================================================================
  const DD_CAMP_SKILLS = [
    { id: 'camp_watch',   zh: '守夜警戒', icon: '👁️', cost: 4, desc: '彻底防止本次扎营触发「夜间伏击战」，全队先攻+2（下4战）', preventAmbush: true, buff: { spd: 2, battles: 4 } },
    { id: 'camp_feast',   zh: '战地炊事', icon: '🍖', cost: 3, desc: '全队恢复 35% 最大生命，并清除重伤减益', healPct: 0.35, cureInjury: true },
    { id: 'camp_song',    zh: '篝火歌谣', icon: '🎵', cost: 3, desc: '全队压力 -28，并增进队友羁绊 +1', stressHeal: 28, bondDelta: 1 },
    { id: 'camp_sharpen', zh: '磨刃祝圣', icon: '⚔️', cost: 4, desc: '全队下 4 场战斗伤害 +18%、暴击 +8%', buff: { dmgPct: 18, crit: 8, battles: 4 } },
    { id: 'camp_elem',    zh: '炉火冥想', icon: '⚡', cost: 3, desc: '全队下 4 场战斗元素反应伤害 +30%、火把 +25', torch: 25, buff: { reactDmgPct: 30, battles: 4 } },
    { id: 'camp_clinic',  zh: '战地驱疫', icon: '🧪', cost: 3, desc: '治愈全队所有疾病，并额外回复 15% 生命', cureDisease: true, healPct: 0.15 },
  ];

  // =========================================================================
  // CURIO x PROVISIONING INTERACTIONS (DD1 / Black Reliquary)
  // =========================================================================
  const DD_CURIO_SUPPLY_INTERACTIONS = {
    holy_water: {
      zh: '💧 圣水净化',
      effectDesc: '净化奇物邪气：全队减压 16，并有 65% 概率赋予 1 条正面怪癖 + 传家宝×2 + 金币 45',
      apply: (ctx) => ({ stressDelta: -16, grantPosQuirk: 0.65, heirlooms: 2, gold: 45, msg: '💧 圣水净化了奇物！全队减压 16，获得传家宝×2、金币 45。' }),
    },
    skeleton_key: {
      zh: '🔑 钥匙启封',
      effectDesc: '安全开启秘锁：必得高阶装备×1 + 金币 95 + 传家宝×2，零陷阱风险',
      apply: (ctx) => ({ guaranteedLoot: true, gold: 95, heirlooms: 2, msg: '🔑 万能钥匙无损开启暗格！获得高阶装备与 95 金币、传家宝×2。' }),
    },
    herb: {
      zh: '🌿 草药驱腐',
      effectDesc: '中和奇物毒素：全队回复 24% 生命并治愈疾病，获金币 40',
      apply: (ctx) => ({ healPct: 0.24, cureDisease: true, gold: 40, msg: '🌿 草药中和了腐败气息！全队回血 24% 并驱散疾病。' }),
    },
    torch: {
      zh: '🔥 火把焚净',
      effectDesc: '焚烧污秽残骸：火把+15、全队减压 14，清除随机 1 条负面怪癖（50%）+ 金币 35',
      apply: (ctx) => ({ torchDelta: 15, stressDelta: -14, removeNegQuirk: 0.5, gold: 35, msg: '🔥 烈焰焚尽污秽！火把+15、全队减压 14，获得金币 35。' }),
    },
    bandage: {
      zh: '🩹 绷带防护',
      effectDesc: '安全搜刮带刺遗骸：无流血伤害，获得金币 75 + 矿石×2 + 传家宝×1',
      apply: (ctx) => ({ gold: 75, ore: 2, heirlooms: 1, msg: '🩹 绷带隔绝了利刺！安全搜刮 75 金币、矿石×2、传家宝×1。' }),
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
    };
    const addMods = (m) => {
      if (!m) return;
      Object.entries(m).forEach(([k, v]) => {
        if (typeof v === 'number' && Object.prototype.hasOwnProperty.call(out, k)) out[k] += v;
      });
    };
    // Path
    const pathObj = DD_PATH_BY_ID[hero && hero.heroPath ? hero.heroPath : 'wanderer'];
    if (pathObj) addMods(pathObj.mods);
    // Pos Quirks
    ((hero && hero.posQuirks) || []).forEach(q => {
      if (!q) return;
      const def = DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id];
      if (def) addMods(def.mods);
    });
    // Neg Quirks
    ((hero && hero.negQuirks) || []).forEach(q => {
      if (!q) return;
      const def = DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id];
      if (def) addMods(def.mods);
    });
    // Diseases
    ((hero && hero.diseases) || []).forEach(d => {
      if (!d) return;
      const def = DD_QUIRK_BY_ID[typeof d === 'string' ? d : d.id];
      if (def) addMods(def.mods);
    });
    // Memories
    ((hero && hero.memories) || []).forEach(mid => {
      const def = DD_MEMORY_BY_ID[mid];
      if (def) addMods(def.mods);
    });
    return out;
  }

  function rollRandomQuirk(list, existingIds, rng) {
    const r = rng || Math.random;
    const pool = list.filter(x => !existingIds.includes(x.id));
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
    if (curioObj && curioObj.id && DD_CURIO_PREFERRED_MAP[curioObj.id]) {
      return DD_CURIO_PREFERRED_MAP[curioObj.id].slice();
    }
    const name = String((curioObj && (curioObj.zh_name || curioObj.name || '')) || '');
    const desc = String((curioObj && curioObj.desc) || '');
    const text = name + ' ' + desc;
    if (/祭坛|神像|石碑|圣坛|神龛|圣泉|圣杯|雕像|法阵|方尖碑|碑/.test(text)) return ['holy_water', 'torch'];
    if (/宝箱|箱|棺|匣|宝库|遗物|锁|罐|骨灰|瓮|盒/.test(text)) return ['skeleton_key', 'bandage'];
    if (/釜|锅|尸|腐|毒|网|菇|血|肉|巢|藤|沼|骸/.test(text)) return ['herb', 'bandage'];
    if (/书|卷|典|籍|架|烛|灯|火|炉|炭|壁画/.test(text)) return ['torch', 'holy_water'];
    return ['holy_water', 'skeleton_key'];
  }


  const DD_VIRTUES_EXP = [
    { id: 'stalwart',   zh: '坚毅',   desc: '抗压+25%，护甲+12%，闪避+5', stressMod: -25, prot: 12, dodge: 5 },
    { id: 'courageous', zh: '无畏',   desc: '伤害+8%，速度+2，抗压+20%，全队减压', stressMod: -20, spd: 2, dmgPct: 8 },
    { id: 'focused',    zh: '专注',   desc: '暴击+10%，伤害+10%，抗压+10%', crit: 10, dmgPct: 10, stressMod: -10 },
    { id: 'powerful',   zh: '强力',   desc: '伤害+25%，暴击+5%，抗压+10%', dmgPct: 25, crit: 5, stressMod: -10 },
    { id: 'vigorous',   zh: '活力',   desc: '闪避+10，速度+3，抗压+15%', dodge: 10, spd: 3, stressMod: -15 },
  ];
  const DD_AFFLICTIONS_EXP = [
    { id: 'paranoid',  zh: '偏执', desc: '伤害-8%，闪避-6，受压+20%，全队士气受扰', dodge: -6, dmgPct: -8, stressMod: 20 },
    { id: 'fearful',   zh: '恐惧', desc: '伤害-15%，速度-2，闪避-4，受压+15%', dmgPct: -15, spd: -2, dodge: -4, stressMod: 15 },
    { id: 'abusive',   zh: '暴躁', desc: '伤害+12%，闪避-8，受压+25%，易向队友施压', dmgPct: 12, dodge: -8, stressMod: 25 },
    { id: 'hopeless',  zh: '绝望', desc: '全队受压+20%，伤害-10%，速度-2', dmgPct: -10, spd: -2, stressMod: 20 },
    { id: 'masochist', zh: '受虐', desc: '护甲-10%，闪避-10，受压+15%', prot: -10, dodge: -10, stressMod: 15 },
  ];

  function rollResolveCheck(hero, virtueChance, rng) {
    const r = typeof rng === 'function' ? rng : Math.random;
    const vc = Math.max(5, Math.min(75, Number(virtueChance != null ? virtueChance : 25)));
    const isVirtue = (r() * 100) < vc;
    const pool = isVirtue ? DD_VIRTUES_EXP : DD_AFFLICTIONS_EXP;
    const picked = pool[Math.floor(r() * pool.length)];
    const state = Object.assign({
      type: isVirtue ? 'virtue' : 'affliction',
    }, picked);
    if (hero) {
      hero.resolveState = state;
      if (isVirtue) hero.stress = Math.min(hero.stress || 45, 45);
    }
    return state;
  }

  global.DDSystems = {
    DD_POS_QUIRKS,
    DD_NEG_QUIRKS,
    DD_DISEASES,
    DD_QUIRK_BY_ID,
    DD_HERO_PATHS,
    DD_PATH_BY_ID,
    DD_FACILITIES,
    DD_MEMORIES,
    DD_MEMORY_BY_ID,
    DD_AFFILIATIONS,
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
    playTaskCompleteSfx,
  };
  let _ddSfxCtx = null;
  function playTaskCompleteSfx(isMuted) {
    if (isMuted || typeof global === 'undefined') return false;
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) {
        if (!_ddSfxCtx) _ddSfxCtx = new AC();
        if (_ddSfxCtx.state === 'suspended' && typeof _ddSfxCtx.resume === 'function') _ddSfxCtx.resume().catch(() => {});
        const now = _ddSfxCtx.currentTime || 0;
        [[523.25, 0, 0.11], [783.99, 0.085, 0.14]].forEach(([freq, off, dur]) => {
          const osc = _ddSfxCtx.createOscillator(), gain = _ddSfxCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + off);
          gain.gain.setValueAtTime(0.0001, now + off);
          gain.gain.exponentialRampToValueAtTime(0.08, now + off + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + off + dur);
          osc.connect(gain); gain.connect(_ddSfxCtx.destination);
          osc.start(now + off); osc.stop(now + off + dur + 0.01);
        });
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
      try { saved = JSON.parse((global.sessionStorage && global.sessionStorage.getItem(_EQ_FILTER_STORAGE_KEY)) || 'null'); } catch (_) {}
      _eqFilterCache = Object.assign({}, _EQ_FILTER_DEFAULTS, (saved && typeof saved === 'object') ? saved : {});
    }
    return Object.assign({}, _eqFilterCache);
  }
  function saveSessionEquipFilters(patch) {
    _eqFilterCache = Object.assign(loadSessionEquipFilters(), (patch && typeof patch === 'object') ? patch : {});
    try { if (global.sessionStorage) global.sessionStorage.setItem(_EQ_FILTER_STORAGE_KEY, JSON.stringify(_eqFilterCache)); } catch (_) {}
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
})(typeof window !== 'undefined' ? window : globalThis);
