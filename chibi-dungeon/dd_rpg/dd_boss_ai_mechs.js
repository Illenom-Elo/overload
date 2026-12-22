/* ============================================================================
 * dd_boss_ai_mechs.js — Stage 4 Standalone Boss & Monster Tactical AI Module
 * - 28 Distinct Boss Archetypes (4 per region x 7 regions) with unique T1/T2
 *   telegraphs, breakElems, envAffix, and 28 unique onPhase2 behavior functions.
 * - 6 Tactical Monster Primitives (shield_bearer, backline_hexer, corpse_eater,
 *   rank_shuffler, stealth_ambusher, pack_enrager).
 * - 7 Region Elite Tactical Overrides (1 per region).
 * Hook-in: 1-line delegation from getBossTelegraphsForRegion & chooseEnemyAction.
 * ============================================================================ */
(function (global) {
  'use strict';

  function pushMod(unit, stat, val, dur, label, sourceKey) {
    if (!unit || unit.dead) return;
    if (global.DDCombat && typeof global.DDCombat.pushUniqueMod === 'function') {
      global.DDCombat.pushUniqueMod(unit, { stat, val, dur, label, sourceKey });
      return;
    }
    if (!Array.isArray(unit.mods)) unit.mods = [];
    unit.mods = unit.mods.filter((m) => !sourceKey || m.sourceKey !== sourceKey);
    unit.mods.push({ stat, val, dur, label, sourceKey });
  }

  function addDot(unit, type, dmg, dur) {
    if (!unit || unit.dead || unit.isCorpse) return;
    if (!Array.isArray(unit.dots)) unit.dots = [];
    unit.dots.push({ type, dmg, dur });
  }

  function safeStress(state, unit, delta, reason) {
    if (!unit || unit.dead || !delta) return;
    if (global.DDCombat && typeof global.DDCombat.applyStress === 'function') {
      global.DDCombat.applyStress(state, unit, delta, reason);
      return;
    }
    unit.stress = Math.max(0, Math.min(200, (unit.stress || 0) + delta));
  }

  function safeTorch(state, delta) {
    if (!state || !delta) return;
    state.torch = Math.max(0, Math.min(100, (state.torch == null ? 60 : state.torch) + delta));
  }

  function safeMove(state, unit, deltaRank) {
    if (!unit || unit.dead || !deltaRank) return;
    if (global.DDCombat && typeof global.DDCombat.moveUnitInSide === 'function') {
      global.DDCombat.moveUnitInSide(state, unit, deltaRank);
      return;
    }
    unit.rank = Math.max(1, Math.min(4, (unit.rank || 1) + deltaRank));
  }

  function logMech(state, msg) {
    if (state && Array.isArray(state.log)) {
      state.log.push({ round: state.round || 1, msg });
    }
  }

  function livingHeroes(state) {
    return (state && Array.isArray(state.heroes)) ? state.heroes.filter((h) => h && !h.dead) : [];
  }

  // ===== 28 DISTINCT BOSS ARCHETYPES (4 per region x 7 regions) =====
  const BOSS_ARCHETYPES = Object.freeze({
    // --- 1. Northern Frost (4) ---
    nf_wolf: {
      id: 'nf_wolf', region: 'northern_frost',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'nf_wolf_t1', zh: '魔狼断链扑杀蓄力', counterHint: '眩晕/标记/击退可打断扑杀' },
        { tier: 2, hpPct: 0.48, id: 'nf_wolf_t2', zh: '芬里尔吞日狂潮', counterHint: '灼烧/感电反应破冰（打断+易伤）', envAffix: { id: 'nf_wolf_env', zh: '寒夜狼嚎', stat: 'dodge', val: -8 }, breakElems: ['burn', 'shock'] }
      ],
      onPhase2(state, boss) {
        pushMod(boss, 'spd', 4, 3, '魔狼断链', 'b_nf_wolf:spd');
        livingHeroes(state).forEach((h) => { if ((h.rank || 1) <= 2) addDot(h, 'bleed', 3, 2); });
        logMech(state, '🐺 [二阶段·芬里尔断链] Boss 速度 +4 并撕裂前排英雄！');
        return { triggered: true };
      }
    },
    nf_serpent: {
      id: 'nf_serpent', region: 'northern_frost',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'nf_serp_t1', zh: '尘世巨蟒毒汐涌动', counterHint: '冻结/眩晕可打断毒潮' },
        { tier: 2, hpPct: 0.48, id: 'nf_serp_t2', zh: '耶梦加得环海剧毒', counterHint: '冻结/灼烧反应净化毒浪', envAffix: { id: 'nf_serp_env', zh: '毒海雾潮', stat: 'res_blight', val: -15 }, breakElems: ['freeze', 'burn'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => addDot(h, 'blight', 3, 2));
        boss.shield = (boss.shield || 0) + 18;
        logMech(state, '🐍 [二阶段·巨蟒毒海] 全队染毒且 Boss 凝成 18 点毒鳞护盾！');
        return { triggered: true };
      }
    },
    nf_frostgiant: {
      id: 'nf_frostgiant', region: 'northern_frost',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'nf_gi_t1', zh: '霜巨冰河震踏蓄力', counterHint: '破甲/灼烧可崩解冰甲' },
        { tier: 2, hpPct: 0.48, id: 'nf_gi_t2', zh: '尤弥尔永冬崩塌', counterHint: '灼烧/流血反应碎冰', envAffix: { id: 'nf_gi_env', zh: '永冬冻土', stat: 'spd', val: -3 }, breakElems: ['burn', 'bleed'] }
      ],
      onPhase2(state, boss) {
        pushMod(boss, 'prot', 20, 2, '永冬冰壳', 'b_nf_gi:prot');
        safeTorch(state, -12);
        logMech(state, '🧊 [二阶段·永冬冰壳] Boss 护甲 +20% 并熄灭火把 -12！');
        return { triggered: true };
      }
    },
    nf_witch: {
      id: 'nf_witch', region: 'northern_frost',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'nf_wi_t1', zh: '黑森女巫诅咒吟唱', counterHint: '拉拽/沉默/眩晕可打断吟唱' },
        { tier: 2, hpPct: 0.48, id: 'nf_wi_t2', zh: '芭芭雅嘎铁臼碾魂', counterHint: '感电/诅咒反应破咒', envAffix: { id: 'nf_wi_env', zh: '巫林迷瘴', stat: 'acc', val: -10 }, breakElems: ['shock', 'curse'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => safeStress(state, h, 8, '巫林咒嚎'));
        pushMod(boss, 'dodge', 15, 2, '黑森雾影', 'b_nf_wi:dodge');
        logMech(state, '🧙 [二阶段·黑森咒嚎] 全队 +8 压力，Boss 闪避 +15！');
        return { triggered: true };
      }
    },

    // --- 2. Celtic Mists (4) ---
    cm_balor: {
      id: 'cm_balor', region: 'celtic_mists',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'cm_bal_t1', zh: '巴罗尔魔眼开睑蓄力', counterHint: '致盲/眩晕/标记可中断凝视' },
        { tier: 2, hpPct: 0.48, id: 'cm_bal_t2', zh: '魔眼焦土死光', counterHint: '冻结/感电反应折射死光', envAffix: { id: 'cm_bal_env', zh: '魔眼灼雾', stat: 'prot', val: -10 }, breakElems: ['freeze', 'shock'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => { if ((h.rank || 1) >= 3) addDot(h, 'burn', 4, 2); });
        pushMod(boss, 'crit', 15, 2, '魔眼锁定', 'b_cm_bal:crit');
        logMech(state, '👁️ [二阶段·魔眼开睑] 后排英雄灼烧，Boss 暴击 +15%！');
        return { triggered: true };
      }
    },
    cm_morrigan: {
      id: 'cm_morrigan', region: 'celtic_mists',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'cm_mor_t1', zh: '莫瑞甘鸦群盘旋', counterHint: '范围反潜/标记可驱散鸦群' },
        { tier: 2, hpPct: 0.48, id: 'cm_mor_t2', zh: '战祸黑鸦噬魂阵', counterHint: '灼烧/感电反应驱散黑鸦', envAffix: { id: 'cm_mor_env', zh: '战鸦啼血', stat: 'crit', val: -6 }, breakElems: ['burn', 'shock'] }
      ],
      onPhase2(state, boss) {
        boss.stealth = 1;
        livingHeroes(state).forEach((h) => pushMod(h, 'dodge', -10, 2, '鸦群袭目', 'b_cm_mor:dodge'));
        logMech(state, '🐦‍⬛ [二阶段·鸦群蔽空] Boss 遁入1回合潜行，英雄全体闪避 -10！');
        return { triggered: true };
      }
    },
    cm_wildhunt: {
      id: 'cm_wildhunt', region: 'celtic_mists',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'cm_wh_t1', zh: '安温狂猎号角蓄力', counterHint: '位移/眩晕可打断冲锋' },
        { tier: 2, hpPct: 0.48, id: 'cm_wh_t2', zh: '冥界猎犬踏阵', counterHint: '冻结/流血反应阻断猎潮', envAffix: { id: 'cm_wh_env', zh: '狂猎迷雾', stat: 'dodge', val: 12 }, breakElems: ['freeze', 'bleed'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => safeMove(state, h, (h.rank || 1) <= 2 ? 1 : -1));
        pushMod(boss, 'dmgPct', 18, 2, '狂猎奔袭', 'b_cm_wh:dmg');
        logMech(state, '🦌 [二阶段·狂猎冲阵] 强制错乱英雄站位，Boss 增伤 +18%！');
        return { triggered: true };
      }
    },
    cm_druid: {
      id: 'cm_druid', region: 'celtic_mists',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'cm_dr_t1', zh: '古林荆棘缠绕蓄力', counterHint: '灼烧/流血可斩断荆棘' },
        { tier: 2, hpPct: 0.48, id: 'cm_dr_t2', zh: '凯尔特血木献祭', counterHint: '灼烧/诅咒反应焚毁血木', envAffix: { id: 'cm_dr_env', zh: '血棘缠足', stat: 'spd', val: -2 }, breakElems: ['burn', 'curse'] }
      ],
      onPhase2(state, boss) {
        boss.hp = Math.min(boss.maxHp || 100, (boss.hp || 0) + 15);
        livingHeroes(state).forEach((h) => pushMod(h, 'res_move', -30, 2, '荆棘绊足', 'b_cm_dr:rm'));
        logMech(state, '🌿 [二阶段·古林再生] Boss 回复 15 生命 并削弱英雄抗移位！');
        return { triggered: true };
      }
    },

    // --- 3. Mediterranean Hades (4) ---
    mh_hades: {
      id: 'mh_hades', region: 'mediterranean_hades',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'mh_had_t1', zh: '哈迪斯冥王双叉蓄力', counterHint: '标记/破甲可动摇冥甲' },
        { tier: 2, hpPct: 0.48, id: 'mh_had_t2', zh: '塔耳塔洛斯冥门开', counterHint: '感电/灼烧反应封印冥门', envAffix: { id: 'mh_had_env', zh: '冥府重压', stat: 'stressResist', val: -15 }, breakElems: ['shock', 'burn'] }
      ],
      onPhase2(state, boss) {
        boss.shield = (boss.shield || 0) + 22;
        safeTorch(state, -10);
        logMech(state, '🔱 [二阶段·冥门大开] Boss 获 22 冥盾并压低火把 -10！');
        return { triggered: true };
      }
    },
    mh_anubis: {
      id: 'mh_anubis', region: 'mediterranean_hades',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'mh_anu_t1', zh: '阿努比斯天平称魂', counterHint: '眩晕/诅咒可扰乱天平' },
        { tier: 2, hpPct: 0.48, id: 'mh_anu_t2', zh: '杜阿特心脏吞噬', counterHint: '冻结/流血反应打破审判', envAffix: { id: 'mh_anu_env', zh: '灵魂称量', stat: 'healRecvPct', val: -20 }, breakElems: ['freeze', 'bleed'] }
      ],
      onPhase2(state, boss) {
        const low = livingHeroes(state).sort((a, b) => (a.hp || 0) - (b.hp || 0))[0];
        if (low) { low.marked = 3; safeStress(state, low, 10, '天平判死'); }
        logMech(state, '⚖️ [二阶段·天平判死] 锁定最残血英雄3回合标记并 +10 压力！');
        return { triggered: true };
      }
    },
    mh_medusa: {
      id: 'mh_medusa', region: 'mediterranean_hades',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'mh_med_t1', zh: '美杜莎石化凝视蓄力', counterHint: '位移/眩晕可避开凝视' },
        { tier: 2, hpPct: 0.48, id: 'mh_med_t2', zh: '蛇发石化死域', counterHint: '感电/冻结反应破除石化', envAffix: { id: 'mh_med_env', zh: '石化凝视', stat: 'spd', val: -3 }, breakElems: ['shock', 'freeze'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => pushMod(h, 'spd', -3, 2, '石化僵硬', 'b_mh_med:spd'));
        pushMod(boss, 'acc', 12, 2, '蛇发锁目', 'b_mh_med:acc');
        logMech(state, '🐍 [二阶段·石化死域] 英雄全员减速 -3（2回合），Boss 命中 +12！');
        return { triggered: true };
      }
    },
    mh_apophis: {
      id: 'mh_apophis', region: 'mediterranean_hades',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'mh_apo_t1', zh: '阿佩普噬日盘卷', counterHint: '照明/灼烧可驱散暗蛇' },
        { tier: 2, hpPct: 0.48, id: 'mh_apo_t2', zh: '混沌暗蛇吞舟', counterHint: '灼烧/感电反应重燃太阳舟', envAffix: { id: 'mh_apo_env', zh: '太阳舟熄灭', stat: 'acc', val: -12 }, breakElems: ['burn', 'shock'] }
      ],
      onPhase2(state, boss) {
        safeTorch(state, -20);
        pushMod(boss, 'dmgPct', 22, 2, '混沌噬日', 'b_mh_apo:dmg');
        logMech(state, '🌑 [二阶段·阿佩普噬日] 火把暴跌 -20，Boss 增伤 +22%！');
        return { triggered: true };
      }
    },

    // --- 4. Ancient Cradle (4) ---
    ac_ravana: {
      id: 'ac_ravana', region: 'ancient_cradle',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'ac_rav_t1', zh: '十首魔王多臂连斩蓄力', counterHint: '破甲/眩晕可打断连斩' },
        { tier: 2, hpPct: 0.48, id: 'ac_rav_t2', zh: '楞伽十首天魔舞', counterHint: '冻结/感电反应压制十首', envAffix: { id: 'ac_rav_env', zh: '十首魔威', stat: 'prot', val: -10 }, breakElems: ['freeze', 'shock'] }
      ],
      onPhase2(state, boss) {
        boss.riposteTurns = Math.max(boss.riposteTurns || 0, 2);
        pushMod(boss, 'dmgPct', 16, 2, '十首狂怒', 'b_ac_rav:dmg');
        logMech(state, '⚔️ [二阶段·十首反击阵] Boss 开启2回合反击且增伤 +16%！');
        return { triggered: true };
      }
    },
    ac_tiamat: {
      id: 'ac_tiamat', region: 'ancient_cradle',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'ac_tia_t1', zh: '提亚马特原初咸海涌', counterHint: '感电/冻结可凝滞黑泥' },
        { tier: 2, hpPct: 0.48, id: 'ac_tia_t2', zh: '混沌母神吞世潮', counterHint: '感电/灼烧反应蒸干黑潮', envAffix: { id: 'ac_tia_env', zh: '原初黑潮', stat: 'dodge', val: -10 }, breakElems: ['shock', 'burn'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => addDot(h, 'blight', 3, 2));
        boss.hp = Math.min(boss.maxHp || 100, (boss.hp || 0) + 18);
        logMech(state, '🌊 [二阶段·原初黑潮] 全队染毒且 Boss 回复 18 生命！');
        return { triggered: true };
      }
    },
    ac_kali: {
      id: 'ac_kali', region: 'ancient_cradle',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'ac_kal_t1', zh: '毁灭黑母血刃蓄力', counterHint: '眩晕/减速可打断血舞' },
        { tier: 2, hpPct: 0.48, id: 'ac_kal_t2', zh: '迦梨末世狂舞', counterHint: '冻结/诅咒反应镇压血舞', envAffix: { id: 'ac_kal_env', zh: '末世血鼓', stat: 'res_bleed', val: -20 }, breakElems: ['freeze', 'curse'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => addDot(h, 'bleed', 4, 2));
        pushMod(boss, 'spd', 3, 2, '血母狂步', 'b_ac_kal:spd');
        logMech(state, '🩸 [二阶段·迦梨血舞] 全队流血（每回合4点·2回合），Boss 速度 +3！');
        return { triggered: true };
      }
    },
    ac_rahu: {
      id: 'ac_rahu', region: 'ancient_cradle',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'ac_rah_t1', zh: '罗睺魔首蚀日蓄力', counterHint: '照明/标记可打断噬光' },
        { tier: 2, hpPct: 0.48, id: 'ac_rah_t2', zh: '天狗食日永夜降', counterHint: '灼烧/感电反应破暗', envAffix: { id: 'ac_rah_env', zh: '罗睺日蚀', stat: 'acc', val: -10 }, breakElems: ['burn', 'shock'] }
      ],
      onPhase2(state, boss) {
        safeTorch(state, -16);
        livingHeroes(state).forEach((h) => safeStress(state, h, 7, '蚀日恐慌'));
        logMech(state, '🌒 [二阶段·罗睺蚀日] 火把 -16 且全队 +7 压力！');
        return { triggered: true };
      }
    },

    // --- 5. Yomi Hyakki (4) ---
    yh_orochi: {
      id: 'yh_orochi', region: 'yomi_hyakki',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'yh_oro_t1', zh: '八岐大蛇毒炎吐息蓄力', counterHint: '冻结/破甲可斩断蛇首' },
        { tier: 2, hpPct: 0.48, id: 'yh_oro_t2', zh: '八首齐啸天丛云', counterHint: '冻结/感电反应镇压八首', envAffix: { id: 'yh_oro_env', zh: '八岐毒岚', stat: 'prot', val: -12 }, breakElems: ['freeze', 'shock'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => { addDot(h, 'burn', 3, 2); addDot(h, 'blight', 2, 2); });
        logMech(state, '🐉 [二阶段·八首毒炎] 全队同时陷入灼烧与剧毒！');
        return { triggered: true };
      }
    },
    yh_tamamo: {
      id: 'yh_tamamo', region: 'yomi_hyakki',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'yh_tam_t1', zh: '玉藻前九尾魅惑蓄力', counterHint: '反潜/标记可识破妖狐' },
        { tier: 2, hpPct: 0.48, id: 'yh_tam_t2', zh: '杀生石妖火幻境', counterHint: '感电/流血反应击碎杀生石', envAffix: { id: 'yh_tam_env', zh: '九尾迷心', stat: 'stressResist', val: -15 }, breakElems: ['shock', 'bleed'] }
      ],
      onPhase2(state, boss) {
        boss.stealth = 1;
        livingHeroes(state).forEach((h) => safeStress(state, h, 9, '杀生石低语'));
        logMech(state, '🦊 [二阶段·杀生石幻境] Boss 潜行 1回合，全队 +9 压力！');
        return { triggered: true };
      }
    },
    yh_shuten: {
      id: 'yh_shuten', region: 'yomi_hyakki',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'yh_shu_t1', zh: '酒吞童子鬼酒狂饮', counterHint: '眩晕/剧毒可打断豪饮' },
        { tier: 2, hpPct: 0.48, id: 'yh_shu_t2', zh: '大江山百鬼夜行锤', counterHint: '冻结/诅咒反应醒酒破防', envAffix: { id: 'yh_shu_env', zh: '鬼酒醉雾', stat: 'dodge', val: -10 }, breakElems: ['freeze', 'curse'] }
      ],
      onPhase2(state, boss) {
        pushMod(boss, 'dmgPct', 24, 2, '鬼酒醉狂', 'b_yh_shu:dmg');
        pushMod(boss, 'dodge', -10, 2, '醉步摇晃', 'b_yh_shu:dodge');
        logMech(state, '🍶 [二阶段·鬼酒狂暴] Boss 增伤 +24%（但闪避 -10）！');
        return { triggered: true };
      }
    },
    yh_raijin: {
      id: 'yh_raijin', region: 'yomi_hyakki',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'yh_rai_t1', zh: '雷神连鼓聚雷蓄力', counterHint: '位移/眩晕可打断击鼓' },
        { tier: 2, hpPct: 0.48, id: 'yh_rai_t2', zh: '建御雷天罚落雷', counterHint: '冻结/灼烧反应导走天雷', envAffix: { id: 'yh_rai_env', zh: '雷鼓震空', stat: 'spd', val: -2 }, breakElems: ['freeze', 'burn'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => { if (!h.elements) h.elements = {}; h.elements.shock = 2; });
        pushMod(boss, 'spd', 4, 2, '雷神疾鼓', 'b_yh_rai:spd');
        logMech(state, '🥁 [二阶段·雷鼓齐鸣] 英雄全员感电，Boss 速度 +4！');
        return { triggered: true };
      }
    },

    // --- 6. Mesoamerica Eclipse (4) ---
    me_quetzal: {
      id: 'me_quetzal', region: 'mesoamerica_eclipse',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'me_que_t1', zh: '堕落羽蛇风刃蓄力', counterHint: '拉拽/标记可击落羽蛇' },
        { tier: 2, hpPct: 0.48, id: 'me_que_t2', zh: '金星陨落风暴', counterHint: '冻结/流血反应折断蛇翼', envAffix: { id: 'me_que_env', zh: '羽蛇飓风', stat: 'acc', val: -10 }, breakElems: ['freeze', 'bleed'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => safeMove(state, h, 1));
        pushMod(boss, 'dodge', 14, 2, '羽蛇盘空', 'b_me_que:dodge');
        logMech(state, '🐍 [二阶段·羽蛇飓风] 吹退全队站位，Boss 闪避 +14！');
        return { triggered: true };
      }
    },
    me_tezcat: {
      id: 'me_tezcat', region: 'mesoamerica_eclipse',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'me_tez_t1', zh: '烟雾镜夜影分身', counterHint: '照明/反潜可照破黑曜镜' },
        { tier: 2, hpPct: 0.48, id: 'me_tez_t2', zh: '特斯卡特利波卡暗镜狱', counterHint: '灼烧/感电反应击碎烟镜', envAffix: { id: 'me_tez_env', zh: '烟雾黑镜', stat: 'crit', val: -8 }, breakElems: ['burn', 'shock'] }
      ],
      onPhase2(state, boss) {
        boss.stealth = 1;
        safeTorch(state, -15);
        logMech(state, '🪞 [二阶段·暗镜隐匿] Boss 潜行1回合并压低火把 -15！');
        return { triggered: true };
      }
    },
    me_huitzil: {
      id: 'me_huitzil', region: 'mesoamerica_eclipse',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'me_hui_t1', zh: '血阳战神祭坛燃血', counterHint: '冻结/眩晕可熄灭血坛' },
        { tier: 2, hpPct: 0.48, id: 'me_hui_t2', zh: '第五太阳纪血日爆', counterHint: '冻结/诅咒反应平息血日', envAffix: { id: 'me_hui_env', zh: '血阳酷热', stat: 'res_burn', val: -20 }, breakElems: ['freeze', 'curse'] }
      ],
      onPhase2(state, boss) {
        safeTorch(state, 18);
        livingHeroes(state).forEach((h) => addDot(h, 'burn', 4, 2));
        logMech(state, '☀️ [二阶段·血日暴晒] 强燃火把 +18 并令全队灼烧（每回合4点·2回合）！');
        return { triggered: true };
      }
    },
    me_mictlan: {
      id: 'me_mictlan', region: 'mesoamerica_eclipse',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'me_mic_t1', zh: '米克特兰骨王招魂', counterHint: '清尸/标记可打断招魂' },
        { tier: 2, hpPct: 0.48, id: 'me_mic_t2', zh: '死界九层骸骨潮', counterHint: '灼烧/感电反应净化骨潮', envAffix: { id: 'me_mic_env', zh: '死界寒骨', stat: 'healRecvPct', val: -25 }, breakElems: ['burn', 'shock'] }
      ],
      onPhase2(state, boss) {
        boss.shield = (boss.shield || 0) + 20;
        livingHeroes(state).forEach((h) => safeStress(state, h, 8, '骸骨哀歌'));
        logMech(state, '💀 [二阶段·死界骨甲] Boss 获 20 骨盾且全队 +8 压力！');
        return { triggered: true };
      }
    },

    // --- 7. R'lyeh Abyss (4) ---
    ra_cthulhu: {
      id: 'ra_cthulhu', region: 'rlyeh_abyss',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'ra_cth_t1', zh: '克苏鲁拉莱耶梦呓蓄力', counterHint: '减压/标记/眩晕可打断梦呓' },
        { tier: 2, hpPct: 0.48, id: 'ra_cth_t2', zh: '旧日支配者苏醒潮', counterHint: '冻结/诅咒反应重封星门', envAffix: { id: 'ra_cth_env', zh: '不可名状低语', stat: 'stressResist', val: -20 }, breakElems: ['freeze', 'curse'] }
      ],
      onPhase2(state, boss) {
        safeTorch(state, -18);
        livingHeroes(state).forEach((h) => safeStress(state, h, 11, '克苏鲁苏醒'));
        logMech(state, '🐙 [二阶段·旧日苏醒] 火把 -18 且全队 +11 压力！');
        return { triggered: true };
      }
    },
    ra_hastur: {
      id: 'ra_hastur', region: 'rlyeh_abyss',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'ra_has_t1', zh: '黄衣之王黄印展开', counterHint: '位移/眩晕可撕裂黄袍' },
        { tier: 2, hpPct: 0.48, id: 'ra_has_t2', zh: '卡尔克萨双日降临', counterHint: '灼烧/感电反应焚毁黄印', envAffix: { id: 'ra_has_env', zh: '黄印失神', stat: 'dodge', val: -12 }, breakElems: ['burn', 'shock'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => { h.marked = 2; pushMod(h, 'dodge', -12, 2, '黄印烙身', 'b_ra_has:dodge'); });
        logMech(state, '👑 [二阶段·黄印遍布] 全队被标记2回合且闪避 -12！');
        return { triggered: true };
      }
    },
    ra_nyarl: {
      id: 'ra_nyarl', region: 'rlyeh_abyss',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'ra_nya_t1', zh: '奈亚拉托提普千面切换', counterHint: '反潜/标记可锁定真身' },
        { tier: 2, hpPct: 0.48, id: 'ra_nya_t2', zh: '伏行之混沌乱阵灾', counterHint: '冻结/流血反应钉住千面', envAffix: { id: 'ra_nya_env', zh: '千面混沌', stat: 'acc', val: -12 }, breakElems: ['freeze', 'bleed'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => safeMove(state, h, (h.rank || 1) % 2 === 0 ? -1 : 1));
        pushMod(boss, 'spd', 4, 2, '伏行加速', 'b_ra_nya:spd');
        logMech(state, '🌀 [二阶段·伏行混沌] 全面打乱英雄站位，Boss 速度 +4！');
        return { triggered: true };
      }
    },
    ra_yog: {
      id: 'ra_yog', region: 'rlyeh_abyss',
      telegraphs: [
        { tier: 1, hpPct: 0.78, id: 'ra_yog_t1', zh: '犹格索托斯时空门开', counterHint: '破甲/感电可干扰门扉' },
        { tier: 2, hpPct: 0.48, id: 'ra_yog_t2', zh: '万物归一者时停潮', counterHint: '感电/灼烧反应关闭门扉', envAffix: { id: 'ra_yog_env', zh: '时空凝滞', stat: 'spd', val: -4 }, breakElems: ['shock', 'burn'] }
      ],
      onPhase2(state, boss) {
        livingHeroes(state).forEach((h) => pushMod(h, 'spd', -4, 2, '时空凝滞', 'b_ra_yog:spd'));
        boss.shield = (boss.shield || 0) + 24;
        logMech(state, '🔮 [二阶段·万物归一] 全队减速 -4（2回合），Boss 获 24 时空护盾！');
        return { triggered: true };
      }
    }
  });

  const REGION_ARCHETYPE_LIST = Object.freeze({
    northern_frost: ['nf_wolf', 'nf_serpent', 'nf_frostgiant', 'nf_witch'],
    celtic_mists: ['cm_balor', 'cm_morrigan', 'cm_wildhunt', 'cm_druid'],
    mediterranean_hades: ['mh_hades', 'mh_anubis', 'mh_medusa', 'mh_apophis'],
    ancient_cradle: ['ac_ravana', 'ac_tiamat', 'ac_kali', 'ac_rahu'],
    yomi_hyakki: ['yh_orochi', 'yh_tamamo', 'yh_shuten', 'yh_raijin'],
    mesoamerica_eclipse: ['me_quetzal', 'me_tezcat', 'me_huitzil', 'me_mictlan'],
    rlyeh_abyss: ['ra_cthulhu', 'ra_hastur', 'ra_nyarl', 'ra_yog']
  });

  function hashId(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = ((h * 31) + str.charCodeAt(i)) >>> 0;
    return h;
  }

  const PREFIX_TO_REGION = Object.freeze({
    cth: 'rlyeh_abyss',
    nor: 'northern_frost',
    sla: 'northern_frost',
    grk: 'mediterranean_hades',
    egy: 'mediterranean_hades',
    ind: 'ancient_cradle',
    sum: 'ancient_cradle',
    cel: 'celtic_mists',
    jpn: 'yomi_hyakki',
    azt: 'mesoamerica_eclipse'
  });

  function inferRegionFromBossId(boss) {
    const bid = typeof boss === 'string' ? boss : (boss && (boss.id || boss.bossId));
    if (!bid) return '';
    const prefix = String(bid).split('_')[0];
    return PREFIX_TO_REGION[prefix] || '';
  }

  function getBossArchetype(boss, regionId) {
    const rawReg = (boss && boss.region) || regionId || '';
    const reg = REGION_ARCHETYPE_LIST[rawReg] ? rawReg : (inferRegionFromBossId(boss) || 'northern_frost');
    const list = REGION_ARCHETYPE_LIST[reg] || REGION_ARCHETYPE_LIST.northern_frost;
    const bid = typeof boss === 'string' ? boss : (boss && (boss.id || boss.bossId));
    const key = bid ? list[hashId(String(bid)) % list.length] : list[0];
    return BOSS_ARCHETYPES[key];
  }

  function _isBossAiEn() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (typeof window !== 'undefined') {
        if (typeof window.DD_LANG === 'string') return /^en/i.test(window.DD_LANG);
        if (typeof window.__DD_LANG === 'string') return /^en/i.test(window.__DD_LANG);
        if (typeof window.__DD_LANG__ === 'string') return /^en/i.test(window.__DD_LANG__);
      }
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        var savedLang = localStorage.getItem('dd_lang') || localStorage.getItem('overload_dd_lang_v1');
        if (savedLang) return /^en/i.test(savedLang);
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  const BOSS_TELEGRAPH_EN_MAP = Object.freeze({
    nf_wolf_t1:  { en: 'Unchained Fenrir Pounce',      hint: 'Stun / Mark / Knockback interrupts pounce' },
    nf_wolf_t2:  { en: 'Fenrir Sun-Devouring Surge',   hint: 'Burn / Shock reaction shatters frost (Interrupt + Vulnerable)', env: 'Frostbite Howl' },
    nf_serp_t1:  { en: 'World Serpent Venom Surge',    hint: 'Freeze / Stun interrupts venom tide' },
    nf_serp_t2:  { en: 'Jormungandr Encircling Blight', hint: 'Freeze / Burn reaction purges venom wave', env: 'Venom Sea Mist' },
    nf_gi_t1:    { en: 'Frost Giant Glacial Stomp',    hint: 'Sunder / Burn shatters ice armor' },
    nf_gi_t2:    { en: 'Ymir Eternal Winter Collapse', hint: 'Burn / Bleed reaction shatters glacier', env: 'Permafrost Ground' },
    nf_wi_t1:    { en: 'Blackwood Witch Hex Chant',    hint: 'Pull / Silence / Stun interrupts chant' },
    nf_wi_t2:    { en: 'Baba Yaga Iron Mortar Crush',  hint: 'Shock / Curse reaction breaks hex', env: 'Witchwood Miasma' },
    cm_bal_t1:   { en: 'Balor Evil Eye Opening',       hint: 'Blind / Stun / Mark interrupts gaze' },
    cm_bal_t2:   { en: 'Scorched Earth Death Ray',     hint: 'Freeze / Shock reaction refracts beam', env: 'Scorching Gaze Mist' },
    cm_mor_t1:   { en: 'Morrigan Crow Flock Circling', hint: 'AoE reveal / Mark scatters crows' },
    cm_mor_t2:   { en: 'War-Crow Soul-Rend Formation', hint: 'Burn / Shock reaction scatters flock', env: 'Blood-Cry Crows' },
    cm_wh_t1:    { en: 'Annwn Wild Hunt Horn',         hint: 'Displacement / Stun breaks charge' },
    cm_wh_t2:    { en: 'Spectral Hound Stampede',      hint: 'Freeze / Bleed reaction halts stampede', env: 'Wild Hunt Fog' },
    cm_dr_t1:    { en: 'Ancient Grove Thorn Snare',    hint: 'Burn / Bleed severs thorns' },
    cm_dr_t2:    { en: 'Celtic Bloodwood Sacrifice',   hint: 'Burn / Curse reaction incinerates grove', env: 'Blood-Thorn Snare' },
    mh_had_t1:   { en: 'Hades Bident Thrust Charge',   hint: 'Mark / Sunder weakens Stygian armor' },
    mh_had_t2:   { en: 'Gates of Tartarus Unsealed',   hint: 'Shock / Burn reaction seals gates', env: 'Underworld Weight' },
    mh_anu_t1:   { en: 'Anubis Scales of Weighing',    hint: 'Stun / Curse disrupts the scales' },
    mh_anu_t2:   { en: 'Duat Heart-Devouring Verdict', hint: 'Freeze / Bleed reaction breaks judgment', env: 'Weighing of Souls' },
    mh_med_t1:   { en: 'Medusa Petrifying Gaze',       hint: 'Displacement / Stun evades gaze' },
    mh_med_t2:   { en: 'Gorgon Stone-Domain Hex',      hint: 'Shock / Freeze reaction shatters stone', env: 'Petrifying Glare' },
    mh_apo_t1:   { en: 'Apep Sun-Eater Coiling',       hint: 'Torch / Burn repels shadow serpent' },
    mh_apo_t2:   { en: 'Chaos Serpent Solar Eclipse',  hint: 'Burn / Shock reaction reignites Sun Barque', env: 'Extinguished Sun Barque' },
    ac_rav_t1:   { en: 'Ravana Ten-Arm Flurry Charge', hint: 'Sunder / Stun interrupts flurry' },
    ac_rav_t2:   { en: 'Lanka Ten-Headed Demon Dance', hint: 'Freeze / Shock reaction suppresses dance', env: 'Ten-Headed Dread' },
    ac_tia_t1:   { en: 'Tiamat Primordial Salt Surge', hint: 'Shock / Freeze congeals dark mud' },
    ac_tia_t2:   { en: 'Chaos Mother World-Swallow',   hint: 'Shock / Burn reaction evaporates tide', env: 'Primordial Black Tide' },
    ac_kal_t1:   { en: 'Kali Crimson Blade Charge',    hint: 'Stun / Slow interrupts blood dance' },
    ac_kal_t2:   { en: 'Kali Apocalyptic Frenzy',      hint: 'Freeze / Curse reaction quells frenzy', env: 'Doomsday Blood Drum' },
    ac_rah_t1:   { en: 'Rahu Demon-Head Eclipse',      hint: 'Torch / Mark interrupts light-drain' },
    ac_rah_t2:   { en: 'Eternal Night Sun-Swallow',    hint: 'Burn / Shock reaction breaks darkness', env: 'Rahu Eclipse' },
    yh_oro_t1:   { en: 'Orochi Venom-Flame Breath',    hint: 'Freeze / Sunder severs serpent head' },
    yh_oro_t2:   { en: 'Eight-Headed Kusanagi Roar',   hint: 'Freeze / Shock reaction subdues heads', env: 'Orochi Toxic Gale' },
    yh_tam_t1:   { en: 'Tamamo Nine-Tail Charm',       hint: 'Reveal / Mark exposes true fox' },
    yh_tam_t2:   { en: 'Killing Stone Foxfire Mirage', hint: 'Shock / Bleed reaction shatters stone', env: 'Nine-Tail Bewitchment' },
    yh_shu_t1:   { en: 'Shuten Oni-Sake Binge',        hint: 'Stun / Blight interrupts drinking' },
    yh_shu_t2:   { en: 'Oeyama Night Parade Smash',    hint: 'Freeze / Curse reaction sobers & breaks', env: 'Oni-Sake Haze' },
    yh_rai_t1:   { en: 'Raijin Thunder-Drum Charge',   hint: 'Displacement / Stun breaks drumming' },
    yh_rai_t2:   { en: 'Takemikazuchi Sky-Bolt',       hint: 'Freeze / Burn reaction grounds lightning', env: 'Sky-Shaking Drums' },
    me_que_t1:   { en: 'Fallen Quetzal Wind-Blade',    hint: 'Pull / Mark grounds feathered serpent' },
    me_que_t2:   { en: 'Morning Star Falling Tempest', hint: 'Freeze / Bleed reaction clips wings', env: 'Serpent Hurricane' },
    me_tez_t1:   { en: 'Smoking Mirror Night Clone',   hint: 'Torch / Reveal shatters obsidian mirror' },
    me_tez_t2:   { en: 'Tezcatlipoca Obsidian Prison', hint: 'Burn / Shock reaction breaks mirror', env: 'Obsidian Smoke Mirror' },
    me_hui_t1:   { en: 'Blood-Sun Altar Ignition',     hint: 'Freeze / Stun douses blood altar' },
    me_hui_t2:   { en: 'Fifth Sun Crimson Nova',       hint: 'Freeze / Curse reaction cools sun-flare', env: 'Blood-Sun Scorch' },
    me_mic_t1:   { en: 'Mictlan Bone-Lord Summoning',  hint: 'Corpse Clear / Mark interrupts ritual' },
    me_mic_t2:   { en: 'Nine-Underworld Bone Tide',    hint: 'Burn / Shock reaction purges bone tide', env: 'Underworld Bone Chill' },
    ra_cth_t1:   { en: 'Cthulhu Rlyeh Dream-Whisper',  hint: 'Stress Heal / Mark / Stun breaks chant' },
    ra_cth_t2:   { en: 'Great Old One Awakening Tide', hint: 'Freeze / Curse reaction reseals star-gate', env: 'Unspeakable Whispers' },
    ra_has_t1:   { en: 'Yellow King Sign Unfurling',   hint: 'Displacement / Stun tears yellow robe' },
    ra_has_t2:   { en: 'Carcosa Twin-Sun Descent',     hint: 'Burn / Shock reaction burns Yellow Sign', env: 'Yellow Sign Daze' },
    ra_nya_t1:   { en: 'Nyarlathotep Thousand-Mask',   hint: 'Reveal / Mark locks true form' },
    ra_nya_t2:   { en: 'Crawling Chaos Rank-Shatter',  hint: 'Freeze / Bleed reaction pins masks', env: 'Thousand-Mask Chaos' },
    ra_yog_t1:   { en: 'Yog-Sothoth Space-Time Gate',  hint: 'Sunder / Shock disrupts dimensional gate' },
    ra_yog_t2:   { en: 'All-in-One Time-Stop Surge',   hint: 'Shock / Burn reaction closes rift', env: 'Temporal Stasis' }
  });

  function getBossTelegraphs(boss, regionId) {
    const raw = getBossArchetype(boss, regionId).telegraphs || [];
    const enMode = _isBossAiEn();
    return raw.map((t) => {
      const m = BOSS_TELEGRAPH_EN_MAP[t.id];
      if (!m) return t;
      const out = Object.assign({}, t, {
        en: m.en,
        counterHintEn: m.hint
      });
      if (enMode) {
        out.zh = m.en;
        out.counterHint = m.hint;
      }
      if (t.envAffix) {
        out.envAffix = Object.assign({}, t.envAffix, { en: m.env || t.envAffix.zh });
        if (enMode && m.env) out.envAffix.zh = m.env;
      }
      return out;
    });
  }

  // ===== 6 TACTICAL MONSTER PRIMITIVES =====
  const MONSTER_PRIMITIVES = Object.freeze({
    shield_bearer(state, enemy) {
      const lowAlly = (state.enemies || []).find((e) => !e.dead && !e.isCorpse && e !== enemy && (e.hp || 0) < (e.maxHp || 40) * 0.5);
      if (!lowAlly) return null;
      lowAlly.shield = (lowAlly.shield || 0) + 10;
      pushMod(enemy, 'prot', 12, 1, '举盾掩护', 'mp_sb:prot');
      logMech(state, `🛡️ [举盾掩护] ${enemy.zh_name || enemy.id} 为残血同伴撑起 +10 护盾！`);
      return { triggered: true };
    },
    backline_hexer(state, enemy) {
      if ((enemy.rank || 1) < 3 || (state.torch == null ? 60 : state.torch) > 60) return null;
      const heroes = livingHeroes(state);
      if (!heroes.length) return null;
      safeStress(state, heroes[heroes.length - 1], 6, '后排咒缚');
      safeTorch(state, -4);
      logMech(state, `🔮 [后排咒缚] ${enemy.zh_name || enemy.id} 施咒令后排 +6 压力且火把 -4！`);
      return { triggered: true };
    },
    corpse_eater(state, enemy) {
      const corpse = (state.enemies || []).find((e) => e.isCorpse);
      if (!corpse) return null;
      corpse.isCorpse = false;
      corpse.dead = true;
      enemy.hp = Math.min(enemy.maxHp || 60, (enemy.hp || 0) + 12);
      pushMod(enemy, 'dmgPct', 15, 2, '噬尸狂化', 'mp_ce:dmg');
      logMech(state, `🦴 [噬尸狂化] ${enemy.zh_name || enemy.id} 吞食尸体回血 +12 且增伤 +15%！`);
      return { triggered: true };
    },
    rank_shuffler(state, enemy) {
      const heroes = livingHeroes(state);
      if (heroes.length < 2) return null;
      safeMove(state, heroes[0], 1);
      logMech(state, `🌀 [扰阵冲撞] ${enemy.zh_name || enemy.id} 撞退前排英雄 1 格！`);
      return { triggered: true };
    },
    stealth_ambusher(state, enemy) {
      if ((state.torch == null ? 60 : state.torch) > 45 || (enemy.stealth || 0) > 0) return null;
      enemy.stealth = 1;
      pushMod(enemy, 'crit', 12, 1, '暗影伏击', 'mp_sa:crit');
      logMech(state, `👤 [暗影伏击] ${enemy.zh_name || enemy.id} 借暗光遁入1回合潜行！`);
      return { triggered: true };
    },
    pack_enrager(state, enemy) {
      const deadAllies = (state.enemies || []).filter((e) => e.dead || e.isCorpse).length;
      if (deadAllies === 0) return null;
      pushMod(enemy, 'spd', 2, 2, '族群狂怒', 'mp_pe:spd');
      pushMod(enemy, 'dmgPct', 12, 2, '族群复仇', 'mp_pe:dmg');
      logMech(state, `🐺 [族群狂怒] ${enemy.zh_name || enemy.id} 见同伴倒下提速 +2 / 增伤 +12%！`);
      return { triggered: true };
    }
  });

  // ===== 7 REGION ELITE OVERRIDES =====
  const REGION_ELITE_MECHS = Object.freeze({
    northern_frost(state, enemy) {
      pushMod(enemy, 'prot', 12, 1, '霜林冰鳞', 're_nf:prot');
      safeTorch(state, -4);
      logMech(state, `❄️ [极北精英·冰鳞] ${enemy.zh_name || enemy.id} 凝霜护甲 +12%，火把 -4！`);
      return { triggered: true };
    },
    celtic_mists(state, enemy) {
      pushMod(enemy, 'dodge', 12, 1, '凯尔特迷雾步', 're_cm:dodge');
      logMech(state, `🌫️ [迷雾精英·雾步] ${enemy.zh_name || enemy.id} 融雾闪避 +12！`);
      return { triggered: true };
    },
    mediterranean_hades(state, enemy) {
      enemy.shield = (enemy.shield || 0) + 10;
      logMech(state, `🏺 [冥河精英·冥盾] ${enemy.zh_name || enemy.id} 召出 +10 冥河护盾！`);
      return { triggered: true };
    },
    ancient_cradle(state, enemy) {
      pushMod(enemy, 'dmgPct', 15, 1, '圣域业火', 're_ac:dmg');
      logMech(state, `🔥 [两河精英·业火] ${enemy.zh_name || enemy.id} 业火缠身增伤 +15%！`);
      return { triggered: true };
    },
    yomi_hyakki(state, enemy) {
      const h = livingHeroes(state)[0];
      if (h) safeStress(state, h, 5, '百鬼怨念');
      logMech(state, `👹 [黄泉精英·怨念] ${enemy.zh_name || enemy.id} 散发怨念令前排 +5 压力！`);
      return { triggered: true };
    },
    mesoamerica_eclipse(state, enemy) {
      if ((state.round || 1) % 2 === 0) return { triggered: false };
      const h = livingHeroes(state)[0];
      if (h) addDot(h, 'bleed', 2, 2);
      logMech(state, `🩸 [日蚀精英·血祭] ${enemy.zh_name || enemy.id} 祭刀划伤前排附加流血！`);
      return { triggered: true };
    },
    rlyeh_abyss(state, enemy) {
      safeTorch(state, -6);
      const h = livingHeroes(state)[0];
      if (h) safeStress(state, h, 6, '深渊低语');
      logMech(state, `🐙 [深渊精英·低语] ${enemy.zh_name || enemy.id} 压低火把 -6 并令前排 +6 压力！`);
      return { triggered: true };
    }
  });

  function dispatchEnemyAiMech(state, enemy, hook) {
    if (!state || !enemy || enemy.dead || enemy.isCorpse) return null;
    const round = state.round || 1;
    if (!enemy._aiMechIcd) enemy._aiMechIcd = Object.create(null);

    if (hook === 'on_boss_phase2' && enemy.tier === 'boss') {
      if (enemy._aiMechIcd.phase2) return null;
      enemy._aiMechIcd.phase2 = true;
      const arch = getBossArchetype(enemy, state.region && state.region.id);
      return arch.onPhase2(state, enemy);
    }

    if (hook === 'on_enemy_turn_start') {
      if (enemy.tier === 'boss') return null;
      const icdKey = `turn:${round}`;
      if (enemy._aiMechIcd[icdKey]) return null;
      if (enemy.tier === 'elite' || enemy.isElite) {
        const reg = enemy.region || (state.region && state.region.id) || 'northern_frost';
        const fn = REGION_ELITE_MECHS[reg];
        if (fn) {
          enemy._aiMechIcd[icdKey] = true;
          return fn(state, enemy);
        }
      }
      const primKeys = Object.keys(MONSTER_PRIMITIVES);
      const prim = enemy.aiPrimitive || primKeys[hashId(String(enemy.id || 'm')) % primKeys.length];
      const fn = MONSTER_PRIMITIVES[prim];
      if (fn) {
        const r = fn(state, enemy);
        if (r && r.triggered) enemy._aiMechIcd[icdKey] = true;
        return r;
      }
    }
    return null;
  }

  const _ELEM_EN_AI = {
    burn: 'Burn', shock: 'Shock', freeze: 'Freeze', bleed: 'Bleed', blight: 'Blight', curse: 'Curse', void: 'Void', sunder: 'Sunder',
  };

  function _slugTitleEn(id) {
    return String(id || '').replace(/^[a-z]{2,3}_/, '').split('_').filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  function _enrichTelegraphEn(t) {
    if (!t || typeof t !== 'object') return t;
    const enTitle = t.en || _slugTitleEn(t.id);
    const elems = Array.isArray(t.breakElems) && t.breakElems.length
      ? t.breakElems.map((e) => _ELEM_EN_AI[e] || e).join('/')
      : 'Stun/Move';
    const counterHintEn = t.counterHintEn || (t.tier >= 2
      ? ('Break with ' + elems + ' reaction to interrupt & expose!')
      : ('Stun, displace, or trigger ' + elems + ' to interrupt.'));
    const envAffix = t.envAffix
      ? Object.assign({}, t.envAffix, { en: t.envAffix.en || _slugTitleEn(t.envAffix.id) })
      : t.envAffix;
    return Object.assign({}, t, { en: enTitle, counterHintEn: counterHintEn, envAffix: envAffix });
  }

  Object.keys(BOSS_ARCHETYPES).forEach((ak) => {
    const arch = BOSS_ARCHETYPES[ak];
    if (arch && Array.isArray(arch.telegraphs)) {
      arch.telegraphs = arch.telegraphs.map(_enrichTelegraphEn);
    }
  });

  const api = {
    BOSS_ARCHETYPES,
    REGION_ARCHETYPE_LIST,
    MONSTER_PRIMITIVES,
    REGION_ELITE_MECHS,
    getBossArchetype,
    getBossTelegraphs,
    dispatchEnemyAiMech
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDBossAiMechs = api;
})(typeof window !== 'undefined' ? window : globalThis);
