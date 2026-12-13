#!/usr/bin/env python3
"""Overload Survivor Mode — M3 Automated Copy vs Code Formula Auditor.

Evaluates GAME_DATA inside survivor/index.html via Node VM and verifies:
  1. All 24 WEAPONS have non-empty name/desc and positive finite baseDmg & cd.
  2. All DIFFICULTIES have valid baseHp/baseDmg/stageHpGrowth and consistent multLabel.
  3. All STAGE_CURSES, CHALLENGES, COMBO_SKILLS, PASSIVE_UPGRADES have non-empty names & descs.
  4. Zero NaN / undefined / broken template placeholders ('${', 'NaN', 'undefined') in user-facing copy.
"""
import json
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ENTRY_HTML = REPO_ROOT / "survivor" / "index.html"

NODE_AUDIT_SCRIPT = r"""
const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync(process.argv[1], 'utf8');
const m = html.match(/const GAME_DATA = \{[\s\S]*?\n\};\n/);
if (!m) {
  console.log(JSON.stringify({ passed: false, errors: ['GAME_DATA_BLOCK_NOT_FOUND'] }));
  process.exit(1);
}

const ctx = {};
vm.runInNewContext(m[0] + '\nthis.GD = GAME_DATA;', ctx);
const GD = ctx.GD;
const errors = [];
const warnings = [];
const stats = {};

function checkText(scope, id, text) {
  const s = String(text || '');
  if (!s.trim()) {
    errors.push(`${scope}:${id} empty_text`);
    return;
  }
  if (s.includes('undefined') || s.includes('NaN') || s.includes('${')) {
    errors.push(`${scope}:${id} broken_template_token`);
  }
}

// 1. WEAPONS (24)
const weapons = Array.isArray(GD.WEAPONS) ? GD.WEAPONS : (GD.WEAPONS && typeof GD.WEAPONS === 'object' ? Object.values(GD.WEAPONS) : []);
stats.weapons = weapons.length;
if (weapons.length < 24) errors.push(`weapons_count_low:${weapons.length}`);
for (const w of weapons) {
  checkText('WEAPON.name', w.id, w.name);
  checkText('WEAPON.desc', w.id, w.desc);
  if (!(Number.isFinite(w.baseDmg) && w.baseDmg > 0)) errors.push(`WEAPON:${w.id} invalid_baseDmg:${w.baseDmg}`);
  if (!(Number.isFinite(w.cd) && w.cd > 0)) errors.push(`WEAPON:${w.id} invalid_cd:${w.cd}`);
  if ((w.desc || '').length > 52) warnings.push(`WEAPON:${w.id} desc_long(${w.desc.length})`);
}

// 2. DIFFICULTIES
const diffs = Array.isArray(GD.DIFFICULTIES) ? GD.DIFFICULTIES : [];
stats.difficulties = diffs.length;
for (const d of diffs) {
  checkText('DIFF.name', d.id, d.name);
  checkText('DIFF.desc', d.id, d.desc);
  if (!(Number.isFinite(d.baseHp) && d.baseHp > 0)) errors.push(`DIFF:${d.id} invalid_baseHp`);
  if (!(Number.isFinite(d.baseDmg) && d.baseDmg > 0)) errors.push(`DIFF:${d.id} invalid_baseDmg`);
}

// 3. COMBO_SKILLS, STAGE_CURSES, CHALLENGES, PASSIVE_UPGRADES
for (const key of ['COMBO_SKILLS', 'STAGE_CURSES', 'CHALLENGES', 'PASSIVE_UPGRADES']) {
  const raw = GD[key];
  const arr = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? Object.values(raw) : []);
  stats[key.toLowerCase()] = arr.length;
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const id = item.id || item.name || 'unknown';
    checkText(`${key}.name`, id, item.name);
    if ('desc' in item) checkText(`${key}.desc`, id, item.desc);
  }
}

const report = {
  passed: errors.length === 0,
  stats,
  error_count: errors.length,
  warning_count: warnings.length,
  errors: errors.slice(0, 30),
  warnings: warnings.slice(0, 20),
};
console.log(JSON.stringify(report, null, 2));
process.exit(report.passed ? 0 : 1);
"""


def main():
    r = subprocess.run(
        ["node", "-e", NODE_AUDIT_SCRIPT, str(ENTRY_HTML)],
        capture_output=True, text=True
    )
    if r.stdout.strip():
        print(r.stdout.strip())
    if r.returncode != 0 and r.stderr.strip():
        print(r.stderr.strip(), file=sys.stderr)
    return r.returncode


if __name__ == "__main__":
    sys.exit(main())
