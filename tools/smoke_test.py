#!/usr/bin/env python3
"""Smoke-test both games: load, wait, capture console/page errors and HTTP 4xx.

Usage:
  python tools/smoke_test.py --base http://127.0.0.1:3880 [--seconds 8] [--headed]
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import datetime

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop", "smoke")


def load_games():
    with open(os.path.join(ROOT, "games.json"), encoding="utf-8") as f:
        return json.load(f).get("games", {})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:3880")
    ap.add_argument("--seconds", type=float, default=8)
    ap.add_argument("--headed", action="store_true")
    args = ap.parse_args()

    os.makedirs(OUT, exist_ok=True)
    games = {k: v for k, v in load_games().items() if v.get("enabled", True)}
    results = {}
    hard_fail = False

    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel="msedge", headless=not args.headed)
        except Exception:
            browser = p.chromium.launch(
                executable_path=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                headless=not args.headed,
            )
        for gid, g in games.items():
            url = f"{args.base}/{g.get('dir', gid)}/"
            page = browser.new_page(viewport={"width": 1280, "height": 800})
            console_errors, page_errors, http_errors = [], [], []

            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on(
                "response",
                lambda r: http_errors.append(f"{r.status} {r.url}")
                if r.status >= 400 and "/api/" not in r.url
                else None,
            )

            nav = page.goto(url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(int(args.seconds * 1000))
            canvases = page.evaluate(
                "() => Array.from(document.querySelectorAll('canvas')).map(c => [c.width, c.height])"
            )
            shot = os.path.join(OUT, f"{gid}-{datetime.now().strftime('%H%M%S')}.png")
            page.screenshot(path=shot, full_page=False)
            ok = (
                nav is not None
                and nav.status < 400
                and not page_errors
                and not http_errors
                and any(w > 0 and h > 0 for w, h in canvases)
            )
            hard_fail = hard_fail or not ok
            results[gid] = {
                "url": url,
                "status": nav.status if nav else None,
                "canvases": canvases,
                "console_errors": console_errors[:10],
                "page_errors": page_errors[:10],
                "http_errors": http_errors[:20],
                "screenshot": shot,
                "ok": ok,
            }
            page.close()
        browser.close()

    print(json.dumps(results, ensure_ascii=False, indent=2))
    sys.exit(1 if hard_fail else 0)


if __name__ == "__main__":
    main()
