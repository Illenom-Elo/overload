#!/usr/bin/env python3
"""Autonomous polish loop for one game lane.

Each round opens a fresh Gemini task conversation (任务 + Neon), lets it read the
GitHub repo, actually play the game, pick the weakest QUALITY dimension, fix one
root cause, verify, and push to lane/<lane>. This script then smoke/playtests the
lane and (optionally) merges + deploys to production.

Usage:
  python tools/autoloop.py --lane a --once
  python tools/autoloop.py --lane b --interval 1800
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUNS = os.path.join(os.path.expanduser("~"), ".dsh", "overload-loop", "autoloop")
PY = sys.executable
GIT_ENV = {
    **os.environ,
    "GIT_SSH_COMMAND": "ssh -i C:/Users/H/.ssh/gitee_overload_ed25519 -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes",
}


def sh(args, cwd=ROOT, env=None, timeout=300):
    return subprocess.run(args, cwd=cwd, env=env or os.environ, capture_output=True, text=True,
                          encoding="utf-8", errors="replace", timeout=timeout)


def registry():
    with open(os.path.join(ROOT, "games.json"), encoding="utf-8") as f:
        return json.load(f).get("games", {})


def read_text(path, limit=4000):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()[-limit:]
    except Exception:
        return ""


def build_prompt(gid, g, lane):
    rubric = read_text(os.path.join(ROOT, "QUALITY.md"), 2600)
    log = read_text(os.path.join(ROOT, "QUALITY_LOG.md"), 1800)
    fb = ""
    try:
        with open(os.path.join(ROOT, "feedback", "inbox.jsonl"), encoding="utf-8") as f:
            items = [json.loads(l) for l in f if l.strip() and json.loads(l).get("game") == gid]
        items = items[-5:]
        if items:
            fb = "\n玩家已记录的问题（优先处理，但不是本轮启动条件）：\n" + "\n".join(
                f"- {x.get('id')} [{x.get('category')}/{x.get('severity')}] {x.get('text')}" for x in items)
    except Exception:
        pass
    return f"""你是游戏《{g.get('name', gid)}》的制作人。目标：把它打磨成精品成品，而不是等用户提问题。

仓库：https://github.com/Illenom-Elo/overload（公开，默认分支 main）。
本轮工作分支：lane/{lane}。**必须基于 `origin/lane/{lane}` 的最新提交工作**（先 `git fetch origin lane/{lane}`，再 `git checkout -B lane/{lane} origin/lane/{lane}`）；该分支已包含此前多轮已上线改动，禁止从 main 重建（会回退已上线修复）。完成后可 force-push，但只限 lane/{lane}。只允许修改 {', '.join(g.get('files', []))}；禁止改 shared/assets、tools、其他游戏；禁止新增第三方依赖。不要动 main。

每轮你必须自己完成（不要问用户、不要等反馈）：
1. 克隆/更新仓库，启动本地静态服务，实际打开游戏玩 3–5 分钟（用可用浏览器/计算机工具），收集控制台报错、卡点、手感问题。
2. 读 QUALITY.md，给 8 个维度打分，找出当前最低维度和最影响成品度的一个问题。
3. 只修这个根因，最小 diff；修完用同一场景复验（截图/控制台/测试）。
4. 提交并 push 到 lane/{lane}；回报 commit、改动文件、前后评分、证据。

硬约束（违反即视为失败）：
- 25 分钟内收尾；单轮 diff ≤ 120 行；只修一个根因，禁止顺手重构。
- 维护模式：**禁止新增系统/面板/区块**；优先删重复与死代码；非必要不得让本游戏入口文件净增超过 60 行。
- 美术：角色显示一律用 4K 立绘（战斗 `<img src=u.sprite>`、角色页默认 portrait）；**禁止用程序化火柴人 SVG 替换角色**；SVG 只允许用于图标/特效。
- 改动必须能证明让 QUALITY.md 八维中至少一维 +1 分（附证据），否则不要提交。

请把本轮评分写成一行：`SCORE: 启动=.. 手感=.. 反馈=.. 难度=.. 构筑=.. 视觉=.. 音效=.. 稳定=..`
{fb}

