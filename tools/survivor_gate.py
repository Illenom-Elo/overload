#!/usr/bin/env python3
"""Overload Survivor Mode — L1 Static, Isolation, Contract, Asset & Copy Gate."""
import argparse
import fnmatch
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ENTRY_HTML = REPO_ROOT / "survivor" / "index.html"
MODULES_DIR = REPO_ROOT / "survivor" / "modules"
MAX_ENTRY_LINES = 27200

ALLOWED_PATTERNS = [
    "survivor/*",
    "survivor/**",
    "assets/survivor_vfx/*",
    "assets/survivor_vfx/**",
    "assets/survivor_sfx/*",
    "assets/survivor_sfx/**",
    "tools/survivor_*.py",
    ".github/workflows/survivor-*.yml",
]

FORBIDDEN_PATTERNS = [
    "chibi-dungeon/*",
    "chibi-dungeon/**",
    "assets/dd_*",
    "assets/dd_*/**",
    "README.md",
    "games.json",
    "server_telemetry.js",
    "tools/gate.py",
    "tools/chibi_*",
    ".github/workflows/chibi-*",
]


def match_any(path: str, patterns) -> bool:
    for pat in patterns:
        if fnmatch.fnmatch(path, pat):
            return True
        if pat.endswith("/**") and path.startswith(pat[:-3] + "/"):
            return True
    return False


def check_isolation(base_ref: str) -> dict:
    changed = set()
    if base_ref:
        r = subprocess.run(
            ["git", "diff", "--name-only", f"{base_ref}..HEAD"],
            cwd=REPO_ROOT, capture_output=True, text=True
        )
        if r.returncode == 0:
            changed.update(x.strip() for x in r.stdout.splitlines() if x.strip())
    r_wt = subprocess.run(
        ["git", "status", "--porcelain"],
        cwd=REPO_ROOT, capture_output=True, text=True
    )
    if r_wt.returncode == 0:
        for line in r_wt.stdout.splitlines():
            if len(line) >= 4:
                p = line[3:].strip().split(" -> ")[-1].strip('"')
                if p:
                    changed.add(p)

    changed = {p for p in changed if not p.startswith("qa_artifacts")}
    violations = []
    for p in sorted(changed):
        if match_any(p, FORBIDDEN_PATTERNS):
            violations.append(f"FORBIDDEN: {p}")
        elif not match_any(p, ALLOWED_PATTERNS):
            violations.append(f"OUT_OF_SCOPE: {p}")
    return {
        "name": "L1_isolation",
        "passed": len(violations) == 0,
        "changed_count": len(changed),
        "violations": violations,
    }


def check_entry_lines() -> dict:
    lines = ENTRY_HTML.read_text(encoding="utf-8").splitlines()
    n = len(lines)
    return {
        "name": "L1_entry_lines",
        "passed": n <= MAX_ENTRY_LINES,
        "lines": n,
        "limit": MAX_ENTRY_LINES,
        "headroom": MAX_ENTRY_LINES - n,
    }


def check_js_syntax() -> dict:
    html = ENTRY_HTML.read_text(encoding="utf-8")
    errors = []
    checked = []

    scripts = re.findall(r"<script(?:\s[^>]*)?>(.*?)</script>", html, flags=re.S | re.I)
    for idx, code in enumerate(scripts, 1):
        if not code.strip():
            continue
        with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tf:
            tf.write(code)
            tmp_path = tf.name
        try:
            r = subprocess.run(["node", "-c", tmp_path], capture_output=True, text=True)
            checked.append(f"survivor/index.html#script[{idx}]")
            if r.returncode != 0:
                errors.append(f"index.html#script[{idx}]: {r.stderr.strip()[:300]}")
        finally:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass

    if MODULES_DIR.exists():
        for js_file in sorted(MODULES_DIR.glob("*.js")):
            r = subprocess.run(["node", "-c", str(js_file)], capture_output=True, text=True)
            rel = str(js_file.relative_to(REPO_ROOT))
            checked.append(rel)
            if r.returncode != 0:
                errors.append(f"{rel}: {r.stderr.strip()[:300]}")

    return {
        "name": "L1_js_syntax",
        "passed": len(errors) == 0,
        "checked_files": checked,
        "errors": errors,
    }


def check_assets() -> dict:
    html = ENTRY_HTML.read_text(encoding="utf-8")
    refs = sorted(set(re.findall(r"\.\./assets/[A-Za-z0-9_./\-]+", html)))
    missing = []
    for ref in refs:
        if ref.endswith("/") or ref.endswith("-") or ref.endswith("_"):
            continue
        if "." not in Path(ref).name:
            continue
        target = (ENTRY_HTML.parent / ref).resolve()
        if not target.exists():
            missing.append(ref)
    return {
        "name": "L1_assets",
        "passed": len(missing) == 0,
        "checked_refs": len(refs),
        "missing": missing[:20],
    }


