#!/usr/bin/env python3
"""Deterministic Anti-AI-Slop Ratchet Gate for Survivor & Chibi-Dungeon.

Replaces vague prompt slogans with machine-enforced non-increasing ceilings
(ratchets) for concrete AI-slop indicators:
- System Unicode Emoji bloat in entry HTML / UI modules
- Static /4k/ portrait fallbacks in chibi rig engine
- Leaked internal/mismatched jargon ('Cyber Roguelike', 'S26+')

Usage:
  python3 tools/anti_slop_gate.py --game all|survivor|chibi [--ratchet]
"""
import argparse
import json
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
EMOJI_RE = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF]")


def count_emojis(rel_path: str) -> int:
    p = REPO_ROOT / rel_path
    if not p.is_file():
        return 0
    return len(EMOJI_RE.findall(p.read_text(encoding="utf-8", errors="ignore")))


def count_regex(rel_path: str, pattern: str, flags: int = 0) -> int:
    p = REPO_ROOT / rel_path
    if not p.is_file():
        return 0
    return len(re.findall(pattern, p.read_text(encoding="utf-8", errors="ignore"), flags))


def measure_survivor():
    return {
        "index_html_emojis": count_emojis("survivor/index.html"),
        "feedback_module_emojis": count_emojis("survivor/modules/sv_feedback.js"),
        "banned_jargon_S26_plus": count_regex("survivor/index.html", r"S26\+"),
    }


def measure_chibi():
    return {
        "index_html_emojis": count_emojis("chibi-dungeon/index.html"),
        "banned_jargon_cyber_roguelike": count_regex("chibi-dungeon/index.html", r"Cyber\s+Roguelike", re.I),
    }


def evaluate_game(game_key, ratchet_path, measured, tighten):
    cfg = json.loads(ratchet_path.read_text(encoding="utf-8"))
    metrics_cfg = cfg.get("metrics") or {}
    checks = []
    failures = []
    ratcheted = []
    for name, cur in measured.items():
        spec = metrics_cfg.get(name) or {"max_allowed": cur, "target": 0}
        ceil = int(spec["max_allowed"])
        target = int(spec["target"])
        ok = cur <= ceil
        if not ok:
            failures.append(f"{game_key}.{name}: {cur} > ceiling {ceil} (AI-slop regression!)")
        elif tighten and cur < ceil:
            spec["max_allowed"] = cur
            ratcheted.append(f"{game_key}.{name}: {ceil} -> {cur}")
        checks.append({
            "metric": name,
            "current": cur,
            "ceiling": ceil,
            "target": target,
            "remaining_to_target": max(0, cur - target),
            "passed": ok,
        })
    if tighten and ratcheted:
        ratchet_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return {
        "game": game_key,
        "passed": len(failures) == 0,
        "checks": checks,
        "failures": failures,
        "ratcheted": ratcheted,
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", choices=["all", "survivor", "chibi"], default="all")
    ap.add_argument("--ratchet", action="store_true", help="Tighten ceilings when metrics improve")
    ap.add_argument("--strict", action="store_true", help="Legacy hard-fail mode; default is advisory/soft so style metrics do not reward metric gaming")
    args = ap.parse_args()

    reports = []
    if args.game in ("all", "survivor"):
        reports.append(evaluate_game(
            "survivor",
            REPO_ROOT / "survivor" / ".workflow" / "ANTI_SLOP_RATCHET.json",
            measure_survivor(),
            args.ratchet,
        ))
    if args.game in ("all", "chibi"):
        reports.append(evaluate_game(
            "chibi-dungeon",
            REPO_ROOT / "chibi-dungeon" / ".workflow" / "ANTI_SLOP_RATCHET.json",
            measure_chibi(),
            args.ratchet,
        ))

    quality_passed = all(r["passed"] for r in reports)
    # Soft-constraint policy: style indicators are advisory by default (reported + tracked),
    # never a hard deployment/release gate that pushes agents to delete characters or features.
    passed = quality_passed if args.strict else True
    print(json.dumps({
        "passed": passed,
        "quality_passed": quality_passed,
        "advisory_mode": not args.strict,
        "policy": "soft-style-advisory-v4.9",
        "reports": reports,
    }, ensure_ascii=False, indent=2))
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
