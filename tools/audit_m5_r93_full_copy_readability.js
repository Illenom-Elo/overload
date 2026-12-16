#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DD_RPG = path.join(ROOT, 'chibi-dungeon', 'dd_rpg');

const TARGET_FILES = [
  'dd_heroes_db.js',
  'dd_r86_primitives_sfx_sweep.js',
  'dd_skill_evolution.js',
  'dd_hero_evo_matrix.js',
  'dd_evo_stage2_b3.js',
  'dd_reactions.js',
  'dd_relic_mechs.js',
  'dd_set_mechs.js',
  'dd_unique_gear_ac.js',
  'dd_unique_gear_cm.js',
  'dd_unique_gear_me.js',
  'dd_unique_gear_med.js',
  'dd_unique_gear_nf.js',
  'dd_unique_gear_rlyeh.js',
  'dd_unique_gear_yomi.js',
  'dd_boss_unique_mechs_p1.js',
  'dd_boss_unique_mechs_p2.js',
  'dd_boss_ai_mechs.js',
  'dd_boss_phase2_dewater.js',
  'dd_mob_primitives_declone.js',
  'dd_monster_region_dewater.js',
  'dd_monsters_db.js',
  'dd_combat_engine.js',
];

const STR_RE = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;
const CJK_RE = /[\u4e00-\u9fa5]/;
const BANNED_RE = /\d+T(?![A-Za-z0-9_])|\bDoT\b|\bCD\s*\d+/i;

const failures = [];
let filesChecked = 0;

for (const fname of TARGET_FILES) {
  const full = path.join(DD_RPG, fname);
  if (!fs.existsSync(full)) {
    failures.push(`missing_file:${fname}`);
    continue;
  }
  filesChecked++;
  const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue;
    let m;
    STR_RE.lastIndex = 0;
    while ((m = STR_RE.exec(lines[i])) !== null) {
      const inner = m[0].slice(1, -1);
      if (CJK_RE.test(inner) && BANNED_RE.test(inner)) {
        failures.push(`${fname}:L${i + 1}:${inner.slice(0, 90)}`);
      }
    }
  }
}

const appMain = fs.readFileSync(path.join(DD_RPG, 'dd_app_main.bundle.js'), 'utf8');
if (!appMain.includes('formatSkillDescHtml(evoPassive.desc)')) {
  failures.push('missing_evo_passive_highlight_in_paperdoll');
}
if (!appMain.includes('DDFormatSkillDescHtml(hudEvo.passive.desc)')) {
  failures.push('missing_evo_passive_highlight_in_combat_hud');
}

console.log(JSON.stringify({
  ok: failures.length === 0,
  filesChecked,
  failuresCount: failures.length,
  failures: failures.slice(0, 20),
}, null, 2));

if (failures.length > 0) process.exit(1);
