#!/usr/bin/env python3
"""Send one task to a fresh Gemini 'task mode' conversation and wait for completion.

The page must already be a new chat (/app) with 任务 + Neon selected.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from datetime import datetime

from playwright.sync_api import sync_playwright


def pick_new_chat(browser, url_match=""):
    pages = [pg for c in browser.contexts for pg in c.pages if "gemini.google.com" in pg.url]
    if url_match:
        for pg in pages:
            if url_match in pg.url:
                return pg
    for pg in pages:
        if pg.url.rstrip("/").endswith("/app") or pg.url.rstrip("/").endswith("gemini.google.com"):
            return pg
    return pages[0] if pages else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, required=True)
    ap.add_argument("--prompt-file", required=True)
    ap.add_argument("--timeout", type=int, default=1800)
    ap.add_argument("--url-match", default="")
    ap.add_argument("--fresh", action="store_true")
    args = ap.parse_args()

    with open(args.prompt_file, encoding="utf-8") as f:
        prompt = f.read()

    outdir = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop", "tasks", f"{args.port}-{datetime.now().strftime('%Y%m%d-%H%M%S')}")
    os.makedirs(outdir, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp(f"http://127.0.0.1:{args.port}")
        if args.fresh:
            page = browser.contexts[0].new_page()
            page.goto("https://gemini.google.com/app", wait_until="domcontentloaded")
            page.wait_for_timeout(4500)
        else:
            page = pick_new_chat(browser, args.url_match)
        if not page:
            print("no gemini page", file=sys.stderr)
            sys.exit(3)

        task_btn = page.get_by_role("button", name="任务", exact=True).first
        for _ in range(3):
            try:
                if task_btn.get_attribute("aria-pressed") != "true":
                    task_btn.click()
                    page.wait_for_timeout(900)
            except Exception:
                break

        info = {
            "port": args.port,
            "url": page.url,
            "title": page.title(),
            "task_selected": task_btn.get_attribute("aria-pressed"),
            "model": page.locator('button[aria-label*="模式选择器"]').first.get_attribute("aria-label"),
        }
        print(json.dumps(info, ensure_ascii=False))
        if info["task_selected"] != "true":
            print("task segment not selected; aborting", file=sys.stderr)
            sys.exit(6)

        box = page.locator(".ql-editor").first
        box.click()
        page.wait_for_timeout(300)
        page.keyboard.insert_text(prompt)
        page.wait_for_timeout(500)
        page.keyboard.press("Enter")
        page.wait_for_timeout(10000)
        try:
            early = page.inner_text("body")
            print(json.dumps({"task_tool_seen": "计算机" in early, "plan_seen": "正在" in early or "任务" in early}, ensure_ascii=False))
        except Exception:
            pass

        start = time.time()
        last = ""
        stable = 0
        while time.time() - start < args.timeout:
            page.wait_for_timeout(5000)
            try:
                text = page.inner_text("body")
            except Exception:
                text = ""
            busy = page.locator('button[aria-label*="Stop"], button[aria-label*="停止"]').count() > 0
            if text and text == last and not busy:
                stable += 1
            else:
                stable = 0
                last = text
            if stable >= 6:
                break

        result = {
            "port": args.port,
            "url": page.url,
            "title": page.title(),
            "busy": page.locator('button[aria-label*="Stop"], button[aria-label*="停止"]').count() > 0,
            "text": last[-20000:],
        }
        with open(os.path.join(outdir, "result.json"), "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        with open(os.path.join(outdir, "conversation.txt"), "w", encoding="utf-8") as f:
            f.write(last)
        try:
            page.screenshot(path=os.path.join(outdir, "final.png"), full_page=True)
        except Exception:
            pass
        print(json.dumps({"saved": outdir, "url": page.url, "busy": result["busy"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
