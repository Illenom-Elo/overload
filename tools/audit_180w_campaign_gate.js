#!/usr/bin/env node
'use strict';

/**
 * Permanent P0 Gate: 180-Week Multi-Archetype Campaign Closure, Opening Pacing & Cashflow Audit
 * Covers 4 archetypes (all 12 heroes) x 2 modes (HUMAN / AUTO) x 180 weeks = 1,440 simulated weeks.
 *
 * Hard Assertions:
 *  0a. Static curve: DD_DIFFICULTIES.apprentice.hpMul < veteran.hpMul < champion.hpMul < darkest.hpMul,
 *      and no hardcoded `elapsedDays = 5.9` apprentice inflation in dd_combat_engine.js.
 *  0b. Week 0 / Apprentice first-battle opening pacing: normal mob HP <= 185 (forbids 211-243 HP sponge),
 *      max mob crit <= 32, and smooth apprentice -> veteran gradient (veteran winPct >= 45% per archetype).
 *  1.  arch1 (balanced starter) & arch3 (lifesteal/dance) apprentice win rate >= 55% (no collapse / >45% wipe).
 *  2.  No across-the-board HUMAN << AUTO inversion (avgHuman >= avgAuto - 5%, no arch Human < Auto - 15%).
 *  3.  180-week tier progression: all 4 archetypes reach Veteran & Champion, >= 3/4 reach Darkest.
 *  4.  Endgame sink closure: Abyss Forge total level > 0 for all 4/4 archetypes & Prestige rank > 0 for >= 3/4.
 *  5.  Cashflow & deadlock check: no one-way gold bleed (820G -> <=240G while winning early weeks) and
 *      zero resource deadlock (final forgeOre < 250 and heirlooms < 250 across all 8 runs).
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO_ROOT = path.resolve(__dirname, '..');
const STRICT = process.argv.includes('--strict');

const ARCHETYPES = [
  { id: 'arch1_balanced',        zh: '初始均衡', heroes: ['gpt_dragon', 'mistral_baguette', 'claude_flame', 'minimax_conch'] },
  { id: 'arch2_elemental',       zh: '元素反应', heroes: ['ds_whale', 'claude_flame', 'gemini_cat', 'qwen_summon'] },
  { id: 'arch3_lifesteal_dance', zh: '吸血换位', heroes: ['grok_vamp', 'mistral_baguette', 'llama_alpaca', 'minimax_conch'] },
  { id: 'arch4_curse_charm',     zh: '诅咒魅惑', heroes: ['kimi_moon', 'glm_fox', 'mimo_jester', 'ds_whale'] },
];

const REGION_ORDER = [
  'northern_frost',
  'celtic_mists',
  'mediterranean_hades',
  'ancient_cradle',
  'yomi_hyakki',
  'mesoamerica_eclipse',
  'rlyeh_abyss',
];

function loadEngine(repoRoot) {
  const ctx = {
    window: {},
    globalThis: {},
    console,
    Math,
    Date,
    Object,
    Array,
    Number,
    String,
    RegExp,
    Boolean,
    Set,
    Map,
    JSON,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;

  const files = [
    'dd_event_bus.js',
    'dd_regions.js',
    'dd_monsters_db.js',
    'dd_boss_phase2_dewater.js',
    'dd_monster_region_dewater.js',
    'dd_reactions.js',
    'dd_heroes_db.js',
    'dd_equipment_db.js',
    'dd_unique_gear_yomi.js',
    'dd_unique_gear_med.js',
    'dd_unique_gear_rlyeh.js',
    'dd_unique_gear_ac.js',
    'dd_unique_gear_me.js',
    'dd_unique_gear_nf.js',
    'dd_unique_gear_cm.js',
    'dd_relic_mechs.js',
    'dd_set_mechs.js',
    'dd_boss_ai_mechs.js',
    'dd_hero_evo_matrix.js',
    'dd_dd_systems.js',
    'dd_abyss_prestige.js',
    'dd_combat_engine.js',
  ];
  for (const f of files) {
    const p = path.join(repoRoot, 'chibi-dungeon/dd_rpg', f);
    vm.runInNewContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
  }
  return ctx;
}

function getSkillLegalTargets(C, st, actor, sk) {
  const allies = st.heroes.filter(u => !u.dead);
  const enemies = st.enemies.filter(u => !u.dead);
  const ttype = sk.target || 'enemy_single';
  if (ttype === 'self') return [actor];
  if (ttype === 'ally_single' || ttype === 'ally_all') return allies;
  if (ttype === 'enemy_all') return enemies;
  const tr = Array.isArray(sk.targetRanks) ? sk.targetRanks : [1, 2, 3, 4];
  const valid = enemies.filter(e => tr.includes(e.rank));
  return valid.length ? valid : enemies;
}

function pickHumanAction(C, st, actor) {
  const allies = st.heroes.filter(u => !u.dead);
  const enemies = st.enemies.filter(u => !u.dead);
  if (!enemies.length) return null;

  const skills = (actor.skills || []).filter(sk => {
    if (!sk) return false;
    const cd = (actor.cooldowns && actor.cooldowns[sk.id]) || 0;
    if (cd > 0) return false;
    if (Array.isArray(sk.useRanks) && sk.useRanks.length && !sk.useRanks.includes(actor.rank)) return false;
    return true;
  });
  const usable = skills.length ? skills : (actor.skills || []).slice(0, 1);

  const endangeredAlly = allies
    .filter(a => a.deathsDoor || (a.hp / Math.max(1, a.maxHp)) < 0.45)
    .sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)))[0];
  const stressedAlly = allies
    .filter(a => (a.stress || 0) >= 65)
    .sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];

  let best = null;
  let bestScore = -1e9;

  for (const sk of usable) {
    const targets = getSkillLegalTargets(C, st, actor, sk);
    if (!targets.length) continue;

    const isHeal = Boolean(sk.heal || sk.healPct || sk.hot || /heal|regen|mend|shield/i.test(String(sk.id || '') + ' ' + String(sk.roleTag || '')));
    const isDestress = Boolean(sk.stressHeal || (Number(sk.stress) < 0));
    const isSupport = sk.target === 'self' || sk.target === 'ally_single' || sk.target === 'ally_all';

    if (isSupport) {
      let score = 10;
      let target = actor;
      if (isHeal && endangeredAlly) {
        score += endangeredAlly.deathsDoor ? 260 : 150;
        target = sk.target === 'self' ? actor : endangeredAlly;
      } else if (isDestress && stressedAlly) {
        score += 110;
        target = sk.target === 'self' ? actor : stressedAlly;
      } else if (isHeal) {
        const hurt = allies.find(a => a.hp < a.maxHp * 0.78);
        score += hurt ? 55 : -40;
        if (hurt && sk.target !== 'self') target = hurt;
      } else {
        score += (st.round <= 1 ? 45 : 5);
      }
      if (score > bestScore) { bestScore = score; best = { skill: sk, target }; }
      continue;
    }

    const isAoe = sk.target === 'enemy_all' || (Array.isArray(sk.targetRanks) && sk.aoe);
    const dmgMul = Number(sk.dmgMul || sk.power || 1.0);
    for (const tgt of (isAoe ? [targets[0]] : targets)) {
      let score = dmgMul * 70;
      if (isAoe && targets.length >= 2) score *= Math.min(2.1, 0.75 + targets.length * 0.42);
      if (tgt.hp <= (actor.stats ? (actor.stats.atk || 15) * dmgMul * 1.4 : 30)) score += 65;
      if (sk.element && tgt.elemStacks && Object.keys(tgt.elemStacks).length > 0) score += 40;
      if (sk.stun || sk.bleed || sk.blight || sk.burn) score += 18;
      if (score > bestScore) { bestScore = score; best = { skill: sk, target: tgt }; }
    }
  }
  return best || { skill: usable[0], target: enemies[0] };
}

function runHumanBattle(C, st, maxRounds) {
  const limit = maxRounds || 35;
  while (st.status === 'ongoing' && st.round <= limit) {
    if (typeof C.getNextActor === 'function') {
      const actor = C.getNextActor(st);
      if (!actor) {
        if (typeof C.startNewRound === 'function') C.startNewRound(st);
        else break;
        continue;
      }
      if (actor.side === 'hero') {
        const choice = pickHumanAction(C, st, actor);
        if (choice && choice.skill) {
          C.executeSkill(st, actor, choice.skill, choice.target);
        } else if (typeof C.stepOneTurn === 'function') {
          C.stepOneTurn(st);
        } else {
          break;
        }
      } else if (typeof C.stepOneTurn === 'function') {
        C.stepOneTurn(st);
      } else {
        const enemySkills = (actor.skills || []).filter(Boolean);
        const sk = enemySkills[0];
        const aliveH = st.heroes.filter(h => !h.dead);
        if (sk && aliveH.length) C.executeSkill(st, actor, sk, aliveH[0]);
        else break;
      }
    } else {
      return C.simulateBattle(st, limit);
    }
  }
  return { status: st.status, rounds: st.round };
}

function probeWeek0Opening(ctx) {
  const C = ctx.DDCombat;
  const regions = ctx.DD_REGIONS || [];
  const monsters = ctx.DD_MONSTERS || [];
  const monstersByRegion = {};
  const monsterById = {};
  const regionById = {};
  for (const m of monsters) {
    monsterById[m.id] = m;
    if (!monstersByRegion[m.region]) monstersByRegion[m.region] = [];
    monstersByRegion[m.region].push(m);
  }
  for (const r of regions) regionById[r.id] = r;

  const party = ARCHETYPES[0].heroes.map((hid, idx) => {
    const inst = ctx.recruitHeroInstance(hid, () => 0.5);
    inst.rank = idx + 1;
    inst.level = 0;
    inst.equipment = {};
    inst.enhanceMap = {};
    return inst;
  });

  let maxMobHp = 0;
  let minMobHp = 1e9;
  let maxMobCrit = 0;
  for (let i = 0; i < 6; i++) {
    const rng = C.createRng(7000 + i * 31);
    const enemies = C.generateRegionEncounter({
      regionId: 'northern_frost',
      encounterType: 'normal',
      monstersByRegion,
      monsterById,
      rng,
    });
    const st = C.createCombatState({
      region: regionById.northern_frost || regions[0],
      difficultyObj: ctx.DD_DIFFICULTIES.apprentice,
      torchBrackets: ctx.DD_TORCH_BRACKETS || [],
      heroesCfg: party,
      enemyTemplates: enemies,
      torch: 90,
      seed: 7000 + i * 31,
      gameWeek: 0,
    });
    for (const e of st.enemies) {
      if (e.maxHp > maxMobHp) maxMobHp = e.maxHp;
      if (e.maxHp < minMobHp) minMobHp = e.maxHp;
      const cr = (e.stats && Number(e.stats.crit)) || 0;
      if (cr > maxMobCrit) maxMobCrit = cr;
    }
  }
  return { minMobHp, maxMobHp, maxMobCrit };
}

function simulate180WeekCampaign(ctx, arch, mode) {
  const C = ctx.DDCombat;
  const AP = ctx.DDAbyssPrestige;
  const regions = ctx.DD_REGIONS || [];
  const monsters = ctx.DD_MONSTERS || [];
  const monstersByRegion = {};
  const monsterById = {};
  const regionById = {};
  for (const m of monsters) {
    monsterById[m.id] = m;
    if (!monstersByRegion[m.region]) monstersByRegion[m.region] = [];
    monstersByRegion[m.region].push(m);
  }
  for (const r of regions) regionById[r.id] = r;
  const diffById = ctx.DD_DIFFICULTIES;
  const slots = (ctx.DD_EQUIP_SLOTS || []).map(s => s.id);
  const setId = (ctx.DD_SETS && ctx.DD_SETS[0] && ctx.DD_SETS[0].id) || 'frost_vanguard';

  const rng = C.createRng(91000 + ARCHETYPES.findIndex(a => a.id === arch.id) * 1009 + (mode === 'HUMAN' ? 17 : 53));

  const G = {
    gold: 820,
    forgeOre: 18,
    heirlooms: 8,
    bossRelics: 0,
    week: 1,
    championClears: 0,
    facilities: { blacksmith: 1, guild: 1, sanitarium: 1, tavern: 1, stagecoach: 1 },
    roster: [],
    graveyard: [],
    abyssForge: { abyss_might: 0, abyss_vital: 0, abyss_tempo: 0, abyss_fortune: 0 },
    prestige: { rank: 0, points: 0, totalEarned: 0, talents: {} },
  };
  if (AP && typeof AP.ensureState === 'function') AP.ensureState(G);

  const party = arch.heroes.map((hid, idx) => {
    const inst = ctx.recruitHeroInstance(hid, () => 0.5);
    inst.rank = idx + 1;
    inst.level = 0;
    inst.xp = 0;
    inst.stress = 0;
    inst.equipment = {};
    inst.enhanceMap = {};
    return inst;
  });
  G.roster = party;

  const stats = {
    arch: arch.id,
    mode,
    weeks: 180,
    tierAttempts: { apprentice: 0, veteran: 0, champion: 0, darkest: 0 },
    tierWins: { apprentice: 0, veteran: 0, champion: 0, darkest: 0 },
    totalWins: 0,
    totalWipes: 0,
    maxTierReached: 'apprentice',
    abyssForgeTotalLv: 0,
    prestigeRank: 0,
    week12Gold: 0,
    totalTownInvestedGold: 0,
    finalGold: 0,
    finalOre: 0,
    finalHeirlooms: 0,
    veteranDeaths: 0,
    veteranAfflictions: 0,
    totalDeaths: 0,
    totalAfflictions: 0,
    finalFacilities: {},
  };

  const TIER_RANK = { apprentice: 0, veteran: 1, champion: 2, darkest: 3 };
  const FAC_COSTS = {
    2: { gold: 450, heirlooms: 6 },
    3: { gold: 900, heirlooms: 12 },
    4: { gold: 1600, heirlooms: 20 },
    5: { gold: 2600, heirlooms: 30 },
  };
  const XP_NEED = [0, 3, 7, 13, 21, 32, 46];

  for (let week = 1; week <= 180; week++) {
    G.week = week;

    // 1. Town progression: upgrade facilities (including tavern & sanitarium)
    for (const fk of ['blacksmith', 'guild', 'tavern', 'sanitarium', 'stagecoach']) {
      const curLv = G.facilities[fk] || 1;
      if (curLv < 5) {
        const fc = FAC_COSTS[curLv + 1];
        if (G.gold >= fc.gold + 350 && G.heirlooms >= fc.heirlooms) {
          G.gold -= fc.gold;
          G.heirlooms -= fc.heirlooms;
          G.facilities[fk] = curLv + 1;
          stats.totalTownInvestedGold += fc.gold;
        }
      }
    }

    // 1b. Weekly Tavern Ale (-35 @ 90G*disc) & Abbey/Sanitarium Rest (full clear @ 120G*disc when >=85 stress)
    const stressFacLv = Math.max(G.facilities.tavern || 1, G.facilities.sanitarium || 1);
    const sanDisc = Math.max(0.4, 1 - (stressFacLv - 1) * 0.12);
    const aleCost = Math.round(90 * sanDisc);
    const restCost = Math.round(120 * sanDisc);
    for (const h of party) {
      if ((h.stress || 0) >= 85 && G.gold >= restCost + 120) {
        G.gold -= restCost;
        h.stress = 0;
        stats.totalTownInvestedGold += restCost;
      } else if ((h.stress || 0) >= 25 && G.gold >= aleCost + 120) {
        G.gold -= aleCost;
        h.stress = Math.max(0, (h.stress || 0) - (35 + (stressFacLv - 1) * 8));
        stats.totalTownInvestedGold += aleCost;
      } else if ((h.stress || 0) > 0) {
        h.stress = Math.max(0, (h.stress || 0) - (12 + (stressFacLv - 1) * 4));
      }
    }

    // 2. Blacksmith craft & enhance
    const bsLv = G.facilities.blacksmith || 1;
    const maxEnh = bsLv;
    for (const h of party) {
      const filled = Object.keys(h.equipment).length;
      if (filled < Math.min(10, bsLv * 2)) {
        const nextSlot = slots.find(sl => !h.equipment[sl]);
        const craftGold = 240 + (bsLv - 1) * 55;
        const craftOre = 14 + (bsLv - 1) * 4;
        if (nextSlot && G.gold >= craftGold + 200 && G.forgeOre >= craftOre && G.heirlooms >= 2) {
          const it = ctx.craftTownEquipment({ region: REGION_ORDER[week % REGION_ORDER.length], slot: nextSlot, setId, blacksmithLv: bsLv, rng });
          if (it) {
            it.enhanceLv = 0;
            h.equipment[nextSlot] = it.id;
            h.enhanceMap[it.id] = 0;
            G.gold -= craftGold;
            G.forgeOre -= craftOre;
            G.heirlooms -= 2;
            stats.totalTownInvestedGold += craftGold;
          }
        }
      }
      for (const sl of Object.keys(h.equipment)) {
        const eid = h.equipment[sl];
        const curE = h.enhanceMap[eid] || 0;
        if (curE < maxEnh) {
          const enhGold = 100 + curE * 90;
          const enhOre = 6 + curE * 4;
          if (G.gold >= enhGold + 250 && G.forgeOre >= enhOre) {
            G.gold -= enhGold;
            G.forgeOre -= enhOre;
            h.enhanceMap[eid] = curE + 1;
            if (ctx.DD_EQUIP_BY_ID && ctx.DD_EQUIP_BY_ID[eid]) ctx.DD_EQUIP_BY_ID[eid].enhanceLv = curE + 1;
            stats.totalTownInvestedGold += enhGold;
            break;
          }
        }
      }
    }

    // 3. Abyssal Forge & Surplus Exchange & Prestige (real DDAbyssPrestige exports)
    if (AP) {
      if (G.heirlooms > 90 && typeof AP.exchangeSurplusToGold === 'function') {
        const batches = Math.floor((G.heirlooms - 60) / 5);
        if (batches > 0) AP.exchangeSurplusToGold(G, 'heirlooms', batches);
      }
      if (G.forgeOre > 120 && typeof AP.exchangeSurplusToGold === 'function') {
        const batches = Math.floor((G.forgeOre - 80) / 15);
        if (batches > 0) AP.exchangeSurplusToGold(G, 'forgeOre', batches);
      }
      if (typeof AP.upgradeAbyssSink === 'function' && (bsLv >= 4 || G.gold > 2100 || G.heirlooms > 45 || G.forgeOre > 75)) {
        for (const sid of ['abyss_might', 'abyss_vital', 'abyss_tempo', 'abyss_fortune']) {
          if (G.gold > 900 || G.heirlooms > 30 || G.forgeOre > 50) {
            const ur = AP.upgradeAbyssSink(G, sid);
            if (ur && ur.ok && ur.goldSpent) stats.totalTownInvestedGold += ur.goldSpent;
          }
        }
      }
      if (typeof AP.canPrestige === 'function' && AP.canPrestige(G) && G.prestige.rank < 3) {
        const fn = AP.performPrestigeReset || AP.executePrestige;
        if (typeof fn === 'function') {
          const pr = fn(G);
          if (pr && pr.ok && typeof AP.upgradeLegacyTalent === 'function') {
            for (const tid of ['abyss_pierce', 'ancestral_blood', 'eternal_sanctity', 'guild_dividend', 'first_strike_momentum']) {
              while (G.prestige.points > 0) {
                const tr = AP.upgradeLegacyTalent(G, tid);
                if (!tr || !tr.ok) break;
              }
            }
          }
        }
      }
    }

    // 4. Select difficulty tier based on party readiness
    const avgLv = party.reduce((s, h) => s + (h.level || 0), 0) / party.length;
    const avgSlots = party.reduce((s, h) => s + Object.keys(h.equipment).length, 0) / party.length;
    let diffId = 'apprentice';
    if (avgLv >= 5 && bsLv >= 4 && (G.championClears >= 3 || (G.prestige && G.prestige.rank >= 1)) && week >= 40) diffId = 'darkest';
    else if (avgLv >= 4 && bsLv >= 3 && avgSlots >= 6) diffId = 'champion';
    else if (avgLv >= 2 && bsLv >= 2 && avgSlots >= 3) diffId = 'veteran';

    const regionId = REGION_ORDER[(week - 1) % REGION_ORDER.length];
    const encType = (week % 4 === 0) ? 'boss' : (week % 2 === 0 ? 'elite' : 'normal');
    const enemies = C.generateRegionEncounter({
      regionId,
      encounterType: encType,
      monstersByRegion,
      monsterById,
      rng,
    });

    const cMod = (AP && typeof AP.computeCombatBonuses === 'function') ? AP.computeCombatBonuses(G) : null;
    const battleParty = party.map((h, idx) => {
      const clone = Object.assign({}, h, {
        rank: idx + 1,
        stress: Math.min(180, Math.max(0, Number(h.stress || 0))),
        hp: undefined,
        equipment: Object.assign({}, h.equipment),
        enhanceMap: Object.assign({}, h.enhanceMap),
      });
      if (AP && typeof AP.applyBonusesToHeroCopy === 'function') {
        AP.applyBonusesToHeroCopy(clone, G);
      }
      return clone;
    });

    const st = C.createCombatState({
      region: regionById[regionId] || regions[0],
      difficultyObj: diffById[diffId] || diffById.apprentice,
      torchBrackets: ctx.DD_TORCH_BRACKETS || [],
      heroesCfg: battleParty,
      enemyTemplates: enemies,
      torch: 85,
      seed: 50000 + week * 131 + (mode === 'HUMAN' ? 7 : 19),
      gameWeek: week,
    });
    if (AP && typeof AP.applyBonusesOnCombatStart === 'function') {
      AP.applyBonusesOnCombatStart(st, G);
    }

    stats.tierAttempts[diffId]++;
    const res = (mode === 'HUMAN') ? runHumanBattle(C, st, 35) : C.simulateBattle(st, 35);

    // Sync post-battle stress, afflictions, and hero deaths (no immortal heroes)
    for (let i = 0; i < party.length; i++) {
      const sh = st.heroes && st.heroes[i];
      if (!sh) continue;
      const postStress = Math.min(200, Math.max(0, Number(sh.stress || 0)));
      if (postStress >= 100 || sh.afflicted) {
        stats.totalAfflictions++;
        if (diffId === 'veteran') stats.veteranAfflictions++;
      }
      if (sh.dead || sh.hp <= 0) {
        stats.totalDeaths++;
        if (diffId === 'veteran') stats.veteranDeaths++;
        // Replace fallen hero via Stagecoach (0G floor if roster < 4 & low gold)
        const repl = ctx.recruitHeroInstance(arch.heroes[i], () => 0.5);
        repl.rank = i + 1;
        repl.level = Math.max(0, Math.min(2, (G.facilities.stagecoach || 1) - 1));
        repl.xp = XP_NEED[repl.level] || 0;
        repl.stress = 0;
        // Salvage equipment from fallen hero back into replacement
        repl.equipment = Object.assign({}, party[i].equipment);
        repl.enhanceMap = Object.assign({}, party[i].enhanceMap);
        party[i] = repl;
      } else {
        party[i].stress = postStress;
      }
    }

    if (res.status === 'victory') {
      stats.tierWins[diffId]++;
      stats.totalWins++;
      if (TIER_RANK[diffId] > TIER_RANK[stats.maxTierReached]) stats.maxTierReached = diffId;

      const diffMult = (diffById[diffId] && diffById[diffId].lootMul) || 1.0;
      const lootBonus = 1 + ((cMod && cMod.lootPct) ? cMod.lootPct / 100 : 0);
      const encMul = encType === 'boss' ? 1.45 : (encType === 'elite' ? 1.18 : 1.0);
      G.gold += Math.round(360 * diffMult * encMul * lootBonus);
      G.forgeOre += Math.round(14 * diffMult * encMul);
      G.heirlooms += Math.round(5 * diffMult * encMul * lootBonus);
      if (encType === 'boss') G.bossRelics += 1;
      if (diffId === 'champion' || diffId === 'darkest') G.championClears += 1;

      const xpGain = diffId === 'darkest' ? 4 : (diffId === 'champion' ? 3 : (diffId === 'veteran' ? 2 : 1));
      for (const h of party) {
        h.xp = (h.xp || 0) + xpGain;
        while (h.level < 6 && h.xp >= XP_NEED[h.level + 1]) {
          h.level += 1;
        }
      }
    } else {
      stats.totalWipes++;
      G.gold += Math.round(90 * ((diffById[diffId] && diffById[diffId].lootMul) || 1));
      G.forgeOre += 3;
    }

    if (week === 12) stats.week12Gold = G.gold;
  }

  stats.abyssForgeTotalLv = Object.values(G.abyssForge || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  stats.prestigeRank = (G.prestige && G.prestige.rank) || 0;
  stats.finalGold = G.gold;
  stats.finalOre = G.forgeOre;
  stats.finalHeirlooms = G.heirlooms;
  stats.finalFacilities = Object.assign({}, G.facilities);
  stats.overallWinPct = Number(((stats.totalWins / stats.weeks) * 100).toFixed(1));
  stats.apprenticeWinPct = stats.tierAttempts.apprentice > 0
    ? Number(((stats.tierWins.apprentice / stats.tierAttempts.apprentice) * 100).toFixed(1))
    : 100;
  stats.veteranWinPct = stats.tierAttempts.veteran > 0
    ? Number(((stats.tierWins.veteran / stats.tierAttempts.veteran) * 100).toFixed(1))
    : 0;
  return stats;
}

function main() {
  const ctx = loadEngine(REPO_ROOT);
  const failures = [];
  const checksOk = [];

  // Gate 0a: Static difficulty curve & elapsedDays hardcoded inflation
  const diffs = ctx.DD_DIFFICULTIES || {};
  const apHp = Number((diffs.apprentice || {}).hpMul || 0);
  const vtHp = Number((diffs.veteran || {}).hpMul || 0);
  const chHp = Number((diffs.champion || {}).hpMul || 0);
  const dkHp = Number((diffs.darkest || {}).hpMul || 0);
  const curveMono = apHp > 0 && apHp < vtHp && vtHp < chHp && chHp < dkHp;
  if (!curveMono) {
    failures.push(`gate0_difficulty_hpMul_non_monotonic(apprentice=${apHp},veteran=${vtHp},champion=${chHp},darkest=${dkHp})`);
  } else {
    checksOk.push(`gate0_difficulty_hpMul_monotonic(${apHp}<${vtHp}<${chHp}<${dkHp})`);
  }

  const combatSrc = fs.readFileSync(path.join(REPO_ROOT, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8');
  const hasHardcoded59 = /const\s+elapsedDays\s*=\s*5\.9\b/.test(combatSrc);
  const escW1 = (ctx.DDCombat && typeof ctx.DDCombat.computeTimeWeekEscalation === 'function')
    ? ctx.DDCombat.computeTimeWeekEscalation({ gameWeek: 1, weekScalingEnabled: true, realtimeWeeklyEnabled: true })
    : null;
  if (hasHardcoded59) {
    failures.push(`gate0_hardcoded_elapsedDays_5_9_present(escW1.hpMul=${escW1 ? escW1.hpMul : 'n/a'})`);
  } else {
    checksOk.push(`gate0_no_hardcoded_elapsedDays_5_9(escW1.hpMul=${escW1 ? escW1.hpMul : 'n/a'})`);
  }

  // Gate 0b: Week 0 / Apprentice opening pacing (no 211-243 HP sponge or high-crit one-shot)
  const w0 = probeWeek0Opening(ctx);
  if (w0.maxMobHp > 185 || w0.maxMobCrit > 32) {
    failures.push(`gate0b_week0_opening_sponge_or_crit(hp=${w0.minMobHp}-${w0.maxMobHp},maxCrit=${w0.maxMobCrit})`);
  } else {
    checksOk.push(`gate0b_week0_opening_pacing_ok(hp=${w0.minMobHp}-${w0.maxMobHp},maxCrit=${w0.maxMobCrit})`);
  }

  // Gate 1: 4 Archetypes x 2 Modes x 180 Weeks
  const runs = [];
  for (const arch of ARCHETYPES) {
    for (const mode of ['HUMAN', 'AUTO']) {
      runs.push(simulate180WeekCampaign(ctx, arch, mode));
    }
  }

  // Assert arch1 & arch3 apprentice win rate >= 55% and smooth veteran gradient (>= 45%)
  for (const r of runs) {
    if (r.arch === 'arch1_balanced' || r.arch === 'arch3_lifesteal_dance') {
      if (r.apprenticeWinPct < 55) {
        failures.push(`gate1_apprentice_collapse(${r.arch}/${r.mode}:winPct=${r.apprenticeWinPct}%<55%,att=${r.tierAttempts.apprentice})`);
      } else {
        checksOk.push(`gate1_apprentice_healthy(${r.arch}/${r.mode}:${r.apprenticeWinPct}%)`);
      }
    }
    if (r.tierAttempts.veteran > 0 && r.veteranWinPct < 45) {
      failures.push(`gate1b_veteran_stall(${r.arch}/${r.mode}:vetWinPct=${r.veteranWinPct}%<45%)`);
    }
  }

  // Assert no across-the-board HUMAN << AUTO inversion
  const humanRuns = runs.filter(r => r.mode === 'HUMAN');
  const autoRuns = runs.filter(r => r.mode === 'AUTO');
  const avgHuman = humanRuns.reduce((s, r) => s + r.overallWinPct, 0) / humanRuns.length;
  const avgAuto = autoRuns.reduce((s, r) => s + r.overallWinPct, 0) / autoRuns.length;
  if (avgHuman < avgAuto - 5) {
    failures.push(`gate2_human_vs_auto_inversion(avgHuman=${avgHuman.toFixed(1)}%<avgAuto=${avgAuto.toFixed(1)}%-5%)`);
  } else {
    checksOk.push(`gate2_human_vs_auto_ok(avgHuman=${avgHuman.toFixed(1)}%,avgAuto=${avgAuto.toFixed(1)}%)`);
  }
  for (const arch of ARCHETYPES) {
    const hr = runs.find(r => r.arch === arch.id && r.mode === 'HUMAN');
    const ar = runs.find(r => r.arch === arch.id && r.mode === 'AUTO');
    if (hr && ar && hr.overallWinPct < ar.overallWinPct - 15) {
      failures.push(`gate2_arch_human_inversion(${arch.id}:HUMAN=${hr.overallWinPct}%<AUTO=${ar.overallWinPct}%-15%)`);
    }
  }

  // Assert tier progression: REAL Champion wins > 0, Darkest progress > 0, Tavern/Sanitarium > Lv.1, bounded Veteran casualties
  let champArchs = 0;
  let darkestArchs = 0;
  let abyssArchs = 0;
  let prestigeArchs = 0;
  let tavernUpArchs = 0;
  let sanitariumUpArchs = 0;
  for (const arch of ARCHETYPES) {
    const aruns = runs.filter(r => r.arch === arch.id);
    if (aruns.some(r => r.tierWins.champion > 0)) champArchs++;
    if (aruns.some(r => r.tierAttempts.darkest > 0)) darkestArchs++;
    if (aruns.some(r => r.abyssForgeTotalLv > 0)) abyssArchs++;
    if (aruns.some(r => r.prestigeRank > 0)) prestigeArchs++;
    if (aruns.some(r => (r.finalFacilities.tavern || 1) > 1)) tavernUpArchs++;
    if (aruns.some(r => (r.finalFacilities.sanitarium || 1) > 1)) sanitariumUpArchs++;
  }
  if (champArchs < 4) failures.push(`gate3_champion_wins_failed(${champArchs}/4)`);
  else checksOk.push(`gate3_champion_wins_ok(${champArchs}/4)`);
  if (darkestArchs < 3) failures.push(`gate3_darkest_progression_failed(${darkestArchs}/4<3)`);
  else checksOk.push(`gate3_darkest_progression_ok(${darkestArchs}/4)`);
  if (tavernUpArchs < 4 || sanitariumUpArchs < 4) {
    failures.push(`gate3b_tavern_sanitarium_stuck_lv1(tavern=${tavernUpArchs}/4,sanitarium=${sanitariumUpArchs}/4)`);
  } else {
    checksOk.push(`gate3b_tavern_sanitarium_organic_upgrade_ok(tavern=${tavernUpArchs}/4,sanitarium=${sanitariumUpArchs}/4)`);
  }
  const vetCasualtyFails = runs.filter(r => r.veteranDeaths > 55 || r.veteranAfflictions > 80);
  if (vetCasualtyFails.length > 0) {
    failures.push(`gate3c_veteran_casualty_spike(${vetCasualtyFails.map(x => `${x.arch}/${x.mode}:d=${x.veteranDeaths},aff=${x.veteranAfflictions}`).join(';')})`);
  } else {
    checksOk.push(`gate3c_veteran_casualties_bounded(maxVetDeaths=${Math.max(...runs.map(r => r.veteranDeaths))},maxVetAff=${Math.max(...runs.map(r => r.veteranAfflictions))})`);
  }

  // Assert Abyss Forge & Prestige closure
  if (abyssArchs < 4) failures.push(`gate4_abyss_forge_zero(${abyssArchs}/4)`);
  else checksOk.push(`gate4_abyss_forge_active(${abyssArchs}/4)`);
  if (prestigeArchs < 3) failures.push(`gate4_prestige_zero(${prestigeArchs}/4<3)`);
  else checksOk.push(`gate4_prestige_active(${prestigeArchs}/4)`);

  // Assert healthy cashflow (no 820G -> <=240G one-way bleed with zero town growth) & zero resource deadlock
  const cashBleeds = runs.filter(r => r.week12Gold <= 240 && r.totalTownInvestedGold < 1200);
  if (cashBleeds.length > 0) {
    failures.push(`gate5_cashflow_oneway_bleed(${cashBleeds.map(c => `${c.arch}/${c.mode}:w12G=${c.week12Gold},inv=${c.totalTownInvestedGold}`).join(';')})`);
  } else {
    checksOk.push(`gate5_cashflow_healthy(minTownInv=${Math.min(...runs.map(r => r.totalTownInvestedGold))}G)`);
  }
  const deadlocks = runs.filter(r => r.finalOre >= 250 || r.finalHeirlooms >= 250);
  if (deadlocks.length > 0) {
    failures.push(`gate5_resource_deadlock(${deadlocks.map(d => `${d.arch}/${d.mode}:ore=${d.finalOre},hl=${d.finalHeirlooms}`).join(';')})`);
  } else {
    checksOk.push(`gate5_zero_resource_deadlock(maxOre=${Math.max(...runs.map(r => r.finalOre))},maxHl=${Math.max(...runs.map(r => r.finalHeirlooms))})`);
  }

  const report = {
    passed: failures.length === 0,
    strict: STRICT,
    total_weeks_simulated: runs.reduce((s, r) => s + r.weeks, 0),
    difficulty_hpMul: { apprentice: apHp, veteran: vtHp, champion: chHp, darkest: dkHp },
    hardcoded_elapsedDays_5_9: hasHardcoded59,
    week0_opening: w0,
    avg_human_win_pct: Number(avgHuman.toFixed(1)),
    avg_auto_win_pct: Number(avgAuto.toFixed(1)),
    progression_summary: { champArchs, darkestArchs, abyssArchs, prestigeArchs },
    checks_ok: checksOk,
    failures,
    runs,
  };

  console.log(JSON.stringify(report, null, 2));
  if (STRICT && !report.passed) process.exit(1);
}

main();
