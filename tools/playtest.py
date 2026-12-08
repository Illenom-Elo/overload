#!/usr/bin/env python3
"""Scripted playtest: load a game, drive inputs, collect errors/FPS/soft-locks.

Usage:
  python tools/playtest.py --base http://127.0.0.1:3880 [--game survivor|chibi-dungeon|all]
                           [--seconds 45] [--headed]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import sys
import time
from datetime import datetime

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop", "playtest")
KEYS = ["w", "a", "s", "d", " "]


def load_games():
    with open(os.path.join(ROOT, "games.json"), encoding="utf-8") as f:
        return json.load(f).get("games", {})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:3880")
    ap.add_argument("--game", default="all")
    ap.add_argument("--seconds", type=float, default=45)
    ap.add_argument("--headed", action="store_true")
    args = ap.parse_args()

    games = {k: v for k, v in load_games().items() if v.get("enabled", True)}
    if args.game != "all":
        games = {k: v for k, v in games.items() if k == args.game}
    if not games:
        print("no games selected", file=sys.stderr)
        sys.exit(2)

    os.makedirs(OUT, exist_ok=True)
    report = {}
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
            page.goto(url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(2500)
            page.evaluate(
                "() => { window.__pt_frames = 0; const t = performance.now();"
                " window.__pt_start = t; const f = () => { window.__pt_frames++; requestAnimationFrame(f); };"
                " requestAnimationFrame(f); }"
            )

            hashes, frozen_streak, max_frozen = [], 0, 0
            end = time.time() + args.seconds
            i = 0
            while time.time() < end:
                k = random.choice(KEYS)
                page.keyboard.down(k)
                page.wait_for_timeout(120)
                page.keyboard.up(k)
                if i % 10 == 0:
                    try:
                        page.mouse.click(640, 400)
                    except Exception:
                        pass
                if i % 5 == 0:
                    try:
                        h = hashlib.md5(page.screenshot(type="jpeg", quality=30)).hexdigest()
                        if hashes and h == hashes[-1]:
                            frozen_streak += 1
                            max_frozen = max(max_frozen, frozen_streak)
                        else:
                            frozen_streak = 0
                        hashes.append(h)
                    except Exception:
                        pass
                page.wait_for_timeout(380)
                i += 1

            try:
                fps = page.evaluate(
                    "() => Math.round(window.__pt_frames * 1000 / (performance.now() - window.__pt_start))"
                )
            except Exception:
                fps = 0
            shot = os.path.join(OUT, f"{gid}-{datetime.now().strftime('%H%M%S')}.png")
            page.screenshot(path=shot)
            ok = not page_errors and not http_errors and fps >= 5
            hard_fail = hard_fail or not ok
            report[gid] = {
                "url": url,
                "seconds": args.seconds,
                "fps": fps,
                "possibly_frozen": max_frozen >= 3,
                "console_errors": console_errors[:10],
                "page_errors": page_errors[:10],
                "http_errors": http_errors[:20],
                "screenshot": shot,
                "ok": ok,
            }
            page.close()
        browser.close()

    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(1 if hard_fail else 0)


if __name__ == "__main__":
    main()
