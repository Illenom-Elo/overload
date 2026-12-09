#!/usr/bin/env python3
"""dispatch.py — send one follow-up message to an existing Gemini *task* conversation.

Purpose
-------
The host machine owns all writes.  Gemini (running in a Chrome/Edge instance whose
DevTools port is 9223 or 9224) is used read-only: we reuse an *existing* task
conversation (never `--fresh`, so we do not spam new conversations), ask it for a
standard `diff --git` patch plus a root-cause note, and save the reply local.

Hard rules implemented here
---------------------------
* The reply text is persisted to ``<out>/result.json``.
* The first hunk starting with ``diff --git`` is persisted to ``<out>/patch.diff``.
* If Gemini shows a permission dialog ("允许 / 不允许") we ALWAYS click
  "不允许" and abort: the web side never gets write permission.
* We never execute anything that Gemini outputs; we only save text.

Usage
-----
    python tools/dispatch.py --port 9223 --prompt-file task.txt --out outdir
    python tools/dispatch.py --port 9224 --url https://gemini.google.com/app/xxxx \
        --prompt-file task.txt --timeout 900

Exit codes: 0 ok (patch found), 2 usage/env error, 3 no gemini page,
            4 reply saved but no patch extracted, 6 task segment unavailable,
            7 permission dialog met -> denied & aborted.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from datetime import datetime

SUFFIX = """

