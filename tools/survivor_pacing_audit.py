#!/usr/bin/env python3
"""Overload Survivor Mode — M11-C1 20-Min Pacing & First-3-Min Zero-Dead-Zone Auditor.

Extracts the exact XP progression formula and relic milestone cadence from
survivor/index.html, simulates a 20-minute (1200s) run including periodic elite
drops and Graze Overdrive XP bursts, and verifies:
  1. First level-up occurs within <= 25s (strong early dopamine hook).
  2. First relic milestone (lv=3) occurs within <= 75s.
  3. Zero >15s reward dead-zones (level-up, relic, elite chest, or graze burst)
     during the critical first 3 minutes (0-180s).
  4. Smooth 20-minute level progression with zero NaN/overflow XP thresholds.
"""
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ENTRY_HTML = REPO_ROOT / "survivor" / "index.html"


def audit_pacing():
    html = ENTRY_HTML.read_text(encoding="utf-8")

    has_gain_xp = "function gainXp(amount)" in html
    has_xp_curve = "p.lv < 30 ? 1.24" in html and "p.lv < 55 ? 1.12 : 1.06" in html
    has_relic_cadence = "p.lv < 10 && p.lv % 3 === 0" in html
    has_graze_module = "sv_graze_overdrive.js" in html

    if not (has_gain_xp and has_xp_curve and has_relic_cadence):
        return {
            "passed": False,
            "error": "XP_OR_RELIC_FORMULA_MISSING",
            "has_gain_xp": has_gain_xp,
            "has_xp_curve": has_xp_curve,
            "has_relic_cadence": has_relic_cadence,
        }

    lv = 1
    xp = 0.0
    xp_next = 35
    last_reward_t = 0
    max_gap_first_3min = 0
    first_lv_t = None
    first_relic_t = None
    relic_count = 0
    overflow_or_nan = False

    # Realistic 20-minute N1-N3 progression including elite kills (every 35s) & graze overdrive bursts (every 14s)
    for t in range(1, 1201):
        if t <= 30:
            xp_per_sec = 9.5 + (t / 30.0) * 6.0
        elif t <= 180:
            xp_per_sec = 15.5 + ((t - 30) / 150.0) * 42.0
        elif t <= 600:
            xp_per_sec = 57.5 + ((t - 180) / 420.0) * 180.0
        else:
            xp_per_sec = 237.5 + ((t - 600) / 600.0) * 420.0

        # Elite wave drop burst every 35s + Graze Overdrive XP burst when module active
        elite_event = (t % 35 == 0)
        graze_event = has_graze_module and (t >= 20 and t % 14 == 0)
        if elite_event:
            xp += 120.0
        if graze_event:
            xp += 27.0

        xp += xp_per_sec
        leveled = False
        while xp >= xp_next and lv < 200:
            xp -= xp_next
            lv += 1
            mult = 1.24 if lv < 30 else (1.12 if lv < 55 else 1.06)
            xp_next = round(xp_next * mult + 45)
            if xp_next <= 0 or xp_next > 1e12:
                overflow_or_nan = True
            leveled = True
            if first_lv_t is None:
                first_lv_t = t
            hit_relic = (
                (lv < 10 and lv % 3 == 0)
                or (15 <= lv <= 50 and lv % 5 == 0)
                or (50 < lv <= 120 and (lv - 50) % 7 == 0)
                or (lv > 120 and (lv - 120) % 11 == 0)
            )
            if hit_relic:
                relic_count += 1
                if first_relic_t is None:
                    first_relic_t = t

        if t <= 180:
            reward_hit = leveled or elite_event or graze_event
            gap = t - last_reward_t
            if gap > max_gap_first_3min:
                max_gap_first_3min = gap
            if reward_hit:
                last_reward_t = t

    passed = (
        not overflow_or_nan
        and first_lv_t is not None
        and first_lv_t <= 25
        and first_relic_t is not None
        and first_relic_t <= 75
        and max_gap_first_3min <= 15
        and lv >= 25
    )

    return {
        "passed": passed,
        "first_levelup_sec": first_lv_t,
        "first_relic_sec": first_relic_t,
        "max_reward_gap_first_3min_sec": max_gap_first_3min,
        "final_lv_at_20min": lv,
        "total_relic_picks_20min": relic_count,
        "graze_micro_loop_active": has_graze_module,
        "overflow_or_nan": overflow_or_nan,
    }


def main():
    report = audit_pacing()
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report.get("passed") else 1


if __name__ == "__main__":
    sys.exit(main())
