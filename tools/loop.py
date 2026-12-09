#!/usr/bin/env python3
"""loop.py — continuous single-lane iteration: ticket -> patch -> gates -> staging -> (auto) promote.

Reuses one persistent Gemini task conversation per lane (state/lane-<lane>.json),
never opens fresh chats. All writes happen on the host through runner.py/integrate.py.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
HOME = os.path.expanduser("~/.dsh/overload-loop")
STATE = os.path.join(HOME, "state")


def log(path, obj):
    line = json.dumps({"ts": datetime.now().isoformat(timespec="seconds"), **obj}, ensure_ascii=False)
    with open(path, "a", encoding="utf-8") as f:
        f.write(line + "\n")
    print(line, flush=True)


def pid_alive(pid: int) -> bool:
    try:
        r = subprocess.run(["tasklist", "/FI", f"PID eq {pid}"], capture_output=True, text=True)
        return str(pid) in r.stdout
    except Exception:
        return False


def acquire_lock(path: str):
    for _ in range(2):
        try:
            fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            os.write(fd, str(os.getpid()).encode())
            os.close(fd)
            return True
        except FileExistsError:
            try:
                pid = int(open(path, encoding="utf-8").read().strip() or "0")
            except Exception:
                pid = 0
            if pid and pid_alive(pid):
                return False
            try:
                os.unlink(path)
            except OSError:
                return False
    return False


def last_json(text: str):
    for line in reversed((text or "").splitlines()):
        line = line.strip()
        if line.startswith("{"):
            try:
                return json.loads(line)
            except Exception:
                continue
    return {}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", required=True)
    ap.add_argument("--lane", required=True, choices=["a", "b"])
    ap.add_argument("--interval", type=int, default=120)
    ap.add_argument("--max-rounds", type=int, default=999)
    ap.add_argument("--timeout", type=int, default=900)
    ap.add_argument("--dry-run", action="store_true", help="run rounds but never push/integrate")
    ap.add_argument("--promote", action="store_true", help="allow integrate.py promotion when threshold met")
    args = ap.parse_args()

    logp = os.path.join(HOME, f"loop-{args.game}.log")
    lock = os.path.join(HOME, f"loop-{args.game}.lock")
    if not acquire_lock(lock):
        log(logp, {"stage": "locked", "message": "another loop instance is running"})
        return 3
    try:
        return run_loop(args, logp)
    finally:
        try:
            os.unlink(lock)
        except OSError:
            pass


def refresh_origin(root) -> None:
    subprocess.run(["git", "fetch", "origin", "+staging:refs/remotes/origin/staging",
                    "+refs/heads/main:refs/remotes/origin/main"],
                   cwd=root, capture_output=True, text=True, timeout=180)


def run_loop(args, logp) -> int:
    lane_state = os.path.join(STATE, f"lane-{args.lane}.json")
    if not os.path.exists(lane_state):
        log(logp, {"stage": "fatal", "error": f"missing {lane_state}"})
        return 2
    url = json.load(open(lane_state, encoding="utf-8"))["url"]

    fails = 0
    hint = ""
    for n in range(1, args.max_rounds + 1):
        refresh_origin(ROOT)
        cmd = [sys.executable, "-X", "utf8", os.path.join(HERE, "runner.py"),
               "--game", args.game, "--url", url, "--next",
               "--base", "origin/staging", "--timeout", str(args.timeout)]
        if hint:
            cmd += ["--hint", hint]
        cmd.append("--dry-run")  # lane push is best-effort; integrate consumes verified SHA directly
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=args.timeout + 300)
        out = last_json(r.stdout)
        log(logp, {"round": n, "stage": out.get("stage"), "ok": out.get("ok"),
                   "ticket": out.get("ticket"), "sha": out.get("verified_sha", "")[:12],
                   "message": (out.get("message") or "")[:300]})
        ok = bool(out.get("ok"))
        sha = out.get("verified_sha", "")
        if ok and not sha:
            hint = ""
            time.sleep(args.interval)
            continue
        if not ok or not sha:
            fails += 1
            hint = (out.get("message") or "")[:600]
            if fails >= 2:
                log(logp, {"stage": "circuit_break", "fails": fails})
                return 1
            time.sleep(args.interval)
            continue
        fails = 0
        hint = ""
        if args.dry_run:
            time.sleep(args.interval)
            continue
        icmd = [sys.executable, "-X", "utf8", os.path.join(HERE, "integrate.py"),
                "--game", args.game, "--sha", sha]
        if not args.promote:
            icmd.append("--dry-run")
        iout = {}
        for attempt in range(6):
            ir = subprocess.run(icmd, cwd=ROOT, capture_output=True, text=True, timeout=1200)
            iout = last_json(ir.stdout)
            if iout.get("stage") != "locked":
                break
            log(logp, {"round": n, "integrate": "locked", "attempt": attempt + 1,
                       "message": "another integrate holds the lock; retrying in 20s"})
            time.sleep(20)
        log(logp, {"round": n, "integrate": iout.get("stage"), "promoted": iout.get("promoted"),
                   "clean_rounds": iout.get("clean_rounds"), "canary": iout.get("canary")})
        time.sleep(args.interval)
    return 0


if __name__ == "__main__":
    sys.exit(main())
