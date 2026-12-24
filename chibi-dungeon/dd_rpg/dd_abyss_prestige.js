/* M5_R42: Abyssal Uncapped Resource Sink & Post-Champion-3 Prestige Soft-Reset Legacy Talents */
(function (global) {
  'use strict';

  function isEnLang() {
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (saved) return /^en/i.test(saved);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function diminishTier(lv, baseRate, softCap) {
    const n = Math.max(0, Math.floor(Number(lv) || 0));
    if (n <= 0) return 0;
    const t1 = Math.min(n, 5) * baseRate;
    const t2 = Math.max(0, Math.min(n - 5, 5)) * (baseRate * 0.5);
    const t3 = Math.max(0, n - 10) * (baseRate * 0.25);
    return Math.min(softCap, Math.round(t1 + t2 + t3));
  }

  const ABYSS_SINKS = [
    {
      id: 'abyss_might',
      icon: '⚔️',
      nameZh: '深渊锋刃',
      nameEn: 'Abyssal Edge',
      descZh: '每级全队伤害 +2% · 破甲 +1%（6级起递减，软上限 +20%/+10%）',
      descEn: 'Party DMG +2% · Armor Pen +1% per Lv (diminishes Lv.6+, cap +20%/+10%)',
      cost(lv) {
        return {
          gold: Math.round(600 * Math.pow(1.28, lv)),
          forgeOre: Math.round(12 * Math.pow(1.22, lv)),
          heirlooms: 0,
        };
      },
      bonus(lv) {
        return { dmgPct: diminishTier(lv, 2, 20), armorPenAdd: diminishTier(lv, 1, 10) };
      },
    },
    {
      id: 'abyss_vital',
      icon: '❤️',
      nameZh: '深渊血契',
      nameEn: 'Abyssal Bloodpact',
      descZh: '每级全队最大生命 +3% · 压力抗性 +1%（6级起递减，软上限 +30%/+12%）',
      descEn: 'Party Max HP +3% · Stress Res +1% per Lv (diminishes Lv.6+, cap +30%/+12%)',
      cost(lv) {
        return {
          gold: Math.round(550 * Math.pow(1.28, lv)),
          forgeOre: 0,
          heirlooms: Math.round(4 * Math.pow(1.20, lv)),
        };
      },
      bonus(lv) {
        return { maxHpPct: diminishTier(lv, 3, 30), stressResAdd: diminishTier(lv, 1, 12) };
      },
    },
    {
      id: 'abyss_tempo',
      icon: '⚡',
      nameZh: '深渊疾影',
      nameEn: 'Abyssal Swiftshadow',
      descZh: '每级全队暴击 +1.5% · 元素反应伤 +3%（6级起递减，软上限 +12%/+30%）',
      descEn: 'Party CRIT +1.5% · Reaction DMG +3% per Lv (diminishes Lv.6+, cap +12%/+30%)',
      cost(lv) {
        return {
          gold: Math.round(650 * Math.pow(1.28, lv)),
          forgeOre: Math.round(10 * Math.pow(1.22, lv)),
          heirlooms: Math.round(3 * Math.pow(1.18, lv)),
        };
      },
      bonus(lv) {
        return { critAdd: diminishTier(lv, 1.5, 12), reactDmgPct: diminishTier(lv, 3, 30) };
      },
    },
    {
      id: 'abyss_fortune',
      icon: '💎',
      nameZh: '深渊聚宝',
      nameEn: 'Abyssal Treasury',
      descZh: '每级远征金币与传家宝收益 +4%（6级起递减，软上限 +40%）',
      descEn: 'Expedition Gold & Heirlooms +4% per Lv (diminishes Lv.6+, cap +40%)',
      cost(lv) {
        return {
          gold: Math.round(700 * Math.pow(1.30, lv)),
          forgeOre: 0,
          heirlooms: Math.round(5 * Math.pow(1.22, lv)),
        };
      },
      bonus(lv) {
        return { lootPct: diminishTier(lv, 4, 40) };
      },
    },
  ];

  const LEGACY_TALENTS = [
    { id: 'ancestral_blood', icon: '🩸', nameZh: '先祖血脉', nameEn: 'Ancestral Blood', maxLv: 5, costPerLv: 1, descZh: '每级全队最大生命 +6%', descEn: 'Party Max HP +6% per Lv' },
    { id: 'abyss_pierce', icon: '🗡️', nameZh: '深渊破壁', nameEn: 'Abyssal Pierce', maxLv: 5, costPerLv: 1, descZh: '每级全队伤害 +5% · 暴击 +2%', descEn: 'Party DMG +5% · CRIT +2% per Lv' },
    { id: 'first_strike_momentum', icon: '⚡', nameZh: '初战蓄势', nameEn: 'First-Strike Momentum', maxLv: 3, costPerLv: 2, descZh: '每级全队速度 +1 · 精准 +4', descEn: 'Party SPD +1 · ACC +4 per Lv' },
    { id: 'eternal_sanctity', icon: '🛡️', nameZh: '永恒镇定', nameEn: 'Eternal Sanctity', maxLv: 5, costPerLv: 1, descZh: '每级压力抗性 +5% · 开局护盾 +4%', descEn: 'Stress Res +5% · Start Shield +4% per Lv' },
    { id: 'guild_dividend', icon: '👑', nameZh: '公会红利', nameEn: 'Guild Dividend', maxLv: 5, costPerLv: 1, descZh: '每级远征金币与传家宝 +10%', descEn: 'Expedition Gold & Heirlooms +10% per Lv' },
  ];

  const PRESTIGE_REQ_CLEARS = 3;

  // Blue-Team 90+ D3 Economy: Surplus Heirlooms/Ore -> Gold & Abyssal Forge Direct Offset + Veteran Stagecoach Recruit
  const SURPLUS_EXCHANGE_RATES = {
    heirlooms: { cost: 5, gold: 350, icon: '🏺', zh: '传家宝', en: 'Heirlooms' },
    forgeOre:  { cost: 15, gold: 300, icon: '⚒️', zh: '精铁', en: 'Ore' },
  };
  const FORGE_OFFSET_RATES = {
    heirloomGoldValue: 75,
    oreGoldValue: 22,
  };
  const VETERAN_RECRUIT_TIERS = {
    2: { level: 2, heirlooms: 6, minWeek: 4, minCoachLv: 2, quirks: 1, zh: '老兵 Lv.2', en: 'Veteran Lv.2' },
    3: { level: 3, heirlooms: 12, minWeek: 10, minCoachLv: 3, quirks: 2, zh: '老兵 Lv.3', en: 'Veteran Lv.3' },
  };

  function exchangeSurplusToGold(G, resourceType, batches) {
    ensureState(G);
    const rate = SURPLUS_EXCHANGE_RATES[resourceType];
    const n = Math.max(1, Math.floor(Number(batches) || 1));
    if (!G || !rate) return { ok: false, reason: isEnLang() ? 'Invalid resource type' : '无效资源类型' };
    const need = rate.cost * n;
    const have = Math.max(0, Number(G[resourceType]) || 0);
    if (have < need) return { ok: false, reason: isEnLang() ? ('Not enough ' + (rate.en || rate.zh)) : (rate.zh + '不足'), need: need, have: have };
    G[resourceType] = have - need;
    const gain = rate.gold * n;
    G.gold = Math.max(0, Number(G.gold) || 0) + gain;
    return { ok: true, resourceType: resourceType, spent: need, goldGained: gain, batches: n };
  }

  function exchangeGoldToOre(G, batches) {
    ensureState(G);
    const n = Math.max(1, Math.floor(Number(batches) || 1));
    const need = 320 * n;
    const have = Math.max(0, Number(G && G.gold) || 0);
    if (!G || have < need) return { ok: false, reason: isEnLang() ? 'Not enough Gold' : '金币不足', need: need, have: have };
    G.gold = have - need;
    const gain = 15 * n;
    G.forgeOre = Math.max(0, Number(G.forgeOre) || 0) + gain;
    return { ok: true, goldSpent: need, oreGained: gain, batches: n };
  }

  function computeAbyssUpgradePlan(G, sinkId) {
    ensureState(G);
    const spec = getSinkSpec(sinkId);
    if (!G || !spec) return { ok: false, reason: isEnLang() ? 'Invalid Abyss Forge slot' : '无效熔炉槽位' };
    const lv = Number(G.abyssForge[sinkId]) || 0;
    const c = spec.cost(lv);
    const haveGold = Math.max(0, Number(G.gold) || 0);
    const haveOre = Math.max(0, Number(G.forgeOre) || 0);
    const haveH = Math.max(0, Number(G.heirlooms) || 0);
    if (haveGold >= c.gold && haveOre >= c.forgeOre && haveH >= c.heirlooms) {
      return { ok: true, baseCost: c, goldSpent: c.gold, oreSpent: c.forgeOre, heirloomsSpent: c.heirlooms, offsetGold: 0, offsetHeirlooms: 0, offsetOre: 0, usedOffset: false };
    }
    const H_VAL = FORGE_OFFSET_RATES.heirloomGoldValue; // 75G
    const O_VAL = FORGE_OFFSET_RATES.oreGoldValue;      // 22G
    // Allow Heirlooms <-> Ore mutual offset and Heirlooms/Ore -> Gold offset, without draining operational Gold below 600G when compensating missing materials
    let goldSpent = Math.min(haveGold, c.gold);
    let oreSpent = Math.min(haveOre, c.forgeOre);
    let heirloomsSpent = Math.min(haveH, c.heirlooms);
    let remOre = haveOre - oreSpent;
    let remH = haveH - heirloomsSpent;

    const missingMat = (c.forgeOre - oreSpent) > 0 || (c.heirlooms - heirloomsSpent) > 0;
    if (missingMat && haveGold < c.gold) {
      return { ok: false, reason: isEnLang() ? 'Insufficient base materials' : '基础材料不足', baseCost: c, goldSpent: c.gold, oreSpent: c.forgeOre, heirloomsSpent: c.heirlooms, offsetGold: 0, offsetHeirlooms: 0, offsetOre: 0, usedOffset: false };
    }

    let shortfallVal = (c.gold - goldSpent) + (c.forgeOre - oreSpent) * O_VAL + (c.heirlooms - heirloomsSpent) * H_VAL;
    let offsetHeirlooms = 0;
    let offsetOre = 0;

    if (shortfallVal > 0 && remH > 0) {
      const useH = Math.min(remH, Math.ceil(shortfallVal / H_VAL));
      heirloomsSpent += useH;
      remH -= useH;
      offsetHeirlooms = useH;
      shortfallVal = Math.max(0, shortfallVal - useH * H_VAL);
    }
    if (shortfallVal > 0 && remOre > 0) {
      const useO = Math.min(remOre, Math.ceil(shortfallVal / O_VAL));
      oreSpent += useO;
      remOre -= useO;
      offsetOre = useO;
      shortfallVal = Math.max(0, shortfallVal - useO * O_VAL);
    }
    if (shortfallVal > 0) {
      return { ok: false, reason: isEnLang() ? 'Insufficient resources (including Heirloom/Ore offset)' : '资源不足（含传家宝/精铁直抵）', baseCost: c, goldSpent: goldSpent, oreSpent: oreSpent, heirloomsSpent: heirloomsSpent, offsetGold: 0, offsetHeirlooms: offsetHeirlooms, offsetOre: offsetOre, usedOffset: true };
    }
    return {
      ok: true,
      baseCost: c,
      goldSpent: goldSpent,
      oreSpent: oreSpent,
      heirloomsSpent: heirloomsSpent,
      offsetGold: Math.max(0, c.gold - goldSpent),
      offsetHeirlooms: offsetHeirlooms,
      offsetOre: offsetOre,
      usedOffset: true,
    };
  }

  function getVeteranRecruitSpec(G, tierLv) {
    const spec = VETERAN_RECRUIT_TIERS[Number(tierLv)];
    if (!spec) return null;
    const week = (G && Number(G.week)) || 1;
    const coachLv = (G && G.facilities && Number(G.facilities.stagecoach)) || 1;
    const hasGrave = !!(G && Array.isArray(G.graveyard) && G.graveyard.length > 0);
    const hasChamp = !!(G && Number(G.championClears) > 0);
    const unlocked = (spec.level === 2)
      ? (week >= spec.minWeek || coachLv >= spec.minCoachLv || hasGrave)
      : (week >= spec.minWeek || coachLv >= spec.minCoachLv || hasChamp);
    const affordable = unlocked && ((G && Number(G.heirlooms)) || 0) >= spec.heirlooms;
    return Object.assign({}, spec, { unlocked: unlocked, affordable: affordable });
  }

  function recruitVeteranHero(G, hero, tierLv) {
    ensureState(G);
    const spec = getVeteranRecruitSpec(G, tierLv);
    if (!G || !hero || !spec) return { ok: false, reason: isEnLang() ? 'Invalid veteran recruit tier' : '无效老兵征召档位' };
    if (Array.isArray(G.roster) && G.roster.some(function (x) { return x && x.id === hero.id; })) return { ok: false, reason: isEnLang() ? 'Hero is already in your roster' : '该英雄已在营地名册中，不可重复征召' };
    if (!spec.unlocked) return { ok: false, reason: isEnLang() ? ((spec.en || spec.zh) + ' not yet unlocked') : ('尚未解锁 ' + spec.zh) };
    if ((G.heirlooms || 0) < spec.heirlooms) return { ok: false, reason: isEnLang() ? 'Not enough Heirlooms' : '传家宝不足', need: spec.heirlooms };
    G.heirlooms = Math.max(0, (G.heirlooms || 0) - spec.heirlooms);
    hero.level = Math.max(Number(hero.level) || 1, spec.level);
    hero.skillLevel = Math.max(Number(hero.skillLevel) || 1, spec.level);
    hero.stress = 0;
    if (hero.stats && Number.isFinite(hero.stats.maxHp)) {
      hero.hp = hero.stats.maxHp;
    }
    return { ok: true, level: hero.level, heirloomsSpent: spec.heirlooms, quirks: spec.quirks };
  }

  function ensureState(G) {
    if (!G || typeof G !== 'object') return null;
    if (!G.abyssForge || typeof G.abyssForge !== 'object') {
      G.abyssForge = { abyss_might: 0, abyss_vital: 0, abyss_tempo: 0, abyss_fortune: 0 };
    }
    ABYSS_SINKS.forEach(function (s) {
      if (!Number.isFinite(G.abyssForge[s.id]) || G.abyssForge[s.id] < 0) G.abyssForge[s.id] = 0;
    });
    if (!Number.isFinite(G.championClears) || G.championClears < 0) G.championClears = 0;
    if (!G.prestige || typeof G.prestige !== 'object') {
      G.prestige = { rank: 0, points: 0, totalEarned: 0, talents: {} };
    }
    if (!G.prestige.talents || typeof G.prestige.talents !== 'object') G.prestige.talents = {};
    LEGACY_TALENTS.forEach(function (t) {
      if (!Number.isFinite(G.prestige.talents[t.id]) || G.prestige.talents[t.id] < 0) G.prestige.talents[t.id] = 0;
    });
    return G;
  }

  function getSinkSpec(sinkId) {
    return ABYSS_SINKS.find(function (s) { return s.id === sinkId; }) || null;
  }

  function getTalentSpec(talentId) {
    return LEGACY_TALENTS.find(function (t) { return t.id === talentId; }) || null;
  }

  function computeSinkNextDelta(spec, lv) {
    if (!spec || typeof spec.bonus !== 'function') {
      return { cur: {}, next: {}, deltas: {}, atCap: false };
    }
    const curLv = Math.max(0, Math.floor(Number(lv) || 0));
    const cur = spec.bonus(curLv) || {};
    const next = spec.bonus(curLv + 1) || {};
    const deltas = {};
    let hasGain = false;
    Object.keys(next).forEach(function (k) {
      const d = (Number(next[k]) || 0) - (Number(cur[k]) || 0);
      deltas[k] = d;
      if (d > 0) hasGain = true;
    });
    return { cur: cur, next: next, deltas: deltas, atCap: !hasGain };
  }

  function formatSinkDeltaLabel(spec, lv, en) {
    const info = computeSinkNextDelta(spec, lv);
    const labelMap = en
      ? { dmgPct: 'DMG', armorPenAdd: 'Pen', maxHpPct: 'HP', stressResAdd: 'StressRes', critAdd: 'CRIT', reactDmgPct: 'React', lootPct: 'Loot' }
      : { dmgPct: '伤害', armorPenAdd: '破甲', maxHpPct: '生命', stressResAdd: '抗压', critAdd: '暴击', reactDmgPct: '反应伤', lootPct: '收益' };
    const curParts = [];
    const deltaParts = [];
    Object.keys(info.next).forEach(function (k) {
      const lbl = labelMap[k] || k;
      const curVal = Number(info.cur[k]) || 0;
      const dVal = Number(info.deltas[k]) || 0;
      curParts.push(lbl + '+' + curVal + '%');
      if (dVal > 0) deltaParts.push(lbl + '+' + dVal + '%');
    });
    if (info.atCap) {
      return en
        ? ('Now: ' + curParts.join(' · ') + ' · Soft Cap MAX')
        : ('当前：' + curParts.join(' · ') + ' · 已达软上限');
    }
    return en
      ? ('Now: ' + curParts.join(' · ') + ' → Next: ' + deltaParts.join(' · '))
      : ('当前：' + curParts.join(' · ') + ' → 下级：' + deltaParts.join(' · '));
  }

  let _lastActionFeedback = '';

  function getTotalAbyssLevels(G) {
    if (!G || !G.abyssForge) return 0;
    return ABYSS_SINKS.reduce(function (acc, s) { return acc + (Number(G.abyssForge[s.id]) || 0); }, 0);
  }

  function upgradeAbyssSink(G, sinkId) {
    ensureState(G);
    const spec = getSinkSpec(sinkId);
    if (!G || !spec) return { ok: false, reason: isEnLang() ? 'Invalid Abyss Forge slot' : '无效熔炉槽位' };
    const lv = Number(G.abyssForge[sinkId]) || 0;
    const plan = computeAbyssUpgradePlan(G, sinkId);
    if (!plan.ok) {
      return { ok: false, reason: plan.reason || (isEnLang() ? 'Insufficient resources' : '资源不足'), cost: plan.baseCost, plan: plan };
    }
    G.gold = Math.max(0, (G.gold || 0) - plan.goldSpent);
    G.forgeOre = Math.max(0, (G.forgeOre || 0) - plan.oreSpent);
    G.heirlooms = Math.max(0, (G.heirlooms || 0) - plan.heirloomsSpent);
    G.abyssForge[sinkId] = lv + 1;
    return { ok: true, sinkId: sinkId, newLevel: lv + 1, cost: plan.baseCost, plan: plan };
  }

  function computePrestigeReward(G) {
    ensureState(G);
    if (!G) return 0;
    const clears = Math.max(0, Number(G.championClears) || 0);
    const abyssSum = getTotalAbyssLevels(G);
    return 3 + Math.floor(clears / 2) + Math.floor(abyssSum / 5);
  }

  function canPrestige(G) {
    ensureState(G);
    return !!(G && (G.championClears || 0) >= PRESTIGE_REQ_CLEARS);
  }

  function performPrestigeReset(G) {
    ensureState(G);
    if (!canPrestige(G)) {
      return { ok: false, reason: isEnLang() ? ('Defeat at least ' + PRESTIGE_REQ_CLEARS + ' Champion/Darkest Bosses first') : ('需先击败至少 ' + PRESTIGE_REQ_CLEARS + ' 名冠军/暗黑难度首领') };
    }
    const rewardPts = computePrestigeReward(G);
    G.prestige.rank = (G.prestige.rank || 0) + 1;
    if (global.DDChangelogFunnel && typeof global.DDChangelogFunnel.recordEvent === 'function') global.DDChangelogFunnel.recordEvent('prestige_reset');
    G.prestige.points = (G.prestige.points || 0) + rewardPts;
    G.prestige.totalEarned = (G.prestige.totalEarned || 0) + rewardPts;

    // Soft reset campaign progression while preserving prestige, talents, codex & evo unlocks
    G.week = 1;
    G.gold = 650 + G.prestige.rank * 250;
    G.forgeOre = 18 + G.prestige.rank * 6;
    G.heirlooms = 12 + G.prestige.rank * 4;
    G.bossRelics = 0;
    G.vault = [];
    G.exp = null;
    G.championClears = 0;
    ABYSS_SINKS.forEach(function (s) { G.abyssForge[s.id] = 0; });

    // Soft-reset roster levels/stress while keeping heroes playable (zero softlock)
    if (Array.isArray(G.roster)) {
      G.roster.forEach(function (h) {
        if (!h) return;
        h.level = 0;
        h.xp = 0;
        h.stress = 0;
        if (h.stats && Number.isFinite(h.stats.maxHp)) h.hp = h.stats.maxHp;
        h.equipment = {};
        h.equips = {};
      });
    }
    G.restingUids = [];
    return { ok: true, newRank: G.prestige.rank, pointsGained: rewardPts, totalPoints: G.prestige.points };
  }

  function upgradeLegacyTalent(G, talentId) {
    ensureState(G);
    const spec = getTalentSpec(talentId);
    if (!G || !spec) return { ok: false, reason: isEnLang() ? 'Invalid Legacy Talent' : '无效传承天赋' };
    const lv = Number(G.prestige.talents[talentId]) || 0;
    if (lv >= spec.maxLv) return { ok: false, reason: isEnLang() ? 'Max level reached' : '已达满级' };
    if ((G.prestige.points || 0) < spec.costPerLv) return { ok: false, reason: isEnLang() ? 'Not enough Legacy Seals' : '荣耀印记不足' };
    G.prestige.points -= spec.costPerLv;
    G.prestige.talents[talentId] = lv + 1;
    return { ok: true, talentId: talentId, newLevel: lv + 1, remainingPoints: G.prestige.points };
  }

  function computeCombatBonuses(G) {
    ensureState(G);
    const out = {
      maxHpPct: 0,
      dmgPct: 0,
      critAdd: 0,
      spdAdd: 0,
      accAdd: 0,
      armorPenAdd: 0,
      reactDmgPct: 0,
      stressResAdd: 0,
      startShieldPct: 0,
      lootPct: 0,
      lootMul: 1.0,
    };
    if (!G) return out;
    ABYSS_SINKS.forEach(function (s) {
      const lv = Number(G.abyssForge[s.id]) || 0;
      if (lv <= 0) return;
      const b = s.bonus(lv);
      Object.keys(b).forEach(function (k) { out[k] = (out[k] || 0) + b[k]; });
    });
    const t = G.prestige.talents || {};
    out.maxHpPct += (t.ancestral_blood || 0) * 6;
    out.dmgPct += (t.abyss_pierce || 0) * 5;
    out.critAdd += (t.abyss_pierce || 0) * 2;
    out.spdAdd += (t.first_strike_momentum || 0) * 1;
    out.accAdd += (t.first_strike_momentum || 0) * 4;
    out.stressResAdd += (t.eternal_sanctity || 0) * 5;
    out.startShieldPct += (t.eternal_sanctity || 0) * 4;
    out.lootPct += (t.guild_dividend || 0) * 10;
    out.lootMul = +(1 + out.lootPct / 100).toFixed(4);
    return out;
  }

  function applyBonusesToHeroCopy(copy, G) {
    if (!copy || !copy.stats || !G) return null;
    const b = computeCombatBonuses(G);
    if (b.maxHpPct > 0) {
      const mul = 1 + b.maxHpPct / 100;
      copy.stats.maxHp = Math.max(1, Math.round((copy.stats.maxHp || 30) * mul));
      if (Number.isFinite(copy.hp)) copy.hp = Math.min(copy.stats.maxHp, Math.round(copy.hp * mul));
    }
    if (b.dmgPct > 0) copy.stats.dmgPct = (copy.stats.dmgPct || 0) + b.dmgPct;
    if (b.critAdd > 0) copy.stats.critMod = (copy.stats.critMod || 0) + b.critAdd;
    if (b.spdAdd > 0) copy.stats.spd = (copy.stats.spd || 5) + b.spdAdd;
    if (b.accAdd > 0) copy.stats.accMod = (copy.stats.accMod || 0) + b.accAdd;
    if (b.armorPenAdd > 0) copy.stats.armorPen = (copy.stats.armorPen || 0) + b.armorPenAdd;
    if (b.reactDmgPct > 0) copy.stats.reactDmgPct = (copy.stats.reactDmgPct || 0) + b.reactDmgPct;
    if (b.stressResAdd > 0) copy.stats.stressResist = (copy.stats.stressResist || 0) + b.stressResAdd;
    return b;
  }

  function applyBonusesOnCombatStart(combatState, G) {
    if (!combatState || !G) return null;
    const b = computeCombatBonuses(G);
    if (b.startShieldPct > 0 && Array.isArray(combatState.heroes)) {
      combatState.heroes.forEach(function (h) {
        if (!h || h.dead) return;
        const sh = Math.max(1, Math.round((h.maxHp || 30) * (b.startShieldPct / 100)));
        h.shield = (h.shield || 0) + sh;
      });
    }
    const totalLv = getTotalAbyssLevels(G);
    if ((totalLv > 0 || (G.prestige && G.prestige.rank > 0)) && Array.isArray(combatState.log)) {
      const _enLog = isEnLang();
      combatState.log.push(
        _enLog
          ? ('🔥 [Abyssal Forge Lv.' + totalLv + ' / Prestige ' + ((G.prestige && G.prestige.rank) || 0) + '] DMG+' + b.dmgPct + '% · HP+' + b.maxHpPct + '% · CRIT+' + b.critAdd + '% · Loot×' + b.lootMul)
          : ('🔥 [深渊熔炉 Lv.' + totalLv + ' / 荣耀阶级 ' + ((G.prestige && G.prestige.rank) || 0) + '] 伤害+' + b.dmgPct + '% · 生命+' + b.maxHpPct + '% · 暴击+' + b.critAdd + '% · 收益×' + b.lootMul)
      );
    }
    return b;
  }

  function getLiveG() {
    if (global.__DD_M5_R37_API__ && typeof global.__DD_M5_R37_API__.getGameState === 'function') {
      return global.__DD_M5_R37_API__.getGameState();
    }
    return null;
  }

  function persistLive() {
    if (global.__DD_M5_R37_API__ && typeof global.__DD_M5_R37_API__.persist === 'function') {
      global.__DD_M5_R37_API__.persist();
    }
    if (typeof global.renderAll === 'function') global.renderAll();
  }

  function renderAbyssPrestigePanel() {
    if (typeof document === 'undefined') return;
    const secGuild = document.getElementById('secGuild');
    if (!secGuild) return;
    const G = getLiveG();
    if (!G) return;
    ensureState(G);

    let card = document.getElementById('ddM5R42AbyssPrestigeCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'ddM5R42AbyssPrestigeCard';
      card.style.cssText = 'margin:14px 0 8px;padding:14px;border-radius:14px;background:linear-gradient(135deg,#1b1236 0%,#120d26 100%);border:1.5px solid rgba(168,85,247,0.52);color:#f5f0ff;';
      secGuild.appendChild(card);
    }
    const en = isEnLang();
    const b = computeCombatBonuses(G);
    const ready = canPrestige(G);
    const rew = computePrestigeReward(G);

    const sinksHtml = ABYSS_SINKS.map(function (s) {
      const lv = G.abyssForge[s.id] || 0;
      const plan = computeAbyssUpgradePlan(G, s.id);
      const deltaInfo = computeSinkNextDelta(s, lv);
      const deltaLabel = formatSinkDeltaLabel(s, lv, en);
      const c = plan.baseCost || s.cost(lv);
      const afford = !!plan.ok && !deltaInfo.atCap;
      const isOffset = afford && (!!plan.usedOffset || plan.offsetGold > 0);
      const costParts = [];
      if (isOffset) {
        if (plan.goldSpent > 0) costParts.push(plan.goldSpent + '🪙');
        if (plan.oreSpent > 0) costParts.push(plan.oreSpent + '⚒️');
        if (plan.heirloomsSpent > 0) costParts.push(plan.heirloomsSpent + '🏺');
      } else {
        costParts.push(c.gold + '🪙');
        if (c.forgeOre > 0) costParts.push(c.forgeOre + '⚒️');
        if (c.heirlooms > 0) costParts.push(c.heirlooms + '🏺');
      }
      const btnText = deltaInfo.atCap
        ? (en ? 'Soft Cap MAX' : '已达软上限')
        : ((en ? (isOffset ? 'Offset (' : 'Upgrade (') : (isOffset ? '直抵强化 (' : '强化 (')) + costParts.join('+') + ')');
      return (
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.10);">' +
          '<div style="min-width:170px;flex:1;">' +
            '<div style="font-weight:800;font-size:13px;color:#fde68a;">' + s.icon + ' ' + (en ? (s.nameEn || s.nameZh) : s.nameZh) + ' <span style="color:#c4b5fd;">Lv.' + lv + '</span></div>' +
            '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + (en ? (s.descEn || s.descZh) : s.descZh) + '</div>' +
            '<div style="font-size:11px;color:' + (deltaInfo.atCap ? '#86efac' : '#a5f3fc') + ';margin-top:3px;font-weight:700;">' + deltaLabel + '</div>' +
          '</div>' +
          '<button type="button" class="q-btn ' + (afford ? 'q-btn-gold' : '') + '" data-abyss-up="' + s.id + '" style="min-height:44px;min-width:118px;font-size:12px;"' + (deltaInfo.atCap ? ' disabled' : '') + '>' + btnText + '</button>' +
        '</div>'
      );
    }).join('');

    const talentsHtml = LEGACY_TALENTS.map(function (t) {
      const lv = G.prestige.talents[t.id] || 0;
      const maxed = lv >= t.maxLv;
      const afford = !maxed && (G.prestige.points || 0) >= t.costPerLv;
      return (
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(250,204,21,0.22);">' +
          '<div style="min-width:170px;flex:1;">' +
            '<div style="font-weight:800;font-size:12.5px;color:#fef08a;">' + t.icon + ' ' + (en ? (t.nameEn || t.nameZh) : t.nameZh) + ' (' + lv + '/' + t.maxLv + ')</div>' +
            '<div style="font-size:11.5px;color:#cbd5e1;">' + (en ? (t.descEn || t.descZh) : t.descZh) + '</div>' +
          '</div>' +
          '<button type="button" class="q-btn ' + (afford ? 'q-btn-coral' : '') + '" data-legacy-up="' + t.id + '" style="min-height:44px;min-width:104px;font-size:12px;"' + (maxed ? ' disabled' : '') + '>' +
            (maxed ? (en ? 'MAX' : '已满级') : ((en ? 'Upgrade (' : '升级 (') + t.costPerLv + '👑)')) +
          '</button>' +
        '</div>'
      );
    }).join('');

    const curGold = Math.max(0, Math.floor(Number(G.gold) || 0));
    const curOre = Math.max(0, Math.floor(Number(G.forgeOre) || 0));
    const curHeirlooms = Math.max(0, Math.floor(Number(G.heirlooms) || 0));
    const canH5 = curHeirlooms >= 25;
    const canO5 = curOre >= 75;
    const feedbackHtml = _lastActionFeedback
      ? '<div id="ddAbyssActionFeedback" style="margin-bottom:8px;padding:6px 10px;border-radius:8px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.42);font-size:12px;color:#d1fae5;font-weight:700;">' + _lastActionFeedback + '</div>'
      : '';

    card.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
        '<div>' +
          '<div style="font-size:15px;font-weight:900;color:#e9d5ff;">' + (en ? '🔥 Abyssal Forge & 👑 Prestige (Surplus Heirlooms/Ore Offset Gold)' : '🔥 深渊无尽熔炉 & 👑 荣耀传承（支持溢出传家宝/精铁直抵金币）') + '</div>' +
          '<div style="font-size:12px;color:#cbd5e1;margin-top:2px;">' + (en ? ('Total Bonus: DMG+' + b.dmgPct + '% · HP+' + b.maxHpPct + '% · CRIT+' + b.critAdd + '% · SPD+' + b.spdAdd + ' · Loot×' + b.lootMul) : ('当前总加成：伤害+' + b.dmgPct + '% · 生命+' + b.maxHpPct + '% · 暴击+' + b.critAdd + '% · 速度+' + b.spdAdd + ' · 收益×' + b.lootMul)) + '</div>' +
          '<div id="ddAbyssStockBar" style="font-size:11.5px;color:#fde68a;margin-top:3px;font-weight:700;">' + (en ? ('Vault Stock: ' + curGold + '🪙 · ' + curOre + '⚒️ · ' + curHeirlooms + '🏺') : ('当前库存：' + curGold + '🪙 · ' + curOre + '⚒️ · ' + curHeirlooms + '🏺')) + '</div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          '<button type="button" class="q-btn ' + (curHeirlooms >= 5 ? 'q-btn-mint' : '') + '" data-abyss-ex="heirlooms" data-abyss-batches="1" style="min-height:44px;font-size:12px;padding:6px 12px;"' + (curHeirlooms >= 5 ? '' : ' disabled') + '>' + (en ? '🏺 5→350🪙' : '🏺 5传家宝→350🪙') + '</button>' +
          '<button type="button" class="q-btn ' + (canH5 ? 'q-btn-mint' : '') + '" data-abyss-ex="heirlooms" data-abyss-batches="5" style="min-height:44px;font-size:12px;padding:6px 12px;"' + (canH5 ? '' : ' disabled') + '>' + (en ? '🏺 ×5 (25→1750🪙)' : '🏺 ×5 (25→1750🪙)') + '</button>' +
          '<button type="button" class="q-btn ' + (curOre >= 15 ? 'q-btn-mint' : '') + '" data-abyss-ex="forgeOre" data-abyss-batches="1" style="min-height:44px;font-size:12px;padding:6px 12px;"' + (curOre >= 15 ? '' : ' disabled') + '>' + (en ? '⚒️ 15→300🪙' : '⚒️ 15精铁→300🪙') + '</button>' +
          '<button type="button" class="q-btn ' + (canO5 ? 'q-btn-mint' : '') + '" data-abyss-ex="forgeOre" data-abyss-batches="5" style="min-height:44px;font-size:12px;padding:6px 12px;"' + (canO5 ? '' : ' disabled') + '>' + (en ? '⚒️ ×5 (75→1500🪙)' : '⚒️ ×5 (75→1500🪙)') + '</button>' +
        '</div>' +
      '</div>' +
      feedbackHtml +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;margin-bottom:12px;">' + sinksHtml + '</div>' +
      '<div style="padding:10px 12px;border-radius:12px;background:rgba(88,28,135,0.26);border:1px solid rgba(250,204,21,0.38);">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<div>' +
            '<div style="font-weight:900;font-size:13.5px;color:#fde047;">' + (en ? ('👑 Prestige Rank ' + G.prestige.rank + ' · Legacy Seals: ' + G.prestige.points) : ('👑 荣耀阶级 ' + G.prestige.rank + ' · 可用荣耀印记：' + G.prestige.points)) + '</div>' +
            '<div style="font-size:11.5px;color:#e2e8f0;margin-top:2px;">' + (en ? ('Champion/Darkest Boss Clears: ' + G.championClears + '/' + PRESTIGE_REQ_CLEARS + ' (Soft-resets campaign & vault, keeps Legacy Talents permanently and grants +' + rew + ' Seals)') : ('冠军/暗黑首领击杀进度：' + G.championClears + '/' + PRESTIGE_REQ_CLEARS + '（达标后软重置周目与仓库，永久保留传承天赋并获得 +' + rew + ' 荣耀印记）')) + '</div>' +
          '</div>' +
          '<button type="button" id="btnTriggerPrestigeReset" class="q-btn ' + (ready ? 'q-btn-coral' : '') + '" style="min-height:44px;min-width:152px;font-size:12.5px;"' + (ready ? '' : ' disabled') + '>' + (en ? ('👑 Prestige Reset (+' + rew + ' Seals)') : ('👑 荣耀软重置 (+' + rew + '印记)')) + '</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:7px;">' + talentsHtml + '</div>' +
      '</div>';

    card.querySelectorAll('[data-abyss-ex]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const rType = btn.getAttribute('data-abyss-ex');
        const batches = Math.max(1, parseInt(btn.getAttribute('data-abyss-batches') || '1', 10) || 1);
        const res = exchangeSurplusToGold(G, rType, batches);
        if (res.ok) {
          const spec = SURPLUS_EXCHANGE_RATES[rType];
          _lastActionFeedback = isEnLang()
            ? ('Converted ' + res.spent + (spec ? spec.icon : '') + ' → +' + res.goldGained + '🪙')
            : ('已兑换 ' + res.spent + (spec ? spec.icon : '') + ' → +' + res.goldGained + '🪙');
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.8 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          persistLive();
        } else {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.55 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
        renderAbyssPrestigePanel();
      });
    });
    card.querySelectorAll('[data-abyss-up]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const sinkId = btn.getAttribute('data-abyss-up');
        const res = upgradeAbyssSink(G, sinkId);
        if (res.ok) {
          const spec = getSinkSpec(sinkId);
          const sName = spec ? (isEnLang() ? (spec.nameEn || spec.nameZh) : spec.nameZh) : sinkId;
          _lastActionFeedback = isEnLang()
            ? ('Upgraded ' + sName + ' to Lv.' + res.level + (res.usedOffset ? ' (Surplus Offset)' : ''))
            : ('已强化 ' + sName + ' 至 Lv.' + res.level + (res.usedOffset ? '（溢出材料直抵）' : ''));
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('bounty_complete', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          persistLive();
        } else {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.55 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
        renderAbyssPrestigePanel();
      });
    });
    card.querySelectorAll('[data-legacy-up]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tid = btn.getAttribute('data-legacy-up');
        const res = upgradeLegacyTalent(G, tid);
        if (res.ok) {
          const spec = getTalentSpec(tid);
          const tName = spec ? (isEnLang() ? (spec.nameEn || spec.nameZh) : spec.nameZh) : tid;
          _lastActionFeedback = isEnLang()
            ? ('Unlocked ' + tName + ' Lv.' + res.level)
            : ('已升级传承天赋 ' + tName + ' Lv.' + res.level);
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          persistLive();
        } else {
          try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('ui_click', { pitchMul: 0.72, gainScale: 0.55 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        }
        renderAbyssPrestigePanel();
      });
    });
    const resetBtn = card.querySelector('#btnTriggerPrestigeReset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        const runReset = function () {
          const res = performPrestigeReset(G);
          if (res.ok) {
            try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.9 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
            persistLive();
          }
          renderAbyssPrestigePanel();
        };
        if (typeof global.openConfirmModal === 'function') {
          global.openConfirmModal(
            en ? '👑 Confirm Prestige Soft-Reset?' : '👑 确认执行荣耀软重置？',
            en ? 'Campaign progress and vault will be soft-reset while keeping Legacy Talents and granting Legacy Seals.' : '将软重置当前周目进度与仓库，永久保留传承天赋并获得荣耀印记，确认执行？',
            runReset
          );
        } else {
          runReset();
        }
      });
    }
  }

  function boot() {
    if (typeof document === 'undefined') return;
    renderAbyssPrestigePanel();
    const guildTab = document.querySelector('[data-sec="secGuild"], #tabGuild');
    if (guildTab) {
      guildTab.addEventListener('click', function () {
        if (typeof setTimeout === 'function') setTimeout(renderAbyssPrestigePanel, 40);
      });
    }
    ['btnLangHamlet', 'btnLangStage'].forEach(function (id) {
      const langBtn = document.getElementById(id);
      if (langBtn) {
        langBtn.addEventListener('click', function () {
          _lastActionFeedback = '';
          if (typeof setTimeout === 'function') setTimeout(renderAbyssPrestigePanel, 60);
        });
      }
    });
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('dd:lang-changed', function () {
        _lastActionFeedback = '';
        renderAbyssPrestigePanel();
      });
    }

  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }

  const api = {
    ABYSS_SINKS: ABYSS_SINKS,
    LEGACY_TALENTS: LEGACY_TALENTS,
    PRESTIGE_REQ_CLEARS: PRESTIGE_REQ_CLEARS,
    ensureState: ensureState,
    SURPLUS_EXCHANGE_RATES: SURPLUS_EXCHANGE_RATES,
    FORGE_OFFSET_RATES: FORGE_OFFSET_RATES,
    VETERAN_RECRUIT_TIERS: VETERAN_RECRUIT_TIERS,
    exchangeSurplusToGold: exchangeSurplusToGold, exchangeGoldToOre,
    computeAbyssUpgradePlan: computeAbyssUpgradePlan,
    computeSinkNextDelta: computeSinkNextDelta,
    formatSinkDeltaLabel: formatSinkDeltaLabel,
    getVeteranRecruitSpec: getVeteranRecruitSpec,
    recruitVeteranHero: recruitVeteranHero,
    upgradeAbyssSink: upgradeAbyssSink,
    computePrestigeReward: computePrestigeReward,
    canPrestige: canPrestige,
    performPrestigeReset: performPrestigeReset,
    upgradeLegacyTalent: upgradeLegacyTalent,
    computeCombatBonuses: computeCombatBonuses,
    applyBonusesToHeroCopy: applyBonusesToHeroCopy,
    applyBonusesOnCombatStart: applyBonusesOnCombatStart,
    renderAbyssPrestigePanel: renderAbyssPrestigePanel,
  };

  global.DDAbyssPrestige = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
