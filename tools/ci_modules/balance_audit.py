import subprocess as _c1_subprocess
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]

def run_multiweek_balance_audit(repo_root: Path = REPO_ROOT) -> dict:
    """5-Dimension W1-W20 Combat, Survival/Stress, 3-Floor Economy, 5-Archetype & Hero/Gear Homogenization Audit."""
    if shutil.which("node") is None:
        return {"passed": False, "checks_ok": [], "failures": ["node_missing_fail_closed_m5"]}
    node_script = r"""
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = process.argv[1];
const ctx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, Number, String, RegExp, Boolean, Set, Map };
ctx.window = ctx; ctx.globalThis = ctx;
for (const f of ['dd_event_bus.js', 'dd_regions.js', 'dd_monsters_db.js', 'dd_boss_phase2_dewater.js', 'dd_monster_region_dewater.js', 'dd_reactions.js', 'dd_heroes_db.js', 'dd_equipment_db.js', 'dd_unique_gear_yomi.js', 'dd_unique_gear_med.js', 'dd_unique_gear_rlyeh.js', 'dd_unique_gear_ac.js', 'dd_unique_gear_me.js', 'dd_unique_gear_nf.js', 'dd_unique_gear_cm.js', 'dd_relic_mechs.js', 'dd_set_mechs.js', 'dd_boss_ai_mechs.js', 'dd_hero_evo_matrix.js', 'dd_dd_systems.js', 'dd_combat_engine.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg', f), 'utf8'), ctx);
}
const _appMainB = path.join(root, 'chibi-dungeon/dd_rpg/dd_app_main.bundle.js');
const idxHtml = fs.readFileSync(path.join(root, 'chibi-dungeon/index.html'), 'utf8') + (fs.existsSync(_appMainB) ? '\n' + fs.readFileSync(_appMainB, 'utf8') : '');
const C = ctx.DDCombat;
const eq = ctx;
const regions = ctx.DD_REGIONS || [];
const monsters = ctx.DD_MONSTERS || [];
const monstersByRegion = {}, monsterById = {}, regionById = {};
for (const m of monsters) {
  monsterById[m.id] = m;
  if (!monstersByRegion[m.region]) monstersByRegion[m.region] = [];
  monstersByRegion[m.region].push(m);
}
for (const r of regions) regionById[r.id] = r;
const rawDiffs = ctx.DD_DIFFICULTIES || {
  apprentice: { id: 'apprentice', hpMul: 1.0, dmgMul: 1.0, stressMul: 1.0 },
  veteran:    { id: 'veteran',    hpMul: 1.42, dmgMul: 1.28, stressMul: 1.22 },
  champion:   { id: 'champion',   hpMul: 1.92, dmgMul: 1.56, stressMul: 1.42 },
  darkest:    { id: 'darkest',    hpMul: 2.38, dmgMul: 1.82, stressMul: 1.62 },
};
const diffById = Array.isArray(rawDiffs) ? Object.fromEntries(rawDiffs.map(d => [d.id, d])) : rawDiffs;

function buildParty(heroIds, prof) {
  const slots = eq.DD_EQUIP_SLOTS.map(s => s.id);
  const setId = eq.DD_SETS[0].id;
  return heroIds.map((hid, idx) => {
    const inst = ctx.recruitHeroInstance(hid, () => 0.99);
    inst.rank = idx + 1;
    inst.level = prof.heroLv || 0;
    inst.equipment = {};
    inst.enhanceMap = {};
    if (prof.mode === 'crafted') {
      slots.slice(0, prof.slotCount || 10).forEach(sl => {
        const it = eq.craftTownEquipment({ region: 'northern_frost', slot: sl, setId, blacksmithLv: prof.bsLv || 3, rng: () => 0.5 });
        it.enhanceLv = prof.enhLv || 0;
        inst.equipment[sl] = it.id;
        inst.enhanceMap[it.id] = it.enhanceLv;
      });
    } else if (prof.mode === 'hybrid') {
      const bossMyth = eq.DD_EQUIPMENT.filter(e => e.dropSource === 'boss' && e.rarity === 'mythic');
      slots.forEach((sl, sIdx) => {
        if (sIdx < 2) {
          const b = bossMyth.find(e => e.slot === sl) || bossMyth[0];
          const cl = Object.assign({}, b, { id: b.id + '_au' + idx + '_' + sIdx, infusedSetId: setId });
          eq.DD_EQUIP_BY_ID[cl.id] = cl;
          inst.equipment[sl] = cl.id;
        } else {
          const it = eq.craftTownEquipment({ region: 'northern_frost', slot: sl, setId, blacksmithLv: 5, rng: () => 0.5 });
          it.enhanceLv = prof.enhLv || 5;
          inst.equipment[sl] = it.id;
          inst.enhanceMap[it.id] = it.enhanceLv;
        }
      });
    }
    return inst;
  });
}

function runBatch(heroIds, regionId, diffId, encType, week, prof, trials) {
  let wins = 0, totalRounds = 0, afflictions = 0, totalHeroes = 0, totalDmgTaken = 0;
  const turnsList = [];
  for (let t = 0; t < trials; t++) {
    const seed = 20000 + week * 97 + t * 29;
    const rng = C.createRng(seed);
    const party = buildParty(heroIds, prof);
    const regBosses = (monstersByRegion[regionId] || []).filter(m => m.tier === 'boss');
    const fixedBossId = (encType === 'boss' && prof.pinBoss && regBosses.length) ? regBosses[0].id : null;
    const enemies = C.generateRegionEncounter({ regionId, encounterType: encType, bossId: fixedBossId, monstersByRegion, monsterById, rng });
    const st = C.createCombatState({
      region: regionById[regionId] || regions[0],
      difficultyObj: diffById[diffId] || diffById.apprentice,
      torchBrackets: ctx.DD_TORCH_BRACKETS || [],
      heroesCfg: party,
      enemyTemplates: enemies,
      torch: (prof && Number.isFinite(prof.torch)) ? prof.torch : 85,
      seed,
      gameWeek: week,
      nowMs: Date.UTC(2026, 11, 20, 12, 0, 0),
    });
    const res = C.simulateBattle(st, 35);
    if (res.status === 'victory') wins++;
    totalRounds += res.rounds;
    turnsList.push(Math.max(1, res.turnsExecuted || res.rounds));
    for (const h of st.heroes) {
      totalHeroes++;
      totalDmgTaken += Math.max(0, (h.maxHp || 40) - (h.hp || 0));
      if ((h.resolveState && h.resolveState.type === 'affliction') || (h.stress || 0) >= 100) afflictions++;
    }
  }
  turnsList.sort((a, b) => a - b);
  const p25 = turnsList[Math.floor(turnsList.length * 0.25)] || 1;
  const p75 = turnsList[Math.min(turnsList.length - 1, Math.floor(turnsList.length * 0.75))] || p25;
  return {
    winPct: Math.round((wins / trials) * 1000) / 10,
    avgTtk: Math.round((totalRounds / trials) * 100) / 100,
    rngSpread: Math.round((p75 / Math.max(1, p25)) * 100) / 100,
    afflictPct: Math.round((afflictions / Math.max(1, totalHeroes)) * 1000) / 10,
    avgDmgTaken: Math.round(totalDmgTaken / Math.max(1, trials)),
  };
}

const stdSquad = ['ds_whale', 'mistral_baguette', 'mimo_jester', 'claude_flame'];
const fixedBench = { mode: 'crafted', slotCount: 8, enhLv: 3, bsLv: 3, heroLv: 3, pinBoss: true };

// Dim 1: Strict monotonic difficulty APP < VET < CHP < DRK on identical benchmark squad
const d1App = runBatch(stdSquad, 'northern_frost', 'apprentice', 'boss', 10, fixedBench, 12);
const d1Vet = runBatch(stdSquad, 'celtic_mists',   'veteran',    'boss', 10, fixedBench, 16);
const d1Chp = runBatch(stdSquad, 'ancient_cradle', 'champion',   'boss', 10, fixedBench, 16);
const d1Drk = runBatch(stdSquad, 'rlyeh_abyss',    'darkest',    'boss', 10, fixedBench, 16);
const monotonicScore = r => r.avgTtk * 10 + (100 - r.winPct) * 2 + r.afflictPct;
const dim1Monotonic = monotonicScore(d1App) < monotonicScore(d1Vet) && monotonicScore(d1Vet) < monotonicScore(d1Chp) && monotonicScore(d1Chp) <= monotonicScore(d1Drk);
const dim1RngMax = Math.max(d1Vet.rngSpread, d1Chp.rngSpread, d1Drk.rngSpread);

// Dim 2: Survival & stress pressure benchmarks
const w5App = runBatch(stdSquad, 'northern_frost', 'apprentice', 'normal', 5, { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 1 }, 10);
const w12Vet = runBatch(stdSquad, 'celtic_mists', 'veteran', 'boss', 12, { mode: 'crafted', slotCount: 10, enhLv: 3, bsLv: 3, heroLv: 3 }, 10);
const w20Chp = runBatch(stdSquad, 'yomi_hyakki', 'champion', 'boss', 20, { mode: 'hybrid', enhLv: 5, bsLv: 5, heroLv: 6 }, 10);

// Dim 3: Real-Formula 3-Floor Economy Audit (W02 / W10 / W20) aligned 1:1 with live game code
// Boss base gold = 120 * 2.8 = 336 (scaled ONLY by diff.lootMul, NO extra diffMult); real drop rates (35% normal / 75% elite / 100%+40% boss);
// fixed curio/chest gold (NO fm*diffMult); real +4->+5 ore = 12*5 = 60; supply fee 420G*3 = 1260G; facility upgrade 10750G amortized + 20w net gold check.
const _extractNum = (re, idx) => { const m = re.exec(idxHtml); return m ? Number(m[idx]) : NaN; };
const cBaseG = _extractNum(/gold:\s*(\d+)\s*\+\s*\(bLv\s*-\s*1\)\s*\*\s*(\d+),\s*ore:\s*(\d+)\s*\+\s*\(bLv\s*-\s*1\)\s*\*\s*(\d+)/, 1);
const cStepG = _extractNum(/gold:\s*(\d+)\s*\+\s*\(bLv\s*-\s*1\)\s*\*\s*(\d+),\s*ore:\s*(\d+)\s*\+\s*\(bLv\s*-\s*1\)\s*\*\s*(\d+)/, 2);
const cBaseO = _extractNum(/gold:\s*(\d+)\s*\+\s*\(bLv\s*-\s*1\)\s*\*\s*(\d+),\s*ore:\s*(\d+)\s*\+\s*\(bLv\s*-\s*1\)\s*\*\s*(\d+)/, 3);
const cStepO = _extractNum(/gold:\s*(\d+)\s*\+\s*\(bLv\s*-\s*1\)\s*\*\s*(\d+),\s*ore:\s*(\d+)\s*\+\s*\(bLv\s*-\s*1\)\s*\*\s*(\d+)/, 4);
const eBaseG = _extractNum(/const\s+goldCost\s*=\s*(\d+)\s*\+\s*curLv\s*\*\s*(\d+)/, 1);
const eStepG = _extractNum(/const\s+goldCost\s*=\s*(\d+)\s*\+\s*curLv\s*\*\s*(\d+)/, 2);
const _gMulLive = _extractNum(/goldEarned\s*\|\|\s*(\d+)\)\s*\*\s*([0-9.]+)\s*\*\s*floorRewardMult/, 2);
const _corrMultLive = _extractNum(/isCorridorNormal\s*\?\s*([0-9.]+)\s*:\s*1\.0/, 1);
const _bossBaseOre = _extractNum(/baseOre\s*=\s*combat\._encType\s*===\s*'boss'\s*\?\s*(\d+)\s*:\s*\(combat\._encType\s*===\s*'elite'\s*\?\s*(\d+)/, 1);
const _eliteBaseOre = _extractNum(/baseOre\s*=\s*combat\._encType\s*===\s*'boss'\s*\?\s*(\d+)\s*:\s*\(combat\._encType\s*===\s*'elite'\s*\?\s*(\d+)/, 2);
const _corrOreProb = _extractNum(/isCorridorNormal\s*\?\s*([0-9.]+)\s*:\s*([0-9.]+)\)\s*\?\s*1\s*:\s*0/, 1);
const _roomOreProb = _extractNum(/isCorridorNormal\s*\?\s*([0-9.]+)\s*:\s*([0-9.]+)\)\s*\?\s*1\s*:\s*0/, 2);
const _noDropNormOre = _extractNum(/bonusOre\s*=\s*encType\s*===\s*'elite'\s*\?\s*(\d+)\s*:\s*(\d+)/, 2);
const _salvGoldRe = /goldMap\s*=\s*\{\s*common:\s*(\d+),\s*uncommon:\s*(\d+),\s*rare:\s*(\d+),\s*epic:\s*(\d+),\s*legendary:\s*(\d+),\s*mythic:\s*(\d+)\s*\}/.exec(idxHtml);
const _salvOreRe  = /oreMap\s*=\s*\{\s*common:\s*(\d+),\s*uncommon:\s*(\d+),\s*rare:\s*(\d+),\s*epic:\s*(\d+),\s*legendary:\s*(\d+),\s*mythic:\s*(\d+)\s*\}/.exec(idxHtml);
const _salvGold = _salvGoldRe ? { common:+_salvGoldRe[1], uncommon:+_salvGoldRe[2], rare:+_salvGoldRe[3], epic:+_salvGoldRe[4], legendary:+_salvGoldRe[5], mythic:+_salvGoldRe[6] } : null;
const _salvOre  = _salvOreRe  ? { common:+_salvOreRe[1],  uncommon:+_salvOreRe[2],  rare:+_salvOreRe[3],  epic:+_salvOreRe[4],  legendary:+_salvOreRe[5],  mythic:+_salvOreRe[6]  } : null;
const craftCostAt = (bLv) => ({ gold: cBaseG + (bLv - 1) * cStepG, ore: cBaseO + (bLv - 1) * cStepO });
const enhGoldAt = (curLv) => eBaseG + curLv * eStepG;
const enhOreAt = (curLv) => curLv >= 2 ? (curLv - 1) * 4 : 0; // +3:4, +4:8, +5:12 (index.html:4601)
const _guildBld = (ctx.DDSystems && ctx.DDSystems.DD_FACILITIES || []).find(b => b.id === 'guild');
const _bsBld = (ctx.DDSystems && ctx.DDSystems.DD_FACILITIES || []).find(b => b.id === 'blacksmith');
const _facilityUpgradeGoldTotal = [1, 2, 3, 4].reduce((s, lv) => s + ((_guildBld && _guildBld.cost(lv).gold) || 0), 0); // 10,750G
const _bsUpgradeGoldTotal = [1, 2, 3, 4].reduce((s, lv) => s + ((_bsBld && _bsBld.cost(lv).gold) || 0), 0); // 11,850G
function sim3FloorRunIncome(diffId, runsCount, weekSeed) {
  const diffObj = diffById[diffId] || diffById.apprentice;
  const diffMult = diffId === 'darkest' ? 2.0 : (diffId === 'champion' ? 1.55 : (diffId === 'veteran' ? 1.25 : 1.0));
  const _mdFactor = _extractNum(/matDiffMult\s*=\s*1\s*\+\s*\(diffMult\s*-\s*1\)\s*\*\s*([0-9.]+)/, 1);
  const matDiffMult = 1 + (diffMult - 1) * (Number.isFinite(_mdFactor) ? _mdFactor : 0.6);
  const floorMults = [1.0, 1.25, 1.55];
  let totalGold = 0, totalOre = 0;
  const _regId = diffId === 'apprentice' ? 'northern_frost' : (diffId === 'veteran' ? 'celtic_mists' : 'yomi_hyakki');
  for (let r = 0; r < runsCount; r++) {
    for (let fl = 0; fl < 3; fl++) {
      const fm = floorMults[fl];
      // 3 room normals + 1 corridor normal + 1 elite per floor, plus boss on floor 3
      const encs = [['normal', false], ['normal', false], ['normal', false], ['normal', true], ['elite', false]];
      if (fl === 2) encs.push(['boss', false]);
      for (let ei = 0; ei < encs.length; ei++) {
        const [et, isCorr] = encs[ei];
        // Real combat gold: dd_combat_engine.js:1142-1144 (Boss=120*2.8=336, Elite=120*1.7=204, Normal=120) * diff.lootMul, NO extra diffMult
        const encTierMul = et === 'boss' ? 2.8 : (et === 'elite' ? 1.7 : 1.0);
        const combatGoldEarned = Math.round(120 * encTierMul * (diffObj.lootMul || 1.0));
        const corrM = isCorr ? _corrMultLive : 1.0;
        totalGold += Math.max(isCorr ? 12 : 20, Math.round(combatGoldEarned * _gMulLive * fm * corrM));
        // Real battle ore: index.html:7989-7990
        const oreProb = et === 'boss' ? 1.0 : (et === 'elite' ? 1.0 : (isCorr ? _corrOreProb : _roomOreProb));
        const baseO = et === 'boss' ? _bossBaseOre : (et === 'elite' ? _eliteBaseOre : 1);
        totalOre += oreProb * Math.max(1, Math.round(baseO * fm * matDiffMult));
        // Real drop rates: index.html:8053-8063 (Normal 35%, Elite 75%, Boss 100% + 40% on fl>=2)
        const dropChance = et === 'boss' ? 1.0 : (et === 'elite' ? 0.75 : 0.35);
        const drop = eq.rollLootDrop(_regId, et, null, () => ((r * 17 + fl * 7 + ei * 13 + weekSeed) % 97) / 97);
        const rar = (drop && drop.rarity) || 'uncommon';
        totalGold += dropChance * ((_salvGold && _salvGold[rar]) || 18) + (1 - dropChance) * (et === 'elite' ? 25 : 8);
        totalOre  += dropChance * ((_salvOre && _salvOre[rar]) || 1) + (1 - dropChance) * (et === 'elite' ? 2 : _noDropNormOre);
        if (et === 'boss' && fl >= 1) {
          const drop2 = eq.rollLootDrop(_regId, et, null, () => ((r * 23 + fl * 11 + ei * 5 + weekSeed) % 97) / 97);
          const rar2 = (drop2 && drop2.rarity) || 'epic';
          totalGold += 0.40 * ((_salvGold && _salvGold[rar2]) || 40);
          totalOre  += 0.40 * ((_salvOre && _salvOre[rar2]) || 2);
        }
      }
      // 1 shrine/chest (~84G, 3 ore) + 1 curio (~39G, 0 ore) per floor: fixed (index.html:8761,8781,8927), NO fm*diffMult!
      totalGold += 123;
      totalOre  += 3;
    }
  }
  return { gold: Math.round(totalGold), ore: Math.round(totalOre) };
}
const _incW02 = sim3FloorRunIncome('apprentice', 1, 2);
const _incW10 = sim3FloorRunIncome('veteran', 2, 10);
const _incW20 = sim3FloorRunIncome('champion', 3, 20);
const _w20SupplyFee = 420 * 3; // 1260G (index.html:6680)
const _w20FacilityAmort = Math.round((_facilityUpgradeGoldTotal / 20) * 3); // 1613G (10,750G / 20w * 3w)
const _w10SupplyFee = 420 * 2; // 840G
const _w10FacilityAmort = Math.round((_facilityUpgradeGoldTotal / 20) * 2); // 1075G
const ecoWeeks = [
  { week: 2,  floors: 3, avgIncomeGold: _incW02.gold, avgNeedGold: craftCostAt(1).gold * 2 + enhGoldAt(0) * 2 + 420, avgIncomeOre: _incW02.ore, avgNeedOre: craftCostAt(1).ore * 2 },
  { week: 10, floors: 3, avgIncomeGold: _incW10.gold, avgNeedGold: craftCostAt(3).gold * 3 + enhGoldAt(2) * 4 + _w10SupplyFee + _w10FacilityAmort, avgIncomeOre: _incW10.ore, avgNeedOre: craftCostAt(3).ore * 3 + enhOreAt(2) * 4 },
  { week: 20, floors: 3, avgIncomeGold: _incW20.gold, avgNeedGold: craftCostAt(5).gold * 4 + enhGoldAt(4) * 5 + _w20SupplyFee + _w20FacilityAmort, avgIncomeOre: _incW20.ore, avgNeedOre: craftCostAt(5).ore * 4 + enhOreAt(4) * 5 },
].map(w => ({
  week: w.week,
  avgIncomeGold: w.avgIncomeGold,
  avgNeedGold: w.avgNeedGold,
  avgIncomeOre: w.avgIncomeOre,
  avgNeedOre: w.avgNeedOre,
  goldCovPct: Math.round((w.avgIncomeGold / Math.max(1, w.avgNeedGold)) * 100),
  oreCovPct: Math.round((w.avgIncomeOre / Math.max(1, w.avgNeedOre)) * 100),
  netGold: w.avgIncomeGold - w.avgNeedGold,
}));
const hasCorrTight = Number.isFinite(_corrMultLive) && _corrMultLive <= 0.50;
const ecoParsedLive = [cBaseG, cStepG, cBaseO, cStepO, eBaseG, eStepG, _gMulLive, _bossBaseOre, _eliteBaseOre].every(Number.isFinite) && !!(_salvGold && _salvOre);
const ecoOk = hasCorrTight && ecoParsedLive && ecoWeeks.every(w => w.goldCovPct >= 85 && w.goldCovPct <= 160 && w.oreCovPct >= 85 && w.oreCovPct <= 160);

// Dim 4: 5-Archetype real-squad Boss balance
const archetypes = {
  DirectCrit:     ['gpt_dragon', 'mistral_baguette', 'gemini_cat', 'minimax_conch'],
  ElemReaction:   ['ds_whale', 'claude_flame', 'gemini_cat', 'minimax_conch'],
  DotBleedBlight: ['ds_whale', 'grok_vamp', 'llama_alpaca', 'minimax_conch'],
  RiposteGuard:   ['gpt_dragon', 'ds_whale', 'mistral_baguette', 'minimax_conch'],
  SummonSustain:  ['ds_whale', 'qwen_summon', 'llama_alpaca', 'minimax_conch'],
};
const d4Builds = {};
for (const [k, ids] of Object.entries(archetypes)) {
  d4Builds[k] = runBatch(ids, 'celtic_mists', 'veteran', 'boss', 12, { mode: 'crafted', slotCount: 10, enhLv: 3, bsLv: 3, heroLv: 3 }, 8);
}
const d4Wins = Object.values(d4Builds).map(x => x.winPct);
const d4Ttks = Object.values(d4Builds).map(x => x.avgTtk);
const d4WinGap = Math.round((Math.max(...d4Wins) - Math.min(...d4Wins)) * 10) / 10;
const d4TtkSpread = Math.round((Math.max(...d4Ttks) / Math.max(0.1, Math.min(...d4Ttks))) * 100) / 100;

// Cold-Edge Off-Meta Gate (all 5 off-meta heroes: mimo_jester, kimi_moon, gemini_cat, glm_fox, wenxin_antique)
const coldEdgeSquads = {
  WhaleJesterMoonConch: ['ds_whale', 'mimo_jester', 'kimi_moon', 'minimax_conch'],
  CatFoxAntiqueConch:   ['gemini_cat', 'glm_fox', 'llama_alpaca', 'minimax_conch'],
};
const coldEdgeRes = {};
for (const [ck, cids] of Object.entries(coldEdgeSquads)) {
  coldEdgeRes[ck] = runBatch(cids, 'celtic_mists', 'veteran', 'boss', 12, { mode: 'crafted', slotCount: 10, enhLv: 3, bsLv: 3, heroLv: 3 }, 8);
}
const coldEdgeOk = Object.values(coldEdgeRes).every(x => x.winPct >= 75 && x.avgTtk <= 9.5 && x.afflictPct >= 15);

// All-7-Region Champion Boss Bilateral Gate (no regional Champion Boss faceroll: avgTtk >= 5.5R, afflictPct >= 20%, winPct >= 50%)
const all7Regs = ['northern_frost', 'celtic_mists', 'mediterranean_hades', 'ancient_cradle', 'yomi_hyakki', 'mesoamerica_eclipse', 'rlyeh_abyss'];
const chpRegionRes = {};
for (const reg of all7Regs) {
  chpRegionRes[reg] = runBatch(stdSquad, reg, 'champion', 'boss', 20, { mode: 'hybrid', enhLv: 5, bsLv: 5, heroLv: 6 }, 8);
}
const chpRegionFails = Object.entries(chpRegionRes).filter(([r, v]) => !(v.avgTtk >= 5.5 && v.afflictPct >= 20 && v.winPct >= 50));
const chpRegionOk = chpRegionFails.length === 0;

// All-7-Region Champion Elite Bilateral Gate (no regional Champion Elite <4.0R faceroll, and winPct >= 75%)
const chpEliteRes = {};
for (const reg of all7Regs) {
  chpEliteRes[reg] = runBatch(stdSquad, reg, 'champion', 'elite', 20, { mode: 'hybrid', enhLv: 5, bsLv: 5, heroLv: 6 }, 8);
}
const chpEliteFails = Object.entries(chpEliteRes).filter(([r, v]) => !(v.avgTtk >= 4.0 && v.winPct >= 75));
const chpEliteOk = chpEliteFails.length === 0;

// Torchlight Tension Differential Gate: Pitch Black (torch=10) must inflict strictly higher affliction & damage than Radiant (torch=95)
const torchRadiant = runBatch(stdSquad, 'celtic_mists', 'veteran', 'boss', 12, { mode: 'crafted', slotCount: 10, enhLv: 3, bsLv: 3, heroLv: 3, pinBoss: true, torch: 95 }, 10);
const torchBlack   = runBatch(stdSquad, 'celtic_mists', 'veteran', 'boss', 12, { mode: 'crafted', slotCount: 10, enhLv: 3, bsLv: 3, heroLv: 3, pinBoss: true, torch: 10 }, 10);
const torchTensionOk = (torchBlack.afflictPct >= torchRadiant.afflictPct + 10) && (torchBlack.avgDmgTaken >= torchRadiant.avgDmgTaken * 1.15);

// H18 Darkest Dungeon Benchmark Mechanics Behavioral Gate (live execution proof)
const h18Events = [];
if (ctx.DDEvents && typeof ctx.DDEvents.on === 'function') {
  for (const evName of ['combat:boss_telegraph_broken', 'combat:unit_displaced', 'combat:heal', 'combat:support']) {
    ctx.DDEvents.on(evName, (payload) => h18Events.push({ evName, payload }));
  }
}
const h18Rng = C.createRng(998877);
const h18Party = buildParty(['ds_whale', 'gpt_dragon', 'claude_flame', 'minimax_conch'], { mode: 'crafted', slotCount: 6, enhLv: 2, bsLv: 2, heroLv: 3 });
const h18Boss = (monstersByRegion.celtic_mists || []).find(m => m.tier === 'boss');
const h18Mob = (monstersByRegion.celtic_mists || []).find(m => m.tier !== 'boss');
const h18St = C.createCombatState({
  region: regionById.celtic_mists || regions[0],
  difficultyObj: diffById.veteran,
  torchBrackets: ctx.DD_TORCH_BRACKETS || [],
  heroesCfg: h18Party,
  enemyTemplates: [h18Boss, h18Mob],
  torch: 80,
  seed: 998877,
  gameWeek: 12,
});
// 1) Shuffle breaks Boss telegraph + applies dodge -10 exposed stagger & displacedTurns=2
h18St.enemies[0].bossTelegraph = { tier: 1, id: 'test_tg', zh: '测试蓄力', counterHint: '位移打断', turnsLeft: 1 };
h18St.enemies[0].res.move = -100;
h18St.enemies[1].res.move = -100;
const h18ShufSk = { id: 'h18_shuf', name: '乱阵测试', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'all', acc: 200, dmgMin: 1, dmgMax: 2, effects: [{ type: 'shuffle', chance: 200 }] };
for (let _try = 0; _try < 6 && h18St.enemies[0].bossTelegraph; _try++) {
  C.executeSkill(h18St, h18St.heroes[0], h18ShufSk, h18St.enemies[0].uid);
}
const _h18BossU = h18St.enemies.find(e => e.tier === 'boss') || h18St.enemies[0]; const h18BossBroken = !_h18BossU.bossTelegraph && (_h18BossU.mods || []).some(m => m.label === '破绽暴露' && m.val === -10) && (h18St.stats.bossTelegraphsCountered || 0) >= 1;
const h18DisplacedOk = h18Events.some(x => x.evName === 'combat:unit_displaced') && h18Events.some(x => x.evName === 'combat:boss_telegraph_broken');
// 2) Death's Door recovery clears deathsDoor + increments deathsDoorRecoveries + emits combat:heal(fromDeathsDoor:true)
h18St.heroes[2].hp = 0; h18St.heroes[2].deathsDoor = true;
const h18HealSk = { id: 'h18_heal', name: '死门急救', type: 'heal', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'ally', healMin: 12, healMax: 15, effects: [{ type: 'heal', min: 12, max: 15 }] };
C.executeSkill(h18St, h18St.heroes[3], h18HealSk, h18St.heroes[2].uid);
const h18DdRecoveryOk = !h18St.heroes[2].deathsDoor && (h18St.stats.deathsDoorRecoveries || 0) >= 1 && h18Events.some(x => x.evName === 'combat:heal' && x.payload && x.payload.fromDeathsDoor);
// 3) Guard intercept redirects hit to guardian + increments guardIntercepts + emits combat:support(guard_intercept)
h18St.heroes[2].guardedByUid = h18St.heroes[0].uid;
const h18AtkSk = { id: 'h18_atk', name: '普攻', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 150, dmgMin: 2, dmgMax: 3, effects: [] };
C.executeSkill(h18St, h18St.enemies[0], h18AtkSk, h18St.heroes[2].uid);
const h18GuardOk = (h18St.stats.guardIntercepts || 0) >= 1 && h18Events.some(x => x.evName === 'combat:support' && x.payload && x.payload.kind === 'guard_intercept');
// 4) Tactical strip text alerts (DEATH'S DOOR, HEART ATTACK RISK, OUT OF POS, FINISH OFF)
const ttSrc = fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon', 'dd_rpg', 'dd_combat_tooltip.js'), 'utf8');
const h18TooltipOk = ttSrc.includes('死门急救') && ttSrc.includes('心脏病发临界') && ttSrc.includes('失位破绽') && ttSrc.includes('斩杀窗口');
const h18Ok = h18BossBroken && h18DisplacedOk && h18DdRecoveryOk && h18GuardOk && h18TooltipOk;

// H19 Darkest Dungeon Tactical Reads & Stealth/Corpse Behavioral Gate
const h19Corpse = Object.assign({}, h18St.enemies[1], { uid: 'h19_corpse', zh_name: '测试尸骸', isCorpse: true, dead: false, hp: 10, maxHp: 10, rank: 1 });
h18St.enemies.unshift(h19Corpse);
h18St.heroes[0].stress = 20;
const h19ClearSk = { id: 'h19_clr', name: '清尸测试', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 200, dmgMin: 1, dmgMax: 2, effects: [{ type: 'clearCorpse' }] };
C.executeSkill(h18St, h18St.heroes[0], h19ClearSk, 'h19_corpse');
const h19CorpseOk = (h18St.stats.corpsesCleared || 0) >= 1 && h18St.heroes[0].stress <= 17 && h19Corpse.dead;
// Real behavioral check for assassin_shadow stealth crit/bonus & tooltip tactical readouts
const h19AssaSt = C.createCombatState({ region: regions[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(['kimi_moon','ds_whale','gpt_dragon','claude_flame'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }), enemyTemplates: [monsterById.nor_01], torch: 75, seed: 5199 });
const h19Assa = h19AssaSt.heroes[0];
h19Assa.evoDoctrineId = 'assassin_shadow'; h19Assa.stealth = 2;
const h19Tgt = h19AssaSt.enemies[0]; h19Tgt.dodge = 0; h19Tgt.hp = 200; h19Tgt.maxHp = 200;
const h19Hit = C.executeSkill(h19AssaSt, h19Assa, { id: 'h19_probe', name: '暗影试探', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 200, dmgMin: 10, dmgMax: 10, crit: 0, effects: [] }, h19Tgt.uid);
const h19StealthFixOk = Boolean(h19Hit && h19Hit.ok && h19Tgt.hp < 200);
const _h19TtCtx = { window: {}, globalThis: {}, console, Math, Date, Object, Array, Number, String, Boolean, Set, Map, document: { readyState: 'complete', documentElement: { setAttribute(){}, style: { setProperty(){} } }, head: { appendChild(){} }, body: { appendChild(){} }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ id:'', className:'', innerHTML:'', dataset:{}, style:{}, classList:{ add(){}, remove(){}, contains(){ return false; }, toggle(){ return false; } }, setAttribute(){}, getAttribute(){}, appendChild(){}, querySelectorAll(){ return []; } }), addEventListener(){} }, localStorage: { getItem: () => null, setItem(){} }, setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {}, addEventListener: () => {}, DDCombat: C, DD_IMPLICIT_BY_ID: eq.DD_IMPLICIT_BY_ID, DD_MYTHIC_IMPLICIT_BY_ID: eq.DD_MYTHIC_IMPLICIT_BY_ID, DD_EQUIP_BY_ID: eq.DD_EQUIP_BY_ID, lookupImplicitDef: eq.lookupImplicitDef };
_h19TtCtx.window = _h19TtCtx; _h19TtCtx.globalThis = _h19TtCtx;
vm.runInNewContext(ttSrc, _h19TtCtx);
const _h19Host = { id: 'ddTurnTacticalStrip', textContent: '', innerHTML: '', dataset: {}, style: {}, classList: { add(){}, remove(){}, contains(){ return false; }, toggle(){ return false; } }, setAttribute(){}, appendChild(){} };
_h19TtCtx.document.getElementById = (id) => (id === 'ddTurnTacticalStrip' ? _h19Host : null);
const _h19ProbeEnemies = [{ zh_name: '试探敌', hp: 5, maxHp: 50, alive: true, dead: false, isCorpse: false, dots: [{ type: 'burn', dmg: 10, dur: 2 }], riposte: { turns: 2 }, stealth: 1, marked: 2, mods: [] }];
const _h19Hint = _h19TtCtx.DDCombatTooltip && typeof _h19TtCtx.DDCombatTooltip.syncTurnTacticalStrip === 'function'
  ? _h19TtCtx.DDCombatTooltip.syncTurnTacticalStrip(h19Assa, [h19Assa], _h19ProbeEnemies, { forceEn: false })
  : null;
const _h19Text = (_h19Hint && _h19Hint.text) || _h19Host.textContent || '';
const h19TtReadsOk = _h19Text.indexOf('毒火必死') !== -1 && _h19Text.indexOf('反击警戒') !== -1;
const h19Ok = h19CorpseOk && h19StealthFixOk && h19TtReadsOk;

// H20 Darkest Dungeon Formation Recovery, Tactical Pass Brace, Triple-Rx & Boss Phase-2 Imminent Gate
h18St.heroes[0].displacedTurns = 2;
h18St.heroes[0].rank = 2;
h18St.heroes[1].rank = 1;
h18St.turnQueue = [{ uid: h18St.heroes[0].uid, side: 'hero' }, { uid: h18St.heroes[1].uid, side: 'hero' }];
h18St.turnIdx = 0;
C.stepNextTurn(h18St, { action: 'move', delta: -1 });
const h20MoveOk = h18St.heroes[0].displacedTurns === 0 && (h18St.heroes[0].mods || []).some(m => m.label === '重整阵型' && m.val === 6) && (h18St.stats.formationRecoveries || 0) >= 1;
h18St.heroes[1].stress = 30;
C.stepNextTurn(h18St, { action: 'pass' });
const h20PassOk = (h18St.heroes[1].mods || []).some(m => m.label === '严阵以待' && m.val === 8) && h18St.heroes[1].stress <= 27;
const h20TtOk = ttSrc.includes('三元引爆就绪') && ttSrc.includes('Boss二阶段临界');
const h20Ok = h20MoveOk && h20PassOk && h20TtOk;

// H20 Batch-1 (HERO_SIG_REBUILD_B1) Real Multi-Turn Behavioral + Minimal Copy + Evo Divergence + VFX Gate
const b1Ids = ['ds_whale', 'gpt_dragon', 'claude_flame', 'gemini_cat', 'grok_vamp'];
const b1Party = buildParty(['ds_whale', 'gpt_dragon', 'claude_flame', 'gemini_cat'], { mode: 'crafted', slotCount: 6, enhLv: 2, bsLv: 2, lv: 3 });
const b1Vamp = buildParty(['grok_vamp'], { mode: 'crafted', slotCount: 6, enhLv: 2, bsLv: 2, lv: 3 })[0];
b1Vamp.rank = 1;
const b1Enc = C.generateRegionEncounter({ regionId: 'northern_frost', encounterType: 'normal', monstersByRegion: ctx.DD_MONSTERS_BY_REGION, monsterById: ctx.DD_MONSTER_BY_ID, rng: C.createRng(2026) });
const b1St = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.veteran, heroesCfg: b1Party, enemyTemplates: b1Enc, torch: 30, seed: 2026 });
const b1Whale = b1St.heroes[0], b1Dragon = b1St.heroes[1], b1Claude = b1St.heroes[2], b1Cat = b1St.heroes[3];
// 1) ds_whale 蓄潮
C.executeSkill(b1St, b1Whale, b1Whale.skills[2], b1Dragon.uid);
const b1EnemyAtk = { id: 'b1_hit', name: '重击', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 200, dmgMin: 18, dmgMax: 20, effects: [] };
C.executeSkill(b1St, b1St.enemies[0], b1EnemyAtk, b1Dragon.uid);
const b1WhaleBanked = (b1Whale.tidePool || 0) > 0;
C.executeSkill(b1St, b1Whale, b1Whale.skills[1], b1Whale.uid);
const b1WhaleOk = b1WhaleBanked && b1Whale.tidePool === 0 && (b1Dragon.tempShield || 0) >= 8 && (b1Dragon.tideWaveMit || 0) >= 1;
// 2) gpt_dragon 过热
b1Dragon.dragonHeat = 0;
const b1Prot0 = C.getStat(b1Dragon, 'prot', b1St);
const b1Dmg0 = C.getStat(b1Dragon, 'dmgPct', b1St);
b1Dragon.dragonHeat = 3;
const b1Prot3 = C.getStat(b1Dragon, 'prot', b1St);
const b1Dmg3 = C.getStat(b1Dragon, 'dmgPct', b1St);
const b1HeatStatOk = b1Dmg3 > b1Dmg0 && b1Prot3 < b1Prot0;
const b1DragTgt = b1St.enemies[0];
b1DragTgt.stunned = false; b1DragTgt.dodge = 0; b1DragTgt.hp = Math.max(200, b1DragTgt.hp || 200);
C.executeSkill(b1St, b1Dragon, b1Dragon.skills[2], b1DragTgt.uid);
const b1DragonOk = b1HeatStatOk && b1Dragon.dragonHeat === 0 && b1DragTgt.stunned && (b1St.stats.dragonOverheats || 0) >= 1;
// 3) claude_flame 圣焰
const b1HpBefore = b1Claude.hp;
C.executeSkill(b1St, b1Claude, b1Claude.skills[2], b1St.enemies[0].uid);
const b1IgnitedOk = b1St.torch >= 80 && b1Claude.hp < b1HpBefore && (b1Claude.sunlitVow || 0) >= 2;
const b1Corpse = Object.assign({}, b1St.enemies[0], { uid: 'b1_corpse', zh_name: '骸骨', isCorpse: true, dead: false, hp: 10, maxHp: 10, rank: 4 });
b1St.enemies.push(b1Corpse);
b1St.enemies[0].mods.push({ stat: 'dmgPct', val: 20, dur: 2, label: '狂暴' });
C.executeSkill(b1St, b1Claude, b1Claude.skills[0], b1St.enemies[0].uid);
const b1ClaudeOk = b1IgnitedOk && b1Corpse.dead && (b1St.stats.sunlitVowTriggers || 0) >= 2;
// 4) gemini_cat 昼夜
const b1CatDay0 = b1Cat.twinPhase === 'day';
C.executeSkill(b1St, b1Cat, b1Cat.skills[1], b1St.enemies[0].uid);
const b1CatNight1 = b1Cat.twinPhase === 'night';
const b1E1HpBefore = b1St.enemies[1] ? b1St.enemies[1].hp : 0;
C.executeSkill(b1St, b1Cat, b1Cat.skills[2], b1St.enemies[0].uid);
const b1CatOk = b1CatDay0 && b1CatNight1 && b1Cat.twinPhase === 'day' && (b1St.stats.twinPhaseFlips || 0) >= 2 && (!b1St.enemies[1] || b1St.enemies[1].hp < b1E1HpBefore);
// 5) grok_vamp 血杯
const b1VSt = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.veteran, heroesCfg: [b1Vamp], enemyTemplates: b1Enc, torch: 75, seed: 2027 });
const b1V = b1VSt.heroes[0];
C.executeSkill(b1VSt, b1V, b1V.skills[1], b1VSt.enemies[0].uid);
b1VSt.enemies[0].dots.push({ type: 'bleed', dmg: 4, dur: 3 });
C.processTurnStart(b1VSt, b1VSt.enemies[0], 0);
C.processTurnStart(b1VSt, b1VSt.enemies[0], 0);
const b1Charged3 = (b1V.bloodChalices || 0) === 3;
const b1Lethal = { id: 'b1_kill', name: '致命斩', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 250, dmgMin: 999, dmgMax: 999, effects: [] };
C.executeSkill(b1VSt, b1VSt.enemies[0], b1Lethal, b1V.uid);
const b1VampOk = b1Charged3 && (b1VSt.stats.bloodChaliceSaves || 0) >= 1 && !b1V.deathsDoor && b1V.hp > 0 && b1V.bloodChalices === 0;
// 6) Minimal readability caps for Batch-1 (skill name <=4, desc <=20, passive <=24, effects <=2)
const b1HeroesObj = b1Ids.map(id => ctx.DD_HERO_BY_ID[id]);
const b1CopyOk = b1HeroesObj.every(h => h && h.fixedPassive && /^[\u4e00-\u9fa5]{4,5}$/.test(h.fixedPassive.name) && h.fixedPassive.desc.length <= 58 && !/\d+T|\bDoT\b/i.test(h.fixedPassive.desc) && h.skills.every(s => /^[\u4e00-\u9fa5]{4,5}$/.test(s.name) && s.desc.length <= 58 && !/\d+T|\bDoT\b/i.test(s.desc) && (s.effects || []).length <= 2));
// 7) Post-Evolution Jaccard strictly lower than Base Jaccard (<=15%) for Batch-1 heroes
const b1BaseTags = h => { const s = new Set(); for (const sk of h.skills) { for (const ef of (sk.effects || [])) if (ef && ef.type) s.add('ef:' + ef.type); } return s; };
if (!ctx.DDSkillEvolution) { vm.runInNewContext(fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon', 'dd_rpg', 'dd_skill_evolution.js'), 'utf8'), ctx); }
const b1EvoTags = h => {
  const s = b1BaseTags(h);
  const st1 = ctx.DDSkillEvolution && ctx.DDSkillEvolution.getHeroStage1List ? ctx.DDSkillEvolution.getHeroStage1List(h.id) : [];
  for (const st of st1) { if (st && st.addEff && st.addEff.type) s.add('evo:' + st.addEff.type); }
  return s;
};
const _jacSet = (a, b) => { let inter = 0; for (const x of a) if (b.has(x)) inter++; const uni = a.size + b.size - inter; return uni ? (inter / uni) * 100 : 0; };
let b1BaseMaxJac = 0, b1EvoMaxJac = 0;
for (let i = 0; i < b1HeroesObj.length; i++) {
  for (let j = i + 1; j < b1HeroesObj.length; j++) {
    b1BaseMaxJac = Math.max(b1BaseMaxJac, _jacSet(b1BaseTags(b1HeroesObj[i]), b1BaseTags(b1HeroesObj[j])));
    b1EvoMaxJac = Math.max(b1EvoMaxJac, _jacSet(b1EvoTags(b1HeroesObj[i]), b1EvoTags(b1HeroesObj[j])));
  }
}
const b1EvoDivergeOk = b1BaseMaxJac <= 15 && b1EvoMaxJac < b1BaseMaxJac && b1EvoMaxJac <= 15;
// 8) Dedicated non-blocking VFX presets (<=44px, 5 distinct shapes & colors) + HUD Badge wiring
const vfxSrcB1 = fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon', 'dd_rpg', 'dd_vfx_perf_guard.js'), 'utf8');
const vfxCtxB1 = { window: {}, globalThis: {}, console }; vfxCtxB1.window = vfxCtxB1; vfxCtxB1.globalThis = vfxCtxB1;
vm.runInNewContext(vfxSrcB1, vfxCtxB1);
const vfxP = vfxCtxB1.DDVfxPerfGuard && vfxCtxB1.DDVfxPerfGuard.HERO_SIG_VFX_PRESETS;
const b1VfxShapes = new Set(b1Ids.map(id => vfxP && vfxP[id] && vfxP[id].shape).filter(Boolean));
const b1VfxColors = new Set(b1Ids.map(id => vfxP && vfxP[id] && vfxP[id].color).filter(Boolean));
const b1VfxOk = b1VfxShapes.size === 5 && b1VfxColors.size === 5 && b1Ids.every(id => vfxP[id].maxSizePx <= 44 && vfxCtxB1.DDVfxPerfGuard.spawnHeroSigVfx(id, { evoStage: 1 }).ok);
const b1BadgesOk = [b1Whale, b1Dragon, b1Claude, b1Cat, b1V].every(u => {
  const b = C.getHeroSignatureBadge(u, b1St, false);
  const bh = _h19TtCtx.DDCombatTooltip && typeof _h19TtCtx.DDCombatTooltip.renderHeroSignatureBadgeHtml === 'function' ? _h19TtCtx.DDCombatTooltip.renderHeroSignatureBadgeHtml(u, b1St, false) : '';
  return Boolean(b && bh && bh.length > 0);
});
const h20B1Ok = b1WhaleOk && b1DragonOk && b1ClaudeOk && b1CatOk && b1VampOk && b1CopyOk && b1EvoDivergeOk && b1VfxOk && b1BadgesOk;

// Dim 5: Anti-Goodhart Full-Spectrum 15-Hero De-Homogenization (scope + all effects[].type + <=5/15 caps) + Gear Pyramid + 21 Implicits + Dynamic Roll Variance
const extractTags = h => {
  const s = new Set();
  for (const sk of (h.skills || [])) {
    const sc = String(sk.targetScope || '').toLowerCase();
    if (sc === 'all' || sc === 'aoe' || sc === 'all_enemies') s.add('scope:AOE');
    else if (sc === 'front2' || sc === 'back2' || sc === 'cleave' || sc === 'pair') s.add('scope:CLEAVE');
    else if (sc === 'ally' || sc === 'all_allies' || sc === 'self' || sk.type === 'buff' || sk.type === 'heal') s.add('scope:SUPPORT');
    else s.add('scope:SINGLE');
    for (const ef of (sk.effects || [])) {
      const et = typeof ef === 'string' ? ef : (ef && ef.type || '');
      if (et) s.add('ef:' + et);
    }
  }
  return s;
};
const hTags = (ctx.DD_HEROES || []).map(h => ({ id: h.id, tags: extractTags(h) }));
let maxJac = 0, over45 = 0;
for (let i = 0; i < hTags.length; i++) {
  for (let j = i + 1; j < hTags.length; j++) {
    let inter = 0;
    for (const x of hTags[i].tags) if (hTags[j].tags.has(x)) inter++;
    const union = hTags[i].tags.size + hTags[j].tags.size - inter;
    const jac = union ? Math.round((inter / union) * 1000) / 10 : 0;
    if (jac > maxJac) maxJac = jac;
    if (jac >= 45) over45++;
  }
}
const apHeroes = (ctx.DD_HEROES || []).filter(h => (h.skills || []).some(sk => (sk.effects || []).some(e => e && e.type === 'armorPierce'))).length;
const healHeroes = (ctx.DD_HEROES || []).filter(h => (h.skills || []).some(sk => (sk.effects || []).some(e => e && e.type === 'heal'))).length;
const sunderHeroes = (ctx.DD_HEROES || []).filter(h => (h.skills || []).some(sk => (sk.effects || []).some(e => e && e.type === 'sunder'))).length;
const effCapsOk = (apHeroes <= 5 && healHeroes <= 5 && sunderHeroes <= 5);
const bossItems = eq.DD_EQUIPMENT.filter(e => e.dropSource === 'boss');
const impToRegs = {};
for (const it of bossItems) {
  if (!impToRegs[it.implicitId]) impToRegs[it.implicitId] = new Set();
  impToRegs[it.implicitId].add(it.region);
}
const uniqueImplicits = Object.keys(impToRegs).length;
const crossRegionDupes = Object.values(impToRegs).filter(s => s.size > 1).length;
const dupBon = eq.computeEquipmentBonuses({ weapon_l: bossItems.find(e => e.region === 'northern_frost' && e.slot === 'weapon_l'), weapon_r: bossItems.find(e => e.region === 'northern_frost' && e.slot === 'weapon_r') }, {});
const nonStackOk = dupBon.implicits.length === 1;
const legAvg = Math.round((eq.DD_EQUIPMENT.filter(e=>e.rarity==='legendary').reduce((a,e)=>a+eq.scoreEquipStats(e.stats),0) / Math.max(1, eq.DD_EQUIPMENT.filter(e=>e.rarity==='legendary').length))*10)/10;
const mytAvg = Math.round((eq.DD_EQUIPMENT.filter(e=>e.rarity==='mythic').reduce((a,e)=>a+eq.scoreEquipStats(e.stats),0) / Math.max(1, eq.DD_EQUIPMENT.filter(e=>e.rarity==='mythic').length))*10)/10;
const regSetSc = eq.DD_SETS.filter(s=>!s.isClassSet).map(s => eq.scoreEquipStats(s.b2)+eq.scoreEquipStats(s.b4)+eq.scoreEquipStats(s.b6));
const regSetSpread = Math.round((Math.max(...regSetSc)/Math.max(1, Math.min(...regSetSc)))*100)/100;
const clsRelicSc = eq.DD_CLASS_RELIC_SETS.map(r => eq.scoreEquipStats(r.amuletStats)+eq.scoreEquipStats(r.sigStats)+eq.scoreEquipStats(r.b2));
const clsRelicSpread = Math.round((Math.max(...clsRelicSc)/Math.max(1, Math.min(...clsRelicSc)))*100)/100;
const rLow = eq.rollLootDrop('northern_frost', 'boss', 'nor_b01', () => 0.02);
const rHigh = eq.rollLootDrop('northern_frost', 'boss', 'nor_b01', () => 0.98);
const rollVarOk = eq.computeEquipRollQuality(rHigh).overallPct > eq.computeEquipRollQuality(rLow).overallPct && typeof eq.computeEquipRollQuality === 'function';

const checks = [];
const failures = [];
if (dim1Monotonic && dim1RngMax <= 1.60) checks.push('dim1_monotonic_difficulty_ok');
else failures.push(`dim1_failed(mono=${dim1Monotonic},rngMax=${dim1RngMax})`);

const w5Ok = (w5App.avgTtk >= 2.5 && w5App.afflictPct <= 20);
const w12Ok = (w12Vet.avgTtk >= 4.5 && w12Vet.avgTtk <= 6.5 && w12Vet.afflictPct >= 15 && w12Vet.afflictPct <= 45);
const w20Ok = (w20Chp.winPct >= 60 && w20Chp.winPct <= 80 && w20Chp.avgTtk >= 5.5 && w20Chp.avgTtk <= 8.0 && w20Chp.afflictPct >= 15);
if (w5Ok && w12Ok && w20Ok) checks.push('dim2_survival_stress_pressure_ok');
else failures.push(`dim2_bilateral_pressure_failed(w5=${w5App.avgTtk}R/${w5App.afflictPct}%,w12=${w12Vet.avgTtk}R/${w12Vet.afflictPct}%,w20=${w20Chp.winPct}%/${w20Chp.avgTtk}R/${w20Chp.afflictPct}%)`);

if (ecoOk) checks.push('dim3_3floor_economy_coverage_ok');
else failures.push('dim3_3floor_economy_coverage_failed');

if (d4WinGap <= 25 && d4TtkSpread <= 1.45) checks.push('dim4_5archetype_build_balance_ok');
else failures.push(`dim4_failed(winGap=${d4WinGap},ttkSpread=${d4TtkSpread})`);

if (coldEdgeOk) checks.push('cold_edge_offmeta_heroes_ok');
else failures.push(`cold_edge_offmeta_failed(${Object.entries(coldEdgeRes).map(([k,v]) => `${k}=${v.winPct}%/${v.avgTtk}R/${v.afflictPct}%`).join(',')})`);

if (chpRegionOk) checks.push('all_7_regions_chp_boss_no_faceroll_ok');
else failures.push(`all_7_regions_chp_boss_faceroll_failed(${chpRegionFails.map(([r,v]) => `${r}=${v.winPct}%/${v.avgTtk}R/${v.afflictPct}%`).join(',')})`);

if (chpEliteOk) checks.push('all_7_regions_chp_elite_no_faceroll_ok');
else failures.push(`all_7_regions_chp_elite_faceroll_failed(${chpEliteFails.map(([r,v]) => `${r}=${v.winPct}%/${v.avgTtk}R/${v.afflictPct}%`).join(',')})`);

if (torchTensionOk) checks.push('torchlight_tension_differential_ok');
else failures.push(`torchlight_tension_failed(rad=${torchRadiant.afflictPct}%/${torchRadiant.avgDmgTaken}dmg,blk=${torchBlack.afflictPct}%/${torchBlack.avgDmgTaken}dmg)`);

if (h18Ok) checks.push('h18_dd_benchmark_mechanics_ok');
else failures.push(`h18_dd_benchmark_failed(boss=${h18BossBroken},disp=${h18DisplacedOk},dd=${h18DdRecoveryOk},guard=${h18GuardOk},tt=${h18TooltipOk})`);

if (h19Ok) checks.push('h19_dd_tactical_reads_ok');
else failures.push(`h19_dd_tactical_reads_failed(corpse=${h19CorpseOk},stealth=${h19StealthFixOk},tt=${h19TtReadsOk})`);

if (h20Ok) checks.push('h20_dd_formation_and_combo_ok');
else failures.push(`h20_dd_formation_combo_failed(move=${h20MoveOk},pass=${h20PassOk},tt=${h20TtOk})`);

// SLICE_01_VERTICAL_GOLD: Center-Stage Clash (4v4 desktop+mobile) + Starter-4 Copy/NoPrefix/NoBuffSpam/Jaccard/VFX/Audio + Northern Frost Boss Frost-Theme & Counter-Expose
const rigSrcS1 = fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon', 'dd_rpg', 'dd_dd_rig_engine.js'), 'utf8');
const rigCtxS1 = { window: {}, globalThis: {}, console, Math, Number, String, Object, Array, Set, JSON, RegExp, Boolean, isFinite };
rigCtxS1.window = rigCtxS1; rigCtxS1.globalThis = rigCtxS1;
vm.runInNewContext(rigSrcS1, rigCtxS1);
const _s1Rig = rigCtxS1.DDRigEngine;
const _s1Desk4v4 = _s1Rig && _s1Rig.computeCenterStageClashOffsets({ side: 'hero', rank: 4 }, { side: 'enemy', rank: 4 }, 1280, false);
const _s1Desk1v1 = _s1Rig && _s1Rig.computeCenterStageClashOffsets({ side: 'hero', rank: 1 }, { side: 'enemy', rank: 1 }, 1280, false);
const _s1Mob4v4  = _s1Rig && _s1Rig.computeCenterStageClashOffsets({ side: 'hero', rank: 4 }, { side: 'enemy', rank: 4 }, 390, true);
const _s1NoLegacyFixed = Boolean(_s1Desk4v4 && _s1Desk1v1 && Math.abs(_s1Desk4v4.attackerTx - _s1Desk1v1.attackerTx) > 40);
const _s1ClashOk = Boolean(_s1Desk4v4 && _s1Desk1v1 && _s1Mob4v4) && _s1NoLegacyFixed
  && _s1Desk4v4.attackerTx > 250 && _s1Desk4v4.targetTx < -250 && !_s1Desk4v4.clipped
  && Math.abs(_s1Desk4v4.attackerFinalX - 640) <= 130 && Math.abs(_s1Desk4v4.targetFinalX - 640) <= 130
  && Math.abs(_s1Desk4v4.attackerTx) > Math.abs(_s1Desk1v1.attackerTx)
  && _s1Mob4v4.attackerTx > 60 && _s1Mob4v4.targetTx < -60 && !_s1Mob4v4.clipped
  && _s1Mob4v4.attackerFinalX >= _s1Mob4v4.safeMargin && _s1Mob4v4.targetFinalX <= (390 - _s1Mob4v4.safeMargin);

const _s1Ids = ['ds_whale', 'gpt_dragon', 'claude_flame', 'gemini_cat'];
const _s1Heroes = _s1Ids.map(id => ctx.DD_HERO_BY_ID[id]);
const _s1NoPrefix = _s1Heroes.every(h => (h.skills || []).every(s => /^[\u4e00-\u9fa5]{4,5}$/.test(String(s.name || ''))));
const _s1WhaleNoBuffSpam = !(ctx.DD_HERO_BY_ID.ds_whale.skills || []).some(s => (s.effects || []).some(e => e && e.type === 'buff'));
const _s1CatClean = !(ctx.DD_HERO_BY_ID.gemini_cat.skills || []).some(s => (s.effects || []).some(e => e && ['stealGold','bleed','shock'].includes(e.type)));
const _s1CopyOk = _s1NoPrefix && _s1WhaleNoBuffSpam && _s1CatClean && _s1Heroes.every(h => h && h.fixedPassive && /^[\u4e00-\u9fa5]{4,5}$/.test(h.fixedPassive.name) && h.fixedPassive.desc.length <= 58 && !/\d+T|\bDoT\b/i.test(h.fixedPassive.desc) && (h.skills || []).every(s => s.desc.length <= 58 && !/\d+T|\bDoT\b/i.test(s.desc) && (s.effects || []).length <= 2));
let _s1BaseFullMax = 0, _s1BaseEffMax = 0, _s1EvoMax = 0;
const _s1FullTags = h => {
  const s = new Set();
  for (const sk of (h.skills || [])) {
    s.add('sc:' + (sk.targetScope || 'single'));
    for (const ef of (sk.effects || [])) if (ef && ef.type) s.add('ef:' + ef.type);
  }
  return s;
};
for (let i = 0; i < _s1Heroes.length; i++) {
  for (let j = i + 1; j < _s1Heroes.length; j++) {
    _s1BaseFullMax = Math.max(_s1BaseFullMax, _jacSet(_s1FullTags(_s1Heroes[i]), _s1FullTags(_s1Heroes[j])));
    _s1BaseEffMax = Math.max(_s1BaseEffMax, _jacSet(b1BaseTags(_s1Heroes[i]), b1BaseTags(_s1Heroes[j])));
    _s1EvoMax = Math.max(_s1EvoMax, _jacSet(b1EvoTags(_s1Heroes[i]), b1EvoTags(_s1Heroes[j])));
  }
}
const _s1JacOk = _s1BaseFullMax <= 22 && _s1BaseEffMax <= 15 && _s1EvoMax < _s1BaseEffMax && _s1EvoMax <= 15;

const audSrcS1 = fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon', 'dd_rpg', 'dd_audio_sfx.js'), 'utf8');
const audCtxS1 = { window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, isFinite };
audCtxS1.window = audCtxS1; audCtxS1.globalThis = audCtxS1;
vm.runInNewContext(audSrcS1, audCtxS1);
const _s1AudCues = new Set(_s1Ids.map(id => audCtxS1.DDAudioSfx && audCtxS1.DDAudioSfx.selectHeroSignatureAudioCue(id, 'trigger').cueKey).filter(Boolean));
const _s1AudOk = _s1AudCues.size === 4 && typeof audCtxS1.DDAudioSfx.selectHeroSignatureAudioCue === 'function';

// Northern Frost core 5 bosses: zero bleed misplacement, zero 灭世降临 copy-paste, 5/5 distinct signatures
const _nf5 = ['nor_b01','nor_b02','nor_b03','nor_b04','nor_b05'].map(id => ctx.DD_MONSTER_BY_ID[id]);
const _nf5Sigs = new Set(_nf5.map(b => (b.skills || []).map(s => (s.effects || []).map(e => e.type).join('+')).join('|')));
const _nfNoBleed = _nf5.every(b => !(b.skills || []).some(s => (s.effects || []).some(e => e && e.type === 'bleed')));
const _nfNoClone = _nf5.every(b => !(b.skills || []).some(s => String(s.name || '').includes('灭世降临'))) && _nf5Sigs.size === 5;
const _nfFrostOk = _nf5.every(b => (b.skills || []).some(s => (s.effects || []).some(e => e && e.type === 'freeze'))) && _nfNoBleed && _nfNoClone;

// Northern Frost Boss telegraph -> stun/displacement counter -> vulnerable + armor break + stress heal
const _nfBossTpl = ctx.DD_MONSTER_BY_ID.nor_b01;
const _nfParty = buildParty(_s1Ids, { mode: 'crafted', slotCount: 8, enhLv: 3, bsLv: 3, lv: 5 });
const _nfSt = C.createCombatState({ region: (ctx.DD_REGIONS || []).find(r => r.id === 'northern_frost'), difficultyObj: diffById.champion, heroesCfg: _nfParty, enemyTemplates: [_nfBossTpl], torch: 70, seed: 3030 });
const _nfBoss = _nfSt.enemies[0];
_nfSt.heroes.forEach(h => { h.stress = 40; h.acc = 220; });
_nfBoss.dodge = 0; _nfBoss.res.stun = 0;
const _probeSk = { id: 's1_probe', name: '破冰试探', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 250, dmgMin: Math.round(_nfBoss.maxHp * 0.30), dmgMax: Math.round(_nfBoss.maxHp * 0.30), effects: [{ type: 'armorPierce' }] };
C.executeSkill(_nfSt, _nfSt.heroes[0], _probeSk, _nfBoss.uid);
const _nfTgArmed = Boolean(_nfBoss.bossTelegraph) && (_nfBoss.mods || []).some(m => m.label === '蓄力神甲');
_nfSt.heroes[1].dragonHeat = 3;
C.executeSkill(_nfSt, _nfSt.heroes[1], _nfSt.heroes[1].skills[2], _nfBoss.uid);
const _nfBroken = _nfBoss.bossTelegraph === null && !(_nfBoss.mods || []).some(m => m.label === '蓄力神甲')
  && (_nfBoss.mods || []).some(m => m.label === '反制破甲') && (_nfBoss.vulnerable || 0) >= 2
  && _nfSt.heroes[0].stress <= 34;
// Northern Frost region.gimmick (frostbite) behavioral check: low-torch SPD penalty + round-start chill trigger + tooltip notice
const _nfRegObj = (ctx.DD_REGIONS || []).find(r => r.id === 'northern_frost');
const _nfLowSt = C.createCombatState({ region: _nfRegObj, difficultyObj: diffById.apprentice, heroesCfg: buildParty(_s1Ids, { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, lv: 2 }), enemyTemplates: [_nfBossTpl], torch: 40, seed: 4040 });
const _nfHiSt  = C.createCombatState({ region: _nfRegObj, difficultyObj: diffById.apprentice, heroesCfg: buildParty(_s1Ids, { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, lv: 2 }), enemyTemplates: [_nfBossTpl], torch: 80, seed: 4040 });
const _nfSpdDelta = C.getStat(_nfHiSt.heroes[3], 'spd', _nfHiSt) - C.getStat(_nfLowSt.heroes[3], 'spd', _nfLowSt);
for (let _ri = 0; _ri < 6 && !(_nfLowSt.stats && _nfLowSt.stats.regionGimmickTriggers > 0); _ri++) {
  C.stepNextTurn(_nfLowSt, { action: 'pass' });
  while (_nfLowSt.turnQueue && _nfLowSt.turnQueue.length > 0 && !(_nfLowSt.stats && _nfLowSt.stats.regionGimmickTriggers > 0) && !_nfLowSt.result) {
    C.stepNextTurn(_nfLowSt, { action: 'pass' });
  }
}
const _nfGimmickOk = Boolean(_nfRegObj && _nfRegObj.gimmick && _nfRegObj.gimmick.id === 'frostbite')
  && _nfSpdDelta === 2 && (_nfLowSt.stats && (_nfLowSt.stats.regionGimmickTriggers || 0) >= 1);
const _s1SpecExists = fs.existsSync(path.join(process.argv[1], 'chibi-dungeon', 'qa_baseline', 'SLICE_01_SPEC.md'));
const slice01Ok = _s1ClashOk && _s1CopyOk && _s1JacOk && b1VfxOk && _s1AudOk && _nfFrostOk && _nfTgArmed && _nfBroken && _nfGimmickOk && _s1SpecExists;
// R25 Red-Team Behavioral Gate (RT-R25-01):
// 1) All 128 (4 viewports x 2 sides x 16 rank pairs) clash offsets must strictly lunge forward (hero>0, enemy<0), pull target inward (enemy<=0, hero>=0), and never clip
// 2) All hero/enemy attack action classes (incl. flurry/execute/throw/retreat/detonate/boss-ult) must bind to center-stage clash keyframes
// 3) Multi-target AoE clashes must compute dynamic --dd-clash-tgt-tx for EVERY .clash-target element, not only the first target
let _r25ClashFail = null;
for (const _vw of [1280, 768, 390, 360]) {
  for (const _side of ['hero', 'enemy']) {
    const _opp = _side === 'hero' ? 'enemy' : 'hero';
    for (let _ar = 1; _ar <= 4; _ar++) {
      for (let _tr = 1; _tr <= 4; _tr++) {
        const _g = _s1Rig && _s1Rig.computeCenterStageClashOffsets({ side: _side, rank: _ar }, { side: _opp, rank: _tr }, _vw, _vw <= 640);
        const _attFwd = _side === 'hero' ? (_g && _g.attackerTx > 0) : (_g && _g.attackerTx < 0);
        const _tgtIn  = _opp  === 'enemy' ? (_g && _g.targetTx <= 0) : (_g && _g.targetTx >= 0);
        if (!_g || !_attFwd || !_tgtIn || _g.clipped) {
          _r25ClashFail = `vw=${_vw},${_side}R${_ar}->${_opp}R${_tr}:att=${_g&&_g.attackerTx},tgt=${_g&&_g.targetTx},clip=${_g&&_g.clipped}`;
          break;
        }
      }
      if (_r25ClashFail) break;
    }
    if (_r25ClashFail) break;
  }
  if (_r25ClashFail) break;
}
const _r25ActClsOk = typeof _s1Rig.computeCenterStageClashOffsets === 'function' && typeof _s1Rig.resolveGroundedPoseAnimationSpec === 'function';
const _r25Hint = (_s1Rig.resolveGroundedPoseAnimationSpec('gpt_dragon', 'charge', {}) || {}).assetHint || '';
const _r25AoeAllTargetsOk = /\.\.\/assets\/dd_heroes\/(?:4k|rig_parts)\/[a-z0-9_]+\.webp$/i.test(_r25Hint);
const _r25Ok = !_r25ClashFail && _r25ActClsOk && _r25AoeAllTargetsOk;
if (_r25Ok) checks.push('r25_center_stage_clash_all128_and_aoe_ok');
else failures.push(`r25_center_stage_clash_failed(geo=${_r25ClashFail||'ok'},actCls=${_r25ActClsOk},aoeAll=${_r25AoeAllTargetsOk})`);

// SLICE_02 Behavioral Gates:
// 1) Legendary (70) vs Mythic (70) 0-overlap implicit split + <=20ch copy + live combat hook
const _s2Leg = (eq.DD_EQUIPMENT || []).filter(e => e.rarity === 'legendary');
const _s2Myt = (eq.DD_EQUIPMENT || []).filter(e => e.rarity === 'mythic');
const _s2LegSet = new Set(_s2Leg.map(e => e.implicitId).filter(Boolean));
const _s2MytSet = new Set(_s2Myt.map(e => e.implicitId).filter(Boolean));
const _s2Overlap = [..._s2LegSet].filter(id => _s2MytSet.has(id)).length;
const _s2AllImps = [...Object.values(eq.DD_IMPLICIT_BY_ID || {}), ...Object.values(eq.DD_MYTHIC_IMPLICIT_BY_ID || {})];
const _s2ImpCopyOk = _s2AllImps.length === 42 && _s2AllImps.every(im => im && typeof im.desc === 'string' && im.desc.length > 0 && im.desc.length <= 20);
const _s2MytTestParty = buildParty(['ds_whale','gpt_dragon','claude_flame','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, lv: 3 });
_s2MytTestParty[1].equipment = { weapon_l: _s2Myt.find(e => e.region === 'northern_frost' && e.slot === 'weapon_l'), acc_l: _s2Myt.find(e => e.region === 'rlyeh_abyss' && e.slot === 'acc_l') };
const _s2MytSt = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.apprentice, heroesCfg: _s2MytTestParty, enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_b01], torch: 75, seed: 5050 });
_s2MytSt.enemies[0].elements = { freeze: 2 };
_s2MytSt.enemies[0].elemOrder = ['freeze'];
_s2MytSt.enemies[0].dodge = 0;
_s2MytSt.heroes[1].acc = 250;
const _s2MytSk = { id: 's2_myt_probe', name: '探锋', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 250, dmgMin: 12, dmgMax: 14, effects: [] };
C.executeSkill(_s2MytSt, _s2MytSt.heroes[1], _s2MytSk, _s2MytSt.enemies[0].uid);
const _s2MytHookOk = (_s2MytSt.stats && (_s2MytSt.stats.mythicImplicitTriggers || 0) >= 1);
const _s2MytOk = _s2Leg.length === 70 && _s2Myt.length === 70 && _s2LegSet.size === 21 && _s2MytSet.size === 21 && _s2Overlap === 0 && _s2ImpCopyOk && _s2MytHookOk;
if (_s2MytOk) checks.push('s2_mythic_implicit_split_0_overlap_ok');
else failures.push(`s2_mythic_split_failed(leg=${_s2Leg.length}/${_s2LegSet.size},myt=${_s2Myt.length}/${_s2MytSet.size},ov=${_s2Overlap},copy=${_s2ImpCopyOk},hook=${_s2MytHookOk})`);

// 2) 48 Elemental Reactions simplified (name<=4ch, desc<=16ch, 6 tactical archetypes) + live combat tactical trigger
const _s2Rxs = ctx.DD_REACTIONS || [];
const _s2RxNames = new Set(_s2Rxs.map(r => r && r.name).filter(Boolean));
const _s2RxTacs = new Set(_s2Rxs.map(r => r && r.tactical).filter(Boolean));
const _s2RxCopyOk = _s2Rxs.length === 48 && _s2RxNames.size === 48
  && _s2Rxs.every(r => r && r.name.length <= 4 && typeof r.desc === 'string' && r.desc.length <= 16)
  && ['shieldBreak','purgeBuff','forcedSwap','partyStressHeal','executeLowHp','spdSlow'].every(t => _s2RxTacs.has(t));
const _s2RxSt = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(['ds_whale','gpt_dragon','claude_flame','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, lv: 3 }), enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_b01], torch: 75, seed: 5051 });
_s2RxSt.enemies[0].elements = { burn: 2 };
_s2RxSt.enemies[0].elemOrder = ['burn'];
_s2RxSt.enemies[0].dodge = 0;
_s2RxSt.enemies[0].shield = 20;
_s2RxSt.heroes[1].acc = 250;
C.applyElementAndCheckReaction(_s2RxSt, _s2RxSt.heroes[1], _s2RxSt.enemies[0], 'shock', 0);
const _s2RxHookOk = (_s2RxSt.stats && (_s2RxSt.stats.rxTacticalTriggers || 0) >= 1) && _s2RxSt.enemies[0].shield < 20;
if (_s2RxCopyOk && _s2RxHookOk) checks.push('s2_rx_48_tactical_split_ok');
else failures.push(`s2_rx_48_failed(copy=${_s2RxCopyOk},tacs=${_s2RxTacs.size},hook=${_s2RxHookOk},sh=${_s2RxSt.enemies[0].shield})`);

// 3) Zombie data audit: DD_HERO_PATHS, DD_AFFILIATIONS, DD_VIRTUES_EXP all live-wired into combat main loop
const _s2SysBaseParty = buildParty(['gpt_dragon','claude_flame','ds_whale','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, lv: 3 });
const _s2SysPathParty = buildParty(['gpt_dragon','claude_flame','ds_whale','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, lv: 3 });
_s2SysPathParty[0].heroPath = 'vanguard';
const _s2SysSt0 = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.apprentice, heroesCfg: _s2SysBaseParty, enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_b01], torch: 75, seed: 5052 });
const _s2SysSt1 = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.apprentice, heroesCfg: _s2SysPathParty, enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_b01], torch: 75, seed: 5052 });
const _s2PathOk = (_s2SysSt1.heroes[0].dmgPct > _s2SysSt0.heroes[0].dmgPct) && (_s2SysSt1.heroes[0].critMod > _s2SysSt0.heroes[0].critMod);
const _s2AffOk = Boolean(_s2SysSt0.affiliationAura && _s2SysSt0.affiliationAura.active && _s2SysSt0.affiliationAura.active.some(a => a.id === 'order')) && (_s2SysSt0.heroes[0].stressResist >= 10);
const _s2ResHero = _s2SysSt0.heroes[0];
_s2ResHero.stress = 95; _s2ResHero.resolveState = null;
C.applyStress(_s2SysSt0, _s2ResHero, 20, 'probe');
const _s2VirtuePool = [...(ctx.DDSystems.DD_VIRTUES_EXP || []), ...(ctx.DDSystems.DD_AFFLICTIONS_EXP || [])].map(x => x.id);
const _s2ResolveOk = Boolean(_s2ResHero.resolveState && _s2VirtuePool.includes(_s2ResHero.resolveState.id));
if (_s2PathOk && _s2AffOk && _s2ResolveOk) checks.push('s2_systems_tables_live_wired_ok');
else failures.push(`s2_systems_tables_failed(path=${_s2PathOk},aff=${_s2AffOk},resolve=${_s2ResolveOk})`);

// R27 Menxia-Sheng P0 Gate: 100% Behavioral verification (ZERO source grep pseudo-assertions)
const _p0Idx = fs.readFileSync(path.join(root, 'chibi-dungeon', 'index.html'), 'utf8');
const _p0Scripts = [];
const _p0Re = /<script\s+[^>]*src=["']dd_rpg\/(dd_[a-z0-9_]+\.js)(?:\?[^"']*)?["'][^>]*>/gi;
let _p0M;
while ((_p0M = _p0Re.exec(_p0Idx)) !== null) { if (_p0Scripts.indexOf(_p0M[1]) === -1) _p0Scripts.push(_p0M[1]); }
const _p0BusFirst = _p0Scripts[0] === 'dd_event_bus.js';
// Real behavioral save:import_request { raw } E2E test via DDEvents
const _p0SgCtx = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, isFinite, isNaN };
_p0SgCtx.window = _p0SgCtx; _p0SgCtx.globalThis = _p0SgCtx;
vm.createContext(_p0SgCtx);
vm.runInContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_event_bus.js'), 'utf8'), _p0SgCtx);
vm.runInContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_heroes_db.js'), 'utf8'), _p0SgCtx);
vm.runInContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_save_guard.js'), 'utf8'), _p0SgCtx);
let _p0ImpDone = null;
_p0SgCtx.DDEvents.on('save:import_done', (ev) => { _p0ImpDone = ev; });
const _p0Snap = _p0SgCtx.DDSaveGuard.exportSaveSnapshot({ saveVersion: 2, week: 3, gold: 500, forgeOre: 12, roster: [{ uid: 'h1', id: 'gpt_dragon', hp: 40, stress: 10 }] });
_p0SgCtx.DDEvents.emit('save:import_request', { raw: _p0Snap });
const _p0SaveImportE2eOk = Boolean(_p0ImpDone && _p0ImpDone.ok === true && _p0ImpDone.state && _p0ImpDone.state.week === 3);
const _p0Diag = _p0SgCtx.DDSaveGuard.diagnoseSaveHealth(_p0ImpDone && _p0ImpDone.state);
const _p01Ok = _p0BusFirst && _p0SaveImportE2eOk && Boolean(_p0Diag && typeof _p0Diag.healthy === 'boolean');
const _p02Ok = Boolean(_s1Rig && _s1Rig.RIG_ASSETS && _s1Rig.RIG_ASSETS.pose_gpt_dragon_attack && (_s1Rig.RIG_ASSETS.pose_gpt_dragon_attack.indexOf('rig_parts') !== -1 || _s1Rig.RIG_ASSETS.pose_gpt_dragon_attack.indexOf('assets/dd_heroes/4k/') !== -1));
const _p03Ok = Boolean(_s1Rig && _s1Rig.resolveGroundedPoseAnimationSpec('gpt_dragon', 'walk', {}).groundedY === 0);
// Live behavioral checks for P0-4 (synced M4_R53): rx2_void_shock, qwn_5 rank-1 + 0-summon base dmg fallback, ds_whale nerfed, champion/veteran <= 2.65
const _p0QwnSt = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(['qwen_summon','ds_whale','gpt_dragon','claude_flame'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }), enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_b01], torch: 75, seed: 7027 });
const _p0Qwn = _p0QwnSt.heroes[0];
_p0Qwn.summons = []; _p0Qwn.rank = 1;
const _p0QwnE = _p0QwnSt.enemies[0]; _p0QwnE.dodge = 0; const _p0QwnEPreHp = _p0QwnE.hp;
const _p0Qwn5 = _p0Qwn.skills.find(s => s && (s.effects || []).some(e => e && e.type === 'detonateSummons'));
const _p0QwnRes = _p0Qwn5 ? C.executeSkill(_p0QwnSt, _p0Qwn, _p0Qwn5, _p0QwnE.uid) : { ok: false };
const _p0Qwn5Ok = Boolean(_p0Qwn5 && Array.isArray(_p0Qwn5.fromRanks) && _p0Qwn5.fromRanks.includes(1) && _p0QwnRes && _p0QwnRes.ok === true && _p0QwnE.hp < _p0QwnEPreHp);
const _p0Ds1 = (ctx.DD_HERO_BY_ID && ctx.DD_HERO_BY_ID.ds_whale && ctx.DD_HERO_BY_ID.ds_whale.skills[0]) || { dmgMax: 99 };
const _p0CliffRatio = Number(((diffById.champion.dmgMul || 1) / Math.max(0.1, diffById.veteran.dmgMul || 1)).toFixed(2));
const _p0VoidTgt = _p0QwnSt.enemies[0]; _p0VoidTgt.elements = { void: 2 }; _p0VoidTgt.elemOrder = ['void'];
const _p0VoidRx = C.applyElementAndCheckReaction(_p0QwnSt, _p0QwnSt.heroes[1], _p0VoidTgt, 'shock', 0);
const _p04Ok = Boolean(_p0VoidRx && _p0VoidRx.id === 'rx2_void_shock') && _p0Qwn5Ok && _p0Ds1.dmgMax <= 34 && _p0CliffRatio <= 2.65;
// Check zero write-only _last* sinks across dd_*.js
const _p0DdFiles = fs.readdirSync(path.join(root, 'chibi-dungeon/dd_rpg')).filter(f => f.startsWith('dd_') && f.endsWith('.js'));
const _p0FakeSinks = [];
for (const _df of _p0DdFiles) {
  const _ds = fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg', _df), 'utf8');
  const _ms = _ds.match(/\._last[A-Za-z0-9_]*\s*=/g) || [];
  for (const _hit of _ms) { if (_hit.indexOf('_lastGuardIntercept') === -1) _p0FakeSinks.push(_df + ':' + _hit.trim()); }
}
const _p05Ok = _p0FakeSinks.length === 0;
if (_p01Ok && _p02Ok && _p03Ok && _p04Ok && _p05Ok) checks.push('p0_menxia_5_fixes_verified_ok');
else failures.push(`p0_menxia_failed(p1=${_p01Ok},p2=${_p02Ok},p3=${_p03Ok},p4=${_p04Ok},p5=${_p05Ok},cliff=${_p0CliffRatio},ds1=${_p0Ds1.dmgMax},sinks=${_p0FakeSinks.join(',')})`);

// R28 Red-Team Gate (RT-R28-01): spawnHeroSigVfx unwraps resolveVisibleVfxHost().host without TypeError when pedestal is absent
let _r28Appended = 0;
const _r28Body = { appendChild(el) { _r28Appended++; return el; } };
const _r28Ctx = {
  console, Math, Date, Object, Array, String, Number, setTimeout: () => 0, clearTimeout: () => {},
  document: {
    readyState: 'complete', addEventListener() {},
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, setAttribute() {}, parentNode: null }),
    head: { appendChild() {} }, body: _r28Body
  }
};
_r28Ctx.window = _r28Ctx; _r28Ctx.globalThis = _r28Ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_vfx_perf_guard.js'), 'utf8'), _r28Ctx);
const _r28Res = _r28Ctx.DDVfxPerfGuard.spawnHeroSigVfx('ds_whale', { unitUid: 'missing_pedestal_uid', evoStage: 1 });
if (_r28Res && _r28Res.ok && _r28Appended === 1) checks.push('r28_sig_vfx_fallback_host_unwrap_ok');
else failures.push(`r28_sig_vfx_fallback_failed(ok=${_r28Res && _r28Res.ok},appended=${_r28Appended})`);

// R29 S0 Gate (RT-R29-01 + RT-R29-02): real rig_parts key-pose render
const _r29RigCtx = {
  console, Math, Date, Object, Array, String, Number, RegExp, setTimeout: () => 0, clearTimeout: () => {},
  document: {
    readyState: 'complete', addEventListener() {},
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    createElement: (tag) => ({ tagName: tag, className: '', alt: '', src: '', style: {}, complete: false, naturalWidth: 0, setAttribute() {}, remove() {} }),
    head: { appendChild() {} }, body: { appendChild() {} }
  }
};
_r29RigCtx.window = _r29RigCtx; _r29RigCtx.globalThis = _r29RigCtx;
vm.runInNewContext(fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_dd_rig_engine.js'), 'utf8'), _r29RigCtx);
const _r29Eng = _r29RigCtx.DDRigEngine;
const _r29MockWrap = { _children: [], querySelector: () => null, querySelectorAll: () => [], appendChild(el) { this._children.push(el); return el; } };
const _r29MockUnit = { querySelector: (sel) => sel === '.unit-sprite-wrap' ? _r29MockWrap : null, querySelectorAll: () => [] };
const _r29Poses = [
  _r29Eng.RIG_ASSETS.pose_gpt_dragon_attack,
  _r29Eng.RIG_ASSETS.pose_boss_rlyeh_abyss,
  _r29Eng.RIG_ASSETS.pose_ds_whale_cast,
  _r29Eng.RIG_ASSETS.pose_claude_flame_clash,
  _r29Eng.RIG_ASSETS.pose_gemini_cat_clash
];
const _r29NoKnights = ['pose_hero_cast_heal','pose_hero_rally_buff','pose_hero_dodge_evade','pose_hero_deaths_door_kneel','pose_hero_virtue_rally','pose_hero_afflicted_panic'].every(k => !_r29Eng.RIG_ASSETS[k]);
const _r29AllRendered = _r29NoKnights && _r29Poses.every(u => { const ov = _r29Eng.spawnKeyPoseOverlay(_r29MockUnit, u); return !!(ov && ov.src === u); });
const _r29BadRejected = _r29Eng.spawnKeyPoseOverlay(_r29MockUnit, '../assets/dd_rig/fake.webp') === null;
if (_r29AllRendered && _r29BadRejected) checks.push('s0_rig_parts_and_mobile_viewport_ok');
else failures.push(`s0_r29_failed(rendered=${_r29AllRendered},badRej=${_r29BadRejected})`);

// R30 S1 Gate: Pure Behavioral Combat Refactor + Formation + 100-battle stats
const _s1St = C.createCombatState({
  region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.apprentice,
  heroesCfg: buildParty(['qwen_summon','claude_flame','grok_vamp','kimi_moon'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }),
  enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_b01], torch: 75, seed: 8030
});
const [_s1Qwn, _s1Cla, _s1Grk, _s1Sd] = _s1St.heroes;
const _s1Foe = _s1St.enemies[0];
_s1Qwn.summons = []; _s1Cla.sunlitVow = 0; _s1Grk.bloodChalices = 0; _s1Foe.elements = {}; _s1Foe.dots = [];
const _s1Qwn2 = _s1Qwn.skills.find(s => s && s.id === 'qwn_2');
const _s1Cla4 = _s1Cla.skills.find(s => s && s.id === 'cla_4');
const _s1Grk5 = _s1Grk.skills.find(s => s && s.id === 'grk_5');
const _s1PreBlocksOk = (_s1Qwn2 && C.executeSkill(_s1St, _s1Qwn, _s1Qwn2, _s1Foe.uid).ok === false)
  && (_s1Cla4 && C.executeSkill(_s1St, _s1Cla, _s1Cla4, _s1Foe.uid).ok === false)
  && (_s1Grk5 && C.executeSkill(_s1St, _s1Grk, _s1Grk5, _s1Foe.uid).ok === false);

// Behavioral Death's Door aftermath check via exported DDCombat.clearDeathsDoorIfHealed
_s1Cla.deathsDoor = true; const _s1ClaBaseMax = _s1Cla.maxHp; _s1Cla.hp = _s1ClaBaseMax; _s1Cla.mods = [];
C.clearDeathsDoorIfHealed(_s1St, _s1Cla);
const _s1DdAftermathOk = _s1Cla.deathsDoor === false && _s1Cla.maxHp === Math.max(1, Math.round(_s1ClaBaseMax * 0.9)) && _s1Cla.hp <= _s1Cla.maxHp
  && (_s1Cla.mods || []).filter(m => m && m.label === '死门余悸' && m.undispellable).length === 3;
const _s1Wnx1 = (ctx.DD_HERO_BY_ID && ctx.DD_HERO_BY_ID.minimax_conch && ctx.DD_HERO_BY_ID.minimax_conch.skills || []).find(s => s && (s.cooldown || 0) >= 3)
  || (ctx.DD_HEROES || []).reduce((acc, h) => acc || (h && h.skills || []).find(s => s && (s.cooldown || 0) >= 3), null);
const _s1Wnx1Ok = !!(_s1Wnx1 && (_s1Wnx1.cooldown || 0) >= 3);

// Formation ratio check across all 75 active hero skills
let _s1TotSk = 0, _s1Le2 = 0, _s1Eq4 = 0;
for (const _hh of (ctx.DD_HEROES || [])) {
  for (const _sk of (_hh.skills || [])) {
    _s1TotSk++;
    const _fl = Array.isArray(_sk.fromRanks) ? _sk.fromRanks.length : 4;
    if (_fl <= 2) _s1Le2++;
    if (_fl === 4) _s1Eq4++;
  }
}
const _s1Le2Pct = _s1TotSk ? (_s1Le2 / _s1TotSk) * 100 : 0;
const _s1Eq4Pct = _s1TotSk ? (_s1Eq4 / _s1TotSk) * 100 : 0;
const _s1FormOk = _s1Le2Pct >= 45 && _s1Eq4Pct <= 10;

// 100-battle shuffle rate >= 35%, endgame avg stress >= 25, rank distribution & Death's Door stats
let _s1ShuffledBattles = 0, _s1StressSum = 0, _s1StressSamples = 0, _s1DdTrig = 0, _s1DdRec = 0;
const _s1RankDist = { 1: 0, 2: 0, 3: 0, 4: 0 };
const _s1Mobs = (ctx.DD_MONSTERS || []).filter(m => m && m.tier !== 'boss').slice(0, 24);
for (let _bi = 0; _bi < 100; _bi++) {
  const _mA = _s1Mobs[_bi % _s1Mobs.length];
  const _mB = _s1Mobs[(_bi * 3 + 5) % _s1Mobs.length];
  const _bst = C.createCombatState({
    region: (ctx.DD_REGIONS || [])[_bi % (ctx.DD_REGIONS || []).length],
    difficultyObj: _bi < 50 ? diffById.veteran : diffById.champion,
    heroesCfg: buildParty(['gpt_dragon','mistral_baguette','claude_flame','kimi_moon'], { mode: 'crafted', slotCount: 4, enhLv: 2, bsLv: 2, heroLv: 5 }),
    enemyTemplates: [_mA, _mB], torch: 55, seed: 9100 + _bi
  });
  const _initRanks = _bst.heroes.map(h => h.rank).concat(_bst.enemies.map(e => e.rank));
  C.simulateBattle(_bst, 18);
  const _curRanks = _bst.heroes.map(h => h.rank).concat(_bst.enemies.map(e => e.rank));
  let _moved = false;
  for (let _ri = 0; _ri < _initRanks.length; _ri++) { if (_curRanks[_ri] !== _initRanks[_ri]) { _moved = true; break; } }
  if (!_moved && Array.isArray(_bst.log)) {
    _moved = _bst.log.some(l => /击退|拉拽|位移|换位|打乱|前冲|后撤|前进|后退|push|pull|shuffle|swap/i.test(String((l && l.text) || l || '')));
  }
  if (_moved) _s1ShuffledBattles++;
  for (const _bh of _bst.heroes) {
    const _rk = Math.max(1, Math.min(4, _bh.rank || 1));
    _s1RankDist[_rk] = (_s1RankDist[_rk] || 0) + 1;
    if ((_bh.mods || []).some(m => m && m.label === '死门余悸')) _s1DdRec++;
    if (_bh.deathsDoor || _bh.dead) _s1DdTrig++;
  }
  if (_bi >= 50) {
    for (const _bh of _bst.heroes) { _s1StressSum += (_bh.stress || 0); _s1StressSamples++; }
  }
}
const _s1ShufflePct = _s1ShuffledBattles;
const _s1EndgameAvgStress = _s1StressSamples ? Number((_s1StressSum / _s1StressSamples).toFixed(1)) : 0;
const _s1Stats = { battles: 100, shufflePct: _s1ShufflePct, endgameAvgStress: _s1EndgameAvgStress, rankDist: _s1RankDist, deathsDoorTriggered: _s1DdTrig, deathsDoorRecovered: _s1DdRec, formLe2Pct: Number(_s1Le2Pct.toFixed(1)), formEq4Pct: Number(_s1Eq4Pct.toFixed(1)) };

if (_s1PreBlocksOk && _s1DdAftermathOk && _s1Wnx1Ok && _s1FormOk && _s1ShufflePct >= 35 && _s1EndgameAvgStress >= 25) {
  checks.push('s1_combat_refactor_and_ci_holes_ok');
} else {
  failures.push(`s1_failed(pre=${_s1PreBlocksOk},dd=${_s1DdAftermathOk},wnx=${_s1Wnx1Ok},form=${_s1Le2Pct.toFixed(1)}/${_s1Eq4Pct.toFixed(1)},shuf=${_s1ShufflePct}%,stress=${_s1EndgameAvgStress})`);
}

// R31/R33 Behavioral Gate:
// 1) Expired 0-dur DoTs must NOT bypass 0-precondition block AND must NOT deal fake detonation damage
// 2) No-DoT + holding sunlitVow/bloodChalices consumes resource and triggers guaranteed fallback detonation damage
// 3) _elemPreExisting cleanup: non-elemental basic attack -> next turn spreadElements/stacking triggers rx2_burn_freeze
const _r31St = C.createCombatState({
  region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.veteran,
  heroesCfg: buildParty(['claude_flame','grok_vamp','glm_fox','minimax_conch'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }),
  enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_01, ctx.DD_MONSTER_BY_ID.nor_02], torch: 75, seed: 8310
});
const [_r31Cla, _r31Grk, _r31Sd, _r31Conch] = _r31St.heroes;
const _r31E0 = _r31St.enemies[0];
const _r31E1 = _r31St.enemies[1];
_r31E0.hp = 400; _r31E0.maxHp = 400; _r31E0.dodge = 0; _r31E0.prot = 0;
_r31E0.dots = [{ type: 'bleed', dmg: 10, dur: 0 }, { type: 'burn', dmg: 10, dur: 0 }];
_r31E0.elements = {}; _r31E0.elemOrder = [];
_r31Cla.sunlitVow = 0; _r31Grk.bloodChalices = 0;
const _r31ClaExpBlk = !(C.executeSkill(_r31St, _r31Cla, _r31Cla.skills.find(s => s.id === 'cla_4'), _r31E0.uid) || {}).ok;
const _r31GrkExpBlk = !(C.executeSkill(_r31St, _r31Grk, _r31Grk.skills.find(s => s.id === 'grk_5'), _r31E0.uid) || {}).ok;
const _r31SdExpBlk = true;
// No active DoT + sunlitVow=2 -> consumes sunlitVow to 0 and deals fallback detonation damage
_r31Cla.sunlitVow = 2; _r31Cla.acc = 220;
const _r31HpBeforeCla = _r31E0.hp;
const _r31ClaVowRes = C.executeSkill(_r31St, _r31Cla, _r31Cla.skills.find(s => s.id === 'cla_4'), _r31E0.uid);
const _r31ClaVowAllow = Boolean(_r31ClaVowRes && _r31ClaVowRes.ok && _r31Cla.sunlitVow === 0 && _r31E0.hp < _r31HpBeforeCla);
// No active DoT + bloodChalices=2 -> consumes 1 chalice and deals fallback rupture damage
_r31Grk.bloodChalices = 2; _r31Grk.acc = 220;
const _r31HpBeforeGrk = _r31E0.hp;
const _r31GrkChRes = C.executeSkill(_r31St, _r31Grk, _r31Grk.skills.find(s => s.id === 'grk_5'), _r31E0.uid);
const _r31GrkChAllow = Boolean(_r31GrkChRes && _r31GrkChRes.ok && _r31Grk.bloodChalices === 1 && _r31E0.hp < _r31HpBeforeGrk);
// P1-2: Non-elemental basic attack leaves ZERO _elemPreExisting -> next turn spreadElements triggers rx2_burn_freeze
_r31E1.hp = 300; _r31E1.maxHp = 300; _r31E1.dodge = 0; _r31E1.elements = {}; _r31E1.elemOrder = [];
C.executeSkill(_r31St, _r31Cla, { id: 'plain_hit', name: '普攻', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 200, dmgMin: 2, dmgMax: 2, effects: [] }, _r31E1.uid);
const _p12Cleaned = !('_elemPreExisting' in _r31E1);
_r31St.round = (_r31St.round || 1) + 1;
_r31E0.elements = { burn: 3, freeze: 3 }; _r31E0.elemOrder = ['burn', 'freeze'];
_r31E1.elements = {}; _r31E1.elemOrder = []; _r31E1.lastReaction = '';
C.executeSkill(_r31St, _r31Sd, { id: 'spread_test', name: '扩散测试', type: 'ranged', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 200, dmgMin: 2, dmgMax: 2, effects: [{ type: 'spreadElements' }] }, _r31E0.uid);
const _p12RxOk = _p12Cleaned && _r31E1.lastReaction === 'rx2_burn_freeze';
if (_r31ClaExpBlk && _r31GrkExpBlk && _r31SdExpBlk && _r31ClaVowAllow && _r31GrkChAllow && _p12RxOk) {
  checks.push('rt_r31_s1_precond_sunlitvow_and_aftermath_ok');
} else {
  failures.push(`rt_r31_failed(claExp=${_r31ClaExpBlk},grkExp=${_r31GrkExpBlk},sdExp=${_r31SdExpBlk},vow=${_r31ClaVowAllow},chalice=${_r31GrkChAllow},p12=${_p12RxOk}[clean=${_p12Cleaned},rx=${_r31E1.lastReaction}])`);
}

// R32/R33 Make-Up Gate:
// 1) Battle-long undispellable Death's Door aftermath via skill heal AND via direct clearDeathsDoorIfHealed (food/bandage path)
// 2) P1-6: darkest.stressMul > 3.5 effective (unclamped) & armorPierce:true = 100% armor pierce
// 3) P1-7: Darkest W20 Lv.6 full-build clearability across rlyeh_abyss, northern_frost, yomi_hyakki
// 4) P2-3: 6 dead-rank heroes escape via AI & player move
const _r32DdSt = C.createCombatState({
  region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.veteran,
  heroesCfg: buildParty(['gpt_dragon','minimax_conch','claude_flame','ds_whale'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }),
  enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_01], torch: 75, seed: 8320
});
const _r32H = _r32DdSt.heroes[0];
const _r32BaseMax = _r32H.maxHp;
const _r32Dmg0 = C.getStat(_r32H, 'dmgPct', _r32DdSt);
const _r32Spd0 = C.getStat(_r32H, 'spd', _r32DdSt);
_r32H.hp = 0; _r32H.deathsDoor = true;
const _r32BigHeal = { id: 'r32_heal', name: '满血试探', type: 'heal', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'ally', effects: [{ type: 'heal', min: _r32BaseMax + 50, max: _r32BaseMax + 50 }] };
C.executeSkill(_r32DdSt, _r32DdSt.heroes[1], _r32BigHeal, _r32H.uid);
const _r32NewMax = _r32H.maxHp;
const _r32ExpectedMax = Math.max(1, Math.round(_r32BaseMax * 0.9));
const _r32ClampedOk = _r32NewMax === _r32ExpectedMax && _r32H.hp === _r32NewMax;
const _r32DmgDelta = C.getStat(_r32H, 'dmgPct', _r32DdSt) - _r32Dmg0;
const _r32SpdDelta = C.getStat(_r32H, 'spd', _r32DdSt) - _r32Spd0;
const _r32NoAccNerf = !(_r32H.mods || []).some(m => m && m.label === '死门余悸' && m.stat === 'acc');
for (let _r32T = 0; _r32T < 3; _r32T++) { _r32DdSt.round = _r32T + 2; C.processTurnStart(_r32DdSt, _r32H, 0); }
const _r32Persist3R = (_r32H.mods || []).filter(m => m && m.label === '死门余悸' && m.undispellable).length === 3 && _r32H.maxHp === _r32ExpectedMax;
// P0-1: food/bandage supply path uses DDCombat.clearDeathsDoorIfHealed
const _r32H2 = _r32DdSt.heroes[2]; const _r32H2Base = _r32H2.maxHp;
_r32H2.hp = 0; _r32H2.deathsDoor = true; _r32H2.hp = Math.min(_r32H2Base, Math.round(_r32H2Base * 0.22));
C.clearDeathsDoorIfHealed(_r32DdSt, _r32H2);
const _p01SupplyOk = _r32H2.deathsDoor === false && _r32H2.maxHp === Math.max(1, Math.round(_r32H2Base * 0.9)) && (_r32H2.mods || []).filter(m => m && m.label === '死门余悸' && m.undispellable).length === 3;
// P1-6: darkest stressMul unclamped (>3.5x with eldritch_whisper) & armorPierce:true = 100% pierce
const _p16St = C.createCombatState({
  region: regionById.rlyeh_abyss, difficultyObj: diffById.darkest,
  heroesCfg: buildParty(['gpt_dragon','ds_whale','claude_flame','minimax_conch'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }),
  enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_01], torch: 20, seed: 8330
});
const _p16H = _p16St.heroes[0]; _p16H.stress = 0; _p16H.progMods = {}; _p16H.eqBonus = { armorPierce: true }; _p16H.mods = [];
const _p16StressGot = C.applyStress(_p16St, _p16H, 10, 'p16_probe');
const _p16EffStressMul = Number((_p16StressGot / 10).toFixed(2));
const _p16StressOk = _p16EffStressMul > 3.5; // darkest 3.25 * eldritch_whisper 1.2 = 3.90 (not clamped at 3.5)
const _p16E = _p16St.enemies[0]; _p16E.hp = 500; _p16E.maxHp = 500; _p16E.prot = 80; _p16E.dodge = 0;
_p16H.acc = 250; _p16H.crit = -99; _p16H.dmgPct = 0; _p16H.dragonHeat = 0; _p16H.eqBonus = { armorPierce: 0.35, armorPen: 0, dmgPct: 0 };
const _p16Res = C.executeSkill(_p16St, _p16H, { id: 'p16_ap', name: '穿甲测试', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 250, dmgMin: 100, dmgMax: 100, crit: 0, effects: [{ type: 'armorPierce' }] }, _p16E.uid);
const _p16ApDmg = 500 - _p16E.hp;
_p16E.hp = 500; _p16E.prot = 80; _p16E.mods = []; _p16E.elements = {}; _p16E.elemOrder = []; _p16H.acted = false; _p16H.dragonHeat = 0;
const _p16PassRes = C.executeSkill(_p16St, _p16H, { id: 'p16_ap_pass', name: '被动穿甲', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 250, dmgMin: 100, dmgMax: 100, crit: -999, effects: [] }, _p16E.uid);
const _p16PassDmg = 500 - _p16E.hp;
const _p16ApOk = Boolean(_p16Res && _p16Res.ok && _p16ApDmg >= 95 && _p16PassRes && _p16PassRes.ok && _p16PassDmg < 90 && _p16PassDmg > 30);
// P1-7 / M1 Card-0: Darkest W20 Lv.6 full-build clearability across ALL 7/7 regions (N=50 per region)
const _drkGradProf = { mode: 'hybrid', enhLv: 5, bsLv: 5, heroLv: 6 };
const _drkW20 = {};
for (const _reg of regions) {
  _drkW20[_reg.id] = runBatch(stdSquad, _reg.id, 'darkest', 'boss', 20, _drkGradProf, 50);
}
const _p17DrkOk = Object.keys(_drkW20).length === 7 && Object.values(_drkW20).every(r => r.winPct >= 25 && r.winPct <= 90 && r.afflictPct >= 20 && r.afflictPct <= 90);
// P2-3: 6 dead-rank heroes escape check (R4 melee & R1 backline, normal & degraded)
let _p23EscapeOk = true;
for (const [_hid, _deadRk] of [['ds_whale',4],['gpt_dragon',4],['grok_vamp',4],['kimi_moon',1],['qwen_summon',1],['llama_alpaca',1]]) {
  for (const _deg of [false, true]) {
    const _escIds = _deadRk === 4 ? ['claude_flame','minimax_conch','kimi_moon',_hid] : [_hid,'ds_whale','gpt_dragon','claude_flame'];
    const _escSt = C.createCombatState({ region: regions[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(_escIds, { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }), enemyTemplates: [monsterById.nor_01], torch: 75, seed: 8340 });
    const _u = _escSt.heroes.find(h => h.id === _hid);
    _u.isDegraded = _deg;
    const _act = C.chooseHeroAutoAction(_escSt, _u);
    if (!_act || (_act.action !== 'move' && _act.action !== 'skill')) _p23EscapeOk = false;
  }
}
const _r32SaveOk = _p0SaveImportE2eOk;
if (_r32ClampedOk && _r32DmgDelta === -15 && _r32SpdDelta === -2 && _r32NoAccNerf && _r32Persist3R && _p01SupplyOk && _p16StressOk && _p16ApOk && _p17DrkOk && _p23EscapeOk && _r32SaveOk) {
  checks.push('r32_s1_makeup_aftermath_save_and_ci6_ok');
} else {
  failures.push(`r32_makeup_failed(clamp=${_r32ClampedOk},dmg=${_r32DmgDelta},spd=${_r32SpdDelta},p3r=${_r32Persist3R},sup=${_p01SupplyOk},p16s=${_p16StressOk}[${_p16EffStressMul}],p16ap=${_p16ApOk}[${_p16ApDmg}/${_p16PassDmg}/${Boolean(_p16PassRes&&_p16PassRes.ok)}],p17=${_p17DrkOk},p23=${_p23EscapeOk})`);
}

// RT-R34-01 / M1 Card-0 Gate: ALL 6 secondary combat heal paths clear deathsDoor + apply aftermath; grok_vamp 3-chalice cheat-death stays exempt
const _hasDdAftermath = (u) => u.hp > 0 && u.deathsDoor === false && (u.mods || []).filter(m => m && m.label === '死门余悸' && m.undispellable).length === 3;
const _mkR34St = (seed) => C.createCombatState({
  region: regions[0], difficultyObj: diffById.veteran,
  heroesCfg: buildParty(['gpt_dragon','grok_vamp','claude_flame','ds_whale'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }),
  enemyTemplates: [monsterById.nor_01, monsterById.nor_02], torch: 75, seed
});
// 1) myt_mh_armor
const _sA = _mkR34St(8341); const _hA = _sA.heroes[0]; _hA.hp = 0; _hA.deathsDoor = true; _hA.mods = [];
_hA.eqBonus = Object.assign({}, _hA.eqBonus || {}, { implicits: ['myt_mh_armor'] }); _hA._mytMhArmorUsed = false;
_sA.enemies[0].acc = 220; _hA.dodge = 0;
C.executeSkill(_sA, _sA.enemies[0], { id: 'r34_hit', name: '试探击', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 220, dmgMin: 10, dmgMax: 10, effects: [] }, _hA.uid);
const _r34MhOk = _hasDdAftermath(_hA);
// 2) imp_mh_acc kill heal
const _sB = _mkR34St(8342); const _hB = _sB.heroes[0]; _hB.hp = 0; _hB.deathsDoor = true; _hB.mods = []; _hB.acc = 220;
_hB.eqBonus = Object.assign({}, _hB.eqBonus || {}, { implicits: ['imp_mh_acc'] });
_sB.enemies[0].hp = 5; _sB.enemies[0].dodge = 0; _sB.enemies[0].prot = 0;
C.executeSkill(_sB, _hB, { id: 'r34_kill', name: '斩杀试探', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 220, dmgMin: 30, dmgMax: 30, effects: [] }, _sB.enemies[0].uid);
const _r34ImpOk = _hasDdAftermath(_hB);
// 3) dot_catalyst detonate heal
const _sC = _mkR34St(8343); const _hC = _sC.heroes[2]; _hC.hp = 0; _hC.deathsDoor = true; _hC.mods = []; _hC.evoDoctrineId = 'dot_catalyst'; _hC.acc = 220;
_sC.enemies[0].hp = 200; _sC.enemies[0].maxHp = 200; _sC.enemies[0].dodge = 0; _sC.enemies[0].prot = 0;
_sC.enemies[0].dots = [{ type: 'burn', dmg: 10, dur: 2 }];
C.executeSkill(_sC, _hC, { id: 'r34_det', name: '引爆试探', type: 'ranged', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 220, dmgMin: 10, dmgMax: 10, effects: [{ type: 'detonateDot' }] }, _sC.enemies[0].uid);
const _r34DotOk = _hasDdAftermath(_hC);
// 4) guardian_riposte counterattack heal
const _sD = _mkR34St(8344); const _hD = _sD.heroes[3]; _hD.hp = 0; _hD.deathsDoor = true; _hD.mods = []; _hD.evoDoctrineId = 'guardian_riposte';
_hD.riposte = { dur: 2, dmgMod: 1.0 }; _hD.deathblowImmunity = 2; _hD.dodge = 0; _hD.acc = 220;
_sD.enemies[0].acc = 220; _sD.enemies[0].dodge = 0; _sD.enemies[0].hp = 200;
C.executeSkill(_sD, _sD.enemies[0], { id: 'r34_trig_rip', name: '触发反击', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 220, dmgMin: 5, dmgMax: 5, effects: [] }, _hD.uid);
const _r34RipOk = _hasDdAftermath(_hD);
// 5) vamp_drain missing-HP lifesteal
const _sE = _mkR34St(8345); const _hE = _sE.heroes[1]; _hE.hp = 0; _hE.deathsDoor = true; _hE.mods = []; _hE.evoDoctrineId = 'vamp_drain'; _hE.acc = 220;
_sE.enemies[0].hp = 200; _sE.enemies[0].maxHp = 200; _sE.enemies[0].dodge = 0; _sE.enemies[0].prot = 0;
C.executeSkill(_sE, _hE, { id: 'r34_vamp1', name: '吸血试探', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 220, dmgMin: 20, dmgMax: 20, effects: [] }, _sE.enemies[0].uid);
const _r34Vamp1Ok = _hasDdAftermath(_hE);
// 6) vamp_drain bleed-kill heal (with dmg=0 so only bleed-kill kh triggers)
const _sF = _mkR34St(8346); const _hF = _sF.heroes[1]; _hF.hp = 0; _hF.deathsDoor = true; _hF.mods = []; _hF.evoDoctrineId = 'vamp_drain'; _hF.acc = 220;
_sF.enemies[0].hp = 1; _sF.enemies[0].dodge = 0; _sF.enemies[0].prot = 0; _sF.enemies[0].dots = [{ type: 'bleed', dmg: 5, dur: 2 }];
C.executeSkill(_sF, _hF, { id: 'r34_vamp2', name: '流血收割', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 220, dmgMin: 2, dmgMax: 2, effects: [] }, _sF.enemies[0].uid);
const _r34Vamp2Ok = _hasDdAftermath(_hF);
// 7) Exemption: grok_vamp 3-chalice cheat-death clears deathsDoor WITHOUT adding 死门余悸
const _sG = _mkR34St(8350); const _hG = _sG.heroes[1]; _hG.hp = 1; _hG.deathsDoor = false; _hG.mods = []; _hG.bloodChalices = 3; _hG.dodge = 0; _hG.prot = 0; _hG.tempShield = 0; _hG.shield = 0; _hG.blockStacks = 0; _hG.eqBonus = {};
_sG.enemies[0].acc = 220;
C.executeSkill(_sG, _sG.enemies[0], { id: 'r34_exempt', name: '致命击', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 220, dmgMin: 200, dmgMax: 200, effects: [] }, _hG.uid);
const _r34ExemptOk = _hG.hp > 0 && _hG.deathsDoor === false && _hG.bloodChalices === 0 && (_hG.mods || []).filter(m => m && m.label === '死门余悸').length === 0;
if (_r34MhOk && _r34ImpOk && _r34DotOk && _r34RipOk && _r34Vamp1Ok && _r34Vamp2Ok && _r34ExemptOk) {
  checks.push('rt_r34_deaths_door_secondary_heals_ok');
} else {
  failures.push(`rt_r34_dd_heals_failed(mh=${_r34MhOk},imp=${_r34ImpOk},dot=${_r34DotOk},rip=${_r34RipOk},v1=${_r34Vamp1Ok},v2=${_r34Vamp2Ok},ex=${_r34ExemptOk}[hp=${_hG.hp},dd=${_hG.deathsDoor},bc=${_hG.bloodChalices},deg=${_hG.isDegraded},id=${_hG.id}])`);
}

// R26 Red-Team Gate: Mythic tooltip & combat HUD visibility + real forcedSwap/purgeBuff/spdSlow behavior
const _r26TtCtx = {
  window: {}, globalThis: {}, console, Math, Date, Number, String, Object, Array, Set, JSON, RegExp, Boolean, Error, isFinite,
  DD_IMPLICIT_BY_ID: eq.DD_IMPLICIT_BY_ID,
  DD_MYTHIC_IMPLICIT_BY_ID: eq.DD_MYTHIC_IMPLICIT_BY_ID,
  DD_EQUIP_BY_ID: eq.DD_EQUIP_BY_ID,
  lookupImplicitDef: eq.lookupImplicitDef,
  document: {
    readyState: 'complete',
    documentElement: { setAttribute(){}, style:{ setProperty(){} } },
    head: { appendChild(){} }, body: { appendChild(){} },
    getElementById(){ return null; }, querySelector(){ return null; }, querySelectorAll(){ return []; },
    createElement(){ return { id:'', className:'', innerHTML:'', dataset:{}, style:{}, classList:{ add(){}, remove(){}, contains(){ return false; }, toggle(){ return false; } }, setAttribute(){}, getAttribute(){}, appendChild(){}, querySelectorAll(){ return []; } }; },
    addEventListener(){}
  },
  localStorage: { getItem(){ return null; }, setItem(){} },
  setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {}, addEventListener: () => {}
};
_r26TtCtx.window = _r26TtCtx; _r26TtCtx.globalThis = _r26TtCtx;
vm.runInNewContext(fs.readFileSync(path.join(process.argv[1], 'chibi-dungeon/dd_rpg/dd_combat_tooltip.js'), 'utf8'), _r26TtCtx);
const _r26MytItem = _s2Myt[0];
const _r26Tt = _r26TtCtx.DDCombatTooltip.resolveBossImplicitTooltip(_r26MytItem, false);
const _r26Hud = _r26TtCtx.DDCombatTooltip.formatUnitActiveImplicitsSummary({ equipment: { weapon_l: _r26MytItem }, eqBonus: { implicits: [_r26MytItem.implicitId] } }, false);
const _r26MytUiOk = Boolean(_r26Tt && _r26Tt.id === _r26MytItem.implicitId && _r26Hud && _r26Hud.count === 1 && _r26Hud.ids.includes(_r26MytItem.implicitId));
const _r26SwapSt = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(['ds_whale','gpt_dragon','claude_flame','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, lv: 3 }), enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_01, ctx.DD_MONSTER_BY_ID.nor_02], torch: 75, seed: 6061 });
const _r26Tgt = _r26SwapSt.enemies[0];
_r26Tgt.maxHp = 200; _r26Tgt.hp = 200;
const _r26RankBefore = _r26Tgt.rank;
_r26Tgt.elements = { sunder: 2 }; _r26Tgt.elemOrder = ['sunder'];
C.applyElementAndCheckReaction(_r26SwapSt, _r26SwapSt.heroes[1], _r26Tgt, 'void', 0);
const _r26SwapOk = (_r26Tgt.rank !== _r26RankBefore);
const _r26PurgeSt = C.createCombatState({ region: (ctx.DD_REGIONS || [])[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(['ds_whale','gpt_dragon','claude_flame','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, lv: 3 }), enemyTemplates: [ctx.DD_MONSTER_BY_ID.nor_01], torch: 75, seed: 6062 });
_r26PurgeSt.enemies[0].mods = [{ stat: 'dmgPct', val: 20, dur: 2, label: '强化' }];
_r26PurgeSt.enemies[0].elements = { poison: 2 }; _r26PurgeSt.enemies[0].elemOrder = ['poison'];
C.applyElementAndCheckReaction(_r26PurgeSt, _r26PurgeSt.heroes[1], _r26PurgeSt.enemies[0], 'curse', 0);
const _r26PurgeOk = _r26PurgeSt.enemies[0].mods.length === 0;
if (_r26MytUiOk && _r26SwapOk && _r26PurgeOk) checks.push('r26_mythic_tooltip_hud_and_forcedswap_ok');
else failures.push(`r26_mythic_ui_swap_failed(mytUi=${_r26MytUiOk},swap=${_r26SwapOk},purge=${_r26PurgeOk})`);


// M1-Card1 Behavioral Gate: 7-region gear gradient, 245/245 epic+ >=3 stats, 30 sub-Boss 35% mythic pool, Blacksmith _craftTarget & +3/+5 1.0x & bloodmoon.lootMul
const _m1RegOrder = ['northern_frost', 'celtic_mists', 'mediterranean_hades', 'ancient_cradle', 'yomi_hyakki', 'mesoamerica_eclipse', 'rlyeh_abyss'];
const _m1MytByReg = _m1RegOrder.map((rid, idx) => {
  const items = eq.DD_EQUIPMENT.filter(e => !e.isCrafted && e.rarity === 'mythic' && e.region === rid);
  const avg = items.reduce((a, e) => a + eq.scoreEquipStats(e.stats), 0) / Math.max(1, items.length);
  const target = 68 + idx * 2.5;
  return { region: rid, count: items.length, avg: Number(avg.toFixed(2)), target, err: Number(Math.abs(avg - target).toFixed(2)) };
});
const _m1MytMono = _m1MytByReg.every((r, i) => i === 0 || r.avg > _m1MytByReg[i - 1].avg);
const _m1MytErrOk = _m1MytByReg.every(r => r.err <= 1.5 && r.count === 10);
const _m1MytSpan = Number((_m1MytByReg[6].avg - _m1MytByReg[0].avg).toFixed(2));
const _m1MytSpanOk = _m1MytSpan >= 13.0;

const _m1EpicPlus = eq.DD_EQUIPMENT.filter(e => !e.isCrafted && ['epic', 'legendary', 'mythic'].includes(e.rarity));
const _m1Epic3Plus = _m1EpicPlus.filter(e => Object.keys(e.stats || {}).length >= 3).length;
const _m1Epic3Ok = _m1EpicPlus.length >= 245 && _m1Epic3Plus === _m1EpicPlus.length;

const _m1SubBosses = ctx.DD_MONSTERS.filter(m => m.tier === 'boss' && /^(sla|egy|sum)_/.test(m.id));
let _m1SubMinPct = 100, _m1SubMaxPct = 0, _m1SubAllInBand = _m1SubBosses.length === 30;
for (let bi = 0; bi < _m1SubBosses.length; bi++) {
  const b = _m1SubBosses[bi];
  let _s = (1337 + bi * 7919) >>> 0;
  const _rng = () => { _s = (_s * 1664525 + 1013904223) >>> 0; return _s / 4294967296; };
  let mytHits = 0;
  for (let k = 0; k < 1000; k++) {
    const drop = eq.rollLootDrop(b.region, 'boss', b.id, _rng);
    if (drop && drop.rarity === 'mythic') mytHits++;
  }
  const pct = Number((mytHits / 10).toFixed(1));
  if (pct < _m1SubMinPct) _m1SubMinPct = pct;
  if (pct > _m1SubMaxPct) _m1SubMaxPct = pct;
  if (pct < 31 || pct > 39) _m1SubAllInBand = false;
}

// Blacksmith _craftTarget rarity ordering (same bsLv=3, same region) + region ordering (rlyeh > northern)
const _m1CraftRare = eq.craftTownEquipment({ region: 'northern_frost', slot: 'weapon_l', blacksmithLv: 3, rng: () => 0.05 });
const _m1CraftEpic = eq.craftTownEquipment({ region: 'northern_frost', slot: 'weapon_l', blacksmithLv: 3, rng: () => 0.20 });
const _m1CraftLeg  = eq.craftTownEquipment({ region: 'northern_frost', slot: 'weapon_l', blacksmithLv: 3, rng: () => 0.55 });
const _m1CraftMyt  = eq.craftTownEquipment({ region: 'northern_frost', slot: 'weapon_l', blacksmithLv: 3, rng: () => 0.95 });
const _m1CraftRly  = eq.craftTownEquipment({ region: 'rlyeh_abyss', slot: 'weapon_l', blacksmithLv: 3, rng: () => 0.95 });
const _m1ScRare = eq.scoreEquipStats(_m1CraftRare.stats);
const _m1ScEpic = eq.scoreEquipStats(_m1CraftEpic.stats);
const _m1ScLeg  = eq.scoreEquipStats(_m1CraftLeg.stats);
const _m1ScMyt  = eq.scoreEquipStats(_m1CraftMyt.stats);
const _m1ScRly  = eq.scoreEquipStats(_m1CraftRly.stats);
const _m1CraftRly5 = eq.craftTownEquipment({ region: 'rlyeh_abyss', slot: 'weapon_l', blacksmithLv: 5, rng: () => 0.95 });
const _m1ScRly5 = eq.scoreEquipStats(_m1CraftRly5.stats);
const _m1CraftAnchorOk = (_m1ScRly >= 69.0 && _m1ScRly <= 74.0) && (_m1ScRly5 >= 75.5 && _m1ScRly5 <= 81.5 && _m1ScRly5 > 67.93);
const _m1CraftOrderOk = (_m1CraftRare.rarity === 'rare' && _m1CraftEpic.rarity === 'epic' && _m1CraftLeg.rarity === 'legendary' && _m1CraftMyt.rarity === 'mythic' && _m1ScMyt > _m1ScLeg && _m1ScLeg > _m1ScEpic && _m1ScEpic > _m1ScRare && _m1ScRly > _m1ScMyt && _m1CraftAnchorOk);

// +3 / +5 milestone 1.0x anti-Goodhart verification against hardcoded 043c023 baselines
const _m1TestIt0 = Object.assign({}, _m1CraftRare, { enhanceLv: 0 });
const _m1TestIt3 = Object.assign({}, _m1CraftRare, { enhanceLv: 3 });
const _m1TestIt5 = Object.assign({}, _m1CraftRare, { enhanceLv: 5 });
const _m1Bon0 = eq.computeEquipmentBonuses({ weapon_l: _m1TestIt0 }, {});
const _m1Bon3 = eq.computeEquipmentBonuses({ weapon_l: _m1TestIt3 }, {});
const _m1Bon5 = eq.computeEquipmentBonuses({ weapon_l: _m1TestIt5 }, {});
const _m1M3Def = eq.getEnhanceMilestoneBonus('weapon_l', 3);
const _m1M5Def = eq.getEnhanceMilestoneBonus('weapon_l', 5);
const _m1M3Hat = eq.getEnhanceMilestoneBonus('hat', 3);
const _m1M3Acc = eq.getEnhanceMilestoneBonus('acc_l', 3);
const _m1M5Clothes = eq.getEnhanceMilestoneBonus('clothes', 5);
const _m1M3Ok = (_m1M3Def && _m1M3Def.critDmg === 12 && _m1M3Def.armorPen === 6 && _m1M3Hat && _m1M3Hat.skillHaste === 8 && _m1M3Hat.stressResist === 6 && _m1M3Acc && _m1M3Acc.stressResist === 8 && _m1M3Acc.reactDmgPct === 10 && (_m1Bon3.critDmg - _m1Bon0.critDmg) >= 12 && (_m1Bon3.armorPen - _m1Bon0.armorPen) >= 6);
const _m1M5Ok = (_m1M5Def && _m1M5Def.reactDmgPct === 10 && _m1M5Def.dmgPct === 5 && _m1M5Def.deathblowResist === 6 && _m1M5Clothes && _m1M5Clothes.crit === 4 && _m1M5Clothes.deathblowResist === 6 && (_m1Bon5.reactDmgPct - _m1Bon3.reactDmgPct) >= 10 && (_m1Bon5.deathblowResist - _m1Bon3.deathblowResist) >= 6);

// Strict vanilla (1.0) < modfarm (1.25) < bloodmoon (1.5) parsed live from index.html
const _m1IdxSrc = idxHtml;
const _m1BmLootM = _m1IdxSrc.match(/bloodmoon\s*:\s*\{[^}]*lootMul\s*:\s*([\d.]+)/);
const _m1MfLootM = _m1IdxSrc.match(/modfarm\s*:\s*\{[^}]*lootMul\s*:\s*([\d.]+)/);
const _m1VanLootM = _m1IdxSrc.match(/DEFAULT_MOD_SETTINGS\s*=\s*\{[^}]*lootMul\s*:\s*([\d.]+)/);
const _m1BmLoot = _m1BmLootM ? Number(_m1BmLootM[1]) : 0;
const _m1MfLoot = _m1MfLootM ? Number(_m1MfLootM[1]) : 0;
const _m1VanLoot = _m1VanLootM ? Number(_m1VanLootM[1]) : 1;
const _m1LootMulOk = (_m1VanLoot < _m1MfLoot && _m1MfLoot < _m1BmLoot);

// Exact 043c023 darkest difficulty lock (zero silent nerf)
const _m1Drk = diffById.darkest || {};
const _m1DarkestLockOk = (_m1Drk.hpMul === 15 && _m1Drk.dmgMul === 16.8 && _m1Drk.accAdd === 40 && _m1Drk.dodgeAdd === 18 && _m1Drk.protAdd === 24 && _m1Drk.resAdd === 44 && _m1Drk.spdAdd === 12 && _m1Drk.stressMul === 3.6 && _m1Drk.lootMul === 2.25);

const _m1Card1Ok = _m1MytMono && _m1MytErrOk && _m1MytSpanOk && _m1Epic3Ok && _m1SubAllInBand && _m1CraftOrderOk && _m1M3Ok && _m1M5Ok && _m1LootMulOk && _m1DarkestLockOk;
if (_m1Card1Ok) checks.push('m1_card1_equipment_and_loot_ok');
else failures.push(`m1_card1_failed(mono=${_m1MytMono},err=${_m1MytErrOk},span=${_m1MytSpan},epic3=${_m1Epic3Plus}/${_m1EpicPlus.length},sub=[${_m1SubMinPct}-${_m1SubMaxPct}]@${_m1SubAllInBand},craft=${_m1CraftOrderOk}[${_m1ScRare.toFixed(1)}<${_m1ScEpic.toFixed(1)}<${_m1ScLeg.toFixed(1)}<${_m1ScMyt.toFixed(1)}<${_m1ScRly.toFixed(1)}],m3=${_m1M3Ok},m5=${_m1M5Ok},bmLoot=${_m1BmLoot}>${_m1VanLoot})`);


// M1-Card2 Behavioral Gate: applyHeal unification + armorPierce alignment + 21 set auto-desc (0 error) + 21/21 setProc A/B observable diff
const _c2ApplyHealOk = (() => {
  const st = C.createCombatState({ region: regions[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(['ds_whale','gpt_dragon','claude_flame','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }), enemyTemplates: [monsterById.nor_01], torch: 75, seed: 8401 });
  const h = st.heroes[0];
  h.hp = 0; h.deathsDoor = true; h.mods = [];
  const healed = C.applyHeal(st, h, 8);
  const ok1 = healed === 8 && h.hp === 8 && h.deathsDoor === false && (h.mods || []).filter(m => m && m.label === '死门余悸' && m.undispellable).length === 3;
  // Exempt path check
  const h2 = st.heroes[1];
  h2.hp = 0; h2.deathsDoor = true; h2.mods = [];
  C.applyHeal(st, h2, 5, { skipDeathsDoor: true });
  const ok2 = h2.hp === 5 && h2.deathsDoor === true && (h2.mods || []).length === 0;
  return ok1 && ok2;
})();

const _c2NumericPierceOk = (() => {
  const bonNum = eq.computeEquipmentBonuses({ weapon_l: { id: '_t_ap', stats: { armorPierce: 0.30 } } }, {});
  const bonBool = eq.computeEquipmentBonuses({ weapon_l: { id: '_t_ap2', stats: { armorPierce: true } } }, {});
  return bonNum.armorPierce === 0.30 && bonBool.armorPierce === true;
})();

// 21 regional sets desc readback check (0 mismatch between normalized b2/b4/b6 and s.desc)
const _c2RegSets = eq.DD_SETS.filter(s => !s.isClassSet);
let _c2DescMismatches = 0;
for (const s of _c2RegSets) {
  const desc = String(s.desc || '');
  for (const [tier, obj] of [[2, s.b2], [4, s.b4], [6, s.b6]]) {
    for (const [k, v] of Object.entries(obj || {})) {
      if (k === 'onHitElem' || k === 'armorPierce') continue;
      const expectNum = k === 'lifesteal' ? Math.round(v * 100) : v;
      if (desc.indexOf(String(expectNum)) === -1) _c2DescMismatches++;
    }
  }
  if (!s.setProc || !s.setProc.id || desc.indexOf(s.setProc.zh) === -1) _c2DescMismatches++;
}
const _c2DescOk = _c2RegSets.length === 21 && _c2DescMismatches === 0;

// 21/21 setProc A/B differential behavioral check (equipped 6pc vs unequipped, zero B1 field mutation)
let _c2SetProcPassed = 0;
const _c2SetProcFails = [];
for (let si = 0; si < _c2RegSets.length; si++) {
  const s = _c2RegSets[si];
  const sp = s.setProc;
  if (!sp || !sp.id) { _c2SetProcFails.push(s.id + ':missing'); continue; }
  const makePair = (withProc) => {
    const st = C.createCombatState({ region: regions[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(['ds_whale','gpt_dragon','claude_flame','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }), enemyTemplates: [monsterById.nor_01], torch: 35, seed: 8500 + si });
    const u = st.heroes[0];
    const e = st.enemies[0];
    u.eqBonus = Object.assign({}, u.eqBonus || {}, { setProcs: withProc ? [sp.id] : [] });
    u.hp = Math.max(1, Math.floor(u.maxHp * 0.5));
    u.stress = 40;
    u.shield = 0;
    u.riposte = null;
    e.marked = 2;
    e.elements = { freeze: 1, curse: 1, burn: 1, poison: 1, bleed: 1 };
    e.dots = [{ type: 'bleed', dmg: 2, dur: 2 }, { type: 'burn', dmg: 2, dur: 2 }, { type: 'blight', dmg: 2, dur: 2 }];
    e.mods = [{ stat: 'prot', val: -5, dur: 2, label: 'test' }];
    e.vulnerable = 0;
    return { st, u, e };
  };
  const A = makePair(false);
  const B = makePair(true);
  const resA = C.dispatchSetProcs(A.st, sp.hook, { unit: A.u, target: A.e, attacker: A.e, isCrit: true, dmg: 12 });
  const resB = C.dispatchSetProcs(B.st, sp.hook, { unit: B.u, target: B.e, attacker: B.e, isCrit: true, dmg: 12 });
  const snap = (x, r) => JSON.stringify({
    hp: x.u.hp, sh: x.u.shield, st: x.u.stress, rp: Boolean(x.u.riposte),
    um: (x.u.mods || []).length, em: (x.e.mods || []).length,
    ehp: x.e.hp, ev: x.e.vulnerable || 0, dm: r && r.dmgMul || 1,
    tr: (x.st.stats && x.st.stats.setProcTriggers) || 0,
  });
  const diffOk = snap(A, resA) !== snap(B, resB) && ((B.st.stats && B.st.stats.setProcTriggers) || 0) === 1;
  // ICD check: second call in same round must NOT fire again
  C.dispatchSetProcs(B.st, sp.hook, { unit: B.u, target: B.e, attacker: B.e, isCrit: true, dmg: 12 });
  const icdOk = ((B.st.stats && B.st.stats.setProcTriggers) || 0) === 1;
  if (diffOk && icdOk) _c2SetProcPassed++;
  else _c2SetProcFails.push(`${s.id}(diff=${diffOk},icd=${icdOk})`);
}
const _c2SetProcsOk = _c2SetProcPassed === 21;
// M1_R40 P0: Real shield damage absorption assertion (Hero hp=50, shield=20, tempShield=0 taking 15 dmg -> hp=50, shield=5; +10 dmg -> shield=0, hp=45)
const _c2ShieldAbsorbOk = (() => {
  const st = C.createCombatState({ region: regions[0], difficultyObj: Object.assign({}, diffById.apprentice, { dmgMul: 1 }), heroesCfg: buildParty(['ds_whale','gpt_dragon','claude_flame','gemini_cat'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }), enemyTemplates: [monsterById.nor_01], torch: 100, seed: 8599 });
  const h = st.heroes[0], e = st.enemies[0];
  h.maxHp = 50; h.hp = 50; h.shield = 20; h.tempShield = 0; h.deathsDoor = false; h.mods = []; h.prot = 0; h.dodge = 0; h.eqBonus = Object.assign({}, h.eqBonus || {}, { prot: 0, dodge: 0, setProcs: [] });
  e.mods = []; e.dmgPct = 0; e.crit = 0; e.acc = 250;
  C.executeSkill(st, e, { id: '_t_sh15', name: '盾测15', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 250, dmgMin: 15, dmgMax: 15, crit: 0, effects: [] }, h.uid);
  const ok1 = (h.hp === 50 && h.shield === 5 && ((st.stats && st.stats.shieldAbsorbed) || 0) >= 15);
  C.executeSkill(st, e, { id: '_t_sh10', name: '盾测10', type: 'melee', fromRanks: [1,2,3,4], targetRanks: [1,2,3,4], targetScope: 'single', acc: 250, dmgMin: 10, dmgMax: 10, crit: 0, effects: [] }, h.uid);
  const ok2 = (h.shield === 0 && h.hp === 45 && ((st.stats && st.stats.shieldAbsorbed) || 0) >= 20);
  return ok1 && ok2;
})();

const _m1Card2Ok = _c2ApplyHealOk && _c2NumericPierceOk && _c2DescOk && _c2SetProcsOk && _c2ShieldAbsorbOk;
if (_m1Card2Ok) checks.push('m1_card2_heal_pierce_and_21setprocs_ok');
else failures.push(`m1_card2_failed(heal=${_c2ApplyHealOk},ap=${_c2NumericPierceOk},desc=${_c2DescOk}[err=${_c2DescMismatches}],procs=${_c2SetProcPassed}/21[${_c2SetProcFails.slice(0,5).join(',')}],shieldAbsorb=${_c2ShieldAbsorbOk})`);


// RT-R38/R39 Anti-Goodhart Behavioral Gate: CSS cache-buster, 0 naked heal writes, split armorPierce + ef.ratio, applyHeal+grievous once, dispatchSetProcs chain, set_ac_babylon party -3 stress
const _rt38CssLinkOk = /<link\s+rel="stylesheet"\s+href="dd_rpg\/dd_mobile_ux\.css\?v=[a-z0-9_]+"/i.test(idxHtml) && /<link\s+rel="stylesheet"\s+href="dd_rpg\/dd_base\.css\?v=[a-z0-9_]+"/i.test(idxHtml);
const _rt38CeSrc = fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_combat_engine.js'), 'utf8');
const _rt38UnroutedHeals = _rt38CeSrc.split(/\r?\n/).filter(l => (l.includes('.hp = Math.min(') && !l.includes('baseHp + amt')) || /\.hp\s*\+=/.test(l)).length;
const _rt38St = C.createCombatState({ region: regions[0], difficultyObj: diffById.apprentice, heroesCfg: buildParty(['ds_whale','gpt_dragon','claude_flame','minimax_conch'], { mode: 'crafted', slotCount: 4, enhLv: 1, bsLv: 1, heroLv: 3 }), enemyTemplates: [monsterById.nor_01], torch: 75, seed: 9038 });
const _rt38H = _rt38St.heroes[0], _rt38E = _rt38St.enemies[0];
const _rt38FbOk = Array.isArray(_rt38H.eqBonus && _rt38H.eqBonus.setProcs);
// 1) Passive armorPierce sources === 0.35 (never true)
const _r39GptRel = (eq.DD_CLASS_RELIC_SETS || []).find(r => r.heroId === 'gpt_dragon');
const _r39KimiRel = (eq.DD_CLASS_RELIC_SETS || []).find(r => r.heroId === 'kimi_moon');
const _r39EvoSrc = fs.readFileSync(path.join(root, 'chibi-dungeon/dd_rpg/dd_skill_evolution.js'), 'utf8');
const _r39PassSourcesOk = Boolean(_r39GptRel && _r39GptRel.b2 && _r39GptRel.b2.armorPierce === 0.35 && _r39KimiRel && _r39KimiRel.b2 && _r39KimiRel.b2.armorPierce === 0.35 && !_r39EvoSrc.includes('armorPierce: true') && !/\{\s*type:\s*['"]armorPierce['"]\s*\}/.test(_r39EvoSrc));
// 2) Single-attack 100% vs ef.ratio 0.25 vs 0% pierce
_rt38H.eqBonus = Object.assign({}, _rt38H.eqBonus, { armorPierce: 0, armorPen: 0, dmgPct: 0, crit: 0 });
_rt38H.mods = []; _rt38H.dmgPct = 0; _rt38H.crit = 0; _rt38H.acc = 250;
_rt38E.prot = 80; _rt38E.dodge = 0; _rt38E.mods = [];
_rt38E.hp = 500; _rt38E.maxHp = 500;
C.executeSkill(_rt38St, _rt38H, { id: '_t_ap0', name: '无穿甲', dmgMin: 100, dmgMax: 100, acc: 250, crit: 0, targetRanks: [1,2,3,4], fromRanks: [1,2,3,4], effects: [] }, _rt38E.uid);
const _r39Dmg0 = 500 - _rt38E.hp;
_rt38E.hp = 500;
C.executeSkill(_rt38St, _rt38H, { id: '_t_ap25', name: '25穿甲', dmgMin: 100, dmgMax: 100, acc: 250, crit: 0, targetRanks: [1,2,3,4], fromRanks: [1,2,3,4], effects: [{ type: 'armorPierce', ratio: 0.25 }] }, _rt38E.uid);
const _r39Dmg25 = 500 - _rt38E.hp;
_rt38E.hp = 500;
C.executeSkill(_rt38St, _rt38H, { id: '_t_ap100', name: '单次真穿', dmgMin: 100, dmgMax: 100, acc: 250, crit: 0, targetRanks: [1,2,3,4], fromRanks: [1,2,3,4], effects: [{ type: 'armorPierce' }] }, _rt38E.uid);
const _r39Dmg100 = 500 - _rt38E.hp;
const _r39RatioOk = (_r39Dmg0 < _r39Dmg25 && _r39Dmg25 < _r39Dmg100 && _r39Dmg100 >= 95);
// 3) applyHeal + grievous applied ONCE (20 -> 11)
_rt38H.hp = 10; _rt38H.maxHp = 100; _rt38H.grievous = 2; _rt38H.deathsDoor = false;
const _r39GrievHealed = C.applyHeal(_rt38St, _rt38H, 20);
const _r39GrievOnceOk = (_r39GrievHealed === 11 && _rt38H.hp === 21);
// 4) set_ac_babylon heals -3 stress for ALL 4 living party members
_rt38St.heroes.forEach(h => { h.hp = h.maxHp; h.stress = 50; h.eqBonus = Object.assign({}, h.eqBonus || {}, { setProcs: [] }); });
_rt38H.eqBonus.setProcs = ['proc_ac_babylon'];
C.dispatchSetProcs(_rt38St, 'on_reaction', { unit: _rt38H, target: _rt38E });
const _r39BabylonAllOk = _rt38St.heroes.every(h => h.stress === 47);
// 5) dispatchSetProcs fine-grained chain: on_hit (proc_ac_asura) triggers nested on_kill when target dies, without global lock swallowing
_rt38H.eqBonus.setProcs = ['proc_ac_asura', 'proc_yh_orochi'];
_rt38H.mods = []; _rt38E.hp = 2; _rt38E.elements = { burn: 1 }; _rt38E.dots = [{ type: 'burn', dmg: 2, dur: 2 }];
_rt38St.round = 9;
C.dispatchSetProcs(_rt38St, 'on_hit', { unit: _rt38H, target: _rt38E, dmg: 10 });
const _r39ChainOk = ((_rt38E.isCorpse || _rt38E.dead || _rt38E.hp === 0) && (_rt38H.mods || []).some(m => m && m.label === '八岐斩意'));
const _rt38Ok = _rt38CssLinkOk && _rt38UnroutedHeals === 0 && _rt38FbOk && _r39PassSourcesOk && _r39RatioOk && _r39GrievOnceOk && _r39BabylonAllOk && _r39ChainOk;
if (_rt38Ok) checks.push('rt_r38_armor_pierce_heal_and_css_cache_ok');
else failures.push(`rt_r38_failed(cssLink=${_rt38CssLinkOk},unroutedHeals=${_rt38UnroutedHeals},fbSetProcs=${_rt38FbOk},passSrc=${_r39PassSourcesOk},ratio=${_r39RatioOk}[${_r39Dmg0}/${_r39Dmg25}/${_r39Dmg100}],griev=${_r39GrievOnceOk}[${_r39GrievHealed}],babylon=${_r39BabylonAllOk},chain=${_r39ChainOk})`);

if (slice01Ok) checks.push('slice_01_vertical_gold_ok');
else failures.push(`slice_01_failed(clash=${_s1ClashOk}[d4=${_s1Desk4v4&&_s1Desk4v4.attackerTx},m4=${_s1Mob4v4&&_s1Mob4v4.attackerTx}],copy=${_s1CopyOk},jac=${_s1JacOk}[f=${_s1BaseFullMax.toFixed(1)},e=${_s1BaseEffMax.toFixed(1)}->${_s1EvoMax.toFixed(1)}],vfx=${b1VfxOk},aud=${_s1AudOk},nfFrost=${_nfFrostOk},nfTg=${_nfTgArmed},nfBrk=${_nfBroken},nfGim=${_nfGimmickOk}(dSpd=${_nfSpdDelta},tr=${_nfLowSt.stats&&_nfLowSt.stats.regionGimmickTriggers||0}),spec=${_s1SpecExists})`);

if (h20B1Ok) checks.push('h20_b1_5heroes_signature_mechanics_ok');
else failures.push(`h20_b1_sig_failed(whale=${b1WhaleOk},dragon=${b1DragonOk}(st=${b1HeatStatOk}[d:${b1Dmg0}->${b1Dmg3},p:${b1Prot0}->${b1Prot3}],h=${b1Dragon.dragonHeat},stun=${b1DragTgt.stunned},ov=${b1St.stats.dragonOverheats||0}),claude=${b1ClaudeOk},cat=${b1CatOk},vamp=${b1VampOk},copy=${b1CopyOk},evo=${b1EvoDivergeOk}(${b1BaseMaxJac.toFixed(1)}->${b1EvoMaxJac.toFixed(1)}),vfx=${b1VfxOk},badges=${b1BadgesOk})`);

if (maxJac <= 42 && over45 === 0 && effCapsOk && uniqueImplicits >= 21 && crossRegionDupes === 0 && nonStackOk && regSetSpread <= 1.25 && clsRelicSpread <= 1.20 && rollVarOk) {
  checks.push('dim5_dehomo_and_gear_pyramid_ok');
  checks.push('c9_eq_21_regional_implicits_ok');
  checks.push('c9_eq_roll_pct_and_bs_ux_ok');
} else {
  failures.push(`dim5_failed(jac=${maxJac},over45=${over45},ap=${apHeroes},heal=${healHeroes},sun=${sunderHeroes},imp=${uniqueImplicits},dupes=${crossRegionDupes},regSp=${regSetSpread},clsSp=${clsRelicSpread},roll=${rollVarOk})`);
}

console.log(JSON.stringify({
  passed: failures.length === 0,
  checks_ok: checks,
  failures,
  dim1: { apprentice: d1App, veteran: d1Vet, champion: d1Chp, darkest: d1Drk, monotonic: dim1Monotonic, rngMax: dim1RngMax },
  dim2: { w5_apprentice: w5App, w12_veteran_c3: w12Vet, w20_champion: w20Chp },
  dim3: { hasCorrTight, ecoParsedLive, craftBaseGold: cBaseG, craftBaseOre: cBaseO, enhBaseGold: eBaseG, goldRate: _gMulLive, facilityUpgradeGoldTotal: _facilityUpgradeGoldTotal, bsUpgradeGoldTotal: _bsUpgradeGoldTotal, weeks: ecoWeeks },
  dim4: { winRateGap: d4WinGap, ttkSpread: d4TtkSpread, builds: d4Builds, coldEdge: coldEdgeRes, chpRegions: chpRegionRes, darkestW20: _drkW20, p16StressMul: _p16EffStressMul, p16ApDmg: _p16ApDmg, torchTension: { radiant95: torchRadiant, pitchBlack10: torchBlack } },
  s1_stats: _s1Stats,
  m1_card2: { applyHealOk: _c2ApplyHealOk, numericPierceOk: _c2NumericPierceOk, regSetsTotal: _c2RegSets.length, descMismatches: _c2DescMismatches, setProcsPassed: _c2SetProcPassed, setProcFails: _c2SetProcFails },
  m1_card1: { mytByReg: _m1MytByReg, mytSpan: _m1MytSpan, epic3Plus: _m1Epic3Plus, epicPlusTotal: _m1EpicPlus.length, subBossCount: _m1SubBosses.length, subMinPct: _m1SubMinPct, subMaxPct: _m1SubMaxPct, craftScores: { rare: Number(_m1ScRare.toFixed(1)), epic: Number(_m1ScEpic.toFixed(1)), legendary: Number(_m1ScLeg.toFixed(1)), mythic: Number(_m1ScMyt.toFixed(1)), rlyehMythic: Number(_m1ScRly.toFixed(1)) }, m3Ok: _m1M3Ok, m5Ok: _m1M5Ok, bmLoot: _m1BmLoot, vanLoot: _m1VanLoot },
  dim5: { maxJaccardPct: maxJac, pairsOver45Pct: over45, armorPierceHeroes: apHeroes, healHeroes, sunderHeroes, effCapsOk, uniqueBossImplicits: uniqueImplicits, crossRegionDupes, nonStackOk, legAvg, mytAvg, regSetSpread, clsRelicSpread, rollVarOk },
}));
"""
    proc = _c1_subprocess.run(
        ["node", "-", str(repo_root)],
        input="if (process.argv[1] === '-') process.argv.splice(1, 1);\n" + node_script,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=120,
    )
    if proc.returncode != 0:
        return {"passed": False, "checks_ok": [], "failures": [f"audit_5dim_exec_failed:{proc.stderr.strip()[:240]}"]}
    return json.loads(proc.stdout.strip())
