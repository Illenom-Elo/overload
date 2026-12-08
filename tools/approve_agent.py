#!/usr/bin/env python3
"""Auto-approve safe Gemini computer-tool prompts (git on lane/*, local servers, GitHub reads).

Only clicks enabled buttons; stale/resolved dialogs are ignored. Denies anything touching
main pushes, destructive shell, secrets or system services.
"""
from __future__ import annotations

import argparse
import subprocess
import json
import os
import re
import time

from playwright.sync_api import sync_playwright

LOG = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop", "approvals.log")
LOCK = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop", "approver.lock")
DANGER = re.compile(
    r"(push[^\n]*\bmain\b|push[^\n]*--force[^\n]*\bmain\b|rm\s+-rf|sudo\b|\bcurl\b|\bwget\b|"
    r"\bssh\b|\bscp\b|\.env\b|token|secret|credential|systemctl|mirror|/var/lib)", re.I)
SAFE_WORD = re.compile(r"\b(git|python3?|node|npm|npx|ls|cat|sed|grep|mkdir|cp|mv|diff|pytest|smoke|playtest|set -e)\b", re.I)
SAFE_HOST = re.compile(r"(github\.com|dshwake\.ltd|127\.0\.0\.1|localhost)", re.I)


def probe(page):
    return page.evaluate("""() => {
      const all=[...document.querySelectorAll('button')].filter(b=>{const t=(b.textContent||'').trim(); return (t==='允许'||t==='不允许') && b.offsetParent;});
      if(!all.length) return null;
      const allow=all.find(b=>(b.textContent||'').trim()==='允许');
      const deny=all.find(b=>(b.textContent||'').trim()==='不允许');
      let n=allow; for(let i=0;i<10 && n;i++){ const t=n.innerText||''; if(t.includes('运行命令')||t.includes('Cwd')||t.includes('github')) return {text:t.slice(0,1500), allowEnabled:!allow.disabled&&allow.getAttribute('aria-disabled')!=='true', denyEnabled:!!deny&&!deny.disabled&&deny.getAttribute('aria-disabled')!=='true'}; n=n.parentElement; }
      return {text:((allow&&allow.parentElement)?.innerText||'').slice(0,1500), allowEnabled:!allow.disabled&&allow.getAttribute('aria-disabled')!=='true', denyEnabled:!!deny&&!deny.disabled&&deny.getAttribute('aria-disabled')!=='true'};
    }""")


def click_js(page, label):
    return page.evaluate("""(label) => {
      const b=[...document.querySelectorAll('button')].find(b=>(b.textContent||'').trim()===label && b.offsetParent);
      if(!b) return false; b.click(); return true;
    }""", label)


def log(obj):
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps({"ts": time.strftime("%Y-%m-%dT%H:%M:%S"), **obj}, ensure_ascii=False) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ports", default="9223,9224")
    ap.add_argument("--seconds", type=int, default=3600)
    ap.add_argument("--interval", type=float, default=3)
    args = ap.parse_args()
    ports = [int(x) for x in args.ports.split(",") if x.strip()]
    end = time.time() + args.seconds
    seen_stale = set()

    os.makedirs(os.path.dirname(LOCK), exist_ok=True)
    lock_fd = None
    try:
        lock_fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError:
        try:
            pid = int(open(LOCK, encoding="utf-8").read().strip() or "0")
        except Exception:
            pid = 0
        alive = pid and subprocess.run(["tasklist", "/FI", f"PID eq {pid}"], capture_output=True, text=True).stdout.find(str(pid)) >= 0
        if alive:
            return
        os.unlink(LOCK)
        lock_fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    os.write(lock_fd, str(os.getpid()).encode())
    os.close(lock_fd)
    try:
        watch(ports, end, args.interval, seen_stale)
    finally:
        try:
            os.unlink(LOCK)
        except OSError:
            pass


def watch(ports, end, interval, seen_stale):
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
                            if "gemini.google.com/app/" not in pg.url:
                                continue
                            d = probe(pg)
                            if not d or not d.get("allowEnabled"):
                                continue
                            key = (port, pg.url, d["text"][:200])
                            if key in seen_stale:
                                continue
                            text = d["text"]
                            danger = bool(DANGER.search(text))
                            safe = bool(SAFE_WORD.search(text)) or bool(SAFE_HOST.search(text))
                            approve = safe and not danger
                            ok = click_js(pg, "允许" if approve else "不允许")
                            if ok:
                                seen_stale.add(key)
                                log({"port": port, "url": pg.url, "decision": "allow" if approve else "deny",
                                     "danger": danger, "snippet": re.sub(r"\s+", " ", text)[:500]})
                except Exception as e:
                    log({"port": port, "decision": "error", "error": str(e)[:200]})
            time.sleep(interval)


if __name__ == "__main__":
    main()
