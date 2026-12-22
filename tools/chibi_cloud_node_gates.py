#!/usr/bin/env python3
"""Standalone zero-heredoc Chibi-Dungeon cloud/local Node + Balance gate runner.

Runs all 8 Node audit gates in tools/audit_*.js and balance_audit (31/31) in one
clean command so cloud Gemini sandboxes never need inline heredocs (<< 'EOF')
that trigger interactive Allow prompts.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

NODE_GATES = [
    "tools/audit_180w_campaign_gate.js",
    "tools/audit_dd_boutique_p0_gate.js",
    "tools/audit_dead_wiring_gate.js",
    "tools/audit_hero75_skill_naming.js",
    "tools/audit_m5_r75_perf_and_balance.js",
    "tools/audit_m5_r93_full_copy_readability.js",
    "tools/audit_red_team_4gates.js",
    "tools/audit_skill_desc_readability.js",
]


def find_node() -> str:
    found = shutil.which("node")
    if found:
        return found
    home = Path(os.path.expanduser("~"))
    candidates = [
        home / ".dsh" / "dsh-runtimes" / "dsh-primary-runtime" / "dependencies" / "node" / "bin" / "node.exe",
        home / ".dsh" / "nodejs" / "node.exe",
        Path("C:/Program Files/nodejs/node.exe"),
    ]
    for c in candidates:
        if c.is_file():
            return str(c)
    raise RuntimeError("node binary not found in PATH or known local runtime dirs")


def run_node_gates(node_bin: str) -> list[dict]:
    results = []
    for rel in NODE_GATES:
        script = REPO_ROOT / rel
        if not script.is_file():
            results.append({"gate": rel, "passed": False, "error": "missing"})
            continue
        proc = subprocess.run(
            [node_bin, str(script)],
            cwd=str(REPO_ROOT),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=120,
            stdin=subprocess.DEVNULL,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        ok = proc.returncode == 0
        entry = {"gate": rel, "passed": ok, "rc": proc.returncode}
        if not ok:
            entry["stderr_tail"] = (proc.stderr or proc.stdout or "")[-500:]
        results.append(entry)
    return results


def run_balance_gate() -> dict:
    sys.path.insert(0, str(REPO_ROOT / "tools"))
    sys.path.insert(0, str(REPO_ROOT / "tools" / "ci_modules"))
    import balance_audit  # type: ignore

    res = balance_audit.run_multiweek_balance_audit(str(REPO_ROOT))
    checks = res.get("checks_ok") or []
    failures = res.get("failures") or []
    passed = bool(res.get("passed")) and len(checks) >= 31 and not failures
    return {
        "gate": "balance_audit_31",
        "passed": passed,
        "checks_ok": len(checks),
        "dim1_monotonic_difficulty_ok": "dim1_monotonic_difficulty_ok" in checks,
        "failures": failures[:10],
    }


def run_anti_slop_gate() -> dict:
    proc = subprocess.run(
        [sys.executable, "-X", "utf8", str(REPO_ROOT / "tools" / "anti_slop_gate.py"), "--game", "chibi"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=60,
        stdin=subprocess.DEVNULL,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    try:
        data = json.loads(proc.stdout)
    except Exception:
        data = {"passed": False, "error": (proc.stdout + proc.stderr)[-300:]}
    return {"gate": "anti_slop_gate_chibi", "passed": proc.returncode == 0 and bool(data.get("passed")), "detail": data}


def main() -> int:
    node_bin = find_node()
    node_results = run_node_gates(node_bin)
    bal_result = run_balance_gate()
    slop_result = run_anti_slop_gate()

    node_passed = sum(1 for r in node_results if r["passed"])
    all_passed = (node_passed == len(node_results)) and bal_result["passed"] and slop_result["passed"]

    summary = {
        "passed": all_passed,
        "node_bin": node_bin,
        "node_gates_passed": f"{node_passed}/{len(node_results)}",
        "node_gates": node_results,
        "balance_audit": bal_result,
        "anti_slop_gate": slop_result,
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
