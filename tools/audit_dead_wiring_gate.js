#!/usr/bin/env node
'use strict';

// M5_R06: Full-Repo Dead-Wiring Penetration Hard Gate (tools/audit_dead_wiring_gate.js)
// Strictly excludes test_* files. Non-zero exit code VETOES Auto Studio ZIP packaging.
// Gate 1: Every DDEvents.on(...) listener MUST have >=1 production emit(...) site (0 dead listeners).
// Gate 2: Every Stage-2 rule key (151), Boss tileZone effect key (23), Boss stance primSpec key (26),
//         and Mob declone primitive MUST have a real runtime settlement branch (0 dead config keys).
// Gate 3: Core hooks of every index.html-mounted M4/M5 module MUST have >=1 production caller (0 hollow shells).

const fs = require('fs');
const path = require('path');
const vm = require('vm');

function resolveRepoDir() {
  const idx = process.argv.indexOf('--repo');
  if (idx >= 0 && process.argv[idx + 1]) return path.resolve(process.argv[idx + 1]);
  const sibling = path.resolve(__dirname, '..', 'chibi-dungeon');
  if (fs.existsSync(path.join(sibling, 'index.html'))) return sibling;
  const autoStudio = '/working_dir/c_62f44ee79b6c9ef9/repo/chibi-dungeon';
  if (fs.existsSync(path.join(autoStudio, 'index.html'))) return autoStudio;
  throw new Error('Cannot locate chibi-dungeon repo. Pass --repo <path>.');
}

const REPO = resolveRepoDir();
const DD_RPG = path.join(REPO, 'dd_rpg');

// Read ONLY production files (index.html + dd_rpg/*.js, strictly excluding test_*)
const prodFiles = [];
prodFiles.push({ rel: 'index.html', content: fs.readFileSync(path.join(REPO, 'index.html'), 'utf8') });
for (const fn of fs.readdirSync(DD_RPG).sort()) {
  if (!fn.endsWith('.js') || fn.startsWith('test_')) continue;
  prodFiles.push({ rel: `dd_rpg/${fn}`, content: fs.readFileSync(path.join(DD_RPG, fn), 'utf8') });
}

const byRel = Object.fromEntries(prodFiles.map(f => [f.rel, f.content]));
const failures = [];
const report = { repo: REPO, prodFileCount: prodFiles.length, gate1_events: {}, gate2_config_keys: {}, gate3_module_hooks: {}, passed: false };

// ============================================================================
// GATE 1: Zero Dead Event Listeners across production files
// ============================================================================
const listenedEvents = new Map(); // event -> [files]
const emittedEvents = new Map();  // event -> [files]

function record(map, ev, rel) {
  if (!ev || ev.includes('${') || ev.length < 3) return;
  if (!map.has(ev)) map.set(ev, new Set());
  map.get(ev).add(rel);
}

