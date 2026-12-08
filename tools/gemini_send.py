#!/usr/bin/env python3
"""Send a prompt to a Gemini web tab over CDP and wait for the reply.

Examples:
  python tools/gemini_send.py --port 9223 --check
  python tools/gemini_send.py --port 9223 --prompt-file prompt.md --send

Default is dry-run unless --send is given.
"""
from __future__ import annotations

import argparse
import os
import sys
import time

from playwright.sync_api import sync_playwright


def pick_page(browser, url_match):
    pages = []
    for ctx in browser.contexts:
        for pg in ctx.pages:
            if "gemini.google.com" in pg.url:
                pages.append(pg)
    for pg in pages:
        if not url_match or url_match in pg.url:
            return pg
    return pages[0] if pages else None


def find_input(page):
    selectors = [
        '.ql-editor',
        'rich-textarea .ql-editor',
        '[role="textbox"]',
        'div[contenteditable="true"]:not(.ql-clipboard)',
    ]
    for sel in selectors:
        loc = page.locator(sel).last
        try:
            if loc.count() and loc.is_visible():
                return loc
        except Exception:
            continue
    return None


def count_replies(page):
    try:
        return page.locator("message-content").count()
    except Exception:
        return 0


def reply_text(page):
    try:
        return page.locator("message-content").last.inner_text()
    except Exception:
        return ""


def wait_done(page, before, timeout):
    deadline = time.time() + timeout
    seen = False
    stable = 0
    last = ""
    while time.time() < deadline:
        page.wait_for_timeout(2000)
        n = count_replies(page)
        txt = reply_text(page)
        if n > before and txt:
            seen = True
        if seen:
            if txt == last:
                stable += 1
            else:
                stable = 0
                last = txt
            try:
                busy = page.locator('button[aria-label*="Stop"], button[aria-label*="停止"]').count() > 0
            except Exception:
                busy = False
            if stable >= 3 and not busy:
                return True, txt
    return False, last


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=9223)
    ap.add_argument("--url-match", default="")
    ap.add_argument("--prompt-file", default="")
    ap.add_argument("--prompt", default="")
    ap.add_argument("--timeout", type=int, default=900)
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--send", action="store_true")
    args = ap.parse_args()

    prompt = args.prompt
    if args.prompt_file:
        with open(args.prompt_file, encoding="utf-8") as f:
            prompt = f.read()
    if not args.check and not prompt.strip():
        print("empty prompt", file=sys.stderr)
        sys.exit(2)

    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp(f"http://127.0.0.1:{args.port}")
        page = pick_page(browser, args.url_match)
        if not page:
            print("no gemini page", file=sys.stderr)
            sys.exit(3)
        box = find_input(page)
        info = {
            "port": args.port,
            "url": page.url,
            "title": page.title(),
            "input_found": bool(box),
            "replies": count_replies(page),
        }
        print(info)
        if args.check or not args.send:
            return
        if not box:
            print("input not found", file=sys.stderr)
            sys.exit(4)

        before = count_replies(page)
        box.click()
        page.wait_for_timeout(200)
        page.keyboard.insert_text(prompt)
        page.wait_for_timeout(300)
        page.keyboard.press("Enter")
        ok, text = wait_done(page, before, args.timeout)
        if not ok:
            print("timeout or no reply", file=sys.stderr)
            print(text[-2000:])
            sys.exit(5)
        print(text)


if __name__ == "__main__":
    main()
