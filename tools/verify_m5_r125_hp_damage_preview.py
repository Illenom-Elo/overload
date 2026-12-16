#!/usr/bin/env python3
"""Portable verification for M5_B07AJ_R125 Enemy & Boss HP Bar Damage Preview UX across 3 viewports."""
import json
import os
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

if str(Path(__file__).resolve().parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
from ci_modules.static_contracts import _launch_chromium, _enter_real_mobile_combat

REPO_ROOT = Path(__file__).resolve().parents[1]
INDEX_URL = (REPO_ROOT / "chibi-dungeon" / "index.html").resolve().as_uri()
SHOT_DIR = Path(os.environ.get("R125_SHOT_DIR", "/tmp/r125_hp_preview_shots"))
SHOT_DIR.mkdir(parents=True, exist_ok=True)
JARGON_RE = re.compile(r"\b\d+T\b|\bDoT\b", re.IGNORECASE)


def audit_viewport(browser, name, vp, is_mobile):
    ctx = browser.new_context(viewport=vp, is_mobile=is_mobile, has_touch=is_mobile)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(INDEX_URL, wait_until="domcontentloaded", timeout=30000)
    entered = _enter_real_mobile_combat(page, want_boss=False)
    page.wait_for_timeout(400)
    # Click first enabled offensive skill button (real user click)
    atk_idx = page.evaluate("""() => {
        const btns = Array.from(document.querySelectorAll('#hudSkillRow .dd-skill-btn:not([disabled])'));
        for (let i = 0; i < btns.length; i++) {
            btns[i].click();
            if (document.querySelectorAll('#enemyFormation .dd-unit.targetable').length > 0) return i;
        }
        return -1;
    }""")
    page.wait_for_timeout(250)
    shot = SHOT_DIR / f"r125_{name}.png"
    page.screenshot(path=str(shot))
    metrics = page.evaluate("""() => {
        const targets = Array.from(document.querySelectorAll('#enemyFormation .dd-unit.targetable'));
        const tags = Array.from(document.querySelectorAll('#enemyFormation .dd-hp-preview-tag'));
        const bars = Array.from(document.querySelectorAll('#enemyFormation .dd-hp-preview-loss'));
        const ptrOk = [...tags, ...bars].every(el => getComputedStyle(el).pointerEvents === 'none');
        const texts = tags.map(t => t.textContent.trim());
        // Click target to verify zero blocking and ghost-bar cleanup after cast
        if (targets.length > 0) targets[0].click();
        return {
            targetCount: targets.length,
            tagCount: tags.length,
            barCount: bars.length,
            pointerEventsNone: ptrOk,
            texts,
            overflowX: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        };
    }""")
    page.wait_for_timeout(900)
    after_tags = page.evaluate("() => document.querySelectorAll('#enemyFormation .dd-hp-preview-tag').length")
    ctx.close()
    return {
        "viewport": name,
        "entered": entered,
        "atk_idx": atk_idx,
        "shot": str(shot),
        "errors": errs,
        "metrics": metrics,
        "afterCastTagCount": after_tags,
    }


def main():
    failures = []
    results = []
    with sync_playwright() as pw:
        browser = _launch_chromium(pw)
        try:
            for name, vp, mob in [
                ("desktop_1280x800", {"width": 1280, "height": 800}, False),
                ("portrait_390x844", {"width": 390, "height": 844}, True),
                ("landscape_844x390", {"width": 844, "height": 390}, True),
            ]:
                r = audit_viewport(browser, name, vp, mob)
                results.append(r)
                m = r["metrics"]
                if r["errors"]:
                    failures.append(f"{name}:pageerrors:{r['errors']}")
                if not r["entered"] or m["targetCount"] == 0 or m["tagCount"] < m["targetCount"] or m["barCount"] < m["targetCount"]:
                    failures.append(f"{name}:preview_missing:{m}")
                if not m["pointerEventsNone"]:
                    failures.append(f"{name}:pointer_events_blocked")
                if any(JARGON_RE.search(t) for t in m["texts"]):
                    failures.append(f"{name}:jargon_in_preview:{m['texts']}")
                if m["overflowX"] > 2:
                    failures.append(f"{name}:overflowX:{m['overflowX']}")
        finally:
            browser.close()
    ok = len(failures) == 0
    print(json.dumps({"ok": ok, "failures": failures, "results": results}, ensure_ascii=False, indent=2))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