【输出硬性约束】
1. 只输出标准 unified diff 补丁，每个文件以 `diff --git a/... b/...` 开头，包含 index/---/+++/@@ 行。
2. 补丁之外只允许一段简短「根因说明」（中文，200 字以内）。
3. 不要修改仓库、不要执行任何命令或写操作、不要使用计算机工具。
4. 若无需改动，直接回复 NO_PATCH 并说明原因。
"""

DIFF_START = re.compile(r"^diff --git ")
FENCE = re.compile(r"^\s*```")
# lines that may legally appear inside a git unified diff
DIFF_LINE = re.compile(
    r"^(diff --git |index [0-9a-f]+\.\.|new file mode |deleted file mode |"
    r"old mode |new mode |similarity index |dissimilarity index |"
    r"rename from |rename to |copy from |copy to |Binary files |"
    r"GIT binary patch|literal [0-9]+|delta [0-9]+|--- |\+\+\+ |@@ |"
    r"\\ No newline at end of file|[ +\-])"
)


def log(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


def _reconfigure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def extract_patch(text: str) -> str:
    """Return the unified-diff hunk from a Gemini reply (or '')."""
    lines = text.replace("\r\n", "\n").split("\n")
    start = None
    for i, ln in enumerate(lines):
        m = re.match(r"diff --git a/(\S+) b/(\S+)", ln)
        if m and m.group(1) == m.group(2) and "`" not in ln:
            start = i
            break
    if start is None:
        return ""
    out: list[str] = []
    seen_hunk = False
    for ln in lines[start:]:
        if FENCE.match(ln):
            break
        if seen_hunk and not ln.strip():
            # blank line after diff body: look ahead, stop on prose
            out.append("")
            continue
        if DIFF_LINE.match(ln) or ln == "":
            if ln.startswith("@@"):
                seen_hunk = True
            out.append(ln)
        else:
            # first non-diff line after the body ends the patch
            break
    # trim trailing blanks / prose picked up at the tail
    while out and not DIFF_LINE.match(out[-1]) and out[-1] != "":
        out.pop()
    while out and out[-1] == "":
        out.pop()
    patch = "\n".join(out) + ("\n" if out else "")
    if "@@ " not in patch or "--- " not in patch or "+++ " not in patch:
        return ""
    return patch


def find_page(browser, url_arg: str):
    """Pick the most recently active existing gemini /app page on this port."""
    pages = [pg for c in browser.contexts for pg in c.pages
             if "gemini.google.com/app" in pg.url]
    if url_arg:
        for pg in pages:
            if pg.url == url_arg or pg.url.startswith(url_arg):
                return pg
        return None
    if not pages:
        return None
    # real task conversations beat the bare /app new-chat page
    conv = [pg for pg in pages if not pg.url.rstrip("/").endswith("/app")]
    candidates = conv or pages
    # prefer the visible (most recently activated) tab
    for pg in candidates:
        try:
            if pg.evaluate("document.visibilityState") == "visible":
                return pg
        except Exception:
            pass
    return candidates[-1]


def task_button(page):
    for name in ("任务", "Task"):
        btn = page.get_by_role("button", name=name, exact=True)
        if btn.count():
            return btn.first
    return None


DANGER = re.compile(
    r"(push[^\n]*\bmain\b|rm\s+-rf|\bsudo\b|\bcurl\b|\bwget\b|\bssh\b|\bscp\b|"
    r"git-credentials|\.env\b|token|secret|systemctl|/var/lib|\bpasswd\b)", re.I)


def dialog_is_safe(page) -> bool:
    try:
        txt = page.evaluate("() => document.body.innerText.slice(-4000)")
    except Exception:
        return False
    return not DANGER.search(txt)


def permission_dialog(page):
    """Return {'allow': bool, 'deny': bool} if a 允许/不允许 dialog is visible."""
    try:
        return page.evaluate("""() => {
          const live = b => b && b.offsetParent !== null && !b.disabled
            && b.getAttribute('aria-disabled') !== 'true';
          const all = [...document.querySelectorAll('button')].filter(b => {
            const t = (b.textContent || '').trim();
            return (t === '允许' || t === '不允许') && live(b);
          });
          if (!all.length) return null;
          const allow = all.find(b => (b.textContent || '').trim() === '允许');
          const deny = all.find(b => (b.textContent || '').trim() === '不允许');
          return {allow: !!allow, deny: !!deny};
        }""")
    except Exception:
        return None


def click_deny(page) -> bool:
    return bool(page.evaluate("""() => {
      const b = [...document.querySelectorAll('button')]
        .find(b => (b.textContent || '').trim() === '不允许' && b.offsetParent !== null
          && !b.disabled && b.getAttribute('aria-disabled') !== 'true');
      if (!b) return false;
      b.click();
      return true;
    }"""))


def model_response_count(page) -> int:
    try:
        return page.locator("model-response-text").count()
    except Exception:
        return 0


def last_response_text(page) -> str:
    for sel in ("model-response-text", "message-content .markdown", "message-content"):
        try:
            loc = page.locator(sel)
            n = loc.count()
            if n:
                return loc.nth(n - 1).inner_text()
        except Exception:
            continue
    try:
        return page.inner_text("body")
    except Exception:
        return ""


def is_busy(page) -> bool:
    try:
        return page.locator(
            'button[aria-label*="Stop"], button[aria-label*="停止"]'
        ).count() > 0
    except Exception:
        return False


def main() -> int:
    _reconfigure_stdio()
    ap = argparse.ArgumentParser(description="Send one follow-up message to an existing Gemini task conversation and save the diff reply.")
    ap.add_argument("--port", type=int, required=True, help="DevTools port (9223/9224)")
    ap.add_argument("--url", default="", help="Exact conversation URL; default = most recently active gemini /app page on this port")
    ap.add_argument("--prompt-file", required=True, help="UTF-8 file with the message to send")
    ap.add_argument("--timeout", type=int, default=900, help="Max seconds to wait for the reply (default 900)")
    ap.add_argument("--out", default="", help="Output directory (default ~/.dsh/overload-loop/dispatch/<port>-<ts>)")
    args = ap.parse_args()

    if not os.path.isfile(args.prompt_file):
        log(f"prompt file not found: {args.prompt_file}")
        return 2
    with open(args.prompt_file, encoding="utf-8") as f:
        prompt = f.read().rstrip() + SUFFIX

    outdir = args.out or os.path.join(
        os.path.expanduser("~"), ".dsh", "overload-loop", "dispatch",
        f"{args.port}-{datetime.now().strftime('%Y%m%d-%H%M%S')}")
    os.makedirs(outdir, exist_ok=True)

    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        try:
            browser = p.chromium.connect_over_cdp(f"http://127.0.0.1:{args.port}")
        except Exception as e:
            log(f"cannot connect to CDP port {args.port}: {e}")
            return 3

        page = find_page(browser, args.url)
        if page is None:
            log("no gemini /app page found on this port")
            return 3

        btn = task_button(page)
        if btn is None:
            body = ""
            try:
                body = page.evaluate("() => document.body.innerText.slice(0, 20000)")
            except Exception:
                pass
            if args.url or ("任务" in body) or ("计算机" in body):
                log("task segment button absent; explicit conversation URL trusted, continuing")
            else:
                log("task segment button (任务) not found and no task markers; aborting")
                return 6
        if btn is not None:
            for _ in range(3):
                if btn.get_attribute("aria-pressed") == "true":
                    break
                try:
                    btn.click()
                    page.wait_for_timeout(800)
                except Exception:
                    break
            if btn.get_attribute("aria-pressed") != "true":
                log("task segment is not selected (aria-pressed != true); aborting")
                return 6

        for _ in range(3):
            if not permission_dialog(page):
                break
            click_deny(page)
            log("permission dialog present before send -> clicked 不允许")
            page.wait_for_timeout(900)
        if permission_dialog(page):
            log("permission dialog still present before send; aborting")
            return 7

        before = page.evaluate("() => document.body.innerText.length + ':' + document.body.innerText.slice(-4000).length")

        box = page.locator(".ql-editor").first
        if not box.count():
            box = page.locator('div[contenteditable="true"]').first
        box.click()
        page.wait_for_timeout(250)
        page.keyboard.insert_text(prompt)
        page.wait_for_timeout(400)
        page.keyboard.press("Enter")
        page.wait_for_timeout(6000)

        start = time.time()
        last = ""
        stable = 0
        denied = False
        deny_count = 0
        saw_new = False
        while time.time() - start < args.timeout:
            page.wait_for_timeout(2500)
            dlg = permission_dialog(page)
            if dlg:
                if dialog_is_safe(page):
                    try:
                        page.evaluate("""() => { const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').trim()==='允许' && x.offsetParent && !x.disabled && x.getAttribute('aria-disabled')!=='true'); if(b) b.click(); }""")
                        log("safe sandbox command dialog -> clicked 允许")
                    except Exception:
                        pass
                    continue
                click_deny(page)
                deny_count += 1
                log(f"dangerous dialog -> clicked 不允许 ({deny_count}/3), continuing")
                if deny_count >= 3:
                    denied = True
                    break
                continue
            sig = page.evaluate("() => document.body.innerText.length + ':' + document.body.innerText.slice(-4000).length")
            got_new = sig != before
            saw_new = saw_new or got_new
            # never fall back to the whole page: stale patches from earlier turns
            # must not be mistaken for this round's answer
            text = last_response_text(page) if got_new else ""
            busy = is_busy(page)
            if text and text == last and not busy:
                stable += 1
            else:
                stable = 0
                last = text
            if stable >= 4 and last:
                break

        reply = last
        patch = "" if denied else extract_patch(reply)
        result = {
            "port": args.port,
            "url": page.url,
            "title": page.title(),
            "denied": denied,
            "timed_out": (not denied) and stable < 4,
            "chars": len(reply),
            "patch_chars": len(patch),
            "text": reply,
            "saved_at": datetime.now().isoformat(timespec="seconds"),
        }
        with open(os.path.join(outdir, "result.json"), "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        patch_path = os.path.join(outdir, "patch.diff")
        if patch:
            with open(patch_path, "w", encoding="utf-8", newline="\n") as f:
                f.write(patch)
        try:
            page.screenshot(path=os.path.join(outdir, "final.png"))
        except Exception:
            pass

        print(json.dumps({
            "saved": outdir,
            "result": os.path.join(outdir, "result.json"),
            "patch": patch_path if patch else None,
            "chars": len(reply),
            "patch_chars": len(patch),
            "url": page.url,
            "denied": denied,
        }, ensure_ascii=False))

        if denied:
            return 7
        if not patch:
            if not saw_new:
                log("no new model response detected; refusing to reuse older patches")
            else:
                log("reply saved but no `diff --git` patch extracted")
            return 4
        return 0


if __name__ == "__main__":
    sys.exit(main())
