#!/usr/bin/env python3
"""Auto-approve safe Gemini computer-tool prompts (git on lane/*, local servers, GitHub reads).

Denies anything touching main/remote pushes to main, destructive shell, secrets or system services.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import time

from playwright.sync_api import sync_playwright

LOG = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop", "approvals.log")
DANGER = re.compile(
    r"(push[^\n]*\bmain\b|push[^\n]*--force[^\n]*\bmain\b|rm\s+-rf|sudo\b|\bcurl\b|\bwget\b|"
    r"\bssh\b|\bscp\b|\.env\b|token|secret|credential|systemctl|mirror|/var/lib)", re.I)
SAFE_WORD = re.compile(r"\b(git|python3?|node|npm|npx|ls|cat|sed|grep|mkdir|cp|mv|diff|pytest|smoke|playtest|set -e)\b", re.I)
SAFE_HOST = re.compile(r"(github\.com|dshwake\.ltd|127\.0\.0\.1|localhost)", re.I)


def dialog_text(page):
    try:
        return page.evaluate("""() => {
          const b=[...document.querySelectorAll('button')].find(e=>(e.textContent||'').trim()==='允许');
          if(!b) return '';
          let n=b; for(let i=0;i<10 && n;i++){ const t=n.innerText||''; if(t.includes('运行命令')||t.includes('Cwd')||t.includes('github')) return t.slice(0,1200); n=n.parentElement; }
          return (b.parentElement?.innerText||'').slice(0,1200);
        }""")
    except Exception:
        return ""


def log(obj):
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps({"ts": time.strftime("%Y-%m-%dT%H:%M:%S"), **obj}, ensure_ascii=False) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ports", default="9223,9224")
    ap.add_argument("--seconds", type=int, default=3600)
    ap.add_argument("--interval", type=float, default=4)
    args = ap.parse_args()
    ports = [int(x) for x in args.ports.split(",") if x.strip()]
    end = time.time() + args.seconds

    with sync_playwright() as p:
        browsers = {}
        for port in ports:
            try:
                browsers[port] = p.chromium.connect_over_cdp(f"http://127.0.0.1:{port}")
            except Exception as e:
                log({"port": port, "decision": "connect_fail", "error": str(e)[:200]})
        while time.time() < end:
            for port, b in list(browsers.items()):
                try:
                    for c in b.contexts:
                        for pg in c.pages:
                            if "gemini.google.com" not in pg.url:
                                continue
                            btn = pg.get_by_role("button", name="允许", exact=True)
                            if not btn.count():
                                continue
                            text = dialog_text(pg)
                            danger = bool(DANGER.search(text))
                            safe = bool(SAFE_WORD.search(text)) or bool(SAFE_HOST.search(text))
                            approve = safe and not danger
                            (btn.first if approve else pg.get_by_role("button", name="不允许", exact=True).first).click()
                            log({"port": port, "url": pg.url, "decision": "allow" if approve else "deny",
                                 "danger": danger, "snippet": re.sub(r"\s+", " ", text)[:500]})
                except Exception as e:
                    log({"port": port, "decision": "error", "error": str(e)[:200]})
            time.sleep(args.interval)


if __name__ == "__main__":
    main()
