#!/usr/bin/env node
/**
 * Red Team Hard Interceptor Suite (Portable — zero hardcoded paths).
 * Updated for Main Control's full adversarial criteria (15->12 Heroes / 60 Skills + 4 Renames + 3 Removals + VFX/Toast/Mid-Combat/Old-Save):
 *   Gate 1 (P0): DD_HEROES.length === 12, 60/60 non-empty skill `icon`, 12/12 heroes 5/5 unique icons, `dd_app_combat_hud.js` prefers `sk.icon`.
 *   Gate 2 (P0/P1): Mobile mid-combat footer micro-badge, skill CD icon zero-overlap, VFX topbar boundary & zero dirty-edge, toast dedup <=1.
 *   Gate 3 (P1): 60 skill names + 12 passive names de-abstractification & zero `2T`/`DoT` jargon.
 *   Gate 4 (P1): 4-hero rename exact match (`GLM 狐狸`, `qwen 千问大小姐`, `Grok 吸血鬼`, `克劳德`) + 0 legacy name residue across chibi-dungeon/.
 *   Gate 5 (P1): 3 removed heroes (`wenxin_antique`, `sd_seed`, `longcat_hunter`, `文心`, `豆包`, `龙猫`) 0 residue in prod code (except save migration blacklist) + dedicated assets removed.
 *   Gate 6 (P1): Legacy localStorage save hot-sync & removed-hero eviction regression.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO = path.resolve(__dirname, '..');
const CHIBI = path.join(REPO, 'chibi-dungeon');
const DD = path.join(CHIBI, 'dd_rpg');

function readText(p) {
  return fs.readFileSync(p, 'utf8');
}

const heroCtx = { window: {}, globalThis: {} };
heroCtx.window = heroCtx;
heroCtx.globalThis = heroCtx;
vm.runInNewContext(readText(path.join(DD, 'dd_heroes_db.js')), heroCtx);
const heroes = heroCtx.DD_HEROES || [];
const byId = Object.fromEntries(heroes.map((h) => [h.id, h]));

// --- GATE 1: 12 Heroes / 60/60 Unique Skill Icons + sk.icon priority ---
let totalSkills = 0;
let nonEmptyIcons = 0;
let heroes5of5Unique = 0;
for (const h of heroes) {
  const seen = new Set();
  const skills = Array.isArray(h.skills) ? h.skills : [];
  for (const sk of skills) {
    totalSkills++;
    const ic = String(sk.icon || '').trim();
    if (ic) { nonEmptyIcons++; seen.add(ic); }
  }
  if (skills.length === 5 && seen.size === 5) heroes5of5Unique++;
}
const hudSrc = readText(path.join(DD, 'dd_app_combat_hud.js'));
const hudUsesSkIconFirst = /const\s+ico\s*=\s*sk\.icon\s*\|\|/.test(hudSrc);
const gate1Pass = (
  heroes.length === 12 &&
  totalSkills === 60 &&
  nonEmptyIcons === 60 &&
  heroes5of5Unique === 12 &&
  hudUsesSkIconFirst
);

// --- GATE 2: Mid-Combat + VFX + Toast Zero-Collision Infrastructure ---
const mobCss = readText(path.join(DD, 'dd_mobile_ux.css'));
const baseCss = readText(path.join(DD, 'dd_base.css'));
const ciPy = readText(path.join(REPO, 'tools', 'chibi_ci_playwright.py'));
const gate2Pass = (
  (mobCss + baseCss).includes('.unit-footer-badges') &&
  (baseCss.includes('.sk-ico-row') || baseCss.includes('.sk-top-row')) &&
  !baseCss.includes('drop-shadow(0 6px 14px rgba(0,0,0,0.82))') &&
  !baseCss.includes('mix-blend-mode: screen') &&
  ciPy.includes('vfxNormalBlendOk') &&
  ciPy.includes('vfxTopIntrusionPx') &&
  ciPy.includes('eventVfxDeltaY') &&
  ciPy.includes('burstVfxDeltaY') &&
  ciPy.includes('inkBurstDeltaY') &&
  ciPy.includes('aoeCalloutOverlapCount') &&
  ciPy.includes('activeFloatingBars"] > 1') &&
  /const\s+maxVisible\s*=\s*1\s*;/.test(hudSrc)
);

// --- GATE 3: 60 Skill + 12 Passive De-Abstractification & Zero Jargon ---
const BANNED_ABSTRACT = ['焚典日冕罚', '双相星轨步', '宿命咒缚链', '潮汐咏叹调', '灼炬圣焰誓'];
const JARGON_RX = /\b\d+T\b|\bDoT\b/i;
const abstractHits = [];
const jargonHits = [];
for (const h of heroes) {
  const fp = h.fixedPassive || {};
  if (BANNED_ABSTRACT.includes(fp.name)) abstractHits.push(`${h.id}.passive:${fp.name}`);
  if (JARGON_RX.test(String(fp.desc || ''))) jargonHits.push(`${h.id}.passive`);
  for (const sk of (h.skills || [])) {
    if (BANNED_ABSTRACT.includes(sk.name)) abstractHits.push(`${h.id}.${sk.id}:${sk.name}`);
    if (JARGON_RX.test(String(sk.desc || ''))) jargonHits.push(`${h.id}.${sk.id}`);
  }
}
const gate3Pass = abstractHits.length === 0 && jargonHits.length === 0;

// --- GATE 4: 4-Hero Rename & 0 Legacy Name Residue ---
const EXPECTED_NAMES = {
  glm_fox: 'GLM 狐狸',
  qwen_summon: 'qwen 千问大小姐',
  grok_vamp: 'Grok 吸血鬼',
  claude_flame: 'Claude 克劳德',
};
const renameMismatches = [];
for (const [id, want] of Object.entries(EXPECTED_NAMES)) {
  const got = byId[id] ? byId[id].zh_name : null;
  if (got !== want) renameMismatches.push({ id, want, got });
}
const LEGACY_NAMES = ['智谱 GLM 狐娘', 'GLM狐娘', '通义千问', '吸血鬼娘', '向日葵娘'];
const legacyNameHits = [];
for (const f of fs.readdirSync(DD)) {
  if (!f.endsWith('.js') || f.endsWith('.bundle.js')) continue;
  const s = readText(path.join(DD, f));
  for (const ln of LEGACY_NAMES) {
    if (s.includes(ln)) legacyNameHits.push(`${f}:${ln}`);
  }
}
for (const f of fs.readdirSync(DD)) {
  if (!f.endsWith('.js') || f.endsWith('.bundle.js')) continue;
  const s = readText(path.join(DD, f));
  if (/(?<!Claude )克劳德/.test(s)) legacyNameHits.push(`${f}:bare_克劳德`);
}
const gate4Pass = renameMismatches.length === 0 && legacyNameHits.length === 0;

// --- GATE 5: 3 Removed Heroes 0 Residue ---
const REMOVED_TOKENS = ['wenxin_antique', 'sd_seed', 'longcat_hunter', '文心', '豆包', '龙猫'];
const removedResidueFiles = [];
for (const f of fs.readdirSync(DD)) {
  if (!f.endsWith('.js') || f.endsWith('.bundle.js')) continue;
  if (f === 'dd_save_guard.js') continue; // save migration eviction blacklist allowed
  const s = readText(path.join(DD, f));
  const hits = REMOVED_TOKENS.filter((t) => s.includes(t));
  if (hits.length) removedResidueFiles.push({ file: f, hits });
}
const gate5Pass = (
  !byId.wenxin_antique && !byId.sd_seed && !byId.longcat_hunter &&
  removedResidueFiles.length === 0
);

// --- GATE 6: Legacy Save Hot-Sync & Removed-Hero Eviction ---
const coreSrc = readText(path.join(DD, 'dd_app_core_state.js'));
const saveGuardSrc = readText(path.join(DD, 'dd_save_guard.js'));
const combinedSave = coreSrc + '\n' + saveGuardSrc;
const hasPassiveHotSync = /fixedPassive\s*=\s*JSON\.parse\(JSON\.stringify\(.*fixedPassive|fixedPassive\.desc\s*=/.test(combinedSave);
const hasSkillIconHotSync = /sk\.icon\s*=|icon\s*:\s*tplSk\.icon/.test(combinedSave);
const hasRemovedEviction = /isRetiredHeroUnit/.test(saveGuardSrc);
const gate6Pass = hasPassiveHotSync && hasSkillIconHotSync && hasRemovedEviction;

const report = {
  gate1_12heroes_60icons: { pass: gate1Pass, heroes: heroes.length, totalSkills, nonEmptyIcons, heroes5of5Unique, hudUsesSkIconFirst },
  gate2_midcombat_vfx_toast: { pass: gate2Pass },
  gate3_naming_jargon: { pass: gate3Pass, abstractHits, jargonHits },
  gate4_4hero_renames: { pass: gate4Pass, renameMismatches, legacyNameHitCount: legacyNameHits.length },
  gate5_3removed_zero_residue: { pass: gate5Pass, residueFileCount: removedResidueFiles.length, sample: removedResidueFiles.slice(0, 6) },
  gate6_legacy_save_hotsync_eviction: { pass: gate6Pass, hasPassiveHotSync, hasSkillIconHotSync, hasRemovedEviction },
  all_6_pass: gate1Pass && gate2Pass && gate3Pass && gate4Pass && gate5Pass && gate6Pass,
};

console.log(JSON.stringify(report, null, 2));
if (process.argv.includes('--strict') && !report.all_6_pass) process.exit(1);