最近轮次记录（避免重复）：
{log}

质量门槛（节选）：
{rubric}
"""


def git(*args, cwd=ROOT, env=None, timeout=180):
    return sh(["git", *args], cwd=cwd, env=env, timeout=timeout)


def deploy_lock():
    path = os.path.join(RUNS, "deploy.lock")
    os.makedirs(RUNS, exist_ok=True)
    for _ in range(180):
        try:
            fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            os.write(fd, str(os.getpid()).encode())
            return fd, path
        except FileExistsError:
            try:
                if time.time() - os.path.getmtime(path) > 1800:
                    os.unlink(path)
                    continue
            except Exception:
                pass
            time.sleep(10)
    raise TimeoutError("deploy lock timeout")


def deploy_unlock(fd, path):
    try:
        os.close(fd)
    finally:
        try:
            os.unlink(path)
        except Exception:
            pass


def push_github():
    return sh(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
               "-File", "C:/Users/H/.dsh/gemini-handoff/push_github_secure.ps1",
               "-Repo", ROOT], timeout=240)


def mirror():
    return sh(["ssh", "-o", "BatchMode=yes", "aliyun",
               "sudo systemctl start site-mirror-overload.service && sleep 1 && git -C /srv/taskshop/_sites/www/overload rev-parse --short HEAD"], timeout=240)


def serve_smoke(worktree, dev_port, game_dir):
    server = subprocess.Popen([PY, "-X", "utf8", os.path.join(worktree, "tools", "serve.py"), "--port", str(dev_port)],
                              cwd=worktree, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(2)
        smoke = sh([PY, "-X", "utf8", os.path.join(worktree, "tools", "smoke_test.py"),
                    "--base", f"http://127.0.0.1:{dev_port}", "--seconds", "6"], cwd=worktree, timeout=180)
        play = sh([PY, "-X", "utf8", os.path.join(ROOT, "tools", "playtest.py"),
                   "--base", f"http://127.0.0.1:{dev_port}", "--game", game_dir, "--seconds", "30"], timeout=240)
        return smoke.returncode, smoke.stdout[-1500:], play.returncode, play.stdout[-1500:]
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except Exception:
            server.kill()


def parse_commit(text, lane):
    m = re.findall(r"\b([0-9a-f]{40})\b", text)
    if m:
        return m[-1]
    m = re.findall(r"(?:commit|提交)[^\n]{0,40}?([0-9a-f]{7,40})\b", text, re.I)
    return m[-1] if m else ""


def extract_patch(text):
    i = text.find("diff --git")
    if i < 0:
        return ""
    seg = text[i:]
    for marker in ["\n已完成", "\nGemini 说", "\nNeon\n", "\nGemini 是一款"]:
        j = seg.find(marker)
        if j > 0:
            seg = seg[:j]
    return seg.rstrip() + "\n"



def restore_lane(lane, tip):
    wt = os.path.abspath(os.path.join(ROOT, "..", "overload-lanes", lane))
    git("reset", "--hard", tip, cwd=wt)
    git("push", "--force", "gitee", f"HEAD:refs/heads/lane/{lane}", cwd=wt, timeout=180)
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
                    "-File", "C:/Users/H/.dsh/gemini-handoff/push_github_secure.ps1",
                    "-Repo", wt, "-RefSpec", f"HEAD:refs/heads/lane/{lane}", "-Force"],
                   capture_output=True, text=True, timeout=300)
    return tip

def run_round(lane, gid, g, args, round_no):
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    run_dir = os.path.join(RUNS, lane, f"r{round_no}-{stamp}")
    os.makedirs(run_dir, exist_ok=True)

    git("fetch", "origin", "main")

    prompt_path = os.path.join(run_dir, "prompt.md")
    with open(prompt_path, "w", encoding="utf-8") as f:
        f.write(build_prompt(gid, g, lane))

    sender = os.path.join(ROOT, "tools", "gemini_task.py")
    approver = os.path.join(ROOT, "tools", "approve_agent.py")
    subprocess.Popen([PY, "-X", "utf8", approver, "--seconds", str(args.timeout + 600)],
                     cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                     creationflags=getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0))
    sent = sh([PY, "-X", "utf8", sender, "--port", str(g.get("lanePort", 9223)), "--fresh",
               "--prompt-file", prompt_path, "--timeout", str(args.timeout)], cwd=ROOT, timeout=args.timeout + 120)
    with open(os.path.join(run_dir, "send.log"), "w", encoding="utf-8") as f:
        f.write(sent.stdout + "\n---STDERR---\n" + sent.stderr)

    saved_dir = ""
    for line in sent.stdout.splitlines():
        try:
            obj = json.loads(line)
            if obj.get("saved"):
                saved_dir = obj["saved"]
        except Exception:
            pass
    text = ""
    if saved_dir:
        try:
            text = json.load(open(os.path.join(saved_dir, "result.json"), encoding="utf-8")).get("text", "")
        except Exception:
            pass
    with open(os.path.join(run_dir, "reply.txt"), "w", encoding="utf-8") as f:
        f.write(text)
    score = ""
    for line in text.splitlines():
        if line.strip().startswith("SCORE:"):
            score = line.strip()
    commit = parse_commit(text, lane)

    out = {"lane": lane, "game": gid, "round": round_no, "run_dir": run_dir, "commit_reported": commit,
           "score": score, "sent_rc": sent.returncode}

    git("fetch", "origin", "+refs/heads/main:refs/remotes/origin/main",
        f"+refs/heads/lane/{lane}:refs/remotes/origin/lane/{lane}")
    tip_file = os.path.join(RUNS, f"last-lane-{lane}.txt")
    if os.path.exists(tip_file):
        last_tip = open(tip_file, encoding="utf-8").read().strip()
        if last_tip and git("merge-base", "--is-ancestor", last_tip, f"origin/lane/{lane}").returncode != 0:
            restore_lane(lane, last_tip)
            out.update({"ok": False, "stage": "stale_base_reject", "last_tip": last_tip[:12], "selfheal": "lane_restored"})
            return out
    stat = git("diff", "--numstat", f"origin/main...origin/lane/{lane}")
    adds = dels = 0
    for line in (stat.stdout or "").splitlines():
        parts = line.split("	")
        if len(parts) >= 2 and parts[0].isdigit() and parts[1].isdigit():
            adds += int(parts[0]); dels += int(parts[1])
    out["diff_adds"], out["diff_dels"] = adds, dels
    if adds + dels > 220 or adds - dels > 80:
        out.update({"ok": False, "stage": "over_budget", "detail": f"+{adds}/-{dels}"})
        return out
    if lane == "b":
        blob = git("show", f"origin/lane/{lane}:chibi-dungeon/index.html")
        body = blob.stdout or ""
        if "renderHeroSvg(u)" in body or "_pdPreviewMode = 'chibi'" in body:
            out.update({"ok": False, "stage": "art_regression", "detail": "4K hero art replaced by SVG rig"})
            return out
    ahead = git("rev-list", "--count", f"origin/main..origin/lane/{lane}")
    out["commits_ahead"] = ahead.stdout.strip()
    if ahead.returncode != 0 or ahead.stdout.strip() in ("", "0"):
        patch = extract_patch(text)
        if patch:
            wt = os.path.abspath(os.path.join(ROOT, "..", "overload-lanes", lane))
            pp = os.path.join(run_dir, "patch.diff")
            open(pp, "w", encoding="utf-8", newline="\n").write(patch)
            git("reset", "--hard", "main", cwd=wt)
            chk = git("apply", "--check", "--whitespace=nowarn", pp, cwd=wt)
            if chk.returncode == 0:
                git("apply", "--whitespace=nowarn", pp, cwd=wt)
                git("add", "-A", cwd=wt)
                git("-c", "user.name=zhuoliang", "-c", "user.email=zhuoliang@local",
                    "commit", "-m", f"fix({gid}): autoloop round {round_no} (diff fallback)", cwd=wt)
                git("push", "origin", f"HEAD:refs/heads/lane/{lane}", cwd=wt, env=GIT_ENV, timeout=20)
                out["applied_via_diff"] = True
            else:
                out.update({"ok": False, "stage": "no_commit_no_patch"})
                return out
        else:
            out.update({"ok": False, "stage": "no_commit_no_patch"})
            return out

    # verify in lane worktree
    wt = os.path.abspath(os.path.join(ROOT, "..", "overload-lanes", lane))
    git("reset", "--hard", f"origin/lane/{lane}", cwd=wt)
    smoke_rc, smoke_out, play_rc, play_out = serve_smoke(wt, int(g.get("devPort", 3881)), g.get("dir", gid))
    out.update({"smoke_rc": smoke_rc, "play_rc": play_rc})
    with open(os.path.join(run_dir, "smoke.txt"), "w", encoding="utf-8") as f:
        f.write(smoke_out + "\n---PLAY---\n" + play_out)
    if smoke_rc != 0 or play_rc != 0:
        tip_file = os.path.join(RUNS, f"last-lane-{lane}.txt")
        if os.path.exists(tip_file):
            restore_lane(lane, open(tip_file, encoding="utf-8").read().strip())
            out["selfheal"] = "lane_restored"
        out.update({"ok": False, "stage": "smoke" if smoke_rc else "play"})
        return out

    if not args.no_deploy:
        fd, lp = deploy_lock()
        try:
            m = git("merge", "--no-ff", f"lane/{lane}", "-m", f"merge lane/{lane}: autoloop round {round_no}")
            out["merge_rc"] = m.returncode
            if m.returncode == 0:
                with open(os.path.join(ROOT, "QUALITY_LOG.md"), "a", encoding="utf-8") as f:
                    f.write(f"\n## {stamp} 自动轮 {round_no} · {gid}\n\n- 提交：`{git('rev-parse', '--short', 'HEAD').stdout.strip()}`（lane/{lane}）\n- {score or 'SCORE 未报告'}\n- 冒烟 {smoke_rc} / 试玩 {play_rc}\n")
                git("add", "QUALITY_LOG.md")
                git("-c", "user.name=zhuoliang", "-c", "user.email=zhuoliang@local",
                    "commit", "-m", f"docs(quality): autoloop round {round_no} for {gid}")
                git("push", "gitee", "main", env=GIT_ENV, timeout=180)
                push_github()
                mir = mirror()
                out["mirror"] = mir.stdout.strip()[-80:]
                tip = git("rev-parse", f"origin/lane/{lane}").stdout.strip()
                if tip:
                    with open(os.path.join(RUNS, f"last-lane-{lane}.txt"), "w", encoding="utf-8") as f:
                        f.write(tip + "\n")
        finally:
            deploy_unlock(fd, lp)
    out["ok"] = True
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lane", required=True, choices=["a", "b"])
    ap.add_argument("--interval", type=int, default=1800)
    ap.add_argument("--rounds", type=int, default=999)
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--timeout", type=int, default=2400)
    ap.add_argument("--no-deploy", action="store_true")
    args = ap.parse_args()

    games = registry()
    match = [(gid, g) for gid, g in games.items() if g.get("lane") == args.lane]
    if not match:
        print("no game for lane", args.lane, file=sys.stderr)
        sys.exit(2)
    gid, g = match[0]

    os.makedirs(RUNS, exist_ok=True)
    run_lock = os.path.join(RUNS, f"run-{args.lane}.lock")
    lock_fd = None
    for _ in range(2):
        try:
            lock_fd = os.open(run_lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            break
        except FileExistsError:
            try:
                if time.time() - os.path.getmtime(run_lock) < 2400:
                    print(json.dumps({"lane": args.lane, "skipped": "another_round_running"}))
                    return
                os.unlink(run_lock)
            except Exception:
                print(json.dumps({"lane": args.lane, "skipped": "another_round_running"}))
                return
    if lock_fd is None:
        print(json.dumps({"lane": args.lane, "skipped": "lock_unavailable"}))
        return
    os.write(lock_fd, str(os.getpid()).encode())
    os.close(lock_fd)
    try:
        n = 0
        while n < args.rounds:
            n += 1
            out = run_round(args.lane, gid, g, args, n)
            print(json.dumps(out, ensure_ascii=False))
            if args.once:
                break
            time.sleep(args.interval)
    finally:
        try:
            os.unlink(run_lock)
        except Exception:
            pass


if __name__ == "__main__":
    main()