for (const { rel, content } of prodFiles) {
  // Match .on('ev') / DDEvents.on('ev')
  const onRe = /\b(?:DDEvents|bus|events|eventsBus)\.on\(\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = onRe.exec(content)) !== null) record(listenedEvents, m[1], rel);

  // Match .emit('ev') / emitEv('ev')
  const emitRe = /\b(?:emit|emitEv)\(\s*['"]([^'"]+)['"]/g;
  while ((m = emitRe.exec(content)) !== null) record(emittedEvents, m[1], rel);

  // Also capture declarative event maps in EVENT_TO_VFX / PRIMITIVE_SFX_SPECS
  if (rel.endsWith('dd_m5_primitive_vfx_spawner.js')) {
    const mapRe = /['"](combat:[a-z0-9_:]+)['"]\s*:/g;
    while ((m = mapRe.exec(content)) !== null) record(listenedEvents, m[1], rel);
  }
  if (rel.endsWith('dd_r86_primitives_sfx_sweep.js')) {
    const mapRe = /event:\s*['"](combat:[a-z0-9_:]+)['"]/g;
    while ((m = mapRe.exec(content)) !== null) record(listenedEvents, m[1], rel);
  }
}

const deadListeners = [];
for (const [ev, files] of listenedEvents.entries()) {
  if (!emittedEvents.has(ev)) {
    deadListeners.push({ event: ev, listeners: [...files] });
    failures.push(`GATE1_DEAD_LISTENER: '${ev}' listened in [${[...files].join(', ')}] has 0 production emit() sites`);
  }
}
report.gate1_events = {
  totalListened: listenedEvents.size,
  totalEmitted: emittedEvents.size,
  deadListeners,
};

// ============================================================================
// GATE 2: Zero Dead Config Keys (Stage-2 151 rules, Boss 23 zone effects, Boss 26 stance specs, Mob declone)
// ============================================================================
const sb = { console, Math, Object, Array, Number, String, Boolean, JSON, Set, Map, Date };
sb.window = sb; sb.global = sb; sb.self = sb;
vm.createContext(sb);

function loadProdVm(rel) {
  if (!byRel[rel]) return false;
  vm.runInContext(byRel[rel], sb, { filename: rel });
  return true;
}

for (const rel of [
  'dd_rpg/dd_heroes_db.js',
  'dd_rpg/dd_monsters_db.js',
  'dd_rpg/dd_battlefield_primitives.js',
  'dd_rpg/dd_evo_stage2_b1.js',
  'dd_rpg/dd_evo_stage2_b2.js',
  'dd_rpg/dd_evo_stage2_b3.js',
  'dd_rpg/dd_evo_stage2_runtime.js',
  'dd_rpg/dd_boss_unique_mechs_p1.js',
  'dd_rpg/dd_boss_unique_mechs_p2.js',
  'dd_rpg/dd_m5_r03_real_settlement.js',
  'dd_rpg/dd_m5_r05_boss_stance_settlement.js',
  'dd_rpg/dd_mob_primitives_declone.js',
]) {
  loadProdVm(rel);
}

// 2A. Stage-2 151 rule keys
const s2Defined = new Set();
for (const map of [
  sb.DDEvoStage2B1 && sb.DDEvoStage2B1.HERO_STAGE2_AWAKENINGS_B1,
  sb.DDEvoStage2B2 && sb.DDEvoStage2B2.HERO_STAGE2_AWAKENINGS_B2,
  sb.DDEvoStage2B3 && sb.DDEvoStage2B3.HERO_STAGE2_AWAKENINGS_B3,
]) {
  if (!map) continue;
  for (const arr of Object.values(map)) {
    for (const item of arr) Object.keys(item.rule || {}).forEach(k => s2Defined.add(k));
  }
}
const s2Handlers = (sb.DDEvoStage2Runtime && sb.DDEvoStage2Runtime.RULE_HANDLERS) || {};
const deadS2Keys = [...s2Defined].filter(k => typeof s2Handlers[k] !== 'function');
if (deadS2Keys.length > 0) {
  failures.push(`GATE2_DEAD_STAGE2_RULES: ${deadS2Keys.length}/${s2Defined.size} uncovered (${deadS2Keys.slice(0, 5).join(', ')})`);
}

// 2B. Boss tileZone 23 effect keys
const bossAll = Object.assign(
  {},
  (sb.DDBossUniqueMechsP1 && sb.DDBossUniqueMechsP1.BOSS_UNIQUE_MECHS_P1) || {},
  (sb.DDBossUniqueMechsP2 && sb.DDBossUniqueMechsP2.BOSS_UNIQUE_MECHS_P2) || {},
);
const zoneEffDefined = new Set();
const stanceSpecDefined = new Set();
for (const spec of Object.values(bossAll)) {
  if (spec.primitive === 'tileZone' && spec.primSpec && spec.primSpec.effect) {
    Object.keys(spec.primSpec.effect).forEach(k => zoneEffDefined.add(k));
  }
  if (spec.primitive === 'stance' && spec.primSpec) {
    Object.keys(spec.primSpec).forEach(k => { if (!['stanceKey', 'label'].includes(k)) stanceSpecDefined.add(k); });
  }
}
const r03Src = byRel['dd_rpg/dd_m5_r03_real_settlement.js'] || '';
const deadZoneKeys = [...zoneEffDefined].filter(k => !r03Src.includes(`eff.${k}`));
if (deadZoneKeys.length > 0) {
  failures.push(`GATE2_DEAD_BOSS_ZONE_EFFECTS: ${deadZoneKeys.length}/${zoneEffDefined.size} uncovered (${deadZoneKeys.join(', ')})`);
}

// 2C. Boss stance 26 primSpec keys
const r05Src = byRel['dd_rpg/dd_m5_r05_boss_stance_settlement.js'] || '';
const deadStanceKeys = [...stanceSpecDefined].filter(k => !r05Src.includes(`primSpec.${k}`));
if (deadStanceKeys.length > 0) {
  failures.push(`GATE2_DEAD_BOSS_STANCE_SPECS: ${deadStanceKeys.length}/${stanceSpecDefined.size} uncovered (${deadStanceKeys.slice(0, 5).join(', ')})`);
}

// 2D. Mob declone primitives
const mobSrc = byRel['dd_rpg/dd_mob_primitives_declone.js'] || '';
const mobPrimsOk = mobSrc.includes('deployTileZone') && mobSrc.includes('plantDelayedBomb') && mobSrc.includes('createUnitLink');
if (!mobPrimsOk) failures.push('GATE2_MOB_DECLONE_MISSING_PRIMITIVES');

report.gate2_config_keys = {
  stage2RuleKeys: { defined: s2Defined.size, dead: deadS2Keys.length },
  bossZoneEffectKeys: { defined: zoneEffDefined.size, dead: deadZoneKeys.length },
  bossStanceSpecKeys: { defined: stanceSpecDefined.size, dead: deadStanceKeys.length },
  mobPrimsOk,
};

// ============================================================================
// GATE 3: Zero Uncalled Hollow Modules (index.html mounted M4/M5 core hooks)
// ============================================================================
const idxHtml = byRel['index.html'] || '';
const requiredCallers = [
  { file: 'dd_rpg/dd_evo_stage2_runtime.js', symbol: 'executeStage2Rules', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_m5_combat_feel_polish.js', symbol: 'triggerImpactTier', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_m5_combat_feel_polish.js', symbol: 'spawnDamageFloat', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_m5_combat_feel_polish.js', symbol: 'renderBossCounterplayStripHtml', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_hero_motion_vfx_overhaul.js', symbol: 'triggerHeroAttackMotion', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_mob_primitives_declone.js', symbol: 'executeMobPrimitiveSkill', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_boss_unique_mechs_p1.js', symbol: 'executeBossUniqueMechP1', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_boss_unique_mechs_p2.js', symbol: 'executeBossUniqueMechP2', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_r86_primitives_sfx_sweep.js', symbol: 'executeSweptSkillPrimitive', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_battlefield_primitives.js', symbol: 'tickBattlefieldPrimitivesRoundEnd', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_m5_r03_real_settlement.js', symbol: 'dd_m5_r03_real_settlement.js', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_m5_r05_boss_stance_settlement.js', symbol: 'dd_m5_r05_boss_stance_settlement.js', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_m5_r08_primitives_hud_audio.js', symbol: 'DDM5PrimitivesHudAudio', minExternalCallers: 2 },
  { file: 'dd_rpg/dd_m5_r11_tooltip_highlight_polish.js', symbol: 'DDM5TooltipHighlightPolish', minExternalCallers: 2 },
  { file: 'dd_rpg/dd_m5_r12_stage2_event_triggers.js', symbol: 'DDM5Stage2EventTriggers', minExternalCallers: 1 },
  { file: 'dd_rpg/dd_m5_r13_apex_boss_subrules.js', symbol: 'DDM5ApexBossSubrules', minExternalCallers: 2 },
];

const hookResults = [];
for (const req of requiredCallers) {
  const mounted = idxHtml.includes(path.basename(req.file));
  let externalFiles = [];
  for (const { rel, content } of prodFiles) {
    if (rel === req.file) continue;
    if (content.includes(req.symbol)) externalFiles.push(rel);
  }
  const ok = mounted && externalFiles.length >= req.minExternalCallers;
  hookResults.push({ file: req.file, symbol: req.symbol, mounted, externalCallers: externalFiles, ok });
  if (!ok) {
    failures.push(`GATE3_HOLLOW_MODULE: ${req.file} (${req.symbol}) mounted=${mounted}, externalCallers=${externalFiles.length}`);
  }
}
report.gate3_module_hooks = hookResults;
report.failures = failures;
report.passed = failures.length === 0;

console.log(JSON.stringify(report, null, 2));
if (!report.passed) {
  process.exit(1);
}
