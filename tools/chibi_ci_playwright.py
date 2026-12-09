#!/usr/bin/env python3
"""L4 Real-Browser QA for Overload Chibi-Dungeon.
Starts a local HTTP server for the repo root and validates:
  - 2 save profiles: empty new player + pre-split Lv.6 legacy save (assets/ paths)
  - 3 viewports: 1440x900 (PC), 390x844 (Mobile Portrait), 844x390 (Mobile Landscape)
  - 0 pageerror, 0 console.error, 0 HTTP >= 400, 0 visible broken <img>, 0 mobile overflow
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS_DIR = REPO_ROOT / "qa_artifacts"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

VIEWPORTS = [
    ("pc_1440x900", {"width": 1440, "height": 900}, False),
    ("mobile_portrait_390x844", {"width": 390, "height": 844}, True),
    ("mobile_landscape_844x390", {"width": 844, "height": 390}, True),
]

LEGACY_LV6_SAVE = {
    "version": 3,
    "week": 6,
    "gold": 4800,
    "ore": 24,
    "roster": [
        {
            "id": "hero_legacy_1",
            "templateId": "dragon_knight",
            "name": "龙焰骑士",
            "level": 6,
            "hp": 120,
            "maxHp": 120,
            "stress": 18,
            "sprite": "assets/dd_heroes/4k/hero_dragon_knight.webp",
            "quirks": [],
        }
    ],
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_static_server():
    handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def run_case(browser, url, profile_name, vp_name, vp_size, is_mobile):
    context = browser.new_context(viewport=vp_size, is_mobile=is_mobile, has_touch=is_mobile)
    if profile_name == "legacy_lv6":
        legacy_json = json.dumps(LEGACY_LV6_SAVE, ensure_ascii=False)
        context.add_init_script(
            f"localStorage.setItem('overload_dd_rpg_save_v1', {json.dumps(legacy_json)});"
        )

    page = context.new_page()
    page_errors = []
    console_errors = []
    http_errors = []

    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on(
        "console",
        lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
    )
    page.on(
        "response",
        lambda resp: http_errors.append(f"{resp.status} {resp.url}")
        if resp.status >= 400 and "/overload/api/" not in resp.url
        else None,
    )

    page.goto(url, wait_until="networkidle", timeout=30000)
    page.wait_for_timeout(1200)

    metrics = page.evaluate(
        """() => {
            const imgs = Array.from(document.querySelectorAll('img'));
            const brokenImgs = imgs
                .filter(img => {
                    const style = window.getComputedStyle(img);
                    const visible = style.display !== 'none' && style.visibility !== 'hidden' && img.offsetWidth > 0;
                    return visible && (!img.complete || img.naturalWidth === 0);
                })
                .map(img => img.getAttribute('src') || img.currentSrc || 'unknown');
            const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
            const hasFeedbackFab = !!document.getElementById('ddFeedbackFab');
            return {
                totalImgs: imgs.length,
                brokenImgs,
                overflowPx,
                hasFeedbackFab
            };
        }"""
    )

    shot_path = ARTIFACTS_DIR / f"{profile_name}_{vp_name}.png"
    page.screenshot(path=str(shot_path), full_page=False)
    context.close()

    failures = []
    if page_errors:
        failures.append(f"page_errors={len(page_errors)}")
    if console_errors:
        failures.append(f"console_errors={len(console_errors)}")
    if http_errors:
        failures.append(f"http_errors={len(http_errors)}")
    if metrics["brokenImgs"]:
        failures.append(f"broken_imgs={len(metrics['brokenImgs'])}")
    if is_mobile and metrics["overflowPx"] > 2:
        failures.append(f"mobile_overflow_px={metrics['overflowPx']}")

    return {
        "case": f"{profile_name}/{vp_name}",
        "passed": len(failures) == 0,
        "failures": failures,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
        "http_errors": http_errors[:10],
        "broken_imgs": metrics["brokenImgs"][:10],
        "overflow_px": metrics["overflowPx"],
        "has_feedback_fab": metrics["hasFeedbackFab"],
        "screenshot": shot_path.name,
    }


def main():
    httpd, port = start_static_server()
    url = f"http://127.0.0.1:{port}/chibi-dungeon/index.html"
    results = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for profile_name in ("new_player", "legacy_lv6"):
                for vp_name, vp_size, is_mobile in VIEWPORTS:
                    res = run_case(browser, url, profile_name, vp_name, vp_size, is_mobile)
                    results.append(res)
            browser.close()
    finally:
        httpd.shutdown()

    passed_all = all(r["passed"] for r in results)
    summary = {
        "passed": passed_all,
        "total_cases": len(results),
        "failed_cases": [r for r in results if not r["passed"]],
        "results": results,
    }
    (ARTIFACTS_DIR / "summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if passed_all else 1


if __name__ == "__main__":
    sys.exit(main())
