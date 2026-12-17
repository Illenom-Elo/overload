#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT, 'chibi-dungeon', 'dd_rpg', 'dd_heroes_db.js');
const CORE_BUNDLE = path.join(ROOT, 'chibi-dungeon', 'dd_rpg', 'dd_core_data.bundle.js');
const APP_BUNDLE = path.join(ROOT, 'chibi-dungeon', 'dd_rpg', 'dd_app_main.bundle.js');

function loadHeroes(filePath) {
  const ctx = { console, Math, Date, JSON, Object, Array, Number, String, Boolean };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(fs.readFileSync(filePath, 'utf8'), ctx);
  const sweepPath = path.join(ROOT, 'chibi-dungeon', 'dd_rpg', 'dd_r86_primitives_sfx_sweep.js');
  if (fs.existsSync(sweepPath)) vm.runInNewContext(fs.readFileSync(sweepPath, 'utf8'), ctx);
  return ctx.DD_HEROES || [];
}

const BANNED_PATTERNS = [
  { name: 'turn_abbr_nT', re: /\d+T/ },
  { name: 'english_DoT', re: /\bDoT\b/i },
  { name: 'telegraph_stat_abbr', re: /[+-]\d+(?:压|甲|命|闪|速|伤)(?![害力率值防避])/ },
  { name: 'telegraph_mark_pierce', re: /标穿甲|降甲闪|拉晕衰变|自闪-|全-\d+压|净DoT|无甲神罚|抽蓄潮|破隐再\+|未标-|自承\+|友\+\d+甲/ },
  { name: 'telegraph_cd', re: /\bCD\d+/ },
];

const failures = [];
const heroes = loadHeroes(DB_PATH);
if (heroes.length !== 12) {
  failures.push(`expected_12_heroes_got_${heroes.length}`);
}

let skillCount = 0;
let passiveCount = 0;
let skMin = 999, skMax = 0, fpMin = 999, fpMax = 0;

for (const h of heroes) {
  const fp = h.fixedPassive || {};
  const fpDesc = String(fp.desc || '').trim();
  passiveCount++;
  fpMin = Math.min(fpMin, fpDesc.length);
  fpMax = Math.max(fpMax, fpDesc.length);
  if (fpDesc.length < 16 || fpDesc.length > 58) {
    failures.push(`passive_len_out_of_range:${h.id}:${fpDesc.length}:${fpDesc}`);
  }
  for (const pat of BANNED_PATTERNS) {
    if (pat.re.test(fpDesc)) {
      failures.push(`passive_banned_${pat.name}:${h.id}:${fpDesc}`);
    }
  }

  for (const sk of (h.skills || [])) {
    skillCount++;
    const desc = String(sk.desc || '').trim();
    skMin = Math.min(skMin, desc.length);
    skMax = Math.max(skMax, desc.length);
    if (desc.length < 16 || desc.length > 58) {
      failures.push(`skill_len_out_of_range:${h.id}.${sk.id}:${desc.length}:${desc}`);
    }
    for (const pat of BANNED_PATTERNS) {
      if (pat.re.test(desc)) {
        failures.push(`skill_banned_${pat.name}:${h.id}.${sk.id}:${desc}`);
      }
    }
  }
}

if (skillCount !== 60) failures.push(`expected_60_skills_got_${skillCount}`);
if (passiveCount !== 12) failures.push(`expected_12_passives_got_${passiveCount}`);

// Verify bundle parity
const coreBundleSrc = fs.readFileSync(CORE_BUNDLE, 'utf8');
for (const h of heroes) {
  if (!coreBundleSrc.includes(h.fixedPassive.desc)) {
    failures.push(`bundle_missing_passive_desc:${h.id}`);
  }
  for (const sk of (h.skills || [])) {
    if (!coreBundleSrc.includes(sk.desc)) {
      failures.push(`bundle_missing_skill_desc:${h.id}.${sk.id}`);
    }
  }
}

const appBundleSrc = fs.readFileSync(APP_BUNDLE, 'utf8');
if (!appBundleSrc.includes('window.DDFormatSkillDescHtml')) {
  failures.push('app_bundle_missing_DDFormatSkillDescHtml');
}
if (appBundleSrc.includes('`伤${s.dmgMin}-${s.dmgMax}`') || appBundleSrc.includes('`CD${s.cooldown}`')) {
  failures.push('app_bundle_still_has_telegraph_hud_meta');
}

const result = {
  ok: failures.length === 0,
  heroes: heroes.length,
  passives: passiveCount,
  skills: skillCount,
  passive_len_range: [fpMin, fpMax],
  skill_len_range: [skMin, skMax],
  failures,
};
console.log(JSON.stringify(result, null, 2));
if (failures.length > 0) process.exit(1);
