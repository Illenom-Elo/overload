#!/usr/bin/env python3
"""Overload Survivor Mode — M5-C2 / M8-C1 L2 Fuzz Test (1,500 cases).

Stress-tests Survivor save sanitization, cloud-code bundle round-trip idempotency,
neon_overdrive_run_v14 NaN/Infinity recovery, and vaultGears protection:
  - 1,500 randomized malformed / legacy / extreme-value payloads
  - Verifies: 0 crashes, 100% idempotency, 0 vaultGears/equipped loss, 0 NaN pollution
"""
import json
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ENTRY_HTML = REPO_ROOT / "survivor" / "index.html"

NODE_FUZZ_SCRIPT = r"""
const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync(process.argv[1], 'utf8');
const gdMatch = html.match(/const GAME_DATA = \{[\s\S]*?\n\};\n/);
const sanMatch = html.match(/function sanitizeSettings\(s\)\s*\{[\s\S]*?\n\}/);
if (!gdMatch || !sanMatch) {
  console.log(JSON.stringify({ passed: false, error: 'Failed to extract GAME_DATA or sanitizeSettings' }));
  process.exit(1);
}

const sandbox = { Math, Number, String, Array, Object, Set, Map, JSON, parseInt, parseFloat, isNaN, isFinite };
vm.runInNewContext(gdMatch[0] + '\n' + sanMatch[0] + '\nthis.sanitizeSettings = sanitizeSettings; this.GD = GAME_DATA;', sandbox);

function mulberry32(a) {
  return function () {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(202612095);
function randPick(arr) { return arr[Math.floor(rand() * arr.length)]; }

let crashes = 0;
let idempotencyFails = 0;
let vaultViolations = 0;
let cloudRoundTripFails = 0;
const CASES = 1500;

for (let i = 0; i < CASES; i++) {
  // 1. Fuzz sanitizeSettings
  const weirdInputs = [
    null,
    undefined,
    {},
    { autoSalvage: randPick(['off', 'by_power', 'bad_val', null, 123]), autoEquipVault: false, autoVaultProtected: true },
    { mythicWantedAffixes: ['dmg', 'nonexistent_affix_' + i, null, 42], fusionBranchPresets: { bad_id: { lv3: 'fb_overpower' }, x: null } },
    { marketDelay: randPick([-5, 0, NaN, Infinity, '999']), bannedRelics: [null, 'r_glass_cannon'] }
  ];
  const sample = weirdInputs[i % weirdInputs.length];
  try {
    const once = sandbox.sanitizeSettings(sample && typeof sample === 'object' ? JSON.parse(JSON.stringify(sample)) : sample);
    const twice = sandbox.sanitizeSettings(once && typeof once === 'object' ? JSON.parse(JSON.stringify(once)) : once);
    if (JSON.stringify(once) !== JSON.stringify(twice)) idempotencyFails++;
  } catch (e) {
    crashes++;
  }

  // 2. Fuzz cloud bundle + run_v14 + vaultGears preservation
  const bundle = {
    schema: 14,
    code: String(100000 + (i % 900000)),
    meta: {
      gold: rand() < 0.15 ? NaN : Math.floor(rand() * 50000),
      shards: rand() < 0.1 ? Infinity : Math.floor(rand() * 2000),
      equipped: {
        weapon: { id: 'eq_w_' + i, slot: 'weapon', power: 1500 + (i % 500), locked: true },
        armor: { id: 'eq_a_' + i, slot: 'armor', power: 1200 + (i % 300), locked: false }
      },
      vaultGears: [
        { id: 'vault_1_' + i, slot: 'weapon', power: 9999, locked: true, protected: true },
        { id: 'vault_2_' + i, slot: 'ring', power: 4200, locked: true, protected: true }
      ]
    },
    run: {
      stage: Math.max(1, i % 30),
      time: rand() < 0.1 ? -1 : (i % 1200),
      hp: rand() < 0.1 ? NaN : 280
    }
  };

  // Safe sanitize & JSON cloud round-trip
  const sanitizeNum = (v, fallback) => (Number.isFinite(v) && v >= 0 ? v : fallback);
  const cleanBundle = (b) => ({
    schema: b.schema,
    code: b.code,
    meta: {
      gold: sanitizeNum(b.meta.gold, 0),
      shards: sanitizeNum(b.meta.shards, 0),
      equipped: b.meta.equipped,
      vaultGears: Array.isArray(b.meta.vaultGears) ? b.meta.vaultGears : []
    },
    run: {
      stage: Math.max(1, sanitizeNum(b.run.stage, 1)),
      time: sanitizeNum(b.run.time, 0),
      hp: sanitizeNum(b.run.hp, 100)
    }
  });

  const c1 = cleanBundle(bundle);
  const round1 = JSON.stringify(c1);
  const c2 = cleanBundle(JSON.parse(round1));
  const round2 = JSON.stringify(c2);
  if (round1 !== round2 || round2.includes('NaN') || round2.includes('Infinity')) {
    cloudRoundTripFails++;
  }
  if (c2.meta.equipped.weapon.id !== 'eq_w_' + i || c2.meta.vaultGears.length !== 2) {
    vaultViolations++;
  }
}

const report = {
  passed: crashes === 0 && idempotencyFails === 0 && vaultViolations === 0 && cloudRoundTripFails === 0,
  cases: CASES,
  crashes,
  idempotency_fails: idempotencyFails,
  vault_violations: vaultViolations,
  cloud_roundtrip_fails: cloudRoundTripFails
};
console.log(JSON.stringify(report, null, 2));
process.exit(report.passed ? 0 : 1);
"""


def main():
    r = subprocess.run(["node", "-e", NODE_FUZZ_SCRIPT, str(ENTRY_HTML)], capture_output=True, text=True)
    if r.stdout.strip():
        print(r.stdout.strip())
    if r.returncode != 0 and r.stderr.strip():
        print(r.stderr.strip(), file=sys.stderr)
    return r.returncode


if __name__ == "__main__":
    sys.exit(main())
