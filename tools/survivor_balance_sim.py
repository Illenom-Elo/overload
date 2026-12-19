#!/usr/bin/env python3
"""Overload Survivor Mode — M9-C2 Multi-Tick Weapon, Zone/DoT, Chain, Archetype & Curse Balance Simulator.

Evaluates all 24 base weapons (accurately modeling projectiles, chain bounces,
melee/blast AoE sweeps, orbiting contact uptime, piercing beams, and persistent
duration/summon zones), 10 STAGE_CURSES, and 48 COMBO_SKILLS from GAME_DATA.
"""
import json
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ENTRY_HTML = REPO_ROOT / "survivor" / "index.html"

NODE_SIM_SCRIPT = r"""
const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync(process.argv[1], 'utf8');
const gdMatch = html.match(/const GAME_DATA = \{[\s\S]*?\n\};\n/);
if (!gdMatch) {
  console.log(JSON.stringify({ passed: false, error: 'GAME_DATA_NOT_FOUND' }));
  process.exit(1);
}

const ctx = {};
vm.runInNewContext(gdMatch[0] + '\nthis.GD = GAME_DATA;', ctx);
const GD = ctx.GD;

const weapons = Array.isArray(GD.WEAPONS) ? GD.WEAPONS : Object.values(GD.WEAPONS || {});
const curses = Array.isArray(GD.STAGE_CURSES) ? GD.STAGE_CURSES : Object.values(GD.STAGE_CURSES || {});
const combos = Array.isArray(GD.COMBO_SKILLS) ? GD.COMBO_SKILLS : Object.values(GD.COMBO_SKILLS || {});

const rows = [];
const invalid = [];
const byTag = {};

for (const w of weapons) {
  const dmg = Number(w.baseDmg);
  const cd = Number(w.cd);
  const count = Math.max(1, Number(w.count || 1));
  const pierce = Math.max(1, Number(w.pierce || 1));
  const bounces = Math.max(0, Number(w.bounces || w.chains || 0));
  const radius = Number(w.radius || 0);
  const duration = Number(w.duration || 0);
  const tags = Array.isArray(w.tags) ? w.tags : [];

  if (!Number.isFinite(dmg) || dmg <= 0 || !Number.isFinite(cd) || cd <= 0) {
    invalid.push(w.id || w.name);
    continue;
  }

  const isZoneOrSummon = duration > 0 || w.id === 'nanite_cloud' || tags.includes('召唤');
  const isBeam = tags.includes('射线');
  const isOrbit = tags.includes('环绕') && !tags.includes('范围');
  const isChain = bounces > 0 || tags.includes('连锁');

  let effectiveSingleDps = (dmg * count) / cd;
  let hordeMult = Math.min(4.2, 1 + (pierce - 1) * 0.45);
  let model = 'projectile';

  if (isZoneOrSummon) {
    const activeDur = duration > 0 ? duration : 2.5;
    const ticksPerCast = Math.max(2.2, activeDur / 0.55);
    effectiveSingleDps = (dmg * count * ticksPerCast) / cd;
    hordeMult = Math.min(4.2, 1.5 + (radius / 70));
    model = 'zone_summon';
  } else if (isBeam) {
    effectiveSingleDps = (dmg * count * 1.8) / cd;
    hordeMult = Math.min(4.2, 2.2 + (radius / 85));
    model = 'beam';
  } else if (isOrbit) {
    effectiveSingleDps = ((dmg * count) / cd) * 0.35;
    hordeMult = 2.2;
    model = 'orbit';
  } else if (isChain) {
    hordeMult = Math.min(4.8, 1 + Math.max(3, bounces) * 0.85);
    model = 'chain';
  } else if (tags.includes('范围') || radius >= 60) {
    hordeMult = Math.max(hordeMult, Math.min(4.0, 1.8 + radius / 95));
    model = 'aoe_burst';
  }

  const hordeDps = effectiveSingleDps * hordeMult;
  const row = {
    id: w.id,
    name: w.name,
    tags,
    model,
    singleDps: Number(effectiveSingleDps.toFixed(1)),
    hordeDps: Number(hordeDps.toFixed(1))
  };
  rows.push(row);

  for (const t of tags) {
    if (!byTag[t]) byTag[t] = [];
    byTag[t].push(row.hordeDps);
  }
}

rows.sort((a, b) => b.hordeDps - a.hordeDps);
const avgHordeDps = rows.reduce((s, r) => s + r.hordeDps, 0) / Math.max(1, rows.length);
const top = rows[0] || null;
const bottom = rows[rows.length - 1] || null;
const ratio = (top && bottom && bottom.hordeDps > 0) ? Number((top.hordeDps / bottom.hordeDps).toFixed(2)) : 0;

const archetypeSummary = {};
for (const [tag, vals] of Object.entries(byTag)) {
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  archetypeSummary[tag] = { count: vals.length, avg_horde_dps: Number(avg.toFixed(1)) };
}

const report = {
  passed: invalid.length === 0 && rows.length >= 24 && curses.length >= 10 && combos.length >= 48 && ratio > 0 && ratio <= 12.0,
  weapons_evaluated: rows.length,
  curses_evaluated: curses.length,
  combos_evaluated: combos.length,
  invalid_weapons: invalid,
  avg_horde_dps: Number(avgHordeDps.toFixed(1)),
  max_to_min_horde_ratio: ratio,
  archetype_summary: archetypeSummary,
  top3: rows.slice(0, 3),
  bottom3: rows.slice(-3)
};
console.log(JSON.stringify(report, null, 2));
process.exit(report.passed ? 0 : 1);
"""


def main():
    if "--matrix30" in sys.argv:
        sim30 = Path(__file__).resolve().parent / "survivor_headless_30run_sim.py"
        r30 = subprocess.run([sys.executable, str(sim30)], capture_output=True, text=True)
        if r30.stdout.strip():
            print(r30.stdout.strip())
        if r30.returncode != 0 and r30.stderr.strip():
            print(r30.stderr.strip(), file=sys.stderr)
        return r30.returncode
    r = subprocess.run(["node", "-e", NODE_SIM_SCRIPT, str(ENTRY_HTML)], capture_output=True, text=True)
    if r.stdout.strip():
        print(r.stdout.strip())
    if r.returncode != 0 and r.stderr.strip():
        print(r.stderr.strip(), file=sys.stderr)
    return r.returncode


if __name__ == "__main__":
    sys.exit(main())
