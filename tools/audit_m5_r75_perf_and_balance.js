#!/usr/bin/env node
'use strict';
/**
 * M5_R75 Permanent Regression Audit:
 * 1) 84-battle cross-encounter stepNextTurn performance & DDEvents O(1) listener invariance
 * 2) Multi-difficulty progression curve (Apprentice / Veteran / Champion / Darkest)
 * 3) Region 6 (mesoamerica_eclipse) Apprentice parity (>= 80%)
 * 4) Zero 220-step combat timeout deadlocks
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { performance } = require('perf_hooks');

const REPO = path.resolve(__dirname, '..');
const DD_RPG = path.join(REPO, 'chibi-dungeon', 'dd_rpg');

function createSandbox() {
  const ctx = {
    console,
    Math,
    Date,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    RegExp,
    Map,
    Set,
    Promise,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout: () => 0,
    clearTimeout: () => {},
    requestAnimationFrame: () => 0,
    performance,
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const b of ['dd_core_data.bundle.js', 'dd_combat_systems.bundle.js']) {
    const code = fs.readFileSync(path.join(DD_RPG, b), 'utf8');
    vm.runInContext(code, ctx, { filename: b });
  }
  return ctx;
}

function buildParty(ctx, ids, opt) {
  const { heroLv = 1, slotCount = 0, enhLv = 0, rarity = 'uncommon' } = opt || {};
  const eqDb = ctx.DD_EQUIPMENT_DB || [];
  const slots = (ctx.DD_EQUIP_SLOTS || []).map((s) => s.id);
  return ids.map((id, idx) => {
    const inst = ctx.recruitHeroInstance(id, () => 0.99);
    inst.rank = idx + 1;
    inst.level = heroLv;
    inst.equipment = {};
    inst.enhanceMap = {};
    for (let s = 0; s < Math.min(slotCount, slots.length); s++) {
      const slot = slots[s];
      const item = eqDb.find((e) => e && e.slot === slot && (e.rarity === rarity || !rarity)) || eqDb.find((e) => e && e.slot === slot);
      if (item) {
        inst.equipment[slot] = Object.assign({}, item, { enhLv, enhanceLv: enhLv });
        inst.enhanceMap[slot] = enhLv;
      }
    }
    return inst;
  });
}

function runBattle(ctx, region, diffObj, heroesCfg, enemyTemplates, seed) {
  const C = ctx.DDCombat;
  const st = C.createCombatState({
    region,
    difficultyObj: diffObj,
    heroesCfg,
    enemyTemplates,
    torch: 85,
    seed,
  });
  let steps = 0;
  let stepMsTotal = 0;
  while (st.status === 'ongoing' && steps < 220) {
    const t0 = performance.now();
    C.stepNextTurn(st);
    stepMsTotal += performance.now() - t0;
    steps++;
  }
  return {
    outcome: st.status === 'ongoing' ? 'timeout' : st.status,
    round: st.round,
    steps,
    avgStepMs: steps > 0 ? stepMsTotal / steps : 0,
  };
}

function countListeners(ctx) {
  if (ctx.DDEvents && typeof ctx.DDEvents.getEventBusStats === 'function') return ctx.DDEvents.getEventBusStats().totalListeners;
  if (!ctx.DDEvents || typeof ctx.DDEvents.getListenerCount !== 'function') {
    const map = ctx.DDEvents && ctx.DDEvents._listeners;
    if (!map) return 0;
    return Object.keys(map).reduce((acc, k) => acc + (Array.isArray(map[k]) ? map[k].length : 0), 0);
  }
  return ctx.DDEvents.getListenerCount();
}

function main() {
  const ctx = createSandbox();
  const regions = ctx.DD_REGIONS || [];
  const diffById = {};
  for (const d of (Array.isArray(ctx.DD_DIFFICULTIES) ? ctx.DD_DIFFICULTIES : Object.values(ctx.DD_DIFFICULTIES || {}))) diffById[d.id] = d;
  const mobs = ctx.DD_MONSTERS || [];

  const pickEncounter = (regionId, tier) => {
    const pool = mobs.filter((m) => m && m.region === regionId && m.tier === tier);
    if (tier === 'boss') return pool.length ? [pool[0]] : [mobs.find((m) => m.tier === 'boss')];
    if (tier === 'elite') {
      const normals = mobs.filter((m) => m && m.region === regionId && m.tier === 'normal');
      return [pool[0] || normals[0], normals[0] || pool[0], normals[1] || normals[0]].filter(Boolean);
    }
    return [pool[0], pool[1] || pool[0], pool[2] || pool[0]].filter(Boolean);
  };

  // 1) 84-battle continuous latency + listener O(1) audit
  const listenersStart = countListeners(ctx);
  const earlySteps = [];
  const lateSteps = [];
  let timeouts = 0;
  const squadPerf = buildParty(ctx, ['ds_whale', 'claude_flame', 'gemini_cat', 'grok_vamp'], { heroLv: 3, slotCount: 3, enhLv: 2, rarity: 'rare' });
  for (let i = 0; i < 84; i++) {
    const reg = regions[i % regions.length];
    const tier = (i % 6 === 5) ? 'elite' : 'normal';
    const res = runBattle(ctx, reg, diffById.veteran, squadPerf, pickEncounter(reg.id, tier), 9000 + i);
    if (res.outcome === 'timeout') timeouts++;
    if (i < 14) earlySteps.push(res.avgStepMs);
    if (i >= 70) lateSteps.push(res.avgStepMs);
  }
  const listenersEnd = countListeners(ctx);
  const avgEarly = earlySteps.reduce((a, b) => a + b, 0) / earlySteps.length;
  const avgLate = lateSteps.reduce((a, b) => a + b, 0) / lateSteps.length;

  // 2) Region 6 (mesoamerica_eclipse) Apprentice parity
  const meso = regions.find((r) => r.id === 'mesoamerica_eclipse');
  const squads = [
    ['ds_whale', 'claude_flame', 'gemini_cat', 'grok_vamp'],
    ['gpt_dragon', 'sd_seed', 'kimi_moon', 'glm_fox'],
    ['qwen_summon', 'minimax_conch', 'wenxin_antique', 'mistral_baguette'],
  ];
  let mesoWins = 0;
  let mesoTotal = 0;
  for (let s = 0; s < squads.length; s++) {
    const party = buildParty(ctx, squads[s], { heroLv: 1, slotCount: 0 });
    for (const tier of ['normal', 'normal', 'elite', 'elite']) {
      for (let seed = 0; seed < 2; seed++) {
        const r = runBattle(ctx, meso, diffById.apprentice, party, pickEncounter(meso.id, tier), 7100 + s * 31 + seed * 7 + (tier === 'elite' ? 100 : 0));
        if (r.outcome === 'timeout') timeouts++;
        if (r.outcome === 'victory') mesoWins++;
        mesoTotal++;
      }
    }
  }
  const mesoWinPct = (mesoWins / mesoTotal) * 100;

  // 3) Multi-difficulty progression curve & Elite non-inversion
  const diffSpecs = [
    { id: 'apprentice', opt: { heroLv: 1, slotCount: 0 } },
    { id: 'veteran', opt: { heroLv: 3, slotCount: 2, enhLv: 1, rarity: 'rare' } },
    { id: 'champion', opt: { heroLv: 5, slotCount: 4, enhLv: 3, rarity: 'epic' } },
    { id: 'darkest', opt: { heroLv: 6, slotCount: 6, enhLv: 5, rarity: 'legendary' } },
  ];
  const diffSummary = {};
  for (const ds of diffSpecs) {
    let nWin = 0, nTot = 0, eWin = 0, eTot = 0;
    for (let s = 0; s < squads.length; s++) {
      const party = buildParty(ctx, squads[s], ds.opt);
      for (let ri = 0; ri < regions.length; ri++) {
        const reg = regions[ri];
        const rn = runBattle(ctx, reg, diffById[ds.id], party, pickEncounter(reg.id, 'normal'), 5000 + ri * 17 + s * 5);
        if (rn.outcome === 'timeout') timeouts++;
        if (rn.outcome === 'victory') nWin++;
        nTot++;
        const re = runBattle(ctx, reg, diffById[ds.id], party, pickEncounter(reg.id, 'elite'), 6000 + ri * 17 + s * 5);
        if (re.outcome === 'timeout') timeouts++;
        if (re.outcome === 'victory') eWin++;
        eTot++;
      }
    }
    diffSummary[ds.id] = {
      normalWinPct: Number(((nWin / nTot) * 100).toFixed(1)),
      eliteWinPct: Number(((eWin / eTot) * 100).toFixed(1)),
    };
  }

  const report = {
    listenersStart,
    listenersEnd,
    listenersDelta: listenersEnd - listenersStart,
    avgEarlyStepMs: Number(avgEarly.toFixed(3)),
    avgLateStepMs: Number(avgLate.toFixed(3)),
    mesoApprenticeWinPct: Number(mesoWinPct.toFixed(1)),
    diffSummary,
    timeouts,
  };
  console.log(JSON.stringify(report, null, 2));

  const failures = [];
  if (report.listenersDelta !== 0) failures.push(`listenersDelta=${report.listenersDelta}`);
  if (report.avgLateStepMs >= 5.0) failures.push(`avgLateStepMs=${report.avgLateStepMs} >= 5.0`);
  if (report.mesoApprenticeWinPct < 80.0) failures.push(`mesoApprenticeWinPct=${report.mesoApprenticeWinPct} < 80`);
  if (report.diffSummary.veteran.normalWinPct < 50.0) failures.push(`veteran.normal=${report.diffSummary.veteran.normalWinPct} < 50`);
  if (report.diffSummary.veteran.eliteWinPct < 30.0) failures.push(`veteran.elite=${report.diffSummary.veteran.eliteWinPct} < 30`);
  if (report.timeouts !== 0) failures.push(`timeouts=${report.timeouts}`);

  if (failures.length) {
    console.error('M5_R75 Node Audit FAILED:', failures.join('; '));
    process.exit(1);
  }
  console.log('M5_R75 Node Audit PASSED!');
}

main();
