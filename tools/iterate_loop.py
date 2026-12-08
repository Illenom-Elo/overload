#!/usr/bin/env python3
"""One iteration round for a game lane: feedback -> Gemini -> patch -> smoke -> commit.

Usage:
  python tools/iterate_loop.py --lane a            # dry-run: write prompt only
  python tools/iterate_loop.py --lane a --send     # send, apply, smoke, commit on lane branch
"""
from __future__ import annotations

import argparse
import fnmatch
import json
import os
import re
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUNS = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop")
STATE = os.path.join(ROOT, "feedback", "loop-state.json")
INBOX = os.path.join(ROOT, "feedback", "inbox.jsonl")


def sh(args, cwd=None, check=False):
    return subprocess.run(args, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", check=check)


def registry():
    with open(os.path.join(ROOT, "games.json"), encoding="utf-8") as f:
        return json.load(f).get("games", {})


def load_items(game):
    rows = []
    try:
        with open(INBOX, encoding="utf-8") as f:
            for line in f:
                try:
                    x = json.loads(line)
                except Exception:
                    continue
                if x.get("game") == game:
                    rows.append(x)
    except FileNotFoundError:
        pass
    return rows


def load_state():
    try:
        with open(STATE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_state(st):
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    with open(STATE, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False, indent=2)


def build_prompt(gid, g, items, worktree):
    lines = [
        f"你是游戏《{g.get('name', gid)}》的维护者。目标是把这款小游戏打磨到精品，而不是堆功能。",
        f"工作目录（Git worktree）：{worktree}",
        f"只允许修改这些文件：{', '.join(g.get('files', []))}",
        "禁止：新增第三方库、修改 shared/assets/、顺手重构、删除已有玩法。",
        "",
        "本轮必须先处理下面这些玩家问题（按严重度优先），发现问题不足 5 条时只处理列出的：",
    ]
    if items:
        for x in items:
            lines.append(f"- {x.get('id')} [{x.get('category')}/{x.get('severity')}] {x.get('text')}")
            if x.get("consoleErrors"):
                lines.append(f"  控制台: {' | '.join(x['consoleErrors'][:3])}")
    else:
        lines.append("- （账本为空；本轮做一次最小质量改进，并在输出里说明理由）")
    lines += [
        "",
        "输出格式（必须严格遵守）：",
        "1) 一个 ```diff 代码块，内容为可被 git apply 的 unified diff；",
        "2) 一张表：FB-id | 改了什么 | 怎么证明 | 风险；未处理项写 DEFER: 原因；",
        "3) 单轮 diff 不超过 500 行；一次只修一个根因。",
        "不要输出完整文件，除非 diff 无法表达。",
    ]
    return "\n".join(lines)


def extract_patch(reply):
    blocks = re.findall(r"```(?:diff|patch)?\s*\n([\s\S]*?)```", reply)
    diffs = [b for b in blocks if "diff --git" in b]
    if diffs:
        return max(diffs, key=len)
    idx = reply.find("diff --git")
    if idx >= 0:
        return reply[idx:]
    return ""


def extract_files(reply):
    out = []
    pat = re.compile(r"===DSH-FILE:\s*([^=\n]+?)\s*===([\s\S]*?)===DSH-END===")
    for m in pat.finditer(reply):
        out.append((m.group(1).strip(), m.group(2)))
    return out


def allowed(path, patterns):
    return any(fnmatch.fnmatch(path.replace("\\", "/"), p) for p in patterns)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lane", required=True)
    ap.add_argument("--max-items", type=int, default=5)
    ap.add_argument("--send", action="store_true")
    ap.add_argument("--timeout", type=int, default=1200)
    ap.add_argument("--keep", action="store_true", help="keep worktree changes on failure")
    ap.add_argument("--only-if-items", action="store_true", help="do nothing when the inbox has no open items")
    args = ap.parse_args()

    games = registry()
    match = [(gid, g) for gid, g in games.items() if g.get("lane") == args.lane]
    if not match:
        print(f"no game for lane {args.lane}", file=sys.stderr)
        sys.exit(2)
    gid, g = match[0]
    worktree = os.path.abspath(os.path.join(ROOT, "..", "overload-lanes", args.lane))
    if not os.path.isdir(worktree):
        print(f"missing worktree {worktree}", file=sys.stderr)
        sys.exit(3)

    state = load_state()
    items = [x for x in load_items(gid) if x.get("id") not in state]
    items.sort(key=lambda x: (-int(x.get("severity") or 2), str(x.get("receivedAt") or "")))
    items = items[: args.max_items]

    stamp = time.strftime("%Y%m%d-%H%M%S")
    run_dir = os.path.join(RUNS, args.lane, stamp)
    os.makedirs(run_dir, exist_ok=True)
    prompt = build_prompt(gid, g, items, worktree)
    prompt_path = os.path.join(run_dir, "prompt.md")
    with open(prompt_path, "w", encoding="utf-8") as f:
        f.write(prompt)

    result = {"lane": args.lane, "game": gid, "worktree": worktree, "run_dir": run_dir, "items": [x["id"] for x in items], "sent": False}
    print(json.dumps(result, ensure_ascii=False))
    if args.only_if_items and not items:
        result["skipped"] = "no_open_items"
        json.dump(result, open(os.path.join(run_dir, "result.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        return
    if not args.send:
        print("dry-run: prompt at", prompt_path)
        return

    sender = os.path.join(ROOT, "tools", "gemini_send.py")
    send = sh([sys.executable, "-X", "utf8", sender, "--port", str(g.get("lanePort", 9223)),
               "--prompt-file", prompt_path, "--timeout", str(args.timeout), "--send"], cwd=ROOT)
    with open(os.path.join(run_dir, "reply.md"), "w", encoding="utf-8") as f:
        f.write(send.stdout + "\n---STDERR---\n" + send.stderr)
    if send.returncode != 0:
        result.update({"ok": False, "stage": "gemini", "error": send.stderr[-1000:]})
        json.dump(result, open(os.path.join(run_dir, "result.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(json.dumps(result, ensure_ascii=False))
        sys.exit(1)

    reply = send.stdout
    result["sent"] = True
    patch = extract_patch(reply)
    files = extract_files(reply)
    if not patch and not files:
        result.update({"ok": False, "stage": "extract", "error": "no diff or DSH-FILE blocks"})
    else:
        if patch:
            pp = os.path.join(run_dir, "patch.diff")
            with open(pp, "w", encoding="utf-8") as f:
                f.write(patch)
            touched = re.findall(r"^\+\+\+ b/(.+)$", patch, re.M)
            bad = [p for p in touched if not allowed(p, g.get("files", []))]
            if bad:
                result.update({"ok": False, "stage": "whitelist", "error": bad})
            else:
                check = sh(["git", "apply", "--check", "--whitespace=nowarn", pp], cwd=worktree)
                if check.returncode != 0:
                    result.update({"ok": False, "stage": "apply-check", "error": check.stderr[-1000:]})
                else:
                    sh(["git", "apply", "--whitespace=nowarn", pp], cwd=worktree)
                    result["applied"] = "patch"
        if files and "ok" not in result:
            written = []
            for rel, content in files:
                if not allowed(rel, g.get("files", [])):
                    result.update({"ok": False, "stage": "whitelist", "error": rel})
                    break
                dest = os.path.join(worktree, rel)
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                with open(dest, "w", encoding="utf-8", newline="\n") as f:
                    f.write(content)
                written.append(rel)
            result.setdefault("applied", "files")
            result["files"] = written

    if "ok" not in result:
        port = int(g.get("devPort", 3881))
        server = subprocess.Popen([sys.executable, "-X", "utf8", os.path.join(worktree, "tools", "serve.py"), "--port", str(port)],
                                  cwd=worktree, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            time.sleep(2)
            smoke = sh([sys.executable, "-X", "utf8", os.path.join(worktree, "tools", "smoke_test.py"),
                        "--base", f"http://127.0.0.1:{port}", "--seconds", "6"], cwd=worktree)
            result["smoke_rc"] = smoke.returncode
            result["smoke"] = smoke.stdout[-3000:]
            if smoke.returncode != 0:
                result.update({"ok": False, "stage": "smoke"})
        finally:
            server.terminate()
            try:
                server.wait(timeout=5)
            except Exception:
                server.kill()
        if "ok" not in result:
            stat = sh(["git", "add", "-A"], cwd=worktree)
            cov = ", ".join(result.get("files", []) or ["patch"])
            commit = sh(["git", "-C", worktree, "-c", "user.name=zhuoliang", "-c", "user.email=zhuoliang@local",
                         "commit", "-m", f"fix({gid}): round {stamp} ({cov})"], cwd=worktree)
            if commit.returncode == 0:
                result.update({"ok": True, "commit": sh(["git", "rev-parse", "HEAD"], cwd=worktree).stdout.strip()})
                for x in items:
                    state[x["id"]] = {"status": "fixed_pending_user", "round": stamp, "lane": args.lane}
                save_state(state)
            else:
                result.update({"ok": False, "stage": "commit", "error": commit.stderr[-1000:]})
        if result.get("ok") is False and not args.keep:
            sh(["git", "checkout", "--", "."], cwd=worktree)
            sh(["git", "clean", "-fd"], cwd=worktree)

    json.dump(result, open(os.path.join(run_dir, "result.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.exit(0 if result.get("ok") else 1)


if __name__ == "__main__":
    main()