def check_module_hooks() -> dict:
    html = ENTRY_HTML.read_text(encoding="utf-8")
    required_modules = [
        "./modules/sv_feedback.js",
        "./modules/sv_qa_hook.js",
        "./modules/sv_onboarding.js",
        "./modules/sv_copy_guard.js",
        "./modules/sv_readability.js",
        "./modules/sv_gear_ux.js",
        "./modules/sv_spatial_hash.js",
        "./modules/sv_autoidle_pro.js",
        "./modules/sv_graze_overdrive.js",
        "./modules/sv_funnel_telemetry.js",
        "./modules/sv_synergy_hint.js",
        "./modules/sv_combat_vfx.js",
        "./modules/sv_build_hud.js",
        "./modules/sv_postrun_recap.js",
        "./modules/sv_audio_feedback.js",
        "./modules/sv_combat_feel.js",
        "./modules/sv_boss_xp_opt.js",
        "./modules/sv_starter_builds.js",
        "./modules/sv_damage_text_opt.js",
        "./modules/sv_levelup_keys.js",
        "./modules/sv_boss_pacing.js",
    ]
    missing_hooks = [m for m in required_modules if m not in html]
    return {
        "name": "L1_module_hooks",
        "passed": len(missing_hooks) == 0,
        "missing_hooks": missing_hooks,
    }


def check_copy_audit() -> dict:
    audit_script = REPO_ROOT / "tools" / "survivor_copy_audit.py"
    if not audit_script.exists():
        return {"name": "L1_copy_audit", "passed": False, "error": "survivor_copy_audit.py missing"}
    r = subprocess.run([sys.executable, str(audit_script)], capture_output=True, text=True)
    try:
        data = json.loads(r.stdout)
    except Exception:
        return {"name": "L1_copy_audit", "passed": False, "error": (r.stdout + r.stderr)[:300]}
    return {
        "name": "L1_copy_audit",
        "passed": bool(data.get("passed")),
        "stats": data.get("stats", {}),
        "error_count": data.get("error_count", 0),
        "warning_count": data.get("warning_count", 0),
    }



def check_l2_fuzz() -> dict:
    fuzz_script = REPO_ROOT / "tools" / "survivor_fuzz_l2.py"
    if not fuzz_script.exists():
        return {"name": "L2_save_fuzz_1000", "passed": False, "error": "survivor_fuzz_l2.py missing"}
    r = subprocess.run([sys.executable, str(fuzz_script)], capture_output=True, text=True)
    try:
        data = json.loads(r.stdout)
    except Exception:
        return {"name": "L2_save_fuzz_1000", "passed": False, "error": (r.stdout + r.stderr)[:300]}
    return {
        "name": "L2_save_fuzz_1000",
        "passed": bool(data.get("passed")),
        "cases": data.get("cases", 0),
        "crashes": data.get("crashes", -1),
        "vault_violations": data.get("vault_violations", -1),
    }



def check_balance_sim() -> dict:
    sim_script = REPO_ROOT / "tools" / "survivor_balance_sim.py"
    if not sim_script.exists():
        return {"name": "L2_balance_sim", "passed": False, "error": "survivor_balance_sim.py missing"}
    r = subprocess.run([sys.executable, str(sim_script)], capture_output=True, text=True)
    try:
        data = json.loads(r.stdout)
    except Exception:
        return {"name": "L2_balance_sim", "passed": False, "error": (r.stdout + r.stderr)[:300]}
    # M527: Guard M521 (three-archetype) & M522 (N5/N6 endgame curve) calibration against regression
    idx_txt = (REPO_ROOT / "survivor" / "index.html").read_text(encoding="utf-8")
    cal_checks = {
        "blood_reaver_base_capped": ("blood_reaver" in idx_txt and "baseDmg: 148" in idx_txt and "_cpHealCd" in idx_txt),
        "rail_sniper_early_tempo": ("rail_sniper" in idx_txt and "pierce: 8" in idx_txt),
        "aegis_hammer_late_counter": ("aegis_hammer" in idx_txt and "en.maxHp * 0.008" in idx_txt),
        "n5_n6_endgame_slope": ("(s - 30) * 0.016" in idx_txt and "2.45" in idx_txt),
    }
    cal_ok = all(cal_checks.values())
    return {
        "name": "L2_balance_sim",
        "passed": bool(data.get("passed")) and cal_ok,
        "weapons_evaluated": data.get("weapons_evaluated", 0),
        "avg_horde_dps": data.get("avg_horde_dps", 0),
        "max_to_min_horde_ratio": data.get("max_to_min_horde_ratio", 0),
        "calibration_guards_passed": cal_ok,
    }




def check_pacing_audit() -> dict:
    pacing_script = REPO_ROOT / "tools" / "survivor_pacing_audit.py"
    if not pacing_script.exists():
        return {"name": "L2_pacing_audit", "passed": False, "error": "survivor_pacing_audit.py missing"}
    r = subprocess.run([sys.executable, str(pacing_script)], capture_output=True, text=True)
    try:
        data = json.loads(r.stdout)
    except Exception:
        return {"name": "L2_pacing_audit", "passed": False, "error": (r.stdout + r.stderr)[:300]}
    return {
        "name": "L2_pacing_audit",
        "passed": bool(data.get("passed")),
        "first_levelup_sec": data.get("first_levelup_sec"),
        "first_relic_sec": data.get("first_relic_sec"),
        "max_reward_gap_first_3min_sec": data.get("max_reward_gap_first_3min_sec"),
        "final_lv_at_20min": data.get("final_lv_at_20min"),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="", help="Optional base git ref for diff check")
    args = parser.parse_args()

    gates = [
        check_isolation(args.base),
        check_entry_lines(),
        check_js_syntax(),
        check_assets(),
        check_module_hooks(),
        check_copy_audit(),
        check_l2_fuzz(),
        check_balance_sim(),
        check_pacing_audit(),
    ]
    passed = all(g["passed"] for g in gates)
    report = {"passed": passed, "gates": gates}
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
