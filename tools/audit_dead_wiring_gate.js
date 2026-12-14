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

// ============================================================================
// GATE 4: Stage-1 75/75 De-Homogenization & Typo Hard Gate (M5_R14_STAGE1_DEHOMO)
// ============================================================================
try {
  const vm = require('vm');
  const g4Ctx = { window: {}, globalThis: {}, console, Math, Object, Array, Number, String, Boolean, RegExp, Set, Map };
  g4Ctx.window = g4Ctx; g4Ctx.globalThis = g4Ctx;
  vm.runInNewContext(byRel['dd_rpg/dd_heroes_db.js'], g4Ctx);
  vm.runInNewContext(byRel['dd_rpg/dd_evo_stage2_b1.js'], g4Ctx);
  vm.runInNewContext(byRel['dd_rpg/dd_evo_stage2_b2.js'], g4Ctx);
  vm.runInNewContext(byRel['dd_rpg/dd_evo_stage2_b3.js'], g4Ctx);
  vm.runInNewContext(byRel['dd_rpg/dd_skill_evolution.js'], g4Ctx);
  const roleSet = new Set();
  const mechTitleSet = new Set();
  const loopSet = new Set();
  const tradeSet = new Set();
  const forbiddenShells = ['破阵横扫', '暴伤处决', '易伤处决', '荆棘反震', '重伤禁疗', '疾风回响'];
  const forbiddenGeneric = ['暴击+10%', '暴伤+20%', '迅捷(+4速)', '单次基础伤害-5%'];
  const g4Errs = [];
  let checked75 = 0;
  for (const h of (g4Ctx.DD_HEROES || [])) {
    for (let s1 = 0; s1 < 5; s1++) {
      checked75++;
      const spec = g4Ctx.DDSkillEvolution.getStyleSpec(h.id, s1, null);
      const card = g4Ctx.DDSkillEvolution.getDoctrineBuildCard(h.id, s1, null);
      const hk = spec && spec.branchHook;
      if (!hk || !hk.roleTag || !hk.loopShort || !hk.tradeoffShort || !card || !card.ok) {
        g4Errs.push(`missing_hook:${h.id}_${s1}`);
        continue;
      }
      if (roleSet.has(hk.roleTag)) g4Errs.push(`dup_roleTag:${hk.roleTag}@${h.id}_${s1}`);
      roleSet.add(hk.roleTag);
      const mTitle = (String(hk.loopShort).match(/【([^】]+)】/) || [])[1] || '';
      if (!mTitle || mechTitleSet.has(mTitle)) g4Errs.push(`dup_or_empty_mechTitle:${mTitle}@${h.id}_${s1}`);
      mechTitleSet.add(mTitle);
      if (loopSet.has(hk.loopShort)) g4Errs.push(`dup_loopShort:${h.id}_${s1}`);
      loopSet.add(hk.loopShort);
      if (tradeSet.has(hk.tradeoffShort)) g4Errs.push(`dup_tradeoff:${h.id}_${s1}`);
      tradeSet.add(hk.tradeoffShort);
      const pDesc = (spec && spec.passive && spec.passive.desc) || '';
      const blob = hk.roleTag + '|' + hk.loopShort + '|' + hk.tradeoffShort + '|' + (card.summaryText || '') + '|' + pDesc;
      for (const fsName of forbiddenShells) {
        if (blob.includes(fsName)) g4Errs.push(`forbidden_shell:${fsName}@${h.id}_${s1}`);
      }
      for (const fg of forbiddenGeneric) {
        if (blob.includes(fg)) g4Errs.push(`forbidden_generic:${fg}@${h.id}_${s1}`);
      }
    }
  }
  const seSrc = byRel['dd_rpg/dd_skill_evolution.js'] || '';
  const suxSrc = byRel['dd_rpg/dd_sanctuary_ux.js'] || '';
  if (seSrc.includes('技结构重构') || seSrc.includes('技能构重构') || suxSrc.includes('技结构重构') || suxSrc.includes('技能构重构')) {
    g4Errs.push('typo_detected:技结构重构/技能构重构');
  }
  const ctSrc = byRel['dd_rpg/dd_combat_tooltip.js'] || '';
  if (!ctSrc.includes('evoKit.spec.branchHook')) {
    g4Errs.push('combat_tooltip_missing_branchHook_loopShort');
  }
  const _sampleHero = g4Ctx.recruitHeroInstance('grok_vamp', () => 0.5);
  for (let _s1 = 0; _s1 < 5; _s1++) {
    const _kp = g4Ctx.DDSkillEvolution.previewKitTransformation(_sampleHero, g4Ctx.DDSkillEvolution.getStyleSpec('grok_vamp', _s1, null));
    if (_kp && Array.isArray(_kp.items) && _kp.items.some(it => (it.changes || []).some(c => /struct_[a-z0-9_]+/i.test(c)))) {
      g4Errs.push(`raw_struct_id_leak:grok_vamp_${_s1}`);
    }
  }
  const s2SynSet = new Set();
  const forbiddenS2Shells = ['破晓联动【', '共鸣联动【', '疾风联动【', '不朽联动【', '深渊联动【'];
  let checkedS2 = 0;
  for (const h of (g4Ctx.DD_HEROES || [])) {
    for (let s2 = 0; s2 < 5; s2++) {
      checkedS2++;
      const sp2 = g4Ctx.DDSkillEvolution.getStyleSpec(h.id, 0, s2);
      const syn = sp2 && sp2.branchHook && sp2.branchHook.s2Synergy || '';
      if (!syn) { g4Errs.push(`missing_s2Synergy:${h.id}_${s2}`); continue; }
      if (s2SynSet.has(syn)) g4Errs.push(`dup_s2Synergy:${h.id}_${s2}`);
      s2SynSet.add(syn);
      for (const fs2 of forbiddenS2Shells) {
        if (syn.includes(fs2)) g4Errs.push(`forbidden_s2_shell:${fs2}@${h.id}_${s2}`);
      }
    }
  }
  // P0 Anti-Fluff Rectification: 75/75 tradeoffMods <-> tradeoffShort 1-to-1 parity + runtime combat check
  const VALID_ENGINE_EVO_MODS = new Set([
    'maxHp', 'maxHpPct', 'dodge', 'prot', 'spd', 'acc', 'dmgPct', 'crit', 'critDmg',
    'reactDmgPct', 'armorPen', 'statusPotency', 'procRate', 'skillHaste',
    'effectDurBonus', 'effectStackBonus', 'stressResist', 'stressTakenPct', 'healPct',
    'res_bleed', 'res_blight', 'res_burn', 'virtueBonus', 'goldBonusPct'
  ]);
  const STAT_LABELS = {
    spd: '速度', dodge: '闪避', prot: '护甲', maxHpPct: '最大生命', acc: '命中',
    dmgPct: '直伤', crit: '暴击', critDmg: '暴伤', stressResist: '压抗',
    stressTakenPct: '受压', healPct: '治疗效果', res_bleed: '流血抗性',
    res_blight: '腐蚀抗性', res_burn: '灼烧抗性'
  };
  let tradeoffParityPass = 0;
  for (const h of (g4Ctx.DD_HEROES || [])) {
    const s1List = g4Ctx.DDSkillEvolution.getHeroStage1List(h.id) || [];
    for (let s1 = 0; s1 < 5; s1++) {
      const uCard = g4Ctx.DDSkillEvolution.getUniqueStage1Card(h.id, s1);
      const sp1 = g4Ctx.DDSkillEvolution.getStyleSpec(h.id, s1, null);
      const sp2 = g4Ctx.DDSkillEvolution.getStyleSpec(h.id, s1, 0);
      const baseMods = (s1List[s1] && s1List[s1].passive && s1List[s1].passive.mods) || {};
      const tMods = uCard && uCard.tradeoffMods;
      if (!tMods || typeof tMods !== 'object' || Object.keys(tMods).length === 0) {
        g4Errs.push(`missing_tradeoffMods:${h.id}_${s1}`);
        continue;
      }
      let okThis = true;
      for (const [mk, mv] of Object.entries(tMods)) {
        if (!VALID_ENGINE_EVO_MODS.has(mk)) {
          g4Errs.push(`invalid_engine_mod:${mk}@${h.id}_${s1}`);
          okThis = false;
        }
        if (typeof mv !== 'number' || !Number.isFinite(mv) || (mk === 'stressTakenPct' ? mv <= 0 : mv >= 0)) {
          g4Errs.push(`invalid_tradeoff_sign:${mk}=${mv}@${h.id}_${s1}`);
          okThis = false;
        }
        const lbl = STAT_LABELS[mk];
        const expectedTok = mk === 'stressTakenPct' ? `+${mv}%` : `${mv}`;
        if (lbl && !String(uCard.tradeoffShort || '').includes(lbl)) {
          g4Errs.push(`tradeoff_label_mismatch:${lbl}@${h.id}_${s1}`);
          okThis = false;
        }
        if (!String(uCard.tradeoffShort || '').includes(expectedTok)) {
          g4Errs.push(`tradeoff_num_mismatch:${expectedTok}@${h.id}_${s1}`);
          okThis = false;
        }
        const expectedVal = (baseMods[mk] || 0) + mv;
        if ((sp1.passive.mods[mk] || 0) !== expectedVal) {
          g4Errs.push(`s1_spec_mod_drift:${mk}@${h.id}_${s1}`);
          okThis = false;
        }
        if ((sp2.passive.mods[mk] || 0) !== expectedVal) {
          g4Errs.push(`s2_spec_mod_drift:${mk}@${h.id}_${s1}`);
          okThis = false;
        }
      }
      if (okThis) tradeoffParityPass++;
    }
    const rec = g4Ctx.DDSkillEvolution.recommendBestDoctrineForHero(h.id, [], { difficulty: 'champion' });
    if (!rec || !rec.best || !rec.best.roleTag || !rec.best.tradeoffMods) {
      g4Errs.push(`recommend_failed:${h.id}`);
    }
  }
  if (seSrc.includes('mech.tradeoffMods')) {
    g4Errs.push('legacy_mech_tradeoffMods_still_present');
  }
  const recSlice = seSrc.slice(seSrc.indexOf('function recommendBestDoctrineForHero'), seSrc.indexOf('function evaluateDoctrineEquipmentSynergy'));
  if (recSlice.includes('DOCTRINE_MECHANICS') || recSlice.includes('medic_sanctuary')) {
    g4Errs.push('legacy_recommend_doctrine_mechanics_still_present');
  }
  // Runtime combat verification: ensure createCombatState applies uCard.tradeoffMods to combat hero
  let runtimeTradeoffApplied = false;
  try {
    const _ceSrc = byRel['dd_rpg/dd_combat_engine.js'];
    if (_ceSrc) {
      const _rtCtx = g4Ctx;
      vm.runInContext(_ceSrc, _rtCtx, { filename: 'dd_combat_engine.js' });
      const _vampBase = _rtCtx.recruitHeroInstance('grok_vamp', () => 0.5);
      const _vampEvo = _rtCtx.recruitHeroInstance('grok_vamp', () => 0.5);
      _vampEvo.skillEvolution = { stage: 1, s1Idx: 0, s2Idx: null }; // grok_vamp_0: { healPct: -18 }
      const _st = _rtCtx.DDCombat.createCombatState({ heroesCfg: [_vampBase, _vampEvo], enemyTemplates: [] });
      const _chBase = _st && _st.heroes && _st.heroes[0];
      const _chEvo = _st && _st.heroes && _st.heroes[1];
      const _spec0 = _rtCtx.DDSkillEvolution.getStyleSpec('grok_vamp', 0, null);
      if (_chBase && _chEvo && _spec0 && _chEvo.healPctBonus === (_spec0.passive.mods.healPct || 0) && (_chEvo.healPctBonus - _chBase.healPctBonus) === -18) {
        runtimeTradeoffApplied = true;
      } else {
        g4Errs.push(`runtime_combat_tradeoff_not_applied:base=${_chBase && _chBase.healPctBonus},evo=${_chEvo && _chEvo.healPctBonus}`);
      }
    }
  } catch (rtErr) {
    g4Errs.push(`runtime_combat_tradeoff_exc:${rtErr.message}`);
  }

  report.gate4_stage1_dehomo = {
    checked: checked75,
    uniqueRoleTags: roleSet.size,
    uniqueMechTitles: mechTitleSet.size,
    uniqueLoops: loopSet.size,
    uniqueTradeoffs: tradeSet.size,
    checkedStage2: checkedS2,
    uniqueStage2Synergies: s2SynSet.size,
    tradeoffParityPass,
    runtimeTradeoffApplied,
    ok: checked75 === 75 && checkedS2 === 75 && s2SynSet.size === 75 && tradeoffParityPass === 75 && runtimeTradeoffApplied && g4Errs.length === 0,
    errors: g4Errs.slice(0, 20),
  };
  if (!report.gate4_stage1_dehomo.ok) {
    failures.push(`GATE4_STAGE1_DEHOMO_FAILED: checked=${checked75}, roleTags=${roleSet.size}, mechTitles=${mechTitleSet.size}, loops=${loopSet.size}, tradeoffs=${tradeSet.size}, errs=${g4Errs.slice(0, 5).join('; ')}`);
  }
} catch (e) {
  failures.push(`GATE4_STAGE1_DEHOMO_EXC: ${e.message}`);
}
// END_GATE_4
// === GATE_5_VISUAL_10FIXES ===
try {
  const vErrs = [];
  const _appMainP = path.join(report.repo, 'dd_rpg', 'dd_app_main.bundle.js');
  const idxSrc = fs.readFileSync(path.join(report.repo, 'index.html'), 'utf8') + (fs.existsSync(_appMainP) ? '\n' + fs.readFileSync(_appMainP, 'utf8') : '');
  const cssSrc = fs.readFileSync(path.join(report.repo, 'dd_rpg', 'dd_base.css'), 'utf8');
  const rigSrc = fs.readFileSync(path.join(report.repo, 'dd_rpg', 'dd_dd_rig_engine.js'), 'utf8');
  const pjSrc = fs.readFileSync(path.join(report.repo, 'dd_rpg', 'dd_puppet_juice.js'), 'utf8');
  const bpSrc = fs.readFileSync(path.join(report.repo, 'dd_rpg', 'dd_battlefield_primitives.js'), 'utf8');
  const b1Src = fs.readFileSync(path.join(report.repo, 'dd_rpg', 'dd_b1_rework_whale_dragon.js'), 'utf8');
  if (!idxSrc.includes('liveRect.width < 4') || !idxSrc.includes('data-vfx-uid')) vErrs.push('missing_live_dom_vfx_guard');
  if (!idxSrc.includes('unit-footer-badges') || !cssSrc.includes('P0_VISUAL_10FIXES_LAYOUT_VFX_ANCHOR')) vErrs.push('missing_aligned_footer_badges');
  if (!rigSrc.includes('dd-keypose-active')) vErrs.push('missing_keypose_double_sprite_guard');
  if (!pjSrc.includes("'act-move-fwd'") || !pjSrc.includes('el.style.left')) vErrs.push('missing_post_displacement_drift_reset');
  if (!bpSrc.includes('滞空(挡近战×') || !b1Src.includes('if (isAir) return null;')) vErrs.push('missing_airborne_badge_dedup');
  report.gate5_visual_10fixes = { ok: vErrs.length === 0, errors: vErrs };
  if (vErrs.length) failures.push('GATE5_VISUAL_10FIXES_FAILED: ' + vErrs.join(','));
} catch (e) {
  failures.push('GATE5_VISUAL_10FIXES_EXC: ' + e.message);
}


report.failures = failures;
report.passed = failures.length === 0;

console.log(JSON.stringify(report, null, 2));
if (!report.passed) {
  process.exit(1);
}
